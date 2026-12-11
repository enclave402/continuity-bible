/**
 * What this is: tests for how tokenize.mjs finds the registry: --registry, CHARACTER_REGISTRY, this folder, a folder above.
 * Why it exists: a story repo runs its pinned copy from any folder, and must still read its own registry, never a guess.
 * How to use it: node --test test/tokenize-root.test.mjs
 * Next step: if you change findRoot in scripts/tokenize.mjs, add the case here first.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { findRoot } from "../scripts/tokenize.mjs";

const REGISTRY = { characters: { "rowan-thorne": { name: "Rowan", kind: "person", story: "s" } } };
/** A temp story repo: a registry at its root, the tokenize script pinned under scripts/engine/, and an empty sub folder. */
function repo() {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ntssot-tokroot-")));
  fs.writeFileSync(path.join(dir, "character-registry.json"), JSON.stringify(REGISTRY, null, 2));
  fs.mkdirSync(path.join(dir, "scripts", "engine"), { recursive: true });
  for (const f of ["tokenize.mjs", "names.mjs"]) fs.copyFileSync(path.join("scripts", f), path.join(dir, "scripts", "engine", f));
  fs.mkdirSync(path.join(dir, "notes"));
  return dir;
}

test("--registry wins, then CHARACTER_REGISTRY, then this folder, then the nearest folder above the script", () => {
  const dir = repo();
  const other = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ntssot-tokroot-other-")));
  fs.writeFileSync(path.join(other, "character-registry.json"), "{}");
  try {
    const from = path.join(dir, "scripts", "engine");
    assert.equal(findRoot({ args: ["x", "--registry", path.join(other, "character-registry.json")], env: { CHARACTER_REGISTRY: path.join(dir, "character-registry.json") }, cwd: dir, from }), other);
    assert.equal(findRoot({ args: [], env: { CHARACTER_REGISTRY: path.join(other, "character-registry.json") }, cwd: dir, from }), other);
    assert.equal(findRoot({ args: [], env: {}, cwd: other, from }), other, "a registry in the current folder is read before one above the script");
    assert.equal(findRoot({ args: [], env: {}, cwd: path.join(dir, "notes"), from }), dir, "no registry here: the nearest one above the script");
    assert.equal(findRoot({ args: ["--registry", "../character-registry.json"], env: {}, cwd: path.join(dir, "notes"), from }), dir, "a relative --registry is read from the current folder");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
    fs.rmSync(other, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  }
});

test("a pinned copy run from a sub folder tokenizes with the repo's registry; --registry reaches one elsewhere", () => {
  const dir = repo();
  try {
    fs.writeFileSync(path.join(dir, "page.md"), "Rowan waited.\n");
    const r = spawnSync(process.execPath, [path.join(dir, "scripts", "engine", "tokenize.mjs"), "page.md", "--text"], { cwd: path.join(dir, "notes"), encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(fs.readFileSync(path.join(dir, "page.md"), "utf8"), "{{rowan-thorne}} waited.\n");
    fs.writeFileSync(path.join(dir, "page2.md"), "Rowan left.\n");
    const flagged = spawnSync(process.execPath, [path.join(dir, "scripts", "engine", "tokenize.mjs"), "page2.md", "--text", "--registry", path.join(dir, "character-registry.json")], { cwd: os.tmpdir(), encoding: "utf8" });
    assert.equal(flagged.status, 0, flagged.stderr);
    assert.equal(fs.readFileSync(path.join(dir, "page2.md"), "utf8"), "{{rowan-thorne}} left.\n");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  }
});
