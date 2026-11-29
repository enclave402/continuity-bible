/**
 * What this is: Tests for the image check rules.
 * Why it exists: Each tool must use the same shapes.
 * How to use it: Run this test file with Node.
 * Next step: Add a test for each new rule.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { validate } from "../scripts/lib.mjs";
import {
  CONTRACT_SCHEMA,
  validateCheckRequest,
  validateCheckVerdict,
  validateHumanDecision,
  isBibleVersionCompatible,
  checkBibleCompatibility,
} from "../scripts/gates/image-check-contract.mjs";

const fixture = JSON.parse(fs.readFileSync(path.resolve("test/fixtures/image-check-contract/valid-records.json"), "utf8"));
const clone = (value) => structuredClone(value);
const provenance = fixture.verdict.provenance;

test("valid request, verdict, and human decision satisfy schemas and evaluator", () => {
  const schemaFor = (name) => ({ ...CONTRACT_SCHEMA, $ref: `#/$defs/${name}` });
  assert.deepEqual(validate(schemaFor("CheckRequest"), fixture.request), []);
  assert.deepEqual(validate(schemaFor("CheckVerdict"), fixture.verdict), []);
  assert.deepEqual(validate(schemaFor("HumanDecision"), fixture.decision), []);
  assert.equal(validateCheckRequest(fixture.request), fixture.request);
  assert.equal(validateCheckVerdict(fixture.request, fixture.verdict), fixture.verdict);
  assert.equal(validateHumanDecision(fixture.decision, provenance), fixture.decision);
});

test("malformed request, verdict, and human decision are rejected", () => {
  const request = clone(fixture.request);
  delete request.candidate_path;
  assert.throws(() => validateCheckRequest(request), /missing candidate_path/);

  const verdict = clone(fixture.verdict);
  verdict.confidence = 1.1;
  assert.throws(() => validateCheckVerdict(fixture.request, verdict), /above 1/);

  const decision = clone(fixture.decision);
  decision.action = "update_bible";
  assert.throws(() => validateHumanDecision(decision, provenance), /must be one of/);
});

test("findings must contain each required rule exactly once and no unknown IDs", () => {
  const missing = clone(fixture.verdict);
  missing.findings.pop();
  assert.throws(() => validateCheckVerdict(fixture.request, missing), /missing finding for rule: fabric-texture/);

  const duplicate = clone(fixture.verdict);
  duplicate.findings[1] = { ...duplicate.findings[0] };
  assert.throws(() => validateCheckVerdict(fixture.request, duplicate), /duplicate finding for rule: face-shape/);

  const unknown = clone(fixture.verdict);
  unknown.findings[1].rule_id = "invented-rule";
  assert.throws(() => validateCheckVerdict(fixture.request, unknown), /unknown rule id: invented-rule/);
});

test("pass cannot contain a failed hard rule", () => {
  const verdict = clone(fixture.verdict);
  verdict.findings[0].passed = false;
  assert.throws(() => validateCheckVerdict(fixture.request, verdict), /hard rule failed: face-shape/);
});

test("human decisions are bound to candidate, reference, rules and Bible version", () => {
  const decision = clone(fixture.decision);
  assert.throws(() => validateHumanDecision(decision, { ...provenance, candidate_hash: "d".repeat(64) }), /candidate_hash/);
  assert.throws(() => validateHumanDecision(decision, { ...provenance, reference_hash: "d".repeat(64) }), /reference_hash/);
  assert.throws(() => validateHumanDecision(decision, { ...provenance, rules_hash: "d".repeat(64) }), /rules_hash/);
  assert.throws(() => validateHumanDecision(decision, { ...provenance, bible_version: "2.0.0" }), /bible_version/);
});

test("bibleVersion compatibility is same-major and rejects malformed versions", () => {
  assert.equal(isBibleVersionCompatible("1.0.0", "1.8.2"), true);
  assert.equal(isBibleVersionCompatible("1.0.0", "2.0.0"), false);
  assert.throws(() => isBibleVersionCompatible("1.0", "1.0.0"), /expected MAJOR.MINOR.PATCH/);
  assert.deepEqual(checkBibleCompatibility("1.0.0"), {
    compatible: true, pinned: "1.0.0", current: "1.0.0", rule: "same-major",
  });
  assert.throws(() => checkBibleCompatibility("2.0.0"), /Incompatible bibleVersion/);
});
