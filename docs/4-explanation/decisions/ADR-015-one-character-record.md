---
title: ADR-015 One character record
doc_id: adr-015-one-character-record
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/decisions/ADR-015-one-character-record.md
status: active
last_reviewed: 2026-11-29
canonical: true
what: Each character's registry entry becomes the one record for that character. Every other home of a character fact moves in, is built from it, or points to it by id.
why: Character facts live in 19 places across this repo and one product repo, so two copies can disagree and no tool knows which one is right.
how: Read the map below. Each row says where a fact lives now, its kind, and where it goes. The steps are in Linear COA-1116.
next: Use `node scripts/migrate-character-registry.mjs --input old.json --output new.json`, review each TODO and pending entry, then fill the canon gaps before B3.
---

# ADR-015: one character record

**Status:** accepted, 2026-11-29.
**Task:** COA-1116. Builds on [ADR-014](ADR-014-character-spine.md).
**Explainer:** [CHARACTER-RECORD.html](../CHARACTER-RECORD.html) shows this map, with each row explained, in a page anyone can click through. This page is the canonical copy. A test fails if the two disagree.

## Context

ADR-014 added the spine. Until the old homes move into it, the spine is one more place a character fact can live. On 2026-11-29 a one-off count of both repos' `character-registry.json` files, and of the files beside them, found 19 homes (the map below).

## Decision

1. **One record per character.** Each entry in `character-registry.json` is the golden record for that character (master data management, finding `crs-08`). The character is the aggregate root: its parts are reached only through it, by id (finding `crs-09`). The registry is also the authority file for names (UNVERIFIED comparison; the Library of Congress pages refused automated reading).
2. **Four kinds of fact, four treatments.**
   - **Master** facts are written by a person from canon and live only in the record.
   - **Derived** facts are built by a program from the record and never typed. A `--check` run fails a hand edit.
   - **Log** facts record what happened over time. They stay in their own files and refer to the record by id.
   - **Copies** are deleted.
3. **Ages are worked out, never stored.** The record holds `born` and the story `era`, and a scene holds its `story_year` (ADR-013). Ages come from those (finding `crs-07`).
4. **Which stories a character is in** stays in the entry's `story` and `also_in`, and moves under `identity` in shape version 2.
5. **A story uses Continuity Bible without changing it** (framework and project split). The framework ships at a pinned version. A story-universe repo holds the registry, the stories and the reference art, and runs the gate in CI. Skills let any AI model draft, and only the command-line gate decides. Copy-in vendoring (HOW-TO-SYNC-A-PRODUCT-REPO) stays as the offline fallback, and a zero-dependency package with one CLI is the main route.

## The map

| Where it lives now | Kind | Where it goes |
|---|---|---|
| `spine (new)` | master | is the destination |
| `name · full_name · forms (names) · aliases · pronouns` | master | `identity` |
| `facial_dna` | master | `spine.body.face_dna` |
| `model_sheet.face · skin · hair · body` | master | `spine.body.*.lines` |
| `model_sheet.signature_items` | master | `spine.wardrobe` (signature) or `spine.devices` |
| `model_sheet.never` | master | `spine.never` |
| `model_sheet.by_age` | master | `spine.by_age` |
| `born · ages` | master | `spine.identity.born`; ages dropped after a check |
| `height` | master | `spine.body.height_cm · heads_tall` |
| `image_generation_considerations` | master | split: `spine.body.build`, `spine.wardrobe`, `render_surfaces` |
| `turnaround` | master | `spine.reference_pack.turnarounds` |
| `wardrobe_and_props_registry.json` | master | `spine.wardrobe` for people, prop entries for things |
| `forms.look` | derived | built from the spine |
| `forms.face` | derived | built from `spine.body.face_dna` |
| `prompt_tokens · negative_tokens` | derived | built from the spine and `never` |
| `canon_tags` | derived | built from spine lines marked fixed |
| `anchor` | log | stays; new anchors name a reference slot |
| `continuity cards · character state ledger · art log` | log | stay; refer by character and outfit id |
| `schemas/model-sheet.schema.json` | copy | deleted; users point at `$defs.character_spine` |

## Consequences

- The B1/B2 migration command moves the identity block and the old birth, height and [turnaround](../concepts/CHARACTER-CARD.md) fields. It never invents a value. Fields not yet covered stay in a named `legacy` quarantine with a destination and a TODO; entries without a spine go on `spine_policy.pending`.
- Version-1 fields warn for one minor release and fail in 2.0 (semantic versioning).
- relator-app migrates after it pins 2.0. Its 63 person entries start on `spine_policy.pending` and leave that list one character at a time, each with an approved reference pack.

## What it does for each master

- **Master 1 (the product):** a story never again has two answers to "what does this character look like".
- **Master 2 (the framework):** any story repo gets one record shape, one migration path and one gate, for any model and any vendor.
