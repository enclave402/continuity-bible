# Continuity Bible — upgrade pack

**Built:** 2026-12-10 (EST)
**Target repo:** `/Users/returntoinnocense/continuity-bible` — the only repo that gets changed.
**Sources, read on 2026-12-10:** `/Users/returntoinnocense/novel-studio`, `/Users/returntoinnocense/Desktop/wolfden`, `/Users/returntoinnocense/narrated-storybook-maker`.

This folder used to hold several plans and two prompts. It now holds **one plan** and **one prompt**.

---

## Read in this order

| # | File | What it is | Use it when |
|---|---|---|---|
| 1 | `BUILD-PLAN.md` | **The only plan.** Twelve steps in order. Each step names the files to create, the exact record shapes, the acceptance command and its expected output, and the commit message. | Always. This is what an implementing model follows line by line. |
| 2 | `PROMPT.md` | The single prompt to paste into AI Studio or hand to an agent, plus the upload list for a model with no repository access. | You are starting the build somewhere else. |
| 3 | `REFERENCE.md` | Why the steps exist: the four repos as measured, the copy/adapt/skip ledger, the route map, the house conventions, the record shapes, the limits. | You need to justify or check a step. Not a second plan. |
| 4 | `REVIEW.md` | An adversarial audit of the documents: what held, what drifted, and the before/after of every fix. | You want to know how far to trust this pack. |
| 5 | `EVIDENCE-LEDGER.md` | 52 claims, the command that tested each, the result. | You want to check the reviewer rather than the plan. |

## What is in the folder

```
BUILD-PLAN.md            the only plan
PROMPT.md                the only prompt
REFERENCE.md             reasoning and measurements
REVIEW.md                audit of the documents
EVIDENCE-LEDGER.md       claim-by-claim receipts
README.md                this file
reference-implementation/   520-line working seed (core/, scripts/, test/) — runs
repo-snapshot/          copies of the records as they stand today
evidence/               raw logs, metrics and the synthesis behind REFERENCE.md
archive/                superseded drafts, kept for provenance. Do not follow them.
```

`archive/` holds the earlier variants: a three-pillar playbook, an architecture note with its own step list, a one-paste prompt bundle, and the previous upload bundle. They are kept so nothing is lost, and are marked here as superseded so nobody builds from them by mistake.

## Status

**Verified on 2026-12-10:**

- `npm run verify` in the target repo: exit 0, `0 blocker, 0 warn, 0 info`.
- Canon citations: commit `b70c707` re-pointed all 45 at the gate that enforces each rule. No dangling receipts remain.
- `reference-implementation/`: 520 lines, 7/7 tests, ran clean when written.

**Not done:**

1. The twelve steps have never been run. That is the whole point of `BUILD-PLAN.md` — it is a plan, not a result.
2. Three reference rows about the target repo were not re-tested beyond the plate/registry token check, which held.
3. The image-generation path is unproven: no API key exists on this machine.

## The one-paragraph version

Continuity Bible already has half a spine: `scripts/lib.mjs` handles characters, 15 gates run, 22 gate IDs report, and nothing reads the canon. Generalise that spine to every record type, put a disposable index and a deterministic composer over it, move all 15 gates onto it without breaking the 29 scripts that import it, add five record types with gates G23–G27, make proposals the only write, and put a ten-route interface and a receipt panel on top. Take the record logic from Novel Studio, the file-truth-plus-index pattern and the `asOf` cursor from Wolf Den, and the interface loop from the storybook. Keep every gate fail-closed.