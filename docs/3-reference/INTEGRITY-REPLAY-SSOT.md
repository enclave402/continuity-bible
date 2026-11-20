---
title: Receipt replay and anti-fraud integrity
doc_id: ref-integrity-replay
triadic_leg: diataxis
diataxis_mode: reference
canonical_path: docs/3-reference/INTEGRITY-REPLAY-SSOT.md
status: active
last_reviewed: 2026-11-19
canonical: true
what: A saved picture receipt is real only if measuring the picture again gives the same numbers.
why: A typed-in number looks like a measurement. Replay is the only way to tell them apart without asking a person.
how: Run node scripts/gates/verify-receipt.mjs <receipt.json>. It re-measures the picture and compares.
next: Read the rules table below, then run npm run receipts:verify.
---

<!-- WHAT THIS IS: The fraud rules for verification receipts. Every number must come from pixels, and every receipt must be replayable. -->
<!-- WHY IT MATTERS (MONEY / SEO / SPEED): One fake receipt makes every receipt worthless. Replay turns honesty into a machine check, so nobody has to approve art by hand. -->
<!-- HOW TO USE IT (1 LINE): node scripts/gates/verify-receipt.mjs --all receipts -->
<!-- WHERE ITS DATA LIVES (COLLOCATION): scripts/gates/integrity-rules.json (tolerances, locks, codes) and scripts/gates/thresholds.v1.json (measurement thresholds). -->
<!-- WHERE ITS AUTH LIVES (ENV SSOT): scripts/gates/integrity.mjs is the only code that decides pass or fail. -->

# Receipt replay and anti-fraud integrity

## The one rule

A receipt may only say what the pixel engine measures right now. Any number that a person or an agent typed
will not match a fresh measurement, so replay rejects it. There is no approval step and no human gate.

## Why replay, and not more keywords

Static checks can be gamed. A fraudster can copy a passing receipt, nudge one number, and look real. Replay
removes that option: the engine reopens the picture, measures the same boxes, and compares every value.

## What each rule blocks

- `PROVENANCE_REPLAY_MISMATCH`: the recorded number, label or pixel box is not what the engine measures.
- `MISSING_PROVENANCE`: a check cannot say which function, tool, hashes and pixel box produced it.
- `SYNTHETIC_ECHO`: the picture is its own anchor, or many checks hold the same number.
- `THRESHOLDS_TAMPERED`: the thresholds file is not the version locked in `integrity-rules.json`.
- `ARTIFACT_CHANGED`: the picture changed after the receipt was written.
- `REGISTRY_CHANGED`: the [model sheet](../4-explanation/concepts/CHARACTER-CARD.md) or registry changed after the receipt was written.
- `SIDECAR_NOT_ACCEPTED`: a measurement file was supplied instead of measured pixels.
- `CHECK_INFLATION`: the receipt claims more checks than the rule allows.

## Where the limits live

All tolerances, limits, allowed function prefixes, locked hashes and error codes live in
`scripts/gates/integrity-rules.json`. No script may hardcode a tolerance. Changing a limit is a data change
in one git-visible file, so the review is a diff, not a hunt.

## What an amnesiac agent does first

1. Read `scripts/gates/integrity-rules.json`. It names every limit and code.
2. Run `npm run receipts:verify`. A receipt that fails replay is deleted, not repaired.
3. Run `node scripts/gates/check-portrait-vision.mjs <image> <registry> <character> <era>` to produce a new
   measurement, then mint the receipt from that output.
4. Never write a measurement by hand. The engine writes it or it does not exist.

## Known honest limit

The test pictures are drawn by code, not photographed. Replay proves the numbers match those pixels. It does
not prove a real person's photograph was measured, because none has been run through this gate yet.
