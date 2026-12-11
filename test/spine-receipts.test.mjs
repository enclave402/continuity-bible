// What this is: tests for receipts, the run record that ties every input to every output by hash.
// Why it exists: a receipt is only worth something if one changed byte fails it. These tests prove that.
// How to use it: run node --test test/spine-receipts.test.mjs.
// Next step: run npm run verify before you commit.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { open } from "../core/spine.mjs";
import { composeAll } from "../core/compose.mjs";
import {
  BUNDLES_REL, buildReceipt, checkReceipt, inputPaths, latestReceipt, outputRow, writeBundles, writeReceipt,
} from "../core/receipts.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const gateScript = path.join(root, "scripts", "gates", "g28-receipts.mjs");
const spineScript = path.join(root, "scripts", "spine.mjs");

/** A throwaway repo with one small canon entry, so a test never reads or writes the real inputs. */
function tempRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "receipts-"));
  const entry = {
    id: "INV-001",
    statement: "Keep one name for one person.",
    evidence: [{ file: "canon/CANON.md", line: 1 }],
    owning_repo: "continuity-bible",
    enforcement: { status: "existing", coverage: "full", mechanism: "test/spine-receipts.test.mjs" },
  };
  const files = {
    "canon/CANON.md": [
      "# Test canon",
      "",
      "```json canon-data",
      JSON.stringify({ entries: [entry] }, null, 2),
      "```",
      "",
    ].join("\n"),
    "character-registry.json": JSON.stringify({
      schema: "continuity/character-registry@2",
      schemaVersion: 2,
      characters: { "sample-person": { name: "Person One", kind: "person", aliases: [] } },
      invariants: [],
    }, null, 2),
    "registry/climax-plates.json": JSON.stringify({ climax_plates: {} }, null, 2),
    "registry/props.json": JSON.stringify({ schema: "continuity/props@1", schemaVersion: 1, props: [] }, null, 2),
    "registry/facts.json": JSON.stringify({ schema: "continuity/facts@1", schemaVersion: 1, facts: [] }, null, 2),
    "registry/timeline.json": JSON.stringify({ schema: "continuity/timeline@1", schemaVersion: 1, events: [] }, null, 2),
  };
  for (const [rel, body] of Object.entries(files)) {
    const target = path.join(dir, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, body);
  }
  fs.mkdirSync(path.join(dir, "schemas"), { recursive: true });
  fs.copyFileSync(path.join(root, "schemas", "canon.schema.json"), path.join(dir, "schemas", "canon.schema.json"));
  return dir;
}

/** A complete receipt for the temp repo, minted the same way verify mints it. */
function mint(dir) {
  const spine = open(dir);
  writeBundles(dir, composeAll({ spine }));
  const receipt = buildReceipt({
    command: "verify",
    root: dir,
    spine,
    gates: [{ id: "spine", status: "pass" }],
    outputs: [outputRow(dir, BUNDLES_REL)],
  });
  writeReceipt(dir, receipt);
  return receipt;
}

test("a receipt holds the eight keys, every input, the output, and its hashes", () => {
  const dir = tempRepo();
  try {
    const receipt = mint(dir);
    assert.deepEqual(Object.keys(receipt), ["runId", "startedAt", "canonHash", "indexHash", "inputs", "outputs", "gates", "ok"]);
    assert.match(receipt.canonHash, /^sha256:[0-9a-f]{64}$/);
    assert.match(receipt.indexHash, /^sha256:[0-9a-f]{64}$/);
    assert.equal(receipt.inputs.length, inputPaths(dir).length, "every spine input is recorded");
    for (const input of receipt.inputs) assert.match(input.sha256, /^sha256:[0-9a-f]{64}$/);
    assert.equal(receipt.outputs.length, 1);
    assert.equal(receipt.outputs[0].path, "registry/.index/bundles.json");
    assert.match(receipt.outputs[0].sha256, /^sha256:[0-9a-f]{64}$/);
    assert.equal(receipt.ok, true);
    assert.equal(latestReceipt(dir).runId, receipt.runId);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  }
});

test("one extra byte in an input fails with the file and both hashes, and putting it back passes", () => {
  const dir = tempRepo();
  try {
    const receipt = mint(dir);
    const target = receipt.inputs.find((input) => input.path === "registry/props.json") || receipt.inputs[0];
    const file = path.join(dir, target.path);
    const before = fs.readFileSync(file);

    fs.appendFileSync(file, " ");
    const tampered = checkReceipt(dir, receipt);
    assert.equal(tampered.ok, false, "a changed byte must fail");
    const row = tampered.mismatches.find((item) => item.path === target.path);
    assert.ok(row, "the mismatch names the file");
    assert.equal(row.recorded, target.sha256, "the receipt hash is reported");
    assert.match(row.actual, /^sha256:[0-9a-f]{64}$/);
    assert.notEqual(row.actual, row.recorded, "both hashes differ, so both are shown");

    fs.writeFileSync(file, before);
    const restored = checkReceipt(dir, receipt);
    assert.deepEqual(restored.mismatches, []);
    assert.equal(restored.ok, true, "the file put back passes again");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  }
});

test("the receipt gate fails on one changed byte and passes again once it is restored", () => {
  const dir = tempRepo();
  try {
    const minted = spawnSync(process.execPath, [gateScript, "--root", dir], { encoding: "utf8" });
    assert.equal(minted.status, 0, minted.stderr);
    assert.match(minted.stdout, /g28-receipts: pass/);

    assert.equal(spawnSync(process.execPath, [gateScript, "--root", dir, "--check"], { encoding: "utf8" }).status, 0);

    const target = path.join(dir, "registry", "facts.json");
    const before = fs.readFileSync(target);
    fs.appendFileSync(target, " ");
    const failed = spawnSync(process.execPath, [gateScript, "--root", dir, "--check"], { encoding: "utf8" });
    assert.equal(failed.status, 1, "a changed byte must fail the gate");
    assert.match(failed.stderr, /registry\/facts\.json: recorded sha256:[0-9a-f]{64}, now sha256:[0-9a-f]{64}/);

    fs.writeFileSync(target, before);
    const passed = spawnSync(process.execPath, [gateScript, "--root", dir, "--check"], { encoding: "utf8" });
    assert.equal(passed.status, 0, passed.stderr);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  }
});

test("compose writes a receipt too, and the same inputs give the same hashes twice", () => {
  const dir = tempRepo();
  try {
    const first = spawnSync(process.execPath, [spineScript, "compose", "--root", dir], { encoding: "utf8" });
    assert.equal(first.status, 0, first.stderr);
    const one = latestReceipt(dir);
    assert.ok(one, "compose writes a receipt");
    assert.equal(one.gates[0].id, "compose");
    assert.match(one.runId, /^compose-/);

    const second = spawnSync(process.execPath, [spineScript, "compose", "--root", dir], { encoding: "utf8" });
    assert.equal(second.status, 0, second.stderr);
    const two = latestReceipt(dir);
    assert.deepEqual(two.inputs, one.inputs, "the same files give the same input hashes");
    assert.deepEqual(two.indexHash, one.indexHash);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  }
});
