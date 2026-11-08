// What this is: the tests for scripts/check-rules-on.mjs, the check that keeps every story rule on.
// Why it exists: to prove a story cannot turn a rule off, and that a dated gap can only shrink (ADR-011).
// How to use it: npm test, or node --test test/check-rules-on.test.mjs. Each test plants one problem and expects its line.
// Next step: when you add a rule the schema pins to true, add a test that turns it off.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { checkRulesOn, isDate, rulesThatStayOn } from "../scripts/check-rules-on.mjs";

const RULES = ["require_continuity", "require_blocking", "enforce_anchors"];
const TODAY = "2026-11-08";
const gap = (over = {}) => ({ rule: "require_blocking", reason: "old spreads have no eyeline yet", until: "2026-12-31", count: 5, ...over });
const run = (manifest, extra = {}) => checkRulesOn({ manifest, manifestFile: "visual-continuity.json", today: TODAY, ...extra });
const statuses = (result) => result.failures.map((line) => line.match(/^\[([A-Z_]+)\]/)?.[1]);

function tempManifest(manifest, storyFiles = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ntssot-rules-on-"));
  for (const [rel, json] of Object.entries(storyFiles)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), JSON.stringify(json));
  }
  const file = path.join(dir, "visual-continuity.json");
  fs.writeFileSync(file, JSON.stringify(manifest));
  return file;
}

test("the schema pins exactly the three rules on, and names them as the rules that stay on", () => {
  assert.deepEqual(rulesThatStayOn().sort(), [...RULES].sort());
});

test("a story entry with enforce_anchors: false fails", () => {
  const result = run({ stories: { a: { scenes_file: "s.json", enforce_anchors: false } } });
  assert.equal(result.ok, false);
  assert.deepEqual(statuses(result), ["OFF"]);
  assert.match(result.failures[0], /stories\.a: enforce_anchors is false\. A story may add rules but never turn one off/);
});

test("every rule turned off is caught, and so is a value that is not true", () => {
  const result = run({ stories: { a: { require_continuity: false, require_blocking: "no", enforce_anchors: 0 } } });
  assert.deepEqual(statuses(result), ["OFF", "OFF", "OFF"]);
});

test("a rule turned off in the manifest's defaults fails", () => {
  const result = run({ defaults: { require_blocking: false }, stories: { a: {} } });
  assert.deepEqual(statuses(result), ["OFF"]);
  assert.match(result.failures[0], /defaults: require_blocking is false/);
});

test("a story file the entry points at, with enforce_anchors: false, fails", () => {
  const file = tempManifest({ stories: { a: { file: "stories/a.json" } } }, { "stories/a.json": { id: "a", enforce_anchors: false } });
  const result = checkRulesOn({ manifest: JSON.parse(fs.readFileSync(file, "utf8")), manifestFile: file, today: TODAY });
  assert.deepEqual(statuses(result), ["OFF"]);
  assert.match(result.failures[0], /stories\/a\.json: enforce_anchors is false/);
});

test("a rule left out or set to true passes", () => {
  const result = run({ stories: { a: {}, b: { require_continuity: true, require_blocking: true, enforce_anchors: true } } });
  assert.equal(result.ok, true);
});

test("a gap whose count matches passes and prints its count every run", () => {
  const result = run({ stories: { a: { gaps: [gap()] } } }, { counts: { a: { require_blocking: 5 } } });
  assert.equal(result.ok, true);
  assert.ok(result.lines.some((line) => line.startsWith("[GAP] a require_blocking: 5 misses, open until 2026-12-31")));
});

test("a gap whose count rises fails", () => {
  const result = run({ stories: { a: { gaps: [gap()] } } }, { counts: { a: { require_blocking: 6 } } });
  assert.deepEqual(statuses(result), ["ROSE"]);
  assert.match(result.failures[0], /6 misses, up from 5/);
});

test("a gap whose count falls fails until the gap is lowered, so it cannot grow back", () => {
  const result = run({ stories: { a: { gaps: [gap()] } } }, { counts: { a: { require_blocking: 3 } } });
  assert.deepEqual(statuses(result), ["SHRANK"]);
  assert.match(result.failures[0], /set its count to 3/);
});

test("a gap with no misses left asks to be deleted", () => {
  const result = run({ stories: { a: { gaps: [gap()] } } }, { counts: { a: {} } });
  assert.deepEqual(statuses(result), ["CLOSED"]);
});

test("a gap past its date fails, even when the count matches", () => {
  const result = run({ stories: { a: { gaps: [gap({ until: "2026-11-07" })] } } }, { counts: { a: { require_blocking: 5 } } });
  assert.deepEqual(statuses(result), ["EXPIRED"]);
});

test("a gap is still open on its last day", () => {
  const result = run({ stories: { a: { gaps: [gap({ until: TODAY })] } } }, { counts: { a: { require_blocking: 5 } } });
  assert.equal(result.ok, true);
});

test("misses for a rule with no dated gap fail", () => {
  const result = run({ stories: { a: {} } }, { counts: { a: { enforce_anchors: 2 } } });
  assert.deepEqual(statuses(result), ["NO_GAP"]);
});

test("a gap without a reason, a real date, a whole count or a known rule fails", () => {
  for (const bad of [{ reason: " " }, { until: "2026-02-30" }, { until: "soon" }, { count: 0 }, { count: 2.5 }, { rule: "require_files" }]) {
    const result = run({ stories: { a: { gaps: [gap(bad)] } } }, { counts: { a: { require_blocking: 5 } } });
    assert.ok(statuses(result).includes("BAD_GAP"), JSON.stringify(bad));
  }
  assert.deepEqual(statuses(run({ stories: { a: { gaps: "none" } } })), ["BAD_GAP"]);
});

test("two gaps for one rule fail", () => {
  const result = run({ stories: { a: { gaps: [gap(), gap()] } } }, { counts: { a: { require_blocking: 5 } } });
  assert.deepEqual(statuses(result), ["BAD_GAP"]);
});

test("with no counts, a gap's date and shape are still checked, and it says it was not counted", () => {
  const result = run({ stories: { a: { gaps: [gap()] } } });
  assert.equal(result.ok, true);
  assert.ok(result.lines.some((line) => line.startsWith("[NOT_COUNTED] a require_blocking")));
});

test("isDate takes only real days", () => {
  assert.equal(isDate("2026-12-31"), true);
  assert.equal(isDate("2027-02-29"), false);
  assert.equal(isDate("31-12-2026"), false);
});

test("the command line passes the bible's example manifest and fails a story that turns a rule off", () => {
  const cli = (args) => spawnSync(process.execPath, ["scripts/check-rules-on.mjs", ...args], { encoding: "utf8" });
  const good = cli(["examples/visual-continuity.json", "--today", TODAY]);
  assert.equal(good.status, 0, good.stderr);
  const file = tempManifest({ stories: { a: { file: "a.json" } } }, { "a.json": { enforce_anchors: false } });
  const bad = cli([file, "--today", TODAY]);
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /\[OFF\] a\.json: enforce_anchors is false/);
  const counted = tempManifest({ stories: { a: { gaps: [gap()] } } });
  const countsFile = path.join(path.dirname(counted), "counts.json");
  fs.writeFileSync(countsFile, JSON.stringify({ a: { require_blocking: 7 } }));
  const rose = cli([counted, "--counts", countsFile, "--today", TODAY]);
  assert.equal(rose.status, 1);
  assert.match(rose.stdout, /\[ROSE\] a require_blocking: 7 misses, up from 5/);
  assert.equal(cli([counted, "--today", "tomorrow"]).status, 2);
});
