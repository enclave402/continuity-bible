#!/usr/bin/env node
/**
 * film-timing-match.mjs: scores a beginner's film timing against a reference timing, one item at a time.
 *
 * What this is: the scorer for a timing dry run. It compares the frame rate, model scale, shot lengths, time scales
 *   and joins a beginner chose with a reference file that was written before the run.
 * Why it exists: a dry run proves the help works only if the answer is scored by rules fixed in advance, and by a
 *   script, not by the person who wrote the help (AGENTS.md, Ethos 11 and 16).
 * How to use it: node scripts/film-timing-match.mjs <reference file> <run file> [--json]
 *   It prints each item, its band and the answer, and exits with 1 if any item misses.
 * Next step: read the reference, examples/motion/timing-dry-run.reference.v1.json, to see each band and why.
 *
 * Rules it scores (the bands live in the reference file, never here):
 *   1. every shot block fits the shot sheet schema, and the shots come in the brief's order;
 *   2. the frame rate is one the reference allows, and the model scale is 1:N with N inside its range;
 *   3. the shots add up to a total inside its band;
 *   4. each shot's length is inside its band: the reference length, give or take the wider of a fixed number of
 *      seconds and a share of the length, and never under the floor;
 *   5. each shot's time scale is inside its range;
 *   6. each join (the start, each pair of shots, the end) is a kind the reference allows;
 *   7. every dissolve, fade or wipe says how long it lasts, inside its band.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJson, validate, withoutNotes, resolveSchema } from "./lib.mjs";
import { chainAt, parsePath } from "./film-terms.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SHEET_SCHEMA = readJson(resolveSchema("shot-sheet.v1.schema.json"));
const TIMING_NODE = chainAt(SHEET_SCHEMA, parsePath("$.scenes.x.shots[0].timing")).at(-1);
const SCALE_NODE = chainAt(SHEET_SCHEMA, parsePath("$.edit.scale")).at(-1);
// the joins that take time, so they must say how long: the transition_s field names these three
const TIMED = ["dissolve", "fade", "wipe"];

/** The band a shot length must fall in: [low, high] in seconds. */
export function durationBand(ref, rule) {
  const give = Math.max(rule.plus_minus_s, rule.plus_minus_share * ref);
  const round = (v) => Math.round(v * 100) / 100;
  return [round(Math.max(rule.floor_s, ref - give)), round(ref + give)];
}

/** Each join of a run, in order: { name, kind, seconds }. A missing transition counts as a cut. */
export function joinsOf(shots) {
  const kind = (v) => v || "cut";
  const out = [];
  const first = shots[0]?.timing || {};
  out.push({ name: "start", kind: kind(first.transition_in), seconds: first.transition_s });
  for (let i = 0; i + 1 < shots.length; i++) {
    const a = shots[i].timing || {};
    const b = shots[i + 1].timing || {};
    const fromA = kind(a.transition_out) !== "cut";
    out.push({ name: `${shots[i].id}>${shots[i + 1].id}`, kind: fromA ? kind(a.transition_out) : kind(b.transition_in), seconds: fromA ? a.transition_s : b.transition_s });
  }
  const last = shots.at(-1)?.timing || {};
  out.push({ name: "end", kind: kind(last.transition_out), seconds: last.transition_s });
  return out;
}

/** Score a run against a reference: { items: [{ item, band, answer, ok }], notes, pass }. */
export function scoreTiming(referenceFile, run) {
  const ref = withoutNotes(referenceFile).reference;
  const items = [];
  const add = (item, band, answer, ok) => items.push({ item, band, answer: answer === undefined ? "(missing)" : answer, ok: Boolean(ok) });
  const shots = Array.isArray(run.shots) ? run.shots : [];
  const wanted = Object.keys(ref.shots);
  // 1. shape and order
  const shapeProblems = [];
  for (const s of shots) shapeProblems.push(...validate(TIMING_NODE, s.timing ?? {}, `shots.${s.id}.timing`, SHEET_SCHEMA));
  shapeProblems.push(...validate(SCALE_NODE, run.edit?.scale ?? {}, "edit.scale", SHEET_SCHEMA));
  add("every block fits the shot sheet schema", "no problems", shapeProblems.length ? shapeProblems.join("; ") : "no problems", !shapeProblems.length);
  add("shots in the brief's order", wanted.join(", "), shots.map((s) => s.id).join(", "), wanted.join() === shots.map((s) => s.id).join());
  // 2. film settings
  add("frame rate", ref.frame_rate.in.join(" or "), run.edit?.frame_rate, ref.frame_rate.in.includes(run.edit?.frame_rate));
  const scale = String(run.edit?.scale?.scene_scale ?? "");
  const n = Number((scale.match(/^1:([0-9.]+)$/) || [])[1]);
  add("model scale", `1:${ref.scene_scale.n_between[0]} to 1:${ref.scene_scale.n_between[1]}`, run.edit?.scale?.scene_scale, n >= ref.scene_scale.n_between[0] && n <= ref.scene_scale.n_between[1]);
  // 3. total
  const total = Math.round(shots.reduce((t, s) => t + (Number(s.timing?.duration_s) || 0), 0) * 100) / 100;
  add("total length (s)", `${ref.total_s.between[0]} to ${ref.total_s.between[1]}`, total, total >= ref.total_s.between[0] && total <= ref.total_s.between[1]);
  // 4, 5. each shot
  const byId = Object.fromEntries(shots.map((s) => [s.id, s.timing || {}]));
  for (const id of wanted) {
    const r = ref.shots[id];
    const t = byId[id] || {};
    const [lo, hi] = durationBand(r.duration_s, ref.duration_band);
    add(`${id}: length (s)`, `${lo} to ${hi} (reference ${r.duration_s})`, t.duration_s, t.duration_s >= lo && t.duration_s <= hi);
    add(`${id}: time scale (x)`, `${r.time_scale[0]} to ${r.time_scale[1]}`, t.time_scale, t.time_scale >= r.time_scale[0] && t.time_scale <= r.time_scale[1]);
  }
  // 6, 7. joins and their lengths
  const joins = joinsOf(shots);
  for (const j of joins) {
    const allowed = ref.joins[j.name]?.in;
    add(`join ${j.name}`, allowed ? allowed.join(" or ") : "(not in the reference)", j.kind, allowed?.includes(j.kind));
  }
  const [slo, shi] = ref.transition_s.between;
  for (const j of joins.filter((x) => TIMED.includes(x.kind))) add(`join ${j.name}: length (s)`, `${slo} to ${shi}`, j.seconds, j.seconds >= slo && j.seconds <= shi);
  const notes = Object.keys(ref.not_scored || {}).map((field) => `${field} (not scored): ${shots.map((s) => `${s.id} ${s.timing?.[field] ?? "-"}`).join(", ")}`);
  return { items, notes, pass: items.every((i) => i.ok) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  if (args.length !== 2) { console.error("usage: node scripts/film-timing-match.mjs <reference file> <run file> [--json]. Why: it needs the reference timing and the beginner's answers. Fix: name both files."); process.exit(2); }
  const result = scoreTiming(readJson(path.resolve(args[0])), readJson(path.resolve(args[1])));
  if (process.argv.includes("--json")) console.log(JSON.stringify(result, null, 1));
  else {
    for (const i of result.items) console.log(`${i.ok ? "ok  " : "MISS"} ${i.item}: ${i.answer} (band: ${i.band})`);
    for (const x of result.notes) console.log(`note ${x}`);
    const hit = result.items.filter((i) => i.ok).length;
    console.log(`timing match: ${result.pass ? "pass" : "fail"} (${hit} of ${result.items.length} items inside their band)`);
  }
  process.exit(result.pass ? 0 : 1);
}
