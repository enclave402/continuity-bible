---
title: Fresh render, not a patch
doc_id: concept-fresh-render-not-a-patch
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/concepts/FRESH-RENDER-NOT-A-PATCH.md
status: active
last_reviewed: 2026-10-30
canonical: true
---

# Fresh render, not a patch

*Also called:* destructive editing, clean render, inpainting, re-render from the master, non-destructive editing

**What it is:** A rule for when to make a new picture from the character's card and when one native edit is allowed.

**Why it matters:** Each edit of an edit drifts further from the card. Local patching leaves seams. Starting from the card keeps faces and clothes true.

**The rule here:** Pick the path by what you are changing:

- **New shot, angle, pose, or scene:** make a fresh render.
- **Small room, background, or window fix (surgical environment or regional correction):** one native image edit of the approved master is allowed. Never edit an edit ([how to restage](../../2-how-to/HOW-TO-RESTAGE-AN-APPROVED-PANEL.md)).
- **Character face, body, hair, clothes, or identity change:** make a fresh render from the [character card](CHARACTER-CARD.md).
- **Never** use local cut-and-paste, collage assembly, raster patching, fake see-through tricks, or overwrite an approved picture.
- **Always** save each result as a new version, check it for seams and drift, and log it in the [made-by record](MADE-BY-RECORD.md).

**How to use it:** Check the five rules above before you run a tool. Go back to the [character card](CHARACTER-CARD.md) and the brief for any new shot or character change. Use one native edit only for a small scene fix on an approved master. Record every new file in the [made-by record](MADE-BY-RECORD.md).

**Next step:** Check your next picture request against the five rules above before you render.

## How it connects

A popular editing model has a paper behind it. The paper measures a character drifting a little more with each edit in a row. It shows clear flaws after six edits. Go back to the card each time, and each picture stays one step from the truth.

**Source:** *FLUX.1 Kontext* ([arXiv 2506.15742](https://arxiv.org/abs/2506.15742), 2025) has finding `accp-15` in [research findings](../../../research/FINDINGS.jsonl). Its status is checked. The finding holds the paper's own measures of drift over edits in a row. It also holds the paper's note that many edits in a row add visible flaws.

All terms: [concept index](../../3-reference/CONCEPT-INDEX.md).

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "DefinedTerm",
  "name": "Fresh render, not a patch",
  "alternateName": [
    "destructive editing",
    "clean render",
    "inpainting",
    "re-render from the master",
    "non-destructive editing"
  ],
  "description": "When a picture is wrong, you make a new one from the character's card. You do not paint over part of the old one.",
  "inDefinedTermSet": {
    "@type": "DefinedTermSet",
    "name": "Continuity bible concepts"
  }
}
</script>
