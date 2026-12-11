// What this is: tests for the spine in core/ — canon loading, aliases, index freshness, bundle hashing and asOf reads.
// Why it exists: the spine is the one place records are read, so its contract needs proof, not trust.
// How to use it: run node --test test/spine.test.mjs.
// Next step: run npm run verify before you commit.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  open, problems, readProps, readFacts, readTimeline, readKnowledge, readWorld, readAllRecords, MAX_AS_OF,
} from "../core/spine.mjs";
import { composeEntry } from "../core/compose.mjs";
import { writeIndex, isStale, INDEX_REL } from "../core/index.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("canon loads and validates", () => {
  const spine = open(root);
  assert.ok(spine.canon.entries.length >= 20, "expected the full canon entry set");
  assert.deepEqual(spine.canon.problems, [], "canon must pass its schema");
  assert.match(spine.canon.canonHash, /^sha256:[0-9a-f]{64}$/);
});

test("one alias resolves to one character", () => {
  const spine = open(root);
  assert.equal(spine.index.byAlias["jordan lmhc"], "jordan-lee");
  assert.equal(spine.index.byId["brass-key"].kind, "prop");
});

test("index is current after reindex and stale after an input changes", () => {
  const spine = open(root);
  // Write and delete in a sandbox: the repo's own index is derived, and a test must not leave the live tree without it.
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "spine-index-"));
  try {
    writeIndex(sandbox, spine.index);
    assert.equal(isStale(sandbox, spine.index).stale, false);
    const changed = { ...spine.index, inputHash: "sha256:" + "0".repeat(64) };
    assert.equal(isStale(sandbox, changed).stale, true);
    fs.rmSync(path.join(sandbox, INDEX_REL), { force: true });
    assert.equal(isStale(sandbox, spine.index).stale, true, "no index on disk must read as stale");
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  }
});

test("the same entry composes to the same hash twice", () => {
  const spine = open(root);
  const first = composeEntry({ id: "INV-010", spine });
  const second = composeEntry({ id: "INV-010", spine });
  assert.equal(first.inputHash, second.inputHash);
  assert.equal(first.owningRepo, "continuity-bible");
});

test("compose reports every source it read", () => {
  const bundle = composeEntry({ id: "INV-001", spine: open(root) });
  assert.match(bundle.sources.canon, /^canon\/CANON\.md:\d+$/);
  assert.equal(bundle.sources.registry, "character-registry.json");
});

test("verify ignores the placeholder token in INV-001", () => {
  const list = problems(open(root));
  assert.equal(list.some((p) => p.includes("{{id}}")), false, "{{id}} is an example, not a reference");
});

test("an unknown entry fails loudly", () => {
  assert.throws(() => composeEntry({ id: "INV-999", spine: open(root) }), /no canon entry INV-999/);
});

test("a new record read without asOf throws and names the record type", () => {
  assert.throws(() => readProps(root), /props: asOf is required/);
  assert.throws(() => readFacts(root), /facts: asOf is required/);
  assert.throws(() => readTimeline(root), /timeline: asOf is required/);
  assert.throws(() => readKnowledge(root), /knowledge: asOf is required/);
  assert.throws(() => readWorld(root), /world: asOf is required/);
  assert.throws(() => readAllRecords(root), /records: asOf is required/);
});

test("an asOf point missing its scene is refused, not guessed", () => {
  assert.throws(() => readFacts(root, { asOf: { chapter: 1 } }), /facts: asOf is required/);
});

test("a read at chapter 1 scene 1 cannot return a fact established later", () => {
  const all = readFacts(root, { asOf: MAX_AS_OF }).facts;
  assert.ok(all.length >= 2, "the repo holds a fact at chapter 1 and one at chapter 2");
  const later = all[all.length - 1];
  const point = { chapter: later.establishedAt.chapter, scene: later.establishedAt.scene };
  const before = point.scene > 1 ? { chapter: point.chapter, scene: point.scene - 1 } : { chapter: point.chapter - 1, scene: 1 };
  const early = readFacts(root, { asOf: before });
  assert.ok(!early.facts.some((fact) => fact.id === later.id), "a fact must not appear before its own point");
  const atFact = readFacts(root, { asOf: point });
  assert.ok(atFact.facts.some((fact) => fact.id === later.id), "the fact appears at its own point");
});

test("open with an asOf point filters every new record type", () => {
  const all = readFacts(root, { asOf: MAX_AS_OF }).facts;
  const later = all[all.length - 1];
  const point = { chapter: later.establishedAt.chapter, scene: later.establishedAt.scene };
  const before = point.scene > 1 ? { chapter: point.chapter, scene: point.scene - 1 } : { chapter: point.chapter - 1, scene: 1 };
  const early = open(root, { asOf: before });
  assert.ok(early.records, "open with asOf must read the new records");
  assert.ok(!early.records.facts.some((fact) => fact.id === later.id));
  assert.ok(!early.records.timeline.some((event) => event.id === "evt.0002"));
  for (const record of early.records.knowledge) {
    assert.ok(!record.knows.some((item) => item.fact === later.id), "a character cannot learn a fact before it is set");
  }
  const at = open(root, { asOf: point });
  assert.ok(at.records.facts.some((fact) => fact.id === later.id));
  assert.ok(at.records.timeline.some((event) => event.id === "evt.0002"));
  assert.ok(at.records.knowledge.some((record) => record.knows.some((item) => item.fact === later.id)));
});
