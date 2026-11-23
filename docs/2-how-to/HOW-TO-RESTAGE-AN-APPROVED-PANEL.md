---
title: How to restage an approved panel
doc_id: how-to-restage-an-approved-panel
triadic_leg: diataxis
diataxis_mode: solve
canonical_path: docs/2-how-to/HOW-TO-RESTAGE-AN-APPROVED-PANEL.md
status: active
last_reviewed: 2026-11-22
canonical: true
what: A guide to changing who is in an approved picture, or where they stand, without losing the picture.
why: A fresh render loses the approved picture, and edits of edits drift faces. One edit of the master avoids both.
how: Plan the shot, write a restage record on it, edit the master once, then run the check.
next: Write the restage record on one shot, then compile its prompt.
---

# How to restage an approved panel

Outcome: an approved picture gets a new cast or new staging. It keeps its room, light and faces. It stays one step from the truth.

## The rule

A restage is **one edit of the approved master. Never an edit of an edit.**

- The **master** is a picture the owner approved. Its record shows how it was made, and it was not made by an edit.
- If the only picture you have is already an edit, do not restage it. Make a [fresh render](../4-explanation/concepts/FRESH-RENDER-NOT-A-PATCH.md) from the cards.
- Why: drift adds up over edits in a row. One edit from the master is one step. A fresh render would throw away the approved picture. A fresh render with the old picture attached hands the maker the people you are taking out.

## Steps

1. **Plan the shot first.** In the shot sheet, write who stays, where each one sits and looks, and what fills an empty seat ([fields](../3-reference/CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md)).
2. **Write the restage record** on that shot:

   ```json
   "restage": {
     "master": "panels/the-kitchen-table.png",
     "master_sha256": "<sha256 of that file>",
     "remove": ["the woman standing at the back"],
     "reason": "owner decision 2026-11-22: she leaves the story"
   }
   ```

3. **Compile the prompt.** It says: edit image 1, take out what `remove` names, keep everything else, then the new staging. Attach the master as image 1 and each face picture after it.
4. **Edit once,** in the same chat the story's pictures are made in.
5. **Run the [on-model check](../4-explanation/concepts/ON-MODEL-CHECK.md)** on every face in the result. A face that drifted fails, and the next try starts from the master again, never from this result.

## Write the staging so it works

Four mistakes cost the most tries in practice. Avoid each one in the plan, before you edit.

1. **Stage for the people who stay. Do not cut someone out.** When a person leaves, the others still act toward the spot they left: one argues with empty air, one flinches from it. Rewrite each pose and eyeline for the new cast. Say plainly that the poses change from image 1, and why. Add: "Nobody looks or gestures toward the empty side."
2. **Name every prop that moves or changes.** The edit keeps what image 1 shows, so a prop you rewrite (a phone, a cup) also needs the words "this changes from image 1". Name each item that must stay, too (a plate of food); the editor drops small things.
3. **List every trace of a removed person.** Legs under the table, a mug, a bag. The editor removes the body and leaves the rest. Put each trace in `remove`.
4. **Pin the shape.** Say the output keeps image 1's shape (for example tall 9:16). Without it, the editor may return a different shape.

If a screen or page must face a person, write it in the camera's view. See [the who-is-using-it rule](../3-reference/AFFORDANCE-AND-DEICTIC-PROJECTION-STANDARD.md#5-standard-prompt-templates), Template C.

## Test one change at a time

Each render is one random sample. One pass or one fail proves little.

- Change one thing per try, and log each try: what changed, which checks passed.
- Before you carry a wording to other panels, run it three times on one panel. Keep it only if all three pass.
- Make each try in the story's chat, but know that the chat's history can steer the next picture.

## Done when

- The new picture shows only the planned cast.
- Every pose and eyeline fits the new cast. Nobody acts toward the empty spot.
- The on-model check passes for every face.
- The master stays on disk, and the [made-by record](../4-explanation/concepts/MADE-BY-RECORD.md) names it as the source.
