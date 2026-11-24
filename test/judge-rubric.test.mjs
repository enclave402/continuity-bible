/**
 * judge-rubric.test.mjs: unit tests for the generic judge rubric contract.
 *
 * What this is: tests for the judge rubric and foreign item questions builder.
 * Why it exists: judge evaluations and atomic item questions must stay sound across repos.
 * How to use it: run node --test test/judge-rubric.test.mjs.
 * Next step: add a case here when the rubric contract gains a new rule.
 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  ALLOWED_ANSWERS,
  buildForeignItemQuestions,
  buildSceneQuestions,
  isCurrent,
  evaluateRubric,
} from "../scripts/gates/judge-rubric.mjs";
import { validate } from "../scripts/lib.mjs";

const schema = JSON.parse(
  fs.readFileSync(path.resolve("schemas/judge-rubric.schema.json"), "utf8")
);

const sampleConfig = {
  id: "foreign_item",
  layer: "signature_locks",
  expect: "no",
  allow_not_visible: true,
  text: "Does the image show foreign item: {item}?",
  generic_nouns: ["boots", "plain belt", "scarf"],
  generic_max_words: 2,
};

test("schema validates a compliant judge rubric document", () => {
  const sampleDoc = {
    _about: {
      what: "A sample judge rubric file.",
      why: "It shows how to structure rubric questions and rules.",
      how: "Pass it to the rubric evaluator.",
      next: "Run the judge checks.",
    },
    questions: [
      {
        id: "q_lead_presence",
        layer: "identity",
        expect: "yes",
        allow_not_visible: false,
        text: "Is the character present in the frame?",
      },
      {
        id: "q_foreign_item_1",
        layer: "signature_locks",
        expect: "no",
        allow_not_visible: true,
        parent: "q_lead_presence",
        text: "Does the frame contain foreign item: silver locket?",
      },
    ],
    answers: {
      q_lead_presence: "yes",
      q_foreign_item_1: "no",
    },
    policy: {
      identity: "hard",
      signature_locks: "hard",
    },
    foreign_items: sampleConfig,
  };

  const problems = validate(schema, sampleDoc);
  assert.deepEqual(problems, []);
});

test("allowed answer vocabulary covers standard choices", () => {
  assert.deepEqual(ALLOWED_ANSWERS, ["yes", "no", "unsure", "not_visible"]);
});

// (1) atomic 1-item-per-question emission for distinct lock items
test("buildForeignItemQuestions emits one atomic question per lock item", () => {
  const owners = ["lead_alpha"];
  const itemsByOwner = {
    lead_alpha: ["bronze medallion"],
    lead_beta: ["emerald signet ring", "sapphire brooch"],
  };

  const { questions, skipped } = buildForeignItemQuestions({
    owners,
    itemsByOwner,
    foreignConfig: sampleConfig,
  });

  assert.equal(questions.length, 2);
  assert.equal(questions[0].id, "foreign_item_emerald-signet-ring");
  assert.equal(questions[0].text, "Does the image show foreign item: emerald signet ring?");
  assert.equal(questions[0].layer, "signature_locks");
  assert.equal(questions[0].expect, "no");
  assert.equal(questions[0].allow_not_visible, true);

  assert.equal(questions[1].id, "foreign_item_sapphire-brooch");
  assert.equal(questions[1].text, "Does the image show foreign item: sapphire brooch?");
  assert.equal(questions[1].layer, "signature_locks");
  assert.equal(questions[1].expect, "no");

  assert.equal(skipped.length, 0);
});

// (2) plain/generic items matching config generic_nouns within generic_max_words are excluded from questions AND explicitly reported in skipped
test("plain generic items within generic_max_words are excluded from questions and reported in skipped", () => {
  const owners = ["lead_one"];
  const itemsByOwner = {
    lead_two: [
      "boots",
      "plain belt",
      "dragon crest signet ring",
      "scarf",
      "ancient silver key",
    ],
  };

  const { questions, skipped } = buildForeignItemQuestions({
    owners,
    itemsByOwner,
    foreignConfig: sampleConfig,
  });

  assert.equal(questions.length, 2);
  assert.equal(questions[0].item, "dragon crest signet ring");
  assert.equal(questions[1].item, "ancient silver key");

  assert.equal(skipped.length, 3);
  assert.equal(skipped[0].item, "boots");
  assert.match(skipped[0].why, /matches generic noun "boots"/);
  assert.equal(skipped[1].item, "plain belt");
  assert.match(skipped[1].why, /matches generic noun "plain belt"/);
  assert.equal(skipped[2].item, "scarf");
  assert.match(skipped[2].why, /matches generic noun "scarf"/);
});

// (3) parent-question failure marks dependent child questions skipped (no cascading failure)
test("parent-question failure marks dependent child questions skipped", () => {
  const questions = [
    {
      id: "q_person_visible",
      layer: "presence",
      expect: "yes",
      allow_not_visible: false,
      parent: null,
      text: "Is the subject visible in the frame?",
    },
    {
      id: "q_hair_style",
      layer: "hair",
      expect: "yes",
      allow_not_visible: true,
      parent: "q_person_visible",
      text: "Does the subject have short curls?",
    },
    {
      id: "q_earring",
      layer: "jewelry",
      expect: "no",
      allow_not_visible: true,
      parent: "q_hair_style",
      text: "Is the subject wearing hoop earrings?",
    },
  ];

  const answers = {
    q_person_visible: "no",
    q_hair_style: "no",
    q_earring: "no",
  };

  const policy = {
    presence: "hard",
    hair: "hard",
    jewelry: "warn",
  };

  const result = evaluateRubric({ questions, answers, policy });

  assert.equal(result.ok, false);
  assert.equal(result.fails.length, 1);
  assert.equal(result.fails[0].id, "q_person_visible");
  assert.equal(result.warns.length, 0);

  assert.equal(result.skipped.length, 2);
  assert.equal(result.skipped[0].id, "q_hair_style");
  assert.match(result.skipped[0].why, /Parent question "q_person_visible" did not pass/);
  assert.equal(result.skipped[1].id, "q_earring");
  assert.match(result.skipped[1].why, /Parent question "q_hair_style" did not pass/);
});

// (4) unsure always fails, not_visible skips only when allow_not_visible: true and fails when false
test("unsure always fails and not_visible skips only when allowed", () => {
  const questions = [
    {
      id: "q_unsure_test",
      layer: "locks",
      expect: "no",
      allow_not_visible: true,
      text: "Is the foreign object present?",
    },
    {
      id: "q_not_vis_allowed",
      layer: "locks",
      expect: "no",
      allow_not_visible: true,
      text: "Is the badge visible?",
    },
    {
      id: "q_not_vis_forbidden",
      layer: "face",
      expect: "yes",
      allow_not_visible: false,
      text: "Is the face clearly visible?",
    },
    {
      id: "q_warn_layer",
      layer: "background",
      expect: "yes",
      allow_not_visible: false,
      text: "Is the backdrop outdoor lighting?",
    },
  ];

  const answers = {
    q_unsure_test: "unsure",
    q_not_vis_allowed: "not_visible",
    q_not_vis_forbidden: "not_visible",
    q_warn_layer: "no",
  };

  const policy = {
    locks: "hard",
    face: "hard",
    background: "warn",
  };

  const result = evaluateRubric({ questions, answers, policy });

  assert.equal(result.ok, false);

  const unsureFail = result.fails.find((f) => f.id === "q_unsure_test");
  assert.ok(unsureFail, "unsure answer must be in fails");
  assert.match(unsureFail.why, /unsure always fails/);

  const notVisSkipped = result.skipped.find((s) => s.id === "q_not_vis_allowed");
  assert.ok(notVisSkipped, "not_visible with allow_not_visible=true must skip");

  const notVisFail = result.fails.find((f) => f.id === "q_not_vis_forbidden");
  assert.ok(notVisFail, "not_visible with allow_not_visible=false must fail");
  assert.match(notVisFail.why, /allow_not_visible is false/);

  const warnItem = result.warns.find((w) => w.id === "q_warn_layer");
  assert.ok(warnItem, "warn layer failure must be in warns");
});

// (5) missing/invalid rubric config fails loudly
test("missing or invalid rubric config fails loudly", () => {
  assert.throws(
    () => buildForeignItemQuestions(),
    /missing foreignConfig/
  );

  assert.throws(
    () => buildForeignItemQuestions({ foreignConfig: {} }),
    /missing required config field/
  );

  assert.throws(
    () =>
      buildForeignItemQuestions({
        foreignConfig: { id: "test", layer: "locks", expect: "no", text: "{item}" },
      }),
    /missing required config field/
  );

  assert.throws(
    () =>
      buildForeignItemQuestions({
        foreignConfig: { ...sampleConfig, generic_nouns: "not-an-array" },
      }),
    /invalid generic_nouns/
  );

  assert.throws(
    () =>
      buildForeignItemQuestions({
        foreignConfig: { ...sampleConfig, generic_max_words: "five" },
      }),
    /invalid generic_max_words/
  );

  assert.throws(
    () =>
      buildForeignItemQuestions({
        foreignConfig: sampleConfig,
        owners: null,
        itemsByOwner: {},
      }),
    /missing or invalid owners/
  );

  assert.throws(
    () =>
      buildForeignItemQuestions({
        foreignConfig: sampleConfig,
        owners: ["lead_1"],
        itemsByOwner: null,
      }),
    /missing or invalid itemsByOwner/
  );

  assert.throws(
    () => evaluateRubric({ questions: null, answers: {} }),
    /invalid questions array/
  );

  assert.throws(
    () => evaluateRubric({ questions: [], answers: null }),
    /invalid answers object/
  );
});

const sceneConfig = {
  present_text: "Is the character in the picture?",
  line_text: "Is this true of the character: {line}?",
  never_text: "Does the picture show this on the character: {line}?",
};
const sceneEntry = {
  ages: { 2000: 25, 2035: 60 },
  model_sheet: {
    face: ["round face"],
    skin: "unknown",
    hair: ["short hair"],
    never: ["red scarf"],
    by_age: [
      { field: "hair", line: "dark hair", to_age: 40 },
      { field: "hair", line: "grey hair", from_age: 41 },
    ],
    signature_items: [{ name: "ring" }],
  },
};

test("buildSceneQuestions: age 25 and age 60 get different age lines", () => {
  const young = buildSceneQuestions({ characterId: "c1", entry: sceneEntry, scene: { story_year: 2000 }, sceneId: "s1", config: sceneConfig });
  const old = buildSceneQuestions({ characterId: "c1", entry: sceneEntry, scene: { story_year: 2035 }, sceneId: "s1", config: sceneConfig });
  assert.ok(young.questions.some((q) => q.text.includes("dark hair")));
  assert.ok(!young.questions.some((q) => q.text.includes("grey hair")));
  assert.ok(old.questions.some((q) => q.text.includes("grey hair")));
  assert.ok(!old.questions.some((q) => q.text.includes("dark hair")));
  assert.ok(young.skipped.some((s) => s.why === "age out of range"));
});

test("buildSceneQuestions: unknown year skips age lines but keeps always lines", () => {
  const r = buildSceneQuestions({ characterId: "c1", entry: sceneEntry, scene: {}, sceneId: "s1", config: sceneConfig });
  assert.ok(r.questions.some((q) => q.id === "c1.face.0"));
  assert.ok(!r.questions.some((q) => q.id.includes("by_age")));
  assert.equal(r.skipped.filter((s) => s.why === "age unknown").length, 2);
  assert.ok(r.skipped.some((s) => s.field === "skin"));
});

test("buildSceneQuestions: parent first, never expects no, ids numbered, no signature items", () => {
  const r = buildSceneQuestions({ characterId: "c1", entry: sceneEntry, scene: { story_year: 2000 }, sceneId: "s1", config: sceneConfig });
  assert.equal(r.questions[0].id, "c1.present");
  assert.equal(r.questions[0].expect, "yes");
  const never = r.questions.find((q) => q.id === "c1.never.0");
  assert.equal(never.expect, "no");
  assert.equal(never.parent, "c1.present");
  assert.ok(r.questions.some((q) => q.id === "c1.by_age.0"));
  assert.ok(!r.questions.some((q) => q.text.includes("ring")));
});

test("buildSceneQuestions: missing config text and missing age end throw", () => {
  assert.throws(
    () => buildSceneQuestions({ characterId: "c1", entry: sceneEntry, scene: {}, sceneId: "s1", config: { present_text: "x", line_text: "y" } }),
    /never_text/
  );
  const bad = { model_sheet: { by_age: [{ field: "hair", line: "dark hair" }] } };
  assert.throws(
    () => buildSceneQuestions({ characterId: "c1", entry: bad, scene: {}, sceneId: "s1", config: sceneConfig }),
    /no age end/
  );
});

test("buildSceneQuestions: does not change its input and fits the rubric schema", () => {
  const before = JSON.stringify(sceneEntry);
  const r = buildSceneQuestions({ characterId: "c1", entry: sceneEntry, scene: { story_year: 2000 }, sceneId: "s1", config: sceneConfig });
  assert.equal(JSON.stringify(sceneEntry), before);
  const errors = validate(schema, { questions: r.questions });
  assert.deepEqual(errors, []);
});

const buildFor = (entry, sceneId = "s1", config = sceneConfig) =>
  buildSceneQuestions({ characterId: "c1", entry, scene: { story_year: 2000 }, sceneId, config }).questions;

test("buildSceneQuestions: missing sceneId throws", () => {
  assert.throws(
    () => buildSceneQuestions({ characterId: "c1", entry: sceneEntry, scene: {}, config: sceneConfig }),
    /sceneId/
  );
});

test("source: has four values, and key order does not change the hash", () => {
  const a = buildFor(sceneEntry);
  const reordered = JSON.parse(JSON.stringify(sceneEntry));
  reordered.model_sheet = Object.fromEntries(Object.entries(reordered.model_sheet).reverse());
  const b = buildFor(reordered);
  assert.deepEqual(a[0].source, { card_path: "model_sheet", card_sha256: a[0].source.card_sha256, scene_id: "s1", template_id: "present_text" });
  assert.equal(a[0].source.card_sha256, b[0].source.card_sha256);
  assert.equal(a.find((q) => q.id === "c1.face.0").source.card_path, "model_sheet.face[0]");
  assert.equal(a.find((q) => q.id === "c1.never.0").source.template_id, "never_text");
  assert.equal(a.find((q) => q.id === "c1.by_age.0").source.card_path, "model_sheet.by_age[0]");
});

test("source: a changed line changes the hash", () => {
  const changed = JSON.parse(JSON.stringify(sceneEntry));
  changed.model_sheet.face = ["long face"];
  assert.notEqual(buildFor(sceneEntry)[0].source.card_sha256, buildFor(changed)[0].source.card_sha256);
});

test("isCurrent: true when same, false when any of the five values differs or id is missing", () => {
  const old = buildFor(sceneEntry);
  const q = old.find((x) => x.id === "c1.face.0");
  assert.equal(isCurrent(q, buildFor(sceneEntry)), true);
  const changedCard = JSON.parse(JSON.stringify(sceneEntry));
  changedCard.model_sheet.skin = ["warm skin"];
  assert.equal(isCurrent(q, buildFor(changedCard)), false);
  assert.equal(isCurrent(q, buildFor(sceneEntry, "s2")), false);
  assert.equal(isCurrent(q, buildFor(sceneEntry, "s1", { ...sceneConfig, line_text: "Different {line}?" })), false);
  const movedPath = { ...q, source: { ...q.source, card_path: "model_sheet.face[1]" } };
  assert.equal(isCurrent(movedPath, buildFor(sceneEntry)), false);
  const movedTemplate = { ...q, source: { ...q.source, template_id: "other" } };
  assert.equal(isCurrent(movedTemplate, buildFor(sceneEntry)), false);
  assert.equal(isCurrent({ ...q, id: "c1.face.9" }, buildFor(sceneEntry)), false);
});

test("source: made questions fit the rubric schema", () => {
  assert.deepEqual(validate(schema, { questions: buildFor(sceneEntry) }), []);
});
