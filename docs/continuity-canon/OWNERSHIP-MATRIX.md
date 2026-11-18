# Ownership matrix: who owns each rule and who checks it

**What this is:** the ownership matrix. For each invariant it names the owner repo, the file that enforces it, and a backup owner.
**Why it exists:** a rule with two owners, or none, drifts. Phase 4 reads this page before it fixes anything, so it knows whose job a fix is.
**How to use it:** find the INV id from `canon/CANON.md`. Fix a break in the owner repo first. If the enforcing file is missing, build it there. Use the backup owner only when the owner cannot act.
**Next step:** Phase 4 checks this matrix, then fixes the owner's side.

*Also called:* RACI for rules, control ownership, responsibility map.

## Key

- Owner: the repo that must fix a break. relator-app holds data and is read-only in Phases 2 to 4, so a fix there is written as a proposal.
- Enforcing file: the file that checks the rule now, or the file Phase 3 builds (marked "to build").
- Backup owner: who acts if the owner cannot. `relator-app` where it holds the data the check reads. `bible maintainers` (the people who merge on `origin`, AGENTS.md Session 3) where the rule is about the bible alone.
- State comes from `canon/CANON.md`: existing, partial, proposed.

## Matrix

| Invariant | Owner repo | Enforcing file | Backup owner |
| :-- | :-- | :--- | :-- |
| INV-001 names and pronouns are tokens | continuity-bible | `scripts/check.mjs`; to build: token test in `scripts/check-art-ledger.mjs` | relator-app (its ledger holds the breaks) |
| INV-002 hash matches the file | continuity-bible | to build: hash recompute in `scripts/check-art-ledger.mjs` | relator-app (holds pictures) |
| INV-003 ledger check runs on real data | continuity-bible | `package.json` `verify` (fixtures only); to build: real-ledger call | relator-app (its gate runs it) |
| INV-004 maker is not judge | continuity-bible | `scripts/check-art-ledger.mjs:113-114`; to build: `maker`, `judge` fields in `schemas/art-ledger.v1.schema.json` | bible maintainers |
| INV-005 prompt is real text | continuity-bible | `scripts/check-art-ledger.mjs:53-54`; to build: placeholder reject | relator-app (holds the data) |
| INV-006 path and hash pair | continuity-bible | `scripts/check-art-ledger.mjs:62-66` | bible maintainers |
| INV-007 banned words, one list | continuity-bible | `scripts/check-art-ledger.mjs:56-60` | relator-app (a second list is UNVERIFIED) |
| INV-008 one picture, one place | continuity-bible | `scripts/check-panel-contract.mjs:96`; to build: story placements | bible maintainers |
| INV-009 every check is wired | continuity-bible | to build: test over `scripts/check-*.mjs` and `package.json` `verify` | bible maintainers |
| INV-010 grade 8 docs | continuity-bible | `scripts/reading-grade.mjs` via `scripts/check-self-explaining.mjs`; to build: all docs | bible maintainers |
| INV-011 no push to `main` | continuity-bible | `scripts/git-hooks/pre-push`; to build: server pipeline | bible maintainers |
| INV-012 GitHub gets gated `main` | continuity-bible | `scripts/guard-publish-target.mjs`, `scripts/remotes.config.json` | bible maintainers |
| INV-013 trailers in the repo | continuity-bible | `scripts/git-hooks/commit-msg`; to build: repo-local `Agent:` check | bible maintainers (the home-folder guard lives outside both repos) |
| INV-014 scratch not committed | continuity-bible | `scripts/git-hooks/pre-commit` | bible maintainers |
| INV-015 nothing private | continuity-bible | `scripts/check-private.mjs`, `scripts/check-private.config.json` | bible maintainers |
| INV-016 four header lines | continuity-bible | `scripts/check-self-explaining.mjs`, `scripts/self-explaining-baseline.json` | bible maintainers |
| INV-017 no new packages | continuity-bible | to build: test on `package.json` | bible maintainers |
| INV-018 published files complete | continuity-bible | to build: test on `package.json` `files` | bible maintainers |
| INV-019 package identity | continuity-bible | to build: test on `package.json` and schema `$id` | bible maintainers |
| INV-020 sync check in CI | continuity-bible (check); relator-app (its manifest and CI) | `scripts/sync-continuity-ssot.mjs`, `scripts/sync-continuity-ssot.config.json` | relator-app |
| INV-021 story checks cover every story | continuity-bible | `scripts/story.mjs:374`; to build: loop in `verify` | bible maintainers |
| INV-022 never delete or overwrite | continuity-bible | `scripts/check-story-retired.mjs` | bible maintainers |
| INV-023 one home for schemas | continuity-bible | to build: test for `scripts/*.schema.json` | bible maintainers |

## Split ownership to watch

1. **Commit rules.** `AGENTS.md` names one trailer; a guard outside the repo demands more (OW:34). INV-013 moves the whole list into the repo.
2. **Schemas.** Two folders hold them (OW:35). INV-023 sets one home.
3. **Banned words and hash check in relator-app.** Both files were not found (OW:36, OW:37). They stay deferred in `canon/CANON.md`.
4. **Gate list for relator-app.** `continuity.gates.json` was not readable (OW:28). No invariant is claimed for it until a later phase reads it.

## Rule for Phase 4

Before you change a file, find its invariant here. If the owner is `continuity-bible`, change it in this repo. If the data is in `relator-app`, write a proposal in this worktree; do not edit relator-app.
