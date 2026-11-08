---
title: "Art run ledger and prompt audit"
doc_id: ref-art-run-ledger-and-prompt-audit
triadic_leg: diataxis
diataxis_mode: reference
canonical_path: docs/3-reference/ART-RUN-LEDGER-AND-PROMPT-AUDIT-SSOT.md
status: active
last_reviewed: 2026-11-08
canonical: true
---

# Art run ledger and prompt audit

**What this is:** The rule book for a ledger that tracks each picture try, the prompt, the anchors, the file hash, and the grade.

**Why it exists:** Tries get lost in chat. The next person then guesses and repeats the same miss.

**How to use it:** Look up a field in the tables below. The check script enforces the same rules.

**Next step:** Follow the steps in `docs/2-how-to/HOW-TO-RUN-AN-ART-LEDGER.md`.

---

## 1. What this file is for

This page is the field list for an art run ledger. The machine shape has one home: `schemas/art-ledger.v1.schema.json`. The check is `scripts/check-art-ledger.mjs`. This page says what each field means. It does not copy a second shape.

A ledger is a [made-by record](../4-explanation/concepts/MADE-BY-RECORD.md). It says which maker role ran, which anchors went in, and which file came out.

The work serves the [model-agnostic art style](../4-explanation/concepts/MODEL-AGNOSTIC-ART-STYLE.md). Prompts name light, cloth, and faces. They do not name one picture tool.

## 2. The file

| Field | What it holds |
|---|---|
| `_about` | Four plain lines: what, why, how, next. |
| `schema_version` | Always `art-ledger.v1` for this shape. |
| row key | The plate id. Lower case, digits, and hyphens. The key matches `plate_id`. |

A file may have no rows yet. That empty ledger is valid.

## 3. One row

| Field | What it holds |
|---|---|
| `plate_id` | Same text as the row key. |
| `scene_slug` | The scene this plate belongs to. |
| `aspect_ratio` | Frame shape as width:height, such as `2:3`. |
| `refs` | Three file paths: `atmosphere`, `subject_a`, `subject_b`. |
| `model` | A short maker role name. Never a web address. |
| `attempts_count` | The number of tries. It equals the history length. |
| `status` | The step the plate is on. See the list below. |
| `history` | The tries, in order. |

`refs.atmosphere` is the light and color. `refs.subject_a` is the first face. `refs.subject_b` is the second face. One slot does one job. Do not put a face in the light slot.

## 4. Status steps

A row moves one way only. Do not skip. Do not move back.

| Status | What is true |
|---|---|
| `pending` | The plate is named. History is empty. Anchors may be empty. |
| `prompt_ready` | The prompt and the three anchors are saved. No picture file yet. Each grade is `pending`. |
| `candidate` | The last try has a file path and a sha256 hash. The grade is not a pass. |
| `verified` | A different judge passed the last try. The path and the hash are set. |
| `wired` | The same as verified, and the story uses that file. |

`verified` and `wired` are a [quality gate](../4-explanation/concepts/GATE.md). A fail cannot pass the gate.

## 5. One try

| Field | What it holds |
|---|---|
| `attempt` | The try number. First is 1, then 2, with no gaps. |
| `prompt` | The words sent to the maker. |
| `candidate_path` | The picture file, or empty. A file path, not a web address. |
| `sha256` | 64 hex letters for that file, or empty. Set only when the path is set. |
| `grade` | `pending`, `pass`, or `fail`. |
| `failure_reason` | The physical miss when the grade is `fail`. Empty otherwise. |

Only the last try may pass. An older pass means someone patched an old file. Keep the old file. The next try is a [fresh render, not a patch](../4-explanation/concepts/FRESH-RENDER-NOT-A-PATCH.md).

## 6. Prompt audit

The ban list has one home: `x-banned-prompt-tokens` on the art ledger schema. The check reads it from there. The list follows the cartoon words in the style transfer rule book. Do not keep a second copy in code.

Those words pull hard black lines. Say what the cloth is, and say the edges are soft.

From `prompt_ready` on, all three anchor paths are filled in.

## 7. Who may grade

The maker does not grade its own work. A [second checker](../4-explanation/concepts/SECOND-CHECKER.md) sets `pass` or `fail`.

A pass means the face, the hair, and the skin match the anchors. That is an [on-model check](../4-explanation/concepts/ON-MODEL-CHECK.md). A face that does not match is off-model, and the grade is `fail`.

A fail names what you can see:

- edges: hard lines instead of soft edges
- distance: the people stand too far apart
- cloth: flat color instead of a weave
- wrist: a watch or ring on the wrong wrist
- face: hair, bone, or skin does not match

A reason shorter than a short phrase does not count. "Bad" is not a reason.

## 8. Rules that always hold

These are [rules the computer checks](../4-explanation/concepts/RULES-THE-COMPUTER-CHECKS.md). `scripts/check-art-ledger.mjs` fails the file when any rule breaks.

- The file matches the schema. An unknown field fails.
- The row key equals `plate_id`.
- `attempts_count` equals the number of tries.
- Try numbers run 1, 2, 3 with no gaps.
- A path and a hash are both set, or both empty.
- A fail has a physical `failure_reason`. A pass or a pending grade does not.
- `pending` has no tries. `prompt_ready` has no file yet. `candidate` has a file and is not a pass.
- `verified` and `wired` need a passing last try.
- The prompt has none of the banned cartoon words.
- No field holds a web address.

The check prints the row, why it failed, and one fix.

## 9. Two masters

[Two masters](../4-explanation/concepts/TWO-MASTERS.md) stay in step.

Master 1 is the story a reader sees. The ledger sits beside that story and records each plate's tries. The story file does not change until status is `wired`.

Master 2 is this repo. It holds the shape, this rule book, the how-to, and the check. No private names. Any story can copy the method.
