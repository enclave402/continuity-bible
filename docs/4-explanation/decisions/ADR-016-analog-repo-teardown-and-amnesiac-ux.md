---
title: ADR-016 Analog repo teardown and amnesiac UX
doc_id: adr-016-analog-repo-teardown-and-amnesiac-ux
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/decisions/ADR-016-analog-repo-teardown-and-amnesiac-ux.md
status: active
last_reviewed: 2026-12-04
canonical: true
what: Why we study analog repos in small steps and turn their best ideas into clear screens.
why: Rules kept only in chat get lost; writing them down stops bloat and drift.
how: Keep the limits below, and use HOW-TO-INGEST-AN-ANALOG-REPO.md for each repo.
next: Read HOW-TO-INGEST-AN-ANALOG-REPO.md before you clone any repo.
---

# ADR-016: Analog repo teardown and amnesiac UX

## Context

Book tools like Scrivener do not fit this repo. They have no schema. They do not track state over time. They have no shot casting, and no [gate](../concepts/GATE.md) checks. Open-source tools in three areas solve parts of this job:

- **Canon over time:** tracking what is true as of a set chapter or scene.
- **World schemas:** catching clashes across people, props, and places.
- **Shot casting and review:** linking people and props to each shot and showing art status.

When we pull those repos to learn from them, two risks show up right away:

1. **Scope creep:** trying to copy every tool turns a clean flow into bloat.
2. **Lost rules:** rules agreed in a chat thread fade in the next run.

## Decision

We use **clean-room pattern mining** (*also called* reference mining and issue-driven design) with five hard limits:

1. **Three-repo cap:** Read at most three analog repos for any one gap.
2. **Scratch-only clones:** Clone only into `.context/scratch/analogs/<name>`. Delete the clone when the notes are done. Never copy third-party code or add packages.
3. **One-page notes:** Write down only *Data and state*, *Layperson UX*, and *Top bugs* (the five to ten top bugs and the rule that stops each). File the card and notes in `research/`.
4. **[Amnesiac](../concepts/SELF-EXPLAINING-PART.md) UX:** Every screen, card, and error acts as a self-explaining part. It tells a new user *What this is*, *Why it exists*, *How to use it*, and *One next step*. Errors say what failed, why, and the one fix.
5. **Plain words and zero packages:** Keep docs at or below [reading grade](../concepts/READING-GRADE.md) 8. Build new screens as plain HTML and Node scripts, like [story audit](../concepts/STORY-AUDIT.md).

## Consequences

- **Good:** Every repo check leaves clear, searchable notes in `research/` instead of chat text or leftover clones.
- **Good:** Reading bug lists stops known traps before we write code.
- **Trade-off:** We cannot drop in UI kits or plugins; we rebuild each good idea in plain Node and HTML.

## Related

- [How to ingest an analog repo](../../2-how-to/HOW-TO-INGEST-AN-ANALOG-REPO.md)
- [How to ingest research](../../2-how-to/HOW-TO-INGEST-RESEARCH.md)
