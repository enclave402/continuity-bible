/**
 * test/character-art-log.test.mjs: tests for the character art log schema and its sample log.
 *
 * What this is: tests for the character art log schema and its sample log.
 * Why it exists: a story repo copies this shape, and a log that lets a picture slip away would spread to each one.
 * How to use it: run node --test test/character-art-log.test.mjs to check the schema and the sample.
 * Next step: add a test here when the schema gains a field.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { validate } from "../scripts/lib.mjs";

const schema = JSON.parse(fs.readFileSync(path.resolve("schemas/character-art-log.v1.schema.json"), "utf8"));
const samplePath = path.resolve("examples/character-art-log/morgan-chen.json");
const sample = () => JSON.parse(fs.readFileSync(samplePath, "utf8"));

test("the sample art log fits the schema", () => {
  assert.deepEqual(validate(schema, sample()), []);
});

test("the sample's character is in its registry", () => {
  const log = sample();
  const registry = JSON.parse(fs.readFileSync(path.resolve(log.registry), "utf8"));
  assert.ok(registry.characters?.[log.character], `${log.character} is not in ${log.registry}`);
});

test("each picture the sample lists is on disk, and each path is listed once", () => {
  const paths = sample().images.map((row) => row.path);
  for (const p of paths) assert.ok(fs.existsSync(path.resolve(p)), `${p} is not on disk`);
  assert.equal(new Set(paths).size, paths.length);
});

test("each picture in a folder the sample claims has a row", () => {
  const log = sample();
  const listed = new Set(log.images.map((row) => row.path));
  for (const folder of log.folders) {
    const re = folder.match ? new RegExp(folder.match) : null;
    for (const name of fs.readdirSync(path.resolve(folder.path))) {
      if (!/\.(png|jpe?g|webp|gif|avif|svg)$/i.test(name) || (re && !re.test(name))) continue;
      assert.ok(listed.has(folder.path + name), `${folder.path}${name} has no row`);
    }
  }
});

test("a state outside live, reference, candidate and retired is refused", () => {
  const log = sample();
  log.images[0].state = "deleted";
  assert.ok(validate(schema, log).some((p) => p.includes("must be one of live, reference, candidate, retired")));
});

test("a row with no shows line is refused", () => {
  const log = sample();
  delete log.images[0].shows;
  assert.ok(validate(schema, log).some((p) => p.includes("missing shows")));
});

test("a picture in the scratch folder is refused as a home", () => {
  const log = sample();
  log.images[0].path = ".context/scratch/lead-try.png";
  assert.notDeepEqual(validate(schema, log), []);
});

test("a scratch folder cannot be claimed as a folder", () => {
  const log = sample();
  log.folders.push({ path: ".context/scratch/", why: "Tries from today's session." });
  assert.notDeepEqual(validate(schema, log), []);
});

test("a date not written as YYYY-MM-DD is refused", () => {
  const log = sample();
  log.images[0].date = "19 Oct 2026";
  assert.notDeepEqual(validate(schema, log), []);
});

test("a character key that is not a registry token is refused", () => {
  const log = sample();
  log.character = "{{morgan-chen}}";
  assert.notDeepEqual(validate(schema, log), []);
});
