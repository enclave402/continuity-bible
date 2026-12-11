# ADR-024: a gate that cannot fire fails

**What this is:** the decision that a gate is either firing or retired in writing, with a reason, an owner and a date.
**Why it exists:** eight gates printed SKIP for missing data, so the green tick proved the data was absent, not that the rule held.
**How to use it:** read `node scripts/verify-continuity.mjs --explain`. A gate with a missing input fails with the fix named.
**Next step:** commit the input the gate needs, or retire the gate in the ledger with a reason, an owner and a date.

## Decision

The gate ledger has two states: `firing` and `retired`. `SKIP` is removed from the code path, not renamed.
A firing gate whose required input is missing fails and names the input. A retired gate must carry `reason`, `owner`
and `date`, or the run fails.

## Why

- `npm run verify` was green while eight of twenty-two gates never ran. That is the false-green this project fixes.
- Retiring is a written decision, not a deletion. The retired gate stays visible in `--explain` and in the ledger artifact.
- The gate list is one file. It kept its path because 36 canon citations name it by line. Moving it is a separate migration.

## Consequences

- The art gates G01, G02, G04, G05, G06, G07, G08 are retired here, because the art ledger lives in the story repo.
  They run there through the pinned engine. The bible holds the rule, not the data.
- G20 was retired because the product repo never sits beside the bible.
- New gates G23 to G36 joined the ledger: knowledge, props, proposals, world, facts, receipts, journal, inventory,
  pins, spine identity, gaps, schema home and silent checks.

## Also called

fail-closed gate, no-skip rule, gate ledger.
