/**
 * What this is: the Inspector port. One small contract for "look at a picture and answer a question".
 * Why it exists: a check must not care which model looks. Any vendor plugs in through an adapter, and the answer always carries the model id and the sha256 of the exact file, so a reading can be traced and cannot be reused for another file (COA-430).
 * How to use it: import inspect(). Give it a file, a question and an adapter. Use sidecarAdapter (saved answers) or commandAdapter (your own program). Details: docs/3-reference/ON-MODEL-CHECK-LAYERS.md.
 * Next step: run node --test test/inspector-port.test.mjs, then see scripts/check-pixel-readings.mjs for the first check built on it.
 *
 * Also called: ports and adapters, hexagonal architecture, vision judge interface.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import { spawnSync } from "node:child_process";

export const FRAMES = ["anatomical", "screen"];

/** The sha256 of a file's bytes, as 64 lower-case hex characters. */
export function sha256File(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

/**
 * Checks one inspection record against the port contract.
 * An inspection is { question_id, question_version, image_sha256, model_id, answer }.
 * Returns { valid, errors }. Each error says what is wrong and the fix.
 */
export function validateInspection(rec) {
  const errors = [];
  if (!rec || typeof rec !== "object" || Array.isArray(rec)) {
    return { valid: false, errors: ["the inspection is not an object. Fix: return one JSON object."] };
  }
  if (typeof rec.question_id !== "string" || !rec.question_id) errors.push("question_id is missing. Fix: name the question that was asked.");
  if (!Number.isInteger(rec.question_version) || rec.question_version < 1) errors.push("question_version must be a whole number of 1 or more. Fix: bump it when the question text changes.");
  if (typeof rec.image_sha256 !== "string" || !/^[0-9a-f]{64}$/.test(rec.image_sha256)) errors.push("image_sha256 must be 64 lower-case hex characters. Fix: hash the file you looked at.");
  if (typeof rec.model_id !== "string" || !rec.model_id.trim()) errors.push("model_id is missing. Fix: name the model or person who looked.");
  if (!rec.answer || typeof rec.answer !== "object" || Array.isArray(rec.answer)) errors.push("answer must be an object. Fix: put the reading in answer.");
  else if ("frame" in rec.answer && !FRAMES.includes(rec.answer.frame)) errors.push(`answer.frame "${rec.answer.frame}" is not one of ${FRAMES.join(", ")}. Fix: say whose left and right you mean.`);
  return { valid: errors.length === 0, errors };
}

/**
 * Asks one question about one file through one adapter.
 *   file: path to the picture.
 *   question: { id, version }.
 *   adapter: ({ file, sha256, question }) => an inspection (object or JSON string; may return a Promise).
 * The file is hashed here, by this code, never trusted from the adapter. A record for any other file fails.
 * Returns the validated inspection. Throws an Error whose message says what failed and the fix.
 */
export async function inspect({ file, question, adapter }) {
  const sha256 = sha256File(file);
  let rec = await adapter({ file, sha256, question });
  if (typeof rec === "string") {
    try { rec = JSON.parse(rec); } catch { throw new Error(`the adapter's answer for ${file} is not JSON. Fix: return one JSON object.`); }
  }
  const { valid, errors } = validateInspection(rec);
  if (!valid) throw new Error(`bad inspection for ${file}: ${errors.join(" ")}`);
  if (rec.image_sha256 !== sha256) throw new Error(`the inspection for ${file} was made on a different file (its sha256 is ${rec.image_sha256.slice(0, 12)}..., the file is ${sha256.slice(0, 12)}...). Fix: look at this file again.`);
  if (rec.question_id !== question.id) throw new Error(`the inspection answers "${rec.question_id}", not "${question.id}". Fix: ask the question that was named.`);
  if (rec.question_version !== question.version) throw new Error(`the inspection used question version ${rec.question_version}, not ${question.version}. Fix: look again with the current question.`);
  return rec;
}

/**
 * Default adapter: saved answers. Reads <file><suffix>, a JSON object or a list of them.
 * With a list, the one for this question and this file's sha256 is used. Nothing is guessed.
 */
export function sidecarAdapter(suffix = ".inspection.json") {
  return ({ file, sha256, question }) => {
    const saved = `${file}${suffix}`;
    if (!fs.existsSync(saved)) throw new Error(`no saved inspection at ${saved}. Fix: have a model look at the picture and save its answer there, or use commandAdapter.`);
    const data = JSON.parse(fs.readFileSync(saved, "utf8"));
    const list = Array.isArray(data) ? data : [data];
    const hit = list.find((r) => r && r.question_id === question.id && r.image_sha256 === sha256);
    if (!hit) throw new Error(`${saved} holds no answer to "${question.id}" for this exact file (sha256 ${sha256.slice(0, 12)}...). Fix: look at the current file.`);
    return hit;
  };
}

/** Adapter that runs your own program with the picture path, the question id and the sha256 as its last three arguments. It prints one inspection as JSON. */
export function commandAdapter(command) {
  const [cmd, ...args] = command.trim().split(/\s+/);
  return ({ file, sha256, question }) => {
    const r = spawnSync(cmd, [...args, file, question.id, sha256], { encoding: "utf8" });
    if (r.error) throw new Error(`the inspector "${cmd}" could not start: ${r.error.message}`);
    if (r.status !== 0) throw new Error(`the inspector "${cmd}" stopped with exit ${r.status}${r.stderr ? `: ${r.stderr.trim().split("\n")[0]}` : ""}`);
    return r.stdout;
  };
}
