#!/usr/bin/env node
/**
 * What this is: Shared shapes for image checks.
 * Why it exists: Each tool must use the same rules.
 * How to use it: Import the check functions.
 * Next step: Pin this file and its schema.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const LIB_PATH = fs.existsSync(path.join(HERE, "lib.mjs")) ? path.join(HERE, "lib.mjs") : path.join(HERE, "../lib.mjs");
const { validate } = await import(pathToFileURL(LIB_PATH).href);
export const CONTRACT_SCHEMA_PATH = [
  path.join(ROOT, "schemas/image-check-contract.v1.schema.json"),
  path.join(ROOT, "scripts/continuity-bible/image-check-contract.v1.schema.json"),
].find((candidate) => fs.existsSync(candidate));
if (!CONTRACT_SCHEMA_PATH) throw new TypeError("No image-check-contract.v1.schema.json was found beside the pinned framework");
export const CONTRACT_SCHEMA = JSON.parse(fs.readFileSync(CONTRACT_SCHEMA_PATH, "utf8"));

function findLocalManifest(manifestPath) {
  return manifestPath || [
    path.join(ROOT, "scripts/sync-manifest.json"),
    path.join(ROOT, "scripts/continuity-bible/sync-manifest.json"),
  ].find((candidate) => fs.existsSync(candidate));
}

const LOCAL_MANIFEST_PATH = findLocalManifest();
if (!LOCAL_MANIFEST_PATH) throw new TypeError("No local Continuity Bible sync manifest was found");
export const BIBLE_VERSION = JSON.parse(fs.readFileSync(LOCAL_MANIFEST_PATH, "utf8")).bibleVersion;

function validateShape(definition, value) {
  const schema = { ...CONTRACT_SCHEMA, $ref: `#/$defs/${definition}` };
  const problems = validate(schema, value);
  if (problems.length) throw new TypeError(`${definition} is invalid: ${problems.join("; ")}`);
}

export function validateCheckRequest(request) {
  validateShape("CheckRequest", request);
  const ids = request.rules.map((rule) => rule.id);
  if (new Set(ids).size !== ids.length) throw new TypeError("CheckRequest has duplicate rule ids");
  return request;
}

export function validateCheckVerdict(request, verdict) {
  validateCheckRequest(request);
  validateShape("CheckVerdict", verdict);
  const required = new Set(request.rules.map((rule) => rule.id));
  const seen = new Set();
  for (const finding of verdict.findings) {
    if (!required.has(finding.rule_id)) throw new TypeError(`CheckVerdict has unknown rule id: ${finding.rule_id}`);
    if (seen.has(finding.rule_id)) throw new TypeError(`CheckVerdict has duplicate finding for rule: ${finding.rule_id}`);
    seen.add(finding.rule_id);
  }
  for (const id of required) if (!seen.has(id)) throw new TypeError(`CheckVerdict is missing finding for rule: ${id}`);
  if (verdict.status === "pass") {
    const rules = new Map(request.rules.map((rule) => [rule.id, rule]));
    const failedHard = verdict.findings.find((finding) => !finding.passed && rules.get(finding.rule_id).severity === "hard");
    if (failedHard) throw new TypeError(`CheckVerdict cannot pass: hard rule failed: ${failedHard.rule_id}`);
  }
  if (verdict.provenance.bible_version !== request.bible_version) throw new TypeError("CheckVerdict bible_version does not match its request");
  return verdict;
}

export function validateHumanDecision(decision, expectedProvenance) {
  validateShape("HumanDecision", decision);
  if (!expectedProvenance || typeof expectedProvenance !== "object") throw new TypeError("Expected provenance is required to validate a human decision");
  for (const key of ["candidate_hash", "reference_hash", "rules_hash", "bible_version"]) {
    if (decision.provenance[key] !== expectedProvenance[key]) throw new TypeError(`HumanDecision is stale: ${key} does not match`);
  }
  return decision;
}

function versionParts(version) {
  if (typeof version !== "string" || !/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/.test(version)) {
    throw new TypeError(`Invalid bibleVersion ${JSON.stringify(version)}; expected MAJOR.MINOR.PATCH`);
  }
  return version.split(".").map(Number);
}

export function isBibleVersionCompatible(pinnedVersion, currentVersion) {
  const [pinnedMajor] = versionParts(pinnedVersion);
  const [currentMajor] = versionParts(currentVersion);
  return pinnedMajor === currentMajor;
}

export function checkBibleCompatibility(pinnedVersion, manifestPath) {
  const localManifestPath = findLocalManifest(manifestPath);
  if (!localManifestPath) throw new TypeError("No local Continuity Bible sync manifest was found");
  const manifest = JSON.parse(fs.readFileSync(localManifestPath, "utf8"));
  const current = manifest.bibleVersion;
  if (!current) throw new TypeError(`No bibleVersion in ${localManifestPath}`);
  if (!isBibleVersionCompatible(pinnedVersion, current)) {
    throw new TypeError(`Incompatible bibleVersion ${pinnedVersion}; this contract supports major ${versionParts(current)[0]}.x`);
  }
  return { compatible: true, pinned: pinnedVersion, current, rule: "same-major" };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes("--test")) {
    const fixturePath = path.join(ROOT, "test/fixtures/image-check-contract/valid-records.json");
    const fixture = JSON.parse(fs.readFileSync(fixturePath, "utf8"));
    validateCheckVerdict(fixture.request, fixture.verdict);
    let rejected = false;
    try {
      const bad = structuredClone(fixture.verdict);
      bad.status = "pass";
      bad.findings = bad.findings.map((f, i) => (i === 0 ? { ...f, passed: false } : f));
      validateCheckVerdict(fixture.request, bad);
    } catch {
      rejected = true;
    }
    if (!rejected) {
      console.error("image-check-contract --test: failed to reject invalid hard-rule pass verdict");
      process.exit(1);
    }
    console.log("image-check-contract --test: pass (valid contract accepted, invalid verdict rejected)");
    process.exit(0);
  }
  console.error("Usage: node scripts/gates/image-check-contract.mjs --test");
  process.exit(2);
}
