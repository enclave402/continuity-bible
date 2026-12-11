#!/usr/bin/env node
/**
 * What this is: the continuity gate runner. It reads one gate list and runs every check, then prints one line per gate.
 * Why it exists: twenty-two rules were written down and none of them ran. This is the one command that runs them all and says pass or fail.
 * How to use it: run node scripts/verify-continuity.mjs --root . Add --only G01 to run one gate, or --json for a machine report. Exit 0 means clean, 1 means a gate failed, 2 means the command was misused.
 * Next step: read the FAIL lines, fix the first one, run it again. Nothing else in this repo needs to change to add a gate: add a row to the gate list.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { open } from "../core/spine.mjs";
import { composeAll } from "../core/compose.mjs";
import { hashOf } from "../core/hash.mjs";
import { checkReceipt, latestReceipt } from "../core/receipts.mjs";
import { verifyChain, detectHandEdits } from "../core/journal.mjs";
import { checkGaps, loadGaps } from "../core/gaps.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_CONFIG = path.join(HERE, "..", "gates", "continuity.gates.json");
const LEDGER_REL = path.join("registry", ".index", "gate-ledger.json");
const SEVERITY_ORDER = ["blocker", "warn", "info"];
const FAIL_LEVELS = ["blocker", "warn", "info"];

/** Read a JSON file, or return null when it is not there. */
function readJson(file) {
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    return { __error: error.message };
  }
}

/** Read a text file, or return an empty string when it is not there. */
function readText(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
}

/** Every file under a folder, following folders down. */
function walk(dir, filter = () => true) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git" || entry.name === ".worktrees") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, filter));
    else if (filter(full)) out.push(full);
  }
  return out;
}

/**
 * The environment for a git call about another folder. A commit hook sets GIT_DIR and GIT_INDEX_FILE, and git then
 * answers for the repo being committed instead of the folder named with -C or cwd. Dropping them asks the right repo.
 */
export function gitEnvFor() {
  const env = { ...process.env };
  for (const k of ["GIT_DIR", "GIT_INDEX_FILE", "GIT_WORK_TREE", "GIT_PREFIX", "GIT_COMMON_DIR", "GIT_OBJECT_DIRECTORY"]) delete env[k];
  return env;
}

/** The name of the repo a folder belongs to, even inside a worktree. */
export function repoName(root) {
  try {
    const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: root, encoding: "utf8", env: gitEnvFor() }).trim();
    return path.basename(path.dirname(common));
  } catch (error) {
    return path.basename(root);
  }
}

/** The count of syllables in a word, by counting vowel groups. */
export function syllables(word) {
  const clean = String(word).toLowerCase().replace(/[^a-z]/g, "");
  if (!clean) return 0;
  if (clean.length <= 3) return 1;
  const groups = clean.replace(/e$/, "").match(/[aeiouy]+/g);
  return Math.max(1, groups ? groups.length : 1);
}

/** The Flesch-Kincaid grade of a block of prose. Returns 0 for too little text. */
export function gradeOf(text) {
  // Count every line a reader reads as a sentence: paragraphs, bullet items and
  // blockquote prose. Headings are labels, table rows are lookup data, and code
  // is not prose, so those stay out. Bullets used to be dropped too, which let a
  // page pass while its hard sentences sat in a list.
  const prose = text
    .replace(/```[\s\S]*?```/g, " ")
    // A script block is machine metadata for search engines, not prose.
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/`[^`]*`/g, " ")
    // A long span in straight double quotes is someone else's sentence: a source
    // quote or the owner's words. Those stay verbatim, so they are not graded.
    .replace(/"[^"\n]{60,}"/g, " ")
    .split("\n")
    .filter((line) => !/^\s*#{1,6}\s/.test(line))
    .filter((line) => !/^\s*\|/.test(line))
    // A citation line names authors, papers and reports. Those names cannot be
    // shortened, so the line is reference data, not prose.
    .filter((line) => !/^\s*\*\*Source:\*\*/.test(line))
    .filter((line) => !/^\s*[:\-| ]+\s*$/.test(line))
    .map((line) => line.replace(/^\s*(?:[-*+]|\d+\.)\s+/, " ").replace(/^\s*>\s?/, " "))
    .join(" ");
  const words = prose.match(/[A-Za-z][A-Za-z'-]*/g) || [];
  const sentences = prose.split(/[.!?]+/).filter((part) => part.trim().split(/\s+/).length > 2);
  if (words.length < 40 || sentences.length === 0) return 0;
  const total = words.reduce((sum, word) => sum + syllables(word), 0);
  return 0.39 * (words.length / sentences.length) + 11.8 * (total / words.length) - 15.59;
}

/** True when the text names a check, with or without the .mjs ending. story.mjs lists its gates without it. */
export function named(text, name) {
  return text.includes(name) || text.includes(String(name).replace(/\.mjs$/, ""));
}

/** Every place a check can be called from: the verify command, its npm run targets, and the scripts they invoke (plus their relative imports). Never tests. */
export function wiringText(root, verifyScript, pkgScripts = {}) {
  const parts = [];
  const seenScripts = new Set();
  const seenFiles = new Set();
  const queue = [String(verifyScript || "")];
  const fileQueue = [];
  while (queue.length > 0 || fileQueue.length > 0) {
    if (queue.length > 0) {
      const cmd = queue.shift();
      parts.push(cmd);
      for (const match of cmd.matchAll(/npm\s+run\s+([A-Za-z0-9:._-]+)/g)) {
        const name = match[1];
        if (!seenScripts.has(name) && pkgScripts[name]) {
          seenScripts.add(name);
          queue.push(String(pkgScripts[name]));
        }
      }
      for (const name of cmd.match(/scripts\/[A-Za-z0-9._/-]+\.mjs/g) || []) {
        if (name === "scripts/verify-continuity.mjs") continue;
        if (!seenFiles.has(name)) fileQueue.push(name);
      }
    } else {
      const name = fileQueue.shift();
      if (seenFiles.has(name)) continue;
      seenFiles.add(name);
      const text = readText(path.join(root, name));
      if (!text) continue;
      parts.push(text);
      for (const m of text.matchAll(/(?:import|export)[^;]*?from\s*["'](\.[^"']+\.mjs)["']/g)) {
        const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(name.split(path.sep).join("/")), m[1]));
        if (!seenFiles.has(resolved) && fs.existsSync(path.join(root, resolved))) fileQueue.push(resolved);
      }
    }
  }
  return parts.join("\n");
}

/** Find the ledger files the art gates should read. In consumer mode, only real data/art-ledger.json is accepted. */
function findLedgers(root, override, consumer = false) {
  if (override) return fs.existsSync(override) ? [override] : [];
  const candidates = consumer
    ? ["data/art-ledger.json"]
    : ["data/art-ledger.json", path.join("proposals", "gates-phase-3", "fixtures", "clean", "data", "art-ledger.json")];
  const found = [];
  for (const rel of candidates) {
    const full = path.join(root, rel);
    if (fs.existsSync(full)) found.push(full);
  }
  return found;
}

/** Load the two proposal checkers once, so each gate does not re-import them. */
async function loadProposals(root) {
  const base = fs.existsSync(path.join(root, "gates", "continuity.gates.json")) ? root : path.join(HERE, "..");
  const stylePath = path.join(base, "proposals", "gates-phase-3", "scripts", "lint-prompt-style.mjs");
  const provPath = path.join(base, "proposals", "gates-phase-3", "scripts", "verify-art-provenance.mjs");
  const style = fs.existsSync(stylePath) ? await import(pathToFileURL(stylePath).href) : null;
  const prov = fs.existsSync(provPath) ? await import(pathToFileURL(provPath).href) : null;
  return { style, prov };
}

/** The checks. Each returns {status, problems, note} and never throws on bad data. */
async function buildChecks(root, ledgers, config) {
  const pkg = readJson(path.join(root, "package.json")) || {};
  const pkgScripts = pkg.scripts || {};
  const verifyScript = String(pkgScripts.verify || "");
  const proposals = await loadProposals(root);
  const banned = (readJson(path.join(root, "schemas", "art-ledger.v1.schema.json")) || {})["x-banned-prompt-tokens"] || [];
  const art = (fn, requiredChecker, checkerName) => {
    if (!requiredChecker) {
      return { status: "fail", problems: [`missing art checker "${checkerName}". Fix: restore proposals/gates-phase-3/scripts/${checkerName}.`] };
    }
    if (ledgers.length === 0) {
      return { status: "skip", note: "no ledger here. This gate needs real data: data/art-ledger.json is not in this repo." };
    }
    const problems = [];
    for (const ledger of ledgers) {
      // A framework fixture owns its own picture folder, so its paths resolve from the fixture root.
      const fixtureRoot = path.relative(root, ledger).startsWith(`proposals${path.sep}`) ? path.dirname(path.dirname(ledger)) : root;
      const found = fn(ledger, fixtureRoot);
      for (const problem of found) {
        problems.push(`${path.relative(root, ledger)}: ${problem.at}: ${problem.message} Fix: ${problem.fix}`);
      }
    }
    return { status: problems.length ? "fail" : "ok", problems };
  };
  const invOnly = (inv) => (list) => list.filter((problem) => problem.inv === inv);

  return {
    "prompt-tokens": () => art((ledger, fixtureRoot) => invOnly("INV-001")(proposals.style.run({ ledger, root: fixtureRoot, banned })), proposals.style, "lint-prompt-style.mjs"),
    "picture-hash": () => art((ledger, fixtureRoot) => invOnly("INV-002")(proposals.prov.run({ ledger, root: fixtureRoot })), proposals.prov, "verify-art-provenance.mjs"),
    "real-ledger-run": () => {
      if (verifyScript.includes("check-art-ledger")) return { status: "ok" };
      return { status: "fail", problems: ["npm run verify never calls check-art-ledger.mjs, so a broken ledger passes every check."] };
    },
    "maker-judge": () => art((ledger, fixtureRoot) => invOnly("INV-004")(proposals.prov.run({ ledger, root: fixtureRoot })), proposals.prov, "verify-art-provenance.mjs"),
    "prompt-placeholder": () => art((ledger, fixtureRoot) => invOnly("INV-005")(proposals.style.run({ ledger, root: fixtureRoot, banned })), proposals.style, "lint-prompt-style.mjs"),
    "path-hash-pair": () => art((ledger, fixtureRoot) => invOnly("INV-006")(proposals.prov.run({ ledger, root: fixtureRoot })), proposals.prov, "verify-art-provenance.mjs"),
    "banned-words": () => art((ledger, fixtureRoot) => invOnly("INV-007")(proposals.style.run({ ledger, root: fixtureRoot, banned })), proposals.style, "lint-prompt-style.mjs"),
    "one-place": () => art((ledger, fixtureRoot) => invOnly("INV-008")(proposals.prov.run({ ledger, root: fixtureRoot })), proposals.prov, "verify-art-provenance.mjs"),
    "wired-checks": () => {
      const allow = ["check-art-ledger.mjs", "check.mjs"];
      const wired = wiringText(root, verifyScript, pkgScripts);
      const scripts = walk(path.join(root, "scripts"), (file) => /check-.*\.mjs$/.test(file)).map((file) => path.basename(file));
      const unwired = scripts.filter((name) => !named(wired, name) && !allow.includes(name));
      return unwired.length
        ? { status: "fail", problems: unwired.map((name) => `scripts/${name} runs in no check. Wire it into npm run verify, or add it to the allow list with a reason.`) }
        : { status: "ok" };
    },
    "docs-grade": () => {
      const pages = walk(path.join(root, "docs"), (file) => file.endsWith(".md"));
      const problems = [];
      const skipped = [];
      for (const page of pages) {
        const text = readText(page);
        // A generated page is a copy of source records, not authored prose. Grading it
        // would only move the words the generator copies, so it is named and left out.
        if (/generated by scripts\//.test(text.split("\n").slice(0, 4).join("\n"))) {
          skipped.push(path.relative(root, page));
          continue;
        }
        const grade = gradeOf(text);
        if (grade > 8) problems.push(`${path.relative(root, page)} reads at grade ${grade.toFixed(1)}, above 8. Cut long sentences and plain-word the jargon.`);
      }
      return {
        status: problems.length ? "fail" : "ok",
        problems,
        note: skipped.length ? `generated pages not graded: ${skipped.join(", ")}` : undefined,
      };
    },
    "server-pipeline": () => {
      const file = path.join(root, ".gitlab-ci.yml");
      if (!fs.existsSync(file)) return { status: "fail", problems: [".gitlab-ci.yml is not in the repo, so a push that skips the local hooks is never checked."] };
      return readText(file).includes("npm run verify")
        ? { status: "ok" }
        : { status: "fail", problems: [".gitlab-ci.yml exists but never runs npm run verify."] };
    },
    "publish-guard": () => {
      const missing = ["scripts/guard-publish-target.mjs", "test/publish-guard.test.mjs"].filter((rel) => !fs.existsSync(path.join(root, rel)));
      return missing.length ? { status: "fail", problems: missing.map((rel) => `${rel} is missing.`) } : { status: "ok" };
    },
    "trailers-documented": () => {
      const text = readText(path.join(root, "AGENTS.md"));
      if (!text) return { status: "skip", note: "AGENTS.md is not in this repo, so no trailer rule can be read." };
      const wanted = ["Agent:", "Delivers:", "Requested:"];
      const missing = wanted.filter((trailer) => !text.includes(trailer));
      return missing.length
        ? { status: "fail", problems: missing.map((trailer) => `AGENTS.md never names the "${trailer}" trailer, so a commit can omit it and still look correct.`) }
        : { status: "ok" };
    },
    "scratch-guard": () => {
      const file = path.join(root, "scripts", "git-hooks", "pre-commit");
      if (!fs.existsSync(file)) return { status: "fail", problems: ["scripts/git-hooks/pre-commit is missing, so a scratch file can be committed."] };
      return /scratch/i.test(readText(file)) ? { status: "ok" } : { status: "fail", problems: ["the pre-commit hook never mentions scratch files."] };
    },
    "private-gate": () => {
      const file = path.join(root, "scripts", "check-private.mjs");
      if (!fs.existsSync(file)) return { status: "fail", problems: ["scripts/check-private.mjs is missing."] };
      return named(wiringText(root, verifyScript, pkgScripts), "check-private") ? { status: "ok" } : { status: "fail", problems: ["check-private.mjs exists but nothing in the verify chain calls it."] };
    },
    "header-gate": () => {
      const file = path.join(root, "scripts", "check-self-explaining.mjs");
      if (!fs.existsSync(file)) return { status: "fail", problems: ["scripts/check-self-explaining.mjs is missing."] };
      return named(wiringText(root, verifyScript, pkgScripts), "check-self-explaining") ? { status: "ok" } : { status: "fail", problems: ["check-self-explaining.mjs exists but nothing in the verify chain calls it."] };
    },
    "no-dependencies": () => {
      const deps = Object.keys(pkg.dependencies || {});
      const dev = Object.keys(pkg.devDependencies || {});
      const all = [...deps, ...dev];
      return all.length ? { status: "fail", problems: all.map((name) => `package.json depends on "${name}". This repo runs on Node's own library.`) } : { status: "ok" };
    },
    "files-cover-reads": () => {
      const files = Array.isArray(pkg.files) ? pkg.files : [];
      const readsSchemas = walk(path.join(root, "scripts"), (file) => file.endsWith(".mjs")).some((file) => /schemas\//.test(readText(file)));
      const problems = [];
      if (readsSchemas && !files.some((entry) => entry.startsWith("schemas"))) {
        problems.push("scripts read schemas/ but package.json files does not ship schemas/, so an installed copy fails at its first read.");
      }
      if (!files.includes("scripts/") && !files.includes("scripts")) problems.push("package.json files does not ship scripts/, so the commands it names cannot run.");
      return { status: problems.length ? "fail" : "ok", problems };
    },
    "package-identity": () => {
      const repo = repoName(root);
      const problems = [];
      if (pkg.name && pkg.name !== repo) problems.push(`package.json name is "${pkg.name}" but this repo is "${repo}". A name that points elsewhere makes every link wrong.`);
      for (const schema of walk(path.join(root, "schemas"), (file) => file.endsWith(".json"))) {
        const id = String((readJson(schema) || {}).$id || "");
        if (!id) continue;
        if (/relator-app/.test(id)) problems.push(`${path.relative(root, schema)} has $id "${id}", which names another repo.`);
      }
      return { status: problems.length ? "fail" : "ok", problems };
    },
    "relator-sync-ci": () => {
      const sibling = path.join(root, "..", "relator-app");
      const file = path.join(sibling, ".gitlab-ci.yml");
      if (!fs.existsSync(sibling)) return { status: "skip", note: "relator-app is not beside this repo. This gate needs real data and a human approval." };
      // The pipeline that decides what CI runs is the one on the default branch. A working
      // folder can be sitting on another agent's branch, and its copy of this file says
      // nothing about what main runs.
      // Read main only when the sibling is its own repo. A fixture folder sits inside some
      // other repo, and git would answer for that parent instead of for relator-app.
      let onMain = "";
      try {
        const top = execFileSync("git", ["-C", sibling, "rev-parse", "--show-toplevel"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], env: gitEnvFor() }).trim();
        if (fs.realpathSync(top) === fs.realpathSync(sibling)) {
          onMain = execFileSync("git", ["-C", sibling, "show", "origin/main:.gitlab-ci.yml"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], env: gitEnvFor() });
        }
      } catch {
        onMain = "";
      }
      const pipeline = onMain || (fs.existsSync(file) ? readText(file) : "");
      if (!pipeline) return { status: "skip", note: "relator-app has no .gitlab-ci.yml on main and none in the folder, so there is no pipeline to check." };
      return /sync-continuity/.test(pipeline)
        ? { status: "ok" }
        : { status: "fail", problems: ["relator-app's pipeline never runs the sync check."] };
    },
    "stories-covered": () => {
      const stories = fs.existsSync(path.join(root, "examples"))
        ? fs.readdirSync(path.join(root, "examples"), { withFileTypes: true }).filter((entry) => entry.isDirectory() && fs.existsSync(path.join(root, "examples", entry.name, "story"))).map((entry) => entry.name)
        : [];
      const uncovered = stories.filter((name) => !verifyScript.includes(`examples/${name}`));
      return uncovered.length
        ? { status: "fail", problems: uncovered.map((name) => `examples/${name}/story is never checked by npm run verify.`) }
        : { status: "ok" };
    },
    "retired-guard": () => {
      const file = path.join(root, "scripts", "check-story-retired.mjs");
      if (!fs.existsSync(file)) return { status: "skip", note: "no retired-scene check in this repo. This gate needs real data." };
      return named(wiringText(root, verifyScript, pkgScripts), "check-story-retired") ? { status: "ok" } : { status: "fail", problems: ["check-story-retired.mjs exists but nothing in the verify chain calls it."] };
    },
    "knowledge": () => recordGate(root, "g23-knowledge"),
    "props": () => recordGate(root, "g24-props"),
    "proposals": () => recordGate(root, "g25-proposals"),
    "world": () => recordGate(root, "g26-world"),
    "facts": () => recordGate(root, "g27-facts"),
    "receipts": () => {
      const latest = latestReceipt(root);
      if (!latest) return { status: "ok", note: "no receipt yet; this run writes the first one." };
      const check = checkReceipt(root, latest);
      return check.ok ? { status: "ok" } : { status: "fail", problems: check.mismatches.map((row) => `${row.path}: recorded ${row.recorded}, now ${row.actual || "missing"}. Fix: restore the file, or run g28-receipts --accept.`) };
    },
    "journal": () => {
      const chain = verifyChain(root);
      const edits = detectHandEdits(root);
      const problems = [...chain.problems, ...edits.map((row) => `${row.path}: ${row.why}${row.recorded ? ` (recorded ${row.recorded.slice(0, 19)}, now ${String(row.actual).slice(0, 19)})` : ""}. Fix: run the change through core/store.mjs.`)];
      return { status: problems.length ? "fail" : "ok", problems };
    },
    "inventory": () => {
      const file = path.join(root, "scripts", "check-inventory.mjs");
      if (!fs.existsSync(file)) return { status: "fail", problems: ["scripts/check-inventory.mjs is missing, so a missing legacy file passes. Fix: restore it."] };
      const out = execFileSync(process.execPath, [file, "--root", root], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
      return { status: "ok", note: String(out).trim().split("\n").pop() };
    },
    "pins": () => {
      const file = path.join(root, "scripts", "check-pin-closure.mjs");
      if (!fs.existsSync(file)) return { status: "fail", problems: ["scripts/check-pin-closure.mjs is missing, so a pin can miss a file it imports."] };
      const out = execFileSync(process.execPath, [file, "--root", root], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
      return { status: "ok", note: String(out).trim().split("\n").pop() };
    },
    "spine-identity": () => {
      const a = hashOf(composeAll({ spine: open(root) }));
      const b = hashOf(composeAll({ spine: open(root) }));
      const volatileA = hashOf({ id: "x", generatedAt: "2026-01-01", checkedAt: "a" });
      const volatileB = hashOf({ id: "x", generatedAt: "2026-12-11", checkedAt: "b" });
      const problems = [];
      if (a !== b) problems.push(`two fresh reads of the same files compose to ${a.slice(0, 19)} and ${b.slice(0, 19)}. Fix: the hash must drop every volatile field.`);
      if (volatileA !== volatileB) problems.push(`a volatile field changed the hash (${volatileA.slice(0, 19)} vs ${volatileB.slice(0, 19)}). Fix: add it to VOLATILE in core/hash.mjs.`);
      return { status: problems.length ? "fail" : "ok", problems, note: `compose ${a.slice(0, 19)}, volatile fields ignored` };
    },
    "gaps": () => {
      const spine = open(root);
      const unlinked = Object.entries(spine.index.platesByToken).filter(([token]) => !spine.index.byId[token]).length;
      const strays = walk(path.join(root, "scripts"), (file) => file.endsWith(".schema.json")).length;
      const guard = readJson(path.join(root, "scripts", "guard-registry-readers.config.json")) || {};
      const core = new Set(["core/registry.mjs", "core/spine.mjs", "scripts/lib.mjs", "scripts/names.mjs"]);
      const legacyReaders = (guard.loader || []).filter((file) => !core.has(file)).length;
      const problems = checkGaps(loadGaps(root), { "unlinked-plates": unlinked, "stray-script-schemas": strays, "legacy-authority-readers": legacyReaders });
      return { status: problems.length ? "fail" : "ok", problems };
    },
    "schema-home": () => {
      const problems = [];
      const ids = new Map();
      for (const file of walk(path.join(root, "schemas"), (item) => item.endsWith(".schema.json"))) {
        const id = String((readJson(file) || {}).$id || "");
        if (!id) continue;
        if (ids.has(id)) problems.push(`${path.relative(root, file)} and ${path.relative(root, ids.get(id))} share $id ${id}. Fix: one schema, one home.`);
        ids.set(id, file);
      }
      const strays = walk(path.join(root, "scripts"), (file) => file.endsWith(".schema.json")).length;
      if (strays > 0) problems.push(`${strays} schema file(s) still live under scripts/. Fix: move them under schemas/.`);
      return { status: problems.length ? "fail" : "ok", problems, note: strays ? `${strays} stray schema(s) under scripts/` : "one home for every schema" };
    },
    "silent-checks": () => {
      const retiredChecks = new Set((config.retired_checks || []).map((row) => row.file));
      const wired = wiringText(root, verifyScript, pkgScripts);
      const files = [...new Set([
        ...walk(path.join(root, "scripts"), (file) => /\/check-.*\.mjs$/.test(file)),
        ...walk(path.join(root, "scripts", "gates"), (file) => file.endsWith(".mjs") && !file.endsWith("record-gate-lib.mjs")),
      ])];
      const unwired = files.map((file) => path.relative(root, file).split(path.sep).join("/")).filter((rel) => {
        const name = path.basename(rel);
        if (retiredChecks.has(rel)) return false;
        if (named(wired, name)) return false;
        if ((config.gates || []).some((gate) => gate.check === name || gate.id.toLowerCase() === name.replace(/\.mjs$/, ""))) return false;
        return true;
      });
      for (const row of config.retired_checks || []) if (!row.reason || !row.owner || !row.date) unwired.push(`${row.file} is retired in the ledger without a reason, owner and date.`);
      return unwired.length ? { status: "fail", problems: unwired.map((name) => `${name} runs in no check and is not retired. Fix: wire it into npm run verify, or retire it in gates/retired-checks with a reason, owner and date.`) } : { status: "ok" };
    },
  };
}

/** Run one record gate through the spine, so the gate never opens an authority file on its own. */
async function recordGate(root, name) {
  const gatePath = fs.existsSync(path.join(root, "gates", "continuity.gates.json"))
    ? path.join(root, "scripts", "gates", `${name}.mjs`)
    : path.join(HERE, "gates", `${name}.mjs`);
  if (!fs.existsSync(gatePath)) {
    return { status: "fail", problems: [`missing gate implementation "scripts/gates/${name}.mjs". Fix: restore scripts/gates/${name}.mjs.`] };
  }
  const module = await import(pathToFileURL(gatePath).href);
  const spine = open(root);
  const { problems, checked } = module.run(spine);
  return { status: problems.length ? "fail" : "ok", problems, note: checked !== undefined ? `${checked} record(s)` : undefined };
}

/** Parse the command line. */
function parseArgs(argv) {
  const options = { config: DEFAULT_CONFIG, root: process.cwd(), ledger: "", only: "", failOn: "", json: false, explain: false, consumer: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--config") options.config = argv[++i];
    else if (arg === "--root") options.root = path.resolve(argv[++i]);
    else if (arg === "--ledger") options.ledger = path.resolve(argv[++i]);
    else if (arg === "--only") options.only = argv[++i];
    else if (arg === "--fail-on") options.failOn = argv[++i];
    else if (arg === "--json") options.json = true;
    else if (arg === "--explain") options.explain = true;
    else if (arg === "--consumer") options.consumer = true;
    else if (arg === "--help" || arg === "-h") options.help = true;
    else {
      process.stderr.write(`verify-continuity: unknown argument "${arg}". Run with --help.\n`);
      process.exit(2);
    }
  }
  return options;
}

/** Run every gate and return the results. */
export async function runGates(options) {
  const config = readJson(options.config);
  if (!config || config.__error) {
    process.stderr.write(`verify-continuity: cannot read the gate list at ${options.config}${config && config.__error ? ` (${config.__error})` : ""}.\n`);
    process.exit(2);
  }
  const failOn = options.failOn || config.failOn || "blocker";
  if (!FAIL_LEVELS.includes(failOn)) {
    process.stderr.write(`verify-continuity: --fail-on must be blocker, warn or info, not "${failOn}".\n`);
    process.exit(2);
  }
  const gates = options.only ? config.gates.filter((gate) => gate.id === options.only || gate.inv === options.only) : config.gates;
  if (gates.length === 0) {
    process.stderr.write(`verify-continuity: no gate matches "${options.only}".\n`);
    process.exit(2);
  }
  const ledgers = findLedgers(options.root, options.ledger, options.consumer);
  const checks = await buildChecks(options.root, ledgers, config);
  const results = [];
  for (const gate of gates) {
    if (gate.state === "retired") {
      const retired = gate.retired || {};
      const missing = ["reason", "owner", "date"].filter((key) => !String(retired[key] || "").trim());
      const result = missing.length
        ? { status: "fail", problems: [`${gate.id} is retired without ${missing.join(", ")}. Fix: a retirement needs a reason, an owner and a date.`] }
        : { status: "retired", note: `${retired.reason} (owner ${retired.owner}, ${retired.date})` };
      results.push({ ...gate, ...result });
      continue;
    }
    if ((gate.state || "firing") !== "firing") {
      results.push({ ...gate, status: "fail", problems: [`${gate.id} has state "${gate.state}". Fix: use firing or retired(reason, owner, date).`] });
      continue;
    }
    const missingReqs = [];
    for (const req of gate.requires || []) {
      if (req === "proposals/gates-phase-3/fixtures/clean/data/art-ledger.json") {
        if (options.consumer) {
          if (!fs.existsSync(path.join(options.root, "data", "art-ledger.json"))) missingReqs.push("data/art-ledger.json");
        } else if (ledgers.length === 0) {
          missingReqs.push(req);
        }
      } else if (!fs.existsSync(path.join(options.root, req))) {
        missingReqs.push(req);
      }
    }
    if (missingReqs.length > 0) {
      results.push({ ...gate, status: "fail", problems: missingReqs.map((req) => `missing required input "${req}". Fix: commit ${req}, or retire this gate in the ledger with a reason, owner and date.`) });
      continue;
    }
    const check = checks[gate.check];
    let result;
    if (!check) result = { status: "fail", problems: [`no check is implemented for "${gate.check}".`] };
    else {
      try {
        result = await check();
      } catch (error) {
        result = { status: "fail", problems: [`the check crashed: ${error.message}`] };
      }
    }
    // A SKIP is not a state a firing gate may hide in: its required input is missing, so it fails.
    if (result.status === "skip") {
      result = { status: "fail", problems: [`${result.note || "a required input is missing"}. Fix: commit the input (${(gate.requires || []).join(", ") || "see the gate"}), or retire this gate in the ledger with a reason, owner and date.`] };
    }
    results.push({ ...gate, ...result });
  }
  return { results, failOn, config };
}

/** Write the machine-readable gate ledger: one row per gate with its state and result. */
function writeLedger(root, results) {
  // Only a real repo gets the derived artifact. A fixture folder is read-only, so a run there leaves no trace.
  if (!fs.existsSync(path.join(root, "logs", "story-mutations.jsonl"))) return;
  const file = path.join(root, LEDGER_REL);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const ledger = {
    at: new Date().toISOString(),
    count: results.length,
    firing: results.filter((row) => row.state === "firing").length,
    retired: results.filter((row) => row.state === "retired").length,
    gates: results.map((row) => ({ id: row.id, inv: row.inv, severity: row.severity, state: row.state, status: row.status, requires: row.requires || [], problems: row.problems || [] })),
  };
  fs.writeFileSync(file, `${JSON.stringify(ledger, null, 2)}\n`);
}

/** Print the results, one line per gate. */
function print(results, failOn) {
  const counts = { blocker: 0, warn: 0, info: 0 };
  let below = 0;
  for (const result of results) {
    const head = `${result.id} ${result.inv} [${result.severity}]`;
    if (result.status === "ok") {
      process.stdout.write(`ok   ${head}${result.note ? `: ${result.note}` : ""}\n`);
    } else if (result.status === "retired") {
      process.stdout.write(`retired ${head}: ${result.note}\n`);
    } else if (result.status === "skip") {
      process.stdout.write(`SKIP ${head}: ${result.note}\n`);
    } else {
      const failing = SEVERITY_ORDER.indexOf(result.severity) <= SEVERITY_ORDER.indexOf(failOn);
      if (failing) counts[result.severity] += 1;
      else below += 1;
      const problems = result.problems || ["the check failed with no message."];
      problems.forEach((problem, index) => {
        const label = index === 0 ? `FAIL ${head}: ${result.message} ` : `     ${result.id}: `;
        process.stderr.write(`${label}${problem}\n`);
      });
    }
  }
  const total = counts.blocker + counts.warn + counts.info;
  const extra = below ? `; ${below} more below the line` : "";
  const line = `continuity gate: ${total === 0 ? "pass" : "fail"} (${counts.blocker} blocker, ${counts.warn} warn, ${counts.info} info; failing on ${failOn} and above${extra})`;
  process.stdout.write(`${line}\n`);
  return total;
}

if (process.argv[1] && process.argv[1].endsWith("verify-continuity.mjs")) {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write("usage: verify-continuity.mjs [--config file] [--root dir] [--ledger file] [--only G01|INV-001] [--fail-on blocker|warn|info] [--json]\n");
    process.exit(0);
  }
  const { results, failOn } = await runGates(options);
  writeLedger(options.root, results);
  if (options.explain) {
    for (const result of results) {
      const state = result.state === "retired" ? `retired(${result.retired?.reason || "-"}; owner ${result.retired?.owner || "-"}; ${result.retired?.date || "-"})` : result.state || "firing";
      process.stdout.write(`${String(result.id).padEnd(22)} ${String(result.inv).padEnd(10)} ${String(result.severity).padEnd(7)} ${state} needs: ${(result.requires || []).join(", ") || "nothing"}\n`);
    }
    const retired = results.filter((result) => result.status === "retired").length;
    process.stdout.write(`explain: ${results.length} gates, ${results.length - retired} firing, ${retired} retired\n`);
    process.exit(results.some((result) => result.status === "fail" && SEVERITY_ORDER.indexOf(result.severity) <= SEVERITY_ORDER.indexOf(failOn)) ? 1 : 0);
  }
  if (options.json) {
    process.stdout.write(`${JSON.stringify({ failOn, results }, null, 2)}\n`);
    process.exit(results.some((result) => result.status === "fail" && SEVERITY_ORDER.indexOf(result.severity) <= SEVERITY_ORDER.indexOf(failOn)) ? 1 : 0);
  }
  const total = print(results, failOn);
  process.exit(total === 0 ? 0 : 1);
}
