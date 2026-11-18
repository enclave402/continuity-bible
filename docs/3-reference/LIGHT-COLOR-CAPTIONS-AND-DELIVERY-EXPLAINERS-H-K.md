---
title: Light, color, captions and delivery explainers, groups H to K
doc_id: ref-light-color-captions-delivery-explainers-h-k
triadic_leg: diataxis
diataxis_mode: lookup
canonical_path: docs/3-reference/LIGHT-COLOR-CAPTIONS-AND-DELIVERY-EXPLAINERS-H-K.md
status: active
last_reviewed: 2026-11-04
canonical: true
what: How the 38 film words for light, color, on-screen words and delivery were checked, with a link to each entry.
why: Each word lives in the film terms glossary, so it has one home. This page keeps the proof. It also says how a color choice maps to a token.
how: To read a term, follow its link to the glossary. To see how the entries were checked, read the last section.
next: Open the film terms glossary and read the Kind of light entry.
---

# Light, color, captions and delivery explainers, groups H to K

> **[Amnesiac](../4-explanation/concepts/SELF-EXPLAINING-PART.md) landing.** You are planning a short film and a field asks for a kind of light, a color look, a speech bubble or a file format. You do not need to know any film words. The entries live in the [film terms glossary](FILM-TERMS-GLOSSARY.md), each with a small sketch and the field it fills. This page is the record of how these 38 were made and checked.

## Where the entries are

Each entry is one item in the glossary data file. The glossary page is built from it. This page links to them, so there is no second copy ([one home for each fact](../4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md)).

- **[H] Light:** [Kind of light (lighting regime)](FILM-TERMS-GLOSSARY.md#lighting-regime) · [Key light](FILM-TERMS-GLOSSARY.md#key-light) · [Fill light](FILM-TERMS-GLOSSARY.md#fill-light) · [Rim light (back light)](FILM-TERMS-GLOSSARY.md#rim-light) · [Practical (a light you can see)](FILM-TERMS-GLOSSARY.md#practical-light) · [Color temperature (warm or cool light)](FILM-TERMS-GLOSSARY.md#color-temperature) · [Golden hour](FILM-TERMS-GLOSSARY.md#golden-hour) · [Blue hour](FILM-TERMS-GLOSSARY.md#blue-hour) · [Day for night](FILM-TERMS-GLOSSARY.md#day-for-night)
- **[I] Color:** [Color script](FILM-TERMS-GLOSSARY.md#color-script) · [Grade (one look of the color script)](FILM-TERMS-GLOSSARY.md#grade) · [Design-token name](FILM-TERMS-GLOSSARY.md#design-token) · [Saturation](FILM-TERMS-GLOSSARY.md#saturation) · [Contrast](FILM-TERMS-GLOSSARY.md#contrast) · [Lift (shadows)](FILM-TERMS-GLOSSARY.md#lift) · [Gamma (mid-tones)](FILM-TERMS-GLOSSARY.md#gamma) · [Gain (highlights)](FILM-TERMS-GLOSSARY.md#gain) · [LUT (look-up table)](FILM-TERMS-GLOSSARY.md#lut) · [Color space](FILM-TERMS-GLOSSARY.md#color-space)
- **[J] Words on screen:** [Reading speed (words a second)](FILM-TERMS-GLOSSARY.md#reading-speed) · [Characters a second (CPS)](FILM-TERMS-GLOSSARY.md#characters-per-second) · [Overlay (words on screen)](FILM-TERMS-GLOSSARY.md#overlay) · [Kind of words (overlay type)](FILM-TERMS-GLOSSARY.md#overlay-type) · [Speech balloon (bubble)](FILM-TERMS-GLOSSARY.md#speech-balloon) · [Balloon tail](FILM-TERMS-GLOSSARY.md#balloon-tail) · [Caption](FILM-TERMS-GLOSSARY.md#caption) · [Caption file (SRT / WebVTT)](FILM-TERMS-GLOSSARY.md#caption-file) · [Speaker](FILM-TERMS-GLOSSARY.md#speaker) · [Where the words sit (anchor)](FILM-TERMS-GLOSSARY.md#overlay-anchor) · [Title-safe area](FILM-TERMS-GLOSSARY.md#title-safe) · [When the words show (in and out)](FILM-TERMS-GLOSSARY.md#overlay-time) · [Words pointer (text_ref)](FILM-TERMS-GLOSSARY.md#text-ref)
- **[K] Delivery:** [Resolution](FILM-TERMS-GLOSSARY.md#resolution) · [Aspect ratio](FILM-TERMS-GLOSSARY.md#aspect-ratio) · [Still or video (medium)](FILM-TERMS-GLOSSARY.md#medium) · [Codec (video file format)](FILM-TERMS-GLOSSARY.md#codec) · [Container (file type)](FILM-TERMS-GLOSSARY.md#container) · [Poster frame (thumbnail)](FILM-TERMS-GLOSSARY.md#poster-frame)

The research run that made these words is `research/corpus/explainers-h-k-plain-language-answers.md`. The prompt it answered is `research/corpus/prompts/explainers-h-k-plain-language-prompt.md`.

## How a color choice maps to your design tokens

The bible never stores a color code ([ADR-009](../4-explanation/decisions/ADR-009-motion-cinematography-and-overlays.md)). A design token is a short name for one value in your palette, like `warm-amber`. Each color word in group [I], and each light word that names a color, has a **Your tokens** line in the glossary. That line says which token to use and where.

- **The palette is its own file.** Use the Design Tokens format (2025.10): one object per token with `$value`, `$type` and `$description`. A color's value names its color space, such as `srgb`, and may hold its hex code. The sample palette for the example film is `examples/motion/palette.tokens.json`.
- **The grade holds names only.** Each field of a grade (`key_light`, `practicals`, `saturation`, `contrast`, `lift`, `gamma`, `gain`) holds one token name. A name with a dot is a path into a group of the palette, read like a `{group.token}` reference.
- **The check.** `node scripts/film-glossary.mjs --check` fails a color word with no **Your tokens** line (`groups.I.needs` in the glossary data). A test checks that every token the example grade names is in the sample palette.

## How this page was checked

- **Sources.** On 2026-11-04, `node scripts/research/verify.mjs` loaded 32 sources. They are recorded in `research/SOURCES.json`. The list holds a video-production textbook (two chapters), Wikipedia (six pages), Foundry Nuke (four pages), Blackmagic, ITU-R BT.709, W3C (CSS Color 4, WebVTT, caption guidance), the Design Tokens format and color modules, the Library of Congress (SRT), EBU R 95, a comic letterer's guide, YouTube help (three pages), MDN (three pages), WHATWG HTML, Apple ProRes and two lighting articles. Nine more were already there: BBC, Netflix, DCMP and the color-script sources. The EBU PDF was read with `pdftotext`. timeanddate.com blocked automated reads (HTTP 403), so it is not cited. Eighteen checked findings sit in `research/FINDINGS.jsonl`, from `ehk-01` to `ehk-18`. Of the 38 entries, 34 are `sourced` and 4 are this repo's own rules (`repo-rule`). None is left UNVERIFIED. The script counted this from `scripts/film-terms.v1.json` on 2026-11-04.
- **Read check.** `node scripts/film-glossary.mjs --check` scores each entry on its own with `scripts/reading-grade.mjs` ([reading grade](../4-explanation/concepts/READING-GRADE.md), limit 8.0). On 2026-11-04 the worst H to K entry was grade 5.8 (Design-token name). The machine audit script (`audit_post.py`, ceiling 8.9) put the worst at 4.3 (Speech balloon, Rim light). No field reached 25 words.
- **Sketches.** 17 sketches are new: one per new term, plus a new one for *Grade*. The old strip of looks for *Grade* now belongs to *Color script*. `scripts/film-sketches.mjs` draws each one from numbers. The golden-hour shadow is the figure's height over tan 10 degrees. The color-space curve is the CIE 1931 color line, with the sRGB corners inside it. The safe-area boxes sit 3.5 and 5 percent in. A second model checked all 17 against their entries: 15 passed. Two were fixed the same day. *Fill light* got labels for the character and the camera. *Title-safe area* had one corner drawn 5 times bigger, because the two boxes were too close to tell apart.
- **Eighth-grade dry run 1.** On 2026-11-04 a fresh agent played a 13-year-old. It was a different model from the one that wrote the entries. It read only the H to K part of the glossary and the sample palette. It planned one scene: just after sunset, a girl waits at a bus stop. Her phone lights her face. Her friend runs up and says a nine-word line. The film is for ages 10 to 13. The agent picked `blue-hour`, and a grade named `bus-stop-dusk` with a token in each field. It put a speech bubble above-left of the speaker. It chose 2.5 words a second, so 3.6 seconds on screen. It rated finding entries 4 of 5, the **Not sure?** lines 4 and the **Your tokens** lines 4. Each place it got stuck became a fix the same day:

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

- **Eighth-grade dry run 2.** The same day a second fresh agent planned the same scene after the fixes. Again it was a different model from the writer. It picked `blue-hour` with the key light from above, quoting the new lines. It filled every grade field from the palette: `dusk-blue`, `screen-blue`, `sat-normal`, `contrast-soft`, `shadow-cool`, `mid-neutral`, `highlight-cool`. It chose 2.5 words a second ("About 2.5 for a film for kids"), so 3.6 seconds. It rated finding entries 4, the **Not sure?** lines 4 and the **Your tokens** lines 5. Three of its points were fixed. A confusing line in *Practical* was fixed ("Let the key light seem to come from it"). Prop id is now explained in place ("each object's short name"). The out time now says "no sooner than the reading time". The palette now says which warm key token is a lamp and which is the low sun. Two points were left as is. Kelvin is a unit it took on trust. The H to K part of the page is long. Neither stopped it from choosing.
- **Not yet run.** No reader has yet read these words line by line. That covers both simulated readers and human readers (the owner's reader-panel process). Until that runs, every entry is a draft: `DRAFT - not yet reader panel`.