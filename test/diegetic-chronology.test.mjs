/**
 * What this is: tests for the diegetic chronology gate and rules.
 * Why it exists: it proves time links, flashbacks, and what-if rules work.
 * How to use it: run node --test test/diegetic-chronology.test.mjs.
 * Next step: add a test when you add a new chronology rule.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { checkDiegeticChronology } from "../scripts/gates/check-diegetic-chronology.mjs";

const baseAbout = {
  what: "Test chronology.",
  why: "Verify diegetic chronology checks.",
  how: "Pass to checkDiegeticChronology.",
  next: "Run node --test."
};

test("diegetic-chronology: accepts valid chronology with 4 concepts, causal edges, flashbacks, and isolated counterfactuals", () => {
  const doc = {
    schema_version: "diegetic-chronology.v1",
    _about: baseAbout,
    story_id: "sample-story",
    edition_order_note: "edition.v1 sets reading order; chronologyPosition sets true world order.",
    entries: [
      {
        id: "scene-one",
        storyTimeAnchor: "2026-11-14T20:00",
        relativeTime: "0h",
        chronologyPosition: 1,
        editionPosition: 2,
        before: ["scene-two"],
        causal_edges: [{ type: "causes", target: "scene-two", note: "Sparked the argument." }],
        flashback: true
      },
      {
        id: "scene-two",
        storyTimeAnchor: "2026-11-15T09:00",
        relativeTime: "+13h",
        chronologyPosition: 2,
        editionPosition: 1,
        after: ["scene-one"],
        parallel: ["scene-two-b"]
      },
      {
        id: "scene-two-b",
        storyTimeAnchor: "2026-11-15T09:00",
        relativeTime: "+13h",
        chronologyPosition: 2,
        editionPosition: 3,
        parallel: ["scene-two"]
      },
      {
        id: "what-if-stay",
        storyTimeAnchor: "2026-11-15T09:30",
        chronologyPosition: 3,
        counterfactual: true,
        timeline_branch: "branch-a",
        diverges_from: "scene-two"
      }
    ],
    events: [
      { id: "shared-morning", scenes: ["scene-two", "scene-two-b"], date: "2026-11-15" }
    ],
    flashbacks: ["scene-one"],
    pending: []
  };
  const res = checkDiegeticChronology(doc, { today: "2026-11-27" });
  assert.equal(res.ok, true, res.errors.join("\n"));
});

test("diegetic-chronology: rejects before/after cycles and position inversions", () => {
  const doc = {
    schema_version: "diegetic-chronology.v1",
    _about: baseAbout,
    entries: [
      { id: "a", chronologyPosition: 2, before: ["b"] },
      { id: "b", chronologyPosition: 1, before: ["a"] }
    ]
  };
  const res = checkDiegeticChronology(doc);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("cycle")));
});

test("diegetic-chronology: rejects flashback and flashforward together", () => {
  const doc = {
    schema_version: "diegetic-chronology.v1",
    _about: baseAbout,
    entries: [{ id: "a", flashback: true, flashforward: true }]
  };
  const res = checkDiegeticChronology(doc);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("both flashback and flashforward")));
});

test("diegetic-chronology: enforces counterfactual timeline isolation", () => {
  const doc = {
    schema_version: "diegetic-chronology.v1",
    _about: baseAbout,
    entries: [
      { id: "main-1", chronologyPosition: 1 },
      { id: "alt-1", counterfactual: true, timeline_branch: "alt", after: ["main-1"] }
    ]
  };
  const res = checkDiegeticChronology(doc);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("counterfactual isolation violated")));
});

test("diegetic-chronology: flags expired pending review_by dates", () => {
  const doc = {
    schema_version: "diegetic-chronology.v1",
    _about: baseAbout,
    pending: [{ scene: "s1", decision: "D3", review_by: "2026-11-20", note: "Needs owner call." }]
  };
  const res = checkDiegeticChronology(doc, { today: "2026-11-27" });
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("expired")));
});
