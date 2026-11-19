/**
 * What this is: the tests for the plan gate (scripts/check-plan.mjs).
 * Why it exists: the gate must fail on a new failure, on a fixed item left on the list, and on a phase marked done too early.
 * How to use it: node --test test/check-plan.test.mjs, or npm test.
 * Next step: if you change how the gate decides, add the case here first.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { judge, shrink, runPhase } from "../scripts/check-plan.mjs";

const plan = (status = "open") => ({ phases: { "1": { status, check: [] } } });
const item = (id, ok) => ({ id, text: id, ok, evidence: "e", phase: "1" });

test("a listed open item passes the gate", () => assert.deepEqual(judge(plan(), [item("p1.a", false)], new Set(["p1.a"])), []));
test("a new failure fails the gate", () => assert.match(judge(plan(), [item("p1.a", false)], new Set()).join(), /new failure p1.a/));
test("a fixed item still on the list fails the gate", () => assert.match(judge(plan(), [item("p1.a", true)], new Set(["p1.a"])).join(), /leaves the list/));
test("a phase marked done with a failing item fails", () => assert.match(judge(plan("done"), [item("p1.a", false)], new Set(["p1.a"])).join(), /marked done but p1.a fails/));
test("a phase marked done with every item green passes", () => assert.deepEqual(judge(plan("done"), [item("p1.a", true)], new Set()), []));
test("an unknown status fails", () => assert.match(judge(plan("finished"), [], new Set()).join(), /status "finished"/));
test("the list only shrinks", () => {
  const items = [item("p1.a", false), item("p1.b", false), item("p1.c", true)];
  assert.deepEqual(shrink(items, new Set(["p1.a", "p1.c"]), true), { "p1.a": 1 });
});
test("a first list is seeded from every failure", () => assert.deepEqual(shrink([item("p1.a", false), item("p1.b", true)], new Set(), false), { "p1.a": 1 }));
test("the example phases report their items", () => {
  assert.equal(runPhase("0", { check: ["node", "examples/plan/phase-guards.mjs"] })[0].ok, true);
  assert.equal(runPhase("1", { check: ["node", "examples/plan/phase-build.mjs"] })[0].ok, false);
});
test("a check that prints no item list is one failed item", () => {
  const [it] = runPhase("9", { check: ["node", "-e", "console.log('not json')"] });
  assert.equal(it.ok, false);
  assert.match(it.evidence, /gave no item list/);
});
