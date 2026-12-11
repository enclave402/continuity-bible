// balloons.test.mjs: tests for the balloon rules, the reference check and its example folder.
// What this is: the proof that the balloon rule page cites real findings, and that the reference check fails each broken case by name.
// Why it exists: a balloon rule that no test reads can drift from the check. Each rule has one case here that fails without it.
// How to use it: run node --test test/balloons.test.mjs. npm test runs it too.
// Next step: when you add a rule to docs/3-reference/BALLOON-RULES.md, add one broken case here that the check must catch.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const DIR = path.resolve("examples/balloons");
const CHECK = path.join(DIR, "check-balloons.mjs");
const ANCHORS = JSON.parse(fs.readFileSync(path.join(DIR, "speaker-anchors.json"), "utf8"));
const GOOD_PAGE = fs.readFileSync(path.join(DIR, "site/good.html"), "utf8");

// Run the check on a folder made from the example with one edit; returns the exit code and the printed text.
function runWith(edit) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "balloons-"));
  fs.mkdirSync(path.join(tmp, "site"));
  const anchors = structuredClone(ANCHORS);
  let page = GOOD_PAGE;
  edit({ anchors, setPage: (p) => { page = p; } });
  fs.writeFileSync(path.join(tmp, "speaker-anchors.json"), JSON.stringify(anchors));
  fs.writeFileSync(path.join(tmp, "site/good.html"), page);
  const r = spawnSync(process.execPath, [CHECK, "--dir", tmp], { encoding: "utf8" });
  fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  return { status: r.status, out: r.stdout + r.stderr };
}
const slot = (a) => a.slots["example-panel-picture"].arjin;

test("the rule page cites the three findings, and each one exists in research/FINDINGS.jsonl", () => {
  const rules = fs.readFileSync("docs/3-reference/BALLOON-RULES.md", "utf8");
  const ids = new Set(fs.readFileSync("research/FINDINGS.jsonl", "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l).id));
  for (const id of ["ehk-14", "ehk-15", "ehk-10"]) {
    assert.ok(rules.includes(`\`${id}\``), `BALLOON-RULES.md does not cite ${id}`);
    assert.ok(ids.has(id), `research/FINDINGS.jsonl has no ${id}`);
  }
});

test("the schema file is the one the rule page names", () => {
  const s = JSON.parse(fs.readFileSync("schemas/speaker-anchors.v1.schema.json", "utf8"));
  assert.equal(s.$id, "speaker-anchors.v1");
  assert.ok(s.required.includes("slots"));
});

test("the example folder passes the reference check", () => {
  const r = spawnSync(process.execPath, [CHECK, "--dir", DIR], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("the check's own self-test passes", () => {
  const r = spawnSync(process.execPath, [CHECK, "--self-test"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("a mouth outside the face box fails by name (rule 1: the tail needs a mouth on the face)", () => {
  const r = runWith(({ anchors }) => { slot(anchors).mouth = [0.95, 0.95]; });
  assert.equal(r.status, 1);
  assert.match(r.out, /the mouth is outside the face box/);
});

test("a balloon with no speaker fails by name (rule 1: a tail needs a speaker)", () => {
  const r = runWith(({ setPage }) => setPage(GOOD_PAGE.replace(' data-speaker="arjin"', "")));
  assert.equal(r.status, 1);
  assert.match(r.out, /has no data-speaker/);
});

test("a page with balloons but no drawer script fails by name (rule 4: placement is drawn by code)", () => {
  const r = runWith(({ setPage }) => setPage(GOOD_PAGE.replace('<script type="module" src="js/components/balloon.js"></script>', "")));
  assert.equal(r.status, 1);
  assert.match(r.out, /does not load js\/components\/balloon\.js/);
});

test("a point off the picture fails by name", () => {
  const r = runWith(({ anchors }) => { slot(anchors).mouth = [1.5, 0.3]; });
  assert.equal(r.status, 1);
  assert.match(r.out, /mouth must be/);
});
