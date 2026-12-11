// What this is: the character spine tools. They check a character's full reference, list what is still missing, write the prompt for each reference picture, and build the HTML look sheet.
// Why it exists: a character's body, marks, devices, outfits and reference pictures must live in one place (the registry entry's spine) and be checked, not scattered in side files.
// How to use it: check.mjs calls checkSpine for every entry. node scripts/character-sheet.mjs --registry <file> --character <id> --out <file.html> builds the sheet.
// Next step: read docs/3-reference/CHARACTER-SPINE-FIELDS.md, then fill one character's spine.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_DIRS = [path.resolve(HERE), path.resolve(HERE, "..", "schemas"), path.resolve(HERE, "..", "..", "schemas")];
function resolveSchema(name) { return SCHEMA_DIRS.map((dir) => path.join(dir, name)).find((file) => fs.existsSync(file)) || path.join(SCHEMA_DIRS[0], name); }

export const SPINE_CONFIG_PATH = path.join(HERE, "character-spine.config.json");
export const SLOT_SPECS_PATH = path.join(HERE, "reference-pack-slot-specs.v1.json");
const SCHEMA_PATH = resolveSchema("character-registry.v2.schema.json");
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
let cache;
let slotSpecsCache;

/** Canonical typed slot specifications loaded once from reference-pack-slot-specs.v1.json. */
export function slotSpecs() {
  if (slotSpecsCache) return slotSpecsCache;
  slotSpecsCache = fs.existsSync(SLOT_SPECS_PATH) ? readJson(SLOT_SPECS_PATH) : { schema_version: "1.0.0", slots: [] };
  return slotSpecsCache;
}

/** Look up the canonical typed slot spec for a turnaround, expression, or sheet call. */
export function slotSpecFor({ layer = "base", view = "front", expression, sheet } = {}) {
  const slots = slotSpecs().slots || [];
  let targetId;
  if (sheet === "hands" || sheet === "lineup") targetId = sheet;
  else if (expression) targetId = `expressions.${expression}`;
  else targetId = `turnarounds.${layer === "base" ? "base" : "signature"}.${view}`;
  return slots.find((s) => s.slot_id === targetId) || null;
}
/** The allowed words come from the schema ($defs), the labels and the map from the config: each lives once. */
export function spineVocabulary() {
  if (cache) return cache;
  const defs = readJson(SCHEMA_PATH).$defs;
  const config = readJson(SPINE_CONFIG_PATH);
  const spine = defs.character_spine.properties;
  cache = {
    config,
    views: defs.view.enum,
    regions: defs.body_region.enum,
    somatotypes: spine.body.properties.somatotype.enum,
    expressions: Object.keys(spine.reference_pack.properties.expressions.properties),
    requiredViews: config.required_views,
    requiredExpressions: config.required_expressions,
  };
  return cache;
}

export const GARMENT_TOPOLOGY_JOINTS = ["shoulder", "elbow", "wrist", "knee"];
export const GARMENT_TOPOLOGY_VALUES = ["exposed", "covered"];

export function validateGarmentTopology(topology) {
  const errors = [];
  if (!topology || typeof topology !== "object" || Array.isArray(topology)) {
    return ["garment_topology must be an object"];
  }
  for (const joint of GARMENT_TOPOLOGY_JOINTS) {
    if (!(joint in topology)) errors.push(`missing joint: ${joint}`);
    else if (!GARMENT_TOPOLOGY_VALUES.includes(topology[joint])) errors.push(`${joint} must be exposed|covered, got ${JSON.stringify(topology[joint])}`);
  }
  for (const key of Object.keys(topology)) {
    if (!GARMENT_TOPOLOGY_JOINTS.includes(key)) errors.push(`unknown joint: ${key}`);
  }
  return errors;
}

export function garmentTopologyConstraints(topology) {
  const errors = validateGarmentTopology(topology);
  if (errors.length) throw new Error(`INVALID_GARMENT_TOPOLOGY: ${errors.join("; ")}`);
  const keep = [];
  const avoid = [];
  for (const joint of GARMENT_TOPOLOGY_JOINTS) {
    if (topology[joint] === "exposed") {
      keep.push(`${joint}: exposed bare skin crosses the joint; ball joint may show at the ${joint} only`);
    } else {
      keep.push(`${joint}: covered by intact fabric across the joint; no openings, cutouts, slits, or exposed joint balls at the ${joint}`);
      avoid.push(`opening at ${joint}`, `cutout at ${joint}`, `slit at ${joint}`, `exposed joint ball at ${joint}`);
    }
  }
  return { keep, avoid, lines: keep };
}

/** Old entry fields whose one home becomes the spine. */
export const MOVED_INTO_SPINE = { born: "spine.identity.born", ages: "worked out from spine.identity.born", height: "spine.body.height_cm and spine.body.heads_tall", turnaround: "spine.reference_pack.turnarounds" };

const slotFilled = (slot) => slot && slot.status && slot.status !== "todo";

/** Every reference picture slot the spine asks for, with its place, so status and checks walk one list. */
export function referenceSlots(spine) {
  const { requiredViews, requiredExpressions } = spineVocabulary();
  const pack = spine.reference_pack || {};
  const slots = [];
  const layers = ["base", ...(spine.wardrobe || []).map((w) => w.id)];
  for (const layer of layers) for (const view of requiredViews) slots.push({ where: `turnarounds.${layer}.${view}`, layer, view, slot: pack.turnarounds?.[layer]?.[view] });
  for (const [layer, views] of Object.entries(pack.turnarounds || {})) for (const [view, slot] of Object.entries(views)) if (!requiredViews.includes(view)) slots.push({ where: `turnarounds.${layer}.${view}`, layer, view, slot, optional: true });
  for (const e of requiredExpressions) slots.push({ where: `expressions.${e}`, expression: e, slot: pack.expressions?.[e] });
  slots.push({ where: "hands", sheet: "hands", slot: pack.hands });
  slots.push({ where: "lineup", sheet: "lineup", slot: pack.lineup });
  return slots;
}

/** Is the spine complete? missing lists every required slot not yet made and approved. */
export function spineStatus(entry) {
  if (!entry.spine) return { present: false, complete: false, missing: ["spine"], approved: 0, total: 0 };
  const slots = referenceSlots(entry.spine).filter((s) => !s.optional);
  const missing = slots.filter((s) => s.slot?.status !== "approved").map((s) => s.where);
  return { present: true, complete: missing.length === 0, missing, approved: slots.length - missing.length, total: slots.length };
}

/** Failures stop the build; gaps print and do not. Every message says what failed and the one fix. */
export function checkSpine(id, entry, { root, file, policy: registryPolicy } = {}) {
  const failures = [], gaps = [];
  const spine = entry.spine;
  const policy = registryPolicy || {};
  const pending = policy.pending || {};
  const kind = entry.kind ?? entry.identity?.kind;
  const proseOnly = entry.prose_only ?? entry.identity?.prose_only;
  if (pending[id] !== undefined && spine) failures.push(`${file}: ${id} has a spine but is still listed in spine_policy.pending. Fix: remove ${id} from the pending list`);
  if (!spine || typeof spine !== "object") {
    if ((policy.required_for || []).includes(kind) && !proseOnly) {
      if (pending[id] !== undefined) gaps.push(`gap: ${id} has no spine yet (pending: ${pending[id]})`);
      else failures.push(`${file}: ${id} is a ${kind} with no spine (full character reference), and spine_policy requires one. Fix: add a spine (docs/3-reference/CHARACTER-SPINE-FIELDS.md), or list ${id} in spine_policy.pending with the reason`);
    }
    return { failures, gaps };
  }
  const { config, somatotypes } = spineVocabulary();
  const at = `${file}: ${id}.spine`;
  if (spine.body && typeof spine.body === "object" && !Array.isArray(spine.body)) {
    if (spine.body.somatotype !== undefined && !somatotypes.includes(spine.body.somatotype)) {
      failures.push(`${at}.body.somatotype: "${spine.body.somatotype}" must be one of ${somatotypes.join(", ")} (Heath-Carter). Fix: set spine.body.somatotype to one of ${somatotypes.join(", ")}`);
    }
    if (spine.body.somatotype_rating !== undefined) {
      const r = spine.body.somatotype_rating;
      const valid = Array.isArray(r) && r.length === 3 && r.every((n) => typeof n === "number" && Number.isFinite(n) && n > 0);
      if (!valid) failures.push(`${at}.body.somatotype_rating: must be a three-number array [endomorphy, mesomorphy, ectomorphy] with numbers above 0. Fix: write three positive numbers or remove somatotype_rating`);
    }
  }
  if (spine.anatomy !== undefined) {
    if (!spine.anatomy || typeof spine.anatomy !== "object" || Array.isArray(spine.anatomy)) {
      failures.push(`${at}.anatomy: must be an object. Fix: write { "front_bulge": false } or remove anatomy`);
    } else {
      for (const k of Object.keys(spine.anatomy)) {
        if (k !== "front_bulge") failures.push(`${at}.anatomy: unknown field ${k}. Fix: remove ${k}`);
      }
      if (spine.anatomy.front_bulge !== undefined && typeof spine.anatomy.front_bulge !== "boolean") {
        failures.push(`${at}.anatomy.front_bulge: expected boolean (default false), got ${typeof spine.anatomy.front_bulge}. Fix: set front_bulge to true or false`);
      }
    }
  }
  for (const [old, home] of Object.entries(MOVED_INTO_SPINE)) if (entry[old] !== undefined) failures.push(`${file}: ${id}.${old} sits beside a spine. Its one home is ${home}. Fix: move the value there and delete ${id}.${old}`);
  const ids = (list, what) => { const seen = new Set(); for (const x of list || []) { if (x?.id === undefined) continue; if (seen.has(x.id)) failures.push(`${at}.${what}: id ${x.id} is used twice. Fix: give each one its own id`); seen.add(x.id); } return seen; };
  ids(spine.marks, "marks");
  ids(spine.devices, "devices");
  const outfits = ids(spine.wardrobe, "wardrobe");
  if (outfits.has("base")) failures.push(`${at}.wardrobe: an outfit may not be called base; base is the base figure. Fix: rename the outfit`);
  for (const layer of Object.keys(spine.reference_pack?.turnarounds || {})) if (layer !== "base" && !outfits.has(layer)) failures.push(`${at}.reference_pack.turnarounds.${layer}: no outfit has this id. Fix: add it to spine.wardrobe or rename the turnaround to base or an outfit id`);
  const era = spine.identity?.era;
  if (era) {
    const bornStr = String(spine.identity?.born ?? "");
    if (era.to < era.from) failures.push(`${at}.identity.era: to ${era.to} is before from ${era.from}. Fix: swap or correct the years`);
    if (/^\d{4}/.test(bornStr)) {
      const bornYear = Number(bornStr.slice(0, 4));
      if (bornYear > era.to) failures.push(`${at}.identity.era: born in ${bornYear}, after the era ends in ${era.to}. Fix: correct born or the era`);
    }
  }
  const REMOVABLE_ACCESSORY_RE = /\b(worn with|earrings?|necklace|bracelet|watch|ring|hat|glasses|studs?)\b/i;
  const BODY_GARMENT_RE = /\b(top|bottom|dress|sweater|shirt|blouse|tee|t-shirt|camisole|tank|cardigan|hoodie|sweatshirt|trousers|pants|jeans|shorts|skirt|leggings|tights|jumpsuit|romper|suit|bodysuit|scrub|pyjamas|pajamas|gown|tunic|henley)\b/i;
  const hidden = new Set(config.layer_hides[spine.base_figure?.layer] || []);
  for (const m of spine.marks || []) {
    if (m?.region && hidden.has(m.region)) failures.push(`${at}.marks.${m.id}: the base figure's ${spine.base_figure.layer} hides the ${m.region}, so this mark could never be checked. Fix: set base_figure.layer to underwear or swimwear`);
    if (m?.from_age !== undefined && m?.to_age !== undefined && m.to_age < m.from_age) failures.push(`${at}.marks.${m.id}: to_age ${m.to_age} is before from_age ${m.from_age}. Fix: swap or correct them`);
    if (m?.description && REMOVABLE_ACCESSORY_RE.test(m.description)) gaps.push(`gap: ${id}.spine.marks.${m.id ?? "item"}: description mentions removable styling/jewelry ("${m.description}"). Base turnarounds hold only the permanent anatomical mark; move removable accessories to wardrobe[]`);
  }
  const baseLayer = spine.base_figure?.layer;
  if (baseLayer === "swimwear" || baseLayer === "underwear") {
    for (const w of spine.wardrobe || []) {
      const layersText = (w?.layers || []).join(" ");
      if (!BODY_GARMENT_RE.test(layersText)) gaps.push(`gap: ${id}.spine.wardrobe.${w?.id ?? "outfit"}: outfit lacks a body garment layer (top/bottom/dress/sweater/shirt) while base_figure.layer is ${baseLayer}`);
    }
  }
  for (const w of spine.wardrobe || []) {
    if (w?.garment_topology !== undefined) {
      for (const err of validateGarmentTopology(w.garment_topology)) {
        failures.push(`${at}.wardrobe.${w.id ?? "outfit"}.garment_topology: ${err}. Fix: declare shoulder, elbow, wrist, and knee as exposed or covered`);
      }
    }
  }
  if (spine.reference_pack || spine.base_figure) {
    for (const w of spine.wardrobe || []) {
      const palette = Array.isArray(w?.palette_hex) ? w.palette_hex.filter((h) => typeof h === "string" && h.trim()) : [];
      if (!palette.length) gaps.push(`gap: ${id}.spine.wardrobe.${w?.id ?? "outfit"}: outfit has no palette_hex; add dominant garment hex colors so prompt generation stays color-locked`);
    }
  }
  for (const d of spine.devices || []) {
    if (d?.always_present === false && !d.absent_when) failures.push(`${at}.devices.${d.id}: not always present, but absent_when does not say when it is missing. Fix: add absent_when`);
    if (d?.seated && spine.body?.seated_height_cm === undefined) failures.push(`${at}.devices.${d.id}: they sit in it, but body.seated_height_cm is missing, so the lineup cannot be drawn to scale. Fix: add seated_height_cm`);
  }
  for (const s of referenceSlots(spine)) {
    const slot = s.slot;
    if (!slotFilled(slot)) { if (!s.optional) gaps.push(`gap: ${id}.spine.reference_pack.${s.where} is not made yet`); continue; }
    if (!slot.image) { failures.push(`${at}.reference_pack.${s.where}: status ${slot.status} but no image. Fix: add the image path or set status to todo`); continue; }
    const full = path.resolve(root, slot.image);
    if (!fs.existsSync(full)) { failures.push(`${at}.reference_pack.${s.where}: ${slot.image} does not exist. Fix: correct the path or set status to todo`); continue; }
    if (slot.sha256 && crypto.createHash("sha256").update(fs.readFileSync(full)).digest("hex") !== slot.sha256) failures.push(`${at}.reference_pack.${s.where}: ${slot.image} is not the file that was checked (sha256 differs). Fix: check the new file and record its sha256`);
    if (slot.status === "approved") {
      if (!slot.made_by || !slot.checked_by) failures.push(`${at}.reference_pack.${s.where}: approved, but made_by or checked_by is missing. Fix: name both the maker and the judge`);
      else if (slot.made_by === slot.checked_by) failures.push(`${at}.reference_pack.${s.where}: made and checked by ${slot.made_by}. The maker does not grade its own work. Fix: have a different tool check it`);
      if (!slot.sha256) failures.push(`${at}.reference_pack.${s.where}: approved without a sha256, so a swapped file would pass. Fix: record the sha256 of the checked file`);
    }
    if (slot.status === "draft") gaps.push(`gap: ${id}.spine.reference_pack.${s.where} is a draft, not yet checked`);
    if (slot.status === "rejected") gaps.push(`gap: ${id}.spine.reference_pack.${s.where} was rejected; make a new picture from the spine`);
  }
  return { failures, gaps };
}

/** Age in whole years on a date. born may be YYYY, YYYY-MM or YYYY-MM-DD; a partial date gives the youngest age it could be. */
export function ageOn(born, asOf) {
  const [by, bm = 12, bd = 31] = String(born).split("-").map(Number);
  const asOfStr = String(asOf ?? "");
  const isoMatch = asOfStr.match(/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/);
  const yearMatch = isoMatch || asOfStr.match(/\b((?:19|20)\d{2})\b/);
  if (!yearMatch) return NaN;
  const ay = Number(yearMatch[1]);
  const am = isoMatch && isoMatch[2] ? Number(isoMatch[2]) : undefined;
  const ad = isoMatch && isoMatch[3] ? Number(isoMatch[3]) : undefined;
  let age = ay - by;
  if (am !== undefined && (am < bm || (am === bm && (ad || 1) < bd))) age -= 1;
  return age;
}

const identOf = (entry) => (entry?.identity && typeof entry.identity === "object" ? entry.identity : entry) || {};
const storiesOf = (entry) => {
  const primary = entry?.identity?.stories?.story ?? entry?.story;
  const also = entry?.identity?.stories?.also_in ?? entry?.also_in ?? [];
  return [primary, ...also].filter(Boolean);
};
const baseFigureOf = (spine) => {
  const bf = spine?.base_figure && typeof spine.base_figure === "object" ? spine.base_figure : null;
  const seated = (spine?.devices || []).some((d) => d?.seated);
  return {
    layer: bf?.layer || "underwear",
    hex: bf?.hex || "#808080",
    pose: bf?.pose || (seated ? "seated-neutral" : "A-pose"),
    background_hex: bf?.background_hex || "#e6e6e6",
    lines: Array.isArray(bf?.lines) ? bf.lines : [],
    present: Boolean(bf),
  };
};
const listOf = (val) => Array.isArray(val) ? val.filter((x) => typeof x === "string" && x) : (typeof val === "string" && val && val !== "unknown" ? [val] : []);
const firstHex = (list) => {
  for (const s of list) { const m = String(s).match(/#[0-9a-fA-F]{6}\b/); if (m) return m[0]; }
  return null;
};
const where = (m) => {
  if (!m?.region) return "";
  const side = m.side === "center" ? "middle of the" : m.side === "both" ? "both sides," : m.side ? `their ${m.side}` : "";
  return `${side} ${m.region.replace(/-/g, " ")}`.trim();
};
const marksInView = (spine, view) => (spine.marks || []).filter((m) => Array.isArray(m?.views) && m.views.includes(view));
const layerLines = (spine, layer) => {
  if (layer === "base") {
    const bf = baseFigureOf(spine);
    return [`base figure in a plain ${bf.layer.replace(/-/g, " ")} layer, ${bf.hex}`, ...bf.lines];
  }
  return (spine.wardrobe || []).find((w) => w.id === layer)?.layers || [];
};

const presentationOf = (entry, buildText = "") => {
  const s = entry?.spine, b = s?.body || {}, ident = identOf(entry);
  if (typeof b.presentation === "string" && b.presentation.trim()) return b.presentation.trim();
  const kind = ident.kind || "person";
  if (kind !== "person") return null;
  if (/\b(woman|female|feminine|man|male|masculine|non-binary|nonbinary)\b/i.test(buildText)) return null;
  const subj = typeof ident.pronouns === "string" ? ident.pronouns : ident.pronouns?.subject;
  if (subj === "she") return "adult woman";
  if (subj === "he") return "adult man";
  return null;
};
/** Resolve character tokens while the prompt is compiled, never in a downstream render wrapper. */
function resolvePromptTokens(text, registry) {
  const source = String(text);
  if (!source.includes("{{")) return source;
  return source.replace(/\{\{([a-z0-9][a-z0-9-]*)(?::([a-z]+))?\}\}/gi, (whole, id, form) => {
    const raw = registry?.characters?.[id];
    const identity = raw?.identity && typeof raw.identity === "object" ? raw.identity : raw;
    const name = identity?.name;
    if (typeof name !== "string" || !name.trim()) throw new Error(`TOKEN_UNRESOLVED: ${whole} has no registry identity.name for ${id}`);
    if (!form) return name;
    const declared = identity.forms?.[form] ?? raw?.derived?.forms?.[form];
    if (typeof declared === "string" && declared.trim()) return declared;
    if (form === "first") return name.split(/\s+/)[0];
    if (form === "short") return name;
    if (form === "full") return identity.full_name || declared || name;
    if (form === "initial") return name.trim()[0];
    const pronounSlot = { subject: "subject", object: "object", possessive: "possessive", independent: "possessive_pronoun", reflexive: "reflexive" }[form];
    const pronoun = pronounSlot ? identity.pronouns?.[pronounSlot] : undefined;
    if (typeof pronoun === "string" && pronoun.trim() && !pronoun.includes("/")) return pronoun;
    throw new Error(`TOKEN_UNRESOLVED: ${whole} is not declared in the registry forms or pronouns for ${id}`);
  });
}

const cleanPromptTokens = (text, registry) => registry
  ? resolvePromptTokens(text, registry)
  : String(text).replace(/\{\{([a-z0-9-]+)(?::[^}]+)?\}\}/gi, (_, tok) => tok.replace(/-/g, " "));

const isAgeInRange = (item, age) => {
  if (age === null || age === undefined) return item?.from_age === undefined && item?.to_age === undefined;
  const fromOk = item?.from_age === undefined || age >= item.from_age;
  const toOk = item?.to_age === undefined || age <= item.to_age;
  return fromOk && toOk;
};

const escapeRegExp = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function evaluateAbsencePredicate(rule, sceneState, warnings) {
  if (!rule) return false;
  if (Array.isArray(rule)) {
    return rule.some((item) => evaluateAbsencePredicate(item, sceneState, warnings));
  }
  if (typeof rule === "string") {
    const absentWhen = rule.trim().toLowerCase();
    if (!absentWhen) return false;
    if (Array.isArray(warnings)) warnings.push("LEGACY_ABSENT_WHEN_STRING");
    if (!sceneState || typeof sceneState !== "object") return false;
    const haystack = [
      sceneState.situation,
      sceneState.activity,
      sceneState.location,
      sceneState.location_type,
      ...(Array.isArray(sceneState.tags) ? sceneState.tags : []),
      ...(Array.isArray(sceneState.scene_tag) ? sceneState.scene_tag : []),
    ].filter(Boolean).join(" ").toLowerCase();
    if (!haystack) return false;
    const STOP = new Set(["in", "on", "at", "the", "a", "an", "and", "or", "when", "while", "during"]);
    const clauses = absentWhen.split(/\s*(?:\bor\b|,|;)\s*/).filter(Boolean);
    return clauses.some((clause) => {
      const words = clause.split(/[^a-z0-9]+/).filter((w) => w.length >= 2 && !STOP.has(w));
      return words.length > 0 && words.every((w) => new RegExp(`\\b${escapeRegExp(w)}\\b`, "i").test(haystack));
    });
  }
  if (typeof rule !== "object") return false;
  if (Array.isArray(rule.any_of)) {
    return rule.any_of.some((child) => evaluateAbsencePredicate(child, sceneState, warnings));
  }
  if (Array.isArray(rule.all_of)) {
    return rule.all_of.every((child) => evaluateAbsencePredicate(child, sceneState, warnings));
  }
  const { field, op, value } = rule;
  if (!field || !op || value === undefined || value === null) return false;
  const raw = sceneState && typeof sceneState === "object" ? sceneState[field] : undefined;
  const hasValue = Array.isArray(raw)
    ? raw.length > 0
    : raw !== undefined && raw !== null && String(raw).trim() !== "";
  if (!hasValue) {
    if (Array.isArray(warnings)) warnings.push(`MISSING_SCENE_FIELD:${field}`);
    return false;
  }
  const sceneVals = Array.isArray(raw)
    ? raw.map((v) => String(v).trim().toLowerCase()).filter(Boolean)
    : [String(raw).trim().toLowerCase()];
  const targetVals = (Array.isArray(value) ? value : [value])
    .map((v) => String(v).trim().toLowerCase())
    .filter(Boolean);
  if (!targetVals.length) return false;
  if (op === "eq") {
    return sceneVals.some((sv) => sv === targetVals[0]);
  }
  if (op === "in") {
    return sceneVals.some((sv) => targetVals.includes(sv));
  }
  if (op === "contains") {
    return targetVals.some((tv) => sceneVals.some((sv) => sv === tv || sv.includes(tv)));
  }
  return false;
}

/** Deterministic fail-closed device presence check for scene contexts. */
export function isDevicePresent(device, sceneState, options = {}) {
  if (!device || typeof device !== "object") return false;
  if (device.always_present === true) return true;
  const warnings = Array.isArray(options?.warnings) ? options.warnings : null;
  if (sceneState && typeof sceneState === "object") {
    const absentIds = Array.isArray(sceneState.absent_devices) ? sceneState.absent_devices : [];
    if (device.id && absentIds.includes(device.id)) return false;
  }
  const rule = device.absent_when;
  if (!rule || (typeof rule === "string" && !rule.trim()) || (Array.isArray(rule) && rule.length === 0)) {
    return true;
  }
  return !evaluateAbsencePredicate(rule, sceneState, warnings);
}

/** Project a v2 spine to a specific age and optional scene state. */
export function filterSpineForContext(spine, { age = null, sceneState = null, warnings = null } = {}) {
  if (!spine || typeof spine !== "object") return {};
  const byAge = Array.isArray(spine.by_age)
    ? spine.by_age.filter((item) => isAgeInRange(item, age))
    : [];
  const marks = Array.isArray(spine.marks)
    ? spine.marks.filter((m) => isAgeInRange(m, age))
    : [];
  const devices = Array.isArray(spine.devices)
    ? spine.devices.filter((d) => isAgeInRange(d, age) && isDevicePresent(d, sceneState, { warnings }))
    : [];
  return {
    body: spine.body || {},
    base_figure: spine.base_figure || {},
    never: spine.never || [],
    by_age: byAge,
    marks,
    devices,
  };
}

/** The same measurable proportion contract is emitted into every reference prompt. */
function proportionContract(body, { sheet, expression, view, spine } = {}) {
  const headCount = body?.heads_tall;
  if (typeof headCount !== "number" || !Number.isFinite(headCount) || headCount <= 0) {
    if (spine?.reference_pack || spine?.base_figure) {
      throw new Error("NO_PROPORTION_MEASUREMENT: spine.body.heads_tall is required before compiling a reference prompt");
    }
    return null;
  }
  const scope = sheet ? `${sheet} sheet` : expression ? `${expression} expression view` : `${view || "front"} turnaround view`;
  return [
    `PROPORTION CONTRACT (${scope}): head_count=${headCount} equal head units, measured against the approved normative geometry template; do not infer proportions from the blister-pack style reference.`,
    "Landmarks to preserve and measure: crown/top of head; chin/head-unit end; narrow neck base; shoulder line; elbows; wrists; hands; upper chest; navel/waist; crotch/hip center; knee centers; ankles; feet/groundline.",
    "Preserve the character's recorded build, normal head size, proportionate neck, torso, upper arms, forearms, hands, thighs, lower legs and feet; youthful refers to age or face presentation, not thinness; mirrored left/right joint heights and lengths; no oversized head, long arms, warped hands, twisted limbs, or collapsed joints.",
    "For any landmark visible in this view, its position must agree with the approved template's head-unit ruler; if a required visible landmark fails, stop and report the exact failed landmark rather than rerolling silently.",
  ].join("\n");
}

/**
 * The prompt for one reference picture, built only from the spine. Vendor-neutral: plain sentences any image model reads.
 * It never holds a name, so it can be pasted anywhere. Supports both v1 structured body objects and v2 flat arrays/strings.
 */
export function referencePrompt(entry, { layer = "base", view = "front", expression, sheet, registry, asOf, sceneState, warnings } = {}) {
  if (!entry?.spine) return "";
  const s = entry.spine, b = s.body || {};
  const bornStr = String(s.identity?.born ?? "");
  const resolvedAge = asOf && /^\d{4}/.test(bornStr) ? ageOn(bornStr, asOf) : null;
  const { config } = spineVocabulary();
  const bf = baseFigureOf(s);
  const spec = slotSpecFor({ layer, view, expression, sheet });
  const seated = (s.devices || []).some((d) => d?.seated);
  const effectiveLayer = (spec?.layer === "base" || sheet === "lineup" || sheet === "hands") ? "base" : layer;
  const bgHex = bf.present ? bf.background_hex : (spec?.background_hex || bf.background_hex);
  // the face cannot be seen from behind, so its lines would only invite the model to turn the head
  const faceSeen = sheet === "hands" ? false : (sheet === "lineup" || expression || !/back/.test(view));
  const viewLabel = config.view_labels[view] || view;
  const shot = sheet === "lineup"
    ? `Character reference, single-character true-height scale reference (lineup, single character only): full body head to toe, ${seated ? "seated upright in device" : bf.pose}, neutral base layer, feet${seated ? " and wheels" : ""} flat on a single horizontal baseline, eye-level 50mm orthographic camera with no perspective tilt, flat even light, plain ${bgHex} studio background with an unlabelled horizontal measurement grid. Draw no words, letters, numerals, or timestamps.`
    : sheet === "hands"
    ? `Character reference, hand sheet: multiple views of the character's hands (palm open, back of hand, relaxed three-quarter, fist, pinching), matching skin tone, nail finish, and collector-doll wrist ball joints, flat even light, plain ${bgHex} studio background. Draw no words, letters, numerals, or timestamps.`
    : expression
    ? `Character reference, expression sheet: head and shoulders, front view, expression ${expression}, same face as every other view.`
    : `Character reference turnaround, ${viewLabel.toLowerCase()} view, full body head to toe, ${bf.pose}, orthographic camera at mid-height, no perspective tilt, flat even light, plain ${bgHex} background, same scale and baseline as the other views.`;
  const propBlock = proportionContract(b, { sheet, expression, view, spine: s });
  const lines = [shot, ...(propBlock ? [propBlock] : [])];
  const bodyParts = [];
  if (b.height_cm !== undefined) bodyParts.push(`Height ${b.height_cm} cm${seated && b.seated_height_cm ? ` (${b.seated_height_cm} cm seated)` : ""}`);
  if (b.heads_tall !== undefined) bodyParts.push(`${b.heads_tall} heads tall`);
  if (typeof b.somatotype === "string" && b.somatotype) {
    const rating = Array.isArray(b.somatotype_rating) && b.somatotype_rating.length === 3 ? ` (${b.somatotype_rating.join("-")})` : "";
    bodyParts.push(`${b.somatotype} somatotype${rating}`);
  }
  let buildSummary = "";
  if (b.build && typeof b.build === "object" && !Array.isArray(b.build)) {
    const buildLines = listOf(b.build.lines);
    buildSummary = `${b.build.somatotype} build${buildLines.length ? `: ${buildLines.join("; ")}` : ""}`;
    bodyParts.push(buildSummary);
  } else {
    const buildLines = [...listOf(b.build), ...listOf(b.somatotype_directives)];
    if (buildLines.length) {
      buildSummary = `build: ${buildLines.join("; ")}`;
      bodyParts.push(buildSummary);
    }
  }
  const presentation = presentationOf(entry, buildSummary);
  if (presentation) bodyParts.push(presentation);
  if (bodyParts.length) lines.push(`${bodyParts.join(", ")}.`);
  if (b.skin && typeof b.skin === "object" && !Array.isArray(b.skin)) {
    lines.push(`Skin: Monk Skin Tone ${b.skin.monk_scale} of 10, ${b.skin.undertone} undertone, ${b.skin.hex}; ${listOf(b.skin.lines).map((x) => resolvePromptTokens(x, registry)).join("; ")}.`);
  } else {
    const skinLines = listOf(b.skin);
    if (skinLines.length) lines.push(`Skin: ${skinLines.map((x) => resolvePromptTokens(x, registry)).join("; ")}.`);
  }
  if (b.hair && typeof b.hair === "object" && !Array.isArray(b.hair)) {
    lines.push(`Hair: type ${b.hair.type}, ${b.hair.hex}; ${listOf(b.hair.lines).map((x) => resolvePromptTokens(x, registry)).join("; ")}.`);
  } else {
    const hairLines = listOf(b.hair);
    if (hairLines.length) lines.push(`Hair: ${hairLines.map((x) => resolvePromptTokens(x, registry)).join("; ")}.`);
  }
  if (faceSeen) {
    if (b.eyes && typeof b.eyes === "object" && !Array.isArray(b.eyes)) {
      lines.push(`Eyes: ${b.eyes.color} ${b.eyes.hex}; ${listOf(b.eyes.lines).map((x) => resolvePromptTokens(x, registry)).join("; ")}.`);
    } else {
      const eyeLines = listOf(b.eyes);
      if (eyeLines.length) lines.push(`Eyes: ${eyeLines.map((x) => resolvePromptTokens(x, registry)).join("; ")}.`);
    }
    const faceLines = listOf(b.face);
    if (faceLines.length) lines.push(`Face: ${faceLines.map((x) => resolvePromptTokens(x, registry)).join("; ")}.`);
  }
  const wearing = layerLines(s, effectiveLayer).map((x) => cleanPromptTokens(x, registry));
  if (wearing.length) lines.push(`Wearing: ${wearing.join("; ")}.`);
  let topologyAvoid = [];
  if (effectiveLayer !== "base") {
    const outfit = (s.wardrobe || []).find((w) => w.id === layer);
    const palette = Array.isArray(outfit?.palette_hex) ? outfit.palette_hex.filter((h) => typeof h === "string" && h.trim()) : [];
    if (palette.length) lines.push(`Outfit palette: ${palette.join(", ")} (dominant garment colors; keep accents within this palette).`);
    if (outfit?.garment_topology) {
      const topo = garmentTopologyConstraints(outfit.garment_topology);
      lines.push(`Garment topology: ${topo.lines.join("; ")}.`);
      topologyAvoid = topo.avoid;
    }
  }
  const rawMarks = expression
    ? (s.marks || []).filter((m) => m?.region && ["scalp", "forehead", "face", "cheek", "ear", "nose", "lip", "chin", "neck"].includes(m.region))
    : marksInView(s, view);
  const marks = resolvedAge !== null ? rawMarks.filter((m) => isAgeInRange(m, resolvedAge)) : rawMarks;
  if (marks.length) lines.push(`Visible marks: ${marks.map((m) => `${cleanPromptTokens(m.description, registry)}${where(m) ? ` (${where(m)})` : ""}`).join("; ")}.`);
  if (resolvedAge !== null && Array.isArray(s.by_age)) {
    const ageLines = s.by_age.filter((item) => isAgeInRange(item, resolvedAge)).map((item) => cleanPromptTokens(item.line, registry));
    if (ageLines.length) lines.push(`Age-specific (${resolvedAge}): ${ageLines.join("; ")}.`);
  }
  // a reference picture shows every device; absent_when and from_age/to_age are evaluated when sceneState/asOf are provided
  const ageDevices = resolvedAge !== null && Number.isFinite(resolvedAge)
    ? (s.devices || []).filter((d) => isAgeInRange(d, resolvedAge))
    : (s.devices || []);
  const rawDevices = sceneState ? ageDevices.filter((d) => isDevicePresent(d, sceneState, { warnings })) : ageDevices;
  const devices = rawDevices.map((d) => d?.description || d?.name).filter(Boolean).map((x) => cleanPromptTokens(x, registry));
  if (devices.length) lines.push(`Devices, shown exactly: ${devices.join("; ")}.`);
  // front_bulge defaults false and is only emitted when proactively set to true by the owner; never surfaced for default-false records
  if (s.anatomy?.front_bulge === true && !expression && sheet !== "hands" && !/back/.test(view)) {
    lines.push(`Anatomy: natural clothed front crotch contour visible under the fitted base layer or trousers.`);
  }
  lines.push(`Keep the genitals and nipples covered by the clothing layer; nothing explicit.`);
  const avoid = [...(s.never || []).map((x) => cleanPromptTokens(x, registry)), ...topologyAvoid];
  if (spec?.forbidden_elements?.length && !avoid.length) {
    avoid.push(...spec.forbidden_elements.map((x) => x.replace(/_/g, " ")));
  }
  if (avoid.length) lines.push(`AVOID: ${avoid.join("; ")}.`);
  return lines.join("\n");
}

// ---- the HTML look sheet ----
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const tag = (term) => `<span class="term">Also called: ${esc(term)}</span>`;
const swatch = (hex, label) => `<div class="sw"><i style="background:${esc(hex)}"></i><b>${esc(label)}</b><code>${esc(hex)}</code></div>`;

function slotCard(entry, s, relTo, registry) {
  const slot = s.slot || { status: "todo" };
  const prompt = referencePrompt(entry, s.sheet ? { sheet: s.sheet, registry } : s.expression ? { expression: s.expression, registry } : { layer: s.layer || "base", view: s.view || "front", registry });
  const label = s.view ? (spineVocabulary().config.view_labels[s.view] || s.view) : s.expression || s.sheet;
  const img = slot.image ? `<img src="${esc(relTo(slot.image))}" alt="${esc(label)}">` : `<div class="empty">Not made yet</div>`;
  const who = slot.status === "approved" ? `<small>made by ${esc(slot.made_by)}, checked by ${esc(slot.checked_by)}</small>` : "";
  const ask = s.sheet ? "" : `<details><summary>Prompt for this picture</summary><pre>${esc(prompt)}</pre></details>`;
  return `<figure class="slot ${esc(slot.status)}">${img}<figcaption><span>${esc(label)}</span><em class="st">${esc(slot.status)}</em>${who}</figcaption>${ask}</figure>`;
}

function bodyMap(spine) {
  const { config } = spineVocabulary();
  const figure = (cx) => `<g class="fig"><ellipse cx="${cx}" cy="20" rx="13" ry="16"/><rect x="${cx - 5}" y="34" width="10" height="8"/><path d="M${cx - 22} 44 h44 l-4 58 h-36z"/><path d="M${cx - 18} 102 h36 l-2 10 h-32z"/><path d="M${cx - 17} 112 h15 l-2 98 h-10z"/><path d="M${cx + 2} 112 h15 l-3 98 h-10z"/><path d="M${cx - 22} 44 l-14 70 h8 l12 -58z"/><path d="M${cx + 22} 44 l14 70 h-8 l-12 -58z"/></g>`;
  const pins = [];
  (spine.marks || []).forEach((m, i) => {
    if (!m?.region || !Array.isArray(m?.views)) return;
    const p = config.body_map[m.region];
    if (!p) return;
    // a pin goes only on a map whose side the mark's own views show: an inner-forearm tattoo is not seen from behind
    const seenFrom = { front: m.views.some((v) => !v.includes("back")), back: m.views.some((v) => v.includes("back")) };
    for (const map of ["front", "back"]) {
      if ((p.map !== "both" && p.map !== map) || !seenFrom[map]) continue;
      const sides = m.side === "both" ? ["left", "right"] : [m.side || "center"];
      for (const side of sides) {
        // front map: their left is the viewer's right; back map: their left is the viewer's left
        const sign = side === "center" ? 0 : (map === "front") === (side === "left") ? 1 : -1;
        const cx = map === "front" ? 60 : 180;
        pins.push(`<g class="pin"><circle cx="${cx + sign * p.x}" cy="${p.y}" r="5"/><text x="${cx + sign * p.x}" y="${p.y + 3}">${i + 1}</text></g>`);
      }
    }
  });
  return `<svg viewBox="0 0 240 230" class="map" role="img" aria-label="Body map of marks, front and back">${figure(60)}${figure(180)}<text class="cap" x="60" y="228">front</text><text class="cap" x="180" y="228">back</text>${pins.join("")}</svg>`;
}

function proportion(spine) {
  const b = spine.body || {};
  if (!b.heads_tall) return "";
  const H = 200, head = H / b.heads_tall;
  const ticks = Array.from({ length: Math.ceil(b.heads_tall) + 1 }, (_, i) => `<line x1="0" x2="60" y1="${10 + i * head}" y2="${10 + i * head}"/><text x="64" y="${14 + i * head}">${i}</text>`).join("");
  return `<svg viewBox="0 0 90 220" class="prop" role="img" aria-label="${b.heads_tall} heads tall">${ticks}<rect x="20" y="10" width="20" height="${H}" rx="6"/></svg>`;
}

/** The whole sheet as one self-contained HTML page. relTo maps a registry-relative image path to the page's own path. */
export function renderSheet(entry, { id, asOf, relTo = (p) => p, registry } = {}) {
  const ident = identOf(entry);
  const name = ident.name || id || "Character";
  const role = ident.role || "";
  const stories = storiesOf(entry);
  const s = entry.spine, b = s.body || {};
  const bf = baseFigureOf(s);
  const st = spineStatus(entry);
  const { requiredViews, config } = spineVocabulary();
  const slots = referenceSlots(s);
  const born = s.identity?.born ?? "unknown";
  const era = s.identity?.era;
  const hasBornYear = typeof born === "string" && /^\d{4}/.test(born);
  // ages come from the birth date and the era's years, never typed (end of each year, so the age they reach that year)
  const age = !hasBornYear
    ? "unknown"
    : asOf
      ? `${ageOn(born, asOf)} on ${esc(asOf)}`
      : era
        ? `${ageOn(born, `${era.from}-12-31`)} to ${ageOn(born, `${era.to}-12-31`)} across the era`
        : "add identity.era or --as-of";
  const turnLayers = ["base", ...(s.wardrobe || []).map((w) => w.id)];
  const turn = turnLayers.map((layer) => {
    const labelName = layer === "base" ? `Base figure (no costume, ${bf.layer.replace(/-/g, " ")})` : (s.wardrobe.find((w) => w.id === layer)?.name || layer);
    const cards = slots.filter((x) => x.layer === layer).map((x) => slotCard(entry, x, relTo, registry)).join("");
    return `<h3>${esc(labelName)}</h3><div class="grid views">${cards}</div>`;
  }).join("");
  const marks = (s.marks || []).map((m, i) => `<tr><td class="n">${i + 1}</td><td>${esc(m.kind || "mark")}</td><td>${esc(where(m) || "unspecified")}</td><td>${esc(m.description)}${m.size_cm ? ` <small>${esc(m.size_cm)} cm</small>` : ""}${m.from_age !== undefined ? ` <small>from age ${esc(m.from_age)}</small>` : ""}</td><td>${(m.views || []).map((v) => esc(config.view_labels[v] || v)).join(", ")}</td></tr>`).join("");
  const devices = (s.devices || []).map((d) => {
    const kind = (d.kind || "device").replace(/-/g, " ");
    const desc = d.description || d.name || "";
    const note = d.always_present === undefined ? "" : ` <small>${d.always_present ? "in every picture" : `not when ${esc(d.absent_when)}`}</small>`;
    return `<li><b>${esc(kind)}</b>: ${esc(desc)}${note}</li>`;
  }).join("") || "<li>None.</li>";
  const wardrobe = (s.wardrobe || []).map((w) => `<li><b>${esc(w.name)}</b>${w.signature ? " <small>signature look</small>" : ""}<ul>${(w.layers || []).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>${(w.palette_hex || []).map((h) => `<i class="chip" style="background:${esc(h)}" title="${esc(h)}"></i>`).join("")}</li>`).join("") || "<li>None yet.</li>";
  const lines = (list) => `<ul>${list.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`;
  const buildObj = b.build && typeof b.build === "object" && !Array.isArray(b.build) ? b.build : null;
  const buildLines = buildObj ? listOf(buildObj.lines) : [...listOf(b.build), ...listOf(b.somatotype_directives)];
  const skinObj = b.skin && typeof b.skin === "object" && !Array.isArray(b.skin) ? b.skin : null;
  const skinLines = skinObj ? listOf(skinObj.lines) : listOf(b.skin);
  const hairObj = b.hair && typeof b.hair === "object" && !Array.isArray(b.hair) ? b.hair : null;
  const hairLines = hairObj ? listOf(hairObj.lines) : listOf(b.hair);
  const eyesObj = b.eyes && typeof b.eyes === "object" && !Array.isArray(b.eyes) ? b.eyes : null;
  const eyeLines = eyesObj ? listOf(eyesObj.lines) : listOf(b.eyes);
  const faceLines = listOf(b.face);
  const swatches = [];
  if (skinObj?.hex) swatches.push(swatch(skinObj.hex, `Skin, Monk ${skinObj.monk_scale}, ${skinObj.undertone}`));
  else { const h = firstHex(skinLines); if (h) swatches.push(swatch(h, "Skin")); }
  if (hairObj?.hex) swatches.push(swatch(hairObj.hex, `Hair, type ${hairObj.type}`));
  else { const h = firstHex(hairLines); if (h) swatches.push(swatch(h, "Hair")); }
  if (eyesObj?.hex) swatches.push(swatch(eyesObj.hex, `Eyes, ${eyesObj.color}`));
  swatches.push(swatch(bf.hex, "Base layer"));
  swatches.push(swatch(bf.background_hex, "Backdrop"));
  const expr = slots.filter((x) => x.expression).map((x) => slotCard(entry, x, relTo, registry)).join("");
  const extra = slots.filter((x) => x.sheet).map((x) => slotCard(entry, x, relTo, registry)).join("");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(name)}: character look sheet</title>
<!-- What this is: one character's look sheet, built from the spine in the character registry. -->
<!-- Why it exists: so anyone can see the character from every angle, with every mark and device, before drawing a scene. -->
<!-- How to use it: rebuild it with node scripts/character-sheet.mjs; never edit this file by hand. -->
<!-- Next step: make each picture marked "Not made yet" from its prompt, have a different tool check it, and record it in the registry. -->
<style>
:root{--bg:#f7f5f1;--ink:#1d1b18;--soft:#6b655c;--line:#ddd6cb;--card:#fff;--ok:#2f7d4f;--warn:#a86b00;--bad:#b3261e;--accent:#3a5ba0}
@media (prefers-color-scheme:dark){:root{--bg:#161513;--ink:#eeeae3;--soft:#a49d92;--line:#36322c;--card:#201e1b;--accent:#8fa9e0}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1180px;margin:0 auto;padding:32px 24px 64px}
header.top{display:flex;justify-content:space-between;gap:24px;align-items:flex-end;border-bottom:2px solid var(--ink);padding-bottom:16px}
h1{font-size:40px;line-height:1.1;margin:0}h2{font-size:22px;margin:40px 0 4px}h3{font-size:16px;margin:24px 0 8px;color:var(--soft)}
.role{color:var(--soft);margin:4px 0 0}.meter{min-width:220px;text-align:right}.meter b{font-size:28px}.bar{height:8px;background:var(--line);border-radius:4px;overflow:hidden;margin-top:6px}.bar i{display:block;height:100%;background:var(--ok)}
.about{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:20px 0 0;font-size:14px}.about div{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:10px 12px}.about b{display:block;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--soft)}
.term{display:block;font-size:13px;color:var(--soft);font-style:italic;margin-bottom:12px}
.facts{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px}.facts div{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:12px}.facts b{display:block;font-size:12px;color:var(--soft);text-transform:uppercase;letter-spacing:.04em}.facts span{font-size:20px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:24px}.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px}
.sws{display:flex;flex-wrap:wrap;gap:12px}.sw{display:flex;align-items:center;gap:8px;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:6px 10px}.sw i{width:28px;height:28px;border-radius:50%;border:1px solid var(--line)}.sw code{color:var(--soft);font-size:13px}
.chip{display:inline-block;width:18px;height:18px;border-radius:4px;margin:6px 4px 0 0;border:1px solid var(--line)}
.grid{display:grid;gap:12px}.views{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
.slot{margin:0;background:var(--card);border:1px solid var(--line);border-radius:10px;overflow:hidden}.slot img{display:block;width:100%;aspect-ratio:1/2;object-fit:contain;background:#e9e5de}
.empty{aspect-ratio:1/2;display:grid;place-items:center;color:var(--soft);font-size:14px;background:repeating-linear-gradient(45deg,transparent 0 10px,var(--line) 10px 11px);border-bottom:1px dashed var(--line)}
.expr .slot img,.expr .empty{aspect-ratio:1/1}
figcaption{padding:8px 10px;font-size:13px;display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}figcaption span{font-weight:600;flex:1 1 100%}
.st{font-style:normal;font-size:11px;text-transform:uppercase;letter-spacing:.05em;padding:1px 6px;border-radius:4px;background:var(--line)}
.approved .st{background:var(--ok);color:#fff}.draft .st{background:var(--warn);color:#fff}.rejected .st{background:var(--bad);color:#fff}
figcaption small{color:var(--soft)}details{padding:0 10px 10px;font-size:12px}summary{cursor:pointer;color:var(--accent)}pre{white-space:pre-wrap;font-size:11px;background:var(--bg);padding:8px;border-radius:6px;max-height:240px;overflow:auto}
table{width:100%;border-collapse:collapse;font-size:14px}td,th{text-align:left;padding:8px;border-bottom:1px solid var(--line);vertical-align:top}th{font-size:12px;text-transform:uppercase;color:var(--soft)}td.n{font-weight:700;color:var(--accent)}
svg .fig *{fill:var(--line);stroke:var(--soft);stroke-width:.6}svg .pin circle{fill:var(--accent)}svg .pin text{fill:#fff;font-size:7px;text-anchor:middle;font-weight:700}svg .cap{fill:var(--soft);font-size:9px;text-anchor:middle}
svg.map{width:100%;max-width:420px}svg.prop{height:240px}svg.prop line{stroke:var(--soft);stroke-width:.5}svg.prop text{fill:var(--soft);font-size:8px}svg.prop rect{fill:var(--accent);opacity:.25}
ul{margin:4px 0;padding-left:20px}.never li{color:var(--bad)}
@media (max-width:760px){.two,.about{grid-template-columns:1fr}h1{font-size:30px}}
</style></head><body><main>
<header class="top"><div><h1>${esc(name)}</h1><p class="role">${esc(role)}</p></div>
<div class="meter">Reference pictures approved<br><b>${st.approved} of ${st.total}</b><div class="bar"><i style="width:${st.total ? Math.round((100 * st.approved) / st.total) : 0}%"></i></div></div></header>
<section class="about">
<div><b>What this is</b>The look sheet for one character: body, marks, devices, outfits and every angle.</div>
<div><b>Why it exists</b>Every picture of them is drawn and checked from this one page, so they never drift.</div>
<div><b>How to use it</b>Make each empty picture from its prompt. A different tool checks it. Record it in the registry.</div>
<div><b>Next step</b>${st.complete ? "Nothing missing. Draw scenes from this sheet." : `${st.missing.length} picture(s) still to make, starting with ${esc(st.missing[0])}.`}</div>
</section>

<h2>Who they are</h2>${tag("character bible, character breakdown")}
<div class="facts"><div><b>Born</b><span>${esc(born)}</span></div><div><b>Age</b><span>${age}</span></div>${era ? `<div><b>Era</b><span>${esc(era.label)}, ${esc(era.from)} to ${esc(era.to)}</span></div>` : ""}<div><b>Stories</b><span>${esc(stories.join(", "))}</span></div>${s.identity?.birthplace ? `<div><b>Birthplace</b><span>${esc(s.identity.birthplace)}</span></div>` : ""}${b.handedness ? `<div><b>Hand they use</b><span>${esc(b.handedness)}</span></div>` : ""}</div>

<h2>Body numbers</h2>${tag("construction sheet, proportion sheet, anthropometry (ISO 7250-1)")}
<div class="two"><div class="facts">
${b.height_cm !== undefined ? `<div><b>Height</b><span>${esc(b.height_cm)} cm</span></div>` : ""}${b.seated_height_cm ? `<div><b>Seated height</b><span>${esc(b.seated_height_cm)} cm</span></div>` : ""}
${b.heads_tall !== undefined ? `<div><b>Heads tall</b><span>${esc(b.heads_tall)}</span></div>` : ""}${b.weight_kg ? `<div><b>Weight</b><span>${esc(b.weight_kg)} kg</span></div>` : ""}
${b.somatotype ? `<div><b>Somatotype</b><span>${esc(b.somatotype)}${Array.isArray(b.somatotype_rating) && b.somatotype_rating.length === 3 ? ` (${esc(b.somatotype_rating.join("-"))})` : ""}</span></div>` : buildObj?.somatotype ? `<div><b>Build</b><span>${esc(buildObj.somatotype)}</span></div>` : ""}
${Object.entries(b.measurements_cm || {}).map(([k, v]) => `<div><b>${esc(k.replace(/_/g, " "))}</b><span>${esc(v)} cm</span></div>`).join("")}
</div><div class="card" style="display:flex;gap:16px;align-items:center">${proportion(s)}<div>${buildLines.length ? lines(buildLines) : "<p>Not specified.</p>"}</div></div></div>

<h2>Colours</h2>${tag("colour model, colour callouts; skin by the Monk Skin Tone scale")}
<div class="sws">${swatches.join("")}</div>
<div class="two" style="margin-top:16px"><div class="card"><b>Face</b>${faceLines.length ? lines(faceLines) : "<p>Not specified.</p>"}${eyeLines.length ? `<b>Eyes</b>${lines(eyeLines)}` : ""}</div><div class="card"><b>Skin</b>${skinLines.length ? lines(skinLines) : "<p>Not specified.</p>"}<b>Hair</b>${hairLines.length ? lines(hairLines) : "<p>Not specified.</p>"}</div></div>

<h2>Marks on the body</h2>${tag("scars, marks and tattoos (SMT), body map")}
<div class="two"><div class="card">${bodyMap(s)}</div><div class="card"><table><tr><th>#</th><th>Kind</th><th>Where</th><th>Looks like</th><th>Seen in</th></tr>${marks || `<tr><td colspan="5">No marks.</td></tr>`}</table></div></div>

<h2>Devices they use</h2>${tag("assistive devices, mobility aids")}
<div class="card"><ul>${devices}</ul></div>

<h2>Every angle</h2>${tag("turnaround, orthographic views, model sheet")}
<p class="role">Pose: ${esc(bf.pose)}. Each view uses the same scale, baseline and flat light. Left and right are the character's own. Required views: ${requiredViews.length}.</p>
${turn}

<h2>Faces</h2>${tag("expression sheet")}
<div class="grid views expr">${expr}</div>

<h2>Hands and size</h2>${tag("hand sheet, single-character true-height scale reference (neutral base layer, baseline, unlabelled measurement grid)")}
<div class="grid views">${extra}</div>

<h2>Outfits</h2>${tag("costume plot, wardrobe bible")}
<div class="card"><ul>${wardrobe}</ul></div>

<h2>Never draw</h2>${tag("negative prompt, off-model list")}
<div class="card never">${(s.never || []).length ? lines(s.never) : "<p>Nothing listed.</p>"}</div>
</main></body></html>
`;
}
