// What this is: the folio test. It proves the page states what is canon, what is derived, what is proposed and the evidence.
// Why it exists: a calm page over silence is worse than no page, so the page must fail closed and must not change a verdict.
// How to use it: node --test test/folio.test.mjs (also part of npm run verify).
// Next step: when a folio state is added, add a case that shows the label and the envelope.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { runGates } from "../scripts/verify-continuity.mjs";

const TMP = fs.realpathSync(os.tmpdir());
const SCRIPT = path.resolve("scripts/folio.mjs");

test("the folio carries all four states, an envelope per block, and no script", () => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(TMP, "folio-")));
  const out = path.join(dir, "index.html");
  execFileSync(process.execPath, [SCRIPT, "--root", process.cwd(), "--out", out], { encoding: "utf8" });
  const html = fs.readFileSync(out, "utf8");
  for (const state of ["CANON", "DERIVED — NOT CANON", "PROPOSED — NOT CANON", "EVIDENCE"]) assert.ok(html.includes(state), `missing state ${state}`);
  assert.equal((html.match(/<script/gi) || []).length, 0, "the folio must run no script");
  assert.ok((html.match(/sha256:/g) || []).length >= 4, "every block names its source hash");
  assert.ok(html.includes("source: <code>canon/CANON.md</code>"), "the canon block names its source");
});

test("the folio refuses to build while the spine has a problem", () => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(TMP, "folio-bad-")));
  fs.cpSync(path.resolve("canon"), path.join(dir, "canon"), { recursive: true });
  fs.cpSync(path.resolve("registry"), path.join(dir, "registry"), { recursive: true });
  fs.cpSync(path.resolve("core"), path.join(dir, "core"), { recursive: true });
  fs.cpSync(path.resolve("scripts"), path.join(dir, "scripts"), { recursive: true });
  fs.cpSync(path.resolve("schemas"), path.join(dir, "schemas"), { recursive: true });
  fs.cpSync(path.resolve("character-registry.json"), path.join(dir, "character-registry.json"));
  fs.writeFileSync(path.join(dir, "registry", "props.json"), JSON.stringify({ schema: "continuity/props@1", schemaVersion: 1, props: [] }));
  fs.rmSync(path.join(dir, "registry", "timeline.json"));
  const result = spawnSync(process.execPath, [SCRIPT, "--root", dir, "--out", path.join(dir, "index.html")], { encoding: "utf8" });
  assert.notEqual(result.status, 0, "the command must exit non-zero when the spine is broken");
  assert.match(result.stderr, /folio refused/);
  assert.equal(fs.existsSync(path.join(dir, "index.html")), false, "a refused build writes no page");
});

test("the folio folder is not read by any gate, so deleting it changes no verdict", async () => {
  const config = path.resolve("gates/continuity.gates.json");
  const runner = fs.readFileSync(path.resolve("scripts/verify-continuity.mjs"), "utf8");
  assert.ok(!/"folio"|folio\//.test(runner), "the gate runner must not read the folio");
  const first = await runGates({ config, root: process.cwd(), ledger: "", only: "", failOn: "", json: true });
  fs.mkdirSync(path.resolve("folio"), { recursive: true });
  fs.writeFileSync(path.resolve("folio", "index.html"), "<!doctype html><p>derived</p>");
  const second = await runGates({ config, root: process.cwd(), ledger: "", only: "", failOn: "", json: true });
  assert.deepEqual(first.results.map((row) => [row.id, row.status]), second.results.map((row) => [row.id, row.status]));
});
