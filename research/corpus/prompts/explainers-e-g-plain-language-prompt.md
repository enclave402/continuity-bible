---
id: explainers-e-g-plain-language-prompt
title: "Research prompt: plain-language explainers for time and motion, editing, and scale and staging (groups E to G)"
kind: prompt
subjects: ["cinematography-language", "research-methods"]
constructs: ["plain-language explainer", "frame rate", "shutter angle", "motion cadence", "time-lapse", "speed ramp", "time scale", "shot length", "average shot length", "timecode", "edit decision list", "animatic", "transition", "model scale", "figure height", "forced perspective", "blocking", "how it feels to watch", "eighth-grade read check", "safe default"]
evidence: uncited
source_keys: []
origin: "Linear task COA-72 (parent COA-69), written 2026-10-28 by the owner; filled in here 2026-11-04 with the E to G terms and the how-it-feels field"
origin_title: "Explainers E–G: plain-language help for frame rate, timing, editing and scale (research prompt)"
captured: 2026-11-04
status: reviewed
summary: "The owner's research prompt for help text that a 13-year-old or an adult with no film training can use to choose a frame rate, a speed, shot lengths, joins, a model scale and where people stand, without leaving the tool: for each term, a plain sentence, what it does to the picture, when to pick it, a safe default, a sketch, two beginner mistakes, a source and how it feels to watch, each field under 25 words. Run 2026-11-04; the answer is the card explainers-e-g-plain-language-answers."
source_sha256: 958bbf4b95008e3745f5267880026448df71d0e97780630d956bb6d21a0ef7f5
source_words: 372
citations: 0
cited_primary: 0
cited_web: 0
figures: 0
---
# Research prompt: plain-language explainers for time and motion, editing, and scale and staging (groups E to G)

Paste everything below the line into a research tool or give it to an agent. The answer is filed as a corpus card (`kind: owner-research`), checked against at least one outside source per term (a textbook, a study, a standard, maker documentation or a reference page), read-checked at or below the repo's grade limit, and dry-run by a fresh agent playing a 13-year-old (`docs/2-how-to/HOW-TO-INGEST-RESEARCH.md`). In the dry run the beginner sets the speed and the shot lengths of a 30-second miniature scene using only the explainers, and the result is scored against a reference timing and a tolerance written before the run (`examples/motion/timing-dry-run.reference.v1.json`, scored by `scripts/film-timing-match.mjs`). The entries live in `scripts/film-terms.v1.json` and the page built from it, `docs/3-reference/FILM-TERMS-GLOSSARY.md`. The record of the run is `docs/3-reference/TIME-EDITING-AND-SCALE-EXPLAINERS-E-G.md`.

---

You are writing help text for a free tool that 13-year-olds and adults with no film training use to plan short animated films. For each term in this list:

**[E] Time and motion:** frame rate, shutter angle, ones / twos (motion cadence), time-lapse, speed ramp, time scale.

**[F] Editing:** shot duration (shot length), average shot length (ASL), timecode, edit decision list (EDL, cut order), animatic, transitions (cut, dissolve, fade, wipe, whip, match cut, smash cut) and how long they last, target runtime.

**[G] Scale and staging:** model scale, figure height, forced perspective, smallest subject size on screen, blocking.

Write: (1) a one-sentence plain explanation at a 6th–8th grade reading level, with no other jargon (if you must use another term, explain it in the same sentence); (2) "what it does to the picture": one sentence a beginner can picture; (3) "when to pick it": one sentence with an everyday example; (4) "if you're not sure": the safe default value and why; (5) a simple sketch description, i.e. what a tiny diagram or example frame should show, so we can draw it; (6) common beginner mistakes, max 2; (7) the source you relied on; (8) "how it feels to watch": the viewer's experience in one plain sentence, since timing choices are felt more than seen. Keep each field under 25 words. Never assume the reader knows any camera words.
