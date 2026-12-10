# Build plan — apply the Continuity Bible upgrade

**Written:** 2026-12-10
**Target repo:** `/Users/returntoinnocense/continuity-bible`
**Read this first if you are the implementing model:** this document is the executable sequence. `REFERENCE.md` in the same folder holds the reasoning and the measured facts. You do not need the other three repos; everything you need from them is already reduced to instructions here.
**Reference code:** `/Users/returntoinnocense/Desktop/CONTINUITY-BIBLE-UPGRADE-2026-12-10/reference-implementation/` — 520 lines, runs, 7/7 tests. Copy, do not redesign.
**Seed API you can rely on:**

- `core/hash.mjs` → `canonicalJson(value)`, `hashOf(value)`, `fileHash(file, fs)`
- `core/canon.mjs` → `loadCanon(root)`
- `core/index.mjs` → `INDEX_REL`, `buildIndex({registry, canon, plates})`, `writeIndex(root, index)`, `readIndex(root)`, `isStale(root, index)`
- `core/compose.mjs` → `composeEntry({id, spine})`, `composeAll({spine})`
- `core/spine.mjs` → `open(root, {registryFile})`, `problems(spine)`
- `scripts/spine.mjs` → CLI: `status`, `reindex`, `resolve`, `entry`, `compose`, `verify`

---

## 0. Preconditions

1. `git -C /Users/returntoinnocense/continuity-bible status --porcelain` prints nothing.
2. `node -v` is 20 or later.
3. `npm test` passes and `npm run verify` exits 0 before you start. Record both numbers in step 0.
4. Work on a branch: `git switch -c feat/spine`. Never on `main`.

## 0.1 Baseline — do this before writing a line

```
cd /Users/returntoinnocense/continuity-bible
npm test 2>&1 | tail -3      # expect 745/745
npm run verify; echo $?      # expect 0
ls scripts/gates/*.mjs | wc -l          # 15
rg -l 'lib\.mjs' scripts | wc -l        # 29
rg -l 'character-registry\.json' scripts | wc -l   # 20
rg -c '"id":"INV-' canon/CANON.md       # 23
```

Write those six numbers into the first commit message. Every later step is judged against them. If any number differs from the list above, stop and report the difference; do not proceed on a changed baseline.

---

## 1. The twelve steps

Each step ends with a commit. Do not start a step before the previous one's acceptance passes. If an acceptance fails twice, stop and report — do not widen the change to make it pass.

### Step 1 — Freeze the record contract

**Create:** `schemas/continuity/base.v1.schema.json` (requires `schema`, `schemaVersion`), and one schema per type:

- `schemas/continuity/knowledge.v1.schema.json`
- `schemas/continuity/props.v1.schema.json`
- `schemas/continuity/timeline.v1.schema.json`
- `schemas/continuity/world-entry.v1.schema.json`
- `schemas/continuity/facts.v1.schema.json`
- `schemas/continuity/proposal.v1.schema.json`

**Create:** `scripts/validate-schemas.mjs`, with `--test` mode and fixtures under `scripts/fixtures/schemas/`, including one valid and one record missing `schemaVersion`.

**Accept:**
```
node scripts/validate-schemas.mjs            # exit 0
node scripts/validate-schemas.mjs --test     # proves the missing-schemaVersion case fails
```
**Commit:** `feat(schemas): freeze the six continuity record shapes`

### Step 2 — One loader

**Create:** `core/` from the reference (`hash.mjs`, `canon.mjs`, `index.mjs`, `compose.mjs`, `spine.mjs`). Set `registryFile` to `character-registry.json` so nothing moves yet.
**Modify:** the scripts that read `character-registry\.json` directly. Replace the read with `open(root)`. Leave `scripts/gates/` untouched in this step.
**Accept:**
```
rg -l 'character-registry\.json' scripts | wc -l    # ≤ 3 (the loader, its test, the registry schema)
npm test 2>&1 | tail -3                            # still 745/745
```
**Commit:** `refactor(core): one loader for the registry, 20 direct reads retired`

### Step 3 — Derived index

**Create:** nothing new in `core/`; wire `scripts/spine.mjs` `reindex` and `status` from the reference.
**Modify:** `.gitignore` — add `registry/.index/`; `package.json` `files` so the index path is covered by the shipped set (G18 is a blocker).
**Accept:**
```
node scripts/spine.mjs reindex && node scripts/spine.mjs status   # "index is current"
touch registry/.index/records.json && node scripts/spine.mjs status  # stale detection works
git status --porcelain      # index never appears
```
**Commit:** `feat(core): derived index with staleness detection`

### Step 4 — Composer and the hash rule

**Create:** nothing new; wire `composeAll` and `entry` from the reference.
**Do:** drop `builtAt`, `mtime`, `generatedAt`, `timestamp`, `checkedAt`, `inputHash` before hashing; sort keys; keep array order; no whitespace. This is `hashOf` — do not re-implement it.
**Accept:**
```
node scripts/spine.mjs entry INV-010 | grep inputHash
node scripts/spine.mjs entry INV-010 | grep inputHash    # byte-identical to the line above
node scripts/spine.mjs compose | sha256sum               # stable across two runs
```
**Commit:** `feat(core): deterministic composer with a stable input hash`

### Step 5 — The shim, then the gates

**Do, in this order:**
1. Rewrite `scripts/lib.mjs` so every export is a re-export from `core/`. Keep the old names working — 29 scripts import it.
2. Run `npm test` and `npm run verify`. Both must still pass before you touch a gate.
3. Move `scripts/gates/*.mjs` onto `core/` imports, one file per commit if that is what it takes.

**Accept:**
```
rg -l 'core/' scripts/gates | wc -l                       # 15
rg -l "from '\.\./lib\.mjs'" scripts | wc -l              # 0
npm test 2>&1 | tail -3                                   # 745/745
npm run verify; echo $?                                   # 0
```
**Commit (two):** `refactor(scripts): lib.mjs becomes a re-export shim` then `refactor(gates): all 15 gates read the spine`

### Step 6 — The five record types

**Create:** `registry/props.json`, `registry/facts.json`, `registry/timeline.json`, `registry/knowledge/<character-id>.json`, `registry/world/<entry>/v<N>.json`.
**Move:** the two props currently inside `character-registry.json` into `registry/props.json`, leaving tokens in place. Do not rename `character-registry.json` in this step.
**Create gates:** `scripts/gates/g23-knowledge.mjs` (blocker), `g24-props.mjs` (blocker), `g25-proposals.mjs` (blocker), `g26-world.mjs` (warn), `g27-facts.mjs` (blocker). Each with fixtures and `--test`.

Shapes, exactly:

```jsonc
// registry/props.json
{ "schema": "continuity/props@1", "schemaVersion": 1,
  "props": [ { "id": "brass-key", "owner": "mara", "state": "held",
               "evidence": [ { "path": "stories/ch03.md", "lines": "10-12" } ] } ] }

// registry/facts.json
{ "schema": "continuity/facts@1", "schemaVersion": 1,
  "facts": [ { "id": "fact.0042", "statement": "The harbour closes at dusk.",
               "establishedAt": { "chapter": 7, "scene": 2 },
               "evidence": [ { "path": "stories/ch07.md", "lines": "41-58" } ] } ] }

// registry/timeline.json
{ "schema": "continuity/timeline@1", "schemaVersion": 1,
  "events": [ { "id": "evt.0011", "at": { "chapter": 7, "scene": 2 },
                "what": "Mara loses the key.",
                "evidence": [ { "path": "stories/ch07.md", "lines": "60-64" } ] } ] }

// registry/knowledge/<character>.json  — see REFERENCE.md §6
// registry/world/<entry>/v<N>.json     — append-only, see REFERENCE.md §6
```

**Accept:** each gate runs in `--test` and exits 0; `npm run verify` still exits 0; `node scripts/spine.mjs status` shows the new counts.
**Commit:** `feat(registry): five record types with gates G23–G27`

### Step 7 — `asOf` on every new read

**Do:** `open(root, { asOf: { chapter, scene } })` on the five new types. A read that asks for a record as of a point must never see a later fact. Reads of the existing character registry keep their current behaviour in this step.
**Accept:** a read without `asOf` throws with a message naming the record type; a read at `{chapter: 1, scene: 1}` cannot return a fact whose `establishedAt` is later. Add both as tests in `test/spine.test.mjs`.
**Commit:** `feat(core): asOf cursor on every new record read`

### Step 8 — Receipts

**Create:** `receipts/<runId>.json`, written by `verify` and by `compose`. Shape: `{ runId, startedAt, canonHash, indexHash, inputs: [{path, sha256}], outputs: [{path, sha256}], gates: [{id, status}], ok }`.
**Accept:** tamper one byte in any input and `verify` fails, naming the file and both hashes. Restore the byte and it passes again.
**Commit:** `feat(core): receipts bind inputs to outputs by hash`

### Step 9 — Interface

**Create:** `interface/server.mjs` on `node:http`, zero dependencies, plus `interface/routes/`. Ten endpoints, measured against REFERENCE.md §4.1:

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | `{ok, canonHash, indexFresh, counts}` |
| GET | `/api/index` | derived index |
| GET | `/api/compose` | every bundle |
| GET | `/api/entry?id=` | one bundle + `inputHash` |
| GET | `/api/characters` | registry verbatim + sha256 |
| GET | `/api/plates` | plates verbatim + sha256 |
| GET | `/api/gutenberg/search` | Gutendex proxy, copied behaviour |
| POST | `/api/proposals` | **the only write** |
| POST | `/api/cancel` | merged cancel/abort |
| POST | `/api/verify` | runs the gate chain, returns exit code and failing IDs |

Rules: every response carries `{sourcePath, sha256, generatedAt}`; proposals record `builtOn.canonHash`; applying a proposal against a different hash fails closed; if verify fails, `/api/entry` refuses to serve.
**Accept:** each route returns 200 in a fresh process; `git status --porcelain` is empty after all reads; a proposal written to `proposals/` appears and `canon/` is untouched.
**Commit:** `feat(interface): ten routes, one write`

### Step 10 — Receipt panel

**Create:** the smallest UI that can show it — a single page served by `interface/server.mjs`. It shows the canon hash, the index freshness, and one row per gate with pass/fail from `/api/verify`. No client framework, no build step.
**Accept:** with verify passing, every row is green and the canon hash matches `shasum -a 256 canon/CANON.md`; break a gate deliberately and the matching row goes red.
**Commit:** `feat(interface): receipt panel shows canon hash and gate results`

### Step 11 — CI

**Create:** a workflow or pre-commit hook that runs `npm run verify`, checks index freshness (`node scripts/spine.mjs status`), and fails on a new direct read of `character-registry.json` outside the loader.
**Accept:** commit a deliberate direct read on a scratch branch → CI fails; revert → CI passes.
**Commit:** `ci: verify, index freshness, no-direct-read lint`

### Step 12 — Docs of record

**Create:** `docs/adr/` with one ADR per decision already made here: spine, index, composer hash, proposals-as-only-write, `asOf`. Each states the decision, the alternative rejected, and the consequence.
**Do not edit `canon/CANON.md` prose.** It is human-owned. New invariants (INV-023 onward) go in the JSON block only with the owner's approval, and each needs `evidence: [{file, line}]` pointing at the gate that enforces it.
**Accept:** `npm run docs:check` passes; every new ADR is linked from `docs/README.md`.
**Commit:** `docs(adr): the six decisions the spine rests on`

---

## 2. Rules that apply to every step

1. **Never on `main`.** One branch, named in step 0.
2. **One step, one commit.** If a step needs two commits, the acceptance is the same for both.
3. **Run the gate chain after every commit**, not at the end: `npm run verify`.
4. **No dependencies.** Node built-ins only. INV-017 is enforced.
5. **Header block on every new `.mjs`**: `What this is`, `Why it exists`, `How to use it`, `Next step`. G16 enforces it and will fail you.
6. **Commit trailers** required by the pre-commit guard: `Agent:`, `Delivers:`, `Requested: "…"`.
7. **`canon/` is read-only.** The only write path in the whole system is `proposals/`.
8. **Derived files never committed.** `registry/.index/` stays in `.gitignore` and always has a `--check` mode.
9. **Fail closed.** If a record cannot be parsed, the gate fails; it does not skip.

## 3. Stop conditions — report, do not improvise

- Any baseline number in step 0 differs from this document.
- An acceptance command fails twice in a row.
- A change would require editing `canon/CANON.md` prose.
- A record's shape is not one of the five above, or a field's meaning is ambiguous.
- A gate would have to be deleted or downgraded to pass.

In each case: stop, write what you ran, what you expected, what you saw. Do not invent a sixth record type, and do not soften a gate to green.

## 4. Definition of done

- 15 gates, all on `core/`, all still fail-closed.
- 5 record types live with gates G23–G27.
- `npm test` and `npm run verify` exit 0.
- One write path: `proposals/`.
- Receipts bind inputs to outputs; tampering fails.
- Ten interface endpoints, all carrying source path and hash.
- Nine ADRs and the canonical decision trail.
- `git status` clean; no derived file tracked.

## 5. Rollback

Every step is one commit on one branch. `git reset --hard <baseline-sha>` returns the repo to its state at step 0. The reference code lives outside the repo, so nothing in the repo has to be explained away if the branch is abandoned.