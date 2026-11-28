/**
 * What this is: Tests for face matching and judge checks.
 * Why it exists: Wrong matches and bad scores can reject good art.
 * How to use it: node --test test/face-embed.test.mjs
 * Next step: a story fills face_embedding.command with its own tool and passes its own calibration.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { l2normalize, cosine, eyePx, judgeable, TEMPLATE_EYE_PX, embedFaces, embeddingConfigured, assignFaces } from "../scripts/gates/face-embed.mjs";
import { checkSceneFaces, loadReferences } from "../scripts/gates/check-scene-faces.mjs";
import { calibratedJudges } from "../scripts/gates/judge-rubric.mjs";
import { verifyPortraitVision } from "../scripts/gates/check-portrait-vision.mjs";
import { writePng, portrait } from "./fixtures/vision/png.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "..");
const TEST_THRESHOLDS = path.join(HERE, "fixtures", "vision", "thresholds.test.json");

// Eyes 40 px apart: judgeable at min_eye_scale 1.0 (template is about 35.2 px). Eyes 10 px apart: too small.
const big = (x) => [[x, 50], [x + 40, 50], [x + 20, 70], [x + 5, 90], [x + 35, 90]];
const tiny = (x) => [[x, 50], [x + 10, 50], [x + 5, 55], [x + 2, 60], [x + 8, 60]];
const A = [1, 0, 0], B = [0, 1, 0], C = [0, 0, 1];

function fakeTool(dir) {
  // The fake face tool prints whatever <image>.faces.json holds: a stand-in for any story's real model.
  const tool = path.join(dir, "fake-face-tool.mjs");
  fs.writeFileSync(tool, 'import fs from "node:fs";\nconst f = process.argv[2] + ".faces.json";\nif (!fs.existsSync(f)) { console.error("no faces file"); process.exit(3); }\nconsole.log(JSON.stringify(JSON.parse(fs.readFileSync(f, "utf8"))));\n');
  return tool;
}
const thresholdsWith = (tool, extra = {}) => ({ face_embedding: { adapter: "command", provider: "synthetic-test", model: "fake-vector", command: [process.execPath, tool, "{in}"], cwd: null, score: { metric: "cosine_similarity", direction: "higher_is_better", minimum: null }, min_eye_scale: 1, min_references: 1, ...extra } });

test("vector helpers", () => {
  assert.deepEqual(l2normalize([3, 4]), [0.6, 0.8]);
  assert.equal(cosine(A, A), 1);
  assert.equal(cosine(A, B), 0);
  assert.throws(() => cosine([1], [1, 2]), /same non-zero length/);
  assert.equal(eyePx(big(0)), 40);
  assert.ok(judgeable({ kps: big(0) }, 1));
  assert.ok(!judgeable({ kps: tiny(0) }, 1));
  assert.ok(Math.abs(TEMPLATE_EYE_PX - 35.24) < 0.01);
});

test("embedFaces runs the named tool, normalises vectors and refuses a broken answer", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "face-embed-"));
  const img = path.join(dir, "a.png");
  fs.writeFileSync(img, "x");
  const t = thresholdsWith(fakeTool(dir));
  assert.equal(embeddingConfigured({ face_embedding: { provider: "command", command: [] } }), false);
  assert.throws(() => embedFaces(img, { face_embedding: { provider: "command", command: [] } }), /face_embedding.command is empty/);
  fs.writeFileSync(img + ".faces.json", JSON.stringify({ faces: [{ box: [0, 0, 10, 10], kps: big(0), embedding: [0, 3, 4] }] }));
  const faces = embedFaces(img, t);
  assert.deepEqual(faces[0].embedding, [0, 0.6, 0.8]);
  assert.equal(faces[0].eye_px, 40);
  fs.writeFileSync(img + ".faces.json", JSON.stringify({ faces: [{ box: [0, 0, 10], kps: big(0), embedding: [1] }] }));
  assert.throws(() => embedFaces(img, t), /box must be/);
  fs.rmSync(img + ".faces.json");
  assert.throws(() => embedFaces(img, t), /face tool failed/);
});

test("assignFaces gives each face to one character, best pairs first", () => {
  // Face 0 looks like both, but more like sam; face 1 is theo's. One-to-one keeps theo off face 0.
  const faces = [{ kps: big(0), embedding: l2normalize([1, 0.5, 0]) }, { kps: big(100), embedding: B }];
  const r = assignFaces({ faces, cast: ["sam", "theo"], references: { sam: [A], theo: [B] }, threshold: 0.6, minEyeScale: 1 });
  assert.equal(r.verdicts.sam.face, 0);
  assert.equal(r.verdicts.sam.verdict, "on-model");
  assert.equal(r.verdicts.theo.face, 1);
  assert.equal(r.verdicts.theo.verdict, "on-model");
  // Greedy highest-edge matching would take sam/face 0 then theo/face 1 (0.7 + 0.1).
  // The complete assignment has a stronger total score: sam/face 1 plus theo/face 0 (0.65 + 0.68).
  const global = assignFaces({
    faces: [
      { kps: big(0), embedding: [0.7, 0.68, Math.sqrt(0.0476)] },
      { kps: big(100), embedding: [0.65, 0.1, Math.sqrt(0.5675)] }
    ],
    cast: ["sam", "theo"], references: { sam: [A], theo: [B] }, threshold: 0.2, minEyeScale: 1
  });
  assert.equal(global.verdicts.sam.face, 1);
  assert.equal(global.verdicts.theo.face, 0);
});

test("assignFaces never fails someone it cannot see or measure", () => {
  const refs = { sam: [A], theo: [B] };
  // No faces at all: no-face, not off-model.
  assert.equal(assignFaces({ faces: [], cast: ["sam"], references: refs, threshold: 0.6 }).verdicts.sam.verdict, "no-face");
  // Only a tiny face: not-judgeable.
  const tinyOnly = assignFaces({ faces: [{ kps: tiny(0), embedding: A }], cast: ["sam"], references: refs, threshold: 0.6, minEyeScale: 1 });
  assert.equal(tinyOnly.verdicts.sam.verdict, "not-judgeable");
  assert.deepEqual(tinyOnly.unassigned, [0]);
  // No threshold, or too few references: uncalibrated.
  assert.equal(assignFaces({ faces: [], cast: ["sam"], references: refs, threshold: null }).verdicts.sam.verdict, "uncalibrated");
  assert.equal(assignFaces({ faces: [], cast: ["sam"], references: refs, threshold: 0.6, minReferences: 3 }).verdicts.sam.verdict, "uncalibrated");
  // Not in the story's calibrated list: uncalibrated.
  assert.equal(assignFaces({ faces: [], cast: ["sam"], references: refs, threshold: 0.6, calibrated: [] }).verdicts.sam.verdict, "uncalibrated");
});

test("assignFaces: off-model, face-missing with a companion, and ambiguous", () => {
  const refs = { sam: [A] };
  // A clear face that matches nobody, with no companion: off-model.
  assert.equal(assignFaces({ faces: [{ kps: big(0), embedding: C }], cast: ["sam"], references: refs, threshold: 0.6, minEyeScale: 1 }).verdicts.sam.verdict, "off-model");
  // Same face, but the cast has a companion (a plush bear): the face is the bear's, and sam's face is missing.
  const comp = assignFaces({ faces: [{ kps: big(0), embedding: C }], cast: ["sam"], references: refs, threshold: 0.6, minEyeScale: 1, companions: true });
  assert.equal(comp.verdicts.sam.verdict, "face-missing");
  assert.deepEqual(comp.unassigned, [0]);
  // A low score while an uncalibrated cast member is in the scene and fewer faces than cast: ambiguous, not off-model.
  const amb = assignFaces({ faces: [{ kps: big(0), embedding: C }], cast: ["sam", "milo"], references: refs, threshold: 0.6, minEyeScale: 1 });
  assert.equal(amb.verdicts.sam.verdict, "ambiguous");
  assert.equal(amb.verdicts.milo.verdict, "uncalibrated");
});

test("check-scene-faces reads story references, skips the image itself, and exits by verdict", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "scene-faces-"));
  const tool = fakeTool(dir);
  const img = path.join(dir, "scene.png");
  fs.writeFileSync(img, "scene-bytes");
  fs.writeFileSync(img + ".faces.json", JSON.stringify({ faces: [{ box: [0, 0, 50, 50], kps: big(0), embedding: A }] }));
  const refs = path.join(dir, "refs.jsonl");
  fs.writeFileSync(refs, [
    JSON.stringify({ character: "sam", sha256: "other", embedding: A }),
    JSON.stringify({ character: "sam", sha256: "self-to-skip", embedding: C })
  ].join("\n") + "\n");
  assert.equal(loadReferences(refs, "self-to-skip").sam.length, 1);
  const cal = path.join(dir, "cal.json");
  fs.writeFileSync(cal, JSON.stringify({ identity: { threshold: 0.6, min_eye_scale: 1, min_references: 1 }, table: [{ character: "sam", calibrated: true }] }));
  const thr = path.join(dir, "thr.json");
  fs.writeFileSync(thr, JSON.stringify(thresholdsWith(tool)));
  const out = checkSceneFaces({ imagePath: img, cast: ["sam"], referencesPath: refs, calibration: JSON.parse(fs.readFileSync(cal, "utf8")), thresholdsData: JSON.parse(fs.readFileSync(thr, "utf8")) });
  assert.equal(out.verdicts.sam.verdict, "on-model");
  assert.equal(out.status, "pass");
  const incomplete = checkSceneFaces({ imagePath: img, cast: ["sam", "unqualified"], referencesPath: refs, calibration: JSON.parse(fs.readFileSync(cal, "utf8")), thresholdsData: JSON.parse(fs.readFileSync(thr, "utf8")) });
  assert.equal(incomplete.status, "incomplete", "an uncalibrated cast member cannot produce a complete pass");
  const cli = (cast) => spawnSync(process.execPath, [path.join(ROOT, "scripts/gates/check-scene-faces.mjs"), "--image", img, "--cast", cast, "--references", refs, "--calibration", cal, "--thresholds", thr], { encoding: "utf8" });
  assert.equal(cli("sam").status, 0);
  fs.writeFileSync(img + ".faces.json", JSON.stringify({ faces: [{ box: [0, 0, 50, 50], kps: big(0), embedding: B }] }));
  const bad = cli("sam");
  assert.equal(bad.status, 1);
  assert.equal(JSON.parse(bad.stdout.trim()).verdicts.sam.verdict, "off-model");
  assert.equal(spawnSync(process.execPath, [path.join(ROOT, "scripts/gates/check-scene-faces.mjs")], { encoding: "utf8" }).status, 2);
});

test("calibratedJudges keeps only judges that passed their bars, in the story's order", () => {
  const table = [{ judge: "a", passes_bars: true }, { judge: "free-b", passes_bars: false }, { judge: "c", passes_bars: true }, { judge: "d" }];
  assert.deepEqual(calibratedJudges(table), ["a", "c"]);
  assert.deepEqual(calibratedJudges(table, ["free-b", "c", "x", "a", "c"]), ["c", "a"]);
  assert.throws(() => calibratedJudges(null), /missing calibration table/);
});

test("portrait gate: missing attributes skip only their own checks; face identity uses embeddings", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "portrait-slot-"));
  const candidate = path.join(dir, "candidate.png");
  const anchor = path.join(dir, "anchor.png");
  writePng(candidate, 256, 256, portrait({ hoop: true }));
  writePng(anchor, 256, 256, portrait({ skin: [95, 62, 45], stripePhase: 1, faceScale: 1.06, hoop: true }));
  const registryPath = path.join(dir, "registry.json");
  fs.writeFileSync(registryPath, JSON.stringify({ registry_version: 1, characters: { lead: { character_id: "lead", anchors: [{ path: "anchor.png" }] } } }));
  const base = JSON.parse(fs.readFileSync(TEST_THRESHOLDS, "utf8"));

  const noAttr = verifyPortraitVision({ imagePath: candidate, registryPath, characterId: "lead", era: "2026", thresholdsPath: TEST_THRESHOLDS });
  const skipped = noAttr.verifierResults.checks.filter((c) => c.skipped).map((c) => c.check_id.split(".").pop());
  assert.deepEqual(skipped.sort(), ["eye_color", "facial_hair", "hair_color", "hair_texture", "skin_tone"]);
  assert.ok(noAttr.verifierResults.checks.some((c) => c.check_id === "lead.anchor_similarity" && c.method === "embedding_cosine"));

  const tool = fakeTool(dir);
  for (const f of [candidate, anchor]) fs.writeFileSync(f + ".faces.json", JSON.stringify({ faces: [{ box: [0, 0, 256, 256], kps: big(100), embedding: f === candidate ? [1, 0.1, 0] : [1, 0, 0] }] }));
  const withSlot = (cosine_min) => {
    const p = path.join(dir, `thr-${cosine_min}.json`);
    fs.writeFileSync(p, JSON.stringify({ ...base, ...thresholdsWith(tool, { score: { metric: "cosine_similarity", direction: "higher_is_better", minimum: cosine_min } }) }));
    return verifyPortraitVision({ imagePath: candidate, registryPath, characterId: "lead", era: "2026", thresholdsPath: p });
  };
  const pass = withSlot(0.6).verifierResults.checks.find((c) => c.check_id === "lead.anchor_similarity");
  assert.equal(pass.method, "embedding_cosine");
  assert.ok(pass.measured > 0.99 && pass.passed === true);
  const strict = withSlot(0.999).verifierResults.checks.find((c) => c.check_id === "lead.anchor_similarity");
  assert.equal(strict.passed, false, "similarity below the floor fails");
  assert.throws(() => withSlot(null), /face_embedding\.score\.minimum is not set/);
  const noAdapter = path.join(dir, "thr-no-adapter.json");
  fs.writeFileSync(noAdapter, JSON.stringify({ ...base, face_embedding: { adapter: "command", command: [], score: { metric: "cosine_similarity", direction: "higher_is_better", minimum: 0.6 } } }));
  assert.throws(() => verifyPortraitVision({ imagePath: candidate, registryPath, characterId: "lead", era: "2026", thresholdsPath: noAdapter }), /face_embedding\.command is not configured/);
});
