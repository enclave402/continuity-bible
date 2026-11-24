---
title: Folder map for the six number bands
doc_id: explain-decimal-structure-evaluation
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/decimal-structure-evaluation.md
status: active
last_reviewed: 2026-11-24
canonical: true
---

# Folder map for the six number bands

**What this is:** a decimal structure evaluation: a table that puts each top folder and root file of this repo into one of six proposed number bands. A second table lists the paths a move would break.

**Why it exists:** COA-608 asks if a number layout would help. That cannot be answered until the layout we have is set beside it. This evaluation gives the facts.

**How to use it:** read table 1 to see where each path would go. Read table 2 to see what a move would break. Step 11 of the burn-down plan scores the options.

**Next step:** read the recommendation in COA-746. It uses these two tables.

*Also called:* decimal gap analysis, folder audit, Johnny.Decimal map.

This page states facts only. It moves no file. The bands come from COA-745: `00_CORE`, `10_SCHEMAS`, `20_ENGINES`, `30_CANON_MODULES`, `40_RESEARCH_INGESTION`, `50_INTEGRATION`, or `none` when none fits. The method follows [Johnny.Decimal](https://johnnydecimal.com/10-19-concepts/11-core/11.01-introduction/): at most ten areas, each with a fixed number.

## Table 1: every top path and its band

Counts come from `git ls-files | cut -d/ -f1 | sort | uniq -c`, run on 2026-11-24 at `d54eceb`. That is 35 paths and 875 tracked files. A root file counts as 1.

| Path | Files | Band | Why |
| :--- | ---: | :--- | :--- |
| `.context` | 5 | `none` | Agent index and scratch folders. Not product data. |
| `.editorconfig` | 1 | `00_CORE` | Editor settings for the repo. |
| `.env.example` | 1 | `00_CORE` | Sample settings file. |
| `.gitattributes` | 1 | `00_CORE` | Git settings. |
| `.gitignore` | 1 | `00_CORE` | Git settings. |
| `.gitlab-ci.yml` | 1 | `00_CORE` | The pipeline file. |
| `AGENTS.md` | 1 | `00_CORE` | Rules for every agent. |
| `canon` | 1 | `30_CANON_MODULES` | Holds one file, CANON.md. |
| `CHANGELOG.md` | 1 | `00_CORE` | What changed, by release. |
| `character-registry.json` | 1 | `30_CANON_MODULES` | The character data every token reads. |
| `CLAUDE.md` | 1 | `00_CORE` | Loads AGENTS.md. |
| `cliff.toml` | 1 | `00_CORE` | Settings for the changelog tool. |
| `CODE_OF_CONDUCT.md` | 1 | `00_CORE` | Project conduct rules. |
| `CONTRIBUTING.md` | 1 | `00_CORE` | How to contribute and where docs go. |
| `docs` | 249 | `00_CORE` | Reference, how-to and explanation pages. |
| `examples` | 79 | `30_CANON_MODULES` | Sample story, film, lock and panel files. |
| `GEMINI.md` | 1 | `00_CORE` | Loads AGENTS.md. |
| `LICENSE` | 1 | `00_CORE` | The license text. |
| `logs` | 1 | `none` | One story mutation log file. |
| `package.json` | 1 | `00_CORE` | Package identity and scripts. |
| `PRODUCT.md` | 1 | `00_CORE` | What the repo ships. |
| `proposals` | 46 | `none` | Phase 3 gate proposals. Planning pages. |
| `ratification` | 3 | `none` | One report and two gate run logs. |
| `README.md` | 1 | `00_CORE` | The front page. |
| `registry` | 1 | `30_CANON_MODULES` | One file, climax-plates.json. |
| `REPORT.md` | 1 | `none` | A one-off report. Not a rule or a data shape. |
| `research` | 245 | `40_RESEARCH_INGESTION` | Research cards, sources and inbox. |
| `schemas` | 20 | `10_SCHEMAS` | Data shape files. |
| `scripts` | 114 | `20_ENGINES` | Checks, builders, gates and git hooks. |
| `SECURITY.md` | 1 | `00_CORE` | How to report a flaw. |
| `showcase` | 11 | `none` | Before and after demo cases. |
| `showcase.html` | 1 | `none` | The demo page. |
| `skills` | 9 | `50_INTEGRATION` | Agent skill files. |
| `TASK_SPEC.md` | 1 | `none` | A task spec. Fits no band. |
| `test` | 70 | `20_ENGINES` | Tests and test fixtures. |

## Table 2: paths a move would break

These are the 19 paths in `scripts/sync-manifest.json`. Other repos copy and lock them. The "named" column comes from `git grep -l -F` for each path in this repo, run on 2026-11-24 at `d54eceb`. It does not search other repos.

| Path | Where it is named |
| :--- | :--- |
| `schemas/candidate.schema.json` | `scripts/sync-manifest.json` (`files`, `framework_surface.schemas`), `README.md`, `docs/3-reference/PARTS-MAP.md` |
| `schemas/judge-rubric.schema.json` | `scripts/sync-manifest.json` (`files`, `framework_surface.schemas`), `docs/3-reference/PARTS-MAP.md`, `docs/3-reference/operator/TICKET-BURN-DOWN-2026-11-24.md`, `test/judge-rubric.test.mjs` |
| `schemas/model-sheet.schema.json` | `scripts/sync-manifest.json` (`files`, `framework_surface.schemas`), `README.md`, `docs/3-reference/PARTS-MAP.md`, `docs/3-reference/operator/TICKET-BURN-DOWN-2026-11-24.md`, `test/model-sheet.test.mjs` |
| `schemas/verification-receipt.schema.json` | `scripts/sync-manifest.json` (`files`, `framework_surface.schemas`), `README.md`, `docs/3-reference/PARTS-MAP.md`, `docs/3-reference/VISION-CALIBRATION-SSOT.md` |
| `scripts/gates/check-portrait-vision.mjs` | `scripts/sync-manifest.json` (`files`, `framework_surface.gates`), `README.md`, `docs/3-reference/INTEGRITY-REPLAY-SSOT.md`, `docs/3-reference/PARTS-MAP.md`, `test/check-portrait-vision.test.mjs`, `test/vision-integrity.test.mjs` |
| `scripts/gates/face-scope.mjs` | `scripts/sync-manifest.json` (`files`, `framework_surface.gates`), `docs/3-reference/PARTS-MAP.md`, `test/face-scope.test.mjs` |
| `scripts/gates/judge-rubric.mjs` | `scripts/sync-manifest.json` (`files`, `framework_surface.gates`), `docs/3-reference/PARTS-MAP.md`, `docs/3-reference/operator/TICKET-BURN-DOWN-2026-11-24.md`, `schemas/judge-rubric.schema.json`, `test/judge-rubric.test.mjs` |
| `scripts/gates/thresholds.v1.json` | `scripts/sync-manifest.json` (`files`, `framework_surface.thresholds`), `README.md`, `docs/3-reference/INTEGRITY-REPLAY-SSOT.md`, `docs/3-reference/PARTS-MAP.md`, `docs/3-reference/VISION-CALIBRATION-SSOT.md`, `scripts/gates/integrity-rules.json`, `test/fixtures/regression/hash-only-gate-verified.json`, `test/fixtures/vision/thresholds.test.json` |
| `scripts/receipts/mint-receipt.mjs` | `scripts/sync-manifest.json` (`files`, `framework_surface.receipts_tooling`), `README.md`, `docs/3-reference/PARTS-MAP.md`, `test/check-portrait-vision.test.mjs`, `test/receipts.test.mjs`, `test/regression-fixtures.test.mjs`, `test/vision-integrity.test.mjs` |
| `scripts/receipts/chain-lint.mjs` | `scripts/sync-manifest.json` (`files`, `framework_surface.receipts_tooling`), `README.md`, `docs/3-reference/PARTS-MAP.md`, `test/check-portrait-vision.test.mjs`, `test/receipts.test.mjs`, `test/regression-fixtures.test.mjs` |
| `test/regression-fixtures.test.mjs` | `scripts/sync-manifest.json` (`files`, `framework_surface.fixtures_and_runner`), `docs/3-reference/PARTS-MAP.md` |
| `test/receipts.test.mjs` | `scripts/sync-manifest.json` (`files`, `framework_surface.fixtures_and_runner`), `docs/3-reference/PARTS-MAP.md` |
| `test/check-portrait-vision.test.mjs` | `scripts/sync-manifest.json` (`files`, `framework_surface.fixtures_and_runner`), `docs/3-reference/PARTS-MAP.md`, `test/fixtures/vision/png.mjs` |
| `test/fixtures/regression/pale-skin-tyler.json` | `scripts/sync-manifest.json` (`files`, `framework_surface.fixtures_and_runner`), `docs/3-reference/PARTS-MAP.md` |
| `test/fixtures/regression/bearded-desmond.json` | `scripts/sync-manifest.json` (`files`, `framework_surface.fixtures_and_runner`), `docs/3-reference/PARTS-MAP.md` |
| `test/fixtures/regression/honey-toned-chloe.json` | `scripts/sync-manifest.json` (`files`, `framework_surface.fixtures_and_runner`), `docs/3-reference/PARTS-MAP.md` |
| `test/fixtures/regression/hardcoded-story-title.json` | `scripts/sync-manifest.json` (`files`, `framework_surface.fixtures_and_runner`), `docs/3-reference/PARTS-MAP.md` |
| `test/fixtures/regression/hash-only-gate-verified.json` | `scripts/sync-manifest.json` (`files`, `framework_surface.fixtures_and_runner`), `docs/3-reference/PARTS-MAP.md` |

## Recommendation

**The three options.** *Adopt in full* moves every folder in table 1 under a band: 788 files in 9 folders that have a band, plus 66 files in 5 folders with no band that would still need a home. That is 854 files. *Adopt in part* moves only `schemas`, `scripts` and `test` under `10_SCHEMAS` and `20_ENGINES`: 204 files. *Keep as is* moves 0 files.

**How the scores work.** Each option gets 0, 1 or 2 on each of the five tests in COA-608. 2 means the option clearly helps and a row in the map proves it. 1 means no change, or no proof. 0 means it clearly hurts and a row in the map proves it. The scores below are the author's reading of the two tables, not an outside model's.

| Test | Evidence from the map | Full | Part | Keep | Risk |
| :--- | :--- | ---: | ---: | ---: | :--- |
| 1. Agent traversal | 69 files in 8 paths have band `none` (table 1). `.context/_index.md` already says where things are. No row proves a search gets easier. | 1 | 1 | 1 | A band number is one more thing to look up. |
| 2. Dependency flow | `schemas`, `scripts` and `test` already map to `10_SCHEMAS` and `20_ENGINES`. Their names already show the order, so no row proves a gain. | 1 | 1 | 1 | Low. |
| 3. Ingestion pipeline | `research` (245 files) already holds `_inbox` and `corpus`. A rename adds no stage. | 1 | 1 | 1 | Low. |
| 4. Machine headers | `docs` pages already carry `doc_id`, `canonical_path` and `triadic_leg`. A `decimal_index` field can be added under any option, with no move. | 1 | 1 | 1 | Low. |
| 5. Migration effort vs yield | All 18 paths in table 2 sit in `schemas`, `scripts` or `test`. Another 23 files in this repo name them. A move breaks all 18 for both Full and Part. Keep breaks none. | 0 | 0 | 2 | Other repos pin these paths. They were not searched, so that count is UNVERIFIED. |
| **Total** | | **4** | **4** | **6** | |

**Pick.** Keep as is, 6 points to 4. The gap is more than one point, so the tie rule is not needed and no closed choice was run.

**Why.** Four of the five tests show no proven gain from moving. The fifth shows a proven cost: 18 pinned paths and 23 more files that name them. Table 1 also shows 69 files that fit no band.

**Then.** No migration ticket is made. The choice is recorded on COA-608. Re-open the question if a test above gets a row that proves a gain.
