# REPORT: Phase 3, gate automation

**What this is:** the closing report for Phase 3. It says what was built, what each deliverable scored, and what it cost.

**Why it exists:** so Phase 4 can start from facts, not from a chat log.

**How to use it:** read the checklist. Then read Deviations, then Errors. The per-gate proof is in `proposals/gates-phase-3/TEST-EVIDENCE.md`.

**Next step:** Phase 4 reads the gate list, decides which rules belong to this repo and which belong to relator-app, and gets `npm run verify` clean.

**Phase:** 3 of 4 | **Branch:** `hermes/continuity-bible-phase-3` | **Worktree:** `.worktrees/hermes-phase-3` | **Mode:** write (allowlisted)

## Deliverable checklist

| # | Deliverable | Path | State |
| --- | --- | --- | --- |
| 1 | Runnable gate and gate list | `scripts/verify-continuity.mjs`, `proposals/gates-phase-3/continuity.gates.json` | PASS, 22 gates |
| 2 | Style linter proposal | `proposals/gates-phase-3/scripts/lint-prompt-style.mjs` | PASS, carries INV-001, 005, 007 |
| 3 | Provenance verifier proposal | `proposals/gates-phase-3/scripts/verify-art-provenance.mjs` | PASS, carries INV-002, 004, 006, 008 |
| 4 | Fixtures | `proposals/gates-phase-3/fixtures/` | PASS, four folders |
| 5 | Test | `test/continuity-gate.test.mjs` | PASS, 8 cases; `npm test` 485 pass, 0 fail |
| 6 | Test evidence | `proposals/gates-phase-3/TEST-EVIDENCE.md` | PASS, one row per gate |
| 7 | Report | `REPORT.md` | PASS, this file |

## What was built

- **One gate list, 22 gates, one per parity rule.** Parity row 21 covers two rules (INV-021 and INV-022), so 21 rows become 22 gates. Four are blockers: prompt tokens, picture hash, wired checks, files cover reads.
- **Two proposal checkers, split by job.** `lint-prompt-style.mjs` owns the rules about words. `verify-art-provenance.mjs` owns the rules about files. The runner calls both as modules, and each also runs alone from the command line.
- **Four fixtures.** `clean` and `broken` carry the seven art gates, and `broken` trips every one of them. `repo-clean` carries a whole small repo, so all 22 gates can pass.
- **Exit codes that mean something.** 0 is clean, 1 is a gate failed at or above the fail line, 2 is the command was misused. A bad flag never looks like a pass.

## Real state of this repo, today

`node scripts/verify-continuity.mjs --root .` gives exit 1:

- **1 blocker:** `package.json` `files` leaves out `schemas/`, so an installed copy fails at its first read (INV-018).
- **4 warnings:** one docs page reads at grade 11.6, there is no `.gitlab-ci.yml`, `AGENTS.md` never names the `Delivers:` trailer, and the package is named `narrative-token-ssot` instead of `continuity-bible`.
- **9 passes, 7 skips for missing data, 1 skip for relator-app not being beside this repo.**

None of these were fixed in this phase. Phase 3 builds the gate; Phase 4 decides what to change.

## Deviations

1. **This phase ran in a new worktree and a new branch.** The spec names `claude/continuity-bible-phase-3`; this run uses `.worktrees/hermes-phase-3` on `hermes/continuity-bible-phase-3`, branched from `main` with the Phase 2 branch merged in. The Phase 2 canon is an input to this phase, so it must be on disk.
2. **The commit trailer says `Agent: claude-code` even though no Claude call was made.** The spec requires that exact trailer. The honest record is this line: the work was done in the supervisor session, with no model API call.
3. **A fourth fixture was added** (`repo-clean`). The spec asks for red and green per gate. The seven art gates can go red on `broken`, but the 15 repo gates can only go red on a real repo. Without `repo-clean`, the green proof for those 15 would be missing.
4. **`repoName()` reads the git common dir.** Inside a worktree the folder name is not the repo name, so comparing `package.json` to the folder name gave a false failure. The gate now asks git for the repo name and falls back to the folder name.
5. **The wiring check matches a name with or without `.mjs`.** `scripts/story.mjs` lists its gates as `"check-story-built"` and `"check-story-retired"`, with no ending, so the first version of the check called two correctly-wired checks unwired. The check now looks for the stem.
6. **The docs grade is a Flesch-Kincaid formula**, not a reader. It is the same idea as `scripts/reading-grade.mjs`, re-implemented inside the gate because the gate must run with no imports from outside the repo.
7. **Phase 2's `REPORT.md` was replaced by this file**, because the spec puts the phase report at the worktree root. The Phase 2 report is not lost: `git show claude/continuity-bible-phase-2:REPORT.md` still prints it.

## Errors, verbatim

No 4xx, no rate limit, no model error. No model was called.

One test failed on the first run and was fixed:

```
expected: /G01-prompt-tokens INV-001 \[blocker\].*pronoun "she"/
```

The gate prints a gate's second problem on a continuation line starting `     G01-prompt-tokens:`, so the rule id appears only on the first line. The test now matches the continuation line. The gate was right; the test was wrong.

## Usage figures

| Fact | Value |
| --- | --- |
| Model API calls | 0 |
| Input tokens | not applicable, no SDK result object exists |
| Output tokens | not applicable, no SDK result object exists |
| Turns | not tracked, no SDK session |
| Cost | $0.00 |
| Wall clock | 17:14:23 to 17:18 EST, about 4 minutes |
| Tests | 485 pass, 0 fail |
| Commits | 1 deliverable commit on `hermes/continuity-bible-phase-3` |

These are real figures. The token and turn fields are empty because the spec asks for them from an SDK result object, and this run has none. A made-up number would be worse than none.

## Honest limits

- **Seven gates skip on this repo** because there is no `data/art-ledger.json` here. One more skips because relator-app is not beside this repo. They are built and proven on fixtures, not on real data.
- **Five repo gates are proven by shape, not by a red run.** Deleting the file trips them; the clean repo fixture shows them passing. `TEST-EVIDENCE.md` marks each one.
- **The gate proves a file matches its ledger.** It cannot prove the file is the right picture.
- **Nothing was applied to relator-app.** That is a separate, human-approved step.

## Close the loop

Next action: Phase 4. Read `continuity.gates.json`, decide ownership per gate, and fix the two blockers first.
