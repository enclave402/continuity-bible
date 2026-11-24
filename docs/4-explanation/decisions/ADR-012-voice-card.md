---
title: ADR-012 A voice card on the character entry
doc_id: adr-012-voice-card
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/decisions/ADR-012-voice-card.md
status: active
last_reviewed: 2026-11-24
canonical: true
what: A voice card on a character entry that says how that person sounds.
why: A face and a name are locked, and a voice is not, so one person can get two voices.
how: Read Decision for the two rules. Copy examples/voice/entity-01.json and raise version when a field changes.
next: Run node --test test/voice-card.test.mjs.
---

# ADR-012: a voice card on the character entry

**Status:** accepted, 2026-11-24.
**Task:** COA-852.

## Context

The registry locks a face, a wardrobe and a name. It does not lock a voice, so one person can be given two voices. The [speech markup standard](https://www.w3.org/TR/speech-synthesis11/) names parts of a voice and of delivery. [Dubbing](https://en.wikipedia.org/wiki/Dubbing) says a line is recorded again after the shoot and one take is kept. Takes and tools change. The card says who the voice is.

## Decision

1. A character entry may hold a [voice card](../concepts/VOICE-CARD.md) next to `facial_dna`. Do not put it inside `forms`.
2. The card is an object with no extra keys. Each object inside it has no extra keys. Only `version` is required. `version` is a whole number with a minimum of 1. Text fields may hold `unknown`.
3. No line of dialogue carries a voice. The voice lives on the card.
4. Any change to a card raises `version`.
5. The card does not name a voice tool and does not store takes.

## How a story engine uses it

Copy `examples/voice/entity-01.json`. Fill the fields for your character. Leave the card off until you know the voice. A registry with no card still fits. Do not add the sample id to `character-registry.json`.
