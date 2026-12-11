#!/usr/bin/env node
/**
 * What this is: a tool to move a version 1 registry to version 2.
 * Why it exists: each name has one home, and missing look facts stay visible.
 * How to use it: run the command with an input file and a new output file.
 * Next step: read the TODOs, then fill the missing spine from canon.
 *
 * The command is a dry run unless --output or --in-place is supplied. It never guesses a fact.
 * Fields not covered by B1/B2 stay under `legacy` with a named destination and TODO.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validate, resolveSchema } from "./lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const V2_SCHEMA = JSON.parse(fs.readFileSync(resolveSchema("character-registry.v2.schema.json"), "utf8"));

const IDENTITY_FIELDS = [
  "name", "full_name", "forms", "pronouns", "kind", "role", "aliases", "left_story", "retired",
  "first_appearance", "continuity_ids", "sources", "members", "questions", "prose_only", "notes", "species", "generic"
];
const SPINE_FIELDS = ["born", "ages", "height", "turnaround"];
const LEGACY_DESTINATIONS = {
  facial_dna: "spine.body.face and spine.marks",
  model_sheet: "spine.body, spine.wardrobe and spine.never",
  image_generation_considerations: "spine.body, spine.wardrobe and render_surfaces",
  prompt_tokens: "derived from the spine",
  negative_tokens: "derived from spine.never",
  canon_tags: "derived from fixed spine lines",
  anchor: "art log pointing at spine.reference_pack",
  voice_card: "a voice-specific record pointing at identity",
  drift_resolution: "the art log or story-level drift settings"
};

const clone = (value) => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const addTodo = (identity, text) => {
  identity.todo ||= [];
  if (!identity.todo.includes(text)) identity.todo.push(text);
};

function heightToSpine(height) {
  if (!height || typeof height !== "object") return {};
  const out = {};
  if (height.cm !== undefined) out.height_cm = height.cm;
  if (height.ratio !== undefined) {
    const match = String(height.ratio).match(/([0-9]+(?:\.[0-9]+)?)/);
    if (match) out.heads_tall = Number(match[1]);
  }
  return out;
}

function turnaroundToPack(turnaround) {
  if (!turnaround || typeof turnaround !== "object") return {};
  const base = {};
  for (const [view, value] of Object.entries(turnaround)) {
    if (view === "notes" || view === "sheet") continue;
    if (typeof value === "string") base[view] = { status: "draft", image: value };
    else if (value && typeof value === "object") base[view] = clone(value);
  }
  return Object.keys(base).length ? { base } : {};
}

function moveOldFieldsIntoSpine(entry, spine, identity, id, warnings) {
  if (!spine && !SPINE_FIELDS.some((field) => has(entry, field) && field !== "ages")) return undefined;
  const result = spine || {};
  if (!result.identity) result.identity = {};
  if (has(entry, "born")) {
    if (result.identity.born === undefined) result.identity.born = String(entry.born);
    else if (String(result.identity.born) !== String(entry.born)) warnings.push(`${id}: kept spine.identity.born and quarantined conflicting born`);
  }
  if (!result.identity.born) addTodo(identity, "spine.identity.born: canon does not state a birth date");

  if (has(entry, "height")) {
    result.body ||= {};
    const old = heightToSpine(entry.height);
    for (const [key, value] of Object.entries(old)) {
      if (result.body[key] === undefined) result.body[key] = value;
      else if (String(result.body[key]) !== String(value)) warnings.push(`${id}: kept spine.body.${key} and quarantined conflicting height.${key}`);
    }
  }
  if (has(entry, "turnaround")) {
    result.reference_pack ||= {};
    const converted = turnaroundToPack(entry.turnaround);
    if (converted.base) {
      result.reference_pack.turnarounds ||= {};
      if (!result.reference_pack.turnarounds.base) result.reference_pack.turnarounds.base = converted.base;
      else warnings.push(`${id}: kept existing spine.reference_pack.turnarounds.base and quarantined conflicting turnaround`);
    }
  }
  if (has(entry, "ages")) addTodo(identity, "ages: removed; derive age from spine.identity.born and the story year");
  return result;
}

function validateV2(registry) {
  const bare = Object.fromEntries(Object.entries(registry).filter(([key]) => !key.startsWith("_")));
  return validate(V2_SCHEMA, bare);
}

export function migrateRegistry(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("registry must be a JSON object");
  if (input.registry_version === 2) return { registry: clone(input), changes: [], warnings: [], pending: [], idempotent: true };
  if (input.registry_version !== 1) throw new Error(`only registry_version 1 can migrate (got ${input.registry_version ?? "missing"})`);

  const registry = clone(input);
  registry.registry_version = 2;
  registry.$schema = "./schemas/character-registry.v2.schema.json";
  const changes = [], warnings = [], pending = [];
  const oldPolicy = clone(registry.spine_policy) || { required_for: ["person", "companion"] };
  oldPolicy.pending ||= {};
  registry.spine_policy = oldPolicy;

  for (const [id, oldEntry] of Object.entries(input.characters || {})) {
    const identity = {};
    for (const key of IDENTITY_FIELDS) if (has(oldEntry, key)) identity[key] = clone(oldEntry[key]);
    identity.stories = { story: oldEntry.story };
    if (has(oldEntry, "also_in")) identity.stories.also_in = clone(oldEntry.also_in);
    for (const key of ["name", "kind", "story"]) if (!has(oldEntry, key)) throw new Error(`${id}: required v1 field ${key} is missing`);

    let spine = clone(oldEntry.spine);
    const legacy = {};
    spine = moveOldFieldsIntoSpine(oldEntry, spine, identity, id, warnings);
    for (const key of SPINE_FIELDS) if (has(oldEntry, key)) changes.push(`${id}: ${key} -> spine`);

    for (const key of Object.keys(oldEntry)) {
      if (IDENTITY_FIELDS.includes(key) || key === "story" || key === "also_in" || SPINE_FIELDS.includes(key) || key === "spine") continue;
      if (LEGACY_DESTINATIONS[key]) {
        legacy[key] = clone(oldEntry[key]);
        addTodo(identity, `${key}: move to ${LEGACY_DESTINATIONS[key]}`);
        warnings.push(`${id}: preserved ${key} under legacy; destination is ${LEGACY_DESTINATIONS[key]}`);
      } else {
        legacy[key] = clone(oldEntry[key]);
        addTodo(identity, `${key}: review its home in the v2 record`);
        warnings.push(`${id}: preserved unknown field ${key} under legacy`);
      }
    }
    if (!spine) {
      addTodo(identity, "spine: build the full character spine from canon before this entry is used");
    }
    const next = { identity };
    if (spine && Object.keys(spine).length) {
      next.spine = spine;
      delete oldPolicy.pending[id];
    } else {
      const reason = "COA-1116: no v1 spine existed; fill the full visual record from canon";
      oldPolicy.pending[id] ||= reason;
      pending.push(`${id}: ${reason}`);
    }
    if (Object.keys(legacy).length) next.legacy = legacy;
    registry.characters[id] = next;
    changes.push(`${id}: identity fields -> identity`);
  }
  registry.spine_policy = oldPolicy;
  const schemaProblems = validateV2(registry);
  if (schemaProblems.length) throw new Error(`migrated registry does not match v2 schema:\n${schemaProblems.join("\n")}`);
  return { registry, changes, warnings, pending, idempotent: false };
}

function args(argv) {
  const get = (name) => { const i = argv.indexOf(name); return i === -1 ? "" : argv[i + 1] || ""; };
  return { input: get("--input") || "character-registry.json", output: get("--output"), inPlace: argv.includes("--in-place"), to: get("--to") || "2", help: argv.includes("--help") || argv.includes("-h") };
}

function usage() {
  return "Usage: node scripts/migrate-character-registry.mjs --input old.json [--output new.json | --in-place] [--to 2]";
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const options = args(process.argv.slice(2));
  if (options.help) { console.log(usage()); process.exit(0); }
  if (options.to !== "2") { console.error(`${usage()}\nonly --to 2 is supported`); process.exit(2); }
  try {
    const inputPath = path.resolve(options.input);
    const source = JSON.parse(fs.readFileSync(inputPath, "utf8"));
    const result = migrateRegistry(source);
    const destination = options.inPlace ? inputPath : options.output ? path.resolve(options.output) : "";
    if (destination) {
      if (destination === inputPath && !options.inPlace) throw new Error("refusing to overwrite the input; use --in-place explicitly");
      const temp = `${destination}.tmp-${process.pid}`;
      fs.writeFileSync(temp, `${JSON.stringify(result.registry, null, 2)}\n`);
      fs.renameSync(temp, destination);
      console.log(`wrote ${destination}`);
    } else {
      console.log("dry run: no file written (use --output or --in-place)");
    }
    console.log(JSON.stringify({ from: source.registry_version, to: 2, entries: Object.keys(result.registry.characters || {}).length, changes: result.changes.length, warnings: result.warnings, pending: result.pending, idempotent: result.idempotent }, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
