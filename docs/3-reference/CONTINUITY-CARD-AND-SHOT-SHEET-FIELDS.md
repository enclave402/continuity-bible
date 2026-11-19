---
title: Continuity card and shot sheet fields
doc_id: ref-continuity-card-and-shot-sheet-fields
triadic_leg: diataxis
diataxis_mode: lookup
canonical_path: docs/3-reference/CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md
status: active
last_reviewed: 2026-11-04
canonical: true
what: Every field of the continuity cards and the shot sheet. Also the film fields for camera, timing and text.
why: So you can fill in a card or a shot without guessing. You will know what a field means and what values it takes.
how: Find the file you are editing. Then find the field in its table.
next: Fill in one shot. Then run node scripts/check.mjs to check it.
---

# Continuity card and shot sheet fields

Two files carry a story's state from one shot to the next. One registry block says where each picture will be used. The **continuity cards** (`scripts/continuity-cards.v1.schema.json`) say how each character starts each story day. The **shot sheet** (`scripts/shot-sheet.v1.schema.json`) lists the scenes in reading order with their shots. Every shot inherits the state of the shot before it. Only a change with a reason alters that state. Both files are declared in `character-registry.json` as surfaces. `scripts/check.mjs` checks them. `scripts/compile-shot.mjs` compiles them into a block you can paste. The registry's `render_surfaces` hold the look rules for each place once: a story page, a product card, a cover. A shot names its surface, and the block ends with KEEP and AVOID lines from it. How to use them: [HOW-TO-KEEP-CONTINUITY-SHOT-TO-SHOT.md](../2-how-to/HOW-TO-KEEP-CONTINUITY-SHOT-TO-SHOT.md). Why they look like this: [ADR-005](../4-explanation/decisions/ADR-005-continuity-card-and-shot-sheet.md). The example pair: `examples/continuity/cards.json`, `examples/continuity/shot-sheet.json`.

Keys starting with `_` are notes anywhere in either file. The tools never check them and never scan them. Every other string is a token source. A written-out name or look fails the gate, and the message names the token to write. This works just as in a scene file. Props are ids, never names.

## Declaring them in the registry

One continuity-cards surface and one shot-sheet surface per story, under `surfaces[]`.

| Key | On | Meaning |
|---|---|---|
| `type` | both | `continuity-cards` or `shot-sheet` |
| `file`, `story` | both | the file, relative to the registry, and the story id its characters belong to |
| `required[]` | cards | the card fields every card must fill (default `["wardrobe"]`) |
| `required[]` | sheet | the header fields every scene must fill (default `["story_day", "location", "time_of_day"]`) |
| `lead` | sheet | the form that opens each character's line in the block (default `look`); an entry without that form opens with its name |
| `exclusive_markers[]` | sheet | `{ field, values{ value: [words] }, fields[]?, required?, why? }`: the words each value of a header field owns. A shot whose text uses another value's words fails; the other values' words become the block's AVOID line. Same shape as on a scene file |
| `skip_keys[]` | both | keys whose strings the name scan leaves alone |

## The cards file

```json
{
  "story_days": { "day-1": { "label": "The night of the text", "weather": "clear and cold" } },
  "cards": {
    "sam-hayes": {
      "day-1": {
        "wardrobe": { "outer": "camel wool coat", "top": "wine silk blouse", "bottom": "black wide-leg trousers", "shoes": "black ankle boots" },
        "hair": "pinned up, loose strands at the temples",
        "accessories": ["small gold pendant"],
        "marks": [],
        "carries": ["cracked-phone"]
      }
    }
  }
}
```

| Field | Meaning | Carried how |
|---|---|---|
| `story_days.<id>.label` | one line a person reads; required | the block's header line |
| `story_days.<id>.weather` | the day's weather | every scene of the day, unless the scene header sets `weather` |
| `cards.<registry id>.<story day>` | one card per character per story day; the id is a registry entry allowed in the story, the day a key of `story_days` | the state the first shot of that day starts from |
| `wardrobe` | one line of text, or layers: `outer`, `top`, `bottom`, `shoes`, any other key you need. A layer whose value is `none` is left out. A one-line wardrobe is the layer `outfit` | shot to shot; a change sets or removes layers (`none`) or replaces the whole line |
| `hair` | how the hair is worn today. Who the character is (hair colour, texture) belongs in the registry's `look` form, not here | shot to shot; a change replaces it |
| `accessories[]` | worn things: a pendant, glasses, a watch on the left wrist | shot to shot and day to day while nothing takes them off |
| `marks[]` | injuries, dirt, wet, smudged makeup: anything on the body that must stay until it is said to be gone | shot to shot; a mark that ends a day and is missing from the character's next card is a gap |
| `carries[]` | registry ids of props (`kind: "prop"`) the character has with them today, in hand, pocket or bag | shot to shot; `hands` moves one to someone else; a shot may show in hand only what is carried at that moment |

## The shot sheet

```json
{
  "locations": { "kitchen": { "look": "a small galley kitchen, chipped green tiles, one lamp over a square table" } },
  "scenes": {
    "14-read-at-1152": {
      "story_day": "day-1", "time_of_day": "evening", "location": "kitchen", "stage": "adult",
      "shots": [
        {
          "id": "14a", "size": "medium two-shot",
          "changes": [{ "who": "{{sam-hayes}}", "wardrobe": { "outer": "none" }, "reason": "indoors now; the coat went over the back of her chair between scenes" }],
          "characters": [
            { "who": "{{sam-hayes}}", "action": "sits at the table with the phone face up", "eyeline": "at the phone", "position": "seated, left", "holding": ["cracked-phone"] },
            { "who": "{{chloe-jenkins}}", "action": "fills the kettle at the sink", "eyeline": "half turned toward the table", "position": "standing, right, behind" }
          ]
        }
      ]
    }
  }
}
```

| Field | Meaning |
|---|---|
| `locations.<id>.look` | each place written once, as the picture should show it. Optional; when present, every scene's `location` must be a key here |
| `scenes.<slug>` | scenes in reading order (the order in the file is the order of the story). Use the same slug as the story's scene file when it has one; `scene` names a different slug there |
| `story_day` | a key of the cards' `story_days`. A new story day starts every character from their card again |
| `location` | a key of `locations`, or a short name when the sheet declares none |
| `time_of_day` | the in-story clock. Declare the words each value owns under the surface's `exclusive_markers` |
| `weather` | overrides the day's weather for this scene |
| any other scalar on the header (`stage`, `season`) | context for contextual forms in every shot of the scene: `{{brass-key:attitude}}` picks its variant by the scene's `stage` |
| `surface` (header) | where every shot of the scene will be used: a key of the registry's `render_surfaces`. Required on the header or on each shot once any surface is declared |
| `shots[].id` | short and unique within the scene (`14a`); defaults to the position |
| `shots[].surface` | where this shot will be used, when it differs from the scene's |
| `shots[].size` | shot size in the usual words: wide, medium, close-up, two-shot, insert |
| `shots[].characters[]` | who is in the shot, in the order the block lists them (CHARACTER 1, 2, ...). A token (`{{sam-hayes}}`) or `{ who, action, eyeline, position, holding }`, all but `who` optional. `holding` lists prop ids visibly in hand in this shot |
| `shots[].action` | the staging of the whole shot, when one line for everyone is clearer than a line per person |
| `shots[].props[]` | prop ids in frame but in nobody's hand (on the table) |
| `shots[].changes[]` | the decisions in this shot, each `{ who, reason, ... }` with one or more of: `wardrobe` (layers to set, `none` removes; or one line that replaces the whole), `hair`, `accessories: { add, remove }`, `marks: { add, remove }`, `carries: { add, remove }`, `hands: "<prop id>", to: "{{id}}"`. A change is in force for the whole shot. `reason` is required: a change without one fails |

### Carried versus decided

| The previous shot hands forward by itself | The author writes, with a reason |
|---|---|
| wardrobe, hair, accessories, marks, what each person carries, within a story day and across its scenes | every change to those, as `changes[]` |
| the scene's story day, location, time of day and weather, to every shot in the scene | the scene header itself: a new scene says where and when |
| nothing across a story day boundary: the new day starts from the cards | the next day's card, including any mark that is still there |

## Render surfaces: where a picture will be used

`character-registry.json` holds `render_surfaces`, one entry per kind of picture. It also holds `render_templates`, the globs of the files that build prompts. Every value is the author's own words. The engine ships no rule phrase, and the compiler holds none.

```json
"render_surfaces": {
  "story-scene": {
    "name": "Story scene",
    "style_lock": "painted graphic-novel panel, muted palette, visible brush texture, one light source",
    "must_keep": ["faces as in the anchor pictures", "props exactly as described, nothing added to them"],
    "exclude": ["packaging", "blister pack", "price tags", "logos", "speech bubbles", "panel borders"],
    "size": "3:2 landscape",
    "no_text": true,
    "hands_rule": "every hand shows all five fingers, none extra, none merged",
    "why": "a page of the story: nothing on it may look like merchandise, and the letterer places every word later"
  },
  "product-card": { "name": "Product card", "continuity": false, "...": "..." }
},
"render_templates": ["examples/templates/**"]
```

| Field | Meaning | In the block |
|---|---|---|
| `name` | plain-language name; required | the KEEP label |
| `style_lock` | the style that must hold on this surface | KEEP |
| `must_keep` | a line or a list of lines every picture must keep | KEEP |
| `exclude` | a line or a list of things that may not appear | AVOID |
| `size` or `aspect` | the format in words | the KEEP label, after the name |
| `no_text` | `true`, or your own sentence about lettering | `true` adds the word `text` to AVOID; a sentence joins KEEP as written |
| `hands_rule` | your rule for hands | KEEP |
| `why` | why this surface has these rules | never printed |
| `continuity` | `false` for a surface with no story continuity (a card, a cover) | its scenes need no `story_day`, `location` or `time_of_day`, its shots no cast; no CHANGED line; a sheet scene of its own is not compared with the story's scene file |
| `render_templates[]` | globs of templates, builders and scripts that assemble prompts | none may retype a surface phrase; a glob matching no tracked file fails |

**KEEP** starts with `style_lock`. Then comes `must_keep`, then `hands_rule`, then a `no_text` sentence. Semicolons join them, and the label is `KEEP (<name>, <size>)`. **AVOID** starts with the `negative_tokens` of the held props and the props in frame. Then come the other values' words of the sheet surface's exclusive markers. Then the render surface's `exclude` list. Then `text` when `no_text` is `true`. Tokens inside any rule are resolved like any other string.

**The phrase gate.** A rule is written once, in the registry. A *phrase* is any `style_lock`, `must_keep`, `exclude`, `hands_rule` or `no_text` string of two or more words. A single word such as `hands` is AVOID vocabulary, not a rule, and ordinary prose may use it. The gate reads every file under `render_templates`, every structured surface (scene files, cards, sheets, prose data) and every `token_sources` file. It fails one that contains a phrase verbatim, in any case of letters: `<file>: <line or key>: retypes the render surface phrase "<phrase>" (render_surfaces.<id>.<field>). Fix: read it from the surface: node scripts/compile-shot.mjs prints KEEP and AVOID from render_surfaces.<id>, and a builder reads that entry from the registry`. It is the same inverted gate the registry applies to names. The copy is refused, and the owner is read. Documentation and tests are not scanned. The registry itself is the owner.

## What the gate checks

`node scripts/check.mjs` runs these for each story that has the two surfaces. Failures exit 1; gaps print and pass.

| Problem | Message (shortened) |
|---|---|
| a character in a shot with no card for the scene's story day | `Sam is in this shot but has no continuity card for day-1. Fix: add cards.sam-hayes.day-1 ...` |
| a card missing a required field | `cards.theo-vance.day-1: missing hair. Fix: write Theo's hair at the start of day-1` |
| a change without a reason | `shot 14a: changes[0]: the change for Sam has no reason. Fix: add "reason" ...` |
| a change that sets nothing | `changes nothing. Fix: set one of wardrobe, hair, accessories, marks, carries, hands` |
| a prop in a hand the card does not give and no change handed over | `Chloe holds "cracked-phone", which the card for day-1 does not give Chloe and no earlier change handed over` |
| handing over a prop one does not carry | `Sam hands over "brass-key" but does not carry it here (carries: cracked-phone)` |
| a non-prop id under `carries`, `holding`, `props` or `hands` | `carries "theo-vance" is Theo (kind person), not a prop` |
| a scene header missing a required field, or naming an unknown day or place | `missing time_of_day`; `story_day "day-9" is not a key of story_days`; `location "garage" is not a key of locations (porch, kitchen, workshop)` |
| text using another value's words | `says "sawdust" (location workshop) but location is "kitchen"` |
| a typed name or look | `names "Sam" in a token source. Fix: write {{sam-hayes}}` |
| the sheet and the story's scene file disagree on `time_of_day`, `story_day` or `stage` | `time_of_day "evening" but examples/scenes.json says "morning"` |
| a sheet with no cards surface for its story | `the shot-sheet surface ... has no continuity-cards surface for the same story` |
| a cast reference that is no id, token or known name, or a character of another story | `characters[0] "..." is no registry id, token or known name of main-story` |
| a shape the schema refuses | `scenes.14-read-at-1152.shots[0]: unknown field charaters` |
| a shot with no surface once any is declared | `shot 14a: has no surface: where will this picture be used? Fix: set "surface" on the shot or on the scene header, one of story-scene, product-card` |
| a surface the registry does not declare, or a surface named when none is declared | `surface "poster" is not in render_surfaces (story-scene, product-card)`; `names surface "story-scene" but character-registry.json declares no render_surfaces` |
| a template, token source or structured surface that retypes a rule phrase | `examples/templates/redo-prompt.md: line 9: retypes the render surface phrase "every hand shows all five fingers, none extra, none merged" (render_surfaces.story-scene.hands_rule). Fix: read it from the surface ...` |
| a `render_templates` glob with no tracked file | `render_templates "templates/nowhere/**" matches no tracked file` |
| gap: a mark that ends a day and is missing from the next card | `gap: ... Theo ended day-1 with marks [...] that this card does not list` |
| gap: a sheet scene the story's scene file does not have | `gap: ... no scene "16-next-morning" in the story's scene file` |
| gap: a scene with no shots | `gap: ... has no shots yet` |

## The compiled block

```bash
node scripts/compile-shot.mjs <scene> [--shot <id>] [--story <id>] [--out <file>] [--json] [--registry <path>]
```

One block per shot, in this order, every token resolved by `scripts/names.mjs`:

```text
=== <scene> · shot <id> (<size>) · <story day>: <label> ===
CHARACTER 1: <lead form>. WEARING: <outer> over <top>, <bottom>, <shoes>. HAIR: <hair>. ACCESSORIES: <...>. MARKS: <...>. IN HAND: <prompt_tokens of each held prop, or nothing>. ACTION: <...>. EYELINE: <...>. POSITION: <...>.
CHARACTER 2: ...
SHOT: <size>. SETTING: <location look>. TIME: <time_of_day>. WEATHER: <weather>.
ALSO IN FRAME: <prompt_tokens of shots[].props>.
STAGING: <shots[].action>.
CHANGED SINCE THE LAST SHOT: <each change in words, people as CHARACTER n>.   (omitted on the first shot of a story day and on a surface without continuity; "nothing" when the shot changes nothing)
KEEP (<surface name>, <size>): <style_lock>; <must_keep ...>; <hands_rule>; <no_text sentence>.
AVOID: <negative_tokens of held props and props in frame>, <every other value's words of each exclusive marker>, <the surface's exclude list>, text.
```

The character comes first and the setting after. Text encoders weight early tokens most, and reordering a description changes the face (research finding `accp-26`). The surface's rules close the block. There a style sentence steers without displacing the people. The header line carries no story day on a surface without continuity. An empty list prints nothing. `IN HAND: nothing` is always printed, so empty hands are stated. A character is labelled by position, never by name, so a pasted block carries no name. Set `lead` to a form of your own to open each line differently. Someone changed off-screen is named.

`--json` prints the same shots as data (`characters[].in_hand` as ids, `avoid`, `changes`, `surface` with its `id`, `name`, `keep`, `avoid` and `continuity`, `block`). `--out` writes built output and says so. Edit the sheet, never the output. The whole gate runs first, so nothing is compiled from a sheet the gate fails. Exit 0 on success, 1 on a named problem, 2 on usage.

## Film fields (optional)

A shot sheet for a short film or an animatic can add the blocks below. Every one is optional. A still story leaves them all out and passes as before. Why they look like this: [ADR-009](../4-explanation/decisions/ADR-009-motion-cinematography-and-overlays.md). The full example: `examples/motion/shot-sheet.json`. What each film word means, the safe value to type when you are not sure, and a small sketch: the [film terms glossary](FILM-TERMS-GLOSSARY.md). Each film field in the schema names its glossary term with `x-term`. Its help text starts with that term's plain sentence ([ADR-010](../4-explanation/decisions/ADR-010-film-fields-explain-themselves.md)). To be asked one plain question at a time instead: `node scripts/plan-film.mjs --ask`.

```json
{
  "edit": { "frame_rate": 24, "resolution": "1920x1080", "aspect": "16:9", "target_runtime_s": 12, "reading_wps": 3, "scale": { "scene_scale": "1:87", "min_subject_px": 180 } },
  "grades": { "late-night-kitchen": { "key_light": "warm-amber", "practicals": "lamp-tungsten", "saturation": "sat-low", "contrast": "contrast-soft" } },
  "scenes": {
    "14-read-at-1152": {
      "grade": "late-night-kitchen",
      "lighting": { "regime": "night-practical", "key_direction": "top center, from the lamp over the table", "practicals": ["cracked-phone"] },
      "shots": [
        {
          "id": "14a", "size": "medium two-shot",
          "camera": { "elevation_deg": -15, "azimuth_deg": 45, "height_m": 1.6, "lens_equiv_mm": 50, "focus_plane": { "position": 0.4, "height": 0.33 }, "dof_falloff": { "top": "medium", "bottom": "medium" }, "camera_move": "push-in", "move_speed": "slow", "easing": "in-out" },
          "timing": { "duration_s": 5, "motion_cadence": "twos", "time_scale": 1, "transition_in": "fade", "transition_out": "cut", "transition_s": 0.5 },
          "overlays": [{ "id": "14a-1", "type": "caption", "in_s": 0.5, "out_s": 3.5, "anchor": { "offset": "lower-third" }, "text_ref": "examples/motion/copy/film.json#s14-caption-1" }]
        }
      ]
    }
  }
}
```

### Edit: the film as a whole (top of the sheet)

| Field | Meaning |
|---|---|
| `edit.frame_rate` | frames per second for every shot: 24, 25, 30. A shot's `timing.frame_rate` overrides it |
| `edit.resolution` | delivery size in pixels, `WIDTHxHEIGHT` (`1920x1080`). `min_subject_px` is measured at this size |
| `edit.aspect` | delivery aspect ratio: `16:9`, `9:16`, `2.39:1` |
| `edit.target_runtime_s` | the running time you aim for. The real runtime is summed from the shots by a script, never typed |
| `edit.order[]` | the cut order as `<scene>/<shot id>`, when it differs from reading order: the edit decision list (EDL). Left out, the cut is every shot with `timing`, in reading order |
| `edit.reading_wps` | reading speed for overlays, in words per second. The BBC's 160 to 180 words a minute is 2.67 to 3 a second (research finding `ftcs-01`). Go slower for children: the DCMP's 130 words a minute for young viewers is about 2.17 (`ftcs-04`) |
| `edit.scale` | the film's default scale (below) |

### Grades: the color script (top of the sheet)

`grades.<id>` holds one look, and a scene header names it with `grade`. Every value except `lut` and `why` is a design-token name from your palette: lower case, digits, dots, dashes. A hex code such as `#ffaa00` fails. The palette owns the colors.

| Field | Meaning |
|---|---|
| `key_light` | the main light's color token |
| `practicals` | the color token of lamps and screens seen in frame |
| `saturation`, `contrast` | tokens for how strong the colors are and how hard the light is |
| `lift`, `gamma`, `gain` | tokens for the intent in the shadows, mid-tones and highlights |
| `lut` | a look-up table (LUT) file or id, when one is used |
| `why` | what the grade says about the story here; never printed |

### Scene header

| Field | Meaning |
|---|---|
| `grade` | a key of `grades` |
| `lighting.regime` | one of `day-hard`, `day-soft`, `overcast`, `golden-hour`, `blue-hour`, `night-moonlight`, `night-practical`, `interior-practical`, `mixed` |
| `lighting.key_direction` | where the main light comes from, in screen words |
| `lighting.practicals[]` | prop ids of light sources seen in frame (a lamp, a phone screen) |

### Camera (per shot)

| Field | Meaning | Allowed |
|---|---|---|
| `camera.elevation_deg` | tilt up or down. 0 is level, down is minus | -90 to 90 |
| `camera.azimuth_deg` | where the camera stands around the main subject. 0 is in front, 90 the subject's own left, 180 behind, 270 their right | 0 up to 360 |
| `camera.roll_deg` | sideways roll (Dutch angle); 0 is level | -180 to 180 |
| `camera.height_m` | camera height in story-world meters, before any `scene_scale` | 0 or more |
| `camera.lens_equiv_mm` | 35 mm-equivalent focal length: 24 wide, 50 normal, 85 close | above 0 |
| `camera.projection` | `perspective` (default) or `orthographic` | |
| `camera.focus_plane.position` | the middle of the sharp band, 0 at the bottom of the frame to 1 at the top. Required when `focus_plane` is set | 0 to 1 |
| `camera.focus_plane.height` | how tall the band is, as a share of the frame | above 0, up to 1 |
| `camera.dof_falloff.top`, `.bottom` | how fast the blur grows above and below the band | `none`, `soft`, `medium`, `hard` |
| `camera.bokeh` | notes on out-of-focus highlights | |
| `camera.camera_move` | `static`, `drift`, `push-in`, `pull-out`, `pan`, `tilt`, `truck`, `pedestal`, `crane`, `orbit`, `zoom`, `rack-focus`, `handheld`, `aerial` | |
| `camera.move_speed` | `slow`, `medium`, `fast`, or story-world meters per second | |
| `camera.easing` | `none`, `in`, `out`, `in-out` | |

### Preset (per shot)

| Field | Meaning | Allowed |
|---|---|---|
| `preset` | a named look from `scripts/film-presets.v1.json`, such as `toy-town`, or a list of them in order. It fills the `size`, `camera`, `timing` and `scale` values the shot does not set itself. The shot's own values win; a later preset wins over an earlier one. It never sets a shot's length or timecode | a preset id, or a list of them |

The gate fills presets in before any other check. So every check and the compiled block read the shot as it really is. An unknown preset fails and names the closest one. `node scripts/plan-film.mjs --looks` lists each preset with every value it sets and why.

### Timing (per shot)

| Field | Meaning | Allowed |
|---|---|---|
| `timing.duration_s` | how long the shot is on screen | above 0 |
| `timing.tc_in`, `timing.tc_out` | where the shot starts and ends in the cut, as timecode `HH:MM:SS:FF`, counted at `edit.frame_rate`. `tc_out` is the first frame after the shot, so the next shot's `tc_in` equals it. A `;` before the frames marks drop-frame, for 29.97 and 59.94 only | |
| `timing.frame_rate` | when this shot differs from `edit.frame_rate` | above 0 |
| `timing.motion_cadence` | `ones` (a new drawing every frame), `twos`, `threes`, `stepped` (held poses), `mixed` | |
| `timing.time_scale` | the speed of the world's own action, apart from the camera: 1 real time, 10 time-lapse, 0.5 slow motion | above 0 |
| `timing.transition_in`, `timing.transition_out` | `cut`, `dissolve`, `fade`, `whip`, `wipe`, `match-cut`, `smash-cut` | |
| `timing.transition_s` | how long a dissolve, fade or wipe lasts | 0 or more |

### Scale (on `edit`, and per shot to override)

| Field | Meaning | Allowed |
|---|---|---|
| `scale.scene_scale` | the model scale the world reads as: `1:87` (HO), `1:160` (N gauge), `1:1` life size | `1:N` |
| `scale.min_subject_px` | the smallest on-screen height, in pixels at `edit.resolution`, of a character who speaks or must be recognized | 1 or more |

### Overlays: timed text (per shot)

Speech bubbles, captions and lower-thirds are records on a text track. They are never drawn into the picture. That keeps them in line with a surface's `no_text` and an `exclude` of speech bubbles. The words live in the copy source. An overlay holds only `text_ref`. The schema refuses a `text` field.

| Field | Meaning |
|---|---|
| `overlays[].id` | short and unique within the shot; required |
| `overlays[].type` | `bubble`, `thought`, `caption`, `lower-third` or `title`; required |
| `overlays[].speaker` | who says it, as a token (`{{sam-hayes}}`); left out for a caption with no speaker |
| `overlays[].anchor` | `{ who, offset }`: the token the bubble points at, and where in screen words (`above-left`, `lower-third`) |
| `overlays[].in_s`, `overlays[].out_s` | when it appears and leaves, in seconds from the start of the shot; required |
| `overlays[].text_ref` | where the words live: `<copy file>#<line id>`, the path from the registry's folder (`examples/motion/copy/film.json#s14-bubble-1`); required |

### Render surfaces for film

A render surface may add these fields in `character-registry.json`:

| Field | Meaning |
|---|---|
| `medium` | `still` (default) or `video`, for a shot sent to an image-to-video tool |
| `resolution`, `fps`, `codec` | the delivery spec of a video surface |
| `look_dev.style_frames[]` | `{ ref, shows, status, license?, reference_only? }`: the pictures that set the look, the one trait each shows, and `draft`, `approved` or `rejected` |
| `look_dev.approved_test_frames[]` | paths of in-house test frames approved as the target |
| `reference_policy.reference_only[]` | outside works a prompt may never name; their pictures never ship |

### The copy file

The words on screen live in a copy file, one line per caption or bubble. So a typo is fixed once (COA-68). An overlay points at a line with `text_ref`. The example: `examples/motion/copy/film.json`.

```json
{ "lines": { "s14-bubble-1": { "kind": "bubble", "speaker": "{{sam-hayes}}", "text": "{{chloe-jenkins:nickname}}, is this a red flag?" } } }
```

Declare the copy file as a token source in the registry. Then a name typed in a line fails like anywhere else. The gate counts a line's words by the spaces between them. A name token counts as one word.

### What the gate checks

The schema checks every shape above: unknown fields, allowed words, number ranges, timecode form, `1:N` scale, resolution and token-name forms. Then `node scripts/check.mjs` compares values across files. Each check below has a test that plants the mistake (`test/motion.test.mjs`). Why each is built this way: [ADR-009](../4-explanation/decisions/ADR-009-motion-cinematography-and-overlays.md).

| Check | Fails with |
|---|---|
| an overlay's `speaker` and `anchor.who` are characters of the story | `overlay 14b-1: speaker "{{nobody}}" is no registry id, token or known name of main-story` |
| `text_ref` finds a line with text in the copy file | `text_ref "...#nowhere" does not resolve: ... has no line "nowhere" under lines` |
| each overlay stays up for its words at `edit.reading_wps` | `overlay 14a-1: shows 6 words for 1.5 s; at 3 words a second it needs 2 s` |
| `out_s` is after `in_s`, and inside the shot's length | `out_s 2 is not after in_s 2`; `leaves at 5 s but the shot lasts 4 s` |
| timecode is real at the frame rate, `tc_out` is after `tc_in`, and both agree with `duration_s` | `has frame 24, but at 24 frames a second the frame field runs 00 to 23`; `duration_s is 5 s but tc_in to tc_out is 96 frames` |
| in the cut, each `tc_in` is the `tc_out` of the shot before | `leaves a gap of 2 frame(s) after ...`; `overlaps ... by 1 frame(s)` |
| a scene's `grade` is a key of `grades` | `grade "day" is not a key of grades (night)` |
| each `edit.order` entry is a real shot, listed once | `names no shot of this sheet`; `is already in the cut` |
| `lighting.practicals[]` are prop ids | `lighting.practicals "ann" is Ann (kind person), not a prop` |
| no template, token source, structured surface or registry prompt field names a `reference_policy.reference_only` work | `names "Wes Anderson", a reference-only work` |

These print as gaps, the lines that start `gap:`. They pass, but they ask someone to look:

| Gap | When |
|---|---|
| the runtime | the shots in the cut, summed by the gate, differ from `edit.target_runtime_s`, or a shot in the cut has no length |
| `min_subject_px` against the frame | it is taller than the frame height of `edit.resolution`, or there is no `edit.resolution` to measure it at |
| `min_subject_px` against the shot size | a character who speaks or is pointed at stands in a shot that shows a whole figure: a size that starts with `extreme wide`, `extreme long`, `establishing`, `wide`, `long` or `full` (`WHOLE_FIGURE_SIZES` in `scripts/lib.mjs`) |
| no reading speed | overlays have words, but `edit.reading_wps` is not set |
| left out of the cut | a shot has `timing` but is not in `edit.order` |

### What the compiled block adds for a film shot

`node scripts/compile-shot.mjs <scene>` adds CAMERA, TIMING, and LIGHT lines after the SHOT line of a shot with film blocks. Together they are the motion and look prompt for an image or video tool:

```text
CAMERA: 50 mm lens, perspective; height 1.6 m; elevation -15 deg (looking down); azimuth 45 deg (at the subject's own front-left); move push-in, slow, easing in-out; focus band centred 40% up the frame, 33% of the frame tall, blur medium above and medium below; scale 1:87.
TIMING: 5 s at 24 fps; on twos; time scale 1 (real time); in by fade, out by cut, transition 0.5 s.
LIGHT: night, lit by lamps and screens in the shot; key top center, from the lamp over the table; practicals in frame: phone.
```

A surface with `medium: video` adds its aspect and frame rate to the KEEP label: `KEEP (Diorama film, 16:9 landscape, 24 fps)`. The overlays are not printed in the block, because the picture carries no words. `--json` carries them, each with its speaker id, times and the line's words, for whoever letters the film. A shot with no film blocks prints exactly as it did before.

## Left out on purpose

Shoot days and call times (these stories are drawn, the story day governs the picture). Takes. Page eighths. Lens, camera height and camera angles in degrees were on this list until [ADR-009](../4-explanation/decisions/ADR-009-motion-cinematography-and-overlays.md) added them as the optional film fields above. Any other field can still be added to a shot as a note (`_camera`) without the gate caring. If the continuity-norms research confirms a need for one (`research/corpus/prompts/continuity-norms-and-structures-prompt.md`), it enters the schema with a decision record.
