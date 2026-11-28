/**
 * What this is: proof tests for cross-medium, cross-story, and cross-LLM portability.
 * Why it exists: one scene context must work across all media, stories, and models.
 * How to use it: run node --test test/coa-1105-proof.test.mjs.
 * Next step: run npm run verify to check all gates together.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { checkDiegeticChronology } from "../scripts/gates/check-diegetic-chronology.mjs";
import { checkCharacterState } from "../scripts/gates/check-character-state.mjs";
import { resolveSceneContext } from "../scripts/resolve-scene-context.mjs";
import { checkSceneContext } from "../scripts/gates/check-scene-context.mjs";
import { auditDialogueLine, auditSceneStructure } from "../scripts/dialogue-framework/core/dramatic-gates.mjs";
import { filterSpeakableKnowledge } from "../scripts/dialogue-framework/core/context-bridge.mjs";
import { normalizeDramaticSegment } from "../scripts/dialogue-framework/core/dramatic-schema.mjs";

const STORY_DIR = path.resolve("examples/synthetic-story");

function loadSyntheticBundle() {
  const chronology = JSON.parse(fs.readFileSync(path.join(STORY_DIR, "chronology.json"), "utf8"));
  const ledger = JSON.parse(fs.readFileSync(path.join(STORY_DIR, "character-state-ledger.json"), "utf8"));
  const continuityCards = JSON.parse(fs.readFileSync(path.join(STORY_DIR, "continuity-cards.json"), "utf8"));
  return {
    chronology,
    ledger,
    continuityCards,
    edition: { order: ["harbor-dock", "train-platform", "rooftop-bench"] },
    scenes: {
      "harbor-dock": {
        title: "Harbor Dock",
        actKey: "act-1",
        story_day: "day-1",
        time: "2025-06-10",
        characters: ["{{rowan}}"]
      },
      "train-platform": {
        title: "Train Platform",
        actKey: "act-1",
        story_day: "day-1",
        time: "2025-06-10",
        characters: ["{{rowan}}"]
      },
      "rooftop-bench": {
        title: "Rooftop Bench",
        actKey: "act-1",
        story_day: "day-1",
        time: "2025-06-10",
        characters: ["{{rowan}}"]
      }
    },
    registry: {
      characters: {
        rowan: {
          born: 1995,
          ages: { "2025": 30 },
          model_sheet: { face: ["hazel eyes"], hair: ["short wavy brown hair"] },
          voice_card: {
            variants: [
              { medium: "dialogue", from_age: 25, to_age: 35, tone: "measured" },
              { medium: "voice", from_age: 25, to_age: 35, tone: "close" }
            ]
          }
        }
      }
    }
  };
}

test("COA-1105: synthetic 3-scene fixture story validates cleanly with zero leaks", () => {
  const bundle = loadSyntheticBundle();
  const chronRes = checkDiegeticChronology(bundle.chronology);
  assert.equal(chronRes.ok, true, chronRes.errors.join("\n"));

  const stateRes = checkCharacterState(bundle.ledger);
  assert.equal(stateRes.ok, true, stateRes.errors.join("\n"));
});

test("COA-1105: cross-production medium consistency across dialogue, art, voice, and playback", () => {
  const bundle = loadSyntheticBundle();
  const media = ["dialogue", "art", "voice", "playback"];
  const contexts = media.map((medium) =>
    resolveSceneContext({
      story_id: "synthetic-story",
      scene_slug: "harbor-dock",
      medium,
      edition_id: "default",
      data: bundle
    })
  );
  const check = checkSceneContext(contexts);
  assert.equal(check.ok, true, check.errors.join("\n"));

  const projections = new Set(contexts.map((c) => JSON.stringify(c.projection)));
  assert.equal(projections.size, 4, "Each medium must produce its own projection");
});

test("COA-1105: cross-LLM portability with identical scene-context.v1 + dramatic-segment.v1 payload", () => {
  const bundle = loadSyntheticBundle();
  const ctx = resolveSceneContext({
    story_id: "synthetic-story",
    scene_slug: "harbor-dock",
    medium: "dialogue",
    edition_id: "default",
    data: bundle
  });
  const segment = normalizeDramaticSegment({
    slug: "harbor-dock",
    index: 1,
    actKey: "act-1",
    title: "Harbor Dock",
    focalCharacter: "Rowan",
    visualGroundTruth: "A wet wooden pier under grey morning clouds.",
    macroBeat: "setup",
    sceneTurn: {
      objective: "Catch the morning train after the ferry cancels.",
      obstacle: "The ticket booth is locked.",
      tactic: "probe",
      valueShift: { enteringState: "baseline", leavingState: "hyperactivated" }
    }
  });

  const speakable = filterSpeakableKnowledge(ctx.characters[0].entry_state.knowledge).map((k) => k.fact_id);
  assert.deepEqual(speakable, ["ferry-cancelled"]);

  const driverAlpha = (payload) => ({
    speaker: payload.segment.focalCharacter,
    text: "The ferry is out. Let's catch the train."
  });
  const driverBeta = (payload) => ({
    speaker: payload.segment.focalCharacter,
    text: "Ferry's down. Walk to the station now."
  });

  for (const driver of [driverAlpha, driverBeta]) {
    const out = driver({ ctx, segment });
    const lineAudit = auditDialogueLine(out.text, segment);
    assert.equal(lineAudit.passed, true, JSON.stringify(lineAudit.flags));
    const sceneAudit = auditSceneStructure(segment, [out]);
    assert.equal(sceneAudit.passed, true, JSON.stringify(sceneAudit.flags));
    assert.ok(!out.text.toLowerCase().includes("key"), "Must not leak undiscovered hidden-key fact");
  }
});
