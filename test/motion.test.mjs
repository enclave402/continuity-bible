// motion.test.mjs: tests for the film fields of ADR-009 (camera, timing, scale, grade, lighting, overlays, video surfaces).
// What this is: tests for the motion and film blocks. They must fit the schemas, pass each gate that reads them, and fail by name.
// Why it exists: the film fields are optional. A still story must pass as before, and a film must be checked as strictly.
// How to use it: run node --test test/motion.test.mjs. npm run verify runs it too. Each gate has one test that plants its mistake.
// Next step: when you add a film field or a gate, add one case here that fails without it.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { carryContinuity, copyReader, loadRegistry, readJson, referenceOnlyWorks, timecodeFrames, validate, withoutNotes, wordCount } from "../scripts/lib.mjs";
import { cameraLine, compileContinuity, lightLine, surfaceRules, timingLine } from "../scripts/compile-shot.mjs";

const SHEET_SCHEMA = readJson("schemas/shot-sheet.v1.schema.json");
const REGISTRY_SCHEMA = readJson("schemas/character-registry.v1.schema.json");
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
  } finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }); }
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

// ---- the gates that read the film fields across files (COA-346). Each has one planted failure. ----
const FILM_CHARS = {
  ann: { name: "Ann", kind: "person", story: "s" },
  bo: { name: "Bo", kind: "person", story: "other" },
  lamp: { name: "the lamp", kind: "prop", story: "s" },
};
const FILM_CARDS = { story_days: { d1: { label: "one" } }, cards: { ann: { d1: { wardrobe: "a coat" } } } };
const FILM_COPY = { lines: { hi: { kind: "bubble", text: "one two three four five six" }, cap: { kind: "caption", text: "Night" } } };
const stubCopy = (ref) => { const [file, id] = String(ref).split("#"); const line = file === "copy.json" ? FILM_COPY.lines[id] : undefined; return line ? { file, id, line } : { file, id, problem: `${file} has no line "${id}" under lines` }; };
function filmSheet() {
  return {
    edit: { frame_rate: 24, resolution: "1920x1080", reading_wps: 3, target_runtime_s: 10, scale: { min_subject_px: 200 } },
    grades: { night: { key_light: "warm-amber" } },
    scenes: { s1: { story_day: "d1", location: "hall", time_of_day: "night", grade: "night", lighting: { practicals: ["lamp"] }, shots: [
      { id: "1a", size: "medium", characters: ["{{ann}}"], timing: { duration_s: 4, tc_in: "00:00:00:00", tc_out: "00:00:04:00" },
        overlays: [{ id: "o1", type: "bubble", speaker: "{{ann}}", anchor: { who: "{{ann}}" }, in_s: 0, out_s: 2, text_ref: "copy.json#hi" }] },
      { id: "1b", size: "close-up", characters: ["{{ann}}"], timing: { duration_s: 6, tc_in: "00:00:04:00", tc_out: "00:00:10:00" } },
    ] } },
  };
}
/** Carry a small film through the engine after one edit; the sheet is sound before the edit. */
function film(edit) {
  const sheet = filmSheet();
  edit?.(sheet, sheet.scenes.s1.shots);
  return carryContinuity({ cards: FILM_CARDS, sheet, characters: FILM_CHARS, story: "s", sheetFile: "sheet.json", copyOf: stubCopy });
}
const fails = (edit) => film(edit).failures.join("\n");
const gapsOf = (edit) => film(edit).gaps.join("\n");

test("a sound film passes every cross-file gate, and the runtime is summed from the shots", () => {
  const r = film();
  assert.deepEqual(r.failures, []);
  assert.deepEqual(r.gaps, []);
  assert.deepEqual(r.film, { cut: ["s1/1a", "s1/1b"], runtime_s: 10 });
  const [a] = r.scenes.s1.shots;
  assert.deepEqual(a.overlays[0], { id: "o1", type: "bubble", speaker: "ann", anchor: { who: "ann" }, in_s: 0, out_s: 2, text_ref: "copy.json#hi", text: "one two three four five six", words: 6 });
  assert.equal(a.timing.frame_rate, 24, "the edit's frame rate is carried onto the shot");
  assert.deepEqual(a.scale, { min_subject_px: 200 }, "edit.scale is the shot's default");
});

test("gate 1: an overlay's speaker and anchor.who are characters of the story", () => {
  assert.match(fails((s, [a]) => { a.overlays[0].speaker = "{{nobody}}"; }), /overlay o1: speaker "\{\{nobody\}\}" is no registry id, token or known name of s/);
  assert.match(fails((s, [a]) => { a.overlays[0].speaker = "{{bo}}"; }), /overlay o1: speaker "\{\{bo\}\}" is Bo of other, not a character of s/);
  assert.match(fails((s, [a]) => { a.overlays[0].anchor.who = "{{nobody}}"; }), /overlay o1: anchor\.who "\{\{nobody\}\}" is no registry id/);
});

test("gate 2: text_ref resolves to a line in the copy file, or fails with the fix", () => {
  assert.match(fails((s, [a]) => { a.overlays[0].text_ref = "copy.json#nowhere"; }), /text_ref "copy\.json#nowhere" does not resolve: copy\.json has no line "nowhere" under lines\. Fix: write the words in the copy file/);
  const read = copyReader(process.cwd());
  assert.equal(read("examples/motion/copy/film.json#s14-caption-1").line.kind, "caption");
  assert.match(read("examples/motion/copy/film.json#nowhere").problem, /has no line "nowhere"/);
  assert.match(read("examples/motion/copy/none.json#a").problem, /none\.json does not exist/);
  assert.match(read("examples/motion/copy/film.json").problem, /is not written <file>#<line id>/);
});

test("gate 3: an overlay stays up long enough to read at edit.reading_wps", () => {
  assert.equal(wordCount("  {{ann}}, is this   a red flag? "), 6, "a token is one word");
  assert.match(fails((s, [a]) => { a.overlays[0].out_s = 1.5; }), /overlay o1: shows 6 words for 1\.5 s; at 3 words a second it needs 2 s\. Fix: keep it up until 2 s or later/);
  assert.match(gapsOf((s) => { delete s.edit.reading_wps; }), /gap: sheet\.json: overlays have words but edit\.reading_wps is not set/);
});

test("gate 4: an overlay leaves after it appears, and inside the shot's length", () => {
  assert.match(fails((s, [a]) => { a.overlays[0].in_s = 2; }), /overlay o1: out_s 2 is not after in_s 2/);
  assert.match(fails((s, [a]) => { a.overlays[0].out_s = 5; }), /overlay o1: leaves at 5 s but the shot lasts 4 s/);
  assert.match(fails((s, [a]) => { delete a.timing.duration_s; a.timing.tc_out = "00:00:03:00"; a.overlays[0].out_s = 3.5; s.scenes.s1.shots[1].timing.tc_in = "00:00:03:00"; s.scenes.s1.shots[1].timing.duration_s = 7; s.scenes.s1.shots[1].timing.tc_out = "00:00:10:00"; }), /leaves at 3\.5 s but the shot lasts 3 s/, "the length comes from the timecode when duration_s is left out");
});

test("gate 5: timecode is real, tc_out is after tc_in, it agrees with duration_s, and the cut has no gap or overlap", () => {
  assert.match(fails((s, [a]) => { a.timing.tc_out = "00:00:00:00"; }), /shot 1a: tc_out 00:00:00:00 is not after tc_in 00:00:00:00/);
  assert.match(fails((s, [a]) => { a.timing.tc_in = "00:00:00:24"; }), /timing\.tc_in "00:00:00:24" has frame 24, but at 24 frames a second the frame field runs 00 to 23/);
  assert.match(fails((s, [a]) => { a.timing.tc_in = "00:00:00;00"; a.timing.tc_out = "00:00:04;00"; }), /is drop-frame \(a ; before the frames\), which only 29\.97 and 59\.94 frames a second use, not 24/);
  assert.match(fails((s, [a]) => { a.timing.duration_s = 5; }), /duration_s is 5 s but tc_in to tc_out is 96 frames, 4 s at 24 frames a second/);
  assert.match(fails((s, [, b]) => { b.timing.tc_in = "00:00:04:02"; b.timing.duration_s = 5.917; }), /shot 1b: tc_in 00:00:04:02 leaves a gap of 2 frame\(s\) after s1\/1a, which ends at 00:00:04:00/);
  assert.match(fails((s, [, b]) => { b.timing.tc_in = "00:00:03:23"; b.timing.duration_s = 6.042; }), /shot 1b: tc_in 00:00:03:23 overlaps s1\/1a, which ends at 00:00:04:00, by 1 frame\(s\)/);
  assert.match(fails((s, [a]) => { a.timing.tc_in = "00:00:00:00"; a.timing.tc_out = undefined; }), /timing has tc_in but no tc_out/);
});

test("drop-frame timecode skips two labels a minute at 29.97, except every tenth minute", () => {
  assert.equal(timecodeFrames("00:00:59;29", 29.97).frames, 1799);
  assert.equal(timecodeFrames("00:01:00;02", 29.97).frames, 1800, "00:01:00;00 and ;01 do not exist, so ;02 is the next frame");
  assert.equal(timecodeFrames("00:10:00;00", 29.97).frames, 17982, "ten minutes at 29.97 frames a second is 17,982 frames");
  assert.match(timecodeFrames("00:01:00;00", 29.97).problem, /is a label drop-frame skips/);
  assert.equal(timecodeFrames("00:01:00:00", 30).frames, 1800, "non-drop counts every label");
  assert.match(timecodeFrames("00:00:01;00", 30).problem, /only 29\.97 and 59\.94/);
});

test("gate 6: a scene's grade is a key of grades, and edit.order names real shots once", () => {
  assert.match(fails((s) => { s.scenes.s1.grade = "day"; }), /s1: grade "day" is not a key of grades \(night\)/);
  assert.match(fails((s) => { s.edit.order = ["s1/1a", "s1/zz", "s1/1b"]; }), /edit\.order\[1\] "s1\/zz" names no shot of this sheet/);
  assert.match(fails((s) => { s.edit.order = ["s1/1a", "s1/1b", "s1/1a"]; }), /edit\.order\[2\] "s1\/1a" is already in the cut/);
  assert.match(gapsOf((s) => { s.edit.order = ["s1/1a"]; s.edit.target_runtime_s = 4; }), /shot 1b: has timing but is not in edit\.order, so it is not in the cut/);
  const swapped = film((s) => { s.edit.order = ["s1/1b", "s1/1a"]; });
  assert.deepEqual(swapped.film.cut, ["s1/1b", "s1/1a"], "the cut follows edit.order");
  assert.match(swapped.failures.join("\n"), /shot 1a: tc_in 00:00:00:00 overlaps s1\/1b/, "timecode is checked in the cut's order, not the sheet's");
});

test("gate 7: lighting.practicals are prop ids", () => {
  assert.match(fails((s) => { s.scenes.s1.lighting.practicals = ["ann"]; }), /s1: lighting\.practicals "ann" is Ann \(kind person\), not a prop/);
  assert.match(fails((s) => { s.scenes.s1.lighting.practicals = ["candle"]; }), /s1: lighting\.practicals "candle" is not a registry id/);
});

test("gate 8 (a gap, not a failure): min_subject_px against the frame and the shot size", () => {
  const tall = film((s, [a]) => { a.scale = { min_subject_px: 2000 }; });
  assert.deepEqual(tall.failures, []);
  assert.match(tall.gaps.join("\n"), /gap: sheet\.json: s1: shot 1a: scale\.min_subject_px 2000 is taller than the 1080 px frame \(1920x1080\)/);
  assert.match(gapsOf((s, [a]) => { a.size = "wide two-shot"; }), /gap: .*shot 1a: a wide two-shot shows a whole figure, and Ann speaks in it\. Check each is at least 200 px tall at 1920x1080/);
  assert.doesNotMatch(gapsOf((s, [a]) => { a.size = "medium wide"; }), /shows a whole figure/, "a medium wide does not start with a whole-figure word");
  assert.match(gapsOf((s) => { delete s.edit.resolution; }), /min_subject_px is measured at edit\.resolution, which is not set/);
});

test("the runtime is summed by script and compared with edit.target_runtime_s (a gap when they differ)", () => {
  assert.match(gapsOf((s) => { s.edit.target_runtime_s = 12; }), /gap: sheet\.json: the shots in the cut run 10 s, 2 s under edit\.target_runtime_s \(12 s\)/);
  assert.match(gapsOf((s, [, b]) => { delete b.timing.duration_s; delete b.timing.tc_in; delete b.timing.tc_out; }), /the runtime cannot be summed: s1\/1b has no duration_s or tc_in and tc_out/);
  assert.equal(film((s, [, b]) => { delete b.timing.duration_s; }).film.runtime_s, 10, "a shot with only timecode adds its timecode length");
});

test("a still sheet meets none of the film gates: no edit, no cut, no runtime", () => {
  const sheet = { scenes: { s1: { story_day: "d1", location: "hall", time_of_day: "night", shots: [{ id: "1", characters: ["{{ann}}"] }] } } };
  const r = carryContinuity({ cards: FILM_CARDS, sheet, characters: FILM_CHARS, story: "s", copyOf: stubCopy });
  assert.deepEqual([r.failures, r.gaps, r.film], [[], [], { cut: [], runtime_s: 0 }]);
  for (const key of ["camera", "timing", "scale", "overlays"]) assert.equal(key in r.scenes.s1.shots[0], false, `a still shot carries no ${key}`);
});

test("gate 9: a template, token source or the registry's own prompt fields may not name a reference-only work", () => {
  assert.deepEqual(referenceOnlyWorks({ a: { reference_policy: { reference_only: ["The Sims"] } }, b: { name: "B" } }).map((w) => [w.work, w.at]), [["The Sims", "render_surfaces.a.reference_policy.reference_only"]]);
  const [w] = referenceOnlyWorks({ a: { reference_policy: { reference_only: ["The Sims"] } } });
  assert.ok(w.re.test("a doll house like the sims game"), "any case, whole words");
  assert.ok(!w.re.test("the simsbury line"), "not inside a longer word");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ntssot-refonly-"));
  try {
    fs.cpSync(path.resolve("examples/film/origin-film"), dir, { recursive: true });
    const reg = path.join(dir, "character-registry.json");
    const clean = spawnSync(process.execPath, [path.resolve("scripts/check.mjs"), "--registry", reg], { encoding: "utf8" });
    assert.equal(clean.status, 0, clean.stderr + clean.stdout);
    fs.appendFileSync(path.join(dir, "SCREENPLAY.md"), "\nShoot it like a Wes Anderson film.\n");
    const r = spawnSync(process.execPath, [path.resolve("scripts/check.mjs"), "--registry", reg], { encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /SCREENPLAY\.md: line \d+: names "Wes Anderson", a reference-only work \(render_surfaces\.diorama-film\.reference_policy\.reference_only\)\. Fix: describe the look in your own words/);
    const j = readJson(reg);
    j.render_surfaces["diorama-film"].style_lock += ", like The Sims";
    fs.writeFileSync(reg, JSON.stringify(j, null, 2));
    const s = spawnSync(process.execPath, [path.resolve("scripts/check.mjs"), "--registry", reg], { encoding: "utf8" });
    assert.match(s.stderr, /character-registry\.json: render_surfaces\.diorama-film\.style_lock: names "The Sims", a reference-only work/);
  } finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }); }
});

test("compile: a film shot prints CAMERA and TIMING lines, a video surface adds its frame rate to KEEP, and no words reach the picture", () => {
  const registry = loadRegistry(path.resolve("examples/film/origin-film/character-registry.json"));
  const [shot] = compileContinuity(registry, { scene: "act2-office" }).shots;
  const lines = shot.block.split("\n");
  assert.equal(lines.find((l) => l.startsWith("CAMERA:")), "CAMERA: 85 mm lens, perspective; height 2.4 m; elevation -45 deg (looking down); azimuth 90 deg (at the subject's own left side); move push-in, slow, easing in-out; focus band centred 50% up the frame, 26% of the frame tall, blur hard above and hard below; scale 1:24.");
  assert.equal(lines.find((l) => l.startsWith("TIMING:")), "TIMING: 7 s at 24 fps; on twos; time scale 1 (real time); in by cut, out by cut, transition 0.5 s.");
  assert.ok(lines.indexOf(lines.find((l) => l.startsWith("SHOT:"))) + 1 === lines.findIndex((l) => l.startsWith("CAMERA:")), "CAMERA follows the SHOT line");
  assert.match(shot.block, /^KEEP \(Diorama film, 16:9 landscape, 24 fps\): /m);
  assert.doesNotMatch(shot.block, /OVERLAY|What did I do\?/, "the overlays and their words stay out of the picture prompt");
  assert.equal(shot.overlays[1].text, "What did I do?", "the --json data carries each overlay's words for the letterer");
});

test("cameraLine and timingLine say each set field once, and say nothing for a still shot", () => {
  const s = motionShot();
  assert.equal(cameraLine(s.camera, { scene_scale: "1:87" }), "CAMERA: 50 mm lens, perspective; height 1.6 m; elevation -15 deg (looking down); azimuth 45 deg (at the subject's own front-left); move push-in, slow, easing in-out; focus band centred 40% up the frame, 33% of the frame tall, blur medium above and medium below; scale 1:87.");
  assert.equal(timingLine({ ...s.timing, frame_rate: 24 }), "TIMING: 5 s at 24 fps; on twos; time scale 1 (real time); in by fade, out by cut, transition 0.5 s.");
  assert.equal(timingLine({ duration_s: 2, tc_in: "00:00:01:00", tc_out: "00:00:03:00", frame_rate: 24, motion_cadence: "stepped", time_scale: 10 }), "TIMING: 2 s at 24 fps; 00:00:01:00 to 00:00:03:00; stepped (held poses); time scale 10 (time-lapse).");
  assert.equal(cameraLine({ camera_move: "pan", move_speed: 0.5, roll_deg: 10 }), "CAMERA: roll 10 deg; move pan, 0.5 m/s.");
  assert.equal(cameraLine(undefined), "");
  assert.equal(timingLine(undefined), "");
  assert.equal(lightLine({ regime: "night-practical", key_direction: "top center, from the lamp over the table", practicals: ["cracked-phone"] }, (p) => p === "cracked-phone" ? "phone" : p), "LIGHT: night, lit by lamps and screens in the shot; key top center, from the lamp over the table; practicals in frame: phone.");
  assert.equal(lightLine({ regime: "golden-hour" }), "LIGHT: low warm sun near sunrise or sunset, with long shadows.");
  assert.equal(lightLine(undefined), "");
  assert.equal(surfaceRules({ name: "Film", aspect: "16:9", medium: "video", fps: 24 }).label, "Film, 16:9, 24 fps");
  assert.equal(surfaceRules({ name: "Film", size: "landscape", aspect: "16:9", medium: "video", fps: 25 }).label, "Film, landscape, 16:9, 25 fps");
  assert.equal(surfaceRules({ name: "Page", size: "3:2 landscape", aspect: "3:2", fps: 24 }).label, "Page, 3:2 landscape", "a still surface's label is as before");
});

test("regression: film blocks only add CAMERA and TIMING lines, and a still shot prints exactly as before", () => {
  const still = (root) => compileContinuity(loadRegistry(path.join(root, "character-registry.json")), { scene: "14-read-at-1152" }).shots;
  const before = still(process.cwd());
  for (const s of before) {
    assert.doesNotMatch(s.block, /^(CAMERA|TIMING):/m);
    for (const key of ["camera", "timing", "scale", "overlays"]) assert.equal(key in s, false, `a still shot's data has no ${key}`);
  }
  const dir = copyRepo();
  try {
    const motion = notes(readJson(MOTION));
    editJson(dir, STILL, (j) => {
      Object.assign(j, { edit: motion.edit, grades: motion.grades });
      const [a, b] = motion.scenes["14-read-at-1152"].shots;
      Object.assign(j.scenes["14-read-at-1152"].shots[0], { camera: a.camera, timing: a.timing, overlays: a.overlays });
      Object.assign(j.scenes["14-read-at-1152"].shots[1], { camera: b.camera, timing: b.timing, overlays: b.overlays });
    });
    const after = still(dir);
    assert.match(after[0].block, /^CAMERA: 50 mm lens/m);
    assert.match(after[1].block, /^TIMING: 7 s at 24 fps/m);
    const stripped = after.map((s) => s.block.split("\n").filter((l) => !/^(CAMERA|TIMING):/.test(l)).join("\n"));
    assert.deepEqual(stripped, before.map((s) => s.block), "every other line is byte for byte the same");
    assert.equal(after[2].block, before[2].block, "the third shot, with no film blocks, is unchanged");
  } finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }); }
});

test("compile: a scene with lighting prints a LIGHT line in its shots", () => {
  const dir = copyRepo();
  try {
    editJson(dir, STILL, (j) => {
      j.scenes["14-read-at-1152"].lighting = {
        regime: "night-practical",
        key_direction: "top center, from the lamp over the table",
        practicals: ["cracked-phone"]
      };
    });
    const shots = compileContinuity(loadRegistry(path.join(dir, "character-registry.json")), { scene: "14-read-at-1152" }).shots;
    assert.match(shots[0].block, /^LIGHT: night, lit by lamps and screens in the shot; key top center, from the lamp over the table; practicals in frame: .*\./m);
  } finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }); }
});
