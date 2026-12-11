---
title: Ticket burn-down plan, 2026-11-24
doc_id: ref-ticket-burn-down-2026-11-24
triadic_leg: diataxis
diataxis_mode: reference
canonical_path: docs/3-reference/operator/TICKET-BURN-DOWN-2026-11-24.md
status: active
last_reviewed: 2026-11-24
canonical: true
---

# Ticket burn-down plan

**What this is:** the full list of open Continuity Bible tickets, the order to work them, and the reason for each choice.

**Why it exists:** a small model with no memory must be able to open this page and do the next step with no guessing.

**How to use it:** find the first step marked `todo` in [the dashboard](#2-dashboard). Open its card. Do only what the card says. Then stop.

**Next step:** do [step 0](#step-0-preflight). It only reads. Then do step 1.

*Also called:* backlog plan, work order, runbook.

| Fact | Value |
| :--- | :--- |
| Facts read from | 2026-11-24 07:00 to 07:30 EST |
| Plan written | 2026-11-24, after 07:27 EST |
| Main at that time | `1f58c29`, merged 2026-11-24 04:57 EST |
| Checks on main | `npm run verify` exit 0. 607 tests, 607 pass. Run in a fresh worktree. |
| Pipeline on main | passed, 2026-11-24 04:59 EST |
| Open merge requests | 0 |
| Open tickets in this plan | 9 |
| State of this plan | Plan only. No ticket was worked, changed or closed to make it. |

---

## 1. Read this first

### 1.1 What the two masters are

There are [two masters](../../4-explanation/concepts/TWO-MASTERS.md). The numbers 1 and 2 mean nothing. Use the role names.

| Role name | What it is | What lives there |
| :--- | :--- | :--- |
| **Framework repo** | This repo. A tool that works for any story and any model. | Rules, data shapes, checks, how-to pages. |
| **Story repo** | A repo that tells one real story with the tool. | Real people, plots, scenes, art and brand. |

Owner's ruling, 2026-11-24: "the number doesn't matter if it's master 1 or 2. There's just 2 masters." Also: "Would be good to keep it consistent."

So the rule is:

1. Say "framework repo" or "story repo" first.
2. If a number is needed, the framework is 2 and the story is 1. One script reads the exact text `Master 2 (framework):`. It is `scripts/lessons-feed.mjs`, line 82. Most older pages use this numbering too.
3. Never argue about the number.

### 1.2 Hard limits

1. Work in this repo only. Do not open, read or change any other repo.
2. A part of a ticket that belongs to another repo is **out of bounds**. Write that in the ticket. Do not do it.
3. Never edit machine skills or machine norms.
4. Never push to `main`. Never push to the remote named `github`.
5. Never edit a test to make it pass.
6. Never delete a picture, a slot or a prompt. Add a new version.
7. Add no packages. Use only what comes with Node.
8. Do one step at a time. Never start a step while the one before it is not merged.

### 1.3 Words used here

| Word | Plain meaning |
| :--- | :--- |
| Gate | A check that stops bad work. |
| Worktree | A second copy of the repo's files, on its own branch. |
| MR | Merge request. It asks for a branch to join `main`. |
| Pinned file | A file another repo has copied and locked to one version. |
| [Shrink-only list](../../4-explanation/concepts/SHRINK-ONLY-LIST.md) | A list of old faults. It may get shorter. It may never grow. |
| Schema | A file that says what shape data must have. |
| Token | A code like `{{id}}` that stands for a name. |
| ADR | A page that records one decision. |

---

## 2. Dashboard

Mark a step `done` only when its MR is merged. Change the row in the next step's branch.

| Step | Ticket | What it makes | Waits for | State |
| ---: | :--- | :--- | :--- | :--- |
| 0 | none | Proof the repo is healthy | nothing | done |
| 1 | COA-790, COA-1055 | One comment on each ticket | 0 | done |
| 2 | COA-1067, part A | Role names in one page | 0 | done |
| 3 | COA-1067, part B | The boundary check | 2 | done |
| 4 | COA-1067, part C | The notice in two pages | 3 | done |
| 5 | COA-852 | The [voice card](../../4-explanation/concepts/VOICE-CARD.md) | 4 | done |
| 6 | COA-1050, part A | A year rule for any story | 5 | done |
| 7 | COA-1050, part B | Card lines that know age | 6 | done |
| 8 | COA-1050, part C | Questions built from the scene | 7 | done |
| 9 | COA-1050, part D | Questions that say where they came from | 8 | done |
| 10 | COA-745 | Folder map | 9 | done |
| 11 | COA-746 | One choice about folders | 10 | done |
| 12 | COA-608 | Parent ticket closes | 11 | done |
| 13 | COA-696, part 2 | Review of one bot's access | the date 2026-12-10 | wait |

### 2.1 Every ticket at a glance

| Ticket | Made | Last changed | State in Linear | Verdict |
| :--- | :--- | :--- | :--- | :--- |
| COA-608 | 2026-11-09 | 2026-11-24 | Done | Closed. Choice: keep the current layout. |
| COA-696 | 2026-11-10 | 2026-11-10 | Backlog | Keep. Not due yet. |
| COA-745 | 2026-11-14 | 2026-11-24 | Done | Folder map merged (!83). |
| COA-746 | 2026-11-14 | 2026-11-24 | Done | Recommendation merged (!84). |
| COA-790 | 2026-11-15 | 2026-11-23 | In Review | Our part is done. |
| COA-852 | 2026-11-17 | 2026-11-22 | Backlog | Voice card merged (!78). Linear still says Backlog. Set it to Done. |
| COA-1050 | 2026-11-22 | 2026-11-24 | In Progress | Framework part done (!79 to !82). Story-repo part open. |
| COA-1055 | 2026-11-23 | 2026-11-23 | Backlog | Our part is done. |
| COA-1067 | 2026-11-24 | 2026-11-24 | Done | Parts A to C merged (!77 and earlier). |

---

## 3. Why this order

| # | Choice | Reason | Choice not taken, and why |
| ---: | :--- | :--- | :--- |
| 1 | Records before code (step 1) | Two tickets look open but our part is merged. A weak model could redo them. | Skip it. Then the work gets done twice. |
| 2 | COA-1067 first of the code | It is the newest ticket. It stops story facts from getting in. Every later step is then checked by it. | Do it last. Then each step could add a leak, and we would clean twice. |
| 3 | Part A before part B | The check needs one clear meaning for "framework" and "story". One page says the reverse of the rest. | Build the check first. It would be built on mixed-up words. |
| 4 | Part B before part C | The notice tells people to run the check. The check must exist first. | Notice first. It would point at a missing file. |
| 5 | COA-852 before COA-1050 | Both edit the same schema file. COA-852 is small and fully written. Work in the story repo waits on it. | COA-1050 first. It is bigger and would hold up a ready ticket. |
| 6 | COA-1050 A, B, C, D in that order | Each part reads what the part before it makes. | Work them side by side. They touch the same files. |
| 7 | Folder study last | It counts files. Each step before it adds files, so an early count would be wrong. | Do it first. Then moved folders would break every path in steps 2 to 9. |
| 8 | One step at a time | All steps change `PARTS-MAP.md`, and most change the two doc lists. | Run steps in parallel. They would clash. On 2026-11-24 a merge left that map stale and the main pipeline failed. MR !72 fixed it. |

---

## 4. Conflicts found, and how each is settled

### C1. Two pages swap the master numbers

- **Found:** `CINEMATIC-NARRATIVE-ENGINE-GENERIC-SPEC.md` calls this repo Master 1. It landed 2026-11-24 04:55 EST in MR !71. `AGENTS.md`, `PRODUCT.md` and other pages call it Master 2. COA-1067 copies the new page.
- **Settled:** use role names (section 1.1). Step 2 fixes the one page.
- **Why:** the owner ruled that the number does not matter but that it should be the same everywhere. Changing one page is less work than changing them all.

### C2. The COA-1067 check cannot pass as written

- **Found:** the ticket says the check must pass on a clean repo. On `1f58c29` its banned words are on 43 lines in 12 files. Outside `test/` that is 39 lines in 10 files.
- **Settled:** use a shrink-only list. Old lines wait. New lines fail.
- **Why:** cleaning all 39 lines at once would change registry data, research sources and old records. Some are real book titles. The list gives safety today.

### C3. The COA-1067 notice would fail its own check

- **Found:** the notice text contains the banned words. So would the script that lists them.
- **Settled:** keep the words in one config file. The notice points to that file and does not repeat them.
- **Why:** rule 14 says each value has one home. It also means one file is skipped, not three.

### C4. The COA-1067 check must not go inside `check.mjs`

- **Found:** the ticket says to add it to `scripts/check.mjs`. The story repo runs a pinned copy of that file.
- **Settled:** run it from `npm run verify` and the pre-commit hook. Do not touch `check.mjs`.
- **Why:** inside `check.mjs` it would run in the story repo. That repo is meant to hold those words. It would fail on its own story.

### C5. The COA-1067 notice uses a label that does not exist

- **Found:** `[!CRITICAL]` is not a known alert label.
- **Settled:** use `[!CAUTION]`.
- **Why:** an unknown label shows as plain text. The notice would be lost.

### C6. COA-1067 and COA-1050 both remove story facts

- **Found:** COA-1050 lists leaks too. One is a year rule tied to one story. Another is a variable named after a person.
- **Settled:** COA-1067 owns the check. COA-1050 part A owns those two fixes. Neither does the other's job.
- **Why:** one fix needs one owner.

### C7. COA-852 and COA-1050 edit one file

- **Found:** both change `schemas/character-registry.v1.schema.json`. MR !68 changed it on 2026-11-23.
- **Settled:** COA-852 goes first and merges before step 7 starts.
- **Why:** two branches on one schema will clash.

### C8. Two new decision pages could take one number

- **Found:** the last decision page is ADR-011. Both tickets need a new one.
- **Settled:** ADR-012 is the voice card. ADR-013 is the card lines that know age.
- **Why:** COA-852 already names ADR-012.

### C9. COA-745 and COA-746 have a "done" rule no one can meet

- **Found:** both say the diff shows one file only. But a new page must be in two doc lists and in the parts map, or the checks fail.
- **Settled:** allow those files too. They are named in the step.
- **Why:** a rule that cannot be met makes a weak model loop or cheat.

### C10. COA-745 asks to search other repos

- **Found:** scope item 3 names two other repos.
- **Settled:** read only the pin list in this repo, `scripts/sync-manifest.json`.
- **Why:** this plan covers this repo only.

### C11. COA-1050 waits on talk in one part, but not here

- **Found:** the ticket says anchors are agreed one image at a time. On 2026-11-22 most were. The owner then said clothing is not part of a person's card.
- **Settled:** the framework steps need no more answers. Anchors are story facts and stay in the story repo.
- **Why:** the new shape works no matter which picture is picked.

---

## 5. What is being dropped, and why

No whole ticket is cancelled. No open ticket was proved useless. These **parts** are dropped.

| Dropped part | From | Why | What replaces it |
| :--- | :--- | :--- | :--- |
| "Wire into `check.mjs`" | COA-1067 | Breaks the story repo (C4) | `verify` and the hook |
| "Exits 0 on a clean repo" with no list | COA-1067 | Not true today (C2) | Shrink-only list |
| The notice text as written | COA-1067 | Fails its own check (C3) and swaps the numbers (C1) | Text in step 4 |
| "Search the other repos" | COA-745 | Out of bounds (C10) | The pin list |
| "Only that new file" | COA-745, COA-746 | Cannot be met (C9) | Named file list |
| Research facts about courses | COA-608 | They are about selling courses, not folders | Nothing. Not used. |
| Re-scoring art, picking judges, new renders | COA-1050 | Story repo work | Nothing here |
| Renaming three test files | COA-1050 | They are named in a pin list and in tests. A rename breaks copies and helps no reader. | Leave them. Add no more like them. |
| [Golden set](../../4-explanation/concepts/GOLDEN-SET.md) refresh and art swap | COA-790 | Story repo work | Nothing here |
| Skill change and length gate | COA-1055 | Skills are off limits to workers | Nothing here |
| Part 1, the model trial | COA-696 | Not about this repo | Part 2 only |

### 5.1 Old branches: do not merge them

These branches are on the server and are not merged. They are not tickets. A weak model may see one and think it is lost work. It is mostly not.

| Branch | Last commit | Why to leave it |
| :--- | :--- | :--- |
| `antigravity/coa-523-prop-schema` | 2026-11-08 | Adds no file that main lacks. Its ticket is Done. |
| `antigravity/coa-788-fast-check-substring-rejection` | 2026-11-15 | Its work landed in MR !42. |
| `chore/zero-scratch-policy` | 2026-11-12 | Adds no file that main lacks. |
| `claude/continuity-bible-phase-1` | 2026-11-18 | **Keep.** `TASK_SPEC.md` reads from it. It holds three files that main lacks. |
| `claude/continuity-bible-phase-3` | 2026-11-18 | A later version landed in MR !47. |
| `claude/continuity-bible-phase-4` | 2026-11-18 | A later version landed in MR !48. |
| `claude/prop-index-schema-and-tests` | 2026-10-21 | Its only extra file is an old work log. That system is closed. |
| `gemini/i2v-keyframe-continuity` | 2026-11-01 | **Keep.** It has three files that main lacks. It also reuses the number ADR-009, so it cannot merge as is. |
| `grok/coa-338-diegetic-orientation` | 2026-11-02 | Adds no file that main lacks. Its ticket is Done. |
| `hermes/compile-panel` | 2026-11-19 | Its MR !58 was closed. MR !59 took its place. |

"Adds no file" does not prove that no line is lost. So delete none of them in this plan.

---

## 6. The routine for each code step

Replace `<slug>` with the slug in the step card. Run each line alone.

1. Go to the repo's main folder. It must be named `continuity-bible`. Gate G19 compares names, and a copy with another name once failed a test for no real reason.
2. Make the worktree:

```bash
git fetch origin main
```

```bash
git worktree add -b claude/<slug> .worktrees/claude-<slug> origin/main
```

3. Go into `.worktrees/claude-<slug>`. If another agent does the work, use its own name in place of `claude`.
4. Do the step card.
5. Mark the step before it `done` in section 2, if that MR is merged.
6. Refresh the map:

```bash
node scripts/parts-map.mjs
```

7. Run all checks:

```bash
npm run verify
```

8. Read the exit code. It must be 0. If not, go to section 8.
9. Stage files by name. Never use `git add .`.
10. Commit. Use this shape. Fill in the blanks:

```text
<type>(<area>): <what changed> (COA-<number>)

Agent: <your name>
Delivers: D<step number>
Requested: "<the owner's words, copied from the ticket>"
```

11. Push to `origin` and open the MR:

```bash
git push -u origin HEAD
```

```bash
glab mr create --fill --target-branch main
```

12. Add `Part of COA-<number>` to the MR text. Use `Fixes COA-<number>` only if the card says so.
13. Stop. A maintainer merges. Start the next step only when this prints the MR's branch as merged:

```bash
glab mr list --merged --per-page 10
```

### 6.1 A new page under `docs/` also needs

1. A block at the top like the one on `docs/4-explanation/concepts/CHARACTER-ART-LOG.md`.
2. The four header lines: what, why, how, next step.
3. One entry in `docs/_registry/doc_index.json`. Copy the shape of the entry above it.
4. One link in `docs/README.md`.
5. A concept page also needs an entry in `docs/_registry/concept_index.json`. Then read what `node scripts/check-docs.mjs` says and do that.
6. A [reading grade](../../4-explanation/concepts/READING-GRADE.md) of 8.0 or less.
7. A link the first time it uses a word from the concept list. The check prints the exact link to write.

---

## 7. Step cards

### Step 0: preflight

- **Goal:** know the repo is healthy before any change.
- **Why now:** if a check fails before you start, it is not your fault. You must not hide it.
- **Do:**
  1. Run `git fetch origin main`.
  2. Run `git rev-parse --short origin/main`. Write down the answer.
  3. Run `glab mr list`. If an MR is open, read which files it changes.
  4. Make a worktree as in section 6. Run `npm run verify` in it.
- **Pass:** exit code 0.
- **This page must be on main.** Run `git cat-file -e origin/main:docs/3-reference/operator/TICKET-BURN-DOWN-2026-11-24.md`. If it fails, the MR for this plan has not merged. Stop until it has. Each step starts from main and updates the dashboard on this page.
- **If main is not `1f58c29`:** that is fine. Run step 0 again before each step. If a named file is gone, stop and write that on the ticket.
- **If an open MR touches a file in your step:** wait for it to merge.

### Step 1: record what is already done

- **Tickets:** COA-790 and COA-1055. **Files:** none.
- **Why now:** both look open. Our part of each is merged. This stops repeat work.
- **Proof:** `2825e6c` (COA-790, MR !69) and `1c09496` (COA-1055, MR !68) are both on main. Checked with `git merge-base --is-ancestor` on 2026-11-24.
- **Do:** add one comment to each ticket. Do not change its state.

Text for COA-790:

```text
Framework repo part is done: 2825e6c, MR !69, on main. The 2026-11-23 comment says that MR was open. It has merged. What is left is story repo work: refresh the golden set, re-render, swap the art. Do not redo the framework row.
```

Text for COA-1055:

```text
Framework repo part is done: 1c09496, MR !68, on main. What is left is the research skill and its length gate. Ticket workers may not edit skills. Do not redo the how-to page.
```

- **Pass:** reading each ticket back shows the comment.
- **Why not close them:** each has real work left elsewhere. Closing would hide it.

### Step 2: COA-1067 part A, role names

- **Slug:** `coa-1067-role-names`. **MR text:** `Part of COA-1067`.
- **Why now:** see section 3, row 3, and conflict C1.
- **Change:** `docs/3-reference/CINEMATIC-NARRATIVE-ENGINE-GENERIC-SPEC.md` only, plus the parts map.
- **Do:**
  1. Title: change `Master 1: Cinematic Narrative Engine (Generic Framework)` to `Cinematic Narrative Engine (framework)`.
  2. In "The Two Masters Rule", change `Master 1 (This Framework Repo)` to `The framework repo (this repo)`.
  3. On the next line, change `Master 2 (The Story Repo, e.g.,` to `The story repo (for example`. Keep the rest of that line.
  4. In the drawing, change `(MASTER 1 FRAMEWORK)` to `(FRAMEWORK REPO)` and `(MASTER 2 REPOS)` to `(STORY REPOS)`. Pad with spaces so the box edge lines up.
  5. Add one line below the rule: "The two masters have no rank. See [two masters](../4-explanation/concepts/TWO-MASTERS.md)."
- **Do not:** change numbers on any other page. Do not edit `lessons-feed.mjs`.
- **Pass:** `grep -ci "master 1\|master 2" docs/3-reference/CINEMATIC-NARRATIVE-ENGINE-GENERIC-SPEC.md` prints `0`, and `npm run verify` exits 0.

### Step 3: COA-1067 part B, the boundary check

- **Slug:** `coa-1067-boundary-check`. **MR text:** `Part of COA-1067`.
- **Why now:** each later step is then checked for leaks.
- **Make:**
  1. `scripts/guard-engine-boundary.config.json`. It holds `_about` (what, why, how, next), `words` and `skip`. Copy the eight words from COA-1067, "Behavior". `skip` holds only this config file's own path.
  2. `scripts/guard-engine-boundary-baseline.json`. It holds `_about` and `files`. Each entry maps a path to its count of bad lines.
  3. `scripts/guard-engine-boundary.mjs`. One file. Node only.
  4. `test/guard-engine-boundary.test.mjs`.
- **How the script works:**
  1. Read the config. A missing file, bad JSON or an empty word list exits 1 and says what to fix.
  2. List files with `git ls-files -z`. Take out paths in `skip`. Scan `test/` too.
  3. Skip any file that holds a zero byte.
  4. Check each line in lower case for each word. Count a line once, no matter how many words it holds.
  5. Per file: a count above its baseline fails. A file not in the baseline has a baseline of 0. Print `path:line: word` for each bad line in a failed file.
  6. A count below its baseline also fails. The message says to run `--update-baseline`. This keeps the list honest.
  7. `--update-baseline` writes only lower counts, and drops a file at 0. It refuses to raise a count or add a file.
  8. `--init-baseline` writes the first list. It refuses to run if the file exists.
  9. Exit 0 when all match.
  10. Take `--root <folder>` so the test can use a temp repo.
- **Why scan `test/`:** the ticket skips test files. But a skipped folder is a hole. The list already lets old test lines wait.
- **Tests, each in a temp git repo:** clean passes; a new bad line fails and prints path and line; an old counted line passes; a higher count fails; a lower count fails; update lowers it; update refuses to raise it; a second init fails; a missing config fails.
- **Wire it:**
  1. `package.json`: add `"check:boundary": "node scripts/guard-engine-boundary.mjs"`.
  2. `package.json` `verify`: put `node scripts/guard-engine-boundary.mjs && ` at the very front.
  3. `scripts/git-hooks/pre-commit`: before the last `exit 0`, add `(cd "$ROOT" && node scripts/guard-engine-boundary.mjs) || exit 1`.
- **Do not:** edit `scripts/check.mjs` (C4). Do not clean any old line.
- **Pass:**
  1. `--init-baseline` finds 43 lines in 12 files if main is still `1f58c29` plus this plan and step 2. A different number means something new landed. List each new line in the MR.
  2. `npm run verify` exits 0.
  3. Add a scratch file holding one banned word. Run `git add` on that file. The check exits 1. Then unstage and remove it.

### Step 4: COA-1067 part C, the notice

- **Slug:** `coa-1067-notice`. **MR text:** `Fixes COA-1067`.
- **Why now:** the check it names now exists.
- **Change:** `AGENTS.md` and `README.md`.
- **Do:** put this in `AGENTS.md`, after the Ethos part and before `## Session`:

```markdown
> [!CAUTION]
> **Repo boundary.** This is the framework repo. It works for any story, any character and any model.
> Never add a real story's people, plot, brand or theory here. They belong in that story's own repo.
> The banned words live in `scripts/guard-engine-boundary.config.json`. Old lines wait on a shrink-only list.
> Run `npm run check:boundary` before you commit.
```

- Then put this in `README.md`, just before `## When not to use this`:

```markdown
## What Continuity Bible is and what it is not

It is a framework. It holds the rules, the data shapes and the checks that keep a story the same from start to end. It works for any story and any AI model.

It is not a story. It holds no real cast, plot or brand. Each story lives in its own repo and uses this one as its tool. A few old lines still need to move. A list tracks them, and that list can only get shorter.
```

- **Why not say "100% clean":** it is not true yet. The film example also tells real history.
- **Pass:** `npm run verify` exits 0. `AGENTS.md` and `README.md` are not new in the baseline.

### Step 5: COA-852, the voice card

- **Slug:** `coa-852-voice-card`. **MR text:** `Fixes COA-852`.
- **Why now:** section 3, row 5. It was cancelled by mistake and restored on 2026-11-22.
- **Change or make:** the four items in the ticket's Scope. Use its table of fields as written.
- **Choices already made:**
  1. `voice_card` is an optional key. It sits next to `facial_dna` on a character entry. Do not put it inside `forms`.
  2. Set `additionalProperties` to `false` on the card and on each object inside it.
  3. Do not make any field required except `version`. Text fields may hold `unknown`.
  4. `version` is a whole number with a minimum of 1.
  5. The sample uses a made-up entry id, `entity-01`. Use no real name.
  6. The test reads the schema and uses `validate` from `scripts/lib.mjs`, as `test/judge-rubric.test.mjs` does.
  7. The decision page is ADR-012. Follow section 6.1 for both new pages.
- **Do not:** add a card to any entry in `character-registry.json`. Do not name a voice tool.
- **Pass:** the ticket's three checks, then `npm run verify`, all exit 0.
- **After:** the story repo may pull the new schema. That is a different ticket. Do not do it.

### Step 6: COA-1050 part A, remove two story facts

- **Slug:** `coa-1050-generic-year`. **MR text:** `Part of COA-1050`.
- **Why now:** part B adds age rules. They must not rest on one story's years.
- **Do:**
  1. In `schemas/model-sheet.schema.json`, in `signature_items`, find `scope`. Its `enum` names three years. Replace the `enum` line with `"pattern": "^(always|at_home|era:[0-9]{4})$"`.
  2. In `scripts/check-story-coherence.mjs`, near line 128, rename the variable that is named after a person to `onOwner`. Rename every use of it.
  3. In `test/model-sheet.test.mjs`, add cases. `era:1999` passes. `era:99` fails. `always` passes.
- **Checked:** `validate` in `scripts/lib.mjs` reads `pattern` (line 94 on `1f58c29`), so the `era:99` case will fail as it should.
- **Why this is safe:** every old value still fits. Nothing that passed will fail.
- **Pass:** `npm run verify` exits 0.

### Step 7: COA-1050 part B, card lines that know age

- **Slug:** `coa-1050-age-lines`. **MR text:** `Part of COA-1050`.
- **Why now:** the question builder in step 8 reads this data.
- **The fault it fixes:** a hair line for age 25 is used to judge a picture at age 60. The picture is right and the question is wrong.
- **Do:**
  1. In `schemas/character-registry.v1.schema.json`, add an optional `by_age` list to `model_sheet`. Each item must have `field` and `line`. It may have `from_age` and `to_age`. Allow no other key.
  2. `field` is one of `face`, `skin`, `hair`, `body`, `never`. `line` is text of 3 or more letters. Ages are whole numbers, 0 or more. Both ends count.
  3. In `schemas/scene.v1.schema.json`, add an optional whole number `story_year` to a scene.
  4. Make `docs/4-explanation/decisions/ADR-013-card-lines-that-know-age.md`.
  5. Add both fields to the field pages: `REGISTRY-FIELDS.md` and `SCENE-AND-EDITION-FIELDS.md`.
  6. Make `test/age-lines.test.mjs`. A good list fits. An extra key fails. A wrong `field` fails. No `by_age` still fits. A scene with `story_year` fits and one without it fits.
- **The need for one age end:** do not put this rule in the schema. Step 8 checks it in code, with a clear error.
- **Why clothes are not allowed:** the owner ruled on 2026-11-22 that clothes and styling change by scene. ADR-005 already puts them on the scene card.
- **Why a new key:** old lists stay as they are. They mean "always true". No old file breaks.
- **Pass:** `npm run verify` exits 0 and no registry entry changed.

### Step 8: COA-1050 part C, questions from the scene

- **Slug:** `coa-1050-scene-questions`. **MR text:** `Part of COA-1050`.
- **Why now:** it needs step 7.
- **Change:** `scripts/gates/judge-rubric.mjs`, `test/judge-rubric.test.mjs`.
- **Do:** add and export `buildSceneQuestions({ characterId, entry, scene, config })`. It returns `{ questions, skipped }`.
  1. Get `year` from `scene.story_year`. Get `age` from `entry.ages[year]`. If there is no exact match, `age` is unknown. Do not guess and do not work it out.
  2. Make one parent question per person. Its id is `<characterId>.present`. It expects `yes`.
  3. For `face`, `skin`, `hair` and `body`, make one question per line. It expects `yes`. Its parent is the question above.
  4. For `never`, do the same, but it expects `no`.
  5. The value `unknown` makes no question. Put it in `skipped` with a reason.
  6. For each `by_age` item: if neither age end is set, throw an error. If the age is unknown, put it in `skipped` with the reason `age unknown`. If the age is in range, make a question as above. If not, put it in `skipped` with the reason `age out of range`.
  7. Make no question from `signature_items`. They are scene state.
  8. Each id is `<characterId>.<field>.<number>`. Age lines use `<characterId>.by_age.<number>`. Numbers start at 0.
  9. Question words come from `config`: `present_text`, `line_text` and `never_text`. The last two hold `{line}`. A missing one throws an error. Type no question words in code.
  10. Use the same keys as `buildForeignItemQuestions` does: `id`, `layer`, `expect`, `allow_not_visible`, `parent`, `text`. `layer` is the field name. For the parent it is `present`.
- **Tests:** age 25 and age 60 get different age lines; an unknown year skips age lines but keeps always lines; `never` expects no; the parent is first; a missing config text throws; no input is changed. Check each made question list against `schemas/judge-rubric.schema.json`.
- **If that schema refuses a key or layer:** add it as optional. Remove nothing. Say so in the MR.
- **Why one question per line:** joined lines fail as one. Nobody can tell which part was wrong. `ON-MODEL-CHECK-LAYERS.md` asks for one per line.
- **Do not:** change `evaluateRubric`. Do not run any image model. Do not use real names in tests.
- **Pass:** `npm run verify` exits 0.

### Step 9: COA-1050 part D, questions say where they came from

- **Slug:** `coa-1050-question-source`. **MR text:** `Part of COA-1050`.
- **Why now:** a result is stale when its card or scene changes. Today nothing can tell.
- **Do:**
  1. In `buildSceneQuestions`, add a `source` to each question. It holds `card_path`, `card_sha256`, `scene_id` and `template_id`.
  2. `card_path` is like `model_sheet.hair[0]`. For the parent it is `model_sheet`.
  3. `card_sha256` is the hash of `JSON.stringify(entry.model_sheet)`, with every object's keys sorted first. Use `node:crypto`.
  4. Take `sceneId` as a new input. A missing one throws an error.
  5. `template_id` is the config key that gave the words, like `line_text`.
  6. Export `isCurrent(question, freshQuestions)`. It is true only when the same id exists and all four `source` values and `text` match.
  7. Make `source` optional in `schemas/judge-rubric.schema.json`, so old data still fits.
- **Tests:** key order does not change the hash; a changed line does; each of the five values makes `isCurrent` false when it differs; a missing id gives false.
- **After it merges:** comment on COA-1050 that the framework part is done. **Do not close it.** The story repo must still pull this, tag its lines and re-check art.
- **Pass:** `npm run verify` exits 0.

### Step 10: COA-745, the folder map

- **Slug:** `coa-745-folder-map`. **MR text:** `Fixes COA-745`.
- **Why now:** files have stopped moving.
- **Make:** `docs/4-explanation/decimal-structure-evaluation.md`. Also change the two doc lists and the parts map (section 6.1).
- **Do:**
  1. Table 1: run `git ls-files | cut -d/ -f1 | sort | uniq -c`. One row per line of output. Columns: path, file count, band, why.
  2. Pick the band from the list in the ticket. If none fits, write `none`.
  3. Table 2: one row per path in `scripts/sync-manifest.json`. These are paths a move would break. Columns: path, where it is named.
  4. Give the command and date for each count.
- **Do not:** move a file. Do not search other repos. Do not give an opinion.
- **Pass:** each top path is there once, and `npm run verify` exits 0.

### Step 11: COA-746, one choice

- **Slug:** `coa-746-folder-choice`. **MR text:** `Fixes COA-746`.
- **Why now:** it reads step 10.
- **Do:** add a "Recommendation" part to the page from step 10. Give each of the five tests in COA-608 a score from 0 to 2 for each option:
  - 2 = the option clearly helps, and a row in the map proves it.
  - 1 = no change, or no proof.
  - 0 = the option clearly hurts, and a row in the map proves it.
- **The three options:** adopt in full, adopt in part, keep as is.
- **Pick:** add the scores. The highest wins. If the top two are within one point, pick the one that moves fewer files.
- **Why this tie rule:** the ticket asks for an outside model on a close call. A fixed rule gives the same answer each time and costs nothing. Fewer moves means fewer broken pins.
- **Then:** if the choice is "keep", say so on COA-608. If not, make one ticket for the move and link it to COA-608. Do not move files.
- **Pass:** five scored rows, one choice, `npm run verify` exits 0.

### Step 12: COA-608, close the parent

- **Files:** none.
- **Why now:** both its parts are done.
- **Do:** read COA-745 and COA-746. If both are Done, comment with the two MR links and the choice. Then set COA-608 to Done.
- **If either is not Done:** stop.

### Step 13: COA-696 part 2, on 2026-12-10

- **Files:** none. **Do not start early.**
- **Why wait:** the owner set the date on 2026-11-10 so there would be 30 days of facts.
- **Do:** on that date, list pushes to this repo by the bot since 2026-11-10. Answer the three checks in part 2 of the ticket. Write the answers in a comment, with links.
- **Default:** keep the access as it is. If the bot pushed to `main`, suggest the lower role.
- **Do not:** change the bot's access. The owner does that. Do not close the ticket. Part 1 is not ours.

---

## 8. When something goes wrong

| What you see | What to do |
| :--- | :--- |
| `verify` fails before you change a thing | Stop. Put the last 20 lines on the ticket. |
| `PARTS-MAP.md` is stale | Run `node scripts/parts-map.mjs`. Stage it. |
| `check-docs` names a missing entry | Add that entry (section 6.1). |
| A check says a word needs a link | Write the exact link it prints. Use the path that fits your file. |
| Reading grade is too high | Use shorter sentences and shorter words. |
| G19 says the name is wrong | Your folder is not named `continuity-bible`. Use a worktree of the real one. |
| The commit is refused | Read the line. Fix that one thing. `Delivers:` must be `D` and a number, like `D3`. Never use `--no-verify`. |
| `check-private` fails | Take out the path, name or key it shows. |
| The push is refused | Check that the remote is `origin` and the branch is not `main`. |
| `glab` is slow or says 429 | Wait as long as it says. Then check if the call already worked. Then try once more. |
| A clash when you update from main | Keep both sides. For the parts map, run its script again. |
| The map or a list says a file is gone | Run step 0 again. The plan may be old. |
| The same error twice | The cause is something else. Read the full log from the top. |
| The card does not say what to do | Do not guess. Put the question on the ticket and stop. |

---

## 9. What is proved and what is not

| Claim | Status |
| :--- | :--- |
| Nine open tickets belong here | Checked. All 1,058 live Linear issues were pulled twice on 2026-11-24. Each open one was searched for this repo's name. Tickets that only name a file here were left out, as their work is elsewhere. |
| All checks pass on main | Checked, 607 of 607. |
| 43 banned lines in 12 files | Checked with `git grep` on `1f58c29`. |
| `check.mjs` is pinned by the story repo | Seen in its pin list on 2026-11-24, before this plan's scope was set to this repo only. |
| Old branches hold no lost file, other than those named | Checked by file name only. Line by line: UNVERIFIED. |
| `validate` supports `pattern`, `minimum` and closed objects | Checked in `scripts/lib.mjs`. Steps 5 to 7 use them. |
| The rubric schema takes the new keys | Checked. It takes the step 8 keys and any layer. It refuses `source` until step 9 adds it. |
| Nobody else is on these tickets now | UNVERIFIED. Step 0 checks for open MRs. |
| This page reads at grade 8 or below | Checked with `scripts/reading-grade.mjs`: under 4, with code blocks left out. Tables pull the score down. |
| The plan cannot fail | No plan can promise that. Each step has a check, a stop rule and a fix table, so a fault shows up early and does not spread. |

---

## 10. Time log

| When (EST) | What |
| :--- | :--- |
| 2026-11-09 to 2026-11-14 | Folder study asked for, then split in two. |
| 2026-11-17 | Voice card ticket made. |
| 2026-11-22 | Voice card cancelled by mistake, then restored. Judge ticket made. Owner answers given. |
| 2026-11-23 | Full-paper rule and the COA-790 row merged. |
| 2026-11-24 04:55 | MR !71 lands the page with swapped numbers. |
| 2026-11-24 04:57 | MR !72 fixes the parts map. Main is `1f58c29`. |
| 2026-11-24 07:27 | Ticket states pulled again. No change. Main has not moved. |
| 2026-11-24 | Owner rules that master numbers carry no meaning. Plan written. |
| 2026-11-24 | Steps 0 to 12 complete. Main is `8cd5fea`. Step 13 waits for 2026-12-10. |
