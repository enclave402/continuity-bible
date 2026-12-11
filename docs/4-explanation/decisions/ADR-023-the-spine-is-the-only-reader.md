# ADR-023: the spine is the only reader

**What this is:** the decision that one module turns the authority files into objects, and every other file asks it.
**Why it exists:** the last build added a spine beside the old readers. Three ways to read one file is the defect the project exists to stop.
**How to use it:** a script that needs canon, a character or a record imports `open()` from `core/spine.mjs`. Never open the file itself.
**Next step:** run `node scripts/guard-registry-readers.mjs` after any change under `scripts/` or `core/`.

## Decision

`core/spine.mjs` is the only code that reads `canon/CANON.md`, `character-registry.json`, `registry/props.json`,
`registry/facts.json`, `registry/timeline.json`, `registry/knowledge/**` and `registry/world/**`.
Every gate is handed the loaded, point-in-time truth as `run(spine)`. A gate that wants a file must import `node:fs`
on purpose, and `scripts/guard-registry-readers.mjs` fails that change.

## Why

- A count of direct readers can only fall. The guard reads its list from one config file, so the rule has one home.
- The same three-layer proof holds: a guard at zero, a signature that takes a spine, and a test that changes one field
  and checks every dependent gate's answer.
- A story repo gets the same rule through the pinned engine, not a second copy of it.

## What it costs

The guard still names four legacy readers with a reason, and `gaps/continuity-gaps.json` counts them until 2027-03-31.
Each one is listed in the guard's `loader_why`. The list may only shrink.

## Also called

sole reader, single loader, one read path.
