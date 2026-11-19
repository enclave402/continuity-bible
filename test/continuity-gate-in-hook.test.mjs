/**
 * What this is: a test that the continuity gate gives the same answer inside a git commit hook as outside one.
 * Why it exists: a hook sets GIT_DIR. Gate G20 then read this repo's pipeline instead of the fixture's, and every
 *   commit that touched scripts/ or test/ from a worktree failed on a clean fixture (found 2026-11-19).
 * How to use it: node --test test/continuity-gate-in-hook.test.mjs, or npm test.
 * Next step: any new git call about another folder passes env: gitEnvFor() from scripts/verify-continuity.mjs.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync, execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gitEnvFor } from "../scripts/verify-continuity.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GATE = path.join(ROOT, "scripts", "verify-continuity.mjs");
const FIXTURE = path.join(ROOT, "proposals", "gates-phase-3", "fixtures", "repo-clean", "continuity-bible");

test("the clean fixture passes every gate with a hook's GIT_DIR set", () => {
  const gitDir = execFileSync("git", ["rev-parse", "--absolute-git-dir"], { cwd: ROOT, encoding: "utf8", env: gitEnvFor() }).trim();
  const r = spawnSync(process.execPath, [GATE, "--root", FIXTURE], { encoding: "utf8", env: { ...process.env, GIT_DIR: gitDir } });
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout, /^FAIL /m, r.stdout);
});

test("the git environment for another folder drops the hook's variables", () => {
  process.env.GIT_DIR = "/tmp/not-this-repo";
  process.env.GIT_INDEX_FILE = "/tmp/not-this-index";
  try {
    const env = gitEnvFor();
    assert.equal(env.GIT_DIR, undefined);
    assert.equal(env.GIT_INDEX_FILE, undefined);
  } finally {
    delete process.env.GIT_DIR;
    delete process.env.GIT_INDEX_FILE;
  }
});
