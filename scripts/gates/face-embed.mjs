#!/usr/bin/env node
/**
 * What this is: Runs the face-embedding tool the settings name, and matches faces to characters.
 * Why it exists: A face check must say who is who. The model is a slot: each story names its own tool.
 * How to use it: import { embedFaces, assignFaces } from "./face-embed.mjs"; pass an image and thresholds data.
 * Next step: check-portrait-vision.mjs and check-scene-faces.mjs use these to judge each face.
 * Governance: continuity-bible framework SSOT.
 *
 * ROLE: Face-embedding slot dispatch, plus one-to-one face matching.
 * READS LIKE: A phone book for face tools, then a seating chart that gives each face to one character.
 * COMPANION: thresholds.v1.json (face_embedding), face-locate.mjs, check-scene-faces.mjs.
 * DO NOT: Never name a model here. Never call a small or side-on face off-model. Never guess a threshold.
 *
 * Plain explanation for an 8th grader:
 * The settings file names a tool that finds every face and turns each one into a list of numbers.
 * Faces of the same person point the same way, so we compare them with a cosine score. Each face can
 * belong to only one character. A face too small to read is "not judgeable", never wrong.
 *
 * Contract for face_embedding.command (any language, any model):
 *   argv: the command, with {in} replaced by the image path, {here} by this folder, {cwd} by the work folder.
 *   stdout, last line: {"faces":[{"box":[x,y,w,h],"kps":[[x,y],[x,y],[x,y],[x,y],[x,y]],"embedding":[n,...]}]}
 *   kps are 5 points in the standard order: left eye, right eye, nose, left mouth corner, right mouth corner.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { parseJson } from "../../core/registry.mjs";
import { NoMeasurementError } from "./vision-measure.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** Eye distance in the standard 112 px five-point face template (about 35.2 px). */
export const TEMPLATE_EYE_PX = Math.hypot(73.5318 - 38.2946, 51.5014 - 51.6963);

/** True when the settings name a face-embedding tool. An empty command means the slot is not filled. */
export function embeddingConfigured(thresholdsData) {
  const cfg = (thresholdsData && thresholdsData.face_embedding) || {};
  return (cfg.adapter === "command" || (!cfg.adapter && cfg.provider === "command")) && Array.isArray(cfg.command) && cfg.command.length > 0;
}

/** Scale a vector to length 1. A zero vector stays zero. */
export function l2normalize(v) {
  const n = Math.hypot(...v);
  return n ? v.map((x) => x / n) : v.map(() => 0);
}

/** Cosine similarity of two vectors: 1 is the same direction, 0 unrelated. */
export function cosine(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.length === 0) {
    throw new Error(`cosine: vectors must be the same non-zero length (got ${a?.length} and ${b?.length})`);
  }
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}

/** Distance between the two eye points, in pixels. */
export function eyePx(kps) {
  return Math.hypot(kps[1][0] - kps[0][0], kps[1][1] - kps[0][1]);
}

/**
 * A face is judged only when its eyes are at least TEMPLATE_EYE_PX * minEyeScale apart. Smaller faces and faces
 * turned side-on would be blown up or half seen, so their score says more about the angle than the person.
 */
export function judgeable(face, minEyeScale) {
  return eyePx(face.kps) >= TEMPLATE_EYE_PX * minEyeScale;
}

/** Best cosine between one face and a character's reference embeddings, or null when there is none. */
export function bestCosine(embedding, references) {
  let best = null;
  for (const r of references || []) {
    const s = cosine(embedding, r);
    if (best === null || s > best) best = s;
  }
  return best;
}

function checkFace(f, i) {
  const box = Array.isArray(f.box) ? f.box.map(Number) : null;
  const kps = Array.isArray(f.kps) ? f.kps.map((p) => (Array.isArray(p) ? p.map(Number) : null)) : null;
  if (!box || box.length !== 4 || !box.every(Number.isFinite)) throw new NoMeasurementError(`face ${i}: box must be [x,y,w,h]`);
  if (!kps || kps.length !== 5 || !kps.every((p) => p && p.length === 2 && p.every(Number.isFinite))) {
    throw new NoMeasurementError(`face ${i}: kps must be 5 [x,y] points`);
  }
  const emb = Array.isArray(f.embedding) ? f.embedding.map(Number) : null;
  if (emb && !emb.every(Number.isFinite)) throw new NoMeasurementError(`face ${i}: embedding has a non-number`);
  return { box, kps, embedding: emb && emb.length ? l2normalize(emb) : null, eye_px: Math.round(eyePx(kps) * 100) / 100 };
}

/**
 * Runs face_embedding.command on one image and returns every face it found:
 *   [{ box, kps, embedding (unit length, or null), eye_px }]
 * Throws NoMeasurementError when the slot is empty, the tool cannot run, or its answer breaks the contract.
 */
export function embedFaces(imagePath, thresholdsData, { cwd } = {}) {
  if (!embeddingConfigured(thresholdsData)) {
    throw new NoMeasurementError("face_embedding.command is empty; the story must name its face-embedding tool");
  }
  const cfg = thresholdsData.face_embedding;
  const work = cwd || cfg.cwd || process.cwd();
  const argv = cfg.command.map((part) =>
    String(part).replaceAll("{here}", HERE).replaceAll("{in}", imagePath).replaceAll("{cwd}", work)
  );
  const [bin, ...args] = argv;
  const run = spawnSync(bin, args, { encoding: "utf8", cwd: work, maxBuffer: 64 * 1024 * 1024 });
  if (run.error) throw new NoMeasurementError(`face tool "${bin}" could not run (${run.error.message}); fix face_embedding.command`);
  if (run.status !== 0) {
    const why = (run.stderr || run.stdout || "").trim().split("\n").pop() || `exit ${run.status}`;
    throw new NoMeasurementError(`face tool failed: ${why.slice(0, 300)}`);
  }
  let parsed;
  try { parsed = parseJson(String(run.stdout).trim().split("\n").pop(), "face tool stdout"); }
  catch { throw new NoMeasurementError(`face tool printed no JSON: ${String(run.stdout).slice(0, 200)}`); }
  if (!parsed || !Array.isArray(parsed.faces)) throw new NoMeasurementError("face tool JSON has no faces list");
  return parsed.faces.map(checkFace);
}

function verdictOf(score, threshold) {
  if (threshold === null || threshold === undefined) return "uncalibrated";
  if (score === null || score === undefined) return "no-face";
  return score >= threshold ? "on-model" : "off-model";
}

/** Maximum-score one-to-one matching. Dummy columns let a character remain unmatched when there are fewer faces. */
function maximumScoreAssignment(scores) {
  const rows = scores.length;
  if (!rows) return [];
  const faceCount = scores[0].length;
  const cols = faceCount + rows;
  const u = Array(rows + 1).fill(0), v = Array(cols + 1).fill(0);
  const p = Array(cols + 1).fill(0), way = Array(cols + 1).fill(0);
  for (let i = 1; i <= rows; i++) {
    p[0] = i;
    let j0 = 0;
    const minv = Array(cols + 1).fill(Infinity), used = Array(cols + 1).fill(false);
    do {
      used[j0] = true;
      const i0 = p[j0];
      let delta = Infinity, j1 = 0;
      for (let j = 1; j <= cols; j++) {
        if (used[j]) continue;
        // Cosine scores lie in [-1, 1]; dummy score -2 is always less desirable than a real face.
        const score = j <= faceCount ? scores[i0 - 1][j - 1] : -2;
        const cur = -score - u[i0] - v[j];
        if (cur < minv[j]) { minv[j] = cur; way[j] = j0; }
        if (minv[j] < delta) { delta = minv[j]; j1 = j; }
      }
      for (let j = 0; j <= cols; j++) {
        if (used[j]) { u[p[j]] += delta; v[j] -= delta; }
        else minv[j] -= delta;
      }
      j0 = j1;
    } while (p[j0] !== 0);
    do {
      const j1 = way[j0];
      p[j0] = p[j1];
      j0 = j1;
    } while (j0 !== 0);
  }
  const assignment = Array(rows).fill(null);
  for (let j = 1; j <= faceCount; j++) if (p[j]) assignment[p[j] - 1] = j - 1;
  return assignment;
}

/**
 * Gives each face to at most one character, best pairs first (a one-to-one match).
 *
 * options:
 *   faces: [{ embedding, kps }]                   every face found in the picture
 *   cast: [id]                                    who the scene says is in it
 *   references: { id: [embedding, ...] }          each character's approved face embeddings
 *   threshold: number                             similarity floor (cosine >= threshold is on-model)
 *   minEyeScale: number                           judgeable gate, a share of the template eye distance
 *   minReferences: number                         fewer references than this = "uncalibrated"
 *   calibrated: [id] | null                       ids the story calibrated (null = all with enough references)
 *   companions: boolean                           the cast has a non-person (a plush bear): an unmatched face is theirs
 *
 * Returns { verdicts: { id: { verdict, face, cosine, threshold } }, unassigned: [face index] }.
 * Verdicts: on-model, off-model, uncalibrated, no-face (not in frame), not-judgeable (too small or side-on),
 * face-missing (faces are there but none is theirs, with a companion present), ambiguous (a low score while an
 * uncalibrated cast member may own that face).
 */
export function assignFaces({ faces = [], cast = [], references = {}, threshold = null, minEyeScale = 0,
  minReferences = 1, calibrated = null, companions = false } = {}) {
  const verdicts = {};
  const refs = {};
  for (const c of cast) {
    const r = references[c] || [];
    const isCal = calibrated ? calibrated.includes(c) : true;
    if (!isCal || r.length < minReferences || threshold === null || threshold === undefined) {
      verdicts[c] = { verdict: "uncalibrated", reference_faces: r.length };
    } else refs[c] = r;
  }
  const uncal = cast.filter((c) => !(c in refs));
  const marked = faces.map((f) => ({ ...f, judgeable: judgeable(f, minEyeScale) }));
  let usable = marked.map((f, i) => i).filter((i) => marked[i].embedding && marked[i].judgeable);
  let unassigned = marked.map((f, i) => i).filter((i) => !usable.includes(i));
  let unmatched = [];
  if (companions) {
    unmatched = usable.filter((i) => Object.keys(refs).every((c) => (bestCosine(marked[i].embedding, refs[c]) ?? -1) < threshold));
    usable = usable.filter((i) => !unmatched.includes(i));
    unassigned = [...unassigned, ...unmatched].sort((a, b) => a - b);
  }
  const characters = Object.keys(refs);
  const scores = characters.map((c) => usable.map((i) => bestCosine(marked[i].embedding, refs[c])));
  const assigned = maximumScoreAssignment(scores);
  for (let row = 0; row < characters.length; row++) {
    const c = characters[row];
    const col = assigned[row];
    const i = col === null ? null : usable[col];
    const s = col === null ? null : scores[row][col];
    let v = verdictOf(s, threshold);
    if (v === "no-face" && unmatched.length) v = "face-missing";
    else if (v === "no-face" && marked.length > usable.length) v = "not-judgeable";
    if (v === "off-model" && uncal.length) {
      // With every cast member visible, a character's best score over all faces bounds their own face's score:
      // below the floor it is off-model whoever owns which face. With fewer faces, the low face may be someone else's.
      let top = null;
      for (const j of usable) { const t = bestCosine(marked[j].embedding, refs[c]); if (top === null || t > top) top = t; }
      if (usable.length < cast.length || (top !== null && top >= threshold)) v = "ambiguous";
    }
    verdicts[c] = { verdict: v, face: i, cosine: s === null ? null : Math.round(s * 10000) / 10000, threshold };
  }
  return { verdicts, unassigned };
}
