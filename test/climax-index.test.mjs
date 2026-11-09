/**
 * test/climax-index.test.mjs: tests for the climax index schema and plates.
 *
 * What this is: tests for the climax index schema and plates.
 * Why it exists: tests make sure lead climax plates match the schema.
 * How to use it: run node --test test/climax-index.test.mjs to check plates.
 * Next step: add plates when new lead characters get made.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { validate } from "../scripts/lib.mjs";

test("climax-index schema validates registry/climax-plates.json", () => {
  const schemaPath = path.resolve("schemas/climax-index.schema.json");
  const registryPath = path.resolve("registry/climax-plates.json");

  assert.equal(fs.existsSync(schemaPath), true);
  assert.equal(fs.existsSync(registryPath), true);

  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));

  const problems = validate(schema, registry);
  assert.deepEqual(problems, []);

  // Verify all four leads are registered with valid canonical tokens
  assert.equal(registry.climax_plates.soren.character_token, "{{soren}}");
  assert.equal(registry.climax_plates.vesper.character_token, "{{vesper}}");
  assert.equal(registry.climax_plates.aleksandr.character_token, "{{aleksandr}}");
  assert.equal(registry.climax_plates.milo.character_token, "{{milo}}");
});
