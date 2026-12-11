#!/usr/bin/env node
// What this is: the sync check. It keeps a product repo's copies of bible files the same as one pinned bible version.
// Why it exists: the bible sets the rules and a product repo copies some of its files. A copy can drift with no one
//   seeing it, unless a check looks at it on every change.
// How to use it: run one of these two commands from the product repo's root folder.
//   node scripts/sync-continuity-ssot.mjs --check <manifest.json> [<more manifests>]
//       Checks each copy against its pinned hash. It needs no bible, so it runs in CI.
//       It fails on a fork: a file outside the pinned copies that has an engine file's name and most of its lines.
//       When CONTINUITY_BIBLE_DIR names a bible checkout, it also checks the pins against the bible, fails on a
//       stale pin (a pinned file the bible changed since), and learns the whole engine from the bible's template.
//       Pass every manifest the repo has in one run, so a file another manifest pins is not called a fork.
//   CONTINUITY_BIBLE_DIR=<bible checkout> node scripts/sync-continuity-ssot.mjs --pull <manifest.json> [--ref <commit>] [--migration <file>]
//       Copies each listed file from the bible at one commit, then writes that commit and each hash into the
//       manifest. The default commit is the manifest's track ref. A changed schema needs a migration file.
// Next step: list a new framework file in the manifest's "files", then run --pull. Guide: docs/2-how-to/HOW-TO-SYNC-A-PRODUCT-REPO.md.
//
// The manifest (JSON):
//   bible.commit   the pinned bible commit (written by --pull)
//   bible.track    the bible ref to compare against, such as origin/main (optional)
//   files[]        { source: path in the bible, target: path in the product repo, kind: "schema" | "check" | "doc",
//                    sha256: hash of the pinned file (written by --pull), migration: product-repo file (schemas only) }
// Paths come from the manifest, the command line or the environment, never from this file.
// Limits and the template's path come from sync-continuity-ssot.config.json beside this file. It is pinned with it.
// Env: CONTINUITY_BIBLE_DIR (a bible checkout), CONTINUITY_CONSUMER_ROOT (product repo root; default: current folder).
//
// Also called: vendoring with a lockfile, fork detection, copy detection, dependency freshness check.

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
// Git hooks export GIT_DIR and friends; drop them so every git call reads the bible checkout it names.
const GIT_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));

/** Read a file from a git checkout at one commit, as bytes. Returns null when the commit or file is not there. */
function gitShow(dir, ref, file) {
  try {
    return execFileSync("git", ["-C", dir, "show", `${ref}:${file}`], { maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"], env: GIT_ENV });
  } catch {
    return null;
  }
}

/** Turn a ref (branch, tag, short hash) into a full commit hash. Returns null when it does not resolve. */
function resolveCommit(dir, ref) {
  try {
    return execFileSync("git", ["-C", dir, "rev-parse", "--verify", "--quiet", `${ref}^{commit}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], env: GIT_ENV }).trim() || null;
  } catch {
    return null;
  }
}

/** How many commits on `to` that `from` lacks touched `file` (the whole repo when no file). Returns null on a git error. */
function countCommits(dir, from, to, file) {
  try {
    const args = ["-C", dir, "rev-list", "--count", `${from}..${to}`, ...(file ? ["--", file] : [])];
    return Number(execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], env: GIT_ENV }).trim());
  } catch {
    return null;
  }
}

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CONFIG_NAME = "sync-continuity-ssot.config.json";

/** Load the check's settings from beside this script. Throws a plain message naming the fix. */
export function loadConfig(file = path.join(HERE, CONFIG_NAME)) {
  if (!fs.existsSync(file)) {
    throw new Error(`no settings file at ${file}. The check reads its limits from it. Fix: add { "source": "scripts/${CONFIG_NAME}", "target": "<the folder of this script>/${CONFIG_NAME}", "kind": "check" } to your manifest, then run --pull.`);
  }
  const c = JSON.parse(fs.readFileSync(file, "utf8"));
  const f = c.fork || {};
  for (const k of ["kinds", "skip_dirs"]) if (!Array.isArray(f[k])) throw new Error(`${file}: fork.${k} must be a list. Fix: pull the file again from the bible.`);
  for (const k of ["min_shared_ratio", "min_shared_lines", "min_line_chars"]) if (typeof f[k] !== "number") throw new Error(`${file}: fork.${k} must be a number. Fix: pull the file again from the bible.`);
  if (typeof c.engine_template !== "string" || !c.engine_template) throw new Error(`${file}: engine_template must name a file in the bible. Fix: pull the file again from the bible.`);
  return c;
}

const toPosix = (p) => p.split(path.sep).join("/");
const skipped = (rel, skipDirs) => rel.split("/").slice(0, -1).some((part) => skipDirs.includes(part));

/** Every file in the product repo, as repo-relative paths. Uses git (tracked plus untracked, not ignored) when the root is a checkout. */
function listFiles(root, skipDirs) {
  let files = null;
  if (fs.existsSync(path.join(root, ".git"))) {
    try {
      const out = execFileSync("git", ["-C", root, "ls-files", "-z", "--cached", "--others", "--exclude-standard"], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"], env: GIT_ENV });
      files = [...new Set(out.split("\0").filter(Boolean))].filter((f) => fs.existsSync(path.join(root, f)));
    } catch {
      files = null;
    }
  }
  if (!files) {
    files = [];
    const walk = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (e.isDirectory()) { if (!skipDirs.includes(e.name)) walk(path.join(dir, e.name)); }
        else if (e.isFile()) files.push(toPosix(path.relative(root, path.join(dir, e.name))));
      }
    };
    walk(root);
  }
  return files.filter((f) => !skipped(f, skipDirs));
}

/** The distinct lines of a text that carry meaning: trimmed, long enough, with at least one letter. */
function lineSet(buf, minChars) {
  return new Set(String(buf).split("\n").map((l) => l.trim()).filter((l) => l.length >= minChars && /[A-Za-z]/.test(l)));
}

/** How much two texts share: the shared lines, and that count over the smaller text's lines. */
export function overlap(a, b, minChars) {
  const A = lineSet(a, minChars);
  const B = lineSet(b, minChars);
  let shared = 0;
  for (const l of A) if (B.has(l)) shared += 1;
  const base = Math.min(A.size, B.size);
  return { shared, ratio: base ? shared / base : 0 };
}

/**
 * Find forks: files outside every pinned copy that carry an engine file's name and share most of its lines.
 * engine is a list of { name, source, where, buf } (where = where the engine file was read from).
 * Returns { forks, near, scanned }: forks fail; near are same-name files below the limit, printed so the call is visible.
 */
export function findForks({ root, engine, pinned, config }) {
  const f = config.fork;
  const byName = new Map();
  for (const e of engine) {
    if (!byName.has(e.name)) byName.set(e.name, []);
    if (!byName.get(e.name).some((x) => x.source === e.source)) byName.get(e.name).push(e);
  }
  const forks = [];
  const near = [];
  let scanned = 0;
  for (const rel of listFiles(root, f.skip_dirs)) {
    const refs = byName.get(path.posix.basename(rel));
    if (!refs || pinned.has(rel)) continue;
    scanned += 1;
    const buf = fs.readFileSync(path.join(root, rel));
    let best = null;
    for (const r of refs) {
      const o = overlap(buf, r.buf, f.min_line_chars);
      if (!best || o.ratio > best.ratio) best = { ...o, ref: r };
    }
    const row = { file: rel, ...best };
    if (best.ratio >= f.min_shared_ratio && best.shared >= f.min_shared_lines) forks.push(row);
    else near.push(row);
  }
  return { forks, near, scanned };
}

const pct = (x) => `${Math.round(x * 100)}%`;

/** Load and shape-check a manifest. Throws a plain message naming the fix. */
export function loadManifest(file) {
  if (!fs.existsSync(file)) throw new Error(`no manifest at ${file}. Fix: pass the manifest path, such as --check scripts/continuity-sync.json.`);
  const m = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!m.bible || typeof m.bible !== "object") throw new Error(`${file} has no "bible" block. Fix: add { "bible": { "commit": "", "track": "origin/main" } }.`);
  if (!Array.isArray(m.files) || m.files.length === 0) throw new Error(`${file} lists no "files". Fix: add one entry per bible file you copy.`);
  for (const f of m.files) {
    if (!f.source || !f.target) throw new Error(`${file}: every file needs "source" and "target". Fix the entry ${JSON.stringify(f)}.`);
  }
  return m;
}

/** Find the bible checkout from the environment. Returns null when none is set. Throws when the setting is wrong. */
export function bibleDir(env = process.env) {
  const dir = env.CONTINUITY_BIBLE_DIR;
  if (!dir) return null;
  if (!fs.existsSync(path.join(dir, ".git"))) throw new Error(`CONTINUITY_BIBLE_DIR (${dir}) is not a git checkout of the bible. Fix: point it at one, or unset it to check pinned hashes only.`);
  return dir;
}

/**
 * Check every copy against its pinned hash, and, when a bible checkout is given, the pins against the bible.
 * Returns { ok, lines }. Each line is "[STATUS] target: what it means".
 */
export function check({ manifestPath, root, bible }) {
  const m = loadManifest(manifestPath);
  const lines = [];
  let ok = true;
  const fail = (s) => { ok = false; lines.push(s); };

  if (!m.bible.commit) fail(`[NOT_PINNED] the manifest has no bible.commit. Fix: run --pull once.`);
  for (const f of m.files) {
    const dst = path.join(root, f.target);
    if (!f.sha256) { fail(`[NOT_PINNED] ${f.target}: no sha256 in the manifest. Fix: run --pull.`); continue; }
    if (!fs.existsSync(dst)) { fail(`[MISSING] ${f.target}: the copy is gone. Fix: run --pull, or remove the entry.`); continue; }
    const got = sha256(fs.readFileSync(dst));
    if (got !== f.sha256) fail(`[CHANGED] ${f.target}: the copy differs from the pinned bible version. Fix: make the change in the bible first, then run --pull.`);
    else lines.push(`[OK] ${f.target}`);
    if (f.kind === "schema" && f.migration && !fs.existsSync(path.join(root, f.migration))) {
      fail(`[NO_MIGRATION] ${f.target}: its migration ${f.migration} is missing. Fix: restore it.`);
    }
  }

  if (!bible) {
    lines.push(`[INFO] no bible on this machine (CONTINUITY_BIBLE_DIR unset): checked copies against pinned hashes only.`);
    return { ok, lines };
  }
  const bibleRegistryPath = path.join(bible, "character-registry.json");
  const consumerRegistryPath = path.join(root, "character-registry.json");
  if (fs.existsSync(bibleRegistryPath) && fs.existsSync(consumerRegistryPath)) {
    try {
      // Cross-repo reader: this compares two registries, so one spine cannot serve it. It never feeds a gate verdict.
      const bibleReg = JSON.parse(fs.readFileSync(bibleRegistryPath, "utf8"));
      const consumerReg = JSON.parse(fs.readFileSync(consumerRegistryPath, "utf8"));
      const bibleIds = new Set(Object.keys(bibleReg.characters || {}));
      const conflicts = Object.keys(consumerReg.characters || {}).filter((id) => bibleIds.has(id));
      if (conflicts.length > 0) {
        fail(`[EXAMPLE_ID_CONFLICT] product registry shares id(s) with bible example registry: ${conflicts.join(", ")}. Fix: give the product or example characters unique ids.`);
      }
    } catch {
      // ignore parse errors
    }
  }
  if (m.bible.commit && !resolveCommit(bible, m.bible.commit)) {
    fail(`[UNKNOWN_COMMIT] bible commit ${m.bible.commit} is not in ${bible}. Fix: git fetch in the bible, or pin a commit that exists.`);
    return { ok, lines };
  }
  const track = m.bible.track ? resolveCommit(bible, m.bible.track) : null;
  if (m.bible.track && !track) lines.push(`[INFO] bible ref ${m.bible.track} not found here: skipped the stale-pin check.`);
  if (track && m.bible.commit && track !== m.bible.commit) {
    const behind = countCommits(bible, m.bible.commit, track);
    if (behind) lines.push(`[INFO] the pin is ${behind} bible commit(s) behind ${m.bible.track}. Only a pinned file that changed fails.`);
  }
  for (const f of m.files) {
    if (!f.sha256 || !m.bible.commit) continue;
    const pinned = gitShow(bible, m.bible.commit, f.source);
    if (!pinned) { fail(`[PIN_MISSING] ${f.source} is not in bible commit ${m.bible.commit}. Fix: pin a commit that has it.`); continue; }
    if (sha256(pinned) !== f.sha256) { fail(`[PIN_WRONG] ${f.source}: its hash at the pinned commit is not the manifest's. Fix: run --pull.`); continue; }
    if (!track || track === m.bible.commit) continue;
    const latest = gitShow(bible, track, f.source);
    if (latest && sha256(latest) === f.sha256) continue;
    const n = countCommits(bible, m.bible.commit, track, f.source);
    // Stale means the track changed the file after the pin. A pin ahead of the track (work not merged yet) is not.
    if (n === 0) { lines.push(`[INFO] ${f.source}: the pin is newer than ${m.bible.track}. No commit on ${m.bible.track} changed it after the pin, so it is not stale.`); continue; }
    const since = n ? ` (${n} bible commit(s) touched it since the pin)` : "";
    if (f.kind === "schema") fail(`[SCHEMA_MOVED] ${f.source} changed in the bible at ${m.bible.track}${since}. Fix: run --pull with --migration <file> in one merge request.`);
    else if (!latest) fail(`[STALE] ${f.source} was removed from the bible at ${m.bible.track}${since}. Fix: remove the entry, or list the file's new home and run --pull.`);
    else fail(`[STALE] ${f.source} changed in the bible at ${m.bible.track}${since}. Fix: run --pull, then commit the copies and the manifest together.`);
  }
  return { ok, lines };
}

/**
 * Check one or more manifests, then look for forks across the whole product repo.
 * Every target any of the manifests pins counts as a pinned copy. Returns { ok, lines }.
 */
export function checkAll({ manifestPaths, root, bible, config = loadConfig() }) {
  const lines = [];
  let ok = true;
  const manifests = [];
  for (const manifestPath of manifestPaths) {
    if (manifestPaths.length > 1) lines.push(`[INFO] manifest ${toPosix(path.relative(root, manifestPath)) || manifestPath}`);
    const r = check({ manifestPath, root, bible });
    ok = ok && r.ok;
    lines.push(...r.lines);
    manifests.push(loadManifest(manifestPath));
  }

  const kinds = config.fork.kinds;
  const pinned = new Set(manifests.flatMap((m) => m.files.map((f) => path.posix.normalize(toPosix(f.target)))));
  const engine = [];
  for (const m of manifests) {
    for (const f of m.files) {
      const dst = path.join(root, f.target);
      if (kinds.includes(f.kind) && fs.existsSync(dst)) engine.push({ name: path.posix.basename(f.source), source: f.source, pinnedAt: f.target, buf: fs.readFileSync(dst) });
    }
  }
  if (bible) {
    const seen = new Set();
    for (const m of manifests) {
      const refName = m.bible.track || m.bible.commit;
      const ref = refName ? resolveCommit(bible, refName) : null;
      if (!ref || seen.has(ref)) continue;
      seen.add(ref);
      const raw = gitShow(bible, ref, config.engine_template);
      if (!raw) { lines.push(`[INFO] the bible at ${refName} has no engine list (${config.engine_template}): looked for forks of the files your manifests list only.`); continue; }
      for (const f of JSON.parse(raw).files || []) {
        if (!kinds.includes(f.kind)) continue;
        const buf = gitShow(bible, ref, f.source);
        if (buf) engine.push({ name: path.posix.basename(f.source), source: f.source, pinnedAt: null, buf });
      }
    }
  }
  if (!engine.length) {
    lines.push(`[INFO] fork scan: no engine files to compare with (no "${kinds.join('" or "')}" entries, and no engine list from a bible).`);
    return { ok, lines };
  }

  const { forks, near, scanned } = findForks({ root, engine, pinned, config });
  for (const n of near) lines.push(`[INFO] ${n.file} has the name of the bible's ${n.ref.source} but shares only ${pct(n.ratio)} of its lines: not a fork.`);
  for (const k of forks) {
    ok = false;
    const use = k.ref.pinnedAt ? `use the pinned copy at ${k.ref.pinnedAt}` : `list ${k.ref.source} in your manifest, run --pull, and use that copy`;
    lines.push(`[FORK] ${k.file}: shares ${pct(k.ratio)} of its lines (${k.shared}) with the bible's ${k.ref.source}. Pull it, do not copy it. Fix: move any change only this copy has into the bible first, ${use}, then delete this file.`);
  }
  const names = new Set(engine.map((e) => e.name)).size;
  lines.push(`[INFO] fork scan: ${scanned} file(s) share a name with one of ${names} engine file name(s); ${forks.length} fork(s).`);
  return { ok, lines };
}

/**
 * Copy every listed file from the bible at one commit and pin it. A schema whose hash changes needs a migration file
 * that exists in the product repo; it is recorded on the entry so the pin and the migration move together.
 */
export function pull({ manifestPath, root, bible, ref, migration }) {
  if (!bible) throw new Error(`--pull needs the bible. Fix: set CONTINUITY_BIBLE_DIR to a bible checkout.`);
  const m = loadManifest(manifestPath);
  const want = ref || m.bible.track;
  if (!want) throw new Error(`no commit to pull. Fix: pass --ref <commit>, or set bible.track in the manifest.`);
  const commit = resolveCommit(bible, want);
  if (!commit) throw new Error(`bible ref ${want} does not resolve in ${bible}. Fix: git fetch in the bible, or pass a commit that exists.`);

  const lines = [];
  const staged = [];
  for (const f of m.files) {
    const buf = gitShow(bible, commit, f.source);
    if (!buf) throw new Error(`${f.source} is not in bible commit ${commit.slice(0, 12)}. Fix: land it in the bible first, or remove the entry.`);
    const hash = sha256(buf);
    if (f.kind === "schema" && f.sha256 && f.sha256 !== hash) {
      if (!migration) throw new Error(`${f.source} changed. A schema change moves the pin together with a migration. Fix: write the migration, then pass --migration <file>.`);
      if (!fs.existsSync(path.join(root, migration))) throw new Error(`--migration ${migration} does not exist in ${root}. Fix: write it first.`);
      f.migration = migration;
    }
    staged.push([f, buf, hash]);
  }
  for (const [f, buf, hash] of staged) {
    const dst = path.join(root, f.target);
    const before = fs.existsSync(dst) ? sha256(fs.readFileSync(dst)) : null;
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, buf);
    f.sha256 = hash;
    lines.push(`[${before === hash ? "SAME" : before ? "UPDATED" : "ADDED"}] ${f.source} -> ${f.target}`);
  }
  m.bible.commit = commit;
  fs.writeFileSync(manifestPath, JSON.stringify(m, null, 2) + "\n");
  lines.push(`[PINNED] bible commit ${commit}`);
  return { ok: true, lines };
}

/** Command line. Exit 0 when in sync, 1 on any failure, 2 on bad usage. */
function main(argv) {
  const flag = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
  const mode = argv.includes("--pull") ? "pull" : argv.includes("--check") ? "check" : null;
  const valued = new Set(["--ref", "--migration"]);
  const manifestArgs = argv.filter((a, i) => !a.startsWith("--") && !valued.has(argv[i - 1]));
  if (!mode || !manifestArgs.length || (mode === "pull" && manifestArgs.length > 1)) {
    console.error("usage: node scripts/sync-continuity-ssot.mjs --check <manifest.json> [<more manifests>]\n       node scripts/sync-continuity-ssot.mjs --pull <manifest.json> [--ref <commit>] [--migration <file>]\n--pull takes one manifest at a time.");
    return 2;
  }
  const root = path.resolve(process.env.CONTINUITY_CONSUMER_ROOT || process.cwd());
  try {
    const bible = bibleDir();
    const manifestPaths = manifestArgs.map((a) => path.resolve(root, a));
    const { ok, lines } = mode === "pull"
      ? pull({ manifestPath: manifestPaths[0], root, bible, ref: flag("--ref"), migration: flag("--migration") })
      : checkAll({ manifestPaths, root, bible });
    for (const l of lines) console.log(`  ${l}`);
    if (!ok) {
      console.error(`sync-continuity-ssot: FAILED. This repo must hold one pinned, current copy of each engine file. Fix each line marked above.`);
      return 1;
    }
    console.log(`sync-continuity-ssot: ${mode === "pull" ? "pulled and pinned" : "in sync with the pinned bible version"}.`);
    return 0;
  } catch (err) {
    console.error(`sync-continuity-ssot: ERROR: ${err.message}`);
    return 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
