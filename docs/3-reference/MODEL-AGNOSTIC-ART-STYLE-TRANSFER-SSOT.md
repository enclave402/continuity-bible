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

**What this is:** One rule book for one art look across many picture tools.

**Why it exists:** Picture tools slip when you switch makers. This rule ties the look to real facts and three anchor pictures.

**How to use it:** Feed three anchor pictures and drop cartoon words. Name real cloth weaves and pull characters close.

**Next step:** Follow the steps in `docs/2-how-to/HOW-TO-EMULATE-ART-STYLES-ACROSS-MODELS.md`.

---

## 1. The Core Failure Mode: Why Models Drift Between Tools

When a project moves to a new picture tool, the look often breaks in three ways:

1. **Cartoon and Manga Creep:**
   Some words push the tool toward cartoon and manga art. These words are `"comic book"`, `"graphic novel"` and `"ink line art"`. The tool then draws thick black outlines, flat colour and plastic skin, and the soft painted light is gone.

2. **The Stiff Six-Foot Standoff Bias:**
   Most training photos of two people are street or wide outdoor shots. So the tool puts two people about six feet apart. Unless you tell it not to, that kills the close, private feel.

3. **Chirality and Prop Reflection:**
   A left-right flip: if you say nothing, the tool may move a watch or ring. A one-sided prop can land on the wrong arm or hand.

To get [generator independence](../4-explanation/concepts/MODEL-AGNOSTIC-ART-STYLE.md), a prompt must not lean on one maker's private syntax. Every prompt is built in four layers. The layers are the same each time.

---

## 2. The 3-Slot Reference Architecture

Every prompt in a multi-tool pipeline carries exactly three anchor pictures. Each slot has one job only.

| Slot | Anchor Purpose | What It Governs | What It Must Not Dictate |
|---|---|---|---|
| **Slot 1** | **Scene Atmosphere Anchor** | The colour range, the light and shadow, the soft background blur, the room mood and how close the scene feels. | A person's face or a person's clothes. |
| **Slot 2** | **Subject A Biometric Anchor** | Face shape, hair, glasses shape, skin tone and head size. | The scene light, or clothes worn by Subject B. |
| **Slot 3** | **Subject B Biometric Anchor** | Face shape, hair curls, checked skin tone and hand size. | The scene light, or clothes worn by Subject A. |

If you mix a face with scene light in one picture, the tool gets a mixed signal, and the result is unclear.

---

## 3. The Materiality Vocabulary Lock

To stop flat vector outlines, every pipeline runs a word lock.

### Banned Cartoon & Vector Tokens
Never put these words in a cross-tool prompt.

- `comic book`, `comic strip`, `graphic novel`, `manga illustration`
- `ink linework`, `ink contours`, `black line art`, `calligraphic ink lines`
- `cel-shaded`, `flat colors`, `halftone screen tone`, `vector art`

### Required Physical Materiality Tokens
Swap the banned words for these, because they name real things you can touch.

- **Medium:** `cinematic 35mm film still`, `fine-art digital painting`, `soft lost-and-found edges`, `painterly brush blending`
- **Fabrics & Textures:** `tactile heavy wool herringbone weave`, `soft cashmere knit`, `aged patinated leather`, `natural linen grain`
- **Optics & Atmosphere:** `warm atmospheric chiaroscuro`, `soft directional window light`, `subtle cinematic film grain`, `glittering bokeh discs`, `shallow depth of field`

---

## 4. The Spatial Magnet Law (Proximity Calibration)

Picture tools put people far apart by default, so the Spatial Magnet Law pulls them back in.

1. **Upper-Third Convergence:** Both heads tilt a little toward each other in the top third of a tall frame.
2. **Foreground Tactile Contact:** In close scenes, hands or fingers meet in the lower front. For example, they brush a shared bag handle or a table top.
3. **Focal Compression:** The prompt asks for a portrait lens (85mm or 105mm). A long lens squeezes the space and melts the background into soft warm blur.

---

## 5. In-Context Surgical Error Overrides

A reference photo often has a small flaw, such as a watch worn by accident or the wrong ring. You do not need to edit pixels or [paint over the shot](../4-explanation/concepts/FRESH-RENDER-NOT-A-PATCH.md), because the prompt is the editor.

- **Explicit Textual Veto:** The prompt names the flaw and cancels it. For example: `"Lead A's right wrist is completely bare, with no watch, ring, or bracelet, showing only clean white linen shirt cuff"`.
- **Coordinate Locking:** Props follow [intrinsic anatomical laterality](INTRINSIC-VS-SCREEN-SPACE-LATERALITY.md). A prop on a person's own left wrist shows on the right side of the picture. That holds when the person faces the camera.

---

## 6. Jev System One Closed-Choice Quality Gate

This follows the [Second checker](../4-explanation/concepts/SECOND-CHECKER.md) rule: the maker does not grade its own work (Ethos 11). So the picture tool never grades its own work. A separate judge runs the 5-point [quality gate](../4-explanation/concepts/GATE.md) through Jev System One (`jev ask` / `jev score`).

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

A panel joins the story pipeline only when all five checks give the passing answer.
