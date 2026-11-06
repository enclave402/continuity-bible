---
title: "How to emulate art styles across models"
doc_id: how-to-emulate-art-styles-across-models
triadic_leg: diataxis
diataxis_mode: solve
canonical_path: docs/2-how-to/HOW-TO-EMULATE-ART-STYLES-ACROSS-MODELS.md
status: active
last_reviewed: 2026-11-06
canonical: true
---

# How to Emulate Art Styles Across Models

**What this is:** A five-step guide to match an art style on any new picture tool.

**Why it exists:** New picture tools come out every month. This guide helps you move your book without changing its look.

**How to use it:** Pick three anchor pictures, purge cartoon words, pull characters close, run the test, and dial cloth weave.

**Next step:** Read the reference rules in `docs/3-reference/MODEL-AGNOSTIC-ART-STYLE-TRANSFER-SSOT.md`.

---

## Step 1: Select the Three Golden Reference Anchors

Do not feed an arbitrary collection of character photos into a new generator. Select exactly three clean reference images:

1. **Slot 1 (Atmosphere Anchor):** Pick one image that demonstrates the exact lighting, intimacy, and color palette of the target scene.
2. **Slot 2 (Lead A Biometric Anchor):** Pick one head-and-shoulders crop showing Lead A's facial bone structure, signature hair, and skin tone under neutral light.
3. **Slot 3 (Lead B Biometric Anchor):** Pick one head-and-shoulders crop showing Lead B's facial bone structure, hair curls/texture, and verified skin tone.

*Rule:* Never use a wide exterior street scene as the atmosphere anchor for an intimate indoor conversation.

---

## Step 2: Strip Banned Styling Words (Apply the Vocabulary Lock)

Diffusion models associate comic terms with harsh vector linework. Before running a new model:

1. Scan the prompt and delete all occurrences of:
   - `comic book`, `graphic novel`, `manga illustration`
   - `ink line art`, `ink contours`, `black line art`
   - `cel-shaded`, `flat colors`, `halftone screen tone`
2. Insert tactile medium descriptors:
   - `"cinematic 35mm film still, fine-art digital painting, soft lost-and-found edges, painterly brushwork"`

---

## Step 3: Enforce the Spatial Magnet and Laterality Constraints

Default diffusion priors place two people at an awkward six-foot distance. Overcome this compositional bias:

1. **Mandate Head Tilt:** Write `"both subjects lean in close to each other, their heads tilted slightly toward one another in the upper third of the vertical frame"`.
2. **Mandate Tactile Contact:** Write `"their hands meet in the lower foreground, knuckles lightly brushing across the aged leather handle"`.
3. **Enforce Laterality Overrides:** Explicitly veto reference flaws. For example, if an anchor photo accidentally showed a watch on Lead A's right wrist, write: `"Lead A's right wrist is completely bare (no watch, bare wrist, white linen shirt cuff exposed)"`. Obey [intrinsic anatomical laterality](../3-reference/INTRINSIC-VS-SCREEN-SPACE-LATERALITY.md).

---

## Step 4: Run the Jev 5-Point Quality Gate

Once the new model produces candidate panels, do not let the generator grade itself ([Second checker](../4-explanation/concepts/SECOND-CHECKER.md)). Run the objective 5-point evaluation via Jev System One:

```bash
node scripts/jev-art-eval.mjs --panel path/to/sample.png
```

Verify each criterion:
- **Q1 (Edges):** Soft painterly lost-and-found edges (`PASS`), not harsh black ink lines (`FAIL`).
- **Q2 (Proximity):** Intimate mutual lean (`PASS`), not stiff six-foot standoff (`FAIL`).
- **Q3 (Materiality):** Tactile cloth weave (`PASS`), not flat digital fill (`FAIL`).
- **Q4 (Laterality):** Props on correct intrinsic anatomical wrists (`PASS`).
- **Q5 (Biometrics):** Face, hair, and melanin match anchor cards (`PASS`).

---

## Step 5: Dial Physical Materiality Tokens

If the generator output looks overly digital or slick:
1. Add specific physical weave descriptors: `"tactile heavy wool herringbone overcoat"`, `"soft ribbed cashmere knit"`, `"aged patinated full-grain leather"`.
2. Anchor the optics: `"warm chiaroscuro window lighting, shallow depth of field, glittering ambient bokeh discs"`.
3. Save the prompt as the canonical token recipe for that scene. Any generator running this recipe will now produce an on-model panel.
