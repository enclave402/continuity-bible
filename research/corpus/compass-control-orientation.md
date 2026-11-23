---
id: compass-control-orientation
title: "Compass Control: orientation control by angle, not words (paper summary)"
kind: paper-summary
subjects: ["cinematography-language", "wardrobe-props-anatomy", "workflow-architecture"]
constructs: ["object orientation", "orientation control", "compass token", "angular error", "prompt iteration"]
evidence: peer-reviewed
source_keys: []
origin: "https://arxiv.org/abs/2504.06752"
origin_title: "Compass Control: Multi Object Orientation Control for Text-to-Image Generation"
captured: 2026-11-23
status: reviewed
summary: "Text like 'facing left' controls orientation poorly and needs repeated prompting; a per-object angle input trained on 8,900 synthetic scenes cuts angular error and won a 57-person user study. It needs an open model, and fails on occluded or overlapping objects."
source_sha256: 62441ae5b03572a6edba3987423b840768c408022f28e2e08f42f5ddb7f74db5
source_words: 370
citations: 0
cited_primary: 0
cited_web: 0
figures: 0
---
# Compass Control: orientation control by angle, not words (paper summary)

Citation: Parihar, R., Agrawal, V., VS, S., Babu, R. V. "Compass Control: Multi Object Orientation Control for Text-to-Image Generation." arXiv:2504.06752v2 (2025). IISc Bangalore and IIIT Hyderabad. Read in full (pdf, 2026-11-23).

## Executive summary

Text such as "facing left" controls an object's orientation poorly. The authors give an open image model a separate angle input per object, trained on synthetic scenes, so orientation is set by a number rather than by words.

## Method

- Training data: 10 3D assets (ostrich, helicopter, shoe, jeep, teddy bear, lion, sedan, horse, motorbike, sofa); 1,000 one-object and 7,900 two-object scenes rendered in Blender, with each object's box and angle saved.
- Model: a "compass token" per object from a small encoder, added to the text prompt; the denoising network is fine-tuned with LoRA. A "Coupled Attention Localization" step limits each compass token's attention to its object's 2D box, because unconstrained tokens attended to the wrong regions.
- Evaluation: text alignment, share of objects generated, angular error; a user study with 57 participants rating 90 image pairs.

## Results

- Lower angular error than the compared methods while keeping objects and text alignment; preferred in the user study. Works on scenes with more than two objects and on unseen object types; with about 10 photos it can be personalised to a new object.

## Limitations (the authors')

- "Our method struggles to control the orientation of objects that are occluded or have significant overlap." The model then drops an object or mixes attributes.
- A single angle per object is "too simplistic" for complex poses (it models turning around the up axis only).
- Needs an open model and training; it cannot be used through a closed chat image tool.

## Key quote

- "relying on text prompts to control object orientation (e.g., 'facing right') is imprecise and requires iterative prompting."

## What a continuity user can take from it

When the tool is a closed chatbot, words are the only control, and words are weak for orientation. Expect several tries, test each wording more than once, and add a picture that shows the orientation (a reference image) where the tool accepts one.
