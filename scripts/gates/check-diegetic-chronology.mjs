#!/usr/bin/env node
/**
 * check-diegetic-chronology.mjs: validates diegetic chronology files against the v1 contract.
 *
 * What this is: a gate that checks diegetic chronology files for order and links.
 * Why it exists: story time and reading order drift when one file mixes them up.
 * How to use it: run node scripts/gates/check-diegetic-chronology.mjs <file.json>.
 * Next step: fix any listed problem, or ask the owner to pick open dates.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CORE_PATH = fs.existsSync(path.resolve(HERE, "core-registry.mjs"))
  ? path.resolve(HERE, "core-registry.mjs")
  : path.resolve(HERE, "../../core/registry.mjs");
const { validate } = await import(pathToFileURL(CORE_PATH).href);
export const SCHEMA_PATH = fs.existsSync(path.resolve(HERE, "./diegetic-chronology.v1.schema.json"))
  ? path.resolve(HERE, "./diegetic-chronology.v1.schema.json")
  : path.resolve(HERE, "../../schemas/diegetic-chronology.v1.schema.json");

/**
 * Validate a parsed diegetic-chronology.v1 object.
 * @param {object} data
 * @param {{ today?: string, schemaPath?: string }} [options]
 * @returns {{ ok: boolean, errors: string[], warnings: string[], stats: object }}
 */
export function checkDiegeticChronology(data, options = {}) {
  const schemaPath = options.schemaPath || SCHEMA_PATH;
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const errors = [];
  const warnings = [];

  for (const problem of validate(schema, data)) {
    errors.push(`schema: ${problem}`);
  }
  if (!data || typeof data !== "object") {
    return { ok: false, errors, warnings, stats: { entries: 0, events: 0, pending: 0 } };
  }

  const entries = Array.isArray(data.entries) ? data.entries : [];
  const events = Array.isArray(data.events) ? data.events : [];
  const flashbacks = Array.isArray(data.flashbacks) ? data.flashbacks : [];
  const pending = Array.isArray(data.pending) ? data.pending : [];

  const byId = new Map();
  for (let i = 0; i < entries.length; i += 1) {
    const e = entries[i];
    if (!e || !e.id) continue;
    if (byId.has(e.id)) {
      errors.push(`entries[${i}]: duplicate entry id "${e.id}"`);
    } else {
      byId.set(e.id, e);
    }
  }

  // 1. Flashback / flashforward integrity
  for (const e of entries) {
    if (e.flashback && e.flashforward) {
      errors.push(`entry "${e.id}": cannot be both flashback and flashforward`);
    }
    if (e.flashback && e.counterfactual) {
      warnings.push(`entry "${e.id}": marked both flashback and counterfactual; verify intent`);
    }
  }
  for (const fbId of flashbacks) {
    if (entries.length > 0 && !byId.has(fbId)) {
      errors.push(`flashbacks: unknown entry id "${fbId}"`);
    }
  }

  // 2. Counterfactual isolation & parallel/simultaneous integrity
  for (const e of entries) {
    const isCf = Boolean(e.counterfactual);
    if (isCf && !e.timeline_branch) {
      errors.push(`entry "${e.id}": counterfactual entry must declare timeline_branch for isolation`);
    }
    for (const targetId of [...(e.before || []), ...(e.after || [])]) {
      const target = byId.get(targetId);
      if (!target) {
        errors.push(`entry "${e.id}": temporal reference "${targetId}" does not exist`);
        continue;
      }
      if (targetId === e.id) {
        errors.push(`entry "${e.id}": cannot reference itself in before/after`);
        continue;
      }
      if (isCf !== Boolean(target.counterfactual)) {
        errors.push(`entry "${e.id}": counterfactual isolation violated in temporal link with "${targetId}"`);
      } else if (isCf && e.timeline_branch && target.timeline_branch && e.timeline_branch !== target.timeline_branch) {
        errors.push(`entry "${e.id}": temporal link crosses counterfactual branches (${e.timeline_branch} -> ${target.timeline_branch})`);
      }
    }
    for (const pId of e.parallel || []) {
      const target = byId.get(pId);
      if (!target) {
        errors.push(`entry "${e.id}": parallel reference "${pId}" does not exist`);
        continue;
      }
      if (pId === e.id) {
        errors.push(`entry "${e.id}": cannot list itself in parallel`);
        continue;
      }
      if (isCf !== Boolean(target.counterfactual)) {
        errors.push(`entry "${e.id}": counterfactual isolation violated in parallel link with "${pId}"`);
      }
    }
    for (const edge of e.causal_edges || []) {
      const target = byId.get(edge.target);
      if (!target) {
        errors.push(`entry "${e.id}": causal_edges target "${edge.target}" does not exist`);
        continue;
      }
      if (isCf !== Boolean(target.counterfactual)) {
        errors.push(`entry "${e.id}": counterfactual isolation violated in causal_edges (${edge.type} -> "${edge.target}")`);
      }
    }
  }

  // 3. Temporal relationship integrity (DAG acyclicity & chronologyPosition consistency)
  // Build directed edge u -> v meaning u occurs strictly before v.
  const adj = new Map();
  for (const e of entries) adj.set(e.id, new Set());
  for (const e of entries) {
    for (const afterId of e.before || []) {
      if (byId.has(afterId)) adj.get(e.id).add(afterId);
    }
    for (const beforeId of e.after || []) {
      if (byId.has(beforeId)) adj.get(beforeId).add(e.id);
    }
  }
  const color = new Map(); // 0=unvisited, 1=visiting, 2=done
  function hasCycle(u) {
    color.set(u, 1);
    for (const v of adj.get(u) || []) {
      const c = color.get(v) || 0;
      if (c === 1) return [u, v];
      if (c === 0) {
        const hit = hasCycle(v);
        if (hit) return hit;
      }
    }
    color.set(u, 2);
    return null;
  }
  for (const e of entries) {
    if ((color.get(e.id) || 0) === 0) {
      const cyc = hasCycle(e.id);
      if (cyc) {
        errors.push(`chronology cycle detected involving "${cyc[0]}" -> "${cyc[1]}"`);
        break;
      }
    }
  }

  // Check chronologyPosition agreement with before/after edges and uniqueness on main timeline
  const mainPositions = new Map();
  for (const e of entries) {
    if (typeof e.chronologyPosition !== "number") continue;
    if (!e.counterfactual) {
      const prev = mainPositions.get(e.chronologyPosition);
      if (prev && !(e.parallel || []).includes(prev.id) && !(prev.parallel || []).includes(e.id)) {
        errors.push(`entry "${e.id}": duplicate chronologyPosition ${e.chronologyPosition} with "${prev.id}" (declare parallel if simultaneous)`);
      }
      mainPositions.set(e.chronologyPosition, e);
    }
    for (const afterId of adj.get(e.id) || []) {
      const afterEntry = byId.get(afterId);
      if (typeof afterEntry?.chronologyPosition === "number" && e.chronologyPosition >= afterEntry.chronologyPosition) {
        errors.push(`entry "${e.id}" (pos ${e.chronologyPosition}) must precede "${afterId}" (pos ${afterEntry.chronologyPosition})`);
      }
    }
  }

  // 4. Pending / review_by check
  const today = options.today || null;
  const checkPending = (p, where) => {
    if (!p) return;
    if (today && p.review_by && today > p.review_by) {
      errors.push(`${where}: pending decision ${p.decision} expired on ${p.review_by} (today is ${today})`);
    }
  };
  events.forEach((ev, i) => {
    if (ev.pending) checkPending(ev.pending, `events[${i}] (${ev.id})`);
  });
  pending.forEach((p, i) => checkPending(p, `pending[${i}] (${p.scene || p.decision})`));
  entries.forEach((e) => {
    if (e.uncertainty?.status === "pending") checkPending(e.uncertainty, `entry "${e.id}".uncertainty`);
  });

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: {
      entries: entries.length,
      events: events.length,
      flashbacks: flashbacks.length,
      pending: pending.length,
    },
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    process.stdout.write(
      "Usage: node scripts/gates/check-diegetic-chronology.mjs <chronology.json> [--today YYYY-MM-DD]\n"
    );
    process.exit(0);
  }
  const file = args.find((a) => !a.startsWith("-"));
  if (!file) {
    process.stderr.write("check-diegetic-chronology: missing <chronology.json> argument. Run with --help.\n");
    process.exit(2);
  }
  const todayIdx = args.indexOf("--today");
  const today = todayIdx >= 0 ? args[todayIdx + 1] : undefined;
  const data = JSON.parse(fs.readFileSync(path.resolve(file), "utf8"));
  const result = checkDiegeticChronology(data, { today });
  for (const w of result.warnings) process.stdout.write(`WARN: ${w}\n`);
  if (!result.ok) {
    for (const e of result.errors) process.stderr.write(`FAIL: ${e}\n`);
    process.exit(1);
  }
  process.stdout.write(
    `diegetic-chronology: pass (${result.stats.entries} entries, ${result.stats.events} events, ${result.stats.pending} pending)\n`
  );
}
