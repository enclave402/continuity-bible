#!/usr/bin/env node
/**
 * guard-registry-readers.mjs: fails when a script adds a direct read of the registry file.
 *
 * What this is: the registry reader guard. It finds scripts that open character-registry.json themselves, counts
 *   the reads per file, and compares each count to a list that may only get shorter.
 * Why it exists: every direct read parses the file again and fills its own gaps, so two scripts can disagree.
 *   One loader, core/registry.mjs, is opened once by core/spine.mjs and handed to everyone else.
 * How to use it: run node scripts/guard-registry-readers.mjs. --init-baseline writes the list once.
 *   --update-baseline only lowers a count. --root points at another folder.
 * Next step: read the line named in the failure. Replace the direct read with open() from core/spine.mjs.
 *
 * Terms, each with its concept page in the continuity bible:
 *   shrink-only list: docs/4-explanation/concepts/SHRINK-ONLY-LIST.md
 *   one home for each fact: docs/4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md
 *
 * Rules, in order:
 *   1. A read is a read call whose brackets hold the file name, or a name a script gave to that file.
 *   2. A file in the loader list is where the read belongs. It is never counted.
 *   3. A file in the baseline may keep the reads it has. It may not gain one.
 *   4. A file whose count fell must leave the list, or lower its count, in the same change.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CONFIG_REL = "scripts/guard-registry-readers.config.json";
const BASELINE_REL = "scripts/guard-registry-readers-baseline.json";
const MAX_SPAN = 4000;

function fail(message) {
  console.error(message);
  process.exit(1);
}

function gitEnv() {
  const env = {};
  for (const [key, value] of Object.entries(process.env)) if (!key.startsWith("GIT_")) env[key] = value;
  env.GIT_CONFIG_GLOBAL = "/dev/null";
  env.GIT_CONFIG_NOSYSTEM = "1";
  return env;
}

function readJson(file, label) {
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    fail(`registry-readers: ${label} is not valid JSON (${error.message}). Fix: correct that file, then run the check again.`);
  }
}

function loadConfig(root) {
  const file = path.join(root, CONFIG_REL);
  const data = readJson(file, CONFIG_REL);
  if (!data) fail(`registry-readers: ${CONFIG_REL} is missing. Fix: restore that file.`);
  if (typeof data.registry_file !== "string" || !data.registry_file) fail(`registry-readers: registry_file in ${CONFIG_REL} is empty. Fix: name the file to watch.`);
  for (const key of ["loader", "read_calls", "scope", "skip"]) {
    if (!Array.isArray(data[key]) || data[key].some((value) => typeof value !== "string" || !value)) {
      fail(`registry-readers: ${key} in ${CONFIG_REL} must be a list of names. Fix: give each entry as a string.`);
    }
  }
  return {
    registryFile: data.registry_file,
    loader: new Set(data.loader),
    readCalls: data.read_calls,
    scope: data.scope,
    skip: new Set(data.skip),
  };
}

/** Tracked and new files, so a read that is staged or not yet committed is still seen. */
function listFiles(root) {
  const run = spawnSync("git", ["-C", root, "ls-files", "--cached", "--others", "--exclude-standard", "-z"], { env: gitEnv(), maxBuffer: 64 * 1024 * 1024 });
  if (run.status !== 0) fail(`registry-readers: git ls-files failed. Fix: run this check inside a git repo. ${run.stderr || ""}`);
  return [...new Set(run.stdout.toString("utf8").split("\0").filter(Boolean))];
}

function inScope(rel, config) {
  if (config.skip.has(rel)) return false;
  return config.scope.some((entry) => (entry.endsWith("/") ? rel.startsWith(entry) : rel === entry));
}

/** How many times a name is declared or set in one file. A name used twice is not a lasting name for the file. */
function assignmentsOf(text, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const matches = text.match(new RegExp(`(^|[^\\w$])${escaped}\\s*(?:=(?!=)|:(?!:))`, "g"));
  return matches ? matches.length : 0;
}

/** True when the name is a parameter of a function in this file, so another function can hold its own. */
function isParameter(text, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (new RegExp(`function[^(]*\\([^)]*\\b${escaped}\\b`).test(text)) return true;
  return new RegExp(`\\([^)]*\\b${escaped}\\b[^)]*\\)\\s*=>`).test(text);
}

/** Names a script gave to the registry file. A name counts only when it is set once, on the line that names the file. */
function namesFor(text, literal) {
  const names = new Set([literal]);
  const lineRe = new RegExp(literal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  for (const line of text.split("\n")) {
    if (!lineRe.test(line)) continue;
    for (const match of line.matchAll(/(?:^|[^\w$.])([A-Za-z_$][\w$]*)\s*(?:=|:)/g)) {
      const name = match[1];
      if (name === literal || names.has(name)) continue;
      if (assignmentsOf(text, name) !== 1 || isParameter(text, name)) continue;
      names.add(name);
    }
  }
  return names;
}

/** The span of text each read call covers, found by counting brackets from its opening one. */
function readSpans(text, calls) {
  const spans = [];
  for (const call of calls) {
    let from = 0;
    while ((from = text.indexOf(call, from)) !== -1) {
      const open = from + call.length - 1;
      let depth = 0;
      let end = -1;
      for (let i = open; i < text.length && i < open + MAX_SPAN; i++) {
        if (text[i] === "(") depth++;
        else if (text[i] === ")") {
          depth--;
          if (depth === 0) {
            end = i;
            break;
          }
        }
      }
      spans.push({ start: from, end: end === -1 ? Math.min(text.length, open + MAX_SPAN) : end });
      from += call.length;
    }
  }
  return spans.sort((a, b) => a.start - b.start);
}

function lineAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text[i] === "\n") line++;
  return line;
}

/** Every read of the registry file in one script, as line numbers. */
export function readsIn(text, config) {
  const names = namesFor(text, config.registryFile);
  const escaped = [...names].map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const nameRe = new RegExp(`(^|[^\\w$])(${escaped.join("|")})([^\\w$]|$)`);
  const lines = new Set();
  for (const span of readSpans(text, config.readCalls)) {
    if (!nameRe.test(text.slice(span.start, span.end + 1))) continue;
    lines.add(lineAt(text, span.start));
  }
  return [...lines].sort((a, b) => a - b);
}

/** Count the reads in each file in scope. Hits are kept so the failure can name the line. */
export function scan(root, config) {
  const counts = new Map();
  const hits = new Map();
  for (const rel of listFiles(root)) {
    if (config.loader.has(rel) || !inScope(rel, config)) continue;
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) continue;
    const buf = fs.readFileSync(abs);
    if (buf.includes(0)) continue;
    const text = buf.toString("utf8");
    if (!text.includes(config.registryFile)) continue;
    const lines = readsIn(text, config);
    if (!lines.length) continue;
    counts.set(rel, lines.length);
    hits.set(rel, lines);
  }
  return { counts, hits };
}

function loadBaseline(root) {
  const file = path.join(root, BASELINE_REL);
  const data = readJson(file, BASELINE_REL);
  if (!data) return { file, counts: new Map(), present: false };
  const files = data.files && typeof data.files === "object" ? data.files : null;
  if (!files) fail(`registry-readers: ${BASELINE_REL} has no files object. Fix: give it a files object, or delete it and run --init-baseline.`);
  const counts = new Map();
  for (const [rel, count] of Object.entries(files)) {
    if (!Number.isInteger(count) || count < 1) fail(`registry-readers: ${rel} has a bad count in ${BASELINE_REL}. Fix: use a whole number above 0, or drop the file.`);
    counts.set(rel, count);
  }
  return { file, counts, present: true };
}

function writeBaseline(file, counts) {
  const files = {};
  for (const rel of [...counts.keys()].sort()) files[rel] = counts.get(rel);
  const body = {
    _about: {
      what: "The baseline for the registry reader guard. One count of old direct reads per file.",
      why: "The list may get shorter. It may never grow. An old read waits. A new read fails.",
      how: "The guard reads it. --init-baseline writes it once. --update-baseline only lowers a count.",
      next: "Run npm run check:registry-readers. A file that leaves the list is one more script on the loader."
    },
    files
  };
  fs.writeFileSync(file, `${JSON.stringify(body, null, 2)}\n`);
}

function parseArgs(argv) {
  const out = { root: process.cwd(), init: false, update: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--root") {
      out.root = path.resolve(argv[++i] || "");
      if (!out.root) fail("registry-readers: --root needs a folder. Fix: pass the folder after --root.");
    } else if (arg === "--init-baseline") out.init = true;
    else if (arg === "--update-baseline") out.update = true;
    else fail(`registry-readers: unknown argument ${arg}. Fix: use --root, --init-baseline, or --update-baseline.`);
  }
  if (out.init && out.update) fail("registry-readers: --init-baseline and --update-baseline cannot run together. Fix: pick one.");
  return out;
}

/** One problem for each file that gained a read, and one for each file that lost one and stayed on the list. */
export function report(counts, hits, baseline) {
  const problems = [];
  const files = new Set([...counts.keys(), ...baseline.keys()]);
  for (const rel of [...files].sort()) {
    const count = counts.get(rel) || 0;
    const allowed = baseline.get(rel) || 0;
    if (count > allowed) {
      for (const line of hits.get(rel) || []) console.log(`${rel}:${line}: direct read of the registry`);
      problems.push(`${rel}: ${count} direct read(s), list allows ${allowed}. Fix: read through open() from core/spine.mjs. Do not raise the list.`);
    } else if (count < allowed) {
      problems.push(`${rel}: ${count} direct read(s), list has ${allowed}. Fix: run node scripts/guard-registry-readers.mjs --update-baseline`);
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
    if (baseline.present) fail(`registry-readers: ${BASELINE_REL} already exists. Fix: do not run --init-baseline again.`);
    writeBaseline(baseline.file, counts);
    console.log(`registry-readers: wrote ${BASELINE_REL} (${[...counts.values()].reduce((sum, n) => sum + n, 0)} read(s) in ${counts.size} file(s)).`);
    return;
  }

  if (args.update) {
    if (!baseline.present) fail(`registry-readers: ${BASELINE_REL} is missing. Fix: run --init-baseline once before --update-baseline.`);
    for (const [rel, count] of counts) {
      const allowed = baseline.counts.get(rel) || 0;
      if (count > allowed) fail(`registry-readers: ${rel} is ${count}, above ${allowed}. Fix: --update-baseline cannot raise a count or add a file.`);
    }
    const next = new Map();
    for (const [rel, allowed] of baseline.counts) {
      const count = counts.get(rel) || 0;
      if (count > 0) next.set(rel, count);
    }
    writeBaseline(baseline.file, next);
    console.log(`registry-readers: updated ${BASELINE_REL}.`);
    return;
  }

  const problems = report(counts, hits, baseline.counts);
  if (problems.length) fail(["registry-readers: the list does not match.", ...problems].join("\n"));
  console.log("registry-readers: pass");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
