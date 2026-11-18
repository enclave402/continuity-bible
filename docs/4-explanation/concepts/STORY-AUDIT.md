---
title: "Story audit"
doc_id: concept-story-audit
triadic_leg: diataxis
diataxis_mode: explanation
canonical_path: docs/4-explanation/concepts/STORY-AUDIT.md
status: active
last_reviewed: 2026-11-17
canonical: true
what: A fast check of story art against continuity rules.
why: Chat feedback misses slips, but checkbox receipts give agents clear fixes.
how: Run an audit on your story, export the receipt, and apply the fixes.
next: Read the guide to run your first story audit.
---

# Story audit

*Also called:* story review, spread audit, continuity review, panel audit

**What it is:** A fast check of story art against prose and rules. You look at art on one side. You see text and check boxes on the other side.
**Why it matters:** Chat feedback misses slips, but check boxes give agents clear bug lists. The maker and judge stay separate.
**The rule here:** Check each spread in a dual-view tool. Tag defects in eight standard bins. Save a JSON receipt so an agent can fix the story.
**How to use it:** Build the console, inspect each spread, tag bugs, and export the fix receipt.
**Next step:** Read [How to audit a story](../../2-how-to/HOW-TO-RUN-A-STORY-AUDIT.md) to run your first review pass.

---

## Why checkbox receipts beat chat talk

Do not ask an image model in free chat to tell you what is wrong with a page. The model misses small slips like a wrong shirt color, face drift, or bad hands.

A quick check with a list catches slips in seconds. You tap one key to tag a flaw. The tool saves a receipt that any AI agent can read to fix the prompt.

---

## The eight universal defect bins

Every story slip falls into one of eight bins:
- `prohibitive_text`: Bad or warped text in art.
- `missing_art`: Missing picture file or blank panel.
- `continuity_break`: Sudden light jump, missing prop, or logic flaw.
- `wardrobe_mismatch`: Wrong outfit or missing items like glasses.
- `character_drift`: Face or hair change away from the [character card](CHARACTER-CARD.md).
- `legacy_naming`: Raw tokens or old names in text.
- `pacing_drag`: Slow beat or sluggish story flow.
- `other`: Visual artifact, style glitch, or bad angle.

---

## The dual-view setup

The review console gives you two views:
- **Split View:** Large image on the left. Text, character tags, and defect check boxes on the right.
- **Gallery Grid View:** Thumbnail cards for all pages with clean or flagged tags.

---

## Proof and standard

A story audit is a visual [gate](GATE.md). It uses the [amnesiac protocol](SELF-EXPLAINING-PART.md) so anyone can pick it up.

**Source:** [Acceptance testing](https://en.wikipedia.org/wiki/Acceptance_testing) in code. Check against rules, not taste. It tests that code meets the user goal.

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
  "termCode": "concept-story-audit",
  "description": "A rapid dual-view visual review workflow combining human qualitative inspection with checkbox defect tagging and JSON receipt export for autonomous agent remediation.",
  "inDefinedTermSet": "https://github.com/enclave402/continuity-bible"
}
</script>

---

Find more words in the [concept index](../../3-reference/CONCEPT-INDEX.md). It lists all terms.
