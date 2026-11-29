---
title: "How to emulate art styles across models"
doc_id: how-to-emulate-art-styles-across-models
triadic_leg: diataxis
diataxis_mode: solve
canonical_path: docs/2-how-to/HOW-TO-EMULATE-ART-STYLES-ACROSS-MODELS.md
status: active
last_reviewed: 2026-11-18
canonical: true
---

# How to Emulate Art Styles Across Models

**What this is:** A five-step guide to match an art style on any new picture tool.

**Why it exists:** New picture tools come out each month. This guide keeps your book's look the same when you move.

**How to use it:** Pick three anchors. Cut cartoon words. Pull the pair close. Run the check. Dial the cloth.

**Next step:** Read the rules in `docs/3-reference/MODEL-AGNOSTIC-ART-STYLE-TRANSFER-SSOT.md`.

---

## Step 1: Select the Three Golden Reference Anchors

Do not feed a pile of random photos to a new tool. Pick three clean pictures.

1. **Slot 1 (Atmosphere Anchor):** one picture with the light, the warmth and the colours of the scene you want.
2. **Slot 2 (Lead A Biometric Anchor):** one head-and-shoulders crop. It shows Lead A's face shape, hair and skin tone in flat light.
3. **Slot 3 (Lead B Biometric Anchor):** the same crop of Lead B. It shows the face shape, the hair and the checked skin tone.

*Rule:* never use a wide street scene as the anchor for a quiet talk indoors.

---

## Step 2: Strip Banned Styling Words (Apply the Vocabulary Lock)

Picture tools read comic words as hard ink lines. Before you run a new tool:

1. Scan the prompt and delete every case of:
   - `comic book`, `graphic novel`, `manga illustration`.
   - `ink line art`, `ink contours`, `black line art`.
   - `cel-shaded`, `flat colors`, `halftone screen tone`.
2. Add words that name real paint and film:
   - `"cinematic 35mm film still, fine-art digital painting, soft lost-and-found edges, painterly brushwork"`.

---

## Step 3: Enforce the Spatial Magnet and Laterality Constraints

Most tools park two people a step apart. Break that habit.

1. **Mandate Head Tilt:** write `"both subjects lean in close to each other, their heads tilted slightly toward one another in the upper third of the vertical frame"`.
2. **Mandate Tactile Contact:** write `"their hands meet in the lower foreground, knuckles lightly brushing across the aged leather handle"`.
3. **Enforce Laterality Overrides:** say what must not be there. If an anchor shows a watch on the wrong wrist, write: `"Lead A's right wrist is completely bare (no watch, bare wrist, white linen shirt cuff exposed)"`.

Obey [intrinsic anatomical laterality](../3-reference/INTRINSIC-VS-SCREEN-SPACE-LATERALITY.md).

---

## Step 4: Run the Jev 5-Point Quality Gate (Maintainer / Legacy)

This is a maintainer-only legacy JEV tool. It is separate from the supported provider-neutral relator image-check workflow. Product repos should use their pinned `image-check-contract.v1` evaluator and choose a provider or human review there.

Do not let the tool grade its own work ([Second checker](../4-explanation/concepts/SECOND-CHECKER.md)). Run the check through Jev System One:

```bash
node scripts/jev-art-eval.mjs --panel path/to/sample.png
```

Each point passes or fails on its own:

- **Q1 (Edges):** soft painted edges pass. Hard black ink fails.
- **Q2 (Proximity):** the pair lean in. A stiff gap fails.
- **Q3 (Materiality):** you can see the cloth weave. A flat fill fails.
- **Q4 (Laterality):** props sit on the right wrist.
- **Q5 (Biometrics):** face, hair and skin tone match the anchor cards.

---

## Step 5: Dial Physical Materiality Tokens

If the output looks too smooth or too digital:

1. Name the cloth. Use `"tactile heavy wool herringbone overcoat"`, `"soft ribbed cashmere knit"` or `"aged patinated full-grain leather"`.
2. Name the light. Use `"warm chiaroscuro window lighting, shallow depth of field, glittering ambient bokeh discs"`.
3. Save the prompt as the recipe for that scene. Any tool that runs the recipe gives you a panel on model.
