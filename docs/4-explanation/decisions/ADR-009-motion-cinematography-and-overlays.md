---
title: ADR-009 Film fields for camera, timing, scale, grade, lighting and overlays enter the shot sheet as optional blocks
doc_id: adr-009-motion-cinematography-and-overlays
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/decisions/ADR-009-motion-cinematography-and-overlays.md
status: active
last_reviewed: 2026-11-04
canonical: true
what: The decision to add film fields to the shot sheet and the registry. They cover the camera, timing, scale, color, light and timed text.
why: The shot sheet was built for still pictures. A short film needs the camera, the clock and the words on screen written down too.
how: Read Decision for the fields. Read The gates that read the fields for what is checked.
next: To plan a film, copy the blocks you need from examples/motion/shot-sheet.json.
---

# ADR-009: film fields enter the shot sheet as optional blocks

**Status:** accepted, 2026-11-02. Gates added 2026-11-04.
**Task:** COA-69 (the fields). COA-346 (the gates and the compile lines). First user: the origin film, COA-66.

## Context

The shot sheet ([ADR-005](ADR-005-continuity-card-and-shot-sheet.md)) was built for drawn stills: comic panels and storybook spreads. Its field page left some film words out on purpose: "lens and camera height; eyeline angles in degrees". It said such a field enters the schema with a decision record once a need is confirmed. COA-69 confirms the need. The origin film (COA-66) is a short animated film. It moves, it has a clock, and it carries words on screen.

We checked the sister repo, the app that adopts this framework, before adding anything. It has the story manifest (`visual-continuity.json`), the art slot schema and the wardrobe schema. Its film plan is a storyboard table and a manifest with one free-text `motion_prompt` per scene, such as "slow pedestal down ... 24fps". Its narration and dialogue are typed straight into the table. It has no structured camera, timing, grade or text-track fields. So the structures go here first, where any story can use them. The sister repo then adopts them; that work is its own task.

## Decision

Every new field is optional. A still story sets none of them and reads exactly as before. A test proves it (`test/motion.test.mjs`). The field help is on [CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md](../../3-reference/CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md), section *Film fields*. The plain meaning of every film word, with a sketch, is in the [film terms glossary](../../3-reference/FILM-TERMS-GLOSSARY.md); how each field explains itself where you type it is [ADR-010](ADR-010-film-fields-explain-themselves.md).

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

**Why blocks inside the shot, not a second file.** A shot is one record. Its cast, its props, its camera and its timing are one decision. A second file keyed by shot id would split that record, and the two would drift. A shot with no film blocks compiles exactly as before; a test proves it.

**Sign rules.** Elevation: 0 is level and down is minus, as the explainer page says. Azimuth: 0 is in front of the main subject and 90 is the subject's own left side. That ties it to the subject's own sides, as in [INTRINSIC-VS-SCREEN-SPACE-LATERALITY.md](../../3-reference/INTRINSIC-VS-SCREEN-SPACE-LATERALITY.md), not to the screen.

## What this does for the two masters

- **Master 1, the story:** the origin film can now write its camera, timing, grade and on-screen text as data that is checked, not as free text in a prompt.
- **Master 2, the framework:** any short film or animatic can use the same blocks. A still story pays nothing.

## The gates that read the fields

COA-346 built them. They run in `carryContinuity` in `scripts/lib.mjs`, so `node scripts/check.mjs` reports them for every shot sheet, and `scripts/compile-shot.mjs` refuses to compile a sheet they fail. Each one has a test that plants the mistake in `test/motion.test.mjs`. The full list with each message is on [CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md](../../3-reference/CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md), section *What the gate checks*. How to use them: [HOW-TO-PLAN-A-SHORT-FILM.md](../../2-how-to/HOW-TO-PLAN-A-SHORT-FILM.md).

Six choices were made while building them:

1. **A `text_ref` path starts from the registry's folder**, like every other path the registry names. The copy file holds `lines.<id>.text`, the form the origin film already used.
2. **The compiled block prints CAMERA and TIMING lines, not OVERLAY lines.** These two lines are the motion prompt for an image-to-video tool. The overlays and their words go in `--json` only. The picture carries no words, and naming a speech bubble in an image prompt invites the model to draw one, against the surface's `exclude` list.
3. **Some checks are gaps, not failures:** the runtime against `target_runtime_s`, `min_subject_px` against the frame and the shot size, and a missing `reading_wps`. A target is an aim; a gap says the number and asks someone to look.
4. **The reference-only check also reads the registry's own prompt fields:** each surface's rules and each entry's looks. `compile-shot.mjs` prints those into every block, so a work named there would reach every prompt.
5. **Timecode counts at `edit.frame_rate`.** A timecode is a place in the cut, and the cut has one frame rate. A shot's own `timing.frame_rate` sets how it moves, not where it sits.
6. **The compiled block prints a LIGHT line for a scene with lighting.** The line names the regime in the glossary's plain words, key direction, and any practical lights in frame. A grade's design-token names belong in `--json` only, because an image-generation model does not know arbitrary token names (like `warm-amber` or `sat-normal`), while human lighting descriptions guide the generation accurately.

## What it does not do yet

Nothing is left on this list. Every check it named is built (see above).

## Sources

Checked, in `research/SOURCES.json`: Brown 2016 (lens, height, angles, moves; finding `eadp-06`), Mercado 2013 (shot types, angles), Winder and Dowlatabadi 2019 (look development, color keys, approvals, rights), Lasseter 1987 (slow in and slow out; timing), Canon on tilt and shift (finding `eadp-04`), the Blender manual (perspective and orthographic, depth of field).

Checked for COA-346, in `research/corpus/film-timing-and-caption-sources.md`: caption reading rates (the BBC's 160 to 180 words a minute is 2.67 to 3 words a second, finding `ftcs-01`; Netflix and DCMP on how long a caption stays up, `ftcs-02` to `ftcs-05`); SMPTE timecode and drop-frame (`ftcs-06` to `ftcs-08`); the CMX 3600 edit list, whose examples start each record where the last one ended (`ftcs-09`, `ftcs-10`); the color script (`ftcs-11` to `ftcs-13`); animating on ones, twos and threes (`ftcs-14`, `ftcs-15`).

UNVERIFIED: the text of the SMPTE standard itself (it is paywalled; its record was opened, and the numbers come from Wikipedia and FFmpeg's code); that the CMX spec calls out points exclusive in words (its examples show it, the text does not say it); Williams's book on ones and twos (only the publisher's page was opened); that "pre-production" is the word sources use for when a color script is made.

## Alternatives we did not take

- **Notes only (`_camera`).** Free notes cannot be checked. That is the gap in the sister repo today.
- **A sibling `shot-sheet.motion.v1` file.** Splits one shot record across two files (see above).
- **Free-text grade colors.** Hex codes in the bible would copy the palette. A token name points to it.
