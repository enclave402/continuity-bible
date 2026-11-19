#!/usr/bin/env node
/**
 * check-plan.mjs: the plan gate. It turns a written plan into checks that fail until the work is real.
 *
 * What this is: a gate that runs each phase check of a plan, holds a shrink-only list of open items, and enforces done.
 * Why it exists: a plan in prose can sit still forever and look healthy. Here each rule is a check, a fixed item must leave the list, and "done" means every check passes.
 * How to use it: node scripts/check-plan.mjs --plan <plan.json> runs the gate. Add --strict to fail while any item is open, or --write-baseline to shrink the list.
 * Next step: write a plan file like examples/plan/plan.json, then read docs/2-how-to/HOW-TO-GATE-A-PLAN.md.
 *
 * Terms, each with its concept page in the continuity bible:
 *   done-when list: docs/4-explanation/concepts/DONE-WHEN-LIST.md
 *   shrink-only list: docs/4-explanation/concepts/SHRINK-ONLY-LIST.md
 *   backslide: docs/4-explanation/concepts/BACKSLIDE.md
 *   quality gate: docs/4-explanation/concepts/GATE.md
 *
 * Plan file: { "baseline": "<path>", "phases": { "<n>": { "title", "status": "open" | "done", "check": ["node", "<script>", ...] } } }.
 * A phase check is any command. Called with --json added, it prints a JSON array of { id, text, ok, evidence } and exits.
 * Paths are read from the directory you run it in (the product repo root).
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const STATUSES = ["open", "done"];

const ABOUT = {
  what: "The open items of a plan. The plan gate (check-plan.mjs) lets only these fail.",
  why: "Each open item stays on view until its check passes. A new failure, or a fixed item still on this list, fails the gate.",
  how: "Shrink it with check-plan.mjs --plan <plan.json> --write-baseline. It never adds an item. Never edit it by hand.",
  next: "See what is open: check-plan.mjs --plan <plan.json> --strict"
};

/** Run one phase check with --json and return its items. A check that prints no JSON array is one failed item. */
export function runPhase(num, phase, cwd = process.cwd()) {
  const [cmd, ...args] = phase.check;
  const exe = cmd === "node" ? process.execPath : cmd;
  const r = spawnSync(exe, [...args, "--json"], { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  let items;
  try { items = JSON.parse(r.stdout); } catch { items = null; }
  if (!Array.isArray(items)) {
    const out = `${r.stdout || ""}${r.stderr || ""}`.trim().split("\n").slice(-2).join(" | ");
    return [{ id: `phase-${num}.runs`, text: `phase ${num} check runs and prints its items`, ok: false, evidence: `${phase.check.join(" ")} --json gave no item list (exit ${r.status}): ${out}`, phase: num }];
  }
  return items.map((it) => ({ ...it, ok: it.ok === true, phase: num }));
}

/** Decide the gate from the items, the list and the plan. Pure, so it can be tested. */
export function judge(plan, items, listed) {
  const errors = [];
  for (const it of items) {
    if (!it.ok && !listed.has(it.id)) errors.push(`new failure ${it.id}: ${it.text}. Evidence: ${it.evidence}. Fix the cause; never add it to the list by hand.`);
    if (it.ok && listed.has(it.id)) errors.push(`${it.id} now passes, so it leaves the list. Fix: run with --write-baseline.`);
  }
  for (const [num, ph] of Object.entries(plan.phases || {})) {
    if (!STATUSES.includes(ph.status)) errors.push(`phase ${num} has status "${ph.status}". Fix: use ${STATUSES.join(" or ")}.`);
    if (ph.status !== "done") continue;
    for (const it of items.filter((x) => x.phase === num)) {
      if (!it.ok) errors.push(`phase ${num} is marked done but ${it.id} fails: ${it.evidence}. Fix: finish the work, or set the phase back to open.`);
      else if (listed.has(it.id)) errors.push(`phase ${num} is marked done but ${it.id} is still on the list. Fix: run with --write-baseline.`);
    }
  }
  return errors;
}

/** The new list: shrink only. With no list yet, it is seeded from every current failure. */
export function shrink(items, listed, hadList) {
  const keep = items.filter((it) => !it.ok && (!hadList || listed.has(it.id)));
  return Object.fromEntries(keep.map((it) => [it.id, 1]));
}

function main() {
  const argv = process.argv.slice(2);
  const at = argv.indexOf("--plan");
  if (at < 0 || !argv[at + 1]) {
    console.error("plan gate: no plan file given. Fix: node scripts/check-plan.mjs --plan <plan.json> [--strict | --write-baseline]");
    process.exit(2);
  }
  const planFile = argv[at + 1];
  const plan = JSON.parse(fs.readFileSync(planFile, "utf8"));
  if (!plan.baseline) {
    console.error(`plan gate: ${planFile} has no "baseline" path. Fix: add "baseline": "<path to the open-items list>".`);
    process.exit(2);
  }
  const items = Object.entries(plan.phases || {}).flatMap(([num, ph]) => runPhase(num, ph));
  const hadList = fs.existsSync(plan.baseline);
  const listed = new Set(hadList ? Object.entries(JSON.parse(fs.readFileSync(plan.baseline, "utf8")).open || {}).filter(([, v]) => v > 0).map(([k]) => k) : []);
  const open = items.filter((it) => !it.ok);
  const summary = Object.entries(plan.phases || {}).map(([num, ph]) => {
    const mine = items.filter((it) => it.phase === num);
    return `phase ${num} ${ph.status}: ${mine.filter((it) => it.ok).length}/${mine.length}`;
  }).join("; ");

  if (argv.includes("--write-baseline")) {
    const list = shrink(items, listed, hadList);
    fs.writeFileSync(plan.baseline, JSON.stringify({ _about: ABOUT, open: list }, null, 2) + "\n");
    console.log(`plan gate: wrote ${plan.baseline} with ${Object.keys(list).length} open item(s)`);
    return;
  }
  if (argv.includes("--strict")) {
    for (const it of open) console.log(`OPEN ${it.id}: ${it.text}\n     ${it.evidence}`);
    console.log(`plan gate --strict: ${open.length} of ${items.length} open (${summary})`);
    process.exit(open.length ? 1 : 0);
  }
  const errors = hadList ? judge(plan, items, listed) : [`no open-items list at ${plan.baseline}. Fix: seed it once with --write-baseline.`];
  if (errors.length) {
    for (const e of errors) console.error(`plan gate: ${e}`);
    process.exit(1);
  }
  console.log(`plan gate: pass. ${open.length} of ${items.length} items open, none new (${summary}). To see them: --strict`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
