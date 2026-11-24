---
title: ADR-013 Card lines that know age
doc_id: adr-013-card-lines-that-know-age
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/decisions/ADR-013-card-lines-that-know-age.md
status: active
last_reviewed: 2026-11-24
canonical: true
what: Age lines on a character entry, plus a story year on a scene, so one fact can be true for one age only.
why: A hair line for age 25 was used to judge a picture at age 60. The picture is right and the question is wrong.
how: Read Decision. Add by_age only when a line is not always true. Set story_year on the scene when you know the year.
next: Run node --test test/age-lines.test.mjs.
---

# ADR-013: card lines that know age

**Status:** accepted, 2026-11-24.
**Task:** Part of COA-1050.

## Context

A judge asks the same hair line at every age. A line written for a young person then fails a later picture that is correct. Old lists stay as they are. They mean always true. A new key holds the lines that are true only for an age range, so no old file breaks.

## Decision

1. `model_sheet` may hold `by_age`. Each item has `field` and `line`. It may have `from_age` and `to_age`. No other key is allowed.
2. `field` is one of `face`, `skin`, `hair`, `body`, or `never`. `line` is text of 3 or more letters. Ages are whole numbers, 0 or more. Both ends count.
3. A scene may hold `story_year`, a whole number, 0 or more. It is not printed.
4. The shape file does not require one age end. The next step checks that in code and throws a clear error when neither end is set.
5. Clothes are not a field here. The owner ruled on 2026-11-22 that clothes and styling change by scene. [ADR-005](ADR-005-continuity-card-and-shot-sheet.md) already puts them on the scene card.

## How a story engine uses it

Leave `by_age` off when every line is always true. Add an item only for a line that changes with age. Set `story_year` on the scene when you know the year. Do not change any entry in `character-registry.json` for this step.
