/**
 * What this is: a context bridge that keeps age, facts, and state safe per medium.
 * Why it exists: stories must not guess ages or leak hidden facts.
 * How to use it: call the bridge tools on a resolved scene context.
 * Next step: pass the context into the prompt tool.
 */
// Story-agnostic easing bridge for scene-context.v1 & character-state-ledger.v1 (Master 2 Ready).
// Prevents silent fails: explicit AGE_UNCERTAIN, provenance guards, and cross-medium invariance.

export const PROVENANCE_LEVELS = Object.freeze([
  "confirmed",
  "derived",
  "inferred",
  "proposed",
  "unknown",
]);

export const EPISTEMIC_STATUSES = Object.freeze([
  "occurred",
  "witnessed",
  "told",
  "believed",
  "audience_only",
  "undiscovered",
]);

export const PRODUCTION_MEDIUMS = Object.freeze([
  "dialogue",
  "art",
  "voice",
  "playback",
]);

/**
 * Computes authoritative character age without guessing.
 * Returns { age: number | null, uncertainty: string | null }.
 */
export function resolveAuthoritativeAge({ born, ages, storyYear }) {
  if (Number.isInteger(storyYear) && ages && Number.isInteger(ages[String(storyYear)])) {
    return { age: ages[String(storyYear)], uncertainty: null };
  }
  if (Number.isInteger(born) && Number.isInteger(storyYear)) {
    const age = storyYear - born;
    if (age < 0) {
      return { age: null, uncertainty: `AGE_INVALID: storyYear (${storyYear}) precedes born (${born})` };
    }
    return { age, uncertainty: null };
  }
  const missing = [];
  if (!Number.isInteger(born)) missing.push("born");
  if (!Number.isInteger(storyYear)) missing.push("storyYear");
  return { age: null, uncertainty: `AGE_UNCERTAIN: missing ${missing.join(" and ")}` };
}

/**
 * Ensures proposed/inferred/unknown state records cannot be silently treated as confirmed canon.
 */
export function guardNoSilentCanonPromotion(record) {
  const provenance = record?.provenance || "unknown";
  if (!PROVENANCE_LEVELS.includes(provenance)) {
    throw new Error(`Invalid provenance "${provenance}". Expected one of: ${PROVENANCE_LEVELS.join(", ")}.`);
  }
  return {
    ...record,
    provenance,
    isCanon: provenance === "confirmed",
    requiresOwnerReview: provenance !== "confirmed" && provenance !== "derived",
  };
}

/**
 * Filters knowledge items to only what the character could actually act on in-scene
 * (excludes audience_only and undiscovered facts so LLMs never leak future knowledge).
 */
export function filterSpeakableKnowledge(knowledgeList = []) {
  return knowledgeList.filter(
    (item) =>
      item &&
      EPISTEMIC_STATUSES.includes(item.epistemic_status) &&
      item.epistemic_status !== "audience_only" &&
      item.epistemic_status !== "undiscovered"
  );
}

/**
 * Projects one canonical scene-context.v1 object into a medium-specific view
 * without altering chronology, age, knowledge, or entry/exit character states.
 */
export function projectContextForMedium(sceneContext, medium) {
  if (!PRODUCTION_MEDIUMS.includes(medium)) {
    throw new Error(`Unsupported medium "${medium}". Expected one of: ${PRODUCTION_MEDIUMS.join(", ")}.`);
  }
  const unresolved = Array.isArray(sceneContext?.unresolved) ? sceneContext.unresolved : [];
  const characters = Array.isArray(sceneContext?.characters) ? sceneContext.characters : [];

  return {
    schema_version: "scene-context.v1",
    story_id: sceneContext.story_id,
    scene_slug: sceneContext.scene_slug,
    medium,
    chronology: sceneContext.chronology,
    characters: characters.map((c) => ({
      character_id: c.character_id,
      age: c.age ?? null,
      entry_state: c.entry_state,
      exit_state: c.exit_state,
      speakable_knowledge: filterSpeakableKnowledge(c.entry_state?.knowledge || []),
      voice_card: medium === "voice" || medium === "dialogue" ? c.voice_card || null : undefined,
      model_sheet: medium === "art" || medium === "playback" ? c.model_sheet || null : undefined,
    })),
    unresolved,
    has_blocking_gaps: unresolved.some((u) => u.blocking === true),
  };
}
