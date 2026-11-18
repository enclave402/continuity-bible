#!/usr/bin/env node
/**
 * What this is: the prompt style linter proposal. It reads an art ledger and says if each prompt keeps names as tokens, stays real text, and avoids the banned cartoon words.
 * Why it exists: the three rules about words are the cheapest to break and the easiest to check, so they run before any picture is judged.
 * How to use it: run node proposals/gates-phase-3/scripts/lint-prompt-style.mjs --ledger path/to/art-ledger.json, or import run() and pass the same facts.
 * Next step: fix the line it prints, then run it again. A clean run prints nothing and exits 0.
 *
 * The rules it carries: INV-001 names and pronouns are tokens, INV-005 a prompt is real text, INV-007 one ban list.
 */
import fs from "node:fs";
import path from "node:path";

/** The pronouns that must never be typed into a prompt. */
export const PRONOUNS = ["she", "he", "they", "her", "him", "them", "his", "hers", "their", "theirs"];

/** Words that mean the prompt was never written. */
export const PLACEHOLDERS = ["tbd", "todo", "placeholder", "fixme", "xxx", "lorem ipsum", "prompt here", "n/a"];

/** Read a ledger file and return its rows. */
export function readLedger(file) {
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  return Object.entries(raw).filter(([key, value]) => !key.startsWith("_") && !key.startsWith("$") && value && Array.isArray(value.history));
}

/** Every name the ledger knows about, lower case, from the registry beside it. */
export function readNames(root, ledgerFile) {
  const candidates = [path.join(root, "character-registry.json"), path.join(path.dirname(ledgerFile), "character-registry.json")];
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    const raw = JSON.parse(fs.readFileSync(file, "utf8"));
    const names = [];
    const walk = (node) => {
      if (typeof node === "string") return;
      if (Array.isArray(node)) return node.forEach(walk);
      if (!node || typeof node !== "object") return;
      for (const [key, value] of Object.entries(node)) {
        if (key === "name" && typeof value === "string") names.push(value);
        else if (key === "names" && Array.isArray(value)) value.forEach((item) => typeof item === "string" && names.push(item));
        else walk(value);
      }
    };
    walk(raw);
    return names.map((name) => name.toLowerCase());
  }
  return [];
}

/** Take the {{tokens}} out and leave the words a person typed. */
export function bareWords(prompt) {
  return String(prompt).replace(/\{\{[^}]*\}\}/g, " ");
}

/** Report every place a prompt types a name or a pronoun instead of a token. */
export function nameProblems(rowKey, item, names) {
  const problems = [];
  // A file path is not a reference to a person: plate ids carry names, and
  // "drf_the_roommate_bob_barker_and_chloe.png" is a file, not a typed name.
  const bare = bareWords(item.prompt).replace(/\S+\.(png|jpe?g|webp|json|md|txt)\b/gi, " ");
  const low = bare.toLowerCase();
  for (const name of names) {
    const pattern = new RegExp(`(^|[^a-z])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`, "i");
    if (pattern.test(bare)) {
      problems.push({
        inv: "INV-001",
        at: `${rowKey} try ${item.attempt}`,
        message: `the bare name "${name}" is typed. Names must be {{tokens}} so one swap changes every prompt.`,
        fix: `replace "${name}" with its {{token}} in the prompt.`,
      });
    }
  }
  for (const pronoun of PRONOUNS) {
    const pattern = new RegExp(`(^|[^a-z])${pronoun}([^a-z]|$)`, "i");
    if (pattern.test(low)) {
      problems.push({
        inv: "INV-001",
        at: `${rowKey} try ${item.attempt}`,
        message: `the pronoun "${pronoun}" is typed. A pronoun points at nothing once the prompt leaves this file.`,
        fix: `replace "${pronoun}" with the {{token}} of the person it means.`,
      });
    }
  }
  return problems;
}

/** Report a prompt that is empty, placeholder text, or marked legacy without a reason. */
export function textProblems(rowKey, item) {
  const problems = [];
  const at = `${rowKey} try ${item.attempt}`;
  const prompt = String(item.prompt || "").trim();
  const low = prompt.toLowerCase();
  const placeholder = PLACEHOLDERS.find((word) => low.includes(word));
  const legacy = item.legacy === true || String(item.legacy_reason || "").trim().length > 0;
  if (!prompt) {
    problems.push({ inv: "INV-005", at, message: "the prompt is empty.", fix: "paste the words that were sent to the maker." });
  } else if (placeholder && !legacy) {
    problems.push({
      inv: "INV-005",
      at,
      message: `the prompt holds placeholder text "${placeholder}" and the try is not marked legacy.`,
      fix: "write the real prompt, or set legacy and legacy_reason with the reason it cannot be recovered.",
    });
  } else if (placeholder && legacy && String(item.legacy_reason || "").trim().length < 12) {
    problems.push({
      inv: "INV-005",
      at,
      message: "a legacy try needs a legacy_reason that says why the prompt cannot be recovered.",
      fix: "write at least one plain sentence in legacy_reason.",
    });
  }
  return problems;
}

/** Report a prompt that holds a word from the one ban list in the schema. */
export function bannedProblems(rowKey, item, banned) {
  const low = bareWords(item.prompt).toLowerCase();
  const problems = [];
  for (const word of banned) {
    if (low.includes(String(word).toLowerCase())) {
      problems.push({
        inv: "INV-007",
        at: `${rowKey} try ${item.attempt}`,
        message: `the prompt holds the banned word "${word}".`,
        fix: `name the real cloth and the soft edge, then drop "${word}".`,
      });
    }
  }
  return problems;
}

/** Run every style rule over one ledger. Returns the problems, in reading order. */
export function run({ ledger, root = path.dirname(ledger), banned = [] }) {
  const rows = readLedger(ledger);
  const names = readNames(root, ledger);
  const problems = [];
  for (const [key, row] of rows) {
    for (const item of row.history) {
      problems.push(...nameProblems(key, item, names));
      problems.push(...textProblems(key, item));
      problems.push(...bannedProblems(key, item, banned));
    }
  }
  return problems;
}

/** Print the problems as one line each, grouped by rule. */
export function report(problems, file) {
  const order = ["INV-001", "INV-005", "INV-007"];
  const sorted = [...problems].sort((a, b) => order.indexOf(a.inv) - order.indexOf(b.inv) || a.at.localeCompare(b.at));
  for (const problem of sorted) {
    process.stderr.write(`${file}: ${problem.at}: ${problem.message} Fix: ${problem.fix}\n`);
  }
  return sorted.length;
}

if (process.argv[1] && process.argv[1].endsWith("lint-prompt-style.mjs")) {
  const args = process.argv.slice(2);
  const at = args.indexOf("--ledger");
  const file = at === -1 ? "" : args[at + 1];
  if (!file) {
    process.stderr.write("usage: lint-prompt-style.mjs --ledger path/to/art-ledger.json [--root dir] [--banned word,word]\n");
    process.exit(2);
  }
  const rootAt = args.indexOf("--root");
  const root = rootAt === -1 ? path.dirname(file) : args[rootAt + 1];
  const bannedAt = args.indexOf("--banned");
  const banned = bannedAt === -1 ? [] : args[bannedAt + 1].split(",");
  const problems = run({ ledger: file, root, banned });
  const count = report(problems, file);
  process.exit(count === 0 ? 0 : 1);
}
