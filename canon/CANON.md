# Continuity canon: the invariants

**What this is:** the list of rules (invariants) that must stay true in continuity-bible and relator-app.
**Why it exists:** Phase 1 found rules that no script checks. Each rule here has a number, proof, an owner and a check.
**How to use it:** find an INV id. Read its owner and enforcement. Use `docs/continuity-canon/PARITY-RULES.md` for severity and `docs/continuity-canon/OWNERSHIP-MATRIX.md` before fixing.
**Next step:** Phase 3 builds every check marked "proposed".

*Also called:* control catalogue, policy register, rules of record.

## Evidence key

Evidence cites Phase 1 files on branch `claude/continuity-bible-phase-1`. Read them with `git show claude/continuity-bible-phase-1:<path>`.

- `PM:n` = `inventory/PARITY-MATRIX.md`, line n. Matrix row r sits on line 13 + r.
- `OW:n` = `inventory/OWNERSHIP.md`, line n. The first ownership row is line 14.

Enforcement states:

- **existing** — a script runs it now. "partial" means it covers only part of the rule.
- **proposed** — no full check exists. This page names the check for Phase 3 to build.
- **missing** — no check exists and none is named yet.

Nothing here edits an existing file. Where a rule needs one changed, the entry holds a directive for Phase 3.

Owner names: `continuity-bible` (the bible) and `relator-app`. relator-app is read-only in every phase.

## Entries

| ID | Statement | Evidence | Owner | Enforcement |
| :-- | :--- | :--- | :-- | :--- |
| INV-001 | No scene or prompt text holds a bare name or pronoun; it uses `{{id}}` tokens. This includes the art ledger. | PM:14 | continuity-bible | existing, partial: `scripts/check.mjs` covers registered surfaces only |
| INV-002 | For every try with a path and `sha256`, the hash of the file on disk equals the recorded hash. | PM:15, OW:16 | continuity-bible | proposed: `scripts/check-art-ledger.mjs` reads the file and recomputes the hash |
| INV-003 | The art ledger check runs on each real ledger file, not only on fixtures. | PM:16, OW:15 | continuity-bible | existing, partial: `package.json` runs `--test` only |
| INV-004 | Every graded try names a maker and a different judge. | PM:17, OW:18 | continuity-bible | existing, partial: `check-art-ledger.mjs:113-114` tests the grade only |
| INV-005 | A try's prompt is real text; a placeholder does not count. | PM:18 | continuity-bible | existing, partial: any non-empty string passes |
| INV-006 | A try has a picture path and a hash together, or neither. | PM:19 | continuity-bible | existing: `check-art-ledger.mjs:62-66` |
| INV-007 | The banned-word list has one home, the ledger schema, and no prompt holds a word from it. | PM:20, OW:17 | continuity-bible | existing: `check-art-ledger.mjs:56-60` |
| INV-008 | A scene or character picture is placed in one spot only; icons may repeat. | PM:21, OW:19 | continuity-bible | existing, partial: `check-panel-contract.mjs:96` covers panel files only |
| INV-009 | Every `scripts/check-*.mjs` is called from `verify`, a hook, or a named exception list. | PM:22, OW:30 | continuity-bible | proposed: add three scripts to `verify` and a test that lists unwired checks |
| INV-010 | Every page under `docs/` scores grade 8.0 or below on `scripts/reading-grade.mjs`. | PM:23, OW:21 | continuity-bible | existing, partial: headers and film glossary only |
| INV-011 | `main` changes only through a merged request on `origin`; no direct push. | PM:24, OW:23 | continuity-bible | existing, partial: `scripts/git-hooks/pre-push:22-28` runs only where installed |
| INV-012 | `github` receives `main` only, fast-forward, from the publish script. | PM:25, OW:23 | continuity-bible | existing: `scripts/guard-publish-target.mjs`, `test/publish-guard.test.mjs` |
| INV-013 | Every trailer a commit needs is written in `AGENTS.md`, and a repo script checks them. | PM:26, OW:24 | continuity-bible | existing, partial: the hook hands off to a guard outside the repo |
| INV-014 | Files under `.context/scratch/` are never committed. | PM:27, OW:26 | continuity-bible | existing: `scripts/git-hooks/pre-commit:12-22` |
| INV-015 | No personal data, local path, key or private project name is committed. | PM:28, OW:25 | continuity-bible | existing: `scripts/check-private.mjs` |
| INV-016 | Each script, doc and schema opens with the four header lines. | PM:29, OW:22 | continuity-bible | existing: `scripts/check-self-explaining.mjs`, shrink-only baseline of 84 parts |
| INV-017 | `package.json` has no `dependencies` key. | PM:30 | continuity-bible | proposed: a test that fails on any `dependencies` entry |
| INV-018 | Every path a shipped script reads is in the `files` list in `package.json`. | PM:31, OW:29 | continuity-bible | proposed: a test that checks each relative read path against `files` |
| INV-019 | Package name, URLs and schema `$id` name the repo they live in. | PM:32, OW:29 | continuity-bible | proposed: a test that compares `package.json` and every `$id` |
| INV-020 | relator-app pins one engine version and runs `sync-continuity-ssot.mjs` in CI. | PM:33, OW:27 | continuity-bible | existing in the bible; relator-app use UNVERIFIED |
| INV-021 | `story.mjs check` runs on every story in the repo, not only the example. | PM:34 | continuity-bible | existing, partial: `verify` checks `examples/story` only |
| INV-022 | No picture, panel, slot or prompt is deleted or overwritten; a new version gets a new file name. | PM:34, OW:20 | continuity-bible | existing, partial: `check-story-retired.mjs` covers the example story only |
| INV-023 | Schemas live in `schemas/`; no `scripts/*.schema.json` copies exist. | OW:35 | continuity-bible | proposed: a test for stray `scripts/*.schema.json` files |

Directives for Phase 3 (the file named is changed by Phase 3, not here):

- INV-001: add a token and pronoun test to `scripts/check-art-ledger.mjs`.
- INV-002: recompute the hash from the file in the same script.
- INV-003: call the check with a real ledger path in the gate relator-app runs.
- INV-004: add `maker` and `judge` fields to `schemas/art-ledger.v1.schema.json` and check they differ.
- INV-005: reject known placeholder text unless the try is marked `legacy` with a reason.
- INV-008: extend the check to story placements.
- INV-009: add `check-panel-contract`, `check-affordance` and `check-pixel-readings` to `verify`.
- INV-010: run the scorer over all `docs/**/*.md`.
- INV-011: add a server-side pipeline that runs `npm run verify`.
- INV-013: name all required trailers in `AGENTS.md`; add a repo-local `Agent:` check.
- INV-018: add `schemas/` to `files`.
- INV-019: keep the repo name in one place.
- INV-021: make `verify` loop over each story folder.
- INV-022: extend the retired-file check beyond the example story.
- INV-023: move or link script-side schemas.

## Entries as data

The same entries as data. `schemas/canon.schema.json` validates this block. A rule that is not "existing" must carry a `directive`.

```json canon-data
{
  "entries": [
    {"id":"INV-001","statement":"No scene or prompt text holds a bare name or pronoun; it uses {{id}} tokens. This includes the art ledger.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":14}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"scripts/check.mjs covers registered surfaces only"},"directive":"Add a token and pronoun test to scripts/check-art-ledger.mjs."},
    {"id":"INV-002","statement":"For every try with a path and sha256, the hash of the file on disk equals the recorded hash.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":15},{"file":"inventory/OWNERSHIP.md","line":16}],"owning_repo":"continuity-bible","enforcement":{"status":"proposed","mechanism":"scripts/check-art-ledger.mjs reads the file and recomputes the hash"},"directive":"Recompute the hash from the file in scripts/check-art-ledger.mjs."},
    {"id":"INV-003","statement":"The art ledger check runs on each real ledger file, not only on fixtures.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":16},{"file":"inventory/OWNERSHIP.md","line":15}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"package.json runs --test only"},"directive":"Call the check with a real ledger path in the gate relator-app runs."},
    {"id":"INV-004","statement":"Every graded try names a maker and a different judge.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":17},{"file":"inventory/OWNERSHIP.md","line":18}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"scripts/check-art-ledger.mjs:113-114 tests the grade only"},"directive":"Add maker and judge fields to schemas/art-ledger.v1.schema.json and check they differ."},
    {"id":"INV-005","statement":"A try's prompt is real text; a placeholder does not count.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":18}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"scripts/check-art-ledger.mjs accepts any non-empty string"},"directive":"Reject known placeholder text unless the try is marked legacy with a reason."},
    {"id":"INV-006","statement":"A try has a picture path and a hash together, or neither.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":19}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"full","mechanism":"scripts/check-art-ledger.mjs:62-66"}},
    {"id":"INV-007","statement":"The banned-word list has one home, the ledger schema, and no prompt holds a word from it.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":20},{"file":"inventory/OWNERSHIP.md","line":17}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"full","mechanism":"scripts/check-art-ledger.mjs:56-60"}},
    {"id":"INV-008","statement":"A scene or character picture is placed in one spot only; icons may repeat.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":21},{"file":"inventory/OWNERSHIP.md","line":19}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"scripts/check-panel-contract.mjs:96 covers panel files only"},"directive":"Extend the check to story placements."},
    {"id":"INV-009","statement":"Every scripts/check-*.mjs is called from verify, a hook, or a named exception list.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":22},{"file":"inventory/OWNERSHIP.md","line":30}],"owning_repo":"continuity-bible","enforcement":{"status":"proposed","mechanism":"Add three scripts to verify and a test that lists unwired checks"},"directive":"Add check-panel-contract, check-affordance and check-pixel-readings to verify."},
    {"id":"INV-010","statement":"Every page under docs/ scores grade 8.0 or below on scripts/reading-grade.mjs.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":23},{"file":"inventory/OWNERSHIP.md","line":21}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"scripts/reading-grade.mjs is applied to headers and the film glossary only"},"directive":"Run the scorer over all docs/**/*.md."},
    {"id":"INV-011","statement":"main changes only through a merged request on origin; no direct push.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":24},{"file":"inventory/OWNERSHIP.md","line":23}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"scripts/git-hooks/pre-push:22-28 runs only where installed"},"directive":"Add a server-side pipeline that runs npm run verify."},
    {"id":"INV-012","statement":"github receives main only, fast-forward, from the publish script.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":25},{"file":"inventory/OWNERSHIP.md","line":23}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"full","mechanism":"scripts/guard-publish-target.mjs and test/publish-guard.test.mjs"}},
    {"id":"INV-013","statement":"Every trailer a commit needs is written in AGENTS.md, and a repo script checks them.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":26},{"file":"inventory/OWNERSHIP.md","line":24}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"scripts/git-hooks/commit-msg:9-10 hands off to a guard outside the repo"},"directive":"Name all required trailers in AGENTS.md and add a repo-local Agent: check."},
    {"id":"INV-014","statement":"Files under .context/scratch/ are never committed.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":27},{"file":"inventory/OWNERSHIP.md","line":26}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"full","mechanism":"scripts/git-hooks/pre-commit:12-22"}},
    {"id":"INV-015","statement":"No personal data, local path, key or private project name is committed.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":28},{"file":"inventory/OWNERSHIP.md","line":25}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"full","mechanism":"scripts/check-private.mjs"}},
    {"id":"INV-016","statement":"Each script, doc and schema opens with the four header lines.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":29},{"file":"inventory/OWNERSHIP.md","line":22}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"full","mechanism":"scripts/check-self-explaining.mjs with a shrink-only baseline of 84 parts"}},
    {"id":"INV-017","statement":"package.json has no dependencies key.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":30}],"owning_repo":"continuity-bible","enforcement":{"status":"proposed","mechanism":"A test that fails on any dependencies entry"},"directive":"Add a test that fails if dependencies is present and non-empty."},
    {"id":"INV-018","statement":"Every path a shipped script reads is in the files list in package.json.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":31},{"file":"inventory/OWNERSHIP.md","line":29}],"owning_repo":"continuity-bible","enforcement":{"status":"proposed","mechanism":"A test that checks each relative read path against files"},"directive":"Add schemas/ to files and add the test."},
    {"id":"INV-019","statement":"Package name, URLs and schema $id name the repo they live in.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":32},{"file":"inventory/OWNERSHIP.md","line":29}],"owning_repo":"continuity-bible","enforcement":{"status":"proposed","mechanism":"A test that compares package.json and every $id"},"directive":"Keep the repo name in one place and test it."},
    {"id":"INV-020","statement":"relator-app pins one engine version and runs sync-continuity-ssot.mjs in CI.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":33},{"file":"inventory/OWNERSHIP.md","line":27}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"scripts/sync-continuity-ssot.mjs in the bible; relator-app use UNVERIFIED"},"directive":"Read relator-app's gate file in a later phase and confirm the CI call."},
    {"id":"INV-021","statement":"story.mjs check runs on every story in the repo, not only the example.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":34}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"verify checks examples/story only"},"directive":"Make verify loop over each story folder."},
    {"id":"INV-022","statement":"No picture, panel, slot or prompt is deleted or overwritten; a new version gets a new file name.","evidence":[{"file":"inventory/PARITY-MATRIX.md","line":34},{"file":"inventory/OWNERSHIP.md","line":20}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"scripts/check-story-retired.mjs covers the example story only"},"directive":"Extend the retired-file check beyond the example story."},
    {"id":"INV-023","statement":"Schemas live in schemas/; no scripts/*.schema.json copies exist.","evidence":[{"file":"inventory/OWNERSHIP.md","line":35}],"owning_repo":"continuity-bible","enforcement":{"status":"proposed","mechanism":"A test for stray scripts/*.schema.json files"},"directive":"Move or link script-side schemas and add the test."}
  ]
}
```

## Deferred

These fail the quality test (testable, cited, owned), so they are not rules yet.

| Item | Reason |
| :--- | :--- |
| relator-app gate list (`continuity.gates.json`) | Absent at the allowlisted path (OW:28). Cannot test what was not read. |
| A second banned-word list in relator-app `lint-prompt-style.mjs` | File not found (PM:20). INV-007 covers the bible home. |
| `verify-art-provenance.mjs` as a second hash checker | File not found (PM:15, OW:37). INV-002 states the rule. |
| Whether relator-app runs the sync check | Unverified (PM:33). INV-020 states the rule. |
