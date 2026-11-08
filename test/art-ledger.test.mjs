/**
 * What this is: Tests that a valid art ledger passes and a bad art ledger fails with a clear error.
 * Why it exists: The art ledger check must catch a bad row before a picture is used.
 * How to use it: Run node --test test/art-ledger.test.mjs.
 * Next step: Run npm run verify.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fkGrade } from "../scripts/reading-grade.mjs";
import { checkLedger, fixtures, loadSchema, selfTest } from "../scripts/check-art-ledger.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function proseGrade(file) {
  let text = fs.readFileSync(path.join(ROOT, file), "utf8");
  text = text.replace(/^---\n[\s\S]*?\n---\n/, "");
  text = text.replace(/```[\s\S]*?```/g, " ");
  text = text.replace(/\]\([^)]*\)/g, " ");
  text = text.replace(/https?:\/\/\S+/g, " ");
  text = text.replace(/[#>*_`[\]]/g, " ");
  return fkGrade(text);
}

test("built-in art ledger fixtures agree with the schema", () => {
  const result = selfTest();
  assert.equal(result.ok, true, result.lines.filter((line) => line.startsWith("FAIL")).join("\n"));
});

test("valid ledgers pass and malformed ledgers name the bad field", () => {
  const schema = loadSchema();
  for (const item of fixtures(schema)) {
    const problems = checkLedger(item.data, schema);
    if (item.ok) {
      assert.deepEqual(problems, [], `${item.name} should pass, got ${problems[0] || ""}`);
    } else {
      assert.ok(problems.length > 0, `${item.name} should fail`);
      assert.ok(problems.some((line) => line.includes(item.match)), `${item.name} should mention ${item.match}, got ${problems[0]}`);
    }
  }
});

test("the art ledger check --test command exits 0", () => {
  const run = spawnSync(process.execPath, ["scripts/check-art-ledger.mjs", "--test"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr || run.stdout);
  assert.match(run.stdout, /art ledger self-test: pass/);
});

test("new art ledger docs read at grade 8 or below", () => {
  const docs = [
    "docs/3-reference/ART-RUN-LEDGER-AND-PROMPT-AUDIT-SSOT.md",
    "docs/2-how-to/HOW-TO-RUN-AN-ART-LEDGER.md",
    "skills/art-ledger/SKILL.md"
  ];
  for (const file of docs) {
    const grade = proseGrade(file);
    assert.ok(grade !== null && grade <= 8, `${file} reads at grade ${grade}`);
  }
});
