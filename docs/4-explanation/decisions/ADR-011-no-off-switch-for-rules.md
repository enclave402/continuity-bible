---
title: ADR-011 No story can turn a rule off; an old gap is dated, counted and can only shrink
doc_id: adr-011-no-off-switch-for-rules
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/decisions/ADR-011-no-off-switch-for-rules.md
status: active
last_reviewed: 2026-11-08
canonical: true
what: The decision that three story rules are always on, and that an old miss is kept in a dated list whose count can only go down.
why: A story could set a rule to false. Then its misses were printed as notes and never stopped a change, with no date and no count, so they piled up for good.
how: Read Decision for the rules and the list. Read How a story engine uses it to wire the check into your own story repo.
next: Run node scripts/check-rules-on.mjs on your visual-continuity.json.
---

# ADR-011: no story can turn a rule off

**Status:** accepted, 2026-11-08.
**Task:** COA-425 (Engine 4). Parent: COA-430. It goes with COA-421 (one pinned copy of the engine per story repo) and COA-415 (check every live panel, not only changed files).

## Context

The story list, `visual-continuity.json`, had three yes-or-no rules for each story:

| Rule | When on, each scene must have |
|---|---|
| `require_continuity` | its day, time, set, tone and heat, and for each person their name, clothes, props in hand and action |
| `require_blocking` | for each person: where they stand, where they look, and their hair and makeup |
| `enforce_anchors` | every required anchor picture on disk, with its hash |

Each rule could be set to false. The first story repo did that. On 2026-11-08 its story list set `require_continuity` and `require_blocking` to false for 5 of its 6 stories, and every story file set `enforce_anchors` to false. Its story check then printed 750 misses as notes and stopped none of them (counted that day by running the repo's own story check and counting its `gap:` lines). A false rule has no end date and no count, so nobody can see whether it gets better or worse.

## Decision

1. **The three rules are always on.** The schema, `schemas/visual-continuity.v1.schema.json`, pins each one with `"const": true` and `"default": true`. A story may leave a rule out or write true. It may never write false.
2. **One check reads every place a rule can be turned off.** `scripts/check-rules-on.mjs` reads the rule names from the schema, so the list lives in one place. Then it looks where a story engine looks: the manifest's `defaults`, each story's entry, and the story file the entry points at. Any value that is not true fails as `[OFF]`.
3. **An old miss is a dated gap.** A story lists each old gap under `gaps` on its entry, one per rule:

   ```json
   "gaps": [{ "rule": "require_blocking", "reason": "old spreads have no eyeline yet", "until": "2027-01-31", "count": 12 }]
   ```

4. **The count can only go down.** Each run, the story engine counts the misses for each rule and passes the counts in. The check prints each gap's count, and fails when:

   | Line | When | The fix |
   |---|---|---|
   | `[ROSE]` | more misses than `count` | fill the new misses |
   | `[SHRANK]` | fewer misses than `count` | lower `count` to the number found |
   | `[CLOSED]` | no misses left | delete the gap |
   | `[EXPIRED]` | today is past `until` | fill the misses, then delete the gap |
   | `[NO_GAP]` | misses for a rule with no gap | fill each miss |
   | `[BAD_GAP]` | a gap with no reason, no real date, a count under 1, an unknown rule, or a second gap for one rule | write it as `{ rule, reason, until, count }` |

5. **A choice made in one scene stays as it is.** A prop marked `removed` or `occluded`, or a scene marked `exempt` with a reason, is the author's dated story choice for that scene. It does not turn a rule off for the whole story, so this decision does not touch it.
6. **Every live scene is counted, not only changed files.** The count covers every scene of every live story. A count over changed files alone would look smaller than the truth. This is the same rule COA-415 sets for the picture check.

**The standard we follow.** This is a [shrink-only list](../concepts/SHRINK-ONLY-LIST.md), also called a ratchet. The known practice counts the old misses, fails when the count goes up, and also fails when it goes down until the number is lowered, so the count can never creep back up (finding `rgrs-03` in [research findings](../../../research/FINDINGS.jsonl), card `reading-grade-and-ratchet-sources`; source: qntm, 2021). It is also one of the [rules the computer checks](../concepts/RULES-THE-COMPUTER-CHECKS.md): the rule is code in a [gate](../concepts/GATE.md), not a line in a doc.

**What we do beyond it.**

1. **Every gap has an end date and a reason.** A plain ratchet can hold an old miss for ever. Here a gap runs out on its `until` day, and the reason is written next to it.
2. **No switch at all.** A plain ratchet sits next to a rule that can still be turned off. Here the schema makes false impossible, and the check reads all three places a story engine reads, so there is no side door.
3. **The rule list is one fact.** The check holds no list of its own. A new always-on rule is one more `"const": true` field in the schema.

**What would prove this wrong.** A story with a real reason never to check a rule, such as a story with no pictures. Such a story has no anchor list and no scenes to block, so the engine counts 0 misses and the rule passes. It still needs no switch.

## How a story engine uses it

A story repo pulls two files as pinned copies, the same way it pulls the rest of the engine (see [HOW-TO-SYNC-A-PRODUCT-REPO.md](../../2-how-to/HOW-TO-SYNC-A-PRODUCT-REPO.md)): `scripts/check-rules-on.mjs` and `schemas/visual-continuity.v1.schema.json`. They must sit in the same folder, because the check reads the schema next to it.

Its own story check then does three things:

1. Treat each of the three rules as on, whatever the story file says.
2. For a rule with a dated gap, list each miss and count it. For a rule with no gap, fail each miss.
3. Call `checkRulesOn({ manifest, manifestFile, counts, today })` with `counts` as `{ storyId: { rule: misses } }`, and fail when it returns `ok: false`.

From the command line, without an engine: `node scripts/check-rules-on.mjs <visual-continuity.json> --counts <counts.json>`. With no `--counts`, it still checks for a rule turned off, each gap's shape and each gap's date, and marks each gap `[NOT_COUNTED]`.

`npm run verify` runs the check on `examples/visual-continuity.json`. `test/check-rules-on.test.mjs` plants each failure in the table above.

## Consequences

- A story repo that set a rule to false fails until it deletes the false and lists its old misses as dated gaps.
- A story check that fixes some misses fails once, with the number to write. That keeps the gap from growing back.
- Open: once COA-421's list of engine files lands, `scripts/check-rules-on.mjs` and its schema belong on that list.
