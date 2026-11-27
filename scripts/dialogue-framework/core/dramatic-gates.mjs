/**
 * What this is: dramatic gates that check word count, reading grade, and subtext.
 * Why it exists: lines fail when they narrate pictures, lecture, or run too long.
 * How to use it: call auditDialogueLine and auditSceneStructure on draft lines.
 * Next step: fix any flagged line before saving a draft.
 */
// Story-agnostic dramatic craft & dialogue gates (Master 2 Ready).
// Zero story-specific names, paths, or IDs.

const SCHEMA_MOD = "./dramatic-schema.mjs";
const { TACTIC_VERBS } = await import(SCHEMA_MOD);

const STOPWORDS = new Set([
  "about", "above", "across", "after", "against", "along", "amidst", "among",
  "around", "aside", "away", "back", "behind", "below", "beneath", "beside",
  "between", "beyond", "both", "close", "down", "during", "each", "either",
  "else", "empty", "even", "every", "face", "facing", "from", "front", "half",
  "held", "here", "high", "holding", "inside", "into", "just", "kept", "leaning",
  "left", "like", "long", "looking", "looks", "middle", "more", "most", "much",
  "near", "next", "night", "only", "open", "other", "outside", "over", "past",
  "right", "room", "same", "seen", "shows", "side", "sitting", "some", "standing",
  "still", "such", "that", "their", "them", "then", "there", "these", "they",
  "this", "those", "three", "through", "toward", "towards", "under", "until",
  "upon", "very", "view", "watching", "wearing", "what", "when", "where", "which",
  "while", "with", "within", "without", "would", "your",
]);

const ON_THE_NOSE_PATTERNS = [
  {
    label: "clinical-jargon",
    regex: /\b(attachment\s+style|anxious\s+attachment|avoidant\s+attachment|hyperactivat\w*|deactivat\w*|nervous\s+system|co-?regulat\w*|limbic|protest\s+behavior|emotional\s+bandwidth|sensory\s+overload|dorsal\s+vagal|ventral\s+vagal|abandonment\s+wound|trauma\s+response|enmeshment|stonewalling|gaslighting|narcissis\w*)\b/i,
  },
  {
    label: "feeling-labeling",
    regex: /\bI\s+(?:am\s+feeling|feel)\s+(?:so\s+|completely\s+|utterly\s+)?(?:abandoned|rejected|triggered|avoidant|anxious|overwhelmed|unsafe|flooded|invalidated|dysregulated|detached)\b/i,
  },
  {
    label: "meta-exposition",
    regex: /\b(?:my|your|our)\s+(?:defense\s+mechanism|survival\s+software|coping\s+strategy|core\s+wound|emotional\s+armor)\b/i,
  },
];

export function tokenizeWords(text) {
  if (typeof text !== "string") return [];
  return text
    .replace(/[“”"‘’']/g, "'")
    .match(/[A-Za-z0-9]+(?:'[A-Za-z0-9]+)*/g) || [];
}

export function countSyllablesInWord(rawWord) {
  const word = String(rawWord || "").toLowerCase().replace(/[^a-z]/g, "");
  if (!word) return 0;
  if (word.length <= 3) return 1;
  const cleaned = word
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "")
    .replace(/^y/, "");
  const matches = cleaned.match(/[aeiouy]{1,2}/g);
  return Math.max(1, matches ? matches.length : 1);
}

export function estimateFleschKincaidGrade(text) {
  const words = tokenizeWords(text);
  const wordCount = words.length;
  if (wordCount === 0) return 0;

  const sentenceMatches = String(text)
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const sentenceCount = Math.max(1, sentenceMatches.length);

  let syllables = 0;
  for (const w of words) {
    syllables += countSyllablesInWord(w);
  }

  const grade = 0.39 * (wordCount / sentenceCount) + 11.8 * (syllables / wordCount) - 15.59;
  return Math.max(0, Math.round(grade * 100) / 100);
}

export function extractVisualNouns(visualGroundTruth) {
  if (typeof visualGroundTruth !== "string" || !visualGroundTruth.trim()) return [];
  const words = tokenizeWords(visualGroundTruth.toLowerCase());
  const nouns = new Set();
  for (const w of words) {
    if (w.length < 4) continue;
    if (STOPWORDS.has(w)) continue;
    if (/^\d+$/.test(w)) continue;
    nouns.add(w);
  }
  return [...nouns];
}

/**
 * Audits a single spoken dialogue line against dramatic craft & readability gates:
 * - OVER_WORD_BUDGET (> 12 words)
 * - POSSIBLE_EKPHRASIS (>= 2 visual nouns from visualGroundTruth)
 * - ON_THE_NOSE_EXPOSITION (clinical jargon / raw feeling-labeling regex list)
 * - FK_GRADE_ESTIMATE (syllable-based Flesch-Kincaid grade > 8.0)
 */
export function auditDialogueLine(lineText, segment = {}) {
  const text = typeof lineText === "string" ? lineText.trim() : "";
  const words = tokenizeWords(text);
  const wordCount = words.length;
  const fkGrade = estimateFleschKincaidGrade(text);
  const flags = [];

  if (wordCount > 12) {
    flags.push({
      code: "OVER_WORD_BUDGET",
      severity: "warn",
      message: `Line is ${wordCount} words (budget <= 12 words).`,
      detail: { wordCount, limit: 12 },
    });
  }

  const visualNouns = extractVisualNouns(segment.visualGroundTruth || "");
  const lineWordsSet = new Set(words.map((w) => w.toLowerCase()));
  const matchedVisualNouns = visualNouns.filter((noun) => lineWordsSet.has(noun));
  if (matchedVisualNouns.length >= 2) {
    flags.push({
      code: "POSSIBLE_EKPHRASIS",
      severity: "warn",
      message: `Line echoes ${matchedVisualNouns.length} visual nouns from the frame (${matchedVisualNouns.join(", ")}). Let the picture carry them.`,
      detail: { matchedVisualNouns },
    });
  }

  const expositionMatches = [];
  for (const rule of ON_THE_NOSE_PATTERNS) {
    const m = text.match(rule.regex);
    if (m) expositionMatches.push({ rule: rule.label, match: m[0] });
  }
  if (expositionMatches.length > 0) {
    flags.push({
      code: "ON_THE_NOSE_EXPOSITION",
      severity: "warn",
      message: `Line states clinical or explanatory subtext directly (${expositionMatches.map((m) => m.match).join(", ")}).`,
      detail: { expositionMatches },
    });
  }

  if (fkGrade > 8.0) {
    flags.push({
      code: "FK_GRADE_ESTIMATE",
      severity: "warn",
      message: `Flesch-Kincaid grade ${fkGrade.toFixed(1)} exceeds 8.0 plain-speech target.`,
      detail: { fkGrade, limit: 8.0 },
    });
  }

  return {
    passed: flags.length === 0,
    wordCount,
    fkGrade,
    matchedVisualNouns,
    expositionMatches,
    flags,
  };
}

/**
 * Audits scene-level dramatic structure:
 * - FLAT_SCENE_RISK: missing/invalid tactic OR identical enteringState === leavingState
 */
export function auditSceneStructure(segment = {}, lines = []) {
  const turn = segment.sceneTurn || {};
  const shift = turn.valueShift || {};
  const tactic = typeof turn.tactic === "string" ? turn.tactic.trim().toLowerCase() : "";
  const enteringState = typeof shift.enteringState === "string" ? shift.enteringState.trim() : "";
  const leavingState = typeof shift.leavingState === "string" ? shift.leavingState.trim() : "";

  const flags = [];
  const missingTactic = !tactic || !TACTIC_VERBS.includes(tactic);
  const flatValueShift = !enteringState || !leavingState || enteringState === leavingState;

  if (missingTactic || flatValueShift) {
    const reasons = [];
    if (missingTactic) reasons.push("missing playable tactic");
    if (flatValueShift) {
      reasons.push(
        enteringState && leavingState
          ? `static value state (${enteringState} -> ${leavingState})`
          : "incomplete value shift"
      );
    }
    flags.push({
      code: "FLAT_SCENE_RISK",
      severity: "warn",
      message: `Flat scene risk: ${reasons.join(" and ")}.`,
      detail: { missingTactic, flatValueShift, enteringState, leavingState, tactic },
    });
  }

  const lineAudits = Array.isArray(lines)
    ? lines.map((line) => auditDialogueLine(typeof line === "string" ? line : line?.text || "", segment))
    : [];

  return {
    passed: flags.length === 0 && lineAudits.every((a) => a.passed),
    flags,
    lineAudits,
  };
}
