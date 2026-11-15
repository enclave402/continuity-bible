#!/usr/bin/env node
/**
 * What this is: The panel contract check. It reads one chapter file and says which panels pass the rules.
 * Why it exists: The schema checks the shape of a row. It cannot count words, read the whole chapter or spot words copied from the art notes.
 * How to use it: Run node scripts/check-panel-contract.mjs <chapter.json>. Add --schema <path> or --registry <path> when they live elsewhere.
 * Next step: Fix each FAIL line it prints, then run the check again.
 *
 * Terms, each with its concept page in the continuity bible:
 *   panel contract: docs/4-explanation/concepts/PANEL-CONTRACT.md
 *   rules the computer checks: docs/4-explanation/concepts/RULES-THE-COMPUTER-CHECKS.md
 *
 * Rules (the numbers come from the schema's x-limits, never from this file):
 *   every row fits the schema; ids and art slots are used once each;
 *   a balloon holds balloon_max_words or fewer; a caption holds caption_max_words or fewer (its finding id is a schema rule);
 *   the true call_it option is one of its three options;
 *   names are tokens: each {{id}} is in the registry, and no registry name is typed out;
 *   art_notes are never copied: no run of copy_run_words words is shared by art_notes and a balloon or caption;
 *   a ready row has a balloon or a caption and no open items;
 *   a chapter holds chapter_min_panels to chapter_max_panels panels;
 *   a chapter whose panels are all ready ends in a call_it or a stamp. While a panel is draft, that rule is a WAIT, not a pass.
 * Exit code: 0 when nothing FAILs, 1 when something does, 2 when a file cannot be read.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validate, registryPath, loadRegistry } from "./lib.mjs";
import { TOKEN, atomicLabels, labelRegExp } from "./names.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SCHEMA_PATH = path.join(HERE, "..", "schemas", "panel-contract.v1.schema.json");
const VISIBLE = ["balloon", "caption", "move", "call_it", "stamp"];

/** Count words: each run of non-space text that holds a letter or a digit. A name token counts as one word. */
export function wordCount(text) {
  return String(text).split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
}

/** Lower-case words with punctuation dropped, for the copy test. */
function words(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9{}:'\s-]/g, " ").split(/\s+/).filter(Boolean);
}

/** The first run of n words that both texts share, or "" when there is none. */
export function sharedRun(a, b, n) {
  const runs = new Set();
  const wa = words(a);
  for (let i = 0; i + n <= wa.length; i++) runs.add(wa.slice(i, i + n).join(" "));
  const wb = words(b);
  for (let i = 0; i + n <= wb.length; i++) {
    const run = wb.slice(i, i + n).join(" ");
    if (runs.has(run)) return run;
  }
  return "";
}

/** Every visible string of a panel, as [field, text] pairs. */
function visibleTexts(panel) {
  const out = [];
  if (panel.balloon) out.push(["balloon.speaker", panel.balloon.speaker], ["balloon.text", panel.balloon.text]);
  if (panel.caption) out.push(["caption.text", panel.caption.text]);
  if (panel.move) out.push(["move.text", panel.move.text], ["move.target", panel.move.target]);
  if (panel.call_it) {
    out.push(["call_it.question", panel.call_it.question], ["call_it.answer", panel.call_it.answer]);
    (panel.call_it.options || []).forEach((o, i) => out.push([`call_it.options[${i}]`, o]));
  }
  if (panel.stamp) out.push(["stamp.time", panel.stamp.time], ["stamp.presentation", panel.stamp.presentation]);
  return out.filter(([, t]) => typeof t === "string");
}

/**
 * Check one chapter. Returns { fails, waits, oks, ready, draft }.
 * fails and waits are plain lines; each FAIL line says what failed and the fix.
 */
export function checkChapter(chapter, { schema, registry }) {
  const fails = [];
  const waits = [];
  const oks = [];
  const limits = schema["x-limits"];
  if (!limits) return { fails: ["the schema has no x-limits block. Fix: use the panel contract schema from the bible."], waits, oks, ready: 0, draft: 0 };

  for (const p of validate(schema, chapter)) fails.push(`shape: ${p}. Fix: make the row match schemas/panel-contract.v1.schema.json.`);
  const panels = Array.isArray(chapter?.panels) ? chapter.panels : [];

  const characters = registry?.characters || {};
  const { list: labels } = atomicLabels(characters);

  const seenIds = new Set();
  const seenArt = new Set();
  let ready = 0;
  let draft = 0;
  panels.forEach((panel, i) => {
    if (!panel || typeof panel !== "object") return;
    const at = `panel ${i + 1} (${panel.id || "no id"})`;
    if (seenIds.has(panel.id)) fails.push(`${at}: the id is used twice. Fix: give each panel its own id.`);
    seenIds.add(panel.id);
    if (seenArt.has(panel.art)) fails.push(`${at}: art ${panel.art} is used twice. Fix: one picture, one place.`);
    seenArt.add(panel.art);
    const before = fails.length;

    if (panel.balloon?.text && wordCount(panel.balloon.text) > limits.balloon_max_words) {
      fails.push(`${at}: the balloon has ${wordCount(panel.balloon.text)} words, more than ${limits.balloon_max_words}. Fix: cut it to one short line of inner voice.`);
    }
    if (panel.caption?.text && wordCount(panel.caption.text) > limits.caption_max_words) {
      fails.push(`${at}: the caption has ${wordCount(panel.caption.text)} words, more than ${limits.caption_max_words}. Fix: keep one line of research.`);
    }
    if (panel.call_it && Array.isArray(panel.call_it.options) && !panel.call_it.options.includes(panel.call_it.answer)) {
      fails.push(`${at}: the call_it answer is not one of its three options. Fix: copy the true option into answer.`);
    }
    for (const [field, text] of visibleTexts(panel)) {
      for (const m of text.matchAll(TOKEN)) {
        if (!characters[m[1]]) fails.push(`${at}: ${field} names {{${m[1]}}}, which is not in the registry. Fix: add the entry first, or use the right id.`);
      }
      for (const [label, token] of labels) {
        if (labelRegExp(label, "").test(text)) fails.push(`${at}: ${field} types the name "${label}". Fix: write ${token}.`);
      }
    }
    if (typeof panel.art_notes === "string") {
      for (const field of ["balloon", "caption"]) {
        const text = panel[field]?.text;
        if (typeof text !== "string") continue;
        const run = sharedRun(panel.art_notes, text, limits.copy_run_words);
        if (run) fails.push(`${at}: the ${field} repeats the art notes ("${run}"). Fix: say what the picture cannot show, a thought or a finding.`);
      }
    }
    if (panel.status === "ready") {
      ready++;
      if (!panel.balloon && !panel.caption) fails.push(`${at}: a ready panel needs a balloon or a caption. Fix: add one, or set status to draft.`);
      if ((panel.open_items || []).length) fails.push(`${at}: a ready panel still lists open items. Fix: close them, or set status to draft.`);
    } else {
      draft++;
    }
    if (fails.length === before) oks.push(`${at}: ${panel.status}${panel.status === "draft" && panel.open_items?.length ? ` (open: ${panel.open_items.join("; ")})` : ""}`);
  });

  const n = panels.length;
  if (n < limits.chapter_min_panels || n > limits.chapter_max_panels) {
    fails.push(`chapter: it has ${n} panels; a chapter has ${limits.chapter_min_panels} to ${limits.chapter_max_panels}. Fix: split or join chapters.`);
  }
  const last = panels[n - 1];
  if (n && draft === 0) {
    if (!last.call_it && !last.stamp) fails.push(`chapter: the last panel has no call_it and no stamp. Fix: end the chapter on a guess beat or a dial moment.`);
  } else if (n) {
    waits.push(`chapter: ${draft} of ${n} panels are draft, so the ending rule (a call_it or a stamp on the last panel) waits until every panel is ready.`);
  }
  return { fails, waits, oks, ready, draft };
}

function flag(argv, name) {
  const i = argv.indexOf(name);
  return i === -1 ? "" : argv[i + 1] || "";
}

function main(argv) {
  const file = argv.slice(2).find((a, i, all) => !a.startsWith("--") && !["--schema", "--registry"].includes(all[i - 1]));
  if (!file) {
    console.error("panel contract: no chapter file given. Fix: node scripts/check-panel-contract.mjs <chapter.json>");
    return 2;
  }
  let chapter, schema, registry;
  try {
    chapter = JSON.parse(fs.readFileSync(file, "utf8"));
    schema = JSON.parse(fs.readFileSync(flag(argv, "--schema") || process.env.PANEL_CONTRACT_SCHEMA || SCHEMA_PATH, "utf8"));
    registry = loadRegistry(registryPath(argv));
  } catch (error) {
    console.error(`panel contract: ${error.message}`);
    return 2;
  }
  const { fails, waits, oks, ready, draft } = checkChapter(chapter, { schema, registry });
  for (const line of oks) console.log(`[OK] ${line}`);
  for (const line of waits) console.log(`[WAIT] ${line}`);
  for (const line of fails) console.log(`[FAIL] ${line}`);
  console.log(`panel contract: ${file}: ${chapter.panels?.length ?? 0} panels, ${ready} ready, ${draft} draft, ${fails.length} fail(s), ${waits.length} wait(s).`);
  return fails.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv);
