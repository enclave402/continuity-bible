#!/usr/bin/env node
/**
 * What this is: The mint receipt tool. It writes a receipt for a picture and adds it to the chain.
 * Why it exists: A picture must have proof that a computer checked it. This tool writes that proof.
 * How to use it: Run node scripts/receipts/mint-receipt.mjs with a receipt file to add it.
 * Next step: Run the chain lint tool to check the whole list.
 * Governance: continuity-bible framework SSOT.
 *
 * ROLE: Machine receipt minter and chain custodian.
 * READS LIKE: Cryptographic signing and ledger append utility.
 * COMPANION: chain-lint.mjs, verification-receipt.schema.json, candidate.schema.json.
 * DO NOT: Never bypass chain tip verification or manually write receipt_id fields.
 *
 * Plain explanation for an 8th grader:
 * This script is like an official stamp machine. When the computer finishes checking a picture, this script stamps it with a unique digital code and writes it down in a permanent record book. If someone tries to fake the stamp, the computer catches it immediately.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));

/**
 * Returns deterministic, canonical JSON with sorted object keys.
 */
export function canonicalJson(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return "[" + value.map(canonicalJson).join(",") + "]";
  }
  const sortedKeys = Object.keys(value).sort();
  const entries = sortedKeys.map((k) => JSON.stringify(k) + ":" + canonicalJson(value[k]));
  return "{" + entries.join(",") + "}";
}

/**
 * Reads the current tip hash from the CHAIN file.
 * Returns null if the chain is empty or doesn't exist yet.
 */
export function readChainTip(receiptsDir) {
  const chainFile = path.join(receiptsDir, "CHAIN");
  if (!fs.existsSync(chainFile)) {
    return null;
  }
  const lines = fs
    .readFileSync(chainFile, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
  return lines.length > 0 ? lines[lines.length - 1] : null;
}

/**
 * Computes the deterministic receipt_id over canonical payload without receipt_id.
 */
export function computeReceiptId(payload) {
  const copy = { ...payload };
  delete copy.receipt_id;
  const canonical = canonicalJson(copy);
  return crypto.createHash("sha256").update(canonical, "utf8").digest("hex");
}

/**
 * Helper to identify if a receipt targets an image artifact.
 */
export function isImageReceipt(receipt) {
  const format = receipt?.artifact?.format?.toLowerCase();
  const p = receipt?.artifact?.path?.toLowerCase() || "";
  const isImageExt = /\.(png|jpe?g|webp|gif|svg)$/i.test(p);
  const isImageFmt = ["png", "jpg", "jpeg", "webp"].includes(format);
  return isImageExt || isImageFmt || receipt?.verdict?.gate === "portrait-vision-gate";
}

/**
 * Mints a verified receipt and appends it to the chain ledger.
 */
export function mintReceipt(rawReceiptData, options = {}) {
  const receiptsDir = options.receiptsDir || path.join(process.cwd(), "receipts");
  const chainFile = path.join(receiptsDir, "CHAIN");

  if (!fs.existsSync(receiptsDir)) {
    fs.mkdirSync(receiptsDir, { recursive: true });
  }

  const currentTip = readChainTip(receiptsDir);

  const receipt = { ...rawReceiptData };
  receipt.receipt_version = receipt.receipt_version || "1.0.0";
  receipt.created_at = receipt.created_at || new Date().toISOString();

  // Validate IMAGE receipt requirements (Task A2)
  if (isImageReceipt(receipt)) {
    // 1. Toolchain evidence required
    if (!receipt.toolchain || typeof receipt.toolchain !== "object") {
      throw new Error(
        `BLOCKED: mint-receipt ${receipt.artifact?.path || "image"} REVOKED_UNVERIFIED_ATTESTATION\n` +
        `EVIDENCE: receipt input lacks complete toolchain evidence\n` +
        `REQUIRED-STATE-CHANGE: Run check-portrait-vision.mjs to generate verifier-results with toolchain metadata\n` +
        `HALT: pipeline stopped; exit 1`
      );
    }
    const requiredToolchain = ["verifier", "verifier_version", "vision_model", "thresholds_source"];
    for (const f of requiredToolchain) {
      if (!receipt.toolchain[f] || typeof receipt.toolchain[f] !== "string" || !receipt.toolchain[f].trim()) {
        throw new Error(
          `BLOCKED: mint-receipt ${receipt.artifact?.path || "image"} REVOKED_UNVERIFIED_ATTESTATION\n` +
          `EVIDENCE: receipt input lacks complete toolchain evidence: missing ${f}\n` +
          `REQUIRED-STATE-CHANGE: Run check-portrait-vision.mjs to generate verifier-results with toolchain metadata\n` +
          `HALT: pipeline stopped; exit 1`
        );
      }
    }

    // 2. Machine-measured vision check required (refuses hash/schema-only)
    if (!Array.isArray(receipt.checks) || receipt.checks.length === 0) {
      throw new Error(
        `BLOCKED: mint-receipt ${receipt.artifact?.path || "image"} REVOKED_UNVERIFIED_ATTESTATION\n` +
        `EVIDENCE: receipt input contains no checks\n` +
        `REQUIRED-STATE-CHANGE: Run check-portrait-vision.mjs to generate measured checks\n` +
        `HALT: pipeline stopped; exit 1`
      );
    }

    const visionMethods = ["color_metric", "embedding_cosine", "presence_detect", "landmark_geometry"];
    const hasMeasuredVision = receipt.checks.some(
      (c) => visionMethods.includes(c.method) && c.measured !== null && c.measured !== undefined && c.measured !== ""
    );

    if (!hasMeasuredVision) {
      throw new Error(
        `BLOCKED: mint-receipt ${receipt.artifact?.path || "image"} REVOKED_UNVERIFIED_ATTESTATION\n` +
        `EVIDENCE: receipts/${receipt.artifact?.path || "image"}#checks contains hash/schema checks only with no machine-measured vision evidence\n` +
        `REQUIRED-STATE-CHANGE: Run check-portrait-vision.mjs to obtain real machine-measured vision evidence before minting\n` +
        `HALT: pipeline stopped; exit 1`
      );
    }

    // 3. If provenance is gate-verified, overall verdict must be passed
    if (receipt.provenance === "gate-verified" && receipt.verdict?.passed !== true) {
      throw new Error(
        `BLOCKED: mint-receipt ${receipt.artifact?.path || "image"} DRIFT_AFTER_MAX_RETRIES\n` +
        `EVIDENCE: receipt verdict has passed=false\n` +
        `REQUIRED-STATE-CHANGE: Only passing verifier-results can be minted as gate-verified receipts\n` +
        `HALT: pipeline stopped; exit 1`
      );
    }
  }

  // Validate or construct chain block
  if (!receipt.chain) {
    if (options.genesis) {
      receipt.chain = {
        genesis: options.genesis,
        prev_receipt_hash: currentTip
      };
    } else {
      throw new Error(
        `BLOCKED: mint-receipt receipt chain-block-missing\n` +
        `EVIDENCE: receipt input lacks 'chain' field\n` +
        `REQUIRED-STATE-CHANGE: Provide chain.genesis in receipt data\n` +
        `HALT: pipeline stopped; exit 1`
      );
    }
  }

  // Chain tip verification: prev_receipt_hash must equal the current tip
  if (currentTip === null) {
    if (receipt.chain.prev_receipt_hash !== null) {
      throw new Error(
        `BLOCKED: mint-receipt CHAIN CHAIN_FORK\n` +
        `EVIDENCE: receipts/CHAIN is empty (genesis), but receipt expects prev_receipt_hash=${receipt.chain.prev_receipt_hash}\n` +
        `REQUIRED-STATE-CHANGE: Genesis receipt must have prev_receipt_hash=null\n` +
        `HALT: pipeline stopped; exit 1`
      );
    }
  } else {
    if (receipt.chain.prev_receipt_hash !== currentTip) {
      throw new Error(
        `BLOCKED: mint-receipt CHAIN CHAIN_FORK\n` +
        `EVIDENCE: current chain tip is ${currentTip}, but receipt expects prev_receipt_hash=${receipt.chain.prev_receipt_hash}\n` +
        `REQUIRED-STATE-CHANGE: Re-base receipt against current tip ${currentTip}\n` +
        `HALT: pipeline stopped; exit 1`
      );
    }
  }

  // Compute receipt_id
  const receiptId = computeReceiptId(receipt);
  receipt.receipt_id = receiptId;

  // Write receipt file: <receiptsDir>/<receiptId>.json
  const receiptFilePath = path.join(receiptsDir, `${receiptId}.json`);
  fs.writeFileSync(receiptFilePath, JSON.stringify(receipt, null, 2) + "\n", "utf8");

  // Append to CHAIN file
  fs.appendFileSync(chainFile, `${receiptId}\n`, "utf8");

  return { receipt, receiptId, receiptFilePath };
}

// CLI entrypoint
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  let inputFile = null;
  let receiptsDir = path.join(process.cwd(), "receipts");
  let genesis = null;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--receipts-dir" && args[i + 1]) {
      receiptsDir = path.resolve(args[++i]);
    } else if (args[i] === "--genesis" && args[i + 1]) {
      genesis = args[++i];
    } else if (!args[i].startsWith("--")) {
      inputFile = args[i];
    }
  }

  if (!inputFile) {
    console.error("Usage: node mint-receipt.mjs <receipt-input.json> [--receipts-dir <dir>] [--genesis <hash>]");
    process.exit(2);
  }

  try {
    const raw = JSON.parse(fs.readFileSync(inputFile, "utf8"));
    const { receiptId, receiptFilePath } = mintReceipt(raw, { receiptsDir, genesis });
    console.log(`MINTED: ${receiptId} -> ${receiptFilePath}`);
    process.exit(0);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
