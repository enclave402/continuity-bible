---
title: Time, editing and scale explainers, groups E to G
doc_id: ref-time-editing-scale-explainers-e-g
triadic_leg: diataxis
diataxis_mode: lookup
canonical_path: docs/3-reference/TIME-EDITING-AND-SCALE-EXPLAINERS-E-G.md
status: active
last_reviewed: 2026-11-04
canonical: true
what: The record of how the 19 film words for time, editing, scale and staging were researched, read-checked and dry-run, with a link to each entry.
why: The entries live in the film terms glossary, so each word has one home. This page keeps the proof behind them, and the timing test a beginner passed with them.
how: To read a term, follow its link to the glossary. To see how the entries were checked, read the last section.
next: Open the film terms glossary, docs/3-reference/FILM-TERMS-GLOSSARY.md, and read the Time scale entry.
---

# Time, editing and scale explainers, groups E to G

> **[Amnesiac](../4-explanation/concepts/SELF-EXPLAINING-PART.md) landing.** You are planning a short film and a field asks how fast, how long, how it joins the next shot, or how big the world is. You do not need to know any film words. The entries live in the [film terms glossary](FILM-TERMS-GLOSSARY.md), each with a small sketch and the field it fills. This page is the record of how these 19 were made and checked.

## Where the entries are

Every entry is one item of `scripts/film-terms.v1.json`, the glossary data. The glossary page is built from it. This page links to them instead of keeping a second copy ([one home for each fact](../4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md)).

- **[E] Time and motion:** [Frame rate (fps)](FILM-TERMS-GLOSSARY.md#frame-rate) · [Shutter angle (motion blur)](FILM-TERMS-GLOSSARY.md#shutter-angle) · [Ones, twos and threes (motion cadence)](FILM-TERMS-GLOSSARY.md#motion-cadence) · [Time scale (time-lapse and slow motion)](FILM-TERMS-GLOSSARY.md#time-scale) · [Time-lapse](FILM-TERMS-GLOSSARY.md#time-lapse) · [Speed ramp (a speed change in one shot)](FILM-TERMS-GLOSSARY.md#speed-ramp)
- **[F] Editing:** [Shot length (duration)](FILM-TERMS-GLOSSARY.md#shot-length) · [Average shot length (ASL)](FILM-TERMS-GLOSSARY.md#average-shot-length) · [Timecode](FILM-TERMS-GLOSSARY.md#timecode) · [Transition (cut, dissolve, fade)](FILM-TERMS-GLOSSARY.md#transition) · [Transition length](FILM-TERMS-GLOSSARY.md#transition-length) · [Cut order (edit decision list, EDL)](FILM-TERMS-GLOSSARY.md#edit-order) · [Animatic (timed storyboard)](FILM-TERMS-GLOSSARY.md#animatic) · [Target runtime](FILM-TERMS-GLOSSARY.md#runtime)
- **[G] Scale and staging:** [Model scale (scene scale)](FILM-TERMS-GLOSSARY.md#scene-scale) · [Figure height (how tall people are in the world)](FILM-TERMS-GLOSSARY.md#figure-height) · [Forced perspective](FILM-TERMS-GLOSSARY.md#forced-perspective) · [Smallest subject size (pixels)](FILM-TERMS-GLOSSARY.md#min-subject-size) · [Blocking (where people stand and move)](FILM-TERMS-GLOSSARY.md#blocking)

The raw research run that produced these words is `research/corpus/explainers-e-g-plain-language-answers.md`. The prompt it answered is `research/corpus/prompts/explainers-e-g-plain-language-prompt.md`.

## How it feels to watch

Timing is felt more than it is seen, so each word in groups E to G has one more line than the others: **How it feels to watch**, the viewer's side of the choice in a sentence or two. It sits next to **Feels like**, which gives a time or a size in everyday terms ("4 seconds is about one slow breath").

- **The field.** `feels_to_watch` in `scripts/film-terms.v1.schema.json`. The glossary page prints it, and the read check scores it with the rest of the entry.
- **The check.** `node scripts/film-glossary.mjs --check` fails a word in group E, F or G with no such line (`groups.E.needs`, `groups.F.needs` and `groups.G.needs` in the glossary data). A test removes one and checks that the failure names it.

## Speed and size: the toy look

Two checked sources point the same way, so the entries say it plainly: speed tells the eye how big a thing is.

- **Faster looks smaller.** Video of a real place, run faster than it was filmed, looks more like a model (Wikipedia, Miniature faking; finding `efg-05`).
- **Slower looks bigger.** Model makers film a model slowed down by the square root of its scale number, so it looks full size: 6 times for a 1:36 model (cinematographers on the Cinematography Mailing List; `efg-06`).
- **What the entries say.** For a toy look, a time scale of about 4 in every shot, people too. The square-root rule run backward puts the top of the useful range near 9 for 1:87; the 4 is this repo's pick inside it. A time-lapse is a much bigger speed-up, for time passing, and still gets 30. Slow motion breaks the toy look, even for a big moment: hold the shot longer instead. The toy-town preset's speed now cites these sources, and a test keeps it above 1 and at most the square root of its scale.

## How this page was checked

- **Sources.** 21 sources were loaded by `node scripts/research/verify.mjs` on 2026-11-04 and recorded in `research/SOURCES.json`: a peer-reviewed study of 160 films (Cutting and others 2011, read in full through Europe PMC, since the PMC page sat behind a bot check), a camera maker's teaching page (RED), a cinematographers' mailing list, a TV industry body (Thinkbox), a camera maker's summary of a CCTV standard (TP-Link, DORI) and 16 Wikipedia pages. Eight more were already there (the edit list, timecode, ones and twos, tilt-shift), so the 19 entries cite 29 sources. Adobe's help pages refused automated reads (HTTP 403), and the Apple guide page served only its menu, so neither is cited. Eighteen checked findings are in `research/FINDINGS.jsonl` (`efg-01` to `efg-18`). All 19 entries are `sourced`; none is left UNVERIFIED (counted by script from `scripts/film-terms.v1.json`, 2026-11-04). `node scripts/research/ask.mjs "readability check for COA-72"` returns `rgrs-01` first: the [Flesch-Kincaid](../4-explanation/concepts/READING-GRADE.md) grade, with its limit in config, is the measure used below.
- **Read check.** `node scripts/film-glossary.mjs --check` scores each entry on its own with `scripts/reading-grade.mjs` ([reading grade](../4-explanation/concepts/READING-GRADE.md), limit 8.0). Worst E to G entry on 2026-11-04: grade 5.2 (Animatic). The machine's audit script (`audit_post.py`, ceiling 8.9) gave a worst of 4.3 (Animatic, Blocking). The longest field is 24 words, under the prompt's 25.
- **Sketches.** Eight sketches are new, one per new term, and *Smallest subject size* was redrawn at its new safe value. Each is drawn from numbers by `scripts/film-sketches.mjs`, and the math is tested: exposure is angle / 360 / fps (1/192, 1/48 and 1/32 s at 24 fps), a figure is its real height over the scale (175 cm is 20 mm at 1:87 and 11 mm at 1:160), forced perspective uses similar triangles, and the speed ramp eases in and out. A second model checked all nine on a rendered contact sheet: five passed. Four were fixed the same day: *Speed ramp* (the slow-motion label moved clear of the curve), *Animatic* (the sound runs the full length), *Forced perspective* (the view lines are drawn on top, so both reach the big house's base; the camera stands on a tripod; the stand label moved off the line) and *Blocking* (two lettered people, a key for the X marks and the move numbers, and fainter camera lines). Small points were taken too: a key on the shutter discs, the average written on its bracket, and the real height on the figure ruler.
- **The reference timing came first.** The dry run had to match a reference timing within a tolerance written before the run. That reference is `examples/motion/timing-dry-run.reference.v1.json`: the brief, the timing an editor would give each of the six shots with a reason, and every band. It was committed and pushed (`39624c2`) before the first run, with its scorer, `scripts/film-timing-match.mjs`. A shot's length passes within 1.5 seconds or 40 percent of the reference, whichever is wider. The total passes from 29 to 31 seconds. Each time scale has its own range, such as 2 to 10 for a toy-look shot and 10 to 600 for a time-lapse. Each join has the kinds it allows. Ones or twos is recorded but not scored. `test/film-timing-match.test.mjs` checks that the reference holds together and that the scorer catches each kind of miss.
- **Eighth-grade dry run 1.** On 2026-11-04 a fresh agent (a different model from the one that wrote the entries) played a 13-year-old. It read only the E to G part of the glossary and the brief. The task was a 30-second film of a real town made to look like a model railway: six shots, from a time-lapse dawn over the town to a hug on the platform and a time-lapse dusk that ends on black. It set the frame rate, the scale, and each shot's length, time scale, ones or twos and joins. Result: **26 of 27 items inside their band** (`examples/motion/timing-dry-run.run-1.json`). The one miss: the girl stepping off the train got a time scale of 1.5, against a band of 2 to 10. It rated finding entries 3 of 5, the **Not sure?** lines 4 and the **How it feels to watch** lines 3. Each place it got stuck became a fix the same day:

| # | Where it got stuck (shortened) | Fix |
|---|---|---|
| 1 | "A little above 1 makes a real place look like toys" read as 1.5: the one miss | *Time scale*: "About 4 for a toy look", and "A toy look: about 4 in every shot, people too." |
| 2 | "A time-lapse on a talking character, so lips and steps race too" made it slow the girl down | *Time-lapse*: the warning now names only someone who talks |
| 3 | 4 for the toy look or 30 for a time-lapse, on the dawn and dusk shots; the source line's "about 9 at most" read as a cap | *Time scale*: "A time-lapse still gets 30"; its source line says the 9 is the top of the toy speed-up, and a time-lapse is a bigger one |
| 4 | "Establishing shots 2 to 3" against "the clouds need time to move"; "establishing shot" and "insert" were words it did not know | *Shot length* explains both in place ("An opening wide shot", "A close look at one thing"); *Time-lapse*: "needs longer than a plain opening shot" |
| 5 | Ones or twos, for a filmed place that is not drawn | *Ones, twos and threes*: a filmed place moves on ones |
| 6 | One length for a shot with a dissolve in and a fade out | *Transition length*: "One number covers both ends of a shot" |
| 7 | Words it did not know: degrees, held poses | *Shutter angle*: "a slice of a circle: half the circle (180 degrees)"; the stepped choice: "the picture freezes in one pose, then jumps to the next", in the glossary and the shot sheet schema |
| 8 | How to write the scale | *Model scale*: "write 1:87" |

- **Eighth-grade dry run 2.** The same day a second fresh agent (again a different model from the writer) did the same task after the fixes. It chose 24 fps and 1:87; a time scale of 30 for the dawn and dusk, quoting "A time-lapse still gets 30", and 4 for the other four shots, quoting "about 4 in every shot, people too". It kept the hug at 4 because of the toy-look warning, and gave it 8 seconds. Lengths 4, 4, 4, 2, 8 and 8 made 30 seconds. It faded in, cut, dissolved to the dusk and faded out, each in 1 second. Result: **27 of 27 items inside their band** (`examples/motion/timing-dry-run.run-2.json`); a test keeps both runs scoring as written here. It rated finding entries 4, the **Not sure?** lines 5 and the **How it feels to watch** lines 3. Three of its points were fixed: the slow-motion warning now says "even for a big moment ... hold the shot longer instead", since "Slow feels huge and heavy" pulled it toward slow motion for the hug; "footage" became "a filmed place, not a drawing"; and a shot with two different joins uses the longer length. Left as is: whether a dissolve's overlap counts toward the total runtime (not settled here); a worked six-shot example (the [short-film how-to](../2-how-to/HOW-TO-PLAN-A-SHORT-FILM.md) walks one through); and the **Fills** line's words, which the top of the glossary page explains and the run did not see.
- **Changed safe values.** *Smallest subject size* is now 216 pixels on a 1080 frame (one fifth), up from 180: the camera standard's level for telling who someone is (125 pixels a meter) is about 219 pixels for a grown-up 175 cm tall. The example film `examples/motion/shot-sheet.json` still sets 180; that is its own choice, and the gate only asks someone to look. *Shot length* now says inserts take 2 seconds or less, as the *Insert* entry does, not 2 to 3.
- **Not yet run.** No simulated or human readers have reviewed these words line by line (the owner's reader-panel process). Until that runs, every entry is a draft for readers: `DRAFT - not yet reader panel`.
