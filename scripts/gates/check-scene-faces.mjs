#!/usr/bin/env node
/**
 * What this is: The face check for a whole scene. It says, for each character in the scene, if their face is on-model.
 * Why it exists: Story pictures show more than one person. Each face must be matched to one character before it is judged.
 * How to use it: node scripts/gates/check-scene-faces.mjs --image <png> --cast a,b --references <jsonl> --calibration <json> [--thresholds <json>] [--companions]
 * Next step: a fail names the character and the score; re-render that face, then run this again.
 * Governance: continuity-bible framework SSOT.
 *
 * ROLE: Multi-face identity gate on the face_embedding slot.
 * READS LIKE: A seating chart: every face gets one seat, then each seat is checked against the guest list.
 * COMPANION: face-embed.mjs, thresholds.v1.json (face_embedding), check-portrait-vision.mjs.
 * DO NOT: Never fail a character who is not in frame or whose face is too small. Never invent a threshold.
 *
 * Plain explanation for an 8th grader:
 * The story gives us approved face numbers for each character and the passing score it measured. We find every
 * face in the picture, give each face to the closest character (one face each), and check the score.
 *
 * Story data it reads (none of it lives in the bible):
 *   --references: JSON lines {"character": id, "sha256": image hash, "embedding": [...]}, the approved faces.
 *   --calibration: {"identity": {"threshold": n, "min_eye_scale": n, "min_references": n}, "table": [{"character": id, "calibrated": bool}]}
 * Exit codes: 0 complete pass, 1 a fail (off-model or face-missing), 2 incomplete evidence or bad input/tool.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { embedFaces, assignFaces } from "./face-embed.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_THRESHOLDS = path.join(HERE, "thresholds.v1.json");
export const FAILING = new Set(["off-model", "face-missing"]);
const INCOMPLETE = new Set(["uncalibrated", "ambiguous", "not-judgeable", "no-face"]);

/** Reads JSON-lines references into { id: [embedding] }, leaving out the image under test (never compare it with itself). */
export function loadReferences(file, excludeSha = null) {
  const out = {};
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    const row = JSON.parse(line);
    if (!row.character || !Array.isArray(row.embedding)) continue;
    if (excludeSha && row.sha256 === excludeSha) continue;
    (out[row.character] ||= []).push(row.embedding.map(Number));
  }
  return out;
}

/** The whole scene check. Returns { image, sha256, faces, verdicts, unassigned, status }. */
export function checkSceneFaces({ imagePath, cast, referencesPath, calibration, thresholdsData, companions = false, cwd }) {
  const sha256 = crypto.createHash("sha256").update(fs.readFileSync(imagePath)).digest("hex");
  const faces = embedFaces(imagePath, thresholdsData, { cwd });
  const id = (calibration && calibration.identity) || {};
  const slot = thresholdsData.face_embedding || {};
  const table = calibration && Array.isArray(calibration.table) ? calibration.table : null;
  const result = assignFaces({
    faces,
    cast,
    references: loadReferences(referencesPath, sha256),
    threshold: id.threshold ?? slot.score?.minimum ?? null,
    minEyeScale: id.min_eye_scale ?? slot.min_eye_scale ?? 0,
    minReferences: id.min_references ?? slot.min_references ?? 1,
    calibrated: table ? table.filter((r) => r.calibrated).map((r) => r.character) : null,
    companions
  });
  const values = Object.values(result.verdicts).map((v) => v.verdict);
  const status = values.some((v) => FAILING.has(v)) ? "fail" : values.some((v) => INCOMPLETE.has(v)) ? "incomplete" : "pass";
  return {
    image: imagePath,
    sha256,
    method: "embedding_cosine",
    faces: faces.map((f, i) => ({ index: i, box: f.box, eye_px: f.eye_px })),
    ...result,
    status
  };
}

function args(argv) {
  const o = { companions: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--companions") o.companions = true;
    else if (a.startsWith("--")) o[a.slice(2)] = argv[++i];
  }
  return o;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argv = process.argv.slice(2);
  if (argv.includes("--test")) {
    const kps = [[0, 0], [48, 0], [24, 20], [10, 35], [38, 35]];
    const passRes = assignFaces({
      faces: [{ box: [0, 0, 100, 100], kps, eye_px: 48, embedding: [1, 0, 0] }],
      cast: ["alice"],
      references: { alice: [[1, 0, 0]] },
      threshold: 0.7,
      minEyeScale: 0.5,
      minReferences: 1,
      calibrated: ["alice"],
    });
    const failRes = assignFaces({
      faces: [{ box: [0, 0, 100, 100], kps, eye_px: 48, embedding: [0, 1, 0] }],
      cast: ["alice"],
      references: { alice: [[1, 0, 0]] },
      threshold: 0.7,
      minEyeScale: 0.5,
      minReferences: 1,
      calibrated: ["alice"],
    });
    if (passRes.verdicts.alice?.verdict !== "on-model" || failRes.verdicts.alice?.verdict !== "off-model") {
      console.error("check-scene-faces --test: failed to pass on-model / reject off-model");
      process.exit(1);
    }
    console.log("check-scene-faces --test: pass (on-model accepted, off-model rejected)");
    process.exit(0);
  }
  const o = args(argv);
  if (!o.image || !o.cast || !o.references || !o.calibration) {
    console.error("usage: node scripts/gates/check-scene-faces.mjs --image <png> --cast a,b --references <jsonl> --calibration <json> [--thresholds <json>] [--companions] [--cwd <dir>]");
    process.exit(2);
  }
  try {
    const thresholdsData = JSON.parse(fs.readFileSync(o.thresholds || DEFAULT_THRESHOLDS, "utf8"));
    const calibration = JSON.parse(fs.readFileSync(o.calibration, "utf8"));
    const out = checkSceneFaces({
      imagePath: o.image, cast: o.cast.split(",").filter(Boolean), referencesPath: o.references,
      calibration, thresholdsData, companions: o.companions, cwd: o.cwd
    });
    console.log(JSON.stringify(out));
    process.exit(out.status === "fail" ? 1 : out.status === "incomplete" ? 2 : 0);
  } catch (err) {
    console.error(`check-scene-faces: ${err.message}`);
    process.exit(2);
  }
}
