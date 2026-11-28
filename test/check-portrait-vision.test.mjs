/**
 * What this is: Tests for the portrait vision gate. Every test feeds the gate real PNG pixels.
 * Why it exists: The gate must never pass a picture without a real measurement, and must never invent one.
 * How to use it: Run node --test test/check-portrait-vision.test.mjs.
 * Next step: Run npm run verify to test the whole project.
 * Governance: continuity-bible framework SSOT.
 *
 * ROLE: Portrait vision gate test suite, including anti-fabrication regression tests.
 * READS LIKE: Automated machine vision integration test with adversarial fixtures.
 * COMPANION: check-portrait-vision.mjs, vision-measure.mjs, thresholds.v1.json, mint-receipt.mjs.
 * DO NOT: Never reintroduce sidecar-driven passes or hand-written measurements in these tests.
 *
 * Plain explanation for an 8th grader:
 * These tests draw real pictures, save them as real PNG files, and ask the gate to measure them.
 * They prove the gate passes a good picture, fails a wrong one, and refuses to guess when it cannot measure.
 */

import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { verifyPortraitVision, DEFAULT_THRESHOLDS_PATH } from "../scripts/gates/check-portrait-vision.mjs";
import { mintReceipt } from "../scripts/receipts/mint-receipt.mjs";
import { lintChain, DEFAULT_SCHEMA_PATH } from "../scripts/receipts/chain-lint.mjs";
import { writePng, portrait } from "./fixtures/vision/png.mjs";

// Tests use the same limits as production with a deterministic face locator (no OpenCV needed).
const TEST_THRESHOLDS = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "vision", "thresholds.test.json");

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GATE = path.join(HERE, "..", "scripts", "gates", "check-portrait-vision.mjs");

function sha256File(p) {
  return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
}

function buildFixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vision-gate-test-"));
  const candidate = path.join(dir, "candidate.png");
  const anchor = path.join(dir, "anchor.png");
  writePng(candidate, 256, 256, portrait({ hoop: true }));
  writePng(anchor, 256, 256, portrait({ skin: [95, 62, 45], stripePhase: 1, faceScale: 1.06, hoop: true }));

  const registry = {
    registry_version: 1,
    characters: {
      hero: {
        character_id: "hero",
        anchors: [{ path: "anchor.png", sha256: sha256File(anchor) }],
        attributes: {
          face: { eye_color: "dark_brown", facial_hair: "none" },
          skin: { tone: "chocolate" },
          hair: {
            color: "black",
            texture: "coily_4c",
            lifecycle: { "era:2026": { color: "black", texture: "coily_4c" } }
          }
        },
        signature_items: [{ item: "gold_hoops", scope: "always" }],
        never: [{ violation: "beard" }]
      }
    }
  };
  const registryPath = path.join(dir, "registry.json");
  fs.writeFileSync(registryPath, JSON.stringify(registry, null, 2), "utf8");
  return { dir, candidate, anchor, registryPath };
}

test("portrait vision gate measures real pixels", async (t) => {
  const fx = buildFixture();

  await t.test("passes only with provenance for every measured value", () => {
    const { allPassed, verifierResults, firstFailing } = verifyPortraitVision({
      imagePath: fx.candidate,
      registryPath: fx.registryPath,
      characterId: "hero",
      era: "2026",
      thresholdsPath: TEST_THRESHOLDS
    });

    assert.equal(allPassed, true, `expected pass, first failing: ${JSON.stringify(firstFailing)}`);
    assert.equal(verifierResults.verdict.exit_code, 0);
    assert.equal(verifierResults.measurement.sidecar_used, false);

    const checks = verifierResults.checks;
    assert.ok(checks.length >= 7, "must measure face, skin, eyes, hair colour, hair texture, facial hair, similarity");

    for (const c of checks) {
      assert.notEqual(c.measured, undefined, `${c.check_id} has no measured value`);
      assert.equal(c.passed, true, `${c.check_id} should pass`);
      assert.ok(c.provenance, `${c.check_id} has no provenance`);
      if (c.method === "embedding_cosine") {
        assert.match(c.provenance.command_or_function, /^scripts\/gates\/face-embed\.mjs#/);
        assert.match(c.provenance.tool, /^synthetic-test/);
        assert.equal(c.provenance.score_metric, "cosine_similarity");
      } else {
        assert.match(c.provenance.command_or_function, /^scripts\/gates\/vision-measure\.mjs#/);
        assert.match(c.provenance.tool, /^bible-vision@/);
      }
      assert.match(c.provenance.input_sha256, /^[0-9a-f]{64}$/);
      assert.match(c.provenance.anchor_sha256, /^[0-9a-f]{64}$/);
      assert.ok(Array.isArray(c.provenance.region) && c.provenance.region.length === 4);
    }

    // Hashes must match the real files on disk.
    assert.equal(verifierResults.artifact.sha256, sha256File(fx.candidate));
    assert.equal(verifierResults.ssot_refs.anchor_panel.sha256, sha256File(fx.anchor));

    const skin = checks.find((c) => c.check_id.endsWith(".skin_tone"));
    assert.equal(skin.measured, "chocolate");
    assert.ok(skin.delta_e > 0, "delta_e must be a real non-zero measurement between different pixels");

    assert.equal(checks.find((c) => c.check_id.endsWith(".eye_color")).measured, "dark_brown");
    assert.equal(checks.find((c) => c.check_id.endsWith(".hair_color")).measured, "black");
  });

  await t.test("is reproducible: two runs measure identical values", () => {
    const run = () =>
      verifyPortraitVision({
        imagePath: fx.candidate,
        registryPath: fx.registryPath,
        characterId: "hero",
        era: "2026",
        thresholdsPath: TEST_THRESHOLDS
      }).verifierResults.checks.map((c) => [c.check_id, c.measured, c.delta_e]);

    assert.deepEqual(run(), run());
  });

  await t.test("refuses a blank image: no face means NO_VISION_MEASUREMENTS", () => {
    const blank = path.join(fx.dir, "blank.png");
    writePng(blank, 256, 256, () => [255, 255, 255]);
    assert.throws(
      () =>
        verifyPortraitVision({
          imagePath: blank,
          registryPath: fx.registryPath,
          characterId: "hero",
      thresholdsPath: TEST_THRESHOLDS,
          era: "2026"
        }),
      /NO_VISION_MEASUREMENTS/
    );
  });

  await t.test("refuses a 1x1 PNG: too small to measure", () => {
    const tiny = path.join(fx.dir, "tiny.png");
    writePng(tiny, 1, 1, () => [255, 255, 255]);
    assert.throws(
      () =>
        verifyPortraitVision({
          imagePath: tiny,
          registryPath: fx.registryPath,
          characterId: "hero",
      thresholdsPath: TEST_THRESHOLDS,
          era: "2026"
        }),
      /NO_VISION_MEASUREMENTS/
    );
  });

  await t.test("refuses a sidecar: measurements are never read from a file someone wrote", () => {
    const sidecar = path.join(fx.dir, "candidate.png.vision.json");
    fs.writeFileSync(sidecar, JSON.stringify({ skin: { delta_e: 0 } }), "utf8");
    assert.throws(
      () =>
        verifyPortraitVision({
          imagePath: fx.candidate,
          registryPath: fx.registryPath,
          characterId: "hero",
      thresholdsPath: TEST_THRESHOLDS,
          era: "2026",
          sidecarPath: sidecar
        }),
      /SIDECAR_NOT_ACCEPTED/
    );
  });

  await t.test("refuses a model sheet with no anchor image", () => {
    const registry = JSON.parse(fs.readFileSync(fx.registryPath, "utf8"));
    delete registry.characters.hero.anchors;
    const noAnchor = path.join(fx.dir, "no-anchor-registry.json");
    fs.writeFileSync(noAnchor, JSON.stringify(registry, null, 2), "utf8");
    assert.throws(
      () =>
        verifyPortraitVision({
          imagePath: fx.candidate,
          registryPath: noAnchor,
          characterId: "hero",
      thresholdsPath: TEST_THRESHOLDS,
          era: "2026"
        }),
      /NO_VISION_MEASUREMENTS/
    );
  });

  await t.test("fails a drifted skin tone", () => {
    const drifted = path.join(fx.dir, "drifted-skin.png");
    writePng(drifted, 256, 256, portrait({ skin: [240, 215, 200], hoop: true }));
    const { allPassed, firstFailing } = verifyPortraitVision({
      imagePath: drifted,
      registryPath: fx.registryPath,
      characterId: "hero",
      thresholdsPath: TEST_THRESHOLDS,
      era: "2026"
    });
    assert.equal(allPassed, false);
    assert.equal(firstFailing.check_id, "hero.skin_tone");
    assert.ok(firstFailing.delta_e > 12);
  });

  await t.test("fails unwanted facial hair", () => {
    const bearded = path.join(fx.dir, "bearded.png");
    writePng(bearded, 256, 256, portrait({ hoop: true, stubble: true }));
    const { allPassed, firstFailing } = verifyPortraitVision({
      imagePath: bearded,
      registryPath: fx.registryPath,
      characterId: "hero",
      thresholdsPath: TEST_THRESHOLDS,
      era: "2026"
    });
    assert.equal(allPassed, false);
    assert.ok(
      ["hero.facial_hair", "hero.never.beard"].includes(firstFailing.check_id),
      `unexpected first failure ${firstFailing.check_id}`
    );
  });

  await t.test("flags a zero-variance pass as SYNTHETIC_ECHO", () => {
    // Using the candidate as its own anchor makes delta_e exactly 0: the signature of an echoed answer sheet.
    const registry = JSON.parse(fs.readFileSync(fx.registryPath, "utf8"));
    registry.characters.hero.anchors = [{ path: "candidate.png", sha256: sha256File(fx.candidate) }];
    const sameRegistry = path.join(fx.dir, "same-anchor-registry.json");
    fs.writeFileSync(sameRegistry, JSON.stringify(registry, null, 2), "utf8");
    assert.throws(
      () =>
        verifyPortraitVision({
          imagePath: fx.candidate,
          registryPath: sameRegistry,
          characterId: "hero",
      thresholdsPath: TEST_THRESHOLDS,
          era: "2026"
        }),
      /SYNTHETIC_ECHO/
    );
  });

  await t.test("CLI exits 2 when asked to trust a sidecar", () => {
    assert.throws(
      () =>
        execFileSync(
          process.execPath,
          [GATE, fx.candidate, fx.registryPath, "hero", "2026", "--sidecar", path.join(fx.dir, "x.json")],
          { encoding: "utf8", stdio: "pipe" }
        ),
      (err) => err.status === 2 && /SIDECAR_NOT_ACCEPTED/.test(String(err.stderr))
    );
  });

  await t.test("CLI exits 1 on a blank image and names NO_VISION_MEASUREMENTS", () => {
    const blank = path.join(fx.dir, "blank-cli.png");
    writePng(blank, 256, 256, () => [255, 255, 255]);
    assert.throws(
      () => execFileSync(process.execPath, [GATE, blank, fx.registryPath, "hero", "2026"], { encoding: "utf8", stdio: "pipe" }),
      (err) => err.status === 1 && /NO_VISION_MEASUREMENTS/.test(String(err.stderr))
    );
  });

  await t.test("mints a verified receipt that passes chain-lint", () => {
    const { verifierResults } = verifyPortraitVision({
      imagePath: fx.candidate,
      registryPath: fx.registryPath,
      characterId: "hero",
      thresholdsPath: TEST_THRESHOLDS,
      era: "2026"
    });
    const receiptsDir = path.join(fx.dir, "receipts");
    const { receiptFilePath } = mintReceipt(verifierResults, {
      receiptsDir,
      genesis: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
    });
    assert.ok(fs.existsSync(receiptFilePath));
    const lintResult = lintChain({ receiptsDir, schemaPath: DEFAULT_SCHEMA_PATH });
    assert.equal(lintResult.passed, true, JSON.stringify(lintResult.errors || lintResult));
    assert.equal(lintResult.count, 1);
  });

  await t.test("fails when files are missing or the character is unknown", () => {
    assert.throws(
      () =>
        verifyPortraitVision({
          imagePath: "non-existent-image.png",
          registryPath: fx.registryPath,
          characterId: "hero",
      thresholdsPath: TEST_THRESHOLDS,
          era: "2026"
        }),
      /UNRECEIPTED_ARTIFACT/
    );
    assert.throws(
      () =>
        verifyPortraitVision({
          imagePath: fx.candidate,
          registryPath: fx.registryPath,
          characterId: "unknown-character",
          era: "2026"
        }),
      /PROSE_ONLY_INVARIANT/
    );
  });
});
