/**
 * spine.mjs: opens every source once, builds the index, and hands out one object to all callers.
 *
 * What this is: the entry point for scripts that need canon, the registry, the plates, the index or a record read.
 * Why it exists: so no consumer reads five files on its own and disagrees with the next consumer.
 * How to use it: import { open, readFacts } from "../core/spine.mjs"; const spine = open(root, { asOf }).
 * Next step: run node scripts/spine.mjs status, then reindex, to see what the spine holds.
 */
import fs from "node:fs";
import path from "node:path";
import { loadRegistry } from "./registry.mjs";
import { loadCanon } from "./canon.mjs";
import { buildIndex, isStale } from "./index.mjs";

export const MAX_AS_OF = { chapter: Number.MAX_SAFE_INTEGER, scene: Number.MAX_SAFE_INTEGER };
export const RECORD_PATHS = {
  props: path.join("registry", "props.json"),
  facts: path.join("registry", "facts.json"),
  timeline: path.join("registry", "timeline.json"),
  knowledge: path.join("registry", "knowledge"),
  world: path.join("registry", "world"),
};

/** Deep-freeze an object graph so gates cannot mutate a shared snapshot. */
function deepFreeze(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const prop of Object.values(value)) deepFreeze(prop);
  return Object.freeze(value);
}

function tryReadJson(file) {
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    const wrapped = new Error(`${file} is not valid JSON (${error.message}). Fix: correct the JSON.`);
    wrapped.exitCode = 1;
    throw wrapped;
  }
}

/** Load immutable raw snapshots of all record authorities once at open(). */
function loadSnapshots(root) {
  const knowledgeDir = path.join(root, RECORD_PATHS.knowledge);
  const worldDir = path.join(root, RECORD_PATHS.world);
  const proposalsDir = path.join(root, "proposals");
  const knowledge = fs.existsSync(knowledgeDir)
    ? listJsonFiles(knowledgeDir)
      .filter((file) => !/README/i.test(file))
      .map((file) => ({ rel: path.relative(root, file).split(path.sep).join("/"), record: readRecord(file, "knowledge") }))
    : null;
  const world = fs.existsSync(worldDir)
    ? listJsonFiles(worldDir)
      .filter((file) => !/README/i.test(file))
      .map((file) => ({ rel: path.relative(root, file).split(path.sep).join("/"), record: readRecord(file, "world") }))
    : null;
  const proposals = fs.existsSync(proposalsDir)
    ? fs.readdirSync(proposalsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
      .map((entry) => path.join(proposalsDir, entry.name))
      .sort()
      .map((file) => ({ rel: path.relative(root, file).split(path.sep).join("/"), record: readRecord(file, "proposals") }))
    : null;
  return {
    facts: tryReadJson(path.join(root, RECORD_PATHS.facts)),
    props: tryReadJson(path.join(root, RECORD_PATHS.props)),
    timeline: tryReadJson(path.join(root, RECORD_PATHS.timeline)),
    knowledge,
    world,
    proposals,
  };
}

/** A registry-only spine for a gate self-test fixture that has no canon. Normal runs use open(). */
export function registryAt(root) {
  return { root, registry: loadRegistry(path.join(root, "character-registry.json")) };
}

export function open(root = process.cwd(), { registryFile, asOf, allowPartial = false } = {}) {
  const registryPath = registryFile || path.join(root, "character-registry.json");
  const registry = allowPartial && !fs.existsSync(registryPath) ? { characters: {} } : loadRegistry(registryPath);
  const canonPath = path.join(root, "canon", "CANON.md");
  const canon = allowPartial && !fs.existsSync(canonPath)
    ? { source: "absent", canonHash: null, entries: [], entriesById: new Map(), textInvariants: [], problems: [] }
    : loadCanon(root);
  const platesFile = path.join(root, "registry", "climax-plates.json");
  const plates = fs.existsSync(platesFile) ? JSON.parse(fs.readFileSync(platesFile, "utf8")) : { climax_plates: {} };
  const index = buildIndex({ registry, canon, plates });
  const snapshots = loadSnapshots(root);
  const staleness = allowPartial ? { stale: false, why: null } : isStale(root, index);
  const spine = { root, registry, canon, plates, index, snapshots, staleness, asOf: asOf || null };
  // The old character reads keep their behaviour. The five new records are read only when a point is named.
  if (asOf) spine.records = readAllRecords(root, { asOf });
  return deepFreeze(spine);
}

/** A record read must name the story point it asks about. No point, no answer. */
export function requireAsOf(type, asOf) {
  if (!asOf || typeof asOf !== "object" || !Number.isInteger(asOf.chapter) || !Number.isInteger(asOf.scene)) {
    const error = new Error(`${type}: asOf is required. Fix: pass { asOf: { chapter, scene } } so a read cannot see a fact set later.`);
    error.exitCode = 1;
    throw error;
  }
  return asOf;
}

/** True when a record's story position is at or before the point being read. */
export function atOrBefore(position, asOf) {
  if (!position) return true;
  if (position.chapter < asOf.chapter) return true;
  if (position.chapter > asOf.chapter) return false;
  return position.scene <= asOf.scene;
}

export function readFacts(root, options = {}) {
  const asOf = requireAsOf("facts", options.asOf);
  const file = path.join(root, RECORD_PATHS.facts);
  const record = readRecord(file, "facts");
  return {
    asOf,
    sourcePath: RECORD_PATHS.facts,
    facts: (record.facts || []).filter((fact) => atOrBefore(fact.establishedAt, asOf)),
  };
}

export function readTimeline(root, options = {}) {
  const asOf = requireAsOf("timeline", options.asOf);
  const file = path.join(root, RECORD_PATHS.timeline);
  const record = readRecord(file, "timeline");
  return {
    asOf,
    sourcePath: RECORD_PATHS.timeline,
    events: (record.events || []).filter((event) => atOrBefore(event.at, asOf)),
  };
}

export function readProps(root, options = {}) {
  const asOf = requireAsOf("props", options.asOf);
  const file = path.join(root, RECORD_PATHS.props);
  const record = readRecord(file, "props");
  return { asOf, sourcePath: RECORD_PATHS.props, props: record.props || [] };
}

export function readKnowledge(root, options = {}) {
  const asOf = requireAsOf("knowledge", options.asOf);
  const dir = path.join(root, RECORD_PATHS.knowledge);
  const files = listJsonFiles(dir).filter((file) => !options.character || path.basename(file, ".json") === options.character);
  return {
    asOf,
    knowledge: files.map((file) => {
      const record = readRecord(file, "knowledge");
      return {
        ...record,
        sourcePath: path.relative(root, file).split(path.sep).join("/"),
        knows: (record.knows || []).filter((item) => atOrBefore(item.learnedAt, asOf)),
      };
    }),
  };
}

export function readWorld(root, options = {}) {
  const asOf = requireAsOf("world", options.asOf);
  const dir = path.join(root, RECORD_PATHS.world);
  return {
    asOf,
    world: listJsonFiles(dir)
      .filter((file) => /^v[0-9]+\.json$/.test(path.basename(file)))
      .map((file) => ({ ...readRecord(file, "world"), sourcePath: path.relative(root, file).split(path.sep).join("/") }))
      .filter((entry) => atOrBefore(entry.fields?.effectiveAt, asOf)),
  };
}

/** The full record bundle (schema tag included), read through the spine, for a gate that validates the shape. */
export function readRecordFile(root, rel) {
  return readRecord(path.join(root, rel), rel);
}

/** Every record file under a folder, as {rel, record} rows, so a gate never lists the folder itself. */
export function readRecordDir(root, rel) {
  return listJsonFiles(path.join(root, rel))
    .filter((file) => !/README/i.test(file))
    .map((file) => ({ rel: path.relative(root, file).split(path.sep).join("/"), record: readRecord(file, rel) }));
}

export function readAllRecords(root, options = {}) {
  const asOf = requireAsOf("records", options.asOf);
  return {
    asOf,
    props: readProps(root, { asOf }).props,
    facts: readFacts(root, { asOf }).facts,
    timeline: readTimeline(root, { asOf }).events,
    knowledge: readKnowledge(root, { asOf }).knowledge,
    world: readWorld(root, { asOf }).world,
  };
}

export function recordsAt(root, asOf) {
  return readAllRecords(root, { asOf });
}

// Problems a caller should fail on, in one list, each naming the file and the fix.
export function problems(spine) {
  const list = [...spine.canon.problems];
  for (const duplicate of spine.index.duplicates) {
    list.push(`alias "${duplicate.name}" points at both ${duplicate.first} and ${duplicate.second}. Fix: keep one.`);
  }
  for (const entry of spine.canon.entries) {
    for (const item of entry.evidence || []) {
      if (!fs.existsSync(path.join(spine.root, item.file))) {
        list.push(`${entry.id}: evidence file missing: ${item.file}. Fix: correct the path or remove the claim.`);
      }
    }
  }
  for (const token of tokensIn(spine.canon.entries)) {
    if (!spine.index.byId[token]) list.push(`canon uses {{${token}}} but no character has that id. Fix: add it or remove the token.`);
  }
  return list;
}

function readRecord(file, type) {
  if (!fs.existsSync(file)) {
    const error = new Error(`${type}: record file missing: ${file}. Fix: restore the record, or point --root at the repo that holds it.`);
    error.exitCode = 1;
    throw error;
  }
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    const wrapped = new Error(`${type}: ${file} is not valid JSON (${error.message}). Fix: correct the JSON.`);
    wrapped.exitCode = 1;
    throw wrapped;
  }
}

function listJsonFiles(dir) {
  if (!fs.existsSync(dir)) {
    const error = new Error(`records: folder missing: ${dir}. Fix: restore the record folder, or point --root at the repo that holds it.`);
    error.exitCode = 1;
    throw error;
  }
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listJsonFiles(full);
    return entry.name.endsWith(".json") ? [full] : [];
  });
}

// Placeholder names that describe the rule, not a person. "{{id}} tokens" is an example, not a reference.
const PLACEHOLDERS = new Set(["id", "name", "token", "character"]);

function tokensIn(entries) {
  const found = new Set();
  for (const entry of entries) {
    const text = [entry.statement, entry.directive, entry.enforcement?.mechanism].filter(Boolean).join(" ");
    for (const match of text.matchAll(/\{\{\s*([a-z0-9-]+)\s*\}\}/g)) if (!PLACEHOLDERS.has(match[1])) found.add(match[1]);
  }
  return [...found].sort();
}
