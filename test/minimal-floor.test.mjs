// What this is: tests for the small id and name floor in the registry.
// Why it exists: new users must be able to add a person with just an id and name.
// How to use it: run node --test test/minimal-floor.test.mjs.
// Next step: run npm run verify after you change the schema.

import test from "node:test";
import assert from "node:assert/strict";
import { normalizeEntry } from "../scripts/names.mjs";
import { SCHEMA_PATH, readJson, validate } from "../scripts/lib.mjs";

test("character-registry.v1.schema.json accepts a minimal character with only id and name", () => {
  const schema = readJson(SCHEMA_PATH);
  const minimal = {
    registry_version: 1,
    characters: {
      "stranger-one": {
        name: "Stranger",
      },
    },
  };
  const problems = validate(schema, minimal);
  assert.deepEqual(problems, []);
});

test("normalizeEntry supplies kind default from schema SSOT without inventing a synthetic story", () => {
  const schema = readJson(SCHEMA_PATH);
  const schemaDefaultKind = schema.properties.characters.patternProperties["^[a-z0-9][a-z0-9-]*$"].properties.kind.default;
  assert.equal(schemaDefaultKind, "person");

  const normalized = normalizeEntry({ name: "Stranger" });
  assert.equal(normalized.kind, schemaDefaultKind);
  assert.equal(normalized.story, undefined);
});
