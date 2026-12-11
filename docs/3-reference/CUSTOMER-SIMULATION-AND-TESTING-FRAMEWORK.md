---
title: "Customer Simulation and Rapid Testing Framework"
doc_id: ref-customer-simulation-framework
triadic_leg: diataxis
diataxis_mode: reference
canonical_path: docs/3-reference/CUSTOMER-SIMULATION-AND-TESTING-FRAMEWORK.md
status: active
last_reviewed: 2026-11-02
canonical: true
what: A fast tool that checks story text and lines against customer mindsets. It runs in half a second.
why: AI writers drift into preachy therapy talk and cheap comfort. This framework stops bad lines fast.
how: Run node scripts/jev-narrative-linter.mjs with your file or prose string.
next: Test your draft lines against the customer questions in scripts/jev-narrative-linter.mjs.
---

# Customer Simulation and Rapid Testing Framework

**What this is:** a fast tool. It checks story text and lines against how customers think. It runs in half a second.

**Why it exists:** AI writers drift into preachy therapy talk. They add cheap comfort. This framework stops bad lines fast.

**How to use it:** run `node scripts/jev-narrative-linter.mjs <file-or-prose>`.

**Next step:** test your draft lines against the customer questions. They are in `scripts/jev-narrative-linter.mjs`.

*Also called:* pre-panel triage. Synthetic reader testing. Fast-path check. Customer persona linter.

---

## 1. The Two Masters

Every test in this repo serves two goals:

1. **Master 1 (The Reader's Experience):** the reader meets lines that feel honest and direct. They feel grounded in real life. No preachy therapy talk. No cheap comfort.
2. **Master 2 (The Framework):** any creator or team can reuse this question set and schema. It works across books, websites, emails or comic scripts.

---

## 2. Four-Stage Testing Architecture

The framework replaces slow writing by guess. It uses four stages, in a ladder:

```
[Draft Lines] 
      │
      ▼
┌───────────────────────────────────────────────┐
│ Stage 1: Deterministic Gates                  │
│ • Reading grade <= 8.0 (scripts/reading-grade)│
│ • Kill list & banned words                    │
│ • Character registry name tokens ({{id}})     │
└───────────────────────┬───────────────────────┘
                        │ (Pass)
                        ▼
┌───────────────────────────────────────────────┐
│ Stage 2: Rapid System One Pre-Screen (0.4s)   │
│ • Believability check (>= 0.85)               │
│ • Patronizing reassurance check (<= 0.15)     │
│ • Therapy jargon cut (<= 0.30)                │
└───────────────────────┬───────────────────────┘
                        │ (Pass)
                        ▼
┌───────────────────────────────────────────────┐
│ Stage 3: Persona Nervous-System Lens          │
│ • Anxious clarity (no circular loops)         │
│ • Avoidant space (no invasive demands)        │
│ • Hypervigilant safety (no traps or hooks)    │
└───────────────────────┬───────────────────────┘
                        │ (High confidence)
                        ▼
┌───────────────────────────────────────────────┐
│ Stage 4: Statistical Audience Panel           │
│ • Paired t-test (|t| >= 2.2 over control)     │
│ • Zero verbatim eye-rolls                     │
│ • Winning variant published to ledger         │
└───────────────────────────────────────────────┘
```

---

## 3. Calibrated Core Questions

The [single source of truth](../4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md) for these questions is `scripts/jev-narrative-linter.mjs`. That file follows `schemas/jev-system-one.v1.schema.json`.

| Question Key | Plain-English Test | What Fails It | Passing Threshold |
| :--- | :--- | :--- | :---: |
| `is_8th_grade` | Can an eighth grader read this without pausing? | Academic jargon, diagnoses, ten-dollar words | $\ge 0.70$ |
| `is_validation_first` | Does it acknowledge the pain before giving advice? | Quick fixes, toxic positivity, commands | $\ge 0.70$ |
| `is_believable` | Does it sound true and authentic? | Exaggerated claims, sales hype, unearned promises | $\ge 0.85$ |
| `avoids_patronizing` | Does it speak with adult dignity? | "And that's okay", "it's safe to breathe", coddling | $\ge 0.85$ |
| `honors_both_sides` | Does it show empathy for both people in the room? | Making one person the villain | $\ge 0.70$ |

---

## 4. Persona Nervous-System Lenses

Different readers filter words in different ways. A line that comforts one person may push another away.

### A. Anxious Mindset (Clarity Lens)
* **Goal:** fast, clear grounding.
* **Question (`anxious_adhd_clarity`):** *"Does this line give plain, clear answers? Does it avoid rambling and cognitive overload, a mind asked to hold too much?"*
* **Failure mode:** over-explaining, long preambles, or vague hints.

### B. Avoidant Mindset (Boundary Lens)
* **Goal:** a safe feel, respect for space, and plain facts.
* **Question (`avoidant_boundary_respect`):** *"Does this line respect a person's space? Does it avoid guilt, pressure and forced closeness?"*
* **Failure mode:** forced openness, advice nobody asked for, or emotional guilt.

### C. Hypervigilant Mindset (Safety Lens)
* **Goal:** steady ground rules and honesty.
* **Question (`hypervigilant_safety`):** *"Does this text feel safe and steady? Is it free of hidden terms or traps?"*
* **Failure mode:** surprise fees, small print, or a sudden change of tone.

---

## 5. Separation of Duties

Ethos 11 gives one rule. The agent that drafts the words never grades its own copy:
1. **Maker:** an agent or author writes draft variants. Each line uses one clear edit lever.
2. **Judge:** the linter scores the text against outside rules. Those rules live in `schemas/jev-system-one.v1.schema.json`.
3. **Audience:** simulated reader personas read lines blind. Their labels are scrambled ($A, B, C, D$) to stop bias.
