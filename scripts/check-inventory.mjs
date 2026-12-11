#!/usr/bin/env node
/**
 * check-inventory.mjs: proves no legacy file or command was lost since the pre-spine freeze.
 *
 * What this is: a set comparison between docs/3-reference/PRE-SPINE-INVENTORY.md and this working tree.
 * Why it exists: "we kept everything" is a claim until a script names every row it can still see.
 * How to use it: node scripts/check-inventory.mjs [--root .]
 * Next step: restore the first missing file it prints, or move the row into a dated retirement note.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const INVENTORY = path.join("docs", "3-reference", "PRE-SPINE-INVENTORY.md");
const MOVE_MAP = path.join("docs", "3-reference", "SCHEMA-MOVE-MAP.json");

function parseArgs(argv) {
  let root = process.cwd();
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--root") root = path.resolve(argv[++i] || ".");
    else throw new Error(`unknown argument ${argv[i]}. Fix: use --root <dir>.`);
  }
  return { root };
}

/** Rows look like: | `path` | hash | state | under the "## Files" heading. */
export function inventoryRows(text) {
  const files = [];
  const commands = [];
  let section = "";
  for (const line of text.split("\n")) {
    if (line.startsWith("## ")) section = line.slice(3).trim();
    if (section.startsWith("npm commands")) {
      const match = line.match(/^- `([^`]+)`/);
      if (match) commands.push(match[1]);
    }
    if (section.startsWith("Files")) {
      const match = line.match(/^\| `([^`]+)` \|/);
      if (match) files.push(match[1]);
    }
  }
  return { files, commands };
}

function main() {
  const { root } = parseArgs(process.argv.slice(2));
  const file = path.join(root, INVENTORY);
  if (!fs.existsSync(file)) {
    console.error(`check-inventory: ${INVENTORY} is missing, so nothing can be compared. Fix: restore the frozen inventory.`);
    process.exit(1);
  }
  const { files, commands } = inventoryRows(fs.readFileSync(file, "utf8"));
  const moves = fs.existsSync(path.join(root, MOVE_MAP)) ? JSON.parse(fs.readFileSync(path.join(root, MOVE_MAP), "utf8")).moves || [] : [];
  const movedTo = new Map(moves.map((row) => [row.from, row.to]));
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const problems = [];
  let moved = 0;
  for (const rel of files) {
    if (fs.existsSync(path.join(root, rel))) continue;
    const to = movedTo.get(rel);
    if (to && fs.existsSync(path.join(root, to))) { moved += 1; continue; }
    problems.push(`${rel} is in the frozen inventory but is gone. Fix: restore it, or record the move in ${MOVE_MAP}.`);
  }
  for (const name of commands) if (!(name in (pkg.scripts || {}))) problems.push(`npm script "${name}" is in the frozen inventory but package.json no longer has it. Fix: restore the command.`);
  for (const rel of files) {
    if (!rel.endsWith(".mjs")) continue;
    if (!fs.existsSync(path.join(root, rel))) continue;
    try {
      execFileSync(process.execPath, ["--check", path.join(root, rel)], { stdio: ["ignore", "ignore", "pipe"] });
    } catch (error) {
      problems.push(`${rel} no longer parses: ${String(error.stderr || "").trim().split("\n")[0]}. Fix: correct the syntax.`);
    }
  }
  if (problems.length) {
    for (const problem of problems) console.error(`check-inventory: ${problem}`);
    process.exit(1);
  }
  console.log(`check-inventory: pass (${files.length} files, ${moved} moved with a recorded target, ${commands.length} npm commands still present)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`check-inventory: ${error.message}`);
    process.exit(error.exitCode || 1);
  }
}
