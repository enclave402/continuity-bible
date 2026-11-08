#!/usr/bin/env node
// What this is: the check that keeps every story rule on. A story may add rules, but it may never turn one off.
// Why it exists: a story that set a rule such as enforce_anchors to false hid its misses for good, with no date and no
//   count. Now each old miss sits in a dated list of gaps, and the count of misses can only go down (ADR-011).
// How to use it: node scripts/check-rules-on.mjs [<visual-continuity.json>] [--counts <counts.json>] [--today <YYYY-MM-DD>]
//   A story engine that counts its own misses calls checkRulesOn() with { storyId: { rule: count } } instead.
// Next step: read docs/4-explanation/decisions/ADR-011-no-off-switch-for-rules.md, then give each old gap a date.
//
// The rules that stay on are read from the schema next to this file: every story field it pins with "const": true.
// The check looks for a turned-off rule in three places, the ones a story engine reads: the manifest's "defaults",
// each story's entry, and the story file the entry points at.
// Each gap is { rule, reason, until, count }. A run fails when the count rises, when it falls and the gap is not lowered
// to match, or once the date has passed. Pass the counts the engine measured; with none, only dates and shape are checked.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SCHEMA_FILE = path.join(HERE, "visual-continuity.v1.schema.json");
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

/** True for a real calendar day written as YYYY-MM-DD. */
export function isDate(text) {
  if (typeof text !== "string" || !DATE.test(text)) return false;
  const day = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().slice(0, 10) === text;
}

/** Today in UTC, as YYYY-MM-DD, so every machine agrees on the day. */
export const todayUtc = () => new Date().toISOString().slice(0, 10);

/** The rules no story may turn off: each story field the schema pins to true. */
export function rulesThatStayOn(schema = readJson(SCHEMA_FILE)) {
  const fields = schema?.properties?.stories?.additionalProperties?.properties || {};
  return Object.keys(fields).filter((key) => fields[key]?.const === true);
}

/**
 * Check one manifest.
 *   manifest      the parsed visual-continuity.json
 *   manifestFile  its path; story files are found next to it
 *   counts        { storyId: { rule: misses } } from the story engine, or undefined when nothing was counted
 *   today         YYYY-MM-DD
 * Returns { ok, failures, lines }. Each line starts with a [STATUS] and ends with the fix.
 */
export function checkRulesOn({ manifest, manifestFile = "visual-continuity.json", counts, today = todayUtc(), rules = rulesThatStayOn() }) {
  const failures = [];
  const lines = [];
  const fail = (text) => { failures.push(text); lines.push(text); };
  const base = path.dirname(path.resolve(manifestFile));
  let gapCount = 0;

  const offIn = (record, where) => {
    if (!record || typeof record !== "object") return;
    for (const rule of rules) {
      if (!Object.hasOwn(record, rule) || record[rule] === true) continue;
      fail(`[OFF] ${where}: ${rule} is ${JSON.stringify(record[rule])}. A story may add rules but never turn one off. Fix: delete ${rule} or set it to true. List each old miss as a dated gap: { rule, reason, until, count } (ADR-011).`);
    }
  };

  offIn(manifest.defaults, `${manifestFile} defaults`);
  for (const [id, entry] of Object.entries(manifest.stories || {})) {
    offIn(entry, `${manifestFile} stories.${id}`);
    const rel = typeof entry === "string" ? entry : entry?.file;
    if (rel) {
      const storyFile = path.isAbsolute(rel) ? rel : path.join(base, rel);
      // A missing story file is the story engine's to report; this check only reads the rules a story file sets.
      if (fs.existsSync(storyFile)) offIn(readJson(storyFile), rel);
    }

    const gaps = entry && typeof entry === "object" ? entry.gaps : undefined;
    const listed = new Set();
    if (gaps !== undefined && !Array.isArray(gaps)) fail(`[BAD_GAP] ${manifestFile} stories.${id}.gaps is not a list. Fix: write it as a list of { rule, reason, until, count }.`);
    for (const [i, gap] of (Array.isArray(gaps) ? gaps : []).entries()) {
      const where = `${manifestFile} stories.${id}.gaps[${i}]`;
      const problems = [];
      if (!gap || typeof gap !== "object") problems.push("it is not an object");
      else {
        if (!rules.includes(gap.rule)) problems.push(`rule must be one of ${rules.join(", ")}`);
        if (typeof gap.reason !== "string" || !gap.reason.trim()) problems.push("reason must say why, in plain words");
        if (!isDate(gap.until)) problems.push("until must be a real day, written YYYY-MM-DD");
        if (!Number.isInteger(gap.count) || gap.count < 1) problems.push("count must be a whole number, 1 or more");
      }
      if (problems.length) { fail(`[BAD_GAP] ${where}: ${problems.join("; ")}. Fix: write it as { rule, reason, until, count }.`); continue; }
      if (listed.has(gap.rule)) { fail(`[BAD_GAP] ${where}: a second gap for ${gap.rule}. Fix: keep one gap per rule.`); continue; }
      listed.add(gap.rule);
      gapCount += 1;

      const label = `${id} ${gap.rule}`;
      if (gap.until < today) fail(`[EXPIRED] ${label}: the gap was open until ${gap.until}, and today is ${today}. Fix: fill the misses until the count is 0, then delete the gap.`);
      if (!counts) {
        lines.push(`[NOT_COUNTED] ${label}: ${gap.count} misses allowed until ${gap.until}. No counts were passed, so only the date and shape were checked. Fix: run the story engine's check, which counts.`);
        continue;
      }
      const found = counts[id]?.[gap.rule] ?? 0;
      if (found > gap.count) fail(`[ROSE] ${label}: ${found} misses, up from ${gap.count}. A gap can only shrink. Fix: fill the ${found - gap.count} new misses the engine listed.`);
      else if (found === 0) fail(`[CLOSED] ${label}: no misses are left. Fix: delete this gap.`);
      else if (found < gap.count) fail(`[SHRANK] ${label}: ${found} misses, down from ${gap.count}. Fix: set its count to ${found}, so it cannot grow back.`);
      else lines.push(`[GAP] ${label}: ${found} misses, open until ${gap.until}. Why: ${gap.reason}`);
    }

    if (!counts) continue;
    for (const rule of rules) {
      const found = counts[id]?.[rule] ?? 0;
      if (found > 0 && !listed.has(rule)) fail(`[NO_GAP] ${id} ${rule}: ${found} misses and no dated gap. The rule is on. Fix: fill each miss the engine listed.`);
    }
  }

  lines.push(`[INFO] ${Object.keys(manifest.stories || {}).length} stories, ${gapCount} dated gaps, rules that stay on: ${rules.join(", ")}.`);
  return { ok: failures.length === 0, failures, lines };
}

/** Command line. Exit 0 when every rule is on, 1 on any failure, 2 on bad usage. */
function main(argv) {
  const valued = new Set(["--counts", "--today"]);
  const flag = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
  const manifestFile = argv.find((a, i) => !a.startsWith("--") && !valued.has(argv[i - 1])) || "visual-continuity.json";
  const today = flag("--today") || todayUtc();
  if (!isDate(today)) {
    console.error(`check-rules-on: --today ${today} is not a day. Fix: write it as YYYY-MM-DD.`);
    return 2;
  }
  try {
    if (!fs.existsSync(manifestFile)) throw new Error(`no manifest at ${manifestFile}. Fix: pass the path of your visual-continuity.json.`);
    const counts = flag("--counts") ? readJson(flag("--counts")) : undefined;
    const { ok, lines } = checkRulesOn({ manifest: readJson(manifestFile), manifestFile, counts, today });
    for (const line of lines) console.log(`  ${line}`);
    if (!ok) {
      console.error("check-rules-on: FAILED. A story turned a rule off, or a gap grew, shrank without being lowered, or ran out of time. Fix each line marked above.");
      return 1;
    }
    console.log("check-rules-on: every rule is on, and every gap is dated and no bigger than before.");
    return 0;
  } catch (err) {
    console.error(`check-rules-on: ERROR: ${err.message}`);
    return 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
