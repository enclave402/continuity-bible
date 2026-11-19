---
title: "How to gate a plan"
doc_id: how-to-gate-a-plan
triadic_leg: diataxis
diataxis_mode: solve
canonical_path: docs/2-how-to/HOW-TO-GATE-A-PLAN.md
status: active
last_reviewed: 2026-11-19
canonical: true
---

# How to gate a plan

**What this is:** A short guide to turn a written plan into checks that fail until the work is real.

**Why it exists:** A plan in prose can sit still forever and still look healthy. An agent can also say a step is done when it is not. A check cannot be talked past.

**How to use it:** Write a plan file. Give each phase a check. Run the plan gate on every commit and in CI.

**Next step:** Copy `examples/plan/plan.json` into your repo and point each phase at a real check.

*Also called:* executable plan, definition of done, ratchet, fitness function.

---

## The three parts

1. **A plan file.** Each phase has a title, a status (`open` or `done`) and a check command. See `examples/plan/plan.json`.
2. **One check per phase.** Called with `--json`, it prints a list of items: `{ "id", "text", "ok", "evidence" }`. Each item tests one real thing. Feed a known-bad input and expect a refusal. Do not just test that a file exists. See `examples/plan/phase-build.mjs`.
3. **A [shrink-only list](../4-explanation/concepts/SHRINK-ONLY-LIST.md) of open items.** The gate lets only these fail. Seed it once. After that it can only shrink.

## Run it

```bash
node scripts/check-plan.mjs --plan examples/plan/plan.json --write-baseline   # seed the list once
node scripts/check-plan.mjs --plan examples/plan/plan.json                    # the gate: run on every commit
node scripts/check-plan.mjs --plan examples/plan/plan.json --strict           # exits 1 while anything is open
```

The gate fails when:

- an item fails that is not on the list (a [backslide](../4-explanation/concepts/BACKSLIDE.md), or new work that is broken);
- an item passes but is still on the list (run `--write-baseline` to take it off);
- a phase is marked `done` but one of its items fails or is still listed. This is the [done-when list](../4-explanation/concepts/DONE-WHEN-LIST.md) as a rule: a document, a commit or a merge request is never proof of done.

## Why the gate is not simply red until the plan ships

A gate that stays red blocks every other commit in the repo. People then turn it off. That list keeps every open item in view, fails any new break, and makes a fixed item leave the list. `--strict` is the red light for "is the plan done?". Put each phase on your issue board too. A gate can stop a false claim, but it cannot make work start.

## Checks for art plans

Two checks in this repo fit art plans:

- `node scripts/check-panel-spec.mjs <spec.json | ->` fails a compiled panel prompt that fights itself. It catches text asked for under a no-text rule, two pieces in one clothing layer, and a prop both shown and hidden. It also fails a missing face (identity) or style picture, a character outside the scene's cast, and a banned word the prompt asks for. Its word lists are in `scripts/panel-spec-rules.config.json`. Examples: `examples/panel-spec/`.
- `node scripts/check-art-ledger.mjs --base <old.json> --head <new.json>` fails when a past try is changed, a plate is removed, or a new try reuses an old picture's sha256. See [How to run an art ledger](HOW-TO-RUN-AN-ART-LEDGER.md).

A product repo copies these files with the sync check. See [How to sync a product repo](HOW-TO-SYNC-A-PRODUCT-REPO.md).

## Done when

- `node --test test/check-plan.test.mjs test/check-panel-spec.test.mjs test/art-ledger-append.test.mjs` passes.
- Your plan's gate runs in your commit hook and in CI.
- Each phase is an issue on your board.
