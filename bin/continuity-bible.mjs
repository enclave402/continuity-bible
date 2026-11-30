#!/usr/bin/env node
/**
 * What this is: the single command-line tool for Continuity Bible.
 * Why it exists: a story repo can install one pinned package and run checks, migrations, derived builds, or starter setup.
 * How to use it: continuity-bible <check | migrate | build-derived | init> [args...]
 * Next step: run continuity-bible init my-universe to create a starter story repo, or continuity-bible check in an existing one.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [cmd, ...rest] = process.argv.slice(2);

function usage() {
  return [
    "Usage: continuity-bible <command> [options]",
    "",
    "Commands:",
    "  check          Run the character registry gate in the current folder",
    "  migrate        Migrate a version 1 character-registry.json to version 2",
    "  build-derived  Build or --check derived fields from character spines",
    "  init <dir>     Copy the starter story-universe template into <dir>"
  ].join("\n");
}

function runScript(rel, args) {
  const res = spawnSync(process.execPath, [path.join(ROOT, rel), ...args], { stdio: "inherit" });
  process.exit(res.status ?? 1);
}

function copyDirSafe(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDirSafe(s, d);
    else if (!fs.existsSync(d)) fs.copyFileSync(s, d);
  }
}

if (!cmd || cmd === "--help" || cmd === "-h") {
  console.log(usage());
  process.exit(0);
}
if (cmd === "check") runScript("scripts/check.mjs", rest);
if (cmd === "migrate") runScript("scripts/migrate-character-registry.mjs", rest);
if (cmd === "build-derived") runScript("scripts/build-derived-fields.mjs", rest);
if (cmd === "init") {
  const target = rest[0];
  if (!target) {
    console.error("init needs a target folder: continuity-bible init <dir>");
    process.exit(2);
  }
  const dest = path.resolve(process.cwd(), target);
  const templateDir = path.join(ROOT, "templates/starter-story");
  copyDirSafe(templateDir, dest);
  console.log(`continuity-bible init: created starter story repo at ${dest}`);
  process.exit(0);
}
console.error(`unknown command: ${cmd}\n${usage()}`);
process.exit(2);
