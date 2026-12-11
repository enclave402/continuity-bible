#!/usr/bin/env node
/**
 * plan-film.mjs: plan a film shot by answering plain questions, look up a film word, or list the ready-made looks.
 *
 * What this is: the guided way to fill the film fields of a shot sheet. Before each question it shows what the word means and a safe answer.
 * Why it exists: a beginner should plan a film with this tool alone, with no other app and no search, and never type a number they do not understand.
 * How to use it: run it with --ask and your shot sheet. Press Enter for the safe answer, type ? for more help, or answer in your own words.
 * Next step: run node scripts/check.mjs after you write a shot. It checks the whole sheet.
 *
 *   node scripts/plan-film.mjs --ask --sheet <shot-sheet.json> --scene <name> [--shot <id>] [--copy <copy file>] [--write]
 *   node scripts/plan-film.mjs --explain <word or question>      what a film word means, with its safe answer
 *   node scripts/plan-film.mjs --looks                            every preset (ready-made look) and what it sets
 *
 * Terms, each with its concept page in the continuity bible:
 *   one home for each fact: docs/4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md
 *   gate: docs/4-explanation/concepts/GATE.md
 *
 * Every word it shows comes from scripts/film-terms.v1.json and scripts/film-presets.v1.json; the questions and their order
 * are the glossary's ask lists. It reads answers like "15 down", "close", "make it look tiny" and "48 frames", and says
 * how it read each one, so nothing is misread in silence (ADR-004's lesson, ADR-010). The words on screen go into the
 * copy file; the shot sheet gets only a text_ref. Without --write nothing is saved: the shot is printed for you to check.
 * Run it from the folder that holds your character-registry.json, so speakers and surfaces can be checked.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { continuityStories, globToRegExp, loadRegistry, readJson, registryPath, surfacesOf, validate, writeJsonLike, resolveSchema } from "./lib.mjs";
import { applyPresets, chainAt, describeShot, explainSchemaProblem, glossaryLink, loadFilm, lookupTerms, matchPresets, normalize, parseAnswer, parsePath, termCard, termFields, tokenizeNames, GLOSSARY_PAGE } from "./film-terms.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SHEET_SCHEMA = readJson(resolveSchema("shot-sheet.v1.schema.json"));
const BASE = { film: "$", scene: "$.scenes.x", shot: "$.scenes.x.shots[0]", overlay: "$.scenes.x.shots[0].overlays[0]" };
const MAX_TRIES = 3;
// the shortest time any caption stays up, even a short one: the DCMP Captioning Key asks for at least 1 second and 10
// frames (about 1.42 s; research finding ftcs-05), rounded up to the next half second
const MIN_UP_S = 1.5;
const OFFSET_FOR = { bubble: "above-left", thought: "above-right", caption: "lower-third", "lower-third": "lower-third", title: "center" };
const YES = /^(y|yes|yeah|yep|sure|ok|okay|please|another|more|one more|keep|keep it)$/;
const NO = /^(n|no|nope|done|stop|finished|that's all|thats all|no more)$/;
const REST = /^(rest|the rest|safe for the rest|all safe|safe answers|safe for all|skip the rest|enter for the rest)$/;

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const getPath = (o, dotted) => dotted.split(".").reduce((v, k) => (v == null ? undefined : v[k]), o);
function setPath(o, dotted, value) {
  const keys = dotted.split(".");
  let n = o;
  for (const k of keys.slice(0, -1)) { if (!isObj(n[k])) n[k] = {}; n = n[k]; }
  n[keys[keys.length - 1]] = value;
}
function dropPath(o, dotted) {
  const keys = dotted.split(".");
  const parent = keys.slice(0, -1).reduce((v, k) => (v == null ? undefined : v[k]), o);
  if (isObj(parent)) delete parent[keys[keys.length - 1]];
  for (let i = keys.length - 1; i > 0; i--) { const p = getPath(o, keys.slice(0, i).join(".")); if (isObj(p) && !Object.keys(p).length) dropPath(o, keys.slice(0, i).join(".")); }
}
/** a under b: b's values win, objects merge key by key. */
const underlay = (a, b) => { const out = structuredClone(a || {}); for (const [k, v] of Object.entries(b || {})) out[k] = isObj(v) && isObj(out[k]) ? underlay(out[k], v) : v; return out; };
const nodeFor = (step, field) => chainAt(SHEET_SCHEMA, parsePath(`${BASE[step]}.${field}`)).at(-1);
const show = (v) => (typeof v === "string" ? v : JSON.stringify(v));
const words = (t) => String(t).trim().split(/\s+/).filter(Boolean).length;
const up = (x, step = 0.1) => Math.ceil(x / step - 1e-9) * step;

/** Does a question's when hold for the block planned so far? */
function holds(when, block) {
  if (!when) return true;
  if (when.any) return when.any.some((w) => holds(w, block));
  const v = getPath(block, when.field);
  if (when.set) return v !== undefined;
  if (when.in) return when.in.includes(v);
  if (when.not_in) return v !== undefined && !when.not_in.includes(v);
  return true;
}

/**
 * One guided session. ask(prompt) returns the next answer, or null when the input has ended; say(line) prints.
 * Returns { sheet, copy, shots: [ids], wrote: false } with the planned changes applied to copies of sheet and copy.
 */
export async function guidedSession({ ask, say, sheet: given, scene: slug, shotId, copy: givenCopy, copyRef, registry = null, storyDays = null, film = loadFilm() }) {
  const sheet = structuredClone(isObj(given) ? given : {});
  const copy = structuredClone(isObj(givenCopy) ? givenCopy : { lines: {} });
  if (!isObj(copy.lines)) copy.lines = {};
  sheet.scenes ||= {};
  let ended = false;
  const read = async (prompt) => { if (ended) return null; const a = await ask(prompt); if (a === null) ended = true; return a; };
  const context = () => ({ frameHeight: Number(String(sheet.edit?.resolution || "").split("x")[1]) || 0, fps: sheet.edit?.frame_rate });

  /** One question: shows the plain question, then the film word and what it means; reads answers until one fits. Returns { value } or { skip: true }. */
  async function question(q, step, n, total, { preset, block = {}, fast = false } = {}) {
    const t = film.terms[q.term];
    const node = nodeFor(step, q.field);
    const presetValue = preset ? getPath(preset.fragment, q.field) : undefined;
    // a better safe answer when the block already says something (an evening scene gets evening light)
    const hinted = (q.default_when || []).find((d) => d.in.includes(normalize(getPath(block, d.field) ?? "")));
    const fallback = presetValue !== undefined ? presetValue : hinted ? hinted.value : q.optional ? undefined : t.safe_value;
    if (fast) {
      say(`  ${q.q} → ${fallback !== undefined ? `${show(fallback)} (${presetValue !== undefined && !preset.tool ? `your look, ${preset.name}` : "the safe answer"})` : "left out"}`);
      return fallback !== undefined ? { value: fallback, fromPreset: presetValue !== undefined && fallback === presetValue } : { skip: true };
    }
    say("");
    say(`[${n}/${total}] ${q.q}`);
    say(`  Film word: ${t.name} (${q.field}). ${t.plain}`);
    say(`  Not sure? ${hinted ? `${show(hinted.value)}, because ${hinted.field.replace(/_/g, " ")} is ${getPath(block, hinted.field)}. ` : ""}${t.safe_default}`);
    if (t.choices) say(`  Choices: ${Object.entries(t.choices).map(([k, v]) => `${k} (${v})`).join("; ")}`);
    else if (node?.["x-value-terms"]) {
      // one choice a line, with what it means, so a beginner can pick "insert" for "a close look at the note"
      say("  Choices:");
      for (const x of node["x-value-terms"].map((id) => film.terms[id]).filter(Boolean)) say(`    ${x.value}: ${x.plain.split(/(?<=\.)\s/)[0]}`);
    }
    else if (node?.enum) say(`  Choices: ${node.enum.join(", ")}`);
    if (presetValue !== undefined) say(`  ${preset.tool ? "The tool picks" : `Your look, ${preset.name}, picks`} ${show(presetValue)}: ${preset.why[q.field] || ""}`.trimEnd());
    say(`  [Enter = ${fallback !== undefined ? show(fallback) : "leave it out"}, ? = more help, skip = leave it out${step === "shot" ? ", rest = safe answers for the rest of this shot" : ""}]`);
    let lastUnsure = null;
    let pending = null;
    for (let tries = 1; ; tries++) {
      const a = pending !== null ? pending : await read("> ");
      pending = null;
      if (a !== null && REST.test(normalize(a)) && step === "shot") {
        say(`  → ${fallback !== undefined ? show(fallback) : "left out"}; the rest of this shot takes the safe answers`);
        return fallback !== undefined ? { value: fallback, fromPreset: presetValue !== undefined && fallback === presetValue, rest: true } : { skip: true, rest: true };
      }
      if (a === null) {
        say(fallback !== undefined ? `  (no more answers: took ${show(fallback)})` : "  (no more answers: left it out)");
        return fallback !== undefined ? { value: fallback, fromPreset: presetValue !== undefined && fallback === presetValue } : { skip: true };
      }
      const r = parseAnswer(a, { node, termId: q.term, film, context: context() });
      if (r.help) { for (const l of termCard(q.term, { film })) say(`  ${l}`); say(`  ${q.q}`); tries -= 1; continue; }
      if (r.useDefault) {
        if (fallback === undefined) { say(`  → left out${r.note ? ` (${r.note})` : ""}`); return { skip: true }; }
        say(`  → ${show(fallback)}${r.note ? ` (${r.note})` : ""}`);
        return { value: fallback, fromPreset: presetValue !== undefined && fallback === presetValue };
      }
      if (r.skip) { say("  → left out"); return { skip: true }; }
      if (r.unsure && normalize(a) !== lastUnsure) {
        lastUnsure = normalize(a);
        say(`  ? ${r.note}. Type one of them, or type the same words again to keep yours.${lookHint(a, step)}`);
        tries -= 1;
        continue;
      }
      if (r.value !== undefined && r.confirm) {
        // allowed, but often a mistake: ask before keeping it (a phone's real lens number; "15" meant as down)
        say(`  ? ${r.confirm}.`);
        say(`  Keep ${show(r.value)}? [Enter or yes = keep it; or type another answer]`);
        const again = await read("> ");
        if (again === null || !again.trim() || YES.test(normalize(again))) { say(`  → ${show(r.value)}${r.note ? `  (${r.note})` : ""}`); return { value: r.value }; }
        pending = again;
        tries -= 1;
        continue;
      }
      if (r.value !== undefined) { say(`  → ${show(r.value)}${r.note ? `  (${r.note})` : ""}`); return { value: r.value }; }
      say(`  ✗ ${r.problem}.${lookHint(a, step)}`);
      if (tries >= MAX_TRIES) {
        say(fallback !== undefined ? `  Taking ${show(fallback)} for now. You can change it later in the sheet. More help: ${glossaryLink(q.term)}` : `  Leaving it out for now. More help: ${glossaryLink(q.term)}`);
        return fallback !== undefined ? { value: fallback } : { skip: true };
      }
      say("  Try again, or type ? for more help.");
    }
  }

  /** When an answer sounds like a ready-made look, say where looks are picked. */
  function lookHint(a, step) {
    if (step !== "shot") return "";
    const hit = matchPresets(a, film.presets)[0];
    return hit && hit.score >= 10 ? ` That sounds like the look ${film.presets[hit.id].name} (${hit.id}); looks are picked at the start of each shot, or written as "preset": "${hit.id}" on the shot.` : "";
  }

  /** Ask a list of questions into a block (the edit block, a scene header, a shot). */
  async function fill(step, block, { preset, keepExisting = true } = {}) {
    // a look the person chose to keep answers its own questions; only the others are asked
    const list = film.ask[step].filter((q) => !(keepExisting && getPath(block, q.field) !== undefined) && !(preset?.keep && getPath(preset.fragment, q.field) !== undefined));
    let n = 0, fast = false;
    for (const q of list) {
      if (!holds(q.when, preset ? underlay(preset.fragment, block) : block)) continue;
      n += 1;
      const r = await question(q, step, n, list.length, { preset, block: preset ? underlay(preset.fragment, block) : block, fast });
      if (r.rest) fast = true;
      if (r.skip) { dropPath(block, q.field); continue; }
      if (r.fromPreset) continue; // the preset supplies it; the shot only names the preset
      setPath(block, q.field, r.value);
    }
  }

  say("Film planner. Each question shows what the word means and a safe answer.");
  say("Press Enter to take the safe answer. Type ? for more help. Answer in your own words if you like: \"15 down\", \"close\", \"make it look tiny\".");
  // 1. the film as a whole: asked once, then kept in the sheet's edit block
  sheet.edit ||= {};
  const missingFilm = film.ask.film.filter((q) => sheet.edit[q.field.replace(/^edit\./, "")] === undefined);
  if (missingFilm.length) {
    say("");
    say("First, the film as a whole. You answer these once.");
    const edit = { edit: sheet.edit };
    let n = 0;
    for (const q of missingFilm) { n += 1; const r = await question(q, "film", n, missingFilm.length, { block: edit }); if (!r.skip) setPath(edit, q.field, r.value); }
  } else say(`The film is set: ${Object.entries(sheet.edit).filter(([k]) => typeof sheet.edit[k] !== "object").map(([k, v]) => `${k} ${v}`).join(", ")}.`);
  // 2. the scene header
  const isNew = !isObj(sheet.scenes[slug]);
  const scene = sheet.scenes[slug] ||= { shots: [] };
  if (!Array.isArray(scene.shots)) scene.shots = [];
  if (isNew) {
    say("");
    say(`New scene "${slug}". A few questions about the scene, then its shots.`);
    const others = Object.values(sheet.scenes).filter((s) => s !== scene && isObj(s));
    // the defaults come from the last scene of the story, not from a product card or a cover
    const lastWith = (field) => [...others].reverse().find((o) => o[field] !== undefined)?.[field];
    const surfaces = Object.entries(registry?.render_surfaces || {}).filter(([k]) => !k.startsWith("_"));
    const pick = async (what, help, choices, def) => {
      say("");
      say(what);
      if (choices.length) for (const [k, label] of choices) say(`    ${k}${label ? `: ${label}` : ""}`);
      say(`  [Enter = ${def !== undefined ? def : "leave it out"}, ? = more help]`);
      for (let tries = 1; ; tries++) {
        const a = await read("> ");
        if (a === null || !a.trim()) { if (def !== undefined) say(`  → ${def}`); else say("  → left out"); return def; }
        if (/^\?+$|^help$/i.test(a.trim())) { say(`  ${help}`); tries -= 1; continue; }
        const hit = choices.length ? choices.find(([k, label]) => normalize(k) === normalize(a) || (label && normalize(label).startsWith(normalize(a)))) : [a.trim()];
        if (hit) { say(`  → ${hit[0]}`); return hit[0]; }
        say(`  ✗ "${a}" is not one of the choices. Type one of: ${choices.map(([k]) => k).join(", ")}.`);
        if (tries >= MAX_TRIES) { say(def !== undefined ? `  Taking ${def} for now.` : "  Leaving it out for now."); return def; }
      }
    };
    if (surfaces.length) {
      const story = surfaces.filter(([, s]) => s.continuity !== false);
      const video = story.find(([, s]) => s.medium === "video");
      const def = lastWith("surface") && surfaces.some(([k]) => k === lastWith("surface")) && registry.render_surfaces[lastWith("surface")].continuity !== false ? lastWith("surface") : (video || story[0] || surfaces[0])[0];
      const v = await pick("Where will these pictures be used? (The tool calls this the surface.)", "A surface is a place a picture is used, like a story page or a product card. Each has its own look rules in the registry. Pick the one for your story.", surfaces.map(([k, s]) => [k, `${s.name}${s.medium ? `, ${s.medium}` : ""}${s.continuity === false ? ", not part of the story" : ""}`]), def);
      if (v !== undefined) scene.surface = v;
    }
    const days = Object.entries(storyDays || {}).map(([k, d]) => [k, d?.label || ""]);
    const day = await pick("Which day of the story is it?", "Your story is split into days. Each day starts with the characters as their cards describe them. Pick the day this scene happens on.", days, lastWith("story_day") ?? days[0]?.[0]);
    if (day !== undefined) scene.story_day = day;
    const places = Object.entries(sheet.locations || {}).map(([k, l]) => [k, l?.look ? l.look.split(",")[0] : ""]);
    const place = await pick("Where does it happen?", "The place, by its short name. The look of each place is written once in the shot sheet, under locations.", places, lastWith("location"));
    if (place !== undefined) scene.location = place;
    const time = await pick("What time of day is it in the story? (morning, evening, night ...)", "The time of day in the story. It decides the light and the words the picture must not show, like daylight at night.", [], lastWith("time_of_day"));
    if (time !== undefined) scene.time_of_day = time;
  }
  await fill("scene", scene);
  // 3. the shots
  const planned = [];
  for (let round = 0; ; round++) {
    const ids = scene.shots.map((s, i) => (isObj(s) && s.id ? String(s.id) : String(i + 1)));
    const nextId = () => {
      const lastId = ids[ids.length - 1];
      const m = lastId && lastId.match(/^(.*?)([a-y])$/);
      if (m) return `${m[1]}${String.fromCharCode(m[2].charCodeAt(0) + 1)}`;
      if (lastId && /^\d+$/.test(lastId)) return String(Number(lastId) + 1);
      return `${slug.split("-")[0]}a`;
    };
    const id = round === 0 && shotId ? String(shotId) : nextId();
    const at = ids.indexOf(id);
    const shot = at >= 0 ? structuredClone(scene.shots[at]) : { id };
    say("");
    say(`Shot ${id} of scene ${slug}${at >= 0 ? " (changing the shot that is already there)" : ""}.`);
    // the look: a preset, picked by name or by plain words
    let preset = null;
    if (shot.preset === undefined) {
      say("");
      say("Pick a look, or say how the shot should feel in your own words. A look answers most of the camera questions for you.");
      say("Press Enter for no look: then you get about 16 questions, and Enter on each takes the safe answer.");
      for (const [pid, p] of Object.entries(film.presets)) say(`  ${pid}: ${p.plain}`);
      for (let tries = 1; ; tries++) {
        const a = await read("> ");
        if (a === null || !a.trim() || /^(none|no|nope|skip)$/i.test(a.trim())) { say("  → no look; you set each value"); break; }
        const hits = matchPresets(a, film.presets);
        const best = hits.filter((h) => h.score === hits[0]?.score);
        if (best.length === 1) {
          const p = film.presets[best[0].id];
          say(`  → ${best[0].id}: ${p.name}. ${p.plain}`);
          for (const st of p.sets) say(`     ${film.terms[st.term]?.name || st.field}: ${show(st.value)}. ${st.why}`);
          say("  Use this look? [Enter = yes, no = pick another]");
          const ok = await read("> ");
          if (ok === null || !ok.trim() || YES.test(normalize(ok))) { shot.preset = best[0].id; break; }
          say("");
          say("Which look, then? Type its name from the list above, or press Enter for none.");
          continue;
        }
        say(best.length > 1 ? `  ✗ "${a}" could be ${best.map((h) => `${h.id} (${film.presets[h.id].name})`).join(" or ")}. Type the one you mean.` : `  ✗ No look matches "${a}". Type one of the names above, or press Enter for none.`);
        if (tries >= MAX_TRIES) { say("  No look for now."); break; }
      }
    }
    if (shot.preset !== undefined) {
      const names = [].concat(shot.preset).filter((p) => film.presets[p]);
      const fragment = applyPresets({ preset: names }, film.presets).shot;
      const why = Object.fromEntries(names.flatMap((p) => film.presets[p].sets.map((s) => [s.field, s.why])));
      for (const f of Object.keys(why)) if (f.split(".").length === 3) why[f.split(".").slice(0, 2).join(".")] ||= why[f];
      // a preset that sets a whole block (focus_plane) answers each of its fields
      for (const s of names.flatMap((p) => film.presets[p].sets)) if (isObj(s.value)) for (const k of Object.keys(s.value)) why[`${s.field}.${k}`] = s.why;
      preset = { name: names.map((p) => film.presets[p].name).join(" + "), fragment, why };
      say("");
      say(`Keep every value ${preset.name} sets, and only answer the questions it leaves open? [Enter = yes, check = go through each one]`);
      const keep = await read("> ");
      preset.keep = keep === null || !/^(check|no|n|each|go through)/i.test(keep.trim());
      say(preset.keep ? "  → keeping the look" : "  → you will see each value, with the look's answer as the safe one");
    }
    // who is in the shot and what happens: not film words, but a scene is not planned without them
    if (!Array.isArray(shot.characters) || !shot.characters.length) {
      say("");
      say("Who is in this shot? Type their names or tokens, with commas between them, like {{sam-hayes}}, {{chloe-jenkins}}. Press Enter for nobody.");
      const people = Object.entries(registry?.characters || {}).filter(([, e]) => e.kind !== "prop").map(([k, e]) => `${e.name} {{${k}}}`);
      if (people.length) say(`  The registry has: ${people.join(", ")}`);
      for (let tries = 1; ; tries++) {
        const a = await read("> ");
        if (a === null || !a.trim() || /^(nobody|no one|none|noone|nothing)$/i.test(a.trim())) { say("  → nobody"); break; }
        const got = a.split(/,|\band\b|&/).map((x) => x.trim()).filter(Boolean).map((x) => resolveSpeaker(x, registry));
        const bad = got.filter((g) => !g.value);
        if (!bad.length) { shot.characters = got.map((g) => g.value); say(`  → ${shot.characters.join(", ")}${got.some((g) => g.note) ? `  (${got.filter((g) => g.note).map((g) => g.note).join("; ")})` : ""}`); break; }
        say(`  ✗ ${bad.map((g) => g.problem).join("; ")}.`);
        if (tries >= MAX_TRIES) { say("  Nobody for now. You can add them later in the sheet."); break; }
      }
    }
    if (shot.action === undefined) {
      say("");
      say("What happens in this shot, in one line? Use tokens for names, like {{sam-hayes}} opens the door. Press Enter to leave it out.");
      const a = await read("> ");
      if (a !== null && a.trim()) {
        const named = tokenizeNames(a.trim(), registry);
        shot.action = named.text;
        say(`  → ${shot.action}${named.changes.length ? `  (names are written as tokens: ${named.changes.join(", ")})` : ""}`);
        const cast = new Set((shot.characters || []).map((c) => (typeof c === "string" ? c : c?.who)));
        const missing = [...new Set((shot.action.match(/\{\{[a-z0-9-]+\}\}/g) || []))].filter((tok) => !cast.has(tok) && registry?.characters?.[tok.slice(2, -2)]?.kind !== "prop");
        if (missing.length) {
          say(`  ${missing.join(" and ")} ${missing.length > 1 ? "are" : "is"} in the action but not in the shot. Add ${missing.length > 1 ? "them" : "them"} to who is in it? [Enter = yes, no = leave it]`);
          const ok = await read("> ");
          if (ok === null || !ok.trim() || YES.test(normalize(ok))) { shot.characters = [...(shot.characters || []), ...missing]; say(`  → in the shot: ${shot.characters.join(", ")}`); }
        }
      } else say("  → left out");
    }
    await fill("shot", shot, { preset, keepExisting: at >= 0 });
    // the words on screen
    const overlays = Array.isArray(shot.overlays) ? shot.overlays : [];
    const length = shot.timing?.duration_s;
    const wps = sheet.edit?.reading_wps;
    for (let k = overlays.length + 1; ; k++) {
      say("");
      say(`${k === 1 ? "Any" : "More"} words on screen in this shot? ${film.terms.overlay.plain}`);
      say(`  Kinds: ${Object.entries(film.terms["overlay-type"].choices).map(([kk, v]) => `${kk} (${v})`).join("; ")}.`);
      say("  [Enter = no words]");
      const a = await read("> ");
      if (a === null || !a.trim() || /^(no|none|nope|n|skip)$/i.test(a.trim())) { say("  → no more words"); break; }
      if (/^\?+$|^help$/i.test(a.trim())) { for (const l of termCard("overlay", { film })) say(`  ${l}`); k -= 1; continue; }
      const typeQ = film.ask.overlay.find((q) => q.field === "type");
      let typeR = parseAnswer(a, { node: nodeFor("overlay", "type"), termId: typeQ.term, film });
      if (typeR.value === undefined && YES.test(normalize(a))) typeR = { value: film.terms["overlay-type"].safe_value };
      if (typeR.value === undefined) { say(`  ✗ ${typeR.problem || "not a kind of words"}. Type one of: ${Object.keys(film.terms["overlay-type"].choices).join(", ")}.`); k -= 1; continue; }
      const ov = { id: `${id}-${k}`, type: typeR.value };
      say(`  → ${ov.type}`);
      let n = 0;
      const total = film.ask.overlay.length - 1;
      for (const q of film.ask.overlay.filter((qq) => qq.field !== "type")) {
        if (!holds(q.when, ov)) continue;
        n += 1;
        if (q.field === "words") {
          say("");
          say(`[${n}/${total}] The words`);
          say(`  ${q.q} The shot gets a pointer to them, text_ref. ${film.terms[q.term].plain}`);
          let text = "";
          if (ov._typed) {
            say(`  You typed these already: "${ov._typed}". [Enter = use them, or type new words]`);
            const w = await read("> ");
            text = w === null || !w.trim() ? ov._typed : w.trim();
          }
          for (let tries = 1; tries <= MAX_TRIES && !text; tries++) { const w = await read("> "); text = w === null ? "" : w.trim(); if (!text && w !== null) say("  ✗ Type the words, or Ctrl-D to stop."); if (w === null) break; }
          if (!text) { say("  No words given; this overlay is dropped."); ov.dropped = true; break; }
          const named = tokenizeNames(text, registry);
          if (named.changes.length) { text = named.text; say(`  (names are written as tokens, so the checker can test them: ${named.changes.join(", ")})`); }
          const lineId = `${slug}-${ov.id}`.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
          copy.lines[lineId] = { kind: ov.type, ...(ov.speaker ? { speaker: ov.speaker } : {}), text };
          ov.text_ref = `${copyRef}#${lineId}`;
          ov._words = words(text);
          say(`  → saved in the copy file as line ${lineId}; the shot gets text_ref ${ov.text_ref}`);
          continue;
        }
        if (q.field === "speaker") {
          const t = film.terms.speaker;
          say("");
          say(`[${n}/${total}] ${t.name}  (speaker)`);
          say(`  ${t.plain}`);
          say(`  ${q.q}`);
          const cast = (shot.characters || []).map((c) => (typeof c === "string" ? c : c?.who)).filter(Boolean);
          if (cast.length) say(`  In this shot: ${cast.join(", ")}`);
          for (let tries = 1; ; tries++) {
            const w = await read("> ");
            const said = w === null ? "" : w.trim();
            const token = resolveSpeaker(said, registry);
            if (token.value) { ov.speaker = token.value; say(`  → ${token.value}${token.note ? `  (${token.note})` : ""}`); break; }
            if (said.split(/\s+/).length >= 3 || /[.!?]$/.test(said)) {
              // a beginner often types the words first: keep them for the next question, and ask for the speaker again
              ov._typed = said;
              say("  That looks like the words, not who says them. They are kept for the next question.");
              say(`  Who says them? ${cast.length ? `In this shot: ${cast.join(", ")}` : "Type a name or a token, like {{sam-hayes}}."}`);
              tries -= 1;
              continue;
            }
            say(`  ✗ ${token.problem}.`);
            if (w === null || tries >= MAX_TRIES) { say("  Leaving the speaker out; the checker will ask for it on a bubble."); break; }
          }
          continue;
        }
        if (q.field === "anchor.offset") {
          const taken = overlays.map((o) => o.anchor?.offset).filter(Boolean);
          const usual = OFFSET_FOR[ov.type];
          const offset = taken.includes(usual) && usual.startsWith("above-") ? (usual === "above-left" ? "above-right" : "above-left") : usual;
          const why = offset === usual ? `the usual place for a ${ov.type}` : `${usual} is taken by the words before, so this one goes on the other side`;
          const r = await question(q, "overlay", n, total, { preset: { tool: true, name: "the kind of words", fragment: { anchor: { offset } }, why: { "anchor.offset": why } } });
          if (!r.skip) setPath(ov, "anchor.offset", r.value);
          if (ov.speaker && (ov.type === "bubble" || ov.type === "thought")) setPath(ov, "anchor.who", ov.speaker);
          continue;
        }
        if (q.field === "out_s") {
          // the shortest time the words can stay up: their word count at the reading speed, worked out here, never typed
          const need = wps > 0 && ov._words ? up(ov._words / wps) : undefined;
          const start = typeof ov.in_s === "number" ? ov.in_s : 0;
          const def = +(start + (need !== undefined ? Math.max(need, MIN_UP_S) : 2)).toFixed(1);
          const why = need !== undefined ? `${ov._words} words at ${wps} a second need ${need.toFixed(1)} s` : "two seconds; set edit.reading_wps and the tool works out the reading time for you";
          const r = await question(q, "overlay", n, total, { preset: { tool: true, name: "the reading time", fragment: { out_s: def }, why: { out_s: why } } });
          if (!r.skip) ov.out_s = r.value;
          if (length !== undefined && ov.out_s > length) say(`  ! The shot lasts ${length} s, so the words would outlive it. Make the shot longer, shorten the words, or start them sooner.`);
          if (need !== undefined && ov.out_s - ov.in_s + 1e-9 < need) say(`  ! ${why}; ${+(ov.out_s - ov.in_s).toFixed(2)} s is too short to read. The checker will refuse it.`);
          continue;
        }
        const r = await question(q, "overlay", n, total, q.field === "in_s" ? { preset: { tool: true, name: "the usual start", fragment: { in_s: film.terms["overlay-time"].safe_value }, why: { in_s: "half a second in, so the eye can find the picture first" } } } : {});
        if (!r.skip) setPath(ov, q.field, r.value);
      }
      if (ov.dropped) continue;
      const clash = overlays.find((o) => o.anchor?.offset && o.anchor.offset === ov.anchor?.offset && o.in_s < ov.out_s && ov.in_s < o.out_s);
      if (clash) say(`  ! ${clash.id} is in the same place (${clash.anchor.offset}) at the same time. Move one, or let one leave before the other comes.`);
      delete ov._words;
      delete ov._typed;
      overlays.push(ov);
    }
    if (overlays.length) shot.overlays = overlays;
    // the result: shown, checked against the schema, kept in the copies
    const problems = validate(SHEET_SCHEMA, { scenes: { [slug]: { shots: [shot] } } }).map((p) => explainSchemaProblem(p, { schema: SHEET_SCHEMA, data: { edit: sheet.edit, scenes: { [slug]: { shots: [shot] } } } }));
    say("");
    say(`Shot ${id} in plain words:`);
    for (const l of describeShot(applyPresets(shot, film.presets).shot, SHEET_SCHEMA, film)) say(`  ${l}`);
    say("");
    say(`Shot ${id}, as it goes into the shot sheet:`);
    say(JSON.stringify(shot, null, 2));
    if (shot.preset !== undefined) {
      const filled = applyPresets(shot, film.presets).shot;
      say(`With the look filled in, the checker reads: camera ${JSON.stringify(filled.camera || {})}${filled.timing ? `, timing ${JSON.stringify(filled.timing)}` : ""}${filled.scale ? `, scale ${JSON.stringify(filled.scale)}` : ""}`);
    }
    for (const p of problems) say(`  ✗ ${p}`);
    if (at >= 0) scene.shots[at] = shot; else scene.shots.push(shot);
    planned.push(id);
    const runtime = Object.values(sheet.scenes).flatMap((s) => (Array.isArray(s?.shots) ? s.shots : [])).reduce((sum, s) => sum + (applyPresets(s, film.presets).shot?.timing?.duration_s || 0), 0);
    const aim = sheet.edit?.target_runtime_s;
    if (aim) { const gap = +(runtime - aim).toFixed(2); say(`So far the shots add up to ${+runtime.toFixed(2)} s of the ${aim} s you aim for${gap > 0 ? `: ${gap} s over` : gap < 0 ? `: ${-gap} s still to plan` : ": right on time"}.`); }
    const timeLeft = aim && runtime < aim - 1e-9;
    say("");
    say(`Plan another shot in this scene? ${timeLeft ? "[Enter = yes, there is time left; done = stop here]" : "[Enter = no, yes = next shot]"}`);
    const more = await read("> ");
    if (more === null) break;
    const said = normalize(more);
    if (timeLeft ? NO.test(said) : !YES.test(said)) break;
  }
  return { sheet, copy, shots: planned };
}

/** A speaker typed as a token, an id or a name, read against the registry when there is one. */
export function resolveSpeaker(said, registry) {
  if (!said) return { problem: "a bubble or thought needs a speaker. Type their token, like {{sam-hayes}}" };
  const m = said.match(/^\{\{\s*([a-z0-9-]+)(?::[a-z0-9-]+)?\s*\}\}$/i);
  const chars = registry?.characters || {};
  const id = m ? m[1].toLowerCase() : said.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (chars[id]) return { value: `{{${id}}}`, note: m ? undefined : `${said} is the token {{${id}}}` };
  const byName = Object.entries(chars).filter(([, e]) => [e.name, ...(e.aliases || [])].some((n) => normalize(n) === normalize(said)));
  if (byName.length === 1) return { value: `{{${byName[0][0]}}}`, note: `${said} is the token {{${byName[0][0]}}}; names are always written as tokens` };
  if (!registry) return m ? { value: `{{${id}}}`, note: "no registry here, so the checker will test the token later" } : { problem: `"${said}" is not a token. Type it like {{sam-hayes}}` };
  return { problem: `"${said}" is not a character in ${path.basename(registry._file || "the registry")}. Type a token like {{${Object.keys(chars).find((k) => chars[k].kind === "person") || "sam-hayes"}}}` };
}

// ---- the command ----

const isMain = (() => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
let reader = null;
if (isMain) main().catch((e) => { console.error(`plan-film: ${e.message}`); process.exitCode = 1; }).finally(() => reader?.close());

async function main() {
  const argv = process.argv.slice(2);
  const flag = (n) => { const i = argv.indexOf(n); return i === -1 ? "" : argv[i + 1] || ""; };
  const film = loadFilm();
  if (argv.includes("--looks")) {
    console.log("Ready-made looks (presets). Write \"preset\": \"<name>\" on a shot, or pick one in --ask. The shot's own values win.");
    for (const [id, p] of Object.entries(film.presets)) {
      console.log("");
      console.log(`${id}: ${p.name}. ${p.plain}`);
      for (const s of p.sets) console.log(`  ${s.field} = ${show(s.value)}: ${s.why}`);
    }
    console.log("");
    console.log(`Next step: node scripts/plan-film.mjs --ask --sheet <shot-sheet.json> --scene <name>. Every word: ${GLOSSARY_PAGE}`);
    return;
  }
  if (argv.includes("--explain")) {
    const said = argv.slice(argv.indexOf("--explain") + 1).filter((a) => !a.startsWith("--")).join(" ");
    if (!said) { console.error("plan-film: --explain needs a word, such as --explain dolly"); process.exitCode = 2; return; }
    const hits = lookupTerms(said, film.terms);
    if (!hits.length) { console.log(`No film word matches "${said}". Try another word, or read ${GLOSSARY_PAGE}, which lists every one.`); process.exitCode = 1; return; }
    const top = hits.filter((h) => h.score === hits[0].score);
    for (const l of termCard(top[0].id, { film })) console.log(l);
    const fields = [];
    for (const [file, schema] of [["shot sheet", SHEET_SCHEMA]]) for (const f of termFields(schema)) if (f.term === top[0].id) fields.push(`${file}: ${f.path.replace(/^scenes\.\*\.shots\[\]\./, "").replace(/^scenes\.\*\./, "scene ")}`);
    if (fields.length) console.log(`  Fills: ${fields.join(", ")}`);
    if (film.terms[top[0].id].value) console.log(`  Fills: one choice of a field; write ${film.terms[top[0].id].value}`);
    const also = [...top.slice(1), ...hits.filter((h) => h.score !== hits[0].score)].slice(0, 4);
    if (also.length) console.log(`See also: ${also.map((h) => `${film.terms[h.id].name} (--explain ${h.id})`).join("; ")}`);
    return;
  }
  if (!argv.includes("--ask")) {
    console.log("usage: node scripts/plan-film.mjs --ask --sheet <shot-sheet.json> --scene <name> [--shot <id>] [--copy <copy file>] [--write]");
    console.log("       node scripts/plan-film.mjs --explain <word>     what a film word means");
    console.log("       node scripts/plan-film.mjs --looks              the ready-made looks");
    console.log(`Every film word, with a sketch: ${GLOSSARY_PAGE}`);
    process.exitCode = 2;
    return;
  }
  const sheetFile = flag("--sheet"), slug = flag("--scene");
  if (!sheetFile || !slug) { console.error("plan-film: --ask needs --sheet <shot-sheet.json> and --scene <name>. The sheet is made if it does not exist yet. Example: node scripts/plan-film.mjs --ask --sheet film/shot-sheet.json --scene 01-kitchen"); process.exitCode = 2; return; }
  let registry = null;
  const regFile = registryPath(process.argv);
  try { registry = loadRegistry(regFile); } catch (e) { if (fs.existsSync(regFile)) throw e; }
  const root = registry?._root || process.cwd();
  const sheetAbs = path.resolve(sheetFile);
  const sheet = fs.existsSync(sheetAbs) ? readJson(sheetAbs) : {};
  const copyAbs = path.resolve(flag("--copy") || path.join(path.dirname(sheetAbs), "copy", "film.json"));
  const copy = fs.existsSync(copyAbs) ? readJson(copyAbs) : { lines: {} };
  const copyRef = path.relative(root, copyAbs).split(path.sep).join("/");
  const rl = reader = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: false });
  const lines = rl[Symbol.asyncIterator]();
  const ask = async (prompt) => { process.stdout.write(prompt); const { value, done } = await lines.next(); if (!process.stdin.isTTY) process.stdout.write(done ? "\n" : `${value}\n`); return done ? null : String(value); };
  // the story days come from the continuity cards that go with this sheet, when the registry pairs them
  let storyDays = null;
  if (registry) {
    const pair = continuityStories(surfacesOf(registry)).find((p) => p.sheet && path.resolve(root, p.sheet.file) === sheetAbs);
    const cardsAbs = pair?.cards ? path.resolve(root, pair.cards.file) : null;
    if (cardsAbs && fs.existsSync(cardsAbs)) storyDays = readJson(cardsAbs).story_days || null;
  }
  const result = await guidedSession({ ask, say: (l) => console.log(l), sheet, scene: slug, shotId: flag("--shot") || undefined, copy, copyRef, registry, storyDays, film });
  console.log("");
  if (argv.includes("--write")) {
    fs.mkdirSync(path.dirname(sheetAbs), { recursive: true });
    fs.writeFileSync(sheetAbs, `${JSON.stringify(result.sheet, null, 2)}\n`);
    const newLines = Object.keys(result.copy.lines).length !== Object.keys(copy.lines || {}).length;
    if (newLines) { fs.mkdirSync(path.dirname(copyAbs), { recursive: true }); fs.writeFileSync(copyAbs, `${JSON.stringify(result.copy, null, 2)}\n`); }
    console.log(`Saved shot ${result.shots.join(", ")} in ${path.relative(process.cwd(), sheetAbs)}${newLines ? ` and the words in ${path.relative(process.cwd(), copyAbs)}` : ""}.`);
    if (newLines && registry && !(registry.token_sources || []).some((t) => globToRegExp(t.file || t).test(copyRef))) {
      // the copy file holds words on screen; listed as a token source, a name typed in a line is caught like anywhere else
      console.log("");
      console.log(`Your registry does not list the copy file yet, so a name typed in a line would not be caught. Add it to token_sources in ${path.basename(registry._file)} now? [Enter = yes, no = leave it]`);
      const yes = await ask("> ");
      if (yes === null || !yes.trim() || YES.test(normalize(yes))) {
        const raw = fs.readFileSync(registry._file, "utf8");
        const reg = JSON.parse(raw);
        (reg.token_sources ||= []).push({ file: copyRef, why: "the words on screen; names are tokens" });
        writeJsonLike(registry._file, reg, raw);
        console.log(`Added ${copyRef} to token_sources.`);
      } else console.log(`Left as it is. To add it later, put { "file": "${copyRef}", "why": "the words on screen" } under token_sources.`);
    }
    // in a git checkout the checker reads only files git knows; a new copy file must be added before it counts
    let untracked = false;
    if (newLines) { try { execFileSync("git", ["ls-files", "--error-unmatch", copyAbs], { cwd: path.dirname(copyAbs), stdio: "ignore" }); } catch (e) { try { execFileSync("git", ["rev-parse", "--is-inside-work-tree"], { cwd: path.dirname(copyAbs), stdio: "ignore" }); untracked = true; } catch {} } }
    if (untracked) console.log(`The copy file is new. Run git add ${path.relative(process.cwd(), copyAbs)} so the checker can see it.`);
    console.log(`To plan more shots later, run the same command again: the film settings are kept, and new shots go after shot ${result.shots[result.shots.length - 1]}.`);
    console.log("Next step: node scripts/check.mjs checks the whole sheet. Then node scripts/compile-shot.mjs <scene> prints each shot's prompt.");
  } else {
    console.log("Nothing was saved. Run the same command with --write to save it, or copy the shot above into your sheet.");
  }
}
