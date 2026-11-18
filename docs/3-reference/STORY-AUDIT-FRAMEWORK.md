---
title: "Universal Story Audit Framework: Console Architecture, Defect Taxonomy, and Receipt Specification"
doc_id: ref-story-audit-framework
triadic_leg: diataxis
diataxis_mode: reference
canonical_path: docs/3-reference/STORY-AUDIT-FRAMEWORK.md
status: active
last_reviewed: 2026-11-17
canonical: true
what: A guide to the story audit framework for visual reviews.
why: Creators and agents need a clear way to check art and fix defects.
how: Read this page to learn the audit views, defect tags, and receipt shape.
next: Run node scripts/build-story-audit.mjs to build a story audit console.
---

# Universal Story Audit Framework: Console Architecture, Defect Taxonomy, and Receipt Specification

The Universal [Story Audit](../4-explanation/concepts/STORY-AUDIT.md) Framework provides an interactive, layperson-friendly inspection system to audit visual narratives, picture books, and graphic novels. It bridges human creative evaluation with automated remediation loops powered by autonomous agents.

---

## 1. Context and Two Masters Doctrine

Under the [two masters](../4-explanation/concepts/TWO-MASTERS.md) doctrine:
- **Master 1 (Product Proving Ground):** The Story Audit Console was field-tested on production graphic novels (including *When They Go Quiet*, across 80 narrative spreads and 9 dream plates). The audit workflow proved that human reviewers can review an entire book in 5 minutes using keyboard shortcuts, split views, and checkbox tags.
- **Master 2 (Framework [SSOT](../4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md)):** Continuity Bible sells the method as a 100% story-agnostic, LLM-agnostic, and layperson-friendly capability. Any creator (a parent creating a bedtime story, an indie comic artist, a novelist, or an autonomous agent pipeline) can plug in their scenes and images, run a story audit, and get standardized receipts and LLM remediation prompts without vendor lock-in.

---

## 2. The Eight Universal Defect Categories

Every issue identified during a visual narrative review maps to one of eight standardized defect categories:

| Category Key | Defect Name | Failure Mode | Recovery Move |
| :--- | :--- | :--- | :--- |
| `1` | `prohibitive_text` | AI-generated gibberish text, garbled letters on signs, unintended watermarks, or distorted book covers. | Re-prompt scene with negative prompt weights against text, or remove text prompts from background elements. |
| `2` | `missing_art` | Missing image file, broken link, or placeholder plate. | Queue scene for generation from the scene description and camera angle. |
| `3` | `continuity_break` | Lighting shifts (e.g. night to day jump), missing props (e.g. cracked phone vanishes), or broken physical logic. | Re-prompt scene specifying environment lighting, room geometry, and prop positions. |
| `4` | `wardrobe_mismatch` | Character wearing wrong garments (e.g. outdoor coat worn indoors at table), color shift, or missing accessories. | Align wardrobe prompt with the character registry outfit definitions. |
| `5` | `character_drift` | Facial structure, eye shape, skin phenotype, scar, or hair drift from the approved [character card](../4-explanation/concepts/CHARACTER-CARD.md). | Inject character facial DNA invariants and negative drift tokens into the image prompt. |
| `6` | `legacy_naming` | Unresolved tokens, raw curly braces, old character aliases, or retired name forms appearing in prose. | Run `npm run tokenize` to replace written-out names with registered tokens. |
| `7` | `pacing_drag` | Redundant scene compositions, stagnant panel beats, or dialogue stalling narrative momentum. | Retitle, restructure, or retire the scene in `scenes.json` and reading editions. |
| `8` | `other` | Style artifacts, uncanny valley distortions, severe perspective warping, or color saturation clipping. | Regenerate panel as a [fresh render](../4-explanation/concepts/FRESH-RENDER-NOT-A-PATCH.md) with adjusted camera seed. |

---

## 3. Console Architecture & Dual-View UX Contract

The review console (`examples/story-audit/index.html`) is compiled by `scripts/build-story-audit.mjs`.

### Zero-Dependency Standalone Runtime
- Built into a single HTML file containing embedded CSS and vanilla JavaScript.
- Opens locally in any web browser via `file:///` without requiring a Node.js server, bundler, or build step.
- Persists review state directly in browser `localStorage` keyed to `story_id` and `edition_id`.

### Dual-View UX Contract
1. **Split View (Deep Inspection):**
   - **Left Canvas:** 1:1 image viewer displaying single panels or triptych layouts.
   - **Right Inspector:**
     - Spread navigation controls (`← Prev` and `Next →`).
     - Scene title, slug badge, and act label.
     - Character chips indicating present characters; clicking a chip toggles drift flagging.
     - Defect checklist with one-touch toggle keys `[1]` through `[8]`.
     - Auditor remediation notes textarea.
     - Scene prose, dialogue, and art prompt direction.
2. **Gallery Grid View (High-Level Overview):**
   - Contact sheet displaying all spread thumbnails.
   - Status badges (`CLEAN` in green, `FLAGGED` in red).
   - Filter tabs: `All`, `Flagged`, and `Clean`.
   - Clicking any thumbnail navigates directly to Split View for that spread.

### Keyboard Shortcuts
- `ArrowLeft` / `A`: Navigate to previous spread.
- `ArrowRight` / `D`: Navigate to next spread.
- `1` &ndash; `8`: Toggle defect categories 1 through 8.
- `G`: Toggle between Split View and Gallery Grid View.
- `E`: Export JSON audit receipt.
- `P`: Copy agent remediation prompt to clipboard.

---

## 4. Machine Boundary: JSON Receipt Specification

When the reviewer clicks **Export Receipt (JSON)**, the console downloads a receipt conforming to `schemas/story-audit.v1.schema.json`.

```json
{
  "$schema": "https://github.com/enclave402/continuity-bible/blob/main/schemas/story-audit.v1.schema.json",
  "_about": {
    "what": "A story review receipt with checkbox checks for each spread.",
    "why": "Story audits need clear fix lists that agents can read.",
    "how": "Pick tags in the review console and export this JSON file.",
    "next": "Give the exported file to an agent to fix each spread."
  },
  "schema_version": "1.0.0",
  "audit_id": "audit-main-story-1700000000000",
  "story_id": "main-story",
  "story_title": "Six Hours",
  "auditor": "Human Reviewer",
  "created_at": "2026-11-17T20:30:00Z",
  "summary": {
    "total_spreads": 5,
    "flagged_spreads": 2,
    "clean_spreads": 3,
    "by_category": {
      "prohibitive_text": 0,
      "missing_art": 0,
      "continuity_break": 1,
      "wardrobe_mismatch": 1,
      "character_drift": 0,
      "legacy_naming": 0,
      "pacing_drag": 0,
      "other": 0
    }
  },
  "spreads": [
    {
      "spread_num": 2,
      "scene_slug": "read-at-1152",
      "title": "Read at 11:52",
      "act": "Part one: six hours",
      "art_path": "examples/story/art/main_read-at-1152.png",
      "flagged": true,
      "categories": ["wardrobe_mismatch"],
      "affected_characters": ["sam-hayes"],
      "notes": "Samantha is wearing outdoor coat at kitchen table. Prompt cream knit sweater."
    }
  ]
}
```

---

## 5. The LLM-Agnostic Remediation Loop

The **Copy Agent Prompt** button formats flagged issues into a self-contained markdown table with prompt instructions. This text can be pasted into any chatbot (ChatGPT, Claude, Antigravity, Grok) with zero API keys required.

The prompt includes:
1. High-level audit metrics (spread count, flagged count).
2. Remediation table listing spread number, scene slug, defect categories, affected characters, and auditor notes.
3. Character reference card data (roles, looks, and negative drift tokens) loaded from the registry.
4. Strict instructions to preserve character tokens and address the specific defect flagged.

---

## 6. Verification and Invariant Checks

The Story Audit Framework is protected by automated gates in the repository verification pipeline:
- `test/story-audit.test.mjs`: Tests console generation, embedded JavaScript syntax, relative image paths, and receipt schema validation.
- `node scripts/build-story-audit.mjs --check`: Guarantees the canonical example console (`examples/story-audit/index.html`) remains synchronized with scenes and registry assets.
