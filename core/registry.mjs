/**
 * registry.mjs: the core registry, continuity, and validation library behind the spine and gates.
 *
 * What this is: the shared helper module for loading, checking, and carrying character registries.
 * Why it exists: one module holds every registry rule so scripts and gates read the same code.
 * How to use it: import { loadRegistry, validate, checkRegistry, carryContinuity } from "../core/registry.mjs".
 * Next step: run npm test after any change here.
 */
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const IS_PINNED_CONSUMER = path.basename(path.resolve(HERE, "..")) === "continuity-bible"
  && path.basename(path.resolve(HERE, "..", "..")) === "scripts";
// Three layouts: a pinned copy (the helpers sit beside core/), this repo (helpers under scripts/), and core/ itself.
const SCRIPTS_DIR = [HERE, path.resolve(HERE, ".."), path.resolve(HERE, "..", "scripts")].find((dir) => fs.existsSync(path.join(dir, "names.mjs"))) || path.resolve(HERE, "..", "scripts");
/** Find a schema by name. A pinned copy sits beside the engine; in this repo it sits strictly under schemas/. */
export function resolveSchema(name) {
  if (IS_PINNED_CONSUMER) {
    for (const dir of [path.resolve(HERE, "..", "schemas"), path.resolve(HERE, "..")]) {
      const file = path.join(dir, name);
      if (fs.existsSync(file)) return file;
    }
    return path.join(path.resolve(HERE, ".."), name);
  }
  return path.join(path.resolve(HERE, "..", "schemas"), name);
}

const { loadNames, TOKEN, atomicLabels, labelRegExp, parseJson, PRONOUN_SLOTS, normalizeEntry, normalizeCharacters } = await import(pathToFileURL(path.join(SCRIPTS_DIR, "names.mjs")).href);
const { explainSchemaProblem, lightingClash, shotWarnings, withPresets } = await import(pathToFileURL(path.join(SCRIPTS_DIR, "film-terms.mjs")).href);
const { checkSpine } = await import(pathToFileURL(path.join(SCRIPTS_DIR, "character-spine.mjs")).href);

export { parseJson };
export const DEFAULT_REGISTRY_FILE = "character-registry.json";
export const SCHEMA_PATH = resolveSchema("character-registry.v1.schema.json");
export const SCHEMA_V2_PATH = resolveSchema("character-registry.v2.schema.json");
export const SPINE_CONFIG_PATH = path.join(SCRIPTS_DIR, "character-spine.config.json");
export const DEFAULT_FIELDS = ["characters", "props", "speaker", "marginAuthor", "dialogue[].speaker"];
export const DEFAULT_SPLIT = ["&", "+", " and "];
export const DEFAULT_HEADING = "^###\\s+(?:\\d+\\.\\s+)?([^(\\n]+?)\\s*\\(";

function readSpineConfig() {
  return readJson(SPINE_CONFIG_PATH);
}

/** Fail-closed existence check: returns false only for ENOENT/ENOTDIR, throws exitCode 1 on EACCES/EPERM/EBUSY. */
export function pathExistsFailClosed(file, statFn = fs.statSync) {
  try {
    statFn(file);
    return true;
  } catch (err) {
    if (err && (err.code === "ENOENT" || err.code === "ENOTDIR")) return false;
    const wrapped = new Error(`cannot read ${file} (${err.code || err.message}): unreadable or locked files halt the check instead of counting as absent. Fix: check file permissions or close the program locking it`);
    wrapped.exitCode = 1;
    wrapped.cause = err;
    throw wrapped;
  }
}

/** Deterministic RFC 4122 UUIDv5 in pure Node SHA-1, reading default namespace from character-spine.config.json. */
export function uuidV5(name, namespace = readSpineConfig().idempotency?.uuid_v5_namespace) {
  if (typeof namespace !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(namespace)) {
    const err = new Error(`invalid or missing idempotency.uuid_v5_namespace in ${SPINE_CONFIG_PATH}. Fix: set a valid RFC 4122 UUID`);
    err.exitCode = 1;
    throw err;
  }
  const nsBytes = Buffer.from(namespace.replace(/-/g, ""), "hex");
  const hash = crypto.createHash("sha1").update(nsBytes).update(String(name), "utf8").digest();
  hash[6] = (hash[6] & 0x0f) | 0x50;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

/** Deterministic retry ID for a slot or record key. */
export function keyedId(baseKey, index = 0, namespace) {
  return uuidV5(`${baseKey}:${index}`, namespace);
}

/** Classify a raw gate failure by blast radius using rules from character-spine.config.json. */
export function classifyFailure(raw, cfg = readSpineConfig().diagnostics) {
  const text = String(raw || "");
  const m = text.match(/^([^:\s]+?)(?::(\d+))?:\s*(.*)$/);
  const file = m ? m[1] : "";
  const line = m && m[2] ? Number(m[2]) : null;
  const rest = m ? m[3] : text;
  const fixMatch = rest.match(/\bFix:\s*(.+)$/);
  const fix = fixMatch ? fixMatch[1].trim() : cfg.default_fix;
  const matched = (cfg.reach_rules || []).find((r) => new RegExp(r.pattern, "i").test(text));
  const reach = matched ? matched.reach : cfg.default_reach;
  const location = line ? `${file}:${line}` : file || "(unknown file)";
  return { reach, file, line, message: rest, fix, copy_fix: `${location} — ${fix}` };
}

export function readJson(file) {
  const shown = path.relative(process.cwd(), file);
  return parseJson(fs.readFileSync(file, "utf8"), shown && !shown.startsWith("..") ? shown : file);
}

function flag(argv, name) {
  const i = argv.indexOf(name);
  return i === -1 ? "" : argv[i + 1] || "";
}

export function registryPath(argv = process.argv, env = process.env, cwd = process.cwd()) {
  const flagged = flag(argv, "--registry");
  if (flagged) return path.resolve(cwd, flagged);
  if (env.CHARACTER_REGISTRY) return path.resolve(cwd, env.CHARACTER_REGISTRY);
  return path.join(cwd, "character-registry.json");
}

/** The registry at one folder. This is the only place the file name is joined, so callers never name it. */
export function loadRegistryAt(root) {
  return loadRegistry(path.join(root, "character-registry.json"));
}

export function loadRegistry(file) {
  if (!pathExistsFailClosed(file)) {
    // the usual beginner causes: the editor added an ending (.txt, .rtf), or the command was run from the wrong folder
    const dir = path.dirname(file), base = path.basename(file), stem = base.toLowerCase().replace(/\.json$/, "");
    const near = fs.existsSync(dir) ? [...new Set([...nearbyFiles(file), ...fs.readdirSync(dir).filter((n) => n !== base && n.toLowerCase().startsWith(stem))])] : [];
    const hint = near.length
      ? ` There is ${near.map((n) => `"${n}"`).join(" and ")} here: rename it to ${base}; your editor added an ending.`
      : ` If you saved it with another ending (.txt, .rtf), rename it to ${base}. If you are in the wrong folder, cd into your story folder first.`;
    const error = new Error(`registry missing: ${file}.${hint} Fix: create ${base} there (see the README), or pass --registry <path>`);
    error.exitCode = 1;
    throw error;
  }
  let real = file;
  try { real = path.join(path.dirname(file), path.basename(fs.realpathSync.native(file))); } catch {}
  const registry = readJson(real);
  registry._file = real;
  registry._root = path.dirname(real);
  if (path.basename(real) !== path.basename(file)) registry._caseNote = `note: the registry file is named ${path.basename(real)}. Rename it to ${path.basename(file)}: other computers count capital letters and will not find it`;
  return registry;
}

// ---- a small JSON Schema validator: the subset the registry schema uses, so nothing has to be installed ----
export function validate(schema, value, at = "$", root = schema) {
  const problems = [];
  if (schema.$ref) {
    // a local definition ("#/$defs/term"), so a schema can name one shape once and use it in several places
    const target = String(schema.$ref).replace(/^#\//, "").split("/").reduce((n, k) => n?.[k], root);
    if (!target) return [`${at}: the schema points at ${schema.$ref}, which it does not define`];
    return validate(target, value, at, root);
  }
  if (schema.anyOf) {
    // one of several shapes (a wardrobe is one line of text or an object of layers); the description says which
    if (!schema.anyOf.some((s) => !validate(s, value, at, root).length)) problems.push(`${at}: ${schema.description ? schema.description.split(". ")[0] : `fits none of the ${schema.anyOf.length} allowed shapes`}`);
    return problems;
  }
  const type = schema.type;
  const kind = Array.isArray(value) ? "array" : value === null ? "null" : typeof value;
  if (type && !(Array.isArray(type) ? type.includes(kind) : type === "integer" ? Number.isInteger(value) : kind === type)) {
    problems.push(`${at}: expected ${type}, got ${kind}`);
    return problems;
  }
  if (schema.const !== undefined && value !== schema.const) problems.push(`${at}: must be ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.includes(value)) problems.push(`${at}: must be one of ${schema.enum.join(", ")}`);
  if (schema.minimum !== undefined && value < schema.minimum) problems.push(`${at}: below ${schema.minimum}`);
  if (schema.exclusiveMinimum !== undefined && kind === "number" && value <= schema.exclusiveMinimum) problems.push(`${at}: must be above ${schema.exclusiveMinimum}`);
  if (schema.maximum !== undefined && kind === "number" && value > schema.maximum) problems.push(`${at}: above ${schema.maximum}`);
  if (schema.exclusiveMaximum !== undefined && kind === "number" && value >= schema.exclusiveMaximum) problems.push(`${at}: must be below ${schema.exclusiveMaximum}`);
  if (typeof schema.pattern === "string" && kind === "string" && !new RegExp(schema.pattern).test(value)) problems.push(`${at}: "${value}" does not match the expected form${schema.description ? ` (${schema.description.split(". ")[0]})` : ""}`);
  if (schema.minLength !== undefined && String(value).length < schema.minLength) problems.push(`${at}: empty`);
  if (kind === "object") {
    if (schema.minProperties !== undefined && Object.keys(value).length < schema.minProperties) problems.push(`${at}: needs at least ${schema.minProperties} field(s)`);
    for (const key of schema.required || []) if (!(key in value)) problems.push(`${at}: missing ${key}`);
    for (const [key, child] of Object.entries(value)) {
      const prop = schema.properties?.[key];
      const patterned = Object.entries(schema.patternProperties || {}).find(([re]) => new RegExp(re).test(key));
      if (prop) problems.push(...validate(prop, child, `${at}.${key}`, root));
      else if (patterned) problems.push(...validate(patterned[1], child, `${at}.${key}`, root));
      else if (schema.additionalProperties && typeof schema.additionalProperties === "object") problems.push(...validate(schema.additionalProperties, child, `${at}.${key}`, root));
      else if (schema.additionalProperties === false) {
        problems.push(`${at}: unknown field ${key}${schema.patternProperties ? " (ids are lower-case, digits and hyphens)" : ""}`);
      }
    }
  }
  if (kind === "array") {
    if (schema.minItems !== undefined && value.length < schema.minItems) problems.push(`${at}: needs ${schema.minItems} item(s)`);
    if (schema.maxItems !== undefined && value.length > schema.maxItems) problems.push(`${at}: holds ${value.length} items, at most ${schema.maxItems}`);
    if (schema.uniqueItems && new Set(value.map((v) => JSON.stringify(v))).size !== value.length) problems.push(`${at}: repeated item`);
    if (schema.items) value.forEach((item, i) => problems.push(...validate(schema.items, item, `${at}[${i}]`, root)));
  }
  return problems;
}

// ---- label handling ----
export function cleanLabel(raw) {
  return String(raw ?? "").replace(/^[\s—–-]+/, "").trim();
}

function stripQualifier(label) {
  return label.replace(/\s*\([^()]*\)\s*$/, "").trim();
}

function splitter(extra = []) {
  const seps = [...new Set([...DEFAULT_SPLIT, ...extra])].map((s) => s.trim() === "and" ? "\\band\\b" : s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`\\s*(?:${seps.join("|")})\\s*`);
}

export function buildIndex(registry) {
  const index = new Map(); // lower label -> { id, label }
  const failures = [];
  const retired = []; // { id, form }
  const put = (label, id, what) => {
    const key = label.toLowerCase();
    const have = index.get(key);
    if (have && have.id !== id) {
      failures.push(`${registry._file}: "${label}" is the ${what} of ${id} and already a label of ${have.id}. Fix: one name is one person; rename one of them`);
      return;
    }
    if (have && have.id === id && have.label !== label) failures.push(`${registry._file}: ${id} lists "${label}" twice with different case`);
    index.set(key, { id, label });
  };
  for (const [id, rawEntry] of Object.entries(registry.characters || {})) {
    const entry = normalizeEntry(rawEntry);
    put(entry.name, id, "name");
    for (const alias of entry.aliases || []) {
      if (alias.toLowerCase() === entry.name.toLowerCase()) failures.push(`${registry._file}: ${id} lists its own name "${alias}" as an alias. Fix: remove it from aliases`);
      else put(alias, id, "alias");
    }
    for (const form of entry.retired || []) retired.push({ id, form });
  }
  for (const { id, form } of retired) {
    const live = index.get(form.toLowerCase());
    if (live) failures.push(`${registry._file}: ${id} retires "${form}" but it is a live label of ${live.id}. Fix: a retired form belongs to nobody; remove one of them`);
  }
  return { index, failures, retired };
}

/** Resolve one raw label to entry ids. Exact match, then without a trailing qualifier, then split into parts. */
export function resolve(index, raw, extraSplit = []) {
  const label = cleanLabel(raw);
  if (!label) return { ids: [], unresolved: [] };
  const exact = (s) => index.get(s.toLowerCase())?.id;
  const whole = exact(label) || exact(stripQualifier(label));
  if (whole) return { ids: [whole], unresolved: [] };
  const parts = stripQualifier(label).split(splitter(extraSplit)).map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return { ids: [], unresolved: [label] };
  const ids = [];
  const unresolved = [];
  for (const part of parts) {
    const id = exact(part) || exact(stripQualifier(part));
    if (id) ids.push(id);
    else unresolved.push(part);
  }
  return { ids, unresolved: unresolved.length ? [label] : [] };
}

// ---- surfaces ----
function fromRoot(root, rel) {
  return path.isAbsolute(rel) ? rel : path.join(root, rel);
}

export function surfacesOf(registry) {
  const surfaces = [];
  const declared = registry.surfaces || [];
  const manifestRel = registry.visual_continuity ?? (fs.existsSync(path.join(registry._root, "visual-continuity.json")) ? "visual-continuity.json" : "");
  if (manifestRel) {
    const manifestFile = fromRoot(registry._root, manifestRel);
    if (!fs.existsSync(manifestFile)) {
      surfaces.push({ error: `${registry._file}: visual_continuity points at ${manifestRel}, which does not exist` });
    } else {
      const manifest = readJson(manifestFile);
      const base = path.dirname(manifestFile);
      for (const [storyId, entry] of Object.entries(manifest.stories || {})) {
        const rel = typeof entry === "string" ? entry : entry?.file;
        if (!rel) continue;
        const storyFile = fromRoot(base, rel);
        if (!fs.existsSync(storyFile)) continue;
        const story = readJson(storyFile);
        if (story.status === "draft") continue;
        if (registry.skip_stories && Object.hasOwn(registry.skip_stories, storyId)) continue;
        const filter = story.scene_filter || (typeof entry === "object" ? entry.scene_filter : undefined);
        const override = declared.find((s) => s.type === "scenes" && s.story === storyId && s.file === story.scenes_file);
        if (story.scenes_file && !override) {
          surfaces.push({ type: "scenes", story: storyId, file: story.scenes_file, filter, fields: DEFAULT_FIELDS, prose: true, derived: true });
        }
        if (story.continuity_file) surfaces.push({ type: "continuity", story: storyId, file: story.continuity_file, derived: true });
      }
    }
  }
  for (const s of declared) {
    surfaces.push({
      ...s,
      fields: s.fields || DEFAULT_FIELDS,
      prose: s.prose !== false,
      pattern: s.pattern || DEFAULT_HEADING,
    });
  }
  return surfaces;
}

/** Walk a dot path with * (every key) and [] (every item). Returns [{ value, where }]. */
export function walk(value, pathSpec, where = "") {
  const steps = pathSpec.split(".").flatMap((step) => {
    const out = [];
    let s = step;
    while (s.endsWith("[]")) { s = s.slice(0, -2); out.unshift("[]"); }
    return s ? [s, ...out] : out;
  });
  let current = [{ value, where }];
  for (const step of steps) {
    const next = [];
    for (const { value: v, where: w } of current) {
      if (v === null || v === undefined) continue;
      if (step === "[]") {
        if (Array.isArray(v)) v.forEach((item, i) => next.push({ value: item, where: `${w}[${i}]` }));
      } else if (step === "*") {
        if (v && typeof v === "object") for (const [k, item] of Object.entries(v)) next.push({ value: item, where: w ? `${w}.${k}` : k });
      } else if (v && typeof v === "object" && step in v) {
        next.push({ value: v[step], where: w ? `${w}.${step}` : step });
      }
    }
    current = next;
  }
  return current;
}

export function scenesIn(surface, json) {
  const rootKey = surface.root || "scenes";
  const all = json[rootKey] ?? json;
  let entries = Array.isArray(all) ? all.map((scene, i) => [scene?.slug || String(i), scene]) : Object.entries(all);
  if (surface.filter) entries = entries.filter(([, scene]) => scene?.[surface.filter.field] === surface.filter.equals);
  return entries;
}

function labelsOfScene(surface, scene) {
  const out = [];
  for (const field of surface.fields) {
    for (const { value, where } of walk(scene, field)) {
      if (Array.isArray(value)) value.forEach((item, i) => out.push({ label: typeof item === "string" ? item : item?.name, where: `${where}[${i}]` }));
      else if (typeof value === "string") out.push({ label: value, where });
      else if (value && typeof value === "object" && typeof value.name === "string") out.push({ label: value.name, where });
    }
  }
  return out.filter((item) => typeof item.label === "string" && item.label.trim());
}

function strings(value, out = []) {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => strings(v, out));
  return out;
}

function headingLabels(surface, text) {
  let lines = text.split("\n");
  if (surface.within) {
    const start = lines.findIndex((line) => line.trim() === surface.within.trim());
    if (start === -1) return { error: `${surface.file}: heading "${surface.within}" not found` };
    const level = surface.within.match(/^#+/)?.[0] || "#";
    const end = lines.findIndex((line, i) => i > start && new RegExp(`^${level}\\s`).test(line));
    lines = lines.slice(start + 1, end === -1 ? undefined : end);
  }
  const re = new RegExp(surface.pattern);
  const out = [];
  lines.forEach((line, i) => {
    const m = line.match(re);
    if (m && m[1] && !(surface.ignore || []).includes(m[1].trim())) out.push({ label: m[1], where: `line ${i + 1}` });
  });
  return { labels: out };
}

function allowed(rawEntry, storyId) {
  const entry = normalizeEntry(rawEntry);
  if (!entry) return false;
  if (entry.story === storyId) return true;
  const also = entry.also_in || [];
  return also.includes("*") || also.includes(storyId);
}

function liveAt(text, at, liveLabels) {
  const rest = text.slice(at);
  return liveLabels.some((label) => rest.startsWith(label) && !/[A-Za-z]/.test(rest[label.length] || ""));
}

function fixForUnknown(label, surface) {
  return `Fix: add "${label}" to aliases of the entry it means in character-registry.json, add a new entry for a new character, or rename it (story ${surface.story})`;
}

// ---- text rules ----
const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordRe = (t, flags = "") => new RegExp(`(^|[^A-Za-z])${escapeRe(t)}(?![A-Za-z])`, flags);

/** The entries that count as people or companions in prose: not groups, not voices, not generic labels (The therapist). */
function hunted(characters) {
  return Object.entries(characters).filter(([, e]) => (e.kind === "person" || e.kind === "companion") && !e.generic);
}

function labelsOf(entry) {
  return [entry.name, ...(entry.aliases || [])].filter((l) => typeof l === "string" && l.replace(/[^A-Za-z]/g, "").length >= 3);
}

/** Problems in one story's text: a retired name; a species no companion of the story has; a name nobody allowed in the story;
 *  a companion called by another species. Each returns one line without a file prefix. */
export function storyTextProblems(registry, text, storyId, liveLabelsSorted) {
  const characters = normalizeCharacters(registry.characters || {});
  const out = [];
  const liveLabels = liveLabelsSorted || Object.values(characters).flatMap((e) => [e.name, ...(e.aliases || [])]).sort((a, b) => b.length - a.length);
  for (const [id, entry] of Object.entries(characters)) for (const form of entry.retired || []) {
    const re = wordRe(form, "g");
    let m;
    while ((m = re.exec(text))) {
      const at = m.index + m[1].length;
      if (!liveAt(text, at, liveLabels)) { out.push(`text contains the retired name "${form}" (${id}). Fix: use ${entry.name}`); break; }
    }
  }
  if (storyId) {
    const allowedSpecies = new Set(Object.values(characters).filter((e) => e.kind === "companion" && e.species && allowed(e, storyId)).map((e) => e.species));
    for (const [species, words] of Object.entries(registry.species || {})) {
      if (allowedSpecies.has(species)) continue;
      const hit = words.find((w) => wordRe(w, "i").test(text));
      if (hit) out.push(`names a ${hit}, but ${storyId} has no ${species} companion. Fix: register the companion in character-registry.json (species ${species}) or take the ${hit} out`);
    }
    for (const [id, entry] of hunted(characters)) {
      if (allowed(entry, storyId)) continue;
      const hit = labelsOf(entry).find((l) => wordRe(l).test(text));
      if (hit) out.push(`names ${hit} (${id}, ${entry.story}), who is not allowed in ${storyId}. Fix: add "${storyId}" to ${id}.also_in (a declared crossover) or rename`);
    }
  }
  out.push(...companionSpeciesProblems(registry, text));
  return out;
}

/** A companion named with another species' word ("<name> the <other species>", "<other species> <name>"). Needs no story. */
function companionSpeciesProblems(registry, text) {
  const out = [];
  const species = registry.species || {};
  for (const [id, rawEntry] of Object.entries(registry.characters || {})) {
    const entry = normalizeEntry(rawEntry);
    if (entry.kind !== "companion" || !entry.species) continue;
    const names = [...new Set([entry.name, entry.name.split(/\s+/)[0]].filter((n) => n.replace(/[^A-Za-z]/g, "").length >= 3))];
    for (const [other, words] of Object.entries(species)) {
      if (other === entry.species) continue;
      for (const w of words) for (const n of names) {
        if (new RegExp(`(^|[^A-Za-z])${escapeRe(n)} the ${escapeRe(w)}(?![A-Za-z])`, "i").test(text) || new RegExp(`(^|[^A-Za-z])${escapeRe(w)} ${escapeRe(n)}(?![A-Za-z])`, "i").test(text)) {
          out.push(`calls ${entry.name} a ${w}; ${id} is a ${entry.species}. Fix: use ${entry.name}'s own species or the right companion`);
          break;
        }
      }
    }
  }
  return out;
}

/** One line of a file that is not story-scoped: a retired name is allowed only beside a live name of the same entry (a history note). */
function repoLineProblems(registry, line) {
  const out = [];
  for (const [id, rawEntry] of Object.entries(registry.characters || {})) {
    const entry = normalizeEntry(rawEntry);
    for (const form of entry.retired || []) {
      if (!wordRe(form).test(line)) continue;
      const beside = [entry.name, ...(entry.aliases || [])].some((l) => wordRe(l).test(line));
      if (!beside) out.push(`retired name "${form}" (${id}) with no ${entry.name} beside it. Fix: use ${entry.name}; a history note names both; dated history goes under records in ${path.basename(registry._file)}`);
    }
  }
  out.push(...companionSpeciesProblems(registry, line));
  return out;
}

/** A gitignore-style glob: ** crosses directories, * and ? stay inside one; a bare path matches that file, or everything under it. */
export function globToRegExp(glob) {
  const g = glob.replace(/^\.\//, "").replace(/\/$/, "");
  if (!g.includes("*") && !g.includes("?")) return new RegExp(`^${escapeRe(g)}(/.*)?$`);
  const re = escapeRe(g).replace(/\\\*\\\*\//g, "(?:.*/)?").replace(/\\\*\\\*/g, ".*").replace(/\\\*/g, "[^/]*").replace(/\\\?/g, "[^/]");
  return new RegExp(`^${re}$`);
}

const BINARY_EXT = new Set(["png", "jpg", "jpeg", "webp", "gif", "svg", "ico", "woff", "woff2", "ttf", "otf", "pdf", "zip", "gz", "mp4", "mov", "wav", "mp3", "lock", "bin", "psd", "ai", "sketch", "fig", "heic", "avif"]);

/** Tracked text files under the registry's root: git's list when the root is a checkout, else a walk that skips .git and node_modules. */
export function textFiles(root) {
  let files = [];
  try {
    // List the checkout that root actually is. A git hook exports GIT_DIR / GIT_INDEX_FILE, which would make a copy of
    // the repo (a test fixture, an export) report the hook's index instead of its own files; strip them and require that
    // root is the top level of the checkout being listed, else walk the directory.
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_(DIR|INDEX_FILE|WORK_TREE|COMMON_DIR|PREFIX)$/.test(k)));
    const opts = { cwd: root, env, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] };
    const top = execFileSync("git", ["rev-parse", "--show-toplevel"], opts).trim();
    if (!top || fs.realpathSync(top) !== fs.realpathSync(root)) throw new Error("root is not the top level of a checkout");
    files = execFileSync("git", ["ls-files", "-z"], opts).split("\0").filter(Boolean);
    if (!files.length) throw new Error("not a checkout");
  } catch {
    const walkDir = (dir) => {
      for (const name of fs.readdirSync(dir)) {
        if (name === ".git" || name === "node_modules") continue;
        const full = path.join(dir, name);
        if (fs.statSync(full).isDirectory()) walkDir(full); else files.push(path.relative(root, full));
      }
    };
    walkDir(root);
  }
  return files.filter((f) => !BINARY_EXT.has(f.split(".").pop().toLowerCase()) && !f.split("/").includes("node_modules"));
}

function looksBinary(buffer) {
  const n = Math.min(buffer.length, 512);
  for (let i = 0; i < n; i++) if (buffer[i] === 0) return true;
  return false;
}

/** Scan every tracked text file outside `records` for retired names and companion species mismatches. */
function scanRepo(registry, surfaceFiles = []) {
  const failures = [];
  const root = registry._root;
  const records = (registry.records || []).map(globToRegExp);
  // the registry, its schema and every declared surface (those get the story-scoped rules instead) are not scanned here
  const self = new Set([path.relative(root, registry._file), path.relative(root, SCHEMA_PATH), path.relative(root, SCHEMA_V2_PATH), ...surfaceFiles.map((f) => path.relative(root, f))]);
  let scanned = 0;
  const watchwords = [];
  for (const rawEntry of Object.values(registry.characters || {})) {
    const entry = normalizeEntry(rawEntry);
    for (const r of entry.retired || []) watchwords.push(r.toLowerCase());
    if (entry.kind === "companion" && entry.species) {
      watchwords.push(entry.name.toLowerCase());
      const first = entry.name.split(/\s+/)[0];
      if (first.length >= 3) watchwords.push(first.toLowerCase());
    }
  }
  for (const rel of textFiles(root)) {
    if (self.has(rel) || records.some((re) => re.test(rel))) continue;
    const full = path.join(root, rel);
    if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) continue;
    const buffer = fs.readFileSync(full);
    if (looksBinary(buffer)) continue;
    scanned += 1;
    const str = buffer.toString("utf8");
    if (watchwords.length && !watchwords.some((w) => str.toLowerCase().includes(w))) continue;
    const lines = str.split("\n");
    lines.forEach((line, i) => { for (const p of repoLineProblems(registry, line)) failures.push(`${rel}:${i + 1}: ${p}`); });
  }
  return { failures, scanned };
}

/** Strings of a value, skipping keys that start with _ (notes, sources, reasons) and any listed skip key. */
/**
 * Token sources: a scene file, a card,
 * a prose data file and every file the registry lists under `token_sources` write no character's name. They hold
 * {{id}} / {{id:form}} tokens and a builder renders the names (names.mjs). A written-out registry label in one of them
 * fails, with the token to write. Keys starting with _, $schema, a card's scene_name (the label it defines) and a
 * source's declared skip_keys are exempt. Built output and dated records are not token sources.
 */
/** The edit distance between two short strings, to suggest the id a typo was meant to be. */
export function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
const BUILT_IN_FORMS = ["first", "short", "full", "initial"];
/** The ids a mistyped id was most likely meant to be: the same id in another case, ids it starts, then near spellings. */
export function closestIds(typed, idsIn) {
  const ids = idsIn.filter((k) => /^[a-z0-9][a-z0-9-]*$/.test(k));
  const t = String(typed).trim().toLowerCase().replace(/\s+/g, "-");
  const exact = ids.filter((k) => k.toLowerCase() === t);
  if (exact.length) return exact;
  const starts = ids.filter((k) => k.startsWith(t) || t.startsWith(k));
  if (starts.length) return starts.slice(0, 2);
  return ids.map((k) => [editDistance(t, k), k]).sort((a, b) => a[0] - b[0]).filter(([d]) => d <= Math.max(2, Math.floor(t.length / 3))).slice(0, 2).map(([, k]) => k);
}
/** Files next to `file` that are probably it under another name: an ending an editor added (.txt, .rtf), or other capital letters. */
/** Files next to `file` that are it with an ending the person left off (scene-01 for scene-01.md). */
export function withEnding(file) {
  const dir = path.dirname(path.resolve(file)), base = path.basename(file).toLowerCase();
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((n) => n.toLowerCase().startsWith(base + ".") && !/\.(txt|rtf)$/i.test(n.slice(base.length)));
}
export function nearbyFiles(file) {
  const dir = path.dirname(path.resolve(file)), base = path.basename(file).toLowerCase();
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((n) => n !== path.basename(file) && (n.toLowerCase() === base || n.toLowerCase().replace(/(\.(txt|rtf))+$/, "") === base));
}
const WHOLE_TOKEN = /^[a-z0-9][a-z0-9-]*(?::[a-z]+)?$/;
const PLACEHOLDER = /\{\{([^{}\n]*)\}\}/g;

/**
 * What the gate needs to judge token sources: the labels that may not be typed, the ids and card keys a token may name, and
 * every declared token source (abs path -> { rel, skip, explicit, other }). explicit: listed under token_sources (a page, a
 * scene draft, a prompt sheet), so every {{...}} in it must be a token of this registry unless the entry says
 * other_placeholders: true (the file also feeds another template tool). Surfaces (scene files, cards, prose data) are token
 * sources too; their tokens are already resolved by the surface checks, so only typed names are checked here.
 */
function tokenSourceContext(registry, surfaces, root) {
  const failures = [];
  const characters = normalizeCharacters(registry.characters || {});
  const cards = surfaces.filter((s) => s.type === "continuity" && !s.error).map((s) => fromRoot(root, s.file)).filter((f) => pathExistsFailClosed(f)).map((f) => readJson(f)).filter(Boolean);
  const { list } = atomicLabels(characters, cards);
  const cardKeys = new Set(cards.flatMap((c) => Object.keys(c?.characters || {})));
  const sources = new Map();
  const declare = (rel, skip = [], explicit = false, other = false) => { const abs = fromRoot(root, rel); if (pathExistsFailClosed(abs) && fs.statSync(abs).isFile()) sources.set(abs, { rel, skip: new Set(skip), explicit: explicit || sources.get(abs)?.explicit || false, other }); };
  for (const s of surfaces) {
    if (s.error) continue;
    if (s.type === "scenes") declare(s.file, s.skip_keys || []);
    if (s.type === "continuity") declare(s.file, ["scene_name", ...(s.skip_keys || [])]);
    if (s.type === "prose") declare(s.file, s.skip_keys || []);
    if (s.type === "continuity-cards" || s.type === "shot-sheet") declare(s.file, s.skip_keys || []);
  }
  const tracked = textFiles(root);
  for (const t of registry.token_sources || []) {
    const re = globToRegExp(t.file);
    const hits = tracked.filter((rel) => re.test(rel));
    if (!hits.length && !pathExistsFailClosed(fromRoot(root, t.file))) {
      const ci = new RegExp(re.source, re.flags.includes("i") ? re.flags : re.flags + "i");
      const almost = tracked.filter((rel) => ci.test(rel) || re.test(rel.replace(/(\.(txt|rtf))+$/i, "")) || ci.test(rel.replace(/(\.(txt|rtf))+$/i, "")));
      const near = almost.length ? ` There is ${almost.slice(0, 3).map((n) => `"${n}"`).join(", ")} here: rename it so it matches exactly (an editor may have added .txt, or a capital letter crept in).` : "";
      failures.push(`${registry._file}: token_sources "${t.file}" matches no tracked file.${near} File names must match exactly, capital letters included (scene-01.md, not Scene-01.md), and in a git checkout the file must be added to git. Fix: rename the file, or correct the path in ${path.basename(registry._file)}`);
    }
    for (const rel of hits.length ? hits : [t.file]) declare(rel, t.skip_keys || [], true, t.other_placeholders === true);
  }
  return { failures, characters, list, cardKeys, sources };
}

/** The problems in one string of a token source: typed names always; in an explicit token source, also unknown ids, unknown
 *  forms and things that look like a token but are not one (they would reach a chatbot as written). */
function tokenProblemsIn(text, where, ctx, { explicit = false, other = false } = {}) {
  const out = [];
  const str = String(text);
  const bare = str.replace(TOKEN, " ");
  for (const [label, token] of ctx.list) {
    if (labelRegExp(label, "").test(bare)) out.push(`${where}: names "${label}" in a token source. Fix: write ${token}`);
    else if (label.replace(/[^A-Za-z]/g, "").length >= 3 && label !== label.toUpperCase() && labelRegExp(label.toUpperCase(), "").test(bare)) out.push(`${where}: names "${label.toUpperCase()}" in a token source. Fix: write ${token}; the name is printed the way the registry spells it`);
  }
  if (!explicit || other) return out;
  const ids = Object.keys(ctx.characters).filter((k) => /^[a-z0-9][a-z0-9-]*$/.test(k));
  const closest = (id) => closestIds(id, ids);
  const known = (inner) => { const id = inner.trim().toLowerCase().replace(/\s*:\s*/g, ":").replace(/\s+/g, "-").split(":")[0]; return Boolean(ctx.characters[id] || ctx.cardKeys.has(id)); };
  const tidy = (inner) => inner.trim().toLowerCase().replace(/\s*:\s*/g, ":").replace(/\s+/g, "-");
  // braces that are almost a token: three in a row, one missing, or single braces around a character's id
  if (/\{{3,}|\}{3,}/.test(str)) out.push(`${where}: has three braces in a row, as in {{${ids[0] || "id"}}}}. Fix: a token has exactly two braces on each side`);
  const rest = str.replace(PLACEHOLDER, (m) => " ".repeat(m.length));
  if (!/\{{3,}|\}{3,}/.test(str) && /\{\{|\}\}/.test(rest)) out.push(`${where}: has a {{ without a matching }}, or the other way round. Fix: a token has two braces on each side, like {{${ids[0] || "id"}}}`);
  for (const m of rest.matchAll(/(?<!\{)\{([^{}\n]+)\}(?!\})/g)) if (known(m[1])) out.push(`${where}: {${m[1]}} has single braces, so it is not a token. Fix: write {{${tidy(m[1])}}}`);
  for (const m of str.matchAll(PLACEHOLDER)) {
    const whole = m[0], inner = m[1];
    if (!WHOLE_TOKEN.test(inner)) {
      const guess = inner.trim().toLowerCase().replace(/\s*:\s*/g, ":").replace(/\s+/g, "-");
      const fix = WHOLE_TOKEN.test(guess) && (ctx.characters[guess.split(":")[0]] || ctx.cardKeys.has(guess.split(":")[0])) ? `write {{${guess}}}` : `ids use only lower-case letters, digits and hyphens; the ids in your registry are ${ids.join(", ") || "none yet"}`;
      out.push(`${where}: ${whole} looks like a token but is not one: ids use only lower-case letters, digits and hyphens, with no spaces. Fix: ${fix}`);
      continue;
    }
    const [id, form] = inner.split(":");
    const entry = ctx.characters[id];
    if (!entry && !ctx.cardKeys.has(id)) {
      const near = closest(id);
      out.push(`${where}: ${whole} is not a character in the registry. Fix: ${near.length ? `check the spelling: did you mean ${near.map((k) => `{{${k}${form ? `:${form}` : ""}}}`).join(" or ")}?` : `add ${id} to the registry first, or use one of ${ids.join(", ") || "its ids"}`}`);
      continue;
    }
    if (form) {
      // a pronoun slot ({{id:subject}}) is a form of every entry: names.mjs reads its word from the entry, or stops the build
      const forms = [...new Set([...Object.keys(entry?.forms || {}), ...Object.keys(entry?.derived?.forms || {}), ...BUILT_IN_FORMS, ...Object.keys(PRONOUN_SLOTS)])];
      if (!forms.includes(form)) out.push(`${where}: ${whole}: ${id} has no form "${form}". Fix: use one of ${forms.map((x) => `{{${id}:${x}}}`).join(", ")}`);
    }
  }
  return out;
}

/** Every problem in one token-source file, labelled with the file. Strings in JSON are walked (keys starting with _ and the
 *  source's skip keys are exempt); other files are read line by line. */
function tokenSourceFileProblems(ctx, abs, info, text = fs.readFileSync(abs, "utf8")) {
  const out = [];
  if (/^\s*\{\\rtf/.test(text)) return ["was saved as rich text, not plain text, so its words are full of formatting codes. Fix: in TextEdit choose Format, then Make Plain Text, and save it again, or paste it again from the terminal"];
  if (info.explicit && !text.trim()) return ["is empty. Fix: copy the grey box with the scene's text, then type the command that makes the file"];
  if (info.explicit && (/^\s*(pbpaste|get-clipboard)\b/i.test(text) || /^\s*(mac|windows):/im.test(text))) return ["holds a command instead of the scene's text. Fix: copy the grey box with the scene's text first, then type the command yourself; copying the command replaces the text you copied"];
  const walkStrings = (value, where) => {
    if (typeof value === "string") return out.push(...tokenProblemsIn(value, where, ctx, info));
    if (Array.isArray(value)) return value.forEach((v, i) => walkStrings(v, `${where}[${i}]`));
    if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) { if (k.startsWith("_") || k === "$schema" || info.skip.has(k)) continue; walkStrings(v, where ? `${where}.${k}` : k); }
  };
  if (info.rel.endsWith(".json")) { let json; try { json = JSON.parse(text); } catch { return out; } walkStrings(json, ""); }
  else text.split("\n").forEach((line, i) => out.push(...tokenProblemsIn(line, `line ${i + 1}`, ctx, info)));
  const seen = new Set();
  return out.filter((o) => !seen.has(o) && seen.add(o));
}

/**
 * For render.mjs: the problems the gate would report for one file about to be rendered, or [] when the file is no declared
 * token source. A token source must not reach a chatbot with a typed name or a broken token in it, whether or not the
 * person ran the gate first.
 */
export function checkTokenSourceFile(registry, file, text) {
  const root = registry._root;
  const ctx = tokenSourceContext(registry, surfacesOf(registry), root);
  // the name as it is on disk: a case-insensitive disk (macOS, Windows) opens Scene-01.md for a file saved as scene-01.md
  const real = (p) => { try { return fs.realpathSync.native(p); } catch { return p; } };
  const abs = real(path.resolve(file));
  let info = ctx.sources.get(abs) || [...ctx.sources].find(([k]) => real(k) === abs)?.[1];
  const extra = [];
  if (!info) {
    // a file that would be a token source but for its capital letters (Scene-01.md for scene-*.md): check it anyway, and say why the gate did not
    const rel = path.relative(root, abs).split(path.sep).join("/");
    const t = (registry.token_sources || []).find((x) => { const re = globToRegExp(x.file); return new RegExp(re.source, re.flags.includes("i") ? re.flags : re.flags + "i").test(rel); });
    if (!t) return [];
    info = { rel, skip: new Set(t.skip_keys || []), explicit: true, other: t.other_placeholders === true };
    const dir = path.posix.dirname(rel);
    extra.push(`${rel}: its name does not match token_sources "${t.file}" exactly, because capital letters count, so the gate does not check it. Fix: rename it to ${dir === "." ? "" : dir + "/"}${path.posix.basename(rel).toLowerCase()}`);
  }
  return [...extra, ...tokenSourceFileProblems(ctx, abs, info, text).map((o) => `${info.rel}: ${o}`)];
}

/**
 * Token sources: a scene file, a card, a prose data file and every file the registry lists under `token_sources` write no
 * character's name. They hold {{id}} / {{id:form}} tokens and a builder renders the names (names.mjs). A written-out
 * registry label in one of them fails, with the token to write; in a listed token source an unknown id, an unknown form or a
 * token lookalike fails too. Keys starting with _, $schema, a card's scene_name (the label it defines) and a source's
 * declared skip_keys are exempt. Built output and dated records are not token sources.
 */
function tokenSourceProblems(registry, surfaces, root) {
  const ctx = tokenSourceContext(registry, surfaces, root);
  const failures = [...ctx.failures];
  for (const [abs, info] of ctx.sources) {
    const unique = tokenSourceFileProblems(ctx, abs, info);
    for (const o of unique.slice(0, 8)) failures.push(`${info.rel}: ${o}`);
    if (unique.length > 8) failures.push(`${info.rel}: ${unique.length - 8} more problem(s) in a token source. Fix: node scripts/tokenize.mjs ${info.rel} [--text] [--story <id>] for typed names, then run the gate again`);
  }
  return { failures, sources: ctx.sources.size };
}

/**
 * Coverage: every tracked text file is a surface, a token source, a record, or listed under coverage.ignore. Any other file
 * that writes a registry label as a whole word is unclassified, and the gate says so (a gap, or a failure with
 * coverage.strict), so no data file can sit outside the gate unnoticed.
 */
function coverageProblems(registry, surfaces, root) {
  const problems = [];
  const characters = normalizeCharacters(registry.characters || {});
  const { list } = atomicLabels(characters, []);
  if (!list.length) return { problems, unclassified: 0 };
  const tracked = textFiles(root);
  const classified = new Set([path.relative(root, registry._file), path.relative(root, SCHEMA_PATH), path.relative(root, SCHEMA_V2_PATH)]);
  for (const s of surfaces) if (!s.error) classified.add(s.file.replace(/^\.\//, ""));
  const globs = [
    ...(registry.records || []),
    ...(registry.coverage?.ignore || []),
    ...(registry.token_sources || []).map((t) => t.file),
    ...(registry.render_templates || []),
  ].map(globToRegExp);
  const compiledList = list.map(([label]) => ({ label, re: labelRegExp(label, "") }));
  let unclassified = 0;
  for (const rel of tracked) {
    if (classified.has(rel) || globs.some((re) => re.test(rel))) continue;
    const full = path.join(root, rel);
    if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) continue;
    const buffer = fs.readFileSync(full);
    if (looksBinary(buffer)) continue;
    const str = buffer.toString("utf8");
    if (!list.some(([label]) => str.includes(label))) continue;
    const lines = str.split("\n");
    const hit = lines.map((line, i) => { const bare = line.replace(TOKEN, " "); const l = compiledList.find((item) => item.re.test(bare)); return l ? { label: l.label, line: i + 1 } : null; }).find(Boolean);
    if (!hit) continue;
    unclassified += 1;
    problems.push(`${rel}:${hit.line}: names "${hit.label}" but is no surface, token source or record. Fix: list it under token_sources (a builder renders it), surfaces (the gate resolves its labels), records (dated history) or coverage.ignore (documentation that may show names), in ${path.basename(registry._file)}. If this is your own notes file, you can ignore this line`);
  }
  return { problems, unclassified };
}

function scannedStrings(value, skipKeys = [], out = []) {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => scannedStrings(v, skipKeys, out));
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) if (!k.startsWith("_") && !skipKeys.includes(k)) scannedStrings(v, skipKeys, out);
  return out;
}

/** exclusive_markers: a unit labelled one value may not use another value's words. Shared by scene files and shot sheets. */
function markerProblems(surface, unit, slug, failures, gaps) {
  for (const rule of surface.exclusive_markers || []) {
    const picked = walk(unit, rule.field)[0]?.value;
    if (picked === undefined) { if (rule.required) failures.push(`${surface.file}: ${slug}: has no ${rule.field}, which exclusive_markers require. Fix: set ${rule.field} to one of ${Object.keys(rule.values).join(", ")}`); continue; }
    if (!rule.values[picked]) { gaps.push(`gap: ${surface.file}: ${slug}: ${rule.field} "${picked}" is not a key of exclusive_markers.values (${Object.keys(rule.values).join(", ")})`); continue; }
    const text = (rule.fields?.length ? rule.fields.flatMap((f) => walk(unit, f).map((w) => w.value)) : scannedStrings(unit, [rule.field, ...(surface.skip_keys || [])])).flatMap((v) => scannedStrings(v)).join("\n");
    for (const [other, words] of Object.entries(rule.values)) {
      if (other === picked) continue;
      for (const w of words) {
        const m = text.match(wordRe(w, "i"));
        if (m) { failures.push(`${surface.file}: ${slug}: says "${m[0].slice(m[1].length)}" (${rule.field} ${other}) but ${rule.field} is "${picked}"${rule.why ? ` (${rule.why})` : ""}. Fix: change ${rule.field} or the text`); break; }
      }
    }
  }
}

/** The words a unit's text must not use, for a prompt's AVOID line: every other value's words of each exclusive marker on its surface. */
export function avoidWords(surface, unit) {
  const out = [];
  for (const rule of surface?.exclusive_markers || []) {
    const picked = walk(unit, rule.field)[0]?.value;
    if (picked === undefined || !rule.values[picked]) continue;
    for (const [other, words] of Object.entries(rule.values)) if (other !== picked) for (const w of words) if (!out.includes(w)) out.push(w);
  }
  return out;
}

// ---- continuity cards and shot sheets ----
// A continuity card says how a character starts a story day (wardrobe, hair, accessories, marks, what they carry). A shot
// sheet lists a story's scenes in reading order, each with its shots; every shot inherits the previous shot's state and
// only a change with a reason alters it. carryContinuity() is the one implementation the gate and compile-shot.mjs share.
export const CARDS_SCHEMA_PATH = resolveSchema("continuity-cards.v1.schema.json");
export const SHOT_SHEET_SCHEMA_PATH = resolveSchema("shot-sheet.v1.schema.json");
let shotSheetSchemaCache = null;
const shotSheetSchema = () => (shotSheetSchemaCache ||= readJson(SHOT_SHEET_SCHEMA_PATH));
export const CARD_REQUIRED = ["wardrobe"];
export const SCENE_REQUIRED = ["story_day", "location", "time_of_day"];
// Clothes are written as layers because an image model asked for "a hooded silk pantsuit" draws bare legs under the coat or
// drops the hood. Split into the pieces a person puts on (coat, hood, top, trousers, shoes, cloth), each layer is said once.
export const WARDROBE_LAYERS = ["outer", "hood_or_cowl", "top", "outfit", "bottom", "shoes", "footwear", "fabric_spec"];
export const WARDROBE_SCHEMA_PATH = resolveSchema("wardrobe-and-props.v1.schema.json");

/**
 * The wardrobe file a continuity-cards surface links with its `wardrobe` key (outfits by character id, each with its layers
 * and the words to avoid), or null when the surface links none. Why: a card can then say just the outfit id
 * ("evening-entrance") and every shot gets the full layers and the outfit's AVOID words from one place.
 * Throws a plain problem when the linked file is missing or unreadable.
 */
export function readWardrobe(root, cardsSurface) {
  if (!cardsSurface || !filled(cardsSurface.wardrobe)) return null;
  const file = fromRoot(root, cardsSurface.wardrobe);
  if (!pathExistsFailClosed(file)) throw new Error(`${cardsSurface.file}: its surface links wardrobe "${cardsSurface.wardrobe}", which does not exist. Fix: correct the path in the registry, or remove the wardrobe key`);
  return { file: cardsSurface.wardrobe, data: readJson(file) };
}

/**
 * The outfit a carried wardrobe names, or null. A wardrobe names an outfit when it is an outfit id string, or when its
 * one-line "outfit" layer is exactly an outfit id of that character in the linked wardrobe file. Any other layer the card
 * or a change wrote stays on top of the outfit's layers, so a scene can still take off a coat.
 */
export function outfitOf(wardrobe, characterOutfits) {
  if (!characterOutfits || typeof characterOutfits !== "object") return null;
  const id = typeof wardrobe === "string" ? wardrobe.trim() : typeof wardrobe?.outfit === "string" ? wardrobe.outfit.trim() : "";
  const outfit = id && Object.hasOwn(characterOutfits, id) ? characterOutfits[id] : null;
  if (!outfit || typeof outfit !== "object") return null;
  const own = typeof wardrobe === "string" ? {} : Object.fromEntries(Object.entries(wardrobe).filter(([k]) => k !== "outfit"));
  const layers = Object.fromEntries(Object.entries(outfit.layers || {}).filter(([, v]) => !isNone(v)).map(([k, v]) => [k, String(v).trim()]));
  return {
    id,
    name: outfit.name ?? "",
    layers: { ...layers, ...own },
    negative_tokens: listOf(outfit.negative_tokens),
    ...(outfit.garment_topology ? { garment_topology: outfit.garment_topology } : {}),
  };
}
export const CHANGE_KEYS = ["wardrobe", "hair", "accessories", "marks", "carries", "hands"];
const CAST_TOKEN = /^\{\{([a-z0-9][a-z0-9-]*)(?::[a-z]+)?\}\}$/;
const filled = (v) => v !== null && v !== undefined && String(v).trim() !== "";
const isNone = (v) => !filled(v) || /^none$/i.test(String(v).trim());
const listOf = (v) => (Array.isArray(v) ? v : filled(v) ? [v] : []).filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim());
const scalarsOf = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => !k.startsWith("_") && ["string", "number", "boolean"].includes(typeof v)));

/** Keys starting with _ are notes anywhere in a cards file or a shot sheet: dropped before schema validation, as every scanner skips them. */
export function withoutNotes(value) {
  if (Array.isArray(value)) return value.map(withoutNotes);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).filter(([k]) => !k.startsWith("_")).map(([k, v]) => [k, withoutNotes(v)]));
  return value;
}

/**
 * The registry id a cast reference means: a token ({{sam-hayes}}, {{sam-hayes:first}}), a bare id, a { who } object, or a
 * label the index resolves to exactly one entry (so a typed name still computes state while the token-source scan reports
 * it). Null when unknown.
 */
export function castId(ref, characters, index) {
  const raw = typeof ref === "string" ? ref : ref && typeof ref === "object" ? ref.who ?? ref.name : null;
  if (typeof raw !== "string") return null;
  const m = raw.trim().match(CAST_TOKEN);
  if (m) return characters[m[1]] ? m[1] : null;
  const clean = cleanLabel(raw);
  if (characters[clean]) return clean;
  if (!index) return null;
  const { ids, unresolved } = resolve(index, clean);
  return ids.length === 1 && !unresolved.length ? ids[0] : null;
}

/** Each story's continuity pair among the surfaces: its continuity-cards surface and its shot-sheet surface. */
export function continuityStories(surfaces) {
  const byStory = new Map();
  for (const s of surfaces) {
    if (s.error || (s.type !== "continuity-cards" && s.type !== "shot-sheet")) continue;
    const pair = byStory.get(s.story) || { story: s.story };
    pair[s.type === "continuity-cards" ? "cards" : "sheet"] = s;
    byStory.set(s.story, pair);
  }
  return [...byStory.values()];
}

/**
 * A card's starting state. A one-line wardrobe becomes the layer "outfit"; a layer whose value is "none" is left out.
 * A one-line wardrobe that is an outfit id of this character (characterOutfits, from the linked wardrobe file) becomes
 * that outfit's layers, and `outfit` remembers the id, so a later change can take off one layer (the coat) and the rest stay.
 */
export function stateFromCard(card = {}, characterOutfits) {
  const found = typeof card.wardrobe === "string" ? outfitOf(card.wardrobe, characterOutfits) : null;
  const wardrobe = found ? found.layers : typeof card.wardrobe === "string" ? (isNone(card.wardrobe) ? {} : { outfit: card.wardrobe.trim() }) : Object.fromEntries(Object.entries(card.wardrobe || {}).filter(([, v]) => !isNone(v)).map(([k, v]) => [k, String(v).trim()]));
  return { wardrobe, outfit: found ? found.id : "", hair: filled(card.hair) ? String(card.hair).trim() : "", accessories: listOf(card.accessories), marks: listOf(card.marks), carries: listOf(card.carries) };
}
const cloneState = (s) => ({ wardrobe: { ...s.wardrobe }, outfit: s.outfit || "", hair: s.hair, accessories: [...s.accessories], marks: [...s.marks], carries: [...s.carries] });
const addAll = (list, items) => { for (const i of items) if (!list.includes(i)) list.push(i); };
const removeAll = (list, items) => list.filter((x) => !items.includes(x));

/** A render surface carries story continuity unless it says continuity: false (a product card, a cover). No surface, or an unknown one, counts as carrying. */
export function surfaceCarriesContinuity(id, renderSurfaces) {
  return !id || !renderSurfaces?.[id] || renderSurfaces[id].continuity !== false;
}

/** A scene carries story continuity when it has no shots yet or any shot renders for a surface that does. */
export function sceneCarriesContinuity(scene, renderSurfaces) {
  const shots = Array.isArray(scene?.shots) ? scene.shots : [];
  const sid = (shot) => (filled(shot?.surface) ? String(shot.surface).trim() : filled(scene?.surface) ? String(scene.surface).trim() : undefined);
  return !shots.length || shots.some((s) => surfaceCarriesContinuity(sid(s), renderSurfaces));
}

/**
 * The author's own rule phrases, per render surface and field: what no template, token source or declared script may retype.
 * A phrase is two or more words (a single word such as "hands" or "packaging" is AVOID vocabulary, not a rule, and ordinary
 * prose may use it); the phrase is matched verbatim, case-insensitively.
 */
export function renderPhrases(renderSurfaces) {
  const out = [];
  for (const [id, s] of Object.entries(renderSurfaces || {})) {
    if (id.startsWith("_") || !s || typeof s !== "object") continue;
    const add = (field, v) => { for (const p of listOf(v)) if (/\s/.test(p) && p.replace(/[^A-Za-z]/g, "").length >= 4) out.push({ phrase: p, at: `render_surfaces.${id}.${field}`, surface: id }); };
    add("style_lock", s.style_lock);
    add("must_keep", s.must_keep);
    add("exclude", s.exclude);
    add("hands_rule", s.hands_rule);
    if (typeof s.no_text === "string") add("no_text", s.no_text);
  }
  return out;
}

/**
 * The outside works a prompt may never name: every render surface's reference_policy.reference_only list (ADR-009). A work
 * may be studied for its look, but naming it in a prompt asks a model to copy it. Matched as whole words, any case.
 */
export function referenceOnlyWorks(renderSurfaces) {
  const out = [];
  for (const [id, s] of Object.entries(renderSurfaces || {})) {
    if (id.startsWith("_") || !s || typeof s !== "object") continue;
    for (const work of listOf(s.reference_policy?.reference_only)) out.push({ work, re: wordRe(work, "i"), at: `render_surfaces.${id}.reference_policy.reference_only`, surface: id });
  }
  return out;
}

/** The registry's own fields that compile-shot.mjs prints into a prompt: the surfaces' rules and each entry's looks. */
function registryPromptText(registry) {
  const out = [];
  for (const [id, s] of Object.entries(registry.render_surfaces || {})) {
    if (id.startsWith("_") || !s || typeof s !== "object") continue;
    for (const field of ["style_lock", "must_keep", "exclude", "hands_rule", "no_text"]) listOf(s[field]).forEach((text) => out.push({ where: `render_surfaces.${id}.${field}`, text }));
  }
  for (const [id, rawC] of Object.entries(registry.characters || {})) {
    const c = normalizeEntry(rawC);
    for (const [form, value] of Object.entries(c?.forms || {})) {
      if (typeof value === "string") out.push({ where: `characters.${id}.forms.${form}`, text: value });
      else for (const [k, text] of Object.entries(value?.values || {})) if (typeof text === "string") out.push({ where: `characters.${id}.forms.${form}.values.${k}`, text });
    }
    for (const field of ["prompt_tokens", "negative_tokens"]) listOf(c?.[field]).forEach((text) => out.push({ where: `characters.${id}.${field}`, text }));
  }
  return out;
}

/**
 * The inverted gate for render rules, the same shape as the one for names: a surface's phrases are written once, in the
 * registry, and every declared template (render_templates globs), token source and structured surface that retypes one
 * verbatim fails with the file, the phrase and the fix. A rule copied into a template goes stale the day the surface
 * changes; the compiler and the builders read the surface instead. The same files, and the registry's own prompt fields,
 * may not name a reference-only work at all.
 */
function renderPhraseProblems(registry, surfaces, root) {
  const failures = [];
  const phrases = renderPhrases(registry.render_surfaces);
  const works = referenceOnlyWorks(registry.render_surfaces);
  const namesWork = (rel, where, text, out) => { for (const w of works) if (w.re.test(text)) out.push(`${rel}: ${where}: names "${w.work}", a reference-only work (${w.at}). Fix: describe the look in your own words on the surface (style_lock, must_keep); a reference-only work may be studied, never named in a prompt or a template`); };
  for (const { where, text } of registryPromptText(registry)) namesWork(registry._file, where, text, failures);
  const tracked = textFiles(root);
  const files = new Map(); // abs -> { rel, skip }
  const declare = (rel, skip = []) => { const abs = fromRoot(root, rel); if (pathExistsFailClosed(abs) && fs.statSync(abs).isFile()) files.set(abs, { rel, skip: new Set(skip) }); };
  let templates = 0;
  for (const g of registry.render_templates || []) {
    const re = globToRegExp(g);
    const hits = tracked.filter((rel) => re.test(rel));
    if (!hits.length && !pathExistsFailClosed(fromRoot(root, g))) failures.push(`${registry._file}: render_templates "${g}" matches no tracked file. Fix: correct the glob or remove it`);
    for (const rel of hits.length ? hits : [g]) { declare(rel); templates += 1; }
  }
  const count = Object.keys(registry.render_surfaces || {}).filter((k) => !k.startsWith("_")).length;
  if (!phrases.length && !works.length) return { failures, templates, surfaces: count };
  for (const s of surfaces) if (!s.error && ["scenes", "continuity", "prose", "continuity-cards", "shot-sheet"].includes(s.type)) declare(s.file, s.skip_keys || []);
  for (const t of registry.token_sources || []) { const re = globToRegExp(t.file); for (const rel of tracked.filter((r) => re.test(r))) declare(rel, t.skip_keys || []); }
  const self = path.relative(root, registry._file);
  const hit = (text, where, rel, out) => {
    const lower = String(text).toLowerCase();
    for (const p of phrases) if (lower.includes(p.phrase.toLowerCase())) out.push(`${rel}: ${where}: retypes the render surface phrase "${p.phrase}" (${p.at}). Fix: read it from the surface: node scripts/compile-shot.mjs prints KEEP and AVOID from render_surfaces.${p.surface}, and a builder reads that entry from the registry`);
    namesWork(rel, where, text, out);
  };
  const walkStrings = (value, skip, where, rel, out) => {
    if (typeof value === "string") return hit(value, where || "$", rel, out);
    if (Array.isArray(value)) return value.forEach((v, i) => walkStrings(v, skip, `${where}[${i}]`, rel, out));
    if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) { if (k.startsWith("_") || k === "$schema" || skip.has(k)) continue; walkStrings(v, skip, where ? `${where}.${k}` : k, rel, out); }
  };
  for (const [abs, { rel, skip }] of files) {
    if (rel === self) continue;
    const out = [];
    const text = fs.readFileSync(abs, "utf8");
    if (rel.endsWith(".json")) { let json; try { json = JSON.parse(text); } catch { continue; } walkStrings(json, skip, "", rel, out); }
    else text.split("\n").forEach((line, i) => hit(line, `line ${i + 1}`, rel, out));
    failures.push(...new Set(out));
  }
  return { failures, templates, surfaces: count };
}

// ---- film fields (ADR-009): the numbers a script computes, never a person ----
const TIMECODE = /^([0-9]{2}):([0-5][0-9]):([0-5][0-9])([:;])([0-9]{2})$/;
const EPSILON = 1e-9;
const round3 = (n) => Math.round(n * 1000) / 1000;

/**
 * A timecode label (HH:MM:SS:FF, SMPTE ST 12) as a frame count, or { problem }. The frame field runs from 00 to one below the
 * whole frame rate. A semicolon before the frames marks drop-frame, which only 29.97 and 59.94 frames a second use: it skips
 * the labels 00 and 01 (00 to 03 at 59.94) at the start of each minute except every tenth, so the label keeps pace with the
 * clock (research findings ftcs-07, ftcs-08). The count is the real frame count, so two labels subtract to frames and
 * divide by fps to seconds.
 */
export function timecodeFrames(tc, fps) {
  const m = String(tc).match(TIMECODE);
  if (!m) return { problem: `"${tc}" is not a timecode written HH:MM:SS:FF` };
  if (!(fps > 0)) return { problem: `"${tc}" has no frame rate to count its frames in` };
  const [hh, mm, ss, ff] = [m[1], m[2], m[3], m[5]].map(Number);
  const drop = m[4] === ";";
  const whole = Math.round(fps);
  if (ff >= whole) return { problem: `"${tc}" has frame ${m[5]}, but at ${fps} frames a second the frame field runs 00 to ${String(whole - 1).padStart(2, "0")}` };
  let frames = (hh * 3600 + mm * 60 + ss) * whole + ff;
  if (drop) {
    if (![30, 60].includes(whole) || Number.isInteger(fps)) return { problem: `"${tc}" is drop-frame (a ; before the frames), which only 29.97 and 59.94 frames a second use, not ${fps}` };
    const skipped = whole / 15; // 2 labels a minute at 29.97, 4 at 59.94
    if (ss === 0 && ff < skipped && mm % 10 !== 0) return { problem: `"${tc}" is a label drop-frame skips (frames 00 to ${String(skipped - 1).padStart(2, "0")} of minute ${m[2]} do not exist)` };
    const minutes = hh * 60 + mm;
    frames -= skipped * (minutes - Math.floor(minutes / 10));
  }
  return { frames, drop };
}

/** The words of a copy line, split on spaces. A name token counts as one word. */
export const wordCount = (text) => String(text).trim().split(/\s+/).filter(Boolean).length;

/**
 * A reader for the copy files that hold the words on screen (COA-68). An overlay's text_ref is "<file>#<line id>", the file
 * relative to the registry's folder like every other path the registry names, and the line is lines.<id> with its text.
 * Each file is read once. Returns { file, id, line } or { problem } for one text_ref.
 */
export function copyReader(root) {
  const files = new Map();
  return (ref) => {
    const parts = String(ref).split("#");
    const [file, id] = parts;
    if (parts.length !== 2 || !filled(file) || !filled(id)) return { problem: `"${ref}" is not written <file>#<line id>` };
    if (!files.has(file)) {
      const abs = fromRoot(root, file);
      let entry;
      if (!fs.existsSync(abs)) entry = { problem: `${file} does not exist` };
      else { try { entry = { data: readJson(abs) }; } catch (e) { entry = { problem: e.message }; } }
      files.set(file, entry);
    }
    const read = files.get(file);
    if (read.problem) return { file, id, problem: read.problem };
    const line = read.data?.lines?.[id];
    if (!line || typeof line !== "object") return { file, id, problem: `${file} has no line "${id}" under lines` };
    if (!filled(line.text)) return { file, id, problem: `line "${id}" in ${file} has no text` };
    return { file, id, line };
  };
}

/**
 * Shot sizes that show a whole figure, or more of the place than the figure (the long and extreme long shots: research
 * finding eadp-07). A speaker in one may fall below min_subject_px, so the gate asks someone to look. A size counts when it
 * starts with one of these words: "wide two-shot" does, "medium wide" does not.
 */
export const WHOLE_FIGURE_SIZES = ["extreme wide", "extreme long", "establishing", "wide", "long", "full"];
const wholeFigure = (size) => new RegExp(`^(?:${WHOLE_FIGURE_SIZES.map(escapeRe).join("|")})(?![a-z])`).test(String(size || "").trim().toLowerCase());

/**
 * Carry state through one story's shot sheet, from its continuity cards. Pure: takes the two parsed files, returns the
 * compiled scenes (each shot with every present character's state after that shot's changes, the changes applied and what
 * is held) and the problems the gate reports. The rules:
 *   - a scene header fills sceneRequired (default story_day, location, time_of_day); story_day is a key of the cards'
 *     story_days; location is a key of the sheet's locations when it declares any;
 *   - a character in a shot has a card for the scene's story day, else there is nothing to carry (a failure);
 *   - a card fills cardRequired (default wardrobe); carries lists prop ids;
 *   - within a story day, state carries from shot to shot and scene to scene; a new story day starts from the cards again;
 *   - every change names who and says why; wardrobe layers merge ("none" removes a layer, a string replaces the whole),
 *     hair replaces, accessories, marks and carries add or remove, hands moves a prop from who to `to`;
 *   - a character holds only what they carry at that moment: the card, an earlier add, or a hand-over;
 *   - marks that end a story day and are missing from that character's next card are a gap (healed, or forgotten?).
 * The film fields (ADR-009), when a sheet has them:
 *   - a scene's grade is a key of grades; lighting.practicals are prop ids;
 *   - an overlay's speaker and anchor.who are characters of the story; out_s is after in_s and inside the shot's length;
 *     text_ref resolves through copyOf (copyReader) to a line, and the line stays up long enough to read at edit.reading_wps;
 *   - tc_in and tc_out are real timecode at the cut's frame rate, tc_out is after tc_in, and they agree with duration_s;
 *   - edit.order names real shots, once each; in the cut, each shot's tc_in is the tc_out of the shot before (no gap, no
 *     overlap: an edit list's out point is the first frame of the next shot, as CMX's own examples show: ftcs-09, ftcs-10);
 *   - reading speed is the author's edit.reading_wps; the BBC's 160 to 180 words a minute is 2.67 to 3 a second (ftcs-01);
 *   - gaps: min_subject_px taller than the frame, or a speaker in a whole-figure shot; the runtime summed from the shots
 *     differs from edit.target_runtime_s, or cannot be summed; overlays with no reading speed to check them against.
 * A shot's preset (ADR-010) is filled in first, under the shot's own values, from scripts/film-presets.v1.json.
 * Each compiled shot carries its camera, timing (with the frame rate and length worked out), scale (edit.scale under the
 * shot's own) and overlays (ids resolved, the line's words when copyOf finds them). result.film has the cut and runtime_s.
 */
export function carryContinuity({ cards, sheet, characters = {}, index, story, cardsFile = "the cards file", sheetFile = "the shot sheet", cardRequired = CARD_REQUIRED, sceneRequired = SCENE_REQUIRED, renderSurfaces = null, registryFile = "character-registry.json", outfits = {}, copyOf = null }) {
  characters = normalizeCharacters(characters);
  const failures = [];
  // a shot that names a preset (ADR-010) gets the preset's values under its own, before any check reads the shot
  const preset = withPresets(sheet, undefined, sheetFile);
  sheet = preset.sheet;
  failures.push(...preset.problems);
  const outfitsOf = (id) => outfits?.[id]?.outfits;
  const gaps = [];
  const surfaceIds = renderSurfaces && typeof renderSurfaces === "object" ? Object.keys(renderSurfaces).filter((k) => !k.startsWith("_")) : [];
  const seen = []; // every cast or card reference, for the registry's usage count
  const nameOf = (id) => characters[id]?.name || id;
  const days = cards?.story_days || {};
  const dayKeys = Object.keys(days);
  const locations = sheet?.locations;
  const cardOf = (id, day) => cards?.cards?.[id]?.[day];
  const propOk = (p, where, field) => {
    if (!characters[p]) { failures.push(`${where}: ${field} "${p}" is not a registry id. Fix: props are entries of kind prop, listed by id (never by name)`); return false; }
    if (characters[p].kind !== "prop") { failures.push(`${where}: ${field} "${p}" is ${nameOf(p)} (kind ${characters[p].kind}), not a prop. Fix: list a prop id here; a person belongs under characters`); return false; }
    seen.push(p); // a prop on a card or in a hand is used on this surface, like a prop a scene lists
    return true;
  };
  // the film fields (ADR-009): the edit block holds the film's defaults; a still sheet has none and nothing below fires
  const edit = sheet?.edit && typeof sheet.edit === "object" ? sheet.edit : {};
  const frameHeight = Number(String(edit.resolution || "").split("x")[1]) || 0;
  const cutShots = []; // every shot in reading order, with what the cut checks need
  const once = new Set(); // a sheet-wide gap is said once
  const gapOnce = (text) => { if (!once.has(text)) { once.add(text); gaps.push(text); } };
  if (edit.scale?.min_subject_px > frameHeight && frameHeight) gaps.push(`gap: ${sheetFile}: edit.scale.min_subject_px ${edit.scale.min_subject_px} is taller than the ${frameHeight} px frame (${edit.resolution}); no subject can meet it. Lower it, or raise edit.resolution`);
  const characterOf = (ref, where, field) => {
    if (!filled(ref)) return undefined;
    const id = castId(ref, characters, index);
    if (!id) { failures.push(`${where}: ${field} "${ref}" is no registry id, token or known name of ${story}. Fix: write {{<id>}} of an entry allowed in ${story}, or add the entry first`); return undefined; }
    if (!allowed(characters[id], story)) failures.push(`${where}: ${field} "${ref}" is ${nameOf(id)} of ${characters[id].story}, not a character of ${story}. Fix: add "${story}" to ${id}.also_in if it is the same person, or name a character of ${story}`);
    else seen.push(id);
    return id;
  };
  /** One shot's film blocks: checks them and returns what the compiled shot carries. */
  const filmOf = (shot, where, inShot) => {
    const out = {};
    // a value that is allowed but often a mistake (a phone's real lens number) is a gap: someone should look (ADR-010)
    if (shot?.camera) for (const w of shotWarnings(shot, shotSheetSchema())) gaps.push(`gap: ${where}: ${w}`);
    const timing = shot?.timing && typeof shot.timing === "object" ? shot.timing : null;
    const fps = timing?.frame_rate ?? edit.frame_rate;
    let duration = typeof timing?.duration_s === "number" ? timing.duration_s : undefined;
    let tc = null;
    if (timing && (timing.tc_in !== undefined || timing.tc_out !== undefined)) {
      // tc_in and tc_out are places in the cut, so they count at the cut's frame rate, the edit's, before the shot's own
      const cutFps = edit.frame_rate ?? timing.frame_rate;
      if (timing.tc_in === undefined || timing.tc_out === undefined) failures.push(`${where}: timing has ${timing.tc_in === undefined ? "tc_out but no tc_in" : "tc_in but no tc_out"}. Fix: write both, or neither and use duration_s`);
      else if (!(cutFps > 0)) failures.push(`${where}: timing has timecode but no frame rate to count it in. Fix: set edit.frame_rate at the top of the sheet`);
      else {
        const a = timecodeFrames(timing.tc_in, cutFps), b = timecodeFrames(timing.tc_out, cutFps);
        if (a.problem) failures.push(`${where}: timing.tc_in ${a.problem}. Fix: write HH:MM:SS:FF with the frames below the frame rate`);
        if (b.problem) failures.push(`${where}: timing.tc_out ${b.problem}. Fix: write HH:MM:SS:FF with the frames below the frame rate`);
        if (!a.problem && !b.problem) {
          if (a.drop !== b.drop) failures.push(`${where}: tc_in ${timing.tc_in} and tc_out ${timing.tc_out} mix drop-frame (;) and non-drop-frame (:). Fix: use one kind of timecode in the whole cut`);
          else if (b.frames <= a.frames) failures.push(`${where}: tc_out ${timing.tc_out} is not after tc_in ${timing.tc_in}. Fix: the shot ends after it starts; correct one of them`);
          else {
            tc = { in: a.frames, out: b.frames, drop: a.drop, fps: cutFps, in_label: timing.tc_in, out_label: timing.tc_out };
            const span = (b.frames - a.frames) / cutFps;
            if (duration !== undefined && Math.abs(span - duration) > 0.5 / cutFps) failures.push(`${where}: duration_s is ${duration} s but tc_in to tc_out is ${b.frames - a.frames} frames, ${round3(span)} s at ${cutFps} frames a second. Fix: correct one of them, or leave out duration_s and let the timecode say it`);
            if (duration === undefined) duration = span;
          }
        }
      }
    }
    if (timing) out.timing = { ...timing, ...(fps > 0 ? { frame_rate: fps } : {}), ...(duration !== undefined ? { duration_s: round3(duration) } : {}) };
    if (shot?.camera && typeof shot.camera === "object") out.camera = { ...shot.camera };
    const scale = { ...(edit.scale && typeof edit.scale === "object" ? edit.scale : {}), ...(shot?.scale && typeof shot.scale === "object" ? shot.scale : {}) };
    if (Object.keys(scale).length) out.scale = scale;
    if (shot?.scale?.min_subject_px > frameHeight && frameHeight) gaps.push(`gap: ${where}: scale.min_subject_px ${shot.scale.min_subject_px} is taller than the ${frameHeight} px frame (${edit.resolution}); no subject can meet it. Lower it, or raise edit.resolution`);
    if (scale.min_subject_px !== undefined && inShot.length && !frameHeight) gapOnce(`gap: ${sheetFile}: min_subject_px is measured at edit.resolution, which is not set, so nobody can tell if a subject is big enough. Set edit.resolution (such as 1920x1080)`);
    const overlays = Array.isArray(shot?.overlays) ? shot.overlays : null;
    if (overlays) {
      out.overlays = [];
      const wps = edit.reading_wps;
      overlays.forEach((ov, k) => {
        if (!ov || typeof ov !== "object") return;
        const ow = `${where}: overlay ${filled(ov.id) ? ov.id : `[${k}]`}`;
        const speaker = characterOf(ov.speaker, ow, "speaker");
        const anchorWho = characterOf(ov.anchor?.who, ow, "anchor.who");
        const timed = typeof ov.in_s === "number" && typeof ov.out_s === "number";
        if (timed && ov.out_s <= ov.in_s) failures.push(`${ow}: out_s ${ov.out_s} is not after in_s ${ov.in_s}. Fix: the text leaves after it appears; set out_s above in_s`);
        if (timed && duration !== undefined && ov.out_s > duration + EPSILON) failures.push(`${ow}: leaves at ${ov.out_s} s but the shot lasts ${round3(duration)} s. Fix: end it by ${round3(duration)} s, or lengthen the shot`);
        const compiled = { id: ov.id, type: ov.type, ...(speaker ? { speaker } : {}), ...(ov.anchor ? { anchor: { ...(anchorWho ? { who: anchorWho } : {}), ...(filled(ov.anchor.offset) ? { offset: ov.anchor.offset } : {}) } } : {}), in_s: ov.in_s, out_s: ov.out_s, text_ref: ov.text_ref };
        if (filled(ov.text_ref) && copyOf) {
          const found = copyOf(ov.text_ref);
          if (found.problem) failures.push(`${ow}: text_ref "${ov.text_ref}" does not resolve: ${found.problem}. Fix: write the words in the copy file as lines.<id>.text, and point text_ref at <file>#<id> (the file's path is from the registry's folder)`);
          else {
            compiled.text = String(found.line.text);
            compiled.words = wordCount(found.line.text);
            if (!(wps > 0)) gapOnce(`gap: ${sheetFile}: overlays have words but edit.reading_wps is not set, so nobody checks that each stays up long enough to read. Set edit.reading_wps (words a second) at the top of the sheet; the BBC's 160 to 180 words a minute is 2.67 to 3 (research finding ftcs-01)`);
            else if (timed && ov.out_s > ov.in_s) {
              const need = compiled.words / wps;
              if (ov.out_s - ov.in_s + EPSILON < need) failures.push(`${ow}: shows ${compiled.words} words for ${round3(ov.out_s - ov.in_s)} s; at ${wps} words a second it needs ${round3(need)} s. Fix: keep it up until ${round3(ov.in_s + need)} s or later, or shorten the line in ${found.file}`);
            }
          }
        }
        out.overlays.push(compiled);
      });
      // a speaker the viewer must recognize, in a shot that shows the whole figure small: ask someone to look
      const speakers = [...new Set(out.overlays.flatMap((o) => [o.speaker, o.anchor?.who]).filter((id) => id && inShot.includes(id)))];
      if (speakers.length && wholeFigure(shot?.size) && scale.min_subject_px !== undefined && frameHeight) gaps.push(`gap: ${where}: a ${/shot$/i.test(String(shot.size).trim()) ? String(shot.size).trim() : `${String(shot.size).trim()} shot`} shows a whole figure, and ${speakers.map(nameOf).join(" and ")} ${speakers.length > 1 ? "speak" : "speaks"} in it. Check each is at least ${scale.min_subject_px} px tall at ${edit.resolution}, or tighten the shot; a face too small in the frame loses its likeness`);
    }
    return { out, entry: { film: !!timing, duration, tc } };
  };
  // the cards
  for (const [id, byDay] of Object.entries(cards?.cards || {})) {
    if (!characters[id]) { failures.push(`${cardsFile}: cards.${id}: unknown id. Fix: use a registry id (lower-case letters, digits, hyphens), or add the entry first`); continue; }
    seen.push(id);
    if (!allowed(characters[id], story)) failures.push(`${cardsFile}: cards.${id}: ${nameOf(id)} is of ${characters[id].story}, not a character of ${story}. Fix: add "${story}" to ${id}.also_in, or remove the card`);
    for (const [day, card] of Object.entries(byDay || {})) {
      const where = `${cardsFile}: cards.${id}.${day}`;
      if (!days[day]) failures.push(`${where}: "${day}" is not a key of story_days${dayKeys.length ? ` (${dayKeys.join(", ")})` : ""}. Fix: add it to story_days with a label, or correct the key`);
      for (const f of cardRequired) {
        const v = card?.[f];
        const empty = !filled(v) || (typeof v === "object" && !Array.isArray(v) && !Object.values(v).some((x) => !isNone(x))) || (Array.isArray(v) && !v.length);
        if (empty) failures.push(`${where}: missing ${f}. Fix: write ${nameOf(id)}'s ${f} at the start of ${day}; the shot sheet carries it forward from there`);
      }
      for (const p of listOf(card?.carries)) propOk(p, where, "carries");
    }
  }
  // the scenes, in reading order
  const scenes = {};
  const state = new Map(); // id -> state within the current story day
  let currentDay;
  const startDay = (day) => {
    if (currentDay !== undefined) {
      for (const [id, s] of state) {
        const next = cardOf(id, day);
        if (!next || !s.marks.length) continue;
        const missing = s.marks.filter((m) => !listOf(next.marks).includes(m));
        if (missing.length) gaps.push(`gap: ${cardsFile}: cards.${id}.${day}: ${nameOf(id)} ended ${currentDay} with marks [${missing.join(", ")}] that this card does not list. If they healed or washed off overnight, say so in _notes; if not, list them`);
      }
    }
    state.clear();
    currentDay = day;
  };
  for (const [slug, scene] of Object.entries(sheet?.scenes || {})) {
    const at = `${sheetFile}: ${slug}`;
    const clash = lightingClash(scene);
    if (clash) gaps.push(`gap: ${at}: ${clash}`);
    const shots = Array.isArray(scene?.shots) ? scene.shots : [];
    const surfaceOf = (shot) => (filled(shot?.surface) ? String(shot.surface).trim() : filled(scene?.surface) ? String(scene.surface).trim() : undefined);
    // a scene whose every shot renders for a surface without story continuity (a product card, a cover) needs no story day, place or time
    const storyScene = sceneCarriesContinuity(scene, renderSurfaces);
    if (storyScene) for (const f of sceneRequired) if (!filled(scene?.[f])) failures.push(`${at}: missing ${f}. Fix: every scene header says ${sceneRequired.join(", ")}${f === "story_day" && dayKeys.length ? ` (story days: ${dayKeys.join(", ")})` : ""}${f === "location" && locations ? ` (locations: ${Object.keys(locations).join(", ")})` : ""}`);
    const day = scene?.story_day;
    const dayOk = filled(day) && !!days[day];
    if (filled(day) && !days[day]) failures.push(`${at}: story_day "${day}" is not a key of story_days in ${cardsFile}${dayKeys.length ? ` (${dayKeys.join(", ")})` : ""}. Fix: add it there with a label, or correct it here`);
    if (filled(scene?.location) && locations && !locations[scene.location]) failures.push(`${at}: location "${scene.location}" is not a key of locations (${Object.keys(locations).join(", ")}). Fix: add it to locations with its look, or correct it here`);
    const grades = sheet?.grades && typeof sheet.grades === "object" ? Object.keys(sheet.grades).filter((k) => !k.startsWith("_")) : [];
    if (filled(scene?.grade) && !grades.includes(scene.grade)) failures.push(`${at}: grade "${scene.grade}" is not a key of grades (${grades.join(", ") || "the sheet has none yet"}). Fix: add it to grades at the top of the sheet with its token names, or correct it here`);
    for (const p of listOf(scene?.lighting?.practicals)) propOk(p, at, "lighting.practicals");
    if (dayOk && day !== currentDay) startDay(day);
    const ensure = (id, where) => {
      if (state.has(id)) return state.get(id);
      const card = dayOk ? cardOf(id, day) : undefined;
      if (dayOk && !card) failures.push(`${where}: ${nameOf(id)} is in this shot but has no continuity card for ${day}. Fix: add cards.${id}.${day} to ${cardsFile} (${cardRequired.join(", ")} at least); nothing carries forward from an empty card`);
      const s = stateFromCard(card, outfitsOf(id));
      state.set(id, s);
      return s;
    };
    if (!shots.length) gaps.push(`gap: ${at}: has no shots yet`);
    const compiled = { slug, ...scalarsOf(scene), ...(scene?.lighting ? { lighting: scene.lighting } : {}), ...(scene?.grade ? { grade: scene.grade } : {}), day: dayOk ? days[day] : {}, place: locations?.[scene?.location] || {}, shots: [] };
    shots.forEach((shot, i) => {
      const shotId = filled(shot?.id) ? String(shot.id) : String(i + 1);
      const where = `${at}: shot ${shotId}`;
      // where will this picture be used? a declared render surface, named on the shot or on the scene header
      const sid = surfaceOf(shot);
      if (surfaceIds.length) {
        if (!sid) failures.push(`${where}: has no surface: where will this picture be used? Fix: set "surface" on the shot or on the scene header, one of ${surfaceIds.join(", ")}`);
        else if (!renderSurfaces[sid]) failures.push(`${where}: surface "${sid}" is not in render_surfaces (${surfaceIds.join(", ")}). Fix: add it to render_surfaces in ${registryFile} with its look rules, or correct it here`);
      } else if (sid) failures.push(`${where}: names surface "${sid}" but ${registryFile} declares no render_surfaces. Fix: declare render_surfaces there (name, style_lock, must_keep, exclude, size, no_text, hands_rule, why), or remove surface here`);
      const cast = [];
      (Array.isArray(shot?.characters) ? shot.characters : []).forEach((entry, j) => {
        const id = castId(entry, characters, index);
        const label = typeof entry === "string" ? entry : entry?.who;
        if (!id) { failures.push(`${where}: characters[${j}] "${label}" is no registry id, token or known name of ${story}. Fix: write {{<id>}} of an entry allowed in ${story}, or add the entry first`); return; }
        if (!allowed(characters[id], story)) failures.push(`${where}: "${label}" is ${nameOf(id)} of ${characters[id].story}, not a character of ${story}. Fix: add "${story}" to ${id}.also_in if it is the same person`);
        seen.push(id);
        cast.push({ id, entry: entry && typeof entry === "object" ? entry : {} });
      });
      const inShot = cast.map((c) => c.id);
      for (const c of cast) ensure(c.id, where);
      // changes first: a change is in force for the whole shot ("in this shot she has taken off the coat")
      const applied = [];
      (Array.isArray(shot?.changes) ? shot.changes : []).forEach((change, k) => {
        const cw = `${where}: changes[${k}]`;
        const who = castId(change?.who, characters, index);
        if (!who) { failures.push(`${cw}: who "${change?.who}" is no registry id, token or known name. Fix: "who": "{{<id>}}"`); return; }
        seen.push(who);
        if (!filled(change?.reason)) failures.push(`${cw}: the change for ${nameOf(who)} has no reason. Fix: add "reason": why it changes in this shot. A change is a decision; everything else carries forward on its own`);
        const touched = CHANGE_KEYS.filter((key) => change[key] !== undefined);
        if (!touched.length) failures.push(`${cw}: changes nothing. Fix: set one of ${CHANGE_KEYS.join(", ")}`);
        const s = ensure(who, cw);
        if (typeof change.wardrobe === "string") {
          const found = outfitOf(change.wardrobe, outfitsOf(who));
          applied.push({ who, kind: "wardrobe", to: found?.name || change.wardrobe.trim() });
          s.wardrobe = found ? found.layers : isNone(change.wardrobe) ? {} : { outfit: change.wardrobe.trim() };
          s.outfit = found ? found.id : "";
        }
        else if (change.wardrobe && typeof change.wardrobe === "object") {
          for (const [layer, value] of Object.entries(change.wardrobe)) {
            let from = s.wardrobe[layer];
            // a hood or cowl is worn on the coat's collar: taking off the coat takes the hood with it, unless the change sets the hood too
            if (layer === "outer" && isNone(value) && filled(s.wardrobe.hood_or_cowl) && change.wardrobe.hood_or_cowl === undefined) {
              if (filled(from)) from = `${from} with ${s.wardrobe.hood_or_cowl}`;
              delete s.wardrobe.hood_or_cowl;
            }
            if (isNone(value)) delete s.wardrobe[layer]; else s.wardrobe[layer] = String(value).trim();
            applied.push({ who, kind: "wardrobe", layer, from, to: isNone(value) ? undefined : String(value).trim() });
          }
        }
        if (filled(change.hair)) { applied.push({ who, kind: "hair", from: s.hair, to: String(change.hair).trim() }); s.hair = String(change.hair).trim(); }
        for (const key of ["accessories", "marks", "carries"]) {
          if (change[key] === undefined) continue;
          const add = listOf(change[key]?.add).filter((x) => key !== "carries" || propOk(x, cw, "carries.add"));
          const remove = listOf(change[key]?.remove);
          addAll(s[key], add);
          s[key] = removeAll(s[key], remove);
          for (const a of add) applied.push({ who, kind: key, add: a });
          for (const r of remove) applied.push({ who, kind: key, remove: r });
        }
        if (change.hands !== undefined) {
          const prop = String(change.hands).trim();
          const to = castId(change.to, characters, index);
          if (!to) failures.push(`${cw}: hands "${prop}" to "${change.to}", who is no registry id, token or known name. Fix: "to": "{{<id>}}"`);
          if (propOk(prop, cw, "hands")) {
            if (!s.carries.includes(prop)) failures.push(`${cw}: ${nameOf(who)} hands over "${prop}" but does not carry it here (carries: ${s.carries.join(", ") || "nothing"}). Fix: give it on cards.${who}.${day}, or hand it to ${nameOf(who)} in an earlier shot`);
            s.carries = removeAll(s.carries, [prop]);
            if (to) { seen.push(to); addAll(ensure(to, cw).carries, [prop]); }
            applied.push({ who, kind: "hands", prop, to });
          }
        }
      });
      // what each present character holds must be something they carry at this moment
      const people = cast.map((c) => {
        const s = state.get(c.id) || stateFromCard();
        const holding = listOf(c.entry.holding);
        for (const p of holding) {
          if (!propOk(p, where, "holding")) continue;
          if (!s.carries.includes(p)) failures.push(`${where}: ${nameOf(c.id)} holds "${p}", which the card for ${day} does not give ${nameOf(c.id)} and no earlier change handed over. Fix: add "${p}" to cards.${c.id}.${day}.carries in ${cardsFile}, or add a change { "who": "{{<id>}}", "hands": "${p}", "to": "{{${c.id}}}", "reason": "..." } in an earlier shot`);
        }
        const shotState = cloneState(s);
        const ov = c.entry.overrides;
        if (ov && typeof ov === "object" && !Array.isArray(ov)) {
          if (filled(ov.hair)) shotState.hair = String(ov.hair).trim();
          if (typeof ov.wardrobe === "string") {
            const found = outfitOf(ov.wardrobe, outfitsOf(c.id));
            shotState.wardrobe = found ? { ...found.layers } : isNone(ov.wardrobe) ? {} : { outfit: ov.wardrobe.trim() };
            shotState.outfit = found ? found.id : "";
          } else if (ov.wardrobe && typeof ov.wardrobe === "object") {
            for (const [layer, val] of Object.entries(ov.wardrobe)) {
              if (isNone(val)) delete shotState.wardrobe[layer];
              else shotState.wardrobe[layer] = String(val).trim();
            }
          }
          if (Array.isArray(ov.accessories)) shotState.accessories = listOf(ov.accessories);
          if (Array.isArray(ov.marks)) shotState.marks = listOf(ov.marks);
          if (filled(ov.expression)) shotState.expression = String(ov.expression).trim();
        }
        return { id: c.id, ...scalarsOf(Object.fromEntries(Object.entries(c.entry).filter(([k]) => k !== "who" && k !== "overrides"))), holding, state: shotState };
      });
      const props = listOf(shot?.props).filter((p) => propOk(p, where, "props"));
      const film = filmOf(shot, where, inShot);
      cutShots.push({ key: `${slug}/${shotId}`, where, ...film.entry });
      compiled.shots.push({ id: shotId, index: i, ...scalarsOf(Object.fromEntries(Object.entries(shot || {}).filter(([k]) => k !== "id"))), surface: sid, continuity: surfaceCarriesContinuity(sid, renderSurfaces), characters: people, props, changes: applied, in_shot: inShot, first_of_day: dayOk && i === 0 && compiled.shots.length === 0 && Object.values(scenes).every((sc) => sc.story_day !== day), ...film.out });
    });
    scenes[slug] = compiled;
  }
  // the cut: edit.order when the sheet gives one (the edit decision list), else every shot with timing in reading order
  const byKey = new Map(cutShots.map((s) => [s.key, s]));
  let cut = cutShots.filter((s) => s.film);
  if (Array.isArray(edit.order)) {
    const used = new Set();
    cut = [];
    edit.order.forEach((key, i) => {
      const s = byKey.get(key);
      if (!s) { failures.push(`${sheetFile}: edit.order[${i}] "${key}" names no shot of this sheet. Fix: write <scene>/<shot id> of a real shot (such as ${cutShots[0]?.key || "scene-01/1a"}), or remove it`); return; }
      if (used.has(key)) { failures.push(`${sheetFile}: edit.order[${i}] "${key}" is already in the cut. Fix: a shot has one place in the cut; remove the repeat, or make a new shot`); return; }
      used.add(key);
      cut.push(s);
    });
    for (const s of cutShots) if (s.film && !used.has(s.key)) gaps.push(`gap: ${s.where}: has timing but is not in edit.order, so it is not in the cut. Add "${s.key}" to edit.order, or take out its timing`);
  }
  // in the cut, each shot starts on the frame the shot before it ends on
  for (let i = 1; i < cut.length; i++) {
    const [a, b] = [cut[i - 1], cut[i]];
    if (!a.tc || !b.tc) continue;
    if (a.tc.fps !== b.tc.fps || a.tc.drop !== b.tc.drop) { failures.push(`${b.where}: its timecode counts at ${b.tc.fps}${b.tc.drop ? " drop-frame" : ""} but ${a.key} before it counts at ${a.tc.fps}${a.tc.drop ? " drop-frame" : ""}. Fix: set edit.frame_rate, so the whole cut counts at one rate, and use one kind of timecode`); continue; }
    const step = b.tc.in - a.tc.out;
    if (step > 0) failures.push(`${b.where}: tc_in ${b.tc.in_label} leaves a gap of ${step} frame(s) after ${a.key}, which ends at ${a.tc.out_label}. Fix: set tc_in to ${a.tc.out_label}; a shot's out point is the first frame of the next shot`);
    if (step < 0) failures.push(`${b.where}: tc_in ${b.tc.in_label} overlaps ${a.key}, which ends at ${a.tc.out_label}, by ${-step} frame(s). Fix: set tc_in to ${a.tc.out_label}; a shot's out point is the first frame of the next shot`);
  }
  // the runtime is summed here, never typed (AGENTS.md, Ethos 16), and compared with the aim
  const timed = cut.filter((s) => s.duration !== undefined);
  const runtime = round3(timed.reduce((sum, s) => sum + s.duration, 0));
  const target = edit.target_runtime_s;
  if (typeof target === "number") {
    if (!cut.length) gaps.push(`gap: ${sheetFile}: edit.target_runtime_s is ${target} s but no shot has timing yet, so there is no runtime to compare`);
    else if (timed.length < cut.length) gaps.push(`gap: ${sheetFile}: the runtime cannot be summed: ${cut.filter((s) => s.duration === undefined).map((s) => s.key).join(", ")} ${cut.length - timed.length > 1 ? "have" : "has"} no duration_s or tc_in and tc_out`);
    else if (Math.abs(runtime - target) > EPSILON) gaps.push(`gap: ${sheetFile}: the shots in the cut run ${runtime} s, ${round3(Math.abs(runtime - target))} s ${runtime > target ? "over" : "under"} edit.target_runtime_s (${target} s). Trim or add shots, or change the target`);
  }
  return { failures, gaps, scenes, ids: [...new Set(seen)], labels: seen.length, film: { cut: cut.map((s) => s.key), runtime_s: timed.length === cut.length ? runtime : undefined } };
}

// ---- the model sheet: what a judge model must see in every picture of a character ----
export const MODEL_SHEET_CONFIG_PATH = path.join(SCRIPTS_DIR, "model-sheet.config.json");
export const MODEL_SHEET_FACT_FIELDS = ["face", "skin", "hair", "body", "signature_items", "never"];

/** Which fields of an entry's model sheet are still unknown, and whether the sheet and the pronouns are complete. */
export function modelSheetStatus(entry) {
  const sheet = entry.model_sheet;
  if (!sheet) return { present: false, complete: false, unknown: ["model_sheet"] };
  const unknown = ["anchors", ...MODEL_SHEET_FACT_FIELDS].filter((k) => sheet[k] === "unknown" || sheet[k] === undefined);
  if (entry.pronouns === undefined || entry.pronouns === "unknown") unknown.push("pronouns");
  return { present: true, complete: unknown.length === 0, unknown };
}

/**
 * A model sheet line must be something a vision model can answer yes or no to from a picture: no mood words
 * (model-sheet.config.json), no names (write {{id}}), one fact short enough to check. Sources and pronoun sources must
 * exist; a missing anchor image is a gap; an unknown field needs a todo line and is reported as a gap.
 */
export function checkModelSheet(id, entry, { root, file, labels = [], config } = {}) {
  const failures = [], gaps = [];
  const sheet = entry.model_sheet;
  const pron = entry.pronouns;
  if (pron && typeof pron === "object" && pron.source && !fs.existsSync(fromRoot(root, pron.source.split("#")[0]))) failures.push(`${file}: ${id}.pronouns.source ${pron.source} does not exist. Fix: point it at the canon file that states the pronouns`);
  if (sheet && pron === undefined) failures.push(`${file}: ${id} has a model_sheet but no pronouns. Fix: copy them from canon with a source, or write "pronouns": "unknown"`);
  if (pron === "unknown") gaps.push(`gap: ${id}.pronouns is unknown (canon does not state them)`);
  if (!sheet || typeof sheet !== "object") return { failures, gaps };
  const cfg = config || readJson(MODEL_SHEET_CONFIG_PATH);
  const moods = (cfg.non_visual_words || []).map((w) => [w, new RegExp(`(^|[^A-Za-z])${escapeRe(w)}([^A-Za-z]|$)`, "i")]);
  const names = labels.filter((l) => l && l.length > 1).map((l) => [l, new RegExp(`(^|[^A-Za-z])${escapeRe(l)}([^A-Za-z]|$)`)]);
  const max = cfg.max_chars || 220;
  for (const source of sheet.sources || []) if (!fs.existsSync(fromRoot(root, source.split("#")[0]))) failures.push(`${file}: ${id}.model_sheet source ${source} does not exist. Fix: correct the path; every fact must come from a canon file`);
  const unknown = [];
  if (sheet.anchors === "unknown") unknown.push("anchors");
  else for (const img of Array.isArray(sheet.anchors) ? sheet.anchors : []) {
    if (!(cfg.image_extensions || []).some((ext) => img.toLowerCase().endsWith(ext))) failures.push(`${file}: ${id}.model_sheet.anchors "${img}" is not a picture (${(cfg.image_extensions || []).join(", ")}). Fix: list approved reference images only`);
    else if (!fs.existsSync(fromRoot(root, img))) gaps.push(`gap: ${id}.model_sheet.anchors ${img} is not on disk here (generated images are often untracked)`);
  }
  for (const field of MODEL_SHEET_FACT_FIELDS) {
    const value = sheet[field];
    if (value === "unknown") { unknown.push(field); continue; }
    (Array.isArray(value) ? value : []).forEach((line, i) => {
      const at = `${file}: ${id}.model_sheet.${field}[${i}]`;
      if (typeof line !== "string") return;
      if (line.length > max) failures.push(`${at} is ${line.length} characters (limit ${max}). Fix: split it into one visible fact per line`);
      for (const [w, re] of moods) if (re.test(line)) failures.push(`${at} says "${w}", which a vision model cannot see in a picture. Fix: write what the eye sees, or drop the word (list: scripts/model-sheet.config.json)`);
      const bare = line.replace(TOKEN, " ");
      for (const [n, re] of names) if (re.test(bare)) { failures.push(`${at} names "${n}". Fix: write the {{id}} token`); break; }
    });
  }
  if (unknown.length) {
    if (!(sheet.todo || []).length) failures.push(`${file}: ${id}.model_sheet has unknown field(s) ${unknown.join(", ")} but no todo. Fix: add a todo line per unknown field saying which canon is silent`);
    gaps.push(`gap: ${id}.model_sheet unknown: ${unknown.join(", ")}`);
  }
  return { failures, gaps };
}

/** Enforce spine vs. log vs. derived boundary using forbidden-key lists from character-spine.config.json (T-014). */
export function checkSpineLogDerivedBoundary(registry, cfg = readSpineConfig().boundary) {
  const failures = [];
  const file = registry?._file || "character-registry.json";
  const forbiddenMaster = new Set(cfg?.forbidden_master_keys || []);
  const forbiddenDerived = new Set(cfg?.forbidden_derived_log_keys || []);
  for (const key of Object.keys(registry || {})) {
    if (!key.startsWith("_") && forbiddenMaster.has(key)) {
      failures.push(`${file}: top-level key "${key}" belongs to logs or derived runtime state, not the master registry. Fix: move "${key}" to its own log or derived file`);
    }
  }
  for (const [id, rawEntry] of Object.entries(registry?.characters || {})) {
    if (!rawEntry || typeof rawEntry !== "object") continue;
    for (const key of Object.keys(rawEntry)) {
      if (forbiddenMaster.has(key)) {
        failures.push(`${file}: ${id}.${key} belongs to logs or derived runtime state, not the master record. Fix: remove "${key}" from character-registry.json`);
      }
    }
    if (rawEntry.identity && typeof rawEntry.identity === "object") {
      for (const key of Object.keys(rawEntry.identity)) {
        if (forbiddenMaster.has(key)) {
          failures.push(`${file}: ${id}.identity.${key} belongs to logs or derived runtime state, not the master identity. Fix: remove "${key}" from identity`);
        }
      }
    }
    if (rawEntry.derived && typeof rawEntry.derived === "object") {
      for (const key of Object.keys(rawEntry.derived)) {
        if (forbiddenDerived.has(key)) {
          failures.push(`${file}: ${id}.derived.${key} is a runtime log key inside derived. Fix: keep logs separate from derived spine fields`);
        }
      }
    }
  }
  return failures;
}

/** Check tracked files for Unicode NFC + case-folding collisions and block private paths on live surfaces (T-018). */
export function checkPathSafetyAndPrivateRecords(root, registry, surfaces, cfg = readSpineConfig().boundary) {
  const failures = [];
  const file = registry?._file || "character-registry.json";
  const tracked = textFiles(root);
  const seenFolded = new Map();
  for (const rel of tracked) {
    const folded = rel.normalize("NFC").toLowerCase();
    const prev = seenFolded.get(folded);
    if (prev && prev !== rel) {
      failures.push(`${file}: path collision under Unicode NFC/case-folding between "${prev}" and "${rel}". Fix: rename one file so paths are distinct on case-insensitive filesystems`);
    } else {
      seenFolded.set(folded, rel);
    }
  }
  const privatePrefixes = (cfg?.private_path_prefixes || []).map((p) => String(p).replace(/\\/g, "/"));
  const privateRecords = new Set();
  if (Array.isArray(registry?.records)) {
    for (const r of registry.records) if (typeof r === "string") privateRecords.add(r.replace(/\\/g, "/"));
  } else if (registry?.records && typeof registry.records === "object") {
    for (const r of Object.values(registry.records)) if (typeof r === "string") privateRecords.add(r.replace(/\\/g, "/"));
  }
  const checkLivePath = (rel, label) => {
    const norm = String(rel || "").replace(/\\/g, "/");
    if (privatePrefixes.some((p) => norm.startsWith(p)) || privateRecords.has(norm)) {
      failures.push(`${file}: ${label} "${rel}" points into a private or scratch path. Fix: move public data out of private/scratch storage or remove it from live surfaces`);
    }
  };
  for (const s of surfaces || []) {
    if (!s.error && s.file) checkLivePath(s.file, "surface");
  }
  for (const t of registry?.render_templates || []) checkLivePath(t, "render_templates");
  return failures;
}

// ---- the check ----
export function checkRegistry(registry) {
  const failures = [];
  const gaps = [];
  const root = registry._root;
  const spineCfg = readSpineConfig();
  const schemaPath = registry.registry_version === 2 ? SCHEMA_V2_PATH : SCHEMA_PATH;
  const schema = readJson(schemaPath);
  const bare = Object.fromEntries(Object.entries(registry).filter(([k]) => !k.startsWith("_") || k === "_about"));
  const plainSchema = (p) => {
    const bad = p.match(/^\$\.characters: unknown field (.+?) \(ids are lower-case, digits and hyphens\)$/);
    if (bad) {
      const fixed = bad[1].trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      return `character id "${bad[1]}" is not allowed: an id uses only lower-case letters, digits and hyphens. Fix: change it to "${fixed}" in the registry, and write {{${fixed}}} in your scenes`;
    }
    const m = p.match(/^\$\.characters\.([^.\[]+)(?:\.identity)?\.([A-Za-z_]+): (.*)$/);
    if (!m) return p.startsWith("$.render_surfaces.") ? explainSchemaProblem(p, { schema, data: bare }) : p;
    const hint = m[2] === "kind" ? ' Most characters are "person", animals and robots included; "companion" also needs a species list in the registry' : "";
    return `character "${m[1]}", field "${m[2]}": ${m[3]}.${hint}`;
  };
  for (const problem of validate(schema, bare)) failures.push(`${registry._file}: ${plainSchema(problem)}`);
  failures.push(...checkSpineLogDerivedBoundary(registry, spineCfg.boundary));
  const characters = normalizeCharacters(registry.characters || {});
  const { index, failures: indexFailures, retired } = buildIndex(registry);
  failures.push(...indexFailures);
  const liveLabels = [...index.values()].map((v) => v.label).sort((a, b) => b.length - a.length);
  const used = new Map(Object.keys(characters).map((id) => [id, 0]));
  const stats = { entries: Object.keys(characters).length, labels: 0, surfaces: 0 };
  const touch = (id) => used.set(id, (used.get(id) || 0) + 1);

  // entry-level facts
  for (const [id, entry] of Object.entries(characters)) {
    for (const member of entry.members || []) if (!characters[member]) failures.push(`${registry._file}: ${id} lists member ${member}, which is not an entry`);
    if (entry.kind === "group" && !(entry.members || []).length) failures.push(`${registry._file}: group ${id} has no members`);
    for (const source of entry.sources || []) {
      const file = fromRoot(root, source.split("#")[0]);
      if (!fs.existsSync(file)) failures.push(`${registry._file}: ${id} source ${source} does not exist. Fix: correct the path or remove it`);
    }
    if (entry.kind === "companion") {
      if (!entry.species) failures.push(`${registry._file}: ${id} is a companion with no species. Fix: set species to a key of the registry's species map (${Object.keys(registry.species || {}).join(", ") || "add the map first"})`);
      else if (!(registry.species || {})[entry.species]) failures.push(`${registry._file}: ${id}.species "${entry.species}" is not a key of the species map. Fix: add it with its words, or use an existing one`);
    }
    if (entry.born !== undefined && entry.ages) {
      for (const [year, age] of Object.entries(entry.ages)) {
        const expected = Number(year) - entry.born;
        if (age !== expected && age !== expected - 1) failures.push(`${registry._file}: ${id} is ${age} in ${year} but born ${entry.born} (that is ${expected - 1} or ${expected}). Fix: correct born or the age`);
      }
    }
    // a form is a string, or a contextual form picked by a field of the unit being resolved
    for (const [form, value] of Object.entries(entry.forms || {})) {
      if (typeof value === "string") continue;
      const ok = value && typeof value === "object" && typeof value.by === "string" && value.by && value.values && typeof value.values === "object" && Object.values(value.values).every((t) => typeof t === "string" && t);
      if (!ok) failures.push(`${registry._file}: ${id}.forms.${form} must be a string or { "by": "<field>", "values": { "<value>": "<text>", "default": "<text>" } }`);
    }
    const sheet = checkModelSheet(id, entry, { root, file: registry._file, labels: liveLabels });
    failures.push(...sheet.failures);
    gaps.push(...sheet.gaps);
    // the spine: the one home of the body, marks, devices, outfits and reference pictures (scripts/character-spine.mjs)
    const spine = checkSpine(id, entry, { root, file: registry._file, policy: registry.spine_policy });
    failures.push(...spine.failures);
    gaps.push(...spine.gaps);
    if (entry.anchor?.image && !fs.existsSync(fromRoot(root, entry.anchor.image))) gaps.push(`gap: ${id}.anchor.image ${entry.anchor.image} is not on disk here (generated images are often untracked); the registry still records which image is the anchor`);
  }

  const surfaces = surfacesOf(registry);
  failures.push(...checkPathSafetyAndPrivateRecords(root, registry, surfaces, spineCfg.boundary));
  const schemaSurfaceTypes = new Set([
    ...(readJson(SCHEMA_PATH).properties?.surfaces?.items?.properties?.type?.enum || []),
    "continuity",
  ]);
  const sceneSlugs = new Map(); // story -> Set(slug)
  const resolvedBy = []; // { id, surface }
  // a story's continuity card, for cast fields that hold card keys (the look units of a story) instead of names
  const cardFiles = new Map(surfaces.filter((s) => s.type === "continuity").map((s) => [s.story, fromRoot(root, s.file)]));
  const cards = new Map();
  const cardOf = (storyId) => {
    if (!cards.has(storyId)) { const f = cardFiles.get(storyId); cards.set(storyId, f && fs.existsSync(f) ? readJson(f) : null); }
    return cards.get(storyId);
  };
  const resolveRef = (label, storyId, extraSplit) => {
    const clean = cleanLabel(label);
    if (characters[clean]) return { ids: [clean], unresolved: [] };                       // a registry id
    const card = storyId ? cardOf(storyId) : null;
    const member = card?.characters?.[clean];
    if (member) {                                                                           // a continuity-card key
      const owner = Object.entries(characters).find(([, e]) => (e.continuity_ids || []).includes(clean) && allowed(e, storyId));
      if (owner) return { ids: [owner[0]], unresolved: [] };
      if (typeof member.scene_name === "string") return resolve(index, member.scene_name, extraSplit);
    }
    return resolve(index, label, extraSplit);
  };
  const storyText = (text, storyId, where) => { for (const p of storyTextProblems(registry, text, storyId, liveLabels)) failures.push(`${where}: ${p}`); };
  for (const surface of surfaces) {
    if (surface.error) { failures.push(surface.error); continue; }
    if (!schemaSurfaceTypes.has(surface.type)) {
      failures.push(`${registry._file}: surface "${surface.file}" has unknown type "${surface.type}". Fix: use one of ${[...schemaSurfaceTypes].join(", ")}`);
      continue;
    }
    const file = fromRoot(root, surface.file);
    if (!pathExistsFailClosed(file)) { failures.push(`${registry._file}: surface ${surface.file} does not exist. Fix: correct the path`); continue; }
    stats.surfaces += 1;
    const extraSplit = surface.split || [];
    const seen = (label, where) => {
      stats.labels += 1;
      const { ids, unresolved } = resolveRef(label, surface.story, extraSplit);
      for (const u of unresolved) failures.push(`${surface.file}: ${where}: unknown name "${u}". ${fixForUnknown(u, surface)}`);
      for (const id of ids) {
        touch(id);
        const entry = characters[id];
        if (!allowed(entry, surface.story)) {
          failures.push(`${surface.file}: ${where}: "${cleanLabel(label)}" is ${entry.name} of ${entry.story}, not a character of ${surface.story}. Fix: rename this one, or add "${surface.story}" to ${id}.also_in if it is the same person`);
        }
        resolvedBy.push({ id, surface: surface.story });
      }
      for (const { id, form } of retired) {
        if (cleanLabel(label).toLowerCase() === form.toLowerCase()) failures.push(`${surface.file}: ${where}: "${form}" is retired (${id}). Fix: use ${characters[id].name}`);
      }
    };
    if (surface.type === "scenes") {
      const json = readJson(file);
      const names = loadNames(root);
      const scenes = scenesIn(surface, json).map(([slug, scene]) => {
        try { return [slug, names.resolveDeep(scene, surface.story)]; }
        catch (e) { failures.push(`${surface.file}: ${slug}: ${e.message.replace(/^names: /, "")}. Fix: use a registry id or a card key of ${surface.story}`); return [slug, scene]; }
      });
      sceneSlugs.set(surface.story, new Set([...(sceneSlugs.get(surface.story) || []), ...scenes.map(([slug]) => slug)]));
      for (const [slug, scene] of scenes) {
        for (const { label, where } of labelsOfScene(surface, scene)) seen(label, `${slug}.${where}`);
        if (surface.prose) storyText(scannedStrings(scene, surface.skip_keys || []).join("\n"), surface.story, `${surface.file}: ${slug}`);
        // a field lives once: a key another file owns may not be copied here
        for (const rule of surface.forbid_keys || []) {
          if (walk(scene, rule.key).length) failures.push(`${surface.file}: ${slug}: holds "${rule.key}", which ${rule.owner} owns${rule.why ? ` (${rule.why})` : ""}. Fix: delete it here; the builder reads ${rule.key} from ${rule.owner}`);
        }
        // declared vocabularies may not mix: a scene labelled morning does not describe lamplight
        markerProblems(surface, scene, slug, failures, gaps);
      }
    } else if (surface.type === "continuity-cards" || surface.type === "shot-sheet") {
      // read and carried per story once every surface is known: see continuityStories() below the loop
    } else if (surface.type === "names") {
      const json = readJson(file);
      for (const spec of surface.paths || []) {
        for (const { value, where } of walk(json, spec)) if (typeof value === "string") seen(value, where);
      }
    } else if (surface.type === "headings") {
      const result = headingLabels(surface, fs.readFileSync(file, "utf8"));
      if (result.error) { failures.push(result.error); continue; }
      for (const { label, where } of result.labels) seen(label, where);
    } else if (surface.type === "continuity") {
      const continuity = readJson(file);
      const linked = new Map();
      for (const [id, entry] of Object.entries(characters)) for (const cid of entry.continuity_ids || []) if (entry.story === surface.story) linked.set(cid, id);
      for (const [cid, character] of Object.entries(continuity.characters || {})) {
        const name = character?.scene_name;
        if (!name) { failures.push(`${surface.file}: characters.${cid} has no scene_name`); continue; }
        stats.labels += 1;
        const { ids, unresolved } = resolve(index, name, extraSplit);
        for (const u of unresolved) failures.push(`${surface.file}: characters.${cid}.scene_name: unknown name "${u}". ${fixForUnknown(u, surface)}`);
        for (const id of ids) {
          touch(id);
          if (!allowed(characters[id], surface.story)) failures.push(`${surface.file}: characters.${cid}.scene_name "${name}" is ${characters[id].name} of ${characters[id].story}, not of ${surface.story}. Fix: rename, or add also_in`);
          if (linked.get(cid) !== id) gaps.push(`gap: ${surface.file}: characters.${cid} resolves to ${id} but ${id}.continuity_ids does not list "${cid}"`);
        }
      }
      for (const [cid, id] of linked) if (!continuity.characters?.[cid]) failures.push(`${registry._file}: ${id}.continuity_ids lists "${cid}", which is not in ${surface.file}. Fix: correct the id`);
      try { storyText(scannedStrings(loadNames(root).resolveDeep(continuity, surface.story), surface.skip_keys || []).join("\n"), surface.story, surface.file); }
      catch (e) { failures.push(`${surface.file}: ${e.message}`); }
    } else if (surface.type === "prose") {
      // story-scoped prose data (pack records, art inventories): each entry's story comes from a field or its key
      const json = readJson(file);
      const names = loadNames(root);
      const holder = surface.root ? walk(json, surface.root)[0]?.value : json;
      if (!holder || typeof holder !== "object") { failures.push(`${surface.file}: root ${surface.root || "$"} is not an object`); continue; }
      for (const [key, entry] of Object.entries(holder)) {
        if (key.startsWith("_")) continue;
        const pick = surface.story_field ? entry?.[surface.story_field] : key;
        const storyId = (surface.stories || {})[pick];
        if (!storyId) continue;
        let resolved; // the entry holds {{id}} tokens; the names are rendered for the story before the scan, so a wrong-story token still fails
        try { resolved = names.resolveDeep(entry, storyId); } catch (e) { failures.push(`${surface.file}: ${key}: ${e.message}`); continue; }
        storyText(scannedStrings(resolved, surface.skip_keys || []).join("\n"), storyId, `${surface.file}: ${key}`);
        for (const rule of surface.forbid_keys || []) {
          if (walk(entry, rule.key).length) failures.push(`${surface.file}: ${key}: holds "${rule.key}", which ${rule.owner} owns${rule.why ? ` (${rule.why})` : ""}. Fix: delete it here; the builder reads ${rule.key} from ${rule.owner}`);
        }
      }
    }
  }
  // continuity cards and shot sheets, per story: the cards start each story day, the sheet carries state shot by shot
  for (const pair of continuityStories(surfaces)) {
    const cardsAbs = pair.cards && fromRoot(root, pair.cards.file);
    const sheetAbs = pair.sheet && fromRoot(root, pair.sheet.file);
    if (pair.sheet && !pair.cards) failures.push(`${registry._file}: the shot-sheet surface ${pair.sheet.file} (${pair.story}) has no continuity-cards surface for the same story. Fix: declare { "type": "continuity-cards", "file": "<cards.json>", "story": "${pair.story}" }; the sheet carries what the cards start`);
    if ((cardsAbs && !fs.existsSync(cardsAbs)) || (sheetAbs && !fs.existsSync(sheetAbs))) continue; // the missing file is already a failure
    let cards = null, sheet = null;
    try { cards = cardsAbs ? readJson(cardsAbs) : null; sheet = sheetAbs ? readJson(sheetAbs) : null; } catch (e) { failures.push(`${pair.story}: ${e.message}`); continue; }
    if (cards) for (const p of validate(readJson(CARDS_SCHEMA_PATH), withoutNotes(cards))) failures.push(`${pair.cards.file}: ${p}`);
    if (sheet) {
      const sheetSchema = readJson(SHOT_SHEET_SCHEMA_PATH), bareSheet = withoutNotes(sheet);
      for (const p of validate(sheetSchema, bareSheet)) failures.push(`${pair.sheet.file}: ${explainSchemaProblem(p, { schema: sheetSchema, data: bareSheet })}`);
    }
    let outfits = {};
    if (pair.cards && filled(pair.cards.wardrobe)) {
      try {
        const wardrobe = readWardrobe(root, pair.cards);
        for (const p of validate(readJson(WARDROBE_SCHEMA_PATH), withoutNotes(wardrobe.data))) failures.push(`${wardrobe.file}: ${p}`);
        for (const id of Object.keys(wardrobe.data.characters || {})) if (!characters[id]) failures.push(`${wardrobe.file}: characters.${id} is no registry id. Fix: use an id from ${path.basename(registry._file)} (${Object.keys(characters).join(", ")})`);
        outfits = wardrobe.data.characters || {};
      } catch (e) { failures.push(e.message); }
    }
    const carried = carryContinuity({ cards, sheet, characters, index, story: pair.story, cardsFile: pair.cards?.file, sheetFile: pair.sheet?.file, cardRequired: pair.cards?.required || CARD_REQUIRED, sceneRequired: pair.sheet?.required || SCENE_REQUIRED, renderSurfaces: registry.render_surfaces, registryFile: path.basename(registry._file), outfits, copyOf: copyReader(root) });
    failures.push(...carried.failures);
    gaps.push(...carried.gaps);
    stats.labels += carried.labels;
    for (const id of carried.ids) touch(id);
    const names = loadNames(root);
    if (cards) {
      try { storyText(scannedStrings(names.resolveDeep(cards, pair.story), pair.cards.skip_keys || []).join("\n"), pair.story, pair.cards.file); }
      catch (e) { failures.push(`${pair.cards.file}: ${e.message.replace(/^names: /, "")}`); }
    }
    if (sheet) {
      // the story's scene file, when it has one: the sheet plans the picture, the scene holds the page, and they must agree
      const storyScenes = new Map();
      for (const s of surfaces) {
        if (s.error || s.type !== "scenes" || s.story !== pair.story || !fs.existsSync(fromRoot(root, s.file))) continue;
        for (const [slug, sc] of scenesIn(s, readJson(fromRoot(root, s.file)))) storyScenes.set(slug, { scene: sc, file: s.file });
      }
      for (const [slug, scene] of Object.entries(sheet.scenes || {})) {
        let resolved = scene;
        try { resolved = names.resolveDeep(scene, pair.story); }
        catch (e) { failures.push(`${pair.sheet.file}: ${slug}: ${e.message.replace(/^names: /, "")}. Fix: use a registry id or a card key of ${pair.story}`); }
        storyText(scannedStrings(resolved, pair.sheet.skip_keys || []).join("\n"), pair.story, `${pair.sheet.file}: ${slug}`);
        markerProblems(pair.sheet, resolved, slug, failures, gaps);
        const link = typeof scene?.scene === "string" && scene.scene ? scene.scene : slug;
        const linked = storyScenes.get(link);
        if (storyScenes.size && !linked && sceneCarriesContinuity(scene, registry.render_surfaces)) gaps.push(`gap: ${pair.sheet.file}: ${slug}: no scene "${link}" in the story's scene file (${[...new Set([...storyScenes.values()].map((v) => v.file))].join(", ")}, where the story's words live); the sheet plans a scene the story does not have yet. That is fine while you plan: add the scene there when you write its words`);
        if (linked) for (const f of ["time_of_day", "story_day", "stage"]) {
          if (scene?.[f] !== undefined && linked.scene?.[f] !== undefined && String(scene[f]) !== String(linked.scene[f])) failures.push(`${pair.sheet.file}: ${slug}: ${f} "${scene[f]}" but ${linked.file} says "${linked.scene[f]}". Fix: one of them is wrong; the picture follows the sheet, the page follows the scene, and they must agree`);
        }
      }
    }
  }
  // every tracked text file outside records: a retired name must not come back anywhere live
  const tokens = tokenSourceProblems(registry, surfaces, root);
  failures.push(...tokens.failures);
  stats.token_sources = tokens.sources;
  // render surfaces: a rule phrase is written once, in the registry; a template or token source that retypes it fails
  const rules = renderPhraseProblems(registry, surfaces, root);
  failures.push(...rules.failures);
  stats.render_surfaces = rules.surfaces;
  stats.templates = rules.templates;
  const repo = scanRepo(registry, surfaces.filter((s) => !s.error).map((s) => fromRoot(root, s.file)));
  failures.push(...repo.failures);
  stats.files = repo.scanned;
  // coverage: a file that is no surface, token source, record or ignored path, and still names a character, is reported
  const coverage = coverageProblems(registry, surfaces, root);
  (registry.coverage?.strict ? failures : gaps).push(...coverage.problems.map((p) => (registry.coverage?.strict ? p : `gap: ${p}`)));
  stats.unclassified = coverage.unclassified;
  for (const [id, entry] of Object.entries(characters)) {
    if (entry.first_appearance && sceneSlugs.has(entry.story) && !sceneSlugs.get(entry.story).has(entry.first_appearance)) {
      failures.push(`${registry._file}: ${id}.first_appearance "${entry.first_appearance}" is not a scene of ${entry.story}. Fix: use a scene slug`);
    }
    if (!used.get(id) && entry.kind !== "group" && !entry.prose_only) gaps.push(`gap: ${id} (${entry.name}) appears on no surface`);
  }
  // known problems (someone else's file, a decision pending) print as gaps while they are listed, with the task that owns them
  const kept = [];
  const matched = new Set();
  for (const f of failures) {
    const k = (registry.known || []).find((k) => f.startsWith(k.file) && f.includes(k.text));
    if (k) { matched.add(k); gaps.push(`gap (known, ${k.owner}, ${k.task}, ${k.date}): ${f}`); } else kept.push(f);
  }
  for (const k of registry.known || []) if (!matched.has(k)) gaps.push(`gap: known entry ${k.file} "${k.text}" matches nothing now; remove it from known`);
  const diagnostics = kept.map((f) => classifyFailure(f, spineCfg.diagnostics));
  return { failures: kept, gaps, stats, index, diagnostics };
}

/** Stub entries for every label the registry cannot resolve, for a repo adopting the skill. */
export function suggest(registry) {
  const { index } = buildIndex(registry);
  const stubs = {};
  for (const surface of surfacesOf(registry)) {
    if (surface.error || ["continuity", "continuity-cards", "shot-sheet"].includes(surface.type)) continue;
    const file = fromRoot(registry._root, surface.file);
    if (!fs.existsSync(file)) continue;
    const add = (label) => {
      const { unresolved } = resolve(index, label, surface.split || []);
      for (const u of unresolved) {
        const id = u.toLowerCase().replace(/\s*\([^()]*\)\s*$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "unnamed";
        stubs[id] ||= { name: u.replace(/\s*\([^()]*\)\s*$/, ""), kind: "person", story: surface.story, role: "UNKNOWN", aliases: [] };
        if (u !== stubs[id].name && !stubs[id].aliases.includes(u)) stubs[id].aliases.push(u);
      }
    };
    if (surface.type === "scenes") for (const [, scene] of scenesIn(surface, readJson(file))) for (const { label } of labelsOfScene(surface, scene)) add(label);
    if (surface.type === "names") for (const spec of surface.paths || []) for (const { value } of walk(readJson(file), spec)) if (typeof value === "string") add(value);
    if (surface.type === "headings") { const r = headingLabels(surface, fs.readFileSync(file, "utf8")); for (const { label } of r.labels || []) add(label); }
  }
  return stubs;
}

export function writeJsonLike(file, value, sample) {
  const second = String(sample || "").split("\n")[1] || "  ";
  const indent = second.match(/^\s*/)[0].length || 2;
  fs.writeFileSync(file, JSON.stringify(value, null, indent) + "\n");
}
