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
why: Checking boxes for story flaws saves hours of review work.
how: Build the HTML console, review spreads in your browser, and export a fix receipt.
next: Give the exported receipt or copied prompt to an agent to fix each spread.
---

# How to run a story audit

A [story audit](../4-explanation/concepts/STORY-AUDIT.md) lets you check picture books fast. You view art next to words. You check boxes to flag bugs. Then you save a receipt file and send prompts to an AI tool to fix each page.

---

## Prerequisites

Check that your story folder has four parts. First is scenes.json with scene text. Second is the editions folder with page order. Third is the art folder with pictures. Fourth is character-registry.json with [character card](../4-explanation/concepts/CHARACTER-CARD.md) rules.

---

## Step 1: Build the review console

Run scripts/build-story-audit.mjs to make the review web page:

```bash
node scripts/build-story-audit.mjs --story examples/story --output examples/story-audit/index.html
```

You can name an edition or a registry file:

```bash
node scripts/build-story-audit.mjs --story examples/story --edition sam-first --registry character-registry.json
```

The script reads the scene list. It fills in character names. It writes out examples/story-audit/index.html.

---

## Step 2: Open the console in any browser

Open the built web page right in your browser:

On macOS, open the file with open. On Linux, use xdg-open. On Windows, use start.

You do not need a server. The page runs right in your browser.

---

## Step 3: Run the five-minute review pass

Use keyboard shortcuts to review spreads fast:

1. **Inspect art and prose:** Check that characters, light, props, and clothes match the words.
2. **Flag defects:** Press keys 1 to 8 to flip defect check boxes:
   - 1: prohibitive_text (bad or warped text in art)
   - 2: missing_art (blank panel or missing art file)
   - 3: continuity_break (light shift or missing prop)
   - 4: wardrobe_mismatch (wrong clothes or outfit drift)
   - 5: character_drift (face or hair drift from card)
   - 6: legacy_naming (raw tokens in text)
   - 7: pacing_drag (slow or repeated scene beat)
   - 8: other (weird glitch or visual artifact)
3. **Flag character drift:** Click a character chip to tag that person for face drift.
4. **Add notes:** Type quick fix instructions in the notes box.
5. **Move across spreads:** Press the right arrow or D for next. Press the left arrow or A for back.
6. **Switch views:** Press G to open the gallery grid view.

The tool saves your picks in local storage as you work.

---

## Step 4: Export the audit receipt

When you finish checking all spreads:
1. Type your name in the **Auditor** box at the top right.
2. Click **Export Receipt (JSON)** or press E.
3. Your browser saves an audit receipt file.

The receipt file matches schemas/story-audit.v1.schema.json. It lists your totals, flagged pages, and fix notes.

---

## Step 5: Remediate defects with an AI agent or chatbot

You have two paths to fix flagged issues:

### Path A: Copy and paste prompt into any chatbot (Zero API keys)
1. Click **Copy Agent Prompt** or press P in the top bar.
2. Paste the prompt text into your chat tool.
3. The prompt gives the AI the list of flawed spreads, character cards, and fix rules.

### Path B: Pass the JSON receipt to an autonomous agent
Pass the receipt file to your coding agent:

```bash
# Example agent prompt
"Fix the defects listed in audit-receipt-main-story-2026-11-17.json: update prompts in scenes.json and regenerate flagged panels as fresh renders."
```

---

## Step 6: Verify the updated story

Build the story and run the check script to make sure all tests pass:

```bash
npm run check:story
node scripts/build-story-audit.mjs --check
npm run verify
```

When all spreads are clean, your story is ready to publish.
