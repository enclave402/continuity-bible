# REPORT: Phase 2, continuity canon authoring

**What this is:** the final report for Phase 2: what was delivered, what went off-spec, errors seen, and usage.
**Why it exists:** so the next phase can trust the work without reading the chat.
**How to use it:** read the checklist, then Deviations, then Errors. Status is PASS for every deliverable; the run was not cut short.
**Next step:** Phase 3 builds the gates marked "to build" in `docs/continuity-canon/PARITY-RULES.md`.

## Deliverable checklist

| # | Path | Result | Commit subject |
| :-- | :--- | :-- | :--- |
| 1 | `canon/CANON.md` | PASS (23 entries, INV-001 to INV-023, plus 4 deferred) | docs(canon): add CANON.md invariants |
| 2 | `schemas/canon.schema.json` | PASS on commit gates; not run through a validator (see Deviations) | feat(schemas): add canon.schema.json |
| 3 | `docs/2-how-to/authoring-rules.md` | PASS | docs(how-to): add authoring-rules guide |
| 4 | `REPORT.md` | PASS (this file, committed last) | docs(report): add Phase 2 report |
| 5 | `docs/continuity-canon/PARITY-RULES.md` | PASS (all 21 matrix rows) | docs(canon): add PARITY-RULES |
| 6 | `docs/continuity-canon/OWNERSHIP-MATRIX.md` | PASS (23 invariants) | docs(canon): add OWNERSHIP-MATRIX |

Each commit carries `Agent: claude-code`. Each commit's pre-commit hook passed (publication gate and self-explaining).

## Deviations

1. **Pre-existing file left untouched.** `docs/continuity-canon/CONTINUITY-CANON.md` was already tracked (commit e6b37a5, the spec scaffold) and holds a full copy of an invariant list with the same INV ids. I did not edit it (no edits to pre-existing hand-written files). It now duplicates `canon/CANON.md` (Ethos 15). Directive for Phase 3: turn it into a link to `canon/CANON.md`.
2. **Extra trailers on commits.** The commit guard in the repo hooks refused commits without `Delivers: D<n>` and `Requested: "..."`. The spec names only `Agent:`. I added `Delivers: D1` to `D6` and quoted the owner's directive. I also added the `Co-Authored-By` line the session asked for.
3. **Generated map committed.** `docs/3-reference/PARTS-MAP.md` was regenerated with `node scripts/parts-map.mjs` and committed with each docs or schema commit. This is the allowed exception.
4. **Commit order.** The spec numbers REPORT.md fourth; I committed it last, as the directive says.
5. **Line citations computed, not re-read.** Evidence lines are `PM:n` and `OW:n`. Matrix row r is line 13 + r and the first ownership row is line 14, worked out from the file I read in full. The shell blocked a line-numbered `git grep` of the Phase 1 branch, so I did not confirm them one by one. The existing duplicate file uses the same line scheme.
6. **Schema not machine-validated.** The Bash tool here only allowed git and listed repo scripts, so I could not run a JSON Schema validator on `canon.schema.json` or on the `canon-data` block. They were written by hand to match each other. Phase 3 should add a script that validates the block.
7. **`docs/continuity-canon/` directory.** It already existed; I added two files to it.

## Verbatim errors

No 4xx, billing, auth or rate-limit error occurred. Tool and hook messages seen, all fixed in the same turn:

- `PreToolUse:Bash hook error: Command chaining, pipes, and subshells are strictly disallowed.` (I switched to one command per call.)
- `PreToolUse:Bash hook error: Command 'ls docs docs/2-how-to schemas' denied. Bash is restricted strictly to git status/diff/log/commit and allowed scripts.` (I used the Glob tool.)
- `docs/3-reference/PARTS-MAP.md: the parts map is out of date. Next step: run node scripts/parts-map.mjs and commit the result.`
- `check-commit-provenance: EXECUTION-CONTRACT rule 5 — these commits lack a required trailer: ... missing: Delivers: D<n>, Requested: "<owner's words>"`
- `docs/2-how-to/authoring-rules.md: has a name ("authoring, rules") that its What this is and Why it exists lines never use.` (I put the words in the What line.)

## Usage figures

Not available. The SDK result object (input and output tokens, turns, duration) is held by the harness that launched this run, and I cannot read it from inside the session. I will not estimate. Read the figures from the harness result for this run.

## Close the loop (Ethos 17)

Not yet written down elsewhere: the Phase 3 directives, which live in `canon/CANON.md` and `docs/continuity-canon/PARITY-RULES.md`; the duplicate file in Deviation 1; the validator script in Deviation 6.
