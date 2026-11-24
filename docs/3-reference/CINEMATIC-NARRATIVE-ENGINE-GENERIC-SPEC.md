---
what: A guide for the motion comic engine.
why: So anyone can build a web comic that moves, with no story text locked in.
how: Read this page to learn the stage math, motion laws, and sound rules.
next: Run npm run verify to check your work.
---

# Cinematic Narrative Engine (framework)

> **ROLE:** Reference. The durable, LLM-agnostic framework for building kinetic comic readers and interactive visual stories.
> **READS LIKE:** Plain English for an eighth grader. Explains all technical terms when first used.
> **HARD INVARIANT:** Contains ZERO story content, ZERO character names, ZERO plot beats, and ZERO dialogue. All examples use abstract names like `entity-01` and `scene-alpha`.

---

## 1. What This Framework Does

The **Cinematic Narrative Engine** is a reusable web engine. It turns still pictures, text, and sound into a smooth, interactive movie-like experience in the browser.

### The Two Masters Rule
1. **The framework repo (this repo):** Owns the math, layout rules, state machines, audio mixing rules, and data shapes (JSON schemas). It has no story data.
2. **The story repo (for example `relator-app`):** Owns the living characters, plot, dialogue, original music files, and website branding. It imports this framework and fills in the story.

The [two masters](../4-explanation/concepts/TWO-MASTERS.md) have no rank.

```
┌────────────────────────────────────────────────────────────────────────┐
│                   CONTINUITY BIBLE (FRAMEWORK REPO)                    │
│                                                                        │
│   • Universal JSON Schemas (data shapes)                               │
│   • Multi-Plane Parallax Math (0.3x background, 1.0x subject, 1.2x UI) │
│   • Audio Stem Coordinator & Ducking Rules                             │
│   • Choice-Branching Logic                                             │
│   • Verification & Test Gates                                          │
│                                                                        │
│   STRICT RULE: Mechanics only. Zero story content.                     │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Publishes versioned schemas
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   STORY RUNTIMES (STORY REPOS)                         │
│                                                                        │
│   • Supplies real characters using tokens: {{id}}                      │
│   • Supplies real scenes, voice clips, original music, and choices     │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Five Core Rules of the Engine

Every story that runs on this engine follows five simple rules:

### Rule 1: The 75/25 Screen Budget
* **Art Stage (75% of screen height, `75dvh`):** Reserved for pictures, character cutouts, camera motion, and effects.
* **Text & Controls Stage (25% of screen height, `25dvh`):** Reserved for words, buttons, and dials.
* **Why:** Text must never cover the character or action in the art stage.

### Rule 2: Word Budgets & Reading Speed
* **One Balloon Limit:** No single speech or thought balloon may have more than **12 words**.
* **One Beat Limit:** The total words on screen at one time cannot exceed **45 words**.
* **Grade 8 Rule:** All words must pass [Flesch-Kincaid](../4-explanation/concepts/READING-GRADE.md) Grade 8.0 or below.
* **Display Time Math:** Readers should never feel rushed. Display time gives at least 2.5 seconds, calculating speed at 200 words per minute:
  $$T_{\text{display\_ms}} = \max\left(2500, \frac{\text{word\_count}}{200} \times 60 \times 1000\right)$$

### Rule 3: 2.5D Parallax Motion
Parallax is the visual trick where closer objects move faster than distant objects when the camera moves. The engine tracks pointer or touch position from `-1.0` to `+1.0` and moves three layers:
* **Background Layer:** Moves slowly at `0.3x` speed (distant walls, streets, sky).
* **Midground Layer:** Moves at regular `1.0x` speed (the main character cutout).
* **Foreground Layer:** Moves fast at `1.2x` speed with spring damping (floating dialogue balloons).

### Rule 4: The Five Motion States
All scene transitions, rewards, and mechanical movements must use one of five basic motions:
1. `step_forward`: Move straight ahead into focus.
2. `rise`: Move up or fade into view from rest.
3. `settle`: Softly bounce to a stop (scale down from 102% to 100%).
4. `lock`: Snap firmly into place with a crisp border tap.
5. `mend`: Glow along a line to show healing or connection.

### Rule 5: Audio Stems & Dynamic Ducking
* **Stems:** Multi-track audio split into separate parts (music lead, bass, room sound, footstep Foley, vocal cues).
* **Original Music:** The framework only uses original composer files. Never generate artificial music.
* **Dynamic Ducking:** Ducking means lowering the background music volume when someone speaks. When a spoken voice cue plays, the music automatically drops by **-8 dB** so words are crystal clear.
* **Silent Balloons:** Thought balloons emit no voice sound, keeping the scene quiet for internal reflection.

---

## 3. Canonical Schemas

The engine data structures are stored as standard JSON Schemas in `schemas/`:

1. `cinematic-timeline.v1.schema.json`: Controls the order of shots, camera paths, and time limits.
2. `cinematic-shot.v1.schema.json`: Controls individual 3-plane layers, zoom levels, and focus points.
3. `cinematic-audio.v1.schema.json`: Controls stem tracks, volume levels, loop points, and ducking nodes.
4. `branching-graph.v1.schema.json`: Controls player choices, score changes, and story pathways.
5. `narrative-scene.v1.schema.json`: Controls scene setup, setting tags, and beat breakdowns.
6. `narrative-structure.v1.schema.json`: Controls the top-level collection of acts and chapters.
7. `asset-provenance.v1.schema.json`: Records SHA256 file hashes to prove where media came from.

---

## 4. How to Resume or Test This Work

Any agent or developer starting fresh can run these commands from the repository root:

```bash
# 1. Run all tests and schema checks
npm run verify

# 2. Check schema files directly
node scripts/check-schemas.mjs
```

Everything needed to understand, test, and build this engine is written directly in this document and the schemas folder.
