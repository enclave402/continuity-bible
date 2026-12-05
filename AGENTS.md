# AGENTS.md

**What this is:** the rules for any coding agent in this repo (Claude Code, Codex, Cursor, Copilot, Gemini, and others).
**Why it exists:** so every agent, and every person who downloads this repo, works to the same standard.
**How to use it:** read Rules, then Ethos, then Session. What this repo ships is in `PRODUCT.md`. Where things are is in `.context/_index.md`.
**Next step:** run `npm run verify` before you finish.

## Rules

### Names and pronouns are tokens

Never type a character's name in a scene, prompt or manifest. Write a token:

| Write | Becomes |
| :--- | :--- |
| `{{sam-hayes}}` | Sam |
| `{{sam-hayes:full}}` | Samantha Hayes |
| `{{sam-hayes:formal}}` | Samantha (any key under `forms`) |
| `{{sam-hayes:first}}` | first word of the display name |
| `{{sam-hayes:initial}}` | S |

Ids live in `character-registry.json`. An unknown token fails the build on purpose. Never guess an id: add the entry first.

Pronouns follow the same rule. They come from the character's entry, never from memory. Write a pronoun token: `{{sam-hayes:subject}}`, `:object`, `:possessive`, `:independent` (hers, his) or `:reflexive`. The build reads the word from the entry's `pronouns`. If the entry says `unknown`, has no `pronouns`, or holds two words in one slot, the build stops.

### When something fails

Keep the work moving. Each time:

1. Read the live state: the page, the log, git. See what really happened.
2. Find the exact cause.
3. Fix it and carry on.
4. If that way stays closed, take another way the maintainer already allows: another account, tool or browser profile.
5. If a tool or skill caused it, fix that tool or skill in the same turn, so the next run goes through.

Then go back to the work. Asking the maintainer comes last, after every step above.

### When a call times out or hits a rate limit

Neither one is a blocker. Each is a step in fixing the problem.

1. Read the exact error: the status (429, 503, a timeout), any Retry-After or reset time, and which limit it is (per minute, per day, per account).
2. Name the cause from what you read: a short limit or a slow reply, a limit that will not clear soon (a daily quota, an account cap), or a fault in the call itself (size, payload, sign-in).
3. A short limit or a slow reply: retry when the service says (its Retry-After). If it does not say, wait 1 s, 2 s, 4 s, 8 s and so on, up to 60 s, with a little random jitter.
4. A limit that will not clear soon: carry the task on another way the maintainer already allows (another account, key, model or provider).
5. A fault in the call: fix the call, then send it.
6. After a timeout, check whether the call went through before you send it again.
7. Each new try carries the change the diagnosis called for. The same error twice means the cause is something else: go back to step 1 with what you now know.

### Review loop limits

Cap automated AI review and fix loops so they never spin without end:

1. **CI runs:** at most 1 to 2 review rounds. Stop as soon as `npm run verify` passes.
2. **Live review:** at most 3 to 5 rounds. Stop when `npm run verify` passes or when the same failure repeats twice.
3. **Hard stop:** if a loop hits its ceiling without a clean `npm run verify`, stop editing, record the exact failing check, and escalate.

## Ethos

One line each. Plain words lead; the trade terms are in the *Also called* list below.

1. **Grade 8.** Every page, header and error message reads at Flesch-Kincaid grade 8.0 or below. Explain a hard word the first time you use it.
2. **Meet the industry standard, then beat it.** Name the known practice you follow. Then say what you do beyond it.
3. **Plain words first.** Lead with the plain word, like "character card". Put trade terms and synonyms after it, in a short *Also called* line. Experts and search engines still find it.
4. **Every page explains itself.** Someone with no memory opens any file or message. It tells them what it is, why it exists, how to use it, and one next step. An error says what failed, why, and the one fix.
5. **Write it down once, as linked pages.** Each idea gets one page, kept current. One read is enough to act. Nothing lives only in a chat or in an agent's memory.
6. **Two masters.** Master 1 is the product: the story a reader sees. Master 2 is the framework: this repo, the method anyone can reuse. Every change says what it does for each. See `PRODUCT.md`.
7. **Any vendor.** Rules name roles, such as maker and judge, plus small adapters. They never name one company or model. `CLAUDE.md` and `GEMINI.md` just load this file.
8. **Every character stays on-model.** Each character has one card that sets their look. Every new picture is checked against that card, fact by fact. This holds for every character, not just the lead.
9. **Fresh render for shots and identity; one native edit only for small scene fixes.** Make a new picture from the card for any new shot, pose, or character change (face, body, hair, clothes). One native image edit of an approved master is allowed for a small room or background fix. Never use local cut-and-paste, collage, raster patching, fake transparency, or overwrite an approved picture. Save a new version, check for seams and drift, and log it.
10. **One picture, one place.** A scene or character picture is used in one spot only. Small interface parts, like icons, may repeat.
11. **The maker does not grade its own work.** A different tool or model checks what one made.
12. **Proof from outside.** Back each best practice with an outside source. Look for what would prove you wrong, not just what agrees. Mark anything you did not check as UNVERIFIED. Never point to a file that does not exist.
13. **No made-up sign-offs.** Do not add "check with the author" or any other approval step that these rules do not name.
14. **Nothing hard-coded.** Each value lives in one place and is read from there. Names and pronouns live in the registry. A look lives on its card. Paths, models, limits and word lists live in config or the environment, never in one machine. Name a new file by slot and version, never by a person.
15. **One place per fact.** If a fact shows up twice, one copy becomes a link to the other.
16. **Numbers come from scripts.** Never type a count from memory. Quote it with the script and date that made it.
17. **Close the loop.** Before you say done, check every ask in the session against the record: the issue tracker and the repo. List what is not yet written down.

*Also called:*
1: readability score.
4: amnesiac protocol, self-documenting.
5: Karpathy wiki, knowledge base.
7: vendor-neutral, LLM-agnostic.
8: character consistency, model sheet, turnaround, character bible.
9: no inpainting.
10: asset reuse ban.
11: separation of duties.
12: confirmation bias check, truthful inventory.
14: no magic values.
15: single source of truth, master data, golden record.

> [!CAUTION]
> **Repo boundary.** This is the framework repo. It works for any story, any character and any model.
> Never add a real story's people, plot, brand or theory here. They belong in that story's own repo.
> The banned words live in `scripts/guard-engine-boundary.config.json`. Old lines wait on a shrink-only list.
> Run `npm run check:boundary` before you commit.

## Session

1. Work on a branch named `<agent>/<task>`. Make it in a worktree at `.worktrees/<agent>-<task>` from `origin/main` (`git fetch origin main` first). The root tree stays on `main`.
2. Two remotes, two jobs. `origin` = GitLab `coachhype/continuity-bible` is the private source of record: every branch, merge request and merge happens there. `github` = `github.com/enclave402/continuity-bible` is the publish target: it receives finished `main` from `bash scripts/publish-to-github.sh` (which runs `scripts/check-private.mjs` and `npm run verify` first, then pushes `main` fast-forward only) and nothing else; no branch is pushed there and no pull request is opened there. The pre-push hook (`scripts/guard-publish-target.mjs`) refuses any other push to `github`. Both remotes are named in `scripts/remotes.config.json`. It is private until the owner opens it (Owner, 2026-11-02: "I'm not ready to make the repo public yet. So we should be using GitLab."). On 2026-11-01 work was merged on GitHub directly and the two diverged; that was reconciled on 2026-11-02 and is not repeated.
3. Never push to `main`. Push your branch to `origin` and open a merge request with `glab mr create`. A maintainer merges. `scripts/check-private.mjs` and `npm run verify` must pass first.
4. Stage files by name, never `git add .`. Use Conventional Commits with three trailers: `Agent: <name>`, `Delivers: <what this lands>` and `Requested: "<the owner's words>"`. A guard reads all three, so a commit that leaves one out is refused.

## Before you finish

```bash
npm run verify
```

It runs the names gate, tests, story gates, publish gate, research index and docs check. All must pass. Then close the loop (Ethos 17).

## Boundaries

- **Public repo.** No personal data, local paths, keys or private project names. `scripts/check-private.mjs` is the gate. Keep your own words in a gitignored `.private-terms`.
- **No new packages.** Node's own library only.
- **Add, never replace.** When art is missing or wanted, add it. Never delete or overwrite a picture, panel, slot or prompt. A new version gets a new file name. The old one stays.
- Never edit a test to pass it. Never make up story data or names.
- Docs go under `docs/` by what the reader wants to do. The rules are in `CONTRIBUTING.md`. Decisions go in `docs/4-explanation/decisions/`.
- Scratch goes only in `.context/scratch/` (never the repo root, never another temp folder); it is never committed, the pre-commit scratch guard refuses it, and a daily cleanup deletes files there older than 48 hours.
- A research claim traces to a card in `research/`. Ask `node scripts/research/ask.mjs "<question>"` before you open a card.
