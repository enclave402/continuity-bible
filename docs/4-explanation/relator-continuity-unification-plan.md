# Relator + Continuity Bible Unification Plan (4-Phase Baseline & Execution Spine)

What this is: A four-step plan to merge `relator-app` and `continuity-bible` files.
Why it exists: One edit point keeps art, names, and site pages in sync.
How to use it: Run each step in order after `grok/story-audit-sync` and `COA-1229` land.
Next step: Lock the `grok/story-audit-sync` baseline and map each layer first.

> **Purpose:** Unify `relator-app` and `continuity-bible` using the 4-layer typology (`wolfden`, `Prefect`, and `remix-narrated-storybook`) without changing local setup or breaking `rel8r.me`.

---

## Phase 1: Baseline & Apples-to-Apples Map (No Refactor Yet)

1. **Lock your current baseline first:** Commit and deploy `grok/story-audit-sync` so the 107-spread canonical story and Slide 21/75 quarantine are live and out of the way.
2. **Write one 4-layer mapping table** (matching the 4 typologies in `wolfden`, `Prefect`, and `remix-narrated-storybook`) showing where each piece lives in `relator-app` today:
   - **Narrative / Order** (`wolfden` `book:chapter` + `when`): `scripts/dating-red-flags/editions/sam-first.json` + `scripts/dating-red-flags/chronology.json`
   - **Entities / Canon** (`wolfden` YAML + `Storybook.characters[]`): `character-registry.json` + `scripts/dating-red-flags/wardrobe_and_props_registry.json`
   - **Scenes / Beats** (`Storybook.pages[]`): `scripts/dating-red-flags/scene_registry.json`
   - **Execution / Assets** (`Prefect` `states.py` / `results.py`): `products/rel8r/data/art-ledger.json` + `products/rel8r/assets/panels/` + `scripts/content-contracts/exceptions.json`
3. **Audit every duplicate field** across those 4 layers (e.g., Sam's Day 1 coat appearing in both `character-registry.json` and `wardrobe_and_props_registry.json`; `filename` appearing in both `scene_registry.json` and `art-ledger.json`) and mark one file as the write-source for each field.

---

## Phase 2: Connect Apples to Oranges (`wolfden` Pattern)

4. **Expose `dating-red-flags` as one `continuity-cards` + `shot-sheet` surface:**
   - Either add a generator script that compiles `editions/sam-first.json` + `scene_registry.json` + `wardrobe_and_props_registry.json` into a `shot-sheet` surface registered in `character-registry.json`, or point `scripts/continuity-bible/compile-shot.mjs` directly at that adapter.
   - **Goal:** `node scripts/continuity-bible/compile-shot.mjs <slug>` works for all 107 spreads and becomes the only place any LLM or human gets scene prompts.
5. **Replace per-scene wardrobe duplication with `from` / `until` bounds (`wolfden` rule):**
   - Define character state transitions by range/delta (e.g., Theo: `NO glasses` from `prologue` until `thirty-five-years-later-the-canopy-arrival`; Sam: `camel wool coat` across `day-1-morgan-thursday`) and let `carryContinuity` (`scripts/continuity-bible/lib.mjs`) compute each spread's state automatically instead of hand-editing 107 rows.
6. **Ban writes from derived/filtered views (`wolfden #317` rule):**
   - Only `scene_registry.json`, `character-registry.json`, `editions/sam-first.json`, and `art-ledger.json` are editable sources; `story.json`, `prop-index.json`, `review-console.html`, `reader/index.html`, and `site/*.html` remain strictly generated outputs.

---

## Phase 3: Add Transactional Art Execution (`Prefect` Pattern)

7. **Extend `compile-shot.mjs` to emit a self-contained Shot Packet (`--packet`):**
   - Alongside the text block (`CHARACTER`, `WEARING`, `KEEP`, `AVOID`), output a `REFS:` list resolved from `art-ledger.json` containing only files on disk where `grade === "pass"` and `status === "wired"` (canonical character sheet + watch ref + immediate valid predecessor). Deleted, `fail`, and `pending` files are excluded at compile time.
8. **Create one atomic `ingest-panel.mjs <slug> <candidate.png>` pipeline (`Prefect` `flow_engine` + `transactions.py` pattern):**
   - **Task 1 (`CANDIDATE`):** Compute SHA-256 of `<candidate.png>` + input prompt/refs (`cache_policies.py` equivalent) and log the attempt in `art-ledger.json`.
   - **Task 2 (`GATE`):** Run `scripts/continuity-bible/image-check-contract.mjs` + `judge-rubric.mjs` (aspect ratio, dimensions, and vision/invariant checks: no glasses on Theo pre-2061, left-wrist watch, coat color, phone screen state).
   - **Task 3 (`COMMIT` or `ROLLBACK`):**
     - **If Gate passes:** Move/copy PNG to `products/rel8r/assets/panels/`, set `status: "wired"` in `art-ledger.json`, remove `<slug>` from `scripts/content-contracts/exceptions.json` (`art_pending`), run `build-story-panels.py` + `generate_dating_red_flags_html.mjs` + `build-pages.mjs` + `build-story-audit-console.mjs`.
     - **If Gate fails:** Record `grade: "fail"` + `failure_reason` in `art-ledger.json` and abort before touching `panels/`, `site/`, or `exceptions.json` (atomic rollback).

---

## Phase 4: Enforce the Spine in CI (`test-content-contracts.mjs`)

9. **Wire `check-art-ledger.mjs` into `scripts/test-content-contracts.mjs`:**
   - Fail the build if any spread marked `wired` in `art-ledger.json` does not have a matching SHA-256 and passing `judge-rubric` record, or if `scene_registry.json` points to a file not marked `wired` (unless explicitly held in `exceptions.json` `art_pending` with an unexpired `review_by` date).
10. **Verify end-to-end with one test spread** (e.g., Slide 21 `the-golden-baseline-trattoria` or Slide 75 `eleven-days-the-unblock`):
    - Compile packet → run ChatGPT/image render → run `ingest-panel.mjs` → confirm `test-content-contracts.mjs`, `test-story-audit.mjs`, and `verify-site-content.sh` all pass in one command.
