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
next: Run node scripts/build-story-audit.mjs to build the console.
---

# Universal Story Audit Framework: Console Architecture, Defect Taxonomy, and Receipt Specification

The Universal [Story Audit](../4-explanation/concepts/STORY-AUDIT.md) Framework gives you a fast way to check illustrated stories. It works for picture books, comics, and graphic novels. It lets human eyes spot bugs. Then it lets AI agents fix them.

---

## 1. Context and Two Masters Doctrine

We follow the [two masters](../4-explanation/concepts/TWO-MASTERS.md) rule. It has two parts. First is Master 1, the real book. We tested the review console on full graphic novel spreads. Reviewers checked a whole book in five minutes with quick keys and split views. Second is Master 2, the framework [SSOT](../4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md). Continuity Bible sells the method as a tool for any story and any model. Any creator can plug in scenes and art. You get clear receipts and fix prompts with no lock-in.

---

## 2. The Eight Universal Defect Categories

Every flaw found during a story review maps to one of eight defect types:

| Category Key | Defect Name | Failure Mode | Recovery Move |
| :--- | :--- | :--- | :--- |
| `1` | `prohibitive_text` | Bad or warped text in art, such as fake words on signs, messy letters, or logo marks. | Make a new image with words removed from the prompt. |
| `2` | `missing_art` | Missing picture file, dead image link, or blank page slot. | Make the missing image from the scene text. |
| `3` | `continuity_break` | Sudden light jump, missing prop, or physical logic flaw. | Make a new image that fixes the room light or prop. |
| `4` | `wardrobe_mismatch` | Wrong outfit, wrong shirt color, or missing items like glasses. | Match the prompt clothes to the [character card](../4-explanation/concepts/CHARACTER-CARD.md). |
| `5` | `character_drift` | Face, hair, or skin change away from the approved character card. | Add facial rules and negative prompt words from the card. |
| `6` | `legacy_naming` | Raw token names or old character names left in the text. | Run `npm run tokenize` to fix old names. |
| `7` | `pacing_drag` | Slow beat, repeated scene setup, or sluggish story flow. | Trim or rewrite the scene in `scenes.json`. |
| `8` | `other` | Style glitch, weird visual artifact, or bad angle. | Make the panel again as a [fresh render](../4-explanation/concepts/FRESH-RENDER-NOT-A-PATCH.md). |

---

## 3. Console Architecture and Dual-View UX Contract

Run `scripts/build-story-audit.mjs` to build the console. It writes out `examples/story-audit/index.html`.

### Zero-Dependency Standalone Runtime
The tool builds into one HTML file with styles and script included. It opens in any browser with file paths. You do not need a server. The tool saves your work in browser local storage.

### Dual-View UX Contract
The tool gives you two ways to look at your book. Split view shows a big picture on the left. The right side shows scene text, character tags, and defect check boxes. Gallery grid view shows thumbnail cards for all pages. You can filter by flagged or clean pages. Click any card to jump back to split view.

### Keyboard Shortcuts
Use the left and right arrows to move between pages. Press keys 1 through 8 to flip defect boxes. Press G to switch views. Press E to export a receipt. Press P to copy a fix prompt.

---

## 4. Machine Boundary: JSON Receipt Specification

When you click Export Receipt, the browser saves a JSON file. The file matches `schemas/story-audit.v1.schema.json`. It records your totals, flagged pages, and fix notes.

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

The Copy Agent Prompt button formats all flagged bugs into a markdown table. You can paste this text into any chat tool. No API keys are needed.

The prompt gives the AI four things. First is the count of flagged pages. Second is the table of flaws and notes. Third is character card data from the registry. Fourth is a rule to keep all {{tokens}} intact.

---

## 6. Verification and Invariant Checks

Automated checks protect the story audit tool. The test `test/story-audit.test.mjs` checks that the console builds, script syntax is valid, and image paths exist. The check flag verifies that the sample console stays up to date.
