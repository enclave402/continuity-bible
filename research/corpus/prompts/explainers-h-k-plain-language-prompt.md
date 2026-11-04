---
id: explainers-h-k-plain-language-prompt
title: "Research prompt: plain-language explainers for light, color, words on screen and delivery (groups H to K)"
kind: prompt
subjects: ["cinematography-language", "research-methods"]
constructs: ["plain-language explainer", "lighting", "color temperature", "color script", "color grade", "design tokens", "captions", "timed text", "safe area", "delivery format", "eighth-grade read check", "safe default"]
evidence: uncited
source_keys: []
origin: "Linear task COA-73 (parent COA-69), written 2026-10-28 by the owner; filled in here 2026-11-04 with the H to K terms and the design-token rule"
origin_title: "Explainers H–K: plain-language help for light, color grade, overlays / captions and delivery (research prompt)"
captured: 2026-11-04
status: reviewed
summary: "The owner's research prompt for help text that a 13-year-old or an adult with no film training can use to choose a kind of light, a grade, words on screen and a delivery format without leaving the tool: for each term, a plain sentence, what it does to the picture, when to pick it, a safe default, a sketch, two beginner mistakes, a source and, for color words, how the choice maps to design tokens, each field under 25 words. Run 2026-11-04; the answer is the card explainers-h-k-plain-language-answers."
source_sha256: a5b88b0935b8a91ae6fc0acb18223c4d0a89dce7e460210e5a2ff04c52a55930
source_words: 403
citations: 0
cited_primary: 0
cited_web: 0
figures: 0
---
# Research prompt: plain-language explainers for light, color, words on screen and delivery (groups H to K)

Paste everything below the line into a research tool or give it to an agent. The answer is filed as a corpus card (`kind: owner-research`), checked against at least one outside source per term (a textbook, a standard, a style guide or maker documentation), read-checked at or below the repo's grade limit, and dry-run by a fresh agent playing a 13-year-old who picks a light regime, a grade and a bubble reading speed for one scene, using only the explainers and a sample token file (`docs/2-how-to/HOW-TO-INGEST-RESEARCH.md`). The entries live in `scripts/film-terms.v1.json` and the page built from it, `docs/3-reference/FILM-TERMS-GLOSSARY.md`. The record of the run is `docs/3-reference/LIGHT-COLOR-CAPTIONS-AND-DELIVERY-EXPLAINERS-H-K.md`.

---

You are writing help text for a free tool that 13-year-olds and adults with no film training use to plan short animated films. For each term in this list:

**[H] Light:** key light, fill light, rim / back light, practicals, color temperature (kelvin), golden hour, blue hour, day-for-night, and the tool's kind-of-light field (lighting regime).

**[I] Color:** color script, grade, saturation, contrast, lift / gamma / gain, LUT, color space, design-token name.

**[J] Words on screen (overlay / text track):** overlay, kind of words (bubble, thought, caption, lower third, title), speech balloon, balloon tail, caption, caption file (SRT / WebVTT), title-safe area, reading speed in words a second, reading speed in characters a second (CPS), where the words sit (anchor), when they show (in and out), speaker, words pointer (text_ref).

**[K] Delivery:** aspect ratio, resolution, codec, container, poster frame, still or video.

Write: (1) a one-sentence plain explanation at a 6th–8th grade reading level, with no other jargon (if you must use another term, explain it in the same sentence); (2) "what it does to the picture": one sentence a beginner can picture; (3) "when to pick it": one sentence with an everyday example; (4) "if you're not sure": the safe default value and why; (5) a simple sketch description, i.e. what a tiny diagram or example frame should show, so we can draw it; (6) common beginner mistakes, max 2; (7) the source you relied on; (8) for every color word, and for light words that name a color: how the choice maps to a project's design tokens, since the bible never stores hex values. Keep each field under 25 words. Never assume the reader knows any camera words.
