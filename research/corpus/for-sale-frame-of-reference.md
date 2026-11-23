---
id: for-sale-frame-of-reference
title: "FoR-SALE: frame of reference in text-to-image generation (paper summary)"
kind: paper-summary
subjects: ["cinematography-language", "wardrobe-props-anatomy", "cross-model-drift"]
constructs: ["frame of reference", "intrinsic frame", "relative frame", "camera perspective", "object orientation", "facing direction"]
evidence: peer-reviewed
source_keys: []
origin: "https://arxiv.org/abs/2509.23452"
origin_title: "FoR-SALE: Frame of Reference-guided Spatial Adjustment in LLM-based Diffusion Editing"
captured: 2026-11-23
status: reviewed
summary: "Image makers place objects well when a spatial instruction is in the camera's view and badly in an object's own view: GPT-4o (gpt-image-1) scored 94.76% against 24.35% on 500 FoR-LMD prompts. A correction loop that rewrites instructions into the camera's view and edits facing direction adds up to 7.0 points in one round; facing direction stays hard."
source_sha256: 97f9eec2b91c079ffd3ce14db4ed7e5f788772fb2d9b815688f7b808ca16affd
source_words: 459
citations: 0
cited_primary: 0
cited_web: 0
figures: 0
---
# FoR-SALE: frame of reference in text-to-image generation (paper summary)

Citation: Premsri, T. & Kordjamshidi, P. (Michigan State University). "FoR-SALE: Frame of Reference-guided Spatial Adjustment in LLM-based Diffusion Editing." Conference on Language Modeling (COLM) 2026. arXiv:2509.23452v2. Code: github.com/HLR/FoR-SALE. Read in full (pdf, 2026-11-23).

## Executive summary

Image makers place things well when a spatial instruction is written from the camera's point of view, and badly when it is written from an object's or a person's own point of view. The authors measure that gap, then add a correction loop that rewrites the instruction into the camera's view and edits the picture.

## Method

- Benchmarks: FoR-LMD, 500 synthetic two-object prompts, each marked as camera view ("relative") or object's own view ("intrinsic"), relations limited to left, right, front, back. FoREST, 500 sampled prompts with the reference object's facing direction given. FoREST-G adds harder subsets (more objects, more relations, reworded prompts).
- Scoring: an automatic pipeline (object detection, depth, orientation detection, then a geometry check). Agreement with human judges: Cohen's kappa 0.791.
- Seven image makers compared, including GPT-4o (gpt-image-1).
- The fix: an LLM parser, a perception module (boxes, depth, facing direction in eight 45-degree bins), a "FoR Interpreter" that rewrites the spatial text into the camera's view using 32 hand-written rules, a layout interpreter, then latent-space edits, including two new ones: facing-direction and depth changes.

## Results

- GPT-4o (gpt-image-1) on FoR-LMD: 94.76% correct for camera-view prompts, 24.35% for object's-own-view prompts. Average over all settings: 52.20%, the best of the seven makers.
- FoR-SALE raises accuracy by up to 7.0 percentage points after one correction round and 13.1 after three; on object's-own-view prompts, up to 11.1 points after one round and 19.2 after three.
- Removing the facing-direction edit lowers accuracy by 2.8 points after one round.

## Limitations (the authors')

- "correcting 3D aspects such as depth and facing direction remains challenging, with high error rates in these categories."
- Front and back relations improve little. Multiple-object and missing-object errors stay high.
- Benchmarks are synthetic prompts with simple objects; performance drops on the complex subsets.
- The correction pipeline needs open model access (latent editing). It cannot run inside a closed chat image tool.

## Key quotes

- "Current text-to-image generation models, even state-of-the-art models, exhibit a significant performance gap when spatial expressions are described from non-camera perspectives."
- "we hypothesize that converting spatial expressions to a camera perspective can enhance FoR reasoning."

## What a continuity user can take from it

Write every placement, facing and orientation in the camera's view ("the notch end nearest the camera", "seen from the camera, the bubbles hug the right edge"), never in the character's view ("turned toward her"). The measured gap for the maker most browser users have is large: 95% against 24%.
