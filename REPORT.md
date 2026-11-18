# REPORT: Phase 4, validation and ratification

**What this is:** the closing report for Phase 4. It says what was run, what the runs found, and what a human should apply.

**Why it exists:** so the four phases end with a decision, not with a folder of files.

**How to use it:** read the checklist. Then read the verdict in `ratification/RATIFICATION-REPORT.md`. The raw runs are in `ratification/gate-run.log`.

**Next step:** merge this branch, then work the five fix directives in this repo. relator-app stays untouched until its three open violations are cleared.

**Phase:** 4 of 4 | **Branch:** `hermes/continuity-bible-phase-4` | **Worktree:** `.worktrees/hermes-phase-4` | **Mode:** read and report

## Deliverable checklist

| # | Deliverable | Path | State |
| --- | --- | --- | --- |
| 1 | Raw gate runs, A to I | `ratification/gate-run.log` | PASS, every exit code recorded |
| 2 | Ratification report | `ratification/RATIFICATION-REPORT.md` | PASS, 22 gates, 3 open violations, 5 fix directives |
| 3 | This report | `REPORT.md` | PASS |
| 4 | `npm run verify` exits 0 | run G in the log, and re-run after the fixes | PASS, `G_EXIT=0`, then 486 of 486 |
| 5 | Publication gate passes | run H in the log | PASS, `H1_EXIT=0`, `H2_EXIT=0` |

## Phase 3 loops, closed in this same session

Phase 3 was left with one wrong check. It is fixed, and the fix is committed on `hermes/continuity-bible-phase-3` as `c1a2847`.

- **The wiring check now matches a name, not a file name.** `scripts/story.mjs` lists its gates as `"check-story-built"` and `"check-story-retired"`, with no `.mjs` on the end. The check called both of them unwired. A test now holds the rule: a bare name counts as wiring, a name nobody uses does not.
- **Run D moved from 2 blockers and 5 warnings to 1 blocker and 4 warnings.** The blocker that is left is real: `package.json` `files` leaves out `schemas/`.
- **The evidence log is now in git.** The repo ignores `*.log`, so it needed a force-add.
- **Tests: 486 pass, 0 fail. `npm run verify`: exit 0.**

## What Phase 4 found

- **The gate list works.** Every gate goes red on broken data and green on clean data. The clean repo fixture passes all 22.
- **No art has drifted.** Every picture hash in the real relator-app ledger still matches its file. That is the best news in this phase.
- **The words have drifted.** 111 typed names or pronouns sit in 57 scenes, and 6 graded tries name no maker and no judge.
- **relator-app's pipeline never runs the sync check** (INV-020).
- **This repo has 5 breaks of its own**, all listed as fix directives: a missing `schemas/` in `files`, 54 doc pages above reading grade 8 (worst 18.0), no CI file, two trailers not named in `AGENTS.md`, and the old package name.

## Deviations

1. **This phase ran in a new worktree and a new branch.** The spec names `claude/continuity-bible-phase-4`; this run uses `.worktrees/hermes-phase-4` on `hermes/continuity-bible-phase-4`, branched from the Phase 3 branch because Phase 4 reads the Phase 3 proposals from disk.
2. **The commit trailer says `Agent: claude-code` even though no Claude call was made.** The spec requires that exact trailer. The honest record is this line: the work was done in the supervisor session, with no model API call.
3. **Run I was added.** G20 looks for relator-app beside the repo root, so it skips inside a worktree. Run I runs that one gate from the main repo root, read only, to give it a real answer.
4. **Three of the four allowlisted relator-app paths do not exist.** `continuity.gates.json`, `scripts/lint-prompt-style.mjs` and `scripts/verify-art-provenance.mjs` are proposals. They are recorded as NOT RUN, with that reason, not dropped.
5. **The gate log is redacted in two ways.** The home path became `~/`, and the private terms the publication gate blocks became `[private]`. Everything else is verbatim, including every exit code.
6. **The gate log is force-added.** The repo ignores `*.log`. Evidence is the one thing worth an exception, and the commit says so.
7. **Phase 3 used `git add -A` twice before this repo's stage-by-name rule was read.** Both commits are on `hermes/continuity-bible-phase-3`. Phase 4 stages by name.
8. **Phase 3's `REPORT.md` was replaced by this file**, because the spec puts the phase report at the worktree root. It is not lost: `git show hermes/continuity-bible-phase-3:REPORT.md` still prints it.

## Errors, verbatim

No 4xx, no rate limit, no model error. No model was called.

The publication gate refused the first attempt to commit the log:

```
ratification/gate-run.log:3: local-home-path: /Users/[redacted]/
ratification/gate-run.log:3: private-term #3 (see your private terms file)
publication gate: fail (236 hit(s) in 1 file(s)).
```

The fix was to redact the path and the private terms, not to bypass the gate. The same commit then passed.

One earlier test failed and was fixed in Phase 3, before this phase started: the gate printed a gate's second problem on a continuation line, so a test that matched one line missed it. The gate was right; the test was wrong.

## Usage figures

| Fact | Value |
| --- | --- |
| Model API calls | 0 |
| Input tokens | not applicable, no SDK result object exists |
| Output tokens | not applicable, no SDK result object exists |
| Turns | not tracked, no SDK session |
| Cost | $0.00 |
| Wall clock | 17:26 to 17:29 EST, about 3 minutes |
| Gate runs | 9, A to I |
| Tests | 486 pass, 0 fail |
| Commits | 3 on `hermes/continuity-bible-phase-4`, plus 1 closing Phase 3 |

The token and turn fields are empty because the spec asks for them from an SDK result object, and this run has none. A made-up number would be worse than none.

## Honest limits

- **The gate proves a file matches its ledger.** It cannot prove the picture is the right picture.
- **One real file was readable.** Real-file proof covers the ledger, not the proposals, because the proposals are not in relator-app.
- **Nothing was applied to relator-app.** That is a separate, human-approved step.
- **The gate is not wired into `npm run verify` yet.** Doing that now would turn the build red for five known breaks. Wire it in after the fix directives land.

## Close the loop

Next action: merge this branch, then do FD-1 to FD-5 in this repo, then wire `verify-continuity` into `npm run verify`. After that, clear OV-1 and OV-2 in relator-app and apply the two checkers there.
