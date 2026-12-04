---
id: wolfden-teardown
title: "Wolfden teardown: temporal canon and continuity linting"
kind: owner-research
subjects: ["workflow-architecture", "process-quality"]
constructs: []
evidence: uncited
source_keys: []
origin: "https://github.com/gavin-wolfe/wolfden"
origin_title: "Wolfden teardown: temporal canon and continuity linting"
captured: 2026-12-04
status: reviewed
summary: "One-page teardown of wolfden: temporal canon (from/until chapter bounds), top PositionBar UX, and 7 issue-driven guardrails for continuity-bible."
source_sha256: 886c7cad6c632a619b6393235fdbd055df92de196785f42e0922077352043ac0
source_words: 421
citations: 0
cited_primary: 0
cited_web: 0
figures: 0
---
# Wolfden teardown: temporal canon and continuity linting

**What this is:** A one-page teardown of `gavin-wolfe/wolfden` (mirrored at `siddheshbhojane13/wolfden`) for `COA-1166`.
**Why it exists:** To borrow proven time-sliced story state, layperson navigation, and bug guardrails without adding `.NET` or React dependencies.

## 1. Data and state

*Also called:* temporal canon, `asOf` querying, reading-order indexing.

- **Scope tree:** Notes live in Markdown with YAML frontmatter under Universe, Series, Book, and Chapter (`book:chapter`).
- **Time bounds (`from` and `until`):** Facts and sections carry `from` and `until` chapter markers. A query at `ember:14` shows only facts active at that point.
- **Reading order vs. world time (`F-ORD-4`):** Reading order comes from the book and chapter lists. In-world time is a separate `when` field.
- **Single-file errors vs. cross-file warnings (`F-GEN-4`):** An error must be provable from one file alone. Cross-file issues (missing chapter, duplicate ID) are warnings, so editing one file never breaks another.
- **Rebuildable index:** Plain files are the source of truth. SQLite is a disposable search index.

## 2. Layperson UX

*Also called:* story position bar, scrubber, point-in-story filter.

- **Top Position Bar (`PositionBar.tsx`):** Every page shares one bar at the top with a chapter slider, `<` / `>` steppers, Book/Chapter menus, and a final **"Everything"** step.
- **Zero-jargon filtering:** Moving the slider updates every character and note on screen to show what the reader knows so far, without exposing git or YAML.

## 3. Issues and failure modes

From `gavin-wolfe/wolfden` GitHub Issues (checked 2026-12-04):

| Issue | Failure mode | Guardrail for `continuity-bible` |
|---|---|---|
| `#317` | Writing back from a time-filtered view loses hidden future fields | Never mutate from a filtered view; write only through the canonical record |
| `#331` | `asOf` search silently misses hits past 1,000 rows | Never cap temporal queries silently; paginate or fail loud |
| `#332` | Search matches raw URLs, image paths, and HTML attributes | Index only rendered prose and labels, never raw paths or syntax |
| `#326`, `#359` | Inline HTML comments (`<!-- wolfden: ... -->`) break when unclosed | Use schema-checked JSON/YAML fields, never fragile inline comments |
| `#318`, `#319` | Web UI and format spec disagree on link/alias rules | Use one shared resolver (`scripts/names.mjs`) for all views |
| `#323` | Retry after save conflict overwrites another tool's edit | Check file hash before any write or retry |
| `#338` | Hashing every file on every read slows down large projects | Hash only on write or `npm run verify` |
