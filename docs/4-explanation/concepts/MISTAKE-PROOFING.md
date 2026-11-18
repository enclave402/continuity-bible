---
title: Mistake-proofing
doc_id: concept-mistake-proofing
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/concepts/MISTAKE-PROOFING.md
status: active
last_reviewed: 2026-10-30
canonical: true
---

# Mistake-proofing

*Also called:* poka-yoke, error-proofing, forcing function

**What it is:** You build a step. The wrong thing is then hard to do. Sometimes it is impossible. We do that instead of asking people to be careful.

**Why it matters:** People make mistakes. Tools make mistakes too. A design that blocks the mistake does not need a warning.

**The rule here:** A mistake repeats. So change the tool or the format. Then the mistake cannot happen. After that, add a check.

**How to use it:** Ask this: what would make the mistake impossible? A token instead of a typed name is one answer.

**Next step:** Pick one repeated mistake. Write down one way to make it impossible.

## How it connects

Mistake-proofing is the best kind of [lasting fix](ROOT-CAUSE-AND-LASTING-FIX.md). It blocks the mistake. Where it cannot block the mistake, a [quality gate](GATE.md) catches it.

**Source:** [Poka-yoke](https://en.wikipedia.org/wiki/Poka-yoke) has finding `cps-11` in the [concept page sources card](../../../research/corpus/concept-page-sources.md). Its status is checked. The page is from Wikipedia, which we keep here. Shingo's book is not free to read. The ASQ and Grout pages refused automated reading.

All terms: [concept index](../../3-reference/CONCEPT-INDEX.md).

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "DefinedTerm",
  "name": "Mistake-proofing",
  "alternateName": [
    "poka-yoke",
    "error-proofing",
    "forcing function"
  ],
  "description": "Designing a step so the wrong thing is hard or impossible to do, instead of asking people to be careful.",
  "inDefinedTermSet": {
    "@type": "DefinedTermSet",
    "name": "Continuity bible concepts"
  }
}
</script>
