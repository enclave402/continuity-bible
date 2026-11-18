# How to add or change a rule in the canon

**What this is:** the steps for authoring rules: how a writer adds or changes an invariant (a rule that must stay true) in `canon/CANON.md`.
**Why it exists:** a rule with no proof, owner or check is a wish. These steps keep every rule testable, cited and owned.
**How to use it:** read "Where it goes", then "Evidence", then "How it gets checked". Follow the steps in order.
**Next step:** open `canon/CANON.md` and find the next free INV number.

*Also called:* policy authoring, control register, rule of record.

## Where it goes

1. Put the rule in `canon/CANON.md`. That file is the one home for rules. Do not copy a rule into another page; link to its INV id.
2. Pick the next number. Ids look like `INV-024`. Never reuse a number. If a rule is retired, keep its row and say so; a new version gets a new id.
3. Name one owning repo: `continuity-bible` or `relator-app`. The owner is the repo whose docs or data state the rule, and which must fix a break.
4. Add the row to the table and the same entry to the `canon-data` block. The two must match.
5. Add the rule to `docs/continuity-canon/OWNERSHIP-MATRIX.md` (owner, enforcing file, backup owner). If it closes a gap from the parity matrix, add it to `docs/continuity-canon/PARITY-RULES.md` too.

## Evidence

A rule needs at least one citation: a file and a line number. Cite a line you read, for example `inventory/PARITY-MATRIX.md` line 14. A claim you did not check is marked UNVERIFIED. A file you could not find is named as not found; never point to a file that does not exist.

Look for what would prove the rule wrong, not only what agrees with it.

## The three tests

A rule goes in only if all three are true:

- **Testable:** a script could check it.
- **Cited:** it has evidence.
- **Owned:** a repo is responsible.

A rule that fails any one goes under `## Deferred` in `canon/CANON.md`, with the reason.

## How it gets checked

1. Set `enforcement.status`:
   - `existing`: a script runs now. Add `coverage` as `full` or `partial`, and name the file in `mechanism`.
   - `proposed`: no full check exists. Name the check to build in `mechanism`.
   - `missing`: no check exists and none is named. Avoid this; prefer `proposed`.
2. If the status is not `existing`, or coverage is `partial`, write a `directive`. It says what Phase 3 (the build phase) changes. The canon never edits a script, gate or hand-written file itself.
3. Give the rule a severity in `PARITY-RULES.md`: blocker (stops a merge), warn (shows, does not stop), or info.
4. Validate the `canon-data` block against `schemas/canon.schema.json` with any JSON Schema 2020-12 validator. A failure names the entry and the field.

## Amend a rule

Change the statement, evidence or enforcement in both places (table and data block). If the meaning changes, make a new id and note the old one as retired. Update the ownership matrix in the same commit.

## Check your work

- Does every row have an id, statement, evidence, owner and enforcement?
- Does each `directive` name a file Phase 3 will change?
- Did you add the four-line header to any new page?

Run `npm run verify` before you finish.
