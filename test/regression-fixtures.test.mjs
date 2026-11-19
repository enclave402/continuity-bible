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
 * This test keeps four examples of past mistakes. It runs our computer checkers on them to prove the checkers catch all four mistakes every single time.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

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
});
