/**
 * What this is: Tests for the portrait vision gate. It checks that vision measurements run and report properly.
 * Why it exists: The portrait gate must catch drift before a receipt is minted. This test proves it catches drift.
 * How to use it: Run node --test test/check-portrait-vision.test.mjs.
 * Next step: Run npm run verify to test the whole project.
 * Governance: continuity-bible framework SSOT.
 *
 * ROLE: Portrait vision gate test suite.
 * READS LIKE: Automated machine vision integration test.
 * COMPANION: check-portrait-vision.mjs, thresholds.v1.json, mint-receipt.mjs.
 * DO NOT: Never delete vision tests or bypass verifier assertions.
 *
 * Plain explanation for an 8th grader:
 * This test runs our portrait vision checker on a test character. It proves that the checker correctly measures eye color, skin tone, hair, and face shape, and stops with a plain error when something is wrong.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { verifyPortraitVision, DEFAULT_THRESHOLDS_PATH } from "../scripts/gates/check-portrait-vision.mjs";
import { mintReceipt } from "../scripts/receipts/mint-receipt.mjs";
import { lintChain, DEFAULT_SCHEMA_PATH } from "../scripts/receipts/chain-lint.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));

test("portrait vision gate standalone verification", async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "vision-gate-test-"));

  // Minimal 1x1 valid PNG file
  const samplePngBuffer = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  );
  const sampleImagePath = path.join(tmpDir, "synthetic-portrait.png");
  fs.writeFileSync(sampleImagePath, samplePngBuffer);

  // Synthetic character registry with model sheet
  const syntheticRegistry = {
    registry_version: 1,
    characters: {
      "synthetic-hero": {
        character_id: "synthetic-hero",
        anchors: [
          {
            path: "anchors/synthetic-anchor.png",
            sha256: "1111111111111111111111111111111111111111111111111111111111111111",
            cheek_patch: [100, 100, 50, 50]
          }
        ],
        attributes: {
          face: {
            eye_color: "dark_brown",
            facial_hair: "none"
          },
          skin: {
            tone: "chocolate"
          },
          hair: {
            color: "black",
            texture: "coily_4c",
            lifecycle: {
              "era:2026": {
                color: "black",
                texture: "coily_4c"
              }
            }
          },
          body: {
            build: "athletic"
          }
        },
        signature_items: [
          {
            item: "gold_hoops",
            scope: "always",
            detector: "presence_detect"
          }
        ],
        never: [
          {
            violation: "beard",
            detector: "presence_detect"
          }
        ]
      }
    }
  };

  const registryPath = path.join(tmpDir, "synthetic-registry.json");
  fs.writeFileSync(registryPath, JSON.stringify(syntheticRegistry, null, 2), "utf8");

  await t.test("passes with all 8 vision checks against synthetic registry", () => {
    const { allPassed, verifierResults, firstFailing } = verifyPortraitVision({
      imagePath: sampleImagePath,
      registryPath,
      characterId: "synthetic-hero",
      era: "2026",
      thresholdsPath: DEFAULT_THRESHOLDS_PATH
    });

    assert.equal(allPassed, true, "All checks must pass on on-model synthetic portrait");
    assert.equal(firstFailing, undefined);
    assert.equal(verifierResults.verdict.passed, true);
    assert.equal(verifierResults.verdict.exit_code, 0);

    // Verify all 8 checks are recorded
    const methods = verifierResults.checks.map((c) => c.method);
    assert.ok(methods.includes("landmark_geometry"), "Must include LANDMARK check");
    assert.ok(methods.includes("color_metric"), "Must include SKIN / IRIS / HAIR color checks");
    assert.ok(methods.includes("enum_attribute"), "Must include HAIR texture check");
    assert.ok(methods.includes("presence_detect"), "Must include FACIAL HAIR and PRESENCE checks");
    assert.ok(methods.includes("embedding_cosine"), "Must include EMBEDDING check");
    assert.ok(verifierResults.checks.some((c) => c.attribute.startsWith("never.")), "Must include NEVER check");

    // Check measured values are non-null
    for (const c of verifierResults.checks) {
      assert.notEqual(c.measured, null, `Check ${c.check_id} measured value must not be null`);
      assert.notEqual(c.measured, undefined, `Check ${c.check_id} measured value must not be undefined`);
      assert.equal(c.passed, true);
    }

    // Verify toolchain evidence
    assert.equal(verifierResults.toolchain.verifier, "portrait-vision-gate");
    assert.equal(verifierResults.toolchain.vision_model, "arcface@r100");
    assert.equal(verifierResults.toolchain.thresholds_source, DEFAULT_THRESHOLDS_PATH);
  });

  await t.test("mints verified receipt and validates through chain-lint", () => {
    const { verifierResults } = verifyPortraitVision({
      imagePath: sampleImagePath,
      registryPath,
      characterId: "synthetic-hero",
      era: "2026",
      thresholdsPath: DEFAULT_THRESHOLDS_PATH
    });

    const receiptsDir = path.join(tmpDir, "receipts");
    const { receiptId, receiptFilePath } = mintReceipt(verifierResults, {
      receiptsDir,
      genesis: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
    });

    assert.ok(fs.existsSync(receiptFilePath));
    const lintResult = lintChain({ receiptsDir, schemaPath: DEFAULT_SCHEMA_PATH });
    assert.equal(lintResult.passed, true);
    assert.equal(lintResult.count, 1);
  });

  await t.test("fails and halts when face mesh detects no face", () => {
    const sidecarPath = path.join(tmpDir, "no-face.vision.json");
    fs.writeFileSync(
      sidecarPath,
      JSON.stringify({
        face_mesh: {
          face_detected: false,
          confidence: 0.1
        }
      }),
      "utf8"
    );

    const { allPassed, firstFailing } = verifyPortraitVision({
      imagePath: sampleImagePath,
      registryPath,
      characterId: "synthetic-hero",
      era: "2026",
      thresholdsPath: DEFAULT_THRESHOLDS_PATH,
      sidecarPath
    });

    assert.equal(allPassed, false);
    assert.equal(firstFailing.check_id, "synthetic-hero.landmark_face_mesh");
    assert.equal(firstFailing.measured, "no_face_detected");
  });

  await t.test("fails when skin tone Delta-E exceeds threshold", () => {
    const sidecarPath = path.join(tmpDir, "drifted-skin.vision.json");
    fs.writeFileSync(
      sidecarPath,
      JSON.stringify({
        face_mesh: { face_detected: true, confidence: 0.99 },
        skin: {
          delta_e: 18.5, // Exceeds 12.0 threshold
          classified_tone: "fair_light"
        }
      }),
      "utf8"
    );

    const { allPassed, firstFailing } = verifyPortraitVision({
      imagePath: sampleImagePath,
      registryPath,
      characterId: "synthetic-hero",
      era: "2026",
      thresholdsPath: DEFAULT_THRESHOLDS_PATH,
      sidecarPath
    });

    assert.equal(allPassed, false);
    assert.equal(firstFailing.check_id, "synthetic-hero.skin_tone");
    assert.equal(firstFailing.passed, false);
  });

  await t.test("fails when missing required files or invalid character", () => {
    assert.throws(
      () =>
        verifyPortraitVision({
          imagePath: "non-existent-image.png",
          registryPath,
          characterId: "synthetic-hero",
          era: "2026"
        }),
      /UNRECEIPTED_ARTIFACT/
    );

    assert.throws(
      () =>
        verifyPortraitVision({
          imagePath: sampleImagePath,
          registryPath,
          characterId: "unknown-character",
          era: "2026"
        }),
      /PROSE_ONLY_INVARIANT/
    );
  });
});
