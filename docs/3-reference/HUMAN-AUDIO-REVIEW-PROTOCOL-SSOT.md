# Human Audio Review Protocol (Framework Master)

> **What this is:** A guide to sound review.
> **Why it exists:** Each choice must match the file heard.
> **How to use it:** Check the sound and its [provenance](../4-explanation/concepts/MADE-BY-RECORD.md).
> **Next step:** Build the review form from the cue list.

---

## 1. Review Lifecycle

`PREPARE -> PRESENT -> REVIEW -> SUBMIT -> VALIDATE -> RECORD -> APPROVE OR REQUEST REVISION`

1. **PREPARE:** Build the review bench from the one asset manifest, the beat/cue map, and the provenance ledger.
2. **PRESENT:** Show each asset with a player on the page. Show the original next to the current file when an original exists. Show the QA state and the provenance state.
3. **REVIEW:** A human listens. They record one clear call (`approved_creative`, `needs_changes`, or `unsure`). They add reason codes if they want. They write notes. For looping assets they may add a loop-transition call.
4. **SUBMIT:** Export JSON that matches `schemas/human-audio-review.v1.schema.json`. Add a plain Markdown handoff note that any LLM or local script can read.
5. **VALIDATE:** Check the schema. Check the cue is in the manifest. Check `file_sha256` matches the file on disk now. Reject stale sends.
6. **RECORD:** Append each checked round to the runtime's one structured review record. Keep the old rounds. Never overwrite them.
7. **APPROVE OR REQUEST REVISION:** Set `approved` in the audio ledger only when **all** gates pass. If not, keep `candidate` and queue the fixes asked for.

---

## 2. Four Distinct Gates

1. **Creative Acceptance:** A human ear call (`approved_creative`, `needs_changes`, `unsure`). Never picked in advance.
2. **Technical QA:** Exact math and sound checks (`PASS` or `FAIL`), per `SOUND-DESIGN-AND-TYPOLOGY-SSOT.md`.
3. **Provenance Completeness:** A checked origin record (`sourceFile` set where required).
4. **Final Release Approval:** `approved` in the audio ledger. It needs:
   - `qaResult === "PASS"`
   - Exact `file_sha256` match
   - Complete required provenance
   - `creative_decision === "approved_creative"`

**Non-override rule:** A thumbs-up (`approved_creative`) must never beat a failed QA check. It must never beat missing provenance.

---

## 3. File Identity & Staleness Rules

- Every review entry is bound to `(cue_id, file_sha256)`.
- If the bytes on disk change after a review, the saved `file_sha256` no longer matches:
  - The old review is **stale**. The workbench must mark it stale.
  - Ingest scripts must **reject** any send where `file_sha256` does not match the file on disk now.
  - Old review history stays as a trail. It is never silently overwritten.

---

## 4. Accessibility & Workbench Usability Requirements

- **No autoplay:** Playback starts only when a human acts.
- **Single active playback:** Starting one player pauses any other player that is playing.
- **Keyboard & focus:** All controls must work from the keyboard. That covers play/pause, seek, volume, loop toggle, decision buttons, reasons, and submit. Focus must be visible.
- **Reduced motion:** Respect `prefers-reduced-motion: reduce`.
- **Honest status separation:** Show active Framework pass/fail rules apart from plain data. Data covers things like duration, LUFS, or spectral centroid when no hard rule uses them.
