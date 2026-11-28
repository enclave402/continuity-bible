/**
 * What this is: a prompt engine that builds four craft prompts per scene.
 * Why it exists: writers need context-aware prompts grounded in age, voice, and knowledge.
 * How to use it: call buildKickoffPrompts(segment, resolvedContext).
 * Next step: check each draft line with dramatic-gates.mjs.
 */
// Story-agnostic subtext & dramatic-craft prompt engine (Master 2 Ready).

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CORE_DIR = fs.existsSync(path.resolve(HERE, "./core/dramatic-schema.mjs")) ? "./core" : ".";
const { normalizeDramaticSegment } = await import(`${CORE_DIR}/dramatic-schema.mjs`);
const { auditDialogueLine, auditSceneStructure } = await import(`${CORE_DIR}/dramatic-gates.mjs`);
const { filterSpeakableKnowledge } = await import(`${CORE_DIR}/context-bridge.mjs`);

export { auditDialogueLine, auditSceneStructure, normalizeDramaticSegment };

function summarizeResolvedContext(segment, resolvedContext) {
  if (!resolvedContext || !Array.isArray(resolvedContext.characters)) return "";
  const focalName = String(segment.focalCharacter || "").toLowerCase();
  const char =
    resolvedContext.characters.find((c) => c.character_id?.toLowerCase().includes(focalName)) ||
    resolvedContext.characters[0];
  if (!char) return "";

  const parts = [];
  if (Number.isInteger(char.age)) parts.push(`age ${char.age}`);
  else if (char.age_status === "AGE_UNCERTAIN") parts.push("age uncertain (do not guess)");
  if (char.voice_card?.heard_as) parts.push(`voice: ${char.voice_card.heard_as}`);

  const knowledge = char.entry_state?.knowledge || [];
  const speakable = filterSpeakableKnowledge(knowledge).map((k) => k.fact_id);
  const hidden = knowledge
    .filter((k) => k.epistemic_status === "undiscovered" || k.epistemic_status === "audience_only")
    .map((k) => k.fact_id);
  if (speakable.length) parts.push(`knows: ${speakable.join(", ")}`);
  if (hidden.length) parts.push(`must NOT know: ${hidden.join(", ")}`);

  const rel = (char.entry_state?.relational || []).map((r) => `${r.target_id}:${r.bond_status || "unknown"}`);
  if (rel.length) parts.push(`relational: ${rel.join(", ")}`);

  return parts.length ? ` [Context: ${parts.join(" | ")}]` : "";
}

/**
 * Generates 4 dramatic-craft kickoff prompts for a normalized segment and optional scene-context.v1 payload.
 */
export function buildKickoffPrompts(rawSegment, resolvedContext = null) {
  const segment =
    rawSegment?.schemaVersion === "dramatic-segment.v1"
      ? rawSegment
      : normalizeDramaticSegment(rawSegment);

  const focal = segment.focalCharacter || "the focal character";
  const { objective, obstacle, tactic, valueShift } = segment.sceneTurn;
  const visualFrame = segment.visualGroundTruth || "the visible moment in the frame";
  const landingSignal = segment.teachesThem || `the shift into ${valueShift.leavingState}`;
  const ctxLine = summarizeResolvedContext(segment, resolvedContext);

  return [
    {
      id: "objective_obstacle",
      step: 1,
      label: "Step 1 · SCENE OBJECTIVE & OBSTACLE",
      prompt: `What does ${focal} concretely want right now ("${objective}"), and what is blocking them ("${obstacle}")?${ctxLine}`,
      hint: `Focus on immediate interpersonal desire vs. resistance (${segment.macroBeat}).`,
    },
    {
      id: "tactic_subtext",
      step: 2,
      label: "Step 2 · TACTIC & SUBTEXT (NO ACTION NARRATION)",
      prompt: `The camera already shows: "${visualFrame}" — do NOT narrate or label it. Using the tactic "${tactic}", how does ${focal} try to move the other person without saying the quiet part out loud?`,
      hint: `Avoid clinical terms or explaining feelings; play the action verb (${tactic}).`,
    },
    {
      id: "spoken_turn",
      step: 3,
      label: "Step 3 · THE SPOKEN TURN (≤ 12 WORDS)",
      prompt: `Speak one playable line (≤ 12 words / ~5s) that drives the turn from "${valueShift.enteringState}" to "${valueShift.leavingState}" instead of describing the picture.${ctxLine}`,
      hint: "Plain speech, 12 words max, Flesch-Kincaid <= 8.0.",
    },
    {
      id: "counter_beat_landing",
      step: 4,
      label: "Step 4 · COUNTER-BEAT & LANDING",
      prompt: `How does the listener land this turn—through a reaction, a tactic swap, or deliberate silence (${landingSignal})—to propel the story into the next beat?`,
      hint: `Confirm the value shift lands at "${valueShift.leavingState}" before cutting.`,
    },
  ];
}
