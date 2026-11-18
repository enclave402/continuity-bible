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

**What this is:** a rule. It makes sure story words match the picture.
**Why it exists:** readers lose focus. Words and art disagree.
**How to use it:** check each scene with the questions below.
**Next step:** add the check to your test runs.

*Also called:* text-image alignment. Cross-modal grounding. Visual-textual consistency. Word-picture interdependence.

## The two core rules

1. **The 100-word density ceiling.** A story spread must never exceed 100 words per art plate. The target density is 60 to 90 words. Long spreads crowd small mobile screens. They bury the artwork. They tire the reader.
2. **The strict additive split.** A spread may exceed 100 words. It may hold two emotional beats. Then never delete story words. Split the scene into two sequential spreads. Commission an added macro sensory art plate. The scene count only rises.

## The concordance check questions

A checker decides whether artwork matches the story prose. Jev System One is one such checker. It answers three questions. Each answer comes from a closed set:

| Question ID | Question | Pass Criterion | Fail Criterion |
| :--- | :--- | :--- | :--- |
| `subject_posture_match` | Do character poses, proximity, and gaze directions match the prose? | Poses, proximity, and gaze match the emotional moment described in the text. | Physical poses contradict the prose (e.g. standing apart when the text describes physical contact). |
| `prop_environmental_concordance` | Are declared items, lighting, and venue details faithfully represented? | Named props and setting lighting match the declared scene state. | Props or setting contradict the text (e.g. bright daylight during a midnight scene). |
| `affective_facial_alignment` | Does character facial expression match the emotional valence? | Expressions match the declared emotional state of the scene. | Emotional valence contradicts the text (e.g. smiling during panic or grief). |

## The adapter interface

The check works with any model. It works with any vendor. A vision model or multimodal evaluator must follow the adapter contract:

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

A spread is blocked from production builds until it is split or realigned. That happens when `density_status: "EXCEEDED"` or `concordance_status: "FAIL"`.
