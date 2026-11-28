#!/usr/bin/env node
/**
 * What this is: The calibrate tool for the gate thresholds. It computes every limit from real pictures.
 * Why it exists: Limits copied from test pictures are wrong for photographs.
 * How to use it: node scripts/gates/calibrate-thresholds.mjs <manifest.json> [--out <file>]
 * Next step: Paste the proposed values into thresholds.v1.json. Then re-lock its hash.
 * Governance: continuity-bible framework SSOT.
 *
 * ROLE: Threshold calibration from a real probe set. Produces a receipt that names every picture by hash.
 * READS LIKE: A bench calibration sheet: measured values, margin, proposed limits, who and what was used.
 * COMPANION: check-portrait-vision.mjs, thresholds.v1.json, integrity-rules.json.
 * DO NOT: Never invent a value. Every proposed limit is arithmetic on measured numbers and a stated margin.
 *
 * Plain explanation for an 8th grader:
 * The gate has limits, like "skin colour must be within 12". Those limits were set using drawn test
 * pictures. This script looks at real photos, measures them, and works out limits that real photos can
 * actually meet. It writes down every number it saw and how it did the maths, so anyone can check it.
 *
 * Manifest shape:
 * {
 *   "registry": "/abs/path/model-sheet.json",
 *   "margin": { "max": 1.3, "min": 0.75 },
 *   "characters": {
 *     "founder": { "anchor": "/abs/anchor.png", "candidates": ["/abs/one.png", "/abs/two.png"] }
 *   }
 * }
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { verifyPortraitVision } from "./check-portrait-vision.mjs";

const CHECK_METRICS = {
  "skin.tone": { key: "delta_e", kind: "max", threshold: "delta_e_skin_max", round: 1 },
  "hair.texture": { key: "measured", kind: "min", threshold: "hair_texture_stddev_min", round: 1 },
  "face.embedding": { key: "measured", kind: "min", threshold: "face_embedding.score.minimum", round: 4 }
};

function sha256File(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function propose(values, kind, margin) {
  if (!values.length) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const proposed = kind === "max" ? max * margin.max : min * margin.min;
  return { observed_min: min, observed_max: max, observed_mean: Math.round(mean * 1000) / 1000, proposed };
}

export function calibrate(manifest, options = {}) {
  const margin = { max: manifest.margin?.max ?? 1.3, min: manifest.margin?.min ?? 0.75 };
  const receipts = [];
  const samples = {};
  const failures = [];

  for (const [characterId, cfg] of Object.entries(manifest.characters || {})) {
    const candidates = Array.isArray(cfg.candidates) ? cfg.candidates : [cfg.candidate].filter(Boolean);
    for (const candidatePath of candidates) {
      const input = {
        imagePath: candidatePath,
        registryPath: manifest.registry,
        characterId,
        era: cfg.era || "2026",
        thresholdsPath: options.thresholdsPath
      };
      let result;
      try {
        result = verifyPortraitVision(input);
      } catch (err) {
        failures.push({ character: characterId, image_name: path.basename(candidatePath), error: String(err.message || err) });
        continue;
      }
      const { verifierResults } = result;
      receipts.push({
        character: characterId,
        image_name: path.basename(candidatePath),
        sha256: verifierResults.artifact.sha256,
        face_box: verifierResults.measurement.face_box
      });
      for (const check of verifierResults.checks) {
        const spec = CHECK_METRICS[check.attribute];
        if (!spec) continue;
        const value = check[spec.key];
        if (typeof value !== "number" || !Number.isFinite(value)) continue;
        const list = samples[spec.threshold] || [];
        list.push(value);
        samples[spec.threshold] = list;
      }
    }
  }

  // Identity needs a negative control. Without a different person, an "identity lock" cannot be set
  // honestly: the number would be untested. Impostors are measured the same way and kept separate.
  let identity = null;
  const impostorValues = [];
  const impostorFailures = [];
  for (const rawImpostor of Array.isArray(manifest.impostors) ? manifest.impostors : []) {
    const impPath = typeof rawImpostor === "string" ? rawImpostor : rawImpostor?.path;
    if (!impPath) continue;
    const characterId = Object.keys(manifest.characters || {})[0];
    const cfg = manifest.characters[characterId];
    try {
      const { verifierResults } = verifyPortraitVision({
        imagePath: impPath,
        registryPath: manifest.registry,
        characterId,
        era: cfg?.era || "2026",
        thresholdsPath: options.thresholdsPath
      });
      const check = verifierResults.checks.find((c) => c.attribute === "face.embedding");
      if (check && typeof check.measured === "number") {
        impostorValues.push(check.measured);
        receipts.push({ character: "impostor", image_name: path.basename(impPath), sha256: verifierResults.artifact.sha256, face_box: verifierResults.measurement.face_box });
      }
    } catch (err) {
      impostorFailures.push({ image_name: path.basename(impPath), error: String(err.message || err) });
    }
  }
  const genuineValues = samples["face_embedding.score.minimum"] || [];
  if (impostorValues.length && genuineValues.length) {
    const genuineMin = Math.min(...genuineValues);
    const impostorMax = Math.max(...impostorValues);
    if (genuineMin > impostorMax) {
      identity = {
        genuine_values: genuineValues.map((v) => Math.round(v * 10000) / 10000),
        impostor_values: impostorValues.map((v) => Math.round(v * 10000) / 10000),
        genuine_min: genuineMin,
        impostor_max: impostorMax,
        proposed: Math.round(((genuineMin + impostorMax) / 2) * 10000) / 10000,
        score_meaning: "cosine similarity; higher means more alike",
        method: "midpoint between the lowest same-person score and the highest different-person score"
      };
    } else {
      identity = {
        genuine_values: genuineValues,
        impostor_values: impostorValues,
        separates: false,
        note: "the configured face embedding does not separate these pictures; no identity limit is proposed"
      };
    }
  } else {
    identity = {
      separates: false,
      note: "no different-person picture was supplied, so no identity limit is proposed"
    };
  }

  const proposals = {};
  for (const [thresholdName, values] of Object.entries(samples)) {
    if (thresholdName === "face_embedding.score.minimum") continue; // identity needs both genuine and impostor scores
    const kind = thresholdName === "hair_texture_stddev_min" ? "min" : "max";
    const p = propose(values, kind, margin);
    if (p) {
      proposals[thresholdName] = {
        kind,
        observed: values.map((v) => Math.round(v * 1000) / 1000),
        ...p,
        proposed: Math.round(p.proposed * 10) / 10
      };
    }
  }
  if (identity && Number.isFinite(identity.proposed)) {
    proposals["face_embedding.score.minimum"] = {
      kind: "min",
      score_meaning: "cosine similarity; higher means more alike",
      observed: [...(identity.genuine_values || []), ...(identity.impostor_values || [])],
      proposed: identity.proposed
    };
  }

  return {
    calibration_version: "1.0.0",
    script: "scripts/gates/calibrate-thresholds.mjs",
    computed_at: new Date().toISOString(),
    margin,
    registry: { name: path.basename(manifest.registry), sha256: fs.existsSync(manifest.registry) ? sha256File(manifest.registry) : null },
    probes: receipts,
    unreadable: failures,
    unreadable_impostors: impostorFailures,
    identity,
    proposals,
    method:
      "For a maximum limit: proposed = observed_max * margin.max. For a minimum limit: proposed = observed_min * margin.min. " +
      "Values are the gate's own checks, so they carry the same provenance."
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const args = process.argv.slice(2);
  const manifestPath = args.find((a) => !a.startsWith("--"));
  if (!manifestPath) {
    console.error("Usage: node calibrate-thresholds.mjs <manifest.json> [--out <file>]");
    process.exit(2);
  }
  const outIdx = args.indexOf("--out");
  const outPath = outIdx >= 0 ? args[outIdx + 1] : null;
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const report = calibrate(manifest);
  const text = JSON.stringify(report, null, 2);
  if (outPath) {
    fs.writeFileSync(outPath, text + "\n");
    console.log(`calibration: wrote ${outPath}`);
  } else {
    console.log(text);
  }
  const names = Object.keys(report.proposals);
  for (const name of names) {
    console.log(`  ${name}: proposed ${report.proposals[name].proposed} (observed ${report.proposals[name].observed_min}..${report.proposals[name].observed_max})`);
  }
  if (report.unreadable.length) {
    console.log(`  unreadable probes: ${report.unreadable.length}`);
  }
}
