/**
 * What this is: Tests for the garment topology rules in schemas, prompts, and checks.
 * Why it exists: Keeps garment topology clear so covered joints stay shut and bad art fails.
 * How to use it: Run `node --test test/garment-topology.test.mjs` or `npm test`.
 * Next step: Add more test cases if new joints or rules are added later.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { checkSpine, garmentTopologyConstraints, referencePrompt, validateGarmentTopology } from "../scripts/character-spine.mjs";
import { formatShot } from "../scripts/compile-shot.mjs";
import { buildGarmentTopologyQuestions, evaluateGarmentTopologyObservations, evaluateRubric } from "../scripts/gates/judge-rubric.mjs";
import { readJson, validate } from "../scripts/lib.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");

function readFixture(name) {
  const data = readJson(path.join(ROOT, "test/fixtures/garment-topology", name));
  const { _about, ...rest } = data;
  return rest;
}

test("garment_topology Python unit tests pass", () => {
  const res = spawnSync(
    "python3",
    ["-m", "unittest", "discover", "-s", "test", "-p", "test_garment_topology.py", "-v"],
    { cwd: ROOT, encoding: "utf8" },
  );
  assert.equal(res.status, 0, res.stderr || res.stdout);
  assert.match(`${res.stdout}\n${res.stderr}`, /\bOK\b/);
});

test("garment_topology schemas accept valid contracts and reject incomplete ones", () => {
  const contract = readFixture("yellow-tracksuit-contract.json");
  const v2Schema = readJson(path.join(ROOT, "schemas/character-registry.v2.schema.json"));
  const v1Schema = readJson(path.join(ROOT, "schemas/character-registry.v1.schema.json"));
  const wpSchema = readJson(path.join(ROOT, "schemas/wardrobe-and-props.v1.schema.json"));

  assert.deepEqual(validate(v2Schema.$defs.garment_topology, contract), []);
  assert.deepEqual(validate(v1Schema.$defs.garment_topology, contract), []);
  const wpProblems = validate(wpSchema, {
    characters: {
      hero: {
        outfits: {
          tracksuit: {
            layers: { top: "yellow jacket", bottom: "yellow pants" },
            garment_topology: contract,
          },
        },
      },
    },
  });
  assert.deepEqual(wpProblems, []);

  const badContract = { shoulder: "covered", elbow: "covered" };
  assert.ok(validate(v2Schema.$defs.garment_topology, badContract).length > 0);
  assert.ok(validate(v1Schema.$defs.garment_topology, badContract).length > 0);
});

test("character-spine checkSpine and referencePrompt enforce garment_topology", () => {
  const contract = readFixture("yellow-tracksuit-contract.json");
  const entry = {
    identity: { name: "Test Hero", kind: "person", stories: { story: "demo" } },
    spine: {
      identity: { born: "1995" },
      body: {
        height_cm: 170,
        heads_tall: 7.5,
        build: { somatotype: "mesomorph", lines: ["athletic build"] },
        skin: { monk_scale: 4, undertone: "warm", hex: "#c68642", lines: ["warm brown skin"] },
        hair: { type: "2B", hex: "#2b1d0e", lines: ["dark brown hair"] },
        eyes: { color: "brown", hex: "#4a3728", lines: ["brown eyes"] },
        face: ["oval face"],
      },
      base_figure: { layer: "underwear", hex: "#808080", pose: "A-pose", background_hex: "#e6e6e6" },
      wardrobe: [
        {
          id: "yellow-tracksuit",
          name: "Yellow Tracksuit",
          layers: ["yellow zip jacket", "yellow trousers"],
          palette_hex: ["#f2c94c"],
          garment_topology: contract,
        },
      ],
    },
  };

  const goodCheck = checkSpine("hero", entry, { root: ROOT, file: "character-registry.json" });
  assert.deepEqual(goodCheck.failures, []);

  const prompt = referencePrompt(entry, { layer: "yellow-tracksuit", view: "front" });
  assert.match(prompt, /Garment topology:/);
  assert.match(prompt, /elbow: covered by intact fabric across the joint/);
  assert.match(prompt, /wrist: exposed bare skin crosses the joint/);
  assert.match(prompt, /AVOID:.*opening at elbow.*cutout at knee/);

  const badEntry = structuredClone(entry);
  badEntry.spine.wardrobe[0].garment_topology = { shoulder: "covered" };
  const badCheck = checkSpine("hero", badEntry, { root: ROOT, file: "character-registry.json" });
  assert.ok(badCheck.failures.some((f) => f.includes("garment_topology")));
  assert.ok(validateGarmentTopology({ shoulder: "zipped" }).length > 0);
  assert.throws(() => garmentTopologyConstraints({ shoulder: "covered" }), /INVALID_GARMENT_TOPOLOGY/);
});

test("compile-shot formatShot emits TOPOLOGY and covered-joint AVOID tokens", () => {
  const contract = readFixture("yellow-tracksuit-contract.json");
  const shotOut = formatShot(
    { slug: "s1", location: "gym", time_of_day: "morning", place: { look: "bright gym" } },
    {
      id: "1",
      size: "medium",
      props: [],
      changes: [],
      in_shot: ["hero"],
      characters: [
        {
          id: "hero",
          holding: [],
          state: { outfit: "yellow-tracksuit", wardrobe: { top: "yellow jacket", bottom: "yellow trousers" }, hair: "", accessories: [], marks: [] },
        },
      ],
    },
    {
      names: { resolveTokens: (t) => String(t).replace(/\{\{([^}]+)\}\}/g, "$1") },
      story: "demo",
      surface: {},
      characters: { hero: { name: "Hero" } },
      outfits: {
        hero: {
          outfits: {
            "yellow-tracksuit": {
              name: "Yellow Tracksuit",
              layers: { top: "yellow jacket", bottom: "yellow trousers" },
              garment_topology: contract,
              negative_tokens: [],
            },
          },
        },
      },
    },
  );

  assert.match(shotOut.block, /TOPOLOGY:/);
  assert.ok(shotOut.avoid.includes("opening at elbow"));
  assert.ok(shotOut.avoid.includes("cutout at knee"));
  assert.ok(!shotOut.avoid.includes("opening at wrist"));
});

test("judge-rubric garment_topology questions and observations fail closed on covered-joint openings", () => {
  const contract = readFixture("yellow-tracksuit-contract.json");
  const goodObs = readFixture("yellow-tracksuit-good.json");
  const badObs = readFixture("yellow-tracksuit-bad.json");

  assert.equal(evaluateGarmentTopologyObservations({ topology: contract, observation: goodObs }).ok, true);
  const badEval = evaluateGarmentTopologyObservations({ topology: contract, observation: badObs });
  assert.equal(badEval.ok, false);
  assert.ok(badEval.fails.some((f) => f.includes("elbow") && f.includes("covered joint opening")));

  const missingEval = evaluateGarmentTopologyObservations({ topology: contract, observation: { shoulder: "intact" } });
  assert.equal(missingEval.ok, false);
  assert.ok(missingEval.fails.some((f) => f.includes("missing observation (fail closed)")));

  const questions = buildGarmentTopologyQuestions({
    characterId: "hero",
    outfitId: "yellow-tracksuit",
    topology: contract,
  });
  const rubricSchema = readJson(path.join(ROOT, "schemas/judge-rubric.schema.json"));
  assert.deepEqual(validate(rubricSchema, { questions }), []);

  const passRubric = evaluateRubric({
    questions,
    answers: {
      "hero.yellow-tracksuit.topology.shoulder": "yes",
      "hero.yellow-tracksuit.topology.elbow": "yes",
      "hero.yellow-tracksuit.topology.wrist": "yes",
      "hero.yellow-tracksuit.topology.knee": "yes",
    },
  });
  assert.equal(passRubric.ok, true);

  const failCutout = evaluateRubric({
    questions,
    answers: {
      "hero.yellow-tracksuit.topology.shoulder": "yes",
      "hero.yellow-tracksuit.topology.elbow": "no",
      "hero.yellow-tracksuit.topology.wrist": "yes",
      "hero.yellow-tracksuit.topology.knee": "yes",
    },
  });
  assert.equal(failCutout.ok, false);
  assert.equal(failCutout.fails[0].id, "hero.yellow-tracksuit.topology.elbow");

  const failNotVisible = evaluateRubric({
    questions,
    answers: {
      "hero.yellow-tracksuit.topology.shoulder": "yes",
      "hero.yellow-tracksuit.topology.elbow": "not_visible",
      "hero.yellow-tracksuit.topology.wrist": "yes",
      "hero.yellow-tracksuit.topology.knee": "yes",
    },
  });
  assert.equal(failNotVisible.ok, false);
});
