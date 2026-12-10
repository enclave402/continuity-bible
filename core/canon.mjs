/**
 * canon.mjs: reads the canon entries embedded in canon/CANON.md and validates them.
 *
 * What this is: the only reader of the json canon-data block, and the only place canon is validated.
 * Why it exists: the entries are structured and schema'd, but until now no code read them.
 * How to use it: const canon = loadCanon(root); canon.entries, canon.entriesById, canon.canonHash.
 * Next step: fix any canon schema problem it prints, then run the check again.
 */
import fs from "node:fs";
import path from "node:path";
import { validate } from "./registry.mjs";
import { hashOf } from "./hash.mjs";

const BLOCK = /```json canon-data\r?\n([\s\S]*?)```/;

export function loadCanon(root) {
  const file = path.join(root, "canon", "CANON.md");
  if (!fs.existsSync(file)) {
    const error = new Error(`canon missing: ${file}. Fix: run from the repo root, or pass --root <path>.`);
    error.exitCode = 1;
    throw error;
  }
  const text = fs.readFileSync(file, "utf8");
  const match = BLOCK.exec(text);
  if (!match) {
    const error = new Error(`no canon-data block in ${file}. Fix: add a fenced block tagged json canon-data.`);
    error.exitCode = 1;
    throw error;
  }
  const lineStart = text.slice(0, match.index).split("\n").length;
  let data;
  try {
    data = JSON.parse(match[1]);
  } catch (err) {
    const error = new Error(`${file}:${lineStart}: the canon-data block is not valid JSON. ${err.message}`);
    error.exitCode = 1;
    throw error;
  }
  const schemaFile = path.join(root, "schemas", "canon.schema.json");
  const problems = [];
  if (fs.existsSync(schemaFile)) {
    const schema = JSON.parse(fs.readFileSync(schemaFile, "utf8"));
    problems.push(...validate(schema, data, "$"));
  } else {
    problems.push(`schema missing: ${schemaFile}`);
  }
  const entries = Array.isArray(data.entries) ? data.entries : [];
  const entriesById = new Map(entries.map((entry) => [entry.id, entry]));
  if (entriesById.size !== entries.length) problems.push("$: two canon entries share one id");
  return {
    file,
    lineStart,
    entries,
    entriesById,
    problems,
    canonHash: hashOf({ entries }),
    source: `${path.relative(root, file)}:${lineStart}`,
  };
}
