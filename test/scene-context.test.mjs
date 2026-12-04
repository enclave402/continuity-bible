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

test("scene-context: resolves v2 spine.identity.born, spine.by_age, spine.marks, and spine.devices", () => {
  const v2Data = {
    scenes: {
      "s-v2": {
        title: "V2 Scene",
        story_day: "day-1",
        time: "2026-06-15",
        situation: "swimming at pool",
        characters: ["{{v2-lead}}"],
      },
    },
    chronology: { entries: [{ id: "s-v2", storyTimeAnchor: "2026-06-15", chronologyPosition: 1 }] },
    registry: {
      characters: {
        "v2-lead": {
          identity: { name: "V2 Lead", kind: "person", stories: { story: "sample" } },
          spine: {
            identity: { born: "2000-05-01", era: { label: "2020s", from: 2020, to: 2030 } },
            body: { height_cm: 170, heads_tall: 7.5, build: "athletic", skin: ["warm"], hair: ["black"], face: ["oval"] },
            by_age: [
              { field: "hair", from_age: 20, to_age: 30, line: "shoulder-length curls" },
              { field: "hair", from_age: 40, to_age: 60, line: "silver streaks" },
            ],
            marks: [
              { id: "child-scar", kind: "scar", region: "chin", side: "center", views: ["front"], from_age: 10, description: "chin scar" },
              { id: "future-tat", kind: "tattoo", region: "forearm", side: "left", views: ["front"], from_age: 30, description: "future tat" },
            ],
            devices: [
              { id: "glasses", kind: "glasses", description: "round glasses", always_present: false, absent_when: "swimming or sleeping" },
              { id: "implant", kind: "cochlear-implant", description: "implant", always_present: true },
            ],
          },
        },
      },
    },
  };
  const ctx = resolveSceneContext({ story_id: "sample", scene_slug: "s-v2", medium: "art", data: v2Data });
  const c = ctx.characters[0];
  assert.equal(c.age, 26);
  assert.equal(c.age_status, "confirmed");
  assert.equal(c.spine.by_age.length, 1);
  assert.equal(c.spine.by_age[0].line, "shoulder-length curls");
  assert.equal(c.spine.marks.length, 1);
  assert.equal(c.spine.marks[0].id, "child-scar");
  assert.equal(c.spine.devices.length, 1);
  assert.equal(c.spine.devices[0].id, "implant");
  const check = checkSceneContext(ctx);
  assert.equal(check.ok, true, check.errors.join("\n"));
});
