---
title: How to plan a short film in the shot sheet
doc_id: how-to-plan-a-short-film
triadic_leg: diataxis
diataxis_mode: solve
canonical_path: docs/2-how-to/HOW-TO-PLAN-A-SHORT-FILM.md
status: active
last_reviewed: 2026-11-04
canonical: true
what: How to plan a short film or an animatic in the shot sheet, so the gate checks the camera, the clock and the words on screen.
why: A film is made by several tools from one plan. If the plan is checked data, the tools cannot drift apart, and no caption flashes by too fast to read.
how: Let the tool ask you (the quick way), or follow the six steps by hand. Every command runs from the folder that holds your character-registry.json.
next: Copy the blocks you need from examples/motion/shot-sheet.json into your own shot sheet.
---

# How to plan a short film in the shot sheet

Outcome: a shot sheet whose shots move. Each shot says where the camera stands, how long it lasts and what words show over it. The gate refuses a caption nobody can read in time, a speaker who is not in your story, a cut with a gap in it, and a prompt that names a work you may only study. Each shot compiles to a block you paste into a still maker, with two extra lines that are the motion prompt for an image-to-video tool.

This page is for any film made from a shot sheet. It builds on [HOW-TO-KEEP-CONTINUITY-SHOT-TO-SHOT.md](HOW-TO-KEEP-CONTINUITY-SHOT-TO-SHOT.md): you already have continuity cards and a shot sheet that pass. For a tilt-shift doll film with an HTML balloon page and a shot list, read [HOW-TO-PLAN-A-DIORAMA-FILM.md](HOW-TO-PLAN-A-DIORAMA-FILM.md) after this one. Every field is on [CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md](../3-reference/CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md), section *Film fields*. Why it is built this way: [ADR-009](../4-explanation/decisions/ADR-009-motion-cinematography-and-overlays.md).

Industry practice this follows: the camera report, the exposure sheet, the edit decision list (EDL) and the caption track. What it adds: the words never live in the plan, only a pointer to them, and every number a person could get wrong is worked out by the [gate](../4-explanation/concepts/GATE.md).

Every film word on this page is explained, with a safe answer and a small sketch, in the [film terms glossary](../3-reference/FILM-TERMS-GLOSSARY.md). You never need another app or a search engine.

## The quick way: let the tool ask you

```bash
node ../scripts/plan-film.mjs --ask --sheet shot-sheet.json --scene 01-park --write
```

Before each question it shows what the word means and the safe answer. Press Enter to take the safe answer, type `?` for more help, or answer in your own words: `15 down`, `close`, `160 cm`, `48 frames`, `crossfade`. It says how it read each answer, so nothing is misread in silence. At the start of each shot you can pick a ready-made look by name or by feeling ("make it look tiny" picks Toy town). The words on screen go into the copy file; the shot sheet gets only a pointer to them. It works out how long each caption must stay up from your reading speed.

Two more commands help while you plan:

```bash
node ../scripts/plan-film.mjs --explain dolly    # what a film word means, and what to type
node ../scripts/plan-film.mjs --looks            # every ready-made look and what it sets
```

The steps below do the same by hand, and say what each block is for.

## 1. Set the film's defaults

Add an `edit` block at the top of the shot sheet:

```json
"edit": { "frame_rate": 24, "resolution": "1920x1080", "aspect": "16:9", "target_runtime_s": 12, "reading_wps": 3 }
```

- `reading_wps` is how many words a second a viewer reads. The BBC asks for 160 to 180 words a minute, which is 2.67 to 3 a second. For young children go slower: the DCMP's 130 words a minute is about 2.17. Both are in `research/corpus/film-timing-and-caption-sources.md` (findings `ftcs-01` and `ftcs-04`).
- `target_runtime_s` is what you aim for. Never type the real runtime. The gate adds up the shots and tells you if they differ.

## 2. Write the color script and the light

A color script is one look per part of the film. Write each look once under `grades`, with design-token names from your palette, never hex codes. The sample palette `examples/motion/palette.tokens.json` shows a token file, and each color word in the glossary has a **Your tokens** line that says which name goes where. A scene header names its look with `grade`, and its light sources with `lighting.practicals`, which are prop ids:

```json
"grades": { "late-night-kitchen": { "key_light": "warm-amber", "saturation": "sat-low" } }
```

The gate fails a `grade` that is not a key of `grades`, and a practical that is a person or no id at all.

## 3. Write the words first, in a copy file

Every caption and bubble is one line in a copy file. The shot sheet only points at it. Make `copy/film.json`:

```json
{ "lines": { "s14-bubble-1": { "kind": "bubble", "speaker": "{{sam-hayes}}", "text": "{{chloe-jenkins:nickname}}, is this a red flag?" } } }
```

Then declare it as a token source in `character-registry.json`, so a name typed into a line fails like anywhere else:

```json
{ "file": "copy/*.json", "why": "the words on screen; names are tokens" }
```

## 4. Plan each shot

Give each moving shot a `camera`, a `timing` and its `overlays`:

```json
{
  "id": "14b", "size": "close-up",
  "camera": { "elevation_deg": 0, "azimuth_deg": 30, "lens_equiv_mm": 85, "camera_move": "static" },
  "timing": { "duration_s": 7, "motion_cadence": "twos", "transition_in": "cut", "transition_out": "dissolve", "transition_s": 1 },
  "overlays": [{ "id": "14b-1", "type": "bubble", "speaker": "{{sam-hayes}}", "anchor": { "who": "{{sam-hayes}}", "offset": "above-left" }, "in_s": 1, "out_s": 5, "text_ref": "copy/film.json#s14-bubble-1" }]
}
```

- `text_ref` is `<file>#<line id>`. The path starts from the folder that holds your registry.
- Timing is `duration_s`, or `tc_in` and `tc_out` in `HH:MM:SS:FF`. A shot's `tc_out` is the first frame of the next shot, so the next shot's `tc_in` is the same label.
- `on twos` means each drawing is held for two frames: 12 drawings a second at 24 frames a second (finding `ftcs-14`).
- When the cut runs in a different order from the sheet, list it in `edit.order` as `<scene>/<shot id>`.

### Or pick a ready-made look

Instead of typing camera numbers, a shot can name a preset. It fills the camera, timing, scale and size values the shot does not set itself; the shot's own values win:

```json
{ "id": "01a", "preset": "toy-town", "timing": { "duration_s": 4 } }
```

`toy-town` tips the camera 35 degrees down from high up, with an 85 mm lens, a thin sharp stripe with hard blur above and below, the world at four times real speed, and a 1:87 model scale. Each preset lists what it sets and why: `node ../scripts/plan-film.mjs --looks`, or the presets table in the [glossary](../3-reference/FILM-TERMS-GLOSSARY.md). A preset name that does not exist fails, and the message names the closest one.

## 5. Run the gate

```bash
node ../scripts/check.mjs
```

It runs every check on the film fields, along with everything it already checked. These are the messages you will see:

| Message | Meaning | Do |
|---|---|---|
| `overlay 14b-1: shows 7 words for 1 s; at 3 words a second it needs 2.333 s` | the words leave before they can be read | keep it up longer, or cut the line |
| `text_ref "copy/film.json#s14-bubble-2" does not resolve` | no such line in the copy file | write the line, or fix the id |
| `speaker "{{sam}}" is no registry id, token or known name` | the speaker is not a character of the story | write the token of a real entry |
| `leaves at 8 s but the shot lasts 7 s` | the text outlives its shot | end it sooner, or lengthen the shot |
| `tc_in 00:00:05:02 leaves a gap of 2 frame(s) after ...` | the cut has a hole in it | set `tc_in` to the shot before's `tc_out` |
| `has frame 24, but at 24 frames a second the frame field runs 00 to 23` | not a real timecode | count frames from 00 |
| `grade "day" is not a key of grades` | a look you did not write | add it to `grades`, or fix the name |
| `names "Wes Anderson", a reference-only work` | a prompt or template names a work you may only study | describe the look in your own words on the surface |
| `gap: ... the shots in the cut run 14 s, 2 s over edit.target_runtime_s (12 s)` | the film is longer than you aimed | trim, or change the target |
| `gap: ... a wide shot shows a whole figure, and Sam speaks in it` | a speaker may be too small to know | check the frame, or tighten the shot |

A line that starts with `gap:` passes. It asks you to look.

A field with the wrong kind of value names the film word in plain words and gives the fix. For example:

```text
scene 14-read-at-1152, shot 14a: camera.elevation_deg is "15 down", words in quotes, but it takes a number. Elevation / tilt angle: how far the camera is tipped up or down, in degrees. Zero is level. Down is a minus number, so 15 down is -15. Fix: Write -15 with no quotes (down is minus). Not sure? 0 degrees, level, ...
``` The full list is on the [fields page](../3-reference/CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md), section *What the gate checks*.

## 6. Compile each shot

```bash
node ../scripts/compile-shot.mjs 14-read-at-1152
```

A film shot gets two lines after its SHOT line:

```text
CAMERA: 85 mm lens; elevation 0 deg (level); azimuth 30 deg (at the subject's own front-left); move static.
TIMING: 7 s at 24 fps; on twos; in by cut, out by dissolve, transition 1 s.
```

Paste the whole block into the still maker for the first frame. Then give the still and the CAMERA and TIMING lines to the image-to-video tool: those two lines are its motion prompt. A video surface puts its frame rate on the KEEP label too.

The words are not in the block. The picture carries no text, and a prompt that names a speech bubble makes the model draw one. To letter the film, run the same command with `--json`: each shot's `overlays` hold the speaker, the times and the words from the copy file.

## Where to go next

- A worked film with its own cast, a shot list and an HTML balloon page: [HOW-TO-PLAN-A-DIORAMA-FILM.md](HOW-TO-PLAN-A-DIORAMA-FILM.md).
- What each film word means, with a sketch: [FILM-TERMS-GLOSSARY.md](../3-reference/FILM-TERMS-GLOSSARY.md).
- Why every field explains itself, and how the beginner dry run went: [ADR-010](../4-explanation/decisions/ADR-010-film-fields-explain-themselves.md).
- The sources behind the reading rate, the timecode and the edit list: `research/corpus/film-timing-and-caption-sources.md`.
