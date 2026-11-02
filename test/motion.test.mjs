// motion.test.mjs: tests for the film fields of ADR-009 (camera, timing, scale, grade, lighting, overlays, video surfaces).
// What this is: tests for the motion and film blocks. They must fit the shot sheet and registry schemas, and a bad value fails by name.
// Why it exists: the film fields are optional. A still story must pass as before, and a film must be checked as strictly.
// How to use it: run node --test test/motion.test.mjs. npm run verify runs it too.
// Next step: when you add a film field, add one case here that fails without it.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { readJson, validate, withoutNotes } from "../scripts/lib.mjs";

const SHEET_SCHEMA = readJson("scripts/shot-sheet.v1.schema.json");
const REGISTRY_SCHEMA = readJson("scripts/character-registry.v1.schema.json");
const MOTION = "examples/motion/shot-sheet.json";
const STILL = "examples/continuity/shot-sheet.json";
const SKIP = new Set([".git", "node_modules", ".worktrees", ".context", "research"]);
const notes = (j) => withoutNotes(structuredClone(j));
const sheetProblems = (j) => validate(SHEET_SCHEMA, notes(j));
const motionShot = () => notes(readJson(MOTION)).scenes["14-read-at-1152"].shots[0];
function withShot(edit) {
  const j = notes(readJson(MOTION));
  edit(j.scenes["14-read-at-1152"].shots[0], j);
  return sheetProblems(j);
}
function copyRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ntssot-motion-"));
  fs.cpSync(process.cwd(), dir, { recursive: true, filter: (src) => !path.relative(process.cwd(), src).split(path.sep).some((p) => SKIP.has(p)) });
  return dir;
}
function editJson(dir, rel, fn) { const f = path.join(dir, rel); const j = JSON.parse(fs.readFileSync(f, "utf8")); fn(j); fs.writeFileSync(f, JSON.stringify(j, null, 2) + "\n"); }
const run = (dir, script, args = []) => spawnSync(process.execPath, [path.join(dir, "scripts", script), ...args], { cwd: dir, encoding: "utf8" });

test("the example film sheet fits the shot sheet schema", () => {
  assert.deepEqual(sheetProblems(readJson(MOTION)), []);
});

test("a still-image sheet with no film blocks still fits: every film field is optional", () => {
  const still = readJson(STILL);
  for (const key of ["edit", "grades"]) assert.equal(key in still, false);
  assert.deepEqual(sheetProblems(still), []);
});

test("film blocks added to the still example pass the whole gate, and the scene still compiles", () => {
  const dir = copyRepo();
  try {
    const motion = notes(readJson(MOTION));
    editJson(dir, STILL, (j) => {
      j.edit = motion.edit;
      j.grades = motion.grades;
      const scene = j.scenes["14-read-at-1152"];
      scene.grade = "late-night-kitchen";
      scene.lighting = motion.scenes["14-read-at-1152"].lighting;
      const [a, b] = motion.scenes["14-read-at-1152"].shots;
      Object.assign(scene.shots[0], { camera: a.camera, timing: a.timing, overlays: a.overlays });
      Object.assign(scene.shots[1], { camera: b.camera, timing: b.timing, scale: b.scale, overlays: b.overlays });
    });
    const r = run(dir, "check.mjs");
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const c = run(dir, "compile-shot.mjs", ["14-read-at-1152"]);
    assert.equal(c.status, 0, c.stderr);
    assert.equal((c.stdout.match(/^=== 14-read-at-1152 · shot /gm) || []).length, 3);
    assert.doesNotMatch(c.stdout, /\{\{/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("an overlay may not hold its words: text is refused, text_ref is required", () => {
  assert.match(withShot((s) => { s.overlays[0].text = "typed words"; }).join("\n"), /overlays\[0\]: unknown field text/);
  assert.match(withShot((s) => { delete s.overlays[0].text_ref; }).join("\n"), /overlays\[0\]: missing text_ref/);
});

test("camera numbers out of range fail by name", () => {
  assert.match(withShot((s) => { s.camera.focus_plane.position = 1.5; }).join("\n"), /focus_plane\.position: above 1/);
  assert.match(withShot((s) => { s.camera.elevation_deg = -120; }).join("\n"), /elevation_deg: below -90/);
  assert.match(withShot((s) => { s.camera.azimuth_deg = 360; }).join("\n"), /azimuth_deg: must be below 360/);
  assert.match(withShot((s) => { s.camera.lens_equiv_mm = 0; }).join("\n"), /lens_equiv_mm: must be above 0/);
});

test("a camera move, cadence or transition outside the list fails, naming the allowed words", () => {
  assert.match(withShot((s) => { s.camera.camera_move = "spin"; }).join("\n"), /camera_move: must be one of static, drift, push-in/);
  assert.match(withShot((s) => { s.timing.motion_cadence = "fours"; }).join("\n"), /motion_cadence: must be one of ones, twos/);
  assert.match(withShot((s) => { s.timing.transition_out = "star-wipe"; }).join("\n"), /transition_out: must be one of cut, dissolve/);
});

test("timecode, scale and grade values must have the right form", () => {
  assert.match(withShot((s) => { s.timing.tc_in = "1:00"; }).join("\n"), /tc_in: "1:00" does not match/);
  assert.equal(withShot((s) => { s.timing.tc_in = "00:00:01:12"; s.timing.tc_out = "00:00:06;00"; }).length, 0);
  assert.match(withShot((s) => { s.scale = { scene_scale: "HO" }; }).join("\n"), /scene_scale: "HO" does not match/);
  assert.match(withShot((s, j) => { j.grades["late-night-kitchen"].key_light = "#ffaa00"; }).join("\n"), /key_light: "#ffaa00" does not match/);
});

test("a render surface may be a video surface with look development and a reference-only list", () => {
  const registry = readJson("character-registry.json");
  registry.render_surfaces["film-shot"] = {
    name: "Film shot", medium: "video", aspect: "16:9", resolution: "1920x1080", fps: 24, codec: "H.264",
    look_dev: { style_frames: [{ ref: "look/frame-01.png", shows: "the palette", license: "made in-house", status: "approved" }], approved_test_frames: ["look/test-01.png"] },
    reference_policy: { reference_only: ["an outside studio's film"], why: "study only" },
  };
  assert.deepEqual(validate(REGISTRY_SCHEMA, registry), []);
  registry.render_surfaces["film-shot"].medium = "film";
  assert.match(validate(REGISTRY_SCHEMA, registry).join("\n"), /medium: must be one of still, video/);
  registry.render_surfaces["film-shot"].medium = "video";
  registry.render_surfaces["film-shot"].look_dev.style_frames[0].status = "maybe";
  assert.match(validate(REGISTRY_SCHEMA, registry).join("\n"), /status: must be one of draft, approved, rejected/);
});

test("a shot with no film fields reads exactly as before", () => {
  const s = motionShot();
  assert.ok(s.camera && s.timing && s.overlays, "the example shot carries the film blocks");
  assert.deepEqual(withShot((shot) => { delete shot.camera; delete shot.timing; delete shot.overlays; }), []);
});
