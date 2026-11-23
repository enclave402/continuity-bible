---
title: "The Who-Is-Using-It Rule: Prop and Screen Orientation Standard"
doc_id: ref-who-is-using-it-prop-orientation
triadic_leg: diataxis
diataxis_mode: reference
canonical_path: docs/3-reference/AFFORDANCE-AND-DEICTIC-PROJECTION-STANDARD.md
status: active
last_reviewed: 2026-11-01
canonical: true
what: A rule that keeps hand-held tools and screens turned toward the person who uses them.
why: Image models turn phones and books around to face the camera. They look like backward signs.
how: Use the two plain tests for eye line and desk tables when you write prompts.
next: Check your scene pictures with node scripts/check-affordance.mjs.
aliases:
  - "[Deictic-Intrinsic Affordance Projection Standard]"
  - "[Prop Affordance and Staging Standard]"
  - "[Camera-Space Coordinate Projection Matrix]"
---

# The Who-Is-Using-It Rule: How to Keep Props, Phones, and Books Facing the Character

> **The [Amnesiac](../4-explanation/concepts/SELF-EXPLAINING-PART.md) Rule (Andrej Karpathy Standard):**  
> *"If a creator, buyer or new AI agent wakes up with no memory and lands on this page, they must know three things within thirty seconds. What failure this rule stops. Why it happens. How to write a prompt that never breaks it."*

---

## 1. What This Is
A character holds a phone. A character reads a book. A character writes a note in a story picture. The object must turn toward **them**. It must not face the camera like a backward billboard.

---

## 2. Why It Matters (The Mistake It Stops)
AI image tools draw a character with a phone or an open book. ChatGPT and DALL-E are two. The tool almost always makes a silly mistake:
* **The Backwards Phone:** It draws the phone screen and keyboard facing *us*. That means the audience. The character sits behind the phone. They type blind on the back of the case.
* **The Upside-Down Notebook:** It draws the writing and the bullet points right-side-up for *us*. The person across the table would then write upside-down. Their hand would sit under the line.

Tools belong to the person using them. A picture may ignore that person. It may do so to show the screen to us. Then the illusion breaks. The scene feels fake.

---

## 3. How to Use It (The Two Plain-English Tests)

Your scene may have a hand-held item. It may have an open page. Run these two tests:

### Test 1: The Eyeline Test (Phones and Screens)
* **The Question:** Can the character really see what they touch?
* **The Rule:** If a character looks at a phone or a tablet, the screen must point toward their eyes. 
* **If you want the audience to see the screen too (The Cheated-Out Turn):** Angle the phone half way, at a 45-degree angle. Then the character and the camera both see it. The top speaker must still point toward the character's chin. The bottom edge holds the keyboard. It sits between their thumbs.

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
* **The Rule:** A character sits across a desk from the camera. They write in a notebook. The notebook belongs to them. It does not belong to the viewer.
* **The Physics:**
  1. The top of the page, the page head, sits closest to the writer.
  2. The bottom of the page faces the camera.
  3. The handwriting flows from the writer's seat. So the person holding the camera across the table sees it **upside-down (flipped 180 degrees)**.
  4. The bullet points sit on the writer's left. They do not sit on the viewer's left.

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

These rules also help software engineers and vision-model linters. They map to older standards. Those standards come from physics, math and film:

* `[Intrinsic (Egocentric) Frame of Reference]`: The frame ($X_{\text{ego}}, Y_{\text{ego}}, Z_{\text{ego}}$) sits on the character's anatomical center. It follows their sightline ($\vec{V}_{\text{gaze}}$).
* `[Deictic (Allocentric) Frame of Reference]`: The frame ($X_{\text{cam}}, Y_{\text{cam}}, Z_{\text{cam}}$) sits on the camera sensor.
* `[Deictic Projection Error / Perspective Collapse]`: The failure mode where a generative model maps a thing's working face to the camera sensor. It should map it to the character's body frame instead.
* `[Affordance Inversion]`: When the controls (buttons, key pads, writing faces) point $180^\circ$ away from the person trying to use them. This breaks ecological affordance theory (Gibson / Norman), the study of what a thing invites you to do.
* `[Gaze-Normal Condition]`: The proof $\vec{V}_{\text{gaze}} \cdot \vec{N}_{\text{surface}} < 0$. It asks the character's gaze and the surface normal of a solid tool to point apart.
* `[Cheated-Out Staging / Three-Quarter Turn]`: The stage and film trick of angling a person or prop at $30^\circ$–$45^\circ$. Then the actor and the lens both see it. The plane does not go flat.
* `[Baseline Inversion]`: A type clash. Text seen from the far side of a desk puts the baseline above the letters. That forces the writer to write under the line.
* `[Leading vs. Trailing Margin Chirality]`: In Left-to-Right (LTR) writing, bullets sit at the leading margin. Seen from $180^\circ$, leading and trailing margins swap across the $Y$-axis.
* `[Codicological Head-to-Foot Asymmetry]`: A bound codex has a head and a foot. The head (spine headband and ribbon marker) must start on the side the reader opens.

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

### Template C: Phone Flat on a Table, Written in the Camera's View

Use this when a phone lies on a table in front of a person who faces the camera, and the reader should see what is on it.

**The rule:** describe what the lens sees, not what the person sees. "Turned toward her" is the person's frame. Image makers draw in the camera's frame, so that phrase gets turned to face the camera. Also called: frame-of-reference error, deictic projection error.

```text
[Character]'s phone lies flat on the table [where], big in the frame. On it, [what the screen shows].
As the camera sees it: the phone lies flat with its notch end nearest the camera and its charging-port end nearest [Character]'s hands.
Everything on the screen appears upside-down to the camera, like a note left on the table for them to read: every word, every emoji, every small round contact photo, and every picture. Every face on the screen is upside-down too, the same way as the letters: the top of each head points toward the camera and each chin points toward them.
The phone is turned around, not mirrored: seen from the camera, the incoming bubbles and their round contact photos hug the right edge of the screen, with the photos at the far right, and the top of the thread is nearest the camera.
```

**Do not write:**

- "Large and crisp" or "readable" about the screen. Those words are in the camera's frame and pull the screen around to face the lens.
- "The screen never faces the camera." Naming the mistake puts "screen" and "camera" side by side and invites it.

**What each line prevents (one story's tries, 2026-11-23):**

| Line | Failure it fixes | Seen |
|---|---|---|
| Notch end nearest the camera | Text flipped, but the port drawn at the notch end | 1 of 1 tries before the line |
| Every face upside-down too | Text flipped, but faces and photos left upright | 5 of 5 tries before the line |
| Turned around, not mirrored | The layout mirrored left-to-right instead of turned 180 degrees | 1 of 2 tries |

**Evidence level:** these counts were made by hand from one story's render log, with one image maker. They are not a study. With the first two lines, text and hardware were right in 3 of 3 tries. Run your own three tries before you rely on it. Outside evidence agrees with the camera-view rule. On 500 benchmark prompts, one widely used image maker placed objects correctly 94.76% of the time when the relation was written in the camera's view, and 24.35% when written in an object's own view (research finding `fsl-01`). Facing direction stays the hardest thing to correct (`fsl-02`), and words alone control orientation poorly, so expect several tries (`cco-01`).

**Template A note:** in the same story, one try of Template A (a held phone, cheated 45 degrees) came back with the screen square to the camera. One try proves little. Test it three times before you use it where the screen must face its owner.
