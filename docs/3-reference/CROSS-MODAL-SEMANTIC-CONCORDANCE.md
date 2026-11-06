---
title: Cross-modal semantic concordance
doc_id: ref-cross-modal-semantic-concordance
triadic_leg: diataxis
diataxis_mode: lookup
canonical_path: docs/3-reference/CROSS-MODAL-SEMANTIC-CONCORDANCE.md
status: active
last_reviewed: 2026-11-06
canonical: true
what: A concordance rule that makes sure story words match the picture.
why: Readers lose focus when words and art show different things.
how: Check each scene with the questions below.
next: Add the check to your test runs.
---

# Cross-modal semantic concordance

**What this is:** a concordance rule that makes sure story words match the picture.
**Why it exists:** readers lose focus when words and art show different things.
**How to use it:** check each scene with the questions below.
**Next step:** add the check to your test runs.

*Also called:* text-image alignment, cross-modal grounding, visual-textual consistency, word-picture interdependence.

## The two core rules

1. **The 100-word density ceiling.** A story spread must never exceed 100 words per art plate. Target density is 60 to 90 words. Long spreads crowd small mobile screens, bury the artwork, and cause reader fatigue.
2. **The strict additive split.** When a spread exceeds 100 words or holds two emotional beats, never delete story words. Split the scene into two sequential spreads and commission an additive macro sensory art plate. Total scene counts only increase.

## The concordance check questions

When evaluating whether artwork matches its narrative prose, the automated judge (or Jev System One) evaluates three closed-choice questions:

| Question ID | Question | Pass Criterion | Fail Criterion |
| :--- | :--- | :--- | :--- |
| `subject_posture_match` | Do character poses, proximity, and gaze directions match the prose? | Poses, proximity, and gaze match the emotional moment described in the text. | Physical poses contradict the prose (e.g. standing apart when the text describes physical contact). |
| `prop_environmental_concordance` | Are declared items, lighting, and venue details faithfully represented? | Named props and setting lighting match the declared scene state. | Props or setting contradict the text (e.g. bright daylight during a midnight scene). |
| `affective_facial_alignment` | Does character facial expression match the emotional valence? | Expressions match the declared emotional state of the scene. | Emotional valence contradicts the text (e.g. smiling during panic or grief). |

## The adapter interface

The check is model-agnostic and vendor-agnostic. Any vision model or multimodal evaluator implements the adapter contract:

```text
checkConcordance(scene) -> {
  slug: string,
  word_count: number,
  density_status: "PASS" | "EXCEEDED",
  concordance_status: "PASS" | "FAIL" | "WARN",
  claims: [
    { id: string, choice: string, confidence: number }
  ],
  split_recommended: boolean
}
```

A spread with `density_status: "EXCEEDED"` or `concordance_status: "FAIL"` is blocked from production builds until split or realigned.
