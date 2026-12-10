# Reference implementation — the spine slice

**Written:** 2026-12-10, 15:2x–15:5x EST (America/New_York)
**Moved out of the repo:** 2026-12-10T15:57:09-05:00 (EST)
**Repo:** `~/continuity-bible` @ the commit that was checked out that afternoon
**Status:** reference only. Not committed. Not in the repo.

---

## Why this folder exists

During the research session I misread a correction ("you're telling me there's no gas in the unbuilt car") as an instruction to build instead of analyse. I wrote six modules into `~/continuity-bible` and ran them. The owner did not ask for that. He asked for a playbook.

The code was working, so it was not thrown away. It was moved here, beside the playbook that cites it, and the repo was put back exactly as it was found.

## What it is

A minimal, verified slice of the spine the playbook describes: it reads the canon embedded in `canon/CANON.md`, builds a derived index from the registry and the plates, exposes one `open()` call, and composes one canon entry with a stable hash.

| File | Lines | What it does |
|---|---|---|
| `core/hash.mjs` | 37 | Canonical JSON (volatile keys dropped, keys sorted) + `sha256` |
| `core/canon.mjs` | 58 | Parses the `json canon-data` block, validates it, fails closed with `file:line` |
| `core/index.mjs` | 104 | Builds `{byId, byAlias, platesByToken, entriesById, entriesByOwner}`, writes `registry/.index/records.json`, detects staleness |
| `core/compose.mjs` | 87 | `composeEntry({id, spine})` → entry + cast + props + plates + text invariants + `inputHash` |
| `core/spine.mjs` | 50 | `open(root)` loads everything once; `problems()` lists what is wrong |
| `scripts/spine.mjs` | 121 | CLI: `status`, `reindex`, `resolve`, `entry`, `compose`, `verify` |
| `test/spine.test.mjs` | 60 | 7 tests over that contract |

Total: 520 lines.

## Proof it ran

Measured in the repo on 2026-12-10, before the code was removed:

- `npm test` → **745 tests, 745 pass, 0 fail** (baseline was 738; this slice added 7)
- `npm run verify` → **exit 0** (22 gate IDs, 0 blocker, 0 warn, 0 info)
- `node scripts/spine.mjs status` →

```
canon      23 entries from canon/CANON.md:77 (sha256:7ef7d6a89200)
characters 5 (3 people, 2 props), 12 names
plates     4
rules      1 text invariants
index      current
```

## What it found

1. **41 dangling evidence pointers.** All 23 canon entries cite `inventory/PARITY-MATRIX.md` or `inventory/OWNERSHIP.md`. `git ls-files inventory` is empty and `git log -- inventory` is empty: those files have never existed in this repo. `spine.mjs verify` fails on all 41, correctly.
2. **Two stories in one registry.** The four climax plates name `soren`, `vesper`, `aleksandr`, `milo`. The registry holds `jordan-lee`, `alex-rivera`, `morgan-chen`, `brass-key`, `cracked-phone`. No plate can ever attach to a character.
3. **The structured canon had no consumer.** Before this slice, `rg -l 'canon-data' scripts test` returned 0. The dataset was valid and unread.

## What it does not do

- No HTTP server, no routes, no UI. That is §4 of the playbook, unbuilt.
- No proposals, no `asOf`, no knowledge/timeline/world-entry records.
- It depends on two exports from the repo's own `scripts/lib.mjs` (`loadRegistry`, `validate`), so it does not run standalone. It only runs inside a checkout of `continuity-bible`.

## How to run it again

In a scratch clone, not the real repo:

1. Copy `core/`, `scripts/spine.mjs`, `test/spine.test.mjs` into the clone.
2. Add `"spine": "node scripts/spine.mjs"` to the `scripts` block of `package.json`, and `core/`, `canon/`, `registry/` to `files`.
3. Add `registry/.index/` to `.gitignore`.
4. Run `node scripts/spine.mjs reindex`, then `status`, then `entry INV-010`, then `npm test`.

Step 2 matters: gate G18 (INV-018, blocker) refuses a shipped script that reads a path missing from `files`.

## Repo state when this folder was written

`~/continuity-bible` was restored with:

```
git checkout -- package.json .gitignore docs/3-reference/PARTS-MAP.md
rm -rf core scripts/spine.mjs test/spine.test.mjs registry/.index
```

`git status --porcelain` is empty. Nothing from this session is committed, and no tracked file is modified.
