// What this is: tests for scripts/sync-continuity-ssot.mjs, the pinned-manifest sync between the bible and a product repo.
// Why it exists: the sync is the only thing that keeps copied framework files equal to the bible, so its failures must be proven.
// How to use it: node --test test/sync-continuity-ssot.test.mjs (also part of npm run verify).
// Next step: when the sync gains a rule, add a case here that shows it failing first.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { PROP_SIDE_QUESTION } from "../scripts/check-pixel-readings.mjs";

const SCRIPT = path.resolve("scripts/sync-continuity-ssot.mjs");
// Git hooks export GIT_DIR, GIT_INDEX_FILE and friends. A throwaway repo must never inherit them, or its
// init and config land in the real repository (seen 2026-10-30: core.bare=true on this repo).
const CLEAN_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
// Every git call is pinned to its throwaway folder (GIT_DIR, GIT_WORK_TREE) and may not look above the temp folder
// (GIT_CEILING_DIRECTORIES), so it has no way to reach a real repository. Identity is passed per call, not written.
const TMP = fs.realpathSync(os.tmpdir());
// maintenance.auto=false: a commit would otherwise start a background "git maintenance" that adds load to the test run.
const git = (dir, ...args) => execFileSync("git", ["-c", "maintenance.auto=false", "-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", ...args], {
  encoding: "utf8",
  cwd: dir,
  env: { ...CLEAN_ENV, GIT_DIR: path.join(dir, ".git"), GIT_WORK_TREE: dir, GIT_CEILING_DIRECTORIES: TMP },
}).trim();
const mkTemp = (prefix) => fs.realpathSync(fs.mkdtempSync(path.join(TMP, prefix)));

// The real repository's shared config, fingerprinted before any case runs and checked after the last one.
function realConfig() {
  try {
    const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    return path.join(common, "config");
  } catch {
    return null;
  }
}
const REAL_CONFIG = realConfig();
const REAL_BEFORE = REAL_CONFIG && fs.existsSync(REAL_CONFIG) ? fs.readFileSync(REAL_CONFIG, "utf8") : null;

/** A throwaway bible repo with one schema and one check, committed; returns its folder and commit. */
function makeBible() {
  const dir = mkTemp("sync-bible-");
  git(dir, "init", "-q");
  fs.mkdirSync(path.join(dir, "scripts"));
  fs.writeFileSync(path.join(dir, "scripts/thing.v1.schema.json"), '{"version":1}\n');
  fs.writeFileSync(path.join(dir, "scripts/check-thing.mjs"), "console.log('ok')\n");
  git(dir, "add", "scripts/thing.v1.schema.json", "scripts/check-thing.mjs");
  git(dir, "commit", "-q", "--no-verify", "-m", "init");
  git(dir, "branch", "-f", "track");
  return { dir, commit: git(dir, "rev-parse", "HEAD") };
}

/** A throwaway product repo holding only a manifest. */
function makeProduct() {
  const dir = mkTemp("sync-product-");
  const manifest = {
    _about: "test manifest",
    bible: { commit: "", track: "track" },
    files: [
      { source: "scripts/thing.v1.schema.json", target: "schema/thing.v1.schema.json", kind: "schema" },
      { source: "scripts/check-thing.mjs", target: "scripts/check-thing.mjs", kind: "check" },
    ],
  };
  fs.writeFileSync(path.join(dir, "sync.json"), JSON.stringify(manifest, null, 2));
  return dir;
}

/** Run the sync from the product repo's root, with or without a bible on the machine. */
function run(product, args, bible) {
  const env = { ...CLEAN_ENV, CONTINUITY_CONSUMER_ROOT: product };
  delete env.CONTINUITY_BIBLE_DIR;
  if (bible) env.CONTINUITY_BIBLE_DIR = bible;
  return spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8", env, cwd: product });
}

test("pull copies each file, pins the commit and hashes, and check then passes with and without the bible", () => {
  const bible = makeBible();
  const product = makeProduct();
  const p = run(product, ["--pull", "sync.json"], bible.dir);
  assert.equal(p.status, 0, p.stderr + p.stdout);
  const m = JSON.parse(fs.readFileSync(path.join(product, "sync.json"), "utf8"));
  assert.equal(m.bible.commit, bible.commit);
  for (const f of m.files) assert.match(f.sha256, /^[0-9a-f]{64}$/);
  assert.equal(fs.readFileSync(path.join(product, "schema/thing.v1.schema.json"), "utf8"), '{"version":1}\n');

  const offline = run(product, ["--check", "sync.json"]);
  assert.equal(offline.status, 0, offline.stderr + offline.stdout);
  assert.match(offline.stdout, /pinned hashes only/);
  const online = run(product, ["--check", "sync.json"], bible.dir);
  assert.equal(online.status, 0, online.stderr + online.stdout);
});

test("check fails on a deliberately changed copy, even with no bible on the machine", () => {
  const bible = makeBible();
  const product = makeProduct();
  assert.equal(run(product, ["--pull", "sync.json"], bible.dir).status, 0);
  fs.appendFileSync(path.join(product, "scripts/check-thing.mjs"), "// local edit\n");
  const r = run(product, ["--check", "sync.json"]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /\[CHANGED\] scripts\/check-thing\.mjs/);
});

test("check fails when a copy is missing or a manifest was never pulled", () => {
  const bible = makeBible();
  const product = makeProduct();
  const unpinned = run(product, ["--check", "sync.json"]);
  assert.equal(unpinned.status, 1);
  assert.match(unpinned.stdout, /NOT_PINNED/);
  assert.equal(run(product, ["--pull", "sync.json"], bible.dir).status, 0);
  fs.rmSync(path.join(product, "schema/thing.v1.schema.json"));
  const r = run(product, ["--check", "sync.json"]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /\[MISSING\] schema\/thing\.v1\.schema\.json/);
});

test("with the bible present, a schema that moved upstream fails until the pin moves with a migration", () => {
  const bible = makeBible();
  const product = makeProduct();
  assert.equal(run(product, ["--pull", "sync.json"], bible.dir).status, 0);
  fs.writeFileSync(path.join(bible.dir, "scripts/thing.v1.schema.json"), '{"version":1,"added":true}\n');
  git(bible.dir, "commit", "-q", "--no-verify", "-am", "schema change");
  git(bible.dir, "branch", "-f", "track");

  const moved = run(product, ["--check", "sync.json"], bible.dir);
  assert.equal(moved.status, 1);
  assert.match(moved.stdout, /SCHEMA_MOVED/);

  const noMigration = run(product, ["--pull", "sync.json"], bible.dir);
  assert.equal(noMigration.status, 1);
  assert.match(noMigration.stderr, /--migration/);

  fs.mkdirSync(path.join(product, "migrations"));
  fs.writeFileSync(path.join(product, "migrations/thing-v1-added.md"), "Set added on every record.\n");
  const pulled = run(product, ["--pull", "sync.json", "--migration", "migrations/thing-v1-added.md"], bible.dir);
  assert.equal(pulled.status, 0, pulled.stderr + pulled.stdout);
  const m = JSON.parse(fs.readFileSync(path.join(product, "sync.json"), "utf8"));
  assert.equal(m.files[0].migration, "migrations/thing-v1-added.md");
  assert.equal(run(product, ["--check", "sync.json"], bible.dir).status, 0);
});

test("a pin that does not match the bible at the pinned commit fails", () => {
  const bible = makeBible();
  const product = makeProduct();
  assert.equal(run(product, ["--pull", "sync.json"], bible.dir).status, 0);
  const file = path.join(product, "sync.json");
  const m = JSON.parse(fs.readFileSync(file, "utf8"));
  const fake = "0".repeat(64);
  m.files[1].sha256 = fake;
  fs.writeFileSync(file, JSON.stringify(m, null, 2));
  fs.writeFileSync(path.join(product, "scripts/check-thing.mjs"), "");
  const r = run(product, ["--check", "sync.json"], bible.dir);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /PIN_WRONG/);
});

test("check fails when a product registry shares an id with the bible example registry", () => {
  const bible = makeBible();
  const product = makeProduct();
  assert.equal(run(product, ["--pull", "sync.json"], bible.dir).status, 0);
  fs.writeFileSync(path.join(bible.dir, "character-registry.json"), JSON.stringify({ characters: { "alex-rivera": { name: "Alex" } } }));
  fs.writeFileSync(path.join(product, "character-registry.json"), JSON.stringify({ characters: { "alex-rivera": { name: "Alex" } } }));
  const r = run(product, ["--check", "sync.json"], bible.dir);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /EXAMPLE_ID_CONFLICT/);
});

test("usage errors exit 2 and name the fix", () => {
  const r = spawnSync(process.execPath, [SCRIPT], { encoding: "utf8", env: CLEAN_ENV });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /usage/);
});

// ---- one pinned copy per repo: forks, stale pins and the engine list (COA-421) ----------------------------------------

const lines = (prefix, n) => Array.from({ length: n }, (_, i) => `export const ${prefix}${i} = "a rule the bible keeps, line ${i}";`).join("\n") + "\n";
const CHECK_THING = lines("checkRule", 12);
const NAMES_THING = lines("nameRule", 10);
const TEMPLATE = "examples/continuity-sync.template.json";

/** A throwaway bible with two engine files and an engine list (template) naming both. */
function makeEngineBible() {
  const dir = mkTemp("sync-engine-bible-");
  git(dir, "init", "-q");
  fs.mkdirSync(path.join(dir, "scripts"));
  fs.mkdirSync(path.join(dir, "examples"));
  fs.writeFileSync(path.join(dir, "scripts/check-thing.mjs"), CHECK_THING);
  fs.writeFileSync(path.join(dir, "scripts/names-thing.mjs"), NAMES_THING);
  fs.writeFileSync(path.join(dir, TEMPLATE), JSON.stringify({
    bible: { commit: "", track: "track" },
    files: [
      { source: "scripts/check-thing.mjs", target: "scripts/check-thing.mjs", kind: "check" },
      { source: "scripts/names-thing.mjs", target: "scripts/names-thing.mjs", kind: "check" },
    ],
  }, null, 2));
  git(dir, "add", "scripts/check-thing.mjs", "scripts/names-thing.mjs", TEMPLATE);
  git(dir, "commit", "-q", "--no-verify", "-m", "init");
  git(dir, "branch", "-f", "track");
  return { dir, commit: git(dir, "rev-parse", "HEAD") };
}

/** A throwaway product repo whose manifest pins only check-thing. */
function makeEngineProduct(file = "sync.json", files = [{ source: "scripts/check-thing.mjs", target: "scripts/check-thing.mjs", kind: "check" }]) {
  const dir = mkTemp("sync-engine-product-");
  fs.writeFileSync(path.join(dir, file), JSON.stringify({ _about: "test manifest", bible: { commit: "", track: "track" }, files }, null, 2));
  return dir;
}

const write = (dir, rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };

test("a copy of an engine file outside the pinned copies fails as a fork, even with no bible on the machine", () => {
  const bible = makeEngineBible();
  const product = makeEngineProduct();
  assert.equal(run(product, ["--pull", "sync.json"], bible.dir).status, 0);
  write(product, "tools/check-thing.mjs", CHECK_THING.replace("line 3", "line 3, edited here") + "export const onlyHere = \"a local rule the bible never saw\";\n");
  const r = run(product, ["--check", "sync.json"]);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /\[FORK\] tools\/check-thing\.mjs: shares \d+% of its lines/);
  assert.match(r.stdout, /Pull it, do not copy it/);
  assert.match(r.stdout, /use the pinned copy at scripts\/check-thing\.mjs/);
  fs.rmSync(path.join(product, "tools/check-thing.mjs"));
  const clean = run(product, ["--check", "sync.json"]);
  assert.equal(clean.status, 0, clean.stdout + clean.stderr);
});

test("a file that only shares an engine file's name is not a fork, and the check says why", () => {
  const bible = makeEngineBible();
  const product = makeEngineProduct();
  assert.equal(run(product, ["--pull", "sync.json"], bible.dir).status, 0);
  write(product, "tools/check-thing.mjs", Array.from({ length: 12 }, (_, i) => `const storyHelper${i} = "this story's own helper, step ${i}";`).join("\n"));
  const r = run(product, ["--check", "sync.json"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /tools\/check-thing\.mjs has the name of the bible's scripts\/check-thing\.mjs but shares only 0% of its lines: not a fork/);
  assert.match(r.stdout, /fork scan: 1 file\(s\) share a name/);
});

test("with the bible present, its engine list catches a fork of a file the manifest never listed, even untracked in a git checkout", () => {
  const bible = makeEngineBible();
  const product = makeEngineProduct();
  git(product, "init", "-q");
  assert.equal(run(product, ["--pull", "sync.json"], bible.dir).status, 0);
  write(product, "lib/names-thing.mjs", NAMES_THING);
  const offline = run(product, ["--check", "sync.json"]);
  assert.equal(offline.status, 0, offline.stdout + offline.stderr);
  const online = run(product, ["--check", "sync.json"], bible.dir);
  assert.equal(online.status, 1, online.stdout);
  assert.match(online.stdout, /\[FORK\] lib\/names-thing\.mjs: shares 100% of its lines \(10\) with the bible's scripts\/names-thing\.mjs/);
  assert.match(online.stdout, /list scripts\/names-thing\.mjs in your manifest, run --pull/);
});

test("a file another manifest pins is a fork of nothing when every manifest is checked in one run", () => {
  const bible = makeEngineBible();
  const product = makeEngineProduct();
  fs.writeFileSync(path.join(product, "sync-b.json"), JSON.stringify({ bible: { commit: "", track: "track" }, files: [{ source: "scripts/names-thing.mjs", target: "vendor/names-thing.mjs", kind: "check" }] }, null, 2));
  assert.equal(run(product, ["--pull", "sync.json"], bible.dir).status, 0);
  assert.equal(run(product, ["--pull", "sync-b.json"], bible.dir).status, 0);
  const alone = run(product, ["--check", "sync.json"], bible.dir);
  assert.equal(alone.status, 1, alone.stdout);
  assert.match(alone.stdout, /\[FORK\] vendor\/names-thing\.mjs/);
  const both = run(product, ["--check", "sync.json", "sync-b.json"], bible.dir);
  assert.equal(both.status, 0, both.stdout + both.stderr);
  assert.match(both.stdout, /\[INFO\] manifest sync-b\.json/);
});

test("with the bible present, a pinned check the bible changed since the pin fails as stale; a bible commit that touches no pinned file does not", () => {
  const bible = makeEngineBible();
  const product = makeEngineProduct();
  assert.equal(run(product, ["--pull", "sync.json"], bible.dir).status, 0);

  fs.writeFileSync(path.join(bible.dir, "README.md"), "unrelated\n");
  git(bible.dir, "add", "README.md");
  git(bible.dir, "commit", "-q", "--no-verify", "-m", "touch no pinned file");
  git(bible.dir, "branch", "-f", "track");
  const unrelated = run(product, ["--check", "sync.json"], bible.dir);
  assert.equal(unrelated.status, 0, unrelated.stdout + unrelated.stderr);
  assert.match(unrelated.stdout, /the pin is 1 bible commit\(s\) behind track/);

  fs.appendFileSync(path.join(bible.dir, "scripts/check-thing.mjs"), "export const newRule = \"a rule the bible added later\";\n");
  git(bible.dir, "commit", "-q", "--no-verify", "-am", "change a pinned check");
  git(bible.dir, "branch", "-f", "track");
  const stale = run(product, ["--check", "sync.json"], bible.dir);
  assert.equal(stale.status, 1, stale.stdout);
  assert.match(stale.stdout, /\[STALE\] scripts\/check-thing\.mjs changed in the bible at track \(1 bible commit\(s\) touched it since the pin\)\. Fix: run --pull/);
  assert.equal(run(product, ["--check", "sync.json"]).status, 0, "with no bible on the machine, only the copies are checked");

  assert.equal(run(product, ["--pull", "sync.json"], bible.dir).status, 0);
  const fresh = run(product, ["--check", "sync.json"], bible.dir);
  assert.equal(fresh.status, 0, fresh.stdout + fresh.stderr);
});

test("with the bible present, a pin ahead of the track ref is not stale; a track commit that changes a pinned file after the pin still is (COA-424)", () => {
  const bible = makeBible();
  const product = makeProduct();
  // The bible moves past its track ref (work not merged yet), and the product pins that newer commit.
  fs.writeFileSync(path.join(bible.dir, "scripts/thing.v1.schema.json"), '{"version":1,"added":true}\n');
  fs.writeFileSync(path.join(bible.dir, "scripts/check-thing.mjs"), "console.log('newer than track')\n");
  git(bible.dir, "commit", "-q", "--no-verify", "-am", "newer than track");
  assert.equal(run(product, ["--pull", "sync.json", "--ref", "HEAD"], bible.dir).status, 0);
  const ahead = run(product, ["--check", "sync.json"], bible.dir);
  assert.equal(ahead.status, 0, ahead.stdout + ahead.stderr);
  assert.doesNotMatch(ahead.stdout, /STALE|SCHEMA_MOVED/);
  assert.match(ahead.stdout, /\[INFO\] scripts\/check-thing\.mjs: the pin is newer than track\. No commit on track changed it after the pin, so it is not stale\./);

  // The track then changes a pinned check on its own line of work: the pin is behind on that file, so it fails.
  git(bible.dir, "checkout", "-q", "track");
  fs.writeFileSync(path.join(bible.dir, "scripts/check-thing.mjs"), "console.log('the track changed it')\n");
  git(bible.dir, "commit", "-q", "--no-verify", "-am", "track changes a pinned check");
  const stale = run(product, ["--check", "sync.json"], bible.dir);
  assert.equal(stale.status, 1, stale.stdout);
  assert.match(stale.stdout, /\[STALE\] scripts\/check-thing\.mjs changed in the bible at track \(1 bible commit\(s\) touched it since the pin\)/);
  assert.doesNotMatch(stale.stdout, /SCHEMA_MOVED/, "the track never changed the schema after the pin");
});

test("--pull takes one manifest at a time", () => {
  const r = spawnSync(process.execPath, [SCRIPT, "--pull", "a.json", "b.json"], { encoding: "utf8", env: CLEAN_ENV });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /--pull takes one manifest at a time/);
});

/** Files a script imports, or reads from its own folder, by a plain literal name. */
function siblingsOf(text) {
  const out = new Set();
  for (const re of [/\bfrom\s+["']\.\/([^"'/]+)["']/g, /\bimport\(\s*["']\.\/([^"'/]+)["']\s*\)/g, /path\.join\(\s*(?:HERE|__dirname)\s*,\s*["']([^"'/]+)["']\s*\)/g]) {
    for (const m of text.matchAll(re)) if (m[1] !== "." && m[1] !== "..") out.add(m[1]);
  }
  return out;
}

test("the engine list names files that exist, and every file a listed script imports or reads beside itself is listed too", () => {
  const t = JSON.parse(fs.readFileSync(TEMPLATE, "utf8"));
  assert.equal(t.bible.commit, "", "the template ships unpinned; --pull pins it in the story repo");
  const sources = new Set(t.files.map((f) => f.source));
  const targets = t.files.map((f) => f.target);
  assert.equal(new Set(targets).size, targets.length, "two entries share a target");
  const PREFIX = "scripts/continuity-bible/";
  for (const f of t.files) {
    assert.ok(fs.existsSync(f.source), `${f.source} is listed but not in the bible`);
    assert.ok(["check", "schema", "doc"].includes(f.kind), `${f.source}: kind ${f.kind}`);
    assert.ok(f.target.startsWith(PREFIX), `${f.target}: every engine file lands under ${PREFIX}`);
    assert.ok(!f.target.includes("/../"), `${f.target}: a target may not climb out of its folder`);
  }
  const config = JSON.parse(fs.readFileSync("scripts/sync-continuity-ssot.config.json", "utf8"));
  assert.equal(config.engine_template, TEMPLATE);
  assert.ok(sources.has("scripts/sync-continuity-ssot.config.json"), "the sync check's settings travel with it");
  const missing = [];
  const targetSet = new Set(targets);
  for (const f of t.files.filter((x) => x.source.endsWith(".mjs"))) {
    for (const name of siblingsOf(fs.readFileSync(f.source, "utf8"))) {
      // The copy is what runs in the story repo, so a sibling import must resolve beside the copy's target.
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(f.target), name));
      if (!targetSet.has(resolved)) missing.push(`${f.source} copies to ${f.target} and needs ${resolved}`);
    }
  }
  assert.deepEqual(missing, [], "add each missing file to the engine list");
});

test("following the adoption guide in an empty folder gives a repo whose sync check passes and whose story checks run", () => {
  const t = JSON.parse(fs.readFileSync(TEMPLATE, "utf8"));
  const bible = mkTemp("sync-adopt-bible-");
  git(bible, "init", "-q");
  for (const rel of [...t.files.map((f) => f.source), TEMPLATE]) write(bible, rel, fs.readFileSync(rel));
  git(bible, "add", "-A");
  git(bible, "commit", "-q", "--no-verify", "-m", "engine");
  git(bible, "update-ref", "refs/remotes/origin/main", "HEAD");

  // Step 1 of the guide: copy the sync script and the engine list, then pull.
  const repo = mkTemp("sync-adopt-story-");
  const sync = t.files.find((f) => f.source === "scripts/sync-continuity-ssot.mjs").target;
  write(repo, sync, fs.readFileSync(path.join(bible, "scripts/sync-continuity-ssot.mjs")));
  write(repo, "scripts/continuity-sync.json", fs.readFileSync(path.join(bible, TEMPLATE)));
  const env = { ...CLEAN_ENV };
  delete env.CONTINUITY_BIBLE_DIR;
  delete env.CONTINUITY_CONSUMER_ROOT;
  const node = (args, extra = {}) => spawnSync(process.execPath, args, { encoding: "utf8", cwd: repo, env: { ...env, ...extra } });
  const pulled = node([sync, "--pull", "scripts/continuity-sync.json"], { CONTINUITY_BIBLE_DIR: bible });
  assert.equal(pulled.status, 0, pulled.stderr + pulled.stdout);
  const m = JSON.parse(fs.readFileSync(path.join(repo, "scripts/continuity-sync.json"), "utf8"));
  assert.equal(m.bible.commit, git(bible, "rev-parse", "HEAD"));
  for (const f of m.files) assert.ok(fs.existsSync(path.join(repo, f.target)), `${f.target} arrived`);

  const offline = node([sync, "--check", "scripts/continuity-sync.json"]);
  assert.equal(offline.status, 0, offline.stderr + offline.stdout);
  const online = node([sync, "--check", "scripts/continuity-sync.json"], { CONTINUITY_BIBLE_DIR: bible });
  assert.equal(online.status, 0, online.stderr + online.stdout);

  // The story's own data, then the story checks from the pulled engine.
  const folder = path.posix.dirname(sync);
  fs.cpSync("examples/story", path.join(repo, "story"), { recursive: true });
  fs.copyFileSync("character-registry.json", path.join(repo, "character-registry.json"));
  write(repo, "continuity/wardrobe-and-props.json", fs.readFileSync("examples/continuity/wardrobe-and-props.json"));
  const story = node([`${folder}/story.mjs`, "check", "story"]);
  assert.equal(story.status, 0, story.stderr + story.stdout);
  const props = node([`${folder}/check-prop-continuity.mjs`, "continuity/wardrobe-and-props.json"]);
  assert.equal(props.status, 0, props.stderr + props.stdout);
});

test("after the adoption guide's step 1, the guide's own gate and the picture check run from the pulled copy and catch a wrong wrist (COA-428)", () => {
  const t = JSON.parse(fs.readFileSync(TEMPLATE, "utf8"));
  const bible = mkTemp("sync-adopt-gate-bible-");
  git(bible, "init", "-q");
  for (const rel of [...t.files.map((f) => f.source), TEMPLATE]) write(bible, rel, fs.readFileSync(rel));
  git(bible, "add", "-A");
  git(bible, "commit", "-q", "--no-verify", "-m", "engine");
  git(bible, "update-ref", "refs/remotes/origin/main", "HEAD");

  // A real story repo is a git checkout: step 1 in an empty one, then commit the copies, the manifest and the story data.
  const repo = mkTemp("sync-adopt-gate-story-");
  git(repo, "init", "-q");
  const sync = t.files.find((f) => f.source === "scripts/sync-continuity-ssot.mjs").target;
  const folder = path.posix.dirname(sync);
  write(repo, sync, fs.readFileSync(path.join(bible, "scripts/sync-continuity-ssot.mjs")));
  write(repo, "scripts/continuity-sync.json", fs.readFileSync(path.join(bible, TEMPLATE)));
  const env = { ...CLEAN_ENV };
  for (const k of ["CONTINUITY_BIBLE_DIR", "CONTINUITY_CONSUMER_ROOT", "CHARACTER_REGISTRY"]) delete env[k];
  const node = (args, extra = {}) => spawnSync(process.execPath, args, { encoding: "utf8", cwd: repo, env: { ...env, ...extra } });
  const pulled = node([sync, "--pull", "scripts/continuity-sync.json"], { CONTINUITY_BIBLE_DIR: bible });
  assert.equal(pulled.status, 0, pulled.stderr + pulled.stdout);
  fs.cpSync("examples", path.join(repo, "examples"), { recursive: true });
  fs.copyFileSync("character-registry.json", path.join(repo, "character-registry.json"));
  git(repo, "add", "scripts", "examples", "character-registry.json");
  git(repo, "commit", "-q", "--no-verify", "-m", "adopt the engine");
  const online = node([sync, "--check", "scripts/continuity-sync.json"], { CONTINUITY_BIBLE_DIR: bible });
  assert.equal(online.status, 0, online.stderr + online.stdout);

  // Step 10 of the guide: the names gate, run from the pulled copy.
  const gate = node([`${folder}/check.mjs`]);
  assert.equal(gate.status, 0, gate.stderr + gate.stdout);
  assert.match(gate.stdout, /character registry: pass/);

  // The picture check from Engine 1, run from the pulled copy on the story's own prop record.
  const record = "examples/continuity/wardrobe-and-props.json";
  const [characterId, entry] = Object.entries(JSON.parse(fs.readFileSync(path.join(repo, record), "utf8")).characters)
    .find(([, c]) => (c.props || []).some((p) => p.intrinsic_laterality === "ANATOMICAL_LEFT_WRIST"));
  const propId = entry.props.find((p) => p.intrinsic_laterality === "ANATOMICAL_LEFT_WRIST").item_id;
  const picture = path.join(repo, "panel-1.png");
  fs.writeFileSync(picture, "panel bytes");
  write(repo, "panels.json", JSON.stringify([{ slug: "spread-1", file: picture, character_id: characterId, prop_id: propId }]));
  const hash = createHash("sha256").update(fs.readFileSync(picture)).digest("hex");
  const readAs = (screenSide) => JSON.stringify(["reader-a", "reader-b"].map((model) => ({
    question_id: PROP_SIDE_QUESTION.id, question_version: PROP_SIDE_QUESTION.version, image_sha256: hash, model_id: model,
    answer: { presence: "worn", frame: "screen", facing: "facing_camera", screen_side: screenSide },
  })));
  const pixels = () => node([`${folder}/check-pixel-readings.mjs`, "--registry", record, "--panels", "panels.json", "--readings", "readings.json"]);
  write(repo, "readings.json", readAs("SCREEN_RIGHT")); // a camera-facing figure's left wrist is on the right of the frame
  const right = pixels();
  assert.equal(right.status, 0, right.stderr + right.stdout);
  assert.match(right.stdout, /pixel check: pass \(1 panels, 1 pass/);
  write(repo, "readings.json", readAs("SCREEN_LEFT")); // the same figure's right wrist
  const wrong = pixels();
  assert.equal(wrong.status, 1, wrong.stderr + wrong.stdout);
  assert.match(wrong.stdout + wrong.stderr, /read the RIGHT wrist; the registry says LEFT/);
});

test("no case changed the real repository's shared git config", { skip: REAL_BEFORE === null && "not run inside a git checkout" }, () => {
  assert.equal(fs.readFileSync(REAL_CONFIG, "utf8"), REAL_BEFORE);
});
