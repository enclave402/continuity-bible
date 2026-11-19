/**
 * What this is: the tests for the art ledger's append-only mode (check-art-ledger.mjs --base --head).
 * Why it exists: past tries were rewritten in place, and old pictures were logged again as new tries. Both must fail.
 * How to use it: node --test test/art-ledger-append.test.mjs, or npm test.
 * Next step: if a new way to rewrite history shows up, add it here as a failing case.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { appendProblems } from "../scripts/check-art-ledger.mjs";

const tryRow = (attempt, sha) => ({ attempt, prompt: "a compiled prompt", candidate_path: `art/plate_v${attempt}.png`, sha256: sha, grade: "pending", failure_reason: "" });
const ledger = (history) => ({ schema_version: "art-ledger.v1", plate: { plate_id: "plate", history } });
const A = "a".repeat(64);
const B = "b".repeat(64);

test("an unchanged ledger passes", () => assert.deepEqual(appendProblems(ledger([tryRow(1, A)]), ledger([tryRow(1, A)])), []));
test("a new try with a new picture passes", () => assert.deepEqual(appendProblems(ledger([tryRow(1, A)]), ledger([tryRow(1, A), tryRow(2, B)])), []));
test("an edited past try fails", () => {
  const edited = ledger([{ ...tryRow(1, A), prompt: "written after the picture was made" }]);
  assert.match(appendProblems(ledger([tryRow(1, A)]), edited).join(), /try 1 was changed/);
});
test("a removed plate fails", () => assert.match(appendProblems(ledger([tryRow(1, A)]), { schema_version: "art-ledger.v1" }).join(), /plate plate was removed/));
test("a new try that reuses an old sha256 fails", () => assert.match(appendProblems(ledger([tryRow(1, A)]), ledger([tryRow(1, A), tryRow(2, A)])).join(), /reuses sha256/));
