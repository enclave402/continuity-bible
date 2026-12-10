#!/usr/bin/env node
/**
 * film-shot-list.mjs: turn a film's shot sheet and copy file into the shot list and the balloon page, and check both.
 *
 *   node scripts/film-shot-list.mjs <film dir>            writes <dir>/SHOT-LIST.md and <dir>/balloons.html
 *   node scripts/film-shot-list.mjs <film dir> --check    fails if either file is stale, or if the sheet breaks a rule
 *
 * What this is: the renderer for a diorama film (ADR-009 film fields). It reads <dir>/shot-sheet.json, <dir>/copy/film.json,
 *   the film's own character-registry.json (or the repo's) and research/SOURCES.json, and prints one block per cut: camera angle, focus band, lighting,
 *   grade, scale, doll staging, action and timed overlays. The balloon page is the same overlays as HTML and CSS only.
 * Why it exists: numbers come from scripts, never from memory (AGENTS.md, Ethos 16). The set height, the timecodes and the
 *   reading time of every balloon are computed here, so the shot list and the page can never disagree with the sheet.
 * How to use it: write the sheet and the copy, run this, read SHOT-LIST.md, open balloons.html. npm test runs --check.
 * Next step: hand each cut's block, with the surface's KEEP and AVOID lines, to the still maker one shot at a time.
 *
 * Rules it checks (each failure names the file, the cut and the fix):
 *   1. the sheet fits scripts/shot-sheet.v1.schema.json;
 *   2. the cuts add up to edit.target_runtime_s, and the film runs 60 to 90 seconds;
 *   3. every overlay's text_ref resolves to a line in the copy file, and the overlay type matches the line's kind;
 *   4. every {{token}} in the sheet and the copy is a registry id, a speaker is a person, a holding or props id is a prop;
 *   5. a balloon stays up long enough to read at edit.reading_wps, and leaves before the cut ends;
 *   6. a line that states a year names source_keys, and every key is in research/SOURCES.json (a cited history line);
 *   7. the coach speaks only in a bubble, a thought belongs to a doll on the set, a caption or title has no speaker;
 *   8. a shot that holds a prop with a facing rule (a screen, a pad) says in its staging which way it faces
 *      (docs/3-reference/AFFORDANCE-AND-DEICTIC-PROJECTION-STANDARD.md);
 *   9. every grade, location and surface the sheet names exists, and the surface is a no_text video surface.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJson, validate, withoutNotes } from "./lib.mjs";
import { open } from "../core/spine.mjs";
import { explainSchemaProblem, withPresets } from "./film-terms.mjs";
import { TOKEN } from "./names.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SHEET_SCHEMA = readJson(path.join(HERE, "shot-sheet.v1.schema.json"));
const FACING_WORDS = ["toward", "faces", "facing", "cheated", "upside down", "right way up", "turned to"];
const RUNTIME_MIN_S = 60;
const RUNTIME_MAX_S = 90;
const OVERLAY_KINDS = { bubble: ["bubble"], thought: ["thought"], caption: ["caption", "dial"], title: ["title"], "lower-third": ["caption"] };
const OFFSET_CLASS = { "above-left": "pos-above-left", "above-right": "pos-above-right", "top-center": "pos-top-center", "top-right": "pos-top-right", "top-left": "pos-top-left", "lower-third": "pos-lower-third", center: "pos-center" };

export function loadFilm(dir, root = ROOT) {
  // a shot's preset (ADR-010) is filled in under its own values, so the shot list prints what the shot really is
  const sheet = withPresets(readJson(path.join(dir, "shot-sheet.json"))).sheet;
  const copy = readJson(path.join(dir, "copy", "film.json"));
  // The film keeps its own registry when it has one (a worked example with its own cast); else the repo's via the spine.
  const own = path.join(dir, "character-registry.json");
  const registry = fs.existsSync(own) ? readJson(own) : open(root).registry;
  const sources = readJson(path.join(root, "research", "SOURCES.json")).sources || {};
  return { sheet, copy, registry, sources };
}

const words = (t) => String(t).trim().split(/\s+/).filter(Boolean).length;
const tc = (s) => { const m = Math.floor(s / 60); const r = s - m * 60; return `${String(m).padStart(2, "0")}:${r.toFixed(1).padStart(4, "0")}`; };
const tokensIn = (value) => [...JSON.stringify(value).matchAll(TOKEN)].map((m) => m[1]);

/** Every rule above, as a list of plain problems; empty means the film is sound. */
export function filmProblems({ sheet, copy, registry, sources }, dir = "<film dir>") {
  const problems = [];
  const at = (cut, msg, fix) => problems.push(`${dir}/shot-sheet.json cut ${cut}: ${msg}. Fix: ${fix}`);
  const clean = withoutNotes(structuredClone(sheet));
  for (const p of validate(SHEET_SCHEMA, clean)) {
    // a film field names its term, what it means and the fix (ADR-010); any other field keeps the schema's words
    const plain = explainSchemaProblem(p, { schema: SHEET_SCHEMA, data: clean });
    problems.push(plain !== p ? `${dir}/shot-sheet.json: ${plain}` : `${dir}/shot-sheet.json does not fit the shot sheet schema: ${p}. Fix: read docs/3-reference/CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md, section Film fields.`);
  }
  const presetRun = withPresets(sheet, undefined, `${dir}/shot-sheet.json`);
  problems.push(...presetRun.problems);
  sheet = presetRun.sheet;
  const chars = registry.characters || {};
  const lines = copy.lines || {};
  const wps = sheet.edit?.reading_wps ?? copy.film?.reading_wps;
  const surfaces = registry.render_surfaces || {};

  for (const id of tokensIn({ sheet, copy })) if (!chars[id]) problems.push(`${dir}: token {{${id}}} is not an id in character-registry.json. Fix: add the entry first, or correct the id.`);

  let total = 0;
  const scenes = sheet.scenes || {};
  for (const [sceneId, scene] of Object.entries(scenes)) {
    const surface = scene.surface;
    if (scene.grade && !(sheet.grades || {})[scene.grade]) at(sceneId, `names grade "${scene.grade}", which is not in grades`, "add the grade to the sheet's grades block or correct the name");
    if (scene.location && !(sheet.locations || {})[scene.location]) at(sceneId, `names location "${scene.location}", which is not in locations`, "add it to the sheet's locations block");
    for (const shot of scene.shots || []) {
      const cut = shot.id || "?";
      const dur = shot.timing?.duration_s || 0;
      total += dur;
      const surf = surfaces[shot.surface || surface];
      if (!surf) at(cut, `names no render surface the registry knows`, "set surface on the scene or the shot to a key of render_surfaces");
      else {
        if (surf.medium !== "video") at(cut, `surface "${shot.surface || surface}" is not a video surface`, "set medium to video on the surface, or pick a video surface");
        if (surf.no_text !== true) at(cut, `surface "${shot.surface || surface}" allows text in the picture`, "set no_text true: the balloons are an overlay, never in the frame");
      }
      const people = (shot.characters || []).map((c) => (typeof c === "string" ? c : c.who)).flatMap((w) => tokensIn(w));
      for (const c of shot.characters || []) {
        if (typeof c === "string") continue;
        for (const id of c.holding || []) {
          if (!chars[id]) at(cut, `holds "${id}", which is not a registry id`, "add the prop to character-registry.json");
          else if (chars[id].kind !== "prop") at(cut, `holds "${id}", which is a ${chars[id].kind}, not a prop`, "a hand holds a prop; name a prop id");
        }
      }
      for (const id of shot.props || []) {
        if (!chars[id]) at(cut, `lists prop "${id}", which is not a registry id`, "add the prop to character-registry.json");
        else if (chars[id].kind !== "prop") at(cut, `lists "${id}" as a prop, but it is a ${chars[id].kind}`, "props on the set are prop ids");
      }
      const facing = [...new Set([...(shot.props || []), ...(shot.characters || []).flatMap((c) => (typeof c === "string" ? [] : c.holding || []))])]
        .filter((id) => /\bfaces\b|facing|toward/.test(chars[id]?.role || ""));
      if (facing.length) {
        const staging = [shot.action || "", ...(shot.characters || []).map((c) => (typeof c === "string" ? "" : c.action || ""))].join(" ").toLowerCase();
        if (!FACING_WORDS.some((w) => staging.includes(w))) at(cut, `holds ${facing.join(", ")} but no staging line says which way it faces`, "say in the action which way the screen or page is turned (the who-is-using-it rule: toward the doll who uses it, cheated 45 degrees when the camera must see it too)");
      }
      for (const ov of shot.overlays || []) {
        const ref = String(ov.text_ref || "");
        const m = ref.match(/^copy\/film\.json#([A-Za-z0-9_-]+)$/);
        const line = m ? lines[m[1]] : null;
        if (!line) { at(cut, `overlay ${ov.id} points at "${ref}", which is not a line in copy/film.json`, "write the line in copy/film.json and point text_ref at its id"); continue; }
        if (!(OVERLAY_KINDS[ov.type] || []).includes(line.kind)) at(cut, `overlay ${ov.id} is a ${ov.type} but line ${m[1]} is a ${line.kind}`, "make the overlay type and the line kind agree");
        if (ov.in_s >= ov.out_s) at(cut, `overlay ${ov.id} leaves at ${ov.out_s} s, before it appears at ${ov.in_s} s`, "set out_s after in_s");
        if (ov.out_s > dur + 1e-9) at(cut, `overlay ${ov.id} leaves at ${ov.out_s} s but the cut lasts ${dur} s`, "shorten the overlay or lengthen the cut");
        if (!(wps > 0)) {
          at(cut, `overlay ${ov.id} has words but reading_wps is not configured in edit.reading_wps or copy.film.reading_wps`, "set edit.reading_wps (words per second) in shot-sheet.json; never rely on a hardcoded rate");
        } else {
          const need = words(line.text) / wps;
          const shown = ov.out_s - ov.in_s;
          if (shown + 1e-9 < need) at(cut, `overlay ${ov.id} shows ${words(line.text)} words for ${shown} s; at ${wps} words a second it needs ${need.toFixed(1)} s`, "hold it longer, or cut the line");
        }
        if (ov.speaker && line.speaker && ov.speaker !== line.speaker) at(cut, `overlay ${ov.id} says ${ov.speaker} speaks but the line says ${line.speaker}`, "give the line one speaker in both places");
        const speaker = tokensIn(ov.speaker || line.speaker || "")[0];
        if (["bubble", "thought"].includes(ov.type) && !speaker) at(cut, `overlay ${ov.id} is a ${ov.type} with no speaker`, "name the speaker as a token");
        if (["caption", "title", "lower-third"].includes(ov.type) && (ov.speaker || line.speaker)) at(cut, `overlay ${ov.id} is a ${ov.type} with a speaker`, "a caption has no speaker; make it a bubble or drop the speaker");
        if (speaker && chars[speaker]?.kind !== "person") at(cut, `overlay ${ov.id} speaker {{${speaker}}} is not a person`, "a prop does not speak");
        if (ov.type === "thought" && speaker && !people.includes(speaker)) at(cut, `overlay ${ov.id} is a thought of {{${speaker}}}, who is not in the shot`, "a thought belongs to a doll on the set; add the doll or make it a caption");
        if (speaker === "the-coach" && ov.type !== "bubble") at(cut, `overlay ${ov.id} gives the coach a ${ov.type}`, "the coach speaks only in a bubble with the avatar chip");
        if (/\b(19|20)\d\d\b/.test(line.text)) {
          if (!line.source_keys?.length) at(cut, `line ${m[1]} states a year with no source_keys`, "every history line is cited: add source_keys that exist in research/SOURCES.json");
        }
        for (const k of line.source_keys || []) if (!sources[k]) at(cut, `line ${m[1]} cites "${k}", which is not in research/SOURCES.json`, "record the source with node scripts/research/verify.mjs first");
      }
    }
  }
  const target = sheet.edit?.target_runtime_s;
  if (target !== undefined && Math.abs(total - target) > 1e-9) problems.push(`${dir}/shot-sheet.json: the cuts add up to ${total} s but edit.target_runtime_s says ${target}. Fix: change one or the other; numbers come from the cuts.`);
  if (total < RUNTIME_MIN_S || total > RUNTIME_MAX_S) problems.push(`${dir}/shot-sheet.json: the film runs ${total} s; the brief is ${RUNTIME_MIN_S} to ${RUNTIME_MAX_S} s. Fix: trim or add cuts.`);
  return problems;
}

/** The shot list: one block per cut, every number computed from the sheet. */
export function renderShotList({ sheet, copy, registry }, dir) {
  const out = [];
  const edit = sheet.edit || {};
  const scale = Number(String(edit.scale?.scene_scale || "1:1").split(":")[1]) || 1;
  const lines = copy.lines || {};
  const chars = registry.characters || {};
  const name = (id) => (chars[id] ? `{{${id}}}` : id); // a token, never a typed name: the shot list is a token source
  out.push("---", `what: "What this is: the shot list of ${copy.film?.title ? `the film ${copy.film.title}` : "this film"}: one block per cut with camera, focus, light, scale, staging and timed overlays."`,
    `why: "Why it exists: a still maker, a motion tool and a letterer each need the same cut described the same way; this page is generated from the shot sheet so it cannot drift from it."`,
    `how: "How to use it: take one block at a time. Camera heights are given in story metres and as the real distance above the ${edit.scale?.scene_scale || "1:1"} set. Overlays are listed with their words and sources; the picture carries none of them."`,
    `next: "Next step: regenerate with node scripts/film-shot-list.mjs ${dir} after any change to the sheet or the copy."`, "---", "",
    `# Shot list: ${copy.film?.title || "untitled"}`, "",
    `Generated by scripts/film-shot-list.mjs from ${dir}/shot-sheet.json and ${dir}/copy/film.json. Do not edit by hand.`, "",
    `- Edit: ${edit.frame_rate} fps, ${edit.resolution}, ${edit.aspect}, target ${edit.target_runtime_s} s, reading speed ${edit.reading_wps} words a second.`,
    `- Scale: ${edit.scale?.scene_scale || "1:1"} (a 1 m story height is ${(100 / scale).toFixed(1)} cm on the set); smallest subject ${edit.scale?.min_subject_px} px.`,
    `- Surface: ${[...new Set(Object.values(sheet.scenes).map((s) => s.surface))].join(", ")} (no text in the frame; balloons and captions are an overlay).`, "");
  let t0 = 0; let n = 0;
  for (const [sceneId, scene] of Object.entries(sheet.scenes)) {
    const loc = sheet.locations?.[scene.location];
    out.push(`## Scene ${sceneId}`, "", `Story day ${scene.story_day}, ${scene.time_of_day}. Location ${scene.location}: ${loc?.look || ""}`, "");
    if (scene.lighting) out.push(`Light: ${scene.lighting.regime}; key ${scene.lighting.key_direction}${scene.lighting.practicals?.length ? `; practicals in frame: ${scene.lighting.practicals.map(name).join(", ")}` : ""}.`, "");
    const g = sheet.grades?.[scene.grade];
    if (g) out.push(`Grade ${scene.grade}: key ${g.key_light}, practicals ${g.practicals}, ${g.saturation}, ${g.contrast}, lift ${g.lift}, gamma ${g.gamma}, gain ${g.gain}. Why: ${g.why}`, "");
    for (const shot of scene.shots) {
      n += 1;
      const d = shot.timing?.duration_s || 0;
      const c = shot.camera || {};
      const sc = shot.scale?.min_subject_px || edit.scale?.min_subject_px;
      out.push(`### Cut ${n}: ${shot.id}, ${tc(t0)} to ${tc(t0 + d)} (${d} s), ${shot.size || "size not set"}`, "");
      out.push(`- Camera: elevation ${c.elevation_deg} deg, azimuth ${c.azimuth_deg} deg, height ${c.height_m} m in the story (${((c.height_m || 0) * 100 / scale).toFixed(1)} cm above the set), ${c.lens_equiv_mm} mm equivalent, ${c.projection || "perspective"}. Move: ${c.camera_move || "static"}${c.move_speed ? `, ${c.move_speed}` : ""}${c.easing && c.easing !== "none" ? `, easing ${c.easing}` : ""}.`);
      if (c.focus_plane) out.push(`- Focus: a sharp band centred ${Math.round(c.focus_plane.position * 100)}% up the frame, ${Math.round((c.focus_plane.height || 0) * 100)}% of the frame tall; blur grows ${c.dof_falloff?.top || "soft"} above and ${c.dof_falloff?.bottom || "soft"} below (the tilt-shift look).`);
      out.push(`- Timing: ${shot.timing?.motion_cadence || "ones"}, time scale ${shot.timing?.time_scale ?? 1}, in by ${shot.timing?.transition_in || "cut"}, out by ${shot.timing?.transition_out || "cut"}${shot.timing?.transition_s ? ` (${shot.timing.transition_s} s)` : ""}. Smallest subject ${sc} px.`);
      for (const ch of shot.characters || []) {
        if (typeof ch === "string") { out.push(`- ${ch}`); continue; }
        out.push(`- ${ch.who}: ${ch.position || ""}${ch.action ? `; ${ch.action}` : ""}${ch.eyeline ? `; eyeline ${ch.eyeline}` : ""}${ch.holding?.length ? `; holding ${ch.holding.map(name).join(", ")}` : ""}.`);
      }
      if (shot.props?.length) out.push(`- On the set: ${shot.props.map(name).join(", ")}.`);
      if (shot.action) out.push(`- Action: ${shot.action}`);
      for (const ov of shot.overlays || []) {
        const line = lines[String(ov.text_ref).split("#")[1]] || {};
        const who = ov.speaker || line.speaker;
        out.push(`- Overlay ${ov.id} (${ov.type}${who ? `, ${who}` : ""}, ${ov.in_s} to ${ov.out_s} s${ov.anchor?.offset ? `, ${ov.anchor.offset}` : ""}): "${line.text || "?"}"${line.source_keys?.length ? ` [${line.source_keys.join(", ")}]` : ""}`);
      }
      out.push("");
      t0 += d;
    }
  }
  out.push(`Total: ${n} cuts, ${t0} s.`, "");
  return out.join("\n");
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The balloon page: the same overlays as HTML and CSS only, timed from the sheet; no script, no images, no words in the frame. */
export function renderBalloons({ sheet, copy }) {
  const lines = copy.lines || {};
  const edit = sheet.edit || {};
  const runtime = edit.target_runtime_s;
  const shots = [];
  let t0 = 0; let n = 0;
  for (const [sceneId, scene] of Object.entries(sheet.scenes)) for (const shot of scene.shots) {
    n += 1;
    const d = shot.timing?.duration_s || 0;
    const overlays = (shot.overlays || []).map((ov) => {
      const id = String(ov.text_ref).split("#")[1];
      const line = lines[id] || {};
      const speaker = ov.speaker || line.speaker || "";
      const coach = speaker === "{{the-coach}}";
      const cls = ["balloon", `balloon--${ov.type}`, coach ? "balloon--coach" : "", OFFSET_CLASS[ov.anchor?.offset] || "pos-top-center"].filter(Boolean).join(" ");
      return `      <p class="${cls}" style="--in:${ov.in_s}s;--out:${ov.out_s}s;--dur:${d}s"${speaker ? ` data-speaker="${esc(speaker)}"` : ""} data-line="${esc(id)}">${coach ? '<span class="coach-chip" aria-label="{{the-coach}}"></span>' : ""}<span class="balloon__text">${esc(line.text || "")}</span></p>`;
    }).join("\n");
    shots.push(`    <section class="shot shot--${sceneId}" id="cut-${esc(shot.id)}" style="--start:${t0}s;--dur:${d}s" aria-label="Cut ${n}, ${esc(shot.size || "")}">
      <div class="frame" role="img" aria-label="${esc(sheet.locations?.[scene.location]?.look || scene.location || "")}"><span class="frame__band"></span><span class="frame__label">${esc(shot.id)} · ${esc(scene.location || "")}</span></div>
${overlays}
    </section>`);
    t0 += d;
  }
  const transcript = [];
  for (const scene of Object.values(sheet.scenes)) for (const shot of scene.shots) for (const ov of shot.overlays || []) {
    const id = String(ov.text_ref).split("#")[1]; const line = lines[id] || {};
    const who = ov.speaker || line.speaker;
    transcript.push(`      <li data-line="${esc(id)}"><b>${esc(shot.id)}</b> ${who ? `<i>${esc(who)}</i> ` : ""}${esc(line.text || "")}${line.source_keys?.length ? ` <small>[${esc(line.source_keys.join(", "))}]</small>` : ""}</li>`);
  }
  return `<!doctype html>
<!--
What this is: the balloon overlay page of the film "${esc(copy.film?.title || "")}": every speech balloon, thought and caption as HTML and CSS, timed from the shot sheet.
Why it exists: the words are never drawn into a frame. As HTML they stay readable, translatable and reachable by a screen reader, and one edit in copy/film.json changes them everywhere.
How to use it: open it in a browser; tick Play. The frames are placeholders for the rendered stills. A {{the-coach}} balloon is the one with the gold rim and the chip. With reduced motion on, every cut is laid out as a strip and nothing moves. The transcript at the foot is the same words in order.
Next step: regenerate with node scripts/film-shot-list.mjs after any change to the sheet or the copy; never edit this file by hand.
Generated by scripts/film-shot-list.mjs. Speakers are registry tokens in data-speaker; a builder renders the names.
-->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(copy.film?.title || "Film")}</title>
<link rel="stylesheet" href="balloons.css">
</head>
<body>
<main class="player" style="--runtime:${runtime}s">
  <h1>${esc(copy.film?.title || "")}</h1>
  <p class="lede">${esc(copy.film?.first_screen === "silent" ? "A silent film. The balloons are the voices." : "")} ${runtime} seconds, ${n} cuts.</p>
  <input type="checkbox" id="play" class="play-toggle"><label for="play" class="play-label"><span class="play-label__play">Play</span><span class="play-label__pause">Pause</span></label>
  <a class="skip" href="#transcript">Skip the film</a>
  <div class="stage">
${shots.join("\n")}
  </div>
  <section id="transcript" class="transcript" aria-label="Transcript">
    <h2>Transcript</h2>
    <p>${esc(copy.transcript_note || "")}</p>
    <ol>
${transcript.join("\n")}
    </ol>
  </section>
</main>
</body>
</html>
`;
}

export function run(argv = process.argv.slice(2)) {
  const check = argv.includes("--check");
  const dir = argv.find((a) => !a.startsWith("--"));
  if (!dir) { console.error("usage: node scripts/film-shot-list.mjs <film dir> [--check]"); return 2; }
  const rel = path.relative(ROOT, path.resolve(dir)) || dir;
  const film = loadFilm(path.resolve(dir));
  const problems = filmProblems(film, rel);
  if (problems.length) { console.error(`film-shot-list: ${problems.length} problem(s):`); for (const p of problems) console.error(`  - ${p}`); return 1; }
  const list = renderShotList(film, rel);
  const page = renderBalloons(film);
  const listFile = path.join(dir, "SHOT-LIST.md");
  const pageFile = path.join(dir, "balloons.html");
  if (check) {
    const stale = [];
    if (!fs.existsSync(listFile) || fs.readFileSync(listFile, "utf8") !== list) stale.push(listFile);
    if (!fs.existsSync(pageFile) || fs.readFileSync(pageFile, "utf8") !== page) stale.push(pageFile);
    if (stale.length) { console.error(`film-shot-list: stale: ${stale.join(", ")}. Fix: node scripts/film-shot-list.mjs ${rel} and commit the result.`); return 1; }
    console.log(`film-shot-list: ${rel} is sound and current (${Object.values(film.sheet.scenes).reduce((a, s) => a + s.shots.length, 0)} cuts, ${film.sheet.edit?.target_runtime_s} s).`);
    return 0;
  }
  fs.writeFileSync(listFile, list);
  fs.writeFileSync(pageFile, page);
  console.log(`film-shot-list: wrote ${listFile} and ${pageFile}`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(run());
