// What this is: tests for the new ADR-017 safety and file checks.
// Why it exists: each new rule needs a quick test to prove it works.
// How to use it: run node --test test/adr-017-gates.test.mjs.
// Next step: run npm run verify before you commit.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  carryContinuity,
  checkPathSafetyAndPrivateRecords,
  checkSpineLogDerivedBoundary,
  classifyFailure,
  keyedId,
  pathExistsFailClosed,
  uuidV5,
} from "../scripts/lib.mjs";
import { atomicWriteJsonVerified, assertCanonicalWriteSource, sha256FileIfExists } from "../scripts/story-variants.mjs";
import { filmProblems } from "../scripts/film-shot-list.mjs";

test("pathExistsFailClosed returns false for ENOENT and throws exitCode 1 for EACCES", () => {
  assert.equal(pathExistsFailClosed("/nonexistent/file.json", () => { const e = new Error("no"); e.code = "ENOENT"; throw e; }), false);
  assert.throws(
    () => pathExistsFailClosed("/locked/file.json", () => { const e = new Error("locked"); e.code = "EACCES"; throw e; }),
    (err) => err.exitCode === 1 && /cannot read/.test(err.message)
  );
});

test("atomicWriteJsonVerified detects concurrent modification via SHA-256 and cleans up .tmp", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "adr017-occ-"));
  const target = path.join(dir, "test.json");
  fs.writeFileSync(target, '{"a":1}\n');
  const staleHash = sha256FileIfExists(target);
  fs.writeFileSync(target, '{"a":2}\n');

  assert.throws(() => atomicWriteJsonVerified(target, { a: 3 }, staleHash), /file changed on disk during write/);
  const leftovers = fs.readdirSync(dir).filter((f) => f.endsWith(".tmp"));
  assert.deepEqual(leftovers, []);
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
});

test("classifyFailure groups errors by config-driven reach rules", () => {
  assert.equal(classifyFailure("character-registry.json: missing species map").reach, "registry_wide");
  assert.equal(classifyFailure("shot-sheet.json: shot 1a: overlay o1 out_s error").reach, "shot_field");
  assert.equal(classifyFailure("scenes.json: unknown name \"Bob\". Fix: use {{bob}}").reach, "character_scene");
});

test("assertCanonicalWriteSource rejects read-only as_of projections", () => {
  assert.throws(() => assertCanonicalWriteSource({ read_only: true, as_of_spread: 1 }), /cannot write from a read-only as_of projection/);
});

test("checkSpineLogDerivedBoundary rejects forbidden master and derived log keys", () => {
  const bad = {
    _file: "character-registry.json",
    api_key: "secret",
    characters: {
      alex: { name: "Alex", derived: { audit_log: [] } },
    },
  };
  const failures = checkSpineLogDerivedBoundary(bad);
  assert.equal(failures.length, 2);
});

test("uuidV5 and keyedId are deterministic and fail loudly on invalid namespace", () => {
  const id1 = keyedId("alex-first:v1:new-slot", 0);
  const id2 = keyedId("alex-first:v1:new-slot", 0);
  assert.equal(id1, id2);
  assert.match(id1, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.throws(() => uuidV5("x", "not-a-uuid"), /invalid or missing/);
});

test("checkPathSafetyAndPrivateRecords blocks private path prefixes on live surfaces", () => {
  const failures = checkPathSafetyAndPrivateRecords(process.cwd(), { _file: "character-registry.json" }, [
    { file: ".context/scratch/temp.json", type: "scenes", story: "main" },
  ]);
  assert.equal(failures.length, 1);
  assert.match(failures[0], /private or scratch path/);
});

test("carryContinuity applies sparse per-shot overrides without mutating carried state", () => {
  const result = carryContinuity({
    story: "s",
    characters: { alex: { name: "Alex", kind: "person", story: "s", role: "lead" } },
    index: new Map(),
    cards: { story_days: { day1: { label: "Day 1" } }, cards: { alex: { day1: { wardrobe: "blue coat", hair: "dry" } } } },
    sheet: {
      scenes: {
        sc1: {
          story_day: "day1",
          location: "porch",
          time_of_day: "morning",
          shots: [
            { id: "1", characters: [{ who: "alex", overrides: { hair: "rain-soaked" } }] },
            { id: "2", characters: [{ who: "alex" }] },
          ],
        },
      },
    },
  });
  assert.deepEqual(result.failures, []);
  assert.equal(result.scenes.sc1.shots[0].characters[0].state.hair, "rain-soaked");
  assert.equal(result.scenes.sc1.shots[1].characters[0].state.hair, "dry");
});

test("filmProblems fails loudly when overlays exist and reading_wps is not configured", () => {
  const problems = filmProblems({
    registry: { characters: { alex: { name: "Alex", kind: "person" } }, render_surfaces: { main: { name: "main", style_lock: "clean", must_keep: ["x"], exclude: [], size: "16:9", no_text: true, hands_rule: "clean", why: "test" } } },
    copy: { lines: { l1: { kind: "caption", text: "Hello world" } } },
    sheet: {
      edit: { frame_rate: 24, resolution: "1920x1080" },
      scenes: {
        s1: {
          surface: "main",
          shots: [{ id: "1", timing: { duration_s: 2 }, overlays: [{ id: "o1", type: "caption", in_s: 0, out_s: 1, text_ref: "copy/film.json#l1" }] }],
        },
      },
    },
  });
  assert.ok(problems.some((p) => p.includes("reading_wps is not configured")));
});
