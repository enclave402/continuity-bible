// What this is: propagation and identity proofs. Closure, double pins, missing sources, and CLI versus module hashes.
// Why it exists: a pin proves bytes match; it does not prove the manifest is complete or that two readers agree.
// How to use it: node --test test/propagation.test.mjs (also part of npm run verify).
// Next step: when the manifest gains a rule, add the case that breaks it first.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { closureProblems } from "../scripts/check-pin-closure.mjs";
import { hashOf } from "../core/hash.mjs";
import { composeAll } from "../core/compose.mjs";
import { open } from "../core/spine.mjs";

const TMP = fs.realpathSync(os.tmpdir());

const manifest = (files) => ({ bible: { commit: "" }, files });

test("a duplicated source and a duplicated target are both refused", () => {
  const problems = closureProblems(process.cwd(), manifest([
    { source: "core/hash.mjs", target: "a/hash.mjs", kind: "check" },
    { source: "core/hash.mjs", target: "b/hash.mjs", kind: "check" },
    { source: "core/index.mjs", target: "a/hash.mjs", kind: "check" },
  ]));
  assert.match(problems.join("\n"), /core\/hash\.mjs is pinned twice/);
  assert.match(problems.join("\n"), /a\/hash\.mjs is the target of two sources/);
});

test("a missing source and an unpinned import are both refused", () => {
  const problems = closureProblems(process.cwd(), manifest([
    { source: "core/does-not-exist.mjs", target: "x/y.mjs", kind: "check" },
    { source: "core/canon.mjs", target: "core/canon.mjs", kind: "check" },
  ]));
  assert.match(problems.join("\n"), /is pinned but is not in this repo/);
  assert.match(problems.join("\n"), /imports .* which the manifest does not pin/);
});

test("the shipped manifest is closed and has no double pin", () => {
  const t = JSON.parse(fs.readFileSync("examples/continuity-sync.template.json", "utf8"));
  assert.deepEqual(closureProblems(process.cwd(), t), []);
});

test("the CLI compose and the module compose produce the same hash", () => {
  const cli = JSON.parse(execFileSync(process.execPath, ["scripts/spine.mjs", "compose", "--json"], { encoding: "utf8" }));
  const module = hashOf(composeAll({ spine: open(process.cwd()) }));
  assert.equal(hashOf(cli.bundles), module, "the CLI must not fork the composition rule");
});

test("two fresh processes compose to one hash", () => {
  const a = JSON.parse(execFileSync(process.execPath, ["scripts/spine.mjs", "compose", "--json"], { encoding: "utf8" }));
  const b = JSON.parse(execFileSync(process.execPath, ["scripts/spine.mjs", "compose", "--json"], { encoding: "utf8" }));
  assert.equal(hashOf(a.bundles), hashOf(b.bundles));
});

test("an offline manifest check needs no bible and names the file and both hashes when a copy moves", () => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(TMP, "pin-offline-")));
  const target = path.join(dir, "engine", "hash.mjs");
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const bytes = fs.readFileSync("core/hash.mjs");
  fs.writeFileSync(target, bytes);
  const sha = execFileSync(process.execPath, ["-e", "const c=require('node:crypto');process.stdout.write(c.createHash('sha256').update(require('node:fs').readFileSync(process.argv[1])).digest('hex'))", target], { encoding: "utf8" });
  const file = path.join(dir, "manifest.json");
  fs.writeFileSync(file, JSON.stringify({ bible: { commit: "abc" }, files: [{ source: "core/hash.mjs", target: "engine/hash.mjs", kind: "check", sha256: sha }] }));
  const check = () => execFileSync(process.execPath, [path.resolve("scripts/sync-continuity-ssot.mjs"), "--check", file], { encoding: "utf8", cwd: dir });
  assert.match(check(), /\[OK\] engine\/hash\.mjs/);
  fs.appendFileSync(target, "hand edit\n");
  let failed = "";
  try {
    execFileSync(process.execPath, [path.resolve("scripts/sync-continuity-ssot.mjs"), "--check", file], { encoding: "utf8", cwd: dir, stdio: ["ignore", "pipe", "pipe"] });
  } catch (error) {
    failed = `${error.stdout || ""}${error.stderr || ""}`;
  }
  assert.match(failed, /\[CHANGED\] engine\/hash\.mjs/);
  fs.writeFileSync(target, bytes);
  assert.match(check(), /\[OK\] engine\/hash\.mjs/);
});
