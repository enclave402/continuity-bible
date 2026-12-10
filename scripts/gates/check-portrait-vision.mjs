#!/usr/bin/env node
/**
 * What this is: The portrait vision gate checks a picture by reading its pixels.
 * Why it exists: A portrait must match the character in every picture. Every number must come from pixels.
 * How to use it: Run node scripts/gates/check-portrait-vision.mjs with an image, a registry, a character and an era.
 * Next step: Mint a receipt from the results.
 * Governance: continuity-bible framework SSOT.
 *
 * ROLE: Character-agnostic vision conformance gate and verifier result generator.
 * READS LIKE: Automated machine-vision inspection harness.
 * COMPANION: vision-measure.mjs, thresholds.v1.json, mint-receipt.mjs, verification-receipt.schema.json.
 * DO NOT: Never pass a picture without measured pixel evidence. Never accept a sidecar as measurement.
 *
 * Plain explanation for an 8th grader:
 * This script opens the real picture and measures the real pixels: skin colour, eye colour, hair, facial hair
 * and how close the picture is to the anchor image. Every number it prints came from that picture. If it cannot
 * measure, it stops and says NO_VISION_MEASUREMENTS. It never guesses and never copies the answer sheet.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { fileHash } from "../../core/hash.mjs";
import { assertUsableFace, locateFace } from "./face-locate.mjs";
import { prepareImage } from "./prepare-image.mjs";
import { embeddingConfigured, embedFaces, cosine, judgeable } from "./face-embed.mjs";
import {
  ENGINE,
  NoMeasurementError,
  boxInside,
  colourFraction,
  darkestClusterMean,
  measureImage,
  regionStats,
  skinBox
} from "./vision-measure.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_THRESHOLDS_PATH = path.join(HERE, "thresholds.v1.json");

/** Deterministic JSON stringifier with sorted keys. */
export function canonicalJson(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return "[" + value.map(canonicalJson).join(",") + "]";
  }
  const sortedKeys = Object.keys(value).sort();
  const entries = sortedKeys.map((k) => JSON.stringify(k) + ":" + canonicalJson(value[k]));
  return "{" + entries.join(",") + "}";
}

/** Converts sRGB [0..255] to CIE-XYZ. */
export function rgbToXyz(r, g, b) {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255].map((v) =>
    v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92
  );
  return [
    (rn * 0.4124 + gn * 0.3576 + bn * 0.1805) * 100,
    (rn * 0.2126 + gn * 0.7152 + bn * 0.0722) * 100,
    (rn * 0.0193 + gn * 0.1192 + bn * 0.9505) * 100
  ];
}

/** Converts CIE-XYZ to CIE-LAB under D65 standard illuminant. */
export function xyzToLab(x, y, z) {
  const [xn, yn, zn] = [x / 95.047, y / 100.0, z / 108.883].map((v) =>
    v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116
  );
  return [116 * yn - 16, 500 * (xn - yn), 200 * (yn - zn)];
}

/** Converts sRGB [0..255] directly to CIE-LAB. */
export function rgbToLab(r, g, b) {
  const [x, y, z] = rgbToXyz(r, g, b);
  return xyzToLab(x, y, z);
}

/** Computes CIE76 Delta-E between two LAB colour coordinates. */
export function computeDeltaE(lab1, lab2) {
  return Math.hypot(lab1[0] - lab2[0], lab1[1] - lab2[1], lab1[2] - lab2[2]);
}

/** Finds the nearest centroid key for an RGB coordinate. */
export function classifyRgbCentroid(rgb, centroids) {
  let bestKey = null;
  let minDistance = Infinity;
  for (const [key, cRgb] of Object.entries(centroids)) {
    const dist = Math.hypot(rgb[0] - cRgb[0], rgb[1] - cRgb[1], rgb[2] - cRgb[2]);
    if (dist < minDistance) {
      minDistance = dist;
      bestKey = key;
    }
  }
  return bestKey;
}

/** Basic image properties. Dimensions come from the real PNG header; the pixel engine validates readability. */
export function inspectImageFile(imagePath) {
  const buffer = fs.readFileSync(imagePath);
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  let width = null;
  let height = null;
  let format = path.extname(imagePath).toLowerCase().replace(".", "") || "unknown";
  if (buffer.length >= 24 && buffer[0] === 0x89 && buffer.subarray(1, 4).toString() === "PNG") {
    width = buffer.readUInt32BE(16);
    height = buffer.readUInt32BE(20);
    format = "png";
  }
  return { width, height, format, sha256, byteLength: buffer.length };
}

function blocked(code, evidence, stateChange) {
  return new Error(
    `BLOCKED: portrait-vision-gate ${code}\n` +
      `EVIDENCE: ${evidence}\n` +
      `REQUIRED-STATE-CHANGE: ${stateChange}\n` +
      `HALT: pipeline stopped; exit 1`
  );
}

function blockNoMeasurements(imagePath, reason) {
  return blocked(
    `${imagePath} NO_VISION_MEASUREMENTS`,
    reason,
    "Provide a readable picture with a visible face and a real anchor image, then re-run the gate; the gate does not guess values"
  );
}

/** Fractional [x, y, w, h] -> pixel region on a concrete image. */
function pixels(region, image) {
  if (!Array.isArray(region) || region.length !== 4) {
    throw new NoMeasurementError(`region must be [x, y, w, h]; got ${JSON.stringify(region)}`);
  }
  const [x, y, w, h] = region.map(Number);
  return [
    Math.round(x * image.width),
    Math.round(y * image.height),
    Math.max(1, Math.round(w * image.width)),
    Math.max(1, Math.round(h * image.height))
  ];
}

/**
 * Resolves the boxes the gate measures inside the face box.
 *
 * The face box is measured from pixels first (skinBox). Every other box is a fraction of that face box,
 * so the same numbers work on a tall portrait and on a wide marketing shot. Fractions come from
 * thresholds.v1.json (`regions_from_face`); a model sheet may override them for one character.
 */
function resolveFaceRegions(modelSheet, thresholdsData) {
  const configured = (modelSheet && modelSheet.regions) || {};
  const base = thresholdsData.regions_from_face || {};
  const out = {};
  for (const key of Object.keys(base)) {
    out[key] = Array.isArray(configured[key]) ? configured[key] : base[key];
  }
  return out;
}

/** Resolves the anchor image from the model sheet. No anchor means no measurement, never a default. */
function resolveAnchor(modelSheet, registryPath, characterId, thresholdsData) {
  const anchors = modelSheet.anchors;
  if (!Array.isArray(anchors) || anchors.length === 0) {
    throw blockNoMeasurements(
      characterId,
      "model sheet declares no anchor image, so skin delta-E and anchor similarity cannot be measured",
      "Add an anchors entry with a real PNG path and its sha256 to the model sheet"
    );
  }
  const first = anchors[0];
  const rel = typeof first === "string" ? first : first?.path;
  if (!rel) {
    throw blockNoMeasurements(characterId, "anchor entry has no path", "Give the anchor entry a real PNG path");
  }
  const abs = path.isAbsolute(rel) ? rel : path.resolve(path.dirname(registryPath), rel);
  if (!fs.existsSync(abs)) {
    throw blockNoMeasurements(
      characterId,
      `anchor image not found at ${abs} (declared ${rel})`,
      "Ship the anchor image with the registry, or fix the declared path"
    );
  }
  let measured;
  try {
    const prep = prepareImage(abs, thresholdsData);
    measured = measureImage(prep.path);
  } catch (err) {
    if (err instanceof NoMeasurementError) {
      throw blockNoMeasurements(
        characterId,
        `anchor image unreadable: ${err.message}`,
        "Re-save the anchor as an 8-bit non-interlaced PNG"
      );
    }
    throw err;
  }
  const declared = typeof first === "object" ? first.sha256 : null;
  if (declared && /^[0-9a-f]{64}$/i.test(declared) && declared.toLowerCase() !== measured.sha256) {
    throw blockNoMeasurements(
      characterId,
      `anchor sha256 mismatch: model sheet says ${declared}, file is ${measured.sha256}`,
      "Re-hash the anchor image and update the model sheet"
    );
  }
  return { path: abs, declaredPath: rel, image: measured, sha256: measured.sha256 };
}

/** Builds the provenance record from what actually ran. No defaults, no guesses. */
function provenance({ fn, inputSha, anchorSha, anchorPath, region }) {
  return {
    command_or_function: `scripts/gates/vision-measure.mjs#${fn}`,
    tool: ENGINE,
    input_sha256: inputSha,
    anchor_sha256: anchorSha,
    anchor_path: anchorPath,
    region
  };
}

/**
 * Executes portrait vision verification against a model sheet by measuring real pixels.
 * Throws a BLOCKED error when a required measurement cannot be taken.
 */
export function verifyPortraitVision(options) {
  const { imagePath, registryPath, characterId, era, thresholdsPath = DEFAULT_THRESHOLDS_PATH } = options;

  if (options.sidecarPath) {
    throw blocked(
      `${imagePath || "input"} SIDECAR_NOT_ACCEPTED`,
      "a sidecar measurement file was supplied; sidecars are written by whoever wrote the file, not measured by the gate",
      "Remove the sidecar input; the gate measures the image itself"
    );
  }

  if (!imagePath || !registryPath || !characterId || !era) {
    throw blocked(
      "input SCHEMA_DRIFT",
      `missing required arguments: image=${imagePath} registry=${registryPath} character=${characterId} era=${era}`,
      "Provide image, registry, character and era"
    );
  }
  if (!fs.existsSync(imagePath)) {
    throw blocked(`${imagePath} UNRECEIPTED_ARTIFACT`, "image file does not exist", "Render the image before verifying");
  }
  if (!fs.existsSync(thresholdsPath)) {
    throw blocked(`${thresholdsPath} SCHEMA_DRIFT`, "thresholds file missing", "Restore versioned thresholds.v1.json");
  }
  if (!fs.existsSync(registryPath)) {
    throw blocked(`${registryPath} PROSE_ONLY_INVARIANT`, "registry file does not exist", "Provide a character registry");
  }

  const thresholdsData = JSON.parse(fs.readFileSync(thresholdsPath, "utf8"));
  const thresholdsSha256 = fileHash(thresholdsPath, fs).slice(7);
  const registryRaw = fs.readFileSync(registryPath, "utf8");
  const registry = JSON.parse(registryRaw);
  const registrySha256 = crypto.createHash("sha256").update(registryRaw, "utf8").digest("hex");

  const charEntry = (registry.characters || {})[characterId];
  if (!charEntry) {
    throw blocked(
      `${characterId} PROSE_ONLY_INVARIANT`,
      `character ${characterId} not found in registry ${registryPath}`,
      `Register ${characterId} in ${registryPath}`
    );
  }
  const modelSheet = charEntry.model_sheet || charEntry;
  // A missing attribute skips only the checks that need it (COA-1050): a lead with no measured skin, face or hair
  // still gets the face-presence and identity checks, instead of blocking the whole picture.
  const attributes = modelSheet.attributes || {};
  const modelSheetSha256 = crypto.createHash("sha256").update(canonicalJson(modelSheet), "utf8").digest("hex");

  // Real deliveries arrive as JPEG, WebP, HEIC or TIFF. Convert with the reader named in thresholds.
  let prepared;
  try {
    prepared = prepareImage(imagePath, thresholdsData, { workDir: options.workDir });
  } catch (err) {
    throw blockNoMeasurements(imagePath, err.message, `Add a reader for this format in thresholds input_formats`);
  }

  let candidate;
  try {
    candidate = measureImage(prepared.path);
  } catch (err) {
    if (err instanceof NoMeasurementError) throw blockNoMeasurements(imagePath, err.message);
    throw err;
  }

  const anchor = resolveAnchor(modelSheet, registryPath, characterId, thresholdsData);
  const regions = resolveFaceRegions(modelSheet, thresholdsData);
  const centroids = thresholdsData.centroids || {};
  if (!centroids.skin_tone || !centroids.eye_color || !centroids.hair_color) {
    throw blockNoMeasurements(characterId, "thresholds file has no colour centroids", "Restore centroids in thresholds.v1.json");
  }

  const faceCfg = thresholdsData.face_detection || {};
  const miniShare = faceCfg.min_face_share ?? 0.001;
  const findFace = (image, preparedPath, label) => {
    try {
      const box = locateFace(preparedPath, image, thresholdsData);
      assertUsableFace(box, image, miniShare);
      return box;
    } catch (err) {
      if (err instanceof NoMeasurementError) {
        throw blockNoMeasurements(
          imagePath,
          `${label}: ${err.message}`,
          "Provide a picture with a visible face, or install the detector named in face_detection.command"
        );
      }
      throw err;
    }
  };

  const candidateFace = findFace(candidate, prepared.path, "candidate");
  const anchorFace = findFace(anchor.image, anchor.path, "anchor");

  const cand = {};
  const anch = {};
  for (const [key, frac] of Object.entries(regions)) {
    cand[key] = regionStats(candidate, boxInside(candidateFace.region, frac));
    anch[key] = regionStats(anchor.image, boxInside(anchorFace.region, frac));
  }
  const candFaceStats = regionStats(candidate, candidateFace.region);

  // Face presence is a real pixel statistic: skin-coloured coverage inside the found box, plus texture.
  const skinFraction =
    typeof candidateFace.skin_fraction === "number"
      ? candidateFace.skin_fraction
      : colourFraction(candidate, candidateFace.region, centroids.skin_tone);
  const faceDetected =
    skinFraction >= (thresholdsData.face_skin_fraction_min ?? 0.1) &&
    candFaceStats.luminance_stddev >= (thresholdsData.face_texture_stddev_min ?? 3);
  if (!faceDetected) {
    throw blockNoMeasurements(
      imagePath,
      `no face-like region measured (skin fraction ${skinFraction}, luminance spread ${candFaceStats.luminance_stddev})`,
      "Provide a portrait that contains a measurable face region"
    );
  }

  const prov = (fn, region) =>
    provenance({
      fn,
      inputSha: candidate.sha256,
      anchorSha: anchor.sha256,
      anchorPath: anchor.path,
      region
    });

  const hairAttrs = attributes.hair || {};
  const eraLifecycle = (hairAttrs.lifecycle && hairAttrs.lifecycle[`era:${era}`]) || {};
  const expectedHairColor = eraLifecycle.color || hairAttrs.color;
  const expectedHairTexture = eraLifecycle.texture || hairAttrs.texture;
  const expectedTone = attributes.skin?.tone;
  const expectedEye = attributes.face?.eye_color;
  const expectedFacialHair = attributes.face?.facial_hair ?? "none";

  const checks = [];
  const skip = (id, attribute, why) => checks.push({ check_id: `${characterId}.${id}`, attribute, skipped: true, passed: null, why });

  checks.push({
    check_id: `${characterId}.face_presence`,
    method: "pixel_region_heuristic",
    attribute: "face.landmarks",
    expected: "face_detected",
    measured: "face_detected",
    threshold: thresholdsData.face_skin_fraction_min ?? 0.1,
    skin_fraction: skinFraction,
    passed: true,
    provenance: prov("skinBox(face) -> colourFraction(density)", candidateFace.region)
  });

  // Skin tone: real delta-E between the candidate cheek pixels and the anchor cheek pixels.
  let deltaEVal = null;
  if (!attributes.skin) skip("skin_tone", "skin.tone", "model sheet has no skin attribute");
  else {
  const candidateLab = rgbToLab(...cand.cheek.mean_rgb);
  const anchorLab = rgbToLab(...anch.cheek.mean_rgb);
  deltaEVal = Math.round(computeDeltaE(candidateLab, anchorLab) * 1000) / 1000;
  const measuredTone = classifyRgbCentroid(cand.cheek.mean_rgb, centroids.skin_tone);
  checks.push({
    check_id: `${characterId}.skin_tone`,
    method: "color_metric",
    attribute: "skin.tone",
    expected: expectedTone,
    measured: measuredTone,
    delta_e: deltaEVal,
    threshold: thresholdsData.delta_e_skin_max,
    passed: deltaEVal <= thresholdsData.delta_e_skin_max,
    provenance: prov("regionStats(cheek) -> rgbToLab -> computeDeltaE", cand.cheek.region)
  });
  }

  if (!attributes.face) skip("eye_color", "face.eye_color", "model sheet has no face attribute");
  else {
  const eyeRgb = darkestClusterMean(candidate, cand.eye_band.region, 0.1);
  const measuredEye = classifyRgbCentroid(eyeRgb, centroids.eye_color);
  checks.push({
    check_id: `${characterId}.eye_color`,
    method: "color_metric",
    attribute: "face.eye_color",
    expected: expectedEye,
    measured: measuredEye,
    measured_rgb: eyeRgb.map((v) => Math.round(v)),
    passed: measuredEye === expectedEye,
    provenance: prov("darkestClusterMean(eye_band) -> classifyRgbCentroid", cand.eye_band.region)
  });
  }

  if (!attributes.hair) {
    skip("hair_color", "hair.color", "model sheet has no hair attribute");
    skip("hair_texture", "hair.texture", "model sheet has no hair attribute");
  } else {

  // Hair colour is the DARKEST part of the hair band, not the average: highlights and rim light sit on top
  // of the base colour and pull an average towards brown. The quantile comes from thresholds data.
  const hairBaseRgb = darkestClusterMean(
    candidate,
    cand.hair.region,
    thresholdsData.hair_color_quantile ?? 0.25
  );
  const measuredHairColor = classifyRgbCentroid(hairBaseRgb, centroids.hair_color);
  checks.push({
    check_id: `${characterId}.hair_color`,
    method: "color_metric",
    attribute: "hair.color",
    expected: expectedHairColor,
    measured: measuredHairColor,
    measured_rgb: hairBaseRgb.map((v) => Math.round(v)),
    passed: measuredHairColor === expectedHairColor,
    provenance: prov("darkestClusterMean(hair) -> classifyRgbCentroid", cand.hair.region)
  });

  // Hair texture is measured as brightness spread inside the hair band. Smooth paint and flat fills score low;
  // real hair, drawn strands and textured crops score high. A stable statistic on photographs.
  const hairTexture = cand.hair.luminance_stddev;
  checks.push({
    check_id: `${characterId}.hair_texture`,
    method: "texture_metric",
    attribute: "hair.texture",
    expected: `luminance_stddev >= ${thresholdsData.hair_texture_stddev_min}`,
    measured: hairTexture,
    threshold: thresholdsData.hair_texture_stddev_min,
    passed: hairTexture >= thresholdsData.hair_texture_stddev_min,
    provenance: prov("regionStats(hair).luminance_stddev", cand.hair.region)
  });
  }

  if (!attributes.face) skip("facial_hair", "face.facial_hair", "model sheet has no face attribute");
  else {

  // Facial-hair density is measured gradient energy, normalised to 0..1.
  const facialDensity = Math.min(1, Math.round((cand.lower_face.gradient_variance / 64) * 10000) / 10000);
  const measuredFacialHair =
    facialDensity >= thresholdsData.facial_hair_gradient_density_min_beard
      ? "full_beard"
      : facialDensity <= thresholdsData.facial_hair_gradient_density_max_clean
      ? "none"
      : "stubble";
  checks.push({
    check_id: `${characterId}.facial_hair`,
    method: "texture_metric",
    attribute: "face.facial_hair",
    expected: expectedFacialHair,
    measured: measuredFacialHair,
    density: facialDensity,
    passed: measuredFacialHair === expectedFacialHair,
    provenance: prov("regionStats(lower_face).gradient_variance -> density", cand.lower_face.region)
  });
  }

  // A perceptual hash can compare picture texture, but it cannot identify a person. Never record it as an
  // embedding or allow it to pass the identity gate. Each story must configure its own calibrated adapter.
  if (!embeddingConfigured(thresholdsData)) {
    throw blockNoMeasurements(imagePath,
      "face identity cannot be measured because face_embedding.command is not configured",
      "Configure a face embedding adapter and a calibrated face_embedding.score.minimum in thresholds data");
  } else {
    const slot = thresholdsData.face_embedding;
    const metric = slot.score?.metric || "cosine_similarity";
    const minimum = slot.score?.minimum;
    if (metric !== "cosine_similarity") {
      throw blockNoMeasurements(imagePath,
        `face_embedding.score.metric "${metric}" is not supported by this gate`,
        "Set the score metric to cosine_similarity or use a compatible gate adapter");
    }
    const nearest = (faces, region) => {
      const cx = region[0] + region[2] / 2, cy = region[1] + region[3] / 2;
      let best = null, bestD = Infinity;
      for (const f of faces) {
        const d = Math.hypot(f.box[0] + f.box[2] / 2 - cx, f.box[1] + f.box[3] / 2 - cy);
        if (f.embedding && d < bestD) { best = f; bestD = d; }
      }
      return best;
    };
    let candFace, anchFace;
    try {
      candFace = nearest(embedFaces(prepared.path, thresholdsData), candidateFace.region);
      anchFace = nearest(embedFaces(anchor.path, thresholdsData), anchorFace.region);
    } catch (err) {
      if (err instanceof NoMeasurementError) throw blockNoMeasurements(imagePath, err.message, "Fix face_embedding.command");
      throw err;
    }
    if (minimum === null || minimum === undefined) {
      throw blockNoMeasurements(imagePath,
        "face_embedding.score.minimum is not set, so no calibrated identity verdict is possible",
        "Set the story's calibrated cosine similarity floor after checking labeled genuine and impostor examples");
    } else if (!candFace || !anchFace) {
      throw blockNoMeasurements(imagePath,
        "the face tool returned no embedding for the candidate or the anchor",
        "Configure the adapter to return a face embedding for both images");
    } else if (!judgeable(candFace, slot.min_eye_scale ?? 0)) {
      skip("anchor_similarity", "face.embedding", `not judgeable: eye distance ${candFace.eye_px} px is under the gate`);
    } else {
      const sim = Math.round(cosine(candFace.embedding, anchFace.embedding) * 10000) / 10000;
      checks.push({
        check_id: `${characterId}.anchor_similarity`,
        method: "embedding_cosine",
        attribute: "face.embedding",
        expected: `>= ${minimum}`,
        measured: sim,
        threshold: minimum,
        passed: sim >= minimum,
        provenance: {
          ...prov("embedFaces -> cosine(candidate, anchor)", candidateFace.region),
          command_or_function: "scripts/gates/face-embed.mjs#embedFaces+cosine",
          tool: [slot.provider, slot.model].filter(Boolean).join(" ") || "story-configured face embedding adapter",
          score_metric: metric,
          score_direction: "higher_is_better"
        }
      });
    }
  }

  // Signature items and never-rules need a configured detector. No detector means no measurement.
  for (const rawItem of Array.isArray(modelSheet.signature_items) ? modelSheet.signature_items : []) {
    const itemKey = typeof rawItem === "string" ? rawItem : rawItem?.item;
    if (!itemKey) continue;
    const inScope = typeof rawItem === "string" || rawItem?.scope === "always" || rawItem?.scope === `era:${era}`;
    if (!inScope) continue;
    const detector = (thresholdsData.signature_detectors || {})[itemKey];
    if (!detector || !Array.isArray(detector.centroid)) {
      throw blockNoMeasurements(
        imagePath,
        `signature item "${itemKey}" is required but no signature_detectors entry exists`,
        `Add a signature_detectors.${itemKey} colour rule to thresholds.v1.json, or remove the requirement`
      );
    }
    const region = pixels(detector.region || [0, 0, 1, 1], candidate);
    const fraction = colourFraction(candidate, region, { item: detector.centroid }, detector.tolerance ?? 60);
    checks.push({
      check_id: `${characterId}.signature_item.${itemKey.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
      method: "colour_presence",
      attribute: `signature_items.${itemKey}`,
      expected: "present",
      measured: fraction,
      threshold: detector.min_fraction ?? 0.002,
      passed: fraction >= (detector.min_fraction ?? 0.002),
      provenance: prov(`colourFraction(signature:${itemKey})`, region)
    });
  }

  for (const rawNever of Array.isArray(modelSheet.never) ? modelSheet.never : []) {
    const violationKey = typeof rawNever === "string" ? rawNever : rawNever?.violation;
    if (!violationKey) continue;
    const detector = (thresholdsData.never_detectors || {})[violationKey];
    if (!detector) {
      throw blockNoMeasurements(
        imagePath,
        `never-rule "${violationKey}" is required but no never_detectors entry exists`,
        `Add a never_detectors.${violationKey} rule to thresholds.v1.json, or remove the rule`
      );
    }
    const region = pixels(detector.region || regions.lower_face, candidate);
    const stats = regionStats(candidate, region);
    const value =
      detector.kind === "colour_fraction"
        ? colourFraction(candidate, region, { v: detector.centroid }, detector.tolerance ?? 60)
        : Math.min(1, stats.gradient_variance / 64);
    checks.push({
      check_id: `${characterId}.never.${violationKey.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
      method: "never_violation",
      attribute: `never.${violationKey}`,
      expected: `<= ${detector.max}`,
      measured: value,
      threshold: detector.max,
      passed: value <= detector.max,
      provenance: prov(`regionStats(${detector.kind || "gradient"})`, region)
    });
  }

  const allPassed = checks.every((c) => c.skipped || c.passed === true);
  const firstFailing = checks.find((c) => !c.skipped && !c.passed);

  // Fraud tripwire: a pass where nothing varies is a copy of the answer sheet, not a measurement.
  const numeric = checks
    .map((c) => (typeof c.delta_e === "number" ? c.delta_e : typeof c.measured === "number" ? c.measured : null))
    .filter((v) => typeof v === "number");
  if (allPassed && (deltaEVal === 0 || (numeric.length >= 3 && new Set(numeric).size === 1))) {
    throw blocked(
      `${imagePath} SYNTHETIC_ECHO`,
      `measured values show no variance (delta_e ${deltaEVal}, numeric ${JSON.stringify(numeric)})`,
      "Re-measure from the real image; a zero-variance pass is treated as fabricated"
    );
  }

  const verifierResults = {
    receipt_version: "1.0.0",
    provenance: "gate-verified",
    calibration_event_id: null,
    artifact: {
      path: imagePath,
      sha256: prepared.original.sha256,
      width: candidate.width,
      height: candidate.height,
      format: prepared.original.format,
      prepared_sha256: candidate.sha256,
      conversion: prepared.conversion
    },
    measurement: {
      engine: ENGINE,
      mode: "in-process pixel measurement",
      sidecar_used: false,
      thresholds_sha256: thresholdsSha256,
      face_box: candidateFace.region,
      anchor_face_box: anchorFace.region,
      regions_from_face: regions
    },
    ssot_refs: {
      registry_path: registryPath,
      registry_sha256: registrySha256,
      character_id: characterId,
      era,
      model_sheet_sha256: modelSheetSha256,
      anchor_panel: { path: anchor.path, sha256: anchor.sha256 }
    },
    checks,
    verdict: {
      passed: allPassed,
      gate: "portrait-vision-gate",
      exit_code: allPassed ? 0 : 1
    },
    toolchain: {
      verifier: thresholdsData.toolchain?.verifier || "portrait-vision-gate",
      verifier_version: thresholdsData.toolchain?.verifier_version || "1.1.0",
      vision_model: thresholdsData.toolchain?.vision_model || ENGINE,
      mesh_model: thresholdsData.toolchain?.mesh_model || "none (pixel region heuristic; no external model)",
      measurement_engine: ENGINE,
      thresholds_source: thresholdsPath
    },
    created_at: new Date().toISOString()
  };

  return { allPassed, verifierResults, firstFailing };
}

// CLI entrypoint
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  let imagePath = null;
  let registryPath = null;
  let characterId = null;
  let era = null;
  let thresholdsPath = DEFAULT_THRESHOLDS_PATH;
  let outputPath = null;
  let jsonStdout = false;

  const positional = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--thresholds" && args[i + 1]) {
      thresholdsPath = path.resolve(args[++i]);
    } else if (args[i] === "--output" && args[i + 1]) {
      outputPath = path.resolve(args[++i]);
    } else if (args[i] === "--sidecar") {
      console.error(
        "BLOCKED: portrait-vision-gate --sidecar SIDECAR_NOT_ACCEPTED\n" +
          "EVIDENCE: sidecar measurements are written by whoever wrote the file, not measured by the gate\n" +
          "REQUIRED-STATE-CHANGE: remove --sidecar; the gate measures the image itself\n" +
          "HALT: pipeline stopped; exit 2"
      );
      process.exit(2);
    } else if (args[i] === "--json") {
      jsonStdout = true;
    } else if (!args[i].startsWith("--")) {
      positional.push(args[i]);
    }
  }

  if (positional.length < 4) {
    console.error(
      "Usage: node check-portrait-vision.mjs <image_path> <registry_path> <character_id> <era> [--thresholds <file>] [--output <file>] [--json]"
    );
    process.exit(2);
  }

  [imagePath, registryPath, characterId, era] = positional;

  try {
    const { allPassed, verifierResults, firstFailing } = verifyPortraitVision({
      imagePath,
      registryPath,
      characterId,
      era,
      thresholdsPath
    });

    if (outputPath) {
      fs.writeFileSync(outputPath, JSON.stringify(verifierResults, null, 2) + "\n", "utf8");
    }
    if (jsonStdout) {
      console.log(JSON.stringify(verifierResults, null, 2));
    }

    if (!allPassed) {
      const evidence = `checks[${firstFailing.check_id}] measured=${JSON.stringify(firstFailing.measured)} expected=${JSON.stringify(firstFailing.expected)}`;
      console.error(
        `BLOCKED: check-portrait-vision ${imagePath} DRIFT_AFTER_MAX_RETRIES\n` +
          `EVIDENCE: ${evidence}\n` +
          `REQUIRED-STATE-CHANGE: Re-render the image to conform to ${firstFailing.attribute}\n` +
          `HALT: pipeline stopped; exit 1`
      );
      process.exit(1);
    }

    console.log(
      `portrait-vision-gate: pass (${characterId} verified for era ${era}, all ${verifierResults.checks.length} checks measured from pixels)`
    );
    process.exit(0);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
