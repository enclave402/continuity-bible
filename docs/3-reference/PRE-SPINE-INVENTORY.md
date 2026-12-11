# Pre-spine inventory (frozen at origin/main bdb76ea, 2026-12-11)

**What this is:** one row for every script, gate, schema, test and npm command that existed before the spine work, with the sha256 of each file at the freeze commit.
**Why it exists:** so "no legacy feature was lost" is a set comparison, not a promise. `scripts/check-inventory.mjs` reads this page and fails when a row's file is gone or an npm command disappears.
**How to use it:** read the table, then run `node scripts/check-inventory.mjs`.
**Next step:** fix the first missing row it names, then run `npm run verify`.

Frozen at: `origin/main` = `bdb76ea`. The hash is the first 16 hex digits of sha256 at that commit; it records where the file came from, and it is not a live check, because the spine work rewires some of these files on purpose.

## npm commands (45)

- `anchor`
- `audit:build`
- `audit:check`
- `build`
- `build:derived`
- `changelog`
- `check`
- `check:affordance`
- `check:art-ledger`
- `check:boundary`
- `check:film-glossary`
- `check:invariants`
- `check:locks`
- `check:pixels`
- `check:props`
- `check:rules-on`
- `check:self-explaining`
- `check:story`
- `docs:check`
- `film-glossary`
- `hooks`
- `migrate`
- `new-character`
- `parts-map`
- `plan-film`
- `private`
- `prop-index`
- `receipts:verify`
- `render`
- `research:ask`
- `research:card`
- `research:extract`
- `research:index`
- `research:overlap`
- `research:pack`
- `research:verify`
- `sheet:character`
- `showcase`
- `story`
- `tag`
- `test`
- `test:showcase`
- `tokenize`
- `variants`
- `verify`

## Files (202)

| Path | sha256 (frozen) | State |
| :--- | :--- | :--- |
| `schemas/art-ledger.v1.schema.json` | 068aa071fed7905d | present |
| `schemas/art-origin.v1.schema.json` | 7250c750a80bd615 | present |
| `schemas/branching-graph.v1.schema.json` | 9551a11a817b9454 | present |
| `schemas/candidate.schema.json` | a2064771582884af | present |
| `schemas/canon.schema.json` | 529e2a6fec65a111 | present |
| `schemas/character-art-log.v1.schema.json` | 2024b87f122c15dc | present |
| `schemas/character-state-ledger.v1.schema.json` | 30ffd35835b2b942 | present |
| `schemas/cinematic-audio.v1.schema.json` | b4bf2ba71e61ee18 | present |
| `schemas/cinematic-shot.v1.schema.json` | 0229654fae197ee8 | present |
| `schemas/cinematic-timeline.v1.schema.json` | 550eb42db25ff32b | present |
| `schemas/climax-index.schema.json` | 949e9e24909ee62f | present |
| `schemas/customer-simulation.v1.schema.json` | 0665a04880685cfb | present |
| `schemas/design-canon.v1.schema.json` | 1c03c6eb624e1210 | present |
| `schemas/diegetic-chronology.v1.schema.json` | 7ed52d57a6f0a887 | present |
| `schemas/human-audio-review.v1.schema.json` | 9bbaa594dc430f23 | present |
| `schemas/image-asset-catalog.v1.schema.json` | b5167db1721571f2 | present |
| `schemas/image-check-contract.v1.schema.json` | 56afc1bbf61c0a31 | present |
| `schemas/judge-rubric.schema.json` | 0f8dba38b70a80ef | present |
| `schemas/narrative-semantic-contract.v1.schema.json` | 22edef071a99b6f1 | present |
| `schemas/panel-contract.v1.schema.json` | f30d5ded1e9367b6 | present |
| `schemas/panel-prompt-spec.v1.schema.json` | 2294628196cf1629 | present |
| `schemas/reference-pack-slot-specs.v1.schema.json` | bdcfc7d33429f52f | present |
| `schemas/scene-context.v1.schema.json` | c2300ae5d4493fdd | present |
| `schemas/speaker-anchors.v1.schema.json` | b173917c5e5054a1 | present |
| `schemas/story-audit.v1.schema.json` | c37ed9d1193c80d9 | present |
| `schemas/verification-receipt.schema.json` | 0f3b732086b86f7e | present |
| `scripts/anchor.mjs` | 4ebf7061bb81787b | present |
| `scripts/art-manifest-slot.v1.schema.json` | 67f8205a64a17d20 | present |
| `scripts/art-manifest.mjs` | d92dae56fd52c792 | present |
| `scripts/asset-catalog.mjs` | 0f00da3683bd068d | present |
| `scripts/build-derived-fields.mjs` | 466ae2bf2f10fc89 | present |
| `scripts/build-story-audit.mjs` | 0b290004f3b1f41d | present |
| `scripts/build.mjs` | c1aa2d7e57156b64 | present |
| `scripts/character-registry.v1.schema.json` | aea25afcfae1f7b2 | present |
| `scripts/character-registry.v2.schema.json` | 0d76881753e5b7ec | present |
| `scripts/character-sheet.mjs` | 4ab491f819321307 | present |
| `scripts/character-spine.mjs` | 16138de63b4e2b77 | present |
| `scripts/check-affordance.mjs` | 3a41eb18ba8924ef | present |
| `scripts/check-art-ledger.mjs` | 35f9af24558ac359 | present |
| `scripts/check-docs.mjs` | e6c843c0ce74fbbb | present |
| `scripts/check-panel-contract.mjs` | a9f14b128c7483a3 | present |
| `scripts/check-panel-spec.mjs` | d721a07c6777ac74 | present |
| `scripts/check-pixel-readings.mjs` | f08441053004d217 | present |
| `scripts/check-plan.mjs` | baba25abde4a22a6 | present |
| `scripts/check-private.mjs` | 22f7603946dd3390 | present |
| `scripts/check-prop-continuity.mjs` | 47ef606725bcf707 | present |
| `scripts/check-rules-on.mjs` | fb2c40c2cd2a2938 | present |
| `scripts/check-self-explaining.mjs` | 52eb88c5982e323d | present |
| `scripts/check-signature-lock.mjs` | c9f0137a78732241 | present |
| `scripts/check-slot-specs.mjs` | 8e0a3305e3e3b5a1 | present |
| `scripts/check-story-art.mjs` | db07b9aa7dfdf9ef | present |
| `scripts/check-story-built.mjs` | f62e892870d2b77f | present |
| `scripts/check-story-coherence.mjs` | 292050c7feeaf704 | present |
| `scripts/check-story-invariants.mjs` | ecdd64f31b4a8fdc | present |
| `scripts/check-story-retired.mjs` | 03278352d7e79c4d | present |
| `scripts/check.mjs` | f5efcb0ffd68200d | present |
| `scripts/cleanup-context-scratch.mjs` | b7fb10d45ea37aed | present |
| `scripts/compile-panel.mjs` | 7c28d1c0ebd6a579 | present |
| `scripts/compile-prop-index.mjs` | bae867245ba5bf62 | present |
| `scripts/compile-shot.mjs` | 55890e3dcbca9220 | present |
| `scripts/concept-links.mjs` | 2ee1d1da3502e208 | present |
| `scripts/continuity-cards.v1.schema.json` | c6c7fd1396c00e6c | present |
| `scripts/edition.v1.schema.json` | 5ede2724eba06a9b | present |
| `scripts/film-glossary.mjs` | a7e866fc8e63cb3e | present |
| `scripts/film-presets.v1.schema.json` | 027e90c1120ba718 | present |
| `scripts/film-shot-list.mjs` | 25e01ac3b9611651 | present |
| `scripts/film-sketches.mjs` | bfdbb5045a482a55 | present |
| `scripts/film-terms.mjs` | 23fa726f5287ab5c | present |
| `scripts/film-terms.v1.schema.json` | 4786758cc0a5177b | present |
| `scripts/film-timing-match.mjs` | 78c1dc35a82568a6 | present |
| `scripts/gates/calibrate-thresholds.mjs` | 6a9d9ee26b89fac7 | present |
| `scripts/gates/check-character-state.mjs` | 958382055675c1c6 | present |
| `scripts/gates/check-diegetic-chronology.mjs` | d894152b4ae15ec7 | present |
| `scripts/gates/check-portrait-vision.mjs` | 8360302e96069c80 | present |
| `scripts/gates/check-scene-context.mjs` | e04ef9ae6eb83bc3 | present |
| `scripts/gates/check-scene-faces.mjs` | 6c3529c6da342a49 | present |
| `scripts/gates/face-embed.mjs` | 3ea21e8f38f92646 | present |
| `scripts/gates/face-locate.mjs` | adbf8e641d5977ca | present |
| `scripts/gates/face-scope.mjs` | 5846b560a6723329 | present |
| `scripts/gates/image-check-contract.mjs` | a846b5dee0f20afe | present |
| `scripts/gates/integrity.mjs` | 3d0e1fc4ca0ce2b0 | present |
| `scripts/gates/judge-rubric.mjs` | c58a27e7a196ea47 | present |
| `scripts/gates/prepare-image.mjs` | 088326404de62cb7 | present |
| `scripts/gates/verify-receipt.mjs` | 4a16205958b86a1b | present |
| `scripts/gates/vision-measure.mjs` | ebe7a72ba67d94dd | present |
| `scripts/guard-engine-boundary.mjs` | 36155c78acb50b7e | present |
| `scripts/guard-publish-target.mjs` | 843583ae70acee73 | present |
| `scripts/inspector-port.mjs` | 37b975a962c4bc8f | present |
| `scripts/jev-art-eval.mjs` | 348ea04b8868791f | present |
| `scripts/jev-narrative-linter.mjs` | e79889fc1661f613 | present |
| `scripts/jev-system-one.v1.schema.json` | 3e9b71ca58941b64 | present |
| `scripts/lessons-feed.mjs` | 3a5966d49f81a303 | present |
| `scripts/lib.mjs` | da957992276938d3 | present |
| `scripts/migrate-character-registry.mjs` | 375b8238c8c8dba1 | present |
| `scripts/mutate.mjs` | c0dc7553f7d02986 | present |
| `scripts/names.mjs` | ac44ad876b14cad1 | present |
| `scripts/new-character.mjs` | 19c90d0855c74cd1 | present |
| `scripts/panel.mjs` | e601df54083d0c8f | present |
| `scripts/parts-map.mjs` | 55bb4cac1597fef6 | present |
| `scripts/plan-film.mjs` | aaa2e24832061a02 | present |
| `scripts/private-terms.mjs` | 2dec1d48ccb71a63 | present |
| `scripts/prop-index.v1.schema.json` | 4aaec92ca2370ecd | present |
| `scripts/reading-grade.mjs` | f574f80dafe3bdf9 | present |
| `scripts/render.mjs` | 35fb5494d80f1a7e | present |
| `scripts/resolve-scene-context.mjs` | 1efa6dfc69752700 | present |
| `scripts/scene.v1.schema.json` | 2571148120fbc11d | present |
| `scripts/sheet.mjs` | ebbb2758a3f1015b | present |
| `scripts/shot-sheet.v1.schema.json` | e7d2a04cc36aa8c8 | present |
| `scripts/showcase.mjs` | a525efd5fc92adcc | present |
| `scripts/signature-lock.v1.schema.json` | ff4cdd5074423ee7 | present |
| `scripts/story-variants.mjs` | 8e3b49331ab6246a | present |
| `scripts/story.mjs` | 09924fe33e87577c | present |
| `scripts/sync-continuity-ssot.mjs` | 5bd46225336c760a | present |
| `scripts/tag.mjs` | 971bb7e5db5fba4d | present |
| `scripts/tokenize.mjs` | 2649eedb0bb15ccd | present |
| `scripts/variants.v1.schema.json` | 371d445a8d31879c | present |
| `scripts/verify-continuity.mjs` | 2c973a9ef9723d56 | present |
| `scripts/visual-continuity.v1.schema.json` | 45570512c49dab13 | present |
| `scripts/wardrobe-and-props.v1.schema.json` | 6e878b9c39236dba | present |
| `test/adr-017-gates.test.mjs` | 035b314a639829fe | present |
| `test/affordance.test.mjs` | c5f2fab7b4142f5a | present |
| `test/age-lines.test.mjs` | c0679118262dfe33 | present |
| `test/anchor.test.mjs` | ce1b1d05cd068c67 | present |
| `test/art-ledger-append.test.mjs` | 60ba54e5a02ff6bf | present |
| `test/art-ledger.test.mjs` | bc03c611841be8a0 | present |
| `test/art-manifest.test.mjs` | cac0cac3e563bd0d | present |
| `test/asset-catalog.test.mjs` | c11a8aacebe62685 | present |
| `test/balloons.test.mjs` | e836122c10f568f4 | present |
| `test/character-art-log.test.mjs` | cf7de67b24cff39e | present |
| `test/character-record-page.test.mjs` | 154534178d797f89 | present |
| `test/character-registry-migration.test.mjs` | cfd398db520b77d0 | present |
| `test/character-registry-v2-reader.test.mjs` | 8c171a5786c42e12 | present |
| `test/character-spine.test.mjs` | 53ae2099272e74ea | present |
| `test/character-state.test.mjs` | bb71a16a25132670 | present |
| `test/check-panel-spec.test.mjs` | 58b43dc98b86b781 | present |
| `test/check-plan.test.mjs` | f014f2f857cf2a46 | present |
| `test/check-portrait-vision.test.mjs` | 9c30da6311595ddb | present |
| `test/check-private.test.mjs` | 5fa44e161d9c48d8 | present |
| `test/check-rules-on.test.mjs` | 558a6cf14f8bbf4a | present |
| `test/cli-and-starter.test.mjs` | badaf1673b690a41 | present |
| `test/climax-index.test.mjs` | d2bafe0af4cd4442 | present |
| `test/coa-1105-proof.test.mjs` | e92f3aeb5be9258c | present |
| `test/coherence.test.mjs` | 594108fe19c7a58f | present |
| `test/compile-panel.test.mjs` | 8564198ff38b3820 | present |
| `test/compile-prop-index.test.mjs` | 3c894cf003ca37d9 | present |
| `test/concept-links.test.mjs` | b9c3dceb2d87b5dc | present |
| `test/continuity-gate-in-hook.test.mjs` | d1777aaee6e82fbd | present |
| `test/continuity-gate.test.mjs` | 738c7090184964c5 | present |
| `test/continuity.test.mjs` | 9dfa3a720c7b5ee6 | present |
| `test/customer-simulation-schema.test.mjs` | 06d0ec7bb96374c3 | present |
| `test/derived-fields.test.mjs` | 6e4c8a67066e8c6d | present |
| `test/design-canon.test.mjs` | 80015f34ed0d94cc | present |
| `test/diegetic-chronology.test.mjs` | f6ca3a7bc4ed1c8d | present |
| `test/face-embed.test.mjs` | cacbc3e07a3dd8dc | present |
| `test/face-scope.test.mjs` | c70b10febdfff2f5 | present |
| `test/facial-dna-invariants.test.mjs` | f11a73be4a21ddad | present |
| `test/film-sketches.test.mjs` | d34763bac082eb07 | present |
| `test/film-terms.test.mjs` | 378cb8ffb5684d46 | present |
| `test/film-timing-match.test.mjs` | 74d54c16e6d40f6b | present |
| `test/fixtures/vision/png.mjs` | 65e4aff234073299 | present |
| `test/garment-topology.test.mjs` | 355655258cf02a51 | present |
| `test/gate.test.mjs` | 9ca1e838c01d4d89 | present |
| `test/guard-engine-boundary.test.mjs` | 938738c9f46eae94 | present |
| `test/image-check-contract.test.mjs` | 29de2fcdb8547f01 | present |
| `test/invariants.test.mjs` | 0b6d999bfd896e86 | present |
| `test/jev-narrative-linter.test.mjs` | 03ccf15fac3727b6 | present |
| `test/judge-rubric.test.mjs` | 5d34d651e5b755c7 | present |
| `test/lessons-feed.test.mjs` | 5b6b246133acb286 | present |
| `test/log-id-references.test.mjs` | b06476f51e27a650 | present |
| `test/minimal-floor.test.mjs` | d50a8cfe93b4d715 | present |
| `test/model-agnostic-art-style.test.mjs` | 2bead5450d7c0ff9 | present |
| `test/model-sheet.test.mjs` | 4772ad481ae8bf3d | present |
| `test/motion.test.mjs` | 752c67c939d4918a | present |
| `test/mutate-layout.test.mjs` | 41c72238d600b22c | present |
| `test/mutate.test.mjs` | 42f3bef64baf8b60 | present |
| `test/new-character.test.mjs` | 7c6fc6f0959466e8 | present |
| `test/origin-film.test.mjs` | 91ac45899a822b2a | present |
| `test/panel-contract.test.mjs` | 49bf4a72475caab8 | present |
| `test/panel.test.mjs` | 067f6fe7d8402456 | present |
| `test/pixel-readings.test.mjs` | 5409190cd1c455da | present |
| `test/projection-invariant.test.mjs` | 7f4421ba26c5605c | present |
| `test/pronoun-tokens.test.mjs` | 754fd6db049d3771 | present |
| `test/prop-continuity.test.mjs` | 274b59bbd3d05ed9 | present |
| `test/prop-index.test.mjs` | eada6f0e2eb1b376 | present |
| `test/publish-guard.test.mjs` | 4418ffd624422eba | present |
| `test/reading-grade.test.mjs` | 198aeb44095b7f0e | present |
| `test/receipts.test.mjs` | e2e47252cd4d9fd3 | present |
| `test/regression-fixtures.test.mjs` | fb9669f017ac9719 | present |
| `test/scene-context.test.mjs` | e16fee9d0225c1a1 | present |
| `test/self-explaining.test.mjs` | 680df82dd5195599 | present |
| `test/showcase.test.mjs` | 0c5f30666ac69693 | present |
| `test/signature-lock.test.mjs` | b2a85bfb1dc454ae | present |
| `test/skills-manifest.test.mjs` | cffe4a971256ebf9 | present |
| `test/slot-specs.test.mjs` | d28d4b9eed81bc2e | present |
| `test/story-audit.test.mjs` | 51eeab10b9139d28 | present |
| `test/story-variants.test.mjs` | c41ce0b9ec13646a | present |
| `test/story.test.mjs` | 5780f5beabeeefcc | present |
| `test/sync-continuity-ssot.test.mjs` | 155e8ee59f20bee7 | present |
| `test/tokenize-root.test.mjs` | 6de4552b64d83191 | present |
| `test/tokens.test.mjs` | 0be91673ead76d16 | present |
| `test/vision-integrity.test.mjs` | 0fe44e8591acc84d | present |
| `test/voice-card.test.mjs` | cfd037d5a0f03ca1 | present |

## Reconciliation against the pre-spine set (measured 2026-12-11)

**What this is:** the exact pre-spine count for each asset family, measured from `origin/main` at `bdb76ea`.
**Why it exists:** the table above is one row per file; these counts prove no family is short and no row is counted twice.
**How to use it:** `node scripts/check-inventory.mjs` proves every row still exists or moved with a recorded target.
**Next step:** when a family gains a file, add its row above and raise the matching count here.

| Family | Count at bdb76ea | Note |
| :--- | ---: | :--- |
| top-level scripts (`scripts/*.mjs`) | 63 | |
| `.mjs` anywhere under `scripts/` | 94 | includes the 15 gate `.mjs` files |
| gate-directory files (`scripts/gates/`) | 19 | 15 `.mjs` + 4 data/python files |
| canonical schemas (`schemas/*.schema.json`) | 26 | |
| stray script schemas (`scripts/*.schema.json`) | 15 | all 15 moved to `schemas/`; see `SCHEMA-MOVE-MAP.json` |
| tests (`test/*.mjs`) | 83 | live evidence; the earlier handoff said 82 |
| docs (`docs/*.md`) | 122 | |
| npm commands | 45 | |

The table holds 202 rows: 63 + 15 + 15 + 26 + 83. The families overlap on purpose, so each path is counted once.
