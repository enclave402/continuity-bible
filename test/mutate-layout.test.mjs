/**
 * What this is: tests for the mutation gate on a story kept in a repo's own files, named by a layout file (--layout).
 * Why it exists: a story repo runs the bible's own gate on its own files, so no story keeps a forked copy of the gate.
 * How to use it: node --test test/mutate-layout.test.mjs
 * Next step: if you add a layout key to LAYOUT_KEYS in scripts/mutate.mjs, add its case here first.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs, losses, checkTokens, Refusal, loadLayout, loadLayoutStory, layoutArtOf, layoutAssetPaths, layoutVerify } from "../scripts/mutate.mjs";

const GATE = path.resolve("scripts", "mutate.mjs");
const SHE = { subject: "she", object: "her", possessive: "her", possessive_pronoun: "hers", reflexive: "herself", source: "canon.md" };
const REGISTRY = {
  characters: {
    "rowan-thorne": { name: "Rowan", kind: "person", story: "s", role: "lead", pronouns: SHE },
    "kit-vale": { name: "Kit", kind: "person", story: "s", role: "friend" },
    "far-away": { name: "Farrow", kind: "person", story: "other", role: "elsewhere" },
    "old-lamp": { name: "the brass lamp", kind: "prop", story: "s", role: "a prop" },
  },
};
const WATCH_RULES = { facing_camera: "SCREEN_RIGHT", back_to_camera: "SCREEN_LEFT", profile_facing_screen_left: "NEAR_SIDE_FOREGROUND", profile_facing_screen_right: "FAR_SIDE_OCCLUDED" };
const WARDROBE = {
  characters: {
    "rowan-thorne": { props: [{ item_id: "rowan-watch", name: "steel watch", worn_on: "LEFT_WRIST_ONLY", intrinsic_laterality: "ANATOMICAL_LEFT_WRIST", screen_projection_rules: WATCH_RULES }] },
    "kit-vale": { props: [{ item_id: "kit-band", name: "rubber band", worn_on: "RIGHT_WRIST_ONLY" }] },
  },
};
const LAYOUT = {
  _about: { what: "a test layout" },
  story: "s",
  scenes: { file: "story/records.json", key: "scenes" },
  editions: "story/editions",
  parked: { file: "story/parked.json", list: "assets", key: "path" },
  wardrobe: "story/wardrobe.json",
  log: { scope: "test-repo", time_zone: "UTC" },
  fields: { picture: "visualDescription" },
  cast: { kinds: ["person", "companion", "voice", "group"], token_fields: ["speaker", "marginAuthor"] },
  art: {
    file: "^[\\w.-]+\\.(png|jpe?g|webp|svg)$",
    groups: [
      { name: "spot", under_key: "^spotIllustration", master: "art/spot/{name}", copies: ["web/spot/{name}"] },
      { name: "panel", master: "art/panels/{name}", copies: ["web/panels/{stem}.jpg"] },
    ],
  },
  layouts: { portrait: {}, triptych: { list: "strips", count: 3 } },
  slug_pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$",
  picture_rules: [
    { field: "environment_polarity", value: "indoor", refuse: "\\b(street|rain)\\b", says: "outdoor signal" },
    { field: "environment_polarity", value: "outdoor", refuse: "\\b(kitchen|booth)\\b", says: "indoor signal" },
  ],
  next: "rebuild the pages",
};
const SCENES = {
  "the-call": { layout: "portrait", characters: ["{{rowan-thorne}}"], dialogue: [{ speaker: "{{kit-vale}} (Text)", line: "Up?" }], speaker: "{{rowan-thorne}}", visualDescription: "A kitchen at night, a phone on the table.", environment_polarity: "indoor", image: "the-call.png", props: [] },
  "the-walk": { layout: "portrait", characters: ["{{kit-vale}}"], dialogue: null, visualDescription: "A wet street under lamps.", environment_polarity: "outdoor", image: "the-walk.png", spotIllustration: { file: "walk-spot.png" } },
};

/** A temp story repo laid out as LAYOUT says, with every master on disk and an empty log folder. */
function fixture({ scenes = SCENES, layout = LAYOUT } = {}) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ntssot-layout-")));
  const put = (rel, value) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), typeof value === "string" ? value : JSON.stringify(value, null, 2) + "\n"); };
  put("character-registry.json", REGISTRY);
  put("story/records.json", { _about: "the scene records", scenes });
  put("story/editions/a.json", { order: Object.keys(scenes), retired: [] });
  put("story/editions/b.json", { order: [...Object.keys(scenes)].reverse() });
  put("story/parked.json", { assets: [] });
  put("story/wardrobe.json", WARDROBE);
  put("layout.json", layout);
  for (const f of ["art/panels/the-call.png", "art/panels/the-walk.png", "art/panels/the-new.png", "art/spot/walk-spot.png"]) put(f, "png");
  return dir;
}
const cleanup = (dir) => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
const gate = (dir, ...args) => spawnSync(process.execPath, [GATE, ...args, "--layout", "layout.json"], { cwd: dir, encoding: "utf8" });
const read = (dir, rel) => JSON.parse(fs.readFileSync(path.join(dir, rel), "utf8"));
const put = (dir, name, value) => { const f = path.join(dir, name); fs.writeFileSync(f, JSON.stringify(value, null, 2) + "\n"); return f; };
const logOf = (dir) => { const f = path.join(dir, "logs", "story-mutations.jsonl"); return fs.existsSync(f) ? fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []; };
const STATE = ["story/records.json", "story/editions/a.json", "story/editions/b.json", "story/parked.json"];
const snapshot = (dir) => Object.fromEntries(STATE.map((f) => [f, fs.readFileSync(path.join(dir, f), "utf8")]));
const AUTHOR = ["--author", "agent:test"];

/** A command that must be refused: exit `code`, the expected words on stderr, no file changed, nothing logged. */
function refused(dir, args, pattern, code = 1) {
  const before = snapshot(dir);
  const r = gate(dir, ...args);
  assert.equal(r.status, code, `expected exit ${code}, got ${r.status}\n${r.stdout}${r.stderr}`);
  assert.match(r.stderr, pattern);
  assert.deepEqual(snapshot(dir), before, "a refused change must leave every file as it was");
  assert.equal(logOf(dir).length, 0, "a refused change is not logged");
}

// ---- the pure parts ----

test("parseArgs: --layout replaces the story folder, --strict is a switch, and flags may come first", () => {
  assert.deepEqual(parseArgs(["verify", "--layout", "l.json", "--strict"]), { command: "verify", flags: { layout: "l.json", strict: true } });
  assert.deepEqual(parseArgs(["set-prop", "--layout", "l.json", "--character", "kit-vale", "--prop", "kit-band"]), { command: "set-prop", flags: { layout: "l.json", character: "kit-vale", prop: "kit-band" } });
  assert.deepEqual(parseArgs(["--slug", "a-b", "--layout", "l.json", "retire-scene"]), { command: "retire-scene", flags: { slug: "a-b", layout: "l.json" } });
  const refuses = (argv, re) => assert.throws(() => parseArgs(argv), (e) => e instanceof Refusal && e.exitCode === 2 && re.test(e.message), argv.join(" "));
  refuses(["delete-scene", "--layout", "l.json"], /usage:/);
  refuses([], /usage:/);
  refuses(["verify", "--layout", "l.json", "--force"], /unknown flag --force/);
  refuses(["add-scene", "--layout", "l.json", "--slug"], /--slug needs a value/);
  refuses(["add-scene", "--slug", "--strict", "--layout", "l.json"], /--slug needs a value/);
  refuses(["add-scene", "--layout", "l.json", "--slug", "a", "--slug", "b"], /given twice/);
  refuses(["verify", "--layout", "l.json", "extra"], /unexpected word/);
  refuses(["set-prop", "story", "--character", "kit-vale"], /--character is for a story given by --layout/);
  refuses(["verify", "story", "--root", "x"], /--root is for a story given by --layout/);
});

test("losses: a null field filled with a value loses nothing; other changes are named with their path", () => {
  assert.deepEqual(losses({ a: 1, b: [1, 2] }, { a: 1, b: [1, 2] }), []);
  assert.deepEqual(losses({ a: 1, b: [1, 2] }, { a: 1, b: [0, 1, 1.5, 2, 3], c: "new" }), []);
  assert.deepEqual(losses({ dialogue: null }, { dialogue: [{ line: "Hi." }] }), []);
  assert.deepEqual(losses({ a: { b: 1 } }, { a: {} }), ["a.b would be removed"]);
  assert.match(losses({ title: "Old" }, { title: "New" })[0], /^title would be overwritten: "Old" -> "New"$/);
  assert.match(losses({ tags: ["x", "y"] }, { tags: ["x"] })[0], /tags would drop or replace 1 item/);
  assert.equal(losses({ l: [1, 2] }, { l: [2, 1] }).length, 1);
  assert.match(losses(1, 2)[0], /^the record would be overwritten/);
  assert.deepEqual(losses({ a: 1 }, { a: undefined }), ["a would be overwritten: 1 -> undefined"], "a value taken to undefined is named, not a crash");
});

test("checkTokens: one line per string that writes a label, whole words only, notes skipped", () => {
  const labels = [["Rowan Thorne", "{{rowan-thorne:full}}"], ["Rowan", "{{rowan-thorne}}"], ["Kit", "{{kit-vale}}"]];
  assert.deepEqual(checkTokens(labels, { paragraphs: ["{{rowan-thorne}} waited for {{kit-vale:first}}."] }), []);
  assert.match(checkTokens(labels, { paragraphs: ["Rowan waited."] }, "scene x")[0], /^scene x: paragraphs\[0\] writes the name "Rowan"\. Fix: write the token \{\{rowan-thorne\}\}/);
  const two = checkTokens(labels, { a: "Rowan Thorne and Kit", b: "Kit" });
  assert.equal(two.length, 2);
  assert.match(two[0], /writes the name "Rowan Thorne"/);
  assert.match(two[1], /^payload: b writes the name "Kit"/);
  assert.deepEqual(checkTokens(labels, { a: "Rowans and Kitty sample kits" }), []);
  assert.deepEqual(checkTokens(labels, { _note: "Rowan", $schema: "Kit", ok: "{{rowan-thorne}}" }), []);
});

test("a layout names its pictures by group: a picture under a spotIllustration key is a spot, with its master and copies", () => {
  const dir = fixture();
  try {
    const L = loadLayout(path.join(dir, "layout.json"));
    const byGroup = layoutArtOf(SCENES["the-walk"], L.art);
    assert.deepEqual([...byGroup.get("panel")], ["the-walk.png"]);
    assert.deepEqual([...byGroup.get("spot")], ["walk-spot.png"]);
    assert.deepEqual(layoutAssetPaths(byGroup, L.art), ["art/spot/walk-spot.png", "web/spot/walk-spot.png", "art/panels/the-walk.png", "web/panels/the-walk.jpg"]);
  } finally { cleanup(dir); }
});

test("a layout with an unknown key, or no default picture group, is a usage error that names the key", () => {
  const dir = fixture();
  try {
    put(dir, "bad.json", { ...LAYOUT, scene: "typo" });
    assert.throws(() => loadLayout(path.join(dir, "bad.json")), (e) => e instanceof Refusal && e.exitCode === 2 && /unknown key\(s\) scene/.test(e.message));
    put(dir, "bad.json", { ...LAYOUT, art: { ...LAYOUT.art, groups: [LAYOUT.art.groups[0]] } });
    assert.throws(() => loadLayout(path.join(dir, "bad.json")), /exactly one group with no "under_key"/);
  } finally { cleanup(dir); }
});

// ---- verify ----

test("verify passes a sound layout story; a wrist prop with only worn_on is a gap, and --strict fails on it", () => {
  const dir = fixture();
  try {
    const ok = gate(dir, "verify");
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(ok.stdout, /mutate: gap \(the projection is computed from worn_on; --strict fails on it\): wardrobe\.json: .*kit-band/);
    assert.match(ok.stdout, /mutate: verify: pass \(2 scenes, 2 editions, 0 blocked prop\(s\)/);
    const strict = gate(dir, "verify", "--strict");
    assert.equal(strict.status, 1);
    assert.match(strict.stderr, /wardrobe\.json: .*kit-band/);
    assert.match(strict.stderr, /mutate: verify: fail \(2 problem\(s\)\)/, "one worn_on-only prop misses two fields");
  } finally { cleanup(dir); }
});

test("verify fails on each rule the layout story keeps, with the scene and the fix", () => {
  const bad = {
    "the-call": { ...SCENES["the-call"], visualDescription: "A kitchen, then rain on the window.", characters: ["{{rowan-thorne}}", "{{far-away}}", "{{old-lamp}}", "Stranger"], marginAuthor: "{{nobody-here}} (later)" },
    "the-walk": { ...SCENES["the-walk"], layout: "triptych", paragraphs: ["Rowan walked."], props: ["steel watch"] },
    "the--odd": { layout: "poster" },
  };
  const dir = fixture({ scenes: bad });
  try {
    put(dir, "story/editions/b.json", { order: ["the-walk"] });
    put(dir, "story/parked.json", { assets: [{ path: "art/panels/the-walk.png", reason: "old" }] });
    const r = gate(dir, "verify");
    assert.equal(r.status, 1);
    for (const re of [
      /records\.json: "the--odd" is not a slug/,
      /records\.json: the--odd: layout "poster" is not one of portrait, triptych/,
      /records\.json: the-walk: triptych needs "strips": 3 item\(s\)/,
      /editions\/b\.json: scenes neither placed nor retired: the-call, the--odd/,
      /records\.json: the-walk: paragraphs\[0\] writes the name "Rowan"\. Fix: write the token \{\{rowan-thorne\}\}/,
      /records\.json: the-call: characters\[1\] names \{\{far-away\}\}, which belongs to other, not s/,
      /records\.json: the-call: characters\[2\] names \{\{old-lamp\}\}, a prop, not a person/,
      /records\.json: the-call: characters\[3\] "Stranger" is neither a token nor a registry label/,
      /records\.json: the-call: marginAuthor names \{\{nobody-here\}\}, which is not in the registry/,
      /records\.json: the-walk: props\[0\]: "steel watch" is the name of a prop\. Fix: write its item_id rowan-watch/,
      /parked\.json: art\/panels\/the-walk\.png is parked, but a placed scene loads it/,
      /records\.json: the-call: environment_polarity=indoor but visualDescription contains outdoor signal/,
    ]) assert.match(r.stderr, re);
  } finally { cleanup(dir); }
});

// ---- the commands ----

test("set-prop records the wearer, the wrist and the computed screen side, logs the layout's scope, and prints the next step", () => {
  const dir = fixture();
  try {
    const r = gate(dir, "set-prop", "--slug", "the-call", "--character", "rowan-thorne", "--prop", "rowan-watch", "--intrinsic-wrist", "left", "--camera-facing", "facing", ...AUTHOR);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(read(dir, "story/records.json").scenes["the-call"].prop_blocking["rowan-watch"], { character: "rowan-thorne", intrinsic_wrist: "left", camera_facing: "facing", screen_side: "SCREEN_RIGHT" });
    assert.deepEqual(read(dir, "story/records.json").scenes["the-call"].props, ["rowan-watch"]);
    assert.match(r.stdout, /mutate: next: rebuild the pages/);
    const [entry] = logOf(dir);
    assert.equal(entry.scope, "test-repo");
    assert.match(entry.timestamp, /\+00:00$/, "the layout's time zone stamps the entry");
    assert.equal(JSON.parse(entry.details).layout, "layout.json");
    const back = gate(dir, "verify");
    assert.equal(back.status, 0, back.stderr);
    assert.match(back.stdout, /1 blocked prop\(s\)/);
  } finally { cleanup(dir); }
});

test("set-prop refuses a prop the character does not wear, and a wrist the wardrobe does not say", () => {
  const dir = fixture();
  try {
    refused(dir, ["set-prop", "--slug", "the-call", "--character", "kit-vale", "--prop", "rowan-watch", "--intrinsic-wrist", "left", "--camera-facing", "facing", ...AUTHOR], /rowan-watch is worn by rowan-thorne in the wardrobe, not kit-vale\. Fix: --character rowan-thorne/);
    refused(dir, ["set-prop", "--slug", "the-call", "--character", "rowan-thorne", "--prop", "rowan-watch", "--intrinsic-wrist", "right", "--camera-facing", "back", ...AUTHOR], /worn on the left wrist in wardrobe\.json \(rowan-thorne\)/);
    refused(dir, ["set-prop", "--slug", "the-call", "--character", "rowan-thorne", "--prop", "rowan-watch", "--intrinsic-wrist", "left", "--camera-facing", "profile", ...AUTHOR], /--camera-facing profile needs --toward/, 2);
  } finally { cleanup(dir); }
});

test("add-scene places the record after --after in every edition; a picture whose master is missing is refused", () => {
  const dir = fixture();
  try {
    const payload = put(dir, "new.json", { layout: "portrait", characters: ["{{kit-vale}}"], visualDescription: "A booth.", image: "the-new.png" });
    const r = gate(dir, "add-scene", "--slug", "the-new", "--payload", payload, "--after", "the-call", "--reason", "a new beat", ...AUTHOR);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(read(dir, "story/editions/a.json").order, ["the-call", "the-new", "the-walk"]);
    assert.deepEqual(read(dir, "story/editions/b.json").order, ["the-walk", "the-call", "the-new"]);
    const missing = put(dir, "missing.json", { layout: "portrait", characters: ["{{kit-vale}}"], image: "nowhere.png" });
    fs.rmSync(path.join(dir, "logs"), { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
    refused(dir, ["add-scene", "--slug", "the-gone", "--payload", missing, "--reason", "r", ...AUTHOR], /panel "nowhere\.png" is not at art\/panels\/nowhere\.png\. Fix: put the master there first/);
  } finally { cleanup(dir); }
});

test("update-scene refuses a loss without authorization, fills a null field freely, and parks a picture no scene loads", () => {
  const dir = fixture();
  try {
    const lossy = put(dir, "lossy.json", { image: "the-new.png" });
    refused(dir, ["update-scene", "--slug", "the-walk", "--patch", lossy, "--reason", "swap", ...AUTHOR], /image would be overwritten: "the-walk\.png" -> "the-new\.png"[\s\S]*Fix: make the change additive/);
    const fill = put(dir, "fill.json", { dialogue: [{ speaker: "{{kit-vale}}", line: "Late again." }] });
    assert.equal(gate(dir, "update-scene", "--slug", "the-walk", "--patch", fill, "--reason", "a line", ...AUTHOR).status, 0);
    const r = gate(dir, "update-scene", "--slug", "the-walk", "--patch", lossy, "--reason", "swap", "--owner-auth", "swap the walk picture", ...AUTHOR);
    assert.equal(r.status, 0, r.stderr);
    const parked = read(dir, "story/parked.json").assets.map((a) => a.path);
    assert.deepEqual(parked, ["art/panels/the-walk.png", "web/panels/the-walk.jpg"].filter((p) => fs.existsSync(path.join(dir, p))));
    assert.match(r.stdout, /mutate: replaced \(authorized\): image would be overwritten/);
  } finally { cleanup(dir); }
});

test("retire-scene needs a market test from the layout's file or the owner's words, and keeps the record", () => {
  const dir = fixture();
  try {
    refused(dir, ["retire-scene", "--slug", "the-walk", "--reason", "cut", ...AUTHOR], /Fix: add --market-test <id> \(a test in market-tests\.json that lists the-walk\)/);
    put(dir, "story/market-tests.json", { tests: [{ id: "t1", decision: "cut the walk", authorized_by: "human:owner", authorizes: ["the-walk"] }] });
    const r = gate(dir, "retire-scene", "--slug", "the-walk", "--market-test", "t1", "--reason", "cut", ...AUTHOR);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(read(dir, "story/editions/a.json"), { order: ["the-call"], retired: ["the-walk"] });
    assert.ok(read(dir, "story/records.json").scenes["the-walk"], "a retired scene keeps its record");
    assert.ok(read(dir, "story/parked.json").assets.some((a) => a.path === "art/panels/the-walk.png"));
  } finally { cleanup(dir); }
});

test("--root points a layout at another copy of the repo", () => {
  const dir = fixture();
  const copy = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ntssot-layout-copy-")));
  try {
    fs.cpSync(dir, copy, { recursive: true });
    fs.writeFileSync(path.join(copy, "story", "editions", "b.json"), JSON.stringify({ order: ["the-call"] }));
    assert.equal(gate(dir, "verify").status, 0);
    const r = gate(dir, "verify", "--root", copy);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /editions\/b\.json: scenes neither placed nor retired: the-walk/);
    const story = loadLayoutStory(loadLayout(path.join(dir, "layout.json"), copy));
    assert.equal(story.root, copy);
    assert.equal(layoutVerify(story).problems.length, 1);
  } finally { cleanup(dir); cleanup(copy); }
});
