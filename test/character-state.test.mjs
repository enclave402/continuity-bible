/**
 * What this is: tests for the character state and knowledge ledger gate.
 * Why it exists: it proves state continuity and knowledge rules hold.
 * How to use it: run node --test test/character-state.test.mjs.
 * Next step: add a test when you add a new ledger rule.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { checkCharacterState } from "../scripts/gates/check-character-state.mjs";

const baseAbout = {
  what: "Test ledger.",
  why: "Verify character state checks.",
  how: "Pass to checkCharacterState.",
  next: "Run node --test."
};

test("character-state: accepts continuous exit->entry state and known facts", () => {
  const ledger = {
    schema_version: "character-state-ledger.v1",
    _about: baseAbout,
    story_id: "sample-story",
    scene_order: ["s1", "s2"],
    records: [
      {
        character_id: "lead-a",
        scene_id: "s1",
        provenance: "confirmed",
        entry_state: {
          emotional: { primary: "calm", intensity: 2 },
          regulation: { state: "grounded", charge: "steady" },
          knowledge: [{ fact_id: "f1", summary: "Saw the note.", epistemic_status: "witnessed" }]
        },
        exit_state: {
          emotional: { primary: "tense", intensity: 6 },
          regulation: { state: "guarded", charge: "high" },
          knowledge: [{ fact_id: "f1", summary: "Saw the note.", epistemic_status: "witnessed" }]
        },
        state_changes: [{ dimension: "emotional", what_changed: "calm -> tense", why: "Read the note." }],
        acted_on_facts: ["f1"]
      },
      {
        character_id: "lead-a",
        scene_id: "s2",
        provenance: "derived",
        entry_state: {
          emotional: { primary: "tense", intensity: 6 },
          regulation: { state: "guarded", charge: "high" },
          knowledge: [{ fact_id: "f1", summary: "Saw the note.", epistemic_status: "witnessed" }]
        },
        exit_state: {
          emotional: { primary: "tense", intensity: 5 },
          regulation: { state: "guarded", charge: "steady" }
        }
      }
    ]
  };
  const res = checkCharacterState(ledger);
  assert.equal(res.ok, true, res.errors.join("\n"));
});

test("character-state: rejects acting on undiscovered facts", () => {
  const ledger = {
    schema_version: "character-state-ledger.v1",
    _about: baseAbout,
    records: [
      {
        character_id: "lead-a",
        scene_id: "s1",
        provenance: "proposed",
        entry_state: {
          knowledge: [{ fact_id: "secret-1", summary: "Hidden letter.", epistemic_status: "undiscovered" }]
        },
        exit_state: {},
        acted_on_facts: ["secret-1"]
      }
    ]
  };
  const res = checkCharacterState(ledger);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("secret-1")));
});

test("character-state: rejects broken exit->entry continuity without continuity_reset", () => {
  const ledger = {
    schema_version: "character-state-ledger.v1",
    _about: baseAbout,
    scene_order: ["s1", "s2"],
    records: [
      {
        character_id: "lead-a",
        scene_id: "s1",
        provenance: "confirmed",
        entry_state: { emotional: { primary: "calm" } },
        exit_state: { emotional: { primary: "angry" } }
      },
      {
        character_id: "lead-a",
        scene_id: "s2",
        provenance: "confirmed",
        entry_state: { emotional: { primary: "joyful" } },
        exit_state: { emotional: { primary: "joyful" } }
      }
    ]
  };
  const res = checkCharacterState(ledger);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("broke continuity")));
});
