---
title: ADR-001 Public repository norms
doc_id: adr-001-public-repository-norms
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/decisions/ADR-001-public-repository-norms.md
status: active
last_reviewed: 2026-10-17
canonical: true
what: This record says the repo will use the owner's machine-wide norms as files it can publish.
why: The private norms point at private paths, so a public repo could not use them as they were.
how: Read the numbered decision list to see which file or script carries each norm.
next: Read docs/4-explanation/decisions/ADR-002-research-process-in-repo.md for the next decision.
---

# ADR-001: this repository adopts machine-wide operating norms in a form that is safe to publish

**Status:** accepted, 2026-10-17.
**Deciders:** the repository owner set the rule: "a public [SSOT](../concepts/ONE-HOME-FOR-EACH-FACT.md) process, never hardcoding, adaptive flows for all systems and users, leveraged on our own end to resolve our own issues". The agent that built it chose the shape.

## Context

The owner runs private projects. Those projects follow written norms for the whole machine. The norms cover several things. Docs sort by reader intent, in three legs. A worklog appends, and a state file is rewritten. Agent scratch is short-lived and sits under `.context/`. Repo context splits into WHAT, HOW and NOW files. Each task gets one branch. Humans do the merge. Gates run on the local machine. They do not run on hosted runners. Research becomes graded findings on a local embedding model. Those norms live in a private folder. They name private paths, people, machines and products.

This repository is public. It promotes the registry those private projects use. It needed the same discipline. It could not carry a private reference. Each mechanism also had to work on a stranger's laptop. Any agent and any model had to work there too.

## Decision

1. Adopt each norm as a repository-native file or script. Never as a pointer to a private path. The routing files are `AGENTS.md`, `CLAUDE.md` and `.context/_index.md`. The WHAT file is `PRODUCT.md`. The trail and helm are `worklog/`, with `scripts/worklog-append.mjs`, `worklog-index.mjs` and `check-worklog.mjs`. Placement lives in `docs/`, with `docs/CONTRIBUTING.md` and `scripts/check-docs.mjs`. Scratch lives in `.context/`, with `scripts/cleanup_scratch.sh`. Gates live in `scripts/git-hooks/`, with `install-git-hooks.sh`. The changelog is `cliff.toml`. The rest is `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `.editorconfig` and `.gitattributes`.
2. Add one norm the private repositories do not need. That is a publication gate, `scripts/check-private.mjs`. It reads a committed pattern list and a gitignored personal terms file. It runs on every commit and on every research card.
3. Make every default a configuration value with an environment override. Make every vocabulary the project's own. No path outside the repository, no machine, no person.
4. Keep the product core vendor-free: files, git and gates. Harness hooks are optional accelerators.
5. Do not add hosted continuous integration. The gate is `npm run verify`, run by hooks on the contributor's machine. A pull request states that it ran.

## Consequences

- A clone needs `bash scripts/install-git-hooks.sh` once. After that the gates run on their own.
- The worklog tooling is self-contained, so it is not byte-identical to the private machine's. The schema and invariants are the same: append-only, generated timestamps with offsets, appender-only writes, HEAD lag at most one, union merge. The implementation is local to this repository.
- The private projects can point at this repository for the mechanism and keep their data private. What this repository documents about the issue classes it answers is generic by construction (see ADR-003).
- Anything that cannot be published is, by this decision, out of scope for this repository. It is not hidden inside it.