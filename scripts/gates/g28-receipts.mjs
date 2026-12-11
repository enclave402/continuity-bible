#!/usr/bin/env node
/**
 * g28-receipts.mjs: the receipt gate. It writes a receipt, and it checks that an old one still matches the files.
 *
 * What this is: a gate over receipts/. It mints one receipt per run and checks the last one by hash.
 * Why it exists: a proof from yesterday says nothing if a file changed today. This gate names the file and both hashes.
 * How to use it: run node scripts/gates/g28-receipts.mjs to mint. Add --check to only check, --accept to record a change, or --test to prove the gate.
 * Next step: fix the file it names, then run npm run verify again.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { open } from "../../core/spine.mjs";
import { composeAll } from "../../core/compose.mjs";
import { fileHash } from "../../core/hash.mjs";
import {
  BUNDLES_REL, buildReceipt, checkReceipt, latestReceipt, outputRow, writeBundles, writeReceipt,
} from "../../core/receipts.mjs";

/** Read the flags. Each flag has one job, and an unknown flag is refused, not ignored. */
function parseArgs(argv = process.argv.slice(2)) {
  const out = { root: process.cwd(), check: false, accept: false, test: false, json: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--root") out.root = path.resolve(argv[++i] || ".");
    else if (arg === "--check") out.check = true;
    else if (arg === "--accept") out.accept = true;
    else if (arg === "--test") out.test = true;
    else if (arg === "--json") out.json = true;
    else throw new Error(`unknown argument ${arg}. Fix: use --root <dir>, --check, --accept, --test or --json.`);
  }
  return out;
}

function main() {
  const options = parseArgs();
  if (options.test) return selfTest();
  // Hash the files before anything parses them, so a broken file still fails with both hashes.
  const latest = latestReceipt(options.root);
  const check = latest ? checkReceipt(options.root, latest) : { ok: true, mismatches: [], runId: null };
  if (!check.ok && !options.accept) return reportDrift(check);
  if (options.accept && !check.ok) {
    console.log(`g28-receipts: accepting ${check.mismatches.length} changed file(s), recorded against ${check.runId}`);
  }
  if (options.check) {
    if (!latest) return console.log("g28-receipts: pass (no receipt yet)");
    return console.log(`g28-receipts: pass (${latest.inputs.length} inputs match ${latest.runId})`);
  }
  return mint(options);
}

/** Mint the receipt for this run, and bind it to the bundles the run just wrote. */
function mint(options) {
  const spine = open(options.root);
  const bundles = composeAll({ spine });
  writeBundles(options.root, bundles);
  const receipt = buildReceipt({
    command: options.accept ? "verify-accept" : "verify",
    root: options.root,
    spine,
    gates: [
      { id: "verify", status: "pass" },
      { id: "compose", status: "pass" },
    ],
    outputs: [outputRow(options.root, BUNDLES_REL)],
  });
  const file = writeReceipt(options.root, receipt);
  const rel = path.relative(options.root, file).split(path.sep).join("/");
  if (options.json) {
    console.log(JSON.stringify({ ok: receipt.ok, file: rel, runId: receipt.runId, inputs: receipt.inputs.length, outputs: receipt.outputs.length }, null, 2));
  } else {
    console.log(`g28-receipts: ${receipt.ok ? "pass" : "fail"} (${rel}, ${receipt.inputs.length} inputs, ${receipt.outputs.length} output)`);
  }
  process.exit(receipt.ok ? 0 : 1);
}

/** Name every changed file with the hash the receipt holds and the hash on disk now. */
function reportDrift(check) {
  console.error(`g28-receipts: FAIL: receipt ${check.runId} does not match the files on disk.`);
  for (const row of check.mismatches) {
    console.error(`  ${row.path}: recorded ${row.recorded}, now ${row.actual || "missing"}`);
  }
  console.error("Fix: restore the file with git checkout -- <path>, or run node scripts/gates/g28-receipts.mjs --accept to record the change on purpose.");
  process.exit(1);
}

/** Prove the gate itself: one extra byte must fail, and putting the byte back must pass. */
function selfTest() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "g28-receipts-"));
  let problem = null;
  try {
    const input = path.join(dir, "input.txt");
    fs.writeFileSync(input, "one byte at a time\n");
    const receipt = {
      runId: "self-test",
      startedAt: "2026-01-01T00:00:00.000Z",
      canonHash: `sha256:${"0".repeat(64)}`,
      indexHash: `sha256:${"0".repeat(64)}`,
      inputs: [{ path: "input.txt", sha256: fileHash(input, fs) }],
      outputs: [],
      gates: [{ id: "self-test", status: "pass" }],
      ok: true,
    };
    if (!checkReceipt(dir, receipt).ok) problem = "a receipt that matches its own file must pass";
    fs.appendFileSync(input, "x");
    const tampered = checkReceipt(dir, receipt);
    const row = tampered.mismatches[0];
    if (!problem && tampered.ok) problem = "one extra byte must fail the check";
    if (!problem && (!row || row.path !== "input.txt" || !row.actual || row.recorded === row.actual)) {
      problem = "a failed check must name the file and both hashes";
    }
    fs.writeFileSync(input, "one byte at a time\n");
    if (!problem && !checkReceipt(dir, receipt).ok) problem = "the file put back must pass again";
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  if (problem) {
    console.error(`g28-receipts self-test: ${problem}`);
    process.exit(1);
  }
  console.log("g28-receipts self-test: pass (one byte fails, the file put back passes)");
  process.exit(0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`g28-receipts: ${error.message}`);
    process.exit(error.exitCode || 1);
  }
}
