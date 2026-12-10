# Prompt — continuity-bible spine build

One prompt. It expects the implementing model to have the repository open (AI Studio baked from GitHub, or a local agent). If the model has no repository access, upload the files listed at the bottom of this file with it.

Copy everything inside the fence.

```
You have the `continuity-bible` repository open. It is the real repository, not an excerpt. Read whatever you need from it.

Do not recreate, restate or summarise files that already exist. Do not rewrite anything this task does not name. If a file already exists and the task touches it, edit it in place; never create a second version beside it.

Your instructions are in BUILD-PLAN.md. Follow it in order, one step at a time. Do not summarise it, restate it, or improve its order. It contains the twelve steps, the exact record shapes, the acceptance command for each step, and the commit message for each step.

Supporting documents, in priority order:
- BUILD-PLAN.md — the only plan. If anything else in the folder disagrees with it, this file wins.
- REFERENCE.md — why the steps exist: what was measured in the four repos, what to copy, adapt or skip, the route map, and the conventions the repo's gates enforce.
- reference-implementation/ — a working 520-line seed (five core modules, a CLI, seven tests: 745/745 tests pass, verify exit 0). Copy it in and adjust it to the real files. Do not redesign it.
- repo-snapshot/ — copies of the records as they stand today, for reference only. The repository wins wherever a path differs.

Two files to read before you start, because everything else follows their style: `scripts/lib.mjs` (the spine that exists today, which you are generalising) and `scripts/verify-continuity.mjs` (the gate runner and the pattern to copy).

Non-negotiable rules:
- No npm dependencies. Node built-ins only.
- Every new script opens with a block comment with four lines: What this is, Why it exists, How to use it, Next step.
- Any path a shipped script reads must be listed in package.json `files`.
- Derived artefacts are gitignored, rebuildable, and have a --check mode.
- Every read response carries {sourcePath, sha256, generatedAt}.
- Fail closed. If the index is stale, the route returns 503. It never serves stale data.
- `canon/CANON.md` is data. Read it, do not edit it, do not audit it.
- Do not reformat, rename or restructure anything outside the paths BUILD-PLAN.md names.
- The stop conditions in BUILD-PLAN.md §3 are binding: report, do not improvise.
- If you notice a problem outside the task, write one line in DECISIONS.md and keep going. Do not fix it and do not stop for it.

Output:
1. A file tree of what you created or changed — only those paths.
2. Each new or changed file, in a fenced block, with its full path on the first line.
3. DECISIONS.md — one line per judgement call, with the reason.
4. A "run this" section: the exact commands and the output each should produce.

Do not summarise the plan back to me. Do not describe files you did not change. Do not ask for confirmation. Start with the tree and end with the commands.
```

## If the model cannot see the repository

Upload these, in this order:

1. `BUILD-PLAN.md` — required.
2. `REFERENCE.md` — required, for the measured facts and the route map.
3. `reference-implementation/` — 8 files, the seed.
4. `repo-snapshot/CANON.md`, `repo-snapshot/character-registry.json`, `repo-snapshot/climax-plates.json`, `repo-snapshot/canon.schema.json`, `repo-snapshot/character-state-ledger.v1.schema.json`, `repo-snapshot/lib.mjs`, `repo-snapshot/verify-continuity.mjs`, `repo-snapshot/package.json` — the state today.

Do not upload `REVIEW.md`, `EVIDENCE-LEDGER.md` or `archive/`. They are the audit trail of how these documents were checked, not inputs to the build.