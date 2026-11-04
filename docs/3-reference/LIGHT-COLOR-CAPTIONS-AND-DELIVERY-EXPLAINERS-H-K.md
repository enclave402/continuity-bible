---
title: Light, color, captions and delivery explainers, groups H to K
doc_id: ref-light-color-captions-delivery-explainers-h-k
triadic_leg: diataxis
diataxis_mode: lookup
canonical_path: docs/3-reference/LIGHT-COLOR-CAPTIONS-AND-DELIVERY-EXPLAINERS-H-K.md
status: active
last_reviewed: 2026-11-04
canonical: true
what: The record of how the 38 film words for light, color, words on screen and delivery were researched, read-checked and dry-run, with a link to each entry.
why: The entries live in the film terms glossary, so each word has one home. This page keeps the proof behind them, and says how color choices map to design tokens.
how: To read a term, follow its link to the glossary. To see how the entries were checked, read the last section.
next: Open the film terms glossary, docs/3-reference/FILM-TERMS-GLOSSARY.md, and read the Kind of light entry.
---

# Light, color, captions and delivery explainers, groups H to K

> **[Amnesiac](../4-explanation/concepts/SELF-EXPLAINING-PART.md) landing.** You are planning a short film and a field asks for a kind of light, a color look, a speech bubble or a file format. You do not need to know any film words. The entries live in the [film terms glossary](FILM-TERMS-GLOSSARY.md), each with a small sketch and the field it fills. This page is the record of how these 38 were made and checked.

## Where the entries are

Every entry is one item of `scripts/film-terms.v1.json`, the glossary data. The glossary page is built from it. This page links to them instead of keeping a second copy ([one home for each fact](../4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md)).

- **[H] Light:** [Kind of light (lighting regime)](FILM-TERMS-GLOSSARY.md#lighting-regime) · [Key light](FILM-TERMS-GLOSSARY.md#key-light) · [Fill light](FILM-TERMS-GLOSSARY.md#fill-light) · [Rim light (back light)](FILM-TERMS-GLOSSARY.md#rim-light) · [Practical (a light you can see)](FILM-TERMS-GLOSSARY.md#practical-light) · [Color temperature (warm or cool light)](FILM-TERMS-GLOSSARY.md#color-temperature) · [Golden hour](FILM-TERMS-GLOSSARY.md#golden-hour) · [Blue hour](FILM-TERMS-GLOSSARY.md#blue-hour) · [Day for night](FILM-TERMS-GLOSSARY.md#day-for-night)
- **[I] Color:** [Color script](FILM-TERMS-GLOSSARY.md#color-script) · [Grade (one look of the color script)](FILM-TERMS-GLOSSARY.md#grade) · [Design-token name](FILM-TERMS-GLOSSARY.md#design-token) · [Saturation](FILM-TERMS-GLOSSARY.md#saturation) · [Contrast](FILM-TERMS-GLOSSARY.md#contrast) · [Lift (shadows)](FILM-TERMS-GLOSSARY.md#lift) · [Gamma (mid-tones)](FILM-TERMS-GLOSSARY.md#gamma) · [Gain (highlights)](FILM-TERMS-GLOSSARY.md#gain) · [LUT (look-up table)](FILM-TERMS-GLOSSARY.md#lut) · [Color space](FILM-TERMS-GLOSSARY.md#color-space)
- **[J] Words on screen:** [Reading speed (words a second)](FILM-TERMS-GLOSSARY.md#reading-speed) · [Characters a second (CPS)](FILM-TERMS-GLOSSARY.md#characters-per-second) · [Overlay (words on screen)](FILM-TERMS-GLOSSARY.md#overlay) · [Kind of words (overlay type)](FILM-TERMS-GLOSSARY.md#overlay-type) · [Speech balloon (bubble)](FILM-TERMS-GLOSSARY.md#speech-balloon) · [Balloon tail](FILM-TERMS-GLOSSARY.md#balloon-tail) · [Caption](FILM-TERMS-GLOSSARY.md#caption) · [Caption file (SRT / WebVTT)](FILM-TERMS-GLOSSARY.md#caption-file) · [Speaker](FILM-TERMS-GLOSSARY.md#speaker) · [Where the words sit (anchor)](FILM-TERMS-GLOSSARY.md#overlay-anchor) · [Title-safe area](FILM-TERMS-GLOSSARY.md#title-safe) · [When the words show (in and out)](FILM-TERMS-GLOSSARY.md#overlay-time) · [Words pointer (text_ref)](FILM-TERMS-GLOSSARY.md#text-ref)
- **[K] Delivery:** [Resolution](FILM-TERMS-GLOSSARY.md#resolution) · [Aspect ratio](FILM-TERMS-GLOSSARY.md#aspect-ratio) · [Still or video (medium)](FILM-TERMS-GLOSSARY.md#medium) · [Codec (video file format)](FILM-TERMS-GLOSSARY.md#codec) · [Container (file type)](FILM-TERMS-GLOSSARY.md#container) · [Poster frame (thumbnail)](FILM-TERMS-GLOSSARY.md#poster-frame)

The raw research run that produced these words is `research/corpus/explainers-h-k-plain-language-answers.md`. The prompt it answered is `research/corpus/prompts/explainers-h-k-plain-language-prompt.md`.

## How a color choice maps to your design tokens

The bible never stores a color code ([ADR-009](../4-explanation/decisions/ADR-009-motion-cinematography-and-overlays.md)). A design token is a short name for one value in your palette, such as `warm-amber`. Each color word in group [I], and each light word that names a color, has a **Your tokens** line in the glossary. It says which token to write and where.

- **The palette is its own file.** Use the Design Tokens format (2025.10): one object per token with `$value`, `$type` and `$description`. A color's value names its color space, such as `srgb`, and may hold its hex code. The sample palette for the example film is `examples/motion/palette.tokens.json`.
- **The grade holds names only.** Each field of a grade (`key_light`, `practicals`, `saturation`, `contrast`, `lift`, `gamma`, `gain`) holds one token name. A name with a dot is a path into a group of the palette, read like a `{group.token}` reference.
- **The check.** `node scripts/film-glossary.mjs --check` fails a color word with no **Your tokens** line (`groups.I.needs` in the glossary data). A test checks that every token the example grade names is in the sample palette.

## How this page was checked

- **Sources.** 32 sources were loaded by `node scripts/research/verify.mjs` on 2026-11-04 and recorded in `research/SOURCES.json`: an open video-production textbook (two chapters), Wikipedia (six pages), Foundry Nuke (four reference pages), Blackmagic, ITU-R BT.709, W3C (CSS Color 4, WebVTT, captions guidance), the Design Tokens format and color modules, the Library of Congress (SRT), EBU R 95, a comic letterer's guide, YouTube help (three pages), MDN (three pages), WHATWG HTML, Apple ProRes and two lighting articles. Nine more were already there (BBC, Netflix, DCMP, the color-script sources). The EBU PDF was read with `pdftotext`; timeanddate.com refused automated reads (HTTP 403), so it is not cited. Eighteen checked findings are in `research/FINDINGS.jsonl` (`ehk-01` to `ehk-18`). Of the 38 entries, 34 are `sourced` and 4 are this repo's own rules (`repo-rule`); none is left UNVERIFIED (counted by script from `scripts/film-terms.v1.json`, 2026-11-04).
- **Read check.** `node scripts/film-glossary.mjs --check` scores each entry on its own with `scripts/reading-grade.mjs` ([reading grade](../4-explanation/concepts/READING-GRADE.md), limit 8.0). Worst H to K entry on 2026-11-04: grade 5.8 (Design-token name). The machine's audit script (`audit_post.py`, ceiling 8.9) gave a worst of 4.3 (Speech balloon, Rim light). No field reached 25 words.
- **Sketches.** 17 sketches are new: one per new term, and a new one for *Grade*, whose old strip of looks now belongs to *Color script*. Each is drawn from numbers by `scripts/film-sketches.mjs`: the golden-hour shadow is the figure's height over tan 10 degrees, the color-space curve is the CIE 1931 color line with the sRGB corners inside it, and the safe-area boxes are 3.5 and 5 percent in. A second model checked all 17 against their entries: 15 passed. Two were fixed the same day: *Fill light* got labels for the character and the camera, and *Title-safe area* got one corner drawn 5 times bigger, since the two boxes were too close to tell apart.
- **Eighth-grade dry run 1.** On 2026-11-04 a fresh agent (a different model from the one that wrote the entries) played a 13-year-old. It read only the H to K part of the glossary and the sample palette. It planned one scene: just after sunset, a girl waits at a bus stop, her phone lights her face, and her friend runs up and says a nine-word line, in a film for ages 10 to 13. It picked `blue-hour`, a grade named `bus-stop-dusk` with a token in each field, a speech bubble above-left of the speaker, and 2.5 words a second, so 3.6 seconds on screen. It rated finding entries 4 of 5, the **Not sure?** lines 4 and the **Your tokens** lines 4. Each place it got stuck became a fix the same day:

| # | Where it got stuck (shortened) | Fix |
|---|---|---|
| 1 | Is a dusk scene with a phone `blue-hour` or `mixed`? | *Blue hour*: "blue-hour, even with a phone or a lit window in the shot. List those as practicals." `mixed` now means two lights about as strong as each other. |
| 2 | No token for the key light at dusk | the palette got `dusk-blue`; *Blue hour* got a **Your tokens** line that names it |
| 3 | The reading speed gave only 3 (grown-ups) and 2 (young children) | *Reading speed*: "About 2.5 for a film for kids", from Netflix's 17 characters a second for children against 20 for adults; `kids` and `children` now read as 2.5 |
| 4 | The key light says 45 degrees to one side, but blue hour has no sharp shadows | *Key light*: "In soft light, like blue hour or a gray sky, it comes from above." *Blue hour*: light "from the whole sky" |
| 5 | When does the bubble come in? | *When the words show*: "In when the speaker starts talking", from the BBC guidelines |
| 6 | No way to say how much fill light | *Fill light*: "Say it with contrast: lots of fill is contrast-soft, little fill is contrast-hard." |
| 7 | The palette called `shadow-cool` "for night" | now "for dusk and night"; `lamp-tungsten` now says "a warm lamp, streetlight or lit window" |
| 8 | Words it did not know: one stop, prop id, title-safe, hex, "the color black becomes" | source lines reworded; *Practical* and *Where the words sit* explain prop id and title-safe where they use them; *Design-token name* says "a color code (a hex code)"; the **Your tokens** label now says "names in your palette file" |

- **Eighth-grade dry run 2.** The same day a second fresh agent (again a different model from the writer) planned the same scene after the fixes. It picked `blue-hour` with the key light from above, quoting the new lines, filled every grade field from the palette (`dusk-blue`, `screen-blue`, `sat-normal`, `contrast-soft`, `shadow-cool`, `mid-neutral`, `highlight-cool`), and chose 2.5 words a second ("About 2.5 for a film for kids"), so 3.6 seconds. It rated finding entries 4, the **Not sure?** lines 4 and the **Your tokens** lines 5. Three of its points were fixed: a confusing line in *Practical* ("Let the key light seem to come from it"), prop id explained in place ("each object's short name"), and the out time is now "no sooner than the reading time". The palette now says which warm key token is a lamp and which is the low sun. Left as is: kelvin is a unit it took on trust, and the H to K part of the page is long. Neither stopped it from choosing.
- **Not yet run.** No simulated or human readers have reviewed these words line by line (the owner's reader-panel process). Until that runs, every entry is a draft for readers: `DRAFT - not yet reader panel`.
