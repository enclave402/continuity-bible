/**
 * What this is: the dramatic schema for macro beats, tactics, and state shifts.
 * Why it exists: every scene turn needs one clear shape across stories.
 * How to use it: call normalizeDramaticSegment on raw scene data.
 * Next step: pass the normalized segment to prompt-engine.mjs.
 */
// Story-agnostic dramatic structure schema (Master 2 Ready).
// Zero story-specific names, paths, or IDs.

export const MACRO_BEATS = Object.freeze([
  "setup",
  "catalyst",
  "debate",
  "break_into_two",
  "escalation",
  "midpoint",
  "all_is_lost",
  "dark_night",
  "break_into_three",
  "climax",
  "resolution",
]);

export const REGULATION_STATES = Object.freeze([
  "baseline",
  "hyperactivated",
  "deactivated",
  "flooded",
  "coregulated",
  "earned_security",
]);

export const TACTIC_VERBS = Object.freeze([
  "probe",
  "deflect",
  "withhold",
  "pursue",
  "appease",
  "accuse",
  "anchor",
  "surrender",
  "repair",
  "witness",
]);

function cleanString(value, fallback = "") {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function clampCharge(value, fallback = 0.5) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(1, Math.round(num * 100) / 100));
}

function normalizeRegulationState(state, fallback = "baseline") {
  const candidate = cleanString(state, fallback).toLowerCase();
  return REGULATION_STATES.includes(candidate) ? candidate : fallback;
}

function normalizeMacroBeat(beat, fallback = "setup") {
  const candidate = cleanString(beat, fallback).toLowerCase();
  return MACRO_BEATS.includes(candidate) ? candidate : fallback;
}

function normalizeTactic(tactic, fallback = "probe") {
  const candidate = cleanString(tactic, fallback).toLowerCase();
  return TACTIC_VERBS.includes(candidate) ? candidate : fallback;
}

function normalizeTrajectoryEntry(entry) {
  const character = cleanString(entry?.character, "Speaker");
  const regulationState = normalizeRegulationState(entry?.regulationState, "baseline");
  const energyCharge = clampCharge(entry?.energyCharge, 0.5);
  const rawDelta = Number(entry?.arcDelta);
  const arcDelta = Number.isFinite(rawDelta) ? Math.round(rawDelta * 100) / 100 : 0;
  return {
    character,
    regulationState,
    energyCharge,
    arcDelta,
  };
}

/**
 * Normalizes any segment payload into the `dramatic-segment.v1` contract
 * (extending `segment.v1` with `macroBeat`, `sceneTurn`, and `trajectory`).
 */
export function normalizeDramaticSegment(rawSegment = {}) {
  const rawTurn = rawSegment.sceneTurn || {};
  const rawShift = rawTurn.valueShift || {};

  const enteringState = normalizeRegulationState(
    rawShift.enteringState ?? rawSegment.enteringState,
    "baseline"
  );
  const leavingState = normalizeRegulationState(
    rawShift.leavingState ?? rawSegment.leavingState,
    enteringState
  );

  const polarity =
    cleanString(rawShift.polarity) ||
    (enteringState === leavingState
      ? "static"
      : leavingState === "coregulated" || leavingState === "earned_security"
        ? "positive"
        : "charged");

  const trajectory = Array.isArray(rawSegment.trajectory)
    ? rawSegment.trajectory.map(normalizeTrajectoryEntry)
    : [];

  const canonDialogue = Array.isArray(rawSegment.canonDialogue)
    ? rawSegment.canonDialogue
        .map((line) => ({
          speaker: cleanString(line?.speaker, "Speaker"),
          quote: cleanString(line?.quote, ""),
        }))
        .filter((line) => line.quote.length > 0)
    : [];

  return {
    schemaVersion: "dramatic-segment.v1",
    id: cleanString(rawSegment.id || rawSegment.slug, "segment-unknown"),
    slug: cleanString(rawSegment.slug || rawSegment.id, "segment-unknown"),
    index: Number.isFinite(Number(rawSegment.index)) ? Number(rawSegment.index) : 1,
    actKey: cleanString(rawSegment.actKey, "act-1"),
    act: cleanString(rawSegment.act, "Act 1"),
    title: cleanString(rawSegment.title, "Untitled Segment"),
    lens: cleanString(rawSegment.lens, ""),
    focalCharacter: cleanString(rawSegment.focalCharacter, "Focal Character"),
    characters: Array.isArray(rawSegment.characters)
      ? rawSegment.characters.map((c) => cleanString(c)).filter(Boolean)
      : [],
    visualGroundTruth: cleanString(rawSegment.visualGroundTruth, ""),
    semanticMeaning: cleanString(rawSegment.semanticMeaning, ""),
    teachesMe: cleanString(rawSegment.teachesMe, ""),
    teachesThem: cleanString(rawSegment.teachesThem, ""),
    tone: cleanString(rawSegment.tone, ""),
    temperature: cleanString(rawSegment.temperature, ""),
    time: cleanString(rawSegment.time, ""),
    panelUrl: cleanString(rawSegment.panelUrl, ""),
    canonDialogue,
    macroBeat: normalizeMacroBeat(rawSegment.macroBeat, "setup"),
    sceneTurn: {
      objective: cleanString(
        rawTurn.objective,
        "Get a concrete answer or shift the other person's stance."
      ),
      obstacle: cleanString(
        rawTurn.obstacle,
        "The other person's defensive posture or unspoken tension."
      ),
      tactic: normalizeTactic(rawTurn.tactic, "probe"),
      valueShift: {
        enteringState,
        leavingState,
        polarity,
      },
    },
    trajectory,
  };
}
