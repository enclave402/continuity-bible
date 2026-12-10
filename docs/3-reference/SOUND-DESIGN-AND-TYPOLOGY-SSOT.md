# Sound Design & Typology SSOT (Framework Master)

> **What this is:** The Framework Master rulebook for sound design in the Continuity Bible.
> **Why it exists:** Keeps shared sound laws apart from story runtime files. Prompts, scripts, and docs then stay in sync.
> **How to use it:** Follow the 10-stage lifecycle below for every story typology.
> **Next step:** Map story beats to cues in the Runtime Master, then build from one Asset Manifest.

---

## 1. Boundary & Roles

- **Framework Master (this repo):** Owns the sound taxonomy, typology profiles, shared audio laws, generic schemas, QA rules, and [provenance](../4-explanation/concepts/MADE-BY-RECORD.md) rules. It holds no story titles, character names, story beats, or runtime paths.
- **Runtime Master (product repo):** Owns story profiles, beat-to-cue maps, build manifests, built files, and provenance ledgers.
- **Asset Manifest:** Sets the exact build inputs in one file that a machine can read.
- **Approved Asset Ledger:** Shows which files exist, passed the math checks, and earned a human OK.

---

## 2. Two Audio Tiers

### Tier A — Reader-Native UI Foley (Engine-Invariant)
- **Taxonomy roles:** `ui_advance`, `beat_reveal`, `pause_freeze`, `pause_unlock`, `biometric_threshold`, `dial_step`, `reward_open`, `mend_resolve`, `guide_stinger`.
- **Rule:** Keep these the same across every story typology. Use dry real textures (heavy cotton paper, damped wood keys, oiled watch brass). Ban phone clicks, toy pops, and bare sine beeps.

### Tier B — Typology Profile (Selects Sound Family)
- **Rule:** Stories with the same visual typology share one sound family, one harmonic rule, and one loudness cap.

| Typology ID | Visual Typology | Scale | Sound Family |
|---|---|---|---|
| `noir_diorama_mini` | Tactile Diorama | Short episodic chapter | Close-miked felt piano, solo cello, analog room air, precision brass. |
| `painterly_epic` | Painterly Cinema | Multi-act feature | Full strings, brass swells, deep hall space, recurring themes. |

---

## 3. Bounded 10-Stage Lifecycle

`DISCOVER -> CLASSIFY -> DEFINE -> GENERATE -> INGEST -> VALIDATE -> REVIEW -> APPROVE -> REGISTER -> CONSUME`

1. **DISCOVER:** Find the scene needs and any source audio already cleared.
2. **CLASSIFY:** Put each cue in Tier A (`reader_native`) or in a Tier B typology profile.
3. **DEFINE:** Write exact prompts, models, and targets in one Asset Manifest.
4. **GENERATE:** Make candidate files. Match them to the manifest LUFS and true-peak targets.
5. **INGEST:** Hash prompts and files into the provenance ledger as `candidate`.
6. **VALIDATE:** Run exact `ffprobe`/`ffmpeg` math checks: format, channels, length, LUFS, true peak, silence, loop seam, and reference match.
7. **REVIEW:** A human ear check, for feel and tone only.
8. **APPROVE:** Move assets that pass and were reviewed to `approved` in the ledger.
9. **REGISTER:** Record the final ledger state and the QA receipt.
10. **CONSUME:** Runtime loads only cues the manifest defines and the ledger approves.

---

## 4. Technical & QA Policies

- **Web Master Target:** `-18.0 LUFS` summed output, `-1.0 dBTP` max peak, `>= 44100 Hz` sample rate.
- **Loop Seam Tolerance:** A looping bed must stay within `<= 3.0 dB` RMS from its first `250 ms` to its last `250 ms`.
- **Schema Scoping (`cinematic-audio.v1.schema.json`):** `algorithmic_generation_ban: true` is required when `source_mode` is `human_composed`. Tracked AI builds use `tracked_ai_generated` or `hybrid`. Those need the full prompt and file provenance.

---

## 5. Provider Routing, Library-First SFX & Rights

- **Music & Score (`Suno`):** First source for character themes, motifs that return, beds, and mood versions. Prefer adapting a theme you own (Cover, Extend, Remix, Edit). Keep its core melody, harmony, and rhythm. Do not rebuild from scratch.
- **Voice (`ElevenLabs`):** Mainly for character dialogue, narration, and spoken story. Not the default for music.
- **Standalone SFX (Library-First):** Check runtime assets first. Then check the local SFX packs and the ones you can download. Only then make a custom effect. Never pay to build what a pack already holds.
- **Procedural Web Audio:** Only for UI feedback. It never stands in for a score.
- **Provenance & Commercial Rights:** Never overwrite a first composition. Record the parent track or source ID, the change made, the date, the model, the credit rules, the file SHA-256, and the right to sell. Check that right against the plan that was live when the track was made. Mark `unknown` if you cannot check, and block release until it is fixed.
