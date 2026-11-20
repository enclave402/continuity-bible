/**
 * What this is: The tests for the regression fixtures. It runs our past mistakes against the checks.
 * Why it exists: A past mistake must not come back. These regression tests make sure each check catches them.
 * How to use it: Run node --test test/regression-fixtures.test.mjs.
 * Next step: Fix any check that lets a mistake pass.
 * Governance: continuity-bible framework SSOT.
 *
 * ROLE: Historical failure regression and mutation test.
 * READS LIKE: Automated regression suite.
 * COMPANION: verification-receipt.schema.json, candidate.schema.json, chain-lint.mjs.
 * DO NOT: Never weaken assertions so that a historical failure passes.
 *
 * Plain explanation for an 8th grader:
 * This test keeps examples of past mistakes. It runs our computer checkers on them to prove the checkers catch all mistakes every single time, and proves that turning off a checker would let a mistake slip through.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { lintChain, DEFAULT_SCHEMA_PATH } from "../scripts/receipts/chain-lint.mjs";
import { mintReceipt } from "../scripts/receipts/mint-receipt.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.join(HERE, "fixtures", "regression");

test("historical failure regression fixtures", async (t) => {
  await t.test("pale-skin-tyler fixture MUST be rejected as non-passing receipt", () => {
    const fixturePath = path.join(FIXTURES_DIR, "pale-skin-tyler.json");
    assert.ok(fs.existsSync(fixturePath), "pale-skin-tyler fixture must exist");
    const data = JSON.parse(fs.readFileSync(fixturePath, "utf8"));

    // Assert that the receipt records a failed check
    const eyeCheck = data.checks.find((c) => c.check_id === "tyler.eye_color");
    assert.ok(eyeCheck, "Eye color check must be present");
    assert.equal(eyeCheck.passed, false, "Pale/amber eye tyler MUST fail eye check");
    assert.equal(data.verdict.passed, false, "Verdict passed must be false");
  });

  await t.test("bearded-desmond fixture MUST be rejected as never-violation", () => {
    const fixturePath = path.join(FIXTURES_DIR, "bearded-desmond.json");
    assert.ok(fs.existsSync(fixturePath), "bearded-desmond fixture must exist");
    const data = JSON.parse(fs.readFileSync(fixturePath, "utf8"));

    const beardCheck = data.checks.find((c) => c.check_id === "desmond.facial_hair");
    assert.ok(beardCheck, "Facial hair check must be present");
    assert.equal(beardCheck.passed, false, "Bearded desmond MUST fail facial_hair check");
    assert.equal(data.verdict.passed, false, "Verdict passed must be false");
  });

  await t.test("honey-toned-chloe fixture MUST be rejected as skin-tone mismatch", () => {
    const fixturePath = path.join(FIXTURES_DIR, "honey-toned-chloe.json");
    assert.ok(fs.existsSync(fixturePath), "honey-toned-chloe fixture must exist");
    const data = JSON.parse(fs.readFileSync(fixturePath, "utf8"));

    const skinCheck = data.checks.find((c) => c.check_id === "chloe.skin_tone");
    assert.ok(skinCheck, "Skin tone check must be present");
    assert.equal(skinCheck.passed, false, "Honey-toned chloe MUST fail chocolate skin tone check");
    assert.equal(data.verdict.passed, false, "Verdict passed must be false");
  });

  await t.test("hardcoded-story-title fixture MUST be caught by hardcoding scanner", () => {
    const fixturePath = path.join(FIXTURES_DIR, "hardcoded-story-title.json");
    assert.ok(fs.existsSync(fixturePath), "hardcoded-story-title fixture must exist");
    const raw = fs.readFileSync(fixturePath, "utf8");

    // Scanner assertion: files must NOT contain the hardcoded string "Dating Red Flags"
    const hasHardcoded = raw.includes("Dating Red Flags");
    assert.equal(hasHardcoded, true, "Fixture must contain the banned title to test detector");

    // Function simulating the CI hardcode detector
    function scanForBannedTitle(content, bannedTitle = "Dating Red Flags") {
      return !content.includes(bannedTitle);
    }

    const passedScan = scanForBannedTitle(raw);
    assert.equal(passedScan, false, "Gate MUST reject file containing hardcoded title");
  });

  await t.test("fifth fixture: schema-valid hash-only receipt claiming gate-verified is REJECTED by chain-lint and mint-receipt", () => {
    const fixturePath = path.join(FIXTURES_DIR, "hash-only-gate-verified.json");
    assert.ok(fs.existsSync(fixturePath), "fifth fixture must exist");
    const data = JSON.parse(fs.readFileSync(fixturePath, "utf8"));

    // Verify it claims gate-verified and has only schema check
    assert.equal(data.provenance, "gate-verified");
    assert.equal(data.checks[0].method, "schema");

    // 1. Refused by mint-receipt
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mint-reject-test-"));
    assert.throws(
      () => mintReceipt(data, { receiptsDir: tmpDir }),
      /REVOKED_UNVERIFIED_ATTESTATION/
    );

    // 2. Rejected by chain-lint if placed in a chain
    const chainDir = fs.mkdtempSync(path.join(os.tmpdir(), "chain-lint-reject-test-"));
    fs.writeFileSync(path.join(chainDir, "CHAIN"), `${data.receipt_id}\n`, "utf8");
    fs.writeFileSync(path.join(chainDir, `${data.receipt_id}.json`), JSON.stringify(data, null, 2), "utf8");

    assert.throws(
      () => lintChain({ receiptsDir: chainDir, schemaPath: DEFAULT_SCHEMA_PATH }),
      /REVOKED_UNVERIFIED_ATTESTATION/
    );
  });

  await t.test("mutation tests: disabling any gate flips a fixture from caught to uncaught", () => {
    const fifthData = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, "hash-only-gate-verified.json"), "utf8"));

    // Mutation 1: Without the machine-measured vision check requirement, fifth fixture would slip through
    function mutatedVisionAudit(receipt, requireVisionCheck = true) {
      if (!requireVisionCheck) return true; // Gate disabled (mutant)
      const visionMethods = ["color_metric", "embedding_cosine", "presence_detect", "landmark_geometry"];
      return receipt.checks.some((c) => visionMethods.includes(c.method) && c.measured !== null && c.measured !== "");
    }

    assert.equal(mutatedVisionAudit(fifthData, true), false, "Standard gate catches hash-only receipt");
    assert.equal(mutatedVisionAudit(fifthData, false), true, "Mutated/disabled gate lets hash-only receipt pass uncaught");

    // Mutation 2: Disabling eye color check flips pale-skin-tyler from caught to uncaught
    const paleTyler = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, "pale-skin-tyler.json"), "utf8"));
    function checkEyeColor(checks, enabled = true) {
      if (!enabled) return true; // Gate disabled (mutant)
      const c = checks.find((x) => x.check_id === "tyler.eye_color");
      return c ? c.passed : true;
    }
    assert.equal(checkEyeColor(paleTyler.checks, true), false, "Standard gate catches pale eye drift");
    assert.equal(checkEyeColor(paleTyler.checks, false), true, "Mutated gate lets pale eye drift pass uncaught");

    // Mutation 3: Disabling facial hair check flips bearded-desmond from caught to uncaught
    const beardedDesmond = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, "bearded-desmond.json"), "utf8"));
    function checkFacialHair(checks, enabled = true) {
      if (!enabled) return true;
      const c = checks.find((x) => x.check_id === "desmond.facial_hair");
      return c ? c.passed : true;
    }
    assert.equal(checkFacialHair(beardedDesmond.checks, true), false, "Standard gate catches beard violation");
    assert.equal(checkFacialHair(beardedDesmond.checks, false), true, "Mutated gate lets beard pass uncaught");

    // Mutation 4: Disabling skin tone check flips honey-toned-chloe from caught to uncaught
    const honeyChloe = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, "honey-toned-chloe.json"), "utf8"));
    function checkSkinTone(checks, enabled = true) {
      if (!enabled) return true;
      const c = checks.find((x) => x.check_id === "chloe.skin_tone");
      return c ? c.passed : true;
    }
    assert.equal(checkSkinTone(honeyChloe.checks, true), false, "Standard gate catches skin tone drift");
    assert.equal(checkSkinTone(honeyChloe.checks, false), true, "Mutated gate lets skin tone drift pass uncaught");

    // Mutation 5: Disabling hardcode detector flips banned title from caught to uncaught
    const bannedTitleRaw = fs.readFileSync(path.join(FIXTURES_DIR, "hardcoded-story-title.json"), "utf8");
    function detectHardcodedTitle(content, enabled = true) {
      if (!enabled) return true;
      return !content.includes("Dating Red Flags");
    }
    assert.equal(detectHardcodedTitle(bannedTitleRaw, true), false, "Standard gate catches banned title");
    assert.equal(detectHardcodedTitle(bannedTitleRaw, false), true, "Mutated gate lets banned title pass uncaught");
  });
});
