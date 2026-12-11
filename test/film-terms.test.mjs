// film-terms.test.mjs: tests for the film glossary, the presets, the guided mode and the plain error messages (ADR-010).
// What this is: tests that every film field explains itself: in the schema, in the guided questions and in each error.
// Why it exists: a beginner plans a film with this tool alone. A field with no plain words, or an error with no fix, is a bug.
// How to use it: run node --test test/film-terms.test.mjs. npm run verify runs it too.
// Next step: when you add a film field or a term, add a case here that fails without it.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { readJson, validate, withoutNotes } from "../scripts/lib.mjs";
import { applyPresets, chainAt, explainSchemaProblem, loadFilm, lookupTerms, matchPresets, parseAnswer, parsePath, termFields, withPresets } from "../scripts/film-terms.mjs";
import { glossaryProblems, loadAll } from "../scripts/film-glossary.mjs";
import { guidedSession, resolveSpeaker } from "../scripts/plan-film.mjs";

const SHEET_SCHEMA = readJson("schemas/shot-sheet.v1.schema.json");
const REGISTRY_SCHEMA = readJson("schemas/character-registry.v1.schema.json");
const MOTION = "examples/motion/shot-sheet.json";
const SKIP = new Set([".git", "node_modules", ".worktrees", ".context", "research"]);
const film = loadFilm();
const nodeAt = (at, schema = SHEET_SCHEMA) => chainAt(schema, parsePath(at)).at(-1);
const shotNode = (field) => nodeAt(`$.scenes.x.shots[0].${field}`);
const read = (field, text, context = { frameHeight: 1080, fps: 24 }) => parseAnswer(text, { node: shotNode(field), termId: nearestTerm(field), context });
function nearestTerm(field) { const chain = chainAt(SHEET_SCHEMA, parsePath(`$.scenes.x.shots[0].${field}`)); return [...chain].reverse().find((n) => n["x-term"])?.["x-term"]; }
function copyRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ntssot-film-terms-"));
  fs.cpSync(process.cwd(), dir, { recursive: true, filter: (src) => !path.relative(process.cwd(), src).split(path.sep).some((p) => SKIP.has(p)) });
  return dir;
}
function editJson(dir, rel, fn) { const f = path.join(dir, rel); const j = JSON.parse(fs.readFileSync(f, "utf8")); fn(j); fs.writeFileSync(f, JSON.stringify(j, null, 2) + "\n"); }
const run = (dir, script, args = [], input) => spawnSync(process.execPath, [path.join(dir, "scripts", script), ...args], { cwd: dir, encoding: "utf8", input });

// ---- the glossary is the one home, and the schemas point at it ----

test("the glossary, the presets and the schemas agree (film-glossary rules 1 to 6)", () => {
  assert.deepEqual(glossaryProblems(), []);
});

test("every film field of both schemas names a real term, and its help starts with the term's plain sentence", () => {
  const fields = [...termFields(SHEET_SCHEMA), ...termFields(REGISTRY_SCHEMA)];
  assert.ok(fields.length >= 60, `only ${fields.length} film fields name a term`);
  for (const f of fields) {
    assert.ok(film.terms[f.term], `${f.path} names "${f.term}"`);
    assert.ok(f.node.description.startsWith(film.terms[f.term].plain), `${f.path}: description must start with the plain sentence of ${f.term}`);
  }
  for (const want of ["scenes.*.shots[].camera.elevation_deg", "scenes.*.shots[].timing.duration_s", "scenes.*.shots[].overlays[].text_ref", "edit.reading_wps", "grades.*.key_light", "scenes.*.lighting.regime"]) assert.ok(fields.some((f) => f.path === want), `${want} names no term`);
});

test("the checks catch a drifted help line, a field with no term and a bad preset", () => {
  const all = loadAll();
  all.g.terms.elevation.plain = "Something else.";
  delete all.schemas["schemas/shot-sheet.v1.schema.json"].properties.scenes.additionalProperties.properties.shots.items.properties.camera.properties.bokeh["x-term"];
  all.p.presets["toy-town"].sets.push({ field: "timing.duration_s", value: 3, term: "shot-length", why: "no" });
  all.p.presets.dream.sets[0].value = "floaty";
  all.g.terms.bokeh.source_keys = ["no-such-source"];
  const problems = glossaryProblems(all).join("\n");
  assert.match(problems, /camera\.elevation_deg: its description does not start with the plain sentence of "elevation"/);
  assert.match(problems, /camera\.bokeh names no term/);
  assert.match(problems, /toy-town sets timing\.duration_s/);
  assert.match(problems, /dream: camera\.camera_move: must be one of/);
  assert.match(problems, /bokeh cites "no-such-source"/);
});

test("every color word says how it maps to design tokens, and the check catches one that does not (COA-73)", () => {
  const color = Object.entries(film.terms).filter(([, t]) => t.group === "I");
  assert.ok(color.length >= 10, `only ${color.length} color words`);
  for (const [id, t] of color) assert.ok(t.tokens, `${id} has no tokens line`);
  assert.ok(!Object.values(film.terms).some((t) => t.tokens && /#[0-9a-f]{3,8}\b/i.test(t.tokens)), "a tokens line names a hex code; the bible stores token names only");
  // the sample palette holds every token the example grade names, under names the Design Tokens format allows
  const palette = readJson("examples/motion/palette.tokens.json");
  for (const name of Object.keys(palette).filter((k) => !k.startsWith("$"))) assert.ok(!/[{}.]/.test(name) && palette[name].$value !== undefined, `palette token ${name}`);
  for (const [gid, grade] of Object.entries(readJson(MOTION).grades)) for (const [field, v] of Object.entries(grade)) if (!["why", "lut"].includes(field)) assert.ok(palette[v], `grade ${gid}.${field} names "${v}", which is not in the sample palette`);
  const all = loadAll();
  delete all.g.terms.saturation.tokens;
  assert.match(glossaryProblems(all).join("\n"), /saturation has no tokens, which every term of group I needs/);
});

test("every time, editing and scale word says how it feels to watch, and the check catches one that does not (COA-72)", () => {
  const eg = Object.entries(film.terms).filter(([, t]) => "EFG".includes(t.group));
  assert.ok(eg.length >= 19, `only ${eg.length} time, editing and scale words`);
  for (const [id, t] of eg) {
    assert.ok(t.feels_to_watch, `${id} has no feels_to_watch line`);
    assert.notEqual(t.status, "unverified", `${id} is still a first draft`);
  }
  const all = loadAll();
  delete all.g.terms["time-lapse"].feels_to_watch;
  assert.match(glossaryProblems(all).join("\n"), /time-lapse has no feels_to_watch, which every term of group E needs/);
});

test("the toy-look speed sits inside the checked range: faster than real time, at most the square root of the scale (COA-72)", () => {
  const toy = film.presets["toy-town"].sets;
  const speed = toy.find((s) => s.field === "timing.time_scale").value;
  const n = Number(toy.find((s) => s.field === "scale.scene_scale").value.split(":")[1]);
  assert.ok(speed > 1 && speed <= Math.sqrt(n), `toy-town speed ${speed} for 1:${n}`);
  assert.equal(read("timing.time_scale", "toy look").value, speed);
  assert.match(film.terms["time-scale"].mistakes.join(" "), /Slow motion in a toy-town film/);
});

test("the light and balloon words are choices the guided mode reads (COA-73)", () => {
  const regime = nodeAt("$.scenes.x.lighting.regime");
  assert.equal(parseAnswer("blue hour", { node: regime, termId: "lighting-regime" }).value, "blue-hour");
  assert.equal(parseAnswer("magic hour", { node: regime, termId: "lighting-regime" }).value, "golden-hour");
  assert.equal(parseAnswer("speech balloon", { node: nodeAt("$.scenes.x.shots[0].overlays[0].type"), termId: "overlay-type" }).value, "bubble");
  assert.equal(lookupTerms("what is a color script")[0].id, "color-script");
  assert.equal(lookupTerms("webvtt")[0].id, "caption-file");
  assert.equal(lookupTerms("cps")[0].id, "characters-per-second");
});

test("every term has a sketch path, two mistakes, a source line and a safe answer", () => {
  for (const [id, t] of Object.entries(film.terms)) {
    assert.equal(t.sketch, `docs/3-reference/assets/film-terms/${id}.svg`);
    assert.equal(t.mistakes.length, 2, id);
    assert.ok(t.source && t.safe_default, id);
    if (t.status === "unverified") assert.match(t.source, /UNVERIFIED/, id);
  }
});

// ---- natural answers: what a beginner types, and what the tool reads ----

test("natural answers turn into the field's value, and say how they were read", () => {
  const cases = [
    ["camera.elevation_deg", "15 down", -15], ["camera.elevation_deg", "high angle", -15], ["camera.elevation_deg", "level", 0], ["camera.elevation_deg", "straight down", -90],
    ["camera.lens_equiv_mm", "50mm", 50], ["camera.lens_equiv_mm", "close", 85], ["camera.lens_equiv_mm", "wide", 24],
    ["camera.height_m", "160 cm", 1.6], ["camera.azimuth_deg", "three quarter", 45], ["camera.azimuth_deg", "their left", 90], ["camera.azimuth_deg", "-45", 315],
    ["camera.camera_move", "dolly in", "push-in"], ["camera.camera_move", "locked off", "static"], ["camera.camera_move", "circle around", "orbit"], ["camera.camera_move", "shaky", "handheld"],
    ["camera.easing", "ease in and out", "in-out"], ["camera.focus_plane.position", "540 px", 0.5], ["camera.focus_plane.position", "30%", 0.3], ["camera.focus_plane.position", "middle", 0.5],
    ["timing.duration_s", "48 frames", 2], ["timing.duration_s", "3 seconds", 3], ["timing.time_scale", "slow motion", 0.5], ["timing.time_scale", "4 times slower", 0.25],
    ["timing.transition_in", "crossfade", "dissolve"], ["timing.transition_in", "fade in", "fade"], ["timing.motion_cadence", "on 2s", "twos"], ["timing.tc_in", "5 seconds", "00:00:05:00"],
    ["size", "close up", "close-up"], ["size", "waist up", "medium"], ["size", "head to toe", "wide"],
  ];
  for (const [field, text, want] of cases) {
    const r = read(field, text);
    assert.deepEqual(r.value, want, `${field} "${text}" -> ${JSON.stringify(r)}`);
  }
  assert.match(read("camera.elevation_deg", "15 down").note, /down is minus/);
  assert.match(read("camera.elevation_deg", "15").confirm, /15 degrees UP, looking up\. For down, type -15/);
});

test("Enter, not sure, ?, skip and nonsense each get their own plain reply; nothing is misread in silence", () => {
  assert.deepEqual(read("camera.elevation_deg", ""), { useDefault: true });
  assert.equal(read("camera.elevation_deg", "idk").useDefault, true);
  assert.equal(read("camera.elevation_deg", "?").help, true);
  assert.equal(read("camera.focus_plane.position", "no").skip, true);
  assert.match(read("camera.elevation_deg", "120").problem, /out of range\. Type a number from -90 to 90/);
  assert.match(read("camera.camera_move", "two hippos").problem, /not one of the choices/);
  assert.equal(read("size", "make it look tiny").unsure, true);
  assert.match(read("camera.lens_equiv_mm", "about 35 or so").note, /read the number 35/);
});

test("plain words find a term and a preset", () => {
  assert.deepEqual(lookupTerms("what is a dolly").slice(0, 2).map((h) => h.id).sort(), ["pull-out", "push-in"]);
  assert.equal(lookupTerms("tilt shift")[0].id, "tilt-shift");
  assert.equal(lookupTerms("fps")[0].id, "frame-rate");
  assert.equal(matchPresets("make it look tiny")[0].id, "toy-town");
  assert.equal(matchPresets("I want her to feel small and alone")[0].id, "feel-small");
  assert.equal(matchPresets("toy-towm")[0].id, "toy-town");
});

// ---- validator errors: the scripted beginner mistakes, each named in plain words with the fix ----

test("each scripted beginner mistake fails with the term in plain words and the one fix", () => {
  const sheet = withoutNotes(readJson(MOTION));
  const shot = sheet.scenes["14-read-at-1152"].shots[0];
  shot.camera.elevation_deg = "15 down";
  shot.camera.focus_plane.position = 540;
  shot.camera.camera_move = "dolly in";
  shot.camera.azimuth_deg = -45;
  delete shot.camera.lens_equiv_mm;
  shot.lens = 50;
  shot.timing.fps = 24;
  shot.timing.transition_in = "crossfade";
  shot.scale = { scene_scale: "87:1" };
  shot.overlays[0].text = "typed words";
  shot.overlays[0].type = "speech";
  shot.timing.tc_in = "0:0:5:0";
  sheet.edit.resolution = "1920 by 1080";
  sheet.grades["late-night-kitchen"].key_light = "#ffaa00";
  const out = validate(SHEET_SCHEMA, sheet).map((p) => explainSchemaProblem(p, { schema: SHEET_SCHEMA, data: sheet })).join("\n");
  const expect = [
    [/camera\.elevation_deg is "15 down", words in quotes, but it takes a number\. Elevation \/ tilt angle: how far the camera is tipped[^\n]*Fix: Write -15 with no quotes \(down is minus\)/, "number typed as words"],
    [/camera\.focus_plane\.position is 540, out of range\. Focus band position: [^\n]*not pixels\. 540 px of a 1080 px frame is 0\.5/, "pixels in a 0 to 1 field"],
    [/camera\.camera_move is "dolly in"[^\n]*Did you mean "push-in"\?/, "a move in everyday words"],
    [/camera\.azimuth_deg is -45, out of range[^\n]*Did you mean 315 \(-45 degrees is the same place as 315\)\? If not, type a number from 0/, "a minus azimuth"],
    [/lens is not a field here\. Did you mean camera\.lens_equiv_mm, inside the camera block\?/, "a field in the wrong block"],
    [/timing\.fps is not a field here\. Did you mean timing\.frame_rate\?/, "a trade word as a field name"],
    [/timing\.transition_in is "crossfade"[^\n]*Did you mean "dissolve"\?/, "a synonym"],
    [/scale\.scene_scale is "87:1"[^\n]*Write "1:87"/, "scale written the wrong way round"],
    [/overlays\[0\]\.text is not a field here, and overlays\[0\]\.text_ref is already set\. Words pointer \(text_ref\): a pointer to where the words live in the copy file[^\n]*Fix: delete text/, "words typed into the sheet"],
    [/overlays\[0\]\.type is "speech"[^\n]*Did you mean "bubble"\?/, "speech for bubble"],
    [/timing\.tc_in is "0:0:5:0"[^\n]*Write "00:00:05:00"/, "timecode with one digit"],
    [/edit\.resolution is "1920 by 1080"[^\n]*Write "1920x1080"/, "resolution in words"],
    [/grades\.late-night-kitchen\.key_light is "#ffaa00"[^\n]*That is a color code\. Write the name the color has in your palette/, "a hex color"],
  ];
  for (const [re, what] of expect) assert.match(out, re, `${what}:\n${out}`);
  for (const line of out.split("\n").filter((l) => /^scene|^edit|^grades/.test(l))) assert.match(line, /Fix: /, `no fix in: ${line}`);
});

test("the gate prints the plain message, and a registry film field explains itself too", () => {
  const dir = copyRepo();
  try {
    editJson(dir, "examples/continuity/shot-sheet.json", (j) => { j.scenes["14-read-at-1152"].shots[0].camera = { elevation_deg: "15 down" }; });
    editJson(dir, "character-registry.json", (j) => { const s = Object.keys(j.render_surfaces)[0]; j.render_surfaces[s].fps = "24fps"; });
    const r = run(dir, "check.mjs");
    assert.notEqual(r.status, 0);
    const all = r.stderr + r.stdout;
    assert.match(all, /scene 14-read-at-1152, shot \S+: camera\.elevation_deg is "15 down"[^\n]*Fix: Write -15 with no quotes/);
    assert.match(all, /render surface \S+: fps is "24fps", words in quotes, but it takes a number\. Frame rate \(fps\)[^\n]*Fix: Write 24 with no quotes/);
  } finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }); }
});

test("a non-film field keeps the schema's own words", () => {
  const p = "$.scenes.a.shots[0].characters[0]: Expected a token such as {{alex-rivera}} or an object { who, action, eyeline, position, holding }";
  assert.equal(explainSchemaProblem(p, { schema: SHEET_SCHEMA, data: {} }), p);
});

// ---- presets: data, filled in under the shot's own values ----

test("a preset fills what the shot does not set, and the shot's own values win", () => {
  const { shot, problems } = applyPresets({ id: "1a", preset: "toy-town", camera: { lens_equiv_mm: 35 } });
  assert.deepEqual(problems, []);
  assert.equal(shot.camera.elevation_deg, -35);
  assert.equal(shot.camera.lens_equiv_mm, 35);
  assert.deepEqual(shot.camera.focus_plane, { position: 0.45, height: 0.25 });
  assert.equal(shot.timing.time_scale, 4);
  assert.equal(shot.scale.scene_scale, "1:87");
  const stacked = applyPresets({ preset: ["toy-town", "dream"] }).shot;
  assert.equal(stacked.camera.camera_move, "drift", "a later preset wins over an earlier one");
  const bad = applyPresets({ preset: "toy-towm" });
  assert.match(bad.problems[0], /preset "toy-towm" is not a preset\. Did you mean toy-town \(Toy town\)\? Fix: use one of/);
  const sheet = { scenes: { s: { shots: [{ preset: "toy-town" }] } } };
  assert.equal(withPresets(sheet).sheet.scenes.s.shots[0].camera.elevation_deg, -35);
  assert.equal(sheet.scenes.s.shots[0].camera, undefined, "the sheet given is not changed");
});

test("a shot that names a preset passes the whole gate and compiles with the preset's camera", () => {
  const dir = copyRepo();
  try {
    editJson(dir, "examples/continuity/shot-sheet.json", (j) => { Object.assign(j.scenes["14-read-at-1152"].shots[0], { preset: "toy-town", timing: { duration_s: 4 } }); });
    const r = run(dir, "check.mjs");
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const c = run(dir, "compile-shot.mjs", ["14-read-at-1152"]);
    assert.equal(c.status, 0, c.stderr);
    assert.match(c.stdout, /CAMERA: 85 mm lens[^\n]*elevation -35 deg[^\n]*scale 1:87/);
    assert.match(c.stdout, /TIMING: 4 s[^\n]*time scale 4/);
    editJson(dir, "examples/continuity/shot-sheet.json", (j) => { j.scenes["14-read-at-1152"].shots[0].preset = "toy-towm"; });
    const bad = run(dir, "check.mjs");
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr + bad.stdout, /preset "toy-towm" is not a preset\. Did you mean toy-town/);
  } finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }); }
});

// ---- the guided mode ----

function session(answers, opts = {}) {
  const queue = [...answers];
  const lines = [];
  return guidedSession({ ask: async () => (queue.length ? queue.shift() : null), say: (l) => lines.push(l), copyRef: "copy/film.json", ...opts }).then((r) => ({ ...r, out: lines.join("\n") }));
}

test("guided mode: every question shows the plain words and the safe answer first, and Enter takes it", async () => {
  const r = await session([], { sheet: {}, scene: "01-park" });
  const shot = r.sheet.scenes["01-park"].shots[0];
  assert.deepEqual(r.sheet.edit, { frame_rate: 24, resolution: "1920x1080", aspect: "16:9", target_runtime_s: 30, reading_wps: 3 });
  assert.equal(shot.size, "medium");
  assert.deepEqual(shot.camera, { lens_equiv_mm: 50, height_m: 1.6, elevation_deg: 0, azimuth_deg: 45, camera_move: "static" });
  assert.equal(shot.timing.duration_s, 4);
  assert.deepEqual(validate(SHEET_SCHEMA, r.sheet), []);
  for (const id of ["focal-length", "elevation", "camera-move", "shot-length"]) {
    assert.ok(r.out.includes(film.terms[id].plain), `the plain sentence of ${id} is shown`);
    assert.ok(r.out.includes(`Not sure? ${film.terms[id].safe_default}`), `the safe answer of ${id} is shown`);
  }
});

test("guided mode: plain words pick a look, the words go to the copy file, and the reading time is worked out", async () => {
  const answers = [
    "", "", "", "", "",                       // the film: safe answers
    "", "", "",                               // the scene: story day, location, time of day (left out)
    "golden hour", "",                        // the light, and where it comes from (left out)
    "make it look tiny", "", "",              // the look, yes, and keep every value it sets
    "", "",                                   // who is in it (nobody), what happens (left out)
    "", "", "",                               // the questions the look leaves open: height, azimuth, roll
    "3 seconds", "", "", "",                  // length, cadence, in, out
    "caption", "The whole town is waking up", "", "", "",
    "", "no",                                 // no more words; no more shots
  ];
  const r = await session(answers, { sheet: {}, scene: "01-town" });
  const shot = r.sheet.scenes["01-town"].shots[0];
  assert.equal(shot.preset, "toy-town");
  assert.equal(shot.camera.elevation_deg, undefined, "values the look supplies are not copied into the shot");
  assert.equal(shot.camera.lens_equiv_mm, undefined);
  assert.equal(shot.camera.height_m, 1.6, "a value the look does not set takes the safe answer");
  assert.doesNotMatch(r.out, /\[\d+\/\d+\] How much of the subject/, "a kept look does not ask the questions it answers");
  assert.equal(r.sheet.scenes["01-town"].lighting.regime, "golden-hour");
  assert.equal(shot.timing.duration_s, 3);
  const ov = shot.overlays[0];
  assert.equal(ov.type, "caption");
  assert.equal("text" in ov, false, "the words never go into the sheet");
  assert.match(ov.text_ref, /^copy\/film\.json#01-town-/);
  assert.equal(r.copy.lines[ov.text_ref.split("#")[1]].text, "The whole town is waking up");
  assert.equal(ov.in_s, 0.5);
  assert.equal(ov.out_s, 2.5, "6 words at 3 a second need 2 s, from 0.5 s");
  const filled = applyPresets(shot).shot;
  assert.deepEqual(validate(SHEET_SCHEMA, { ...r.sheet, scenes: { "01-town": { ...r.sheet.scenes["01-town"], shots: [filled] } } }), []);
});

test("guided mode: a wrong answer is explained and asked again; three misses take the safe answer", async () => {
  const before = Array(16).fill(""); // the film (5), the scene (5), no look (1), who, what, size, lens, height
  const r = await session([...before, "closer", "100", "up a lot"], { sheet: {}, scene: "02-x" });
  assert.match(r.out, /✗ "closer" is not a number/);
  assert.match(r.out, /✗ 100 is out of range\. Type a number from -90 to 90/);
  assert.match(r.out, /Taking 0 for now/);
});

test("guided mode: a speaker typed by name becomes a token", () => {
  const registry = { _file: "character-registry.json", characters: { "alex-rivera": { name: "Alex", kind: "person" } } };
  assert.equal(resolveSpeaker("Alex", registry).value, "{{alex-rivera}}");
  assert.equal(resolveSpeaker("{{alex-rivera}}", registry).value, "{{alex-rivera}}");
  assert.match(resolveSpeaker("Nobody", registry).problem, /not a character/);
});

test("plan-film: --explain answers in plain words, --looks lists the presets, and no flag prints usage", () => {
  const ex = spawnSync(process.execPath, ["scripts/plan-film.mjs", "--explain", "what", "is", "a", "rack", "focus"], { encoding: "utf8" });
  assert.equal(ex.status, 0, ex.stderr);
  assert.match(ex.stdout, /Rack focus \/ focus pull\n  Means: The sharp point moves/);
  assert.match(ex.stdout, /Not sure\?/);
  assert.match(ex.stdout, /Fills: one choice of a field; write rack-focus/);
  const looks = spawnSync(process.execPath, ["scripts/plan-film.mjs", "--looks"], { encoding: "utf8" });
  assert.match(looks.stdout, /toy-town: Toy town\./);
  assert.match(looks.stdout, /camera\.elevation_deg = -35: Look down from up high/);
  const none = spawnSync(process.execPath, ["scripts/plan-film.mjs"], { encoding: "utf8" });
  assert.equal(none.status, 2);
  assert.match(none.stdout, /usage: node scripts\/plan-film\.mjs --ask/);
});

test("plan-film --ask --write saves the shot and the words, and the result passes the gate", () => {
  const dir = copyRepo();
  try {
    // the still example, which the gate checks: the film (5) and the light (2) are asked, no look, Alex is in it, what happens, 13 safe answers, one caption
    const answers = [...Array(8).fill(""), "Alex", "{{alex-rivera}} checks the phone again", ...Array(13).fill(""), "caption", "Late again", "", "", "", "no"].join("\n") + "\n";
    const r = run(dir, "plan-film.mjs", ["--ask", "--sheet", "examples/continuity/shot-sheet.json", "--scene", "14-read-at-1152", "--copy", "examples/continuity/copy/film.json", "--write"], answers);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /Saved shot 14d in examples\/continuity\/shot-sheet\.json and the words in examples\/continuity\/copy\/film\.json/);
    const sheet = readJson(path.join(dir, "examples/continuity/shot-sheet.json"));
    const shot = sheet.scenes["14-read-at-1152"].shots.find((s) => s.id === "14d");
    assert.match(shot.overlays[0].text_ref, /^examples\/continuity\/copy\/film\.json#/);
    assert.deepEqual(shot.characters, ["{{alex-rivera}}"], "a name typed by a beginner is saved as a token");
    assert.equal(readJson(path.join(dir, "examples/continuity/copy/film.json")).lines[shot.overlays[0].text_ref.split("#")[1]].text, "Late again");
    const gate = run(dir, "check.mjs");
    assert.equal(gate.status, 0, gate.stderr + gate.stdout);
    assert.match(gate.stdout + gate.stderr, /gap: [^\n]*under edit\.target_runtime_s/);
  } finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }); }
});

// ---- the fixes the eighth-grade dry run asked for (ADR-010) ----

test("dry run: evening words pick evening light, and an evening scene offers evening light first", async () => {
  const regime = nodeAt("$.scenes.x.lighting.regime");
  assert.equal(parseAnswer("the sun is going down", { node: regime, termId: "lighting-regime" }).value, "golden-hour");
  assert.equal(parseAnswer("sunny", { node: regime, termId: "lighting-regime" }).value, "day-hard");
  const r = await session(["", "", "", "", "", "", "", "evening", ""], { sheet: {}, scene: "03-y" });
  assert.equal(r.sheet.scenes["03-y"].lighting.regime, "golden-hour");
  assert.match(r.out, /Not sure\? golden-hour, because time of day is evening/);
});

test("dry run: \"small and lonely\" picks the sad look, not toy town", () => {
  assert.equal(matchPresets("I want her to look small and lonely")[0].id, "feel-small");
  assert.equal(matchPresets("make it look tiny")[0].id, "toy-town");
});

test("dry run: 15 meant as down and a phone's 6 mm lens are asked about before they are kept", async () => {
  assert.match(read("camera.elevation_deg", "15").confirm, /15 means tipped 15 degrees UP/);
  assert.equal(read("camera.elevation_deg", "15 up").confirm, undefined);
  assert.match(read("camera.lens_equiv_mm", "6").confirm, /6 looks like a real lens number from a phone/);
  const before = Array(13).fill(""); // the film (5), the scene (5), no look, who, what
  const r = await session([...before, "", "6", "50", "", "15", "-15"], { sheet: {}, scene: "04-z" });
  const cam = r.sheet.scenes["04-z"].shots[0].camera;
  assert.equal(cam.lens_equiv_mm, 50, "typing another answer at the question replaces the odd one");
  assert.equal(cam.elevation_deg, -15);
});

test("dry run: the gate prints a gap for a phone lens number and for daylight in an evening scene", () => {
  const dir = copyRepo();
  try {
    editJson(dir, "examples/continuity/shot-sheet.json", (j) => {
      const sc = j.scenes["14-read-at-1152"];
      sc.lighting = { regime: "day-hard" };
      sc.shots[0].camera = { lens_equiv_mm: 6 };
    });
    const r = run(dir, "check.mjs");
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const out = r.stdout + r.stderr;
    assert.match(out, /gap: [^\n]*14-read-at-1152: lighting\.regime day-hard is daylight, but the scene happens in the evening/);
    assert.match(out, /gap: [^\n]*camera\.lens_equiv_mm 6 looks like a real lens number from a phone/);
  } finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }); }
});

test("dry run: rest takes the safe answers for the rest of the shot", async () => {
  const r = await session([...Array(13).fill(""), "", "rest", "", "no"], { sheet: {}, scene: "05-w" });
  const shot = r.sheet.scenes["05-w"].shots[0];
  assert.equal(shot.camera.lens_equiv_mm, 50);
  assert.equal(shot.timing.duration_s, 4);
  assert.match(r.out, /the rest of this shot takes the safe answers/);
});

test("dry run: names typed in plain words become tokens; words typed for the speaker are kept", async () => {
  const registry = { _file: "character-registry.json", characters: { "alex-rivera": { name: "Alex", kind: "person" }, "jordan-lee": { name: "Jordan", kind: "person" } } };
  const answers = [...Array(10).fill(""), "", "Alex, Jordan", "Alex comes home late", "rest",
    "bubble", "I'm sorry I'm late.", "Alex", "", "", "", "",
    "bubble", "Jordan", "I was worried about Alex", "", "2.5", "", "", "no"];
  const r = await session(answers, { sheet: {}, scene: "06-v", registry });
  const shot = r.sheet.scenes["06-v"].shots[0];
  assert.deepEqual(shot.characters, ["{{alex-rivera}}", "{{jordan-lee}}"]);
  assert.equal(shot.action, "{{alex-rivera}} comes home late");
  const [a, b] = shot.overlays;
  assert.equal(a.speaker, "{{alex-rivera}}");
  assert.equal(r.copy.lines[a.text_ref.split("#")[1]].text, "I'm sorry I'm late.", "words typed at the speaker question are kept");
  assert.equal(r.copy.lines[b.text_ref.split("#")[1]].text, "I was worried about {{alex-rivera}}");
  assert.equal(a.anchor.offset, "above-left");
  assert.equal(b.anchor.offset, "above-right", "a second bubble goes on the other side");
});

test("dry run: words typed into the sheet beside a text_ref are told to go, not renamed", () => {
  const sheet = withoutNotes(readJson(MOTION));
  sheet.scenes["14-read-at-1152"].shots[0].overlays[0].text = "typed words";
  const out = validate(SHEET_SCHEMA, sheet).map((p) => explainSchemaProblem(p, { schema: SHEET_SCHEMA, data: sheet })).join("\n");
  assert.match(out, /overlays\[0\]\.text is not a field here, and overlays\[0\]\.text_ref is already set\.[^\n]*Fix: delete text; the words live in the copy file/);
});

test("dry run 2: plain words for an insert, a close-up, a tense look and lamp light at night", async () => {
  assert.equal(read("size", "the note").value, "insert");
  assert.equal(read("size", "close").value, "close-up");
  assert.equal(matchPresets("something is about to happen")[0].id, "realization");
  assert.equal(matchPresets("tense")[0].id, "realization");
  assert.equal(parseAnswer("the lamp is on and it's dark outside", { node: nodeAt("$.scenes.x.lighting.regime"), termId: "lighting-regime" }).value, "night-practical");
  // an insert's safe length is the glossary's 2 seconds, not the everyday 4
  const r = await session([...Array(10).fill(""), "", "", "", "the note", "", "", "", "", "", "", "", "", "", "", "no"], { sheet: {}, scene: "07-u" });
  assert.equal(r.sheet.scenes["07-u"].shots[0].size, "insert");
  assert.equal(r.sheet.scenes["07-u"].shots[0].timing.duration_s, 2);
  assert.match(r.out, /insert: A short close shot of an object or detail cut into the scene, like a note or a clock\./);
});

test("dry run 2: the plain summary names each transition once, as in and out", async () => {
  const r = await session([...Array(13).fill(""), "rest", "", "no"], { sheet: {}, scene: "08-t" });
  const lines = r.out.split("\n").filter((l) => /^  Transition/.test(l));
  assert.deepEqual(lines, ["  Transition (cut, dissolve, fade), in: cut (jumps to the next shot at once)", "  Transition (cut, dissolve, fade), out: cut (jumps to the next shot at once)"]);
});

test("dry run 2: a new scene offers the story's surface, its story days and a ? at each step", () => {
  const dir = copyRepo();
  try {
    const answers = ["", "", "", "", "",                 // the film
      "?", "", "", "kitchen", "",                         // surface: help, then the story surface; day; place; time
      "the lamp is on and it's dark outside", "",         // the light
      "something is about to happen", "", "",             // the look, yes, keep it
      "", "Morgan reads the note", "",                      // nobody listed; the action names Morgan; add him
      "rest", "", "done"].join("\n") + "\n";
    const r = run(dir, "plan-film.mjs", ["--ask", "--sheet", "examples/continuity/shot-sheet.json", "--scene", "17-kitchen-note", "--write"], answers);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /A surface is a place a picture is used/);
    assert.match(r.stdout, /day-1: The night of the text/);
    const scene = readJson(path.join(dir, "examples/continuity/shot-sheet.json")).scenes["17-kitchen-note"];
    assert.equal(scene.surface, "story-scene", "not the product card that happens to be the sheet's last scene");
    assert.equal(scene.story_day, "day-1");
    assert.equal(scene.location, "kitchen");
    assert.equal(scene.time_of_day, "evening");
    assert.equal(scene.lighting.regime, "night-practical");
    assert.equal(scene.shots[0].preset, "realization");
    assert.deepEqual(scene.shots[0].characters, ["{{morgan-chen}}"]);
    assert.equal(scene.shots[0].action, "{{morgan-chen}} reads the note");
    const gate = run(dir, "check.mjs");
    assert.equal(gate.status, 0, gate.stderr + gate.stdout);
  } finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }); }
});
