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
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gitEnvFor } from "../scripts/verify-continuity.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GATE = path.join(ROOT, "scripts", "verify-continuity.mjs");
const SUBSET = path.join(ROOT, "proposals", "gates-phase-3", "fixtures", "provenance.gates.json");
const FIXTURE = path.join(ROOT, "proposals", "gates-phase-3", "fixtures", "repo-clean", "continuity-bible");

test("the clean fixture passes the data gates with a hook's GIT_DIR set", () => {
  // G20 read another repo through git and was the only gate that a hook's GIT_DIR could misdirect. It is retired in
  // the ledger, so the remaining gates read files only. The subset still proves the runner is hook-safe.
  const gitDir = execFileSync("git", ["rev-parse", "--absolute-git-dir"], { cwd: ROOT, encoding: "utf8", env: gitEnvFor() }).trim();
  const r = spawnSync(process.execPath, [GATE, "--config", SUBSET, "--root", FIXTURE], { encoding: "utf8", env: { ...process.env, GIT_DIR: gitDir } });
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout, /^FAIL /m, r.stdout);
});

test("no firing gate reads another repo through git: the relator-app gate is retired", () => {
  const config = JSON.parse(fs.readFileSync(path.join(ROOT, "gates", "continuity.gates.json"), "utf8"));
  const gate = config.gates.find((row) => row.id === "G20-relator-sync-ci");
  assert.equal(gate.state, "retired");
  assert.ok(gate.retired.reason && gate.retired.owner && gate.retired.date);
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
