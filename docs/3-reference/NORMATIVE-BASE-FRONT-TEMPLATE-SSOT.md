---
title: Normative base-front template
doc_id: ref-normative-base-front-template
triadic_leg: diataxis
diataxis_mode: lookup
canonical_path: docs/3-reference/NORMATIVE-BASE-FRONT-TEMPLATE-SSOT.md
status: active
last_reviewed: 2026-12-02
canonical: true
---

# Normative base-front template

**What this is:** The rulebook for the first picture of a character pack: one front-facing, full-body picture that proves the character's body is built right, before any other picture is made.
**Why it exists:** Words like "tall" and "slender" do not hold a picture's shape. A maker can read them and still draw a head that is too big, arms that are too long, or a neck that is out of scale. File checks pass those pictures, because a file check only sees size and format. This rulebook makes shape a measured fact, not a feeling.
**How to use it:** Read this before you start a character pack. Build the three references, then the base-front template, then stop for approval. Do not start the other slots until the template passes.
**Next step:** Read "The three references" below, then build the geometry reference.
**Governance:** continuity-bible framework [SSOT](../4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md).

ROLE: Single source of truth for the first picture of a character pack: its references, its measure, its gate, and its stop.
READS LIKE: A workshop drawing: what to build first, what to measure, and where to stop.
COMPANION: `ON-MODEL-CHECK-LAYERS.md`, [on-model check](../4-explanation/concepts/ON-MODEL-CHECK.md), [character card](../4-explanation/concepts/CHARACTER-CARD.md), [golden set](../4-explanation/concepts/GOLDEN-SET.md).
DO NOT: Never use one reference for two jobs. Never start other slots from a failed template. Never fix a token by hand after the prompt is built.

---

## The one rule

The first picture proves the body. Every other picture follows it.

No turn, expression, outfit, or hand picture is made until one front-facing, full-body picture passes the proportion check and the owner approves it. A picture that fails shape fails the pack, even if its file, face, and clothes are right.

---

## The three references

A pack has three references. Each has one job. One reference never does another's job.

| Reference | What it is | What it is used for | Never used for |
| -- | -- | -- | -- |
| Identity | The face, hair, skin, and marks from the character card | Who this person is, in every picture | Body shape or limb length |
| Geometry | A plain, front-facing, full-body figure with no face, no clothes, and no style | How tall the body is, and where each joint sits | Face, hair, skin, or finish |
| Style | Finished art in the project's look, such as retail pack art | Finish and material language: how surfaces look | Body shape, limb length, or joint places |

**Why three:** a finished art piece can show a face well and still be a poor body guide. Retail pack art is framed to sell, not to measure. It hides joints, bends limbs, and crops the body. If it is used as the body guide, the pack inherits its bend. The geometry reference is plain on purpose: it has nothing to hide behind.

**Where each one lives:** the character card names the identity reference by file and hash. The geometry reference is built per character, from the card's body lines, and filed with the pack. The style reference is named in the project's style record, not in the card.

---

## The measure: head units

A **head unit** is the height of the character's head, from chin to crown. It is the ruler for the whole body.

The character card states two numbers:

- `head_count`: how many head units tall the character is, from feet to crown.
- `head_height_px`: the height of one head unit in pixels, on the base-front template.

Every other body length is stated in head units, or as a fraction of one. The card, not the prompt, is the home of these numbers. A prompt that types its own numbers is wrong on arrival.

**Worked example, not a rule:** a card that states `head_count: 7` means the template is exactly seven head units tall. A different card may state 6, 7.5, or 8. The number comes from the card. Nothing in this file sets it.

**Landmarks.** The template must show each of these, in place, on the body:

- crown, chin, neck base, shoulders, elbows, wrists, waist, knees, ankles, feet, and the baseline the feet stand on.
- left and right joints must match: the same height, the same length, the same bend.

**The overlay.** The measure is drawn on the render itself, not kept in a note. Horizontal grid lines mark each head-unit boundary, labelled 1 to N from the crown down. Each landmark is labelled at its line. A reader with no memory can see, on the picture, whether the body measures right. A picture with no overlay has not been measured.

---

## The base-front template, first and alone

1. **Build the three references.** File each one before any picture is made.
2. **Make one picture only:** the base-front template. Front-facing, full-body, neutral base layer, feet flat on the baseline, plain backdrop. No turn, no expression, no outfit picture yet.
3. **Put the overlay on it.** Grid lines at each head unit, landmarks labelled.
4. **Run the proportion check (below).** The maker does not grade it. A different judge does.
5. **Stop.** Present the one picture to the owner for approval. Make nothing else until the owner approves it.
6. **If it fails, the batch stops.** The report names the exact landmark that failed — for example, "left forearm: 1.3 head units, card says 1.0" — and the batch makes nothing until the template passes. No silent re-rolls: a new try is a new version, logged with its own file and hash.

**What "approved" means:** the owner has seen the template with its overlay and said yes. That yes covers the body only. It does not approve the face, the clothes, or any other slot.

---

## The proportion check

This is a failing layer of the [on-model check](../4-explanation/concepts/ON-MODEL-CHECK.md), beside Layer 6 (Body) and Layer 8 (Anatomy) in `ON-MODEL-CHECK-LAYERS.md`. It runs on the base-front template, and on every picture chained from it.

It fails the picture when any of these is true:

- the picture is not exactly `head_count` head units tall;
- the head is too big or too small for the body;
- the neck is too long or too short for the card;
- an arm, a leg, or the torso is too long or too short for the card;
- the build is bulky where the card says slender, or slender where the card says bulky;
- left and right joints do not match;
- a hand is warped, fused, or missing fingers;
- a landmark is missing, hidden, or off the overlay.

**Correct file, face, and clothes are not enough.** A picture that passes every other layer still fails if its shape is out of value. Out of value means the body does not match the card's numbers, even if it looks finished.

**Who checks:** the judge role, not the maker. The judge is a different model family from the maker ([second checker](../4-explanation/concepts/SECOND-CHECKER.md)). Unsure fails. A refusal fails. The check sends the full picture plus close crops of the head, hands, and joints, and records the model id, the measured values, and the cut-offs in the picture's [made-by record](../4-explanation/concepts/MADE-BY-RECORD.md).

**Calibration:** the check is tested on the project's [golden set](../4-explanation/concepts/GOLDEN-SET.md) before it is trusted. Every known shape mistake joins the golden set as a bad, with its file hash. A check that cannot catch a known bad is not a check ([backslide](../4-explanation/concepts/BACKSLIDE.md)).

---

## The prompt compiler

The prompt compiler is the program that turns a character card into a picture prompt. It must:

- emit the proportion landmarks in every prompt: `head_count`, each landmark, and the overlay instruction;
- resolve every character token itself, from the registry: names, pronouns, and forms come from the entry, never from memory, and never typed by hand;
- fail closed on an unknown token: if it cannot resolve a token, it stops and says which token, instead of guessing or leaving it in the prompt.

**No post-processing workaround.** Fixing a token by hand, or by a script that runs after the prompt is built, is not a fix. It is proof the compiler is not safe. Fix the compiler, then rebuild the prompt. Report the file changed and the exact change.

---

## Rejected pictures

A rejected picture is never used again. Not as a chain reference, not as an identity reference, not as a geometry reference, and not in the review sheet. It stays in the log as a bad, with its file hash and the landmark that failed it. A new try starts from the approved references, never from a rejected picture. More tries from a failed picture only add drift.

---

## What to do when a new character arrives

1. Write the card: `head_count`, body lines, marks, and the never-list.
2. Build the three references and file them.
3. Make the base-front template, overlay it, run the proportion check, and stop for owner approval.
4. Only then make the other slots, each chained from the approved template, each checked the same way.

---

## Known limits

- A head-unit measure is a front-view measure. It does not prove a side view, a back view, or depth. Each of those is checked on its own picture, against the same card.
- The overlay measures what is visible. A hidden joint cannot pass: if a landmark is out of frame, the picture fails.
- The check cannot fix a card. If the card's numbers are wrong, the picture is wrong, or the canon is. Both are decisions, neither is a gate failure to paper over.

---

## When something blocks

- `NO_PROPORTION_MEASUREMENT` — no overlay, no landmark list, or no face-free geometry reference. The evidence line names which.
- `PROPORTION_FAIL` — a measured value disagrees with the card. The evidence line names the landmark, the measured value, and the card value.
- `TOKEN_UNRESOLVED` — the compiler could not resolve a token. The evidence line names the token. No guess is made.
- `REJECTED_CHAIN` — a picture chained from a rejected picture. The evidence line names the rejected file. The batch stops.

*Also called:* normative template, body template, proportion gate, head-count check, first-picture rule.
