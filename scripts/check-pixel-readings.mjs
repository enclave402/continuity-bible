#!/usr/bin/env node
/**
 * What this is: the pixel check for worn props, such as a watch that must sit on one wrist. It compares what models saw in the finished pictures with the character's prop record.
 * Why it exists: a registry that is only compared with words never sees the picture (COA-412). This implements "Pixel Vision Reading Verification" from docs/3-reference/INTRINSIC-VS-SCREEN-SPACE-LATERALITY.md section 5. It fails on zero panels, on a reading made for a different file, on a reading with no frame, and on two readers who disagree.
 * How to use it: node scripts/check-pixel-readings.mjs --registry <props.json> --panels <panels.json> --readings <inspections.json> [--exemptions <file>] [--min-readers 2]. Exit 0 pass, 1 fail, 2 bad input.
 * Next step: run node --test test/pixel-readings.test.mjs. To get readings, use an adapter from scripts/inspector-port.mjs.
 *
 * Also called: vision reading verification, render check, acceptance test for pictures.
 */
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { projectLaterality } from "./check-prop-continuity.mjs";
import { sha256File, validateInspection } from "./inspector-port.mjs";

/** The question this check asks. Bump the version when its text changes; old readings then stop counting. */
export const PROP_SIDE_QUESTION = {
  id: "prop-side",
  version: 1,
  text: "Does the named character wear the named prop? If so, which way does the body face, and on which side of the frame is the prop? Report only what is visible. Say frame: screen with facing and screen_side, or frame: anatomical with side.",
};

const WRISTS = ["LEFT", "RIGHT"];

/**
 * The wrist a reading says, as "LEFT" or "RIGHT", or { error }.
 * frame "anatomical" is the character's own side. frame "screen" is turned into a wrist by code, from facing and screen_side,
 * so a reader never has to flip left and right in its head. A reading with no frame is an error.
 */
export function observedWrist(answer) {
  if (!answer || !answer.frame) return { error: "the reading has no frame, so left and right cannot be trusted. Fix: say frame: anatomical or frame: screen." };
  if (answer.frame === "anatomical") {
    const side = String(answer.side || "").toUpperCase();
    return WRISTS.includes(side) ? { wrist: side } : { error: `anatomical reading needs side left or right, got "${answer.side}".` };
  }
  if (!answer.facing || !answer.screen_side) return { error: "a screen reading needs facing and screen_side." };
  let hit = null;
  for (const w of WRISTS) {
    let projected;
    try { projected = projectLaterality(`ANATOMICAL_${w}_WRIST`, answer.facing); } catch (e) { return { error: e.message }; }
    if (projected === answer.screen_side) hit = w;
  }
  return hit ? { wrist: hit } : { error: `screen_side "${answer.screen_side}" is impossible for facing "${answer.facing}".` };
}

function expectedWrist(registry, characterId, propId) {
  const props = ((registry.characters || {})[characterId] || {}).props || [];
  const prop = props.find((p) => p.item_id === propId);
  if (!prop) return { error: `the registry has no prop "${propId}" for "${characterId}".` };
  const law = String(prop.intrinsic_laterality || "");
  const w = WRISTS.find((x) => law.includes(x));
  return w ? { wrist: w } : { error: `prop "${propId}" has no intrinsic_laterality to check against.` };
}

/**
 * Checks every panel against the readings. Nothing is trusted from the reading about which file it is: each file is hashed here.
 *   registry: { characters: { id: { props: [{ item_id, intrinsic_laterality }] } } }
 *   panels: [{ slug, file, character_id, prop_id }]. This list is the coverage floor: every one needs readings.
 *   readings: inspection records (see inspector-port.mjs).
 *   exemptions: [{ slug, reason, expires: "YYYY-MM-DD" }]. One panel, a reason, an end date. Expired ones do nothing.
 *   minReaders: how many different models must agree (default 2).
 *   today: "YYYY-MM-DD" (default: the current UTC date).
 * Returns { ok, summary, results, floor }. A run over zero panels is never ok.
 */
export function checkPixelReadings({ registry, panels, readings, exemptions = [], minReaders = 2, today = new Date().toISOString().slice(0, 10) }) {
  const results = [];
  if (!Array.isArray(panels) || panels.length === 0) {
    return { ok: false, floor: { ok: false, reason: "zero panels were checked. A gate that checks nothing must fail. Fix: list the panels in the story's order file." }, summary: { panels: 0, passed: 0, failed: 0, exempt: 0 }, results };
  }
  const bad = (readings || []).filter((r) => !validateInspection(r).valid);
  for (const panel of panels) {
    const row = { slug: panel.slug, file: panel.file, status: "fail", problems: [], readers: [] };
    results.push(row);
    const ex = exemptions.find((e) => e.slug === panel.slug && e.reason && e.expires && e.expires >= today);
    if (ex) { row.status = "exempt"; row.problems.push(`exempt until ${ex.expires}: ${ex.reason}`); continue; }
    const want = expectedWrist(registry || {}, panel.character_id, panel.prop_id);
    if (want.error) { row.problems.push(want.error); continue; }
    let sha;
    try { sha = sha256File(panel.file); } catch { row.problems.push(`the file ${panel.file} cannot be read.`); continue; }
    const mine = (readings || []).filter((r) => validateInspection(r).valid && r.question_id === PROP_SIDE_QUESTION.id && r.question_version === PROP_SIDE_QUESTION.version && r.image_sha256 === sha
      && (!r.answer.character_id || r.answer.character_id === panel.character_id) && (!r.answer.prop_id || r.answer.prop_id === panel.prop_id));
    if (!mine.length) { row.problems.push(`no reading for this exact file (sha256 ${sha.slice(0, 12)}...) from question ${PROP_SIDE_QUESTION.id} v${PROP_SIDE_QUESTION.version}. Fix: read the current picture.`); continue; }
    const byModel = new Map();
    for (const r of mine) byModel.set(r.model_id, r);
    for (const [model, r] of byModel) {
      const a = r.answer;
      if (a.presence !== "worn") { row.readers.push({ model, presence: a.presence, wrist: null }); continue; }
      const seen = observedWrist(a);
      row.readers.push({ model, presence: "worn", wrist: seen.wrist || null, error: seen.error });
    }
    if (byModel.size < minReaders) row.problems.push(`${byModel.size} reader(s); ${minReaders} different models must read each panel. Fix: add another reader.`);
    for (const r of row.readers) {
      if (r.presence !== "worn") row.problems.push(`${r.model} says the prop is "${r.presence}", not worn. Fix: re-render, or add a dated exemption with a reason.`);
      else if (r.error) row.problems.push(`${r.model}: ${r.error}`);
      else if (r.wrist !== want.wrist) row.problems.push(`${r.model} read the ${r.wrist} wrist; the registry says ${want.wrist}. Fix: make a fresh render from the character card.`);
    }
    const wrists = new Set(row.readers.filter((r) => r.wrist).map((r) => r.wrist));
    if (wrists.size > 1) { row.status = "disputed"; row.problems.push("the readers disagree about the wrist, so the panel is disputed and fails."); continue; }
    if (!row.problems.length) row.status = "pass";
  }
  const passed = results.filter((r) => r.status === "pass").length;
  const exempt = results.filter((r) => r.status === "exempt").length;
  const failed = results.length - passed - exempt;
  return { ok: failed === 0, floor: { ok: true }, summary: { panels: results.length, passed, failed, exempt, invalid_readings: bad.length }, results };
}

function cli(argv) {
  if (argv.includes("--test")) {
    const os = fs.realpathSync(process.env.TMPDIR || "/tmp");
    const dir = fs.mkdtempSync(`${os}/pixel-readings-test-`);
    try {
      const pic = `${dir}/panel-1.png`;
      fs.writeFileSync(pic, "panel-bytes");
      const sha = sha256File(pic);
      const registry = { characters: { alex: { props: [{ item_id: "watch", intrinsic_laterality: "ANATOMICAL_LEFT_WRIST" }] } } };
      const panels = [{ slug: "p1", file: pic, character_id: "alex", prop_id: "watch" }];
      const mkReadings = (screenSide) => ["m1", "m2"].map((model_id) => ({
        question_id: PROP_SIDE_QUESTION.id,
        question_version: PROP_SIDE_QUESTION.version,
        image_sha256: sha,
        model_id,
        answer: { presence: "worn", frame: "screen", facing: "facing_camera", screen_side: screenSide },
      }));
      const ok = checkPixelReadings({ registry, panels, readings: mkReadings("SCREEN_RIGHT") });
      const bad = checkPixelReadings({ registry, panels, readings: mkReadings("SCREEN_LEFT") });
      if (!ok.ok || bad.ok) {
        console.error("check-pixel-readings --test: failed to pass valid / reject wrong wrist");
        return 1;
      }
      console.log("pixel check --test: pass (valid reading accepted, wrong wrist rejected)");
      return 0;
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
  const get = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
  const need = ["--registry", "--panels", "--readings"].filter((k) => !get(k));
  if (need.length) { console.error(`missing ${need.join(", ")}. Fix: node scripts/check-pixel-readings.mjs --registry <props.json> --panels <panels.json> --readings <inspections.json>`); return 2; }
  let out;
  try {
    const load = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
    out = checkPixelReadings({ registry: load(get("--registry")), panels: load(get("--panels")), readings: load(get("--readings")), exemptions: get("--exemptions") ? load(get("--exemptions")) : [], minReaders: Number(get("--min-readers") || 2) });
  } catch (e) { console.error(`cannot read the inputs: ${e.message}`); return 2; }
  if (!out.floor.ok) console.error(`pixel check: FAIL. ${out.floor.reason}`);
  for (const r of out.results.filter((x) => x.status !== "pass")) console.error(`  ${r.status.toUpperCase()} ${r.slug}: ${r.problems.join(" ")}`);
  console.log(`pixel check: ${out.ok ? "pass" : "FAIL"} (${out.summary.panels} panels, ${out.summary.passed} pass, ${out.summary.failed} fail, ${out.summary.exempt} exempt)`);
  return out.ok ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(cli(process.argv.slice(2)));
