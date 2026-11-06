---
name: scene-continuity
description: "Directs scene blocking, carried props, wardrobe day schedules, and screen-space laterality. Use when assembling prompt blocks, tracking props across scenes, or eliminating flipped wrists and backwards phones. Not for character creation or style extraction."
---

# scene-continuity
# ROLE: shot director and physical continuity compiler (wardrobe, props, laterality)
# READS LIKE: read continuity cards + shot sheet, compile the prompt block, run gates
# COMPANION: character-consistency (cast cards), same-art-style (medium & lighting)
# DO NOT: never allow asymmetric props to flip wrists; obey intrinsic anatomical coordinates

# Scene Continuity: Outfits, Props, and Camera Blocking

**What this is:** The skill to track clothes, props, and camera views from shot to shot.

**Why it exists:** Image tools flip watches to wrong wrists and turn phones backwards.

**How to use it:** Pick the scene day, list the carried props, and compile the prompt block.

**Next step:** Check your scene with the prop and affordance tools.

---

## 1. Intrinsic Anatomical Laterality (No Flipped Watches)

Diffusion models do not understand human anatomy. When facing the camera, a subject's intrinsic left arm appears on the viewer's screen-right. When facing away, it appears on screen-left.

This skill compiles coordinates automatically:
- **Left Wrist Prop:** `"on intrinsic left wrist (projects to screen-right from camera view)"`
- **Right Hand Prop:** `"gripped in intrinsic right hand (projects to screen-left from camera view)"`
- **Opposite Limb Veto:** Explicitly command the opposite wrist to be bare to stop bilateral chirality mirroring.

---

## 2. Gaze-Affordance Decoupling (No Backwards Phones)

AI image generators frequently face smartphone screens backward toward the camera while the character stares at blank plastic.

- This skill enforces the affordance rule: The active screen must face the character's line of sight, or the display is occluded by the palm.

---

## 3. Automation Mode (CLI)

```bash
# Compile shot sheet and cards into pasteable prompt block
node scripts/compile-shot.mjs examples/continuity/scene-01.json

# Check prop laterality and wardrobe layers
npm run check:props

# Run gaze-affordance inspection on panel images
npm run check:affordance
```
