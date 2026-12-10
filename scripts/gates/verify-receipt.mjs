#!/usr/bin/env node
/**
 * What this is: The receipt replay checker. It measures a picture again.
 * Why it exists: A receipt with typed numbers must fail. Only measured numbers pass.
 * How to use it: Run node scripts/gates/verify-receipt.mjs with a receipt file.
 * Next step: Run it in verify so each saved receipt is replayed.
 * Governance: continuity-bible framework SSOT.
 *
 * ROLE: Command line entry point for receipt replay verification.
 * READS LIKE: Batch audit tool with explicit machine exit codes.
 * COMPANION: integrity.mjs, integrity-rules.json, check-portrait-vision.mjs.
 * DO NOT: Never add flags that skip replay or trust a receipt without measuring the image again.
 *
 * Plain explanation for an 8th grader:
 * This tool reads a saved receipt, opens the picture again, measures it again, and compares.
 * Made-up numbers do not match the picture, so they fail. You do not need to check anything by hand.
 */

import fs from "node:fs";
import path from "node:path";

import { pathExistsFailClosed } from "../../core/registry.mjs";
import { DEFAULT_RULES_PATH, loadRules, replayReceipt } from "./integrity.mjs";

function usage() {
  console.error(
    "Usage: node scripts/gates/verify-receipt.mjs <receipt.json> [--image <file>] [--registry <file>] [--era <era>] [--thresholds <file>]\n" +
      "   or: node scripts/gates/verify-receipt.mjs --all [<dir>]"
  );
}

function readReceipts(target) {
  if (!pathExistsFailClosed(target)) return [];
  const stat = fs.statSync(target);
  if (stat.isFile()) return [target];
  return fs
    .readdirSync(target)
    .filter((name) => name.endsWith(".json"))
    .map((name) => path.join(target, name))
    .filter((file) => {
      try {
        const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
        return parsed && typeof parsed === "object" && parsed.verdict && parsed.checks;
      } catch {
        return false;
      }
    });
}

function main(argv) {
  const rules = loadRules(DEFAULT_RULES_PATH);
  const options = { imagePath: null, registryPath: null, era: null, thresholdsPath: null, allDir: null };
  const positional = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--all") {
      options.allDir = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : rules.receipts_dir;
    } else if (arg === "--image" && argv[i + 1]) {
      options.imagePath = argv[++i];
    } else if (arg === "--registry" && argv[i + 1]) {
      options.registryPath = argv[++i];
    } else if (arg === "--era" && argv[i + 1]) {
      options.era = argv[++i];
    } else if (arg === "--thresholds" && argv[i + 1]) {
      options.thresholdsPath = argv[++i];
    } else if (!arg.startsWith("--")) {
      positional.push(arg);
    }
  }

  if (options.allDir === null && positional.length === 0) {
    usage();
    process.exit(rules.exit_codes.usage);
  }

  const files = options.allDir !== null ? readReceipts(options.allDir) : [positional[0]];
  if (files.length === 0) {
    if (options.allDir !== null) {
      console.log(`receipt-replay: pass (no receipts in ${options.allDir})`);
      process.exit(rules.exit_codes.pass);
    }
    console.error(`receipt-replay: no receipt at ${positional[0]}`);
    process.exit(rules.exit_codes.mismatch);
  }

  let failures = 0;
  for (const file of files) {
    let receipt;
    try {
      receipt = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (err) {
      failures++;
      console.error(`BLOCKED: receipt-replay ${file} ${rules.codes.replay_mismatch}\nEVIDENCE: not readable JSON: ${err.message}\nREQUIRED-STATE-CHANGE: restore the receipt file\nHALT: pipeline stopped`);
      continue;
    }

    let result;
    try {
      result = replayReceipt({
        receipt,
        imagePath: options.imagePath,
        registryPath: options.registryPath,
        era: options.era,
        thresholdsPath: options.thresholdsPath
      });
    } catch (err) {
      failures++;
      console.error(
        `BLOCKED: receipt-replay ${file} ${rules.codes.replay_mismatch}\nEVIDENCE: ${err.message}\nREQUIRED-STATE-CHANGE: re-run check-portrait-vision.mjs and mint a fresh receipt\nHALT: pipeline stopped`
      );
      continue;
    }

    if (result.ok) {
      console.log(`receipt-replay: pass (${path.basename(file)}, ${receipt.checks.length} checks remeasured)`);
    } else {
      failures++;
      for (const error of result.errors) {
        console.error(
          `BLOCKED: receipt-replay ${file} ${rules.codes.replay_mismatch}\nEVIDENCE: ${error}\nREQUIRED-STATE-CHANGE: re-run check-portrait-vision.mjs and mint a fresh receipt\nHALT: pipeline stopped`
        );
      }
    }
  }

  process.exit(failures === 0 ? rules.exit_codes.pass : rules.exit_codes.mismatch);
}

main(process.argv.slice(2));
