---
title: On-model check
doc_id: concept-on-model-check
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/concepts/ON-MODEL-CHECK.md
status: active
last_reviewed: 2026-11-01
canonical: true
---

# On-model check

*Also called:* on-model, off-model, automated visual QA, acceptance testing for images, reference-based identity verification, question-based faithfulness (TIFA, DSG)

**What it is:** A check on a new picture. It shows each character the way their card says. It tests one fact at a time. It runs before the picture is used.

**Why it matters:** A picture model drifts. A face can change. A body can change. A borrowed boot can change. The next picture then copies the error. A person's eye catches it late, if at all.

**The rule here:** Every new picture passes this check. It runs before the picture is used. A separate tool or model runs it. That tool did not make the picture. Measuring tools do what they can measure: faces, counts and colour. For the rest, a vision judge answers yes or no questions. Those questions come from the card.

**How to use it:** Take each line of the character's card. Turn it into a yes or no question. Ask the questions in order. First ask, "is this character here?" Then ask about their face, body and outfit. A wrong answer fails the picture. So does an unsure one.

**Next step:** Read the [on-model check layers](../../3-reference/ON-MODEL-CHECK-LAYERS.md). Then pick the layers your project needs.

## How it connects

It reads the [character card](CHARACTER-CARD.md) and checks faces with a [face fingerprint](FACE-FINGERPRINT.md). A [second checker](SECOND-CHECKER.md) runs it. It is a [gate](GATE.md) for pictures. Its cut-offs come from a [golden set](GOLDEN-SET.md). A failed picture gets a [fresh render, not a patch](FRESH-RENDER-NOT-A-PATCH.md).

**Source:** Hu and others, [TIFA: accurate and interpretable text-to-image faithfulness evaluation with question answering](https://openaccess.thecvf.com/content/ICCV2023/html/Hu_TIFA_Accurate_and_Interpretable_Text-to-Image_Faithfulness_Evaluation_with_Question_Answering_ICCV_2023_paper.html) (ICCV 2023), and Cho and others, [Davidsonian Scene Graph](https://arxiv.org/abs/2310.18235) (ICLR 2024). They turn each requirement into a yes or no question. A child question is asked only when its parent passes. "On-model" is the animation word for a drawing that matches the model sheet. UNVERIFIED: no research card holds these two papers yet.

All terms: [concept index](../../3-reference/CONCEPT-INDEX.md).

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "DefinedTerm",
  "name": "On-model check",
  "alternateName": [
    "on-model",
    "off-model",
    "automated visual QA",
    "acceptance testing for images",
    "reference-based identity verification",
    "question-based faithfulness (TIFA, DSG)"
  ],
  "description": "A check that a new picture shows each character the way their card says, fact by fact, before the picture is used.",
  "inDefinedTermSet": {
    "@type": "DefinedTermSet",
    "name": "Continuity bible concepts"
  }
}
</script>