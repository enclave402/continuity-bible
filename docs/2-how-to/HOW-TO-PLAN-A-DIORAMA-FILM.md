---
title: How to plan a diorama film with speech balloons
doc_id: how-to-plan-a-diorama-film
triadic_leg: diataxis
diataxis_mode: solve
canonical_path: docs/2-how-to/HOW-TO-PLAN-A-DIORAMA-FILM.md
status: active
last_reviewed: 2026-11-03
canonical: true
---

# How to plan a diorama film with speech balloons

Outcome: a short silent film, planned cut by cut. Every camera number, light, doll and prop is written once in a shot sheet. Every word is a balloon or caption in one copy file, laid over the picture as HTML. Every history line names a checked source. One command renders the shot list and the balloon page. The gate refuses a film that breaks a rule.

What this is: the method for a tilt-shift doll film. Real places are built as miniatures, with doll figures and no spoken voice. It uses the film fields of the [shot sheet](../3-reference/CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md). The worked example is `examples/film/origin-film/`, a film of 88.5 seconds in fifteen cuts.
Why it exists: several tools make a film from one plan (a still maker, a motion tool, a letterer). If each tool gets its own copy of the plan, the copies drift. If the words are painted into the frames, nobody can fix a typo. Nobody can translate a line or read it aloud with a screen reader.
How to use it: follow the five steps in order. Every command runs from the repository root.
Next step: copy `examples/film/origin-film/` to your own folder and replace its cast.

## 1. Give the film its own registry

A film is a story with its own cast. So it keeps its own `character-registry.json` inside its folder (the example: `examples/film/origin-film/character-registry.json`). Each doll is a `person` with a `look` and a [facial DNA](../3-reference/FACIAL-DNA-AND-CHARACTER-CONTINUITY-SSOT.md) card. Each tracked object (a phone, a pad, a toy) is a `prop`. A figure that speaks only in balloons never stands on the set. A coach avatar is one. It is `prose_only: true`, so the gate does not look for it in a shot.

The registry also declares one render surface for the film. It sets `medium: video` and `no_text: true`. No text means the words are never drawn into the picture. The balloon page carries them instead.

## 2. Write the copy file first

`copy/film.json` holds every line the viewer reads. There is one entry per balloon, thought, caption or title. Each has a `kind`. A balloon or thought also has a `speaker` as a token (`{{devin-okoro}}`). A line that states a year is a history line. It lists `source_keys`. Each key must exist in `research/SOURCES.json`. Only `scripts/research/verify.mjs` writes that file. So a history line cannot ship before its source is loaded and recorded.

## 3. Write the shot sheet

`shot-sheet.json` names the film as a whole in `edit` (frame rate, size, target runtime, reading speed in words a second, model scale). It names the looks in `grades` and the sets in `locations`. Then it gives each scene with its story day, light and shots. Each shot carries the camera: elevation, azimuth, height, lens, and the sharp band of a tilt-shift lens as `focus_plane` and `dof_falloff`. Each shot also carries the timing. It lists the dolls with their position, action, eyeline and what they hold. It lists the props on the set and the overlays. An overlay never holds words. It points at a line with `text_ref: "copy/film.json#<id>"`. It says when it appears and leaves.

Two staging rules the gate reads back to you:

- A prop whose registry role says it faces someone (a screen, a notebook, a pad) must have a staging line. That line says which way it is turned. It turns toward the doll who uses it, or cheats 45 degrees so the camera sees it too. This is the [who-is-using-it rule](../3-reference/AFFORDANCE-AND-DEICTIC-PROJECTION-STANDARD.md).
- Every doll in a shot has a [continuity card](../3-reference/CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md) for that story day in `cards.json`. A prop in a doll's hand is on that day's card. Or an earlier change handed it over.

## 4. Render, then read

```bash
node scripts/film-shot-list.mjs examples/film/origin-film
```

It writes `SHOT-LIST.md`. It has one block per cut: camera, focus band, light, grade, scale, staging, overlays with their words and sources. The camera height is also given as cm above the model set. It also writes `balloons.html`. That page holds the overlays as HTML and CSS, timed from the sheet. It has a Play control, a Skip link, a transcript, and a strip of every cut when the viewer prefers reduced motion. Before it writes, it checks every rule. The cuts must add up to the target and run 60 to 90 seconds. Every `text_ref` must resolve. A balloon must stay up long enough to be read at the sheet's reading speed. A thought must belong to a doll in the shot. The coach speaks only in a balloon. Every token must be a registry id. Every year must be cited. A failure names the cut and the fix.

The one visual rule of the balloon page: a coach line is the only balloon with a gold rim and the avatar chip. A doll's speech is a plain balloon with a tail. A thought is a dashed cloud with two small circles. A caption sits on a dark band in the lower third. Nothing else on the page is gold. So the eye learns the rule in one cut.

## 5. Keep it true with the gate

```bash
node scripts/film-shot-list.mjs examples/film/origin-film --check
node scripts/check.mjs --registry examples/film/origin-film/character-registry.json
```

The first fails when the shot list or the balloon page is older than the sheet. The second is the names gate on the film's own files. No typed name in the screenplay, the shot list, the copy or the page. Every doll and prop on a surface. `npm test` runs both on the example.

## What this does beyond the usual practice

A film shot list and a lettering script are standard tools. What is added here: the words are a data file the page reads. So captions are editable and accessible by construction. Every history caption is tied to a checked primary source before it can render. Reading time is computed, not guessed. The camera, the dolls and the props are checked against the same registry and cards as a still story. So a prop cannot change hands between cuts without a reason.
