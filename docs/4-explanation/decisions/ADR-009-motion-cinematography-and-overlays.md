---
title: ADR-009 Film fields for camera, timing, scale, grade, lighting and overlays enter the shot sheet as optional blocks
doc_id: adr-009-motion-cinematography-and-overlays
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/decisions/ADR-009-motion-cinematography-and-overlays.md
status: active
last_reviewed: 2026-11-02
canonical: true
what: The decision to add film fields to the shot sheet and the registry. They cover the camera, timing, scale, color, light and timed text.
why: The shot sheet was built for still pictures. A short film needs the camera, the clock and the words on screen written down too.
how: Read Decision for the fields. Read What it does not do yet for the checks still to build.
next: To plan a film, copy the blocks you need from examples/motion/shot-sheet.json.
---

# ADR-009: film fields enter the shot sheet as optional blocks

**Status:** accepted, 2026-11-02.
**Task:** COA-69. First user: the origin film, COA-66.

## Context

The shot sheet ([ADR-005](ADR-005-continuity-card-and-shot-sheet.md)) was built for drawn stills: comic panels and storybook spreads. Its field page left some film words out on purpose: "lens and camera height; eyeline angles in degrees". It said such a field enters the schema with a decision record once a need is confirmed. COA-69 confirms the need. The origin film (COA-66) is a short animated film. It moves, it has a clock, and it carries words on screen.

We checked the sister repo, the app that adopts this framework, before adding anything. It has the story manifest (`visual-continuity.json`), the art slot schema and the wardrobe schema. Its film plan is a storyboard table and a manifest with one free-text `motion_prompt` per scene, such as "slow pedestal down ... 24fps". Its narration and dialogue are typed straight into the table. It has no structured camera, timing, grade or text-track fields. So the structures go here first, where any story can use them. The sister repo then adopts them; that work is its own task.

## Decision

Every new field is optional. A still story sets none of them and reads exactly as before. A test proves it (`test/motion.test.mjs`). The field help is on [CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md](../../3-reference/CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md), section *Film fields*. The plain meaning of each camera word is on [CAMERA-AND-LOOK-EXPLAINERS-A-D.md](../../3-reference/CAMERA-AND-LOOK-EXPLAINERS-A-D.md).

| Block | Where | Holds | Industry practice it follows |
|---|---|---|---|
| `edit` | top of the shot sheet | `frame_rate`, `resolution`, `aspect`, `target_runtime_s`, `order[]` (the cut order, an edit decision list or EDL), `reading_wps`, `scale` | the editor's sequence settings and EDL |
| `grades` | top of the shot sheet | one color script entry per look: `key_light`, `practicals`, `saturation`, `contrast`, `lift`, `gamma`, `gain`, `lut` | the color script and the grade notes |
| `grade`, `lighting` | scene header | which grade; `lighting.regime`, `key_direction`, `practicals[]` (prop ids) | the gaffer's lighting plan |
| `camera` | shot | `elevation_deg`, `azimuth_deg`, `roll_deg`, `height_m`, `lens_equiv_mm`, `projection`, `focus_plane{position, height}`, `dof_falloff{top, bottom}`, `bokeh`, `camera_move`, `move_speed`, `easing` | the camera report (camera sheet) |
| `timing` | shot | `duration_s` or `tc_in`/`tc_out`, `frame_rate`, `motion_cadence`, `time_scale`, `transition_in`, `transition_out`, `transition_s` | the lined script, the exposure sheet and the EDL |
| `scale` | `edit` (default) and shot | `scene_scale` (1:N), `min_subject_px` | the miniature look of tilt-shift work |
| `overlays[]` | shot | timed text records: `id`, `type`, `speaker`, `anchor`, `in_s`, `out_s`, `text_ref` | the caption or subtitle track, kept apart from the picture |
| `medium`, `resolution`, `fps`, `codec` | a render surface in the registry | a `video` surface beside the still ones | the delivery spec |
| `look_dev` | a render surface | style frames with `ref`, `shows`, `license`, `status`, `reference_only`; approved test frames | the look bible and its [approval steps](../concepts/APPROVAL-STEPS.md) |
| `reference_policy` | a render surface | the outside works a prompt may never name | rights and clearances |

**What we do beyond the standard.** Three rules come from this repo, not from film practice.

1. **No words in the shot sheet.** An overlay holds `text_ref`, a pointer into the copy source (COA-68). The schema refuses a `text` field. The words stay in [one home](../concepts/ONE-HOME-FOR-EACH-FACT.md), like names do.
2. **No hex in the bible.** Every grade value must look like a design-token name (lower case, digits, dots, dashes). `#ffaa00` fails. The palette owns the colors.
3. **Numbers in the right range.** Focus band numbers are 0 to 1. Elevation is -90 to 90. Azimuth is 0 up to 360. Timecode is `HH:MM:SS:FF`. To check these, the repo's small schema checker now reads `maximum`, `exclusiveMinimum`, `exclusiveMaximum` and `pattern`.

**Why blocks inside the shot, not a second file.** A shot is one record. Its cast, its props, its camera and its timing are one decision. A second file keyed by shot id would split that record, and the two would drift. The compile step keeps ignoring these blocks for now, so the still prompt block is unchanged.

**Sign rules.** Elevation: 0 is level and down is minus, as the explainer page says. Azimuth: 0 is in front of the main subject and 90 is the subject's own left side. That ties it to the subject's own sides, as in [INTRINSIC-VS-SCREEN-SPACE-LATERALITY.md](../../3-reference/INTRINSIC-VS-SCREEN-SPACE-LATERALITY.md), not to the screen.

## What this does for the two masters

- **Master 1, the story:** the origin film can now write its camera, timing, grade and on-screen text as data that is checked, not as free text in a prompt.
- **Master 2, the framework:** any short film or animatic can use the same blocks. A still story pays nothing.

## What it does not do yet

These are the gates that read the new fields. They are written as their own task, so this change stays small and safe.

- Every overlay `speaker` and `anchor.who` resolves to a registry token of the story.
- Every `text_ref` resolves to an entry in the copy source.
- Reading time: `out_s - in_s` is at least the words in the copy entry divided by `edit.reading_wps`.
- `out_s` is after `in_s`, and both fall inside the shot's `duration_s`.
- `tc_out` is after `tc_in`, and the cut has no gap or overlap.
- A scene's `grade` is a key of `grades`; every `edit.order` entry names a real scene and shot.
- `lighting.practicals[]` are prop ids.
- `min_subject_px` versus the shot size and `resolution`, flagged as a gap.
- The phrase gate fails any prompt that names a `reference_policy.reference_only` work.
- `compile-shot.mjs` prints CAMERA, TIMING and OVERLAY lines, and a video surface adds its fps and aspect to KEEP.
- The runtime is summed from `duration_s` by a script and compared with `target_runtime_s`.

## Sources

Checked, in `research/SOURCES.json`: Brown 2016 (lens, height, angles, moves; finding `eadp-06`), Mercado 2013 (shot types, angles), Winder and Dowlatabadi 2019 (look development, color keys, approvals, rights), Lasseter 1987 (slow in and slow out; timing), Canon on tilt and shift (finding `eadp-04`), the Blender manual (perspective and orthographic, depth of field).

UNVERIFIED, to be carded before the gates above rely on them: SMPTE timecode (`HH:MM:SS:FF`, drop-frame marked with `;`); the CMX 3600 EDL as the common edit list form; caption reading rates used by broadcasters; the color script as a pre-production document in animation studios; animating on ones and twos. The field shapes do not depend on the exact numbers in those sources. The reading-time gate will.

## Alternatives we did not take

- **Notes only (`_camera`).** Free notes cannot be checked. That is the gap in the sister repo today.
- **A sibling `shot-sheet.motion.v1` file.** Splits one shot record across two files (see above).
- **Free-text grade colors.** Hex codes in the bible would copy the palette. A token name points to it.
