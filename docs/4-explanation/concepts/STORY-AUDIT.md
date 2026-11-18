---
title: Story audit
doc_id: concept-story-audit
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/concepts/STORY-AUDIT.md
status: active
last_reviewed: 2026-11-17
canonical: true
what: A fast check of story art against continuity rules.
why: Chat feedback misses slips, but checkbox receipts give agents clear fixes.
how: Run an audit on your story, export the receipt, and apply the fixes.
next: Open docs/2-how-to/HOW-TO-RUN-A-STORY-AUDIT.md to run an audit.
---

# Story audit

*Also called:* story review, spread audit, continuity review, panel audit

**What it is:** A fast check of story art against continuity rules.

**Why it matters:** Chat feedback misses slips, but checkbox receipts give agents clear fixes.

**The rule here:** Review every spread in a dual-view console, flag defects with standard checkboxes, and export a JSON receipt.

**How to use it:** Build the console, inspect each spread, tag defects, and export the receipt.

**Next step:** Open [How to run a story audit](../../2-how-to/HOW-TO-RUN-A-STORY-AUDIT.md) to audit your story.

## Why checkbox reviews beat free chat feedback

When reviewing picture book spreads or graphic novels, asking a model in free chat to "look over the story and tell me what looks wrong" fails. Large models give vague praise, overlook subtle costume slips, or hallucinate continuity details.

A human reviewer or specialized vision judge with a standardized checklist catches slips in seconds:
1. **Consistency across passes:** Every spread gets checked against the same eight categories.
2. **Deterministic records:** Instead of transient chat messages, the audit creates a machine-readable JSON receipt.
3. **Actionable fixes:** Autonomous coding agents or chatbots receive exact spread numbers, character tokens, and defect tags rather than muddy opinions.

## The eight universal defect categories

Every narrative defect falls into one of eight categories:
- `prohibitive_text`: Garbled text, gibberish lettering, stray watermarks, or unreadable signs.
- `missing_art`: Placeholder panels, unrendered assets, or missing image files.
- `continuity_break`: Background mismatch, day-to-night lighting jump, missing prop, or physical logic failure.
- `wardrobe_mismatch`: Wrong garments, missing coat or shoes, or clothing color drift.
- `character_drift`: Face drift, wrong bone structure, altered eye shape, skin phenotype shift, or hair style change.
- `legacy_naming`: Unresolved tokens, outdated character aliases, or retired name forms in scene text.
- `pacing_drag`: Redundant beats, stagnant framing, or scenes stalling narrative momentum.
- `other`: Visual glitches, lighting flaws, perspective warping, or style artifacts.

## Dual-view UX contract

The Story Audit Console provides two views:
- **Split View:** A 1:1 image canvas on the left with scene prose, character chips, and defect checkboxes on the right.
- **Gallery Grid View:** A contact sheet showing all spread thumbnails with clean and flagged badges for high-level scanning.

## How it connects

A story audit acts as a visual [quality gate](GATE.md). It enforces [separation of duties](SECOND-CHECKER.md): the tool or prompt that drew the panel does not grade its own work. It keeps [one home for each fact](ONE-HOME-FOR-EACH-FACT.md) by tying affected characters to the [character card](CHARACTER-CARD.md). Fixing an image produces a [fresh render](FRESH-RENDER-NOT-A-PATCH.md) rather than an inpainting patch.

**Source:** [Acceptance testing](https://en.wikipedia.org/wiki/Acceptance_testing), verifying that a deliverable meets its quality criteria. Finding `accp-20` in [findings](../../../research/FINDINGS.jsonl), status unchecked.

All terms: [concept index](../../3-reference/CONCEPT-INDEX.md).

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "DefinedTerm",
  "name": "Story audit",
  "alternateName": [
    "story review",
    "spread audit",
    "continuity review",
    "panel audit"
  ],
  "description": "A fast check of story art against continuity rules.",
  "inDefinedTermSet": {
    "@type": "DefinedTermSet",
    "name": "Continuity bible concepts"
  }
}
</script>
