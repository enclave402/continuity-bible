#!/usr/bin/env node
// What this is: the command that builds one character's HTML look sheet from the spine in the character registry.
// Why it exists: so anyone can open one page and see the character from every angle, with marks, devices, outfits and the prompt for each missing picture.
// How to use it: node scripts/character-sheet.mjs --registry <character-registry.json> --character <id> [--out <file.html>] [--as-of YYYY-MM-DD] [--prompt <layer>:<view>]
// Next step: open the page, make the pictures marked "Not made yet", and record each one in the registry's spine.reference_pack.
import fs from "node:fs";
import path from "node:path";
import { renderSheet, referencePrompt, spineStatus } from "./character-spine.mjs";

const USAGE = "Usage: node scripts/character-sheet.mjs --registry <character-registry.json> --character <id> [--out <file.html>] [--as-of YYYY-MM-DD] [--prompt <layer>:<view>]";
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const registryPath = opt("registry"), id = opt("character");
if (!registryPath || !id) { console.error(`${USAGE}\nWhat failed: --registry and --character are both needed.`); process.exit(2); }
if (!fs.existsSync(registryPath)) { console.error(`${registryPath} does not exist. Fix: give the path of a character-registry.json`); process.exit(1); }
const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));
const entry = registry.characters?.[id];
if (!entry) { console.error(`${id} is not in ${registryPath}. Fix: use an id from its characters list: ${Object.keys(registry.characters || {}).join(", ")}`); process.exit(1); }
if (!entry.spine) { console.error(`${id} has no spine, so there is nothing to draw a sheet from. Fix: add spine to the entry; see docs/3-reference/CHARACTER-SPINE-FIELDS.md`); process.exit(1); }

const prompt = opt("prompt");
if (prompt) {
  const [layer, view] = prompt.split(":");
  const spec = view ? { layer, view } : (layer === "lineup" || layer === "hands" ? { sheet: layer } : { expression: layer });
  process.stdout.write(referencePrompt(entry, { ...spec, registry }) + "\n");
  process.exit(0);
}
const out = opt("out");
const asOf = opt("as-of");
if (asOf && !/^\d{4}-\d{2}-\d{2}$/.test(asOf)) { console.error(`--as-of ${asOf} is not a date. Fix: write it as YYYY-MM-DD`); process.exit(2); }
const registryDir = path.dirname(path.resolve(registryPath));
const relTo = (p) => out ? path.relative(path.dirname(path.resolve(out)), path.resolve(registryDir, p)).split(path.sep).join("/") : p;
const html = renderSheet(entry, { id, asOf, relTo, registry });
if (out) {
  fs.writeFileSync(out, html);
  const st = spineStatus(entry);
  console.log(`Wrote ${out}: ${st.approved} of ${st.total} reference pictures approved.`);
} else process.stdout.write(html);
