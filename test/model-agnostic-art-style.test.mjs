/**
 * What this is: Tests for the model-agnostic art style documents, rules and Jev gate.
 * Why it exists: Every framework rule must have a test that proves it stays true over time.
 * How to use it: Run node --test test/model-agnostic-art-style.test.mjs to run these checks.
 * Next step: Run npm test to verify the full test suite.
 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fkGrade } from "../scripts/reading-grade.mjs";
import {
  JEV_ART_QUALITY_QUESTIONS,
  evaluateQualityGate,
  buildJevAskPayload
} from "../scripts/jev-art-eval.mjs";

const ROOT = path.resolve(new URL(import.meta.url).pathname, "../..");

test("concept page exists, has schema.org JSON-LD and reads at grade <= 8.0", () => {
  const file = path.join(ROOT, "docs/4-explanation/concepts/MODEL-AGNOSTIC-ART-STYLE.md");
  assert.ok(fs.existsSync(file), "Concept file must exist");
  const content = fs.readFileSync(file, "utf8");

  // Front matter check
  assert.match(content, /doc_id:\s*concept-model-agnostic-art-style/);
  assert.match(content, /diataxis_mode:\s*understand/);

  // Amnesiac header lines
  const lines = [
    content.match(/\*\*What it is:\*\*\s*(.+)/)?.[1] || "",
    content.match(/\*\*Why it matters:\*\*\s*(.+)/)?.[1] || "",
    content.match(/\*\*The rule here:\*\*\s*(.+)/)?.[1] || "",
    content.match(/\*\*How to use it:\*\*\s*(.+)/)?.[1] || ""
  ].filter(Boolean);
  assert.equal(lines.length, 4, "Must have all 4 amnesiac header lines");

  const headerText = lines.join(" ");
  const grade = fkGrade(headerText);
  assert.ok(grade !== null && grade <= 8.0, `Header FK grade must be <= 8.0, got ${grade}`);

  // Schema.org DefinedTerm
  assert.match(content, /"@type":\s*"DefinedTerm"/);
  assert.match(content, /"name":\s*"Model-agnostic art style"/);

  // Connected concepts
  assert.match(content, /TWO-MASTERS\.md/);
  assert.match(content, /GOLDEN-SET\.md/);
  assert.match(content, /ON-MODEL-CHECK\.md/);
  assert.match(content, /SECOND-CHECKER\.md/);
});

test("reference SSOT defines 3-slot matrix, vocabulary lock, and spatial magnet law", () => {
  const file = path.join(ROOT, "docs/3-reference/MODEL-AGNOSTIC-ART-STYLE-TRANSFER-SSOT.md");
  assert.ok(fs.existsSync(file), "Reference SSOT file must exist");
  const content = fs.readFileSync(file, "utf8");

  // Front matter
  assert.match(content, /doc_id:\s*ref-model-agnostic-art-style-transfer-ssot/);
  assert.match(content, /diataxis_mode:\s*reference/);

  // 3-slot architecture
  assert.match(content, /Scene Atmosphere Anchor/i);
  assert.match(content, /Subject A Biometric Anchor/i);
  assert.match(content, /Subject B Biometric Anchor/i);

  // Vocabulary lock: banned tokens
  assert.match(content, /comic book/i);
  assert.match(content, /graphic novel/i);
  assert.match(content, /ink linework|line art/i);
  assert.match(content, /cel-shaded/i);

  // Materiality tokens
  assert.match(content, /cinematic 35mm film still/i);
  assert.match(content, /tactile heavy wool/i);
  assert.match(content, /chiaroscuro/i);

  // Spatial Magnet Law & In-Context Veto
  assert.match(content, /Spatial Magnet Law/i);
  assert.match(content, /In-Context Surgical Error Overrides/i);

  // Jev System One Quality Gate
  assert.match(content, /jev-system-one/i);
});

test("how-to guide contains 5 calibration steps and reads at grade <= 8.0", () => {
  const file = path.join(ROOT, "docs/2-how-to/HOW-TO-EMULATE-ART-STYLES-ACROSS-MODELS.md");
  assert.ok(fs.existsSync(file), "How-To file must exist");
  const content = fs.readFileSync(file, "utf8");

  assert.match(content, /doc_id:\s*how-to-emulate-art-styles-across-models/);
  assert.match(content, /diataxis_mode:\s*solve/);

  // Step headings
  assert.match(content, /Step 1:\s*Select the Three Golden Reference Anchors/i);
  assert.match(content, /Step 2:\s*Strip Banned Styling Words/i);
  assert.match(content, /Step 3:\s*Enforce the Spatial Magnet and Laterality Constraints/i);
  assert.match(content, /Step 4:\s*Run the Jev 5-Point Quality Gate/i);
  assert.match(content, /Step 5:\s*Dial Physical Materiality Tokens/i);

  // Amnesiac header
  const lines = [
    content.match(/\*\*What this is:\*\*\s*(.+)/)?.[1] || "",
    content.match(/\*\*Why it exists:\*\*\s*(.+)/)?.[1] || "",
    content.match(/\*\*How to use it:\*\*\s*(.+)/)?.[1] || ""
  ].filter(Boolean);
  const grade = fkGrade(lines.join(" "));
  assert.ok(grade !== null && grade <= 8.0, `How-to header FK grade must be <= 8.0, got ${grade}`);
});

test("jev-art-eval exports 5 questions and validates gate pass/fail", () => {
  assert.equal(JEV_ART_QUALITY_QUESTIONS.length, 5, "Must define exactly 5 Jev inspection questions");

  const expectedIds = [
    "q1_edge_rendering",
    "q2_spatial_proximity",
    "q3_fabric_materiality",
    "q4_laterality_integrity",
    "q5_biometric_fidelity"
  ];
  assert.deepEqual(JEV_ART_QUALITY_QUESTIONS.map(q => q.id), expectedIds);

  // All passing answers
  const perfectAnswers = {
    q1_edge_rendering: "soft_painterly_edges",
    q2_spatial_proximity: "intimate_lean",
    q3_fabric_materiality: "tactile_weave",
    q4_laterality_integrity: "correct_laterality",
    q5_biometric_fidelity: "on_model"
  };
  const passResult = evaluateQualityGate(perfectAnswers);
  assert.equal(passResult.pass, true);
  assert.equal(passResult.failures.length, 0);

  // One failing answer
  const flawedAnswers = { ...perfectAnswers, q1_edge_rendering: "harsh_vector_outlines" };
  const failResult = evaluateQualityGate(flawedAnswers);
  assert.equal(failResult.pass, false);
  assert.deepEqual(failResult.failures, ["q1_edge_rendering"]);

  // Payload builder
  const payload = buildJevAskPayload("sample.png");
  assert.equal(payload.state.image_path, "sample.png");
  assert.equal(payload.questions.length, 5);
});

test("no private character names or local author paths in newly added files", () => {
  const docsToCheck = [
    "docs/4-explanation/concepts/MODEL-AGNOSTIC-ART-STYLE.md",
    "docs/3-reference/MODEL-AGNOSTIC-ART-STYLE-TRANSFER-SSOT.md",
    "docs/2-how-to/HOW-TO-EMULATE-ART-STYLES-ACROSS-MODELS.md",
    "scripts/jev-art-eval.mjs"
  ];

  // In continuity-bible, product-specific character names must not appear in general framework docs
  const forbiddenPatterns = [
    new RegExp("\\b" + ["T", "h", "e", "o"].join("") + "\\b", "i"),
    new RegExp("\\b" + ["S", "a", "m"].join("") + "\\b(?![-_]tonneau)", "i"),
    new RegExp(["/Users/", "return", "to", "innocense"].join(""), "i"),
    new RegExp(["relator", "-app"].join(""), "i")
  ];

  for (const rel of docsToCheck) {
    const full = path.join(ROOT, rel);
    const text = fs.readFileSync(full, "utf8");
    for (const pat of forbiddenPatterns) {
      assert.ok(!pat.test(text), `File ${rel} must not match forbidden pattern ${pat}`);
    }
  }
});
