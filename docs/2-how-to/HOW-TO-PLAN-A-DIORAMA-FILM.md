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

Outcome: a short silent film, planned cut by cut, whose every camera number, light, doll and prop is written once in a shot sheet; whose every word is a balloon or caption kept in one copy file and laid over the picture as HTML; and whose every history line names a checked source. One command renders the shot list and the balloon page, and the gate refuses a film that breaks a rule.

What this is: the method for a tilt-shift doll film (real places built as miniatures, doll figures, no spoken voice) using the film fields of the [shot sheet](../3-reference/CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md). The worked example is `examples/film/origin-film/`, a film of 88.5 seconds in fifteen cuts.
Why it exists: a film is made by several tools (a still maker, a motion tool, a letterer) from one plan. If each tool gets its own copy of the plan, the copies drift. If the words are painted into the frames, nobody can fix a typo, translate a line or read it aloud with a screen reader.
How to use it: follow the five steps in order. Every command runs from the repository root.
Next step: copy `examples/film/origin-film/` to your own folder and replace its cast.

## 1. Give the film its own registry

A film is a story with its own cast, so it keeps its own `character-registry.json` inside its folder (the example: `examples/film/origin-film/character-registry.json`). Each doll is a `person` with a `look` and a [facial DNA](../3-reference/FACIAL-DNA-AND-CHARACTER-CONTINUITY-SSOT.md) card; each tracked object (a phone, a pad, a toy) is a `prop`. A figure that speaks only in balloons and never stands on the set, like a coach avatar, is `prose_only: true`, so the gate does not look for it in a shot.

The registry also declares one render surface for the film with `medium: video` and `no_text: true`. No text means the words are never drawn into the picture; the balloon page carries them instead.

## 2. Write the copy file first

`copy/film.json` holds every line the viewer reads, one entry per balloon, thought, caption or title, with a `kind` and, for a balloon or thought, a `speaker` as a token (`{{devin-okoro}}`). A line that states a year is a history line and lists `source_keys`; each key must exist in `research/SOURCES.json`, which only `scripts/research/verify.mjs` writes. So a history line cannot ship before its source has been loaded and recorded.

## 3. Write the shot sheet

`shot-sheet.json` names the film as a whole in `edit` (frame rate, size, target runtime, reading speed in words a second, model scale), the looks in `grades`, the sets in `locations`, then each scene with its story day, light and shots. Each shot carries the camera (elevation, azimuth, height, lens, the sharp band of a tilt-shift lens as `focus_plane` and `dof_falloff`), the timing, the dolls with their position, action, eyeline and what they hold, the props on the set, and the overlays. An overlay never holds words: it points at a line with `text_ref: "copy/film.json#<id>"` and says when it appears and leaves.

Two staging rules the gate reads back to you:

- A prop whose registry role says it faces someone (a screen, a notebook, a pad) must have a staging line that says which way it is turned: toward the doll who uses it, or cheated 45 degrees so the camera sees it too. This is the [who-is-using-it rule](../3-reference/AFFORDANCE-AND-DEICTIC-PROJECTION-STANDARD.md).
- Every doll in a shot has a [continuity card](../3-reference/CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md) for that story day in `cards.json`, and a prop in a doll's hand is on that day's card or was handed over by an earlier change.

## 4. Render, then read

```bash
node scripts/film-shot-list.mjs examples/film/origin-film
```

It writes `SHOT-LIST.md` (one block per cut: camera, focus band, light, grade, scale, staging, overlays with their words and sources; the camera height is also given as centimetres above the model set) and `balloons.html` (the overlays as HTML and CSS, timed from the sheet, with a Play control, a Skip link, a transcript, and a strip of every cut when the viewer prefers reduced motion). Before it writes, it checks every rule: the cuts add up to the target and run 60 to 90 seconds; every `text_ref` resolves; a balloon stays up long enough to be read at the sheet's reading speed; a thought belongs to a doll in the shot; the coach speaks only in a balloon; every token is a registry id; every year is cited. A failure names the cut and the fix.

The one visual rule of the balloon page: a coach line is the only balloon with a gold rim and the avatar chip. A doll's speech is a plain balloon with a tail; a thought is a dashed cloud with two small circles; a caption sits on a dark band in the lower third. Nothing else on the page is gold, so the eye learns the rule in one cut.

## 5. Keep it true with the gate

```bash
node scripts/film-shot-list.mjs examples/film/origin-film --check
node scripts/check.mjs --registry examples/film/origin-film/character-registry.json
```

The first fails when the shot list or the balloon page is older than the sheet. The second is the names gate on the film's own files: no typed name in the screenplay, the shot list, the copy or the page; every doll and prop on a surface. `npm test` runs both on the example.

## What this does beyond the usual practice

A film shot list and a lettering script are standard tools. What is added here: the words are a data file the page reads, so captions are editable and accessible by construction; every history caption is tied to a checked primary source before it can render; reading time is computed, not guessed; and the camera, the dolls and the props are checked against the same registry and cards as a still story, so a prop cannot change hands between cuts without a reason.
