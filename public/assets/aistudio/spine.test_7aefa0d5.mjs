// What this is: tests for the spine in core/ — canon loading, aliases, index freshness, and bundle hashing.
// Why it exists: the spine is the one place records are read, so its contract needs proof, not trust.
// How to use it: run node --test test/spine.test.mjs.
// Next step: run npm run verify before you commit.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { open, problems } from "../core/spine.mjs";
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
  writeIndex(root, spine.index);
  assert.equal(isStale(root, spine.index).stale, false);
  const changed = { ...spine.index, inputHash: "sha256:" + "0".repeat(64) };
  assert.equal(isStale(root, changed).stale, true);
  fs.rmSync(path.join(root, INDEX_REL), { force: true });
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