#!/usr/bin/env node

/**
 * MAINTAINER-ONLY LEGACY JEV TOOL.
 * This tool is separate from the supported provider-neutral relator image-check workflow.
 * Keep for maintainer compatibility; new consumer workflows should use image-check-contract.v1.
 */
/**
 * What this is: A maintainer-only legacy tool to run five visual quality questions through Jev System One.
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
    criteria: {
      "soft_painterly_edges": "Soft lost-and-found edges with visible brushwork and no cartoon line art",
      "harsh_vector_outlines": "Sharp vector borders, black ink line art, or cartoon outlining"
    }
  },
  {
    id: "q2_spatial_proximity",
    type: "choice",
    prompt: "Do the subjects lean intimately toward each other rather than maintaining a stiff wide standoff?",
    passing_value: "intimate_lean",
    criteria: {
      "intimate_lean": "Subjects lean intimately toward each other in shared emotional space",
      "stiff_standoff": "Subjects maintain wide physical separation or stiff formal standoff"
    }
  },
  {
    id: "q3_fabric_materiality",
    type: "choice",
    prompt: "Do garments exhibit tactile physical weave textures rather than flat digital color fills?",
    passing_value: "tactile_weave",
    criteria: {
      "tactile_weave": "Fabrics and materials show physical weave, tactile knit, or surface tooth",
      "flat_fill": "Garments have smooth flat color fills or zero surface texture"
    }
  },
  {
    id: "q4_laterality_integrity",
    type: "choice",
    prompt: "Are asymmetrical props and watches placed strictly on the intrinsic anatomical limbs declared in the tokens?",
    passing_value: "correct_laterality",
    criteria: {
      "correct_laterality": "Props and accessories are anchored to the correct intrinsic anatomical limb",
      "inverted_laterality": "Props are mirrored or swapped onto the incorrect arm or wrist"
    }
  },
  {
    id: "q5_biometric_fidelity",
    type: "choice",
    prompt: "Do facial bones, hair texture, and skin undertones match the registered biometric anchors?",
    passing_value: "on_model",
    criteria: {
      "on_model": "Facial bone structure and hair texture remain faithful to the registered character anchor",
      "off_model": "Facial features drift into a generic AI face or incorrect hair texture"
    }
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

export function buildJevAskPayload(imagePath, observation = "") {
  return {
    state: {
      image_path: imagePath,
      observation: observation || `Visual assessment of panel ${imagePath}. Evaluate edges, posture, materiality, laterality, and biometrics.`,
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
  console.warn("MAINTAINER-ONLY LEGACY JEV TOOL — separate from the supported provider-neutral relator image-check workflow.");

  if (args.includes("--help") || args.includes("-h")) {
    console.log("Usage: node scripts/jev-art-eval.mjs [--dry-run] [--panel <path>] [--observation <text>] [--live] [--json]");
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

  const obsIdx = args.indexOf("--observation");
  const observation = obsIdx !== -1 ? args[obsIdx + 1] : "";

  const payload = buildJevAskPayload(panelPath, observation);

  if (args.includes("--live")) {
    try {
      const out = execFileSync("jev", ["ask"], { input: JSON.stringify(payload), encoding: "utf8" });
      const resp = JSON.parse(out);
      const answers = {};
      for (const [qid, ans] of Object.entries(resp.answers || {})) {
        answers[qid] = ans.choice;
      }
      const evalRes = evaluateQualityGate(answers);
      if (args.includes("--json")) {
        console.log(JSON.stringify({ ...evalRes, usage: resp.usage, latency_ms: resp.latency_ms, model: resp.jev_model }, null, 2));
      } else {
        console.log(`Jev Art Quality Evaluation for ${panelPath}: ${evalRes.pass ? "PASS" : "FAIL"}`);
        console.log(`Latency: ${resp.latency_ms}ms | Model: ${resp.jev_model}`);
        for (const r of evalRes.results) {
          console.log(`  [${r.passed ? "PASS" : "FAIL"}] ${r.id}: ${r.actual} (expected: ${r.expected})`);
        }
      }
      process.exit(evalRes.pass ? 0 : 1);
    } catch (err) {
      console.error(`Jev execution failed: ${err.message}`);
      process.exit(1);
    }
  }

  if (args.includes("--json")) {
    console.log(JSON.stringify(payload, null, 2));
  } else {
    console.log(`Jev Art Quality Gate: Prepared 5 questions for ${panelPath}`);
    for (const q of JEV_ART_QUALITY_QUESTIONS) {
      console.log(`  [${q.id}] ${q.prompt}`);
    }
  }
}
