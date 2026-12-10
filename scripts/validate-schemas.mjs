#!/usr/bin/env node
/**
 * validate-schemas.mjs: validates the six continuity record schemas and their fixtures.
 *
 * What this is: a tool that checks the six schemas and test files.
 * Why it exists: each record shape must stay fixed and fail when keys are gone.
 * How to use it: run node scripts/validate-schemas.mjs or add --test.
 * Next step: fix any error it prints, then run it one more time.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validate } from "./lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SCHEMA_DIR = path.join(ROOT, "schemas", "continuity");
const FIXTURE_DIR = path.join(HERE, "fixtures", "schemas");

const RECORD_TYPES = [
  { type: "knowledge", schemaFile: "knowledge.v1.schema.json", fixtureFile: "valid-knowledge.json" },
  { type: "props", schemaFile: "props.v1.schema.json", fixtureFile: "valid-props.json" },
  { type: "timeline", schemaFile: "timeline.v1.schema.json", fixtureFile: "valid-timeline.json" },
  { type: "world-entry", schemaFile: "world-entry.v1.schema.json", fixtureFile: "valid-world-entry.json" },
  { type: "facts", schemaFile: "facts.v1.schema.json", fixtureFile: "valid-facts.json" },
  { type: "proposal", schemaFile: "proposal.v1.schema.json", fixtureFile: "valid-proposal.json" }
];

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export function validateRecord(record, typeSchema, baseSchema) {
  return [
    ...validate(baseSchema, record, "$"),
    ...validate(typeSchema, record, "$")
  ];
}

export function runValidation() {
  const basePath = path.join(SCHEMA_DIR, "base.v1.schema.json");
  if (!fs.existsSync(basePath)) throw new Error(`missing base schema: ${basePath}`);
  const baseSchema = readJson(basePath);
  const failures = [];

  for (const entry of RECORD_TYPES) {
    const schemaPath = path.join(SCHEMA_DIR, entry.schemaFile);
    const fixturePath = path.join(FIXTURE_DIR, entry.fixtureFile);
    if (!fs.existsSync(schemaPath)) {
      failures.push(`missing schema: ${path.relative(ROOT, schemaPath)}`);
      continue;
    }
    if (!fs.existsSync(fixturePath)) {
      failures.push(`missing fixture: ${path.relative(ROOT, fixturePath)}`);
      continue;
    }
    const typeSchema = readJson(schemaPath);
    const record = readJson(fixturePath);
    const problems = validateRecord(record, typeSchema, baseSchema);
    for (const problem of problems) {
      failures.push(`${path.relative(ROOT, fixturePath)}: ${problem}`);
    }
  }

  return { ok: failures.length === 0, failures, count: RECORD_TYPES.length };
}

export function runSelfTest() {
  const baseSchema = readJson(path.join(SCHEMA_DIR, "base.v1.schema.json"));
  const factsSchema = readJson(path.join(SCHEMA_DIR, "facts.v1.schema.json"));

  const valid = runValidation();
  assert.equal(valid.ok, true, `expected all valid fixtures to pass, got: ${valid.failures.join("; ")}`);

  const missingVerPath = path.join(FIXTURE_DIR, "invalid-missing-schema-version.json");
  const missingVer = readJson(missingVerPath);
  const missingVerBase = validate(baseSchema, missingVer, "$");
  const missingVerType = validate(factsSchema, missingVer, "$");
  assert.ok(missingVerBase.some((m) => m.includes("schemaVersion")), `expected base schema to reject missing schemaVersion, got: ${missingVerBase}`);
  assert.ok(missingVerType.some((m) => m.includes("schemaVersion")), `expected type schema to reject missing schemaVersion, got: ${missingVerType}`);

  const missingSchema = { schemaVersion: 1, facts: [] };
  const missingSchemaBase = validate(baseSchema, missingSchema, "$");
  assert.ok(missingSchemaBase.some((m) => m.includes("schema")), `expected base schema to reject missing schema, got: ${missingSchemaBase}`);

  return {
    passed: 3,
    missingVersionMessage: missingVerType[0]
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const isTest = process.argv.includes("--test");
  try {
    if (isTest) {
      const res = runSelfTest();
      console.log(`ok valid fixtures: ${RECORD_TYPES.length} pass`);
      console.log(`ok missing-schemaVersion rejected: ${res.missingVersionMessage}`);
      console.log(`ok missing-schema rejected: base schema enforced`);
      console.log(`validate-schemas self-test: pass (${res.passed} checks)`);
    } else {
      const res = runValidation();
      if (!res.ok) {
        for (const f of res.failures) console.error(f);
        process.exit(1);
      }
      console.log(`validate-schemas: pass (${res.count} record schemas and fixtures valid)`);
    }
  } catch (err) {
    console.error(`validate-schemas: fail: ${err.message}`);
    process.exit(1);
  }
}
