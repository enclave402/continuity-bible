---
title: How to ingest an analog repo
doc_id: how-to-ingest-analog-repo
triadic_leg: diataxis
diataxis_mode: solve
canonical_path: docs/2-how-to/HOW-TO-INGEST-AN-ANALOG-REPO.md
status: active
last_reviewed: 2026-12-04
canonical: true
what: The steps to read an analog repo, take its best ideas, and drop the clone.
why: Without clear bounds, reading other repos brings bloat, new packages, and lost notes.
how: Run the six steps in order, file one card in research, and run verify.
next: Read ADR-016, then pick at most three repos for one gap.
---

# How to ingest an analog repo

Outcome: you inspect an open-source tool, extract its best ideas and bug fixes into `research/`, and leave zero extra code or packages behind. Why it is built this way: [ADR-016](../4-explanation/decisions/ADR-016-analog-repo-teardown-and-amnesiac-ux.md).

## 0. Name one gap and cap the list

Pick **one** product gap before you clone anything (for example: time-sliced state, visual casting, or layperson review). Cap your list at **three analog repos** for that gap. If a fourth repo looks tempting, finish and close the first three first.

## 1. Clone only into scratch

Put the clone in `.context/scratch/analogs/<name>`. Never clone into the repo tree. Never copy third-party code or install third-party packages. This repo uses Node's own library only.

```bash
mkdir -p .context/scratch/analogs
git clone --depth 1 <repo-url> .context/scratch/analogs/<name>
```

## 2. Run the three-part teardown

Spend at most one page on each repo. Answer only these three questions:

1. **Data and state:** How does it track truth over time or link assets to scenes?
2. **Layperson UX:** What one or two screens make sense in ten seconds with no training?
3. **Issues and failure modes:** What are its top five to ten bug reports or user complaints, and what [gate](../4-explanation/concepts/GATE.md) or rule prevents each one here?

Write the answers in plain words first. Put trade terms after them in an *Also called* line. Keep the text at or below [reading grade](../4-explanation/concepts/READING-GRADE.md) 8.

## 3. Card it and file findings

Save the one-page teardown in `research/` using [How to ingest research](HOW-TO-INGEST-RESEARCH.md):

```bash
node scripts/research/card.mjs <teardown.md> --id <repo>-teardown \
  --kind owner-research --subjects workflow-architecture,process-quality \
  --origin "<repo-url>" --status reviewed
node scripts/research/verify.mjs --key <repo>-repo --url <repo-url>
```

Add each proven rule or bug guardrail as one row in `research/FINDINGS.jsonl` (`situation → finding → best move → avoid → source`). Rebuild the index with `node scripts/research/index.mjs`.

## 4. Check against the Amnesiac Protocol

Before any borrowed idea enters a doc, script, or screen, check four things:

- **Self-explaining:** Every file, screen, and empty state acts as a [self-explaining part](../4-explanation/concepts/SELF-EXPLAINING-PART.md). It states *What this is*, *Why it exists*, *How to use it*, and *One next step*.
- **Fixable errors:** Every error says what failed, why it failed, and the one fix.
- **One home:** Every fact lives in [one home for each fact](../4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md). Never duplicate rules across prompts or views.
- **Zero-package UI:** New user screens build as plain HTML and Node scripts, like the [story audit](../4-explanation/concepts/STORY-AUDIT.md) console.
- **Review loop ceiling:** Cap AI review loops at 1 to 2 rounds in CI and 3 to 5 rounds in live review. Stop once `npm run verify` passes, or stop and report if the same failure repeats twice.

## 5. Delete the clone and verify

Delete `.context/scratch/analogs/<name>` as soon as your card is filed. Then run the full check:

```bash
rm -rf .context/scratch/analogs/<name>
npm run verify
```

Do not leave cloned repos on disk between sessions.
