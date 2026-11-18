---
title: How to enforce story invariants and affordances
doc_id: how-to-enforce-story-invariants-and-affordances
triadic_leg: diataxis
diataxis_mode: solve
canonical_path: docs/2-how-to/HOW-TO-ENFORCE-STORY-INVARIANTS-AND-AFFORDANCES.md
status: active
last_reviewed: 2026-10-21
canonical: true
what: A guide to stopping four common AI story and art mistakes with rules.
why: AI brings back cut plot points and changes clothes, hair or props between pictures.
how: Add a rule, a lock or a check to your files, then run the check.
next: Read HOW-TO-LOCK-SIGNATURE-WARDROBES.md to lock what each lead wears.
---

# How to Enforce Story Invariants, Affordances, and Layered Wardrobe

When you write stories and make art with AI, four problems keep coming back:

1. **Plot Hallucinations**: You cut a plot point three days ago. The AI brings it back. For example, a dead pet approves of a new date.
2. **Backwards Phones**: The image shows a character looking at their phone. But the screen faces the viewer. The character stares at the blank metal back.
3. **Wardrobe Conflation**: The image shows a hooded pantsuit with bare legs under a long coat. Or the hood is missing.
4. **Angle Drift**: The character looks right from the front. Then they turn or get in a car. Their clothes, hair, or body change.

This guide shows how to use `narrative-token-ssot` to stop all four.

---

## 1. Stop AI From Re-Introducing Banished Plot Points (Story Invariants)

### Why this happens
Large language models love familiar tropes. Ask an AI to write a dinner scene. It may bring back a character who died. It may add back a talk you cut.

### How to solve it
Open `character-registry.json` and add a rule under `"invariants"`:

```json
{
  "invariants": [
    {
      "pattern": "approved of (Theo|\\{\\{theo-vance\\}\\})",
      "name": "Bob Barker approved of Theo",
      "why": "Bob Barker was not alive when Sam met Theo; Bob Barker never met Theo on their date."
    }
  ]
}
```

Now run your check command:

```bash
npm run check:invariants
```

If a file holds that banned line, the test stops at once. It shows the file and line number:

```text
❌ Story Invariant Violated! Found banished assertion:
  File: examples/story/scenes.json (line 84)
  Matched: "Bob Barker approved of Theo."
  Rule: Bob Barker approved of Theo
  Why: Bob Barker was not alive when Sam met Theo; Bob Barker never met Theo on their date.

FIX: Edit the file to remove or fix the sentence, or update your rule in character-registry.json.
```

---

## 2. Stop AI From Drawing Backwards Phones (Gaze-Affordance Decoupling)

### Why this happens
In computer vision, two things cause this bug:
- **Canonical View Bias**: AI models have seen millions of phone pictures. So they default to showing the screen toward the camera.
- **Gaze-Affordance Decoupling**: The character's eyes look down. But the screen points outward.

### How to solve it
You may ask an AI to draw a person looking at a handheld device. Use a front or 3/4 view. Then add these exact grounding tokens:

> *"back chassis facing camera, screen angled inward toward face"*

You can test your prompt with the affordance tool:

```bash
node scripts/check-affordance.mjs --check-prompt "Front medium shot of Sam looking down at her phone, back chassis facing camera, screen angled inward toward face."
```

If the prompt lacks those safety words, the tool warns you. You save tokens and credits.

```text
⚠️ Affordance Warning:
Prompt describes character looking at a phone without specifying "back chassis facing camera". High risk of AI backwards-screen generation.
```

### Check a whole folder of pictures at once

A good prompt lowers the risk. It does not remove it. After you make the pictures, check them all in one go.

1. Give each picture and the rubric (`node scripts/check-affordance.mjs --prompt`) to the vision AI you already use.
2. Save its JSON answer next to the picture. Name it after the picture: `ch01-p02.png` gets `ch01-p02.png.affordance.json`.
3. Run the batch check on the folder (or a pattern such as `"renders/ch01-*.png"`):

```bash
node scripts/check-affordance.mjs --batch renders/
```

```text
File          Device  Canonical view bias  Verdict  Reason
------------  ------  -------------------  -------  ------
ch01-p01.png  yes     no                   PASS     Back of the phone faces the camera; screen faces her.
ch01-p02.png  yes     yes                  FAIL     Screen faces the lens while she stares at the camera bump.

2 picture(s): 1 PASS, 1 FAIL.
FIX: redraw each FAIL with "back chassis facing camera, screen angled inward toward face" in the prompt.
```

The command exits 0 when every picture passes. A picture with no phone or tablet passes too. It exits 1 when any picture fails. So a build can stop on it. A picture with no saved answer is listed as `Not checked` and counts as a FAIL. Nothing passes without being looked at. If a command asks a vision AI for you, name it with `--inspector "<command>"` (or set `AFFORDANCE_INSPECTOR`). It gets each picture's path as its last arg. It prints the JSON answer. Add `--json` for the results as data.

---

## 3. Stop AI From Confusing Outfits (Layered Wardrobes)

### Why this happens
When you describe an outfit in one flat sentence like `"cream silk hooded pantsuit"`, the AI does not know what attaches to what. It may attach the hood to an inner blouse. It may give bare legs. It may make the pantsuit look like shorts.

### How to solve it
Break the outfit into distinct, physical layers. Use `wardrobe-and-props.v1.schema.json`:

```json
{
  "layers": {
    "outer": "Floor-grazing cream silk-satin long overcoat with dramatic drape, slightly shorter than pant hem",
    "hood_or_cowl": "Deep Renaissance cowl hood attached to overcoat collar, draped softly down the back shoulders",
    "top": "Plunging crossover wrap bodice in matching cream silk crepe",
    "bottom": "Fluid wide-leg palazzo trousers resembling a long skirt until movement separates legs",
    "footwear": "Black pointed-toe kitten heels with narrow gap between hem and shoe, continuous trouser drape with zero bare leg",
    "fabric_spec": "Heavyweight matte silk crepe with muted ivory satin inner lining"
  },
  "negative_tokens": [
    "bare leg",
    "exposed calf",
    "short coat",
    "detached hood"
  ]
}
```

Name the **outer coat and cowl hood** apart from the **inner bodice and palazzo pants**. Then the image generator knows the physical shape. It stops making bare-leg mistakes.

---

## 4. Multi-Angle Model Sheets (360-Degree Turnarounds)

### Why this happens
A single front anchor picture only shows the front. The AI will invent details when the character turns.

### How to solve it
In `character-registry.json`, declare a `turnaround` for key characters:

```json
"sam-hayes": {
  "name": "Sam",
  "turnaround": {
    "front": "site/assets/comp-sam-front.png",
    "back": "site/assets/comp-sam-rear-cowl.png",
    "profile_left": "site/assets/comp-sam-profile.png",
    "sheet": "site/assets/comp-sam-2061-turnaround-sheet.png",
    "notes": "Cowl hood attaches to outer coat collar only; palazzo trousers drape fully to kitten heel shoe line with zero exposed calf."
  }
}
```

Before you render costly final panels, make and check your [turnaround](../4-explanation/concepts/CHARACTER-CARD.md) model sheet. Then you have a baseline for all camera angles.

Once the entry has a `turnaround`, build the character's picture sheet to see it. The page opens with **Turnaround Model Sheet (360° Continuity Ground Truth)**, above the picture cards. Each view has its angle badge. Any view you have not made gets a "not drawn yet" card. Your notes show in full.

```bash
node scripts/sheet.mjs examples/anchor/embeddings.jsonl --character sam-hayes --out sheet.html
```

To try a turnaround before you record it, pass it with `--turnaround` (a JSON file, or the object itself in quotes). It wins over the registry entry. Paths in the registry are relative to the registry file. Paths in a `--turnaround` file are relative to that file.

|---

## 5. Catch Visual Coherence Breaks Between Panels (Story Coherence Linter)

### Why this happens
AI image generators do not recall the last panel. A scene set indoors is drawn as an outdoor shot. Rain in one panel is gone in the next. A coat moves from one character to another with no reason.

### How to solve it
Run the coherence linter:

```bash
node scripts/check-story-coherence.mjs
```

It checks four canonical issue classes (see `docs/3-reference/operator/CONTINUITY-ISSUE-CLASSES.md`):

1. **Environmental Polarity** — indoor description + outdoor visual (FAIL)
2. **Precipitation Contradiction** — rain/wet mismatch (WARN)
3. **Wardrobe Ownership** — garment on wrong character without transfer verb (WARN)
4. **Screen Affordance** — phone/screen without guard declaration (WARN)

The linter exits 0 for zero hard fails. Downstream projects (like relator-app) inherit these four classes in their own code.

---

## Summary of Commands

| What you want to do | Command |
|---|---|
| Check that no banished plot mistakes appear | `npm run check:invariants` |
| Check visual coherence across panels | `node scripts/check-story-coherence.mjs` |
| Check an image prompt for backwards-phone safeguards | `node scripts/check-affordance.mjs --check-prompt "<prompt>"` |
| Get the VLM vision rubric to inspect rendered panels | `node scripts/check-affordance.mjs --prompt` |
| Check a whole folder of rendered pictures for backwards phones | `node scripts/check-affordance.mjs --batch <folder or "pattern">` |
| See a character's turnaround views and notes above their pictures | `node scripts/sheet.mjs <embeddings.jsonl> --character <id> --out sheet.html` |
| Run all gates (names, tokens, art, story, invariants, docs) | `npm run verify` |
