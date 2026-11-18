---
title: Continuity Issue Classes
doc_id: continuity-issue-classes
triadic_leg: reference
canonical_path: docs/3-reference/operator/CONTINUITY-ISSUE-CLASSES.md
status: active
last_reviewed: 2026-10-22
canonical: true
what: The four classes of continuity break that a story with panels must guard against.
why: Each visual issue gets one name, so a gate can report it and a fix has a place to start.
how: Find the class that fits the break you see, then use its fix line.
next: Read docs/4-explanation/decisions/ADR-003-continuity-gate-extensions.md to see the gate rule for each class.
---

# Continuity Issue Classes

The four canonical classes of visual continuity breaks. Every story
project inherits them from narrative-token-ssot. Any story with sequential panels
must guard against these.

---

## 1. Environmental Polarity Inversion

**Class tag:** `polarity`

**Definition:** A scene's declared `environment_polarity` (indoor or outdoor)
disagrees with its own visual description.

**Example fail:**
- `environment_polarity: "indoor"` but `visualDescription` contains "umbrella on a wet sidewalk"

**Example fail:**
- `environment_polarity: "outdoor"` but `visualDescription` contains "candlelit café booth"

**Severity:** FAIL. This is a hard gate. An image generator gets a visualDescription
that contradicts the declared environment. It will make a panel that cannot go
in the correct scene slot.

**Fix:** Split the scene. Correct the polarity declaration. Or rewrite the
visualDescription to match the environment.

---

## 2. Precipitation Contradiction

**Class tag:** `precipitation`

**Definition:** A scene's `visualDescription` references rain, mist, or wet surfaces
but its `visualGroundTruth` does not. Or rain appears in an indoor scene
with no explanation (e.g. rain streaming down a window).

**Example warn:**
- `visualDescription`: "Walking through the rain with an umbrella"  
- `visualGroundTruth`: "Two people walking on a dry sidewalk"

**Severity:** WARN. People often leave rain out of ground-truth descriptions
by accident. A warn asks the author to fix the gap.

**Fix:** Add rain or wet to visualGroundTruth. Or take it out of visualDescription.

---

## 3. Wardrobe Ownership Contradiction

**Class tag:** `wardrobe`

**Definition:** One character owns a garment (as declared in the wardrobe
registry or character-registry). That garment appears on a different character.
No transfer verb is written (`placed`, `set`, `gave`, `handed`, `draped`).

**Example warn:**
- Scene N: Theo wears his charcoal wool coat
- Scene N+1: Sam wears the charcoal wool coat, but no transfer is described

**Severity:** WARN. A wardrobe transfer can be a valid story beat. But the
author must write it. An unwritten transfer reads as an image continuity error.

**Fix:** Insert a transfer beat (Theo places the coat on Sam's shoulders).
Or remove the coat from the description of the character who does not own it.

---

## 4. Unguarded Screen Affordance

**Class tag:** `screen`

**Definition:** A scene has a phone, screen, iMessage thread, or other
handheld lit device in its prose or visual description. But it does not
declare a `screen_affordance` guard.

**The guard format:**

```json
{
  "screen_affordance": {
    "device": "iPhone 15 Pro Max",
    "sub_surface": "matte screen protector over black titanium bezel",
    "screen_is_lit": true,
    "screen_is_visible_to_reader": "yes | no",
    "note": "one sentence describing why the screen is or is not visible"
  }
}
```

**Why this matters:** AI image generators show "Canonical View Bias." They
turn the screen toward the camera so the viewer can read it. That forces the
character to stare at the blank back chassis. The guard locks the orientation.

**Severity:** WARN. This is informational only. It becomes a FAIL when the project opts
into strict mode.

**Fix:** Add a `screen_affordance` block to the scene record.

---

## Linter

The reference linter is `scripts/check-story-coherence.mjs`. Downstream projects
inherit these four classes. They write their own linter (e.g.
relator-app's `scripts/check-story-visual-coherence.mjs`).

Run it:

```bash
node scripts/check-story-coherence.mjs [--registry path/to/scenes.json] [--edition path/to/edition.json]
```

Exit code 0 means zero hard-fails. Warnings print to stderr but do not fail the build.
