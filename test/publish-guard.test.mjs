// Tests for scripts/guard-publish-target.mjs, scripts/git-hooks/pre-push and scripts/publish-to-github.sh.
// What this is: tests for the publish guard. Each case makes a tiny git repo with a fake github remote and pushes to it.
// Why it exists: the guard must stop a branch going to GitHub by hand and let the publish script send main. Without a
//   test it could quietly stop working.
// How to use it: run node --test test/publish-guard.test.mjs. npm run verify runs it too.
// Next step: when you change the guard or the publish script, add a case here that fails without the change.
//
// Terms, each with its concept page in the continuity bible:
//   gate: docs/4-explanation/concepts/GATE.md
//   backslide (what these tests guard against): docs/4-explanation/concepts/BACKSLIDE.md
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { guard, isPublishTarget, loadRemotes } from "../scripts/guard-publish-target.mjs";

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const GUARD = path.join(REPO, "scripts", "guard-publish-target.mjs");
const PUBLISH = path.join(REPO, "scripts", "publish-to-github.sh");
const CFG = loadRemotes();

// Every git call runs with its own identity and no global config, so no case can touch the real repository.
// A hook (pre-commit runs these tests) hands down GIT_DIR and GIT_INDEX_FILE; those are dropped so the sandbox is its own repo.
// The caller may also have set BIBLE_PUBLISH or ALLOW_MAIN_PUSH (publish-to-github.sh does); drop those so the sandbox starts clean.
function cleanEnv(extra = {}) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && k !== "BIBLE_PUBLISH" && k !== "ALLOW_MAIN_PUSH"));
  return {
    ...env,
    ...extra,
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.com",
    GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.com",
  };
}
function git(cwd, args, env = {}) {
  return spawnSync("git", args, { cwd, encoding: "utf8", env: cleanEnv(env) });
}

/** A work repo on main with one commit, a bare `github` and a bare `origin`, and a pre-push hook that runs only the guard. */
function sandbox() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "publish-guard-"));
  const work = path.join(dir, "work");
  fs.mkdirSync(work);
  assert.equal(git(work, ["init", "-q", "-b", "main"]).status, 0);
  fs.writeFileSync(path.join(work, "a.txt"), "one\n");
  assert.equal(git(work, ["add", "a.txt"]).status, 0);
  assert.equal(git(work, ["commit", "-q", "-m", "one"]).status, 0);
  for (const name of ["github", "origin"]) {
    const bare = path.join(dir, `${name}.git`);
    assert.equal(git(dir, ["init", "-q", "--bare", "-b", "main", bare]).status, 0);
    assert.equal(git(work, ["remote", "add", name, bare]).status, 0);
  }
  const hooks = path.join(dir, "hooks");
  fs.mkdirSync(hooks);
  fs.writeFileSync(path.join(hooks, "pre-push"), `#!/usr/bin/env bash\nexec node "${GUARD}" "$@"\n`, { mode: 0o755 });
  assert.equal(git(work, ["config", "core.hooksPath", hooks]).status, 0);
  return { dir, work };
}

test("the config names GitLab origin as the record and GitHub as the publish target, and the guard knows the target by name or url", () => {
  assert.equal(CFG.record.remote, "origin");
  assert.match(CFG.record.url, /gitlab\.com/);
  assert.equal(CFG.publish.remote, "github");
  assert.match(CFG.publish.url, /github\.com/);
  assert.equal(isPublishTarget(CFG, "github", ""), true);
  assert.equal(isPublishTarget(CFG, "mirror", "https://github.com/enclave402/continuity-bible"), true);
  assert.equal(isPublishTarget(CFG, "origin", CFG.record.url), false);
});

test("guard() lets a branch go to origin, refuses a branch or a deletion to github, and lets main through only with the publish flag", () => {
  const line = "refs/heads/claude/x 1111111 refs/heads/claude/x 0000000";
  assert.deepEqual(guard(CFG, "origin", "", [line], {}), { ok: true, problems: [] });
  const branch = guard(CFG, "github", "", [line], {});
  assert.equal(branch.ok, false);
  assert.ok(branch.problems.some((p) => p.includes("branch push")), branch.problems.join("\n"));
  const del = guard(CFG, "github", "", ["(delete) 0000000000000000000000000000000000000000 refs/heads/main 1111111"], { BIBLE_PUBLISH: "1" });
  assert.equal(del.ok, false);
  assert.ok(del.problems.some((p) => p.includes("deleting")), del.problems.join("\n"));
  const mainNoFlag = guard(CFG, "github", "", ["refs/heads/main 1111111 refs/heads/main 0000000"], {});
  assert.equal(mainNoFlag.ok, false);
  assert.ok(mainNoFlag.problems.some((p) => p.includes("BIBLE_PUBLISH=1")), mainNoFlag.problems.join("\n"));
  assert.deepEqual(guard(CFG, "github", "", ["refs/heads/main 1111111 refs/heads/main 0000000"], { BIBLE_PUBLISH: "1" }), { ok: true, problems: [] });
  assert.equal(guard(CFG, "github", "", [], { BIBLE_PUBLISH: "1" }).ok, false);
});

test("through git: a branch pushed to the fake github remote is refused, main without the flag is refused, main with it lands, origin takes a branch", () => {
  const { work, dir } = sandbox();
  const branch = git(work, ["push", "-q", "github", "HEAD:refs/heads/claude/feature"]);
  assert.notEqual(branch.status, 0);
  assert.match(branch.stderr, /refused/);
  assert.match(branch.stderr, /branch push/);
  const mainNoFlag = git(work, ["push", "-q", "github", "main"]);
  assert.notEqual(mainNoFlag.status, 0);
  assert.match(mainNoFlag.stderr, /BIBLE_PUBLISH=1 is not set/);
  assert.equal(git(dir, ["--git-dir", path.join(dir, "github.git"), "rev-parse", "--verify", "--quiet", "refs/heads/main"]).status, 1, "nothing landed on the fake github");
  const mainFlag = git(work, ["push", "-q", "github", "main"], { BIBLE_PUBLISH: "1" });
  assert.equal(mainFlag.status, 0, mainFlag.stderr);
  const landed = git(dir, ["--git-dir", path.join(dir, "github.git"), "rev-parse", "refs/heads/main"]);
  assert.equal(landed.stdout.trim(), git(work, ["rev-parse", "HEAD"]).stdout.trim());
  const toOrigin = git(work, ["push", "-q", "origin", "HEAD:refs/heads/claude/feature"]);
  assert.equal(toOrigin.status, 0, toOrigin.stderr);
});

test("the real pre-push hook runs the guard first and still refuses a direct push to main elsewhere", () => {
  const hook = fs.readFileSync(path.join(REPO, "scripts", "git-hooks", "pre-push"), "utf8");
  assert.ok(hook.includes("guard-publish-target.mjs"), "the hook must call the guard");
  assert.ok(hook.indexOf("guard-publish-target.mjs") < hook.indexOf("ALLOW_MAIN_PUSH:-0"), "the guard runs before the main check");
  assert.ok(hook.includes("npm run --silent verify"), "the gate still runs on every push");
});

test("publish-to-github.sh refuses off main, a dirty tree, and a main that is not the tip of origin/main", () => {
  const { work } = sandbox();
  const run = (args = []) => spawnSync("bash", [PUBLISH, ...args], { cwd: work, encoding: "utf8", env: cleanEnv() });
  assert.equal(git(work, ["switch", "-q", "-c", "claude/feature"]).status, 0);
  const offMain = run();
  assert.equal(offMain.status, 1);
  assert.match(offMain.stderr, /not main/);
  assert.equal(git(work, ["switch", "-q", "main"]).status, 0);
  fs.writeFileSync(path.join(work, "a.txt"), "two\n");
  const dirty = run();
  assert.equal(dirty.status, 1);
  assert.match(dirty.stderr, /not clean/);
  assert.equal(git(work, ["checkout", "-q", "--", "a.txt"]).status, 0);
  // origin has no main yet, so nothing on it can be published: refused before any gate runs.
  const noTip = run(["--dry-run"]);
  assert.equal(noTip.status, 1);
  assert.match(noTip.stderr, /publish refused/);
  // main is one commit ahead of origin/main: refused, with the merge request as the way.
  assert.equal(git(work, ["push", "-q", "origin", "main"]).status, 0);
  fs.writeFileSync(path.join(work, "b.txt"), "two\n");
  assert.equal(git(work, ["add", "b.txt"]).status, 0);
  assert.equal(git(work, ["commit", "-q", "-m", "two"]).status, 0);
  const ahead = run(["--dry-run"]);
  assert.equal(ahead.status, 1);
  assert.match(ahead.stderr, /Only the tip of origin\/main is published/);
  assert.match(ahead.stderr, /merge request/);
});

test("no case changed the real repository's remotes, hooks or shared config", () => {
  const remotes = spawnSync("git", ["remote"], { cwd: REPO, encoding: "utf8" }).stdout.split("\n").filter(Boolean).sort();
  assert.ok(remotes.includes("origin"));
  // A sandbox git init that inherits GIT_DIR from a hook would re-initialise the real repo as bare. cleanEnv() prevents it.
  assert.notEqual(spawnSync("git", ["config", "--get", "core.bare"], { cwd: REPO, encoding: "utf8" }).stdout.trim(), "true");
});
