---
name: continuity-bible
description: "Master AI story continuity toolkit. Use when starting an illustrated story, adding characters, matching art styles across image models, checking props and wardrobe, or recovering after character drift. Not for writing raw prose without continuity checks."
---

# continuity-bible
# ROLE: helm and navigator for all story continuity skills in this repository
# READS LIKE: read the action table, pick the phase you are on, then invoke that sub-skill
# COMPANION: character-lock, same-art-style, scene-continuity, fix-drift, reader-panel, plan-gate
# DO NOT: do not invent character names or hardcode values without checking character-registry.json

# Continuity Bible: Master Story Continuity Toolkit

**What this is:** The master skill for keeping story characters and art styles the same from start to finish.

**Why it exists:** Making an illustrated book with AI fails when characters morph and props wander.

**How to use it:** Ask to start a story, add a character, match art styles, or check scenes.

**Next step:** Pick the task you want to do from the list below.

---

## What Do You Want to Do?

Choose the plain action that matches your current goal:

| Your Goal | Sub-Skill | What It Does For You |
|---|---|---|
| **Lock Cast & Faces** | `character-lock` | Make a character card so AI never changes their face, hair, or signature clothes. |
| **Match Art Styles** | `same-art-style` | Lock your visual art look across Midjourney, Flux, or DALL-E with zero cartoon lines. |
| **Direct Props & Shots** | `scene-continuity` | Track wardrobe days and held props. Stop flipped watches and backwards phones. |
| **Fix Drifted Pictures** | `fix-drift` | Rescue your characters after 20+ images drifted, with the lowest redraw cost. |
| **Test With Readers** | `reader-panel` | Reorder scenes without losing art, and test draft text changes on simulated readers. |
| **Plan and Land Work** | `plan-gate` | Turn a plan into checks that fail until the work is real, and land work with proof. |

---

## Interactive Mode (Plain English)

If you are a writer, parent, or creator working without code, simply tell the assistant:

> *"I want to start a new story with two characters."*  
> *"My main character's face drifted, help me fix it."*  
> *"I have a sample art picture and I want my other pictures to match it."*

The assistant will walk you through 3 simple questions one by one. No JSON or terminal commands required.

---

## Automation Mode (Studio & CI)

Run repository-wide checks:

```bash
# Verify all characters, names, and tokens
npm run check

# Run the complete test suite
npm test

# Verify all documentation and concept links
node scripts/check-docs.mjs

# Verify publication privacy (zero leaked private terms)
node scripts/check-private.mjs
```
