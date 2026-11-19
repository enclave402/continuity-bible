/**
 * What this is: The tests for the receipt tools. It checks the mint tool and the chain lint tool.
 * Why it exists: The receipt checks must work each time. This test makes sure bad receipts fail.
 * How to use it: Run node --test test/receipts.test.mjs.
 * Next step: Fix any test failure before you push.
 * Governance: continuity-bible framework SSOT.
 *
 * ROLE: Receipt system unit test.
 * READS LIKE: Automated cryptographic test suite.
 * COMPANION: mint-receipt.mjs, chain-lint.mjs.
 * DO NOT: Never delete chain tests or disable fork detection assertions.
 *
 * Plain explanation for an 8th grader:
 * This test makes sure our digital receipt machine works properly. It tries to trick the machine with fake receipts, broken chains, and changed numbers to prove the machine always catches them.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { mintReceipt, computeReceiptId } from "../scripts/receipts/mint-receipt.mjs";
import { lintChain, DEFAULT_SCHEMA_PATH } from "../scripts/receipts/chain-lint.mjs";

test("receipt minting and chain linting", async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "receipts-test-"));

  const sampleReceipt1 = {
    receipt_version: "1.0.0",
    chain: {
      genesis: "1111111111111111111111111111111111111111111111111111111111111111",
      prev_receipt_hash: null
    },
    provenance: "gate-verified",
    calibration_event_id: null,
    artifact: {
      path: "scripts/characters/sheets/test/portrait-front-v1.png",
      sha256: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      width: 1024,
      height: 1024,
      format: "png"
    },
    ssot_refs: {
      registry_path: "character-registry.json",
      registry_sha256: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
      character_id: "tyler",
      model_sheet_sha256: "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
      anchor_panel: {
        path: "products/rel8r/assets/panels/anchor.png",
        sha256: "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
        embedding_id: "tyler-anchor"
      }
    },
    checks: [
      {
        check_id: "tyler.eye_color",
        method: "color_metric",
        attribute: "face.eye_color",
        expected: "dark_brown",
        measured: "dark_brown",
        passed: true
      }
    ],
    verdict: {
      passed: true,
      gate: "portrait-vision-gate",
      exit_code: 0
    },
    toolchain: {
      verifier: "portrait-vision-gate",
      verifier_version: "1.0.0",
      vision_model: "arcface@r100",
      thresholds_source: "scripts/characters/thresholds.json"
    },
    created_at: "2026-11-19T12:00:00Z"
  };

  await t.test("mints genesis receipt with null prev_receipt_hash", () => {
    const { receiptId, receiptFilePath } = mintReceipt(sampleReceipt1, { receiptsDir: tmpDir });
    assert.ok(fs.existsSync(receiptFilePath));
    assert.match(receiptId, /^[0-9a-f]{64}$/);

    const chainContent = fs.readFileSync(path.join(tmpDir, "CHAIN"), "utf8").trim();
    assert.equal(chainContent, receiptId);
  });

  await t.test("chain-lint passes on clean genesis chain", () => {
    const res = lintChain({ receiptsDir: tmpDir, schemaPath: DEFAULT_SCHEMA_PATH });
    assert.equal(res.passed, true);
    assert.equal(res.count, 1);
  });

  await t.test("refuses to mint second receipt if prev_receipt_hash does not match tip", () => {
    const badSecondReceipt = {
      ...sampleReceipt1,
      chain: {
        genesis: "1111111111111111111111111111111111111111111111111111111111111111",
        prev_receipt_hash: "wronghashwronghashwronghashwronghashwronghashwronghashwronghash1"
      }
    };
    assert.throws(
      () => mintReceipt(badSecondReceipt, { receiptsDir: tmpDir }),
      /CHAIN_FORK/
    );
  });

  await t.test("mints second chained receipt matching tip", () => {
    const chainTip = fs.readFileSync(path.join(tmpDir, "CHAIN"), "utf8").trim();
    const validSecondReceipt = {
      ...sampleReceipt1,
      artifact: {
        ...sampleReceipt1.artifact,
        sha256: "eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee"
      },
      chain: {
        genesis: "1111111111111111111111111111111111111111111111111111111111111111",
        prev_receipt_hash: chainTip
      }
    };
    const { receiptId } = mintReceipt(validSecondReceipt, { receiptsDir: tmpDir });
    const lines = fs.readFileSync(path.join(tmpDir, "CHAIN"), "utf8").trim().split("\n");
    assert.equal(lines.length, 2);
    assert.equal(lines[1], receiptId);

    const res = lintChain({ receiptsDir: tmpDir, schemaPath: DEFAULT_SCHEMA_PATH });
    assert.equal(res.passed, true);
    assert.equal(res.count, 2);
  });

  await t.test("catches tampered receipt where payload was edited after minting", () => {
    const lines = fs.readFileSync(path.join(tmpDir, "CHAIN"), "utf8").trim().split("\n");
    const targetFile = path.join(tmpDir, `${lines[1]}.json`);
    const data = JSON.parse(fs.readFileSync(targetFile, "utf8"));
    data.checks[0].expected = "blue"; // Tamper
    fs.writeFileSync(targetFile, JSON.stringify(data, null, 2), "utf8");

    assert.throws(
      () => lintChain({ receiptsDir: tmpDir, schemaPath: DEFAULT_SCHEMA_PATH }),
      /CHAIN_FORK/
    );
  });
});
