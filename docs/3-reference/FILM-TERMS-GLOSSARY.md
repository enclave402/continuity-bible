---
title: Film terms glossary
doc_id: ref-film-terms-glossary
triadic_leg: diataxis
diataxis_mode: lookup
canonical_path: docs/3-reference/FILM-TERMS-GLOSSARY.md
status: active
last_reviewed: 2026-11-04
canonical: true
what: Every film word the shot sheet uses, in plain words, with a safe answer and a small sketch for each.
why: A film field may ask for a word you do not know. This page tells you what it means and what to type, so you need no other tool.
how: Find the word in the list. Read Not sure? first; it is the safe answer. Or ask the tool, node scripts/plan-film.mjs --explain followed by the word.
next: Plan one shot with node scripts/plan-film.mjs --ask. It shows these words before each question.
---

# Film terms glossary

> **Built page.** `scripts/film-glossary.mjs` builds this page from `scripts/film-terms.v1.json`. Do not edit it here: edit that file and run the script. Why it works this way: [ADR-010](../4-explanation/decisions/ADR-010-film-fields-explain-themselves.md).

> **[Amnesiac](../4-explanation/concepts/SELF-EXPLAINING-PART.md) landing.** You are planning a short film, and a field asks for a word you do not know. You do not need to know any film words. Find the word below. Each entry says what it means, what it does to the picture, when to pick it, what to type if you are not sure, two mistakes beginners make, and the source we checked it against. Each has a small sketch too.

## How to use this page

1. Find the word in the list just below, or ask the tool: `node scripts/plan-film.mjs --explain dolly`.
2. Read **Not sure?** first. It is the safe answer. Type it and move on; come back when the shot needs more.
3. Want the tool to ask you, one question at a time? Run `node scripts/plan-film.mjs --ask`. It shows the plain words and the safe answer before each question, and it reads answers like "15 down" or "make it look tiny".
4. Want a ready-made look instead of numbers? Pick a preset from the table below, and write `"preset": "toy-town"` on a shot.
5. **Fills** says which field of the shot sheet or the registry takes the word. A field's own help text starts with the same plain sentence.

**Status** says how far each entry is checked:

- `sourced`: checked against the sources it names.
- `sourced-in-part`: some claims checked; the rest say UNVERIFIED and name the task that will check them.
- `unverified`: a first draft in plain words; no checked source yet, and the source line names the task that will check it.
- `repo-rule`: a rule of this repo, not a film fact; the source line names the rule.

Some words here have a page of their own, because the whole repo uses them: [turnaround](../4-explanation/concepts/CHARACTER-CARD.md) (character card), [provenance](../4-explanation/concepts/MADE-BY-RECORD.md) (made-by record).

## All the terms on this page

- **[A] How the film looks** (look development): [Style frame](#style-frame) · [Mood board](#mood-board) · [Reference board](#reference-board) · [Look bible](#look-bible) · [Turnaround](#turnaround) · [Color key](#color-key) · [Style lock](#style-lock) · [Reference-only provenance](#reference-only) · [License note](#license-note) · [Approval status](#approval-status)
- **[B] The lens** (optics): [Focal length (mm)](#focal-length) · [35 mm-equivalent focal length](#lens-equivalent) · [Angle of view / field of view](#angle-of-view) · [Crop factor](#crop-factor) · [Aperture (f-stop)](#aperture) · [T-stop](#t-stop) · [Focus distance](#focus-distance) · [Focal plane / plane of focus](#focal-plane) · [Depth of field](#depth-of-field) · [Circle of confusion](#circle-of-confusion) · [Hyperfocal distance](#hyperfocal-distance) · [Bokeh](#bokeh) · [Tilt-shift](#tilt-shift) · [Scheimpflug principle](#scheimpflug) · [Miniature faking (synthetic tilt-shift)](#miniature-faking) · [Focus band position](#focus-band-position) · [Focus band height](#focus-band-height) · [Blur falloff](#blur-falloff) · [Lens distortion: barrel](#barrel-distortion) · [Lens distortion: pincushion](#pincushion-distortion) · [Projection: perspective vs orthographic / isometric](#projection)
- **[C] Where the camera stands and what the frame holds** (camera position and framing): [Camera height](#camera-height) · [Elevation / tilt angle](#elevation) · [High angle](#high-angle) · [Low angle](#low-angle) · [Bird's-eye view](#birds-eye-view) · [Top-down / overhead](#top-down) · [Azimuth](#azimuth) · [Dutch angle (roll)](#dutch-angle) · [Extreme close-up (ECU)](#extreme-close-up) · [Close-up (CU)](#close-up) · [Medium close-up (MCU)](#medium-close-up) · [Medium shot (MS)](#medium-shot) · [Medium wide / cowboy shot (MWS)](#medium-wide-shot) · [Wide shot / long shot (WS / LS)](#wide-shot) · [Extreme wide shot (EWS / ELS)](#extreme-wide-shot) · [Establishing shot](#establishing-shot) · [Insert](#insert) · [Two-shot](#two-shot) · [Over-the-shoulder (OTS)](#over-the-shoulder) · [Point of view (POV)](#point-of-view) · [Headroom](#headroom) · [Lead room / nose room](#lead-room) · [Rule of thirds](#rule-of-thirds) · [Eyeline](#eyeline) · [180-degree rule / screen direction](#rule-180) · [Shot size](#shot-size)
- **[D] How the camera moves** (camera movement): [Pan](#pan) · [Tilt](#tilt) · [Dolly push-in](#push-in) · [Dolly pull-out](#pull-out) · [Truck](#truck) · [Pedestal](#pedestal) · [Crane / jib](#crane) · [Arc / orbit](#orbit) · [Zoom (optical)](#zoom) · [Digital zoom](#digital-zoom) · [Rack focus / focus pull](#rack-focus) · [Handheld](#handheld) · [Locked-off](#locked-off) · [Drone / aerial](#aerial) · [Parallax](#parallax) · [Move speed](#move-speed) · [Easing (ease-in / ease-out)](#easing) · [Drift](#drift) · [Camera move](#camera-move)
- **[E] Time and motion** (frame rate, shutter angle, cadence, time-lapse, speed ramp): [Frame rate (fps)](#frame-rate) · [Shutter angle (motion blur)](#shutter-angle) · [Ones, twos and threes (motion cadence)](#motion-cadence) · [Time scale (time-lapse and slow motion)](#time-scale) · [Time-lapse](#time-lapse) · [Speed ramp (a speed change in one shot)](#speed-ramp)
- **[F] Editing: length, order and joins** (editorial, average shot length, timecode, EDL, animatic): [Shot length (duration)](#shot-length) · [Average shot length (ASL)](#average-shot-length) · [Timecode](#timecode) · [Transition (cut, dissolve, fade)](#transition) · [Transition length](#transition-length) · [Cut order (edit decision list, EDL)](#edit-order) · [Animatic (timed storyboard)](#animatic) · [Target runtime](#runtime)
- **[G] Scale and staging** (model scale, miniature, forced perspective, blocking): [Model scale (scene scale)](#scene-scale) · [Figure height (how tall people are in the world)](#figure-height) · [Forced perspective](#forced-perspective) · [Smallest subject size (pixels)](#min-subject-size) · [Blocking (where people stand and move)](#blocking)
- **[H] Light** (lighting): [Kind of light (lighting regime)](#lighting-regime) · [Key light](#key-light) · [Fill light](#fill-light) · [Rim light (back light)](#rim-light) · [Practical (a light you can see)](#practical-light) · [Color temperature (warm or cool light)](#color-temperature) · [Golden hour](#golden-hour) · [Blue hour](#blue-hour) · [Day for night](#day-for-night)
- **[I] Color** (grade, color script): [Color script](#color-script) · [Grade (one look of the color script)](#grade) · [Design-token name](#design-token) · [Saturation](#saturation) · [Contrast](#contrast) · [Lift (shadows)](#lift) · [Gamma (mid-tones)](#gamma) · [Gain (highlights)](#gain) · [LUT (look-up table)](#lut) · [Color space](#color-space)
- **[J] Words on screen** (overlays, captions, timed text): [Reading speed (words a second)](#reading-speed) · [Characters a second (CPS)](#characters-per-second) · [Overlay (words on screen)](#overlay) · [Kind of words (overlay type)](#overlay-type) · [Speech balloon (bubble)](#speech-balloon) · [Balloon tail](#balloon-tail) · [Caption](#caption) · [Caption file (SRT / WebVTT)](#caption-file) · [Speaker](#speaker) · [Where the words sit (anchor)](#overlay-anchor) · [Title-safe area](#title-safe) · [When the words show (in and out)](#overlay-time) · [Words pointer (text_ref)](#text-ref)
- **[K] Delivery** (resolution, aspect, codec): [Resolution](#resolution) · [Aspect ratio](#aspect-ratio) · [Still or video (medium)](#medium) · [Codec (video file format)](#codec) · [Container (file type)](#container) · [Poster frame (thumbnail)](#poster-frame)

## Presets: ready-made looks

A preset fills the camera, timing, scale and size values a shot does not set itself. The shot's own values win. Write `"preset": "<id>"` on a shot, or a list of ids; later ones win over earlier ones. The presets live in `scripts/film-presets.v1.json`.

| Preset | What it looks like | What it sets, and why |
|---|---|---|
| **Everyday** `everyday` | A plain, safe shot: the camera at eye height, level, a normal lens and no move. Nothing looks strange. | `size` = `"medium"` ([Medium shot (MS)](#medium-shot)): Waist up is the starting size for most scenes.<br>`camera.lens_equiv_mm` = `50` ([Focal length (mm)](#focal-length)): 50 is closest to how your own eyes see.<br>`camera.height_m` = `1.6` ([Camera height](#camera-height)): The eye height of a standing adult.<br>`camera.elevation_deg` = `0` ([Elevation / tilt angle](#elevation)): Level, so nobody looks bigger or smaller than they are.<br>`camera.azimuth_deg` = `45` ([Azimuth](#azimuth)): The three-quarter view shows the face and gives it shape.<br>`camera.camera_move` = `"static"` ([Locked-off](#locked-off)): A still camera is the safe default for every shot. |
| **Toy town** `toy-town` | Makes a real place look like a tiny model on a table: seen from high up, with one thin sharp stripe and the world moving a little too fast. | `size` = `"extreme wide"` ([Extreme wide shot (EWS / ELS)](#extreme-wide-shot)): The place is the subject, so it needs the whole view.<br>`camera.elevation_deg` = `-35` ([High angle](#high-angle)): Look down from up high, the way you look at a model on a table. The toy look barely works at eye level.<br>`camera.lens_equiv_mm` = `85` ([Focal length (mm)](#focal-length)): A long lens from far away, so the whole street reads as one flat model. Not checked yet (UNVERIFIED): no source we checked says a long lens helps the toy look.<br>`camera.focus_plane` = `{"position":0.45,"height":0.25}` ([Miniature faking (synthetic tilt-shift)](#miniature-faking)): One thin sharp stripe across the middle, with blur above and below, is what makes a place read as a model.<br>`camera.dof_falloff` = `{"top":"hard","bottom":"hard"}` ([Blur falloff](#blur-falloff)): Hard falloff gives a strong toy look.<br>`camera.camera_move` = `"static"` ([Locked-off](#locked-off)): A still camera lets the tiny world move inside the frame.<br>`timing.time_scale` = `4` ([Time scale (time-lapse and slow motion)](#time-scale)): People and cars at four times real speed move like wind-up toys: video run faster looks more like a model (Wikipedia, Miniature faking). The 4 is this repo's pick between 2 and about 9, the square-root rule for 1:87 run backward.<br>`scale.scene_scale` = `"1:87"` ([Model scale (scene scale)](#scene-scale)): Model-railway size, so every tool reads the world as a model. |
| **Small and alone** `feel-small` | The character looks small and alone: the camera looks down on them from a little above, and slowly backs away. | `size` = `"wide"` ([Wide shot / long shot (WS / LS)](#wide-shot)): The whole person with space around them shows how alone they are.<br>`camera.elevation_deg` = `-15` ([High angle](#high-angle)): A gentle high angle makes the subject look smaller. Big angles shout.<br>`camera.lens_equiv_mm` = `35` ([Focal length (mm)](#focal-length)): A slightly wide lens fits more empty space around them.<br>`camera.camera_move` = `"pull-out"` ([Dolly pull-out](#pull-out)): Backing away feels like letting go or being left alone.<br>`camera.move_speed` = `"slow"` ([Move speed](#move-speed)): Slow keeps it calm and sad.<br>`camera.easing` = `"in-out"` ([Easing (ease-in / ease-out)](#easing)): The move starts and stops gently. |
| **Big and strong** `feel-strong` | The character looks big, strong or in charge: the camera looks up at them from a little below. | `size` = `"medium"` ([Medium shot (MS)](#medium-shot)): Waist up shows the face and the stance.<br>`camera.elevation_deg` = `15` ([Low angle](#low-angle)): A gentle low angle makes the subject look bigger and stronger.<br>`camera.height_m` = `1` ([Camera height](#camera-height)): Below the character's eyes, so the camera looks up.<br>`camera.lens_equiv_mm` = `50` ([Focal length (mm)](#focal-length)): A normal lens, so the nose and chin do not bloat from below.<br>`camera.camera_move` = `"static"` ([Locked-off](#locked-off)): A still frame lets the character's strength do the work. |
| **Heart to heart** `heart-to-heart` | A close, quiet shot for a big feeling: the face fills the frame, the camera is level and still, and the background goes soft. | `size` = `"close-up"` ([Close-up (CU)](#close-up)): Every feeling on the face is readable.<br>`camera.lens_equiv_mm` = `85` ([Focal length (mm)](#focal-length)): 85 is the usual lens for a face.<br>`camera.elevation_deg` = `0` ([Elevation / tilt angle](#elevation)): Level, so we meet the character as an equal.<br>`camera.azimuth_deg` = `30` ([Azimuth](#azimuth)): Close to the front, so we see both eyes.<br>`camera.focus_plane` = `{"position":0.6,"height":0.5}` ([Depth of field](#depth-of-field)): A tall sharp stripe keeps the whole face sharp while the room goes soft.<br>`camera.dof_falloff` = `{"top":"soft","bottom":"soft"}` ([Blur falloff](#blur-falloff)): Soft falloff fades gently, with no hard edge across the face.<br>`camera.camera_move` = `"static"` ([Locked-off](#locked-off)): Still, so nothing pulls the eye off the face. |
| **Slow realization** `realization` | The camera slowly moves in as the character understands something, or as the tension builds. It feels like leaning in. | `size` = `"medium close-up"` ([Medium close-up (MCU)](#medium-close-up)): Start near enough to read the face, with room to move in.<br>`camera.lens_equiv_mm` = `50` ([Focal length (mm)](#focal-length)): A normal lens keeps the move feeling real.<br>`camera.elevation_deg` = `0` ([Elevation / tilt angle](#elevation)): Level.<br>`camera.camera_move` = `"push-in"` ([Dolly push-in](#push-in)): Moving in feels like leaning in to a secret.<br>`camera.move_speed` = `"slow"` ([Move speed](#move-speed)): Slow and short: about three to five seconds.<br>`camera.easing` = `"in-out"` ([Easing (ease-in / ease-out)](#easing)): The move starts and stops gently. |
| **New place** `new-place` | Shows where and when we are at the start of a scene: a wide view of the whole place, held still. | `size` = `"establishing"` ([Establishing shot](#establishing-shot)): The first shot of a scene shows where and when we are.<br>`camera.lens_equiv_mm` = `24` ([Focal length (mm)](#focal-length)): A wide lens fits the whole place in.<br>`camera.elevation_deg` = `0` ([Elevation / tilt angle](#elevation)): Level; raise the camera instead of tipping it.<br>`camera.camera_move` = `"static"` ([Locked-off](#locked-off)): Still, so the viewer can take the place in.<br>`timing.transition_in` = `"cut"` ([Transition (cut, dissolve, fade)](#transition)): A cut moves us there at once. |
| **Dreamy** `dream` | A soft, floating look for a dream or a memory: gentle blur, a slow drift and dissolves in and out. | `camera.camera_move` = `"drift"` ([Drift](#drift)): A slow drift makes the frame feel alive and floating.<br>`camera.move_speed` = `"slow"` ([Move speed](#move-speed)): Slow and calm.<br>`camera.focus_plane` = `{"position":0.5,"height":0.4}` ([Focus band height](#focus-band-height)): A middle-sized sharp stripe, soft above and below.<br>`camera.dof_falloff` = `{"top":"soft","bottom":"soft"}` ([Blur falloff](#blur-falloff)): Soft falloff fades gently, for a dreamy look.<br>`timing.transition_in` = `"dissolve"` ([Transition (cut, dissolve, fade)](#transition)): A dissolve says we have moved in time or into a memory.<br>`timing.transition_out` = `"dissolve"` ([Transition (cut, dissolve, fade)](#transition)): Dissolve back out.<br>`timing.transition_s` = `1` ([Transition length](#transition-length)): One second, one slow blink. |
| **Panic** `panic` | A raw, nervous shot for a chase or a fright: the camera is carried by hand, close and wide, and things happen fast. | `camera.camera_move` = `"handheld"` ([Handheld](#handheld)): A carried camera shakes a little, which feels nervous and real.<br>`camera.move_speed` = `"fast"` ([Move speed](#move-speed)): Fast feels urgent.<br>`camera.lens_equiv_mm` = `24` ([Focal length (mm)](#focal-length)): A wide lens up close makes space feel tight and wild.<br>`timing.motion_cadence` = `"ones"` ([Ones, twos and threes (motion cadence)](#motion-cadence)): Fast action looks smooth on ones.<br>`timing.transition_out` = `"smash-cut"` ([Transition (cut, dissolve, fade)](#transition)): A sudden cut out keeps the jolt going. |
| **Map view** `map-view` | Looks straight down at a flat thing, like a desk, a map or a game board, with no shrinking toward the back. | `size` = `"insert"` ([Insert](#insert)): A flat thing fills the frame.<br>`camera.elevation_deg` = `-90` ([Top-down / overhead](#top-down)): Straight down turns a table into a flat map.<br>`camera.projection` = `"orthographic"` ([Projection: perspective vs orthographic / isometric](#projection)): Nothing shrinks with distance, like a map or a game board.<br>`camera.camera_move` = `"static"` ([Locked-off](#locked-off)): Still, so hands working in the frame are easy to follow. |
| **Something is wrong** `uneasy` | The picture leans sideways so the world feels off balance: a lie, a villain, a shock. | `camera.roll_deg` = `15` ([Dutch angle (roll)](#dutch-angle)): A rolled camera slants the horizon, so the world feels off balance.<br>`camera.camera_move` = `"static"` ([Locked-off](#locked-off)): Still, so the slant reads as a choice, not a mistake. |
| **Time passing** `time-passing` | Shows time going by fast: the camera holds still while clouds race and shadows swing across the place. | `size` = `"wide"` ([Wide shot / long shot (WS / LS)](#wide-shot)): A wide view shows the place change.<br>`camera.camera_move` = `"static"` ([Locked-off](#locked-off)): A still camera makes the speed of the world stand out.<br>`timing.time_scale` = `30` ([Time scale (time-lapse and slow motion)](#time-scale)): Thirty times real speed: one real minute goes by in two seconds. |
| **Slow motion** `slow-motion` | One big moment stretched out, like a dropped glass hanging in the air. | `timing.time_scale` = `0.5` ([Time scale (time-lapse and slow motion)](#time-scale)): Half speed: a one-second fall takes two seconds.<br>`timing.motion_cadence` = `"ones"` ([Ones, twos and threes (motion cadence)](#motion-cadence)): Slow motion needs a new drawing every frame to stay smooth. |

## [A] How the film looks

*Also called:* look development. Research task: COA-71.

### Style frame
<a id="style-frame"></a>

![A small framed picture labeled "target", next to three blank frames with arrows pointing back to it.](assets/film-terms/style-frame.svg)

- **Plain words** One finished test picture that shows exactly how the film should look before you make the rest.
- **On the picture** Nothing yet. It is the target the real frames must match: colors, line, light, mood.
- **Pick it when** Before you draw scene one, like choosing a paint sample before painting the whole room.
- **Not sure?** Make one style frame of your main character in your main place. One is enough to start.
- **Sketch** A small framed picture labeled "target", next to three blank frames with arrows pointing back to it.
- **Mistakes** Making ten frames in ten looks. Skipping it and fixing the look later, one frame at a time.
- **Fills** `registry render surface: look_dev.style_frames`, `registry render surface: look_dev.style_frames[].ref`, `registry render surface: look_dev.style_frames[].shows`, `registry render surface: look_dev.approved_test_frames`
- **Source** Winder and Dowlatabadi 2019 (pre-production, visual development). Status: `sourced`; COA-71.

### Mood board
<a id="mood-board"></a>

![A board with nine small squares: photos, color swatches, a texture, one word like "cozy".](assets/film-terms/mood-board.svg)

- **Plain words** A page of pictures, colors and textures that together show the feeling you want.
- **On the picture** Not a frame itself. It steers the colors and mood of every frame you make later.
- **Pick it when** At the start, when you can feel the film but cannot describe it yet. Like a collage for a room makeover.
- **Not sure?** Collect six to twelve images you love, then write one line on why each one is there.
- **Sketch** A board with nine small squares: photos, color swatches, a texture, one word like "cozy".
- **Mistakes** Fifty images with no theme. Copying one image on the board instead of using the feeling.
- **Source** Winder and Dowlatabadi 2019 (visual development). Status: `sourced`; COA-71.

### Reference board
<a id="reference-board"></a>

![Four photos of bikes, each with a label: "gears", "handlebars", "wheel size", "seat".](assets/film-terms/reference-board.svg)

- **Plain words** A board of other people's pictures that show one exact thing, such as how rain or a kitchen looks.
- **On the picture** It tells the artist or image tool what to get right. It never gets copied.
- **Pick it when** You need a detail right, like how a bike's gears look, and a quick look saves guessing.
- **Not sure?** Make one board per thing, and label each image with what it is there to show.
- **Sketch** Four photos of bikes, each with a label: "gears", "handlebars", "wheel size", "seat".
- **Mistakes** No labels, so no one knows what to take from each picture. Shipping a reference image in the film.
- **Source** Winder and Dowlatabadi 2019 (visual development, rights and clearances). Status: `sourced`; COA-71.

### Look bible
<a id="look-bible"></a>

![A binder cover titled "Look", with tabs: Characters, Places, Colors, Light, Never.](assets/film-terms/look-bible.svg)

- **Plain words** The one document that collects every rule about how the film looks: colors, lines, light, characters, places.
- **On the picture** Every frame gets checked against it, so frame one and frame two hundred match.
- **Pick it when** More than one person or one tool makes pictures for the film, like a recipe book for a team.
- **Not sure?** Start with one page: style frame, color list, "always" list, "never" list. Grow it as you go.
- **Sketch** A binder cover titled "Look", with tabs: Characters, Places, Colors, Light, Never.
- **Mistakes** Writing it once and never updating it. Keeping rules in chat messages instead of the bible.
- **Source** Winder and Dowlatabadi 2019 (style guide, pre-production). Status: `sourced`; COA-71.

### Turnaround
<a id="turnaround"></a>

![Four small figures in a row, same height, with faint lines through head, waist and feet.](assets/film-terms/turnaround.svg)

- **Plain words** A set of drawings of one character from the front, side, back and three-quarter view, all the same size.
- **On the picture** The character keeps the same shape and height whichever way they face.
- **Pick it when** A character will be seen from more than one side, which is almost always.
- **Not sure?** Four views: front, three-quarter, side, back. Line up the eyes and feet across all four.
- **Sketch** Four small figures in a row, same height, with faint lines through head, waist and feet.
- **Mistakes** Different heights in each view. Only a front view, so the back is guessed every time.
- **Source** Winder and Dowlatabadi 2019 (model sheets); this repo's prop and wardrobe reference (four-view turnaround). Status: `sourced`; COA-71.

### Color key
<a id="color-key"></a>

![A strip of five thumbnails, one per scene, each a different blob of colors with the scene number under it.](assets/film-terms/color-key.svg)

- **Plain words** One small painting per scene that fixes the colors and light for that scene.
- **On the picture** Every frame in that scene shares the same palette and time of day.
- **Pick it when** A scene changes mood or time, like a sunny morning that turns into a storm.
- **Not sure?** One color key per scene, painted small and loose. Pick five main colors.
- **Sketch** A strip of five thumbnails, one per scene, each a different blob of colors with the scene number under it.
- **Mistakes** Painting detail instead of color. Letting two frames in one scene use different sunsets.
- **Source** Winder and Dowlatabadi 2019 (color keys, color script). Status: `sourced`; COA-71.

### Style lock
<a id="style-lock"></a>

![A sticky note with one sentence on it, stuck on the corner of three frames.](assets/film-terms/style-lock.svg)

- **Plain words** One sentence that names the look and tells the image tool what to keep every time.
- **On the picture** The same line, paint and finish in every frame, because the same sentence goes into every prompt.
- **Pick it when** Always. It already exists in this tool as a field on each picture type (the tool calls these render surfaces).
- **Not sure?** Write one sentence: medium, line, color, light. Example: "flat ink lines, soft pastel fills, warm daylight".
- **Sketch** A sticky note with one sentence on it, stuck on the corner of three frames.
- **Mistakes** A paragraph instead of a sentence. Changing it halfway through the film.
- **Source** This repo's continuity card and shot sheet fields; Winder and Dowlatabadi 2019 (style guide). Status: `sourced`; COA-71.

### Reference-only provenance
<a id="reference-only"></a>

![A photo with a red "REF ONLY" stamp and a line underneath: "from: (link)".](assets/film-terms/reference-only.svg)

- **Plain words** A tag that says where a picture came from and that it is only for looking at, never for copying or showing.
- **On the picture** Nothing should show it. The tool's checker (the gate) flags a prompt, the text sent to the image tool, naming the reference work.
- **Pick it when** You saved a frame from a show or an artist's page to study. Like a library book you must give back.
- **Not sure?** Tag every outside picture "reference only". Write the source link next to it.
- **Sketch** A photo with a red "REF ONLY" stamp and a line underneath: "from: (link)".
- **Mistakes** Naming the show in your prompt. Letting a reference image slip into the final film.
- **Fills** `registry render surface: look_dev.style_frames[].reference_only`, `registry render surface: reference_policy`, `registry render surface: reference_policy.reference_only`
- **Source** Winder and Dowlatabadi 2019 (rights, clearances and legal review). Status: `sourced`; COA-71.

### License note
<a id="license-note"></a>

![A card with four blanks: Owner, License, Allowed, Link.](assets/film-terms/license-note.svg)

- **Plain words** A short line saying who owns a picture or font and what you are allowed to do with it.
- **On the picture** Nothing. It decides whether the picture may appear in your film at all.
- **Pick it when** Every time you bring in something you did not make, like music, a photo, or a font.
- **Not sure?** Write "license unknown: reference only, do not ship". Find the answer before it ships.
- **Sketch** A card with four blanks: Owner, License, Allowed, Link.
- **Mistakes** Treating "found on the internet" as free. Forgetting fonts and sound.
- **Fills** `registry render surface: look_dev.style_frames[].license`
- **Source** Winder and Dowlatabadi 2019 (rights and clearances). Status: `sourced`; COA-71.

### Approval status
<a id="approval-status"></a>

![Three frames with a label under each: "draft", "approved" with a green check, "rejected" with a red cross.](assets/film-terms/approval-status.svg)

- **Plain words** A word on each picture that says whether it is still a try, is approved, or was turned down.
- **On the picture** Only approved pictures get copied into the film. Tries and rejects stay out.
- **Pick it when** Someone has to say yes before art moves on, like a teacher checking a draft.
- **Not sure?** Three words: draft, approved, rejected. Everything starts as draft.
- **Sketch** Three frames with a label under each: "draft", "approved" with a green check, "rejected" with a red cross.
- **Mistakes** Using an unapproved frame because it was handy. Deleting rejected tries instead of keeping them labeled.
- **Fills** `registry render surface: look_dev.style_frames[].status`
- **Source** Winder and Dowlatabadi 2019 (approval process, pre-production). Status: `sourced`; COA-71.


## [B] The lens

*Also called:* optics. Research task: COA-71.

### Focal length (mm)
<a id="focal-length"></a>

![Three frames of the same person: 24 (whole room, big nose), 50 (normal), 85 (face fills frame, flat).](assets/film-terms/focal-length.svg)

- **Plain words** A number in millimeters that says how zoomed in your camera is. Small number sees wide; big number sees far and close.
- **On the picture** Low numbers fit more in and stretch space. High numbers fit less in and flatten space.
- **Pick it when** A wide room scene wants 24 to 35. A face wants 85. Everyday life looks like 50.
- **Not sure?** Use 50. It is closest to how your own eyes see, so nothing looks strange.
- **Sketch** Three frames of the same person: 24 (whole room, big nose), 50 (normal), 85 (face fills frame, flat).
- **Mistakes** Using a wide lens up close, which bloats faces. Changing the number between two shots of the same moment.
- **Fills** `shot sheet: camera.lens_equiv_mm`
- **Source** Nikon, Understanding Focal Length; Brown 2016 (lens chapter). Status: `sourced`; COA-71.

### 35 mm-equivalent focal length
<a id="lens-equivalent"></a>

![Two cameras, one big and one small, both pointing at one frame labeled "same view = 50 mm eq."](assets/film-terms/lens-equivalent.svg)

- **Plain words** The lens number translated so every camera uses the same scale, the one old film cameras used.
- **On the picture** Nothing by itself. It makes "50" mean the same view on a phone, a camera, or a software camera.
- **Pick it when** You are writing lens numbers that another tool or person must read the same way.
- **Not sure?** Always write the equivalent number. In this tool the lens field is already the equivalent.
- **Sketch** Two cameras, one big and one small, both pointing at one frame labeled "same view = 50 mm eq."
- **Mistakes** Copying a phone's real lens number (like 6 mm) into the field. Mixing real and equivalent numbers.
- **Source** Nikon, Understanding Focal Length (separate FX and DX ranges); Brown 2016 (sensor size and lens). Status: `sourced`; COA-71.

### Angle of view / field of view
<a id="angle-of-view"></a>

![A camera seen from above with two lines making a pie wedge; wide wedge labeled 24 mm, narrow wedge 85 mm.](assets/film-terms/angle-of-view.svg)

- **Plain words** How wide a slice of the world the camera sees, measured in degrees like a slice of pie.
- **On the picture** A big angle shows a lot but small. A small angle shows little but big.
- **Pick it when** Some tools ask for degrees instead of millimeters. 50 mm is about 40 degrees across.
- **Not sure?** Leave it to the lens number. If a tool wants degrees, use about 40.
- **Sketch** A camera seen from above with two lines making a pie wedge; wide wedge labeled 24 mm, narrow wedge 85 mm.
- **Mistakes** Setting both a lens number and an angle that disagree. Using 90 degrees or more, which warps edges.
- **Also called** angle of view, field of view, fov
- **Source** Nikon, Understanding Focal Length; Blender manual (lens in mm or as field of view). Status: `sourced`; COA-71.

### Crop factor
<a id="crop-factor"></a>

![A big rectangle (full frame) with a smaller rectangle inside it (cropped), both around the same picture.](assets/film-terms/crop-factor.svg)

- **Plain words** A multiplier that fixes the lens number when a camera's sensor, the chip that catches the picture, is smaller than old film.
- **On the picture** A smaller sensor sees a tighter view from the same lens, as if zoomed in.
- **Pick it when** You copy a lens number from a real small camera and need the equivalent. Phones and small cameras have one.
- **Not sure?** Use 1.0, which means full frame (the old film size) and no fixing needed. Write equivalent numbers and forget it.
- **Sketch** A big rectangle (full frame) with a smaller rectangle inside it (cropped), both around the same picture.
- **Mistakes** Applying it twice. Applying it to a number that was already equivalent.
- **Source** Nikon, Understanding Focal Length (separate FX and DX ranges); Brown 2016. Status: `sourced`; COA-71.

### Aperture (f-stop)
<a id="aperture"></a>

![Two circles, one wide open labeled f/2, one a small dot labeled f/16, each above a frame with blurry or sharp trees.](assets/film-terms/aperture.svg)

- **Plain words** How big the hole in the lens is, written as f and a number. Small number, big hole; big number, small hole.
- **On the picture** A small number (f/2) blurs the background a lot. A big number (f/11) keeps everything sharp.
- **Pick it when** One face must pop from a busy street: f/2. A whole landscape must stay sharp: f/11.
- **Not sure?** Use f/5.6. It gives a little softness behind the subject without hiding the place.
- **Sketch** Two circles, one wide open labeled f/2, one a small dot labeled f/16, each above a frame with blurry or sharp trees.
- **Mistakes** Thinking a bigger number means more blur. Blurring so hard the room disappears.
- **Also called** f-stop
- **Source** Nikon, Understanding Maximum Aperture; Blender manual (F-Stop: lower values give more blur). Status: `sourced`; COA-71.

### T-stop
<a id="t-stop"></a>

![A lens ring marked "T2.8" next to one marked "f/2.8", with an about-equals sign and "about the same blur".](assets/film-terms/t-stop.svg)

- **Plain words** Like the f-stop, but measured by how much light really gets through the glass. Used on movie lenses.
- **On the picture** Brightness matches from lens to lens. The blur is about the same as at the same f-stop.
- **Pick it when** You are matching real movie footage shot with real lenses. Software cameras do not need it.
- **Not sure?** Ignore it and use the f-stop. In this tool, only the f-stop matters.
- **Sketch** A lens ring marked "T2.8" next to one marked "f/2.8", with an about-equals sign and "about the same blur".
- **Mistakes** Treating T and f numbers as two different settings. Filling both with different values.
- **Source** Brown 2016 (lens chapter, f-stops and T-stops). Status: `sourced`; COA-71.

### Focus distance
<a id="focus-distance"></a>

![Camera on the left, a dotted line to a face on the right, a label "focus: 3 m" on the line.](assets/film-terms/focus-distance.svg)

- **Plain words** How far from the camera the sharpest point is, in the scene's own units like meters or feet.
- **On the picture** Whatever sits at that distance is crisp. Things nearer or farther go soft.
- **Pick it when** Always. Put it on the thing that matters, usually the eyes of the character who is talking.
- **Not sure?** Set it to the main character's eyes. Many tools let you pick an object instead of a number.
- **Sketch** Camera on the left, a dotted line to a face on the right, a label "focus: 3 m" on the line.
- **Mistakes** Focus on the wall behind the character. Forgetting to move it when the character walks closer.
- **Source** Blender manual (focus object, focus distance); Brown 2016 (lens chapter). Status: `sourced`; COA-71.

### Focal plane / plane of focus
<a id="focal-plane"></a>

![Camera seen from above, a straight line in front of it, two figures standing exactly on the line.](assets/film-terms/focal-plane.svg)

- **Plain words** An invisible flat wall at the focus distance. Everything touching that wall is sharpest.
- **On the picture** A thin sharp slice of the scene, square to the camera, with softness in front and behind.
- **Pick it when** Two characters must both be sharp: put them the same distance from the camera, on the same wall.
- **Not sure?** Let it sit on the main character's face. You rarely set it apart from focus distance.
- **Sketch** Camera seen from above, a straight line in front of it, two figures standing exactly on the line.
- **Mistakes** One character a step closer, so one face is soft. Expecting a tilted or curved wall; it is flat unless the lens tilts.
- **Also called** focal plane, plane of focus
- **Source** Brown 2016 (lens chapter); Canon, tilt and shift on TS-E lenses (the plane tilts only with tilt). Status: `sourced`; COA-71.

### Depth of field
<a id="depth-of-field"></a>

![A row of fence posts; in one frame only the middle post is sharp, in another all posts are sharp.](assets/film-terms/depth-of-field.svg)

- **Plain words** How much of the scene, from near to far, looks sharp at once.
- **On the picture** Shallow: one sharp face, soft everything else. Deep: sharp from the flowers to the mountains.
- **Pick it when** Shallow for feelings and faces. Deep for places, crowds and action you must follow.
- **Not sure?** Medium. Use f/5.6 and a 50 lens; the character is sharp and the room still reads.
- **Sketch** A row of fence posts; in one frame only the middle post is sharp, in another all posts are sharp.
- **Mistakes** Shallow focus on a group, so half the faces are soft. Blur that hides where the scene happens.
- **Source** Nikon, Understanding Maximum Aperture; Brown 2016 (depth of field). Status: `sourced`; COA-71.

### Circle of confusion
<a id="circle-of-confusion"></a>

![A dot that grows into a soft disc in three steps, with a line marking "still looks sharp" after step two.](assets/film-terms/circle-of-confusion.svg)

- **Plain words** How big a point of light can smear before your eye calls it blurry. It sets where "sharp" ends.
- **On the picture** A bigger allowed smear counts more of the scene as sharp; a smaller one counts less.
- **Pick it when** Almost never by hand. Tools use it inside their depth of field math.
- **Not sure?** Leave the tool's default. For full frame it is about 0.03 mm.
- **Sketch** A dot that grows into a soft disc in three steps, with a line marking "still looks sharp" after step two.
- **Mistakes** Changing it to get more blur; use the f-stop instead. Thinking it is a visible circle in the shot.
- **Source** Brown 2016 (depth of field, circle of confusion). Status: `sourced`; COA-71.

### Hyperfocal distance
<a id="hyperfocal-distance"></a>

![Camera at left, a bracket from a midpoint to a far mountain labeled "all sharp".](assets/film-terms/hyperfocal-distance.svg)

- **Plain words** The focus distance where everything from about half that distance to the far horizon stays sharp.
- **On the picture** Nothing soft from the middle ground to the far distance. Good for big places.
- **Pick it when** A landscape or city shot with no single character, like a view from a hill.
- **Not sure?** Do not use it. Focus on the character; let the tool handle the rest.
- **Sketch** Camera at left, a bracket from a midpoint to a far mountain labeled "all sharp".
- **Mistakes** Using it for a face scene, so the face is as sharp as the trash can behind it. Mixing it up with "far focus".
- **Source** Brown 2016 (depth of field, hyperfocal distance). Status: `sourced`; COA-71.

### Bokeh
<a id="bokeh"></a>

![A dark frame with a sharp face outline and a cluster of soft glowing circles behind it.](assets/film-terms/bokeh.svg)

- **Plain words** The look of the blurry parts of the picture, especially how out-of-focus lights turn into soft discs.
- **On the picture** Street lights behind a face become round glowing circles. Blur looks creamy or busy.
- **Pick it when** Night scenes with lights behind the character, like a city street or fairy lights.
- **Not sure?** Round and soft. Most tools do this by default when you add blur.
- **Sketch** A dark frame with a sharp face outline and a cluster of soft glowing circles behind it.
- **Mistakes** Asking for bokeh in a bright, sharp scene; there is nothing to blur. Hexagon shapes when the look is soft.
- **Fills** `shot sheet: camera.bokeh`
- **Source** Blender manual (aperture blades shape the bokeh); Brown 2016 (lens chapter). Status: `sourced`; COA-71.

### Tilt-shift
<a id="tilt-shift"></a>

![A camera with its lens pushed up (shift) in one drawing and tipped forward (tilt) in another.](assets/film-terms/tilt-shift.svg)

- **Plain words** A lens that can tip or slide sideways instead of staying square to the camera.
- **On the picture** Tilt moves the sharp slice so it leans, or shrinks to a thin band. Shift straightens tall buildings.
- **Pick it when** Tall buildings whose sides must stay straight, or a "toy town" look with a thin sharp band.
- **Not sure?** Off. Keep the lens square. Use the miniature controls below if you want the toy look.
- **Sketch** A camera with its lens pushed up (shift) in one drawing and tipped forward (tilt) in another.
- **Mistakes** Using tilt and expecting straight buildings; that is shift. Overdoing it so the picture looks broken.
- **Source** Canon, The Principles of Tilt and Shift on TS-E lenses. Status: `sourced`; COA-71.

### Scheimpflug principle
<a id="scheimpflug"></a>

![Three lines (lens, sensor, sharp slice) drawn so they all cross at one point.](assets/film-terms/scheimpflug.svg)

- **Plain words** The geometry rule behind tilt: when the lens tips, the sharp slice tips too, and the three planes meet in one line.
- **On the picture** You can make a table top sharp from near edge to far edge, or make only a thin stripe sharp.
- **Pick it when** You need a tilted sharp slice on purpose, like a long table seen from one end.
- **Not sure?** Skip it. It is the "why" behind tilt, not a setting you type in.
- **Sketch** Three lines (lens, sensor, sharp slice) drawn so they all cross at one point.
- **Mistakes** Trying to set it as a number. Using it when a deeper depth of field would do the same job.
- **Source** Canon, tilt and shift on TS-E lenses (tilting the plane of focus); Brown 2016. Status: `sourced`; COA-71.

### Miniature faking (synthetic tilt-shift)
<a id="miniature-faking"></a>

![A city from above: a crisp middle stripe, blurry roofs at top, blurry street at bottom.](assets/film-terms/miniature-faking.svg)

- **Plain words** A fake tilt-shift blur that makes a real-size scene look like a tiny model, with a sharp band and soft top and bottom.
- **On the picture** Streets look like toys. Only a flat stripe is sharp; above and below melts away.
- **Pick it when** You want a "toy town" or model-railway feeling, like a city seen from a tall roof.
- **Not sure?** Off. If you try it, use it from a high angle; it barely works at eye level.
- **Sketch** A city from above: a crisp middle stripe, blurry roofs at top, blurry street at bottom.
- **Mistakes** Using it at eye level, which just looks like bad focus. Making the sharp band too thin to read faces.
- **Also called** synthetic tilt-shift
- **Source** Canon, tilt and shift on TS-E lenses (tilt to restrict sharpness); Blender manual (depth of field). Status: `sourced`; COA-71.

### Focus band position
<a id="focus-band-position"></a>

![A frame with a flat bar; a ruler at the side marked 0 at the bottom, 1 at the top, bar at 0.5.](assets/film-terms/focus-band-position.svg)

- **Plain words** Where the sharp stripe sits in the frame, from 0 at the bottom to 1 at the top.
- **On the picture** Whatever lies on that stripe is sharp; the picture softens away from it.
- **Pick it when** Your subject is not in the middle, like a character low in the frame at 0.3.
- **Not sure?** 0.5, the middle. Then move it until it lands on your character.
- **Sketch** A frame with a flat bar; a ruler at the side marked 0 at the bottom, 1 at the top, bar at 0.5.
- **Mistakes** Leaving it in the middle while the character stands at the bottom. Typing pixels instead of a 0 to 1 number.
- **Fills** `shot sheet: camera.focus_plane.position`
- **Source** Canon, tilt and shift (the sharp zone follows the tilted plane); this repo's shot sheet fields. Status: `sourced`; COA-71.

### Focus band height
<a id="focus-band-height"></a>

![Two frames: one with a thin sharp bar, one with a bar a third of the frame tall.](assets/film-terms/focus-band-height.svg)

- **Plain words** How tall the sharp stripe is, as a share of the frame, from 0 to 1.
- **On the picture** A thin band (0.15) is a strong toy look. A tall band (0.6) is gentle and mostly sharp.
- **Pick it when** A thin band for a model-town feel; a tall band when a face must stay fully sharp.
- **Not sure?** About 0.33, one third of the frame. Faces stay readable and the effect still shows.
- **Sketch** Two frames: one with a thin sharp bar, one with a bar a third of the frame tall.
- **Mistakes** A band thinner than the character's head. Setting height but forgetting position.
- **Fills** `shot sheet: camera.focus_plane.height`
- **Source** Canon, tilt and shift (tilt restricts sharpness to a narrow part); Blender manual (depth of field). Status: `sourced`; COA-71.

### Blur falloff
<a id="blur-falloff"></a>

![A gray bar that fades to white slowly on one side and in a sharp step on the other, labeled soft and hard, with the sharp part marked.](assets/film-terms/blur-falloff.svg)

- **Plain words** How fast the picture goes from sharp to blurry as you leave the sharp stripe.
- **On the picture** Soft falloff fades gently. Hard falloff snaps from crisp to mush in a few lines.
- **Pick it when** Gentle for a dreamy look. Hard for a strong toy look or a comic-style focus stripe.
- **Not sure?** Medium, and the same on top and bottom. It reads as a real lens.
- **Choices** `none`: no blur at all; `soft`: fades gently; `medium`: like a real lens; `hard`: snaps from sharp to blurry, a strong toy look.
- **Sketch** A gray bar that fades to white slowly on one side and in a sharp step on the other, labeled soft and hard, with the sharp part marked.
- **Mistakes** Different top and bottom falloff by accident. Hard falloff across a face.
- **Fills** `shot sheet: camera.dof_falloff`, `shot sheet: camera.dof_falloff.top`, `shot sheet: camera.dof_falloff.bottom`
- **Source** Blender manual (depth of field); Brown 2016 (depth of field is a gradual zone, not an edge). Status: `sourced`; COA-71.

### Lens distortion: barrel
<a id="barrel-distortion"></a>

![A square grid whose outer lines bulge outward like a barrel.](assets/film-terms/barrel-distortion.svg)

- **Plain words** Straight lines bow outward, as if the picture were wrapped around a barrel. Common on wide lenses.
- **On the picture** Door frames and horizons bulge. Faces near the edge look stretched.
- **Pick it when** You want a cheap action-camera or fisheye feel, like a skateboard video.
- **Not sure?** None. Keep lines straight, which is also what most image tools do.
- **Sketch** A square grid whose outer lines bulge outward like a barrel.
- **Mistakes** Adding it to a tidy indoor scene by accident. Combining it with a wide lens on a face.
- **Also called** lens distortion, barrel
- **Source** Zeiss, Distortion (Hönlinger and Nasse); Brown 2016 (lens chapter). Status: `sourced`; COA-71.

### Lens distortion: pincushion
<a id="pincushion-distortion"></a>

![A square grid whose outer lines pinch inward like a pincushion.](assets/film-terms/pincushion-distortion.svg)

- **Plain words** Straight lines bend inward toward the center, like a cushion pulled tight in the middle. Common on long lenses.
- **On the picture** Edges of walls curve in. Usually small, but it ruins straight buildings.
- **Pick it when** Almost never on purpose. Only when matching real footage from a long zoom lens.
- **Not sure?** None. Leave distortion at zero.
- **Sketch** A square grid whose outer lines pinch inward like a pincushion.
- **Mistakes** Confusing it with barrel; the bend goes the other way. Trying to fix it with the lens number.
- **Also called** lens distortion, pincushion
- **Source** Zeiss, Distortion (Hönlinger and Nasse). Status: `sourced`; COA-71.

### Projection: perspective vs orthographic / isometric
<a id="projection"></a>

![Two cubes: one with edges converging (perspective), one with edges parallel (orthographic), tipped so three faces show.](assets/film-terms/projection.svg)

- **Plain words** Perspective means far things look smaller, as they do to your eyes. Orthographic means things keep the same size however far away they are. Isometric is one tipped orthographic view.
- **On the picture** Perspective: roads narrow to a point. Orthographic: parallel lines stay parallel, like a map or a game board.
- **Pick it when** Perspective for stories. Orthographic or isometric for maps, diagrams, or a game-like look.
- **Not sure?** Perspective. It is how people see, and every other term here assumes it.
- **Choices** `perspective`: far things look smaller, like real eyes; `orthographic`: size never changes with distance, like a map or a game board.
- **Sketch** Two cubes: one with edges converging (perspective), one with edges parallel (orthographic), tipped so three faces show.
- **Mistakes** Mixing orthographic frames into a perspective film; the jump is jarring. Setting a lens number on an orthographic camera, which does nothing.
- **Fills** `shot sheet: camera.projection`
- **Also called** projection, perspective vs orthographic, isometric
- **Source** Blender manual, camera types (perspective, orthographic). Status: `sourced`; COA-71.


## [C] Where the camera stands and what the frame holds

*Also called:* camera position and framing. Research task: COA-71.

### Camera height
<a id="camera-height"></a>

![A side view: a figure, a camera on a stand at the figure's eye line, a label with the height.](assets/film-terms/camera-height.svg)

- **Plain words** How high off the ground the camera sits, in the scene's units, such as meters.
- **On the picture** At eye height, people look like equals. Lower makes them tall; higher makes them small.
- **Pick it when** Always. A child's story at a child's eye height feels like being that child.
- **Not sure?** The main character's eye height, even if they are small or sitting. A standing adult's is about 1.6 meters.
- **Sketch** A side view: a figure, a camera on a stand at the figure's eye line, a label with the height.
- **Mistakes** Adult eye height for a scene about a dog or a child. Changing height between two shots of one talk.
- **Fills** `shot sheet: camera.height_m`
- **Source** Brown 2016 (camera angles and height); Mercado 2013. Status: `sourced`; COA-71.

### Elevation / tilt angle
<a id="elevation"></a>

![A camera seen from the side with a curved arrow; "+20" above, "-20" below, "0" in line with the ground.](assets/film-terms/elevation.svg)

- **Plain words** How far the camera is tipped up or down, in degrees. Zero is level. Down is a minus number, so 15 down is -15.
- **On the picture** Tip down and you see floor and the tops of heads. Tip up and you see ceiling and chins.
- **Pick it when** A tall tower needs tipping up. A tabletop needs tipping down.
- **Not sure?** 0 degrees, level, unless you chose a high or low angle on purpose. Otherwise raise or lower the camera, do not tip it.
- **Sketch** A camera seen from the side with a curved arrow; "+20" above, "-20" below, "0" in line with the ground.
- **Mistakes** Tipping up at a building so its walls lean inward. Tipping instead of moving the camera up.
- **Fills** `shot sheet: camera.elevation_deg`
- **Also called** elevation, tilt angle
- **Source** Brown 2016 (camera angles); Mercado 2013 (high and low angle shots). Status: `sourced`; COA-71.

### High angle
<a id="high-angle"></a>

![Camera high at left looking down a slanted line onto a small figure.](assets/film-terms/high-angle.svg)

- **Plain words** The camera looks down on the subject from above their eye height.
- **On the picture** The subject looks smaller, weaker, or alone. You see more floor.
- **Pick it when** A character feels lost or small, like a kid alone in a big hallway.
- **Not sure?** Use a gentle one, about 15 degrees down. Big angles shout.
- **Sketch** Camera high at left looking down a slanted line onto a small figure.
- **Mistakes** Using it on the hero in their strong moment. Using it on everyone, so nobody looks strong.
- **Source** Mercado 2013 (high angle); Brown 2016. Status: `sourced`; COA-71.

### Low angle
<a id="low-angle"></a>

![Camera low at left looking up a slanted line at a tall figure against the sky.](assets/film-terms/low-angle.svg)

- **Plain words** The camera looks up at the subject from below their eye height.
- **On the picture** The subject looks bigger, stronger, or scary. You see more ceiling or sky.
- **Pick it when** A character takes charge or a monster appears, like a giant stepping over you.
- **Not sure?** Gentle, about 15 degrees up. Save steep angles for the biggest moments.
- **Sketch** Camera low at left looking up a slanted line at a tall figure against the sky.
- **Mistakes** Low angle on a sad, small moment. Shooting up so close that the nose and chin bloat.
- **Source** Mercado 2013 (low angle); Brown 2016. Status: `sourced`; COA-71.

### Bird's-eye view
<a id="birds-eye-view"></a>

![A town square from far above, tiny figures as dots, long shadows.](assets/film-terms/birds-eye-view.svg)

- **Plain words** The camera is very high and looks almost straight down, like a bird flying over.
- **On the picture** People turn into dots and patterns. You see the layout of the whole place.
- **Pick it when** Showing a maze, a crowd, or how far apart two people are.
- **Not sure?** Do not use it for talking scenes. Use a wide shot at eye height instead.
- **Sketch** A town square from far above, tiny figures as dots, long shadows.
- **Mistakes** Using it so often it stops feeling special. Faces cannot be read, so no dialogue here.
- **Source** Mercado 2013 (high angle, extreme long shot); Brown 2016. Status: `sourced`; COA-71.

### Top-down / overhead
<a id="top-down"></a>

![A camera drawn above a table, arrow straight down, the table shown as a flat rectangle with objects.](assets/film-terms/top-down.svg)

- **Plain words** The camera points straight down, 90 degrees, at a flat surface or a person below.
- **On the picture** A table or a bed becomes a flat map. Bodies look squashed.
- **Pick it when** Hands working on a desk, a recipe, a map, or someone lying on a bed.
- **Not sure?** Only for flat things like desks and maps. Faces look odd from straight above.
- **Sketch** A camera drawn above a table, arrow straight down, the table shown as a flat rectangle with objects.
- **Mistakes** Trying to show a face this way. Forgetting the camera's shadow would fall into the shot.
- **Also called** top-down, overhead
- **Source** Brown 2016 (camera angles, overhead); Mercado 2013. Status: `sourced`; COA-71.

### Azimuth
<a id="azimuth"></a>

![A top-down circle around a figure, marks at 0 (front), 45, 90 (side), 180 (back), camera at 45.](assets/film-terms/azimuth.svg)

- **Plain words** Which way around the character the camera stands, in degrees like a compass: 0 is straight in front.
- **On the picture** 0 is a face-on view. 45 shows the face and one cheek. 90 is a profile. 180 is the back.
- **Pick it when** Two people talking: one at 45 to the left, the other at 45 to the right.
- **Not sure?** 45 degrees, the three-quarter view. It shows the face and gives it shape.
- **Sketch** A top-down circle around a figure, marks at 0 (front), 45, 90 (side), 180 (back), camera at 45.
- **Mistakes** Face-on at 0 for every shot, which looks like a passport photo. Jumping past 90 and flipping which way people face.
- **Fills** `shot sheet: camera.azimuth_deg`
- **Source** Brown 2016 (frontal, three-quarter and profile angles). Status: `sourced`; COA-71.

### Dutch angle (roll)
<a id="dutch-angle"></a>

![A frame with the horizon drawn at a 15 degree slant and a leaning lamppost.](assets/film-terms/dutch-angle.svg)

- **Plain words** The camera is rolled sideways so the horizon slants.
- **On the picture** Walls and floors tilt. The world feels off balance or dangerous.
- **Pick it when** Something is wrong: a lie, a dream, a villain, a sudden shock.
- **Not sure?** 0 degrees, level. Tilting by mistake is the most common framing error.
- **Sketch** A frame with the horizon drawn at a 15 degree slant and a leaning lamppost.
- **Mistakes** A small accidental tilt that just looks sloppy. Using it in a calm scene.
- **Fills** `shot sheet: camera.roll_deg`
- **Also called** roll
- **Source** Mercado 2013 (canted shot); Brown 2016. Status: `sourced`; COA-71.

### Extreme close-up (ECU)
<a id="extreme-close-up"></a>

![A frame holding only a pair of eyes, eyebrows cut off at the top.](assets/film-terms/extreme-close-up.svg)

- **Plain words** The frame shows one small part, like just the eyes or a hand on a key.
- **On the picture** That detail fills the screen. Nothing else is visible.
- **Pick it when** One tiny thing matters: a tear, a trembling finger, a phone screen.
- **Not sure?** Hold it short and use it once. Follow it with a wider shot so viewers know where they are.
- **Sketch** A frame holding only a pair of eyes, eyebrows cut off at the top.
- **Mistakes** Living in it, so the audience loses the room. Cutting through the face at the mouth or chin.
- **Fills** it is one choice of a field: write `extreme close-up`.
- **Also called** ecu
- **Source** Mercado 2013 (extreme close up); Brown 2016 (shot sizes). Status: `sourced`; COA-71.

### Close-up (CU)
<a id="close-up"></a>

![A frame with a head and the top of the shoulders, a little space above the hair.](assets/film-terms/close-up.svg)

- **Plain words** The frame holds the face from about the shoulders up.
- **On the picture** Every feeling on the face is readable. The background is just a hint.
- **Pick it when** A character hears bad news or decides something. Feelings time.
- **Not sure?** Use it for reactions, not for action. Cut the frame at mid chest, not at the neck.
- **Sketch** A frame with a head and the top of the shoulders, a little space above the hair.
- **Mistakes** Cutting at the neck, which looks like a floating head. Too much empty space above the head.
- **Fills** it is one choice of a field: write `close-up`.
- **Also called** cu
- **Source** Mercado 2013 (close up); Brown 2016. Status: `sourced`; COA-71.

### Medium close-up (MCU)
<a id="medium-close-up"></a>

![A frame cut just below the armpits, head near the top third.](assets/film-terms/medium-close-up.svg)

- **Plain words** The frame holds the head and chest, cut around mid chest.
- **On the picture** The face still reads clearly and you see a bit of posture and clothes.
- **Pick it when** Ordinary talking scenes, like two friends across a table.
- **Not sure?** This or the medium shot are the safest for dialogue. Pick this when the face matters more.
- **Sketch** A frame cut just below the armpits, head near the top third.
- **Mistakes** Cutting exactly at the elbows or the chin. Mixing it with a medium shot of the same person mid-sentence.
- **Fills** it is one choice of a field: write `medium close-up`.
- **Also called** mcu
- **Source** Mercado 2013 (medium close up); Brown 2016. Status: `sourced`; COA-71.

### Medium shot (MS)
<a id="medium-shot"></a>

![A frame cut at the waist, hands visible, head below the top edge.](assets/film-terms/medium-shot.svg)

- **Plain words** The frame holds a person from about the waist up.
- **On the picture** You see the face and the hands. Gestures and props read.
- **Pick it when** Someone talks while doing something, like cooking or holding a map.
- **Not sure?** This is the default shot size for most scenes. Start here and move in or out.
- **Sketch** A frame cut at the waist, hands visible, head below the top edge.
- **Mistakes** Cutting at the knees or exactly at the waist joint. Using only medium shots, which feels flat.
- **Fills** it is one choice of a field: write `medium`.
- **Also called** ms
- **Source** Mercado 2013 (medium shot); Brown 2016. Status: `sourced`; COA-71.

### Medium wide / cowboy shot (MWS)
<a id="medium-wide-shot"></a>

![A frame cut at mid thigh, with a belt and holster clearly inside the frame.](assets/film-terms/medium-wide-shot.svg)

- **Plain words** The frame holds a person from mid thigh up, named for westerns that needed the gun belt in view.
- **On the picture** Body language shows, and anything on the hips or in the hands is visible.
- **Pick it when** Stance matters: a standoff, a dance step, a tool on a belt.
- **Not sure?** Use a medium shot unless the hips or a belt item must be seen.
- **Sketch** A frame cut at mid thigh, with a belt and holster clearly inside the frame.
- **Mistakes** Cutting right at the knees. Using it for a close emotional beat.
- **Fills** it is one choice of a field: write `medium wide`.
- **Also called** medium wide, cowboy shot, mws
- **Source** Brown 2016 (shot sizes, cowboy shot); Mercado 2013 (medium long shot). Status: `sourced`; COA-71.

### Wide shot / long shot (WS / LS)
<a id="wide-shot"></a>

![A frame with a full standing figure, floor under the feet, a doorway and furniture around.](assets/film-terms/wide-shot.svg)

- **Plain words** The whole person is in the frame, head to feet, with some of the place around them.
- **On the picture** You see where they are and how they move. Faces are small.
- **Pick it when** Showing the place, a walk, a dance, or how two people stand apart.
- **Not sure?** Open each scene with one so people know where they are. Then move in.
- **Sketch** A frame with a full standing figure, floor under the feet, a doorway and furniture around.
- **Mistakes** Cutting off the feet. Expecting the audience to read a small face's expression.
- **Fills** it is one choice of a field: write `wide`.
- **Also called** wide shot, long shot, ws, ls
- **Source** Mercado 2013 (long shot); Brown 2016. Status: `sourced`; COA-71.

### Extreme wide shot (EWS / ELS)
<a id="extreme-wide-shot"></a>

![A frame of hills and sky with a tiny figure on a road, smaller than a fingernail.](assets/film-terms/extreme-wide-shot.svg)

- **Plain words** The place is the subject; people are tiny or not even there.
- **On the picture** Sky, land or city fill the frame. A figure is a speck that shows scale.
- **Pick it when** The story moves to a new place, or someone is alone in a big world.
- **Not sure?** One per new location, held a few seconds. Skip it inside small rooms.
- **Sketch** A frame of hills and sky with a tiny figure on a road, smaller than a fingernail.
- **Mistakes** Trying to tell a feeling with it; faces are gone. Using it in a tiny room where it cannot exist.
- **Fills** it is one choice of a field: write `extreme wide`.
- **Also called** ews, els
- **Source** Mercado 2013 (extreme long shot); Brown 2016. Status: `sourced`; COA-71.

### Establishing shot
<a id="establishing-shot"></a>

![A school front at morning, bus pulling up, sun low, frame labeled "Scene 3 start".](assets/film-terms/establishing-shot.svg)

- **Plain words** The first shot of a scene that shows where and when we are.
- **On the picture** The whole place, often wide, with clues to time of day and weather.
- **Pick it when** The scene jumps to a new place or a new time, like "next morning, at school".
- **Not sure?** Start every new location with one wide shot. Two or three seconds is enough.
- **Sketch** A school front at morning, bus pulling up, sun low, frame labeled "Scene 3 start".
- **Mistakes** Skipping it, so viewers do not know they moved. Making it so long the scene stalls.
- **Fills** it is one choice of a field: write `establishing`.
- **Source** Mercado 2013 (establishing shot); Brown 2016. Status: `sourced`; COA-71.

### Insert
<a id="insert"></a>

![A frame of a hand holding a note with big readable words, nothing else.](assets/film-terms/insert.svg)

- **Plain words** A short close shot of an object or detail cut into the scene, like a note or a clock.
- **On the picture** The object fills the frame for a moment so everyone sees it clearly.
- **Pick it when** The audience must read or notice a thing, like a text message or a key turning.
- **Not sure?** Keep it under two seconds and match the light of the scene around it.
- **Sketch** A frame of a hand holding a note with big readable words, nothing else.
- **Mistakes** An insert lit differently from the scene. Showing a detail nobody needs.
- **Fills** it is one choice of a field: write `insert`.
- **Source** Brown 2016 (shot types, inserts); Mercado 2013. Status: `sourced`; COA-71.

### Two-shot
<a id="two-shot"></a>

![Two figures side by side from the waist up, slightly angled toward each other.](assets/film-terms/two-shot.svg)

- **Plain words** A frame that holds two people at once.
- **On the picture** You see both faces and the space between them. Their distance tells the relationship.
- **Pick it when** Two characters talk or react together, like sharing a secret or an argument.
- **Not sure?** Medium two-shot, both from the waist up, a little room between them.
- **Sketch** Two figures side by side from the waist up, slightly angled toward each other.
- **Mistakes** One person cut in half at the edge. Both facing the camera like a photo instead of each other.
- **Fills** it is one choice of a field: write `two-shot`.
- **Source** Mercado 2013 (two shot); Brown 2016. Status: `sourced`; COA-71.

### Over-the-shoulder (OTS)
<a id="over-the-shoulder"></a>

![A dark shoulder and head edge at lower left, a lit face at right center.](assets/film-terms/over-the-shoulder.svg)

- **Plain words** The camera looks past one person's shoulder at the other person's face.
- **On the picture** A blurry shoulder and ear at the edge; the other face clear in the middle.
- **Pick it when** Conversations. Pair it with the mirror shot from the other side.
- **Not sure?** Put the shoulder in the left third for one person and the right third for the other.
- **Sketch** A dark shoulder and head edge at lower left, a lit face at right center.
- **Mistakes** Shoulder covering half the frame. Jumping to the other side of the pair, so they swap places (see the 180-degree rule).
- **Fills** it is one choice of a field: write `over-the-shoulder`.
- **Also called** ots
- **Source** Mercado 2013 (over the shoulder); Brown 2016. Status: `sourced`; COA-71.

### Point of view (POV)
<a id="point-of-view"></a>

![Three small frames: a face looking left; what they see; the face reacting.](assets/film-terms/point-of-view.svg)

- **Plain words** The camera shows exactly what a character sees, as if we were inside their head.
- **On the picture** No sign of the character. Their hands may appear. The view moves as they would.
- **Pick it when** We should feel what they feel: peeking through a door, reading a letter, falling.
- **Not sure?** Show the character looking first, then the POV, then their reaction. That tells us whose eyes these are.
- **Sketch** Three small frames: a face looking left; what they see; the face reacting.
- **Mistakes** A POV with no shot of who is looking. Camera height that does not match the character's eyes.
- **Fills** it is one choice of a field: write `point of view`.
- **Also called** pov
- **Source** Mercado 2013 (subjective shot); Brown 2016 (POV). Status: `sourced`; COA-71.

### Headroom
<a id="headroom"></a>

![Three frames: too much space above the head, none at all, and a correct small gap with a check mark and the eyes on the top third line.](assets/film-terms/headroom.svg)

- **Plain words** The empty space between the top of the head and the top of the frame.
- **On the picture** A little space looks natural. Too much makes the person sink; none makes them cramped.
- **Pick it when** Every shot with a person in it. Tighter shots need less; wider shots need more.
- **Not sure?** Eyes about one third down from the top. That gives the right headroom in most sizes.
- **Sketch** Three frames: too much space above the head, none at all, and a correct small gap with a check mark and the eyes on the top third line.
- **Mistakes** Centering the head, which leaves a huge gap above it. Chopping off the top of the hair in a medium shot.
- **Source** Mercado 2013 (headroom, composition basics); Brown 2016. Status: `sourced`; COA-71.

### Lead room / nose room
<a id="lead-room"></a>

![A profile face on the left third, empty space on the right, arrow from nose into the space.](assets/film-terms/lead-room.svg)

- **Plain words** Extra space in front of a face or a moving thing, on the side it looks or travels toward.
- **On the picture** A person looking right sits a bit left, so they have room to look into.
- **Pick it when** Someone looks or walks sideways, like a cyclist or a character in profile.
- **Not sure?** Put the character on the third away from where they face. Leave the open side for their gaze.
- **Sketch** A profile face on the left third, empty space on the right, arrow from nose into the space.
- **Mistakes** Face jammed against the edge it looks at. Lead room on the wrong side, so they look out of frame.
- **Also called** lead room, nose room
- **Source** Mercado 2013 (lead room, look room); Brown 2016. Status: `sourced`; COA-71.

### Rule of thirds
<a id="rule-of-thirds"></a>

![A frame with two vertical and two horizontal lines, a face at the top-left crossing.](assets/film-terms/rule-of-thirds.svg)

- **Plain words** Split the frame into three columns and three rows, and put important things on the lines or crossings.
- **On the picture** Eyes sit on the top line, horizons on the top or bottom line. Nothing is dead center.
- **Pick it when** Any shot you are unsure how to arrange. It is the starter grid.
- **Not sure?** Eyes on the top third line, horizon on a third line. Center only on purpose.
- **Sketch** A frame with two vertical and two horizontal lines, a face at the top-left crossing.
- **Mistakes** Horizon across the exact middle. Treating it as a law and never breaking it for effect.
- **Source** Mercado 2013 (rule of thirds); Brown 2016 (composition). Status: `sourced`; COA-71.

### Eyeline
<a id="eyeline"></a>

![Two frames side by side: left face looks right, right face looks left, a dotted line joining their eyes.](assets/film-terms/eyeline.svg)

- **Plain words** The direction a character's eyes point, which tells us what they are looking at.
- **On the picture** If two people talk, one looks slightly right and the other slightly left, so they seem to see each other.
- **Pick it when** Every cut between two people, or between a person and a thing.
- **Not sure?** Make each person look toward the other's side of the frame, a little off the lens, never into it.
- **Sketch** Two frames side by side: left face looks right, right face looks left, a dotted line joining their eyes.
- **Mistakes** Both looking the same way, so they seem to look at a third thing. Looking straight into the lens by accident.
- **Source** Brown 2016 (eyelines, cinematic continuity); Mercado 2013. Status: `sourced`; COA-71.

### 180-degree rule / screen direction
<a id="rule-180"></a>

![Top view: two figures, a dashed line through them, a shaded half circle on one side holding all camera positions.](assets/film-terms/rule-180.svg)

- **Plain words** Draw a line between two characters and keep the camera on one side of it. Left stays left and right stays right.
- **On the picture** The two people never swap sides between cuts. Anyone walking keeps going the same way.
- **Pick it when** Any scene with two people, or a journey across the frame.
- **Not sure?** Pick a side at the start of the scene and stay there. Cross only with a visible camera move.
- **Sketch** Top view: two figures, a dashed line through them, a shaded half circle on one side holding all camera positions.
- **Mistakes** One shot from the far side, so the characters flip. A car driving right, then left, in the same trip.
- **Also called** 180-degree rule, screen direction
- **Source** Brown 2016 (the 180 degree line, screen direction); Mercado 2013; this repo's laterality reference. Status: `sourced`; COA-71.

### Shot size
<a id="shot-size"></a>

![One standing figure with lines across it at the eyes, chest, waist, thighs and feet, each labeled with a shot size.](assets/film-terms/shot-size.svg)

- **Plain words** How much of the subject the frame holds, from just the eyes to a whole town.
- **On the picture** Close sizes show feelings. Wide sizes show the place and how people move.
- **Pick it when** Every shot. Open a scene wide, then move in.
- **Not sure?** medium (waist up). Start there and move in or out.
- **Sketch** One standing figure with lines across it at the eyes, chest, waist, thighs and feet, each labeled with a shot size.
- **Mistakes** Every shot the same size, which feels flat. A size too wide to read the face of the person talking.
- **Fills** `shot sheet: size`
- **Also called** size, framing, how close
- **Source** Mercado 2013; Brown 2016 (shot sizes). Status: `sourced`; COA-74.


## [D] How the camera moves

*Also called:* camera movement. Research task: COA-71.

### Pan
<a id="pan"></a>

![A camera on a dot with a curved arrow left to right, two frames showing the start and end views.](assets/film-terms/pan.svg)

- **Plain words** The camera stays in one spot and turns left or right, like turning your head.
- **On the picture** The view slides sideways. Near things move faster than far things.
- **Pick it when** Following someone walking past, or showing a room from one place.
- **Not sure?** Slow, and finish on something that matters. Start still, end still.
- **Sketch** A camera on a dot with a curved arrow left to right, two frames showing the start and end views.
- **Mistakes** Panning fast, which smears the picture. Panning across nothing with no reason to stop.
- **Fills** it is one choice of a field: write `pan`.
- **Source** Brown 2016 (camera movement); Mercado 2013 (pan shot). Status: `sourced`; COA-71.

### Tilt
<a id="tilt"></a>

![A camera on a dot with a curved arrow up and down, frames showing floor then ceiling.](assets/film-terms/tilt.svg)

- **Plain words** The camera stays in one spot and tips up or down, like nodding.
- **On the picture** The view climbs a tower or slides from a face down to hands.
- **Pick it when** Revealing something tall, or moving from feet to face as a character enters.
- **Not sure?** Slow, and end level if people will talk next.
- **Sketch** A camera on a dot with a curved arrow up and down, frames showing floor then ceiling.
- **Mistakes** Confusing it with crane up; tilt turns, crane lifts. Ending on a slanted, empty frame.
- **Fills** it is one choice of a field: write `tilt`.
- **Source** Brown 2016 (camera movement); Mercado 2013 (tilt shot). Status: `sourced`; COA-71.

### Dolly push-in
<a id="push-in"></a>

![Camera on wheels with an arrow toward a figure, two frames: smaller figure, then larger.](assets/film-terms/push-in.svg)

- **Plain words** The whole camera rolls forward toward the subject.
- **On the picture** The subject grows and the background slides past them. It feels like leaning in.
- **Pick it when** A realization, a secret, a moment that tightens, like reading a hidden message.
- **Not sure?** Slow and short: from a medium shot to a close-up over three to five seconds.
- **Sketch** Camera on wheels with an arrow toward a figure, two frames: smaller figure, then larger.
- **Mistakes** Pushing in on nothing happening. Using zoom instead; zoom does not move the background the same way.
- **Fills** it is one choice of a field: write `push-in`.
- **Source** Brown 2016 (move in, dolly); Mercado 2013 (dolly shot). Status: `sourced`; COA-71.

### Dolly pull-out
<a id="pull-out"></a>

![Camera on wheels with an arrow away from a figure, two frames: large figure, then small in a big room.](assets/film-terms/pull-out.svg)

- **Plain words** The whole camera rolls backward, away from the subject.
- **On the picture** The subject shrinks and the place grows around them. It feels like letting go or being left alone.
- **Pick it when** An ending, a loss, or revealing where someone really is.
- **Not sure?** Slow. End on a wide shot that could be the last shot of the scene.
- **Sketch** Camera on wheels with an arrow away from a figure, two frames: large figure, then small in a big room.
- **Mistakes** Pulling out in the middle of a conversation. Backing into a wall in the scene's layout.
- **Fills** it is one choice of a field: write `pull-out`.
- **Source** Brown 2016 (move out, dolly); Mercado 2013 (dolly shot). Status: `sourced`; COA-71.

### Truck
<a id="truck"></a>

![Camera on a rail with an arrow sideways, a figure walking in the same direction beside it.](assets/film-terms/truck.svg)

- **Plain words** The whole camera slides sideways, left or right, keeping its facing.
- **On the picture** Like looking out a train window: near things rush, far things crawl.
- **Pick it when** Walking beside a character, or passing along a row of things.
- **Not sure?** Match the character's walking speed and keep them in the same spot in frame.
- **Sketch** Camera on a rail with an arrow sideways, a figure walking in the same direction beside it.
- **Mistakes** Mixing it up with pan; truck moves, pan turns. Letting the character drift out of frame.
- **Fills** it is one choice of a field: write `truck`.
- **Source** Brown 2016 (tracking and crab moves); Mercado 2013 (tracking shot). Status: `sourced`; COA-71.

### Pedestal
<a id="pedestal"></a>

![A camera on a pole with an up-down arrow, frames showing shoes then face, both level.](assets/film-terms/pedestal.svg)

- **Plain words** The whole camera rises or lowers straight up or down, staying level, like an elevator.
- **On the picture** The view rises along a body or a shelf without tipping. Horizons stay level.
- **Pick it when** Moving from a child's eye height to an adult's, or climbing a bookshelf.
- **Not sure?** Use tilt instead unless lines must stay straight. Keep it slow.
- **Sketch** A camera on a pole with an up-down arrow, frames showing shoes then face, both level.
- **Mistakes** Confusing it with tilt. Rising so high the character's head leaves the frame.
- **Fills** it is one choice of a field: write `pedestal`.
- **Source** Brown 2016 (boom up and down, camera movement). Status: `sourced`; COA-71.

### Crane / jib
<a id="crane"></a>

![A camera on a long arm with a pivot, a curved arrow from low to high, two frames: a face, a rooftop view.](assets/film-terms/crane.svg)

- **Plain words** The camera swings on a long arm, so it can fly up, over, and down in one move.
- **On the picture** A sweeping lift from a face to a whole street, or a drop from the sky to a door.
- **Pick it when** Big openings and endings, or revealing how big a place is.
- **Not sure?** Use one at the start or end of the film only. Keep the move smooth and slow.
- **Sketch** A camera on a long arm with a pivot, a curved arrow from low to high, two frames: a face, a rooftop view.
- **Mistakes** Craning in a small talking scene. Fast swings that make the picture swim.
- **Fills** it is one choice of a field: write `crane`.
- **Also called** crane, jib
- **Source** Brown 2016 (crane moves); Mercado 2013 (crane shot). Status: `sourced`; COA-71.

### Arc / orbit
<a id="orbit"></a>

![Top view: a figure in the center, a camera on a circle around them with an arrow along the circle.](assets/film-terms/orbit.svg)

- **Plain words** The camera circles around the subject while keeping it in the middle of the frame.
- **On the picture** The background spins behind a steady subject. It feels like a big moment or a trap.
- **Pick it when** A character stands in the eye of a storm: a decision, a dance, a surrounded hero.
- **Not sure?** A quarter circle, slow. Full circles get dizzy fast.
- **Sketch** Top view: a figure in the center, a camera on a circle around them with an arrow along the circle.
- **Mistakes** Crossing the 180 line without meaning to; it flips left and right. Spinning twice.
- **Fills** it is one choice of a field: write `orbit`.
- **Also called** arc, orbit
- **Source** Brown 2016 (circle track, arc); Mercado 2013. Status: `sourced`; COA-71.

### Zoom (optical)
<a id="zoom"></a>

![A still camera, a frame with a small face, then the same frame with the face big and the background big too.](assets/film-terms/zoom.svg)

- **Plain words** The camera stays still and the lens changes its number, so the view magnifies without the camera moving.
- **On the picture** Everything gets bigger together and space flattens. The background does not slide like a dolly.
- **Pick it when** A quick jab of attention, like a news camera finding a face in a crowd.
- **Not sure?** Use a dolly instead for most shots. If you zoom, keep it short.
- **Sketch** A still camera, a frame with a small face, then the same frame with the face big and the background big too.
- **Mistakes** Zooming in a dreamy scene where a dolly would feel real. Slow zooms that nobody notices but that flatten the picture.
- **Fills** it is one choice of a field: write `zoom`.
- **Also called** optical
- **Source** Brown 2016 (zoom versus dolly); Mercado 2013 (zoom shot). Status: `sourced`; COA-71.

### Digital zoom
<a id="digital-zoom"></a>

![A frame, then a small rectangle inside it blown up to full size with jagged edges.](assets/film-terms/digital-zoom.svg)

- **Plain words** Cropping the picture and stretching it bigger, with no lens change.
- **On the picture** The same picture gets grainy and soft. Nothing about the view actually changes.
- **Pick it when** Only when fixing a frame later and you have more pixels than you need.
- **Not sure?** Never in the plan. Change the lens number or move the camera instead.
- **Sketch** A frame, then a small rectangle inside it blown up to full size with jagged edges.
- **Mistakes** Treating it like a real zoom. Zooming past the size your delivery needs.
- **Source** Brown 2016 (punch-in versus optical zoom; image resolution). Status: `sourced`; COA-71.

### Rack focus / focus pull
<a id="rack-focus"></a>

![Two frames: sharp face and blurry phone, then blurry face and sharp phone, with an arrow between.](assets/film-terms/rack-focus.svg)

- **Plain words** The sharp point moves from one thing to another during the shot, like your eyes refocusing.
- **On the picture** A face goes soft as the phone behind it turns sharp, or the other way around.
- **Pick it when** Two things in one frame matter one after the other, like a face and then what it sees.
- **Not sure?** One rack per shot, slow enough to see. Start sharp on what matters first.
- **Sketch** Two frames: sharp face and blurry phone, then blurry face and sharp phone, with an arrow between.
- **Mistakes** Racking in a deep-focus shot, where nothing changes. Racking so fast it reads as a mistake.
- **Fills** it is one choice of a field: write `rack-focus`.
- **Also called** rack focus, focus pull
- **Source** Brown 2016 (focus pulls); Blender manual (focus object, focus distance). Status: `sourced`; COA-71.

### Handheld
<a id="handheld"></a>

![A frame with slightly wavy edges and a small arrow cluster showing jitter.](assets/film-terms/handheld.svg)

- **Plain words** The camera is carried by a person, so it shakes and drifts a little.
- **On the picture** A nervous, real, "I was there" feeling. Lines wobble slightly.
- **Pick it when** Panic, chases, news, or a scene that should feel raw.
- **Not sure?** Off. Use a steady camera. If you want a little life, add a tiny slow drift.
- **Sketch** A frame with slightly wavy edges and a small arrow cluster showing jitter.
- **Mistakes** So much shake that viewers feel sick. Handheld in a calm scene for no reason.
- **Fills** it is one choice of a field: write `handheld`.
- **Source** Brown 2016 (handheld and steady-rig shots); Mercado 2013. Status: `sourced`; COA-71.

### Locked-off
<a id="locked-off"></a>

![A camera on a three-legged stand with a small padlock icon, a frame with a still room.](assets/film-terms/locked-off.svg)

- **Plain words** The camera sits on a stand and does not move at all during the shot.
- **On the picture** A perfectly still frame. Only the characters move. It feels calm and clear.
- **Pick it when** Most dialogue scenes, jokes that need a still frame, and any time in doubt.
- **Not sure?** This is the safe default for every shot. Add a move only when a move entry's feeling matches your scene.
- **Sketch** A camera on a three-legged stand with a small padlock icon, a frame with a still room.
- **Mistakes** Thinking a still camera is boring; still frames make movement inside them stronger. Adding a drift on the next shot without meaning to.
- **Fills** it is one choice of a field: write `static`.
- **Source** Brown 2016 (static shots, motivated movement). Status: `sourced`; COA-71.

### Drone / aerial
<a id="aerial"></a>

![A camera with small propellers above a town, an arrow forward, a frame of rooftops.](assets/film-terms/aerial.svg)

- **Plain words** The camera flies high above the ground, moving freely over the scene.
- **On the picture** Rooftops, roads and fields sweep by. People are tiny.
- **Pick it when** Opening a film over a town, or a journey across land.
- **Not sure?** One at the start, slow and straight. Do not fly during conversations.
- **Sketch** A camera with small propellers above a town, an arrow forward, a frame of rooftops.
- **Mistakes** Flying in a scene with faces that must be read. A spinning camera that loses the direction of the journey.
- **Fills** it is one choice of a field: write `aerial`.
- **Also called** drone, aerial
- **Source** Brown 2016 (aerial shots, camera movement). Status: `sourced`; COA-71.

### Parallax
<a id="parallax"></a>

![Two frames of a sideways move: the near post jumps a long way, the far tree barely moves, arrows of different length.](assets/film-terms/parallax.svg)

- **Plain words** When the camera moves, near things slide across the picture faster than far things.
- **On the picture** Depth you can feel: a fence whips past, hills barely move. This is what makes a dolly feel real.
- **Pick it when** You want a flat scene to feel deep: place something near, something mid, something far, then move.
- **Not sure?** Let it happen. Put at least one object close to the camera before any dolly or truck.
- **Sketch** Two frames of a sideways move: the near post jumps a long way, the far tree barely moves, arrows of different length.
- **Mistakes** Moving the camera in a scene with nothing near, so it feels like a zoom. Painting layers that all slide at one speed.
- **Source** Brown 2016 (dolly versus zoom; depth cues in camera movement). Status: `sourced`; COA-71.

### Move speed
<a id="move-speed"></a>

![A frame with three arrows labeled slow, medium, fast, the fast one with a blur trail.](assets/film-terms/move-speed.svg)

- **Plain words** How fast the camera moves, written as a word like slow, or as units per second.
- **On the picture** Slow feels calm or tense. Fast feels urgent or playful. Too fast smears the picture.
- **Pick it when** Every moving shot. Match the speed to the mood and to the character's own speed.
- **Not sure?** Slow. For a push-in, cover the distance in three to five seconds.
- **Feels like** Slow covers a push-in in 3 to 5 seconds, about one calm breath.
- **Choices** `slow`: calm; a push-in takes 3 to 5 seconds; `medium`: an everyday pace; `fast`: urgent or playful; too fast smears the picture.
- **Sketch** A frame with three arrows labeled slow, medium, fast, the fast one with a blur trail.
- **Mistakes** Fast moves on a soft lens, which smears. Different speeds for the same kind of move in one scene.
- **Fills** `shot sheet: camera.move_speed`
- **Source** Brown 2016 (camera movement, motivated moves); Lasseter 1987 (timing). Status: `sourced`; COA-71.

### Easing (ease-in / ease-out)
<a id="easing"></a>

![A speed curve shaped like a gentle hill next to a boxy curve with sharp corners labeled "no easing".](assets/film-terms/easing.svg)

- **Plain words** The move starts slowly, speeds up, then slows to a stop, instead of jerking on and off.
- **On the picture** Smooth, natural motion, like a real hand pushing a cart. No sudden jolts.
- **Pick it when** Every camera move that starts or stops inside the shot.
- **Not sure?** On, at both ends. Most tools call it "ease in and out" or "slow in, slow out".
- **Feels like** Like a cart a person pushes: it gets going gently and stops gently.
- **Choices** `none`: starts and stops at full speed, with a jolt; `in`: starts slowly; `out`: slows to a stop; `in-out`: starts slowly and slows to a stop.
- **Sketch** A speed curve shaped like a gentle hill next to a boxy curve with sharp corners labeled "no easing".
- **Mistakes** Turning it off, so moves snap. Easing so long the camera never reaches speed.
- **Fills** `shot sheet: camera.easing`
- **Also called** ease-in, ease-out
- **Source** Lasseter 1987 (slow in and slow out); Brown 2016 (camera movement). Status: `sourced`; COA-71.

### Drift
<a id="drift"></a>

![A camera with a tiny wavy arrow, and two frames that are almost the same, nudged a hair.](assets/film-terms/drift.svg)

- **Plain words** The camera floats very slowly, a little at a time, as if it were breathing.
- **On the picture** The frame is almost still but feels alive. Nobody sees the move, only the life.
- **Pick it when** A calm shot that feels too frozen when locked off, like a quiet room at night.
- **Not sure?** Slow, and less than one step of travel over the whole shot.
- **Sketch** A camera with a tiny wavy arrow, and two frames that are almost the same, nudged a hair.
- **Mistakes** Drifting so far it becomes a real move with no reason. Drift on every shot, so the film feels seasick.
- **Fills** it is one choice of a field: write `drift`.
- **Also called** slow drift, float
- **Source** UNVERIFIED: no checked source names drift; the Handheld entry suggests it. COA-72 runs the research. Status: `unverified`; COA-74.

### Camera move
<a id="camera-move"></a>

![A camera in the middle with small arrows around it: turn, move forward, slide, rise, circle.](assets/film-terms/camera-move.svg)

- **Plain words** How the camera moves during the shot: it stays still, turns, moves along, rises or flies.
- **On the picture** A still camera feels calm. A move pulls the viewer in, shows more, or adds energy.
- **Pick it when** Every shot. Stay still unless the move matches the feeling of the scene.
- **Not sure?** static (locked off). Add a move only on purpose.
- **Sketch** A camera in the middle with small arrows around it: turn, move forward, slide, rise, circle.
- **Mistakes** A different move in every shot, which feels busy. Moving the camera when nothing in the scene gives it a reason.
- **Fills** `shot sheet: camera.camera_move`
- **Also called** move, movement, camera movement
- **Source** Brown 2016 (camera movement, motivated moves); Mercado 2013. Status: `sourced`; COA-74.


## [E] Time and motion

*Also called:* frame rate, shutter angle, cadence, time-lapse, speed ramp. Research task: COA-72.

### Frame rate (fps)
<a id="frame-rate"></a>

![A one-second strip of film cut into 24 small frames, with a bracket over it labeled 1 s.](assets/film-terms/frame-rate.svg)

- **Plain words** How many still pictures the film shows each second, written as fps (frames per second).
- **On the picture** 24 looks like a movie. 30 looks like TV or a phone video. More frames make motion smoother.
- **Pick it when** Once for the whole film, at the start. Change it for one shot only if that shot must move differently.
- **Not sure?** 24. It is the usual movie rate, and drawn animation is planned around it.
- **Feels like** 24 frames go by in one second, about the time it takes to say "one hippo".
- **How it feels to watch** 24 feels like a movie at the cinema. More frames feel smoother, more like live video.
- **Sketch** A one-second strip of film cut into 24 small frames, with a bracket over it labeled 1 s.
- **Mistakes** Mixing 24 and 30 in one cut, so motion stutters. Planning timecode at 30 when the film runs at 24.
- **Fills** `shot sheet: edit.frame_rate`, `shot sheet: timing.frame_rate`, `registry render surface: fps`
- **Also called** fps, frames per second, frame rate
- **Source** iD Tech 2026 (24 fps is the usual rate for drawn animation); Wikipedia, SMPTE timecode. Status: `sourced`; COA-72.

### Shutter angle (motion blur)
<a id="shutter-angle"></a>

![Three shutter discs, open 45, 180 and 270 degrees, each above a ball whose blur grows with the opening.](assets/film-terms/shutter-angle.svg)

- **Plain words** How long each frame catches light, shown as a slice of a circle: half the circle (180 degrees) is half the time between frames.
- **On the picture** A big angle smears fast moves into a soft blur. A small angle makes each frame crisp, so motion stutters.
- **Pick it when** Keep 180 for most shots. Go small for a jolting fight, and big for a dreamy blur.
- **Not sure?** 180 degrees, the usual movie setting. A drawn film has no shutter, so ask for normal motion blur.
- **Feels like** At 24 fps and 180 degrees, each frame catches light for 1/48 of a second.
- **How it feels to watch** At 180, motion feels normal, like a movie. Near 45, it feels jumpy and tense, like an old newsreel.
- **Sketch** Three shutter discs, open 45, 180 and 270 degrees, each above a ball whose blur grows with the opening.
- **Mistakes** Thinking a bigger angle makes the film faster. It only adds blur. A small angle on a calm shot, so a gentle walk looks jerky.
- **Also called** shutter, shutter speed, motion blur, 180-degree shutter, 180 shutter
- **Source** RED 101, Shutter Angles and Creative Control (near 180 is the most common, about 1/48 s at 24 fps; bigger smears, smaller stutters; well under 180 looks like 1950s newsreels); Wikipedia, Rotary disc shutter (the formula; tight shutters in action and war films). Status: `sourced`; COA-72.

### Ones, twos and threes (motion cadence)
<a id="motion-cadence"></a>

![Two rows of eight frame boxes. Top row, on ones: A B C D E F G H. Bottom row, on twos: A A B B C C D D.](assets/film-terms/motion-cadence.svg)

- **Plain words** How many frames each drawing stays on screen. On ones is a new drawing every frame; on twos, every two frames.
- **On the picture** Ones look smooth and fast. Twos look like classic hand-drawn cartoons. Threes look slower and choppier.
- **Pick it when** Twos for most animation. Ones for fast action. Threes, or poses that freeze then jump, for slow, calm moments.
- **Not sure?** Twos. At 24 fps that is 12 drawings a second, the most common choice. A filmed place, not a drawing, moves on ones.
- **Feels like** On twos, each drawing stays up for one twelfth of a second, quicker than a blink.
- **How it feels to watch** Ones feel smooth and quick, like real life. Twos feel lively, like a hand-drawn cartoon. Threes feel slow and steppy.
- **Choices** `ones`: a new drawing every frame; `twos`: each drawing held for two frames; `threes`: each drawing held for three frames; `stepped`: the picture freezes in one pose, then jumps to the next; `mixed`: some parts on ones, some on twos.
- **Sketch** Two rows of eight frame boxes. Top row, on ones: A B C D E F G H. Bottom row, on twos: A A B B C C D D.
- **Mistakes** Thinking twos halves the frame rate; the film still plays at 24. Fast action on threes, so it looks jerky.
- **Fills** `shot sheet: timing.motion_cadence`
- **Also called** on ones, on twos, on threes, cadence, animating on twos
- **Source** Wikipedia, Traditional animation (shooting on twos); iD Tech 2026 (ones, twos and threes). Status: `sourced`; COA-72.

### Time scale (time-lapse and slow motion)
<a id="time-scale"></a>

![Three clocks: 0.5 with one short arrow, 1 with a normal arrow, 10 with a fan of arrows.](assets/film-terms/time-scale.svg)

- **Plain words** How fast the world inside the shot moves, apart from the camera. 1 is real time.
- **On the picture** Above 1, clouds race and people zip by (time-lapse). Below 1, a splash hangs in the air (slow motion).
- **Pick it when** Time-lapse (10 or more) to show time passing. Slow motion (below 1) for one big moment. About 4 for a toy look.
- **Not sure?** 1 for a life-size film. A toy look: about 4 in every shot, people too. A time-lapse still gets 30.
- **Feels like** At 10, one real minute flies by in 6 seconds. At 0.5, a one-second jump takes two seconds.
- **How it feels to watch** Fast feels busy, funny or toy-like. Slow feels huge and heavy, as if the moment is too big to pass.
- **Sketch** Three clocks: 0.5 with one short arrow, 1 with a normal arrow, 10 with a fan of arrows.
- **Mistakes** Speeding up the world when you meant the camera; the camera has its own move speed. Slow motion in a toy-town film, even for a big moment. Slow things look big, so hold the shot longer instead.
- **Fills** `shot sheet: timing.time_scale`
- **Also called** slow motion, fast motion, fast forward, speed of the world, toy speed
- **Source** Wikipedia, Time-lapse photography (pictures taken slower than they play: 1 a second played at 30 looks 30 times faster) and Slow motion (taken faster than they play). Toy look: Wikipedia, Miniature faking (video run faster looks more like a model); the Cinematography Mailing List (a model looks full size when slowed by the square root of its scale number, 6 times for 1:36, so for 1:87 the toy speed-up tops out near 9). The 4 is this repo's pick inside that range; a time-lapse is a much bigger speed-up, for time passing. Status: `sourced`; COA-72.

### Time-lapse
<a id="time-lapse"></a>

![A sky with one cloud drawn in five places as it races across, a house below, and: 2 real minutes become 4 seconds.](assets/film-terms/time-lapse.svg)

- **Plain words** Pictures taken far apart in time, then played at normal speed, so hours go by in seconds.
- **On the picture** Clouds race, shadows swing across the ground, and a plant grows before your eyes.
- **Pick it when** To show time passing, like a day going by over a town.
- **Not sure?** Write it as a time scale of 30: one real minute goes by in 2 seconds.
- **Feels like** At 30, a 4-second shot shows 2 real minutes.
- **How it feels to watch** Time feels like it is flying. It can feel calm and dreamy, or busy as the world rushes past.
- **Sketch** A sky with one cloud drawn in five places as it races across, a house below, and: 2 real minutes become 4 seconds.
- **Mistakes** A time-lapse on someone who talks, so their lips race. A shot too short for the change to show. A time-lapse needs longer than a plain opening shot.
- **Also called** timelapse, time lapse, sped up, hours in seconds
- **Source** Wikipedia, Time-lapse photography (pictures taken much slower than they play; 1 a second played at 30 looks 30 times faster; slower than about 8 a second, so 3 times or more at 24, counts as time-lapse) and Slow motion (a growing plant seen to grow). Status: `sourced`; COA-72.

### Speed ramp (a speed change in one shot)
<a id="speed-ramp"></a>

![A speed graph over one shot: flat at 1, a smooth dip down to 0.25, then a smooth climb back to 1.](assets/film-terms/speed-ramp.svg)

- **Plain words** A change of speed inside one shot, like real speed that slides into slow motion, then back.
- **On the picture** The action glides into slow motion at the key moment, then snaps back to normal.
- **Pick it when** One key moment inside fast action, like a jump at its highest point.
- **Not sure?** Leave it out, and give each shot one speed. The shot sheet holds one time scale for each shot.
- **How it feels to watch** Time seems to stretch at the big moment, then snap back. Used a lot, it feels showy.
- **Sketch** A speed graph over one shot: flat at 1, a smooth dip down to 0.25, then a smooth climb back to 1.
- **Mistakes** A ramp on every shot, so no moment stands out. Changing speed in one jump, with no easing, so it looks like a skip.
- **Also called** speed ramping, ramp, time remapping, retime, variable speed
- **Source** Wikipedia, Slow motion (speed ramping is a change of the camera's frame rate over time, as in The Matrix). One time scale per shot: this repo's shot sheet (ADR-009). Status: `sourced`; COA-72.


## [F] Editing: length, order and joins

*Also called:* editorial, average shot length, timecode, EDL, animatic. Research task: COA-72.

### Shot length (duration)
<a id="shot-length"></a>

![A ruler in seconds from 0 to 6, with one bar from 0 to 4 labeled 4 s.](assets/film-terms/shot-length.svg)

- **Plain words** How long the shot stays on screen, in seconds.
- **On the picture** Short shots feel quick and urgent. Long shots feel calm, or let a feeling sink in.
- **Pick it when** Every shot. An opening wide shot (establishing shot): 2 to 3. A close look at one thing (insert): 2 or less.
- **Not sure?** 4 seconds for a normal shot, near the average of recent films.
- **Feels like** 4 seconds is about one slow breath in and out.
- **How it feels to watch** Quick cuts feel like a chase. A long hold feels like standing still with the character.
- **Sketch** A ruler in seconds from 0 to 6, with one bar from 0 to 4 labeled 4 s.
- **Mistakes** Shots too short to find the subject or read the words. Typing the whole film's length here instead of in the target runtime.
- **Fills** `shot sheet: timing.duration_s`
- **Also called** duration, how long, length of the shot, seconds
- **Source** Cutting and others 2011 (160 films, 1935 to 2010: the average shot fell from about 10 seconds to below 4 after 2000). The 2 to 3 and the 2 or less come from the Establishing shot and Insert entries. Status: `sourced`; COA-72.

### Average shot length (ASL)
<a id="average-shot-length"></a>

![A 30-second bar split into 7 shots of different lengths, and the sum: 30 s divided by 7 shots is about 4.3 s.](assets/film-terms/average-shot-length.svg)

- **Plain words** The film's length divided by how many shots it has: the length of a typical shot.
- **On the picture** Nothing inside one frame. A low number means many quick cuts; a high one means long, slow shots.
- **Pick it when** To check the pace of a whole film, after you set every shot length.
- **Not sure?** About 4 seconds, like many recent films. A 30-second film then has about 7 or 8 shots.
- **Feels like** 4 seconds a shot is 15 shots a minute.
- **How it feels to watch** About 4 feels like a film today. About 10 feels slow and patient, like a film from the 1940s.
- **Sketch** A 30-second bar split into 7 shots of different lengths, and the sum: 30 s divided by 7 shots is about 4.3 s.
- **Mistakes** Making every shot the same length to hit the average. Real cuts vary. Thinking a lower number is always better. A calm film needs long shots.
- **Also called** asl, average shot, cutting rate, pace, pacing
- **Source** Wikipedia, Shot (filmmaking) (ASL is the length divided by the shots: The Mist, 117 minutes in 1292 shots, is 5.4 seconds); Cutting and others 2011 (about 10 seconds in the 1930s and 1940s, below 4 after 2000). Status: `sourced`; COA-72.

### Timecode
<a id="timecode"></a>

![A clock split into four boxes, 00, 00, 05 and 12, labeled hours, minutes, seconds and frames.](assets/film-terms/timecode.svg)

- **Plain words** A clock written on every frame, as hours:minutes:seconds:frames, like 00:00:05:12.
- **On the picture** Nothing you can see. It tells every tool where a shot starts and ends in the cut, to the frame.
- **Pick it when** When an editor or another tool must line shots up to the frame. Otherwise use shot length.
- **Not sure?** Leave it out and use shot length. The tool adds up the time for you.
- **Feels like** 00:00:01:00 is one second in. The last two digits count frames, 00 to 23 at 24 fps.
- **How it feels to watch** You never see it. You feel it only when it is wrong: a flash of black, or one frame of the wrong shot.
- **Sketch** A clock split into four boxes, 00, 00, 05 and 12, labeled hours, minutes, seconds and frames.
- **Mistakes** Counting frames from 01 instead of 00. Starting a shot one frame after the last one ends; the next shot starts on the same label, or the cut has a gap.
- **Fills** `shot sheet: timing.tc_in`, `shot sheet: timing.tc_out`
- **Also called** tc, tc in, tc out, in point, out point, smpte timecode
- **Source** SMPTE ST 12-1:2014, read through Wikipedia, SMPTE timecode; FFmpeg's timecode code; the CMX EDL spec. Status: `sourced`; COA-72.

### Transition (cut, dissolve, fade)
<a id="transition"></a>

![Two shot bars, A and B. Cut: they meet at one line. Dissolve: they overlap, A fading out as B fades in.](assets/film-terms/transition.svg)

- **Plain words** How one shot turns into the next: a cut jumps at once, and a dissolve melts one into the other.
- **On the picture** A cut keeps things moving. A dissolve or fade says time has passed. A whip or smash cut jolts.
- **Pick it when** Cut almost always. Dissolve or fade for a jump in time or place. Fade from black to open, and to black to end.
- **Not sure?** cut. Most shots in every film are joined by cuts.
- **Feels like** A cut takes no time at all. A one-second dissolve is one slow blink.
- **How it feels to watch** A cut feels like a blink: you hardly notice it. A dissolve feels like time drifting by. A smash cut feels like a shock.
- **Choices** `cut`: jumps to the next shot at once; `dissolve`: melts one shot into the next; `fade`: goes to black, or comes up from black; `whip`: a fast blurred turn into the next shot; `wipe`: a line or shape pushes the old shot off the screen; `match-cut`: cuts between two shots whose shapes or moves line up; `smash-cut`: a sudden cut to something very different.
- **Sketch** Two shot bars, A and B. Cut: they meet at one line. Dissolve: they overlap, A fading out as B fades in.
- **Mistakes** A dissolve between two shots of the same moment, which looks like time jumped. Many kinds in one short film, so it feels like a slideshow.
- **Fills** `shot sheet: timing.transition_in`, `shot sheet: timing.transition_out`
- **Also called** cut, dissolve, fade, whip, wipe, match cut, smash cut, crossfade
- **Source** The CMX EDL spec and Autodesk's Flame EDL help (C is a cut, D a dissolve, W a wipe). Wikipedia: Film transition (the cut is the most common; fades open and close a film or act), Dissolve (filmmaking) (time has passed), Match cut, Smash cut and Whip pan. Status: `sourced`; COA-72.

### Transition length
<a id="transition-length"></a>

![Two overlapping shot bars with a bracket over the overlap, labeled 1 s.](assets/film-terms/transition-length.svg)

- **Plain words** How many seconds a dissolve, fade or wipe takes.
- **On the picture** The two shots overlap, or the screen sits in black, for that many seconds.
- **Pick it when** Only with a dissolve, fade or wipe. A cut has no length. One number covers both ends of a shot: use the longer.
- **Not sure?** 1 second. Fades and dissolves usually last 1 to 2 seconds.
- **Feels like** Half a second is a quick blink. Two seconds is a slow sigh.
- **How it feels to watch** A short one feels light and quick. A long one feels slow, sleepy or sad, like a memory.
- **Sketch** Two overlapping shot bars with a bracket over the overlap, labeled 1 s.
- **Mistakes** A length on a cut, which does nothing. A dissolve longer than one of the two shots.
- **Fills** `shot sheet: timing.transition_s`
- **Also called** dissolve length, fade length, how long the dissolve
- **Source** The CMX EDL spec (a dissolve's length is counted in frames); Wikipedia, Dissolve (filmmaking) (fades and dissolves usually last 1 to 2 seconds, 24 to 48 frames; short ones of 6 to 12 frames soften a hard cut). Status: `sourced`; COA-72.

### Cut order (edit decision list, EDL)
<a id="edit-order"></a>

![Five numbered cards, rearranged into a row with arrows: 1, 3, 2, 4, 5.](assets/film-terms/edit-order.svg)

- **Plain words** The list of shots in the order the finished film plays them.
- **On the picture** Nothing inside a frame. It sets which shot comes after which.
- **Pick it when** Only when the film plays shots in a different order from the sheet, like a flashback moved earlier.
- **Not sure?** Leave it out. The film then plays the shots in the order the sheet lists them.
- **How it feels to watch** Viewers feel only the order the film plays. A shot moved earlier can feel like a memory or a twist.
- **Sketch** Five numbered cards, rearranged into a row with arrows: 1, 3, 2, 4, 5.
- **Mistakes** Listing a shot twice. Naming a shot that is not in the sheet.
- **Fills** `shot sheet: edit.order`
- **Also called** edl, edit decision list, cut list, running order, order
- **Source** The CMX EDL spec; Autodesk's Flame EDL help. Status: `sourced`; COA-72.

### Animatic (timed storyboard)
<a id="animatic"></a>

![A strip of storyboard frames of different widths, each as long as its shot, over a rough sound wave and a ruler in seconds.](assets/film-terms/animatic.svg)

- **Plain words** The storyboard pictures played in order as a rough film, each held for its shot length, often with rough sound.
- **On the picture** No final pictures yet. You watch still sketches change at each cut, so you can feel the timing.
- **Pick it when** Before you make any final frames, to test whether the shot lengths and order work.
- **Not sure?** One still per shot, held for its shot length, with any sound you have. Fix the timing here first.
- **How it feels to watch** It feels like a slideshow, but you can already tell if a moment drags or rushes.
- **Sketch** A strip of storyboard frames of different widths, each as long as its shot, over a rough sound wave and a ruler in seconds.
- **Mistakes** Polishing the final pictures first, then finding the timing is wrong. Holding every still for the same time, so the animatic tests nothing.
- **Also called** animated storyboard, timed storyboard, photomatic, rough cut of stills
- **Source** Wikipedia, Storyboard, section Animatics (stills from a storyboard, in time with rough sound, show how a scene will look and feel with motion and timing; editing at this stage saves work). Status: `sourced`; COA-72.

### Target runtime
<a id="runtime"></a>

![A bar from 0 to 30 s, filled by shot blocks of different widths, with a flag at 30.](assets/film-terms/runtime.svg)

- **Plain words** How long you want the whole film to last, in seconds.
- **On the picture** Nothing inside a frame. The tool adds up your shots and tells you if they run long or short.
- **Pick it when** Once, at the start, as your aim.
- **Not sure?** Whatever your brief asks. If it says nothing, 30 seconds: the length of a usual TV ad.
- **Feels like** 30 seconds is counting slowly from 1 to 30.
- **How it feels to watch** 30 seconds feels like a TV ad: just enough for one small story with a start and an end.
- **Sketch** A bar from 0 to 30 s, filled by shot blocks of different widths, with a flag at 30.
- **Mistakes** Typing the real total by hand; the tool adds it up for you. Planning shots with no target, so the film keeps growing.
- **Fills** `shot sheet: edit.target_runtime_s`
- **Also called** running time, runtime, length of the film, total length
- **Source** This repo's shot sheet fields (ADR-009). The 30 seconds: Thinkbox, TV ads explained (the standard TV ad is 30 seconds long). Status: `sourced`; COA-72.


## [G] Scale and staging

*Also called:* model scale, miniature, forced perspective, blocking. Research task: COA-72.

### Model scale (scene scale)
<a id="scene-scale"></a>

![A house next to a tiny model house beside a ruler, labeled 1:1 and 1:87.](assets/film-terms/scene-scale.svg)

- **Plain words** How big the world should look, written 1:N. 1:87 means everything looks 87 times smaller than real life.
- **On the picture** 1:1 looks life-size. 1:87 looks like a model railway on a table. Smaller worlds need more blur to sell it.
- **Pick it when** A toy-town or model film. Leave it out for a life-size story.
- **Not sure?** Leave it out, which means life size. For a model look, write 1:87, model-railway size.
- **How it feels to watch** A small scale feels cute and toy-like, as if you could reach in and pick the world up.
- **Sketch** A house next to a tiny model house beside a ruler, labeled 1:1 and 1:87.
- **Mistakes** Writing 87:1, which means 87 times bigger. A model scale with no blur, no high angle and no speed-up, so it just looks like a real place.
- **Fills** `shot sheet: edit.scale.scene_scale`, `shot sheet: scale.scene_scale`
- **Also called** model scale, scale, ho scale, n gauge, miniature scale
- **Source** Wikipedia, HO scale (1:87, from the NMRA and NEM standards) and N scale (1:160, or 1:148 for British models). The model look: Wikipedia, Miniature faking (blur, a high angle, and video run faster); Canon, tilt and shift on TS-E lenses. Status: `sourced`; COA-72.

### Figure height (how tall people are in the world)
<a id="figure-height"></a>

![A ruler in millimeters with two little people: 20 mm tall at 1:87 and 11 mm tall at 1:160.](assets/film-terms/figure-height.svg)

- **Plain words** How tall a person is in the world of the film: their real height divided by the model scale.
- **On the picture** It sets how big everything else must be beside them: a door, a step, a train.
- **Pick it when** A model-look film, when you put people next to trains, houses or a ruler.
- **Not sure?** A grown-up 175 cm tall is about 2 cm at 1:87, and about 1 cm at 1:160.
- **Feels like** At 1:87 a grown-up is about as tall as a penny is wide.
- **How it feels to watch** When people match the world around them, it feels real. One person too big or too small breaks the spell.
- **Sketch** A ruler in millimeters with two little people: 20 mm tall at 1:87 and 11 mm tall at 1:160.
- **Mistakes** Multiplying by the scale number instead of dividing by it. People of two scales in one shot, so one looks like a giant.
- **Also called** figure size, model figure, person height, how tall
- **Source** Arithmetic: real height divided by N (175 cm / 87 is 20 mm; 175 cm / 160 is 11 mm). The scales: Wikipedia, HO scale (1:87, 3.5 mm to the foot) and N scale (1:160). Status: `sourced`; COA-72.

### Forced perspective
<a id="forced-perspective"></a>

![Side view: a camera, a small house close to it and a big house far away, both filling the same view lines.](assets/film-terms/forced-perspective.svg)

- **Plain words** A trick of distance: a thing near the camera looks big, and a thing far away looks small, whatever its real size.
- **On the picture** A small model up close can look like a huge building far off. Two people side by side can look giant and tiny.
- **Pick it when** To make a giant, a tiny person or a huge place out of a small set.
- **Not sure?** Leave it out. If you use it, keep near and far parts both sharp and lit the same, or the trick shows.
- **How it feels to watch** When it works, viewers just believe it. When it fails, it feels cheap, like a cardboard set.
- **Sketch** Side view: a camera, a small house close to it and a big house far away, both filling the same view lines.
- **Mistakes** A blurry near model, which gives away that it is small and close. Light on the model that does not match the far scene.
- **Also called** forced perspective shot, foreground miniature, near and far trick
- **Source** Wikipedia, Forced perspective (scaled objects and their distance from the camera; actors placed several feet apart in The Lord of the Rings; both parts sharp and lit to match). Status: `sourced`; COA-72.

### Smallest subject size (pixels)
<a id="min-subject-size"></a>

![A frame 1080 pixels tall with a small figure and a bracket beside it labeled 216 px.](assets/film-terms/min-subject-size.svg)

- **Plain words** The smallest height, in pixels, that a talking character may have on screen, so the face can still be read.
- **On the picture** Nothing by itself. The tool warns when a speaker may be too small to know.
- **Pick it when** A film with wide shots where people talk, or a model look where people are tiny.
- **Not sure?** About one fifth of the frame height: 216 on a frame 1080 tall. Smaller, and viewers may not know who is who.
- **How it feels to watch** Big enough, and you know who is talking at a glance. Too small, and you hunt the screen for the speaker.
- **Sketch** A frame 1080 pixels tall with a small figure and a bracket beside it labeled 216 px.
- **Mistakes** A number taller than the frame itself. Setting it, then making a speaker a speck in an extreme wide shot.
- **Fills** `shot sheet: edit.scale.min_subject_px`, `shot sheet: scale.min_subject_px`
- **Also called** min subject px, minimum subject size, smallest face
- **Source** This repo's shot sheet fields (ADR-009). The one-fifth guide: TP-Link, DORI standards (from the camera standard IEC 62676-4: you can tell if a person is someone seen before at 125 pixels a meter, so a grown-up 175 cm tall needs about 219). Status: `sourced`; COA-72.

### Blocking (where people stand and move)
<a id="blocking"></a>

![Top view of a set: two people, A and B, with dashed arrows for their moves numbered in order, an X where each stops, and the camera.](assets/film-terms/blocking.svg)

- **Plain words** The plan of where each character stands and moves in a scene, and when, worked out before the shots.
- **On the picture** It decides who is near, who is far, who crosses the frame, and where the eye goes first.
- **Pick it when** Every scene with more than one character, or with someone who walks.
- **Not sure?** Draw the scene from above: a dot for each character, an arrow for each move, and the camera. Keep the main one clearest.
- **How it feels to watch** Good blocking feels natural: you look where you should without knowing why. Bad blocking feels busy.
- **Sketch** Top view of a set: two people, A and B, with dashed arrows for their moves numbered in order, an X where each stops, and the camera.
- **Mistakes** Moving everyone at once, so the eye does not know where to look. A character who ends a move in one place, then starts the next shot somewhere else.
- **Also called** staging, blocking the scene, marks, positions, stage directions
- **Source** Wikipedia, Blocking (stage) (the precise arrangement of actors, set in rehearsal for sight lines and lighting); Wikipedia, Twelve basic principles of animation (staging makes what matters most completely clear). Status: `sourced`; COA-72.


## [H] Light

*Also called:* lighting. Research task: COA-73.

### Kind of light (lighting regime)
<a id="lighting-regime"></a>

![Four small frames: a sun with a sharp shadow, a cloud with a soft shadow, a low sun with a long shadow, a lamp in a dark room.](assets/film-terms/lighting-regime.svg)

- **Plain words** The main kind of light in a scene, in one word, like hard daylight or lamps at night.
- **On the picture** It sets the shadows, the brightness and the mood of every shot in the scene.
- **Pick it when** Every scene in a film. Pick it before the colors.
- **Not sure?** day-soft outdoors by day; interior-practical for a room lit by its own lamps.
- **Choices** `day-hard`: bright sun with sharp, dark shadows; `day-soft`: daylight with soft shadows, like through a thin cloud; `overcast`: a gray sky and almost no shadows; `golden-hour`: low warm sun near sunrise or sunset, with long shadows; `blue-hour`: the cool blue light just after sunset or before sunrise; `night-moonlight`: dim, cool moonlight; `night-practical`: night, lit by lamps and screens in the shot; `interior-practical`: a room lit by its own lamps and windows; `mixed`: two kinds of light about as strong as each other, like a bright lamp by a window at dusk.
- **Sketch** Four small frames: a sun with a sharp shadow, a cloud with a soft shadow, a low sun with a long shadow, a lamp in a dark room.
- **Mistakes** Two shots of one scene in different light. Night light with daytime shadows.
- **Fills** `shot sheet: scene lighting.regime`
- **Also called** light, lighting, kind of light
- **Source** Golden and blue hour: Wikipedia, Golden hour (photography) and Blue hour. Day, overcast, moon and lamp light: LibreTexts Video Production Handbook (9.6 Lighting Design, 7.10 White Balance). The list of nine kinds is this repo's own (ADR-009). Status: `sourced`; COA-73.

### Key light
<a id="key-light"></a>

![Top view: a figure, a lamp on the left of the frame (frame left) with an arrow to the face, and a shadow falling to the right.](assets/film-terms/key-light.svg)

- **Plain words** The main light on the scene, the one that makes the strongest shadows.
- **On the picture** Its side and its color shape the faces and set the mood.
- **Pick it when** Every scene. Say where it comes from. In soft light, like blue hour or a gray sky, it comes from above.
- **Not sure?** From one side and a little above, about 45 degrees off the camera, like a window beside the character.
- **Your tokens** (names in your palette file) Name its color in the grade's key_light as a token, like warm-amber. Your palette file holds the real color.
- **Sketch** Top view: a figure, a lamp on the left of the frame (frame left) with an arrow to the face, and a shadow falling to the right.
- **Mistakes** Light from the left in one shot and from the right in the next. A key light from below by accident, which looks spooky.
- **Fills** `shot sheet: grades.*.key_light`, `shot sheet: scene lighting.key_direction`
- **Also called** main light, key
- **Source** LibreTexts Video Production Handbook, 9.6 Lighting Design (the key is the main light, typically 45 degrees from the camera). Status: `sourced`; COA-73.

### Fill light
<a id="fill-light"></a>

![Top view: a figure, a big lamp on the left labeled key, a smaller lamp on the right labeled fill, and the camera between them.](assets/film-terms/fill-light.svg)

- **Plain words** A softer, weaker light from the other side. It fills in the shadows the key light makes.
- **On the picture** Lots of fill makes faces flat and calm. Little fill leaves deep shadows and drama.
- **Pick it when** Most scenes with faces. Use less fill for a scary or sad scene, like a dark hall.
- **Not sure?** Half as bright as the key light, from the other side of the camera.
- **Your tokens** (names in your palette file) There is no fill field. Say it with contrast: lots of fill is contrast-soft, little fill is contrast-hard.
- **Sketch** Top view: a figure, a big lamp on the left labeled key, a smaller lamp on the right labeled fill, and the camera between them.
- **Mistakes** Fill as bright as the key, so the face looks flat. Fill from the same side as the key, so it fills nothing.
- **Also called** fill
- **Source** LibreTexts Video Production Handbook, 9.6 Lighting Design (fill controls the key's shadows from the other side, as bright or dimmer; half as bright is its example). Status: `sourced`; COA-73.

### Rim light (back light)
<a id="rim-light"></a>

![A dark figure seen from the front, a bright orange edge on its head and shoulders, and a lamp behind it.](assets/film-terms/rim-light.svg)

- **Plain words** A light behind the character that draws a thin bright edge around the head and shoulders.
- **On the picture** The character stands out from a dark background, as if outlined in light.
- **Pick it when** Night scenes and dark rooms, where a character in dark clothes would melt into the dark.
- **Not sure?** One rim light, behind and a little above, on the side away from the key light.
- **Sketch** A dark figure seen from the front, a bright orange edge on its head and shoulders, and a lamp behind it.
- **Mistakes** A rim so bright it glows like a halo. A rim with nothing in the world to explain it, like the moon or a lamp.
- **Also called** back light, backlight, hair light, rim
- **Source** LibreTexts Video Production Handbook, 9.6 Lighting Design (the back light, also called a hair light, sits behind and separates the subject from the background); Adorama (a practical can act as a rim light). Status: `sourced`; COA-73.

### Practical (a light you can see)
<a id="practical-light"></a>

![A dark room, a glowing lamp, and lines of light from the lamp onto a face.](assets/film-terms/practical-light.svg)

- **Plain words** A lamp, screen or candle you can see in the picture that also lights the scene.
- **On the picture** It makes the light feel real, because the viewer can see where it comes from.
- **Pick it when** Night and room scenes: a desk lamp, a phone glow, a fridge light.
- **Not sure?** One practical per scene, near the main character. Let the key light seem to come from it.
- **Your tokens** (names in your palette file) Name their color in practicals as a token, like lamp-tungsten (a warm lamp). List the lamps by prop id, each object's short name.
- **Sketch** A dark room, a glowing lamp, and lines of light from the lamp onto a face.
- **Mistakes** A lamp that is switched on but lights nothing. Listing a person as a practical; it must be a prop.
- **Fills** `shot sheet: grades.*.practicals`, `shot sheet: scene lighting.practicals`
- **Also called** practical, practicals, lamp in shot
- **Source** Adorama, What Are Practical Lights (visible on screen, dimmer than film lights, helped by lights made to match them); No Film School 2015 (a practical's source is in frame). Status: `sourced`; COA-73.

### Color temperature (warm or cool light)
<a id="color-temperature"></a>

![A bar from orange to blue, with marks at 2000 K sunrise, 3200 K lamp and 5600 K daylight.](assets/film-terms/color-temperature.svg)

- **Plain words** How orange or blue a light looks, counted in kelvin (K). Low numbers look warm orange; high numbers look cool blue.
- **On the picture** Warm light feels cozy, like a lamp. Cool light feels calm, cold or lonely, like a gray day.
- **Pick it when** When you pick a light's color token: a lamp is warm, the noon sun is near white.
- **Not sure?** Lamps about 3200 K, daylight about 5600 K, sunrise light about 2000 K.
- **Your tokens** (names in your palette file) The bible stores no kelvin numbers. Name the token by its warmth, like lamp-tungsten or daylight.
- **Sketch** A bar from orange to blue, with marks at 2000 K sunrise, 3200 K lamp and 5600 K daylight.
- **Mistakes** A warm lamp and cool daylight in one shot by accident. Thinking a bigger number means warmer. It means bluer.
- **Also called** colour temperature, kelvin, white balance, warm light, cool light
- **Source** LibreTexts Video Production Handbook, 7.10 White Balance (kelvin; daylight about 5600 K, indoor tungsten about 3200 K); Wikipedia, Golden hour (photography) (about 2000 K near sunrise or sunset, 5500 K at midday). Status: `sourced`; COA-73.

### Golden hour
<a id="golden-hour"></a>

![A low orange sun on the horizon, a small figure, and a long shadow stretching away from the sun.](assets/film-terms/golden-hour.svg)

- **Plain words** The short time just after sunrise or before sunset, when the low sun makes warm, soft light.
- **On the picture** Warm orange light, soft faces and long shadows. It can feel hopeful, sweet or a little sad.
- **Pick it when** An ending, a first meeting or a walk home, like the light at the end of a summer day.
- **Not sure?** golden-hour for a low sun in the evening or the morning.
- **Your tokens** (names in your palette file) Key light: a warm token like golden-sun. The light is soft, so a soft contrast token fits.
- **Sketch** A low orange sun on the horizon, a small figure, and a long shadow stretching away from the sun.
- **Mistakes** Golden light in a scene set at noon. Short shadows. A low sun always makes long ones.
- **Fills** it is one choice of a field: write `golden-hour`.
- **Also called** magic hour, sunset light, sunrise light
- **Source** Wikipedia, Golden hour (photography) (redder, softer light shortly after sunrise or before sunset; longer shadows; no single sun-angle definition). Status: `sourced`; COA-73.

### Blue hour
<a id="blue-hour"></a>

![A dark blue sky with the sun just under the horizon line, a house with one warm lit window, and no shadows.](assets/film-terms/blue-hour.svg)

- **Plain words** The short time after sunset or before sunrise, when the sun is below the edge of the world and the sky glows blue.
- **On the picture** Soft, cool light from the whole sky, with no sharp shadows. Lamps and windows look extra warm against it.
- **Pick it when** A quiet or lonely moment, or the start of a night out, when the streetlights come on.
- **Not sure?** blue-hour, even with a phone or a lit window in the shot. List those as practicals.
- **Your tokens** (names in your palette file) Key light from the sky: a cool token like dusk-blue. Lamps, windows and screens get their own tokens.
- **Sketch** A dark blue sky with the sun just under the horizon line, a house with one warm lit window, and no shadows.
- **Mistakes** Sharp shadows. The sun is down, so there are none. Calling it night. There is still light in the sky.
- **Fills** it is one choice of a field: write `blue-hour`.
- **Also called** twilight, dusk light
- **Source** Wikipedia, Blue hour (the sun several degrees below the horizon; about 20 to 30 minutes at mid-latitudes); Wikipedia, Golden hour (photography) (no sharp shadows). Status: `sourced`; COA-73.

### Day for night
<a id="day-for-night"></a>

![Two frames of one hillside: by day with a sun, an arrow, then the same hill and tree in dark blue with a moon.](assets/film-terms/day-for-night.svg)

- **Plain words** Making a night scene out of daytime pictures, by making them darker and bluer afterwards.
- **On the picture** The scene reads as night, but faces stay easy to see. Pushed too far, it looks fake.
- **Pick it when** A night scene where the image tool keeps making faces too dark or muddy to read.
- **Not sure?** Ask for soft day light with no sky in the shot. Then use a dark, cool night grade.
- **Your tokens** (names in your palette file) Write it as a grade: a cool lift token like shadow-cool, mid-dark for gamma and sat-low.
- **Sketch** Two frames of one hillside: by day with a sun, an arrow, then the same hill and tree in dark blue with a moon.
- **Mistakes** A bright sky in the shot, which gives the trick away. Hard sun shadows that no moon could make.
- **Also called** day-for-night, american night, fake night
- **Source** Wikipedia, Day for night (filmed in daylight, then darker with a blue tint, typically about two stops; the daytime sky must be darkened). Status: `sourced`; COA-73.


## [I] Color

*Also called:* grade, color script. Research task: COA-73.

### Color script
<a id="color-script"></a>

![A strip of five small frames in story order: warm at the start, dark blue in the middle, warm again at the end.](assets/film-terms/color-script.svg)

- **Plain words** The plan of the whole film in color: one look per part of the film, in story order.
- **On the picture** You see the mood change across the film at a glance, and each scene keeps to its plan.
- **Pick it when** Before you pick colors for any one scene. Like a mood map of the story.
- **Not sure?** Three to five looks for a short film. Name each one, like school-morning or late-night-kitchen.
- **Your tokens** (names in your palette file) Each look is one grade under grades. Every value in it is a token name, never a color code.
- **Sketch** A strip of five small frames in story order: warm at the start, dark blue in the middle, warm again at the end.
- **Mistakes** Picking each scene's colors alone, so the film has no shape. Twenty looks for a one-minute film.
- **Fills** `shot sheet: grades`
- **Also called** colour script, color plan, grades
- **Source** Ralph Eggleston on the color script (AWN 2015); The Art of Pixar (color scripts); Hyperallergic 2021 (a common animation practice, not a Pixar invention). Status: `sourced`; COA-73.

### Grade (one look of the color script)
<a id="grade"></a>

![One frame tagged late-night-kitchen, with its token names listed beside it: key light warm-amber, saturation sat-low, contrast contrast-soft.](assets/film-terms/grade.svg)

- **Plain words** One named color look, like late-night-kitchen, that a scene uses for its light and colors.
- **On the picture** Every shot in the scene shares the same colors, light and mood.
- **Pick it when** Each part of the film that feels different: a happy morning, a sad night.
- **Not sure?** One grade per scene. Name it after the place and time, like school-morning.
- **Your tokens** (names in your palette file) Each field of a grade holds one token name: key_light, practicals, saturation, contrast, lift, gamma, gain. Your palette file holds the real values.
- **Sketch** One frame tagged late-night-kitchen, with its token names listed beside it: key light warm-amber, saturation sat-low, contrast contrast-soft.
- **Mistakes** A new grade for every shot. Typing color codes like #ffaa00; write palette names instead.
- **Fills** `shot sheet: scene grade`
- **Also called** color grade, colour grade, grading, look
- **Source** The grade fields are the usual grading controls: Blackmagic DaVinci Resolve (lift, gamma, gain, contrast, saturation); Foundry Nuke Grade and ColorCorrect. Winder and Dowlatabadi 2019 (color keys). Status: `sourced`; COA-73.

### Design-token name
<a id="design-token"></a>

![A paint chip labeled warm-amber, with arrows from it to three frames.](assets/film-terms/design-token.svg)

- **Plain words** A short name for a color in your palette, like warm-amber, used instead of a color code.
- **On the picture** Change the color once in the palette, and every shot that uses the name follows.
- **Pick it when** Every color value in a grade.
- **Not sure?** Lower-case words joined by dashes: warm-amber, sat-low, contrast-soft.
- **Your tokens** (names in your palette file) This is the token itself. A palette file, such as palette.tokens.json, gives each name its real color or number.
- **Sketch** A paint chip labeled warm-amber, with arrows from it to three frames.
- **Mistakes** A color code like #ffaa00 (a hex code). Spaces or capitals in the name, like Warm Amber.
- **Also called** token, palette name, color name, swatch name
- **Source** Design Tokens Format Module 2025.10 (a token is a name with a value; names may not hold { } or a dot); this repo's rule, ADR-009 (no hex in the bible). Status: `sourced`; COA-73.

### Saturation
<a id="saturation"></a>

![Three swatches of the same color: grayish, normal and very bright.](assets/film-terms/saturation.svg)

- **Plain words** How strong and pure the colors are, from gray to bright.
- **On the picture** Low feels tired, sad or old. High feels happy, loud or like a cartoon.
- **Pick it when** Drop it for sad or quiet scenes. Raise it for joyful ones.
- **Not sure?** Your palette's normal name, such as sat-normal.
- **Your tokens** (names in your palette file) Keep three tokens in your palette, like sat-low, sat-normal and sat-high. The grade names one; the palette sets how much.
- **Sketch** Three swatches of the same color: grayish, normal and very bright.
- **Mistakes** Very high saturation everywhere, so nothing stands out. A sad scene in loud, bright colors by accident.
- **Fills** `shot sheet: grades.*.saturation`
- **Also called** color strength, vividness
- **Source** Foundry Nuke, Saturation node (saturation is color intensity; 0 gives a gray picture, 1 is no change); Blackmagic DaVinci Resolve color page. Status: `sourced`; COA-73.

### Contrast
<a id="contrast"></a>

![Two frames of one face: one in soft grays, one in stark black and white.](assets/film-terms/contrast.svg)

- **Plain words** How big the gap is between the darkest and the brightest parts of the picture.
- **On the picture** Hard contrast feels tense and dramatic. Soft contrast feels gentle and calm.
- **Pick it when** Hard for danger or a mystery. Soft for dreams and quiet moments.
- **Not sure?** Your palette's normal name, such as contrast-normal.
- **Your tokens** (names in your palette file) Keep tokens like contrast-soft, contrast-normal and contrast-hard. A scene with lots of fill light goes with a softer one.
- **Sketch** Two frames of one face: one in soft grays, one in stark black and white.
- **Mistakes** Hard contrast that hides faces in black. Contrast so soft the picture looks foggy.
- **Fills** `shot sheet: grades.*.contrast`
- **Source** Foundry Nuke, ColorCorrect node (contrast over the whole picture, the shadows, mid-tones or highlights); LibreTexts 9.6 Lighting Design (a dimmer fill makes contrast and shape). Status: `sourced`; COA-73.

### Lift (shadows)
<a id="lift"></a>

![A gray strip from black to white, with the dark end circled and labeled lift.](assets/film-terms/lift.svg)

- **Plain words** The color and brightness of the darkest parts of the picture, the shadows.
- **On the picture** Raised shadows look soft and faded. Deep shadows look hard. A tint makes shadows cool or warm.
- **Pick it when** When the shadows should carry a mood, like cool blue night shadows.
- **Not sure?** Leave it out, or use your palette's neutral name, such as shadow-neutral.
- **Your tokens** (names in your palette file) Name the shadows' mood, like shadow-cool or shadow-warm. The palette holds the real tint; the bible never does.
- **Sketch** A gray strip from black to white, with the dark end circled and labeled lift.
- **Mistakes** Raising the shadows so far that night looks like fog. Tinting shadows and highlights the same way, which looks like a filter.
- **Fills** `shot sheet: grades.*.lift`
- **Also called** shadows, blacks
- **Source** Foundry Nuke, Grade node (lift sets the color the darkest parts turn); Blackmagic DaVinci Resolve (lift, also called shadows). Status: `sourced`; COA-73.

### Gamma (mid-tones)
<a id="gamma"></a>

![A gray strip from black to white, with the middle circled and labeled gamma.](assets/film-terms/gamma.svg)

- **Plain words** The color and brightness of the middle tones, like skin and walls.
- **On the picture** Raise it and the picture looks lighter; lower it and it looks heavier. A tint changes skin tone.
- **Pick it when** When the whole scene should feel brighter or darker without changing the blacks and whites.
- **Not sure?** Leave it out, or use your palette's neutral name, such as mid-neutral.
- **Your tokens** (names in your palette file) Name the mid-tones' mood, like mid-neutral, mid-bright or mid-dark. Keep skin close to neutral.
- **Sketch** A gray strip from black to white, with the middle circled and labeled gamma.
- **Mistakes** Tinting the mid-tones so skin turns green. Using gamma to fix one dark corner.
- **Fills** `shot sheet: grades.*.gamma`
- **Also called** mid-tones, midtones, mids
- **Source** Foundry Nuke, Grade node (gamma lightens or darkens the mid-tones); Blackmagic DaVinci Resolve (gamma, also called mid-tones). Status: `sourced`; COA-73.

### Gain (highlights)
<a id="gain"></a>

![A gray strip from black to white, with the bright end circled and labeled gain.](assets/film-terms/gain.svg)

- **Plain words** The color and brightness of the brightest parts of the picture, the highlights.
- **On the picture** Warm highlights glow like sunlight. Cool highlights feel like moonlight or a screen.
- **Pick it when** When the light itself should carry the mood.
- **Not sure?** Leave it out, or use your palette's neutral name, such as highlight-neutral.
- **Your tokens** (names in your palette file) Name the highlights' mood, like highlight-warm for lamp light or highlight-cool for moonlight.
- **Sketch** A gray strip from black to white, with the bright end circled and labeled gain.
- **Mistakes** Pushing highlights until they turn flat white. Warm highlights at night with no warm lamp to explain them.
- **Fills** `shot sheet: grades.*.gain`
- **Also called** highlights, whites
- **Source** Foundry Nuke, Grade node (gain sets the color the brightest parts turn); Blackmagic DaVinci Resolve (gain, also called highlights). Status: `sourced`; COA-73.

### LUT (look-up table)
<a id="lut"></a>

![A row of plain swatches, an arrow through a box labeled LUT, and a row of tinted swatches.](assets/film-terms/lut.svg)

- **Plain words** A small file that turns every color into another color, to give the picture a ready-made look.
- **On the picture** Put on at the end, it changes all colors at once, like a photo filter.
- **Pick it when** When an editor or color tool has a look file you must match.
- **Not sure?** Leave it out. Your grade names already set the look.
- **Your tokens** (names in your palette file) A LUT is a file, not a token. Write its file name in lut, and keep the token names so the look stays readable.
- **Sketch** A row of plain swatches, an arrow through a box labeled LUT, and a row of tinted swatches.
- **Mistakes** Stacking two LUTs, which doubles the look. Treating a LUT as the whole grade and skipping the grade names.
- **Fills** `shot sheet: grades.*.lut`
- **Also called** look up table, look-up table, lut file, filter
- **Source** Foundry Nuke, Vectorfield node (applies lookup tables, ready-made files such as .cube); Wikipedia, 3D lookup table (used for grading and to map one color space to another). Status: `sourced`; COA-73.

### Color space
<a id="color-space"></a>

![A big curved shape holding all colors, a smaller triangle inside it labeled sRGB, and a token chip pointing into the triangle.](assets/film-terms/color-space.svg)

- **Plain words** The set of colors a screen or a file can show, with a name such as sRGB or Rec. 709.
- **On the picture** The same color numbers look different in two color spaces. Matched, you see the colors you planned.
- **Pick it when** Once, when you set up the palette and the finished file. Web pages use sRGB.
- **Not sure?** sRGB for the palette. Rec. 709 for an HD video file.
- **Your tokens** (names in your palette file) In a .tokens.json file each color says its colorSpace, like srgb. The bible only names the token.
- **Sketch** A big curved shape holding all colors, a smaller triangle inside it labeled sRGB, and a token chip pointing into the triangle.
- **Mistakes** Copying color numbers from one color space to another unchanged. A wide color space for a web video most screens cannot show.
- **Also called** colour space, srgb, rec 709, rec. 709, bt.709, display p3, gamut
- **Source** W3C CSS Color 4 (sRGB is the default; Display P3 and BT.2020 are named spaces); ITU-R BT.709 (the HDTV standard); Design Tokens Color Module 2025.10 (each color names its colorSpace); Wikipedia, 3D lookup table. Status: `sourced`; COA-73.


## [J] Words on screen

*Also called:* overlays, captions, timed text. Research task: COA-73.

### Reading speed (words a second)
<a id="reading-speed"></a>

![A bubble with six word blocks, a stopwatch at 2 s, and the sum: 6 words at 3 a second is 2 s.](assets/film-terms/reading-speed.svg)

- **Plain words** How many words a second a viewer can read. The tool uses it to keep words on screen long enough.
- **On the picture** Nothing inside a frame. It sets the shortest time a caption or bubble may stay up.
- **Pick it when** Any film with words on screen. Go slower for young viewers.
- **Not sure?** 3 for grown-ups. About 2.5 for a film for kids. About 2 for young children.
- **Feels like** At 3 words a second, a 6-word bubble needs 2 seconds.
- **Sketch** A bubble with six word blocks, a stopwatch at 2 s, and the sum: 6 words at 3 a second is 2 s.
- **Mistakes** Setting it high so the words fit, which makes them flash by. Forgetting that names and sound words count too.
- **Fills** `shot sheet: edit.reading_wps`
- **Also called** reading rate, words per second, wps, caption speed
- **Source** BBC Subtitle Guidelines (160 to 180 words a minute, 2.67 to 3 a second); Netflix English (USA) Timed Text Style Guide (17 characters a second for children's programs against 20 for adults, so about 2.5 words); DCMP Captioning Key (130 a minute for lower levels, about 2.17 a second). Status: `sourced`; COA-73.

### Characters a second (CPS)
<a id="characters-per-second"></a>

![A caption made of 34 small boxes, one per character, a stopwatch at 2 s, and the sum: 34 at 17 a second is 2 s.](assets/film-terms/characters-per-second.svg)

- **Plain words** Reading speed counted in letters, spaces and marks each second, instead of in words.
- **On the picture** Nothing in the frame. A caption with more characters than this allows is up too short to read.
- **Pick it when** When a caption guide or a video site gives its limit in CPS, not in words a second.
- **Not sure?** 17 for children's films, 20 for grown-ups. This tool counts words instead: 2 or 3 a second.
- **Feels like** At 17 a second, a caption of 34 characters needs 2 seconds.
- **Sketch** A caption made of 34 small boxes, one per character, a stopwatch at 2 s, and the sum: 34 at 17 a second is 2 s.
- **Mistakes** Counting words when the guide means characters. Using the grown-up limit for a children's film.
- **Also called** cps, characters per second
- **Source** Netflix English (USA) Timed Text Style Guide (up to 20 characters a second for adults, 17 for children; 42 characters a line). Status: `sourced`; COA-73.

### Overlay (words on screen)
<a id="overlay"></a>

![A picture frame, and a clear sheet above it holding a speech bubble, with an arrow showing it lies on top.](assets/film-terms/overlay.svg)

- **Plain words** Words shown over the moving picture, like a speech bubble or a caption, kept apart from the picture itself.
- **On the picture** The words float on top. The picture under them has no text in it.
- **Pick it when** Any time a viewer must read something: a line someone says, a place name, a title.
- **Not sure?** Keep each one short. When two show at once, the first to read sits on the left or on top.
- **Sketch** A picture frame, and a clear sheet above it holding a speech bubble, with an arrow showing it lies on top.
- **Mistakes** Asking the picture tool to draw the words into the frame. Two bubbles in the wrong order: the first line goes on the left or on top.
- **Fills** `shot sheet: overlays`
- **Also called** text track, caption track, on-screen text, words on screen, overlays
- **Source** Netflix Timed Text Style Guide; BBC Subtitle Guidelines; Wikipedia, Speech balloon (read left to right in English, stacks from the top down); this repo's ADR-009 (no words in the picture). Status: `sourced`; COA-73.

### Kind of words (overlay type)
<a id="overlay-type"></a>

![Five small frames: a speech bubble, a thought cloud, a caption box at the bottom, a name bar low on the left, a big title in the middle.](assets/film-terms/overlay-type.svg)

- **Plain words** What kind of words these are: speech, a thought, a caption, a name label or a title.
- **On the picture** Each kind has its own shape and its own place on screen.
- **Pick it when** Every overlay.
- **Not sure?** caption for words with no speaker; bubble when a character talks.
- **Choices** `bubble`: a speech bubble, with a tail to the speaker's mouth; `thought`: a cloud-shaped thought bubble from a character's head; `caption`: a line of text in a box, often at the bottom, with no speaker; `lower-third`: a name or place label in the lower third of the screen; `title`: a big title card, such as the film's name.
- **Sketch** Five small frames: a speech bubble, a thought cloud, a caption box at the bottom, a name bar low on the left, a big title in the middle.
- **Mistakes** A bubble with no speaker. A caption with a speaker; a speaker's words go in a bubble.
- **Fills** `shot sheet: overlays[].type`
- **Also called** type, bubble, caption, lower third, title card, thought bubble
- **Source** This repo's film rules (scripts/film-shot-list.mjs, rule 7). Status: `repo-rule`; COA-73.

### Speech balloon (bubble)
<a id="speech-balloon"></a>

![A figure, and a rounded balloon above and to the left of it, with a pointed tail aimed at the mouth.](assets/film-terms/speech-balloon.svg)

- **Plain words** A rounded shape that holds the words a character says out loud, with a tail that points at them.
- **On the picture** The viewer reads the line and knows at once who said it, even with no sound.
- **Pick it when** A character talks and the film has no voices, or you want the words seen, like in a comic.
- **Not sure?** bubble, with the speaker's token, a short line, and the tail toward the speaker's mouth.
- **Sketch** A figure, and a rounded balloon above and to the left of it, with a pointed tail aimed at the mouth.
- **Mistakes** Too many words to read in the time it is up. Balloons out of reading order, the right one before the left.
- **Fills** it is one choice of a field: write `bubble`.
- **Also called** speech bubble, word balloon, balloon
- **Source** Blambot, Comic Book Grammar and Tradition (the tail points to the mouth); Wikipedia, Speech balloon (read left to right in English); BBC Subtitle Guidelines (reading speed). Status: `sourced`; COA-73.

### Balloon tail
<a id="balloon-tail"></a>

![A balloon, a head, and a tail that stops just past halfway, with a dotted line showing it aims at the mouth.](assets/film-terms/balloon-tail.svg)

- **Plain words** The pointed part of a speech balloon that aims at the character who is talking.
- **On the picture** It shows who said the words, even with two characters in the shot.
- **Pick it when** Every balloon whose speaker is in the shot. A voice from out of the shot gets no tail.
- **Not sure?** Aim it at the mouth, and stop it a little more than halfway there.
- **Sketch** A balloon, a head, and a tail that stops just past halfway, with a dotted line showing it aims at the mouth.
- **Mistakes** A tail that points at the wrong character. Thought bubbles aimed at the mouth. They go toward the head.
- **Also called** tail, pointer
- **Source** Blambot, Comic Book Grammar and Tradition (point to the mouth; end at about 50 to 60 percent of the way; thought tails go to the head); Wikipedia, Speech balloon (no tail for an unseen speaker). Status: `sourced`; COA-73.

### Caption
<a id="caption"></a>

![A frame with a short two-line text box at the bottom center, and a small sound icon with a line through it.](assets/film-terms/caption.svg)

- **Plain words** Words on screen with no balloon: what is said or heard, or a narrator's line, often at the bottom.
- **On the picture** Viewers who cannot hear, or who have the sound off, still follow the story.
- **Pick it when** Narration, a sound like a door bang, a time or a place, or a voice from out of the shot.
- **Not sure?** caption, at the bottom center, one or two short lines.
- **Sketch** A frame with a short two-line text box at the bottom center, and a small sound icon with a line through it.
- **Mistakes** Three lines or more at once. Keep it to two. Leaving out a sound that matters, like a phone buzzing.
- **Fills** it is one choice of a field: write `caption`.
- **Also called** subtitles, closed captions, open captions, narration box
- **Source** W3C WAI, Captions/Subtitles (captions hold the speech and the sounds needed to follow; closed or open); Netflix General Requirements (top or bottom, centered, two lines at most). Status: `sourced`; COA-73.

### Caption file (SRT / WebVTT)
<a id="caption-file"></a>

![A text file with WEBVTT on top, then one block: 00:00:01.000 --> 00:00:03.000 and a line of words under it.](assets/film-terms/caption-file.svg)

- **Plain words** A plain text file that lists each caption with its start and end time, so a video player can show it.
- **On the picture** Viewers can turn the words on or off, and the words stay sharp on any screen.
- **Pick it when** When the film goes on a web page or a video site that reads caption files.
- **Not sure?** WebVTT (.vtt) for the web. It starts with the word WEBVTT, then one block per caption.
- **Sketch** A text file with WEBVTT on top, then one block: 00:00:01.000 --> 00:00:03.000 and a line of words under it.
- **Mistakes** A comma in a WebVTT time. WebVTT uses a dot; SRT uses a comma. No blank line between two captions.
- **Also called** srt, webvtt, vtt, subtitle file, timed text file
- **Source** W3C WebVTT (a file starts with WEBVTT; for the HTML track element); Library of Congress, SubRip (SRT) (a number, start --> end with a comma, the words, a blank line). Status: `sourced`; COA-73.

### Speaker
<a id="speaker"></a>

![A figure with a bubble whose tail points at its mouth, and a tag on the figure that reads {{id}}: the name, written as a token.](assets/film-terms/speaker.svg)

- **Plain words** The character who says the words, written as a name token like {{sam-hayes}}.
- **On the picture** The bubble points at them, and the tool checks they are in this story.
- **Pick it when** Every bubble or thought. Leave it out for a caption.
- **Not sure?** The token of the character whose mouth moves.
- **Sketch** A figure with a bubble whose tail points at its mouth, and a tag on the figure that reads {{id}}: the name, written as a token.
- **Mistakes** Typing a name instead of a token. A speaker who is not in the shot.
- **Fills** `shot sheet: overlays[].speaker`
- **Also called** who talks, who says it
- **Source** This repo's rule: names are tokens (AGENTS.md). Status: `repo-rule`; COA-73.

### Where the words sit (anchor)
<a id="overlay-anchor"></a>

![A frame split into a three by three grid, with labels for top-center, above-left of a figure, and lower-third.](assets/film-terms/overlay-anchor.svg)

- **Plain words** Where a bubble or caption sits on the screen: next to a character, or at a place in the frame.
- **On the picture** It keeps the words near the one who says them, and off mouths, faces and signs.
- **Pick it when** Every overlay.
- **Not sure?** above-left of the speaker for a bubble; lower-third for a caption. Keep both 5 percent in from each edge (title-safe).
- **Sketch** A frame split into a three by three grid, with labels for top-center, above-left of a figure, and lower-third.
- **Mistakes** A bubble over the speaker's face. A caption in the middle of the action.
- **Fills** `shot sheet: overlays[].anchor`, `shot sheet: overlays[].anchor.who`, `shot sheet: overlays[].anchor.offset`
- **Also called** anchor, offset, placement, position of the bubble
- **Source** BBC Subtitle Guidelines (never cover a speaker's mouth or on-screen text); Netflix General Requirements (top or bottom, centered, clear of on-screen text); EBU R 95 (safe areas). Status: `sourced`; COA-73.

### Title-safe area
<a id="title-safe"></a>

![A frame with two dashed boxes inside it: the outer one 3.5 percent in, labeled action, the inner one 5 percent in, labeled words.](assets/film-terms/title-safe.svg)

- **Plain words** An inner box, a little smaller than the frame, that keeps words away from the edges.
- **On the picture** Words stay whole on every screen, even one that cuts off the edges.
- **Pick it when** Every caption, bubble, name label and title.
- **Not sure?** Keep words 5 percent in from every edge. Keep the action 3.5 percent in.
- **Sketch** A frame with two dashed boxes inside it: the outer one 3.5 percent in, labeled action, the inner one 5 percent in, labeled words.
- **Mistakes** A caption that touches the bottom edge. A name label in a corner, cut off on some screens.
- **Also called** title safe, graphics safe, safe area, action safe, safe margins
- **Source** EBU R 95, Safe areas for 16:9 television production (action-safe 3.5 percent and graphics-safe 5 percent in from each edge). Status: `sourced`; COA-73.

### When the words show (in and out)
<a id="overlay-time"></a>

![A shot bar from 0 to 5 s, with a caption block on top from 0.5 to 3.5 s.](assets/film-terms/overlay-time.svg)

- **Plain words** When a bubble or caption shows up and when it leaves, in seconds from the start of the shot.
- **On the picture** Words appear and vanish with the action, and stay long enough to read.
- **Pick it when** Every overlay.
- **Not sure?** In when the speaker starts talking, or at 0.5 s. Out no sooner than the reading time; the guided tool works it out.
- **Feels like** At 3 words a second, 6 words need 2 seconds up.
- **Sketch** A shot bar from 0 to 5 s, with a caption block on top from 0.5 to 3.5 s.
- **Mistakes** Taking the words away before the reader can finish. Leaving them up after the shot has ended.
- **Fills** `shot sheet: overlays[].in_s`, `shot sheet: overlays[].out_s`
- **Also called** in time, out time, in and out, on screen time
- **Source** BBC Subtitle Guidelines (5.1: words appear when the speech starts); Netflix Timed Text Style Guide (at least five sixths of a second, at most 7 seconds); DCMP Captioning Key (at least 1 second and 10 frames, at most 6 seconds). Status: `sourced`; COA-73.

### Words pointer (text_ref)
<a id="text-ref"></a>

![A shot card with an arrow labeled #s01-caption-1 pointing at one line in a copy file.](assets/film-terms/text-ref.svg)

- **Plain words** A pointer to where the words live in the copy file, written file#line-id. The words are never typed here.
- **On the picture** Fix a typo once in the copy file, and every shot that points at it changes.
- **Pick it when** Every overlay.
- **Not sure?** copy/film.json, a # sign, and a short line id, like copy/film.json#s01-caption-1.
- **Sketch** A shot card with an arrow labeled #s01-caption-1 pointing at one line in a copy file.
- **Mistakes** Typing the words into the shot sheet. A line id that is not in the copy file.
- **Fills** `shot sheet: overlays[].text_ref`
- **Also called** text ref, text, words, copy reference, line id, copy file
- **Source** This repo's rules: one place per fact (AGENTS.md, Ethos 15) and ADR-009. Status: `repo-rule`; COA-73.


## [K] Delivery

*Also called:* resolution, aspect, codec. Research task: COA-73.

### Resolution
<a id="resolution"></a>

![Two rectangles to scale: 1920 by 1080 lying down, and 1080 by 1920 standing up, each labeled.](assets/film-terms/resolution.svg)

- **Plain words** How many pixels wide and tall the finished film is, written width x height, like 1920x1080.
- **On the picture** More pixels hold more detail. The tool measures how big a subject is against it.
- **Pick it when** Once for the film, from where it will be shown.
- **Not sure?** 1920x1080 (full HD) for a wide film; 1080x1920 for a phone video.
- **Sketch** Two rectangles to scale: 1920 by 1080 lying down, and 1080 by 1920 standing up, each labeled.
- **Mistakes** Writing 1080p; write 1920x1080. Width and height swapped for a phone video.
- **Fills** `shot sheet: edit.resolution`, `registry render surface: resolution`
- **Also called** size in pixels, 1080p, 4k, hd, pixels
- **Source** YouTube Help, Video resolution and aspect ratios (2160p 3840x2160, 1080p 1920x1080, 720p 1280x720 for 16:9); ITU-R BT.709 (the HDTV standard). Status: `sourced`; COA-73.

### Aspect ratio
<a id="aspect-ratio"></a>

![Three outlines to scale: 16:9, 9:16 and 2.39:1, each labeled.](assets/film-terms/aspect-ratio.svg)

- **Plain words** The shape of the frame, written width:height, like 16:9 for a TV screen.
- **On the picture** Wide shapes suit places and groups. Tall shapes suit phones and one person.
- **Pick it when** Once for the film, before the first shot.
- **Not sure?** 16:9 for a screen; 9:16 for a phone.
- **Sketch** Three outlines to scale: 16:9, 9:16 and 2.39:1, each labeled.
- **Mistakes** A shape that does not match the resolution, like 16:9 with 1080x1920. Changing the shape halfway through the film.
- **Fills** `shot sheet: edit.aspect`
- **Also called** aspect, shape of the frame, widescreen
- **Source** YouTube Help, Recommended upload encoding settings (16:9 is standard; vertical and square fit too); YouTube Help, Shorts (vertical); Wikipedia, Aspect ratio (2.39:1 and 1.85:1 in cinema). Status: `sourced`; COA-73.

### Still or video (medium)
<a id="medium"></a>

![A single frame labeled still, next to a strip of frames with a play arrow labeled video.](assets/film-terms/medium.svg)

- **Plain words** Whether a picture type is one still picture or a moving video shot.
- **On the picture** A video surface adds its frame rate and shape to the prompt.
- **Pick it when** Set video on the surface your film shots use.
- **Not sure?** still, unless the shots move.
- **Choices** `still`: one picture; `video`: a moving shot sent to an image-to-video tool.
- **Sketch** A single frame labeled still, next to a strip of frames with a play arrow labeled video.
- **Mistakes** A film shot on a still surface, so its frame rate is never sent. Words drawn into a video frame; use overlays.
- **Fills** `registry render surface: medium`
- **Also called** still, video, moving
- **Source** This repo's ADR-009 (render surfaces for film). Status: `repo-rule`; COA-73.

### Codec (video file format)
<a id="codec"></a>

![Two boxes: a small one labeled H.264, web, and a big one labeled ProRes, editing.](assets/film-terms/codec.svg)

- **Plain words** The way the video file is packed, such as H.264 for the web or ProRes for editing.
- **On the picture** Nothing you can see if it is chosen well. It sets the file size and which tools can open it.
- **Pick it when** Once, from where the film will play.
- **Not sure?** H.264, inside an MP4 file, for the web.
- **Sketch** Two boxes: a small one labeled H.264, web, and a big one labeled ProRes, editing.
- **Mistakes** Sending a huge editing file to the web. A format the editing tool cannot open.
- **Fills** `registry render surface: codec`
- **Also called** file format, video format, h.264, h264, prores
- **Source** MDN, Web video codec guide (a codec packs the video; H.264 is widely used); YouTube Help, Recommended upload encoding settings (H.264); Apple, About Apple ProRes (an editing codec, about 147 Mbps at 1080p). Status: `sourced`; COA-73.

### Container (file type)
<a id="container"></a>

![A box labeled .mp4 holding three smaller boxes: video in H.264, sound, and details.](assets/film-terms/container.svg)

- **Plain words** The file that holds the video, the sound and their details together, named by its ending, like .mp4.
- **On the picture** Nothing you see. It decides which players and sites can open the file.
- **Pick it when** Once, at the end, from where the film will play. The codec goes inside it.
- **Not sure?** MP4, with H.264 video inside. Most sites, phones and players open it.
- **Sketch** A box labeled .mp4 holding three smaller boxes: video in H.264, sound, and details.
- **Mistakes** Mixing up the two: .mp4 is the box, H.264 is what is inside. Renaming the file's ending to change its type. That changes nothing inside.
- **Also called** file type, wrapper, mp4, mov, webm
- **Source** MDN, Media container formats (a container holds media streams and their details; MP4 is broadly supported); YouTube Help, Recommended upload encoding settings (MP4). Status: `sourced`; COA-73.

### Poster frame (thumbnail)
<a id="poster-frame"></a>

![A video player with a play button over one still frame of a face, and a strip of frames below with one circled.](assets/film-terms/poster-frame.svg)

- **Plain words** The one still picture shown before the film plays, like a book cover for the video.
- **On the picture** It is the first thing people see. A clear face or moment makes them press play.
- **Pick it when** Every film you put on a page or a site. Pick it once the cut is done.
- **Not sure?** A frame from a key shot that shows the main character's face, with no words drawn in.
- **Sketch** A video player with a play button over one still frame of a face, and a strip of frames below with one circled.
- **Mistakes** Leaving it unset, so the player shows the first frame, even a black one. A frame that gives away the ending.
- **Also called** poster, poster image, thumbnail, cover frame
- **Source** WHATWG HTML, the video poster attribute (an image shown while no video is ready); MDN, the video element (unset, the first frame is shown). Status: `sourced`; COA-73.

## Sources

Each key is an entry in `research/SOURCES.json`, checked by `scripts/research/verify.mjs`.

| Key | What it is |
|---|---|
| `adorama-practical-lights` | What Are Practical Lights in Videography and How Do You Use Them? |
| `amidi-2011-art-of-pixar-colorscripts` | The Art of Pixar \| Chronicle Books |
| `apple-prores-about` | About Apple ProRes - Apple Support |
| `autodesk-flame-2017-wiretap-edl` | Clip Node Metadata (EDL) |
| `bbc-subtitle-guidelines` | BBC Subtitle Guidelines |
| `blackmagic-davinci-resolve-color` | DaVinci Resolve – Color \| Blackmagic Design |
| `blambot-comic-book-grammar` | Comic Book Grammar & Tradition &ndash; Blambot Comic Fonts & Lettering |
| `blender-manual-cameras` | Cameras - Blender 5.2 LTS Manual |
| `brown-cinematography-theory-practice-2016` | Cinematography Theory and Practice |
| `canon-ts-e-tilt-and-shift` | Support |
| `cml-miniature-formula` | Miniature Formula |
| `cmx-1988-edl-diskette-907567` | https://xmil.biz/EDL-X/CMX3600.pdf |
| `cutting-2011-quicker-faster-darker` | Quicker, Faster, Darker: Changes in Hollywood Film over 75 Years |
| `dcmp-captioning-key-presentation-rate` | Captioning Key - Presentation Rate |
| `dcmp-captioning-key-text` | Captioning Key - Text |
| `dtcg-color-2025-10` | Design Tokens Color Module 2025.10 |
| `dtcg-format-2025-10` | Design Tokens Format Module 2025.10 |
| `ebu-r95-safe-areas` | EBU R 95: Safe areas for 16:9 television production |
| `ffmpeg-libavutil-timecode-c` | FFmpeg/libavutil/timecode.c at eb5d60786121249f35499c160f9937a1c7fd9c55 · FFmpeg/FFmpeg · GitHub |
| `foundry-nuke-colorcorrect-node` | ColorCorrect |
| `foundry-nuke-grade-node` | Grade |
| `foundry-nuke-saturation-node` | Saturation |
| `foundry-nuke-vectorfield-node` | Vectorfield |
| `idtech-2026-ones-twos-threes` | What Does Animating on Ones, Twos & Threes Mean? \| Definitions & More |
| `itu-r-bt-709` | BT.709: Parameter values for the HDTV standards for production and international programme exchange |
| `lasseter-1987-principles-traditional-animation` | Principles of traditional animation applied to 3D computer animation |
| `libretexts-vph-lighting-design` | 9.6: Lighting Design - Humanities LibreTexts |
| `libretexts-vph-white-balance` | 7.10: White Balance - Humanities LibreTexts |
| `loc-fdd-subrip-srt` | SubRip Subtitle format (SRT) |
| `mdn-html-video-element` | <video> HTML video embed element - HTML \| MDN |
| `mdn-media-container-formats` | Media container formats (file types) - Media \| MDN |
| `mdn-web-video-codec-guide` | Web video codec guide - Media \| MDN |
| `mercado-filmmakers-eye-2013` | The Filmmaker's Eye |
| `netflix-timed-text-style-guide-english-usa` | English (USA) Timed Text Style Guide &ndash; Netflix \| Partner Help Center |
| `netflix-timed-text-style-guide-general` | Timed Text Style Guide: General Requirements &ndash; Netflix \| Partner Help Center |
| `nikon-understanding-focal-length` | Understanding Focal Length |
| `nikon-understanding-maximum-aperture` | Understanding Maximum Aperture |
| `nofilmschool-2015-practical-light-primer` | A Primer on Practical Lights: How Practicals Can Make Your Cinematography Come to Life \| No Film School |
| `red-101-shutter-angle` | Shutter Angles & Creative Control |
| `sarto-2015-awn-eggleston-inside-out` | Ralph Eggleston Talks ‘Inside Out’ \| Animation World Network |
| `smpte-st-12-1-2014-time-and-control-code` | Time and Control Code |
| `solarin-2021-hyperallergic-art-of-pixar` | 25 Years of Pixar’s Vibrant, Emotional Color Palettes |
| `thinkbox-tv-ads-explained` | TV ads explained |
| `tp-link-dori-standards` | DORI Standards for Choosing the Right VIGI Camera Distance \| TP-Link United Kingdom |
| `w3c-css-color-4` | CSS Color Module Level 4 |
| `w3c-wai-captions-subtitles` | Captions/Subtitles \| Web Accessibility Initiative (WAI) \| W3C |
| `w3c-webvtt1` | WebVTT: The Web Video Text Tracks Format |
| `whatwg-html-video-poster` | HTML Standard |
| `wikipedia-3d-lookup-table` | 3D lookup table - Wikipedia |
| `wikipedia-aspect-ratio-image` | Aspect ratio (image) - Wikipedia |
| `wikipedia-blocking-stage` | Blocking (stage) - Wikipedia |
| `wikipedia-blue-hour` | Blue hour - Wikipedia |
| `wikipedia-day-for-night` | Day for night - Wikipedia |
| `wikipedia-dissolve-filmmaking` | Dissolve (filmmaking) - Wikipedia |
| `wikipedia-film-transition` | Film transition - Wikipedia |
| `wikipedia-forced-perspective` | Forced perspective - Wikipedia |
| `wikipedia-golden-hour-photography` | Golden hour (photography) - Wikipedia |
| `wikipedia-ho-scale` | HO scale - Wikipedia |
| `wikipedia-match-cut` | Match cut - Wikipedia |
| `wikipedia-miniature-faking` | Miniature faking - Wikipedia |
| `wikipedia-n-scale` | N scale - Wikipedia |
| `wikipedia-rotary-disc-shutter` | Rotary disc shutter - Wikipedia |
| `wikipedia-shot-filmmaking` | Shot (filmmaking) - Wikipedia |
| `wikipedia-slow-motion` | Slow motion - Wikipedia |
| `wikipedia-smash-cut` | Smash cut - Wikipedia |
| `wikipedia-smpte-timecode` | SMPTE timecode - Wikipedia |
| `wikipedia-speech-balloon` | Speech balloon - Wikipedia |
| `wikipedia-storyboard` | Storyboard - Wikipedia |
| `wikipedia-time-lapse-photography` | Time-lapse photography - Wikipedia |
| `wikipedia-traditional-animation` | Traditional animation - Wikipedia |
| `wikipedia-twelve-principles-animation` | Twelve basic principles of animation - Wikipedia |
| `wikipedia-whip-pan` | Whip pan - Wikipedia |
| `winder-producing-animation-2019` | Producing Animation |
| `youtube-help-resolution-aspect-ratio` | Video resolution & aspect ratios - Computer - YouTube Help |
| `youtube-help-shorts-get-started` | Get started creating YouTube Shorts - YouTube Help |
| `youtube-help-upload-encoding-settings` | YouTube recommended upload encoding settings - YouTube Help |
| `zeiss-distortion-honlinger-nasse` | https://lenspire.zeiss.com/photo/app/uploads/2022/02/technical-article-distortion.pdf |

## How this page was checked

- **Groups A to D** came from the reviewed explainer page, [CAMERA-AND-LOOK-EXPLAINERS-A-D.md](CAMERA-AND-LOOK-EXPLAINERS-A-D.md), which keeps the record of how those 73 entries were researched, read-checked and dry-run.
- **Groups E to G** came from the reviewed explainer page, [TIME-EDITING-AND-SCALE-EXPLAINERS-E-G.md](TIME-EDITING-AND-SCALE-EXPLAINERS-E-G.md), which keeps the record of how those 19 entries were researched, read-checked and dry-run.
- **Groups H to K** came from the reviewed explainer page, [LIGHT-COLOR-CAPTIONS-AND-DELIVERY-EXPLAINERS-H-K.md](LIGHT-COLOR-CAPTIONS-AND-DELIVERY-EXPLAINERS-H-K.md), which keeps the record of how those 38 entries were researched, read-checked and dry-run.
- **[Reading grade](../4-explanation/concepts/READING-GRADE.md).** `node scripts/film-glossary.mjs --check` scores every entry with `scripts/reading-grade.mjs` and fails one over the repo's limit.
- **Sketches.** Each sketch is drawn by `scripts/film-sketches.mjs` from numbers, not copied from any film. Lens wedges, angles, focus bands and frame shapes are drawn to scale. A second reviewer checked them against their entries; the record is in ADR-010.
- **Eighth-grade dry run.** A fresh agent playing a 13-year-old planned a 30-second scene with only these tools. What it got stuck on, and each fix, is in [ADR-010](../4-explanation/decisions/ADR-010-film-fields-explain-themselves.md).
