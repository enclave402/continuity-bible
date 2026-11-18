---
title: "How to run a story audit"
doc_id: how-to-run-a-story-audit
triadic_leg: diataxis
diataxis_mode: solve
canonical_path: docs/2-how-to/HOW-TO-RUN-A-STORY-AUDIT.md
status: active
last_reviewed: 2026-11-17
canonical: true
what: How to run a story audit with the review console.
why: Finding story defects with fast checkboxes saves hours of manual review.
how: Build the HTML console, review spreads in your browser, and export a fix receipt.
next: Give the exported receipt or copied prompt to an agent to fix each spread.
---

# How to run a story audit

A [story audit](../4-explanation/concepts/STORY-AUDIT.md) lets you review an illustrated story in five minutes. You inspect story spreads side-by-side with prose, flag defects using eight standard checkboxes, export a machine-readable JSON receipt, and hand remediation prompts to any AI model without API keys.

---

## Prerequisites

Before building the console, verify that your story folder contains:
1. `scenes.json`: Scene records with `title`, `picture`, `paragraphs`, and `characters` as tokens.
2. `editions/<edition>.json`: Reading order array of scene slugs.
3. `art/`: Image files matching the declared `art` paths in `scenes.json`.
4. `character-registry.json`: Character names, roles, and [character card](../4-explanation/concepts/CHARACTER-CARD.md) look descriptions.

---

## Step 1: Build the review console

Run `scripts/build-story-audit.mjs` to generate the self-contained HTML console:

```bash
node scripts/build-story-audit.mjs --story examples/story --output examples/story-audit/index.html
```

To target a specific edition or character registry:

```bash
node scripts/build-story-audit.mjs --story examples/story --edition sam-first --registry character-registry.json
```

The script compiles scenes, resolves character tokens, calculates relative image paths, and outputs `examples/story-audit/index.html`.

---

## Step 2: Open the console in any browser

Open the built HTML file directly in your browser:

- **macOS:** `open examples/story-audit/index.html`
- **Linux:** `xdg-open examples/story-audit/index.html`
- **Windows:** `start examples/story-audit/index.html`

No local server or background process is required. The console runs completely offline using `file:///`.

---

## Step 3: Run the five-minute review pass

Use keyboard shortcuts to review spreads quickly:

1. **Inspect art and prose:** Check that characters, lighting, props, and costumes match the scene prose.
2. **Flag defects:** Press numbers `1` through `8` to toggle defect checkboxes:
   - `1`: `prohibitive_text` (unintended or warped text in art)
   - `2`: `missing_art` (blank or unrendered panel)
   - `3`: `continuity_break` (lighting or prop mismatch)
   - `4`: `wardrobe_mismatch` (wrong garments or outfit drift)
   - `5`: `character_drift` (face or phenotype drift from card)
   - `6`: `legacy_naming` (unresolved tokens in text)
   - `7`: `pacing_drag` (redundant scene composition)
   - `8`: `other` (lighting artifact or glitch)
3. **Flag character drift:** Click a character chip to tag that specific person for face drift.
4. **Add remediation notes:** Type brief instructions in the notes box (e.g. *"Samantha is wearing outdoor coat indoors; change prompt to cream sweater"*).
5. **Navigate spreads:** Press `ArrowRight` or `D` to advance to the next spread; press `ArrowLeft` or `A` to go back.
6. **Switch views:** Press `G` to open the Gallery Grid View to inspect all thumbnails on a contact sheet.

All review choices are saved automatically in your browser's local storage.

---

## Step 4: Export the audit receipt

Once you review all spreads:
1. Enter your reviewer name in the **Auditor** input box at the top right.
2. Click **Export Receipt (JSON)** (or press `E`).
3. Your browser downloads `audit-receipt-<story>-<date>.json`.

This receipt matches `schemas/story-audit.v1.schema.json` and records your pass summary, category totals, flagged spread numbers, and remediation notes.

---

## Step 5: Remediate defects with an AI agent or chatbot

You have two paths to remediate flagged issues:

### Path A: Copy and paste prompt into any chatbot (Zero API keys)
1. Click **Copy Agent Prompt** (or press `P`) in the console header.
2. Paste the copied markdown text into ChatGPT, Claude, Antigravity, or Grok.
3. The prompt provides the AI with:
   - The list of flagged spreads with scene slugs and notes.
   - Character reference cards and negative drift tokens from the registry.
   - Clear instructions to output updated prompts or revised text while preserving `{{tokens}}`.

### Path B: Pass the JSON receipt to an autonomous agent
Provide the downloaded JSON receipt to your coding agent:

```bash
# Example agent prompt
"Fix the defects listed in audit-receipt-main-story-2026-11-17.json: update prompts in scenes.json and regenerate flagged panels as fresh renders."
```

---

## Step 6: Verify the updated story

After applying fixes, rebuild the story and audit console to confirm that all checks pass:

```bash
# Rebuild and verify story outputs
npm run check:story
node scripts/build-story-audit.mjs --check
npm run verify
```

When all spreads are clean, your story is ready to publish.
