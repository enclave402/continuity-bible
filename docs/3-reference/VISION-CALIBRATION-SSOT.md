---
title: Vision calibration: how the gate learns its numbers
doc_id: ref-vision-calibration
triadic_leg: diataxis
diataxis_mode: lookup
canonical_path: docs/3-reference/VISION-CALIBRATION-SSOT.md
status: active
last_reviewed: 2026-11-19
canonical: true
---

# Vision calibration: how the gate learns its numbers

**What this is:** The rulebook for how the portrait vision gate finds a face, where it measures, and
where its limits come from.
**Why it exists:** Limits copied from drawn test pictures were wrong for photographs. Skin distance
scored 80 on a real photo of one man, and two photos of the same man scored as strangers. The gate was
honest but blind.
**How to use it:** Read this before changing any number in `scripts/gates/thresholds.v1.json`. Re-run
`node scripts/gates/calibrate-thresholds.mjs` instead of editing limits by hand.
**Next step:** Run `npm test` and `npm run verify`, then commit the receipt and the new hash.
**Governance:** continuity-bible framework [SSOT](../4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md).

ROLE: Single source of truth for face location, region geometry, and threshold calibration.
READS LIKE: A calibration certificate: what was measured, on which pictures, with which margin.
COMPANION: `thresholds.v1.json`, `check-portrait-vision.mjs`, `face-locate.mjs`, `prepare-image.mjs`,
`calibrate-thresholds.mjs`, `integrity-rules.json`.
DO NOT: Never hand-write a limit. Never measure a fixed slice of the frame. Never set an identity limit
without a different person to test against.

---

## The one rule

The gate measures pixels. It never guesses, and it never trusts a note.

Every number it compares against is either (a) measured in the same run, or (b) a limit computed from
real pictures by a script and locked by hash. If neither is true, the gate stops and says so.

---

## The pipeline, in order

```
delivery (jpg / jpeg / webp / heic / tiff / png)
   -> prepare-image.mjs      reads the real format from the first bytes, runs the converter named in data
   -> measureImage()         decodes PNG pixels, no sidecars
   -> face-locate.mjs        runs the detector named in data, returns a pixel box
   -> regions_from_face      cheek, eye band, hair, lower face as fractions of THAT box
   -> checks                 colour, texture, presence, identity, signature items, never-violations
   -> receipt                every measured value plus provenance
```

The important change: the face box is found first, then every region is a fraction **of the face**.
A fixed slice of the frame only works on a tall portrait crop. On a wide marketing shot it lands on
the background, which is exactly how a real photo scored a skin distance of 80.9.

---

## Where each setting lives

- `scripts/gates/thresholds.v1.json` — all limits, centroids, regions, formats and the detector command.
  This file is hashed and locked in `integrity-rules.json`. Edit it, then re-lock.
- `scripts/gates/integrity-rules.json` — `locked_thresholds` lists every allowed thresholds file by
  sha256. A file that is not on the list is rejected as tampered.
- `test/fixtures/vision/thresholds.test.json` — same limits, deterministic face locator, so tests run
  without OpenCV. It is locked separately and labelled TEST ONLY.
- `schemas/verification-receipt.schema.json` — the receipt shape, including the measured face boxes.

---

## Face location providers

The provider is data, not code. Any agent on any machine can swap it without touching logic.

- `command` — run `face_detection.command`, parse one line of JSON `{region:[x,y,w,h]}`.
  Production uses `python3 {here}/face-box.py {in}` (OpenCV Haar, largest face wins).
- `fixed_fraction` — read `face_fraction`. Deterministic. Tests only.
- `pixel_heuristic` — skin-coloured cells with texture, no model. A fallback, not a face detector.

If the named provider is missing, cannot run, or finds nothing, the gate raises
`NO_VISION_MEASUREMENTS` and stops. It does not fall back to a guess.

---

## Calibration: how a limit is born

Run:

```bash
node scripts/gates/calibrate-thresholds.mjs manifest.json --out calibration-receipt.json
```

The manifest names real pictures, never copies of them:

```json
{
  "registry": "/abs/path/model-sheet.json",
  "margin": { "max": 1.3, "min": 0.75 },
  "characters": {
    "founder": { "anchor": "/abs/anchor.png", "era": "2026",
                 "candidates": ["/abs/one.png", "/abs/two.png"] }
  },
  "impostors": [{ "path": "/abs/other-person.png", "note": "different person" }]
}
```

The maths is stated, not implied:

- a **maximum** limit = worst same-person value × `margin.max`
- a **minimum** limit = best same-person value × `margin.min`
- an **identity** limit = midpoint between the worst same-person score and the best different-person
  score. No different person supplied means no identity limit is proposed at all. A lock with no
  negative control is a decoration.

The receipt records the sha256 of every picture, the face box measured in each, the observed values,
the margin, and the arithmetic. The pictures stay where they are; the receipt proves which ones were used.

---

## The pixel limits in force (calibrated 2026-11-19, thresholds 1.1.0)

These values cover pixel-based color and texture checks only. The face-hash result below was not a valid identity measure and is superseded by the provider-neutral face-embedding contract in `FACE-EMBEDDING-CONTRACT.md`. No shared face-identity score is in force; each story must qualify its own selected model and score settings.

- `delta_e_skin_max` = **17.4** — worst same-person 13.404 × 1.3
- `hair_texture_stddev_min` = **12.5** — best same-person 16.64 × 0.75 (brightness spread in the hair band)

Probes (sha256 prefixes; full hashes are in the calibration receipt and in `thresholds.calibration`):

- founder, 1731×909, face box `[1302,129,216,216]` — `3ec6ec3a…`
- founder, 1200×630, face box `[903,91,147,147]` — `e4138876…`
- different person, 1536×1024, face box `[224,178,250,250]` — `b4b01d0a…`

Measured before and after, on the same two photographs of one man:

- skin distance: 80.9 and 44.1 → **13.4 and 13.3**

---

## Known limits of this calibration

- Two genuine probes and one impostor. Enough to separate these pictures, not enough to promise the
  same margin on new lighting. Add probes and re-run; do not nudge the number.
- The Haar detector needs a real, front-facing face. Flat cartoon art is not detected. That is a
  detector fact, not a gate bug.
- Hair texture is a brightness-spread measure. A flat fill scores zero. Real hair and drawn strands
  both score well above the floor.
- Hair colour is read from the darkest quartile of the hair band, so rim light and highlights cannot
  pull `black` towards `brown`.

---

## When something blocks

- `NO_VISION_MEASUREMENTS` — no readable pixels, no face, or no detector. The evidence line names which.
- `DRIFT_DETECTED` — a measured value disagrees with the declared canon. The picture is wrong, or the
  canon is. Both are decisions, neither is a gate failure to paper over.
- `THRESHOLDS_TAMPERED` — the thresholds file is not the locked one.
- `PROVENANCE_REPLAY_MISMATCH` — the receipt's number cannot be reproduced from the pixels.

---

## What to do when a new character arrives

1. Add the anchor picture and its sha256 to the registry, plus the declared attributes and the [model sheet](../4-explanation/concepts/CHARACTER-CARD.md).
2. Add the character's real pictures to a calibration manifest and run the calibration script.
3. Paste the proposed limits only if they hold for every character you care about; otherwise keep
   per-character regions in the model sheet and a shared limit in thresholds.
4. Re-lock the thresholds hash in `integrity-rules.json`.
5. Run `npm test` and `npm run verify`. Commit the receipt with the change.
