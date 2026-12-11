/**
 * voice-card.test.mjs: tests for the optional voice card.
 *
 * What this is: tests that a voice card sample fits the character registry schema.
 * Why it exists: an extra key or a version of 0 must fail, and a registry with no card must still fit.
 * How to use it: run node --test test/voice-card.test.mjs.
 * Next step: add a case here when the voice card gains a new required field.
 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { validate } from "../scripts/lib.mjs";

const schema = JSON.parse(fs.readFileSync(path.resolve("schemas/character-registry.v1.schema.json"), "utf8"));
const sample = JSON.parse(fs.readFileSync(path.resolve("examples/voice/entity-01.json"), "utf8"));

test("the sample voice card fits", () => {
  assert.deepEqual(validate(schema, sample), []);
});

test("an extra key on the voice card fails", () => {
  const bad = structuredClone(sample);
  bad.characters["entity-01"].voice_card.extra = "no";
  const problems = validate(schema, bad);
  assert.ok(problems.some((p) => p.includes("unknown field extra")), problems.join("\n"));
});

test("a version of 0 fails", () => {
  const bad = structuredClone(sample);
  bad.characters["entity-01"].voice_card.version = 0;
  assert.ok(validate(schema, bad).length > 0);
});

test("a registry with no voice card still fits", () => {
  const bare = structuredClone(sample);
  delete bare.characters["entity-01"].voice_card;
  assert.deepEqual(validate(schema, bare), []);
});
