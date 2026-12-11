/**
 * receipts.mjs: writes and checks the receipt that ties a run's inputs to its outputs.
 *
 * What this is: the receipt rule. One file per run holds the hash of every input and every output.
 * Why it exists: a gate can pass while a file changed after it ran. A hash shows what the run really read.
 * How to use it: import { buildReceipt, writeReceipt, latestReceipt, checkReceipt } from "../core/receipts.mjs".
 * Next step: run node scripts/spine.mjs verify, then read the receipt it writes in receipts/.
 */
import fs from "node:fs";
import path from "node:path";
import { fileHash } from "./hash.mjs";

export const RECEIPTS_DIR = "receipts";
export const DERIVED_DIR = path.join("registry", ".index");
export const BUNDLES_REL = path.join(DERIVED_DIR, "bundles.json");

// The files the spine reads. A new record in one of the folders below joins the list on its own.
const FIXED_INPUTS = [
  path.join("canon", "CANON.md"),
  "character-registry.json",
  path.join("registry", "climax-plates.json"),
  path.join("registry", "props.json"),
  path.join("registry", "facts.json"),
  path.join("registry", "timeline.json"),
];
const INPUT_DIRS = [path.join("registry", "knowledge"), path.join("registry", "world")];

function toPosix(value) {
  return value.split(path.sep).join("/");
}

/** Every file the spine reads, as repo-relative paths, sorted so the list is the same on every run. */
export function inputPaths(root) {
  const found = [];
  for (const rel of FIXED_INPUTS) if (fs.existsSync(path.join(root, rel))) found.push(toPosix(rel));
  for (const dir of INPUT_DIRS) {
    for (const file of listJsonFiles(path.join(root, dir))) found.push(toPosix(path.relative(root, file)));
  }
  return [...new Set(found)].sort();
}

/** One {path, sha256} row per file, read fresh from disk. */
export function hashFiles(root, paths) {
  return paths.map((rel) => ({ path: rel, sha256: fileHash(path.join(root, rel), fs) }));
}

/** The rows for every input, in the order inputPaths gives. */
export function inputRows(root) {
  return hashFiles(root, inputPaths(root));
}

/** A run id that cannot clash: the command, the start time in UTC, and the front of the index hash. */
export function newRunId(command, startedAt, indexHash) {
  const stamp = startedAt.replace(/[-:.]/g, "");
  return `${command}-${stamp}-${String(indexHash).replace(/^sha256:/, "").slice(0, 12)}`;
}

/** The receipt for one run. The shape is fixed: a reader depends on these eight keys. */
export function buildReceipt({ command, root, spine, gates = [], outputs = [], startedAt = new Date().toISOString() }) {
  const indexHash = spine.index.inputHash;
  return {
    runId: newRunId(command, startedAt, indexHash),
    startedAt,
    canonHash: spine.canon.canonHash,
    indexHash,
    inputs: inputRows(root),
    outputs,
    gates,
    ok: gates.length > 0 && gates.every((gate) => gate.status === "pass"),
  };
}

/** Write one receipt under receipts/ and return its path. */
export function writeReceipt(root, receipt) {
  const dir = path.join(root, RECEIPTS_DIR);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${receipt.runId}.json`);
  fs.writeFileSync(file, `${JSON.stringify(receipt, null, 2)}\n`);
  return file;
}

/** Every readable receipt, oldest first. Files that are not receipts are skipped, not trusted. */
export function readReceipts(root) {
  const dir = path.join(root, RECEIPTS_DIR);
  if (!fs.existsSync(dir)) return [];
  const rows = [];
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith(".json")) continue;
    try {
      const receipt = JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
      if (receipt && typeof receipt.runId === "string" && Array.isArray(receipt.inputs)) rows.push(receipt);
    } catch {
      continue;
    }
  }
  return rows.sort((a, b) => String(a.startedAt).localeCompare(String(b.startedAt)) || a.runId.localeCompare(b.runId));
}

/** The newest receipt, or null when no run has written one yet. */
export function latestReceipt(root) {
  const rows = readReceipts(root);
  return rows.length ? rows[rows.length - 1] : null;
}

/** Compare the files on disk to the hashes a receipt recorded. Any difference is named with both hashes. */
export function checkReceipt(root, receipt) {
  const mismatches = [];
  for (const input of receipt.inputs || []) {
    const file = path.join(root, input.path);
    if (!fs.existsSync(file)) {
      mismatches.push({ path: input.path, recorded: input.sha256, actual: null, why: "missing" });
      continue;
    }
    const actual = fileHash(file, fs);
    if (actual !== input.sha256) mismatches.push({ path: input.path, recorded: input.sha256, actual, why: "changed" });
  }
  return { ok: mismatches.length === 0, mismatches, runId: receipt.runId };
}

/** The output row for a file the run just wrote. */
export function outputRow(root, rel) {
  return { path: toPosix(rel), sha256: fileHash(path.join(root, rel), fs) };
}

/** Write the composed bundles under the derived folder, so the receipt has an output to bind. */
export function writeBundles(root, bundles) {
  const file = path.join(root, BUNDLES_REL);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify({ count: bundles.length, bundles }, null, 2)}\n`);
  return file;
}

function listJsonFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listJsonFiles(full);
    return entry.name.endsWith(".json") ? [full] : [];
  });
}
