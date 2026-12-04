// What this is: tests for the character spine and its look sheet.
// Why it exists: the spine holds the body, marks, devices and pictures. Each rule here must fail when it is broken.
// How to use it: run npm test, or node --test test/character-spine.test.mjs.
// Next step: when you add a spine rule, add a case here that breaks it.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { checkSpine, spineStatus, referencePrompt, renderSheet, ageOn, referenceSlots, isDevicePresent, filterSpineForContext } from "../scripts/character-spine.mjs";
import { loadRegistry, checkRegistry, validate, SCHEMA_V2_PATH } from "../scripts/lib.mjs";

const SAMPLE = "examples/character-spine/character-registry.json";
const sample = () => JSON.parse(fs.readFileSync(SAMPLE, "utf8")).characters["ida-north"];
const run = (entry, policy, root = path.dirname(SAMPLE)) => checkSpine("ida-north", entry, { root, file: "reg.json", policy });

test("the sample registry passes the gate and lists every missing reference picture as a gap", () => {
  const r = checkRegistry(loadRegistry(SAMPLE));
  assert.deepEqual(r.failures, []);
  const missing = r.gaps.filter((g) => / is not made yet$/.test(g));
  // 6 views x (base + 1 outfit) + 7 expressions + hands + lineup
  assert.equal(missing.length, 21);
  assert.equal(spineStatus(sample()).total, 21);
});

test("a field the spine owns may not also sit beside it", () => {
  for (const [field, value] of [["born", 1988], ["height", { cm: 168 }], ["turnaround", { front: "x.png" }], ["ages", { 2026: 38 }]]) {
    const r = run({ ...sample(), [field]: value });
    assert.ok(r.failures.some((f) => f.includes(`ida-north.${field} sits beside a spine`)), field);
  }
});

test("spine_policy makes a spine required; pending turns the failure into a gap and must shrink", () => {
  const bare = { name: "X", kind: "person", story: "s", role: "r" };
  assert.deepEqual(checkSpine("x", bare, { file: "f" }).failures, [], "without a policy a spine is optional");
  assert.match(checkSpine("x", bare, { file: "f", policy: { required_for: ["person"] } }).failures[0], /no spine.*spine_policy requires one/);
  const pending = checkSpine("x", bare, { file: "f", policy: { required_for: ["person"], pending: { x: "COA-1 waiting on canon" } } });
  assert.deepEqual(pending.failures, []);
  assert.match(pending.gaps[0], /pending: COA-1/);
  assert.match(run(sample(), { required_for: ["person"], pending: { "ida-north": "old" } }).failures[0], /still listed in spine_policy.pending/);
});

test("a base layer that hides a mark fails, so every mark can be checked on the base figure", () => {
  const e = sample();
  e.spine.base_figure.layer = "fitted-bodysuit";
  const r = run(e);
  assert.ok(r.failures.some((f) => /marks.fern-tattoo: the base figure's fitted-bodysuit hides the forearm/.test(f)));
  assert.ok(r.failures.some((f) => /marks.back-scar/.test(f)));
  assert.ok(!r.failures.some((f) => /cheek-mole/.test(f)), "the face is not hidden");
});

test("devices: an occasional device must say when it is absent; a seated one needs the seated height", () => {
  const e = sample();
  delete e.spine.devices[0].absent_when;
  delete e.spine.body.seated_height_cm;
  const r = run(e);
  assert.ok(r.failures.some((f) => /devices.chair: not always present, but absent_when/.test(f)));
  assert.ok(r.failures.some((f) => /devices.chair: they sit in it, but body.seated_height_cm is missing/.test(f)));
});

test("ids are unique, a turnaround names a real outfit, and no outfit is called base", () => {
  const e = sample();
  e.spine.marks.push({ ...e.spine.marks[0] });
  e.spine.reference_pack.turnarounds.gala = {};
  e.spine.wardrobe.push({ id: "base", name: "b", layers: ["x"] });
  const r = run(e);
  assert.ok(r.failures.some((f) => /marks: id fern-tattoo is used twice/.test(f)));
  assert.ok(r.failures.some((f) => /turnarounds.gala: no outfit has this id/.test(f)));
  assert.ok(r.failures.some((f) => /an outfit may not be called base/.test(f)));
});

test("an approved picture needs a real file, its sha256, and a judge that is not the maker", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "spine-"));
  fs.writeFileSync(path.join(dir, "front.png"), "picture bytes");
  const sha = crypto.createHash("sha256").update("picture bytes").digest("hex");
  const withSlot = (slot) => { const e = sample(); e.spine.reference_pack.turnarounds.base.front = slot; return run(e, undefined, dir).failures.filter((f) => f.includes("turnarounds.base.front")); };
  assert.deepEqual(withSlot({ status: "approved", image: "front.png", sha256: sha, made_by: "maker-a", checked_by: "judge-b" }), []);
  assert.match(withSlot({ status: "approved", image: "front.png", sha256: sha, made_by: "maker-a", checked_by: "maker-a" })[0], /maker does not grade its own work/);
  assert.match(withSlot({ status: "approved", image: "front.png", made_by: "a", checked_by: "b" })[0], /approved without a sha256/);
  assert.match(withSlot({ status: "approved", image: "front.png", sha256: "0".repeat(64), made_by: "a", checked_by: "b" })[0], /sha256 differs/);
  assert.match(withSlot({ status: "draft", image: "gone.png" })[0], /gone.png does not exist/);
  assert.match(withSlot({ status: "draft" })[0], /no image/);
});

test("the schema refuses a wrong word, a bad colour and a mark with no view", () => {
  const reg = JSON.parse(fs.readFileSync(SAMPLE, "utf8"));
  const s = reg.characters["ida-north"].spine;
  s.body.skin.monk_scale = 11;
  s.body.hair.hex = "black";
  s.marks[0].views = [];
  s.devices[0].kind = "chair";
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "spine-schema-"));
  fs.copyFileSync("examples/character-spine/CANON.md", path.join(dir, "CANON.md"));
  fs.writeFileSync(path.join(dir, "character-registry.json"), JSON.stringify(reg));
  const out = checkRegistry(loadRegistry(path.join(dir, "character-registry.json"))).failures.join("\n");
  assert.match(out, /monk_scale.*above 10/);
  assert.match(out, /hair\.hex.*does not match/);
  assert.match(out, /views.*needs 1 item/);
  assert.match(out, /kind.*must be one of/);
});

test("the era holds the story-world years; ages across it are worked out, and a born year after the era fails", () => {
  const e = sample();
  assert.match(renderSheet(e, {}), /38 to 41 across the era/);
  assert.match(renderSheet(e, {}), /late 2020s harbour town, 2026 to 2029/);
  assert.match(renderSheet(e, {}), /<b>Stories<\/b><span>spine-sample<\/span>/);
  e.spine.identity.era = { label: "x", from: 2030, to: 2020 };
  assert.ok(run(e).failures.some((f) => /era: to 2020 is before from 2030/.test(f)));
  e.spine.identity.era = { label: "x", from: 1950, to: 1960 };
  assert.ok(run(e).failures.some((f) => /born in 1988, after the era ends in 1960/.test(f)));
});

test("age is worked out from the birth date, never typed", () => {
  assert.equal(ageOn("1988-04-12", "2026-04-11"), 37);
  assert.equal(ageOn("1988-04-12", "2026-04-12"), 38);
  assert.equal(ageOn("1988", "2026-11-29"), 37, "a year alone gives the youngest age it could be");
});

test("a reference prompt is built from the spine: the marks seen in that view, every device, the covering rule, and no name", () => {
  const e = sample();
  const back = referencePrompt(e, { layer: "base", view: "back" });
  assert.match(back, /back view, full body head to toe, seated-neutral/);
  assert.match(back, /surgical scar.*middle of the lower back/);
  assert.doesNotMatch(back.match(/^Visible marks: .*$/m)[0], /fern/, "the inner-forearm tattoo is not seen from behind");
  assert.doesNotMatch(back, /^Face:/m, "no face lines from behind");
  assert.match(back, /teal frame/);
  assert.match(back, /genitals and nipples covered/);
  assert.match(back, /AVOID: standing or walking/);
  assert.doesNotMatch(back, /Ida|North/);
  const front = referencePrompt(e, { layer: "work", view: "front" });
  assert.match(front, /navy canvas jacket/);
  assert.match(front, /fern tattoo.*their right forearm/);
});

test("the look sheet carries the four header lines, plain words before each trade term, every slot and every mark", () => {
  const e = sample();
  const html = renderSheet(e, { asOf: "2026-11-29" });
  for (const line of ["What this is", "Why it exists", "How to use it", "Next step"]) assert.ok(html.includes(line), line);
  for (const [plain, term] of [["Every angle", "turnaround"], ["Marks on the body", "scars, marks and tattoos (SMT)"], ["Devices they use", "assistive devices"], ["Faces", "expression sheet"], ["Outfits", "costume plot"]]) {
    assert.ok(html.indexOf(plain) < html.indexOf(`Also called: ${term}`), `${plain} comes before ${term}`);
  }
  assert.equal((html.match(/<figure class="slot/g) || []).length, referenceSlots(e.spine).length);
  assert.match(html, /38 on 2026-11-29/);
  assert.equal((html.match(/<td class="n">/g) || []).length, e.spine.marks.length);
});

test("the command writes the sheet, prints a prompt, and names the fix when the id or spine is missing", () => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "sheet-")), "s.html");
  const ok = spawnSync(process.execPath, ["scripts/character-sheet.mjs", "--registry", SAMPLE, "--character", "ida-north", "--out", out], { encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /0 of 21 reference pictures approved/);
  assert.ok(fs.readFileSync(out, "utf8").startsWith("<!doctype html>"));
  const p = spawnSync(process.execPath, ["scripts/character-sheet.mjs", "--registry", SAMPLE, "--character", "ida-north", "--prompt", "joy"], { encoding: "utf8" });
  assert.match(p.stdout, /expression sheet: head and shoulders, front view, expression joy/);
  const bad = spawnSync(process.execPath, ["scripts/character-sheet.mjs", "--registry", SAMPLE, "--character", "nobody"], { encoding: "utf8" });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /nobody is not in .* Fix: use an id/);
});

test("v2 registry entries (entry.identity, flat body strings/arrays, optional eyes/base_figure) render prompts, sheets, and pass checkSpine", () => {
  const v2Entry = {
    identity: {
      name: "Nora Park",
      kind: "person",
      role: "Harbour surveyor",
      stories: { story: "harbour-log", also_in: ["dockside"] },
    },
    spine: {
      identity: { born: "unknown" },
      body: {
        height_cm: 174,
        heads_tall: 7.5,
        build: "lean athletic build",
        somatotype_directives: ["narrow shoulders"],
        skin: ["warm olive skin, hex #c89d7c"],
        hair: ["short wavy dark hair"],
        face: ["oval face", "dark brown eyes"],
      },
      marks: [
        { id: "star-ink", kind: "tattoo", region: "shoulder", side: "right", views: ["front", "side_right"], description: "small black compass star" },
      ],
      devices: [
        { name: "silver rimmed spectacles" },
      ],
      wardrobe: [
        { id: "signature", name: "Signature look", signature: true, layers: ["yellow rain slicker", "dark trousers"] },
      ],
      never: ["blonde hair"],
    },
  };
  assert.deepEqual(checkSpine("nora-park", v2Entry, { root: ".", file: "v2.json" }).failures, []);
  const front = referencePrompt(v2Entry, { layer: "base", view: "front" });
  assert.match(front, /front view, full body head to toe, A-pose/);
  assert.match(front, /Height 174 cm, 7\.5 heads tall, build: lean athletic build; narrow shoulders\./);
  assert.match(front, /Skin: warm olive skin, hex #c89d7c\./);
  assert.match(front, /Hair: short wavy dark hair\./);
  assert.match(front, /Face: oval face; dark brown eyes\./);
  assert.match(front, /Visible marks: small black compass star \(their right shoulder\)\./);
  assert.match(front, /Devices, shown exactly: silver rimmed spectacles\./);
  assert.match(front, /AVOID: blonde hair\./);
  assert.doesNotMatch(front, /Nora|Park/);

  const sig = referencePrompt(v2Entry, { layer: "signature", view: "front" });
  assert.match(sig, /Wearing: yellow rain slicker; dark trousers\./);

  const expr = referencePrompt(v2Entry, { expression: "joy" });
  assert.match(expr, /expression joy/);

  const html = renderSheet(v2Entry, { id: "nora-park" });
  assert.match(html, /<h1>Nora Park<\/h1>/);
  assert.match(html, /<p class="role">Harbour surveyor<\/p>/);
  assert.match(html, /<b>Stories<\/b><span>harbour-log, dockside<\/span>/);
  assert.match(html, /<b>Age<\/b><span>unknown<\/span>/);
  assert.match(html, /#c89d7c/);
  assert.match(html, /silver rimmed spectacles/);
});

test("checkSpine flags removable accessories in marks[] and outfits lacking a body garment layer", () => {
  const e = sample();
  e.spine.marks = [{ id: "ear-piercings", kind: "piercing", region: "ear", side: "both", views: ["front"], description: "pierced earlobes worn with pink heart earrings" }];
  e.spine.wardrobe = [{ id: "work", name: "Work", signature: true, layers: ["cropped jacket", "boots", "necklace"] }];
  const r = run(e);
  assert.deepEqual(r.failures, []);
  assert.ok(r.gaps.some((g) => /marks\.ear-piercings: description mentions removable styling\/jewelry/.test(g)));
  assert.ok(r.gaps.some((g) => /wardrobe\.work: outfit lacks a body garment layer/.test(g)));
});

test("referencePrompt includes presentation anchor and cleans {{token}} syntax in wardrobe layers", () => {
  const e = {
    identity: { name: "Alex", kind: "person", pronouns: { subject: "she", object: "her" } },
    spine: {
      identity: { born: "unknown" },
      body: { height_cm: 175, build: "tall athletic build" },
      wardrobe: [{ id: "signature", name: "Signature", signature: true, layers: ["{{plush-companion}}, a pink bear", "blue shirt"] }],
    },
  };
  const prompt = referencePrompt(e, { layer: "signature", view: "front" });
  assert.match(prompt, /adult woman\./);
  assert.match(prompt, /Wearing: plush companion, a pink bear; blue shirt\./);
  assert.doesNotMatch(prompt, /\{\{/);
});

test("referencePrompt emits Outfit palette when wardrobe[].palette_hex is set and omits it on base", () => {
  const e = sample();
  e.spine.wardrobe[0].palette_hex = ["#1f2a44", "#d9c8b4", "#3b3b3f"];
  const dressed = referencePrompt(e, { layer: "work", view: "front" });
  assert.match(dressed, /^Outfit palette: #1f2a44, #d9c8b4, #3b3b3f \(dominant garment colors; keep accents within this palette\)\.$/m);
  const base = referencePrompt(e, { layer: "base", view: "front" });
  assert.doesNotMatch(base, /^Outfit palette:/m);
});

test("checkSpine emits a gap when a wardrobe outfit on a spine with reference_pack lacks palette_hex", () => {
  const e = sample();
  delete e.spine.wardrobe[0].palette_hex;
  const r = run(e);
  assert.deepEqual(r.failures, []);
  assert.ok(r.gaps.some((g) => g === "gap: ida-north.spine.wardrobe.work: outfit has no palette_hex; add dominant garment hex colors so prompt generation stays color-locked"));

  e.spine.wardrobe[0].palette_hex = ["#1f2a44"];
  const rOk = run(e);
  assert.ok(!rOk.gaps.some((g) => g.includes("outfit has no palette_hex")));
});

test("referencePrompt filters marks, by_age, and devices when asOf and sceneState are provided", () => {
  const e = sample();
  e.spine.by_age = [
    { field: "hair", from_age: 18, to_age: 29, line: "short dark curls" },
    { field: "hair", from_age: 35, to_age: 60, line: "silver temples" },
  ];
  e.spine.marks.push({
    id: "later-scar",
    kind: "scar",
    region: "cheek",
    side: "left",
    views: ["front"],
    from_age: 35,
    description: "faint scar across left cheek",
  });
  // ida-north born 1988 -> age 26 on 2015-03-01, age 37 on 2026-05-01
  const young = referencePrompt(e, { layer: "base", view: "front", asOf: "2015-03-01", sceneState: { situation: "asleep in bed" } });
  assert.match(young, /Age-specific \(26\): short dark curls\./);
  assert.doesNotMatch(young, /silver temples/);
  assert.doesNotMatch(young, /later-scar|faint scar across left cheek/);
  assert.doesNotMatch(young, /Devices, shown exactly:.*manual wheelchair/);

  const older = referencePrompt(e, { layer: "base", view: "front", asOf: "2026-05-01", sceneState: { situation: "desk work" } });
  assert.match(older, /Age-specific \(38\): silver temples\./);
  assert.match(older, /faint scar across left cheek/);
  assert.match(older, /Devices, shown exactly:.*manual wheelchair/);
});

test("lineup prompt and sheet define single-character true-height scale reference, not cast lineup", () => {
  const reg = JSON.parse(fs.readFileSync(path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "examples/character-spine/character-registry.json"), "utf8"));
  const id = Object.keys(reg.characters)[0];
  const entry = reg.characters[id];
  const prompt = referencePrompt(entry, { sheet: "lineup" });
  assert.match(prompt, /single-character true-height scale reference/i);
  assert.match(prompt, /baseline/i);
  assert.match(prompt, /unlabelled horizontal measurement grid/i);
  assert.match(prompt, /Draw no words, letters, numerals, or timestamps\./);
  assert.doesNotMatch(prompt, /cast lineup/i);
  const html = renderSheet(entry, { id, relTo: (p) => p });
  assert.doesNotMatch(html, /cast lineup/i);
  assert.match(html, /single-character true-height scale reference/i);
});

test("spine.body.somatotype, spine.body.somatotype_rating, and spine.anatomy.front_bulge validate cleanly and respect default-false silence", () => {
  const e = sample();
  e.spine.body.somatotype = "mesomorph";
  e.spine.body.somatotype_rating = [2, 5.5, 2];
  e.spine.anatomy = { front_bulge: false };
  const rOk = run(e);
  assert.deepEqual(rOk.failures, []);
  assert.ok(!rOk.gaps.some((g) => /front_bulge|anatomy/i.test(g)), "default false never surfaces as a gap");

  const frontDefault = referencePrompt(e, { layer: "base", view: "front" });
  assert.match(frontDefault, /mesomorph somatotype \(2-5\.5-2\)/);
  assert.doesNotMatch(frontDefault, /front_bulge|crotch contour/i, "default false never surfaces in prompts");
  const sheetDefault = renderSheet(e, { id: "ida-north" });
  assert.match(sheetDefault, /<b>Somatotype<\/b><span>mesomorph \(2-5\.5-2\)<\/span>/);
  assert.doesNotMatch(sheetDefault, /front_bulge/i);

  // Female character with anatomy omitted never gets a failure, gap, or prompt line
  const eOmitted = sample();
  delete eOmitted.spine.anatomy;
  const rOmitted = run(eOmitted);
  assert.deepEqual(rOmitted.failures, []);
  assert.ok(!rOmitted.gaps.some((g) => /front_bulge|anatomy/i.test(g)));
  assert.doesNotMatch(referencePrompt(eOmitted, { layer: "base", view: "front" }), /crotch contour|front_bulge/i);

  // Proactively set front_bulge: true renders on front/side views, not back or expression
  const eTrue = sample();
  eTrue.spine.anatomy = { front_bulge: true };
  assert.deepEqual(run(eTrue).failures, []);
  assert.match(referencePrompt(eTrue, { layer: "base", view: "front" }), /Anatomy: natural clothed front crotch contour/);
  assert.doesNotMatch(referencePrompt(eTrue, { layer: "base", view: "back" }), /crotch contour/);
  assert.doesNotMatch(referencePrompt(eTrue, { expression: "joy" }), /crotch contour/);

  // Invalid values fail checkSpine and v1 schema
  const eBad = sample();
  eBad.spine.body.somatotype = "broad";
  eBad.spine.body.somatotype_rating = [0, 5, 2];
  eBad.spine.anatomy = { front_bulge: "true", extra: 1 };
  const badFailures = run(eBad).failures.join("\n");
  assert.match(badFailures, /body\.somatotype/);
  assert.match(badFailures, /body\.somatotype_rating/);
  assert.match(badFailures, /anatomy\.front_bulge/);
  assert.match(badFailures, /anatomy: unknown field extra/);
});

test("referencePrompt returns empty string without throwing for non-spine group and voice entries", () => {
  assert.equal(referencePrompt({ identity: { name: "Peer Tribunal", kind: "group" } }), "");
  assert.equal(referencePrompt({ identity: { name: "Clinical Radar", kind: "voice" } }), "");
  assert.equal(referencePrompt(undefined), "");
});

test("isDevicePresent evaluates structured predicates, fails closed on missing fields, and enforces word boundaries on legacy strings", () => {
  // eq, in, contains
  const eqDev = { id: "glasses", always_present: false, absent_when: { field: "activity", op: "eq", value: "sleeping" } };
  assert.equal(isDevicePresent(eqDev, { activity: "sleeping" }), false);
  assert.equal(isDevicePresent(eqDev, { activity: "reading" }), true);

  const inDev = { id: "aid", always_present: false, absent_when: { field: "location_type", op: "in", value: ["pool", "shower"] } };
  assert.equal(isDevicePresent(inDev, { location_type: "shower" }), false);
  assert.equal(isDevicePresent(inDev, { location_type: "office" }), true);

  const containsDev = { id: "brace", always_present: false, absent_when: { field: "scene_tag", op: "contains", value: "swim" } };
  assert.equal(isDevicePresent(containsDev, { scene_tag: ["outdoor", "swimming"] }), false);
  assert.equal(isDevicePresent(containsDev, { scene_tag: ["indoor"] }), true);

  // nested any_of / all_of
  const nestedDev = {
    id: "chair",
    always_present: false,
    absent_when: {
      any_of: [
        { all_of: [{ field: "location_type", op: "eq", value: "bedroom" }, { field: "activity", op: "eq", value: "sleeping" }] },
        { field: "wardrobe_tag", op: "eq", value: "swimwear" },
      ],
    },
  };
  assert.equal(isDevicePresent(nestedDev, { location_type: "bedroom", activity: "reading" }), true);
  assert.equal(isDevicePresent(nestedDev, { location_type: "bedroom", activity: "sleeping" }), false);
  assert.equal(isDevicePresent(nestedDev, { wardrobe_tag: "swimwear" }), false);

  // fail closed on omitted sceneState or missing field
  const w1 = [];
  assert.equal(isDevicePresent(eqDev, undefined, { warnings: w1 }), true);
  assert.deepEqual(w1, ["MISSING_SCENE_FIELD:activity"]);

  const w2 = [];
  assert.equal(isDevicePresent(eqDev, { location_type: "bedroom" }, { warnings: w2 }), true);
  assert.deepEqual(w2, ["MISSING_SCENE_FIELD:activity"]);

  // always_present: true overrides absent_when
  assert.equal(isDevicePresent({ id: "pacemaker", always_present: true, absent_when: { field: "activity", op: "eq", value: "sleeping" } }, { activity: "sleeping" }), true);

  // legacy string whole-word boundary check + deprecation warning
  const legacyDev = { id: "glasses", always_present: false, absent_when: "bed" };
  const w3 = [];
  assert.equal(isDevicePresent(legacyDev, { situation: "in bed" }, { warnings: w3 }), false);
  assert.ok(w3.includes("LEGACY_ABSENT_WHEN_STRING"));
  assert.equal(isDevicePresent(legacyDev, { situation: "standing in bedroom" }), true);
  assert.equal(isDevicePresent(legacyDev, { situation: "embedded sensor" }), true);
});

test("v2 schema validates device_absence_predicate and rejects unknown field or op", () => {
  const schema = JSON.parse(fs.readFileSync(SCHEMA_V2_PATH, "utf8"));
  const predSchema = { $defs: schema.$defs, ...schema.$defs.device_absence_predicate };

  assert.deepEqual(validate(predSchema, { field: "activity", op: "eq", value: "sleeping" }), []);
  assert.deepEqual(validate(predSchema, { any_of: [{ field: "location_type", op: "in", value: ["pool", "bath"] }] }), []);

  const badField = validate(predSchema, { field: "mood", op: "eq", value: "happy" });
  assert.ok(badField.length > 0);

  const badOp = validate(predSchema, { field: "activity", op: "regex", value: "sleep.*" });
  assert.ok(badOp.length > 0);
});

test("filterSpineForContext and referencePrompt forward warnings for missing sceneState fields", () => {
  const e = sample();
  e.spine.devices = [
    { id: "glasses", name: "Glasses", description: "round wire glasses", always_present: false, absent_when: { field: "activity", op: "eq", value: "sleeping" } },
  ];
  const wFilter = [];
  const filtered = filterSpineForContext(e.spine, { age: 30, sceneState: {}, warnings: wFilter });
  assert.equal(filtered.devices.length, 1);
  assert.deepEqual(wFilter, ["MISSING_SCENE_FIELD:activity"]);

  const wPrompt = [];
  const prompt = referencePrompt(e, { sceneState: {}, warnings: wPrompt });
  assert.match(prompt, /round wire glasses/);
  assert.deepEqual(wPrompt, ["MISSING_SCENE_FIELD:activity"]);
  assert.doesNotMatch(prompt, /MISSING_SCENE_FIELD/);
});

test("filterSpineForContext and referencePrompt filter devices by from_age/to_age and parse prose asOf years", () => {
  const e = sample();
  e.spine.identity = { born: "2001" };
  e.spine.devices = [
    { name: "in 2061: reading monocle", from_age: 60 },
    { name: "everyday watch" },
  ];
  const filtered25 = filterSpineForContext(e.spine, { age: 25, sceneState: {} });
  assert.deepEqual(filtered25.devices.map((d) => d.name), ["everyday watch"]);

  const filteredNull = filterSpineForContext(e.spine, { age: null, sceneState: {} });
  assert.deepEqual(filteredNull.devices.map((d) => d.name), ["everyday watch"]);

  const prompt2026 = referencePrompt(e, { asOf: "Thursday, Late October 2026 — 7:00 AM", sceneState: {} });
  assert.doesNotMatch(prompt2026, /reading monocle/);
  assert.match(prompt2026, /everyday watch/);

  const prompt2061 = referencePrompt(e, { asOf: "2061", sceneState: {} });
  assert.match(prompt2061, /reading monocle/);
});
