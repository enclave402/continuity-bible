---
title: "Model-Agnostic Art Style Transfer SSOT: 3-Slot Reference Architecture, Materiality Vocabulary Lock, and Spatial Calibration"
doc_id: ref-model-agnostic-art-style-transfer-ssot
triadic_leg: diataxis
diataxis_mode: reference
canonical_path: docs/3-reference/MODEL-AGNOSTIC-ART-STYLE-TRANSFER-SSOT.md
status: active
last_reviewed: 2026-11-06
canonical: true
---

# Model-Agnostic Art Style Transfer SSOT

**What this is:** The rule book for keeping an art look the same across different picture tools.

**Why it exists:** Picture tools slip when you switch makers. This rule ties the look to real facts and three anchor pictures.

**How to use it:** Feed three anchor pictures, drop cartoon words, name real cloth weaves, and pull characters close.

**Next step:** Follow the steps in `docs/2-how-to/HOW-TO-EMULATE-ART-STYLES-ACROSS-MODELS.md`.

---

## 1. The Core Failure Mode: Why Models Drift Between Tools

When a project moves between image generation tools, the visual world often breaks in three distinct ways:

1. **Cartoon and Manga Creep:**
   Prompting with styling words such as `"comic book"`, `"graphic novel"`, or `"ink line art"` triggers training data from manga and anime. The generator produces thick black vector outlines, flat cel shading, and plastic skin, destroying soft painterly lighting.

2. **The Stiff Six-Foot Standoff Bias:**
   Two-character diffusion training sets skew heavily toward street portraits and wide exterior shots. Unless explicitly commanded otherwise, generators position two characters at a safe six-foot social standoff, draining narrative intimacy.

3. **Chirality and Prop Reflection:**
   Unchecked prompts trigger Bilateral Chirality Inversion, flipping watches, rings, or asymmetrical props to the wrong limb.

To achieve [generator independence](../4-explanation/concepts/MODEL-AGNOSTIC-ART-STYLE.md), prompts must not rely on proprietary model syntax. Instead, they compile through a standardized four-layer architecture.

---

## 2. The 3-Slot Reference Architecture

Every image generation prompt in a multi-model pipeline must supply exactly three visual reference anchors:

| Slot | Anchor Purpose | What It Governs | What It Must Not Dictate |
|---|---|---|---|
| **Slot 1** | **Scene Atmosphere Anchor** | Overall color palette, lighting chiaroscuro, background lens blur, room ambiance, and intimacy level. | Character facial biometrics or specific garments. |
| **Slot 2** | **Subject A Biometric Anchor** | Facial bone structure, hair texture, glasses geometry, skin undertone, and signature head proportions. | Scene lighting or garments belonging to Subject B. |
| **Slot 3** | **Subject B Biometric Anchor** | Facial bone structure, hair curls, verified melanin/skin tone, and hand proportions. | Scene lighting or garments belonging to Subject A. |

Each slot isolates one concern. Mixing biometric identity with scene lighting in a single reference creates visual ambiguity.

---

## 3. The Materiality Vocabulary Lock

To eliminate vector line art artifacts, pipelines enforce an explicit Vocabulary Lock:

### Banned Cartoon & Vector Tokens
The following tokens are strictly forbidden in cross-model prompts:
- `comic book`, `comic strip`, `graphic novel`, `manga illustration`
- `ink linework`, `ink contours`, `black line art`, `calligraphic ink lines`
- `cel-shaded`, `flat colors`, `halftone screen tone`, `vector art`

### Required Physical Materiality Tokens
Replace banned tokens with physical, tactile world descriptors:
- **Medium:** `cinematic 35mm film still`, `fine-art digital painting`, `soft lost-and-found edges`, `painterly brush blending`
- **Fabrics & Textures:** `tactile heavy wool herringbone weave`, `soft cashmere knit`, `aged patinated leather`, `natural linen grain`
- **Optics & Atmosphere:** `warm atmospheric chiaroscuro`, `soft directional window light`, `subtle cinematic film grain`, `glittering bokeh discs`, `shallow depth of field`

---

## 4. The Spatial Magnet Law (Proximity Calibration)

Diffusion models place subjects far apart by default. The Spatial Magnet Law overcomes this compositional standoff:

1. **Upper-Third Convergence:** Both characters' heads must tilt subtly toward one another, framed in the upper third of the vertical frame.
2. **Foreground Tactile Contact:** In intimate scenes, hands or fingers must meet in the lower foreground (such as lightly brushing over a shared bag handle or table surface).
3. **Focal Compression:** Prompts specify a portrait focal length (85mm or 105mm) to compress space and soften background elements into warm ambient bokeh.

---

## 5. In-Context Surgical Error Overrides

Reference photographs often contain minor continuity flaws (such as a subject wearing an accidental watch or incorrect ring). Rather than requiring destructive pixel editing or [inpainting](../4-explanation/concepts/FRESH-RENDER-NOT-A-PATCH.md), the prompt acts as an **in-context surgical editor**:

- **Explicit Textual Veto:** The prompt directly overrides the flaw in the reference image (for example: `"Lead A's right wrist is completely bare, with no watch, ring, or bracelet, showing only clean white linen shirt cuff"`).
- **Coordinate Locking:** Props obey [intrinsic anatomical laterality](INTRINSIC-VS-SCREEN-SPACE-LATERALITY.md). An intrinsic left wrist prop projects to screen-right when facing the camera.

---

## 6. Jev System One Closed-Choice Quality Gate

Following [Second checker](../4-explanation/concepts/SECOND-CHECKER.md) (Ethos 11: *The maker does not grade its own work*), the image generator does not evaluate its own output. A separate judge runs the 5-point [quality gate](../4-explanation/concepts/GATE.md) via Jev System One (`jev ask` / `jev score`):

```json
{
  "gate_version": 1,
  "evaluator": "jev-system-one",
  "questions": [
    {
      "id": "q1_edge_rendering",
      "type": "choice",
      "prompt": "Does the image display soft painterly lost-and-found edges rather than harsh cartoon or anime ink outlines?",
      "criteria": ["soft_painterly_edges", "harsh_vector_outlines"]
    },
    {
      "id": "q2_spatial_proximity",
      "type": "choice",
      "prompt": "Do the subjects lean intimately toward each other rather than maintaining a stiff wide standoff?",
      "criteria": ["intimate_lean", "stiff_standoff"]
    },
    {
      "id": "q3_fabric_materiality",
      "type": "choice",
      "prompt": "Do garments exhibit tactile physical weave textures rather than flat digital color fills?",
      "criteria": ["tactile_weave", "flat_fill"]
    },
    {
      "id": "q4_laterality_integrity",
      "type": "choice",
      "prompt": "Are asymmetrical props and watches placed strictly on the intrinsic anatomical limbs declared in the tokens?",
      "criteria": ["correct_laterality", "inverted_laterality"]
    },
    {
      "id": "q5_biometric_fidelity",
      "type": "choice",
      "prompt": "Do facial bones, hair texture, and skin undertones match the registered biometric anchors?",
      "criteria": ["on_model", "off_model"]
    }
  ]
}
```

A generated panel is accepted into the story pipeline only when all five checks return the passing criterion.
