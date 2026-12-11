# Continuity canon: the invariants

**What this is:** the list of rules (invariants) that must stay true in continuity-bible and relator-app.
**Why it exists:** Phase 1 found rules that no script checks. Each rule here has a number, proof, an owner and a check.
**How to use it:** find an INV id. Read its owner and enforcement. Use `docs/continuity-canon/PARITY-RULES.md` for severity and `docs/continuity-canon/OWNERSHIP-MATRIX.md` before fixing.
**Next step:** Phase 3 builds every check marked "proposed".

*Also called:* control catalogue, policy register, rules of record.

## Evidence key

Evidence cites Phase 1 files on branch `claude/continuity-bible-phase-1`. Read them with `git show claude/continuity-bible-phase-1:<path>`.

- `PM:n` = `inventory/PARITY-MATRIX.md`, line n. Matrix row r sits on line 13 + r.
- `OW:n` = `inventory/OWNERSHIP.md`, line n. The first ownership row is line 14.

Enforcement states:

- **existing** — a script runs it now. "partial" means it covers only part of the rule.
- **proposed** — no full check exists. This page names the check for Phase 3 to build.
- **missing** — no check exists and none is named yet.

Nothing here edits an existing file. Where a rule needs one changed, the entry holds a directive for Phase 3.

Owner names: `continuity-bible` (the bible) and `relator-app`. relator-app is read-only in every phase.

## Entries

| ID | Statement | Evidence | Owner | Enforcement |
| :-- | :--- | :--- | :-- | :--- |
| INV-001 | No scene or prompt text holds a bare name or pronoun; it uses `{{id}}` tokens. This includes the art ledger. | PM:14 | continuity-bible | existing, partial: `scripts/check.mjs` covers registered surfaces only |
| INV-002 | For every try with a path and `sha256`, the hash of the file on disk equals the recorded hash. | PM:15, OW:16 | continuity-bible | proposed: `scripts/check-art-ledger.mjs` reads the file and recomputes the hash |
| INV-003 | The art ledger check runs on each real ledger file, not only on fixtures. | PM:16, OW:15 | continuity-bible | existing, partial: `package.json` runs `--test` only |
| INV-004 | Every graded try names a maker and a different judge. | PM:17, OW:18 | continuity-bible | existing, partial: `check-art-ledger.mjs:113-114` tests the grade only |
| INV-005 | A try's prompt is real text; a placeholder does not count. | PM:18 | continuity-bible | existing, partial: any non-empty string passes |
| INV-006 | A try has a picture path and a hash together, or neither. | PM:19 | continuity-bible | existing: `check-art-ledger.mjs:62-66` |
| INV-007 | The banned-word list has one home, the ledger schema, and no prompt holds a word from it. | PM:20, OW:17 | continuity-bible | existing: `check-art-ledger.mjs:56-60` |
| INV-008 | A scene or character picture is placed in one spot only; icons may repeat. | PM:21, OW:19 | continuity-bible | existing, partial: `check-panel-contract.mjs:96` covers panel files only |
| INV-009 | Every `scripts/check-*.mjs` is called from `verify`, a hook, or a named exception list. | PM:22, OW:30 | continuity-bible | proposed: add three scripts to `verify` and a test that lists unwired checks |
| INV-010 | Every page under `docs/` scores grade 8.0 or below on `scripts/reading-grade.mjs`. | PM:23, OW:21 | continuity-bible | existing, partial: headers and film glossary only |
| INV-011 | `main` changes only through a merged request on `origin`; no direct push. | PM:24, OW:23 | continuity-bible | existing, partial: `scripts/git-hooks/pre-push:22-28` runs only where installed |
| INV-012 | `github` receives `main` only, fast-forward, from the publish script. | PM:25, OW:23 | continuity-bible | existing: `scripts/guard-publish-target.mjs`, `test/publish-guard.test.mjs` |
| INV-013 | Every trailer a commit needs is written in `AGENTS.md`, and a repo script checks them. | PM:26, OW:24 | continuity-bible | existing, partial: the hook hands off to a guard outside the repo |
| INV-014 | Files under `.context/scratch/` are never committed. | PM:27, OW:26 | continuity-bible | existing: `scripts/git-hooks/pre-commit:12-22` |
| INV-015 | No personal data, local path, key or private project name is committed. | PM:28, OW:25 | continuity-bible | existing: `scripts/check-private.mjs` |
| INV-016 | Each script, doc and schema opens with the four header lines. | PM:29, OW:22 | continuity-bible | existing: `scripts/check-self-explaining.mjs`, shrink-only baseline of 84 parts |
| INV-017 | `package.json` has no `dependencies` key. | PM:30 | continuity-bible | proposed: a test that fails on any `dependencies` entry |
| INV-018 | Every path a shipped script reads is in the `files` list in `package.json`. | PM:31, OW:29 | continuity-bible | proposed: a test that checks each relative read path against `files` |
| INV-019 | Package name, URLs and schema `$id` name the repo they live in. | PM:32, OW:29 | continuity-bible | proposed: a test that compares `package.json` and every `$id` |
| INV-020 | relator-app pins one engine version and runs `sync-continuity-ssot.mjs` in CI. | PM:33, OW:27 | continuity-bible | existing in the bible; relator-app use UNVERIFIED |
| INV-021 | `story.mjs check` runs on every story in the repo, not only the example. | PM:34 | continuity-bible | existing, partial: `verify` checks `examples/story` only |
| INV-022 | No picture, panel, slot or prompt is deleted or overwritten; a new version gets a new file name. | PM:34, OW:20 | continuity-bible | existing, partial: `check-story-retired.mjs` covers the example story only |
| INV-023 | Schemas live in `schemas/`; no `scripts/*.schema.json` copies exist. | OW:35 | continuity-bible | proposed: a test for stray `scripts/*.schema.json` files |

Directives for Phase 3 (the file named is changed by Phase 3, not here):

- INV-001: add a token and pronoun test to `scripts/check-art-ledger.mjs`.
- INV-002: recompute the hash from the file in the same script.
- INV-003: call the check with a real ledger path in the gate relator-app runs.
- INV-004: add `maker` and `judge` fields to `schemas/art-ledger.v1.schema.json` and check they differ.
- INV-005: reject known placeholder text unless the try is marked `legacy` with a reason.
- INV-008: extend the check to story placements.
- INV-009: add `check-panel-contract`, `check-affordance` and `check-pixel-readings` to `verify`.
- INV-010: run the scorer over all `docs/**/*.md`.
- INV-011: add a server-side pipeline that runs `npm run verify`.
- INV-013: name all required trailers in `AGENTS.md`; add a repo-local `Agent:` check.
- INV-018: add `schemas/` to `files`.
- INV-019: keep the repo name in one place.
- INV-021: make `verify` loop over each story folder.
- INV-022: extend the retired-file check beyond the example story.
- INV-023: move or link script-side schemas.

## Entries as data

The same entries as data. `schemas/canon.schema.json` validates this block. A rule that is not "existing" must carry a `directive`.

```json canon-data
{
  "entries": [
    {
      "id": "INV-001",
      "statement": "No scene or prompt text holds a bare name or pronoun; it uses {{id}} tokens. This includes the art ledger.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 12
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 173
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "partial",
        "mechanism": "G01-prompt-tokens (blocker) at gates/continuity.gates.json:12, run by scripts/verify-continuity.mjs:173"
      },
      "directive": "Add a token and pronoun test to scripts/check-art-ledger.mjs."
    },
    {
      "id": "INV-002",
      "statement": "For every try with a path and sha256, the hash of the file on disk equals the recorded hash.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 27
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 174
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "partial",
        "mechanism": "G02-picture-hash (blocker) at gates/continuity.gates.json:27, run by scripts/verify-continuity.mjs:174"
      },
      "directive": "Record a real ledger at data/art-ledger.json so G02 stops skipping. The recompute is written and wired."
    },
    {
      "id": "INV-003",
      "statement": "The art ledger check runs on each real ledger file, not only on fixtures.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 43
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 175
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "partial",
        "mechanism": "G03-real-ledger-run (warn) at gates/continuity.gates.json:43, run by scripts/verify-continuity.mjs:175"
      },
      "directive": "Call the check with a real ledger path in the gate relator-app runs."
    },
    {
      "id": "INV-004",
      "statement": "Every graded try names a maker and a different judge.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 56
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 179
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "partial",
        "mechanism": "G04-maker-judge (warn) at gates/continuity.gates.json:56, run by scripts/verify-continuity.mjs:179"
      },
      "directive": "Add maker and judge fields to schemas/art-ledger.v1.schema.json and check they differ."
    },
    {
      "id": "INV-005",
      "statement": "A try's prompt is real text; a placeholder does not count.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 71
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 180
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "partial",
        "mechanism": "G05-prompt-placeholder (warn) at gates/continuity.gates.json:71, run by scripts/verify-continuity.mjs:180"
      },
      "directive": "Reject known placeholder text unless the try is marked legacy with a reason."
    },
    {
      "id": "INV-006",
      "statement": "A try has a picture path and a hash together, or neither.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 86
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 181
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G06-path-hash-pair (info) at gates/continuity.gates.json:86, run by scripts/verify-continuity.mjs:181"
      }
    },
    {
      "id": "INV-007",
      "statement": "The banned-word list has one home, the ledger schema, and no prompt holds a word from it.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 101
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 182
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G07-banned-words (info) at gates/continuity.gates.json:101, run by scripts/verify-continuity.mjs:182"
      }
    },
    {
      "id": "INV-008",
      "statement": "A scene or character picture is placed in one spot only; icons may repeat.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 117
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 183
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "partial",
        "mechanism": "G08-one-place (warn) at gates/continuity.gates.json:117, run by scripts/verify-continuity.mjs:183"
      },
      "directive": "Extend the check to story placements."
    },
    {
      "id": "INV-009",
      "statement": "Every scripts/check-*.mjs is called from verify, a hook, or a named exception list.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 132
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 184
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "partial",
        "mechanism": "G09-wired-checks (blocker) at gates/continuity.gates.json:132, run by scripts/verify-continuity.mjs:184"
      },
      "directive": "Wire the remaining check-*.mjs scripts that are on G09's allow list. G09 already fails on an unwired one."
    },
    {
      "id": "INV-010",
      "statement": "Every page under docs/ scores grade 8.0 or below on scripts/reading-grade.mjs.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 146
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 193
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "partial",
        "mechanism": "G10-docs-grade (warn) at gates/continuity.gates.json:146, run by scripts/verify-continuity.mjs:193"
      },
      "directive": "Run the scorer over all docs/**/*.md."
    },
    {
      "id": "INV-011",
      "statement": "main changes only through a merged request on origin; no direct push.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 159
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 214
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "partial",
        "mechanism": "G11-server-pipeline (warn) at gates/continuity.gates.json:159, run by scripts/verify-continuity.mjs:214"
      },
      "directive": "Add a server-side pipeline that runs npm run verify."
    },
    {
      "id": "INV-012",
      "statement": "github receives main only, fast-forward, from the publish script.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 172
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 221
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G12-publish-guard (info) at gates/continuity.gates.json:172, run by scripts/verify-continuity.mjs:221"
      }
    },
    {
      "id": "INV-013",
      "statement": "Every trailer a commit needs is written in AGENTS.md, and a repo script checks them.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 186
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 225
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "partial",
        "mechanism": "G13-trailers-documented (warn) at gates/continuity.gates.json:186, run by scripts/verify-continuity.mjs:225"
      },
      "directive": "Name all required trailers in AGENTS.md and add a repo-local Agent: check."
    },
    {
      "id": "INV-014",
      "statement": "Files under .context/scratch/ are never committed.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 199
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 234
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G14-scratch-guard (info) at gates/continuity.gates.json:199, run by scripts/verify-continuity.mjs:234"
      }
    },
    {
      "id": "INV-015",
      "statement": "No personal data, local path, key or private project name is committed.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 212
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 239
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G15-private-gate (info) at gates/continuity.gates.json:212, run by scripts/verify-continuity.mjs:239"
      }
    },
    {
      "id": "INV-016",
      "statement": "Each script, doc and schema opens with the four header lines.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 225
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 244
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G16-header-gate (info) at gates/continuity.gates.json:225, run by scripts/verify-continuity.mjs:244"
      }
    },
    {
      "id": "INV-017",
      "statement": "package.json has no dependencies key.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 238
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 249
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G17-no-dependencies (info) at gates/continuity.gates.json:238, run by scripts/verify-continuity.mjs:249"
      }
    },
    {
      "id": "INV-018",
      "statement": "Every path a shipped script reads is in the files list in package.json.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 251
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 255
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "partial",
        "mechanism": "G18-files-cover-reads (blocker) at gates/continuity.gates.json:251, run by scripts/verify-continuity.mjs:255"
      },
      "directive": "Extend G18 to walk every read path, not only schemas/ and scripts/."
    },
    {
      "id": "INV-019",
      "statement": "Package name, URLs and schema $id name the repo they live in.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 265
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 265
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G19-package-identity (warn) at gates/continuity.gates.json:265, run by scripts/verify-continuity.mjs:265"
      }
    },
    {
      "id": "INV-020",
      "statement": "relator-app pins one engine version and runs sync-continuity-ssot.mjs in CI.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 279
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 276
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "partial",
        "mechanism": "G20-relator-sync-ci (warn) at gates/continuity.gates.json:279, run by scripts/verify-continuity.mjs:276"
      },
      "directive": "Read relator-app's gate file in a later phase and confirm the CI call."
    },
    {
      "id": "INV-021",
      "statement": "story.mjs check runs on every story in the repo, not only the example.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 299
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 300
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "partial",
        "mechanism": "G21-stories-covered (warn) at gates/continuity.gates.json:299, run by scripts/verify-continuity.mjs:300"
      },
      "directive": "Make verify loop over each story folder."
    },
    {
      "id": "INV-022",
      "statement": "No picture, panel, slot or prompt is deleted or overwritten; a new version gets a new file name.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 313
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 310
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "partial",
        "mechanism": "G22-retired-guard (warn) at gates/continuity.gates.json:313, run by scripts/verify-continuity.mjs:310"
      },
      "directive": "Extend the retired-file check beyond the example story."
    },
    {
      "id": "INV-023",
      "statement": "Schemas live in schemas/; no scripts/*.schema.json copies exist.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 458
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 364
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "partial",
        "mechanism": "G34-schema-home (warn) at gates/continuity.gates.json:458, run by scripts/verify-continuity.mjs:364; no script-side schema copy remains, and the 15 moved copies are recorded in docs/3-reference/SCHEMA-MOVE-MAP.json"
      },
      "directive": "Move or link the 15 script-side schema copies into schemas/, then add the gate that keeps them out."
    },
    {
      "id": "INV-024",
      "statement": "Every prop record names a real owner from the registry and the proof that shows it.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 339
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 316
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G24-props (blocker) at gates/continuity.gates.json:339, run by scripts/verify-continuity.mjs:316"
      },
      "directive": "Run G24 after any prop change; the store writes through the spine."
    },
    {
      "id": "INV-025",
      "statement": "An agent change to canon lands as a proposal until it is approved; a proposal never writes canon.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 351
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 317
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G25-proposals (blocker) at gates/continuity.gates.json:351, run by scripts/verify-continuity.mjs:317"
      },
      "directive": "Write the proposal under proposals/, approve it, then apply it through core/store.mjs."
    },
    {
      "id": "INV-026",
      "statement": "A world entry grows by version; an old version is superseded, never overwritten.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 364
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 318
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G26-world (warn) at gates/continuity.gates.json:364, run by scripts/verify-continuity.mjs:318"
      },
      "directive": "Add the next version as a new file and point supersedes at the one it replaces."
    },
    {
      "id": "INV-027",
      "statement": "Every fact has a story point that sets it, and no two facts repeat one statement.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 376
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 319
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G27-facts (blocker) at gates/continuity.gates.json:376, run by scripts/verify-continuity.mjs:319"
      },
      "directive": "Read a fact set through readFacts with an asOf point."
    },
    {
      "id": "INV-028",
      "statement": "A run proves what it read: one receipt binds the input hashes to the output.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 388
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 320
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G28-receipts (warn) at gates/continuity.gates.json:388, run by scripts/verify-continuity.mjs:320"
      },
      "directive": "Read the newest receipt and compare it to the files on disk."
    },
    {
      "id": "INV-029",
      "statement": "Every change to canon or a record is one hash-chained history line; a hand edit is named, not absorbed.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 400
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 326
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G29-journal (blocker) at gates/continuity.gates.json:400, run by scripts/verify-continuity.mjs:326"
      },
      "directive": "Run node scripts/spine.mjs journal-verify after a change."
    },
    {
      "id": "INV-030",
      "statement": "No legacy script, gate, schema, test or npm command is lost after the spine work.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 412
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 332
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G30-inventory (blocker) at gates/continuity.gates.json:412, run by scripts/verify-continuity.mjs:332"
      },
      "directive": "Run node scripts/check-inventory.mjs against the frozen inventory."
    },
    {
      "id": "INV-031",
      "statement": "A pinned manifest carries every file its engine imports, once, and no file appears twice.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 424
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 338
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G31-pins (warn) at gates/continuity.gates.json:424, run by scripts/verify-continuity.mjs:338"
      },
      "directive": "Run node scripts/check-pin-closure.mjs before a pull."
    },
    {
      "id": "INV-032",
      "statement": "The same input composes to the same hash in every process; a volatile field never changes it.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 436
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 344
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G32-spine-identity (blocker) at gates/continuity.gates.json:436, run by scripts/verify-continuity.mjs:344"
      },
      "directive": "Compose twice and compare the hashes."
    },
    {
      "id": "INV-033",
      "statement": "A known miss may stand only at a counted size and only until a dated day.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 446
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 354
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G33-gaps (warn) at gates/continuity.gates.json:446, run by scripts/verify-continuity.mjs:354"
      },
      "directive": "Lower the count when the real miss count falls; delete the entry at zero."
    },
    {
      "id": "INV-034",
      "statement": "Each schema has one home and one $id; a stray copy is counted in the dated gap ledger.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 458
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 364
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G34-schema-home (warn) at gates/continuity.gates.json:458, run by scripts/verify-continuity.mjs:364"
      },
      "directive": "Move a stray schema with a dated migration note, then lower the gap count."
    },
    {
      "id": "INV-035",
      "statement": "Every check file fires in verify or is retired in writing with a reason, owner and date.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 468
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 379
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G35-silent-checks (blocker) at gates/continuity.gates.json:468, run by scripts/verify-continuity.mjs:379"
      },
      "directive": "Wire the check into verify, or retire it in the gate ledger."
    },
    {
      "id": "INV-036",
      "statement": "A character acts only on a fact it has learned by that story point; a fact learned later is refused.",
      "evidence": [
        {
          "file": "gates/continuity.gates.json",
          "line": 327
        },
        {
          "file": "scripts/verify-continuity.mjs",
          "line": 315
        }
      ],
      "owning_repo": "continuity-bible",
      "enforcement": {
        "status": "existing",
        "coverage": "full",
        "mechanism": "G23-knowledge (blocker) at gates/continuity.gates.json:327, run by scripts/verify-continuity.mjs:315"
      },
      "directive": "Read a character's knowledge through readKnowledge with an asOf point."
    }
  ]
}
```

## Deferred

These fail the quality test (testable, cited, owned), so they are not rules yet.

| Item | Reason |
| :--- | :--- |
| relator-app gate list (`continuity.gates.json`) | Absent at the allowlisted path (OW:28). Cannot test what was not read. |
| A second banned-word list in relator-app `lint-prompt-style.mjs` | File not found (PM:20). INV-007 covers the bible home. |
| `verify-art-provenance.mjs` as a second hash checker | File not found (PM:15, OW:37). INV-002 states the rule. |
| Whether relator-app runs the sync check | Unverified (PM:33). INV-020 states the rule. |
