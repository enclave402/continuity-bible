---
title: How to retire a character
doc_id: how-to-retire-a-character
triadic_leg: diataxis
diataxis_mode: solve
canonical_path: docs/2-how-to/HOW-TO-RETIRE-A-CHARACTER.md
status: active
last_reviewed: 2026-11-22
canonical: true
what: How to take a character out of a story and leave no trace in any file.
why: A character lives in many files. Cut them from the words alone, and they stay in captions, clothes, notes and pictures.
how: Mark the entry, find each file that names them, fix it, then restage the pictures.
next: Add left_story to the entry, then run the search in step 2.
---

# How to retire a character

Outcome: the character is gone from every story file. Their entry stays, so the gate can catch their name if it comes back.

## Steps

1. **Record the decision** on the registry entry. Keep the entry. Add their name and aliases to `retired`:

   ```json
   "left_story": { "on": "2026-11-22", "reason": "too close to another character", "lines_go_to": ["{{the-group-chat}}"] }
   ```

2. **Find every file that still names them.** Search for the token, not only the name:

   ```sh
   grep -rIl "{{<id>" --exclude-dir=.git --exclude-dir=node_modules .
   ```

   Check each kind of file on this list. They are the ones that get missed:
   - scenes: the cast list, the words, the picture description, the blocking
   - who says each line, and any group that lists them as a member
   - the continuity cards and each day's outfits
   - film captions and anything else built from the scenes (rebuild it, never hand-edit it)
   - notes on a scene that describe the old picture

3. **Give their lines a home.** Move each line to the speaker in `lines_go_to`, or cut it. Do not leave it with no speaker.
4. **Restage each picture they are in.** Use [How to restage an approved panel](HOW-TO-RESTAGE-AN-APPROVED-PANEL.md). Leave the old pictures on disk.
5. **Run the checks.** Run `node scripts/check.mjs`. Then repeat the search in step 2. Only dated history (your `records`) may still name them.

## Done when

- The step 2 search finds the token only in dated history.
- Every line they had has a new speaker or was cut.
- Every picture they were in has a restage record, or was replaced by a [fresh render](../4-explanation/concepts/FRESH-RENDER-NOT-A-PATCH.md).
