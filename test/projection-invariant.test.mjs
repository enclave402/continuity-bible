// What this is: tests for the spread projection invariant and shot checks.
// Why it exists: prompts and the audit view must show the same facts at each spread.
// How to use it: run node --test test/projection-invariant.test.mjs.
// Next step: run npm run verify after you edit story or audit scripts.

import test from "node:test";
import assert from "node:assert/strict";
import { loadStory, projectAtSpread } from "../scripts/story.mjs";
import { loadRegistry } from "../scripts/lib.mjs";
import { compileAuditData } from "../scripts/build-story-audit.mjs";
import { assertShotWithinSpreadProjection } from "../scripts/compile-shot.mjs";

test("projectAtSpread progressively reveals characters on examples/story without leaking future or retired facts", () => {
  const story = loadStory("examples/story", { registry: "character-registry.json" });
  const registry = loadRegistry("character-registry.json");
  const audit = compileAuditData("examples/story", { registryFile: "character-registry.json", editionId: "alex-first" }, "examples/story-audit/index.html");

  assert.equal(audit.spreads.length, 5);

  for (let i = 0; i < audit.spreads.length; i++) {
    const spreadAudit = audit.spreads[i];
    const proj = projectAtSpread(story, registry, spreadAudit.scene_slug, { editionId: "alex-first", mode: "reader" });

    assert.equal(proj.read_only, true);
    assert.equal(proj.author_meta, undefined);
    assert.equal(proj.scene_context?.schema_version, "scene-context.v1");
    assert.equal(JSON.stringify(proj).includes("sha256"), false);

    // Retired spread must never appear in visible_spreads
    assert.equal(proj.visible_spreads.some((s) => s.slug === "the-napkin-timeline"), false);

    // Exact parity between projectAtSpread and compileAuditData projection
    assert.deepEqual(Object.keys(proj.characters), spreadAudit.projection.visible_character_ids);
    assert.deepEqual(proj.known_of, spreadAudit.projection.known_of);
    assert.deepEqual(proj.hidden, spreadAudit.projection.hidden);

    if (i === 0) {
      assert.equal(Boolean(proj.characters["morgan-chen"]), false);
      assert.equal(Boolean(proj.characters["brass-key"]), false);
    } else if (i === 1) {
      assert.equal(Boolean(proj.characters["morgan-chen"]), true);
      assert.equal(Boolean(proj.characters["brass-key"]), false);
    } else if (i >= 2) {
      assert.equal(Boolean(proj.characters["morgan-chen"]), true);
      assert.equal(Boolean(proj.characters["brass-key"]), true);
    }
  }
});

test("assertShotWithinSpreadProjection blocks future characters at earlier spreads", () => {
  const story = loadStory("examples/story", { registry: "character-registry.json" });
  const registry = loadRegistry("character-registry.json");
  const spread1 = projectAtSpread(story, registry, "the-porch", { editionId: "alex-first", mode: "reader" });
  const spread2 = projectAtSpread(story, registry, "read-at-1152", { editionId: "alex-first", mode: "reader" });

  const shotWithMorgan = { id: "shot-1", characters: [{ id: "morgan-chen" }] };
  assert.throws(() => assertShotWithinSpreadProjection(shotWithMorgan, spread1), /not visible as of spread 1/);
  assert.doesNotThrow(() => assertShotWithinSpreadProjection(shotWithMorgan, spread2));
});

test("canonical entry.known_of exposes only stub label before first appearance and graduates to whole", () => {
  const story = loadStory("examples/story", { registry: "character-registry.json" });
  const registry = structuredClone(loadRegistry("character-registry.json"));
  registry.characters["morgan-chen"].known_of = {
    from_spread: 1,
    label: "A late arrival on the porch",
    stub_id: "late-arrival",
  };

  const spread1 = projectAtSpread(story, registry, 1, { editionId: "alex-first", mode: "reader" });
  assert.equal(spread1.characters["morgan-chen"], undefined);
  assert.deepEqual(spread1.known_of["late-arrival"], { status: "known_of", label: "A late arrival on the porch" });
  assert.equal(JSON.stringify(spread1.known_of).includes("Morgan"), false);

  const spread2 = projectAtSpread(story, registry, 2, { editionId: "alex-first", mode: "reader" });
  assert.equal(spread2.characters["morgan-chen"]?.status, "whole");
  assert.equal(spread2.known_of["late-arrival"], undefined);
});
