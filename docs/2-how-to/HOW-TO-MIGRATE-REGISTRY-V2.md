---
title: Migrate a character registry to version 2
doc_id: how-to-migrate-registry-v2
triadic_leg: diataxis
diataxis_mode: task
canonical_path: docs/2-how-to/HOW-TO-MIGRATE-REGISTRY-V2.md
status: active
last_reviewed: 2026-11-29
canonical: true
what: Safe way to move a version 1 registry to version 2.
why: Put each name and story in one identity block. Keep missing look facts in view.
how: Run a dry run, write a new file, read TODOs, then fill facts from canon.
next: Run the checks after the new record is complete.
---

# Migrate a character registry to version 2

**What this is:** a safe move from the old registry shape to the one-record shape.

**Why it exists:** each character now has one `identity` block and one `spine`. A missing fact is a TODO, not a guess.

**How to use it:** start with a dry run:

```bash
node scripts/migrate-character-registry.mjs --input character-registry.json
```

Write a new file only after reading the report:

```bash
node scripts/migrate-character-registry.mjs \
  --input character-registry.json \
  --output character-registry.v2.json
```

The command moves names, forms, pronouns, kind, role and story membership under `identity`. It moves old `born`, `height` and `turnaround` fields into an existing `spine`. Ages are removed because they come from the birth date and story year.

The command does not invent visual facts. Fields not covered by this step stay under `legacy`, with the destination named in `identity.todo`. An entry with no spine is listed in `spine_policy.pending` until its full visual record is written from canon.

The command is safe to run twice. A version 2 input is returned unchanged. It does not overwrite the input unless you explicitly use `--in-place`.

## What to review

- `identity.todo`: facts that still need a canon source or a later migration step.
- `spine_policy.pending`: entries that still need a full spine.
- `legacy`: preserved data that must not become a second source of truth. Move each item before the registry is treated as complete.
- `warnings`: conflicts where the existing spine won over an old field.

The migration is complete only when `legacy` is empty, the TODO list is resolved, every required spine is present, and the normal registry gate passes.
