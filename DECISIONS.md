# Decisions

**What this is:** One-line decisions and judgement calls made while running `BUILD-PLAN.md`.
**Why it exists:** Each decision needs a short reason kept in the repo instead of only in chat.
**How to use it:** Read each entry to see what changed and why.
**Next step:** Append one line for any new judgement call during later steps.

- **Non-git container divergence (Step 0):** This AI Studio container has no `.git` directory, so per-step `git commit`, `git switch -c feat/spine`, and git-dependent gates (`guard-engine-boundary.mjs`, `continuity-gate-in-hook.test.mjs`, `publish-guard.test.mjs`) cannot run or pass here; recorded truthfully per owner instruction without softening any gate.
- **Zero-dependency HTTP server (Step 0 / INV-017):** Replaced `express` in `server.js` with `node:http` and removed `dependencies` from `package.json` so `INV-017` (`G17-no-dependencies`) passes while keeping port 3000 alive.
- **Allow optional `_about` on continuity schemas (Step 1):** Added optional `_about` property to `schemas/continuity/*.v1.schema.json` (matching `schemas/story-audit.v1.schema.json`) so fixture files in `scripts/fixtures/schemas/` can pass `scripts/check-self-explaining.mjs` without failing `additionalProperties: false`.
- **Update parts map on new parts (Step 1):** Ran `node scripts/parts-map.mjs` because `scripts/check-self-explaining.mjs` checks that `docs/3-reference/PARTS-MAP.md` lists every new part under `scripts/`, `schemas/`, and root `*.md`.
- **Use `anyOf` for nullable integers in `world-entry.v1.schema.json` (Step 1):** `scripts/lib.mjs` `validate()` checks array `type` with `typeof` (where integers have `typeof === "number"`), so `supersedes` and `superseded_by` use `anyOf` (`integer` | `null`) instead of modifying `scripts/lib.mjs` in Step 1.
