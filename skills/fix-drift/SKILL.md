---
name: fix-drift
description: "Rescues characters after visual drift has occurred across sequential panels. Use when recovering likeness, choosing master anchors (consensus, mode, origin, canon), or sizing redraw bills. Not for starting greenfield characters."
---

# fix-drift
# ROLE: visual anchor policy selector and drift recovery engine
# READS LIKE: ask the two drift questions, compute consensus/mode anchor, print redraw bill
# COMPANION: character-consistency (updates registry anchor), same-art-style (for redos)
# DO NOT: never delete pictures; park drifted images with clear audit reasons

# Fix Drift: Rescue Characters After AI Slips

**What this is:** The skill to rescue characters after their look has drifted across old pictures.

**Why it exists:** Starting a story over from page one wastes days. This skill finds the best master picture.

**How to use it:** Name the character, say what trait must never change, and pick fewest redraws.

**Next step:** Run the anchor tool to see your redraw list.

---

## 1. The Two Drift Questions

When a character looks slightly different across 20+ generated panels, you do not have to redraw all 20 images. Answer two plain questions:

1. **What must never change?** (e.g. "dark brown eyes and curly black hair").
2. **Which look do you prefer?**
   - **Fewest Redraws (Consensus / Mode):** Picks the look that the majority of panels already share. Lowest regeneration cost.
   - **First Look (Origin):** Locks the style of Page 1.
   - **Last Look (Terminal):** Locks the style of your most recent, highest-fidelity generation.
   - **Declared Rule (Canon):** Enforces the exact words written on the character card, even if the pictures drifted.

---

## 2. Interactive Mode (Plain Words)

Run the question loop directly:

```bash
node scripts/anchor.mjs --ask
```

The tool asks the two questions in plain English, calculates the mathematical centroid, and prints your regeneration bill:
`anchor: consensus chooses panel-04 (kept: brown eyes, curls). Redraw bill: 3 of 20 images.`

---

## 3. Automation Mode (CLI)

```bash
# Tag pictures by hand or via vision model
node scripts/tag.mjs --character <id> --dir <panels-folder>

# Run anchor policy and write anchor to registry
node scripts/anchor.mjs --character <id> --tags <tags-file> --prefer fewest --write
```
