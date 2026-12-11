/**
 * index.mjs: builds the derived index that every reader shares, and proves when it is stale.
 *
 * What this is: a cache built from canon, the character registry and the plates. Never a source.
 * Why it exists: 20 scripts read the registry directly, so each one parses and defaults on its own.
 * How to use it: const index = buildIndex(inputs); writeIndex(root, index); isStale(root, index).
 * Next step: run node scripts/spine.mjs reindex, then status, to see whether the index is current.
 */
import fs from "node:fs";
import path from "node:path";
import { hashOf } from "./hash.mjs";

export const INDEX_REL = path.join("registry", ".index", "records.json");

export function buildIndex({ registry, canon, plates }) {
  const characters = registry.characters || {};
  const byId = new Map();
  const byAlias = new Map();
  const duplicates = [];

  for (const [id, record] of Object.entries(characters)) {
    byId.set(id, record);
    const names = [id, record.name, record.full_name, ...(record.aliases || [])].filter(Boolean);
    for (const name of names) {
      const key = normalize(name);
      if (!key) continue;
      const held = byAlias.get(key);
      if (held && held !== id) duplicates.push({ name, first: held, second: id });
      else byAlias.set(key, id);
    }
  }

  const plateList = plates.climax_plates || {};
  const platesByToken = new Map();
  for (const [key, plate] of Object.entries(plateList)) {
    const token = (plate.character_token || "").replace(/[{}]/g, "") || key;
    platesByToken.set(token, { key, ...plate });
  }

  const entriesById = canon.entriesById;
  const entriesByOwner = new Map();
  for (const entry of canon.entries) {
    const owner = entry.owning_repo || "unknown";
    if (!entriesByOwner.has(owner)) entriesByOwner.set(owner, []);
    entriesByOwner.get(owner).push(entry.id);
  }

  const inputHash = hashOf({
    canonHash: canon.canonHash,
    registry: registry.characters || {},
    invariants: registry.invariants || [],
    plates: plateList,
  });

  return {
    builtAt: new Date().toISOString(),
    inputHash,
    canonHash: canon.canonHash,
    counts: {
      characters: Object.keys(characters).length,
      persons: Object.values(characters).filter((c) => c.kind === "person").length,
      props: Object.values(characters).filter((c) => c.kind === "prop").length,
      aliases: byAlias.size,
      canonEntries: canon.entries.length,
      plates: platesByToken.size,
      textInvariants: (registry.invariants || []).length,
    },
    byId: Object.fromEntries(byId),
    byAlias: Object.fromEntries(byAlias),
    platesByToken: Object.fromEntries(platesByToken),
    entriesById: Object.fromEntries(entriesById),
    entriesByOwner: Object.fromEntries(entriesByOwner),
    duplicates,
  };
}

export function writeIndex(root, index) {
  const file = path.join(root, INDEX_REL);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(index, null, 2)}\n`);
  return file;
}

export function readIndex(root) {
  const file = path.join(root, INDEX_REL);
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

export function isStale(root, index) {
  const onDisk = readIndex(root);
  if (!onDisk) return { stale: true, why: "no index yet: run node scripts/spine.mjs reindex" };
  if (onDisk.inputHash !== index.inputHash) {
    return { stale: true, why: `index is stale: ${onDisk.inputHash.slice(0, 16)} on disk, ${index.inputHash.slice(0, 16)} from files. Run reindex.` };
  }
  return { stale: false };
}

function normalize(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
