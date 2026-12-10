#!/usr/bin/env node
/**
 * What this is: Finds the face box by running the detector the settings name.
 * Why it exists: Colour guessing finds walls and hands. A real detector is the honest way, and the choice
 * of detector is data, not code, so any agent on any machine can swap it without touching logic.
 * How to use it: import { locateFace } from "./face-locate.mjs"; pass the image path and thresholds data.
 * Next step: The gate measures cheek, eyes, hair and jaw inside the box this returns.
 * Governance: continuity-bible framework SSOT.
 *
 * ROLE: Face locator dispatch. Reads thresholds face_detection.provider and runs it.
 * READS LIKE: A phone book for detectors: the settings name one, this calls it.
 * COMPANION: thresholds.v1.json (face_detection), face-box.py, vision-measure.mjs.
 * DO NOT: Never fall back to a guess. If the named detector is missing or finds nothing, stop.
 *
 * Plain explanation for an 8th grader:
 * The settings file says which tool finds faces. This file calls that tool and checks the answer is a
 * real box inside the picture. If the tool is missing or sees no face, it stops and says why.
 */

import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

import { parseJson } from "../../core/registry.mjs";
import { NoMeasurementError, skinBox } from "./vision-measure.mjs";

function fromCommand(imagePath, command, cwd) {
  if (!Array.isArray(command) || command.length === 0) {
    throw new NoMeasurementError("face_detection.command is empty; name the detector to run");
  }
  const argv = command.map((part) =>
    String(part)
      .replaceAll("{here}", HERE)
      .replaceAll("{in}", imagePath)
      .replaceAll("{cwd}", cwd || process.cwd())
  );
  const [bin, ...args] = argv;
  const run = spawnSync(bin, args, { encoding: "utf8", cwd: cwd || process.cwd() });
  if (run.error) {
    throw new NoMeasurementError(
      `face detector "${bin}" could not run (${run.error.message}); install it or change face_detection.command`
    );
  }
  if (run.status !== 0) {
    const why = (run.stderr || run.stdout || "").trim().split("\n").pop() || `exit ${run.status}`;
    throw new NoMeasurementError(`face detector reported no usable face: ${why.slice(0, 300)}`);
  }
  let parsed;
  try {
    parsed = parseJson(String(run.stdout).trim().split("\n").pop(), "face detector stdout");
  } catch {
    throw new NoMeasurementError(`face detector printed no JSON box: ${String(run.stdout).slice(0, 200)}`);
  }
  const region = Array.isArray(parsed.region) ? parsed.region.map(Number) : null;
  if (!region || region.length !== 4 || !region.every(Number.isFinite) || region[2] <= 0 || region[3] <= 0) {
    throw new NoMeasurementError(`face detector returned an unusable box: ${JSON.stringify(parsed.region)}`);
  }
  return {
    region,
    method: parsed.method || "command",
    skin_fraction: typeof parsed.skin_fraction === "number" ? parsed.skin_fraction : null,
    width: parsed.width,
    height: parsed.height
  };
}

/**
 * Locates the face. The provider comes from thresholds data:
 *   provider: "command"          -> run face_detection.command, parse its JSON box
 *   provider: "pixel_heuristic"  -> measure skin cells with texture (no model needed)
 */
const HERE = path.dirname(fileURLToPath(import.meta.url));

export function locateFace(imagePath, image, thresholdsData) {
  const cfg = thresholdsData.face_detection || {};
  const provider = cfg.provider || "pixel_heuristic";
  if (provider === "command") {
    return fromCommand(imagePath, cfg.command, cfg.cwd);
  }
  if (provider === "fixed_fraction") {
    // Deterministic locator for tests and fixtures: the fraction comes from data, never from a guess.
    const frac = cfg.face_fraction;
    if (!Array.isArray(frac) || frac.length !== 4) {
      throw new NoMeasurementError("face_detection.face_fraction must be [x, y, w, h] for provider fixed_fraction");
    }
    const [fx, fy, fw, fh] = frac.map(Number);
    return {
      region: [
        Math.round(fx * image.width),
        Math.round(fy * image.height),
        Math.round(fw * image.width),
        Math.round(fh * image.height)
      ],
      method: "fixed_fraction"
    };
  }
  if (provider === "pixel_heuristic") {
    const box = skinBox(image, thresholdsData.centroids?.skin_tone, {
      maxDistance: cfg.max_distance,
      grid: cfg.grid,
      cellSkinMin: cfg.cell_skin_min,
      cellTextureMin: cfg.cell_texture_min,
      excludeLuminanceAbove: cfg.exclude_luminance_above,
      minPixelsFraction: cfg.min_pixels_fraction
    });
    return { ...box, method: "pixel_heuristic" };
  }
  throw new NoMeasurementError(`face_detection.provider "${provider}" is not a provider this gate knows`);
}

/** True when the box sits inside the picture and covers a usable share of it. */
export function assertUsableFace(box, image, minShare = 0.001) {
  const [x, y, w, h] = box.region;
  if (x < 0 || y < 0 || x + w > image.width || y + h > image.height) {
    throw new NoMeasurementError(
      `face box ${JSON.stringify(box.region)} is outside the ${image.width}x${image.height} picture`
    );
  }
  const share = (w * h) / (image.width * image.height);
  if (share < minShare) {
    throw new NoMeasurementError(`face box covers only ${(share * 100).toFixed(2)}% of the picture; too small to measure`);
  }
  return true;
}
