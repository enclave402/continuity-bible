#!/usr/bin/env node
/**
 * check-scene-context.mjs: validates resolved scene-context.v1 outputs and determinism.
 *
 * What this is: a gate that checks scene context outputs across media.
 * Why it exists: all four production media must share identical ages, time, and state.
 * How to use it: run node scripts/gates/check-scene-context.mjs <context.json>.
 * Next step: fix any age gap, voice mismatch, or cross-medium drift.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CORE_PATH = fs.existsSync(path.resolve(HERE, "core-registry.mjs"))
  ? path.resolve(HERE, "core-registry.mjs")
  : path.resolve(HERE, "../../core/registry.mjs");
const { validate } = await import(pathToFileURL(CORE_PATH).href);
export const SCHEMA_PATH = fs.existsSync(path.resolve(HERE, "./scene-context.v1.schema.json"))
  ? path.resolve(HERE, "./scene-context.v1.schema.json")
  : path.resolve(HERE, "../../schemas/scene-context.v1.schema.json");

/**
 * Validate a single scene-context.v1 object (or cross-medium consistency across an array of contexts).
 */
export function checkSceneContext(ctxOrList, options = {}) {
  const schemaPath = options.schemaPath || SCHEMA_PATH;
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const list = Array.isArray(ctxOrList) ? ctxOrList : [ctxOrList];
  const errors = [];

  for (let i = 0; i < list.length; i += 1) {
    const ctx = list[i];
    for (const problem of validate(schema, ctx)) {
      errors.push(`ctx[${i}] schema: ${problem}`);
    }
    for (const c of ctx?.characters || []) {
      if (c.age === null && c.age_status !== "AGE_UNCERTAIN") {
        errors.push(`ctx[${i}] (${c.character_id}): null age must report age_status "AGE_UNCERTAIN"`);
      }
      if (c.age_status === "AGE_UNCERTAIN") {
        const hasFlag = (ctx.unresolved || []).some((u) => u.code === "AGE_UNCERTAIN" && u.character_id === c.character_id);
        if (!hasFlag) {
          errors.push(`ctx[${i}] (${c.character_id}): AGE_UNCERTAIN missing from unresolved[]`);
        }
      }
      for (const item of c.model_sheet?.by_age || []) {
        if (c.age !== null && ((Number.isInteger(item.from_age) && c.age < item.from_age) || (Number.isInteger(item.to_age) && c.age > item.to_age))) {
          errors.push(`ctx[${i}] (${c.character_id}): out-of-range by_age line included for age ${c.age}`);
        }
      }
      for (const item of c.spine?.by_age || []) {
        if (c.age !== null && ((Number.isInteger(item.from_age) && c.age < item.from_age) || (Number.isInteger(item.to_age) && c.age > item.to_age))) {
          errors.push(`ctx[${i}] (${c.character_id}): out-of-range spine.by_age line included for age ${c.age}`);
        }
      }
      for (const m of c.spine?.marks || []) {
        if (c.age !== null && ((Number.isInteger(m.from_age) && c.age < m.from_age) || (Number.isInteger(m.to_age) && c.age > m.to_age))) {
          errors.push(`ctx[${i}] (${c.character_id}): out-of-range spine.marks item included for age ${c.age}`);
        }
      }
      for (const v of c.voice_card?.variants || []) {
        if (v.medium && v.medium !== ctx.medium) {
          errors.push(`ctx[${i}] (${c.character_id}): voice variant medium "${v.medium}" mismatches "${ctx.medium}"`);
        }
      }
    }
  }

  // Cross-medium consistency check if multiple contexts for the same scene are passed
  if (list.length > 1) {
    const base = list[0];
    for (let i = 1; i < list.length; i += 1) {
      const other = list[i];
      if (other.scene_slug !== base.scene_slug) continue;
      if (JSON.stringify(other.chronology) !== JSON.stringify(base.chronology)) {
        errors.push(`cross-medium drift (${base.medium} vs ${other.medium}): chronology differs`);
      }
      if (JSON.stringify(other.characters.map((c) => ({ id: c.character_id, age: c.age, entry_state: c.entry_state }))) !==
          JSON.stringify(base.characters.map((c) => ({ id: c.character_id, age: c.age, entry_state: c.entry_state })))) {
        errors.push(`cross-medium drift (${base.medium} vs ${other.medium}): character age or entry_state differs`);
      }
    }
  }

  return { ok: errors.length === 0, errors };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    process.stdout.write("Usage: node scripts/gates/check-scene-context.mjs <context.json>\n");
    process.exit(0);
  }
  const file = args.find((a) => !a.startsWith("-"));
  if (!file) {
    process.stderr.write("check-scene-context: missing <context.json> argument. Run with --help.\n");
    process.exit(2);
  }
  const data = JSON.parse(fs.readFileSync(path.resolve(file), "utf8"));
  const result = checkSceneContext(data);
  if (!result.ok) {
    for (const e of result.errors) process.stderr.write(`FAIL: ${e}\n`);
    process.exit(1);
  }
  process.stdout.write("scene-context: pass\n");
}
