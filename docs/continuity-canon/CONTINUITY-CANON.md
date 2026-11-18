# Continuity canon: the invariants

**What this is:** the list of rules (invariants) that must stay true in continuity-bible and relator-app.
**Why it exists:** Phase 1 found rules that no script checks. Each rule here has a number, proof, an owner and a check.
**How to use it:** find an INV id. Read its owner and enforcement. Use `PARITY-RULES.md` for severity and `OWNERSHIP-MATRIX.md` before fixing.
**Next step:** Phase 3 builds every check marked "missing" or "proposed".

*Also called:* control catalogue, policy register, rules of record.

## Evidence key

Evidence cites Phase 1 files on branch `claude/continuity-bible-phase-1`. Read them with `git show claude/continuity-bible-phase-1:<path>`.

- `PM:n` = `inventory/PARITY-MATRIX.md`, line n. Matrix row r sits on line 13 + r.
- `OW:n` = `inventory/OWNERSHIP.md`, line n. The first ownership row is line 14.

Enforcement states: **existing** (a script runs it now), **missing** (no check exists), **proposed** (a check is named here for Phase 3). A rule marked "existing, partial" has a check that covers only part of it.

Nothing here edits an existing file. Where a rule needs one changed, the entry holds a **Directive** for Phase 3.

## Names and art

### INV-001: Names and pronouns are tokens everywhere
- **Statement:** No surface that holds scene or prompt text may contain a bare character name or pronoun. It uses `{{id}}` or `{{id:pronoun}}` tokens. This includes the art ledger.
- **Evidence:** PM:14 (row 1). Relator ledger has 66 bare-pronoun lines (Grep count in Phase 1).
- **Owner:** bible. Relator-app holds the data that breaks it.
- **Enforcement:** existing for registered surfaces (`scripts/check.mjs`). Missing for ledger prompts.
- **Directive:** add a token and pronoun test to `scripts/check-art-ledger.mjs`.

### INV-002: A recorded hash matches the picture file
- **Statement:** For every try with a path and a `sha256`, the hash of the file on disk equals the recorded hash.
- **Evidence:** PM:15 (row 2); OW:16.
- **Owner:** bible states it. Relator-app holds the data and the pictures.
- **Enforcement:** missing. The bible check only tests the hash format. The relator-app script `verify-art-provenance.mjs` was not found (UNVERIFIED).
- **Directive:** the ledger check reads the file and recomputes the hash.

### INV-003: The ledger check runs on the real ledger
- **Statement:** The art ledger check runs against each real ledger file, not only against built-in fixtures.
- **Evidence:** PM:16 (row 3); OW:15.
- **Owner:** bible.
- **Enforcement:** existing, partial. `npm run verify` runs `--test` only (`package.json:41`).
- **Directive:** call the check with a real ledger path in the gate that relator-app runs.

### INV-004: The maker does not grade its own work
- **Statement:** Every graded try names who made it and who judged it. They are not the same.
- **Evidence:** PM:17 (row 4); OW:18. Relator ledger: 4 `pass` grades and 4 `verified` or `wired` statuses among 115 plates (Phase 1 counts).
- **Owner:** bible (Ethos 11).
- **Enforcement:** existing, partial. `check-art-ledger.mjs:113-114` tests the grade only. No judge field exists.
- **Directive:** add `maker` and `judge` fields to `schemas/art-ledger.v1.schema.json`. Check that they differ.

### INV-005: A try holds a prompt that can be repeated
- **Statement:** A try's prompt is real text. A placeholder does not count.
- **Evidence:** PM:18 (row 5). 99 prompts begin "No studio prompt file was saved" (Phase 1 count).
- **Owner:** bible rule. Relator-app data.
- **Enforcement:** existing, partial. The check accepts any non-empty string.
- **Directive:** reject known placeholder text. Allow it only on tries marked `legacy` with a reason.

### INV-006: A path and a hash are both set or both empty
- **Statement:** A try has a picture path and a hash together, or neither.
- **Evidence:** PM:19 (row 6).
- **Owner:** bible.
- **Enforcement:** existing (`check-art-ledger.mjs:62-66`).

### INV-007: Banned cartoon words stay out of prompts
- **Statement:** The banned word list has one home, the ledger schema. No prompt holds a word from it. No second list exists in another repo.
- **Evidence:** PM:20 (row 7); OW:17.
- **Owner:** bible.
- **Enforcement:** existing in bible (`check-art-ledger.mjs:56-60`). Any relator-app copy is UNVERIFIED (see Deferred).

### INV-008: One picture, one place
- **Statement:** A scene or character picture is placed in one spot only. Icons may repeat.
- **Evidence:** PM:21 (row 8); OW:19.
- **Owner:** bible (Ethos 10).
- **Enforcement:** existing, partial. `check-panel-contract.mjs:96` covers panel files only.
- **Directive:** extend the check to story placements, then add it to `verify` (see INV-009).

### INV-022: Pictures, panels and slots are never deleted
- **Statement:** No picture, panel, slot or prompt is removed or overwritten. A new version gets a new file name.
- **Evidence:** PM:34 (row 21); OW:20.
- **Owner:** bible.
- **Enforcement:** existing for the example story only (`check-story-retired.mjs` via `story.mjs:374`).
- **Directive:** see INV-021.

## Gates and reading level

### INV-009: Every check script is wired into a gate
- **Statement:** Each `check-*.mjs` script is called from `verify`, a hook, or a named allowlist of exceptions.
- **Evidence:** PM:22 (row 9); OW:30. `check-panel-contract`, `check-affordance` and `check-pixel-readings` exist only as npm scripts.
- **Owner:** bible.
- **Enforcement:** missing.
- **Directive:** add the three scripts to the `verify` chain. Add a test that lists every `scripts/check-*.mjs` and fails on any that no gate calls.

### INV-010: Docs read at grade 8 or below
- **Statement:** Every page under `docs/` scores grade 8.0 or below on `scripts/reading-grade.mjs`.
- **Evidence:** PM:23 (row 10); OW:21.
- **Owner:** bible (Ethos 1).
- **Enforcement:** existing, partial. Only headers and the film glossary are scored.
- **Directive:** run the scorer over all `docs/**/*.md`.

### INV-016: Every part opens with a four-line header
- **Statement:** Each script, doc and schema opens with the four lines: what, why, how, next step.
- **Evidence:** PM:29 (row 16); OW:22. 84 of 247 parts sit in a baseline (Phase 1 output).
- **Owner:** bible (Ethos 4).
- **Enforcement:** existing (`check-self-explaining.mjs`). The baseline only shrinks.

## Git and publishing

### INV-011: Nothing is pushed to `main`
- **Statement:** `main` changes only through a merged request on `origin`. No direct push.
- **Evidence:** PM:24 (row 11); OW:23.
- **Owner:** bible.
- **Enforcement:** existing, partial. `scripts/git-hooks/pre-push:22-28` runs only where installed. No server-side check exists (no `.gitlab-ci.yml`).
- **Directive:** add a server-side pipeline that runs `npm run verify`, and note that branch protection is set on `origin`.

### INV-012: GitHub gets only gated `main`
- **Statement:** `github` receives `main` only, fast-forward, from the publish script.
- **Evidence:** PM:25 (row 12).
- **Owner:** bible.
- **Enforcement:** existing (`guard-publish-target.mjs`, `test/publish-guard.test.mjs`).

### INV-013: Commit trailers are stated in the repo
- **Statement:** Every trailer a commit needs is written in `AGENTS.md`, and a repo script checks the trailers.
- **Evidence:** PM:26 (row 13); OW:24. The machine guard demanded `Delivers:` and `Requested:`, which `AGENTS.md` does not name.
- **Owner:** bible.
- **Enforcement:** existing, partial. The hook hands off to a guard outside the repo and does nothing if it is absent.
- **Directive:** name all required trailers in `AGENTS.md`. Add a repo-local check for `Agent:`.

### INV-014: Scratch is never committed
- **Statement:** Files under `.context/scratch/` are never committed.
- **Evidence:** PM:27 (row 14); OW:26.
- **Owner:** bible.
- **Enforcement:** existing (`pre-commit:12-22`).

### INV-015: Nothing private reaches the public repo
- **Statement:** No personal data, local path, key or private project name is committed.
- **Evidence:** PM:28 (row 15); OW:25.
- **Owner:** bible.
- **Enforcement:** existing (`scripts/check-private.mjs`).

## Packaging and sync

### INV-017: No packages beyond Node's library
- **Statement:** `package.json` has no `dependencies` key.
- **Evidence:** PM:30 (row 17).
- **Owner:** bible.
- **Enforcement:** missing. True by state only.
- **Directive:** add a test that fails if `dependencies` is present and non-empty.

### INV-018: Published files include what scripts read
- **Statement:** Every path a shipped script reads is in the `files` list in `package.json`.
- **Evidence:** PM:31 (row 18); OW:29. `schemas/` is read at `check-art-ledger.mjs:19` but is not listed.
- **Owner:** bible.
- **Enforcement:** missing.
- **Directive:** add `schemas/` to `files`. Add a test that checks each relative read path against `files`.

### INV-019: Package identity matches the repo
- **Statement:** Package name, URLs and schema `$id` name the repo they live in.
- **Evidence:** PM:32 (row 19). Package says `narrative-token-ssot`. Schema and `AGENTS.md` say `enclave402/continuity-bible`.
- **Owner:** bible.
- **Enforcement:** missing.
- **Directive:** one source for the repo name. A test compares `package.json` and every `$id`.

### INV-020: Each product repo runs the sync check in CI
- **Statement:** relator-app pins one engine version and runs `sync-continuity-ssot.mjs` in CI. Forks and stale pins fail.
- **Evidence:** PM:33 (row 20); OW:27.
- **Owner:** bible owns the check. relator-app owns its manifest and its CI.
- **Enforcement:** existing in bible. relator-app use UNVERIFIED.

### INV-021: Story checks cover every story
- **Statement:** `story.mjs check` runs on every story in the repo, not only the example.
- **Evidence:** PM:34 (row 21).
- **Owner:** bible.
- **Enforcement:** existing, partial. `verify` checks `examples/story` only.
- **Directive:** make `verify` loop over each story folder.

### INV-023: One home for schemas
- **Statement:** Schemas live in `schemas/`. No `scripts/*.schema.json` copies exist.
- **Evidence:** OW:35 (duplication note 2).
- **Owner:** bible.
- **Enforcement:** missing.
- **Directive:** move or link the script-side schemas. Add a test for stray `scripts/*.schema.json` files.

## Deferred

These fail the quality test (testable, cited, owned), so they are not rules yet.

| Item | Reason |
| :--- | :--- |
| relator-app gate list (`continuity.gates.json`) | Absent at the allowlisted path (OW:28). Cannot test what was not read. Needs a Phase 1 re-read with the worktree copy allowed. |
| A second banned word list in relator-app `lint-prompt-style.mjs` | File not found (PM:20). INV-007 covers the bible home. |
| `verify-art-provenance.mjs` as a second hash checker | File not found (PM:15, OW:37). INV-002 states the rule. |
| Whether relator-app runs the sync check | Unverified (PM:33). INV-020 states the rule. |
