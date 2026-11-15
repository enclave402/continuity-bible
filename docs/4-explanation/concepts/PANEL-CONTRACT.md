---
title: Panel contract
doc_id: concept-panel-contract
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/concepts/PANEL-CONTRACT.md
status: active
last_reviewed: 2026-11-10
canonical: true
---

# Panel contract

*Also called:* panel schema, comic panel fields, word and picture split, anti-ekphrasis rule, script format for comics

**What it is:** One row per story panel, with one field for each job the panel does: the picture, the note about the picture, the speech, the research line, the thing to try, the guess and the time stamp.

**Why it matters:** When one note holds both the picture and the words, the writer turns the picture note into prose. Then the words tell the reader what the picture already shows.

**The rule here:** The note about the picture (`art_notes`) is for the artist and the check only. It is never shown, and it is never the input for the words. A writer works from the finding and the character's inner state.

**How to use it:** Write a chapter to `schemas/panel-contract.v1.schema.json`. Then run `node scripts/check-panel-contract.mjs <chapter.json>`. Fix each FAIL line.

**Next step:** Copy `examples/panel-contract/chapter.json` into your story repo and move your first chapter into it.

## The fields of a panel

| Field | Its one job | Shown to the reader |
|---|---|---|
| `art` | The slot id of the picture. | Yes, as the picture |
| `art_notes` | What the picture shows. For the artist and the check. | Never |
| `balloon` | A speaker token and one line of inner voice, 12 words or fewer. | Yes |
| `caption` | A finding id and one line of research, 25 words or fewer. | Yes |
| `move` | One thing to try, and who or what it is aimed at. | Yes |
| `call_it` | A guess beat: a question, three options, the true one and its finding id. Optional. | Yes |
| `stamp` | The time and one word for what is showing up then: a dial moment. | Yes |

Each row also has an `id` and a `status`. It may have a `source` (the scene it came from) and `open_items` (what a draft still needs).

## Draft rows and ready rows

A **draft** row is valid with `art` and `art_notes` alone. This lets old scene rows move over with no new story text. A row that cannot be filled from the text that is already there stays a draft. It lists why in `open_items`.

A **ready** row must pass every rule. It has a balloon or a caption and no open items.

A filled field must be right in either status. A balloon of 13 words fails in a draft too.

## The rules the check adds

The schema checks the shape: a caption with no finding id fails there. The check reads the numbers from the schema's `x-limits` block and adds what a schema cannot say:

1. A balloon holds 12 words or fewer. A caption holds 25 words or fewer.
2. A chapter holds 6 to 8 panels.
3. A chapter whose panels are all ready ends in a `call_it` or a `stamp`. While any panel is a draft, this rule prints WAIT. It never passes quietly.
4. Names are tokens. Each `{{id}}` must be in `character-registry.json`, and no registry name may be typed out.
5. The art notes are never copied. If a balloon or caption shares a run of 4 words with the art notes, it fails.
6. One picture is used in one panel only.

The copy rule only catches copied words. A line can describe the picture in new words. That needs a judge model's closed question, such as "does this text describe what the picture shows?". Such a question starts as log-only and is checked against a [golden set](GOLDEN-SET.md) of labelled panels first.

## How it differs from the narrative semantic contract

This repo also holds [`narrative-semantic-contract.v1`](../../../schemas/narrative-semantic-contract.v1.schema.json). The two do different jobs:

| | Narrative semantic contract | Panel contract |
|---|---|---|
| Unit | One scene or spread | One panel, in a chapter of 6 to 8 |
| Holds | The inner model behind the scene: body state, the threat it predicts, the move it expects, banned picture nouns | The words and picture the reader meets, one field per job |
| Shown to the reader | No. It is planning data. | Yes, except `art_notes` |
| Stops copying | By a list of banned nouns | By keeping `art_notes` in its own field, and the 4-word copy rule |
| Checked by | `scripts/check-story-invariants.mjs` | `scripts/check-panel-contract.mjs` |

Use the narrative semantic contract to plan what a scene means. Use the panel contract to write what each panel says.

## How it connects

The panel contract is [one home for each fact](ONE-HOME-FOR-EACH-FACT.md): the picture note lives in one field, and the words never repeat it. Its check is one of the [rules the computer checks](RULES-THE-COMPUTER-CHECKS.md).

**Source:** [Understanding Comics: The Invisible Art (EBSCO Research Starters)](https://www.ebsco.com/research-starters/literature-and-writing/understanding-comics-invisible-art-scott-mccloud) (loaded 2026-11-10) says Scott McCloud names the ways words and pictures work together: "word-specific, picture-specific, duo-specific, additive, parallel, montage, and interdependent". In a duo-specific panel the words and picture say the same thing. In an interdependent one each adds what the other cannot. The contract aims for the second. The source does not test a schema; the field split and the copy rule are this repo's own practice and are UNVERIFIED outside it.

All terms: [concept index](../../3-reference/CONCEPT-INDEX.md).

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "DefinedTerm",
  "name": "Panel contract",
  "alternateName": [
    "panel schema",
    "comic panel fields",
    "word and picture split",
    "anti-ekphrasis rule",
    "script format for comics"
  ],
  "description": "One row per story panel, with one field for each job the panel does: the picture, the note about the picture, the speech, the research line, the thing to try, the guess and the time stamp.",
  "inDefinedTermSet": {
    "@type": "DefinedTermSet",
    "name": "Continuity bible concepts"
  }
}
</script>
