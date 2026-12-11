---
title: Continuity issue classes
doc_id: ref-continuity-issue-classes
triadic_leg: diataxis
diataxis_mode: lookup
canonical_path: docs/3-reference/CONTINUITY-ISSUE-CLASSES.md
status: active
last_reviewed: 2026-10-17
canonical: true
what: The kinds of continuity issue found in production, and how each one is stopped.
why: A gate goes silent when a mistake has no listed class to catch it.
how: Read the issue class that fits your bug and use its mechanism.
next: Add any new failure class to this list with its test.
---

# Continuity issue classes

Eight ways a character-and-continuity system goes silent. They came from real use of this registry on 2026-10-17. They are written here so any project can check itself. Each class names the symptom. It says why the fault happens. It gives the mechanism here that answers it. It says how to adopt it. The registry declares each mechanism. None of them hardcodes a project's data. Decision record: [ADR-003](../4-explanation/decisions/ADR-003-continuity-gate-extensions.md).

| # | Class | Mechanism |
|---|---|---|
| 1 | Prose data the gate never reads | `token_sources` globs + `scripts/render.mjs` + coverage report |
| 2 | One field living in two files | `surfaces[].forbid_keys` |
| 3 | An object found by substring, not by id | `kind: "prop"`, `props: [id]`, `prompt_tokens` on the entry |
| 4 | An attribute left to "the prompt writer picks" | contextual `forms` picked by the unit's field |
| 5 | Records of different kinds forced through one template | a `kind` discriminator per record; one template per kind |
| 6 | A label that contradicts its own text | `surfaces[].exclusive_markers` |
| 7 | A gate that covers one file of a family | `coverage` (unclassified files are reported) |
| 8 | Dated output failing after a rename | `records` + rendering, by design |
| 9 | Bilateral Hand-Action Decoupling | Explicit lateral limb assignment in action prompts (`worn_on: LEFT_WRIST_ONLY`) |
| 10 | Backstage-to-Public Leakage | Decouple internal steering prompts from public DOM/alt (`SURFACING-ETHOS`) |
| 11 | Cross-Lane VBL Contamination | Lane-based keyword linter & AST invariant gate (bar Lane 2/3 tokens in Lane 1) |
| 12 | False Delete/Replace on Additions | Strict Additive Expansion Law; schema expansion over deletion |
| 13 | Text-Visual Semantic Divergence | Cross-modal semantic concordance gate & 100-word density ceiling (`CROSS-MODAL-SEMANTIC-CONCORDANCE.md`) |

## 1. Prose data the gate never reads

**Symptom.** Run notes, session notes, runbooks or export lists carry written-out names. A rename leaves them out of date. Nothing warns you.

**Why.** No one listed them. The script that writes them copies notes straight into built files.

**Mechanism.** List them under `token_sources` (globs are allowed). Then a written-out name fails the check. The error gives you the token to write. Render them to built output with `node scripts/render.mjs <src> --out <dest>`. Inside a generator, use `loadNames(root).resolveTokens`. Built output may hold names. The source holds tokens. The coverage report (class 7) catches the next file like this. It does so before anyone lists it.

## 2. One field living in two files

**Symptom.** A scene's description exists in the scene registry. It exists again in the art manifest. An edit lands in one. The other describes the old image.

**Why.** The second copy was easy. The builder could have read the first.

**Mechanism.** The builder reads the owner. The registry forbids the copy. This line sits on the manifest's surface: `forbid_keys: [{ "key": "visualDescription", "owner": "examples/scenes.json" }]`. The gate fails any entry that still holds it.

## 3. An object found by substring, not by id

**Symptom.** A prompt compiler prints a prop's look only when the prop's name appears in the scene text. The text says "the four things". The prop is named "the four earned tools". The line never fires. After a restage the prop's tokens are wrong. No error is raised.

**Why.** Matching prose is a guess. Ids are a contract.

**Mechanism.** The prop is a registry entry (`kind: "prop"`, `prompt_tokens`, `negative_tokens`). The scene lists it under `props: ["<id>"]`, the same way it lists its cast. The gate resolves each id. The compiler prints what the entry says. Nothing matches names in prose.

## 4. An attribute left to "the prompt writer picks"

**Symptom.** A prop or companion may change mood, look or state by life stage or story day. The card states this in prose. The card says the writer chooses. Nothing compiles it. Every prompt gets the default.

**Why.** The scene already had the field that picks. No rule mapped it to the variant.

**Mechanism.** Use a contextual form: `forms.attitude = { "by": "stage", "values": { "childhood": "...", "adult": "...", "default": "..." } }`. The scene's own `stage` picks the text when `{{brass-key:attitude}}` is resolved. A missing match with no default fails the build. The error names the field. Sometimes the field lives one level up, on a story day's stage. The builder then copies that one value onto the scene before it resolves. The gate's exclusive markers (class 6) keep the copy honest.

## 5. Records of different kinds forced through one template

**Symptom.** A fixes file holds face edits by tool. A full restage of a master has no template. Its record is hand-written once. Nothing checks it.

**Why.** The record schema had no discriminator, no field that says what kind it is. The template had no branch.

**Mechanism.** Give each record a `kind` from a listed set (`face`, `restage`, ...). The template branches on it. The gate checks the enum and each kind's required fields. Here the registry's `known` and `anchor` records show the shape. Each is a typed object with required keys. A schema checks it. None is free prose. A restage record takes the scene's description (read from its owner, class 2) and the compiled continuity block. So it is built like every other record.

## 6. A label that contradicts its own text

**Symptom.** A story day is labelled "an evening at home". Its scene's description says morning daylight. Two people edited both by hand. No gate compares them.

**Why.** The label implies a vocabulary. Nobody declared it.

**Mechanism.** `exclusive_markers` on the scenes surface: `{ "field": "time_of_day", "values": { "morning": [...], "evening": [...] } }`. A scene whose text uses a word of another value fails: `says "sunrise" (time_of_day morning) but time_of_day is "evening"`. The words are the project's own. The engine ships none.

## 7. A gate that covers one file of a family

**Symptom.** The "program data" rule checks the fixes file. The masters file and the sessions file are the same kind of data. They are never read.

**Why.** Files were listed one at a time.

**Mechanism.** List families as globs (`token_sources`, `records`, `coverage.ignore`). The coverage report then names every tracked text file that is still unclassified and names a character. Set `coverage.strict: true` to fail on them. The question "does the gate read file X?" always has an answer in the output.

## 8. Dated output failing after a rename

**Symptom.** Prompt records already sent to a studio hold written-out names. After a rename, the check fails every unrendered record. It fails until the record is rebuilt from its template.

**Why.** This is the design. A record is dated output. A renamed character must not be sent under the old name.

**Mechanism.** Records that are history go under `records`. They are never rewritten. Records still to be sent are rebuilt from their token source with `render.mjs`. Nobody edits a built file by hand. Nobody "fixes" the gate to accept the old name.

## 9. Bilateral Hand-Action Decoupling (Diffusion Laterality Inversion)

> **Origin:** Production story prompt feedback in `coachhype/relator-app` (Prologue Spread 8 / Spread 12, 2026-10-20 & 2026-10-21).

**Symptom.** Watches or one-sided gear drift between left and right wrists across panels. They also land on the wrong hand during actions (gripping portfolio handles, checking time, holding phones). In one spread, a character's watch sits on their left wrist. The other character's watch flips to their right wrist.

**Why (First-Principles Architectural [Root Cause](../4-explanation/concepts/ROOT-CAUSE-AND-LASTING-FIX.md)).**
1. **The Viewer vs. Character Coordinate Paradox:** A viewer who faces a character sees that character's right arm on the viewer's *screen-left*. They see the left arm on the viewer's *screen-right*. When the character turns their back, the right arm lines up with the viewer's *screen-right*. A prompt that says "left wrist" and gives no projection is vague. It sits between the body frame and the 2D canvas frame.
2. **Diffusion Reflectional Symmetry Bias:** Text-to-image models train on sets with mirrored images and mirror selfies. Their attention layers have no built-in 3D skeleton. A word like "left" binds weakly to a limb. The model's broad layout habits win instead. It may balance weight across the frame. It may mirror two people around a shared object.
3. **Formal Coordinate Frames:**
   - **Intrinsic Frame (Egocentric / Anatomical):** Points tied to the subject's own body ($X_{\text{ego}}, Y_{\text{ego}}$). In this frame, "left" does not change when the camera turns.
   - **Relative / Deictic Frame (Allocentric / Camera-Space):** Points cast onto the flat plane the viewer sees ($X_{\text{screen}}, Y_{\text{screen}}$).
   - **Theatrical Parallel:** Stage Right / Stage Left (actor-centric) versus House / Screen Right / Screen Left (audience-centric).

**Mechanism (Andrej Karpathy Self-Announcing Architecture).**
1. **Intrinsic Schema Assignment:** The prop schema (`schemas/wardrobe-and-props.v1.schema.json`) defines `worn_on: "LEFT_WRIST_ONLY"` and `intrinsic_laterality: "ANATOMICAL_LEFT_WRIST"`.
2. **Deterministic Projection Matrix:** The compiler turns the body-side value into a screen direction. It reads which way the subject faces first. Then it writes the prompt:
   $$\text{Screen Wrist} = \begin{cases} \text{SCREEN RIGHT}, & \text{if Anatomical Wrist} = \text{Left and Subject Faces Camera} \\ \text{SCREEN LEFT}, & \text{if Anatomical Wrist} = \text{Left and Subject Back to Camera} \\ \text{NEAR SIDE (FOREGROUND)}, & \text{if Anatomical Wrist} = \text{Left and Subject Profiles Screen-Left} \\ \text{FAR SIDE (OCCLUDED)}, & \text{if Anatomical Wrist} = \text{Left and Subject Profiles Screen-Right} \end{cases}$$
3. **Explicit Dual-Limb Action Choreography:** A prompt must name both hands, the one at work and the one at rest:
   *"Theo faces the camera; his right hand (screen-left) grips the leather handle while his left wrist (screen-right) clearly displays his matte-black stepped-tank watch."*
4. **Negative Token Suppression:** Negative prompts block these words: `['right wrist', 'circular watch', 'round dial', 'smartwatch']`.
5. **Hero Isometric Visual Anchors:** Pass a 1:1 isometric asset (`references/props/<item>_hero_iso.png`) into the image run. It pins the real shape.
6. **Automated Pixel Verification Gate:** A vision check runs after each render (`scripts/check-prop-continuity.mjs`). It confirms the image matches the body-side assignment. It does not trust the JSON data alone.


## 10. Backstage-to-Public Leakage (Dual-Use Prompt Conflation)

> **Origin:** Production web reader leak in `coachhype/relator-app` (`products/rel8r/reader/index.html`, 2026-10-20).

**Symptom.** Internal build notes appear on public reading pages. So do AI prompt lines, camera angles ("Extreme close-up") and clinical words ("Somatic Neuroception"). So do internal diorama scales ("Noir diorama, one-to-six doll scale"). They can also appear in HTML `alt` tags under `<strong>Scene:</strong>`.

**Why.** One schema field (`visualDescription`) does two jobs that do not fit. It feeds internal AI prompts. It also feeds public captions.

**Mechanism.**
1. Architectural Separation per `SURFACING-ETHOS.md` and `AGENT-SSOT-LAYERS.md`: Discovery Tier (public presentation) vs. Execution Tier (tooling & prompts).
2. Field Decoupling: Split `image_generation_prompt` (backstage notes) from `narrative_alt_text` and `public_caption`.
3. Sanitized Alt Tags: Image `alt` text must give a human, story-first description. It must not carry raw AI tokens. This serves access.
4. Production Stripping: The build hides internal note captions (`.panel-meta-caption`) on public builds. They show only in an explicit `?debug=1` review mode.

## 11. Cross-Lane VBL Contamination (Style Boundary Bleed)

> **Origin:** Style collision between Lane 1 (Graphic Novel) and Lanes 2 & 3 (Noir Diorama) in `coachhype/relator-app` (2026-10-20).

**Symptom.** Words, framing or scale from one visual style show up in prompts or prose of another lane. Example: "Noir diorama, one-to-six doll scale" pasted into a 2D graphic novel panel.

**Why.** Prompts were copied across projects or lanes. No strict schema boundary check ran.

**Mechanism.**
1. Lane-Specific Vocabulary Isolation: List banned words per lane or story page in `visual-continuity.json`.
2. Invariant Linting Gate: An automated AST or regex check (e.g. `check-story-invariants.mjs` or `check-lane-boundaries.mjs`) reads all Lane 1 story files. It fails a commit when a banned token shows up (e.g. `diorama`, `doll scale`, `one-to-six`).

## 12. False Delete/Replace Assumption on Additive Assertions (The Additive Expansion Law)

> **Origin:** Owner mandate in `coachhype/relator-app` (2026-10-20, `wl-eb204e32-2b4a-4522-9390-190d2252daa6`).

**Symptom.** An author says artwork is missing from a story segment. Or the author asks for more story beats. An agent then plans to overwrite, delete or replace an existing panel or prompt. That is an error.

**Why.** AI models default to a 1:1 swap. They miss that missing art needs a bigger manifest. It may need split spreads or new slots.

**Mechanism.**
1. **Strict Additive Expansion Invariant:** A report of "missing art" or "add segments" must NEVER be read as delete-and-replace. The schema and edition manifest must grow to fit the new beat. Existing registered art stays.
2. **Single Exception for Automated Pruning:** One case allows an automated delete. It must come from simulated market testing. The author must have said to pick the lane or plan that earns most.
3. **Additive Expansion Logic:** Prose may span two clear places (e.g. a candlelit dinner, then a walk outside under an umbrella). The system then gives two spreads in a row, or a multi-panel layout. It does not crush them into one prompt that fights itself.

## 13. Text-Visual Semantic Divergence (Cross-Modal Conflict)

> **Origin:** Narrative graphic novel production in `coachhype/relator-app` (2026-11-06, Linear `COA-484`).

**Symptom.** A spread's prose describes actions, poses, settings, props or moods. These clash with the paired art. Or the prose runs past 100 words under one art plate. That tires the reader. It also pushes the art off a phone screen.

**Why.** Story prose and art prompts were written apart. Or they were edited at different times. No automated check compared them.

**Mechanism.**
1. **100-Word Density Ceiling:** Every story spread holds to 100 words per art piece (target: 60–90 words). A spread over 100 words, or with two mood beats, must split into two spreads. It adds a new macro sensory art plate (Rule 12 Additive Expansion; zero text deletion).
2. **Cross-Modal Semantic Concordance Gate:** An automated check (via Jev System One or Vision Judge Adapter) scores three yes/no claims:
   - `subject_posture_match`: Do poses, distance and eye contact in the art match the prose?
   - `prop_environmental_concordance`: Are the listed items, light and place shown as stated, with no clash?
   - `affective_facial_alignment`: Does the face in the art match the mood of the scene?
3. **Model-Agnostic Contract:** The check schema and adapter interface (`docs/3-reference/CROSS-MODAL-SEMANTIC-CONCORDANCE.md`) work with any vision model or local runtime.
