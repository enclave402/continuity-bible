// origin-film.test.mjs: tests for the origin film's shot sheet, copy and renderer (scripts/film-shot-list.mjs).
// What this is: the proof that the film is sound (runtime, cited history, readable balloons, facing props, tokens) and that
//   a broken sheet fails by name. It runs the renderer's checks on the example film and on edited copies of it.
// Why it exists: the film is made by several tools from one sheet; a slip in the sheet would ship as a wrong frame or an
//   uncited claim. Each rule the renderer enforces has one case here that fails without it.
// How to use it: run node --test test/origin-film.test.mjs. npm test runs it too.
// Next step: when you add a rule to film-shot-list.mjs, add one case here that fails without it.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { readJson } from "../scripts/lib.mjs";
import { filmProblems, loadFilm, renderBalloons, renderShotList } from "../scripts/film-shot-list.mjs";

const FILM = "examples/film/origin-film";
const film = () => structuredClone(loadFilm(path.resolve(FILM)));
const problems = (edit) => { const f = film(); edit(f); return filmProblems(f, FILM); };
const firstShot = (f) => Object.values(f.sheet.scenes)[0].shots[0];

test("the origin film passes every rule", () => {
  assert.deepEqual(filmProblems(film(), FILM), []);
});

test("the film's own registry passes the names gate: every doll and prop on a surface, no typed name in any token source", () => {
  const r = spawnSync(process.execPath, ["scripts/check.mjs", "--registry", path.join(FILM, "character-registry.json")], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.ok(!/^gap:/m.test(r.stdout), r.stdout);
  const reg = readJson(path.join(FILM, "character-registry.json"));
  for (const [id, c] of Object.entries(reg.characters)) if (c.kind === "person") assert.ok(c.facial_dna?.negative_drift_tokens?.length, `${id} has a facial DNA card`);
  assert.equal(reg.render_surfaces["diorama-film"].no_text, true);
  assert.equal(reg.render_surfaces["diorama-film"].medium, "video");
});

test("the committed shot list and balloon page are the renderer's own output", () => {
  const r = spawnSync(process.execPath, ["scripts/film-shot-list.mjs", FILM, "--check"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr + r.stdout);
});

test("the film runs 60 to 90 seconds and the cuts add up to the target", () => {
  const f = film();
  const total = Object.values(f.sheet.scenes).flatMap((s) => s.shots).reduce((a, s) => a + s.timing.duration_s, 0);
  assert.equal(total, f.sheet.edit.target_runtime_s);
  assert.ok(total >= 60 && total <= 90, `runtime ${total}`);
  const p = problems((g) => { g.sheet.edit.target_runtime_s = total + 1; });
  assert.ok(p.some((x) => x.includes("add up to")), p.join("\n"));
  const q = problems((g) => { for (const s of Object.values(g.sheet.scenes)) for (const sh of s.shots) sh.timing.duration_s *= 2; g.sheet.edit.target_runtime_s = total * 2; });
  assert.ok(q.some((x) => x.includes("60 to 90")), q.join("\n"));
});

test("every history line (a line that states a year) cites a source that is in SOURCES.json", () => {
  const f = film();
  for (const [id, line] of Object.entries(f.copy.lines)) if (/\b(19|20)\d\d\b/.test(line.text)) {
    assert.ok(line.source_keys?.length, `${id} states a year with no source`);
    for (const k of line.source_keys) assert.ok(f.sources[k], `${id} cites ${k}, not in SOURCES.json`);
  }
  const p = problems((g) => { g.copy.lines["c02-warning"].source_keys = []; });
  assert.ok(p.some((x) => x.includes("states a year with no source_keys")), p.join("\n"));
  const q = problems((g) => { g.copy.lines["c02-warning"].source_keys = ["no-such-source"]; });
  assert.ok(q.some((x) => x.includes("no-such-source")), q.join("\n"));
});

test("a balloon that leaves before it can be read fails, and so does one that outlives its cut", () => {
  const p = problems((g) => { const ov = firstShot(g).overlays[1]; ov.out_s = ov.in_s + 0.5; });
  assert.ok(p.some((x) => x.includes("words a second")), p.join("\n"));
  const q = problems((g) => { firstShot(g).overlays[0].out_s = 99; });
  assert.ok(q.some((x) => x.includes("but the cut lasts")), q.join("\n"));
});

test("an overlay must point at a real line, and the kinds must agree", () => {
  const p = problems((g) => { firstShot(g).overlays[0].text_ref = "copy/film.json#nowhere"; });
  assert.ok(p.some((x) => x.includes("not a line in copy/film.json")), p.join("\n"));
  const q = problems((g) => { firstShot(g).overlays[0].type = "bubble"; firstShot(g).overlays[0].speaker = "{{the-coach}}"; });
  assert.ok(q.some((x) => x.includes("is a bubble but line")), q.join("\n"));
});

test("speakers: the coach speaks only in a bubble, a thought belongs to a doll in the shot, a caption has none", () => {
  const p = problems((g) => { const sh = g.sheet.scenes["act3-edge"].shots[0]; sh.overlays[0].type = "thought"; g.copy.lines["b03-two-dials"].kind = "thought"; });
  assert.ok(p.some((x) => x.includes("gives the coach a thought")), p.join("\n"));
  const q = problems((g) => { const sh = g.sheet.scenes["act2-office"].shots[0]; sh.overlays[1].speaker = "{{cal-bram}}"; g.copy.lines["th01-what-did-i-do"].speaker = "{{cal-bram}}"; });
  assert.ok(q.some((x) => x.includes("who is not in the shot")), q.join("\n"));
  const r = problems((g) => { firstShot(g).overlays[1].speaker = "{{the-coach}}"; });
  assert.ok(r.some((x) => x.includes("is a caption with a speaker")), r.join("\n"));
});

test("a token that is not a registry id fails, and a hand holds only a prop", () => {
  const p = problems((g) => { firstShot(g).characters[0].who = "{{nobody-here}}"; });
  assert.ok(p.some((x) => x.includes("{{nobody-here}}")), p.join("\n"));
  const q = problems((g) => { firstShot(g).characters[0].holding = ["ada-ashby"]; });
  assert.ok(q.some((x) => x.includes("not a prop")), q.join("\n"));
});

test("a prop with a facing rule needs a staging line that says which way it faces (the who-is-using-it rule)", () => {
  const p = problems((g) => { const sh = g.sheet.scenes["act2-couch"].shots[0]; sh.action = "three buzzes"; sh.characters[0].action = "types a third text"; });
  assert.ok(p.some((x) => x.includes("which way it faces")), p.join("\n"));
});

test("the surface must be a no-text video surface the registry knows", () => {
  const p = problems((g) => { g.registry.render_surfaces["poster"] = { name: "Poster", no_text: true }; g.sheet.scenes["act1-platform"].surface = "poster"; });
  assert.ok(p.some((x) => x.includes("not a video surface")), p.join("\n"));
  const q = problems((g) => { g.sheet.scenes["act1-platform"].surface = "nowhere"; });
  assert.ok(q.some((x) => x.includes("names no render surface")), q.join("\n"));
  const r = problems((g) => { g.registry.render_surfaces["diorama-film"].no_text = false; });
  assert.ok(r.some((x) => x.includes("allows text in the picture")), r.join("\n"));
});

test("the balloon page is HTML and CSS only, carries every line, and names speakers by token", () => {
  const f = film();
  const page = renderBalloons(f);
  assert.ok(!/<script/i.test(page), "no script");
  assert.ok(!/<img/i.test(page), "no images");
  for (const [id, line] of Object.entries(f.copy.lines)) assert.ok(page.includes(`data-line="${id}"`), `${id} missing from the page`);
  assert.ok(page.includes('data-speaker="{{the-coach}}"') && page.includes("balloon--coach") && page.includes("coach-chip"), "the coach balloon carries the chip");
  assert.ok(!/data-speaker="[^{]/.test(page), "speakers are tokens, never names");
  const css = fs.readFileSync(path.join(FILM, "balloons.css"), "utf8");
  assert.ok(css.includes("prefers-reduced-motion"), "a reduced-motion version");
  assert.ok(css.includes("balloon--coach") && css.includes(".coach-chip"), "the differentiator is styled");
});

test("the shot list carries every cut with its camera, focus, light and overlays, and computes the set height", () => {
  const f = film();
  const list = renderShotList(f, FILM);
  const cuts = Object.values(f.sheet.scenes).flatMap((s) => s.shots);
  for (const sh of cuts) assert.ok(list.includes(`: ${sh.id}, `), `cut ${sh.id} missing`);
  assert.ok(list.includes("37.5 cm above the set"), "camera height at 1:24 is computed, not typed");
  assert.ok(list.includes("Focus: a sharp band"), "focus band");
  assert.ok(list.includes("Light: "), "lighting");
  assert.ok(list.includes("[huxford-2019-operation-pied-piper-at-80]"), "sources on overlays");
  assert.ok(list.includes(`Total: ${cuts.length} cuts, ${f.sheet.edit.target_runtime_s} s.`));
});

test("the renderer exits 1 and names the cut when a copy of the film is broken", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ntssot-film-"));
  fs.cpSync(path.resolve(FILM), path.join(dir, "origin-film"), { recursive: true });
  const sheetFile = path.join(dir, "origin-film", "shot-sheet.json");
  const sheet = readJson(sheetFile);
  Object.values(sheet.scenes)[0].shots[0].overlays[0].text_ref = "copy/film.json#nowhere";
  fs.writeFileSync(sheetFile, JSON.stringify(sheet, null, 2));
  const r = spawnSync(process.execPath, ["scripts/film-shot-list.mjs", path.join(dir, "origin-film"), "--check"], { encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.ok(r.stderr.includes("cut 1a") && r.stderr.includes("nowhere"), r.stderr);
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
});

test("the screenplay's cut lengths and total are the sheet's numbers, not typed ones", () => {
  const f = film();
  const text = fs.readFileSync(path.join(FILM, "SCREENPLAY.md"), "utf8");
  const cuts = Object.values(f.sheet.scenes).flatMap((s) => s.shots);
  for (const sh of cuts) assert.ok(text.includes(`**Cut ${sh.id} (${sh.timing.duration_s} s)`), `screenplay cut ${sh.id} should say ${sh.timing.duration_s} s`);
  assert.ok(text.includes(`${f.sheet.edit.target_runtime_s} seconds`), "the total runtime");
  assert.ok(text.includes(`${["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"][cuts.length]} cuts`), "the number of cuts");
  for (const [id, line] of Object.entries(f.copy.lines)) if (line.kind !== "dial") assert.ok(text.includes(`*${line.text}*`), `line ${id} is in the screenplay word for word`);
});
