---
title: Backslide
doc_id: concept-backslide
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/concepts/BACKSLIDE.md
status: active
last_reviewed: 2026-10-30
canonical: true
---

# Backslide

*Also called:* regression, regression bug, regression test

**What it is:** A thing that used to work. It broke again after a change.

**Why it matters:** A new fix can undo an old fix. If no one tests the old cases, the same mistake comes back.

**The rule here:** When you fix a mistake, add a test. The test must catch that mistake. The test stays. So the mistake cannot come back unseen.

**How to use it:** After each fix, add one test. It must fail on the old mistake. It must pass on the fix.

**Next step:** Find the last mistake you fixed. Check that a test covers it.

## How it connects

Tests for backslides run in a [quality gate](GATE.md). If the same kind of mistake keeps coming back, look for its [root cause](ROOT-CAUSE-AND-LASTING-FIX.md).

**Source:** Leung and White wrote [A study of integration testing and software regression at the integration level](https://doi.org/10.1109/ICSM.1990.131377) (IEEE, 1990). We read its abstract. Finding `cps-08` sits in the [concept page sources card](../../../research/corpus/concept-page-sources.md). Its status is checked.

All terms: [concept index](../../3-reference/CONCEPT-INDEX.md).

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "DefinedTerm",
  "name": "Backslide",
  "alternateName": [
    "regression",
    "regression bug",
    "regression test"
  ],
  "description": "Something that used to work and is broken again after a change.",
  "inDefinedTermSet": {
    "@type": "DefinedTermSet",
    "name": "Continuity bible concepts"
  }
}
</script>
