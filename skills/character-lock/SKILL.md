---
name: character-lock
description: "Locks character appearance, facial DNA, and signature wardrobe across scenes. Use when adding a character, creating a turnaround sheet, locking an exclusive outfit, or stopping AI from morphing faces. Not for room lighting or scene order."
---

# character-lock
# ROLE: identity and appearance authority file manager (character-registry.json)
# READS LIKE: ask the three character questions, write the card, resolve names to tokens
# COMPANION: same-art-style (for lighting and medium), scene-continuity (for wardrobe days)
# DO NOT: never write literal character names in prompts; use {{token}} syntax

# Same Character: Lock Cast Identity, Faces, and Wardrobe

**What this is:** The skill to lock a character face, hair, and wardrobe across every scene.

**Why it exists:** Image tools change faces from prompt to prompt. One card keeps them on-model.

**How to use it:** Name your character, pick their signature traits, and give them a token.

**Next step:** Run new character or ask the assistant to make your character card.

---

## 1. Plain-Language Interactive Mode

Answer three simple questions:

1. **Who is your character?** (Name, role, age, e.g. "Dr. Marcus, lead botanist, age 42")
2. **What facial features never change?** (Hair texture, eye shape, skin undertone, glasses)
3. **What is their signature clothing?** (Exclusive outfit no other character is allowed to wear)

The assistant adds the entry to `character-registry.json` and assigns a token like `{{marcus}}`. In prompts and scenes, writing `{{marcus}}` automatically renders their name and fixed appearance traits at build time.

---

## 2. Invariants Checked by the Computer

- **Signature Wardrobe Exclusivity (`SIG-LOCK-001`):** No secondary or background character may wear a lead character's signature jacket, shoes, or accessory.
- **No Written-Out Names:** Prompts hold `{{id}}` tokens. CI fails if a character's real name is typed by hand into scene text.
- **Universal Facial DNA:** Every character card declares 5 facial invariants (jawline, brow, eye spacing, nose bridge, skin undertone).

---

## 3. Automation Mode (CLI)

```bash
# Add a new character via conversational prompts
node scripts/new-character.mjs

# Verify signature locks and character cards
npm run check:locks
npm run check
```
