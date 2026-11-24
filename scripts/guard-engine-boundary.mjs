#!/usr/bin/env node
/**
 * guard-engine-boundary.mjs: fails when a tracked file gains a line from the banned-word list.
 *
 * What this is: the engine boundary guard. It counts bad lines in each tracked file and compares the count to a list.
 * Why it exists: old lines can wait. A new line must fail, and the list must only get shorter.
 * How to use it: run node scripts/guard-engine-boundary.mjs. Pass --root to point at another folder.
 * Next step: if a count fell, run the same command with --update-baseline.
 *
 * Terms, each with its concept page in the continuity bible:
 *   shrink-only list: docs/4-explanation/concepts/SHRINK-ONLY-LIST.md
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CONFIG_REL = "scripts/guard-engine-boundary.config.json";
const BASELINE_REL = "scripts/guard-engine-boundary-baseline.json";

function fail(message) {
  console.error(message);
  process.exit(1);
}

function gitEnv() {
  const env = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!key.startsWith("GIT_")) env[key] = value;
  }
  env.GIT_CONFIG_GLOBAL = "/dev/null";
  env.GIT_CONFIG_NOSYSTEM = "1";
  return env;
}

function readJson(file, label) {
  if (!fs.existsSync(file)) return null;
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    fail(`boundary: ${label} is not valid JSON (${error.message}). Fix: correct that file, then run the check again.`);
  }
  return data;
}

function loadConfig(root) {
  const file = path.join(root, CONFIG_REL);
  const data = readJson(file, CONFIG_REL);
  if (!data) fail(`boundary: ${CONFIG_REL} is missing. Fix: add that file with a words list and a skip list.`);
  if (!Array.isArray(data.words) || data.words.length === 0 || data.words.some((word) => typeof word !== "string" || !word.trim())) {
    fail(`boundary: the words list in ${CONFIG_REL} is empty. Fix: add the words, one string each.`);
  }
  if (!Array.isArray(data.skip)) fail(`boundary: skip in ${CONFIG_REL} must be a list. Fix: set skip to a list of paths.`);
  return {
    words: data.words.map((word) => word.toLowerCase()),
    skip: new Set(data.skip),
  };
}

function listFiles(root) {
  const run = spawnSync("git", ["-C", root, "ls-files", "-z"], { env: gitEnv() });
  if (run.status !== 0) fail(`boundary: git ls-files failed. Fix: run this check inside a git repo. ${run.stderr}`);
  return run.stdout.toString("utf8").split("\0").filter(Boolean);
}

function lineText(text) {
  const parts = text.split("\n");
  if (parts.length && parts.at(-1) === "") parts.pop();
  return parts;
}

/** Count bad lines per file. A line counts once. Hits are kept for files that fail. */
export function scan(root, config) {
  const counts = new Map();
  const hits = new Map();
  for (const rel of listFiles(root)) {
    if (config.skip.has(rel)) continue;
    const abs = path.join(root, rel);
    const buf = fs.readFileSync(abs);
    if (buf.includes(0)) continue;
    const lines = lineText(buf.toString("utf8"));
    const found = [];
    for (let i = 0; i < lines.length; i++) {
      const lower = lines[i].toLowerCase();
      const words = config.words.filter((word) => lower.includes(word));
      if (!words.length) continue;
      for (const word of words) found.push({ line: i + 1, word });
    }
    if (found.length) {
      counts.set(rel, new Set(found.map((hit) => hit.line)).size);
      hits.set(rel, found);
    }
  }
  return { counts, hits };
}

function loadBaseline(root) {
  const file = path.join(root, BASELINE_REL);
  const data = readJson(file, BASELINE_REL);
  if (!data) return { file, counts: new Map(), present: false };
  const files = data.files && typeof data.files === "object" ? data.files : null;
  if (!files) fail(`boundary: ${BASELINE_REL} has no files object. Fix: give it a files object, or delete it and run --init-baseline.`);
  const counts = new Map();
  for (const [rel, count] of Object.entries(files)) {
    if (!Number.isInteger(count) || count < 1) fail(`boundary: ${rel} has a bad count in ${BASELINE_REL}. Fix: use a whole number above 0, or drop the file.`);
    counts.set(rel, count);
  }
  return { file, counts, present: true };
}

function writeBaseline(file, counts) {
  const files = {};
  for (const rel of [...counts.keys()].sort()) files[rel] = counts.get(rel);
  const body = {
    _about: {
      what: "The baseline for the engine boundary guard. One count of old bad lines per file.",
      why: "The list may get shorter. It may never grow. Old lines wait. New lines fail.",
      how: "The boundary check reads it. --init-baseline writes it once. --update-baseline only lowers a count.",
      next: "Run npm run check:boundary.",
    },
    files,
  };
  fs.writeFileSync(file, `${JSON.stringify(body, null, 2)}\n`);
}

function parseArgs(argv) {
  const out = { root: process.cwd(), init: false, update: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--root") {
      out.root = path.resolve(argv[++i] || "");
      if (!out.root) fail("boundary: --root needs a folder. Fix: pass the folder after --root.");
    } else if (arg === "--init-baseline") out.init = true;
    else if (arg === "--update-baseline") out.update = true;
    else fail(`boundary: unknown argument ${arg}. Fix: use --root, --init-baseline, or --update-baseline.`);
  }
  if (out.init && out.update) fail("boundary: --init-baseline and --update-baseline cannot run together. Fix: pick one.");
  return out;
}

function report(counts, hits, baseline) {
  const problems = [];
  const files = new Set([...counts.keys(), ...baseline.keys()]);
  for (const rel of [...files].sort()) {
    const count = counts.get(rel) || 0;
    const allowed = baseline.get(rel) || 0;
    if (count > allowed) {
      for (const hit of hits.get(rel) || []) console.log(`${rel}:${hit.line}: ${hit.word}`);
      problems.push(`${rel}: ${count} bad line(s), list allows ${allowed}. Fix: remove the new line. Do not raise the list.`);
    } else if (count < allowed) {
      problems.push(`${rel}: ${count} bad line(s), list has ${allowed}. Fix: run node scripts/guard-engine-boundary.mjs --update-baseline`);
    }
  }
  return problems;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const config = loadConfig(args.root);
  const { counts, hits } = scan(args.root, config);
  const baseline = loadBaseline(args.root);

  if (args.init) {
    if (baseline.present) fail(`boundary: ${BASELINE_REL} already exists. Fix: do not run --init-baseline again.`);
    const kept = new Map([...counts].filter(([, count]) => count > 0));
    writeBaseline(baseline.file, kept);
    const lines = [...kept.values()].reduce((sum, count) => sum + count, 0);
    console.log(`boundary: wrote ${BASELINE_REL} (${lines} line(s) in ${kept.size} file(s)).`);
    return;
  }

  if (args.update) {
    if (!baseline.present) fail(`boundary: ${BASELINE_REL} is missing. Fix: run --init-baseline once before --update-baseline.`);
    for (const [rel, count] of counts) {
      const allowed = baseline.counts.get(rel) || 0;
      if (count > allowed) fail(`boundary: ${rel} is ${count}, above ${allowed}. Fix: --update-baseline cannot raise a count or add a file.`);
    }
    const next = new Map();
    for (const [rel, allowed] of baseline.counts) {
      const count = counts.get(rel) || 0;
      if (count > 0) next.set(rel, count);
    }
    writeBaseline(baseline.file, next);
    console.log(`boundary: updated ${BASELINE_REL}.`);
    return;
  }

  const problems = report(counts, hits, baseline.counts);
  if (problems.length) fail(["boundary: the list does not match.", ...problems].join("\n"));
  console.log("boundary: pass");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
