#!/usr/bin/env node
/**
 * check-character-state.mjs: validates character state and knowledge ledger files.
 *
 * What this is: a gate that checks character state and knowledge across scenes.
 * Why it exists: characters must carry state cleanly and never know hidden facts.
 * How to use it: run node scripts/gates/check-character-state.mjs <ledger.json>.
 * Next step: fix any listed state break or knowledge leak.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CORE_PATH = fs.existsSync(path.resolve(HERE, "core-registry.mjs"))
  ? path.resolve(HERE, "core-registry.mjs")
  : path.resolve(HERE, "../../core/registry.mjs");
const { validate } = await import(pathToFileURL(CORE_PATH).href);
export const SCHEMA_PATH = fs.existsSync(path.resolve(HERE, "./character-state-ledger.v1.schema.json"))
  ? path.resolve(HERE, "./character-state-ledger.v1.schema.json")
  : path.resolve(HERE, "../../schemas/character-state-ledger.v1.schema.json");

const UNKNOWABLE = new Set(["undiscovered", "audience_only"]);

/**
 * Validate a parsed character-state-ledger.v1 object.
 * @param {object} data
 * @param {{ schemaPath?: string }} [options]
 * @returns {{ ok: boolean, errors: string[], warnings: string[], stats: object }}
 */
export function checkCharacterState(data, options = {}) {
  const schemaPath = options.schemaPath || SCHEMA_PATH;
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const errors = [];
  const warnings = [];

  for (const problem of validate(schema, data)) {
    errors.push(`schema: ${problem}`);
  }
  if (!data || typeof data !== "object" || !Array.isArray(data.records)) {
    return { ok: false, errors, warnings, stats: { records: 0 } };
  }

  const orderIndex = new Map();
  if (Array.isArray(data.scene_order)) {
    data.scene_order.forEach((id, idx) => orderIndex.set(id, idx));
  }

  const seenPairs = new Set();
  const byChar = new Map();

  for (let i = 0; i < data.records.length; i += 1) {
    const r = data.records[i];
    if (!r || !r.character_id || !r.scene_id) continue;
    const key = `${r.character_id}::${r.scene_id}`;
    if (seenPairs.has(key)) {
      errors.push(`records[${i}]: duplicate record for (${r.character_id}, ${r.scene_id})`);
    }
    seenPairs.add(key);

    if (!byChar.has(r.character_id)) byChar.set(r.character_id, []);
    byChar.get(r.character_id).push({ rec: r, idx: i });

    // Knowledge integrity: cannot act on undiscovered or audience_only facts
    const factStatus = new Map();
    for (const f of r.entry_state?.knowledge || []) factStatus.set(f.fact_id, f.epistemic_status);
    for (const f of r.exit_state?.knowledge || []) factStatus.set(f.fact_id, f.epistemic_status);
    for (const factId of r.acted_on_facts || []) {
      const st = factStatus.get(factId);
      if (!st || UNKNOWABLE.has(st)) {
        errors.push(
          `records[${i}] (${r.character_id}, ${r.scene_id}): acted on fact "${factId}" with status "${st || "missing"}"`
        );
      }
    }
  }

  // Exit -> subsequent entry state continuity per character
  for (const [charId, items] of byChar.entries()) {
    const ordered = [...items].sort((a, b) => {
      const oa = orderIndex.has(a.rec.scene_id) ? orderIndex.get(a.rec.scene_id) : a.idx;
      const ob = orderIndex.has(b.rec.scene_id) ? orderIndex.get(b.rec.scene_id) : b.idx;
      return oa - ob;
    });
    for (let j = 1; j < ordered.length; j += 1) {
      const prev = ordered[j - 1].rec;
      const curr = ordered[j].rec;
      if (curr.continuity_reset || prev.provenance === "unknown" || curr.provenance === "unknown") continue;

      const prevEm = prev.exit_state?.emotional?.primary;
      const currEm = curr.entry_state?.emotional?.primary;
      if (prevEm && currEm && prevEm !== currEm) {
        errors.push(
          `${charId} (${prev.scene_id} -> ${curr.scene_id}): emotional.primary broke continuity (${prevEm} -> ${currEm}) without continuity_reset`
        );
      }
      const prevReg = prev.exit_state?.regulation?.state;
      const currReg = curr.entry_state?.regulation?.state;
      if (prevReg && currReg && prevReg !== currReg) {
        errors.push(
          `${charId} (${prev.scene_id} -> ${curr.scene_id}): regulation.state broke continuity (${prevReg} -> ${currReg}) without continuity_reset`
        );
      }
      // Knowledge cannot silently disappear or become undiscovered after being known
      const prevKnown = new Map(
        (prev.exit_state?.knowledge || []).map((f) => [f.fact_id, f.epistemic_status])
      );
      for (const f of curr.entry_state?.knowledge || []) {
        const prior = prevKnown.get(f.fact_id);
        if (prior && !UNKNOWABLE.has(prior) && UNKNOWABLE.has(f.epistemic_status)) {
          errors.push(
            `${charId} (${prev.scene_id} -> ${curr.scene_id}): fact "${f.fact_id}" regressed from "${prior}" to "${f.epistemic_status}"`
          );
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: { records: data.records.length, characters: byChar.size },
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    process.stdout.write("Usage: node scripts/gates/check-character-state.mjs <ledger.json>\n");
    process.exit(0);
  }
  const file = args.find((a) => !a.startsWith("-"));
  if (!file) {
    process.stderr.write("check-character-state: missing <ledger.json> argument. Run with --help.\n");
    process.exit(2);
  }
  const data = JSON.parse(fs.readFileSync(path.resolve(file), "utf8"));
  const result = checkCharacterState(data);
  if (!result.ok) {
    for (const e of result.errors) process.stderr.write(`FAIL: ${e}\n`);
    process.exit(1);
  }
  process.stdout.write(
    `character-state: pass (${result.stats.records} records across ${result.stats.characters} characters)\n`
  );
}
