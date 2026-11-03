---
title: "The Who-Is-Using-It Rule: Prop and Screen Orientation Standard"
doc_id: ref-who-is-using-it-prop-orientation
triadic_leg: diataxis
diataxis_mode: reference
canonical_path: docs/3-reference/AFFORDANCE-AND-DEICTIC-PROJECTION-STANDARD.md
status: active
last_reviewed: 2026-11-01
canonical: true
what: A rule that keeps handheld tools and screens turned toward the character who uses them.
why: Image models turn phones and books around to face the camera like backward signs.
how: Follow the two plain tests for eye line and desk tables when writing prompts.
next: Check your scene pictures with node scripts/check-affordance.mjs.
aliases:
  - "[Deictic-Intrinsic Affordance Projection Standard]"
  - "[Prop Affordance and Staging Standard]"
  - "[Camera-Space Coordinate Projection Matrix]"
---

# The Who-Is-Using-It Rule: How to Keep Props, Phones, and Books Facing the Character

> **The [Amnesiac](../4-explanation/concepts/SELF-EXPLAINING-PART.md) Rule (Andrej Karpathy Standard):**  
> *"If a creator, buyer, or new AI agent wakes up with zero memory and lands on this page, they must understand within thirty seconds what failure mode this rule stops, why it happens, and how to write a prompt that never breaks it."*

---

## 1. What This Is
This rule makes sure that whenever a character holds a phone, reads a book, or writes a note in a story picture, the object is turned toward **them**, not turned around to face the camera like a backward billboard.

---

## 2. Why It Matters (The Mistake It Stops)
When AI image generators (like ChatGPT or DALL-E) draw a character with a smartphone or an open notebook, the computer almost always makes a silly mistake:
* **The Backwards Phone:** It draws the phone screen and keyboard facing *us* (the audience), while the character sits behind the phone typing blind on the back of the case.
* **The Upside-Down Notebook:** It draws the handwriting and bullet points right-side-up for *us*, which means the person sitting across the table would have to be writing upside-down underneath the line.

In real life, tools belong to the person using them. If the picture ignores the person in the room just to show off the screen to the audience, the illusion breaks and the scene feels fake.

---

## 3. How to Use It (The Two Plain-English Tests)

Whenever you stage or prompt a scene with a handheld item or open document, run these two tests:

### Test 1: The Eyeline Test (Phones and Screens)
* **The Question:** Can the character actually see what they are touching?
* **The Rule:** If a character is looking at a phone or tablet, the screen must point toward their eyes. 
* **If you want the audience to see the screen too (The Cheated-Out Turn):** Angle the phone halfway (a 45-degree angle) so both the character and the camera can see it at the same time. The top speaker of the phone must still point toward the character's chin, and the bottom edge with the keyboard must sit naturally between their thumbs.

```text
CORRECT CHEATED-OUT PHONE GEOMETRY (Side View):

        Milo's Face [Eyes]
              \  (Gaze Vector)
               \
                v  [Top Notch]
                /| 
     [Screen]  / | [Phone Back]
              /  |
             /   |
   [Keyboard]    v
   [Milo's Thumbs]
         ^
         |  (Camera Sightline at 45 degrees)
       Camera
```

### Test 2: The Table Test (Notebooks, Letters, and Papers)
* **The Question:** Who opened the book?
* **The Rule:** If a character is sitting across a desk from the camera writing in a notebook, the notebook belongs to them, not to the viewer.
* **The Physics:**
  1. The top of the notebook page (the page header) is closest to the writer.
  2. The bottom of the notebook page faces the camera.
  3. The handwriting flows from the writer's seat—which means to the person holding the camera across the table, the handwriting appears **upside-down (flipped 180 degrees)**.
  4. The bullet points sit on the writer's left, not the viewer's left.

```text
CORRECT TABLETOP NOTEBOOK GEOMETRY (Top-Down Desk View):

                 [ Milo Sitting Here ]
         ====================================== (Far Edge of Desk)
         [ Top Margin / Page Headers / Head ]
         |  1. First Line of Milo's Notes   |
         |  2. Second Line                  |  <-- Text right-side-up to Milo
         |  3. Third Line                   |  <-- Text upside-down to Viewer
         [ Bottom of Page / Tail / Foot     ]
         ====================================== (Near Edge of Desk)
                 [ Camera / Viewer Here ]
```

---

## 4. Technical Index & Engineering Taxonomy (For SEO and Code Verification)

For software engineers, vision-model linters, and technical audits, the plain-English rules above map directly to established physical, mathematical, and cinematographic standards:

* `[Intrinsic (Egocentric) Frame of Reference]`: The coordinate system ($X_{\text{ego}}, Y_{\text{ego}}, Z_{\text{ego}}$) anchored to the character's anatomical center and sightline ($\vec{V}_{\text{gaze}}$).
* `[Deictic (Allocentric) Frame of Reference]`: The coordinate system ($X_{\text{cam}}, Y_{\text{cam}}, Z_{\text{cam}}$) anchored to the camera sensor.
* `[Deictic Projection Error / Perspective Collapse]`: The failure mode where a generative model maps an object's operational surface directly to the camera sensor rather than the character's body frame.
* `[Affordance Inversion]`: When interactive controls (buttons, keyboards, writing surfaces) face $180^\circ$ away from the actor attempting to actuate them, violating ecological affordance theory (Gibson / Norman).
* `[Gaze-Normal Condition]`: The geometric proof $\vec{V}_{\text{gaze}} \cdot \vec{N}_{\text{surface}} < 0$, requiring the character's gaze vector and the surface normal of an opaque tool to oppose each other.
* `[Cheated-Out Staging / Three-Quarter Turn]`: The theatrical and cinematographic technique of angling an actor or prop at an intermediate oblique vector ($30^\circ$–$45^\circ$) to allow simultaneous observation by both actor and lens without flattening the plane.
* `[Baseline Inversion]`: The typographic contradiction where text viewed from the opposite side of a desk places the baseline above the glyphs rather than beneath them, forcing the writer to write suspended beneath the line.
* `[Leading vs. Trailing Margin Chirality]`: In Left-to-Right (LTR) orthography, bullets anchor to the leading margin; viewing the page from $180^\circ$ swaps leading and trailing margins across the $Y$-axis.
* `[Codicological Head-to-Foot Asymmetry]`: The anatomical reality of a bound codex/notebook where the head (spine headband and ribbon marker anchor) must originate from the side opened by the reader.

---

## 5. Standard Prompt Templates

### Template A: Handheld Phone (Cheated for Audience View)
```text
[Character] sits facing forward, holding their smartphone in both hands with wrists resting on the table.
The phone is held tilted at an intentional 45-degree cheated angle between their chest and the camera lens, allowing the audience to see both [Character]'s lowered face and the screen display.
Intrinsic Orientation: The top edge of the phone points upward toward [Character]'s chin; the bottom edge rests naturally between their palms with both thumbs hovering over the lower keyboard area.
The illuminated screen is foreshortened in steep perspective reflecting the tilt, casting soft upward light onto their knuckles and jaw.
```

### Template B: Open Notebook Across a Desk
```text
An open leather notebook rests flat on the counter in the foreground. [Character] sits behind the notebook on the far side of the counter, leaning forward with their hands near the top edge.
Top-to-Bottom Codicological Alignment: The top binding edge and page headers face [Character] at the top of the frame; the bottom edge of the pages faces toward the camera.
Orthographic Reading Flow: Ruled lines and cursive handwriting are oriented right-side-up to [Character]'s seat across the counter. Viewed from across the table, the handwriting and bullet points appear inverted (flipped 180 degrees) relative to the camera lens, receding in perspective toward [Character]'s hands.
```
