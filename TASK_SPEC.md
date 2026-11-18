# TASK_SPEC — Phase 2: Continuity Canon Authoring

> **What this is:** A task sheet for writing the story rules canon.  
> **Why it exists:** It turns check findings into clear rules that hold over time.  
> **How to use it:** Read the phase one findings and write the three canon files.  
> **Next step:** Check each rule and make sure it has proof.  

**Phase:** 2 of 4  |  **Branch:** claude/continuity-bible-phase-2  |  **Mode:** write (allowlisted)

## Goal
Convert Phase 1's findings into the Continuity Bible itself: the canon of
invariants, conventions, and ownership rules that keep continuity-bible and
relator-app honest over time. Every rule must trace to Phase 1 evidence.

## Inputs
Phase 1 artifacts live on branch `claude/continuity-bible-phase-1`. Read them
with `git show claude/continuity-bible-phase-1:<path>` — do NOT merge or
checkout that branch. Required inputs:
- `inventory/PARITY-MATRIX.md`
- `inventory/OWNERSHIP.md`

## Tool Policy
Read (both repos; relator-app reads remain allowlisted to the four Phase 1
paths). Write/Edit ONLY inside `canon/`, `schemas/`, `docs/2-how-to/`,
`docs/continuity-canon/` and `REPORT.md` (create any of them if absent), plus
the one generated file named in the Generated-artifact exception below.

## Boundaries
- Writes confined to `canon/`, `schemas/`, `docs/2-how-to/`,
  `docs/continuity-canon/` and `REPORT.md` in THIS worktree.
- relator-app: read-only, allowlisted paths only — same four files as Phase 1.
- No edits to scripts, gate configs, or any pre-existing hand-written file. If
  the canon requires changing one, describe it in the canon doc as a directive —
  Phase 3 implements, you do not touch it here.
- **Generated-artifact exception (binding):** `docs/3-reference/PARTS-MAP.md` is
  generated, not written. The pre-commit hook fails on any new file under
  `docs/` until that map is regenerated, so run `node scripts/parts-map.mjs`
  and include the result in your commit. This is not a boundary breach and must
  not be raised as a question. Never use `--no-verify`.

## Deliverables (commit each)
The four paths below are the acceptance set and are checked on disk after the
run. Each must exist at exactly that path.

1. `canon/CANON.md` — the invariants. Each entry:
   ID (INV-###), statement, evidence citation (Phase 1 file:line), owning
   repo, enforcement mechanism (existing/missing/proposed).
2. `schemas/canon.schema.json` — a JSON Schema (draft 2020-12) that validates the
   `canon/CANON.md` entries transcribed as data: id, statement, evidence,
   owning repo, enforcement. No prose-only schema.
3. `docs/2-how-to/authoring-rules.md` — how a writer adds or amends an invariant:
   where it belongs, what evidence it needs, how it gets enforced.
4. `REPORT.md` — checklist, deviations, verbatim errors, usage figures.
5. `docs/continuity-canon/PARITY-RULES.md` — for every gap row in the parity
   matrix: the rule that closes it, its gate (existing or to-be-built in
   Phase 3), and severity (blocker/warn/info).
6. `docs/continuity-canon/OWNERSHIP-MATRIX.md` — consolidated ownership:
   invariant → owner repo → enforcing file → backup owner. This matrix is
   the authority Phase 4 consults before fixing anything.

## Definition of rule quality
A rule is acceptable only if: testable (a script could check it), cited
(evidence link), and owned (a repo is responsible). Anything else goes to
`## Deferred` with a reason.

## Circuit breaker
Hard cap: 90 turns or 25 minutes. On trip: commit whatever canon exists,
report as PARTIAL.

## Inherited Conditions (binding for every phase)

1. **Route:** Standard Claude Code subscription CLI via claude-agent-sdk only.
   The MWAPI gateway is dead (403 insufficient balance). Do NOT probe for
   alternate keys, do NOT switch gateways/models/routes to route around
   errors. ANTHROPIC_BASE_URL is stripped from the environment.
2. **Halt rule:** On ANY 4xx (auth, billing, rate limit, usage cap) or
   circuit-breaker trip: STOP, quote the verbatim error, name the step that
   failed, wait for instruction. Max one retry, with backoff, and only for
   transient 5xx/timeouts — never for 4xx.
3. **Model resolution:** Never pass raw dated model strings. model=None or
   aliases ("haiku" / "sonnet" / "opus") only.
4. **Worktree invariant:** All work happens in this phase's worktree. Never
   touch the primary repo root. relator-app is READ-ONLY in every phase;
   anything it needs changed is written as a proposal in this worktree.
5. **Deviations:** Any action outside this spec must be listed under a
   `## Deviations` heading in your final report. Undisclosed deviations count
   as failure.
6. **Commit:** Commit deliverables in this worktree with the trailer
   `Agent: claude-code`. No deliverable commit = phase failure, regardless
   of how good the analysis was.
7. **Report:** Final report must include REAL usage figures from the SDK
   result object (input/output tokens, turns, duration) — not estimates —
   plus PASS/FAIL per deliverable.

## Definition of Done

- Every deliverable committed in this worktree with `Agent: claude-code` trailer.
- Final report (REPORT.md at worktree root) with: deliverable checklist,
  deviations list, verbatim errors (or "none"), real usage figures.
- Working tree clean (`git status` empty) except REPORT.md, which is committed last.
