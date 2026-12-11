/**
 * age-lines.test.mjs: tests for age lines and a story year.
 *
 * What this is: tests that age lines fit the character registry and that a scene may name a story year.
 * Why it exists: an extra key or a wrong field must fail, and a sheet or scene with no age data must still fit.
 * How to use it: run node --test test/age-lines.test.mjs.
 * Next step: add a case here when age lines gain a new required field.
 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { validate } from "../scripts/lib.mjs";

const registry = JSON.parse(fs.readFileSync(path.resolve("schemas/character-registry.v1.schema.json"), "utf8"));
const sheetSchema = Object.values(registry.properties.characters.patternProperties)[0].properties.model_sheet;
const sceneSchema = JSON.parse(fs.readFileSync(path.resolve("schemas/scene.v1.schema.json"), "utf8"));

function baseSheet() {
  return {
    anchors: "unknown",
    face: "unknown",
    skin: "unknown",
    hair: "unknown",
    body: "unknown",
    signature_items: "unknown",
    never: "unknown",
    sources: ["notes/sample.md"],
  };
}

function sceneFile(year) {
  const scene = {
    title: "The porch",
    picture: "A person stands on a porch.",
    time: "Thursday evening",
    layout: "single",
    art: ["sample-the-porch.png"],
  };
  if (year !== undefined) scene.story_year = year;
  return {
    title: "Sample",
    story: "sample",
    layouts: { single: { pictures: 1 } },
    scenes: { "the-porch": scene },
  };
}

test("a good age list fits", () => {
  const sheet = baseSheet();
  sheet.by_age = [{ field: "hair", line: "loose silver hair", from_age: 60, to_age: 60 }];
  assert.deepEqual(validate(sheetSchema, sheet), []);
});

test("an extra key on an age line fails", () => {
  const sheet = baseSheet();
  sheet.by_age = [{ field: "hair", line: "loose silver hair", extra: "no" }];
  const problems = validate(sheetSchema, sheet);
  assert.ok(problems.some((p) => p.includes("unknown field extra")), problems.join("\n"));
});

test("a wrong field fails", () => {
  const sheet = baseSheet();
  sheet.by_age = [{ field: "coat", line: "a long coat" }];
  assert.ok(validate(sheetSchema, sheet).length > 0);
});

test("a sheet with no age list still fits", () => {
  assert.deepEqual(validate(sheetSchema, baseSheet()), []);
});

test("a scene with a story year fits, and one without it fits", () => {
  assert.deepEqual(validate(sceneSchema, sceneFile(1999)), []);
  assert.deepEqual(validate(sceneSchema, sceneFile()), []);
});
