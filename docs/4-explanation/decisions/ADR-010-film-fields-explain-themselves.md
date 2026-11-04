---
title: ADR-010 Every film field explains itself: one glossary, plain help where you type, presets, sketches and an eighth-grade dry run
doc_id: adr-010-film-fields-explain-themselves
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/decisions/ADR-010-film-fields-explain-themselves.md
status: active
last_reviewed: 2026-11-04
canonical: true
what: The decision to make every film field explain itself, in the schema, in a guided mode, in every error and in a glossary with a sketch per word.
why: The film fields of ADR-009 use camera and editing words a beginner does not know. Without help in the tool, a beginner needs another app or a search engine, and guesses.
how: Read Decision for what was built. Read The eighth-grade dry run for what a beginner got stuck on, and the fix for each.
next: Run node scripts/plan-film.mjs --ask and plan one shot.
---

# ADR-010: every film field explains itself

**Status:** accepted, 2026-11-04.
**Task:** COA-74. Parent: COA-69 (the film fields, [ADR-009](ADR-009-motion-cinematography-and-overlays.md)). Uses the explainer research of COA-71 (groups A to D, done); COA-73 (H to K) checked its groups on 2026-11-04 ([record](../../3-reference/LIGHT-COLOR-CAPTIONS-AND-DELIVERY-EXPLAINERS-H-K.md)); COA-72 (E to G) is still open, see *What it does not do yet*.

## Context

[ADR-009](ADR-009-motion-cinematography-and-overlays.md) added film fields to the shot sheet: the camera, the clock, the light, the color and the words on screen. They use trade words: azimuth, focus band, motion cadence, transition, lift. This repo's rule is that an eighth grader can use every feature (AGENTS.md, Ethos 1 and 4). A reviewed explainer page covered 73 of the camera words (COA-71). Nothing tied a field to its explainer, the timing, light, color and caption words had no explainer, an error such as `$.scenes.a.shots[0].camera.elevation_deg: expected number, got string` named no word and no fix, and there was no guided way to fill the fields. A beginner still needed another tool to plan a film.

## Decision

Six parts, each one built and checked by a script.

| Part | What it is | Where |
|---|---|---|
| 1. One glossary | Every film word is one entry of `scripts/film-terms.v1.json`: `plain`, `does_to_picture`, `when_to_pick`, `safe_default`, `feels_like` (time words), `sketch`, `mistakes`, `source`, `source_keys`, `status`. Choices have their own plain line, and the plain phrases a beginner might type (`answers`, `says`). The page [FILM-TERMS-GLOSSARY.md](../../3-reference/FILM-TERMS-GLOSSARY.md) is built from it. | `scripts/film-terms.v1.json`, its schema, `scripts/film-glossary.mjs` |
| 2. Help where you type | Every film field of the shot sheet and the registry names its term with `x-term`, and its `description` starts with that term's plain sentence. A field with named choices lists them with `x-value-terms`. | `scripts/shot-sheet.v1.schema.json`, `scripts/character-registry.v1.schema.json` |
| 3. A guided mode | `node scripts/plan-film.mjs --ask` asks the glossary's questions in order. Before each one it shows the plain sentence and the safe answer. It reads plain answers (`15 down`, `close`, `160 cm`, `48 frames`, `crossfade`, `make it look tiny`) and says how it read each one. `--explain <word>` and `--looks` answer without a question. | `scripts/plan-film.mjs`, `scripts/film-terms.mjs` |
| 4. Errors in plain words | A schema problem on a film field names the term, says what it means, gives the one fix, and the safe answer. It reads the wrong value the way the guided mode would and offers the value meant (`"15 down"` gives `-15`; `540` in a 0 to 1 field gives `0.5` of a 1080 frame; `"dolly in"` gives `push-in`; a field in the wrong block, such as `lens`, gives `camera.lens_equiv_mm`). Other fields keep their old messages. | `explainSchemaProblem` in `scripts/film-terms.mjs`, called by `scripts/lib.mjs` and `scripts/film-shot-list.mjs` |
| 5. Presets, not numbers | Thirteen named looks (`toy-town`, `feel-small`, `heart-to-heart`, `dream` and more) in `scripts/film-presets.v1.json`. Each lists the values it sets, the term behind each, and why. A shot writes `"preset": "toy-town"`; the gate fills the values in under the shot's own before any check. | `scripts/film-presets.v1.json`, `withPresets` |
| 6. A sketch per word | 109 small diagrams, one per term, drawn from numbers by `scripts/film-sketches.mjs`. No film stills. | `docs/3-reference/assets/film-terms/` |

`node scripts/film-glossary.mjs --check` runs in `npm run verify`. It fails when a film field names no term, when its help no longer starts with the term's plain sentence, when a term cites a source that is not in `research/SOURCES.json`, when an entry reads above the grade limit, when a guided question names a field the schema does not have, when a preset sets a value the schema refuses (or a shot's length or timecode), and when the page or a sketch is stale. `test/film-terms.test.mjs` plants each mistake.

**What we do beyond the standard.** The usual practice is a glossary page and tooltips. Four things go further:

1. **One home, checked.** The schema's help text and the glossary cannot drift apart: a script compares them. The A to D explainer page now links to the glossary instead of keeping a second copy.
2. **The error reads the mistake.** The validator does not only say a value is wrong: it reads the value as a beginner meant it and offers the fix.
3. **Never misread in silence.** Every plain answer is echoed with how it was read (`→ -15 (down is minus)`), a positive elevation reminds that up is plus, and a phone's real lens number gets a warning. This is the lesson of the ADR-004 dry run, where `--ask` dropped answers it could not read.
4. **The beginner test is part of the decision.** A fresh agent playing a 13-year-old planned a 30-second scene with these tools alone, before merge. Every stuck point became a fix, recorded below.

**Why presets are data.** A preset is a look, not code: what it sets and why are facts a reader checks. Data keeps them in one file, lets the glossary page print them, and lets a test check each value against the schema.

**Why a preset never sets a shot's length or timecode.** Those place a shot in the cut, and they belong to that shot. A preset that set them would make every shot of that look the same length.

## The eighth-grade dry run

**How it was run.** On 2026-11-04 a fresh agent (a different model from the one that built the tools) played a 13-year-old who knows no film words. It worked in a throwaway copy of the repo and could use only `plan-film.mjs` (`--ask`, `--explain`, `--looks`), `check.mjs`, `compile-shot.mjs`, the glossary page, the short-film how-to page and a text editor on the shot sheet and the copy file. No code, schemas or web. The task: a 30-second porch scene, at least 5 shots, one caption and two speech bubbles, one shot that looks like a toy town and one that feels sad, ending with a passing check. It also made seven scripted beginner mistakes on purpose (below).

**Run 1 result.** It finished: 6 shots, 30 s against a 30 s target, one caption, two bubbles, and `check.mjs` passed. It rated the error messages 5 of 5 and the safe answers 4 of 5. It also logged 17 places where it got stuck or the tool misread it. Each one became a fix:

| # | Where it got stuck (its words, shortened) | Fix |
|---|---|---|
| 1 | "the sun is going down" became `day-hard` (from the word sun) | evening phrases now mean `golden-hour`; the lone word sun no longer picks a light; an evening scene offers `golden-hour` as its safe answer (`default_when`) |
| 2 | "small and lonely" picked Toy town | a look's score now adds up every phrase that matches, one word counted once; "look small" left Toy town's phrases; Small and alone got "lonely", "by herself" and more |
| 3 | after a wrong look, the next question was not clear | the re-ask is its own line: "Which look, then? Type its name ..." |
| 4, 9 | a look still asked 16 questions; nothing said you can skip | a picked look asks "Keep every value it sets?" and then asks only what it leaves open; `rest` takes the safe answers for the rest of a shot; the look step says how many questions come without one |
| 5 | lens `6` was kept, with "see 35 mm-equivalent" and no page | a number that is allowed but often a mistake now asks "Keep 6?" before it is kept, and the warning names the usual numbers (24 wide, 50 normal, 85 close); the gate prints a gap for it |
| 6 | `15` was kept as up | a positive elevation without the word up asks first: "15 means tipped 15 degrees UP ... Keep 15?" |
| 7 | the questions led with film words | each question now leads with the plain question; the film word follows on its own line ("Film word: Azimuth ...") |
| 8 | Toy town said "as the task brief asks" and UNVERIFIED | reworded: "Not checked yet (UNVERIFIED): no source we checked says ..." |
| 10 | it typed the words when asked who speaks, and had to type them again | an answer that looks like words (three or more, or ending in a full stop) is kept for the words question, and the speaker is asked again |
| 11 | a plain "Sam" in the action line was not caught until the checker | names typed in the action line or in the words become tokens at once, and the tool says so |
| 12 | "Add the copy file to token_sources" with no way to do it | the tool offers to add it (Enter = yes) and writes the registry; it also says when a new copy file needs `git add` |
| 13 | one Enter at "Plan another shot?" ended the run | while the shots add up to less than the target, Enter means yes; `done` stops; the last lines say how to carry on later |
| 14 | both bubbles went to `above-left` | the second bubble in a shot goes to the other side, and two bubbles in one place at one time get a warning |
| 15 | a gap about "the story's scene file" was a mystery | the gap names the file, says it is where the story's words live, and that it is fine while planning |
| 16 | daylight in an evening scene passed with no word | the gate prints a gap when the light does not fit the time of day (the term's `clashes` data) |
| 17 | the summary showed only field names | each shot is first shown in plain words, one line per value, with the choice's name |

Words it did not know, which led to the plain-first questions and the inline explanations: Dutch angle, azimuth, elevation, focus band, blur falloff, easing, time scale, ones and twos, lighting regime, key light, surface, anchor, text_ref, token, preset.

**The scripted beginner mistakes.** Seven mistakes were made on purpose. `test/film-terms.test.mjs` replays them, and more, on every run.

| # | Mistake | What the tool said (shortened) | Enough to fix it? |
|---|---|---|---|
| 1 | typed `15`, meaning tipped down | "15 means 15 degrees up. For down, type -15" (a note) | partly; now it asks before keeping it |
| 2 | typed `6` for the lens (a phone's number) | a note about phone lens numbers | partly; now it asks, and the gate prints a gap |
| 3 | typed "make it look tiny" at the shot size | "not one of the usual words ... That sounds like the look Toy town" | yes |
| 4 | typed `crossfade` | "→ dissolve (crossfade means dissolve)" | yes |
| 5 | typed `Chloe` as the speaker | "→ {{chloe-jenkins}} (names are always written as tokens)" | yes |
| 6a | wrote `"15 down"` in the sheet by hand | "words in quotes, but it takes a number ... Fix: Write -15 with no quotes (down is minus)" | yes |
| 6b | wrote `"text": "..."` in an overlay that had a `text_ref` | "Did you mean text_ref? Fix: rename it" | partly; now it says text_ref is already set, so delete text, and the words live in the copy file |
| 6c | set the focus band to `540` | "a share of the frame from 0 to 1, not pixels. 540 px of a 1080 px frame is 0.5" | yes |
| 7 | wrote the preset `toy-towm` | "Did you mean toy-town (Toy town)?" | yes |

**Run 2, after the fixes.** A second fresh agent, again a 13-year-old with only the tools, planned a different scene: a 30-second kitchen scene with a close look at a note, a tense shot and a dream shot, a caption and two bubbles. It drove the guided mode as a real interactive program. It finished: 7 shots, 30 s of 30 s ("right on time"), and `check.mjs` passed. It made seven new scripted mistakes; the message alone was enough to fix six of them:

| # | Mistake | What the tool said (shortened) | Enough? |
|---|---|---|---|
| 1 | `20`, meaning tipped down | "20 means tipped 20 degrees UP, looking up. For down, type -20 ... Keep 20?" | yes |
| 2 | `4` for the lens | "4 looks like a real lens number from a phone ... 24 is wide, 50 is normal and 85 is close. Keep 4?" | yes |
| 3 | the bubble's words typed as the speaker | "That looks like the words, not who says them. They are kept for the next question." | yes |
| 4 | `Theo reads the note` as the action | "→ {{theo-vance}} reads the note (names are written as tokens)" | yes |
| 5 | "the lamp is on and it's dark outside" as the light | "could mean interior-practical or night-practical", plus a wrong look hint | partly |
| 6 | azimuth `-30`, transition `"fade out"`, scale `"87:1"`, by hand | "Did you mean 330?", "Did you mean fade?", "Write 1:87" | yes |
| 7 | preset `"dreamy"` | "Did you mean dream (Dreamy)?" | yes |

It rated the checker's messages 5 of 5 and the questions and the safe answers 4 of 5. Its smaller stuck points were fixed the same day, each with a test:

| Where it got stuck | Fix |
|---|---|
| `?` did nothing at the surface question and the words question | `?` explains at every step |
| the surface defaulted to the product card (the sheet's last scene) | the default is the story's own surface; product cards and covers are marked "not part of the story" |
| "a key of your cards' story_days" meant nothing, and the days were not listed | "Which day of the story is it?", with each day and its label from the cards |
| "the note" and "close" were refused at the shot size | each choice is listed on its own line with its plain sentence, and plain phrases like "the note" and "close" are understood |
| "tense", "nervous", "something is about to happen" matched no look | Slow realization now says it builds tension and answers to those words; Panic answers to "nervous" |
| an insert got 4 s, while its help said 2 to 3 | an insert's safe length is 2 s and an establishing shot's is 3 (`default_when`) |
| "lamp is on and dark outside" was ambiguous, and drew a look hint | lamp light in the dark reads as night-practical; the choices in a "could mean" line are said in plain words; looks are hinted only where a look is picked |
| the plain summary showed the transition and the blur twice, and called soft blur "dreamy" | each line now says which one (in, out); soft is "fades gently" |
| a caption's out time came out 1 s after it came in, for 3 words | the shortest time any words stay up is now 1.5 s, the DCMP's floor of 1 s and 10 frames rounded up (finding `ftcs-05`) |
| the action named Theo, who was not listed in the shot | the tool offers to add anyone the action names |

One point it raised is outside these fields and is now its own task: the compiled block prints the CAMERA and TIMING lines but not the scene's light or grade (COA-371).

**Verdict.** Both beginners finished a 30-second scene with only the tools, and the gate passed. Every stuck point from either run is fixed and has a test. This is the eighth-grade dry run that ADR-004's practice asks for before merge.

## The sketches were checked by a second reader

The sketches are drawn by `scripts/film-sketches.mjs` from numbers: 15 kinds of drawing (side view, top view, shot frame, focus band, lens wedge, distortion grid, cube, timeline, curve, cards, words on screen, tone, shapes to scale, camera moves, light), each fed the term's own values. What can be computed is tested in `test/film-sketches.test.mjs`: the lens wedges are drawn at `2 × atan(36 / 2f)` (73.7, 39.6 and 23.9 degrees for 24, 50 and 85 mm), the easing curves come from the real functions, barrel and pincushion use `r' = r(1 + k r²)` with the right sign, frame shapes are to scale, 24 frames make one second, and each sketch's alt text is its entry's `sketch_shows`. No sketch holds a film still, a raster or a link.

A second reader, a different model from the one that drew them, then checked all 109 against their captions and meanings, on rendered contact sheets. It found nothing wrong or misleading. It checked by name: lens wedges, the signs of the up and down angles, azimuth (90 is the subject's own left), where each shot size cuts the body, barrel against pincushion, perspective against orthographic, the focus band's 0 at the bottom, ones against twos, the dissolve's overlap, the easing curves, the frame shapes and the rule-of-thirds lines. It listed eight small points; six were fixed: a clipped label on headroom (now "eyes on the 1/3 line" under the frame), a bracket at the edge of focus band height, an unpointed "sharp" on blur falloff, "roll forward" on camera move (now "move forward", since roll is the Dutch angle; the term's plain words changed with it), "front left" on key light (now "frame left"), and a bare `{{id}}` on speaker (now labeled as the name, written as a token). Two were left as they are, being correct: the 25 mm and 50 mm wedges on lens-equivalent look different in size only because the two cameras sit apart, and the figures on focal plane are small but readable.

The sketch maker also flagged one entry, which was then fixed: T-stop said the blur is the same as at the f-stop; it is about the same (see *Changes to the A to D words*).

## Changes to the A to D words

The 73 entries moved from the A to D page into the glossary data word for word, with two fixes:

- **Projection**, plain words: read at grade 8.22 by `scripts/reading-grade.mjs`, above the limit. Now: "Perspective means far things look smaller, as they do to your eyes. Orthographic means things keep the same size however far away they are. Isometric is one tipped orthographic view." (grade 7.48 for the whole entry).
- **T-stop**, on the picture and the sketch: it said the blur "is the same" as the f-stop's. The sketch maker flagged that a lens set to T2.8 has a slightly lower f-number, so the blur is close, not equal. Now: "The blur is about the same as at the same f-stop", and the sketch shows an about-equals sign.

## What this does for the two masters

- **Master 1, the story:** whoever plans a film for a story can fill every film field without knowing film words, and every caption stays up long enough to read.
- **Master 2, the framework:** any adopter gets the glossary, the guided mode, the plain errors and the presets. The words live in data, so an adopter can add a term or a look without touching code.

## What it does not do yet

- **Groups E to G are first drafts.** (Groups H to K were checked by COA-73 on 2026-11-04: [record](../../3-reference/LIGHT-COLOR-CAPTIONS-AND-DELIVERY-EXPLAINERS-H-K.md).) The time, editing, scale, light, color, caption and delivery entries were written for this task in the same plain words. Where a checked source backs them (reading speed, timecode, the edit list, ones and twos, the color script, caption timing), they cite it. The rest say UNVERIFIED and name the task that will research them: COA-72 (E to G) and COA-73 (H to K). Those tasks now write into `scripts/film-terms.v1.json`.
- **Toy town's long lens and four-times speed** are in the task brief, not in a checked source. The preset says so.
- **The compiled block does not print the light or the grade yet.** The gate checks them; `compile-shot.mjs` does not say them in the prompt. That is COA-371.
- **No reader panel yet.** Like the A to D page, no panel of real readers has gone through the entries line by line.

## Alternatives we did not take

- **Help only on a docs page.** A beginner fills a field in a file or at a prompt, not on a docs page. The help has to be where the value is typed, and in the error.
- **Hand-written schema help.** It would drift from the glossary at the first edit. A check that the two start the same is cheap.
- **A free-form chat helper.** It would need another model, and answers would differ run to run. Fixed plain words and a fixed parser give the same answer every time.
- **Stills from films as examples.** Their rights are not ours, and they show one film's look, not the idea. Drawn diagrams show the idea and can be checked against their numbers.

## Sources

The entries cite their sources one by one; the list is at the end of the [glossary](../../3-reference/FILM-TERMS-GLOSSARY.md). [Reading grade](../concepts/READING-GRADE.md): `scripts/reading-grade.mjs` (Flesch-Kincaid), limit from `scripts/self-explaining.config.json`.
