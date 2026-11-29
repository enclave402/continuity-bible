// What this is: proof for the version 1 to version 2 character registry migration.
// Why it exists: identity must move once, old facts must not be guessed, and a second run must be harmless.
// How to use it: run `node --test test/character-registry-migration.test.mjs`.
// Next step: use the command on a real registry, review its TODO and pending list, then fill canon gaps.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { migrateRegistry } from "../scripts/migrate-character-registry.mjs";

const oldEntry = () => ({
  name: "Ida",
  full_name: "Ida North",
  kind: "person",
  story: "sample",
  also_in: ["other"],
  role: "repairer",
  forms: { short: "Ida" },
  pronouns: { subject: "she", object: "her", possessive: "her", source: "CANON.md" },
  aliases: ["I. North"],
  born: 1988,
  height: { cm: 168, ratio: "7.5-heads-tall" },
  turnaround: { front: "art/front.png", back: "art/back.png", notes: "old note" },
  ages: { "2026": 38 },
  model_sheet: { face: ["round face"], sources: ["CANON.md"] },
  prompt_tokens: ["repairer"],
});

const oldRegistry = () => ({
  $schema: "./scripts/character-registry.v1.schema.json",
  registry_version: 1,
  spine_policy: { required_for: ["person"] },
  characters: { "ida-north": oldEntry() },
});

test("moves identity and old spine fields without inventing facts", () => {
  const result = migrateRegistry(oldRegistry());
  const e = result.registry.characters["ida-north"];
  assert.equal(result.registry.registry_version, 2);
  assert.equal(e.identity.name, "Ida");
  assert.equal(e.identity.kind, "person");
  assert.deepEqual(e.identity.stories, { story: "sample", also_in: ["other"] });
  assert.equal(e.spine.identity.born, "1988");
  assert.equal(e.spine.body.height_cm, 168);
  assert.equal(e.spine.body.heads_tall, 7.5);
  assert.equal(e.spine.reference_pack.turnarounds.base.front.image, "art/front.png");
  assert.equal(e.spine.reference_pack.turnarounds.base.front.status, "draft");
  assert.equal(e.spine.reference_pack.turnarounds.base.back.image, "art/back.png");
  assert.ok(e.identity.todo.includes("ages: removed; derive age from spine.identity.born and the story year"));
  assert.ok(e.identity.todo.some((line) => line.startsWith("model_sheet: move to")));
  assert.deepEqual(e.legacy.model_sheet, oldEntry().model_sheet);
  assert.deepEqual(e.legacy.prompt_tokens, ["repairer"]);
  assert.equal(e.name, undefined);
  assert.equal(e.story, undefined);
});

test("entries without a spine are placed on the pending list", () => {
  const registry = oldRegistry();
  delete registry.characters["ida-north"].born;
  delete registry.characters["ida-north"].height;
  delete registry.characters["ida-north"].turnaround;
  const result = migrateRegistry(registry);
  const e = result.registry.characters["ida-north"];
  assert.equal(e.spine, undefined);
  assert.match(result.registry.spine_policy.pending["ida-north"], /no v1 spine existed/);
  assert.ok(e.identity.todo.includes("spine: build the full character spine from canon before this entry is used"));
});

test("migration is idempotent", () => {
  const once = migrateRegistry(oldRegistry()).registry;
  const twice = migrateRegistry(once);
  assert.deepEqual(twice.registry, once);
  assert.deepEqual(twice.changes, []);
  assert.equal(twice.idempotent, true);
});

test("the CLI defaults to dry run and writes only to an explicit destination", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "registry-migration-"));
  const input = path.join(dir, "old.json");
  const output = path.join(dir, "new.json");
  fs.writeFileSync(input, JSON.stringify(oldRegistry()));
  const dry = spawnSync(process.execPath, ["scripts/migrate-character-registry.mjs", "--input", input], { encoding: "utf8" });
  assert.equal(dry.status, 0, dry.stderr);
  assert.match(dry.stdout, /dry run: no file written/);
  assert.equal(fs.existsSync(output), false);
  const write = spawnSync(process.execPath, ["scripts/migrate-character-registry.mjs", "--input", input, "--output", output], { encoding: "utf8" });
  assert.equal(write.status, 0, write.stderr);
  assert.equal(JSON.parse(fs.readFileSync(output, "utf8")).registry_version, 2);
});
