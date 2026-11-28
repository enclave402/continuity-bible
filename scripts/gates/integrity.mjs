#!/usr/bin/env node
/**
 * What this is: The integrity rules checks for a picture receipt.
 * Why it exists: A receipt must be replayable. Numbers that nobody measured are fraud.
 * How to use it: Import the checks, or run verify-receipt.mjs on a minted receipt.
 * Next step: Run node scripts/gates/verify-receipt.mjs <receipt.json>.
 * Governance: continuity-bible framework SSOT.
 *
 * ROLE: Fraud and gaming defences for verification receipts, driven by integrity-rules.json.
 * READS LIKE: Cryptographic replay verifier with structural completeness checks.
 * COMPANION: integrity-rules.json, check-portrait-vision.mjs, vision-measure.mjs, mint-receipt.mjs.
 * DO NOT: Never add a tolerance, limit or allowlist in this file. Put it in integrity-rules.json.
 *
 * Plain explanation for an 8th grader:
 * A receipt says "I measured this picture and here are the numbers". These checks take the picture,
 * measure it again, and compare. If a number was typed by a person instead of measured by the machine,
 * the numbers will not match and the receipt is rejected. No person has to approve anything.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { verifyPortraitVision } from "./check-portrait-vision.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_RULES_PATH = path.join(HERE, "integrity-rules.json");

/** Reads the rules data. Throws when the file is missing so a gate can never run with silent defaults. */
export function loadRules(rulesPath = DEFAULT_RULES_PATH) {
  if (!fs.existsSync(rulesPath)) {
    throw new Error(`integrity rules missing: ${rulesPath}`);
  }
  return JSON.parse(fs.readFileSync(rulesPath, "utf8"));
}

/** Hashes a file. */
export function sha256File(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

/** The numeric content of a check: delta_e when present, else a numeric measured value. */
export function numericOf(check) {
  if (isFiniteNumber(check.delta_e)) return check.delta_e;
  if (isFiniteNumber(check.measured)) return check.measured;
  return null;
}

/** Compares two numbers with the tolerance from the rules file. */
export function numbersMatch(a, b, tolerance) {
  if (!isFiniteNumber(a) || !isFiniteNumber(b)) return false;
  return Math.abs(a - b) <= tolerance;
}

/**
 * Every check must say how it was produced: which function, which tool, which input and anchor
 * hashes, and which pixel box. A check that cannot say this is rejected, never defaulted.
 */
export function validateProvenance(results, rules) {
  const errors = [];
  const code = rules.codes.missing_provenance;
  const checks = Array.isArray(results.checks) ? results.checks : [];
  if (checks.length === 0) {
    errors.push(`${code}: receipt has no checks`);
    return errors;
  }
  if (checks.length > rules.max_checks_per_receipt) {
    errors.push(`${rules.codes.check_inflation}: ${checks.length} checks exceeds ${rules.max_checks_per_receipt}`);
  }
  const { width, height } = results.artifact || {};
  const imageSha = results.artifact?.sha256;
  const anchorSha = results.ssot_refs?.anchor_panel?.sha256;

  for (const check of checks) {
    const id = check.check_id || "(unnamed check)";
    const p = check.provenance;
    if (!p || typeof p !== "object") {
      errors.push(`${code}: ${id} has no provenance`);
      continue;
    }
    const allowedPrefixes = rules.allowed_provenance_prefixes || [rules.allowed_provenance_prefix].filter(Boolean);
    if (typeof p.command_or_function !== "string" || !allowedPrefixes.some((prefix) => p.command_or_function.startsWith(prefix))) {
      errors.push(`${rules.codes.bad_function}: ${id} provenance is "${p.command_or_function}"`);
    }
    if (typeof p.tool !== "string" || p.tool.trim() === "") {
      errors.push(`${code}: ${id} has no tool`);
    }
    if (p.input_sha256 !== imageSha) {
      errors.push(`${code}: ${id} input hash does not match the artifact`);
    }
    if (p.anchor_sha256 !== anchorSha) {
      errors.push(`${code}: ${id} anchor hash does not match the model sheet`);
    }
    if (check.measured === undefined || check.measured === null || check.measured === "") {
      errors.push(`${code}: ${id} has no measured value`);
    }
    if (!Array.isArray(p.region) || p.region.length !== 4 || !p.region.every(isFiniteNumber)) {
      errors.push(`${rules.codes.bad_region}: ${id} region is ${JSON.stringify(p.region)}`);
      continue;
    }
    const [x, y, w, h] = p.region;
    if (w <= 0 || h <= 0 || x < 0 || y < 0 || x + w > width || y + h > height) {
      errors.push(`${rules.codes.bad_region}: ${id} region ${JSON.stringify(p.region)} is outside ${width}x${height}`);
    }
  }
  return errors;
}

/** A picture cannot be its own anchor, and three duplicate numbers mean nobody measured anything. */
export function validateNoEcho(results, rules) {
  const errors = [];
  if (results.artifact?.sha256 && results.artifact.sha256 === results.ssot_refs?.anchor_panel?.sha256) {
    errors.push(`${rules.codes.echo}: the picture is the anchor image`);
  }
  const numbers = (results.checks || []).map(numericOf).filter(isFiniteNumber);
  const distinct = new Set(numbers).size;
  if (numbers.length >= rules.min_distinct_numeric_values && distinct < rules.min_distinct_numeric_values) {
    errors.push(
      `${rules.codes.echo}: ${numbers.length} numeric checks hold only ${distinct} distinct values`
    );
  }
  return errors;
}

/** The toolchain and measurement blocks must be complete and must never say a sidecar was used. */
export function validateToolchain(results, rules) {
  const errors = [];
  for (const field of rules.required_toolchain_fields) {
    if (typeof results.toolchain?.[field] !== "string" || results.toolchain[field].trim() === "") {
      errors.push(`${rules.codes.missing_provenance}: toolchain.${field} is empty`);
    }
  }
  for (const field of rules.required_measurement_fields) {
    if (results.measurement?.[field] === undefined) {
      errors.push(`${rules.codes.missing_provenance}: measurement.${field} is missing`);
    }
  }
  if (results.measurement?.sidecar_used !== false) {
    errors.push(`${rules.codes.sidecar}: measurement.sidecar_used is ${JSON.stringify(results.measurement?.sidecar_used)}`);
  }
  const mode = String(results.measurement?.mode || "").toLowerCase();
  for (const forbidden of rules.forbidden_measurement_modes) {
    if (mode.includes(forbidden)) {
      errors.push(`${rules.codes.sidecar}: measurement.mode is "${results.measurement.mode}"`);
    }
  }
  for (const field of rules.required_verdict_fields) {
    if (results.verdict?.[field] === undefined) {
      errors.push(`${rules.codes.missing_provenance}: verdict.${field} is missing`);
    }
  }
  return errors;
}

/** The thresholds file must be the one the rules file locked, and the one the receipt recorded. */
export function validateThresholdsLock(results, rules, thresholdsPath) {
  const errors = [];
  if (!thresholdsPath || !fs.existsSync(thresholdsPath)) {
    errors.push(`${rules.codes.thresholds_tampered}: thresholds file not found`);
    return errors;
  }
  const actual = sha256File(thresholdsPath);
  const locked = rules.locked_thresholds || {};
  const matches = Object.values(locked).includes(actual);
  if (!matches) {
    errors.push(`${rules.codes.thresholds_tampered}: ${thresholdsPath} hash ${actual} is not locked in integrity-rules.json`);
  }
  if (results.measurement?.thresholds_sha256 !== actual) {
    errors.push(
      `${rules.codes.thresholds_tampered}: receipt recorded ${results.measurement?.thresholds_sha256}, file is ${actual}`
    );
  }
  return errors;
}

/** Compares the checks in a receipt with the checks the engine just produced. */
export function compareChecks(recordedChecks, replayedChecks, rules) {
  const errors = [];
  const code = rules.codes.replay_mismatch;
  const recorded = new Map((recordedChecks || []).map((c) => [c.check_id, c]));
  const replayed = new Map((replayedChecks || []).map((c) => [c.check_id, c]));

  for (const id of recorded.keys()) {
    if (!replayed.has(id)) {
      errors.push(`${code}: ${id} exists in the receipt but the engine does not produce it`);
    }
  }
  for (const id of replayed.keys()) {
    if (!recorded.has(id)) {
      errors.push(`${code}: ${id} is produced by the engine but missing from the receipt`);
    }
  }
  for (const [id, rec] of recorded) {
    const rep = replayed.get(id);
    if (!rep) continue;
    if (String(rec.measured) !== String(rep.measured)) {
      errors.push(`${code}: ${id} measured "${rec.measured}" but the engine measures "${rep.measured}"`);
    }
    const a = numericOf(rec);
    const b = numericOf(rep);
    if (a !== null || b !== null) {
      if (!numbersMatch(a, b, rules.replay_tolerance)) {
        errors.push(`${code}: ${id} numeric value ${a} but the engine measures ${b}`);
      }
    }
    const ra = JSON.stringify(rec.provenance?.region);
    const rb = JSON.stringify(rep.provenance?.region);
    if (ra !== rb) {
      errors.push(`${code}: ${id} region ${ra} but the engine sampled ${rb}`);
    }
  }
  return errors;
}

/**
 * Re-measures the picture and proves the receipt came from that measurement.
 * Returns { ok, errors, replayed }.
 */
export function replayReceipt({ receipt, imagePath, registryPath, era, thresholdsPath, rulesPath = DEFAULT_RULES_PATH }) {
  const rules = loadRules(rulesPath);
  const errors = [];

  if (!receipt || typeof receipt !== "object") {
    throw new Error("receipt is not an object");
  }
  const resolvedImage = imagePath || receipt.artifact?.path;
  const resolvedRegistry = registryPath || receipt.ssot_refs?.registry_path;
  const resolvedEra = era || receipt.ssot_refs?.era || receipt.era;
  const resolvedCharacter = receipt.ssot_refs?.character_id;
  const resolvedThresholds =
    thresholdsPath || path.join(path.dirname(fileURLToPath(import.meta.url)), "thresholds.v1.json");

  if (!resolvedImage || !resolvedRegistry || !resolvedEra || !resolvedCharacter) {
    throw new Error("receipt is missing artifact.path, ssot_refs.registry_path, era or character_id");
  }
  if (!fs.existsSync(resolvedImage)) {
    errors.push(`${rules.codes.artifact_changed}: ${resolvedImage} does not exist`);
    return { ok: false, errors };
  }
  if (receipt.artifact?.sha256 && sha256File(resolvedImage) !== receipt.artifact.sha256) {
    errors.push(`${rules.codes.artifact_changed}: ${resolvedImage} changed after the receipt was minted`);
  }
  if (!fs.existsSync(resolvedRegistry)) {
    errors.push(`${rules.codes.registry_changed}: ${resolvedRegistry} does not exist`);
    return { ok: false, errors };
  }
  if (receipt.ssot_refs?.registry_sha256 && sha256File(resolvedRegistry) !== receipt.ssot_refs.registry_sha256) {
    errors.push(`${rules.codes.registry_changed}: ${resolvedRegistry} changed after the receipt was minted`);
  }

  errors.push(...validateThresholdsLock(receipt, rules, resolvedThresholds));
  errors.push(...validateToolchain(receipt, rules));
  errors.push(...validateProvenance(receipt, rules));
  errors.push(...validateNoEcho(receipt, rules));

  let replayed;
  try {
    replayed = verifyPortraitVision({
      imagePath: resolvedImage,
      registryPath: resolvedRegistry,
      characterId: resolvedCharacter,
      era: resolvedEra,
      thresholdsPath: resolvedThresholds
    });
  } catch (err) {
    errors.push(`${rules.codes.replay_mismatch}: the engine cannot reproduce this receipt: ${err.message}`);
    return { ok: false, errors };
  }

  errors.push(...compareChecks(receipt.checks, replayed.verifierResults.checks, rules));

  if (Boolean(receipt.verdict?.passed) !== Boolean(replayed.allPassed)) {
    errors.push(
      `${rules.codes.replay_mismatch}: receipt verdict ${JSON.stringify(receipt.verdict?.passed)} but the engine says ${replayed.allPassed}`
    );
  }
  if (receipt.artifact?.sha256 !== replayed.verifierResults.artifact.sha256) {
    errors.push(`${rules.codes.artifact_changed}: artifact hash does not match the replayed measurement`);
  }

  return { ok: errors.length === 0, errors, replayed: replayed.verifierResults };
}
