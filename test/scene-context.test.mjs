/**
 * What this is: tests for the scene context resolver and gate.
 * Why it exists: it proves age rules, determinism, and cross-medium parity hold.
 * How to use it: run node --test test/scene-context.test.mjs.
 * Next step: add a test when you add a new medium or context field.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { resolveSceneContext } from "../scripts/resolve-scene-context.mjs";
import { checkSceneContext } from "../scripts/gates/check-scene-context.mjs";

const sampleData = {
  scenes: {
    "s-one": {
      title: "Scene One",
      actKey: "act-1",
      story_day: "day-1",
      time: "2026-11-15",
      characters: ["{{lead-a}}", "{{lead-b}}"]
    }
  },
  edition: { order: ["s-one"] },
  chronology: {
    entries: [{ id: "s-one", storyTimeAnchor: "2026-11-15", chronologyPosition: 1 }]
  },
  registry: {
    characters: {
      "lead-a": {
        born: 2001,
        ages: { "2026": 25 },
        model_sheet: {
          face: ["brown eyes"],
          by_age: [
            { field: "hair", from_age: 20, to_age: 30, line: "dark curls" },
            { field: "hair", from_age: 55, to_age: 65, line: "silver streaks" }
          ]
        },
        voice_card: {
          variants: [
            { medium: "dialogue", from_age: 20, to_age: 30, tone: "guarded" },
            { medium: "voice", from_age: 20, to_age: 30, tone: "close mic" }
          ]
        }
      },
      "lead-b": {
        model_sheet: { face: ["dark brows"] }
      }
    }
  },
  ledger: {
    records: [
      {
        character_id: "lead-a",
        scene_id: "s-one",
        provenance: "confirmed",
        entry_state: { emotional: { primary: "tense" } },
        exit_state: { emotional: { primary: "relieved" } }
      },
      {
        character_id: "lead-b",
        scene_id: "s-one",
        provenance: "derived",
        entry_state: { emotional: { primary: "calm" } },
        exit_state: { emotional: { primary: "calm" } }
      }
    ]
  }
};

test("scene-context: resolves deterministically and flags AGE_UNCERTAIN when born/ages missing", () => {
  const ctxA = resolveSceneContext({ story_id: "sample", scene_slug: "s-one", medium: "dialogue", data: sampleData });
  const ctxB = resolveSceneContext({ story_id: "sample", scene_slug: "s-one", medium: "dialogue", data: sampleData });
  assert.deepEqual(ctxA, ctxB);

  const leadA = ctxA.characters.find((c) => c.character_id === "lead-a");
  const leadB = ctxA.characters.find((c) => c.character_id === "lead-b");
  assert.equal(leadA.age, 25);
  assert.equal(leadA.age_status, "confirmed");
  assert.equal(leadA.model_sheet.by_age.length, 1);
  assert.equal(leadA.model_sheet.by_age[0].line, "dark curls");
  assert.equal(leadB.age, null);
  assert.equal(leadB.age_status, "AGE_UNCERTAIN");
  assert.ok(ctxA.unresolved.some((u) => u.code === "AGE_UNCERTAIN" && u.character_id === "lead-b"));
});

test("scene-context: maintains identical chronology, age, and state across all 4 media", () => {
  const media = ["dialogue", "art", "voice", "playback"];
  const contexts = media.map((medium) =>
    resolveSceneContext({ story_id: "sample", scene_slug: "s-one", medium, data: sampleData })
  );
  const res = checkSceneContext(contexts);
  assert.equal(res.ok, true, res.errors.join("\n"));
});
