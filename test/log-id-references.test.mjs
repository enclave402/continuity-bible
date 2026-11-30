// What this is: tests for log ID references in art logs and state logs.
// Why it exists: log references should point to IDs, not retype clothes.
// How to use it: run node --test test/log-id-references.test.mjs.
// Next step: add a test when you add a new log field.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { validate } from "../scripts/lib.mjs";

test("character-art-log schema accepts reference_slot and outfit_id", () => {
  const schema = JSON.parse(fs.readFileSync(path.resolve("schemas/character-art-log.v1.schema.json"), "utf8"));
  const valid = {
    _about: {
      what: "Art log for one character in this story.",
      why: "No picture is lost or left in scratch.",
      how: "Add one row per picture and run the check.",
      next: "Fill in every shows line by eye."
    },
    schema_version: "character-art-log.v1",
    character: "lead-one",
    registry: "character-registry.json",
    folders: [],
    images: [
      {
        path: "art/lead-one/front-v1.png",
        date: "2026-11-29",
        made_by: "studio",
        shows: "Front view of lead-one in work outfit.",
        used_by: [],
        state: "reference",
        reference_slot: "turnarounds.base.front",
        outfit_id: "work-signature"
      }
    ]
  };
  assert.deepEqual(validate(schema, valid), []);
  const bad = structuredClone(valid);
  bad.images[0].outfit_id = "Bad Outfit Name!";
  assert.ok(validate(schema, bad).length > 0);
});

test("character-state-ledger schema accepts outfit_id on records", () => {
  const schema = JSON.parse(fs.readFileSync(path.resolve("schemas/character-state-ledger.v1.schema.json"), "utf8"));
  const valid = {
    schema_version: "character-state-ledger.v1",
    _about: {
      what: "State ledger for one story.",
      why: "Tracks feelings and outfits across scenes.",
      how: "Record entry and exit state per scene.",
      next: "Run the character state check."
    },
    records: [
      {
        character_id: "lead-one",
        outfit_id: "work-signature",
        scene_id: "scene-01",
        provenance: "confirmed",
        entry_state: {},
        exit_state: {}
      }
    ]
  };
  assert.deepEqual(validate(schema, valid), []);
});
