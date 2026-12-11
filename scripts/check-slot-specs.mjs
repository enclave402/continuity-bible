#!/usr/bin/env node
// What this is: Checks the 21 art pack slot rules against the schema.
// Why it exists: Keeps all tools on the same slot names and rules.
// How to use it: Run node scripts/check-slot-specs.mjs.
// Next step: Fix any bad slot field and run it again.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_DIRS = [path.resolve(HERE), path.resolve(HERE, "..", "schemas"), path.resolve(HERE, "..", "..", "schemas")];
function resolveSchema(name) { return SCHEMA_DIRS.map((dir) => path.join(dir, name)).find((file) => fs.existsSync(file)) || path.join(SCHEMA_DIRS[0], name); }


export const DEFAULT_SPECS_PATH = path.join(HERE, "reference-pack-slot-specs.v1.json");
const SYNCED_SCHEMA_PATH = resolveSchema("reference-pack-slot-specs.v1.schema.json");
export const DEFAULT_SCHEMA_PATH = fs.existsSync(SYNCED_SCHEMA_PATH)
  ? SYNCED_SCHEMA_PATH
  : path.resolve(HERE, "../schemas/reference-pack-slot-specs.v1.schema.json");

export const REQUIRED_SLOT_IDS = [
  "turnarounds.base.front",
  "turnarounds.base.three_quarter_front_left",
  "turnarounds.base.side_left",
  "turnarounds.base.three_quarter_back_left",
  "turnarounds.base.back",
  "turnarounds.base.side_right",
  "turnarounds.signature.front",
  "turnarounds.signature.three_quarter_front_left",
  "turnarounds.signature.side_left",
  "turnarounds.signature.three_quarter_back_left",
  "turnarounds.signature.back",
  "turnarounds.signature.side_right",
  "expressions.neutral",
  "expressions.joy",
  "expressions.sadness",
  "expressions.anger",
  "expressions.fear",
  "expressions.surprise",
  "expressions.disgust",
  "hands",
  "lineup",
];

export const OPTIONAL_SLOT_IDS = [
  "turnarounds.base.three_quarter_front_right",
  "turnarounds.base.three_quarter_back_right",
  "turnarounds.signature.three_quarter_front_right",
  "turnarounds.signature.three_quarter_back_right",
];

const ALLOWED_CATEGORIES = new Set([
  "turnarounds.base",
  "turnarounds.signature",
  "expressions",
  "hands",
  "lineup",
]);
const ALLOWED_LAYERS = new Set(["base", "signature"]);
const ASPECT_RATIO_RE = /^[0-9]+:[0-9]+$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function readJsonSafe(filePath, label) {
  if (!fs.existsSync(filePath)) {
    return { error: `${label}: file not found (${filePath})` };
  }
  try {
    return { data: JSON.parse(fs.readFileSync(filePath, "utf8")) };
  } catch (err) {
    return { error: `${label}: invalid JSON (${err.message})` };
  }
}

export function validateSlotSpecs(specsPath = DEFAULT_SPECS_PATH, schemaPath = DEFAULT_SCHEMA_PATH) {
  const errors = [];
  const schemaRead = readJsonSafe(schemaPath, "schema");
  if (schemaRead.error) return { ok: false, errors: [schemaRead.error], requiredCount: 0, totalCount: 0 };
  const specsRead = readJsonSafe(specsPath, "specs");
  if (specsRead.error) return { ok: false, errors: [specsRead.error], requiredCount: 0, totalCount: 0 };

  const schema = schemaRead.data;
  const specs = specsRead.data;

  const allowedIds = new Set(schema?.$defs?.SlotId?.enum || [...REQUIRED_SLOT_IDS, ...OPTIONAL_SLOT_IDS]);
  const requiredFields = schema?.$defs?.SlotSpec?.required || [];
  const allowedSlotProps = new Set(Object.keys(schema?.$defs?.SlotSpec?.properties || {}));
  const allowedTopProps = new Set(Object.keys(schema?.properties || {}));

  if (!specs || typeof specs !== "object" || Array.isArray(specs)) {
    return { ok: false, errors: ["root: specs document must be a JSON object"], requiredCount: 0, totalCount: 0 };
  }
  for (const key of Object.keys(specs)) {
    if (allowedTopProps.size && !allowedTopProps.has(key)) {
      errors.push(`root.${key}: unexpected top-level property`);
    }
  }
  if (specs.schema_version !== "1.0.0") {
    errors.push(`root.schema_version: expected "1.0.0", got ${JSON.stringify(specs.schema_version)}`);
  }
  if (!Array.isArray(specs.slots)) {
    errors.push("root.slots: must be an array");
    return { ok: false, errors, requiredCount: 0, totalCount: 0 };
  }

  const seenIds = new Set();
  const seenAliases = new Set();
  const presentRequired = new Set();

  specs.slots.forEach((slot, idx) => {
    const tag = slot && typeof slot.slot_id === "string" && slot.slot_id ? slot.slot_id : `slots[${idx}]`;
    if (!slot || typeof slot !== "object" || Array.isArray(slot)) {
      errors.push(`${tag}: slot entry must be an object`);
      return;
    }
    for (const field of requiredFields) {
      if (slot[field] === undefined) {
        errors.push(`${tag}.${field}: missing required field`);
      }
    }
    for (const key of Object.keys(slot)) {
      if (allowedSlotProps.size && !allowedSlotProps.has(key)) {
        errors.push(`${tag}.${key}: unexpected property`);
      }
    }
    if (typeof slot.slot_id !== "string" || !allowedIds.has(slot.slot_id)) {
      errors.push(`${tag}.slot_id: "${slot.slot_id}" is not a valid canonical slot_id`);
    } else {
      if (seenIds.has(slot.slot_id)) {
        errors.push(`${tag}.slot_id: duplicate slot_id "${slot.slot_id}"`);
      }
      seenIds.add(slot.slot_id);
      if (REQUIRED_SLOT_IDS.includes(slot.slot_id)) {
        presentRequired.add(slot.slot_id);
        if (slot.required !== true) {
          errors.push(`${tag}.required: canonical required slot must have required === true`);
        }
      } else if (OPTIONAL_SLOT_IDS.includes(slot.slot_id) && slot.required !== false) {
        errors.push(`${tag}.required: optional turnaround slot must have required === false`);
      }
    }
    if (typeof slot.cli_alias !== "string" || !slot.cli_alias.trim()) {
      errors.push(`${tag}.cli_alias: must be a non-empty string`);
    } else {
      if (seenAliases.has(slot.cli_alias)) {
        errors.push(`${tag}.cli_alias: duplicate cli_alias "${slot.cli_alias}"`);
      }
      seenAliases.add(slot.cli_alias);
    }
    if (!ALLOWED_CATEGORIES.has(slot.category)) {
      errors.push(`${tag}.category: invalid category ${JSON.stringify(slot.category)}`);
    }
    if (typeof slot.required !== "boolean") {
      errors.push(`${tag}.required: must be boolean`);
    }
    for (const strField of ["camera_angle", "framing", "pose"]) {
      if (typeof slot[strField] !== "string" || !slot[strField].trim()) {
        errors.push(`${tag}.${strField}: must be a non-empty string`);
      }
    }
    if (!ALLOWED_LAYERS.has(slot.layer)) {
      errors.push(`${tag}.layer: must be "base" or "signature"`);
    }
    if (typeof slot.aspect_ratio !== "string" || !ASPECT_RATIO_RE.test(slot.aspect_ratio)) {
      errors.push(`${tag}.aspect_ratio: must match W:H (got ${JSON.stringify(slot.aspect_ratio)})`);
    }
    for (const pxField of ["min_width_px", "min_height_px"]) {
      if (!Number.isInteger(slot[pxField]) || slot[pxField] < 512) {
        errors.push(`${tag}.${pxField}: must be an integer >= 512 (got ${JSON.stringify(slot[pxField])})`);
      }
    }
    if (typeof slot.background_hex !== "string" || !HEX_RE.test(slot.background_hex)) {
      errors.push(`${tag}.background_hex: must be a 6-digit hex colour (got ${JSON.stringify(slot.background_hex)})`);
    }
    if (slot.allow_text !== false) {
      errors.push(`${tag}.allow_text: must be false on every reference-pack slot`);
    }
    if (typeof slot.seated_override_supported !== "boolean") {
      errors.push(`${tag}.seated_override_supported: must be boolean`);
    }
    for (const arrField of ["required_elements", "forbidden_elements"]) {
      if (!Array.isArray(slot[arrField]) || slot[arrField].length === 0 || slot[arrField].some((x) => typeof x !== "string" || !x.trim())) {
        errors.push(`${tag}.${arrField}: must be a non-empty array of non-empty strings`);
      }
    }
    if (slot.example_character_binding !== undefined && (typeof slot.example_character_binding !== "object" || slot.example_character_binding === null || Array.isArray(slot.example_character_binding))) {
      errors.push(`${tag}.example_character_binding: must be an object when present`);
    }
  });

  for (const reqId of REQUIRED_SLOT_IDS) {
    if (!presentRequired.has(reqId)) {
      errors.push(`${reqId}: missing required canonical slot_id`);
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    requiredCount: presentRequired.size,
    totalCount: specs.slots.length,
  };
}

export function loadSlotSpecs(specsPath = DEFAULT_SPECS_PATH) {
  return JSON.parse(fs.readFileSync(specsPath, "utf8"));
}

export function resolveSlotSpec(slotInput, specsPath = DEFAULT_SPECS_PATH) {
  if (typeof slotInput !== "string" || !slotInput.trim()) return null;
  const query = slotInput.trim();
  const data = loadSlotSpecs(specsPath);
  for (const slot of data.slots || []) {
    if (slot.slot_id === query || slot.cli_alias === query) return slot;
    if (slot.slot_id === `expressions.${query}` || `expressions:${query}` === query) {
      if (slot.slot_id === `expressions.${query}`) return slot;
    }
  }
  return null;
}

export function main(argv = process.argv.slice(2)) {
  let specsPath = DEFAULT_SPECS_PATH;
  let schemaPath = DEFAULT_SCHEMA_PATH;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--specs" && argv[i + 1]) specsPath = path.resolve(argv[++i]);
    else if (argv[i] === "--schema" && argv[i + 1]) schemaPath = path.resolve(argv[++i]);
    else if (argv[i] === "--help" || argv[i] === "-h") {
      console.log("Usage: node scripts/check-slot-specs.mjs [--specs <path>] [--schema <path>]");
      return 0;
    }
  }
  const result = validateSlotSpecs(specsPath, schemaPath);
  if (!result.ok) {
    console.error(`slot-specs: FAIL (${result.errors.length} error(s))`);
    for (const err of result.errors) console.error(`  - ${err}`);
    return 1;
  }
  console.log(`slot-specs: pass (${result.requiredCount} required slot(s), ${result.totalCount} total)`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main());
}
