#!/usr/bin/env node
/**
 * What this is: The prepare image step. It turns any delivery into a PNG the engine can read.
 * Why it exists: The pixel engine reads PNG only. Real deliveries arrive as JPEG, WebP, HEIC or TIFF.
 * How to use it: import { prepareImage } from "./prepare-image.mjs"; the gate calls it before measuring.
 * Next step: Run the gate on a JPEG and watch it convert, then measure the converted file.
 * Governance: continuity-bible framework SSOT.
 *
 * ROLE: Format gate + converter dispatcher. Chooses the reader from thresholds data, never from code.
 * READS LIKE: A loading dock: every parcel is opened and checked before it reaches the measuring bench.
 * COMPANION: thresholds.v1.json (input_formats), vision-measure.mjs.
 * DO NOT: Never invent a converter, a format or a default here. If data names no reader, stop and say so.
 *
 * Plain explanation for an 8th grader:
 * The measuring tool only reads one kind of file. Most pictures come in another kind. This file looks at
 * the first bytes of the picture, finds out its real kind, and runs the converter that the settings name.
 * If the settings name no converter, it stops and says which one is missing. It never pretends.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

import { pathExistsFailClosed } from "../../core/registry.mjs";

/** Reads the real format from the first bytes. A file extension is a claim; these bytes are not. */
export function detectFormat(buffer) {
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer.subarray(1, 4).toString("latin1") === "PNG") {
    return "png";
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "jpeg";
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString("latin1") === "RIFF" && buffer.subarray(8, 12).toString("latin1") === "WEBP") {
    return "webp";
  }
  if (buffer.length >= 12 && buffer.subarray(4, 8).toString("latin1") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("latin1");
    if (/^(heic|heix|mif1|msf1)$/.test(brand)) return "heic";
  }
  if (buffer.length >= 4 && (buffer.subarray(0, 4).toString("latin1") === "II*\0" || buffer.subarray(0, 4).toString("latin1") === "MM\0*")) {
    return "tiff";
  }
  return "unknown";
}

function sha256(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

/**
 * Makes the picture readable by the engine.
 *
 * Returns { path, sha256, format, original: {path, sha256, format}, conversion } where `conversion`
 * is null for a PNG and otherwise names the exact command that ran.
 */
export function prepareImage(imagePath, thresholdsData, options = {}) {
  if (!pathExistsFailClosed(imagePath)) throw new Error(`image not found: ${imagePath}`);
  const buffer = fs.readFileSync(imagePath);
  const format = detectFormat(buffer);
  const formats = thresholdsData?.input_formats || {};
  const rule = formats[format];

  if (!rule) {
    throw new Error(
      `format "${format}" has no entry in thresholds input_formats; the gate will not guess a converter`
    );
  }
  if (rule.reader === "builtin") {
    return {
      path: imagePath,
      sha256: sha256(buffer),
      format,
      original: { path: imagePath, sha256: sha256(buffer), format },
      conversion: null
    };
  }
  if (rule.reader !== "external" || !Array.isArray(rule.command) || rule.command.length === 0) {
    throw new Error(`format "${format}" names no usable external reader in thresholds input_formats`);
  }

  const workDir = options.workDir || fs.mkdtempSync(path.join(os.tmpdir(), "bible-prepare-"));
  fs.mkdirSync(workDir, { recursive: true });
  const outPath = path.join(workDir, `${path.basename(imagePath, path.extname(imagePath))}.png`);
  const argv = rule.command.map((part) =>
    String(part).replaceAll("{in}", imagePath).replaceAll("{out}", outPath)
  );
  const [bin, ...args] = argv;
  const run = spawnSync(bin, args, { encoding: "utf8" });
  if (run.error) {
    throw new Error(
      `converter "${bin}" could not run (${run.error.message}); add it to PATH or change input_formats.${format}.command`
    );
  }
  if (run.status !== 0) {
    throw new Error(
      `converter "${argv.join(" ")}" failed with exit ${run.status}: ${(run.stderr || run.stdout || "").trim().slice(0, 300)}`
    );
  }
  if (!pathExistsFailClosed(outPath)) {
    throw new Error(`converter "${argv.join(" ")}" reported success but wrote no file at ${outPath}`);
  }
  const converted = fs.readFileSync(outPath);
  return {
    path: outPath,
    sha256: sha256(converted),
    format: "png",
    original: { path: imagePath, sha256: sha256(buffer), format },
    conversion: { command: argv, from_format: format, prepared_path: outPath, prepared_sha256: sha256(converted) }
  };
}
