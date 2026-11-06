---
name: reader-panel
description: "Tests story drafts with honest simulated reader panels and manages scene reading orders. Use when reordering spreads, diffing text variants, retiring scenes without deleting art, or verifying reader quotes. Not for generating final image pixels."
---

# reader-panel
# ROLE: editorial variant bench, scene reading order manager, and reader panel verifier
# READS LIKE: test word variants as reproducible diffs, reorder editions, verify panel quotes
# COMPANION: scene-continuity (for visual panels), continuity-bible (master navigation)
# DO NOT: never delete retired art; park retired panels with an author reason in the manifest

# Reader Panel: Test Stories with Simulated Readers

**What this is:** The skill to test story changes and reorder scenes without losing art.

**Why it exists:** Changing story words on a hunch risks breaking scenes. This skill tests drafts first.

**How to use it:** Name your text change as a variant, run the test, and reorder scenes.

**Next step:** Check your test results with the panel tool.

---

## 1. Scene Editions (Tell the Same Story in Two Orders)

Stories are kept as one record per scene, with reading orders declared in separate edition lists:
- Moving a scene means moving a slug in the edition file.
- Deriving spread numbers from order position means zero renumbering errors.
- Retiring a spread never deletes the image. It moves the picture to a parked list with a clear author reason.

---

## 2. Text Variants & The Edit Round-Trip (ADR-007)

Test changes to the dialogue or narration before touching master records:
1. Define a named variant (e.g. `faster-opening`, `clearer-ending`).
2. Diff the rendered text against the base story.
3. Apply the winner: The machine writes only the changed words back into the scene records as tokens, proving the updated records render byte-identically to what was tested.

---

## 3. Honest Simulated Reader Panel Checks (ADR-008)

When testing draft text with simulated reader panels, three rules prevent hallucinated scores:
- **Verbatim Quote Check:** Every quote a reader claims to have seen must be an exact substring of that spread.
- **No-Read Control:** A control reader who did not see the text must score zero on the quiz, or the entire quiz is thrown out.
- **Paired Differences:** Comparisons measure identical readers on both texts, preventing phantom audience bias.

---

## 4. Automation Mode (CLI)

```bash
# Check simulated reader panel quotes and controls
node scripts/panel.mjs quotes --text examples/story/built/edition-01.txt --answers examples/panel/quotes-ok.json
node scripts/panel.mjs control --answers examples/panel/control-ok.json

# Test and apply story variants
node scripts/story-variants.mjs diff examples/story/variants.json
node scripts/story.mjs check examples/story
```
