#!/usr/bin/env node
/**
 * What this is: the picture provenance verifier proposal. It reads an art ledger, opens each saved picture, and says if the file still matches the hash the ledger recorded.
 * Why it exists: a prompt and a hash are the only two things that let a later reader prove which picture was approved, so the hash must be recomputed, not trusted.
 * How to use it: run node proposals/gates-phase-3/scripts/verify-art-provenance.mjs --ledger path/to/art-ledger.json --root path/to/repo.
 * Next step: fix the line it prints, then run it again. A clean run prints nothing and exits 0.
 *
 * The rules it carries: INV-002 the hash matches the file, INV-004 the maker is not the judge, INV-006 path and hash go together, INV-008 one picture, one place.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

/** Read a ledger file and return its plate rows. */
export function readLedger(file) {
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  return Object.entries(raw).filter(([key, value]) => !key.startsWith("_") && !key.startsWith("$") && value && Array.isArray(value.history));
}

/** The sha256 of a file, or an empty string when the file is not there. */
export function hashFile(file) {
  if (!fs.existsSync(file)) return "";
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

/** Report a try whose path and hash do not agree. */
export function pairProblems(rowKey, item) {
  const problems = [];
  const hasPath = String(item.candidate_path || "").trim() !== "";
  const hasHash = String(item.sha256 || "").trim() !== "";
  if (hasPath !== hasHash) {
    problems.push({
      inv: "INV-006",
      at: `${rowKey} try ${item.attempt}`,
      message: "the picture path and the sha256 must both be set, or both be empty.",
      fix: hasPath ? "save the file and record its sha256." : "clear the path, or save the file it names.",
    });
  }
  return problems;
}

/** Report a try whose recorded hash no longer matches the file on disk. */
export function hashProblems(rowKey, item, root) {
  const problems = [];
  const rel = String(item.candidate_path || "").trim();
  const want = String(item.sha256 || "").trim();
  if (!rel || !want) return problems;
  const file = path.isAbsolute(rel) ? rel : path.join(root, rel);
  if (!fs.existsSync(file)) {
    problems.push({
      inv: "INV-002",
      at: `${rowKey} try ${item.attempt}`,
      message: `the ledger names "${rel}" but that file is not there.`,
      fix: "restore the file, or correct the path in the ledger.",
    });
    return problems;
  }
  const got = hashFile(file);
  if (got !== want) {
    problems.push({
      inv: "INV-002",
      at: `${rowKey} try ${item.attempt}`,
      message: `"${rel}" hashes to ${got.slice(0, 12)}…, but the ledger says ${want.slice(0, 12)}…. The file changed after it was approved.`,
      fix: "put the approved file back, or record a new try with the new hash and a new grade.",
    });
  }
  return problems;
}

/** Report a graded try with no maker, no judge, or one tool doing both jobs. */
export function judgeProblems(rowKey, item) {
  const problems = [];
  const maker = String(item.maker || "").trim();
  const judge = String(item.judge || "").trim();
  if (item.grade === "pending") return problems;
  if (!maker || !judge) {
    problems.push({
      inv: "INV-004",
      at: `${rowKey} try ${item.attempt}`,
      message: "a graded try must name a maker and a judge.",
      fix: "set maker and judge to the tool or person that did each job.",
    });
    return problems;
  }
  if (maker.toLowerCase() === judge.toLowerCase()) {
    problems.push({
      inv: "INV-004",
      at: `${rowKey} try ${item.attempt}`,
      message: `"${maker}" made and judged this try. A tool that grades its own work passes everything.`,
      fix: "a different tool or model must judge it.",
    });
  }
  return problems;
}

/** Report one picture file placed on more than one plate. */
export function placementProblems(rows) {
  const places = new Map();
  for (const [key, row] of rows) {
    for (const item of row.history) {
      const rel = String(item.candidate_path || "").trim();
      if (!rel || item.grade !== "pass") continue;
      places.set(rel, [...(places.get(rel) || []), key]);
    }
  }
  const problems = [];
  for (const [rel, keys] of places) {
    if (keys.length > 1) {
      problems.push({
        inv: "INV-008",
        at: rel,
        message: `one picture is placed on ${keys.length} plates (${keys.join(", ")}). Two plates that share a file cannot change apart.`,
        fix: "save a separate file for each plate, or name the plate this file really belongs to.",
      });
    }
  }
  return problems;
}

/** Run every provenance rule over one ledger. */
export function run({ ledger, root = path.dirname(ledger) }) {
  const rows = readLedger(ledger);
  const problems = [];
  for (const [key, row] of rows) {
    for (const item of row.history) {
      problems.push(...pairProblems(key, item));
      problems.push(...hashProblems(key, item, root));
      problems.push(...judgeProblems(key, item));
    }
  }
  problems.push(...placementProblems(rows));
  return problems;
}

/** Print the problems as one line each, grouped by rule. */
export function report(problems, file) {
  const order = ["INV-002", "INV-004", "INV-006", "INV-008"];
  const sorted = [...problems].sort((a, b) => order.indexOf(a.inv) - order.indexOf(b.inv) || a.at.localeCompare(b.at));
  for (const problem of sorted) {
    process.stderr.write(`${file}: ${problem.at}: ${problem.message} Fix: ${problem.fix}\n`);
  }
  return sorted.length;
}

if (process.argv[1] && process.argv[1].endsWith("verify-art-provenance.mjs")) {
  const args = process.argv.slice(2);
  const at = args.indexOf("--ledger");
  const file = at === -1 ? "" : args[at + 1];
  if (!file) {
    process.stderr.write("usage: verify-art-provenance.mjs --ledger path/to/art-ledger.json [--root dir]\n");
    process.exit(2);
  }
  const rootAt = args.indexOf("--root");
  const root = rootAt === -1 ? path.dirname(file) : args[rootAt + 1];
  const count = report(run({ ledger: file, root }), file);
  process.exit(count === 0 ? 0 : 1);
}
