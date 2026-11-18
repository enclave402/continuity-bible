# Test evidence: the continuity gate

**What this is:** the proof that each of the 22 gates runs, that a break makes it shout, and that a clean folder makes it quiet.

**Why it exists:** a gate that never fails is decoration. Someone must be able to see the red line and the green line, not take it on trust.

**How to use it:** read the table. Each row says the break, the gate that catches it, and where the green run is. The raw runs are in `proposals/gates-phase-3/GATE-RUNS.log`.

**Next step:** when a gate is added, add a break to a fixture and a row here. A gate with no row is a wish.

## The four runs

| Run | What it reads | Command | Result |
| --- | --- | --- | --- |
| A | the clean art fixture | `--config fixtures/provenance.gates.json --root fixtures/clean` | exit 0, 7 of 7 ok |
| B | the broken art fixture | same config, `--root fixtures/broken` | exit 1, 7 of 7 fail |
| C | the clean repo fixture, all 22 gates | `--root fixtures/repo-clean/continuity-bible` | exit 0, 22 of 22 ok |
| D | this repo, all 22 gates | `--root .` | exit 1, 1 blocker, 4 warn, 8 skipped |

Run C is the important one: it proves the whole 22-gate list can pass. Without it, a green run on the art fixture would only prove seven gates.

## The 22 gates, one row each

| Gate | Rule | The break that trips it | Caught | Green proof |
| --- | --- | --- | --- | --- |
| G01 prompt tokens | INV-001 | a prompt types "Ava Stone" and "she" | yes, run B | runs A and C |
| G02 picture hash | INV-002 | the ledger records 64 zeros as the hash | yes, run B | runs A and C |
| G03 real ledger run | INV-003 | `verify` never calls the ledger check | yes, run D today | run C |
| G04 maker judge | INV-004 | "same-tool" made and judged one try | yes, run B | runs A and C |
| G05 prompt placeholder | INV-005 | a prompt is the word "TBD" | yes, run B | runs A and C |
| G06 path hash pair | INV-006 | a path with an empty hash | yes, run B | runs A and C |
| G07 banned words | INV-007 | "comic book" in a prompt | yes, run B | runs A and C |
| G08 one place | INV-008 | one picture on two plates | yes, run B | runs A and C |
| G09 wired checks | INV-009 | `check-affordance.mjs` runs in no check | yes, run D caught two false positives first, fixed | run C |
| G10 docs grade | INV-010 | one page reads at grade 11.6 | yes, run D today | run C |
| G11 server pipeline | INV-011 | there is no `.gitlab-ci.yml` | yes, run D today | run C |
| G12 publish guard | INV-012 | the guard or its test is deleted | by shape; holds today | run C |
| G13 trailers documented | INV-013 | `AGENTS.md` never names `Delivers:` | yes, run D today | run C |
| G14 scratch guard | INV-014 | the pre-commit hook is deleted | by shape; holds today | run C |
| G15 private gate | INV-015 | `check-private.mjs` is deleted or unwired | by shape; holds today | run C |
| G16 header gate | INV-016 | the four-line header check is deleted | by shape; holds today | run C |
| G17 no dependencies | INV-017 | a package is added to `dependencies` | by shape; holds today | run C |
| G18 files cover reads | INV-018 | `files` leaves out `schemas/` | yes, run D today | run C |
| G19 package identity | INV-019 | the package is named after another repo | yes, run D today | run C |
| G20 relator sync in CI | INV-020 | relator-app's pipeline has no sync step | yes, run C's sibling fixture | run C |
| G21 stories covered | INV-021 | a story folder is not checked | by shape; holds today | run C |
| G22 retired guard | INV-022 | the retired-scene check is never called | by shape; holds today | run C |

"By shape" means the gate reads a file and its wiring, so the break is a deleted or unwired file. The clean repo fixture proves the gate passes when the file is there and wired. That is weaker than a red run, and it is marked as weaker.

## Captured red run, art fixture

```
FAIL G01-prompt-tokens INV-001 [blocker]: A ledger prompt types a name or a pronoun. data/art-ledger.json: plate-one try 2: the bare name "ava stone" is typed. Fix: replace "ava stone" with its {{token}} in the prompt.
     G01-prompt-tokens: data/art-ledger.json: plate-one try 2: the pronoun "she" is typed.
FAIL G02-picture-hash INV-002 [blocker]: data/art-ledger.json: plate-two try 1: "pictures/plate-two.png" hashes to 9be224805e3d…, but the ledger says 000000000000…. The file changed after it was approved.
FAIL G04-maker-judge INV-004 [warn]: plate-one try 1: "same-tool" made and judged this try.
FAIL G05-prompt-placeholder INV-005 [warn]: plate-three try 1: the prompt holds placeholder text "tbd".
FAIL G06-path-hash-pair INV-006 [info]: plate-four try 1: the picture path and the sha256 must both be set, or both be empty.
FAIL G07-banned-words INV-007 [info]: plate-two try 1: the prompt holds the banned word "comic book".
FAIL G08-one-place INV-008 [warn]: pictures/plate-one.png: one picture is placed on 2 plates (plate-one, plate-three).
continuity gate: fail (2 blocker, 0 warn, 0 info; failing on blocker and above; 5 more below the line)
```

## Captured green run, all 22 gates

```
ok   G01-prompt-tokens INV-001 [blocker]
...
ok   G22-retired-guard INV-022 [warn]
continuity gate: pass (0 blocker, 0 warn, 0 info; failing on blocker and above)
```

## The tests

`test/continuity-gate.test.mjs` holds eight cases, all passing:

1. the clean art fixture passes every art gate
2. the broken fixture fails, and each of the seven rules names its break
3. a warn gate fails the run only when `--fail-on warn` asks it to
4. the command refuses a bad flag, a bad argument and an unknown gate with exit 2
5. `--json` prints the same answer the exit code gives
6. each proposal script runs alone, red on broken and green on clean
7. the whole 22-gate list passes on the clean repo fixture
8. the gate list covers every rule once and names a check that exists

`npm test` on this branch: **483 tests, 483 pass, 0 fail**, exit 0.

## What the gate cannot prove

- It cannot prove a prompt is good writing. It proves the prompt keeps names and pronouns as tokens.
- It cannot prove a picture is the right picture. It proves the file still hashes to the hash the ledger saved.
- It cannot see a picture that no ledger row names.
- The docs grade is a formula, not a reader. A page can score 7 and still be confusing.

## Needs Real Data

Seven gates skip on this repo because there is no `data/art-ledger.json` here: G01, G02, G04, G05, G06, G07, G08. G20 skips because relator-app is not beside this repo. These are not passes. They are gates waiting for the data they read.

## Fixed while proving the gate

The first run of G09 called two correctly-wired checks unwired: `scripts/story.mjs` lists its gates as `"check-story-built"` and `"check-story-retired"`, with no `.mjs` on the end. The check now matches the stem, so a name is found with or without the ending. The gate was wrong; the repo was right. That is the gate being tested by its own run, which is the point of the phase.
