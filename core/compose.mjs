/**
 * compose.mjs: assembles everything known about one canon entry, with one hash over the inputs.
 *
 * What this is: the spine function. Canon entry, cast, props, plates, text invariants, all in one bundle.
 * Why it exists: every consumer should ask one function, not read five files and hope they agree.
 * How to use it: composeEntry({ id: "INV-010", spine }) returns the bundle plus inputHash.
 * Next step: check that inputHash stays identical across runs with the same inputs.
 */
import { hashOf } from "./hash.mjs";

export function composeEntry({ id, spine }) {
  const { canon, registry, index } = spine;
  const entry = canon.entriesById.get(id);
  if (!entry) {
    const error = new Error(`no canon entry ${id}. Known ids: ${canon.entries.map((e) => e.id).join(", ")}`);
    error.exitCode = 1;
    throw error;
  }

  const text = [entry.statement, entry.directive, entry.enforcement?.mechanism].filter(Boolean).join(" ");
  const referenced = referencedIds(text, index);

  const cast = referenced
    .map((ref) => ({ id: ref, ...(index.byId[ref] || {}) }))
    .filter((person) => person.kind !== "prop")
    .map(publicPerson);

  const props = referenced
    .map((ref) => ({ id: ref, ...(index.byId[ref] || {}) }))
    .filter((item) => item.kind === "prop")
    .map(publicPerson);

  const plates = referenced
    .map((ref) => index.platesByToken[ref])
    .filter(Boolean);

  const textInvariants = (registry.invariants || []).filter((rule) => {
    const pattern = new RegExp(rule.pattern, "i");
    return text.split(/\n/).some((line) => pattern.test(line)) || referenced.some((ref) => pattern.test(ref));
  });

  const bundle = {
    id: entry.id,
    statement: entry.statement,
    owningRepo: entry.owning_repo,
    enforcement: entry.enforcement || null,
    directive: entry.directive || null,
    evidence: entry.evidence || [],
    cast,
    props,
    plates,
    textInvariants,
    sources: {
      canon: canon.source,
      registry: "character-registry.json",
      plates: "registry/climax-plates.json",
    },
    canonHash: canon.canonHash,
  };

  return { ...bundle, inputHash: hashOf(bundle) };
}

export function composeAll({ spine }) {
  return spine.canon.entries.map((entry) => composeEntry({ id: entry.id, spine }));
}

// Names may appear as {{token}} or as plain aliases. Both resolve through the same index.
function referencedIds(text, index) {
  const found = new Set();
  for (const match of text.matchAll(/\{\{\s*([a-z0-9-]+)\s*\}\}/g)) found.add(match[1]);
  const lower = text.toLowerCase();
  for (const [alias, id] of Object.entries(index.byAlias)) {
    if (alias.length < 3) continue;
    if (lower.includes(alias)) found.add(id);
  }
  return [...found].sort();
}

function publicPerson(item) {
  return {
    id: item.id,
    name: item.name || null,
    kind: item.kind || null,
    aliases: item.aliases || [],
    form: item.forms?.formal || null,
  };
}
