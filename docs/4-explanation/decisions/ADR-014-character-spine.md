---
title: ADR-014 The character spine
doc_id: adr-014-character-spine
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/decisions/ADR-014-character-spine.md
status: active
last_reviewed: 2026-11-29
canonical: true
what: One required block per character, the spine, that holds the body, marks, devices, base figure, outfits and reference pictures.
why: The look was spread over about eight fields and a side file, all optional, and anchors were picked from story panels after the fact.
how: Read Decision. Fill the spine with docs/3-reference/CHARACTER-SPINE-FIELDS.md. Turn it on for a registry with spine_policy.
next: Run node --test test/character-spine.test.mjs, then build the sample look sheet.
---

# ADR-014: the character spine

**Status:** accepted, 2026-11-29.

## Context

The owner asked for one reference for every character: how they look from every angle, the body with no costume, every tattoo and mark, every device such as a wheelchair, the birth year, the height and the age. It had to be part of the one source of truth, not a side file.

The repo had the pieces but not the whole. On 2026-11-29 a count of `character-registry.json` in this repo and in one product repo (a one-off Python count, not a script in this repo) found:

- The look spread over `forms.look`, `forms.face`, `facial_dna`, `model_sheet`, `canon_tags`, `height`, `image_generation_considerations` and `turnaround` (a [turnaround](../concepts/CHARACTER-CARD.md) is the set of views from every angle). In the product repo, wardrobe sat in a separate file.
- None of these fields was required. No entry in this repo's registries had `turnaround`, `height`, `born` or `model_sheet`. In the product repo, 0 of 63 person entries had a turnaround.
- No field held a device such as a wheelchair. A device could only be a prop, which a character can put down.
- No field held the body with no costume. Outfits and body facts were mixed together.
- In the product repo, 4 of the 6 person anchors were story panels picked after drift ([ADR-004](ADR-004-retrospective-anchor-policy.md)). Industry practice makes the reference pictures first (finding `eadp-11`).

## Decision

1. Each entry may hold a `spine` (schema: `$defs.character_spine` in `scripts/character-registry.v1.schema.json`). It has fixed parts: `identity`, `body`, `marks`, `devices`, `base_figure`, `wardrobe`, `never` and `reference_pack`. Allowed words live in the schema, labels and the body map in `scripts/character-spine.config.json`.
2. While an entry has a spine, the old fields `born`, `ages`, `height` and `turnaround` may not sit beside it. Ages are worked out from the birth date.
3. A registry turns the spine on with `spine_policy.required_for`. `spine_policy.pending` lists entries still without one, each with a reason, and may only shrink.
4. The base figure always wears a plain layer that covers the genitals and nipples. The gate fails a mark that the chosen layer would hide.
5. A device goes with the character in every picture unless `absent_when` says when it is missing.
6. Each reference picture is a slot with a status. An approved one needs a file on disk, its sha256, and a checker that is not its maker.
7. `scripts/character-sheet.mjs` builds one HTML look sheet per character, with a prompt for every missing picture, from the spine alone.

## What it does for each master

- **Master 1 (the product):** a story repo moves its characters into the spine. Each one gets a complete, checked reference before the next scene is drawn.
- **Master 2 (the framework):** any story, any model, any vendor. The spine names industry terms behind plain words, and every rule fails by name when broken.

## Not done here

- `facial_dna`, `model_sheet` and `image_generation_considerations` still sit beside the spine. Moving them in is the next step.
- A shot sheet does not yet check that an always-present device is in each shot.
- Migrating the product repo's characters, and making their reference pictures, belongs to that repo.
