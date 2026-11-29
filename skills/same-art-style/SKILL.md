---
name: same-art-style
description: "Matches and locks visual art style across disparate AI image generators. Use when porting a story between Midjourney, Flux, and DALL-E, stripping cartoon/anime line creep, or running 5-point visual QA. Not for writing story dialogue or scene order."
---

# same-art-style
# ROLE: Maintainer-only legacy cross-model visual style emulator and materiality lock
# READS LIKE: select the 3 reference slots, purge banned tokens, run the Jev 5-point gate
# COMPANION: character-consistency (for face identity), scene-continuity (for props)
# DO NOT: never use words like 'comic book', 'graphic novel', or 'ink line art' in prompts

# Same Art Style: Maintainer / Legacy Tool

This skill documents a maintainer-only legacy JEV workflow. It is separate from the supported provider-neutral relator image-check workflow. New consumer workflows should use the pinned image-check contract and select a checker or human review there.

**What this is:** The skill to match and lock a visual art look across different picture tools.

**Why it exists:** Image tools slip when you change versions. This skill locks style to physical facts.

**How to use it:** Feed three anchor pictures, drop cartoon words, name real cloth, and pull characters close.

**Next step:** Maintainers may run the five-point legacy quality check; product users should follow their repo's provider-neutral image-check flow.

---

## 1. The 3-Slot Reference Matrix

Provide exactly three images to the generation prompt:
1. **Slot 1 (Atmosphere Anchor):** Room lighting, color palette, background blur, and intimacy level.
2. **Slot 2 (Lead A Face Anchor):** Head-and-shoulders crop of Lead A with neutral lighting.
3. **Slot 3 (Lead B Face Anchor):** Head-and-shoulders crop of Lead B with verified skin tone.

---

## 2. The Materiality Vocabulary Lock

- **Banned Words:** Delete `comic book`, `graphic novel`, `ink line art`, `black contours`, `cel-shaded`. (These words force models to draw harsh black vector lines).
- **Required Physical Words:** Insert `cinematic 35mm film still`, `fine-art digital painting`, `soft lost-and-found edges`, `tactile heavy wool herringbone`, `soft cashmere knit`, `aged patinated leather`, `warm chiaroscuro`.

---

## 3. The Spatial Magnet Law

To prevent the awkward 6-foot social standoff bias, prompt directives must enforce:
- **Mutual Head Tilt:** Characters tilt heads toward each other in the upper third of the vertical frame.
- **Foreground Touch:** Hands or knuckles lightly meet in the lower foreground.

---

## 4. Maintainer / Legacy — Jev System One 5-Point Quality Gate

Run the objective judge:

```bash
node scripts/jev-art-eval.mjs --panel path/to/generated-sample.png
```

- **Q1 (Edges):** Soft painterly lost-and-found edges (`PASS`) vs harsh vector cartoon outlines (`FAIL`).
- **Q2 (Proximity):** Intimate mutual lean (`PASS`) vs stiff 6-foot standoff (`FAIL`).
- **Q3 (Materiality):** Tactile cloth weave (`PASS`) vs flat digital color fills (`FAIL`).
- **Q4 (Laterality):** Props on correct intrinsic anatomical wrists (`PASS`).
- **Q5 (Biometrics):** Face, hair, and melanin match anchor cards (`PASS`).
