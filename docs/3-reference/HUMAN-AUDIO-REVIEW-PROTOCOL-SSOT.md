# Human Audio Review Protocol (Framework Master)

> **What this is:** A guide to sound review.
> **Why it exists:** Each choice must match the file heard.
> **How to use it:** Check the sound and its [provenance](../4-explanation/concepts/MADE-BY-RECORD.md).
> **Next step:** Build the review form from the cue list.

---

## 1. Review Lifecycle

`PREPARE -> PRESENT -> REVIEW -> SUBMIT -> VALIDATE -> RECORD -> APPROVE OR REQUEST REVISION`

1. **PREPARE:** Build the review workbench from the canonical asset manifest, beat/cue map, and audio provenance ledger.
2. **PRESENT:** Display each asset with an inline player, original-versus-current comparison (when an original exists), technical QA status, and provenance status.
3. **REVIEW:** The human reviewer listens and records an explicit creative decision (`approved_creative`, `needs_changes`, or `unsure`), optional reason codes, written notes, and (for looping assets) an optional loop-transition judgment.
4. **SUBMIT:** Export a structured JSON payload conforming to `schemas/human-audio-review.v1.schema.json` plus a plain-language Markdown handoff summary usable with any LLM or local script.
5. **VALIDATE:** Verify schema compliance, cue existence in the manifest, and exact `file_sha256` match against the current file on disk. Reject stale submissions.
6. **RECORD:** Append validated review rounds to the Runtime's canonical structured review record, preserving prior history without overwriting earlier rounds.
7. **APPROVE OR REQUEST REVISION:** Promote assets to formal `approved` status in the audio ledger only when **all** gates pass; otherwise keep as `candidate` and queue requested revisions.

---

## 2. Four Distinct Gates

1. **Creative Acceptance:** Human ear judgment (`approved_creative`, `needs_changes`, `unsure`). Never preselected.
2. **Technical QA:** Deterministic math/acoustic verification (`PASS` or `FAIL`) per `SOUND-DESIGN-AND-TYPOLOGY-SSOT.md`.
3. **Provenance Completeness:** Verified origin/source record (`sourceFile` non-null where required).
4. **Final Release Approval:** Formal `approved` state in the audio ledger. Requires:
   - `qaResult === "PASS"`
   - Exact `file_sha256` match
   - Complete required provenance
   - `creative_decision === "approved_creative"`

**Non-override rule:** A creative thumbs-up (`approved_creative`) MUST NEVER override a failed technical QA check or incomplete provenance.

---

## 3. File Identity & Staleness Rules

- Every review entry is bound to `(cue_id, file_sha256)`.
- If the file bytes on disk change after a review, the recorded `file_sha256` no longer matches:
  - The old review is **stale** and must be flagged as stale in the workbench.
  - Ingestion scripts must **reject** any submission whose `file_sha256` does not match the current file on disk.
  - Prior review history is preserved as an audit trail, never silently overwritten.

---

## 4. Accessibility & Workbench Usability Requirements

- **No autoplay:** Playback starts only on explicit human action.
- **Single active playback:** Starting one audio player pauses any other active player.
- **Keyboard & focus:** All controls (play/pause, seek, volume, loop toggle, decision buttons, reasons, submit) must be keyboard-accessible with visible focus indicators.
- **Reduced motion:** Respect `prefers-reduced-motion: reduce`.
- **Honest status separation:** Clearly distinguish active Framework pass/fail rules from informational telemetry (such as duration, LUFS, or spectral centroid when not active hard-fail rules).
