---
title: Universal facial DNA and character continuity
doc_id: ref-facial-dna-continuity
triadic_leg: diataxis
diataxis_mode: reference
canonical_path: docs/3-reference/FACIAL-DNA-AND-CHARACTER-CONTINUITY-SSOT.md
status: active
last_reviewed: 2026-10-30
canonical: true
what: The facial DNA rule. Each person in the registry has five written face facts. No two people share them.
why: Image tools drift toward the same face for everyone. Written face facts give each person a face of their own.
how: Fill in the five fields under facial_dna for each person. Then run npm test.
next: Read the roster table, then check your own cast against it.
---

<!-- WHAT THIS IS: The one shared source for each character's face. It covers bone shape, skin tone, and visible traits. -->
<!-- WHY IT MATTERS (MONEY / SEO / SPEED): It stops AI image models from making characters look the same. For example, Milo and Soren get the same jaw. Alexandra's Slavic features drift. This avoids redraw loops. It keeps the cast diverse. -->
<!-- HOW TO USE IT (1 LINE): node scripts/compile-shot.mjs --character <id> (or npm test) -->
<!-- WHERE ITS DATA LIVES (COLLOCATION): character-registry.json (under forms.facial_dna) + turnaround model sheets. -->
<!-- WHERE ITS AUTH LIVES (ENV SSOT): Invariant rule locked by owner mandate (2026-10-15, 2026-10-19, and 2026-10-25). -->

# Universal Facial DNA SSOT & Multi-Character Mapping Architecture

*Terms:* [character card](../4-explanation/concepts/CHARACTER-CARD.md). [one home for each fact](../4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md). [two masters](../4-explanation/concepts/TWO-MASTERS.md). [fresh render, not a patch](../4-explanation/concepts/FRESH-RENDER-NOT-A-PATCH.md). All terms: [concept index](../3-reference/CONCEPT-INDEX.md).

> **[Amnesiac](../4-explanation/concepts/SELF-EXPLAINING-PART.md) Landing (8th-Grade Clarity):**  
> **The Biometric School ID Rule:** When a school prints student IDs, it does not ask an artist to guess each kid's face. It looks up the official photo and measurements in its database.  
> Every character here has a locked profile. That covers exact jawline shape, skin tone hex, eye shape, brow arch, and hair texture. This holds for every character, not just the main leads. When an AI draws a group picture, it **must** look up the profile for *every person on the stage*. No one is drawn from memory, and no two characters may share the same face.

---

## 1. The Two Masters Architecture for Facial DNA

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│                           MASTER 2: CONTINUITY-BIBLE                             │
│                           (Universal Rules & Schema)                             │
│                                                                                  │
│   • character-registry.v1.schema.json: requires forms.facial_dna per character   │
│   • docs/3-reference/FACIAL-DNA-AND-CHARACTER-CONTINUITY-SSOT.md: Canonical Spec │
│   • test/facial-dna-invariants.test.mjs: Verifies all characters have unique DNA │
└────────────────────────────────────────┬─────────────────────────────────────────┘
                                         │
                 Synchronized via scripts/sync-continuity-ssot.mjs
                                         │
┌────────────────────────────────────────▼─────────────────────────────────────────┐
│                            MASTER 1: RELATOR-APP                                 │
│                         (Production Web & Pipeline)                              │
│                                                                                  │
│   • character-registry.json: Character facial profiles (The Five + 19 Moments)   │
│   • scripts/compile-cast-prompt.mjs: Dynamic prompt compiler (pulls {{id:face}}) │
│   • site/data/jev-questions.ssot.mjs: Automated Jev Vision differentiation gate  │
└──────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Canonical Facial DNA Registry Schema

Every character entry in `character-registry.json` must give a fixed `forms.facial_dna` spec that holds five physical fields:

```json
{
  "forms": {
    "facial_dna": {
      "bone_structure": "Planar facial shape, jawline angle, cheekbone height, chin contour",
      "skin_phenotype": "Exact skin shade, undertone (cool/warm/olive/caramel), molded vinyl specular highlight response",
      "eyes_and_brows": "Eye shape (almond/round/hooded), iris color, brow arch, gaze direction",
      "nose_and_mouth": "Bridge profile (straight/aquiline/button), nostril definition, lip fullness and resting expression",
      "rooted_hair": "Hair texture (coils/waves/sleek), strand density, hairline shape, dimensional highlights",
      "negative_drift_tokens": ["Prohibited drift features e.g. beard on clean-shaven, rounded jaw on chiseled"]
    }
  }
}
```

---

## 3. The Universal Roster (Every Character on the Canvas)

No character is left out. The "WE REL8!" panoramic lineup holds these people:

| Character | Role / Archetype | Bone Structure | Skin & Eyes | Rooted Hair | Negative Tokens (`AVOID`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Jamal** | Relational Anchor | Broad, warm square jawline, relaxed smile | Deep rich espresso brown, warm dark eyes | Tight neat fade with natural line-up | `straight hair, pale skin, beard, angular scowl` |
| **2. Nia** | Anxious Lead | Soft feminine heart-shaped face, delicate chin | Warm caramel bronze skin, luminous amber eyes | High textured cloud puff bun with baby hairs | `blonde hair, flat hair, angular sharp jaw` |
| **3. Aleksandra** | Earned Security Lead | Regal Slavic sculpted cheekbones, straight nose bridge | Fair porcelain skin with warm specular sheen, emerald green eyes | Dimensional golden-blonde waves past shoulders | `ethnically ambiguous, button nose, dark curls, brown eyes` |
| **4. Coach Hype** | Sovereign Flagship | Athletic chiseled planar cheekbones, sharp jawline | Honey-bronze caramel skin (`#9B6B43`), warm honey-brown eyes | Groomed pencil goatee, diamond stud in left ear, black cap | `pale skin, clean-shaven chin, soft round cheeks, generic face` |
| **5. Milo Sterling** | Anxious Lead | Slender oval facial structure, soft rounded jawline | Warm olive-fair skin, gentle downward-tilted hazel eyes | Dense wavy honey-brown rooted curls | `square jaw, sharp angles, goatee, sunglasses, Soren clone face` |
| **6. Soren** | Dismissive-Avoidant Lead | High razor-sharp architectural cheekbones, severe square jaw | Cool pale porcelain skin, cool slate-grey eyes behind dark shades | Sleek jet-black wet-look side part | `soft cheeks, warm undertone, brown curls, smiling open mouth, Milo clone face` |
| **7. Vesper** | Fearful-Avoidant Lead | Sharp kinetic jaw, high angular brow | Pale alabaster skin, intense dark eyes | Asymmetrical dark textured crop with electric magenta streak | `long hair, blonde hair, warm makeup, soft round face` |
| **8. Malik** | Grounded Boundary Lead | Strong athletic oval jaw, completely clean-shaven upper lip/chin | Rich warm mahogany skin, deep observant dark eyes | Crisp short buzz cut with clean edges | `mustache, pencil line, stubble, facial hair, light skin` |

---

## 4. Andrej Karpathian Troubleshooting Ladder

| Tier | Diagnostic Level | Symptom | Self-Announcing Remedy |
| :--- | :--- | :--- | :--- |
| **Tier 0** | **Docs / State** | Character look is disputed or guessed | Open `character-registry.json` under `forms.facial_dna`. The written spec is law. |
| **Tier 1** | **Exact Error** | Jev `milo_soren_differentiation` score < 1.50 | Read raw API output. Identify which facial features collided. |
| **Tier 2** | **Payload / Compiler** | Prompt JSON in `chatgpt-studio-queue` was written by hand | Run `node scripts/compile-cast-prompt.mjs`. Banned: handwritten facial prompts. |
| **Tier 3** | **Engineering / Schema** | Registry is missing `facial_dna` for a character | Compiler halts with exit code 1: `MISSING_FACIAL_DNA_ERROR: {{id}} has no facial_dna block.` |
| **Tier 4** | **Vendor / Diffusion** | Diffusion model bleeds faces across adjacent bounding boxes | A face or identity fix is a **[fresh full render](../4-explanation/concepts/FRESH-RENDER-NOT-A-PATCH.md) from the model sheet** (`forms.facial_dna`), never a regional inpaint: inpainting a face causes identity drift, and each patch moves it further from the sheet. Keep the coordinate boxes from `barnaby_box` and the facial landmarks as layout constraints in the new render's prompt. |

---

## 5. Biometric Height, Proportion Ratios & Image Generation Considerations

AI diffusion models (specifically DALL-E 3) possess severe systemic training biases:
1. **Superhero / Bodybuilder Prior:** Prompt terms like "athletic", "masculine", or "coach" collapse into 8.5-heads-tall 6'3"+ comic-book bodybuilders.
2. **Low-Angle Perspective Inflation:** Defaulting to upward-tilted camera angles exaggerates perceived height and distorts head-to-body proportions.
3. **Attention Bleed:** Mentioning character-exclusive props in adjacent context prompts seeds cross-character hallucinations (e.g. bears appearing in Milo's scenes).

To eliminate guessing and enforce deterministic continuity, the character registry and model-sheet schema formalize:
- `height`: `{ imperial, cm, ratio }`
- `image_generation_considerations`: `{ scale_anchors[], camera_defaults[], somatotype_directives[], attention_bleed_traps[], signature_hardware[] }`

### Canonical Cast Biometrics & Directive Table

| Character | Height & Head Ratio | Decoupled Somatotype Directives | Scale Anchors & Camera Defaults | Attention Bleed Traps & Proprietary Hardware |
| :--- | :--- | :--- | :--- | :--- |
| **Coach Hype** | **5'8" (173 cm)**<br>`7-heads-tall` | Olympic track cyclist / speed skater build: slender upper torso, slim arms, flat abs, zero bulky pecs/biceps; muscular athletic sprinter thighs and full rounded glutes. | 36-inch standard counter aligns with beltline; 80-inch doorframe clearance above head.<br>Eye-level 50mm lens, neutral horizontal perspective. Strictly ban low-angle upward hero tilts. | Solid 18k metallic gold sculpted codpiece; gold harness buckles, belt buckle, wallet chain, boot toe-caps; gold chrome short men's nails.<br>Natural unforced host poise; zero complex hand gestures. |
| **Aleksandr** | **6'2" (188 cm)**<br>`8-heads-tall` | Statuesque regal high-fashion runway build with broad shoulders and elongated silhouette. | Clearly towers over standard seating and compact companions.<br>Eye-level or subtle architectural angle. | **Barnaby Bear** (plump vintage navy plush teddy bear) belongs strictly and exclusively to Aleksandr.<br>Navy wool double-breasted officer coat with polished brass crest buttons; cream silk ascot. |
| **Soren** | **5'10" (178 cm)**<br>`7.5-heads-tall` | Athletic upper body with defined shoulders, arms, and chest from manual wheelchair propulsion. | Seated in bespoke high-tech manual active wheelchair with hot-pink handrims.<br>Seated eye-level perspective to maintain ergonomic dignity. | Wheelchair is integral to silhouette whenever seated; strictly avoid hospital or clinical wheelchair tropes.<br>Dark rectangular acetate sunglasses; matte-black titanium frame with hot-pink (`#ff1d7c`) rims. |
| **Vesper** | **5'9" (175 cm)**<br>`7.5-heads-tall` | Wiry athletic sculptor build with toned shoulders, arms, and sculpted neck. | Stands beside kinetic metal armature pedestals.<br>Clean architectural 50mm eye-level framing. | Avant-garde plum structured couture or minimalist linen studio attire.<br>Minimalist geometric bronze torc necklace; sculptor's calipers and patinated bronze tools. |
| **Milo Sterling** | **5'7" (170 cm)**<br>`7-heads-tall` | Slender build with soft shoulders, delicate collarbones, and youthful lean frame. | Naturally eye-level with standard interior retail vitrines.<br>Eye-level 50mm portrait framing. | **Mochi the orange cat** is Milo's sole furry companion (styled as an accessory with matching collar).<br>Never mention bears or Barnaby in Milo prompts; avoid negative token `"no bears"` which seeds bear hallucinations.<br>Chunky gold curb chain with `MILO` nameplate; wire lavalier mic. |
