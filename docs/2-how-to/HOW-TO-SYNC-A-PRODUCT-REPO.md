---
title: How to keep a product repo in sync with the bible
doc_id: how-to-sync-a-product-repo
triadic_leg: diataxis
diataxis_mode: solve
canonical_path: docs/2-how-to/HOW-TO-SYNC-A-PRODUCT-REPO.md
status: active
last_reviewed: 2026-11-08
canonical: true
what: A way to copy files from this bible into a product repo and keep the copies in sync.
why: A copy someone edits in place drifts away from the bible, and nobody sees it until the two disagree.
how: List the files in one manifest, pull them once at one commit, and run the check in your CI.
next: A new story repo starts from the engine list in step 1. An older repo checks its pins in step 3.
---

# How to keep a product repo in sync with the bible

**What this is.** A way to copy files from this bible into your own story's repo (the product repo) and prove the copies stay the same.
**Why it exists.** The bible holds the rules. Your repo holds a story that follows them. A copied file that someone edits in place drifts away from the bible, and nobody sees it until the two disagree.
**How to use it.** List the files in one small file (the manifest), pull them once, and run the check in your CI.
**Next step.** A new story repo starts from the engine list in step 1. An older repo runs the check in step 3.

*Also called:* pinned dependency, vendoring with a lockfile, single source of truth (SSOT), policy as code.

*Terms:* [one home for each fact](../4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md) · [rules the computer checks](../4-explanation/concepts/RULES-THE-COMPUTER-CHECKS.md) · [gate](../4-explanation/concepts/GATE.md) · [two masters](../4-explanation/concepts/TWO-MASTERS.md) · [self-explaining part](../4-explanation/concepts/SELF-EXPLAINING-PART.md). All terms: [concept index](../3-reference/CONCEPT-INDEX.md).

## The idea in one line

Your repo pulls one fixed version of the bible (a commit), and keeps a fingerprint (a sha256 hash) of every file it copied. The bible never pushes into your repo.

## 1. Write the manifest

A new story repo does not write this by hand. It copies the bible's engine list, `examples/continuity-sync.template.json`, which names every engine file. See [step 1 of the adoption guide](HOW-TO-ADOPT-THE-REGISTRY.md#1-pull-the-engine).

To pull only some files, put a manifest anywhere in your repo, for example `scripts/continuity-sync.json`:

```json
{
  "_about": "What this is, why it exists, how to use it, next step.",
  "bible": { "commit": "", "track": "origin/main" },
  "bibleVersion": "1.0.0",
  "files": [
    { "source": "scripts/check-signature-lock.mjs", "target": "scripts/check-signature-lock.mjs", "kind": "check" },
    { "source": "scripts/sync-continuity-ssot.mjs", "target": "scripts/sync-continuity-ssot.mjs", "kind": "check" },
    { "source": "scripts/sync-continuity-ssot.config.json", "target": "scripts/sync-continuity-ssot.config.json", "kind": "check" },
    { "source": "scripts/wardrobe-and-props.v1.schema.json", "target": "schema/wardrobe-and-props.v1.schema.json", "kind": "schema" }
  ]
}
```

- `source` is the path in the bible; `target` is the path in your repo.
- `kind` is `schema`, `check` or `doc`. Schemas get stricter rules (step 4).
- `track` is the bible branch you compare against when the bible is on your machine.
- `bibleVersion` pins the shared contract version independently of the git commit and `manifest_version`. The sync check compares file hashes; consumers must also call the Bible's `checkBibleCompatibility(pinnedVersion)` helper at runtime before accepting a contract. The current rule is same-major compatibility: `1.x.y` pins accept other `1.x.y` versions; a major change requires migration.
- For the provider-neutral image-check contract, vendor `schemas/image-check-contract.v1.schema.json`, `scripts/gates/image-check-contract.mjs`, and `scripts/sync-manifest.json` (the template includes all three). Import `checkBibleCompatibility` and run `checkBibleCompatibility(syncManifest.bibleVersion)` before validating requests or verdicts. The helper compares the consumer's pinned version with the vendored manifest's canonical `bibleVersion`. The evaluator also exports `validateCheckRequest`, `validateCheckVerdict`, and `validateHumanDecision`.
- `scripts/sync-continuity-ssot.config.json` holds the check's limits. List it next to the script, in the same folder. The check stops and names the fix if it is missing.

## 2. Pull and pin

From your repo's root folder, with a bible checkout on your machine:

```bash
CONTINUITY_BIBLE_DIR=<path to your bible checkout> node <bible>/scripts/sync-continuity-ssot.mjs --pull scripts/continuity-sync.json --ref <commit>
```

This copies each file as it is at that commit, then writes the commit and each file's hash into the manifest. Commit the copies and the manifest together.

## 3. Check in CI

Add one line to your CI:

```bash
node scripts/sync-continuity-ssot.mjs --check scripts/continuity-sync.json
```

Your CI runner does not need the bible. The check hashes each copy and compares it with the pinned hash, so an edit made in place fails the build. Make the change in the bible first, then pull again.

The check also looks for a **fork**: a second copy of an engine file outside the pinned ones. A fork is a file with the same name as an engine file that shares much of its text. The share it must reach, and the rest of the limits, are in `scripts/sync-continuity-ssot.config.json`, each with its reason. A file that only shares a name is printed as `not a fork`, with its share, so you can see the call. A fork fails with `Pull it, do not copy it`. Move any change only the fork has into the bible, use the pinned copy, then delete the fork.

If your repo has more than one manifest, check them all in one run. Then a file one manifest pins is not called a fork by another:

```bash
node scripts/sync-continuity-ssot.mjs --check scripts/continuity-sync.json scripts/continuity-sync-film.json
```

When `CONTINUITY_BIBLE_DIR` is set (on your own machine), the check does three more things:

- It proves each pinned hash matches the bible at the pinned commit.
- It fails on a **stale pin**: a pinned file the bible changed after your pinned commit. A bible commit that touches none of your pinned files does not fail. A pin newer than the track (bible work not merged yet) does not fail either; the check notes it. The check prints how many bible commits your pin is behind.
- It reads the bible's engine list, so it finds a fork of any engine file, even one your manifest never listed.

*Also called:* dependency freshness check (a stale pin), copy detection (a fork).

## 4. When the bible changes a schema

Schemas carry a version in their name (`.v1.`). If a pinned schema changed in the bible, the check fails with `SCHEMA_MOVED` until you move the pin. Write a migration for your data, then pull with it:

```bash
node <bible>/scripts/sync-continuity-ssot.mjs --pull scripts/continuity-sync.json --migration <your migration file>
```

The pull refuses a changed schema without `--migration`, and records the file on the entry. The new pin and the migration land in one merge request.

## What each line of the check means

| Line | Meaning | Fix |
| :--- | :--- | :--- |
| `OK` | the copy matches its pin | none |
| `CHANGED` | the copy was edited in place | change the bible, then pull |
| `MISSING` | the copy is gone | pull, or remove the entry |
| `NOT_PINNED` | the manifest was never pulled | pull once |
| `PIN_WRONG` | the pinned hash is not the bible's at that commit | pull |
| `SCHEMA_MOVED` | a schema changed in the bible | pull with `--migration` |
| `STALE` | a check or doc you pinned changed in the bible after your pin | pull, then commit the copies and the manifest together |
| `FORK` | a file outside the pinned copies has an engine file's name and much of its text | move its own changes into the bible, use the pinned copy, delete the fork |
| `INFO` | a note, such as how far behind the pin is, a pin newer than the track, or a same-name file that is not a fork | none |
