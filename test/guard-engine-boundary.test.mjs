// Tests for scripts/guard-engine-boundary.mjs.
// What this is: tests for the boundary check. Each case uses a tiny git repo.
// Why it exists: the list must fail a new line, pass an old line, and refuse to grow.
// How to use it: run node --test test/guard-engine-boundary.test.mjs. npm run verify runs it too.
// Next step: when you change the check, add a case here that fails without the change.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "scripts", "guard-engine-boundary.mjs");
const WORD = ["so", "ren"].join("");
const BASE = "scripts/guard-engine-boundary-baseline.json";

function cleanEnv() {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")));
  return {
    ...env,
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_AUTHOR_NAME: "t",
    GIT_AUTHOR_EMAIL: "t@example.com",
    GIT_COMMITTER_NAME: "t",
    GIT_COMMITTER_EMAIL: "t@example.com",
  };
}

function git(cwd, args) {
  return spawnSync("git", args, { cwd, env: cleanEnv(), encoding: "utf8" });
}

function run(cwd, args = []) {
  return spawnSync("node", [SCRIPT, "--root", cwd, ...args], { cwd, env: cleanEnv(), encoding: "utf8" });
}

function repo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "boundary-"));
  assert.equal(git(dir, ["init", "-q"]).status, 0);
  fs.mkdirSync(path.join(dir, "scripts"));
  fs.writeFileSync(path.join(dir, "scripts", "guard-engine-boundary.config.json"), `${JSON.stringify({
    _about: { what: "Words for a test.", why: "The check needs a list.", how: "The test writes it.", next: "Run the check." },
    words: [WORD],
    skip: ["scripts/guard-engine-boundary.config.json"],
  }, null, 2)}\n`);
  return dir;
}

function track(dir, rel, text) {
  const abs = path.join(dir, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, text);
  assert.equal(git(dir, ["add", "--", rel]).status, 0);
}

function putBaseline(dir, files) {
  fs.writeFileSync(path.join(dir, BASE), `${JSON.stringify({
    _about: { what: "Counts.", why: "A test list.", how: "The check reads it.", next: "Run the check." },
    files,
  }, null, 2)}\n`);
}

test("a clean repo passes", () => {
  const dir = repo();
  track(dir, "note.txt", "hello\n");
  const result = run(dir);
  assert.equal(result.status, 0, result.stderr);
});

test("a new bad line fails and prints the path and line", () => {
  const dir = repo();
  track(dir, "note.txt", `hello ${WORD}\n`);
  const result = run(dir);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /note\.txt:1:/);
});

test("an old counted line passes", () => {
  const dir = repo();
  track(dir, "note.txt", `${WORD}\n`);
  putBaseline(dir, { "note.txt": 1 });
  const result = run(dir);
  assert.equal(result.status, 0, result.stderr);
});

test("a higher count fails", () => {
  const dir = repo();
  track(dir, "note.txt", `${WORD}\n${WORD}\n`);
  putBaseline(dir, { "note.txt": 1 });
  const result = run(dir);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /note\.txt:2:/);
});

test("a lower count fails", () => {
  const dir = repo();
  track(dir, "note.txt", `${WORD}\n`);
  putBaseline(dir, { "note.txt": 2 });
  const result = run(dir);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /--update-baseline/);
});

test("update lowers a count", () => {
  const dir = repo();
  track(dir, "note.txt", `${WORD}\n`);
  putBaseline(dir, { "note.txt": 2 });
  const updated = run(dir, ["--update-baseline"]);
  assert.equal(updated.status, 0, updated.stderr);
  const files = JSON.parse(fs.readFileSync(path.join(dir, BASE), "utf8")).files;
  assert.deepEqual(files, { "note.txt": 1 });
  assert.equal(run(dir).status, 0);
});

test("update refuses to raise a count", () => {
  const dir = repo();
  track(dir, "note.txt", `${WORD}\n${WORD}\n`);
  putBaseline(dir, { "note.txt": 1 });
  const before = fs.readFileSync(path.join(dir, BASE), "utf8");
  const updated = run(dir, ["--update-baseline"]);
  assert.equal(updated.status, 1);
  assert.match(updated.stderr, /cannot raise/);
  assert.equal(fs.readFileSync(path.join(dir, BASE), "utf8"), before);
});

test("a second init fails", () => {
  const dir = repo();
  track(dir, "note.txt", "ok\n");
  assert.equal(run(dir, ["--init-baseline"]).status, 0);
  const again = run(dir, ["--init-baseline"]);
  assert.equal(again.status, 1);
  assert.match(again.stderr, /already exists/);
});

test("a missing config fails", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "boundary-"));
  assert.equal(git(dir, ["init", "-q"]).status, 0);
  const result = run(dir);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /is missing/);
});
