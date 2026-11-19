---
title: "How to run an art ledger"
doc_id: how-to-run-an-art-ledger
triadic_leg: diataxis
diataxis_mode: solve
canonical_path: docs/2-how-to/HOW-TO-RUN-AN-ART-LEDGER.md
status: active
last_reviewed: 2026-11-08
canonical: true
---

# How to run an art ledger

**What this is:** A short guide to track each picture try so the prompt and the fail reason are not lost.

**Why it exists:** Chat logs forget why a picture failed. The next try then starts from nothing.

**How to use it:** Make one ledger file. Log each try. Run the check before you use the picture.

**Next step:** Read the field list in `docs/3-reference/ART-RUN-LEDGER-AND-PROMPT-AUDIT-SSOT.md`.

---

## Before you start

You need a plate id, a scene slug, and three anchor pictures. Slot 1 is the light. Slot 2 is the first face. Slot 3 is the second face. The style transfer rule book says what each slot may show.

The ledger is a [made-by record](../4-explanation/concepts/MADE-BY-RECORD.md). It writes down how the picture was made.

## Step 1. Start the file

Make a JSON file in the story folder. Name it by the story, not by a person. Put these lines in it:

- `_about` with what, why, how, and next.
- `schema_version` set to `art-ledger.v1`.

Add one row. The key is the plate id, such as `plate-01`. Set `status` to `pending`, `attempts_count` to `0`, and `history` to `[]`. Leave the three ref paths empty until you have the files.

Set `model` to a short role name such as `picture-maker`. Do not paste a web address.

## Step 2. Save the prompt

Fill `refs.atmosphere`, `refs.subject_a`, and `refs.subject_b` with file paths.

Add history item 1. Paste the prompt. Leave the path and the hash empty. Set `grade` to `pending` and leave `failure_reason` empty. Set `attempts_count` to `1` and `status` to `prompt_ready`.

Read the prompt before you run it.

- Drop cartoon words such as comic book or ink line art. The full ban list lives on the schema, under `x-banned-prompt-tokens`.
- Name real cloth and soft edges.
- Say which wrist a prop is on, using the body's own left and right.

This is the [model-agnostic art style](../4-explanation/concepts/MODEL-AGNOSTIC-ART-STYLE.md). The words should work on any picture tool.

## Step 3. Save the file and the hash

When a picture comes back, do not overwrite an old file. Save a new file. Put its path in `candidate_path`. Put the sha256 hash in `sha256`. Set `status` to `candidate`.

If the picture is the first try and you already see a miss, set `grade` to `fail` and write the reason now. If you have not looked yet, leave `grade` as `pending` until the judge runs. A pending grade still needs the path and the hash once the file exists, so move to `candidate` first.

## Step 4. Let a different judge grade it

The tool that made the picture does not grade it. A [second checker](../4-explanation/concepts/SECOND-CHECKER.md) looks at the file.

Use the [on-model check](../4-explanation/concepts/ON-MODEL-CHECK.md) for the face, the hair, and the skin. Use the [quality gate](../4-explanation/concepts/GATE.md) in the style rule book for edges, distance, cloth, and wrists.

If it fails, set `grade` to `fail`. Write a `failure_reason` you can see: harsh edges, a wide gap, flat cloth, a wrong wrist, or a face that is off-model.

If it passes, set `grade` to `pass`, clear `failure_reason`, and set `status` to `verified`.

## Step 5. Try again without covering the old file

Keep the failed try in `history`. Add the next try as a [fresh render, not a patch](../4-explanation/concepts/FRESH-RENDER-NOT-A-PATCH.md). Change the prompt to name the miss. Save a new file. Only the last try may pass.

When the story uses that file, set `status` to `wired`.

## Step 6. Run the check

```bash
node scripts/check-art-ledger.mjs path/to/ledger.json
```

A good file prints `art ledger: pass`. A bad file prints the row, why it failed, and one fix. Do not use the picture until the check passes.

To see the built-in good and bad samples:

```bash
node scripts/check-art-ledger.mjs --test
```

To check that a change only adds tries, compare the old file with the new one:

```bash
node scripts/check-art-ledger.mjs --base old-ledger.json --head ledger.json
```

It fails when a past try is changed, a plate is removed, or a new try reuses an old picture's sha256. Run it in your commit hook with the last committed ledger as the base. A plan that gates its art work this way is in [How to gate a plan](HOW-TO-GATE-A-PLAN.md).
