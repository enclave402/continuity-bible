---
name: art-ledger
description: "Tracks each picture try in an art run ledger: the prompt, three anchor pictures, the file hash, and why a try failed. Use when you log picture tries or audit a prompt. Not for writing story dialogue."
---

# art-ledger
# ROLE: art run ledger clerk and prompt audit
# READS LIKE: start a ledger, log each try, record the physical miss, then let a different judge pass the picture
# COMPANION: same-art-style (for the three anchors and the cloth words), scene-continuity (for props and wrists), plan-gate (for done and receipts)
# DO NOT: never let the maker grade its own picture; never put a web address in the ledger; never delete an old try

# Art Run Ledger: Track Picture Tries Without Amnesia

**What this is:** The skill for an art run ledger and a prompt audit.

**Why it exists:** Picture tries get lost in chat, so the next try repeats the same miss.

**How to use it:** Start a ledger, log each try, and let a different judge grade the picture.

**Next step:** Run `node scripts/check-art-ledger.mjs --test`.

---

## 1. Start a ledger

Make one JSON file for the story. It holds `_about`, `schema_version` set to `art-ledger.v1`, and one row per plate. The row key is the plate id.

A new plate starts at `pending`. History is empty. The three anchor slots may be empty until you have files.

The shape lives in `schemas/art-ledger.v1.schema.json`. The check script reads that file. Do not copy the field list into a second place.

## 2. Log each try

Move the row one step at a time:

1. `pending` means the plate is named and no prompt is saved.
2. `prompt_ready` means the prompt and the three anchors are saved. No picture file yet.
3. `candidate` means the last try has a file path and a sha256 hash. The grade is not a pass.
4. `verified` means a different judge passed the last try.
5. `wired` means the story uses that passing file.

Do not skip a step. Do not move back.

Each history item stores `attempt`, `prompt`, `candidate_path`, `sha256`, `grade`, and `failure_reason`. Number tries 1, 2, 3. Keep every old try. A new miss gets a new file name. Do not paint over the old file.

## 3. Audit the prompt

Before `prompt_ready`, read the prompt out loud.

- Drop cartoon words. The ban list has one home: `x-banned-prompt-tokens` in the art ledger schema. It follows the style transfer rule book. Words such as comic book or ink line art pull hard black lines.
- Name real cloth and soft edges: wool weave, soft edges, warm window light.
- Point at three anchors only: `atmosphere` for light, `subject_a` for the first face, `subject_b` for the second face.
- Say which wrist a prop is on, in the body's own left and right, not the side of the screen.

The maker role name in `model` is a short label such as `picture-maker`. It is never a web address.

## 4. Record the physical miss

When the grade is `fail`, write a `failure_reason` that says what you can see. Use at least a short phrase. Name one of these:

- edges: hard black lines instead of soft edges
- distance: the two people stand too far apart
- cloth: flat color instead of a real weave
- wrist: a watch or ring on the wrong wrist
- face: hair, bone, or skin does not match the anchor

`pending` and `pass` keep `failure_reason` empty. A pass with a fail reason is a broken row.

## 5. A different judge, then wire

The tool that made the picture does not grade it. A different judge sets `pass` or `fail`.

Set `verified` only when the last try passed and the hash is filled in. Set `wired` only after that, when the story points at that file.

Then run:

```bash
node scripts/check-art-ledger.mjs path/to/ledger.json
```

The check fails with a line that names the row, why it failed, and the one fix. `node scripts/check-art-ledger.mjs --test` runs the built-in good and bad samples.

## Append-only: a past try never changes

Check that a change only adds tries:

```bash
node scripts/check-art-ledger.mjs --base <old ledger> --head <new ledger>
```

It fails when a past try is changed, a plate is removed, or a new try reuses an old picture's sha256. In a commit hook and in CI, use the ledger where the branch left main as the base, not the last commit. Then a hook that was skipped is still caught.

A new try needs its maker, its judge and a gate result for its exact file. A plate marked `verified` needs a passing gate result from a judge that did not make it. A try whose prompt was written after the picture is not a record; leave the prompt `unknown` instead.
