// What this is: tests for the five record gates G23 to G27, run as a child process the same way a person runs them.
// Why it exists: a gate that only agrees with itself proves nothing, so each one must pass a good fixture and reject a bad one.
// How to use it: run node --test test/continuity-gates.test.mjs, or npm test.
// Next step: when a gate rule changes, add a break to its invalid fixture and a matching case here.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GATES = ["g23-knowledge", "g24-props", "g25-proposals", "g26-world", "g27-facts"];

function node(script, args) {
  const out = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
  return { code: out.status, stdout: out.stdout || "", stderr: out.stderr || "" };
}

for (const gate of GATES) {
  test(`${gate} rejects its invalid fixture and accepts its valid one`, () => {
    const result = node(path.join(ROOT, "scripts", "gates", `${gate}.mjs`), ["--test"]);
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /self-test: pass \(valid ok, invalid rejected\)/);
  });
}

test("the live record set passes every record gate", () => {
  for (const gate of GATES) {
    const result = node(path.join(ROOT, "scripts", "gates", `${gate}.mjs`), ["--root", ROOT]);
    assert.equal(result.code, 0, `${gate}: ${result.stderr}`);
    assert.match(result.stdout, /: pass \(\d+ record\(s\) read\)/);
  }
});

test("every record gate is a script with the four header lines", () => {
  for (const gate of GATES) {
    const text = fs.readFileSync(path.join(ROOT, "scripts", "gates", `${gate}.mjs`), "utf8");
    for (const label of ["What this is:", "Why it exists:", "How to use it:", "Next step:"]) {
      assert.ok(text.includes(label), `${gate} is missing "${label}"`);
    }
  }
});
