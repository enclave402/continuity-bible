# RATIFICATION REPORT: the Phase 3 gates, tested against real data

**What this is:** the final ratification report. It says which of the 22 gates were proven, what they found in the one real file we may read, and who must fix each finding.

**Why it exists:** so a person can decide what to apply to relator-app from evidence, not from a promise.

**How to use it:** read the verdict line first. Then the gate table. Then the fix directives, which name the file and the rule. The raw runs are in `ratification/gate-run.log`, runs A to I.

**Next step:** a human merges this branch, then works the five fix directives in this repo. Nothing goes into relator-app until its three open violations are cleared.

## Verdict

**RATIFIED, with 5 fix directives for this repo and 3 open violations in relator-app.**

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
| G10 grade 8 docs | INV-010 | warn | green on C | **FAIL, 54 pages above grade 8, worst 18.0** (D) |
| G11 no push to main | INV-011 | warn | green on C | **FAIL, no `.gitlab-ci.yml`** (D) |
| G12 GitHub gets gated main | INV-012 | info | green on C | pass (D) |
| G13 trailers in the repo | INV-013 | warn | green on C | **FAIL, `AGENTS.md` never names `Delivers:` or `Requested:`** (D) |
| G14 scratch not committed | INV-014 | info | green on C | pass (D) |
| G15 nothing private | INV-015 | info | green on C | pass (D) |
| G16 four header lines | INV-016 | info | green on C | pass (D) |
| G17 no new packages | INV-017 | info | green on C | pass (D) |
| G18 published files complete | INV-018 | blocker | green on C | **FAIL, `files` leaves out `schemas/`** (D) |
| G19 package identity | INV-019 | warn | green on C | **FAIL, package named `narrative-token-ssot`** (D) |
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

## Fix directives, for this repo

Each names the file, the change, and the rule. These are safe, small, and do not touch art.

1. **FD-1, INV-018, blocker.** In `package.json`, add `"schemas/"` to `files`. An installed copy today has no schemas, so its first read fails.
2. **FD-2, INV-010, needs a decision first.** The gate reads every page in `docs/` at grade 8 or below. 54 pages are above it. The worst is `docs/4-explanation/decisions/ADR-006-story-as-records-and-editions.md` at 18.0. Either bring all 54 down, which is weeks of rewriting, or narrow the gate to new and changed pages, which is the rule `check-docs.mjs` already uses for new art pages. That is a rule change, so the owner decides it. The gate stays honest either way.
3. **FD-3, INV-011.** Add `.gitlab-ci.yml` with one job that runs `npm run verify`. Without it, a push that skips the hooks is never checked.
4. **FD-4, INV-013.** In `AGENTS.md`, name every trailer the guards demand: `Agent:`, `Delivers:`, `Requested:`. Today it names `Agent:` and neither of the other two.
5. **FD-5, INV-019.** Rename the package from `narrative-token-ssot` to `continuity-bible` in `package.json`, and move any `$id` or link that names the old name.

## Apply or not, proposal by proposal

- **`continuity.gates.json`: APPLY to this repo now.** It is a list plus severities, with no behaviour. It costs nothing and makes the rules visible in one place.
- **`lint-prompt-style.mjs`: APPLY to this repo now, and to relator-app after OV-1.** It is proven red on B and green on A. Applied to relator-app today, it is red on day one for 111 real breaks, which is a true signal but a noisy first day. Clear OV-1 first, then apply.
- **`verify-art-provenance.mjs`: APPLY to this repo now, to relator-app with INV-004 at warn.** It proves hashes on real data and found no drift. Its only real breaks are the 6 missing maker and judge fields, so a warn level lets it ship without blocking art.
- **`repo-clean` fixture and the 9 tests: APPLY to this repo.** They are how the gate list stays honest.
- **Wiring the gate into `npm run verify`: NOT YET.** `npm run verify` must stay green. Wire it in after FD-1, FD-2, FD-3, FD-4 and FD-5 land, or the build goes red for known, unfixed reasons.

## Honest limits

- **The gate proves a file matches its ledger.** It cannot prove the picture is the right picture. A human eye still decides that.
- **One real file was readable.** The other three allowlisted paths are proposals, not files in relator-app, so real-file proof covers the ledger only.
- **No hash drift is good news, not a clean bill.** 111 typed pronouns in a ledger mean the prompts depend on words that point at nothing once they leave the file. The hashes are fine; the words are not.
- **G20 ran from the main repo, not this worktree**, because the gate looks for relator-app beside the repo root. That is run I, and it reads only.
