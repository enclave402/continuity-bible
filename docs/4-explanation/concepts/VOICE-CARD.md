---
title: Voice card
doc_id: concept-voice-card
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/concepts/VOICE-CARD.md
status: active
last_reviewed: 2026-11-24
canonical: true
---

# Voice card

*Also called:* vocal profile, character voice sheet, speech profile, voice bible

**What it is:** One block on a character entry. It says how that person sounds. It sits next to the face block. It is not inside the name forms.

**Why it matters:** The entry locks a face, a wardrobe and a name. Nothing locked a voice. One person can then end up with two voices.

**The rule here:** No line of dialogue carries a voice. The voice lives on this card. Any change to the card raises `version`. The card does not name a voice tool, and it does not store takes.

**How to use it:** Add `voice_card` on the character entry in `schemas/character-registry.v1.schema.json`. Only `version` is required. It is a whole number from 1. Every text field may be the word `unknown`. Copy `examples/voice/entity-01.json` and fill the fields.

**Next step:** Read [ADR-012](../decisions/ADR-012-voice-card.md), then copy the sample and write the card for your own character. Do not add the sample to `character-registry.json`.

## The fields

| Field | What it holds |
|---|---|
| `heard_as` | A plain name for the voice. |
| `age_band`, `accent`, `pitch`, `tone`, `pace`, `manner` | One fact each, in plain words. |
| `persona_line` | The one sentence a performer gets with every line. |
| `always_never` | Rules that hold on every line. |
| `say_as` | How to say a name or a special word. |
| `label_aliases` | Every script label that means this character. |
| `variants` | A change by age or by medium. |
| `reference_clip` | The clip that is the voice, or `unknown`. |
| `version` | A whole number from 1. It goes up when any field changes. |
| `sources` | The files the facts were copied from. |

**Source:** The [speech markup standard](https://www.w3.org/TR/speech-synthesis11/) (W3C; summary only, 2026-11-24) names the parts of a voice and of delivery. Field names follow it where one exists. [Dubbing](https://en.wikipedia.org/wiki/Dubbing) (Wikipedia; part of the page, 2026-11-16) says a line is recorded again after the shoot and one take is kept. The card keeps who the voice is. Takes and tools stay out.

All terms: [concept index](../../3-reference/CONCEPT-INDEX.md).

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "DefinedTerm",
  "name": "Voice card",
  "alternateName": [
    "vocal profile",
    "character voice sheet",
    "speech profile",
    "voice bible"
  ],
  "description": "One block on a character entry that says how that person sounds.",
  "inDefinedTermSet": {
    "@type": "DefinedTermSet",
    "name": "Continuity bible concepts"
  }
}
</script>
