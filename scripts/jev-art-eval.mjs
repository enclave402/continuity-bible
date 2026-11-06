#!/usr/bin/env node

/**
 * What this is: A tool to run the five visual quality questions through Jev System One.
 * Why it exists: A picture maker cannot grade its own work. Jev acts as an outside judge.
 * How to use it: Run node scripts/jev-art-eval.mjs with a picture path or pass --dry-run.
 * Next step: Read the reference rules in docs/3-reference/MODEL-AGNOSTIC-ART-STYLE-TRANSFER-SSOT.md.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const JEV_ART_QUALITY_QUESTIONS = [
  {
    id: "q1_edge_rendering",
    type: "choice",
    prompt: "Does the image display soft painterly lost-and-found edges rather than harsh cartoon or anime ink outlines?",
    passing_value: "soft_painterly_edges",
    criteria: ["soft_painterly_edges", "harsh_vector_outlines"]
  },
  {
    id: "q2_spatial_proximity",
    type: "choice",
    prompt: "Do the subjects lean intimately toward each other rather than maintaining a stiff wide standoff?",
    passing_value: "intimate_lean",
    criteria: ["intimate_lean", "stiff_standoff"]
  },
  {
    id: "q3_fabric_materiality",
    type: "choice",
    prompt: "Do garments exhibit tactile physical weave textures rather than flat digital color fills?",
    passing_value: "tactile_weave",
    criteria: ["tactile_weave", "flat_fill"]
  },
  {
    id: "q4_laterality_integrity",
    type: "choice",
    prompt: "Are asymmetrical props and watches placed strictly on the intrinsic anatomical limbs declared in the tokens?",
    passing_value: "correct_laterality",
    criteria: ["correct_laterality", "inverted_laterality"]
  },
  {
    id: "q5_biometric_fidelity",
    type: "choice",
    prompt: "Do facial bones, hair texture, and skin undertones match the registered biometric anchors?",
    passing_value: "on_model",
    criteria: ["on_model", "off_model"]
  }
];

export function evaluateQualityGate(answers = {}) {
  const failures = [];
  const results = [];

  for (const q of JEV_ART_QUALITY_QUESTIONS) {
    const val = answers[q.id];
    const passed = val === q.passing_value;
    results.push({
      id: q.id,
      prompt: q.prompt,
      expected: q.passing_value,
      actual: val,
      passed
    });
    if (!passed) {
      failures.push(q.id);
    }
  }

  return {
    pass: failures.length === 0,
    failures,
    results
  };
}

export function buildJevAskPayload(imagePath) {
  return {
    state: {
      image_path: imagePath,
      evaluated_at: new Date().toISOString()
    },
    questions: JEV_ART_QUALITY_QUESTIONS.map(q => ({
      id: q.id,
      type: q.type,
      instructions: q.prompt,
      criteria: q.criteria
    }))
  };
}

// CLI execution
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const args = process.argv.slice(2);

  if (args.includes("--help") || args.includes("-h")) {
    console.log("Usage: node scripts/jev-art-eval.mjs [--dry-run] [--panel <path>] [--json]");
    process.exit(0);
  }

  if (args.includes("--dry-run")) {
    console.log(JSON.stringify(JEV_ART_QUALITY_QUESTIONS, null, 2));
    process.exit(0);
  }

  const panelIdx = args.indexOf("--panel");
  const panelPath = panelIdx !== -1 ? args[panelIdx + 1] : null;

  if (!panelPath) {
    console.error("Error: --panel <path> is required unless --dry-run is specified.");
    process.exit(1);
  }

  const payload = buildJevAskPayload(panelPath);
  if (args.includes("--json")) {
    console.log(JSON.stringify(payload, null, 2));
  } else {
    console.log(`Jev Art Quality Gate: Prepared 5 questions for ${panelPath}`);
    for (const q of JEV_ART_QUALITY_QUESTIONS) {
      console.log(`  [${q.id}] ${q.prompt}`);
    }
  }
}
