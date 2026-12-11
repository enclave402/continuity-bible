---
title: Character spine fields
doc_id: ref-character-spine-fields
triadic_leg: diataxis
diataxis_mode: lookup
canonical_path: docs/3-reference/CHARACTER-SPINE-FIELDS.md
status: active
last_reviewed: 2026-12-03
canonical: true
what: Every field of the character spine, the full reference for one character, with the plain word first and the trade term after it.
why: A character's body, marks, devices, outfits and reference pictures must live in one place and be checked, so any tool draws the same person.
how: Find the part you are filling in. Copy its shape from examples/character-spine/character-registry.json. Run the gate.
next: Build the look sheet for the sample, then fill in your own character's spine.
---

# Character spine fields

**What this is:** the field guide for the character spine. The spine is the full reference for one character. It lives inside that character's entry in `character-registry.json`, under `spine`.

**Why it exists:** a picture tool guesses whatever you leave out. The spine leaves nothing out: the birth date, the body in numbers, the colours, every mark on the skin, every device the character uses, the body with no costume, each outfit, and a picture from every angle. Every picture of the character is drawn and checked from it. This is the [character card](../4-explanation/concepts/CHARACTER-CARD.md), made complete.

**How to use it:** fill in the parts below in your registry. Then run the [gate](../4-explanation/concepts/GATE.md) and build the look sheet:

```bash
node scripts/check.mjs --registry examples/character-spine/character-registry.json
node scripts/character-sheet.mjs --registry examples/character-spine/character-registry.json --character ida-north --out .context/scratch/ida-north.html --as-of 2026-11-29
```

**Next step:** open the sheet. Each picture marked "Not made yet" has its prompt under it. Make it, have a different tool check it, and record it in `reference_pack`.

*Also called:* character asset bible, model pack, character package, design lock, model sheet, turnaround, golden record.

## Why this is one block, not a side file

A spine is part of the entry, so it is part of the one source of truth. Five old entry fields hold parts of it. While an entry has a spine, the gate fails if any of these old fields is still there (Ethos 15, one place per fact):

| Old field | Its one home now |
|---|---|
| `born` | `spine.identity.born` |
| `ages` | worked out from `spine.identity.born`, never typed |
| `height` | `spine.body.height_cm` and `spine.body.heads_tall` |
| `turnaround` | `spine.reference_pack.turnarounds` |

`facial_dna`, `model_sheet` and `image_generation_considerations` stay for now. A later step moves them in. A wardrobe file kept beside the registry (a side file) moves into `spine.wardrobe`.

## Making it required

A spine is optional until the registry says otherwise. Add `spine_policy` at the top of the registry:

```json
"spine_policy": { "required_for": ["person", "companion"], "pending": { "old-friend": "COA-1234: canon does not state a height yet" } }
```

With it, an entry of a listed kind with no spine fails. An id in `pending` prints a gap instead, with its reason. `pending` may only shrink: an id that gets a spine but stays listed fails.

## The parts

Plain word first. The trade term follows in *italics*. Allowed words live in `schemas/character-registry.v1.schema.json` under `$defs`; labels and the body map live in `scripts/character-spine.config.json`.

### Who they are: `identity`

*Character bible, character breakdown.*

| Field | What to write |
|---|---|
| `born` (required) | Birth date as `YYYY`, `YYYY-MM` or `YYYY-MM-DD` (*ISO 8601*). Write only what canon states. Ages are worked out from it. |
| `birthplace` | Where they were born. |
| `era` | `{ label, from, to }`: the story-world years the character lives through on the page. The sheet shows the ages across it, worked out from `born`. The gate fails `to` before `from`, and a birth year after the era ends. A scene's own year (`story_year`, ADR-013) gives the exact age in that scene. |

Which stories a character is in stays where it already is, at the top of the entry: `story` (their home story) and `also_in` (every other story they may appear in, or `"*"` for all). The gate fails a character named in a story it is not allowed in. The look sheet shows the list.

### The body: `body`

*Construction sheet, proportion sheet, anthropometry.*

| Field | What to write |
|---|---|
| `height_cm` | Standing height in centimetres (*stature*, ISO 7250-1). For someone who does not stand, the body's length. |
| `seated_height_cm` | Head to floor while seated in their own chair. Required when a device has `seated: true`. |
| `heads_tall` | Height divided by head height (*proportion canon*). Most adults are 7 to 8. |
| `weight_kg`, `handedness` | Only if canon states them. |
| `somatotype` | Primary Heath-Carter body type: `ectomorph`, `mesomorph` or `endomorph`. Applies to every character, men and women (owner decision `INT-20261203-001`, 2026-12-03). |
| `somatotype_rating` | Optional three-number Heath-Carter rating `[endomorphy, mesomorphy, ectomorphy]`, each number above zero. |
| `build` | `somatotype` (*body type*: ectomorph is slim, mesomorph is muscular, endomorph is soft and round, or a mix) and `lines`. |
| `skin` | `monk_scale` 1 to 10 (*Monk Skin Tone scale*), `undertone`, `hex`, `lines`. |
| `hair` | `type` 1A to 4C (*hair typing chart*: 1 straight, 2 wavy, 3 curly, 4 coily), `hex`, `lines`. |
| `eyes` | `color`, `hex`, `lines`. |
| `face` | Lines for the face, including facial hair and glasses. |
| `measurements_cm` | Extra measures named as in ISO 7250-1 (`shoulder_breadth`, `hip_breadth`). |

A *line* is one fact a judge can answer yes or no to from a picture, at most 220 characters. A colour is a six-digit *sRGB hex* code, like `#6b4430`.

### Anatomy flags: `anatomy`

*Anatomical contour flags.*

| Field | What to write |
|---|---|
| `front_bulge` | Boolean (`true` or `false`), default `false`, present on every character record (owner decision `INT-20261203-001`, 2026-12-03). For female characters it defaults to `false` and must never surface as a question or blocker in any prompt, gate or checklist. Only the owner may set it proactively. |

### Marks on the body: `marks[]`

*Scars, marks and tattoos (SMT), body map.*

Every mark a picture could show: tattoo, scar, burn, birthmark, mole, freckles, vitiligo, stretch marks, piercing, implant, amputation, limb difference. Each mark has an `id`, a `kind`, a `region` (from the body-part list), a `side`, the `views` it can be seen in, and a `description`. `size_cm`, `from_age` and `to_age` are optional. Left and right are always the character's own, never the viewer's.

### Devices they use: `devices[]`

*Assistive devices, mobility aids.*

A wheelchair, cane, prosthesis, hearing aid, cochlear implant, glasses, insulin pump, oxygen, a service animal. A device is part of the character, not a *prop*: a prop can be put down, a device goes where they go. Each has an `id`, a `kind`, a `description` and `always_present`. If it is not always present, `absent_when` must say when it is missing. `seated: true` means they sit in it, so the single-character lineup uses `seated_height_cm`.

### The body with no costume: `base_figure`

*Base figure, base model, base mesh.*

The character in a plain base layer, so the build, the proportions and every mark can be seen and checked. The layer is `underwear`, `swimwear` or `fitted-bodysuit`. It always covers the genitals and nipples, and nothing explicit is ever drawn. The gate fails a mark that the chosen layer would hide. A fitted bodysuit hides the torso and limbs, so a character with marks there needs underwear or swimwear. `pose` is `A-pose`, `T-pose` or `seated-neutral`. `hex` and `background_hex` set the layer colour and the plain backdrop.

**Base-layer purity invariant:** `base` turnarounds hold only the undressed body (in its plain base layer), permanent anatomical marks (`marks[]` such as `pierced earlobes`, scars, or tattoos), and `always_present: true` assistive devices. Removable accessories, jewelry, and styling (such as earrings, necklaces, watches, hats, or non-assistive glasses) belong in `wardrobe[]`, never in `marks[]` or `base`.

### Outfits: `wardrobe[]`

*Costume plot, wardrobe bible.*

Each outfit goes on top of the base figure: `id`, `name`, `layers` (one line per garment, top layer first), `palette_hex`, and `signature: true` for the look readers know. Continuity cards point at an outfit by its id. When `palette_hex` is set, `referencePrompt()` adds an `Outfit palette:` line so the picture tool locks the main clothes to those colours. If a spine with a `reference_pack` or `base_figure` leaves `palette_hex` empty, `checkSpine()` prints a gap warning. Optional `garment_topology` declares joint coverage (`shoulder`, `elbow`, `wrist`, `knee`: each `exposed` or `covered`) so prompt compilers emit intact-fabric/no-cutout constraints for covered joints and image checks fail closed on covered-joint openings.

### Never draw: `never`

*Negative prompt, [off-model](../4-explanation/concepts/ON-MODEL-CHECK.md) list.* Lines a picture must never show.

### The reference pictures: `reference_pack`

*Model sheet set, turnaround, expression sheet, hand sheet, lineup.*

| Part | Slots |
|---|---|
| `turnarounds.base` and `turnarounds.<outfit id>` | Six required views per layer: `front`, `three_quarter_front_left`, `side_left`, `three_quarter_back_left`, `back`, `side_right`. `three_quarter_back_right` and `three_quarter_front_right` are optional and make the full *8-view turnaround*. Six are required because a mark on one side must be seen from that side. |
| `expressions` | `neutral` plus the six basic emotions: `joy`, `sadness`, `anger`, `fear`, `surprise`, `disgust` (*expression sheet*). |
| `hands` | One *hand sheet*. |
| `lineup` | Single-character full-body true-height scale reference on neutral base layer and baseline with an unlabelled measurement grid (NOT a cast lineup). |

Each slot holds a `status`: `todo`, `draft`, `approved` or `rejected`. A slot that is not `todo` needs an `image` that exists. An `approved` slot also needs its `sha256`, a `made_by` and a different `checked_by` (Ethos 11: the maker does not grade its own work). A `rejected` picture is replaced by a new one made from the spine, never patched (Ethos 9).

## The look sheet

`scripts/character-sheet.mjs` turns one spine into one HTML page. The page has the four header lines, then: who they are, body numbers with a proportion ruler, colour swatches, a front-and-back body map with every mark pinned, devices, every angle per layer, faces, hands and size, outfits, and never-draw. Each section leads with a plain heading and puts the trade terms under it. An empty slot shows "Not made yet" and its prompt. `--prompt base:back` (or `--prompt joy`) prints one prompt by itself. A prompt holds no name, so it works with any image model.

## Standards this follows, and what it adds

| Part | The known practice | What the spine adds |
|---|---|---|
| Views | Model sheet with front, side and back views (*Producing Animation*, finding `eadp-11`); 8-view turnaround in a neutral A-pose or T-pose at one scale and baseline (finding `accp-20`, unchecked; [3D AI Studio](https://www.3daistudio.com/templates/app/character-turnaround-sheet), a vendor page) | Required views on both sides, checked per mark; one turnaround per outfit; a judge that is not the maker |
| Marks | Scars, marks and tattoos as a coded record with a body location, in identity records ([ANSI/NIST-ITL Type-10](https://doi.org/10.6028/NIST.SP.500-290e2), finding `crs-01`; [NIST NCIC code list](https://www.nist.gov/document/ansi-nistarchived2010nciccodespdf), finding `crs-02`) | Each mark names the turnaround views it shows in; the gate checks the base layer does not hide it |
| Whole-body views | Standard poses for whole-body skin photography ([Halpern and others, 2003](https://pubmed.ncbi.nlm.nih.gov/14512902/), finding `crs-05`) | A body map with every mark pinned, mirrored correctly for front and back |
| Body numbers | Body measurement names and landmarks (ISO 7250-1:2017, finding `crs-03`) | Seated height for a character who uses a chair, used by the lineup |
| Skin colour | 10-shade Monk Skin Tone scale, open under CC BY 4.0 ([Google](https://blog.google/products/search/monk-skin-tone-scale/), finding `crs-04`) | Paired with an exact hex and an undertone |
| Expressions | An expression sheet built from the master (finding `accp-11`); six basic emotions (Ekman 1992, finding `crs-06`) | Neutral plus six basic emotions, each a checked slot |

| Dates | Largest unit first, YYYY-MM-DD (RFC 3339, the open profile of ISO 8601, finding `crs-07`) | Ages are never stored; they are worked out from `born` and the era |
| The one record | A golden record per core entity (master data management, finding `crs-08`); other parts reached only through the aggregate root (finding `crs-09`) | The character entry is both; other files name ids |

Every source above is filed in the pointer card `research/corpus/character-reference-standards.md` and recorded in `research/SOURCES.json`. Ask `node scripts/research/ask.mjs "<question>"` to find them.

UNVERIFIED: the body-part list follows the idea of the NCIC location codes but is not a copy of them, and nobody checked it code by code. The hair typing chart and the somatotype scale are common practice. No outside card in `research/` backs them yet.
