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
    {"id":"INV-001","statement":"No scene or prompt text holds a bare name or pronoun; it uses {{id}} tokens. This includes the art ledger.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":13},{"file":"scripts/verify-continuity.mjs","line":162}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"G01-prompt-tokens (blocker) at proposals/gates-phase-3/continuity.gates.json:13, run by scripts/verify-continuity.mjs:162"},"directive":"Add a token and pronoun test to scripts/check-art-ledger.mjs."},
    {"id":"INV-002","statement":"For every try with a path and sha256, the hash of the file on disk equals the recorded hash.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":22},{"file":"scripts/verify-continuity.mjs","line":163}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"G02-picture-hash (blocker) at proposals/gates-phase-3/continuity.gates.json:22, run by scripts/verify-continuity.mjs:163"},"directive":"Record a real ledger at data/art-ledger.json so G02 stops skipping. The recompute is written and wired."},
    {"id":"INV-003","statement":"The art ledger check runs on each real ledger file, not only on fixtures.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":31},{"file":"scripts/verify-continuity.mjs","line":164}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"G03-real-ledger-run (warn) at proposals/gates-phase-3/continuity.gates.json:31, run by scripts/verify-continuity.mjs:164"},"directive":"Call the check with a real ledger path in the gate relator-app runs."},
    {"id":"INV-004","statement":"Every graded try names a maker and a different judge.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":40},{"file":"scripts/verify-continuity.mjs","line":168}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"G04-maker-judge (warn) at proposals/gates-phase-3/continuity.gates.json:40, run by scripts/verify-continuity.mjs:168"},"directive":"Add maker and judge fields to schemas/art-ledger.v1.schema.json and check they differ."},
    {"id":"INV-005","statement":"A try's prompt is real text; a placeholder does not count.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":49},{"file":"scripts/verify-continuity.mjs","line":169}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"G05-prompt-placeholder (warn) at proposals/gates-phase-3/continuity.gates.json:49, run by scripts/verify-continuity.mjs:169"},"directive":"Reject known placeholder text unless the try is marked legacy with a reason."},
    {"id":"INV-006","statement":"A try has a picture path and a hash together, or neither.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":58},{"file":"scripts/verify-continuity.mjs","line":170}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"full","mechanism":"G06-path-hash-pair (info) at proposals/gates-phase-3/continuity.gates.json:58, run by scripts/verify-continuity.mjs:170"}},
    {"id":"INV-007","statement":"The banned-word list has one home, the ledger schema, and no prompt holds a word from it.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":67},{"file":"scripts/verify-continuity.mjs","line":171}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"full","mechanism":"G07-banned-words (info) at proposals/gates-phase-3/continuity.gates.json:67, run by scripts/verify-continuity.mjs:171"}},
    {"id":"INV-008","statement":"A scene or character picture is placed in one spot only; icons may repeat.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":76},{"file":"scripts/verify-continuity.mjs","line":172}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"G08-one-place (warn) at proposals/gates-phase-3/continuity.gates.json:76, run by scripts/verify-continuity.mjs:172"},"directive":"Extend the check to story placements."},
    {"id":"INV-009","statement":"Every scripts/check-*.mjs is called from verify, a hook, or a named exception list.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":85},{"file":"scripts/verify-continuity.mjs","line":173}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"G09-wired-checks (blocker) at proposals/gates-phase-3/continuity.gates.json:85, run by scripts/verify-continuity.mjs:173"},"directive":"Wire the remaining check-*.mjs scripts that are on G09's allow list. G09 already fails on an unwired one."},
    {"id":"INV-010","statement":"Every page under docs/ scores grade 8.0 or below on scripts/reading-grade.mjs.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":94},{"file":"scripts/verify-continuity.mjs","line":182}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"G10-docs-grade (warn) at proposals/gates-phase-3/continuity.gates.json:94, run by scripts/verify-continuity.mjs:182"},"directive":"Run the scorer over all docs/**/*.md."},
    {"id":"INV-011","statement":"main changes only through a merged request on origin; no direct push.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":103},{"file":"scripts/verify-continuity.mjs","line":203}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"G11-server-pipeline (warn) at proposals/gates-phase-3/continuity.gates.json:103, run by scripts/verify-continuity.mjs:203"},"directive":"Add a server-side pipeline that runs npm run verify."},
    {"id":"INV-012","statement":"github receives main only, fast-forward, from the publish script.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":112},{"file":"scripts/verify-continuity.mjs","line":210}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"full","mechanism":"G12-publish-guard (info) at proposals/gates-phase-3/continuity.gates.json:112, run by scripts/verify-continuity.mjs:210"}},
    {"id":"INV-013","statement":"Every trailer a commit needs is written in AGENTS.md, and a repo script checks them.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":121},{"file":"scripts/verify-continuity.mjs","line":214}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"G13-trailers-documented (warn) at proposals/gates-phase-3/continuity.gates.json:121, run by scripts/verify-continuity.mjs:214"},"directive":"Name all required trailers in AGENTS.md and add a repo-local Agent: check."},
    {"id":"INV-014","statement":"Files under .context/scratch/ are never committed.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":130},{"file":"scripts/verify-continuity.mjs","line":223}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"full","mechanism":"G14-scratch-guard (info) at proposals/gates-phase-3/continuity.gates.json:130, run by scripts/verify-continuity.mjs:223"}},
    {"id":"INV-015","statement":"No personal data, local path, key or private project name is committed.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":139},{"file":"scripts/verify-continuity.mjs","line":228}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"full","mechanism":"G15-private-gate (info) at proposals/gates-phase-3/continuity.gates.json:139, run by scripts/verify-continuity.mjs:228"}},
    {"id":"INV-016","statement":"Each script, doc and schema opens with the four header lines.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":148},{"file":"scripts/verify-continuity.mjs","line":233}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"full","mechanism":"G16-header-gate (info) at proposals/gates-phase-3/continuity.gates.json:148, run by scripts/verify-continuity.mjs:233"}},
    {"id":"INV-017","statement":"package.json has no dependencies key.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":157},{"file":"scripts/verify-continuity.mjs","line":238}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"full","mechanism":"G17-no-dependencies (info) at proposals/gates-phase-3/continuity.gates.json:157, run by scripts/verify-continuity.mjs:238"}},
    {"id":"INV-018","statement":"Every path a shipped script reads is in the files list in package.json.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":166},{"file":"scripts/verify-continuity.mjs","line":244}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"G18-files-cover-reads (blocker) at proposals/gates-phase-3/continuity.gates.json:166, run by scripts/verify-continuity.mjs:244"},"directive":"Extend G18 to walk every read path, not only schemas/ and scripts/."},
    {"id":"INV-019","statement":"Package name, URLs and schema $id name the repo they live in.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":175},{"file":"scripts/verify-continuity.mjs","line":254}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"full","mechanism":"G19-package-identity (warn) at proposals/gates-phase-3/continuity.gates.json:175, run by scripts/verify-continuity.mjs:254"}},
    {"id":"INV-020","statement":"relator-app pins one engine version and runs sync-continuity-ssot.mjs in CI.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":184},{"file":"scripts/verify-continuity.mjs","line":265}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"G20-relator-sync-ci (warn) at proposals/gates-phase-3/continuity.gates.json:184, run by scripts/verify-continuity.mjs:265"},"directive":"Read relator-app's gate file in a later phase and confirm the CI call."},
    {"id":"INV-021","statement":"story.mjs check runs on every story in the repo, not only the example.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":193},{"file":"scripts/verify-continuity.mjs","line":289}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"G21-stories-covered (warn) at proposals/gates-phase-3/continuity.gates.json:193, run by scripts/verify-continuity.mjs:289"},"directive":"Make verify loop over each story folder."},
    {"id":"INV-022","statement":"No picture, panel, slot or prompt is deleted or overwritten; a new version gets a new file name.","evidence":[{"file":"proposals/gates-phase-3/continuity.gates.json","line":202},{"file":"scripts/verify-continuity.mjs","line":299}],"owning_repo":"continuity-bible","enforcement":{"status":"existing","coverage":"partial","mechanism":"G22-retired-guard (warn) at proposals/gates-phase-3/continuity.gates.json:202, run by scripts/verify-continuity.mjs:299"},"directive":"Extend the retired-file check beyond the example story."},
    {"id":"INV-023","statement":"Schemas live in schemas/; no scripts/*.schema.json copies exist.","evidence":[{"file":"scripts/visual-continuity.v1.schema.json","line":1}],"owning_repo":"continuity-bible","enforcement":{"status":"missing","mechanism":"No gate covers it. `ls scripts/*.schema.json` returns 15 copies."},"directive":"Move or link the 15 script-side schema copies into schemas/, then add the gate that keeps them out."}
  ]
}```

## Deferred

These fail the quality test (testable, cited, owned), so they are not rules yet.

| Item | Reason |
| :--- | :--- |
| relator-app gate list (`continuity.gates.json`) | Absent at the allowlisted path (OW:28). Cannot test what was not read. |
| A second banned-word list in relator-app `lint-prompt-style.mjs` | File not found (PM:20). INV-007 covers the bible home. |
| `verify-art-provenance.mjs` as a second hash checker | File not found (PM:15, OW:37). INV-002 states the rule. |
| Whether relator-app runs the sync check | Unverified (PM:33). INV-020 states the rule. |
