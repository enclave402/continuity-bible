/**
 * What this is: the test for the continuity gate. It runs the real command on a clean folder and a broken folder, then checks the gate list itself.
 * Why it exists: a gate that never fails is decoration. One fixture must pass, one must fail on every rule it breaks, and the command must refuse bad input.
 * How to use it: run npm test. Each case starts the gate as a child process, the same way a person runs it.
 * Next step: when a gate is added, add a break to the broken fixture and a matching case here.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { named } from "../scripts/verify-continuity.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GATE = path.join(ROOT, "scripts", "verify-continuity.mjs");
const SUBSET = path.join(ROOT, "proposals", "gates-phase-3", "fixtures", "provenance.gates.json");
const CLEAN = path.join(ROOT, "proposals", "gates-phase-3", "fixtures", "clean");
const BROKEN = path.join(ROOT, "proposals", "gates-phase-3", "fixtures", "broken");
const SHIPPED = path.join(ROOT, "gates", "continuity.gates.json");
const STYLE = path.join(ROOT, "proposals", "gates-phase-3", "scripts", "lint-prompt-style.mjs");
const { nameProblems } = await import("../proposals/gates-phase-3/scripts/lint-prompt-style.mjs");
const PROV = path.join(ROOT, "proposals", "gates-phase-3", "scripts", "verify-art-provenance.mjs");

/** Run a node script and return its exit code, stdout and stderr. */
function node(script, args) {
  const out = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
  return { code: out.status, stdout: out.stdout || "", stderr: out.stderr || "" };
}

test("the clean fixture passes every art gate", () => {
  const { code, stdout } = node(GATE, ["--config", SUBSET, "--root", CLEAN]);
  assert.equal(code, 0, `expected a pass, got exit ${code}`);
  assert.match(stdout, /continuity gate: pass \(0 blocker, 0 warn, 0 info/);
  for (const id of ["G01", "G02", "G04", "G05", "G06", "G07", "G08"]) {
    assert.match(stdout, new RegExp(`^ok   ${id}-`, "m"), `${id} did not pass`);
  }
});

test("the broken fixture fails and every art rule names its break", () => {
  const { code, stderr, stdout } = node(GATE, ["--config", SUBSET, "--root", BROKEN]);
  assert.equal(code, 1, `expected a fail, got exit ${code}`);
  assert.match(stderr, /G01-prompt-tokens INV-001 \[blocker\].*bare name "ava stone"/);
  assert.match(stderr, /G01-prompt-tokens: .*pronoun "she"/);
  assert.match(stderr, /G02-picture-hash INV-002 \[blocker\].*hashes to/);
  assert.match(stderr, /G04-maker-judge INV-004 \[warn\].*made and judged this try/);
  assert.match(stderr, /G05-prompt-placeholder INV-005 \[warn\].*placeholder text "tbd"/);
  assert.match(stderr, /G06-path-hash-pair INV-006 \[info\].*both be set, or both be empty/);
  assert.match(stderr, /G07-banned-words INV-007 \[info\].*banned word "comic book"/);
  assert.match(stderr, /G08-one-place INV-008 \[warn\].*placed on 2 plates/);
  assert.match(stdout, /continuity gate: fail \(2 blocker, 0 warn, 0 info; failing on blocker and above; 5 more below the line\)/);
});

test("a warn gate fails the run only when --fail-on warn asks it to", () => {
  const lenient = node(GATE, ["--config", SUBSET, "--root", BROKEN, "--only", "G04-maker-judge"]);
  assert.equal(lenient.code, 0, "a warn is not a blocker, so the default run passes");
  const strict = node(GATE, ["--config", SUBSET, "--root", BROKEN, "--only", "G04-maker-judge", "--fail-on", "warn"]);
  assert.equal(strict.code, 1, "with --fail-on warn the same gate fails the run");
  const info = node(GATE, ["--config", SUBSET, "--root", BROKEN, "--only", "INV-006", "--fail-on", "info"]);
  assert.equal(info.code, 1, "an info gate can fail the run when asked");
});

test("the command refuses bad input instead of passing it", () => {
  const badFlag = node(GATE, ["--config", SUBSET, "--root", CLEAN, "--fail-on", "loud"]);
  assert.equal(badFlag.code, 2);
  assert.match(badFlag.stderr, /--fail-on must be blocker, warn or info/);
  const badArg = node(GATE, ["--nonsense"]);
  assert.equal(badArg.code, 2);
  const badGate = node(GATE, ["--config", SUBSET, "--root", CLEAN, "--only", "G99-nope"]);
  assert.equal(badGate.code, 2);
  assert.match(badGate.stderr, /no gate matches/);
});

test("--json prints the same answer the exit code gives", () => {
  const broken = node(GATE, ["--config", SUBSET, "--root", BROKEN, "--json"]);
  assert.equal(broken.code, 1);
  const parsed = JSON.parse(broken.stdout);
  assert.equal(parsed.results.length, 7);
  const clean = node(GATE, ["--config", SUBSET, "--root", CLEAN, "--json"]);
  assert.equal(clean.code, 0);
  assert.equal(JSON.parse(clean.stdout).results.filter((row) => row.status === "ok").length, 7);
});

test("each proposal script runs alone, red on broken and green on clean", () => {
  const red = node(STYLE, ["--ledger", path.join(BROKEN, "data", "art-ledger.json"), "--root", BROKEN]);
  assert.equal(red.code, 1);
  assert.match(red.stderr, /INV-001|bare name/);
  const green = node(STYLE, ["--ledger", path.join(CLEAN, "data", "art-ledger.json"), "--root", CLEAN]);
  assert.equal(green.code, 0);
  const provRed = node(PROV, ["--ledger", path.join(BROKEN, "data", "art-ledger.json"), "--root", BROKEN]);
  assert.equal(provRed.code, 1);
  assert.match(provRed.stderr, /hashes to/);
  const provGreen = node(PROV, ["--ledger", path.join(CLEAN, "data", "art-ledger.json"), "--root", CLEAN]);
  assert.equal(provGreen.code, 0);
});

test("the clean repo fixture passes every legacy gate and fails closed on a missing record", () => {
  const fixture = path.join(ROOT, "proposals", "gates-phase-3", "fixtures", "repo-clean", "continuity-bible");
  const { code, stdout, stderr } = node(GATE, ["--root", fixture]);
  for (let n = 1; n <= 22; n += 1) {
    const id = `G${String(n).padStart(2, "0")}-`;
    assert.match(stdout, new RegExp(`^(ok   |retired )${id}`, "m"), `${id} must pass or be retired on a clean repo`);
  }
  assert.equal(code, 1, "a repo with no record data must fail closed, not pass on silence");
  assert.match(stderr, /G23-knowledge|G24-props/, "a record gate must name the missing input");
  assert.doesNotMatch(stdout + stderr, /SKIP/, "no gate may hide in SKIP");
});

test("a check counts as wired when the caller leaves the .mjs off", () => {
  const caller = 'const gates = ["check-story-built", "check-story-retired"];';
  assert.equal(named(caller, "check-story-retired.mjs"), true, "story.mjs lists its gates without the ending");
  assert.equal(named(caller, "check-story-art.mjs"), false, "a name the caller never uses is still unwired");
  assert.equal(named("node scripts/check-private.mjs", "check-private.mjs"), true);
});

test("the shipped gate list covers every rule once and names a real check", () => {
  const config = JSON.parse(fs.readFileSync(SHIPPED, "utf8"));
  const gateText = fs.readFileSync(GATE, "utf8");
  assert.ok(config.gates.length >= 35, "every spine gate is in the ledger");
  const ids = config.gates.map((gate) => gate.id);
  assert.equal(new Set(ids).size, ids.length, "gate ids are unique");
  const rules = config.gates.map((gate) => gate.inv);
  assert.equal(new Set(rules).size, rules.length, "no rule has two gates");
  for (let n = 1; n <= 22; n += 1) {
    assert.ok(rules.includes(`INV-${String(n).padStart(3, "0")}`), `INV-${String(n).padStart(3, "0")} has no gate`);
  }
  for (const gate of config.gates) {
    assert.match(gate.id, /^G\d{2}-[a-z0-9-]+$/, `bad gate id: ${gate.id}`);
    assert.ok(["blocker", "warn", "info"].includes(gate.severity), `bad severity: ${gate.id}`);
    assert.ok(["firing", "retired"].includes(gate.state), `gate ${gate.id} must be firing or retired, not ${gate.state}`);
    if (gate.state === "retired") {
      for (const key of ["reason", "owner", "date"]) assert.ok(gate.retired?.[key], `retired gate ${gate.id} needs ${key}`);
    }
    assert.ok(gate.message && gate.message.length > 20, `gate ${gate.id} has no message`);
    assert.ok(gate.fix && gate.fix.length > 10, `gate ${gate.id} has no fix`);
    assert.ok(gateText.includes(`"${gate.check}":`), `gate ${gate.id} names the check "${gate.check}", which is not implemented`);
  }
  assert.ok(config.gates.filter((gate) => gate.severity === "blocker").length >= 4, "at least four rules can stop a merge");
});

test("a file path is not a typed character name", () => {
  const item = { attempt: 1, prompt: "Wide shot. The picture on disk is assets/panels/drf_the_roommate_bob_barker_and_chloe.png. {{alex-rivera}} sits." };
  const problems = nameProblems("plate", item, ["jordan-lee"]);
  assert.equal(problems.filter((p) => p.message.includes("bare name")).length, 0, "a plate id inside a file path must not read as a typed name");
});

/** Copy a minimal repo root for isolated production-runner regression tests. */
function makeTempRepo() {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "cg-reg-")));
  for (const rel of ["canon", "registry", "schemas", "core", "scripts", "examples", "gaps", "gates", "docs", "character-registry.json", "package.json", "logs", "test", "proposals", "receipts", ".gitlab-ci.yml", ".gitignore", "AGENTS.md", "README.md"]) {
    const src = path.join(ROOT, rel);
    if (fs.existsSync(src)) fs.cpSync(src, path.join(dir, rel), { recursive: true });
  }
  return dir;
}

test("consumer mode requires real data/art-ledger.json, rejects missing or invalid, and passes when restored", () => {
  const dir = makeTempRepo();
  try {
    // Even with framework fixtures present, --consumer must fail when data/art-ledger.json is missing.
    const missing = node(GATE, ["--root", dir, "--consumer", "--only", "G01-prompt-tokens"]);
    assert.equal(missing.code, 1, "missing consumer ledger must fail closed");
    assert.match(missing.stderr, /missing required input "data\/art-ledger\.json"/);

    // Copy valid consumer ledger and pictures into consumer root.
    fs.cpSync(path.join(CLEAN, "data"), path.join(dir, "data"), { recursive: true });
    fs.cpSync(path.join(CLEAN, "pictures"), path.join(dir, "pictures"), { recursive: true });
    const valid = node(GATE, ["--root", dir, "--consumer", "--only", "G01-prompt-tokens"]);
    assert.equal(valid.code, 0, `valid consumer ledger must pass: ${valid.stderr}`);

    // Mutate consumer ledger to break G01.
    const ledgerFile = path.join(dir, "data", "art-ledger.json");
    const original = fs.readFileSync(ledgerFile, "utf8");
    const mutated = JSON.parse(original);
    mutated["plate-one"].history[1].prompt = "she stands at the window";
    fs.writeFileSync(ledgerFile, `${JSON.stringify(mutated, null, 2)}\n`);
    const invalid = node(GATE, ["--root", dir, "--consumer", "--only", "G01-prompt-tokens"]);
    assert.equal(invalid.code, 1, "invalid consumer ledger must fail");
    assert.match(invalid.stderr, /G01-prompt-tokens.*pronoun/);

    // Restore valid consumer ledger.
    fs.writeFileSync(ledgerFile, original);
    const restored = node(GATE, ["--root", dir, "--consumer", "--only", "G01-prompt-tokens"]);
    assert.equal(restored.code, 0, "restored consumer ledger must pass");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("explain mode lists all mandatory gates and exits nonzero when a mandatory gate fails", () => {
  const ok = node(GATE, ["--root", ROOT, "--explain"]);
  assert.equal(ok.code, 0, "explain mode exits 0 when all mandatory gates pass");
  assert.match(ok.stdout, /explain: 35 gates, 34 firing, 1 retired/);

  const dir = makeTempRepo();
  try {
    fs.rmSync(path.join(dir, "registry", "facts.json"));
    const fail = node(GATE, ["--root", dir, "--explain"]);
    assert.equal(fail.code, 1, "explain mode must exit nonzero when a mandatory gate fails");
    assert.match(fail.stdout, /G27-facts/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("missing checkers, gate implementations, authority files, schemas, and requires fail closed", () => {
  const dir = makeTempRepo();
  try {
    // Missing art checker.
    const styleChecker = path.join(dir, "proposals", "gates-phase-3", "scripts", "lint-prompt-style.mjs");
    const styleBytes = fs.readFileSync(styleChecker);
    fs.rmSync(styleChecker);
    const noArtChecker = node(GATE, ["--root", dir, "--only", "G01-prompt-tokens"]);
    assert.equal(noArtChecker.code, 1);
    assert.match(noArtChecker.stderr, /missing art checker "lint-prompt-style\.mjs"/);
    fs.writeFileSync(styleChecker, styleBytes);

    // Missing gate implementation.
    const g23 = path.join(dir, "scripts", "gates", "g23-knowledge.mjs");
    const g23Bytes = fs.readFileSync(g23);
    fs.rmSync(g23);
    const noGateImpl = node(GATE, ["--root", dir, "--only", "G23-knowledge"]);
    assert.equal(noGateImpl.code, 1);
    assert.match(noGateImpl.stderr, /missing gate implementation "scripts\/gates\/g23-knowledge\.mjs"/);
    fs.writeFileSync(g23, g23Bytes);

    // Missing authority file.
    const props = path.join(dir, "registry", "props.json");
    const propsBytes = fs.readFileSync(props);
    fs.rmSync(props);
    const noAuth = node(GATE, ["--root", dir, "--only", "G24-props"]);
    assert.equal(noAuth.code, 1);
    assert.match(noAuth.stderr, /missing required input "registry\/props\.json"/);
    fs.writeFileSync(props, propsBytes);

    // Missing schema.
    const schema = path.join(dir, "schemas", "continuity", "proposal.v1.schema.json");
    const schemaBytes = fs.readFileSync(schema);
    fs.rmSync(schema);
    const noSchema = node(GATE, ["--root", dir, "--only", "G25-proposals"]);
    assert.equal(noSchema.code, 1);
    assert.match(noSchema.stderr, /missing required input "schemas\/continuity\/proposal\.v1\.schema\.json"/);
    fs.writeFileSync(schema, schemaBytes);

    // Missing declared requires dependency in custom config.
    const cfgPath = path.join(dir, "custom.gates.json");
    fs.writeFileSync(cfgPath, JSON.stringify({
      version: "gates.v1",
      failOn: "blocker",
      gates: [{
        id: "G98-dep-test",
        inv: "INV-098",
        severity: "blocker",
        check: "no-dependencies",
        message: "Requires missing dep.",
        fix: "Add dep.",
        state: "firing",
        requires: ["missing/dependency.json"],
      }],
    }));
    const noDep = node(GATE, ["--config", cfgPath, "--root", dir]);
    assert.equal(noDep.code, 1);
    assert.match(noDep.stderr, /missing required input "missing\/dependency\.json"/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("schema-home enforcement rejects script-side duplicates even with gaps, and fails when canonical schema is missing", async () => {
  const dir = makeTempRepo();
  try {
    // Script-side duplicate triggers G34-schema-home failure.
    const stray = path.join(dir, "scripts", "continuity", "knowledge.v1.schema.json");
    fs.mkdirSync(path.dirname(stray), { recursive: true });
    fs.copyFileSync(path.join(dir, "schemas", "continuity", "knowledge.v1.schema.json"), stray);
    const withStray = node(GATE, ["--root", dir, "--only", "G34-schema-home", "--fail-on", "warn"]);
    assert.equal(withStray.code, 1);
    assert.match(withStray.stderr, /schema file\(s\) still live under scripts\//);

    // Even with a dated gap entry, G34-schema-home still fails closed.
    const gapsFile = path.join(dir, "gaps", "continuity-gaps.json");
    const gaps = JSON.parse(fs.readFileSync(gapsFile, "utf8"));
    gaps.gaps.push({ rule: "stray-script-schemas", reason: "test", until: "2027-03-31", count: 1 });
    fs.writeFileSync(gapsFile, JSON.stringify(gaps, null, 2));
    const withGap = node(GATE, ["--root", dir, "--only", "G34-schema-home", "--fail-on", "warn"]);
    assert.equal(withGap.code, 1, "dated gap cannot excuse schema-home violation");

    // Removing canonical schema causes schema resolution / gate to fail even if script-side duplicate exists!
    const canonical = path.join(dir, "schemas", "continuity", "knowledge.v1.schema.json");
    const canonicalBytes = fs.readFileSync(canonical);
    fs.rmSync(canonical);
    const missingCanonical = node(path.join(dir, "scripts", "gates", "g23-knowledge.mjs"), ["--root", dir]);
    assert.notEqual(missingCanonical.code, 0, "script-side duplicate must not satisfy missing canonical schema");

    // Restore canonical and remove stray -> passes.
    fs.writeFileSync(canonical, canonicalBytes);
    fs.rmSync(path.join(dir, "scripts", "continuity"), { recursive: true, force: true });
    const restored = node(GATE, ["--root", dir, "--only", "G34-schema-home", "--fail-on", "warn"]);
    assert.equal(restored.code, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("G31 pin closure fails on missing pin, duplicate pin, and modified source bytes", () => {
  const dir = makeTempRepo();
  try {
    const tplPath = path.join(dir, "examples", "continuity-sync.template.json");
    const original = fs.readFileSync(tplPath, "utf8");

    // Missing pin fails G31-pins.
    const missing = JSON.parse(original);
    missing.files = missing.files.filter((r) => r.source !== "scripts/gates/g23-knowledge.mjs");
    fs.writeFileSync(tplPath, `${JSON.stringify(missing, null, 2)}\n`);
    const rMissing = node(GATE, ["--root", dir, "--only", "G31-pins", "--fail-on", "warn"]);
    assert.equal(rMissing.code, 1, "missing pin must fail G31-pins");

    // Duplicate pin fails G31-pins.
    const dup = JSON.parse(original);
    dup.files.push({ ...dup.files.find((r) => r.source === "scripts/gates/g23-knowledge.mjs") });
    fs.writeFileSync(tplPath, `${JSON.stringify(dup, null, 2)}\n`);
    const rDup = node(GATE, ["--root", dir, "--only", "G31-pins", "--fail-on", "warn"]);
    assert.equal(rDup.code, 1, "duplicate pin must fail G31-pins");

    // Restore template.
    fs.writeFileSync(tplPath, original);
    const rOk = node(GATE, ["--root", dir, "--only", "G31-pins", "--fail-on", "warn"]);
    assert.equal(rOk.code, 0, "restored template must pass G31-pins");

    // Offline consumer sync verification fails if a pinned source file is modified.
    const consumerDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "cg-sync-")));
    try {
      const manifest = JSON.parse(original);
      manifest.bible = { commit: "offline-test-commit" };
      for (const row of manifest.files) {
        const srcBytes = fs.readFileSync(path.join(dir, row.source));
        row.sha256 = crypto.createHash("sha256").update(srcBytes).digest("hex");
        const dst = path.join(consumerDir, row.target);
        fs.mkdirSync(path.dirname(dst), { recursive: true });
        fs.writeFileSync(dst, srcBytes);
      }
      const consumerManifest = path.join(consumerDir, "continuity-sync.json");
      fs.writeFileSync(consumerManifest, `${JSON.stringify(manifest, null, 2)}\n`);
      const syncScript = path.join(dir, "scripts", "sync-continuity-ssot.mjs");
      const env = { ...process.env, CONTINUITY_CONSUMER_ROOT: consumerDir };
      delete env.CONTINUITY_BIBLE_DIR;

      const verifyOk = spawnSync(process.execPath, [syncScript, "--check", consumerManifest], { encoding: "utf8", cwd: consumerDir, env });
      assert.equal(verifyOk.status, 0, `consumer verify failed: ${verifyOk.stderr}${verifyOk.stdout}`);

      // Modify a pinned file in consumerDir -> --check fails.
      const pinnedTarget = path.join(consumerDir, "scripts", "continuity-bible", "scripts", "gates", "g23-knowledge.mjs");
      fs.appendFileSync(pinnedTarget, "\n// tampered\n");
      const verifyFail = spawnSync(process.execPath, [syncScript, "--check", consumerManifest], { encoding: "utf8", cwd: consumerDir, env });
      assert.notEqual(verifyFail.status, 0, "modified pinned file must fail consumer verification");
      assert.match(`${verifyFail.stdout}${verifyFail.stderr}`, /\[CHANGED\].*g23-knowledge\.mjs/);
    } finally {
      fs.rmSync(consumerDir, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
