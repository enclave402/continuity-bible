# Relator + Continuity Bible Unification Plan (4-Phase Baseline & Execution Spine)

What this is: A four-step plan to merge `relator-app` and `continuity-bible` files.
Why it exists: One edit point keeps art, names, and site pages in sync.
How to use it: Run each step in order after `grok/story-audit-sync` and `COA-1229` land.
Next step: Lock the `grok/story-audit-sync` baseline and map each layer first.

> **Purpose:** Unify `relator-app` and `continuity-bible` with the 4-layer typology (`wolfden`, `Prefect`, and `remix-narrated-storybook`). Local setup must not change. `rel8r.me` must not break.

---

## Phase 1: Baseline & Apples-to-Apples Map (No Refactor Yet)

1. **Lock your current baseline first:** Commit and deploy `grok/story-audit-sync` first. That puts the 107-spread canonical story live. It also puts the Slide 21/75 quarantine out of the way.
2. **Write one 4-layer mapping table.** Match the 4 typologies in `wolfden`, `Prefect`, and `remix-narrated-storybook`. Show where each piece lives in `relator-app` today:
   - **Narrative / Order** (`wolfden` `book:chapter` + `when`): `scripts/dating-red-flags/editions/sam-first.json` + `scripts/dating-red-flags/chronology.json`
   - **Entities / Canon** (`wolfden` YAML + `Storybook.characters[]`): `character-registry.json` + `scripts/dating-red-flags/wardrobe_and_props_registry.json`
   - **Scenes / Beats** (`Storybook.pages[]`): `scripts/dating-red-flags/scene_registry.json`
   - **Execution / Assets** (`Prefect` `states.py` / `results.py`): `products/rel8r/data/art-ledger.json` + `products/rel8r/assets/panels/` + `scripts/content-contracts/exceptions.json`
3. **Audit every duplicate field** across those 4 layers. Example: Sam's Day 1 coat sits in both `character-registry.json` and `wardrobe_and_props_registry.json`. Another: `filename` sits in both `scene_registry.json` and `art-ledger.json`. Then mark one file as the write source for each field.

---

## Phase 2: Connect Apples to Oranges (`wolfden` Pattern)

4. **Expose `dating-red-flags` as one `continuity-cards` + `shot-sheet` surface:**
   - Add a generator script. It compiles `editions/sam-first.json` + `scene_registry.json` + `wardrobe_and_props_registry.json` into a `shot-sheet` surface. That surface is registered in `character-registry.json`. Or point `scripts/continuity-bible/compile-shot.mjs` straight at that adapter.
   - **Goal:** `node scripts/continuity-bible/compile-shot.mjs <slug>` works for all 107 spreads. It becomes the only place any LLM or human gets scene prompts.
5. **Replace per-scene wardrobe duplication with `from` / `until` bounds (`wolfden` rule):**
   - Define character state changes by range and delta. Example: Theo has `NO glasses` from `prologue` until `thirty-five-years-later-the-canopy-arrival`. Sam has a `camel wool coat` across `day-1-morgan-thursday`. Let `carryContinuity` (`scripts/continuity-bible/lib.mjs`) work out each spread's state. No hand-editing of 107 rows.
6. **Ban writes from derived/filtered views (`wolfden #317` rule):**
   - Only four files are editable sources. They are `scene_registry.json`, `character-registry.json`, `editions/sam-first.json`, and `art-ledger.json`. `story.json`, `prop-index.json`, `review-console.html`, `reader/index.html`, and `site/*.html` stay strictly generated.

---

## Phase 3: Add Transactional Art Execution (`Prefect` Pattern)

7. **Extend `compile-shot.mjs` to emit a self-contained Shot Packet (`--packet`):**
   - Alongside the text block (`CHARACTER`, `WEARING`, `KEEP`, `AVOID`), output a `REFS:` list resolved from `art-ledger.json`. It holds only files on disk where `grade === "pass"` and `status === "wired"` (canonical character sheet + watch ref + immediate valid predecessor). Deleted, `fail`, and `pending` files are left out at compile time.
8. **Create one atomic `ingest-panel.mjs <slug> <candidate.png>` pipeline (`Prefect` `flow_engine` + `transactions.py` pattern):**
   - **Task 1 (`CANDIDATE`):** Compute SHA-256 of `<candidate.png>` plus input prompt and refs (`cache_policies.py` equivalent). Log the attempt in `art-ledger.json`.
   - **Task 2 (`GATE`):** Run `scripts/continuity-bible/image-check-contract.mjs` and `judge-rubric.mjs`. They check aspect ratio, dimensions, and vision rules: no glasses on Theo pre-2061, left-wrist watch, coat color, phone screen state.
   - **Task 3 (`COMMIT` or `ROLLBACK`):**
     - **If Gate passes:** Move or copy the PNG to `products/rel8r/assets/panels/`. Set `status: "wired"` in `art-ledger.json`. Remove `<slug>` from `scripts/content-contracts/exceptions.json` (`art_pending`). Then run `build-story-panels.py`, `generate_dating_red_flags_html.mjs`, `build-pages.mjs`, and `build-story-audit-console.mjs`.
     - **If Gate fails:** Record `grade: "fail"` and `failure_reason` in `art-ledger.json`. Abort before touching `panels/`, `site/`, or `exceptions.json`. That is the atomic rollback.

---

## Phase 4: Enforce the Spine in CI (`test-content-contracts.mjs`)

9. **Wire `check-art-ledger.mjs` into `scripts/test-content-contracts.mjs`:**
   - Fail the build in two cases. First: a spread marked `wired` in `art-ledger.json` has no matching SHA-256 and passing `judge-rubric` record. Second: `scene_registry.json` points to a file not marked `wired`. The only exception is a file held in `exceptions.json` `art_pending` with a live `review_by` date.
10. **Verify end-to-end with one test spread** (e.g., Slide 21 `the-golden-baseline-trattoria` or Slide 75 `eleven-days-the-unblock`):
    - Compile packet. Run ChatGPT or image render. Run `ingest-panel.mjs`. Confirm `test-content-contracts.mjs`, `test-story-audit.mjs`, and `verify-site-content.sh` all pass in one command.
