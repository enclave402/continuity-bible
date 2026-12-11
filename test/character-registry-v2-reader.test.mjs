// What this is: tests for the v1 and v2 character registry reader.
// Why it exists: the reader must work on old flat files and new v2 files.
// How to use it: run node --test test/character-registry-v2-reader.test.mjs.
// Next step: run npm run verify to check all rules.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadNames, atomicLabels, normalizeEntry } from "../scripts/names.mjs";
import { checkRegistry, loadRegistry } from "../scripts/lib.mjs";

function makeTempStory(registry, scenes) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "v2-reader-"));
  fs.writeFileSync(path.join(dir, "character-registry.json"), JSON.stringify(registry, null, 2));
  if (scenes) {
    fs.writeFileSync(path.join(dir, "scenes.json"), JSON.stringify(scenes, null, 2));
  }
  return dir;
}

const v1Fixture = () => ({
  $schema: "./schemas/character-registry.v1.schema.json",
  registry_version: 1,
  surfaces: [{ file: "scenes.json", type: "scenes", story: "main-story" }],
  characters: {
    "sam-hayes": {
      name: "Sam",
      full_name: "Samantha Hayes",
      kind: "person",
      story: "main-story",
      also_in: ["side-story"],
      role: "lead",
      forms: { formal: "Samantha", surname: "Hayes" },
      pronouns: { subject: "she", object: "her", possessive: "her", possessive_pronoun: "hers", reflexive: "herself", source: "scenes.json" },
      aliases: ["Sam Hayes"],
      retired: ["Sammy"],
    },
    "sam-watch": {
      name: "Art Deco tonneau watch",
      kind: "prop",
      story: "main-story",
      role: "prop",
    },
  },
});

const v2Fixture = () => ({
  $schema: "./schemas/character-registry.v2.schema.json",
  registry_version: 2,
  spine_policy: { required_for: ["person"], pending: {} },
  surfaces: [{ file: "scenes.json", type: "scenes", story: "main-story" }],
  characters: {
    "sam-hayes": {
      identity: {
        name: "Sam",
        full_name: "Samantha Hayes",
        kind: "person",
        stories: { story: "main-story", also_in: ["side-story"] },
        role: "lead",
        forms: { formal: "Samantha", surname: "Hayes" },
        pronouns: { subject: "she", object: "her", possessive: "her", possessive_pronoun: "hers", reflexive: "herself" },
        aliases: ["Sam Hayes"],
        retired: ["Sammy"],
      },
      spine: {
        identity: { born: "unknown" },
        body: { face: ["dark eyes"] },
        marks: [{ description: "small freckle" }, { description: "faint scar" }],
      },
      derived: {
        forms: { face: "dark eyes." },
        prompt_tokens: ["dark eyes"],
        negative_tokens: ["smartwatch"],
      },
    },
    "mystery-extra": {
      identity: {
        name: "Night Clerk",
        kind: "person",
        stories: { story: "main-story" },
        pronouns: "unknown",
        generic: true,
        prose_only: true,
      },
      spine: {
        identity: { born: "unknown" },
        body: { face: ["unknown"] },
      },
    },
    "sam-watch": {
      identity: {
        name: "Art Deco tonneau watch",
        kind: "prop",
        stories: { story: "main-story" },
        role: "prop",
      },
      spine: {
        owner: "sam-hayes",
        body: { face: ["gold tonneau watch"] },
      },
    },
  },
});

const sampleScenes = () => ({
  scenes: {
    "opening": {
      characters: ["{{sam-hayes}}"],
      props: ["sam-watch"],
      text: "{{sam-hayes:formal}} {{sam-hayes:surname}} checked {{sam-hayes:possessive}} {{sam-watch}} with dark eyes.",
    },
  },
});

test("v1 fixture resolves tokens and passes checkRegistry", () => {
  const dir = makeTempStory(v1Fixture(), sampleScenes());
  const names = loadNames(dir);
  assert.equal(names.resolveTokens("{{sam-hayes}} {{sam-hayes:surname}} ({{sam-hayes:subject}})", "main-story"), "Sam Hayes (she)");
  const report = checkRegistry(loadRegistry(path.join(dir, "character-registry.json")));
  assert.deepEqual(report.failures, []);
});

test("v2 fixture resolves identity forms, derived forms, pronouns, props, and unknown sentinels cleanly", () => {
  const dir = makeTempStory(v2Fixture(), sampleScenes());
  const names = loadNames(dir);
  assert.equal(names.nameOf("sam-hayes"), "Sam");
  assert.equal(names.nameOf("sam-watch"), "Art Deco tonneau watch");
  assert.equal(names.resolveTokens("{{sam-hayes:formal}} {{sam-hayes:surname}} ({{sam-hayes:subject}})", "main-story"), "Samantha Hayes (she)");
  assert.equal(names.resolveTokens("{{sam-hayes:face}}", "main-story"), "dark eyes.");

  // derived.forms must not pollute atomicLabels, while identity labels and props are tracked
  const { list } = atomicLabels(v2Fixture().characters);
  const labels = list.map(([label]) => label);
  assert.ok(labels.includes("Sam"));
  assert.ok(labels.includes("Samantha"));
  assert.ok(labels.includes("Art Deco tonneau watch"));
  assert.equal(labels.includes("dark eyes."), false);

  const report = checkRegistry(loadRegistry(path.join(dir, "character-registry.json")));
  assert.deepEqual(report.failures, []);
  assert.ok(report.gaps.some((g) => g.includes("mystery-extra.pronouns is unknown")));
});

test("v2 checkRegistry still catches retired names and v2 schema violations", () => {
  const badScenes = sampleScenes();
  badScenes.scenes.opening.text = "Sammy walked in.";
  const dir = makeTempStory(v2Fixture(), badScenes);
  const report = checkRegistry(loadRegistry(path.join(dir, "character-registry.json")));
  assert.ok(report.failures.some((f) => f.includes('retired name "Sammy"')));

  const badReg = v2Fixture();
  delete badReg.characters["sam-hayes"].identity.stories;
  const dir2 = makeTempStory(badReg, sampleScenes());
  const report2 = checkRegistry(loadRegistry(path.join(dir2, "character-registry.json")));
  assert.ok(report2.failures.some((f) => f.includes("missing stories")));
});

test("normalizeEntry leaves v1 flat entries unchanged and flattens v2 entries", () => {
  const v1 = v1Fixture().characters["sam-hayes"];
  assert.equal(normalizeEntry(v1), v1);
  const v2 = normalizeEntry(v2Fixture().characters["sam-hayes"]);
  assert.equal(v2.name, "Sam");
  assert.equal(v2.story, "main-story");
  assert.deepEqual(v2.also_in, ["side-story"]);
  assert.equal(v2.forms.surname, "Hayes");
  assert.equal(v2.spine.identity.born, "unknown");
});

test("v2 schema validates spine.body.somatotype, spine.body.somatotype_rating, and spine.anatomy.front_bulge", () => {
  const okReg = v2Fixture();
  okReg.characters["sam-hayes"].spine.body.somatotype = "mesomorph";
  okReg.characters["sam-hayes"].spine.body.somatotype_rating = [2.5, 5.0, 2.0];
  okReg.characters["sam-hayes"].spine.anatomy = { front_bulge: false };
  const dirOk = makeTempStory(okReg, sampleScenes());
  const okReport = checkRegistry(loadRegistry(path.join(dirOk, "character-registry.json")));
  assert.deepEqual(okReport.failures, []);
  assert.ok(!okReport.gaps.some((g) => g.includes("front_bulge")), "front_bulge never surfaces as a gap or blocker");

  const badReg = v2Fixture();
  badReg.characters["sam-hayes"].spine.body.somatotype = "athletic";
  badReg.characters["sam-hayes"].spine.body.somatotype_rating = [2, 5];
  badReg.characters["sam-hayes"].spine.anatomy = { front_bulge: "yes" };
  const dirBad = makeTempStory(badReg, sampleScenes());
  const badOut = checkRegistry(loadRegistry(path.join(dirBad, "character-registry.json"))).failures.join("\n");
  assert.match(badOut, /somatotype/);
  assert.match(badOut, /somatotype_rating/);
  assert.match(badOut, /front_bulge/);
});
