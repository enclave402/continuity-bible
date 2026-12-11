#!/usr/bin/env node
/**
 * record-gate-lib.mjs: the schema, evidence and story-position checks that G23 to G27 share.
 *
 * What this is: shared checks for the five record gates.
 * Why it exists: a record with no proof must fail in every gate.
 * How to use it: import schemaProblems, evidenceProblems, recordFor and requireSpine from here.
 * Next step: run a gate with --test, then run verify.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validate } from "../../core/registry.mjs";
import { open } from "../../core/spine.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const IS_PINNED_CONSUMER = path.basename(path.resolve(HERE, "..", "..")) === "continuity-bible"
  && path.basename(path.resolve(HERE, "..", "..", "..")) === "scripts";
export const SCHEMA_DIR = IS_PINNED_CONSUMER
  ? path.resolve(HERE, "..", "..")
  : path.resolve(HERE, "..", "..", "schemas", "continuity");
export const FIXTURE_DIR = path.resolve(HERE, "..", "fixtures", "gates");

const SCHEMAS = {
  knowledge: "knowledge.v1.schema.json",
  props: "props.v1.schema.json",
  timeline: "timeline.v1.schema.json",
  "world-entry": "world-entry.v1.schema.json",
  facts: "facts.v1.schema.json",
  proposal: "proposal.v1.schema.json",
};

export function parseArgs(argv = process.argv.slice(2)) {
  const out = { root: process.cwd(), test: false, json: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--root") out.root = path.resolve(argv[++i] || "");
    else if (argv[i] === "--test") out.test = true;
    else if (argv[i] === "--json") out.json = true;
    else throw new Error(`unknown argument ${argv[i]}. Fix: use --root <dir>, --test or --json.`);
  }
  return out;
}

export function loadSchema(name) {
  return readJson(path.join(SCHEMA_DIR, name), `schema ${name}`);
}

export function schemaProblems(record, type) {
  const base = loadSchema("base.v1.schema.json");
  const specific = loadSchema(SCHEMAS[type]);
  return [...validate(base, record, "$"), ...validate(specific, record, "$")];
}

export function readJson(file, label) {
  if (!fs.existsSync(file)) {
    const error = new Error(`${label}: file missing: ${file}. Fix: restore the file, or point --root at the repo that holds it.`);
    error.exitCode = 1;
    throw error;
  }
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    const wrapped = new Error(`${label}: ${file} is not valid JSON (${error.message}). Fix: correct the JSON.`);
    wrapped.exitCode = 1;
    throw wrapped;
  }
}

export function evidenceProblems(root, evidence, at) {
  const list = Array.isArray(evidence) ? evidence : [];
  if (!list.length) return [`${at}: evidence is empty. Fix: name the file and lines that prove this record.`];
  const problems = [];
  for (const [index, item] of list.entries()) {
    const where = `${at}.evidence[${index}]`;
    if (!item || typeof item.path !== "string" || !item.path) problems.push(`${where}: path is empty. Fix: name a repo-relative file.`);
    if (!item || typeof item.lines !== "string" || !item.lines.trim()) problems.push(`${where}: lines is empty. Fix: name the line or line range.`);
  }
  return problems;
}

export function registryCharacters(spine, problems) {
  requireSpine(spine);
  const chars = spine.registry?.characters || {};
  if (!Object.keys(chars).length) problems.push("character-registry.json: missing. Fix: the knowledge and props gates need the character ids.");
  return chars;
}

export function listJsonFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listJsonFiles(full);
    return entry.name.endsWith(".json") ? [full] : [];
  });
}

export function comparePosition(a, b) {
  if (a.chapter !== b.chapter) return a.chapter < b.chapter ? -1 : 1;
  if (a.scene !== b.scene) return a.scene < b.scene ? -1 : 1;
  return 0;
}

export function isSpine(spine) {
  return Boolean(spine) && typeof spine === "object" && typeof spine.root === "string" && Boolean(spine.snapshots);
}

/** Gates consume an opened spine snapshot; passing a root path string is refused. */
export function requireSpine(spine) {
  if (!isSpine(spine)) {
    const error = new Error("gate requires an opened spine snapshot, not a root path string. Fix: pass open(root) from core/spine.mjs.");
    error.exitCode = 1;
    throw error;
  }
  return spine;
}

/** Read a record strictly from the immutable spine snapshot, never re-reading spine.root. */
export function recordFor(spine, kind) {
  requireSpine(spine);
  const value = spine.snapshots?.[kind];
  if (value === null || value === undefined) {
    const error = new Error(`${kind}: record missing from spine snapshot. Fix: restore the record under registry/ or proposals/.`);
    error.exitCode = 1;
    throw error;
  }
  return value;
}

export function report(name, { problems, checked }, json) {
  if (json) {
    console.log(JSON.stringify({ gate: name, ok: problems.length === 0, checked, problems }, null, 2));
  } else if (problems.length) {
    for (const problem of problems) console.error(`${name}: ${problem}`);
    console.error(`${name}: fail (${problems.length} problem(s), ${checked} record(s) read)`);
  } else {
    console.log(`${name}: pass (${checked} record(s) read)`);
  }
  process.exit(problems.length ? 1 : 0);
}

export function selfTest(name, run, expectation) {
  const valid = run(open(path.join(FIXTURE_DIR, name, "valid"), { allowPartial: true }));
  const invalid = run(open(path.join(FIXTURE_DIR, name, "invalid"), { allowPartial: true }));
  const problems = [];
  if (valid.problems.length) problems.push(`valid fixture failed: ${valid.problems.join("; ")}`);
  if (!invalid.problems.length) problems.push("invalid fixture passed, but it must fail");
  if (expectation && !invalid.problems.some((problem) => expectation.test(problem))) {
    problems.push(`invalid fixture failed without the expected message ${expectation}: ${invalid.problems.join("; ")}`);
  }
  if (problems.length) {
    for (const problem of problems) console.error(`${name} self-test: ${problem}`);
    process.exit(1);
  }
  console.log(`${name} self-test: pass (valid ok, invalid rejected)`);
  process.exit(0);
}
