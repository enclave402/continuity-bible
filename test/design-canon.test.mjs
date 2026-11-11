/**
 * test/design-canon.test.mjs: tests for the design canon schema and its sample file.
 *
 * What this is: tests for the design canon schema and its sample file.
 * Why it exists: a product repo copies this schema, so a broken shape would spread to each one.
 * How to use it: run node --test test/design-canon.test.mjs to check the schema and the sample.
 * Next step: add a test here when the schema gains a field.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { validate } from "../scripts/lib.mjs";

const schema = JSON.parse(fs.readFileSync(path.resolve("schemas/design-canon.v1.schema.json"), "utf8"));
const samplePath = path.resolve("examples/design-canon/design-canon.json");
const sample = () => JSON.parse(fs.readFileSync(samplePath, "utf8"));

test("the sample design canon fits the schema", () => {
  assert.deepEqual(validate(schema, sample()), []);
});

test("the sample points at an owner words file that exists, and each heading is in it", () => {
  const canon = sample();
  const words = fs.readFileSync(path.resolve(canon.owner_words_file), "utf8");
  for (const entry of canon.entries) assert.ok(words.includes(`## ${entry.owner_words}`), `${entry.id}: no heading "${entry.owner_words}"`);
});

test("entry ids are unique in the sample", () => {
  const ids = sample().entries.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("an entry with no test is refused", () => {
  const canon = sample();
  delete canon.entries[0].test;
  assert.ok(validate(schema, canon).some((p) => p.includes("missing test")));
});

test("a test must be marked code or jev", () => {
  const canon = sample();
  canon.entries[0].test = { kind: "taste", check: "square-controls", counts: "A square control." };
  assert.notDeepEqual(validate(schema, canon), []);
});

test("a judge test needs a question key and a mode", () => {
  const canon = sample();
  canon.entries[2].test = { kind: "jev" };
  assert.notDeepEqual(validate(schema, canon), []);
});

test("a fix tier outside the three named tiers is refused", () => {
  const canon = sample();
  canon.entries[0].fix_tier = "later";
  assert.ok(validate(schema, canon).some((p) => p.includes("must be one of mechanical, surgical, structural")));
});

test("a canon with no screenshot widths is refused", () => {
  const canon = sample();
  canon.screenshot_widths = [];
  assert.notDeepEqual(validate(schema, canon), []);
});

test("a rule that runs over one line is refused", () => {
  const canon = sample();
  canon.entries[0].rule = "Line one.\nLine two.";
  assert.notDeepEqual(validate(schema, canon), []);
});
