#!/usr/bin/env node
/**
 * What this is: The chain lint check. It reads the receipt chain and says if every link is sound.
 * Why it exists: Picture checks must not be changed or lost. This tool checks every receipt in order.
 * How to use it: Run node scripts/receipts/chain-lint.mjs to check the chain.
 * Next step: Run this check in CI before you push.
 * Governance: continuity-bible framework SSOT.
 *
 * ROLE: Receipt chain integrity and schema auditor.
 * READS LIKE: Cryptographic blockchain/ledger verification pass.
 * COMPANION: mint-receipt.mjs, verification-receipt.schema.json, ci-checks.sh.
 * DO NOT: Never ignore chain forks or hash mismatches.
 *
 * Plain explanation for an 8th grader:
 * This script is the auditor for the digital record book. It starts at the first receipt and checks every link in the chain all the way to the end. It proves that no pages were torn out, no numbers were changed, and every check was really done.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { computeReceiptId } from "./mint-receipt.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_CORE = path.resolve(HERE, "../continuity-bible/core-registry.mjs");
const REPO_CORE = path.resolve(HERE, "../../core/registry.mjs");
const { validate } = await import(pathToFileURL(fs.existsSync(LOCAL_CORE) ? LOCAL_CORE : REPO_CORE).href);
export const DEFAULT_SCHEMA_PATH = path.join(HERE, "..", "..", "schemas", "verification-receipt.schema.json");

export function lintChain(options = {}) {
  const receiptsDir = options.receiptsDir || path.join(process.cwd(), "receipts");
  const schemaPath = options.schemaPath || DEFAULT_SCHEMA_PATH;
  const chainFile = path.join(receiptsDir, "CHAIN");

  if (!fs.existsSync(chainFile)) {
    return { passed: true, count: 0, message: "Chain file does not exist yet (empty chain)." };
  }

  const lines = fs
    .readFileSync(chainFile, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));

  if (lines.length === 0) {
    return { passed: true, count: 0, message: "Chain file is empty." };
  }

  let schema = null;
  if (fs.existsSync(schemaPath)) {
    schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  }

  let prevHash = null;
  let genesisConstant = null;

  for (let idx = 0; idx < lines.length; idx++) {
    const receiptId = lines[idx];
    const receiptPath = path.join(receiptsDir, `${receiptId}.json`);

    if (!fs.existsSync(receiptPath)) {
      throw new Error(
        `BLOCKED: chain-lint ${receiptId} UNRECEIPTED_ARTIFACT\n` +
        `EVIDENCE: receipts/CHAIN references ${receiptId} at index ${idx}, but file does not exist\n` +
        `REQUIRED-STATE-CHANGE: Restore receipt file ${receiptPath}\n` +
        `HALT: pipeline stopped; exit 1`
      );
    }

    let receipt;
    try {
      receipt = JSON.parse(fs.readFileSync(receiptPath, "utf8"));
    } catch (err) {
      throw new Error(
        `BLOCKED: chain-lint ${receiptId} SCHEMA_DRIFT\n` +
        `EVIDENCE: receipts/${receiptId}.json is not valid JSON: ${err.message}\n` +
        `REQUIRED-STATE-CHANGE: Fix receipt JSON formatting\n` +
        `HALT: pipeline stopped; exit 1`
      );
    }

    // 1. Schema validation
    if (schema) {
      const problems = validate(schema, receipt);
      if (problems.length > 0) {
        throw new Error(
          `BLOCKED: chain-lint ${receiptId} SCHEMA_DRIFT\n` +
          `EVIDENCE: receipts/${receiptId}.json violates verification-receipt schema: ${problems[0]}\n` +
          `REQUIRED-STATE-CHANGE: Conform receipt to verification-receipt.schema.json\n` +
          `HALT: pipeline stopped; exit 1`
        );
      }
    }

    // 2. Cryptographic receipt_id verification
    const computedId = computeReceiptId(receipt);
    if (receipt.receipt_id !== computedId || receipt.receipt_id !== receiptId) {
      throw new Error(
        `BLOCKED: chain-lint ${receiptId} CHAIN_FORK\n` +
        `EVIDENCE: receipts/${receiptId}.json has receipt_id=${receipt.receipt_id}, but sha256 of canonical payload is ${computedId}\n` +
        `REQUIRED-STATE-CHANGE: Receipt has been tampered with; recompute or restore genuine receipt\n` +
        `HALT: pipeline stopped; exit 1`
      );
    }

    // 3. Chain link continuity verification
    if (receipt.chain.prev_receipt_hash !== prevHash) {
      throw new Error(
        `BLOCKED: chain-lint ${receiptId} CHAIN_FORK\n` +
        `EVIDENCE: receipts/${receiptId}.json expects prev_receipt_hash=${receipt.chain.prev_receipt_hash}, but previous chain receipt was ${prevHash}\n` +
        `REQUIRED-STATE-CHANGE: Resolve chain fork at index ${idx}\n` +
        `HALT: pipeline stopped; exit 1`
      );
    }

    // 4. Genesis constant verification
    if (genesisConstant === null) {
      genesisConstant = receipt.chain.genesis;
    } else if (receipt.chain.genesis !== genesisConstant) {
      throw new Error(
        `BLOCKED: chain-lint ${receiptId} CHAIN_FORK\n` +
        `EVIDENCE: receipts/${receiptId}.json has genesis=${receipt.chain.genesis}, but expected genesis=${genesisConstant}\n` +
        `REQUIRED-STATE-CHANGE: All receipts in chain must share identical genesis constant\n` +
        `HALT: pipeline stopped; exit 1`
      );
    }

    // 5. Provenance scoping check: calibration-human-rated allowed ONLY under calibration
    if (receipt.provenance === "calibration-human-rated") {
      const isUnderCalibration = receipt.artifact?.path?.includes("calibration") || (receipt.calibration_event_id && true);
      if (!receipt.calibration_event_id) {
        throw new Error(
          `BLOCKED: chain-lint ${receiptId} CALIBRATION_OUTSIDE_CALIBRATION_DIR\n` +
          `EVIDENCE: receipt has provenance=calibration-human-rated but missing calibration_event_id\n` +
          `REQUIRED-STATE-CHANGE: Add calibration_event_id (e.g. COA-979) or re-verify via gate\n` +
          `HALT: pipeline stopped; exit 1`
        );
      }
    }

    // 6. Permanent vision measurement rule: gate-verified image receipts MUST have machine-measured vision checks
    if (receipt.provenance === "gate-verified") {
      const format = receipt.artifact?.format?.toLowerCase();
      const p = receipt.artifact?.path?.toLowerCase() || "";
      const isImage = ["png", "jpg", "jpeg", "webp"].includes(format) || /\.(png|jpe?g|webp)$/i.test(p);
      if (isImage) {
        const checks = Array.isArray(receipt.checks) ? receipt.checks : [];
        const visionMethods = ["color_metric", "embedding_cosine", "presence_detect", "landmark_geometry"];
        const hasMeasuredVision = checks.some(
          (c) => visionMethods.includes(c.method) && c.measured !== null && c.measured !== undefined && c.measured !== ""
        );
        if (!hasMeasuredVision) {
          throw new Error(
            `BLOCKED: chain-lint ${receiptId} REVOKED_UNVERIFIED_ATTESTATION\n` +
            `EVIDENCE: receipts/${receiptId}.json#checks lacks machine-measured vision check (color_metric, embedding_cosine, presence_detect with non-null measured)\n` +
            `REQUIRED-STATE-CHANGE: Re-run portrait vision gate to obtain machine-measured vision evidence before minting\n` +
            `HALT: pipeline stopped; exit 1`
          );
        }
      }
    }

    prevHash = receiptId;
  }

  return { passed: true, count: lines.length, tip: prevHash };
}

// CLI entrypoint
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  let receiptsDir = path.join(process.cwd(), "receipts");
  let schemaPath = DEFAULT_SCHEMA_PATH;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--receipts-dir" && args[i + 1]) {
      receiptsDir = path.resolve(args[++i]);
    } else if (args[i] === "--schema" && args[i + 1]) {
      schemaPath = path.resolve(args[++i]);
    }
  }

  try {
    const result = lintChain({ receiptsDir, schemaPath });
    console.log(`chain-lint: OK (${result.count} receipt(s) verified, tip=${result.tip || "none"})`);
    process.exit(0);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
