---
title: Face fingerprint
doc_id: concept-face-fingerprint
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/concepts/FACE-FINGERPRINT.md
status: active
last_reviewed: 2026-11-27
canonical: true
---

# Face fingerprint

*Also called:* 512-dimensional ArcFace embedding, Buffalo_L pack, cosine similarity, centroid anchor, ONNX model directory, face embedding

**What it is:** A list of 512 numbers that a face model reads from a character's face picture. Together, those numbers act like a face print for that person.

**Why it matters:** A text prompt and one anchor picture go in to draw a scene. Still, an image tool can drift and draw a look-alike. A human eye misses small shifts over 90 scenes. The 512 numbers catch face drift before the picture ships.

**The rule here:** Keep the `buffalo_l` model pack once in one folder (`IMAGE_CHECK_MODEL_DIR`). Pull the 512 numbers for each [character card](CHARACTER-CARD.md) from its [golden set](GOLDEN-SET.md) and pin one anchor picture on the card (`anchor.image`). Never paste 512 raw numbers into a text prompt; send the anchor picture and written face rules in, and check the output picture with the cached 512 numbers.

**How to use it:** Store `det_10g.onnx` and `w600k_r50.onnx` in one shared folder. Run `scripts/anchor.mjs` to pick the center anchor picture and save its file hash. When a new scene renders, run the [on-model check](ON-MODEL-CHECK.md) so the face model scores cosine match against the card's saved numbers.

**Next step:** Read [On-model check](ON-MODEL-CHECK.md) and [Vision calibration](../../3-reference/VISION-CALIBRATION-SSOT.md), then run `node scripts/anchor.mjs`.

## How it connects

It backs up the [character card](CHARACTER-CARD.md) with math. It runs inside the [on-model check](ON-MODEL-CHECK.md) using scores calibrated on a [golden set](GOLDEN-SET.md). When a new face fails the cosine cut-off, make a [fresh render, not a patch](FRESH-RENDER-NOT-A-PATCH.md).

**Source:** Deng and others, ArcFace: Additive Angular Margin Loss for Deep Face Recognition (CVPR 2019), and InsightFace `buffalo_l` (`det_10g`, `w600k_r50`). UNVERIFIED: no research card holds this paper yet.

All terms: [concept index](../../3-reference/CONCEPT-INDEX.md).

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "DefinedTerm",
  "name": "Face fingerprint",
  "alternateName": [
    "512-dimensional ArcFace embedding",
    "Buffalo_L pack",
    "cosine similarity",
    "centroid anchor",
    "ONNX model directory",
    "face embedding"
  ],
  "description": "A list of 512 numbers read by a cached face model from a character's pictures to pick one anchor and catch face drift.",
  "inDefinedTermSet": {
    "@type": "DefinedTermSet",
    "name": "Continuity bible concepts"
  }
}
</script>
