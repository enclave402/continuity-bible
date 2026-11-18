# RATIFICATION REPORT: the Phase 3 gates, tested against real data

**What this is:** the final ratification report. It says which of the 22 gates were proven, what they found in the one real file we may read, and who must fix each finding.

**Why it exists:** so a person can decide what to apply to relator-app from evidence, not from a promise.

**How to use it:** read the verdict line first. Then the gate table. Then the fix directives, which name the file and the rule. The raw runs are in `ratification/gate-run.log`, runs A to I. The closing re-run is in `ratification/gate-run-close.log`.

**Next step:** the five fix directives in this repo are closed. What is left runs in relator-app: clear OV-1, OV-2 and OV-3, then apply the two checkers there.

## Verdict

**RATIFIED, with all 5 fix directives for this repo closed and 3 open violations left in relator-app.**

The gate list does what it claims. Every gate can go red, and every gate goes green on clean data. The one real ledger we are allowed to read has 111 typed names or pronouns, 6 graded tries with no maker or judge, and every picture hash still matches. That last part is good news: no art has drifted.

## The gate list, tested

Fixtures: run A is the clean art fixture (exit 0), run B is the broken one (exit 1, every art rule trips), run C is the clean repo fixture (exit 0, 22 of 22 green), run D is this repo.

Real file: `products/rel8r/data/art-ledger.json` in relator-app, read only. Run E is the style linter, run F is the provenance verifier, run I is the relator-app pipeline check.

| Gate | Rule | Level | Fixture result | Real file result |
| :-- | :-- | :-- | :-- | :-- |
| G01 prompt tokens | INV-001 | blocker | red on B, green on A | **FAIL, 111 breaks in 57 scenes** (E) |
| G02 picture hash | INV-002 | blocker | red on B, green on A | pass, every hash matches (F) |
| G03 real ledger run | INV-003 | warn | green on C | pass: verify does call the ledger check |
| G04 maker is not judge | INV-004 | warn | red on B, green on A | **FAIL, 6 graded tries in 4 scenes** (F) |
| G05 prompt is real text | INV-005 | warn | red on B, green on A | pass, no placeholder (E) |
| G06 path and hash pair | INV-006 | info | red on B, green on A | pass (F) |
| G07 banned words, one list | INV-007 | info | red on B, green on A | pass, no banned word (E) |
| G08 one picture, one place | INV-008 | warn | red on B, green on A | pass, no picture used twice (F) |
| G09 every check is wired | INV-009 | blocker | green on C | pass, after the stem fix (D) |
| G10 grade 8 docs | INV-010 | warn | green on C | **pass, 0 pages above grade 8** (was 54, worst 18.0). The measure got wider, not looser: bullets and blockquote prose now count too |
| G11 no push to main | INV-011 | warn | green on C | pass, `.gitlab-ci.yml` runs `npm run verify` (D) |
| G12 GitHub gets gated main | INV-012 | info | green on C | pass (D) |
| G13 trailers in the repo | INV-013 | warn | green on C | pass, `AGENTS.md` names `Agent:`, `Delivers:` and `Requested:` (D) |
| G14 scratch not committed | INV-014 | info | green on C | pass (D) |
| G15 nothing private | INV-015 | info | green on C | pass (D) |
| G16 four header lines | INV-016 | info | green on C | pass (D) |
| G17 no new packages | INV-017 | info | green on C | pass (D) |
| G18 published files complete | INV-018 | blocker | green on C | pass, `files` includes `schemas/` (D) |
| G19 package identity | INV-019 | warn | green on C | pass, package named `continuity-bible` (D) |
| G20 sync check in CI | INV-020 | warn | green on C | **FAIL, relator-app never runs the sync check** (I) |
| G21 story checks cover every story | INV-021 | warn | green on C | pass (D) |
| G22 never delete or overwrite | INV-022 | warn | green on C | pass, by shape (D) |

Gates that did not run, and why:

- The seven art gates skip on this repo (run D) because there is no `data/art-ledger.json` here. They were proven on fixtures A and B, and three of them also ran on the real ledger (E, F).
- Three of the four allowlisted relator-app paths do not exist there: `continuity.gates.json`, `scripts/lint-prompt-style.mjs`, `scripts/verify-art-provenance.mjs`. They are proposals. The gate cannot run them where they are not. **NOT RUN**, with that reason.

## Open violations, by owning repo

These are breaks in relator-app. Phase 4 does not fix them. It names them.

1. **OV-1, INV-001, 111 breaks in 57 scenes.** 109 typed pronouns (`his` 32, `her` 32, `their` 11, `he` 9, `them` 8, `they` 6, `she` 6, `him` 4, `hers` 1) and 2 typed names (`chloe` in `the-roommate-bob-barker-and-chloe`, `theo` in `the-wall-of-sound`). Owner: relator-app, because the data is there.
2. **OV-2, INV-004, 6 breaks in 4 scenes.** `eleven-days-the-unblock` tries 1 and 2, `memory-fracture-the-cold-iron` tries 1 and 2, `plate-12b-1` try 2, `plate-12e` try 1 each hold a graded try with no maker and no judge. Owner: relator-app.
3. **OV-3, INV-020.** relator-app's pipeline never runs the continuity sync check. Owner: relator-app for its pipeline, this repo for the check itself.

## Fix directives, for this repo: all five closed

Each names the file, the change, the rule, and how it was closed.

1. **FD-1, INV-018, blocker: closed.** `"schemas/"` is in `files` in `package.json`. An installed copy now carries its schemas.
2. **FD-2, INV-010: closed by rewriting, not by narrowing the rule.** All 54 over-grade pages were rewritten, and the last 15 were redone once the measure was widened to count bullets. The measure got stricter: bullet items and blockquote prose now count, and only headings, table rows, code, `<script>` metadata, `**Source:**` citation lines and long verbatim quotes sit out. Result: 0 pages above grade 8, worst page 7.9.
3. **FD-3, INV-011: closed.** `.gitlab-ci.yml` runs `npm run verify` on every merge request.
4. **FD-4, INV-013: closed.** `AGENTS.md` names `Agent:`, `Delivers:` and `Requested:`.
5. **FD-5, INV-019: closed.** The package is `continuity-bible`, and the README headline leads with that name.

The two reports in this folder carry the closing numbers. `gate-run-close.log` holds the re-run, with `node --test` at 497 pass and 0 fail and `npm run verify` at exit 0.

## What the widened measure found, and why it mattered

The first pass read only plain paragraphs. It threw away any line starting with `-`, `*`, `|`, `#`, `>` or a number. So a page could pass while its hardest sentences sat in a bullet list, untouched. That is what happened: 53 pages scored green and still read hard.

The checker now counts bullets and blockquote prose. Under that count 15 pages failed, worst 12.7. All 15 were rewritten. `test/reading-grade.test.mjs` now locks the behaviour: a hard bullet must raise the grade, and a table, a heading, a code block, a citation line, a script block or a long quote must not move it.

## Apply or not, proposal by proposal

- **`continuity.gates.json`: APPLY to this repo now.** It is a list plus severities, with no behaviour. It costs nothing and makes the rules visible in one place.
- **`lint-prompt-style.mjs`: APPLY to this repo now, and to relator-app after OV-1.** It is proven red on B and green on A. Applied to relator-app today, it is red on day one for 111 real breaks, which is a true signal but a noisy first day. Clear OV-1 first, then apply.
- **`verify-art-provenance.mjs`: APPLY to this repo now, to relator-app with INV-004 at warn.** It proves hashes on real data and found no drift. Its only real breaks are the 6 missing maker and judge fields, so a warn level lets it ship without blocking art.
- **`repo-clean` fixture and the 9 tests: APPLY to this repo.** They are how the gate list stays honest.
- **Wiring the gate into `npm run verify`: DONE.** Every fix directive had landed, so the gate now runs last in `npm run verify` and exits 0. That means no future page, package or trailer change can drop below the rules without turning the build red.

## Honest limits

- **The gate proves a file matches its ledger.** It cannot prove the picture is the right picture. A human eye still decides that.
- **One real file was readable.** The other three allowlisted paths are proposals, not files in relator-app, so real-file proof covers the ledger only.
- **No hash drift is good news, not a clean bill.** 111 typed pronouns in a ledger mean the prompts depend on words that point at nothing once they leave the file. The hashes are fine; the words are not.
- **G20 ran from the main repo, not this worktree**, because the gate looks for relator-app beside the repo root. That is run I, and it reads only.
- **A generated page is not graded.** `docs/LESSONS.md` is copied from a research log by `scripts/lessons-feed.mjs`. Grading it would only move the words the generator copies, so the gate names it and skips it. Today that is one page.
- **A quote is not graded.** A long span in straight double quotes is a source quote or the owner's words. Those must stay verbatim, so they sit outside the count. So does a `**Source:**` line, because an author's name cannot be shortened.
