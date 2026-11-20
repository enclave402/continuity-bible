/**
 * What this is: The vision integrity tests. Each one fakes a receipt in a new way.
 * Why it exists: Vision receipts must fail when the numbers were not measured from pixels.
 * How to use it: Run node --test test/vision-integrity.test.mjs.
 * Next step: Run npm run verify to test the whole project.
 * Governance: continuity-bible framework SSOT.
 *
 * ROLE: Adversarial test suite for receipt replay and fraud defences.
 * READS LIKE: Red-team test set: each case is a specific way someone could fake a receipt.
 * COMPANION: integrity.mjs, integrity-rules.json, verify-receipt.mjs.
 * DO NOT: Never weaken a case to make it pass. Each case is a fraud that must stay blocked.
 *
 * Plain explanation for an 8th grader:
 * Each test takes a real picture and a real receipt, then breaks one thing the way a cheater would.
 * The replay checker must notice every time. If a test fails, the door is open again.
 */

import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { verifyPortraitVision } from "../scripts/gates/check-portrait-vision.mjs";
import { mintReceipt } from "../scripts/receipts/mint-receipt.mjs";
import { loadRules, replayReceipt, DEFAULT_RULES_PATH } from "../scripts/gates/integrity.mjs";
import { writePng, portrait } from "./fixtures/vision/png.mjs";

// Tests use the same limits as production with a deterministic face locator (no OpenCV needed).
const TEST_THRESHOLDS = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "vision", "thresholds.test.json");

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.join(HERE, "..", "scripts", "gates", "verify-receipt.mjs");
const RULES = loadRules(DEFAULT_RULES_PATH);
const GENESIS = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

function sha(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vision-integrity-"));
  const candidate = path.join(dir, "candidate.png");
  const anchor = path.join(dir, "anchor.png");
  writePng(candidate, 256, 256, portrait({ hoop: true }));
  writePng(anchor, 256, 256, portrait({ skin: [95, 62, 45], stripePhase: 1, faceScale: 1.06, hoop: true }));

  const registry = {
    registry_version: 1,
    characters: {
      hero: {
        character_id: "hero",
        anchors: [{ path: "anchor.png", sha256: sha(anchor) }],
        attributes: {
          face: { eye_color: "dark_brown", facial_hair: "none" },
          skin: { tone: "chocolate" },
          hair: { color: "black", texture: "coily_4c" }
        },
        signature_items: [{ item: "gold_hoops", scope: "always" }],
        never: [{ violation: "beard" }]
      }
    }
  };
  const registryPath = path.join(dir, "registry.json");
  fs.writeFileSync(registryPath, JSON.stringify(registry, null, 2), "utf8");

  const { verifierResults } = verifyPortraitVision({
    imagePath: candidate,
    registryPath,
    characterId: "hero",
      thresholdsPath: TEST_THRESHOLDS,
    era: "2026"
  });

  const receiptsDir = path.join(dir, "receipts");
  const { receiptFilePath, receipt } = mintReceipt(
    { ...verifierResults, receipt_id: undefined },
    { receiptsDir, genesis: GENESIS }
  );
  const saved = JSON.parse(fs.readFileSync(receiptFilePath, "utf8"));
  return { dir, candidate, anchor, registryPath, receiptsDir, saved, receiptPath: receiptFilePath, receipt };
}

function clone(receipt) {
  return JSON.parse(JSON.stringify(receipt));
}

function codes(errors) {
  return errors.join("\n");
}

test("receipt replay blocks fraud", async (t) => {
  await t.test("a real receipt replays clean", () => {
    const fx = fixture();
    const result = replayReceipt({ receipt: fx.saved, thresholdsPath: TEST_THRESHOLDS });
    assert.equal(result.ok, true, codes(result.errors));
    assert.ok(result.errors.length === 0);
  });

  await t.test("a nudged number fails: jitter is not a measurement", () => {
    const fx = fixture();
    const tampered = clone(fx.saved);
    const skin = tampered.checks.find((c) => c.check_id.endsWith(".skin_tone"));
    skin.delta_e = skin.delta_e + 0.4;
    const result = replayReceipt({ receipt: tampered, thresholdsPath: TEST_THRESHOLDS });
    assert.equal(result.ok, false);
    assert.match(codes(result.errors), /PROVENANCE_REPLAY_MISMATCH/);
  });

  await t.test("a swapped label fails: the pixels do not agree", () => {
    const fx = fixture();
    const tampered = clone(fx.saved);
    tampered.checks.find((c) => c.check_id.endsWith(".skin_tone")).measured = "fair_light";
    const result = replayReceipt({ receipt: tampered, thresholdsPath: TEST_THRESHOLDS });
    assert.equal(result.ok, false);
    assert.match(codes(result.errors), /PROVENANCE_REPLAY_MISMATCH/);
  });

  await t.test("a moved pixel box fails: the recorded region is checked", () => {
    const fx = fixture();
    const tampered = clone(fx.saved);
    const skin = tampered.checks.find((c) => c.check_id.endsWith(".skin_tone"));
    const [x, y, w, h] = skin.provenance.region;
    skin.provenance.region = [x + 1, y, w, h];
    const result = replayReceipt({ receipt: tampered, thresholdsPath: TEST_THRESHOLDS });
    assert.equal(result.ok, false);
    assert.match(codes(result.errors), /PROVENANCE_REPLAY_MISMATCH/);
  });

  await t.test("a check with no provenance fails", () => {
    const fx = fixture();
    const tampered = clone(fx.saved);
    delete tampered.checks[1].provenance;
    const result = replayReceipt({ receipt: tampered, thresholdsPath: TEST_THRESHOLDS });
    assert.equal(result.ok, false);
    assert.match(codes(result.errors), /MISSING_PROVENANCE/);
  });

  await t.test("a picture changed after minting fails", () => {
    const fx = fixture();
    writePng(fx.candidate, 256, 256, portrait({ skin: [240, 215, 200], hoop: true }));
    const result = replayReceipt({ receipt: fx.saved, thresholdsPath: TEST_THRESHOLDS });
    assert.equal(result.ok, false);
    assert.match(codes(result.errors), /ARTIFACT_CHANGED/);
  });

  await t.test("a registry changed after minting fails", () => {
    const fx = fixture();
    const registry = JSON.parse(fs.readFileSync(fx.registryPath, "utf8"));
    registry.characters.hero.attributes.skin.tone = "fair_light";
    fs.writeFileSync(fx.registryPath, JSON.stringify(registry, null, 2), "utf8");
    const result = replayReceipt({ receipt: fx.saved, thresholdsPath: TEST_THRESHOLDS });
    assert.equal(result.ok, false);
    assert.match(codes(result.errors), /REGISTRY_CHANGED/);
  });

  await t.test("edited thresholds fail: goalposts are locked", () => {
    const fx = fixture();
    const edited = path.join(fx.dir, "thresholds-edited.json");
    const data = JSON.parse(fs.readFileSync(path.join(HERE, "..", "scripts", "gates", "thresholds.v1.json"), "utf8"));
    data.centroids.skin_tone[0] = data.centroids.skin_tone[0] + 1;
    fs.writeFileSync(edited, JSON.stringify(data, null, 2), "utf8");
    const result = replayReceipt({ receipt: fx.saved, thresholdsPath: edited });
    assert.equal(result.ok, false);
    assert.match(codes(result.errors), /THRESHOLDS_TAMPERED/);
  });

  await t.test("a sidecar mode is rejected", () => {
    const fx = fixture();
    const tampered = clone(fx.saved);
    tampered.measurement.mode = "sidecar import";
    tampered.measurement.sidecar_used = true;
    const result = replayReceipt({ receipt: tampered, thresholdsPath: TEST_THRESHOLDS });
    assert.equal(result.ok, false);
    assert.match(codes(result.errors), /SIDECAR_NOT_ACCEPTED/);
  });

  await t.test("a picture that is its own anchor is an echo", () => {
    const fx = fixture();
    const tampered = clone(fx.saved);
    tampered.ssot_refs.anchor_panel.sha256 = tampered.artifact.sha256;
    const result = replayReceipt({ receipt: tampered, thresholdsPath: TEST_THRESHOLDS });
    assert.equal(result.ok, false);
    assert.match(codes(result.errors), /SYNTHETIC_ECHO/);
  });

  await t.test("many identical numbers are an echo", () => {
    const fx = fixture();
    const tampered = clone(fx.saved);
    for (const check of tampered.checks) {
      if (typeof check.delta_e === "number") check.delta_e = 0.5;
    }
    const numeric = tampered.checks.filter((c) => typeof c.delta_e === "number").length;
    if (numeric >= RULES.min_distinct_numeric_values) {
      const result = replayReceipt({ receipt: tampered, thresholdsPath: TEST_THRESHOLDS });
      assert.equal(result.ok, false);
      assert.match(codes(result.errors), /SYNTHETIC_ECHO/);
    }
  });

  await t.test("CLI exits 0 on a real receipt and 1 on a tampered one", () => {
    const fx = fixture();
    const pass = execFileSync(process.execPath, [CLI, fx.receiptPath, "--thresholds", TEST_THRESHOLDS], { encoding: "utf8" });
    assert.match(pass, /receipt-replay: pass/);

    const tamperedPath = path.join(fx.dir, "tampered.json");
    const tampered = clone(fx.saved);
    tampered.checks[1].delta_e = (tampered.checks[1].delta_e || 0) + 1;
    fs.writeFileSync(tamperedPath, JSON.stringify(tampered, null, 2), "utf8");
    assert.throws(
      () => execFileSync(process.execPath, [CLI, tamperedPath, "--thresholds", TEST_THRESHOLDS], { encoding: "utf8", stdio: "pipe" }),
      (err) => err.status === 1 && /PROVENANCE_REPLAY_MISMATCH/.test(String(err.stderr))
    );
  });

  await t.test("CLI --all passes on an empty folder", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vision-empty-"));
    const out = execFileSync(process.execPath, [CLI, "--all", dir], { encoding: "utf8" });
    assert.match(out, /receipt-replay: pass \(no receipts/);
  });
});
