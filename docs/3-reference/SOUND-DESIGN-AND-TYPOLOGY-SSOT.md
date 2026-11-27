# Sound Design & Typology SSOT (Framework Master)

> **What this is:** The Framework Master rulebook for sound design in the Continuity Bible.
> **Why it exists:** Keeps reusable sound laws separate from story runtime files so prompts, scripts, and docs stay in sync.
> **How to use it:** Follow the 10-stage lifecycle below for every story typology.
> **Next step:** Map story beats to cues in the Runtime Master, then build from one Asset Manifest.

---

## 1. Boundary & Roles

- **Framework Master (this repo):** Owns sound taxonomy, typology profiles, reusable audio laws, generic schemas, QA policies, and [provenance](../4-explanation/concepts/MADE-BY-RECORD.md) rules. Contains zero story titles, character names, story beats, or runtime paths.
- **Runtime Master (product repo):** Owns story profiles, beat-to-cue mappings, generation manifests, generated files, and provenance ledgers.
- **Asset Manifest:** Defines exact generation inputs in one machine-readable file.
- **Approved Asset Ledger:** Proves which files exist, passed math QA, and earned human approval.

---

## 2. Two Audio Tiers

### Tier A — Reader-Native UI Foley (Engine-Invariant)
- **Taxonomy roles:** `ui_advance`, `beat_reveal`, `pause_freeze`, `pause_unlock`, `biometric_threshold`, `dial_step`, `reward_open`, `mend_resolve`, `guide_stinger`.
- **Rule:** Keep these identical across all story typologies. Use dry physical textures (heavy cotton paper, damped wood keys, oiled watch brass). Ban phone clicks, toy pops, and bare sine-wave beeps.

### Tier B — Typology Profile (Selects Sound Family)
- **Rule:** Stories sharing a visual typology share one sound family, harmonic discipline, and loudness ceiling.

| Typology ID | Visual Typology | Scale | Sound Family |
|---|---|---|---|
| `noir_diorama_mini` | Tactile Diorama | Short episodic chapter | Close-miked felt piano, solo cello, analog room air, precision brass. |
| `painterly_epic` | Painterly Cinema | Multi-act feature | Full strings, brass swells, deep hall space, recurring themes. |

---

## 3. Bounded 10-Stage Lifecycle

`DISCOVER -> CLASSIFY -> DEFINE -> GENERATE -> INGEST -> VALIDATE -> REVIEW -> APPROVE -> REGISTER -> CONSUME`

1. **DISCOVER:** Identify scene needs and existing cleared source audio.
2. **CLASSIFY:** Assign each cue to Tier A (`reader_native`) or a Tier B typology profile.
3. **DEFINE:** Write exact prompts, models, and targets in one Asset Manifest.
4. **GENERATE:** Create candidate files and normalize to manifest LUFS and true-peak targets.
5. **INGEST:** Hash prompts and files into the provenance ledger as `candidate`.
6. **VALIDATE:** Run deterministic `ffprobe`/`ffmpeg` math QA (format, channels, duration, LUFS, true peak, silence, loop seam, reference integrity).
7. **REVIEW:** Human ear check for emotional fit and dramatic tone only.
8. **APPROVE:** Promote passing, reviewed assets to `approved` in the ledger.
9. **REGISTER:** Record final ledger state and QA receipt.
10. **CONSUME:** Runtime loads only manifest-defined, ledger-approved cues.

---

## 4. Technical & QA Policies

- **Web Master Target:** `-18.0 LUFS` summed output, `-1.0 dBTP` max peak, `>= 44100 Hz` sample rate.
- **Loop Seam Tolerance:** Persistent looping beds must have `<= 3.0 dB` RMS difference between first `250 ms` and last `250 ms`.
- **Schema Scoping (`cinematic-audio.v1.schema.json`):** `algorithmic_generation_ban: true` is required when `source_mode` is `human_composed`. Tracked AI-assisted builds use `tracked_ai_generated` or `hybrid` with full prompt/file provenance.

---

## 5. Provider Routing, Library-First SFX & Rights

- **Music & Score (`Suno`):** Primary source for character themes, recurring motifs, cinematic beds, and atmospheric adaptations. Prefer adapting existing character themes (Cover, Extend, Remix, Edit) while preserving core melodic/harmonic/rhythmic identity rather than regenerating from scratch.
- **Voice (`ElevenLabs`):** Reserved primarily for character dialogue, narration, and spoken storytelling — not default music generation.
- **Standalone SFX (Library-First):** Check existing Runtime assets, local bundled SFX libraries, and downloadable SFX libraries before generating custom effects. Never trigger paid generation when a task only calls for retrieving an existing library asset.
- **Procedural Web Audio:** Limited to functional UI feedback; never a substitute for cinematic score.
- **Provenance & Commercial Rights:** Never overwrite original compositions. Record parent track/source ID, derivative operation, creation date, model, attribution requirements, file SHA-256, and commercial-use status (verified against the subscription/plan active when the track was created; mark `unknown` if unverified and block release approval until resolved).
