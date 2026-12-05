---
title: ADR-017 Analog synthesis and temporal spine
doc_id: adr-017-analog-synthesis-and-temporal-spine
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/decisions/ADR-017-analog-synthesis-and-temporal-spine.md
status: active
last_reviewed: 2026-12-04
canonical: true
what: Which ideas from outside tools and research we keep or drop.
why: Outside ideas must fit our plain Node setup without bloat.
how: Follow the four tracks and run npm run verify after each step.
next: Start Track 1 by adding projectAtSpread in scripts/story.mjs.
---

# ADR-017: Analog synthesis and temporal spine

**Status:** accepted, 2026-12-04.
**Builds on:** [ADR-015](ADR-015-one-character-record.md), [ADR-016](ADR-016-analog-repo-teardown-and-amnesiac-ux.md).

## Context

We studied three analog tools and four research questions under [ADR-016](ADR-016-analog-repo-teardown-and-amnesiac-ux.md).

1. **Wolfden:** point-in-story reads, safe file loads, and error reach.
2. **OnlyWorlds:** a small required floor, safe retry IDs, reader stubs, and path checks.
3. **Kitsu and Zou:** per-shot overrides, split file and review status, and gallery tools.
4. **Deep research:** read-only time views, plain-HTML [self-explaining part](../concepts/SELF-EXPLAINING-PART.md) UX, review loop caps, and a thin shared kernel.

## Decision

We adopt or adapt 20 patterns in four tracks. We drop heavy stacks, SQL stores, and hidden flags.

### 1. Time views and safe writes
- Build one pure Node function, `projectAtSpread`, tied to `resolveSceneContext` and `character-spine.mjs`. Prompt tools and the [story audit](../concepts/STORY-AUDIT.md) screen share it.
- Keep time-sliced views read-only. Never emit write hashes or tokens from a filtered view.
- Fail closed on locked or unreadable files. Check SHA-256 hashes right before file renames.
- Group [gate](../concepts/GATE.md) errors by reach with file, line, and fix text.

### 2. Thin spine, safe IDs, and path gates
- Keep [one home for each fact](../concepts/ONE-HOME-FOR-EACH-FACT.md): `character-registry.json` holds main IDs only. Logs and built files stay apart.
- Keep the start floor small (`id` and `name`) so new users are not blocked.
- Mint repeatable UUIDv5 IDs (`keyedId`) from config for new slots so retries never make duplicates.
- Support `known_of` stubs on character records and hidden counts in spread views without leaking future names.
- Block Unicode NFC and case path clashes, and keep private records out of live surfaces.

### 3. Shot overrides and review screens
- Allow small per-shot overrides in shot sheets without changing main character records.
- Split file status (`ready`, `broken`, `missing`) from checker status (`validated`, `rejected`, `neutral`) in audit receipts.
- Add an always-visible Reader toggle, click-to-expand tags, gallery modes, and bulk undo to the audit screen.
- Cap AI review loops at 1 to 2 rounds in CI and 3 to 5 rounds in live review, tied to `npm run verify`.

### 4. Rejected and deferred items
- **Rejected:** .NET, SQLite, React, Vue, PostgreSQL, 22-type game stats, write hashes on filtered reads, auto-jumping search boxes, sidecar files, and hidden switches.
- **Deferred:** time-bound `known_as` aliases until multi-act stories need them.

## What it does for each master

- **Master 1 (the product):** readers and image tools never see spoilers, and reviewers get a calm, clear screen.
- **Master 2 (the framework):** any story repo gets safe writes, time views, and clear errors with zero new packages.

## Consequences

- **Good:** one short record covers all four research streams.
- **Trade-off:** all screens and views stay in plain Node and plain HTML, with no extra packages.
