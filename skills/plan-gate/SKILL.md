---
name: plan-gate
description: "Turns a written plan into checks that fail until the work is real, holds open items on a list that only shrinks, and lands work with proof. Use when you plan, track or finish multi-step work, or hand it to another agent. Not for one-line fixes."
---

# plan-gate
# ROLE: plan keeper and landing clerk: every rule is a check, every claim has a receipt
# READS LIKE: write the plan as phases, give each phase a check, run the gate, land the work from the right folder
# COMPANION: art-ledger (append-only picture records), scene-continuity (the panel spec check), same-art-style (anchors)
# DO NOT: never say done without a passing check; never skip a hook; never sign another agent's name; never commit another agent's work

# Plan Gate: Plans That Cannot Fake Progress

**What this is:** The skill to turn a plan into checks and to land work with proof.

**Why it exists:** A plan in words can sit still and still look done. Agents also claim work they did not do.

**How to use it:** Give each phase a check, run the plan gate, and show the command and its exit code for each claim.

**Next step:** Read `docs/2-how-to/HOW-TO-GATE-A-PLAN.md`, then copy `examples/plan/plan.json`.

*Also called:* definition of done, executable plan, ratchet, receipts.

---

## 1. Write the plan as checks

A rule with no failing check is a wish. Keep wishes in their own file, so no one reads them as rules.

1. Make a plan file like `examples/plan/plan.json`. Each phase has a title, a status (`open` or `done`) and a check command.
2. Write one check per phase. Called with `--json`, it prints `[{ "id", "text", "ok", "evidence" }]`.
3. Test what the work does, not that a file exists. Feed a known-bad input and expect a refusal. Feed a good one and expect a pass.
4. Turn each real failure into a fixture that must fail. A mistake that happened once gets a test, so it cannot come back unseen.
5. Put each phase on the issue board too. A gate stops false claims. Only the board shows a phase that is not moving.

## 2. Run the gate

```bash
node scripts/check-plan.mjs --plan <plan.json> --write-baseline
node scripts/check-plan.mjs --plan <plan.json>
node scripts/check-plan.mjs --plan <plan.json> --strict
```

- The first line seeds the open-items list once. After that it only shrinks.
- The second line is the gate. Run it in the commit hook and in CI. It fails on a new failure, on a fixed item still on the list, and on a phase marked `done` with any failing item.
- The third line is the red light. It exits 1 while anything is open.

Seeding or growing the list raises a count. Only the owner may approve a raise, typed at a terminal. An agent never gives or fakes that approval.

## 3. Done means green

A phase is done only when its check exits 0 in the hook and in CI. A document, a commit or a merge request is never proof of done. Mark the phase `done` in the plan file. The gate then holds it green for good.

For art work, done also means each new picture has a ledger try with a sha256 anyone can recompute. See `art-ledger`.

## 4. Art plans: the order that holds

1. Compile each scene to a panel spec. Never type a prompt by hand.
2. Run `node scripts/check-panel-spec.mjs <spec | ->`. Fix the scene data it names, never the spec.
3. Render only through a queue that refuses a spec the check did not pass.
4. Start each batch with a probe render. A failed probe stops the batch.
5. Gate each picture right after it renders, not at the end of the batch.
6. Log the try with `art-ledger`. Check it with `--base` and `--head`.

A face check with no golden faces for a character measures nothing. Calibrate the cast before you act on its results.

## 5. Land work from the right place

Each line here comes from a real failed landing.

- **Read the state where the work is.** Name the folder in every command: `git -C <worktree> status`. A receipt from the wrong folder is a false receipt.
- **Keep the root checkout on main.** Do your work in a worktree on your own branch.
- **Sign your own name.** The `Agent:` trailer is the agent that did the work. `Requested:` quotes the owner's real words. Never make up a quote.
- **Leave other agents' work alone.** Never commit, push or merge another agent's staged files or branch. To save them, write a patch: `git diff HEAD > .git/<name>.patch`.
- **Set work aside with a commit.** Make a work-in-progress commit on your branch. Do not stash and pop across a rebase. The pop can conflict and leave the stash behind.
- **Never skip a hook.** No `--no-verify`. Guards that compare with the branch's fork point catch a skipped hook in CI anyway.
- **Match main before a merge request.** Run your output through the checks already on main. Two contracts for one file is a backslide.
- **Give people clean commands.** One command per block. No `#` comment lines, since some shells try to run them. Put long commit messages in a file and use `git commit -F <file>`.

## 6. Receipts or it did not happen

Every claim about a repo shows the command, its exit code and its output. If you are not sure something happened, it did not. Report a blocked step as blocked, with the exact reason. That is a complete answer.
