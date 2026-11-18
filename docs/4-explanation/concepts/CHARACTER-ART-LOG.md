---
title: Character art log
doc_id: concept-character-art-log
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/concepts/CHARACTER-ART-LOG.md
status: active
last_reviewed: 2026-11-10
canonical: true
---

# Character art log

*Also called:* per-character asset register, character image inventory, asset lifecycle log, art archive

**What it is:** One file for each character. It lists every picture of that person. Each row gives where the picture is, when it was made, who made it, what it shows, where it is used and its state.

**Why it matters:** A picture left in a scratch folder is lost. A picture left in a chat is lost too. The scratch folder clears itself. Then no one can find the picture again.

**The rule here:** No picture made for a character is deleted. None is left in scratch. Each one gets a home the day it is made. It gets a row in the log that same day. A retired picture stays on disk and stays in the log. This is the [add, never replace](../../../AGENTS.md#boundaries) rule, written down for each character.

**How to use it:** Write one log per character in the shape of `schemas/character-art-log.v1.schema.json`. Key it by the character's token in the registry. Name the folders that hold their pictures. A check walks those folders and fails on a picture with no row.

**Next step:** Copy `examples/character-art-log/theo-vance.json` into your story repo and write the log for your lead.

## The parts of a row

| Field | What it holds |
|---|---|
| `path` | Where the picture is, from the repo root. A scratch path is refused. |
| `date` | The day it was made or first saved. |
| `made_by` | Who or what made it, or `unknown`. Never guess. |
| `shows` | What it shows, in one plain line. |
| `used_by` | The pages, slots or stories that use it. |
| `state` | `live`, `reference`, `candidate` or `retired`. |

## By character, not by run

The [art ledger](../../2-how-to/HOW-TO-RUN-AN-ART-LEDGER.md) logs each render run by plate. It records the prompt, each try and why it failed. The art log does not copy that. It lists the finished pictures by character. So you can ask "show me every picture of this person" in one read. A ledger row says how a picture was made. An art log row says where it lives now.

## How it connects

The log is a per-character view of the [asset library](ASSET-LIBRARY.md). A [made-by record](MADE-BY-RECORD.md) holds the full story of how one picture was made. The check that every picture has a row is one of the [rules the computer checks](RULES-THE-COMPUTER-CHECKS.md).

**Source:** [Digital asset management](https://en.wikipedia.org/wiki/Digital_asset_management) (Wikipedia; loaded 2026-11-10) says a digital asset management (DAM) workflow may move assets through states "such as creation, approval, live, archived, and deleted". It also says a DAM system often stores earlier versions of an asset. This log follows those states. It drops "deleted", because a retired picture is kept. Keeping every picture of a character is this repo's own rule. It is UNVERIFIED outside it.

All terms: [concept index](../../3-reference/CONCEPT-INDEX.md).

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "DefinedTerm",
  "name": "Character art log",
  "alternateName": [
    "per-character asset register",
    "character image inventory",
    "asset lifecycle log",
    "art archive"
  ],
  "description": "One file per character that lists every picture of them: where it is, when it was made, who made it, what it shows, where it is used and its state.",
  "inDefinedTermSet": {
    "@type": "DefinedTermSet",
    "name": "Continuity bible concepts"
  }
}
</script>
