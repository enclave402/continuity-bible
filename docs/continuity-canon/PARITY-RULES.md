# Parity rules: one rule for each row of the parity matrix

**What this is:** the parity rules. For each row of the Phase 1 parity matrix, this page gives the rule that closes the gap, the gate that checks it, and how serious a break is.
**Why it exists:** the matrix showed rules with no check. A rule with no gate and no severity is a wish, so each row now has both.
**How to use it:** find the matrix row. Read the rule (an INV id in `canon/CANON.md`), the gate, and the severity. Phase 3 builds every gate marked "to build".
**Next step:** Phase 3 builds the blocker gates first.

*Also called:* gap closure plan, control mapping, remediation register.

## Key

- Row: the row number in `inventory/PARITY-MATRIX.md` on branch `claude/continuity-bible-phase-1`. Row r sits on line 13 + r.
- Status: the state Phase 1 recorded. MATCH rows are listed too, so no row is skipped.
- Gate: **existing** (runs now) or **to build in Phase 3**. A gate to build changes a file Phase 2 may not touch, so it is a directive here.
- Severity: **blocker** stops a merge. **warn** shows a message and does not stop. **info** is a note.

## Rules by row

| Row | Status | Rule that closes it | Gate | Severity |
| :-- | :-- | :--- | :--- | :-- |
| 1 | GAP | INV-001: no bare name or pronoun in ledger prompts. | To build in Phase 3: token and pronoun test in `scripts/check-art-ledger.mjs`, run on real ledgers. Existing `scripts/check.mjs` covers registered surfaces. | blocker |
| 2 | GAP / UNVERIFIED | INV-002: a recorded hash equals the hash of the file. | To build in Phase 3: hash recompute in `scripts/check-art-ledger.mjs`. | blocker |
| 3 | PARTIAL | INV-003: the ledger check runs on each real ledger. | To build in Phase 3: pass a real ledger path in the gate relator-app runs. Existing `--test` stays. | warn |
| 4 | PARTIAL | INV-004: a graded try names a maker and a different judge. | To build in Phase 3: `maker` and `judge` fields in `schemas/art-ledger.v1.schema.json`, and a test that they differ. Existing grade test at `check-art-ledger.mjs:113-114` stays. | warn |
| 5 | PARTIAL | INV-005: a prompt is real text, not a placeholder. | To build in Phase 3: reject placeholder text unless the try is marked `legacy` with a reason. | warn |
| 6 | MATCH | INV-006: path and hash are both set or both empty. | Existing: `scripts/check-art-ledger.mjs:62-66`. | info |
| 7 | MATCH (bible) / UNVERIFIED (relator-app) | INV-007: one banned-word list, in the schema. | Existing: `scripts/check-art-ledger.mjs:56-60`. A second list in relator-app stays deferred. | info |
| 8 | PARTIAL | INV-008: one picture, one place. | To build in Phase 3: extend `scripts/check-panel-contract.mjs:96` to story placements. | warn |
| 9 | GAP | INV-009: every check script is wired into a gate. | To build in Phase 3: add `check-panel-contract`, `check-affordance` and `check-pixel-readings` to `verify`, plus a test that lists unwired `check-*.mjs` files. | blocker |
| 10 | PARTIAL | INV-010: every doc page is grade 8 or below. | To build in Phase 3: run `scripts/reading-grade.mjs` over all `docs/**/*.md`. | warn |
| 11 | PARTIAL | INV-011: no push to `main`. | Existing: `scripts/git-hooks/pre-push:22-28`, where installed. To build in Phase 3: a server-side pipeline that runs `npm run verify`. | warn |
| 12 | MATCH | INV-012: GitHub gets only gated `main`. | Existing: `scripts/guard-publish-target.mjs`, `test/publish-guard.test.mjs`. | info |
| 13 | PARTIAL | INV-013: every trailer is written in `AGENTS.md` and checked in the repo. | To build in Phase 3: name all trailers in `AGENTS.md`; add a repo-local `Agent:` check. Existing hook hands off to a guard outside the repo. | warn |
| 14 | MATCH | INV-014: scratch is never committed. | Existing: `scripts/git-hooks/pre-commit:12-22`. | info |
| 15 | MATCH | INV-015: nothing private in the public repo. | Existing: `scripts/check-private.mjs`. | info |
| 16 | PARTIAL | INV-016: four header lines on every part. | Existing: `scripts/check-self-explaining.mjs`. The baseline of 84 parts only shrinks. | info |
| 17 | MATCH by state, no gate | INV-017: no packages beyond Node's library. | To build in Phase 3: a test that fails on any `dependencies` entry. | info |
| 18 | GAP | INV-018: every path a shipped script reads is in `files`. | To build in Phase 3: add `schemas/` to `files` and a test of read paths against `files`. | blocker |
| 19 | GAP (stale) | INV-019: package name, URLs and `$id` name the repo they live in. | To build in Phase 3: a test that compares `package.json` and every schema `$id`. | warn |
| 20 | UNVERIFIED | INV-020: relator-app runs the sync check in CI. | Existing in the bible: `scripts/sync-continuity-ssot.mjs`. To build in Phase 3: read relator-app's gate file and confirm the call. | warn |
| 21 | PARTIAL | INV-021 and INV-022: story checks cover every story; nothing is deleted. | To build in Phase 3: make `verify` loop over each story folder. Existing: `story.mjs:374` on `examples/story`. | warn |

## Why these severities

- **blocker:** the break makes a stated first rule false (names and pronouns, picture identity), breaks the package when installed (INV-018), or leaves a written check that never runs (INV-009).
- **warn:** the check exists in part, or the break harms quality and not the build.
- **info:** the rule already holds, or the gap is a missing guard on a state that is true today.

## Counts

Counts here are by reading the table above, not from memory: 21 rows, 4 blocker (rows 1, 2, 9, 18), 10 warn (rows 3, 4, 5, 8, 10, 11, 13, 19, 20, 21), 7 info (rows 6, 7, 12, 14, 15, 16, 17). Re-count with a script before you quote them elsewhere (Ethos 16).
