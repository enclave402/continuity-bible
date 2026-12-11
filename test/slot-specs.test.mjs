// What this is: Tests for the 21 art pack slot rules and checker.
// Why it exists: Makes sure bad slots and text flags fail closed.
// How to use it: Run node --test test/slot-specs.test.mjs.
// Next step: Add a test when a slot rule changes.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
  DEFAULT_SPECS_PATH,
  DEFAULT_SCHEMA_PATH,
  REQUIRED_SLOT_IDS,
  validateSlotSpecs,
  resolveSlotSpec,
} from "../scripts/check-slot-specs.mjs";
import { slotSpecFor } from "../scripts/character-spine.mjs";

function writeTempSpecs(data) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "slot-specs-"));
  const file = path.join(dir, "specs.json");
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
  return { dir, file };
}

test("canonical reference-pack-slot-specs.v1.json passes validation with all 21 required slots", () => {
  const res = validateSlotSpecs(DEFAULT_SPECS_PATH, DEFAULT_SCHEMA_PATH);
  assert.equal(res.ok, true, res.errors.join("\n"));
  assert.equal(res.requiredCount, 21);
  assert.equal(res.totalCount, 21);
  assert.equal(REQUIRED_SLOT_IDS.length, 21);
});

test("fails closed when a required slot_id is missing", () => {
  const data = JSON.parse(fs.readFileSync(DEFAULT_SPECS_PATH, "utf8"));
  data.slots = data.slots.filter((s) => s.slot_id !== "lineup");
  const { dir, file } = writeTempSpecs(data);
  const res = validateSlotSpecs(file, DEFAULT_SCHEMA_PATH);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("lineup: missing required canonical slot_id")));
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
});

test("fails closed on duplicate slot_id and allow_text === true with exact slot_id and field path", () => {
  const data = JSON.parse(fs.readFileSync(DEFAULT_SPECS_PATH, "utf8"));
  data.slots[0].allow_text = true;
  data.slots.push({ ...data.slots[0] });
  const { dir, file } = writeTempSpecs(data);
  const res = validateSlotSpecs(file, DEFAULT_SCHEMA_PATH);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("turnarounds.base.front.allow_text")));
  assert.ok(res.errors.some((e) => e.includes('turnarounds.base.front.slot_id: duplicate slot_id "turnarounds.base.front"')));
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
});

test("fails closed on bad aspect_ratio, hex colour, or min_width_px", () => {
  const data = JSON.parse(fs.readFileSync(DEFAULT_SPECS_PATH, "utf8"));
  data.slots[0].aspect_ratio = "wide";
  data.slots[0].background_hex = "gray";
  data.slots[0].min_width_px = 200;
  const { dir, file } = writeTempSpecs(data);
  const res = validateSlotSpecs(file, DEFAULT_SCHEMA_PATH);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes("turnarounds.base.front.aspect_ratio")));
  assert.ok(res.errors.some((e) => e.includes("turnarounds.base.front.background_hex")));
  assert.ok(res.errors.some((e) => e.includes("turnarounds.base.front.min_width_px")));
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
});

test("resolveSlotSpec matches canonical slot_id and cli_alias and rejects unknown slots", () => {
  assert.equal(resolveSlotSpec("turnarounds.base.front")?.cli_alias, "base:front");
  assert.equal(resolveSlotSpec("base:front")?.slot_id, "turnarounds.base.front");
  assert.equal(resolveSlotSpec("signature:back")?.slot_id, "turnarounds.signature.back");
  assert.equal(resolveSlotSpec("joy")?.slot_id, "expressions.joy");
  assert.equal(resolveSlotSpec("expressions.joy")?.cli_alias, "joy");
  assert.equal(resolveSlotSpec("hands")?.slot_id, "hands");
  assert.equal(resolveSlotSpec("lineup")?.slot_id, "lineup");
  assert.equal(resolveSlotSpec("invalid:slot"), null);
});

test("character-spine slotSpecFor resolves base, signature, expression, hands, and lineup specs", () => {
  assert.equal(slotSpecFor({ layer: "base", view: "front" })?.slot_id, "turnarounds.base.front");
  assert.equal(slotSpecFor({ layer: "work", view: "back" })?.slot_id, "turnarounds.signature.back");
  assert.equal(slotSpecFor({ expression: "fear" })?.slot_id, "expressions.fear");
  assert.equal(slotSpecFor({ sheet: "hands" })?.slot_id, "hands");
  assert.equal(slotSpecFor({ sheet: "lineup" })?.slot_id, "lineup");
});

test("CLI check-slot-specs.mjs exits 0 on valid specs and 1 on invalid specs", () => {
  const ok = spawnSync(process.execPath, ["scripts/check-slot-specs.mjs"], { encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /slot-specs: pass \(21 required slot\(s\), 21 total\)/);

  const data = JSON.parse(fs.readFileSync(DEFAULT_SPECS_PATH, "utf8"));
  data.slots[0].allow_text = true;
  const { dir, file } = writeTempSpecs(data);
  const bad = spawnSync(process.execPath, ["scripts/check-slot-specs.mjs", "--specs", file], { encoding: "utf8" });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /turnarounds\.base\.front\.allow_text/);
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
});
