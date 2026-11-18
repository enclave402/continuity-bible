---
title: Approval steps
doc_id: concept-approval-steps
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/concepts/APPROVAL-STEPS.md
status: active
last_reviewed: 2026-10-30
canonical: true
---

# Approval steps

*Also called:* asset lifecycle, approval workflow, review status, draft, approved, rejected

**What it is:** The steps a picture moves through. They are draft, approved and rejected. Each step has a rule. Meet the rule to move on.

**Why it matters:** With no clear steps, a draft can reach the live page. A rejected picture can come back.

**The rule here:** A picture moves on only when a check passes. The checker is not the maker. We keep a rejected picture and its reason. We do not delete it.

**How to use it:** Give each picture a status field. Write down what moves it to the next status.

**Next step:** Pick one picture. Write down its status and why.

## How it connects

Each step should be guarded by a [quality gate](GATE.md). A [second checker](SECOND-CHECKER.md) should do the check. The maker should not.

**Source:** *Producing Animation* (Winder and Dowlatabadi, 2019) has finding `eadp-11` in [research findings](../../../research/FINDINGS.jsonl). Its status is checked. The lifecycle states (creation, approval, live, archived) come from [Wikipedia's DAM article](https://en.wikipedia.org/wiki/Digital_asset_management). Finding `cps-17` is in the [concept page sources card](../../../research/corpus/concept-page-sources.md). Its status is checked.

All terms: [concept index](../../3-reference/CONCEPT-INDEX.md).

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "DefinedTerm",
  "name": "Approval steps",
  "alternateName": [
    "asset lifecycle",
    "approval workflow",
    "review status",
    "draft, approved, rejected"
  ],
  "description": "The stages a picture moves through, such as draft, approved and rejected, and what has to be true to move to the next one.",
  "inDefinedTermSet": {
    "@type": "DefinedTermSet",
    "name": "Continuity bible concepts"
  }
}
</script>
