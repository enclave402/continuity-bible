---
id: explainers-h-k-plain-language-answers
title: "Explainers H–K: plain-language help for light, color, words on screen and delivery (raw answers)"
kind: owner-research
subjects: ["cinematography-language", "narrative-ssot"]
constructs: ["plain-language explainer", "key light", "fill light", "rim light", "practical light", "color temperature", "golden hour", "blue hour", "day for night", "color script", "grade", "saturation", "contrast", "lift", "gamma", "gain", "LUT", "color space", "design tokens", "speech balloon", "balloon tail", "caption", "WebVTT", "SRT", "title-safe area", "reading speed", "characters per second", "aspect ratio", "resolution", "codec", "container", "poster frame", "safe default"]
evidence: mixed
source_keys: ["adorama-practical-lights", "amidi-2011-art-of-pixar-colorscripts", "apple-prores-about", "bbc-subtitle-guidelines", "blackmagic-davinci-resolve-color", "blambot-comic-book-grammar", "dcmp-captioning-key-presentation-rate", "dcmp-captioning-key-text", "dtcg-color-2025-10", "dtcg-format-2025-10", "ebu-r95-safe-areas", "foundry-nuke-colorcorrect-node", "foundry-nuke-grade-node", "foundry-nuke-saturation-node", "foundry-nuke-vectorfield-node", "itu-r-bt-709", "libretexts-vph-lighting-design", "libretexts-vph-white-balance", "loc-fdd-subrip-srt", "mdn-html-video-element", "mdn-media-container-formats", "mdn-web-video-codec-guide", "netflix-timed-text-style-guide-english-usa", "netflix-timed-text-style-guide-general", "nofilmschool-2015-practical-light-primer", "sarto-2015-awn-eggleston-inside-out", "solarin-2021-hyperallergic-art-of-pixar", "w3c-css-color-4", "w3c-wai-captions-subtitles", "w3c-webvtt1", "whatwg-html-video-poster", "wikipedia-3d-lookup-table", "wikipedia-aspect-ratio-image", "wikipedia-blue-hour", "wikipedia-day-for-night", "wikipedia-golden-hour-photography", "wikipedia-speech-balloon", "winder-producing-animation-2019", "youtube-help-resolution-aspect-ratio", "youtube-help-shorts-get-started", "youtube-help-upload-encoding-settings"]
origin: "research prompt COA-73 run 2026-11-04 by a coding agent inside this repository; sources checked the same session"
origin_title: "Explainers H–K: plain-language help for light, color, words on screen and delivery (raw answers)"
captured: 2026-11-04
status: reviewed
summary: "Raw answers to the COA-73 research prompt: 38 terms from groups H to K of the COA-69 scope bracket (light, color, words on screen, delivery), each with a plain one-sentence meaning, what it does to the picture, when to pick it, a safe default, a sketch description, two beginner mistakes, a source and, for color words, how the choice maps to design tokens. Twenty-two first drafts from COA-74 were checked and rewritten, and sixteen terms are new. Checked against an open video-production textbook, a broadcast safe-area standard, W3C and WHATWG specifications, the Design Tokens format, caption style guides (BBC, Netflix, DCMP), grading-tool references (Foundry Nuke, Blackmagic) and web pages, all recorded in SOURCES.json. The entries readers use are in scripts/film-terms.v1.json; the record is docs/3-reference/LIGHT-COLOR-CAPTIONS-AND-DELIVERY-EXPLAINERS-H-K.md."
source_sha256: 91a9e177cf77b33c6fe4a12d5715486828ff5bf0bf61e98822e0bdecd4142e2a
source_words: 7711
citations: 41
cited_primary: 4
cited_web: 37
figures: 0
---
# Explainers H–K: plain-language help for light, color, words on screen and delivery (raw answers)

Raw output of the COA-73 research prompt (`research/corpus/prompts/explainers-h-k-plain-language-prompt.md`), run 2026-11-04 by a coding agent inside this repository. Each entry was checked the same session against the sources listed at the end, all loaded by `scripts/research/verify.mjs` and recorded in `research/SOURCES.json`. Fields per term, as the prompt asked: (1) plain words, (2) what it does to the picture, (3) when to pick it, (4) if you are not sure, (5) sketch, (6) beginner mistakes, (7) source, (8) design tokens, for the color words and the light words that name a color. Twenty-two of the terms had first drafts in the glossary (COA-74, marked UNVERIFIED where no source backed them); this run checked them, rewrote what the sources did not support, and added sixteen new terms. Words in this card are the run's words before the eighth-grade dry run; fixes from the dry run are in the glossary and in the record page.

## [H] Light

### Kind of light (lighting regime)

1. **Plain words** The main kind of light in a scene, in one word, like hard daylight or lamps at night.
2. **On the picture** It sets the shadows, the brightness and the mood of every shot in the scene.
3. **Pick it when** Every scene in a film. Pick it before the colors.
4. **Not sure?** day-soft outdoors by day; interior-practical for a room lit by its own lamps.
5. **Sketch** Four small frames: a sun with a sharp shadow, a cloud with a soft shadow, a low sun with a long shadow, a lamp in a dark room.
6. **Mistakes** Two shots of one scene in different light. Night light with daytime shadows.
7. **Source** Golden and blue hour: Wikipedia, Golden hour (photography) and Blue hour. Day, overcast, moon and lamp light: LibreTexts Video Production Handbook (9.6 Lighting Design, 7.10 White Balance). The list of nine kinds is this repo's own (ADR-009).

### Key light

1. **Plain words** The main light on the scene, the one that makes the strongest shadows.
2. **On the picture** Its side and its color shape the faces and set the mood.
3. **Pick it when** Every scene. Say where it comes from, and give its color in the grade.
4. **Not sure?** From one side and a little above, about 45 degrees off the camera, like a window beside the character.
5. **Sketch** Top view: a figure, a lamp on the left of the frame (frame left) with an arrow to the face, and a shadow falling to the right.
6. **Mistakes** Light from the left in one shot and from the right in the next. A key light from below by accident, which looks spooky.
7. **Source** LibreTexts Video Production Handbook, 9.6 Lighting Design (the key is the main light, typically 45 degrees from the camera).
8. **Design tokens** Name its color in the grade's key_light as a token, like warm-amber. Your palette file holds the real color.

### Fill light

1. **Plain words** A softer, weaker light from the other side. It fills in the shadows the key light makes.
2. **On the picture** Lots of fill makes faces flat and calm. Little fill leaves deep shadows and drama.
3. **Pick it when** Most scenes with faces. Use less fill for a scary or sad scene, like a dark hall.
4. **Not sure?** Half as bright as the key light, from the other side of the camera.
5. **Sketch** Top view: a figure, a big lamp on the left labeled key, a smaller lamp on the right labeled fill, and the camera between them.
6. **Mistakes** Fill as bright as the key, so the face looks flat. Fill from the same side as the key, so it fills nothing.
7. **Source** LibreTexts Video Production Handbook, 9.6 Lighting Design (fill controls the key's shadows, from the other side; half as bright at one stop).
8. **Design tokens** There is no fill field. More fill goes with a softer contrast token, like contrast-soft.

### Rim light (back light)

1. **Plain words** A light behind the character that draws a thin bright edge around the head and shoulders.
2. **On the picture** The character stands out from a dark background, as if outlined in light.
3. **Pick it when** Night scenes and dark rooms, where a character in dark clothes would melt into the dark.
4. **Not sure?** One rim light, behind and a little above, on the side away from the key light.
5. **Sketch** A dark figure seen from the front, a bright orange edge on its head and shoulders, and a lamp behind it.
6. **Mistakes** A rim so bright it glows like a halo. A rim with nothing in the world to explain it, like the moon or a lamp.
7. **Source** LibreTexts Video Production Handbook, 9.6 Lighting Design (the back light, also called a hair light, sits behind and separates the subject from the background); Adorama (a practical can act as a rim light).

### Practical (a light you can see)

1. **Plain words** A lamp, screen or candle you can see in the picture that also lights the scene.
2. **On the picture** It makes the light feel real, because the viewer can see where it comes from.
3. **Pick it when** Night and room scenes: a desk lamp, a phone glow, a fridge light.
4. **Not sure?** One practical per scene, near the main character. Real films add a hidden light that seems to come from it.
5. **Sketch** A dark room, a glowing lamp, and lines of light from the lamp onto a face.
6. **Mistakes** A lamp that is switched on but lights nothing. Listing a person as a practical; it must be a prop.
7. **Source** Adorama, What Are Practical Lights (visible on screen, dimmer than film lights, helped by lights made to match them); No Film School 2015 (a practical's source is in frame).
8. **Design tokens** Name their color in the grade's practicals as a token, like lamp-tungsten. List the lamps themselves by prop id.

### Color temperature (warm or cool light)

1. **Plain words** How orange or blue a light looks, counted in kelvin (K). Low numbers look warm orange; high numbers look cool blue.
2. **On the picture** Warm light feels cozy, like a lamp. Cool light feels calm, cold or lonely, like a gray day.
3. **Pick it when** When you pick a light's color token: a lamp is warm, the noon sun is near white.
4. **Not sure?** Lamps about 3200 K, daylight about 5600 K, sunrise light about 2000 K.
5. **Sketch** A bar from orange to blue, with marks at 2000 K sunrise, 3200 K lamp and 5600 K daylight.
6. **Mistakes** A warm lamp and cool daylight in one shot by accident. Thinking a bigger number means warmer. It means bluer.
7. **Source** LibreTexts Video Production Handbook, 7.10 White Balance (kelvin; daylight about 5600 K, indoor tungsten about 3200 K); Wikipedia, Golden hour (photography) (about 2000 K near sunrise or sunset, 5500 K at midday).
8. **Design tokens** The bible stores no kelvin numbers. Name the token by its warmth, like lamp-tungsten or daylight.

### Golden hour

1. **Plain words** The short time just after sunrise or before sunset, when the low sun makes warm, soft light.
2. **On the picture** Warm orange light, soft faces and long shadows. It can feel hopeful, sweet or a little sad.
3. **Pick it when** An ending, a first meeting or a walk home, like the light at the end of a summer day.
4. **Not sure?** golden-hour for a low sun in the evening or morning, with a warm key token like warm-amber.
5. **Sketch** A low orange sun on the horizon, a small figure, and a long shadow stretching away from the sun.
6. **Mistakes** Golden light in a scene set at noon. Short shadows. A low sun always makes long ones.
7. **Source** Wikipedia, Golden hour (photography) (redder, softer light shortly after sunrise or before sunset; longer shadows; no single sun-angle definition).

### Blue hour

1. **Plain words** The short time after sunset or before sunrise, when the sun is below the edge of the world and the sky glows blue.
2. **On the picture** Cool blue light with no sharp shadows. Lamps and windows look extra warm against it.
3. **Pick it when** A quiet or lonely moment, or the start of a night out, when the streetlights come on.
4. **Not sure?** blue-hour, with a cool shadow token like shadow-cool, and one warm light like a lit window.
5. **Sketch** A dark blue sky with the sun just under the horizon line, a house with one warm lit window, and no shadows.
6. **Mistakes** Sharp shadows. The sun is down, so there are none. Calling it night. There is still light in the sky.
7. **Source** Wikipedia, Blue hour (the sun several degrees below the horizon; about 20 to 30 minutes at mid-latitudes); Wikipedia, Golden hour (photography) (no sharp shadows).

### Day for night

1. **Plain words** Making a night scene out of daytime pictures, by making them darker and bluer afterwards.
2. **On the picture** The scene reads as night, but faces stay easy to see. Pushed too far, it looks fake.
3. **Pick it when** A night scene where the image tool keeps making faces too dark or muddy to read.
4. **Not sure?** Ask for soft day light with no sky in the shot. Then use a dark, cool night grade.
5. **Sketch** Two frames of one hillside: by day with a sun, an arrow, then the same hill and tree in dark blue with a moon.
6. **Mistakes** A bright sky in the shot, which gives the trick away. Hard sun shadows that no moon could make.
7. **Source** Wikipedia, Day for night (filmed in daylight, then darker with a blue tint, typically about two stops; the daytime sky must be darkened).
8. **Design tokens** Write it as a grade: a cool lift token like shadow-cool, mid-dark for gamma and sat-low.

## [I] Color

### Color script

1. **Plain words** The plan of the whole film in color: one look per part of the film, in story order.
2. **On the picture** You see the mood change across the film at a glance, and each scene keeps to its plan.
3. **Pick it when** Before you pick colors for any one scene. Like a mood map of the story.
4. **Not sure?** Three to five looks for a short film. Name each one, like school-morning or late-night-kitchen.
5. **Sketch** A strip of five small frames in story order: warm at the start, dark blue in the middle, warm again at the end.
6. **Mistakes** Picking each scene's colors alone, so the film has no shape. Twenty looks for a one-minute film.
7. **Source** Ralph Eggleston on the color script (AWN 2015); The Art of Pixar (color scripts); Hyperallergic 2021 (a common animation practice, not a Pixar invention).
8. **Design tokens** Each look is one grade under grades. Every value in it is a token name, never a color code.

### Grade (one look of the color script)

1. **Plain words** One named color look, like late-night-kitchen, that a scene uses for its light and colors.
2. **On the picture** Every shot in the scene shares the same colors, light and mood.
3. **Pick it when** Each part of the film that feels different: a happy morning, a sad night.
4. **Not sure?** One grade per scene. Name it after the place and time, like school-morning.
5. **Sketch** One frame tagged late-night-kitchen, with its token names listed beside it: key light warm-amber, saturation sat-low, contrast contrast-soft.
6. **Mistakes** A new grade for every shot. Typing color codes like #ffaa00; write palette names instead.
7. **Source** The grade fields are the usual grading controls: Blackmagic DaVinci Resolve (lift, gamma, gain, contrast, saturation); Foundry Nuke Grade and ColorCorrect. Winder and Dowlatabadi 2019 (color keys).
8. **Design tokens** Each field of a grade holds one token name: key_light, practicals, saturation, contrast, lift, gamma, gain. Your palette file holds the real values.

### Design-token name

1. **Plain words** A short name for a color in your palette, like warm-amber, used instead of a color code.
2. **On the picture** Change the color once in the palette, and every shot that uses the name follows.
3. **Pick it when** Every color value in a grade.
4. **Not sure?** Lower-case words joined by dashes: warm-amber, sat-low, contrast-soft.
5. **Sketch** A paint chip labeled warm-amber, with arrows from it to three frames.
6. **Mistakes** A hex code like #ffaa00. Spaces or capitals in the name, like Warm Amber.
7. **Source** Design Tokens Format Module 2025.10 (a token is a name with a value; names may not hold { } or a dot); this repo's rule, ADR-009 (no hex in the bible).
8. **Design tokens** This is the token itself. A palette file, such as palette.tokens.json, gives each name its real color or number.

### Saturation

1. **Plain words** How strong and pure the colors are, from gray to bright.
2. **On the picture** Low feels tired, sad or old. High feels happy, loud or like a cartoon.
3. **Pick it when** Drop it for sad or quiet scenes. Raise it for joyful ones.
4. **Not sure?** Your palette's normal name, such as sat-normal.
5. **Sketch** Three swatches of the same color: grayish, normal and very bright.
6. **Mistakes** Very high saturation everywhere, so nothing stands out. A sad scene in loud, bright colors by accident.
7. **Source** Foundry Nuke, Saturation node (saturation is color intensity; 0 gives a gray picture, 1 is no change); Blackmagic DaVinci Resolve color page.
8. **Design tokens** Keep three tokens in your palette, like sat-low, sat-normal and sat-high. The grade names one; the palette sets how much.

### Contrast

1. **Plain words** How big the gap is between the darkest and the brightest parts of the picture.
2. **On the picture** Hard contrast feels tense and dramatic. Soft contrast feels gentle and calm.
3. **Pick it when** Hard for danger or a mystery. Soft for dreams and quiet moments.
4. **Not sure?** Your palette's normal name, such as contrast-normal.
5. **Sketch** Two frames of one face: one in soft grays, one in stark black and white.
6. **Mistakes** Hard contrast that hides faces in black. Contrast so soft the picture looks foggy.
7. **Source** Foundry Nuke, ColorCorrect node (contrast over the whole picture, the shadows, mid-tones or highlights); LibreTexts 9.6 Lighting Design (a dimmer fill makes contrast and shape).
8. **Design tokens** Keep tokens like contrast-soft, contrast-normal and contrast-hard. A scene with lots of fill light goes with a softer one.

### Lift (shadows)

1. **Plain words** The color and brightness of the darkest parts of the picture, the shadows.
2. **On the picture** Raised shadows look soft and faded. Deep shadows look hard. A tint makes shadows cool or warm.
3. **Pick it when** When the shadows should carry a mood, like cool blue night shadows.
4. **Not sure?** Leave it out, or use your palette's neutral name, such as shadow-neutral.
5. **Sketch** A gray strip from black to white, with the dark end circled and labeled lift.
6. **Mistakes** Raising the shadows so far that night looks like fog. Tinting shadows and highlights the same way, which looks like a filter.
7. **Source** Foundry Nuke, Grade node (lift sets the color that black becomes); Blackmagic DaVinci Resolve (lift, also called shadows).
8. **Design tokens** Name the shadows' mood, like shadow-cool or shadow-warm. The palette holds the real tint; the bible never does.

### Gamma (mid-tones)

1. **Plain words** The color and brightness of the middle tones, like skin and walls.
2. **On the picture** Raise it and the picture looks lighter; lower it and it looks heavier. A tint changes skin tone.
3. **Pick it when** When the whole scene should feel brighter or darker without changing the blacks and whites.
4. **Not sure?** Leave it out, or use your palette's neutral name, such as mid-neutral.
5. **Sketch** A gray strip from black to white, with the middle circled and labeled gamma.
6. **Mistakes** Tinting the mid-tones so skin turns green. Using gamma to fix one dark corner.
7. **Source** Foundry Nuke, Grade node (gamma lightens or darkens the mid-tones); Blackmagic DaVinci Resolve (gamma, also called mid-tones).
8. **Design tokens** Name the mid-tones' mood, like mid-neutral, mid-bright or mid-dark. Keep skin close to neutral.

### Gain (highlights)

1. **Plain words** The color and brightness of the brightest parts of the picture, the highlights.
2. **On the picture** Warm highlights glow like sunlight. Cool highlights feel like moonlight or a screen.
3. **Pick it when** When the light itself should carry the mood.
4. **Not sure?** Leave it out, or use your palette's neutral name, such as highlight-neutral.
5. **Sketch** A gray strip from black to white, with the bright end circled and labeled gain.
6. **Mistakes** Pushing highlights until they turn flat white. Warm highlights at night with no warm lamp to explain them.
7. **Source** Foundry Nuke, Grade node (gain sets the color that white becomes); Blackmagic DaVinci Resolve (gain, also called highlights).
8. **Design tokens** Name the highlights' mood, like highlight-warm for lamp light or highlight-cool for moonlight.

### LUT (look-up table)

1. **Plain words** A small file that turns every color into another color, to give the picture a ready-made look.
2. **On the picture** Put on at the end, it changes all colors at once, like a photo filter.
3. **Pick it when** When an editor or color tool has a look file you must match.
4. **Not sure?** Leave it out. Your grade names already set the look.
5. **Sketch** A row of plain swatches, an arrow through a box labeled LUT, and a row of tinted swatches.
6. **Mistakes** Stacking two LUTs, which doubles the look. Treating a LUT as the whole grade and skipping the grade names.
7. **Source** Foundry Nuke, Vectorfield node (applies lookup tables, ready-made files such as .cube); Wikipedia, 3D lookup table (used for grading and to map one color space to another).
8. **Design tokens** A LUT is a file, not a token. Write its file name in lut, and keep the token names so the look stays readable.

### Color space

1. **Plain words** The set of colors a screen or a file can show, with a name such as sRGB or Rec. 709.
2. **On the picture** The same color numbers look different in two color spaces. Matched, you see the colors you planned.
3. **Pick it when** Once, when you set up the palette and the finished file. Web pages use sRGB.
4. **Not sure?** sRGB for the palette. Rec. 709 for an HD video file.
5. **Sketch** A big curved shape holding all colors, a smaller triangle inside it labeled sRGB, and a token chip pointing into the triangle.
6. **Mistakes** Copying color numbers from one color space to another unchanged. A wide color space for a web video most screens cannot show.
7. **Source** W3C CSS Color 4 (sRGB is the default; Display P3 and BT.2020 are named spaces); ITU-R BT.709 (the HDTV standard); Design Tokens Color Module 2025.10 (each color names its colorSpace); Wikipedia, 3D lookup table.
8. **Design tokens** In a .tokens.json file each color says its colorSpace, like srgb. The bible only names the token.

## [J] Words on screen

### Reading speed (words a second)

1. **Plain words** How many words a second a viewer can read. The tool uses it to keep words on screen long enough.
2. **On the picture** Nothing inside a frame. It sets the shortest time a caption or bubble may stay up.
3. **Pick it when** Any film with words on screen. Go slower for young viewers.
4. **Not sure?** 3 for grown-ups. About 2 for young children.
5. **Sketch** A bubble with six word blocks, a stopwatch at 2 s, and the sum: 6 words at 3 a second is 2 s.
6. **Mistakes** Setting it high so the words fit, which makes them flash by. Forgetting that names and sound words count too.
7. **Source** BBC Subtitle Guidelines (160 to 180 words a minute, 2.67 to 3 a second); DCMP Captioning Key (130 a minute for lower levels, about 2.17 a second).
- **Feels like** At 3 words a second, a 6-word bubble needs 2 seconds.

### Characters a second (CPS)

1. **Plain words** Reading speed counted in letters, spaces and marks each second, instead of in words.
2. **On the picture** Nothing in the frame. A caption with more characters than this allows is up too short to read.
3. **Pick it when** When a caption guide or a video site gives its limit in CPS, not in words a second.
4. **Not sure?** 17 for children's films, 20 for grown-ups. This tool counts words instead: 2 or 3 a second.
5. **Sketch** A caption made of 34 small boxes, one per character, a stopwatch at 2 s, and the sum: 34 at 17 a second is 2 s.
6. **Mistakes** Counting words when the guide means characters. Using the grown-up limit for a children's film.
7. **Source** Netflix English (USA) Timed Text Style Guide (up to 20 characters a second for adults, 17 for children; 42 characters a line).
- **Feels like** At 17 a second, a caption of 34 characters needs 2 seconds.

### Overlay (words on screen)

1. **Plain words** Words shown over the moving picture, like a speech bubble or a caption, kept apart from the picture itself.
2. **On the picture** The words float on top. The picture under them has no text in it.
3. **Pick it when** Any time a viewer must read something: a line someone says, a place name, a title.
4. **Not sure?** Keep each one short. When two show at once, the first to read sits on the left or on top.
5. **Sketch** A picture frame, and a clear sheet above it holding a speech bubble, with an arrow showing it lies on top.
6. **Mistakes** Asking the picture tool to draw the words into the frame. Two bubbles in the wrong order: the first line goes on the left or on top.
7. **Source** Netflix Timed Text Style Guide; BBC Subtitle Guidelines; Wikipedia, Speech balloon (read left to right in English, stacks from the top down); this repo's ADR-009 (no words in the picture).

### Kind of words (overlay type)

1. **Plain words** What kind of words these are: speech, a thought, a caption, a name label or a title.
2. **On the picture** Each kind has its own shape and its own place on screen.
3. **Pick it when** Every overlay.
4. **Not sure?** caption for words with no speaker; bubble when a character talks.
5. **Sketch** Five small frames: a speech bubble, a thought cloud, a caption box at the bottom, a name bar low on the left, a big title in the middle.
6. **Mistakes** A bubble with no speaker. A caption with a speaker; a speaker's words go in a bubble.
7. **Source** This repo's film rules (scripts/film-shot-list.mjs, rule 7).

### Speech balloon (bubble)

1. **Plain words** A rounded shape that holds the words a character says out loud, with a tail that points at them.
2. **On the picture** The viewer reads the line and knows at once who said it, even with no sound.
3. **Pick it when** A character talks and the film has no voices, or you want the words seen, like in a comic.
4. **Not sure?** bubble, with the speaker's token, a short line, and the tail toward the speaker's mouth.
5. **Sketch** A figure, and a rounded balloon above and to the left of it, with a pointed tail aimed at the mouth.
6. **Mistakes** Too many words to read in the time it is up. Balloons out of reading order, the right one before the left.
7. **Source** Blambot, Comic Book Grammar and Tradition (the tail points to the mouth); Wikipedia, Speech balloon (read left to right in English); BBC Subtitle Guidelines (reading speed).

### Balloon tail

1. **Plain words** The pointed part of a speech balloon that aims at the character who is talking.
2. **On the picture** It shows who said the words, even with two characters in the shot.
3. **Pick it when** Every balloon whose speaker is in the shot. A voice from out of the shot gets no tail.
4. **Not sure?** Aim it at the mouth, and stop it a little more than halfway there.
5. **Sketch** A balloon, a head, and a tail that stops just past halfway, with a dotted line showing it aims at the mouth.
6. **Mistakes** A tail that points at the wrong character. Thought bubbles aimed at the mouth. They go toward the head.
7. **Source** Blambot, Comic Book Grammar and Tradition (point to the mouth; end at about 50 to 60 percent of the way; thought tails go to the head); Wikipedia, Speech balloon (no tail for an unseen speaker).

### Caption

1. **Plain words** Words on screen with no balloon: what is said or heard, or a narrator's line, often at the bottom.
2. **On the picture** Viewers who cannot hear, or who have the sound off, still follow the story.
3. **Pick it when** Narration, a sound like a door bang, a time or a place, or a voice from out of the shot.
4. **Not sure?** caption, at the bottom center, one or two short lines.
5. **Sketch** A frame with a short two-line text box at the bottom center, and a small sound icon with a line through it.
6. **Mistakes** Three lines or more at once. Keep it to two. Leaving out a sound that matters, like a phone buzzing.
7. **Source** W3C WAI, Captions/Subtitles (captions hold the speech and the sounds needed to follow; closed or open); Netflix General Requirements (top or bottom, centered, two lines at most).

### Caption file (SRT / WebVTT)

1. **Plain words** A plain text file that lists each caption with its start and end time, so a video player can show it.
2. **On the picture** Viewers can turn the words on or off, and the words stay sharp on any screen.
3. **Pick it when** When the film goes on a web page or a video site that reads caption files.
4. **Not sure?** WebVTT (.vtt) for the web. It starts with the word WEBVTT, then one block per caption.
5. **Sketch** A text file with WEBVTT on top, then one block: 00:00:01.000 --> 00:00:03.000 and a line of words under it.
6. **Mistakes** A comma in a WebVTT time. WebVTT uses a dot; SRT uses a comma. No blank line between two captions.
7. **Source** W3C WebVTT (a file starts with WEBVTT; for the HTML track element); Library of Congress, SubRip (SRT) (a number, start --> end with a comma, the words, a blank line).

### Speaker

1. **Plain words** The character who says the words, written as a name token like {{sam-hayes}}.
2. **On the picture** The bubble points at them, and the tool checks they are in this story.
3. **Pick it when** Every bubble or thought. Leave it out for a caption.
4. **Not sure?** The token of the character whose mouth moves.
5. **Sketch** A figure with a bubble whose tail points at its mouth, and a tag on the figure that reads {{id}}: the name, written as a token.
6. **Mistakes** Typing a name instead of a token. A speaker who is not in the shot.
7. **Source** This repo's rule: names are tokens (AGENTS.md).

### Where the words sit (anchor)

1. **Plain words** Where a bubble or caption sits on the screen: next to a character, or at a place in the frame.
2. **On the picture** It keeps the words near the one who says them, and off mouths, faces and signs.
3. **Pick it when** Every overlay.
4. **Not sure?** above-left of the speaker for a bubble; lower-third for a caption. Keep both inside the title-safe box.
5. **Sketch** A frame split into a three by three grid, with labels for top-center, above-left of a figure, and lower-third.
6. **Mistakes** A bubble over the speaker's face. A caption in the middle of the action.
7. **Source** BBC Subtitle Guidelines (never cover a speaker's mouth or on-screen text); Netflix General Requirements (top or bottom, centered, clear of on-screen text); EBU R 95 (safe areas).

### Title-safe area

1. **Plain words** An inner box, a little smaller than the frame, that keeps words away from the edges.
2. **On the picture** Words stay whole on every screen, even one that cuts off the edges.
3. **Pick it when** Every caption, bubble, name label and title.
4. **Not sure?** Keep words 5 percent in from every edge. Keep the action 3.5 percent in.
5. **Sketch** A frame with two dashed boxes inside it: the outer one 3.5 percent in, labeled action, the inner one 5 percent in, labeled words.
6. **Mistakes** A caption that touches the bottom edge. A name label in a corner, cut off on some screens.
7. **Source** EBU R 95, Safe areas for 16:9 television production (action-safe 3.5 percent and graphics-safe 5 percent in from each edge).

### When the words show (in and out)

1. **Plain words** When a bubble or caption shows up and when it leaves, in seconds from the start of the shot.
2. **On the picture** Words appear and vanish with the action, and stay long enough to read.
3. **Pick it when** Every overlay.
4. **Not sure?** In at 0.5 s. Out when the words have had time to be read; the guided tool works it out.
5. **Sketch** A shot bar from 0 to 5 s, with a caption block on top from 0.5 to 3.5 s.
6. **Mistakes** Taking the words away before the reader can finish. Leaving them up after the shot has ended.
7. **Source** Netflix Timed Text Style Guide (at least five sixths of a second, at most 7 seconds); DCMP Captioning Key (at least 1 second and 10 frames, at most 6 seconds).
- **Feels like** At 3 words a second, 6 words need 2 seconds up.

### Words pointer (text_ref)

1. **Plain words** A pointer to where the words live in the copy file, written file#line-id. The words are never typed here.
2. **On the picture** Fix a typo once in the copy file, and every shot that points at it changes.
3. **Pick it when** Every overlay.
4. **Not sure?** copy/film.json, a # sign, and a short line id, like copy/film.json#s01-caption-1.
5. **Sketch** A shot card with an arrow labeled #s01-caption-1 pointing at one line in a copy file.
6. **Mistakes** Typing the words into the shot sheet. A line id that is not in the copy file.
7. **Source** This repo's rules: one place per fact (AGENTS.md, Ethos 15) and ADR-009.

## [K] Delivery

### Resolution

1. **Plain words** How many pixels wide and tall the finished film is, written width x height, like 1920x1080.
2. **On the picture** More pixels hold more detail. The tool measures how big a subject is against it.
3. **Pick it when** Once for the film, from where it will be shown.
4. **Not sure?** 1920x1080 (full HD) for a wide film; 1080x1920 for a phone video.
5. **Sketch** Two rectangles to scale: 1920 by 1080 lying down, and 1080 by 1920 standing up, each labeled.
6. **Mistakes** Writing 1080p; write 1920x1080. Width and height swapped for a phone video.
7. **Source** YouTube Help, Video resolution and aspect ratios (2160p 3840x2160, 1080p 1920x1080, 720p 1280x720 for 16:9); ITU-R BT.709 (the HDTV standard).

### Aspect ratio

1. **Plain words** The shape of the frame, written width:height, like 16:9 for a TV screen.
2. **On the picture** Wide shapes suit places and groups. Tall shapes suit phones and one person.
3. **Pick it when** Once for the film, before the first shot.
4. **Not sure?** 16:9 for a screen; 9:16 for a phone.
5. **Sketch** Three outlines to scale: 16:9, 9:16 and 2.39:1, each labeled.
6. **Mistakes** A shape that does not match the resolution, like 16:9 with 1080x1920. Changing the shape halfway through the film.
7. **Source** YouTube Help, Recommended upload encoding settings (16:9 is standard; vertical and square fit too); YouTube Help, Shorts (vertical); Wikipedia, Aspect ratio (2.39:1 and 1.85:1 in cinema).

### Still or video (medium)

1. **Plain words** Whether a picture type is one still picture or a moving video shot.
2. **On the picture** A video surface adds its frame rate and shape to the prompt.
3. **Pick it when** Set video on the surface your film shots use.
4. **Not sure?** still, unless the shots move.
5. **Sketch** A single frame labeled still, next to a strip of frames with a play arrow labeled video.
6. **Mistakes** A film shot on a still surface, so its frame rate is never sent. Words drawn into a video frame; use overlays.
7. **Source** This repo's ADR-009 (render surfaces for film).

### Codec (video file format)

1. **Plain words** The way the video file is packed, such as H.264 for the web or ProRes for editing.
2. **On the picture** Nothing you can see if it is chosen well. It sets the file size and which tools can open it.
3. **Pick it when** Once, from where the film will play.
4. **Not sure?** H.264, inside an MP4 file, for the web.
5. **Sketch** Two boxes: a small one labeled H.264, web, and a big one labeled ProRes, editing.
6. **Mistakes** Sending a huge editing file to the web. A format the editing tool cannot open.
7. **Source** MDN, Web video codec guide (a codec packs the video; H.264 is widely used); YouTube Help, Recommended upload encoding settings (H.264); Apple, About Apple ProRes (an editing codec, about 147 Mbps at 1080p).

### Container (file type)

1. **Plain words** The file that holds the video, the sound and their details together, named by its ending, like .mp4.
2. **On the picture** Nothing you see. It decides which players and sites can open the file.
3. **Pick it when** Once, at the end, from where the film will play. The codec goes inside it.
4. **Not sure?** MP4, with H.264 video inside. Most sites, phones and players open it.
5. **Sketch** A box labeled .mp4 holding three smaller boxes: video in H.264, sound, and details.
6. **Mistakes** Mixing up the two: .mp4 is the box, H.264 is what is inside. Renaming the file's ending to change its type. That changes nothing inside.
7. **Source** MDN, Media container formats (a container holds media streams and their details; MP4 is broadly supported); YouTube Help, Recommended upload encoding settings (MP4).

### Poster frame (thumbnail)

1. **Plain words** The one still picture shown before the film plays, like a book cover for the video.
2. **On the picture** It is the first thing people see. A clear face or moment makes them press play.
3. **Pick it when** Every film you put on a page or a site. Pick it once the cut is done.
4. **Not sure?** A frame from a key shot that shows the main character's face, with no words drawn in.
5. **Sketch** A video player with a play button over one still frame of a face, and a strip of frames below with one circled.
6. **Mistakes** Leaving it unset, so the player shows the first frame, even a black one. A frame that gives away the ending.
7. **Source** WHATWG HTML, the video poster attribute (an image shown while no video is ready); MDN, the video element (unset, the first frame is shown).


## Works cited

Each line is a key of `research/SOURCES.json`, loaded by `scripts/research/verify.mjs`, then what the entries above use it for.

1. `adorama-practical-lights`: [What Are Practical Lights in Videography and How Do You Use Them?](https://www.adorama.com/alc/what-are-practical-lights-in-videography/). Practical lights are light sources visible on screen that light the scene; they are less bright than film lights and are used with professional film lights or ambient light, which are made to look motivated by the practical.
2. `amidi-2011-art-of-pixar-colorscripts`: [The Art of Pixar | Chronicle Books](https://www.chroniclebooks.com/products/the-art-of-pixar.html). Amid Amidi, The Art of Pixar: The Complete Colorscripts and Select Art from 25 Years of Animation (Chronicle Books, 2011-10-19, 320 pages, ISBN 9780811879637, foreword by John Lasseter): publishes in full the color scripts for every Pixar film to that date
3. `apple-prores-about`: [About Apple ProRes - Apple Support](https://support.apple.com/en-us/102207). Apple ProRes 422 is a high-quality compressed codec for real-time editing; its target data rate is about 147 Mbps at 1920x1080 and 29.97 fps.
4. `bbc-subtitle-guidelines`: [BBC Subtitle Guidelines](https://www.bbc.co.uk/accessibility/forproducts/guides/subtitles/). BBC Subtitle Guidelines (version 1.2.5, March 2026), section 4 Timing: the recommended subtitle speed is 160-180 words per minute (0.33 to 0.375 second per word); section 4.1: aim for a minimum of about 0.3 second per word on screen (1.2 seconds for 4 words); section 20.2: children's subtitles follow the speed of speech, with no fixed number
5. `blackmagic-davinci-resolve-color`: [DaVinci Resolve – Color | Blackmagic Design](https://www.blackmagicdesign.com/products/davinciresolve/color). Blackmagic's DaVinci Resolve color page names the primary controls lift, gamma and gain (also known as shadows, midtones and highlights) and primary controls for contrast and saturation.
6. `blambot-comic-book-grammar`: [Comic Book Grammar & Tradition &ndash; Blambot Comic Fonts & Lettering](https://blambot.com/pages/comic-book-grammar-tradition). A balloon tail should point to a character's mouth and end at roughly 50 to 60 percent of the distance between the balloon and the head; thought-balloon tails point to the head.
7. `dcmp-captioning-key-presentation-rate`: [Captioning Key - Presentation Rate](https://dcmp.org/learn/captioningkey/601). DCMP Captioning Key, Presentation Rate, Specifications: count words (including speaker IDs and sound effects); educational media should not exceed 130 words per minute for lower level, 140 for middle level and 160 for upper level
8. `dcmp-captioning-key-text`: [Captioning Key - Text](https://dcmp.org/learn/captioningkey/597). DCMP Captioning Key, Text, Caption Duration: captions should last at least 40 frames (1 second and 10 frames) and at most 6 seconds
9. `dtcg-color-2025-10`: [Design Tokens Color Module 2025.10](https://www.designtokens.org/tr/2025.10/color/). The Design Tokens Color Module (2025.10) gives a color token value with a required colorSpace and components, an optional alpha from 0 to 1 and an optional 6-digit hex.
10. `dtcg-format-2025-10`: [Design Tokens Format Module 2025.10](https://www.designtokens.org/tr/2025.10/format/). The Design Tokens Format Module (2025.10, stable) defines a design token as information with a human-readable name, at minimum a name/value pair; a token is an object with $value, optional $type and $description; names must not begin with $ or contain {, } or .; references use {group.token}.
11. `ebu-r95-safe-areas`: [EBU R 95: Safe areas for 16:9 television production](https://tech.ebu.ch/docs/r/r095.pdf). EBU R 95 (version 1.1, June 2017), safe areas for 16:9 television: the action-safe area is 3.5% and the graphics-safe area 5% in from the top, bottom and sides of the image.
12. `foundry-nuke-colorcorrect-node`: [ColorCorrect](https://learn.foundry.com/nuke/content/reference_guide/color_nodes/colorcorrect.html). Nuke's ColorCorrect node adjusts contrast, gamma, gain and offset for the whole image or for its shadows, midtones or highlights, each range set by curves.
13. `foundry-nuke-grade-node`: [Grade](https://learn.foundry.com/nuke/content/reference_guide/color_nodes/grade.html). In Nuke's Grade node, lift sets the color that black pixels become, gain sets the color that white pixels become, and gamma lightens or darkens the midtones.
14. `foundry-nuke-saturation-node`: [Saturation](https://learn.foundry.com/nuke/content/reference_guide/color_nodes/saturation.html). Nuke's Saturation node corrects an image's saturation (color intensity); 1 is no change and 0 gives a grayscale image.
15. `foundry-nuke-vectorfield-node`: [Vectorfield](https://learn.foundry.com/nuke/content/reference_guide/color_nodes/vectorfield.html). Nuke's Vectorfield node applies color values from lookup tables (LUTs), pre-calculated files, and reads formats such as .cube (IRIDAS, 1D and 3D).
16. `itu-r-bt-709`: [BT.709: Parameter values for the HDTV standards for production and international programme exchange](https://www.itu.int/rec/R-REC-BT.709). ITU-R Recommendation BT.709 gives the parameter values for the HDTV standards for production and international programme exchange (in force as BT.709-6, 06/2015).
17. `libretexts-vph-lighting-design`: [9.6: Lighting Design - Humanities LibreTexts](https://human.libretexts.org/Bookshelves/Theater_Film_and_Storytelling/Video_Production_Handbook/09%3A_Lighting/9.06%3A_Lighting_Design). Three-point lighting: the key light is the primary source, typically 45 degrees from the camera; the fill controls the key's shadows, opposite the key, equally bright or dimmer (half as bright at one stop); the back light, sometimes called a hair light, separates the subject from the background.
18. `libretexts-vph-white-balance`: [7.10: White Balance - Humanities LibreTexts](https://human.libretexts.org/Bookshelves/Theater_Film_and_Storytelling/Video_Production_Handbook/07%3A_Camera_Functions/7.10%3A_White_Balance). Color temperature is measured in kelvin; the two most important for video are daylight at around 5600K and tungsten (indoor) at about 3200K; white balance shows the camera white so it adjusts the other colors.
19. `loc-fdd-subrip-srt`: [SubRip Subtitle format (SRT)](https://www.loc.gov/preservation/digital/formats/fdd/fdd000569.shtml). SubRip (SRT) is a very simple text subtitle format that is not well standardized: a number, a timecode line hours:minutes:seconds,milliseconds with an arrow of two hyphens and >, the text, and a blank line.
20. `mdn-html-video-element`: [<video> HTML video embed element - HTML | MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video). If the poster attribute is not set, nothing is shown until the first frame is available, and then the first frame is shown as the poster frame.
21. `mdn-media-container-formats`: [Media container formats (file types) - Media | MDN](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Containers). A media container is a file format that holds one or more media streams with their metadata so they play together; MP4 is popular because it supports the most-used codecs and is broadly supported.
22. `mdn-web-video-codec-guide`: [Web video codec guide - Media | MDN](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Video_codecs). Video codecs compress the video data into a format that can later be decoded and played or edited; AVC (H.264) is widely used, in MP4 and 3GP containers.
23. `netflix-timed-text-style-guide-english-usa`: [English (USA) Timed Text Style Guide &ndash; Netflix | Partner Help Center](https://partnerhelp.netflixstudios.com/hc/en-us/articles/217350977-English-USA-Timed-Text-Style-Guide). Netflix English (USA) Timed Text Style Guide, sections I.14 (SDH) and II.17 (subtitles), Reading Speed Limits: adult programs up to 20 characters per second, children's programs up to 17 characters per second; 42 characters per line
24. `netflix-timed-text-style-guide-general`: [Timed Text Style Guide: General Requirements &ndash; Netflix | Partner Help Center](https://partnerhelp.netflixstudios.com/hc/en-us/articles/215758617-Timed-Text-Style-Guide-General-Requirements). Netflix Timed Text Style Guide: General Requirements, section 1 Duration: minimum 5/6 of a second per subtitle event (20 frames at 24 fps), maximum 7 seconds per event
25. `nofilmschool-2015-practical-light-primer`: [A Primer on Practical Lights: How Practicals Can Make Your Cinematography Come to Life | No Film School](https://nofilmschool.com/2015/07/practical-light-primer-how-practical-lighting-bring-cinematography-to-life). Practical lights are traditionally defined as any light whose source is in frame; they are one of the few ways cinematographers can motivate artificial light sources.
26. `sarto-2015-awn-eggleston-inside-out`: [Ralph Eggleston Talks ‘Inside Out’ | Animation World Network](https://www.awn.com/animationworld/ralph-eggleston-talks-inside-out). Ralph Eggleston, production designer of Inside Out, interviewed by Dan Sarto (Animation World Network, 2015-05-26): a color script is a shorthand version of the film that covers its emotions in color and light; for Inside Out he painted 500-600 panels, cut to about 200, and moved them like a storyboard, tracking change sequence by sequence
27. `solarin-2021-hyperallergic-art-of-pixar`: [25 Years of Pixar’s Vibrant, Emotional Color Palettes](https://hyperallergic.com/the-art-of-pixar-chronicle-books/). Ayoola Solarin, review of The Art of Pixar 2020 edition (Hyperallergic, 2021-01-14): color scripts map a story's emotional beats so the whole crew sees the vision; Eggleston planned Toy Story's scenes in chalk pastel on long strips of black paper; color scripts were not invented by Eggleston or Pixar, but Pixar became the first studio to make one for each of its films
28. `w3c-css-color-4`: [CSS Color Module Level 4](https://www.w3.org/TR/css-color-4/). CSS Color 4 names predefined color spaces (sRGB, Display P3, ITU-R BT.2020 and more) and says colors in HTML and untagged images are treated as sRGB unless otherwise specified.
29. `w3c-wai-captions-subtitles`: [Captions/Subtitles | Web Accessibility Initiative (WAI) | W3C](https://www.w3.org/WAI/media/av/captions/). Captions are a text version of the speech and non-speech audio needed to understand the content, for people who are Deaf or hard of hearing; subtitles are usually only the spoken audio, often translated; closed captions can be turned off, open captions cannot.
30. `w3c-webvtt1`: [WebVTT: The Web Video Text Tracks Format](https://www.w3.org/TR/webvtt1/). WebVTT is the format for external text tracks used with the HTML track element, for captions or subtitles; a file starts with the string WEBVTT; cue times are written like 00:00:00.000 --> 00:00:04.000; cue settings set the position.
31. `whatwg-html-video-poster`: [HTML Standard](https://html.spec.whatwg.org/multipage/media.html). The video poster attribute gives an image the browser can show while no video data is available; the element shows its poster frame, if any, or else the first frame.
32. `wikipedia-3d-lookup-table`: [3D lookup table - Wikipedia](https://en.wikipedia.org/wiki/3D_lookup_table). 3D LUTs are used for color grading and for mapping one color space to another; a 3D LUT is a lattice of output RGB values indexed by input RGB values, with values in between interpolated.
33. `wikipedia-aspect-ratio-image`: [Aspect ratio (image) - Wikipedia](https://en.wikipedia.org/wiki/Aspect_ratio_(image)). The aspect ratio of an image is its width to its height, written width:height; common ratios are 1.85:1 and 2.39:1 in cinema and 4:3 and 16:9 in television.
34. `wikipedia-blue-hour`: [Blue hour - Wikipedia](https://en.wikipedia.org/wiki/Blue_hour). Blue hour is twilight when the sun is several degrees below the horizon and the remaining light is mostly blue; at mid-latitudes it lasts about 20 to 30 minutes; it has no official definition.
35. `wikipedia-day-for-night`: [Day for night - Wikipedia](https://en.wikipedia.org/wiki/Day_for_night). Day for night simulates a night scene while filming in daylight: the scene is underexposed or darkened in post-production, with a blue tint added, typically about two stops under; the daytime sky can be darkened.
36. `wikipedia-golden-hour-photography`: [Golden hour (photography) - Wikipedia](https://en.wikipedia.org/wiki/Golden_hour_(photography)). Golden hour is shortly after sunrise or before sunset, when daylight is redder and softer and the low sun makes longer shadows; daylight is about 2000 K near sunrise or sunset, 3500 K in golden hour and 5500 K at midday; there is no single sun-angle definition.
37. `wikipedia-speech-balloon`: [Speech balloon - Wikipedia](https://en.wikipedia.org/wiki/Speech_balloon). Balloons are read in the order of the language: left to right in English; stacked balloons are read from the top down; bubbles without tails show a distant or unseen speaker.
38. `winder-producing-animation-2019`: [Producing Animation](https://doi.org/10.1201/9780429490521). Animation pre-production artifacts: visual development, style guide, model sheets and turnarounds, color keys, approval steps, rights and clearances
39. `youtube-help-resolution-aspect-ratio`: [Video resolution & aspect ratios - Computer - YouTube Help](https://support.google.com/youtube/answer/6375112). For the default 16:9 aspect ratio YouTube lists 2160p 3840x2160, 1440p 2560x1440, 1080p 1920x1080 and 720p 1280x720; other shapes get padding to fit the device.
40. `youtube-help-shorts-get-started`: [Get started creating YouTube Shorts - YouTube Help](https://support.google.com/youtube/answer/10059070). YouTube Shorts can be made from vertical videos, at a maximum resolution of 1080p.
41. `youtube-help-upload-encoding-settings`: [YouTube recommended upload encoding settings - YouTube Help](https://support.google.com/youtube/answer/1722171). YouTube recommends an MP4 container and H.264 video; its standard aspect ratio on a computer is 16:9, and the player adapts to vertical or square video.
