/**
 * What this is: tests for the Inspector port and the pixel check of worn props.
 * Why it exists: to prove the check fails on the real mistakes: zero panels, a reading for another file, no frame, a wrong wrist, and readers who disagree (COA-412, COA-430).
 * How to use it: node --test test/pixel-readings.test.mjs
 * Next step: if you change scripts/check-pixel-readings.mjs, add the case here first.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { inspect, sha256File, sidecarAdapter, validateInspection } from "../scripts/inspector-port.mjs";
import { checkPixelReadings, observedWrist, PROP_SIDE_QUESTION } from "../scripts/check-pixel-readings.mjs";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pixel-readings-"));
const picture = (name, bytes) => { const f = path.join(dir, name); fs.writeFileSync(f, bytes); return f; };

const registry = { characters: { "test-lead": { props: [{ item_id: "test-watch", intrinsic_laterality: "ANATOMICAL_LEFT_WRIST" }] } } };
const reading = (file, model, answer, over = {}) => ({
  question_id: PROP_SIDE_QUESTION.id, question_version: PROP_SIDE_QUESTION.version,
  image_sha256: sha256File(file), model_id: model, answer: { presence: "worn", ...answer }, ...over,
});
const panel = (file, slug = "spread-1") => ({ slug, file, character_id: "test-lead", prop_id: "test-watch" });
const facingRight = { frame: "screen", facing: "facing_camera", screen_side: "SCREEN_RIGHT" }; // left wrist of a figure facing us
const facingLeft = { frame: "screen", facing: "facing_camera", screen_side: "SCREEN_LEFT" };   // right wrist of a figure facing us

test("port: a record with no model id or a bad hash is refused, with a fix", () => {
  const r = validateInspection({ question_id: "q", question_version: 1, image_sha256: "abc", answer: {} });
  assert.equal(r.valid, false);
  assert.ok(r.errors.some((e) => e.startsWith("model_id")));
  assert.ok(r.errors.some((e) => e.startsWith("image_sha256")));
});

test("port: inspect hashes the file itself and refuses a reading made on another file", async () => {
  const a = picture("a.png", "aaaa"), b = picture("b.png", "bbbb");
  const stale = reading(a, "m1", facingRight);
  await assert.rejects(inspect({ file: b, question: PROP_SIDE_QUESTION, adapter: () => stale }), /different file/);
  const ok = await inspect({ file: a, question: PROP_SIDE_QUESTION, adapter: () => JSON.stringify(stale) });
  assert.equal(ok.model_id, "m1");
  await assert.rejects(inspect({ file: a, question: { id: "prop-side", version: 2 }, adapter: () => stale }), /question version/);
});

test("port: the sidecar adapter picks the answer for this question and this exact file", async () => {
  const a = picture("c.png", "cccc");
  fs.writeFileSync(`${a}.inspection.json`, JSON.stringify([reading(a, "m1", facingRight)]));
  assert.equal((await inspect({ file: a, question: PROP_SIDE_QUESTION, adapter: sidecarAdapter() })).model_id, "m1");
  fs.writeFileSync(a, "changed bytes");
  await assert.rejects(inspect({ file: a, question: PROP_SIDE_QUESTION, adapter: sidecarAdapter() }), /no answer to "prop-side" for this exact file/);
});

test("observedWrist: code turns facing and screen side into a wrist; no frame is an error", () => {
  assert.deepEqual(observedWrist(facingRight), { wrist: "LEFT" });
  assert.deepEqual(observedWrist(facingLeft), { wrist: "RIGHT" });
  assert.deepEqual(observedWrist({ frame: "screen", facing: "back_to_camera", screen_side: "SCREEN_LEFT" }), { wrist: "LEFT" });
  assert.deepEqual(observedWrist({ frame: "anatomical", side: "left" }), { wrist: "LEFT" });
  assert.ok(observedWrist({ side: "left" }).error.includes("no frame"));
  assert.ok(observedWrist({ frame: "screen", facing: "facing_camera", screen_side: "NEAR_SIDE_FOREGROUND" }).error.includes("impossible"));
});

test("coverage floor: zero panels fails, never passes", () => {
  const out = checkPixelReadings({ registry, panels: [], readings: [] });
  assert.equal(out.ok, false);
  assert.match(out.floor.reason, /zero panels/);
});

test("two readers agree on the registry's wrist: pass", () => {
  const f = picture("ok.png", "ok");
  const out = checkPixelReadings({ registry, panels: [panel(f)], readings: [reading(f, "m1", facingRight), reading(f, "m2", facingRight)] });
  assert.equal(out.ok, true);
  assert.equal(out.summary.passed, 1);
});

test("the Spread 64 mistake: a left wrist read as SCREEN_LEFT on a camera-facing figure fails", () => {
  const f = picture("s64.png", "s64");
  const out = checkPixelReadings({ registry, panels: [panel(f, "s64")], readings: [reading(f, "m1", facingLeft), reading(f, "m2", facingLeft)] });
  assert.equal(out.ok, false);
  assert.match(out.results[0].problems[0], /read the RIGHT wrist; the registry says LEFT/);
});

test("an old reading with only side: left and no frame fails", () => {
  const f = picture("old.png", "old");
  const out = checkPixelReadings({ registry, panels: [panel(f)], readings: [reading(f, "m1", { side: "left" }), reading(f, "m2", { side: "left" })] });
  assert.equal(out.ok, false);
  assert.match(out.results[0].problems.join(" "), /no frame/);
});

test("a reading made for another file, or with no reading at all, fails as unread", () => {
  const f = picture("p.png", "p1"), g = picture("q.png", "q1");
  const out = checkPixelReadings({ registry, panels: [panel(f)], readings: [reading(g, "m1", facingRight), reading(g, "m2", facingRight)] });
  assert.equal(out.ok, false);
  assert.match(out.results[0].problems[0], /no reading for this exact file/);
});

test("one reader, or the same model twice, is not enough", () => {
  const f = picture("one.png", "one");
  const out = checkPixelReadings({ registry, panels: [panel(f)], readings: [reading(f, "m1", facingRight), reading(f, "m1", facingRight)] });
  assert.equal(out.ok, false);
  assert.match(out.results[0].problems[0], /1 reader/);
});

test("readers who disagree make the panel disputed, and it fails", () => {
  const f = picture("dis.png", "dis");
  const out = checkPixelReadings({ registry, panels: [panel(f)], readings: [reading(f, "m1", facingRight), reading(f, "m2", facingLeft)] });
  assert.equal(out.ok, false);
  assert.equal(out.results[0].status, "disputed");
});

test("a prop that is not worn fails unless a dated exemption with a reason covers the panel", () => {
  const f = picture("abs.png", "abs");
  const readings = [reading(f, "m1", { presence: "absent" }), reading(f, "m2", { presence: "absent" })];
  assert.equal(checkPixelReadings({ registry, panels: [panel(f)], readings }).ok, false);
  const ex = [{ slug: "spread-1", reason: "flashback, watch not yet given", expires: "2099-01-01" }];
  assert.equal(checkPixelReadings({ registry, panels: [panel(f)], readings, exemptions: ex }).ok, true);
  assert.equal(checkPixelReadings({ registry, panels: [panel(f)], readings, exemptions: [{ ...ex[0], expires: "2000-01-01" }] }).ok, false);
  assert.equal(checkPixelReadings({ registry, panels: [panel(f)], readings, exemptions: [{ slug: "spread-1", expires: "2099-01-01" }] }).ok, false, "an exemption with no reason does nothing");
});

test("a prop missing from the registry fails instead of passing", () => {
  const f = picture("noreg.png", "noreg");
  const out = checkPixelReadings({ registry: { characters: {} }, panels: [panel(f)], readings: [] });
  assert.equal(out.ok, false);
  assert.match(out.results[0].problems[0], /no prop/);
});
