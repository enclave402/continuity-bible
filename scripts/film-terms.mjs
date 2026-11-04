/**
 * film-terms.mjs: the film words library. It reads the film terms glossary and the presets, and helps every tool explain a film field.
 *
 * What this is: the shared code behind the film glossary. It finds the term for a field, reads a plain answer, fills presets and explains errors.
 * Why it exists: so the guided mode, the gate and the glossary page all use the same film words from one file.
 * How to use it: import what you need. explainSchemaProblem turns a schema error into plain words and a fix.
 * Next step: read docs/3-reference/FILM-TERMS-GLOSSARY.md to see the terms this code reads.
 *
 * Terms, each with its concept page in the continuity bible:
 *   one home for each fact: docs/4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md
 *   self-explaining part: docs/4-explanation/concepts/SELF-EXPLAINING-PART.md
 *
 * The glossary (scripts/film-terms.v1.json) is the one home of every film word. A schema field names its term with
 * "x-term"; a field with a short list of named choices lists them with "x-value-terms". Presets live in
 * scripts/film-presets.v1.json. This file holds no film words of its own: only the code that reads them (ADR-010).
 * It imports nothing from lib.mjs, so lib.mjs can import it.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const TERMS_FILE = path.join(HERE, "film-terms.v1.json");
export const PRESETS_FILE = path.join(HERE, "film-presets.v1.json");
export const GLOSSARY_PAGE = "docs/3-reference/FILM-TERMS-GLOSSARY.md";

let cached = null;
/** The glossary and the presets, read once: { groups, ask, terms, status_words, presets }. */
export function loadFilm() {
  if (cached) return cached;
  const g = JSON.parse(fs.readFileSync(TERMS_FILE, "utf8"));
  const p = JSON.parse(fs.readFileSync(PRESETS_FILE, "utf8"));
  cached = { groups: g.groups, ask: g.ask, terms: g.terms, status_words: g.status_words || {}, presets: p.presets };
  return cached;
}

/** The link to a term's entry on the glossary page, from the repo root. */
export const glossaryLink = (id) => `${GLOSSARY_PAGE}#${id}`;

// ---- schema paths ----

/** "$.scenes.a.shots[0].camera.lens" -> ["scenes", "a", "shots", 0, "camera", "lens"] */
export function parsePath(at) {
  const out = [];
  for (const m of String(at).replace(/^\$/, "").matchAll(/\.([^.[\]]+)|\[(\d+)\]/g)) out.push(m[2] !== undefined ? Number(m[2]) : m[1]);
  return out;
}

const refOf = (root, ref) => String(ref).replace(/^#\//, "").split("/").reduce((n, k) => n?.[k], root);
const deref = (node, root) => { let n = node; for (let i = 0; n && n.$ref && i < 20; i++) n = refOf(root, n.$ref); return n; };

/** The schema node one step down from node, for a key or an array index. */
export function childNode(node, seg, root) {
  const n = deref(node, root);
  if (!n || typeof n !== "object") return null;
  if (n.anyOf) { for (const b of n.anyOf) { const c = childNode(b, seg, root); if (c) return c; } return null; }
  if (typeof seg === "number") return n.items ? deref(n.items, root) : null;
  if (n.properties?.[seg]) return deref(n.properties[seg], root);
  for (const [re, v] of Object.entries(n.patternProperties || {})) if (new RegExp(re).test(seg)) return deref(v, root);
  if (n.additionalProperties && typeof n.additionalProperties === "object") return deref(n.additionalProperties, root);
  return null;
}

/** Every schema node from the root down a path; stops at the first step the schema does not know. */
export function chainAt(schema, segs) {
  const chain = [deref(schema, schema)];
  for (const s of segs) { const c = childNode(chain[chain.length - 1], s, schema); if (!c) break; chain.push(c); }
  return chain;
}

/** Every schema node that names a term, with its dotted path: [{ path, node, term }]. */
export function termFields(schema) {
  const out = [];
  const walk = (node, p, depth) => {
    const n = deref(node, schema);
    if (!n || typeof n !== "object" || depth > 12) return;
    if (n["x-term"]) out.push({ path: p, node: n, term: n["x-term"] });
    for (const [k, v] of Object.entries(n.properties || {})) walk(v, p ? `${p}.${k}` : k, depth + 1);
    for (const [, v] of Object.entries(n.patternProperties || {})) walk(v, `${p}.*`, depth + 1);
    if (n.additionalProperties && typeof n.additionalProperties === "object") walk(n.additionalProperties, `${p}.*`, depth + 1);
    if (n.items) walk(n.items, `${p}[]`, depth + 1);
    for (const b of n.anyOf || []) if (b.properties || b.items) walk(b, p, depth + 1);
  };
  walk(schema, "", 0);
  return out;
}

const getAt = (data, segs) => segs.reduce((v, k) => (v == null ? undefined : v[k]), data);

// ---- reading what a person types ----

export const normalize = (text) => String(text ?? "").toLowerCase().replace(/[‘’`]/g, "'").replace(/[“”]/g, '"').replace(/×/g, "x").replace(/^["'\s]+|["'\s.!]+$/g, "").replace(/\s+/g, " ").trim();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** How well a phrase matches: whole words only. Exact is best, then more words, then longer phrases. 0 is no match. */
export function phraseScore(lower, phrase) {
  const p = normalize(phrase);
  if (!p) return 0;
  if (lower === p) return 1000 + p.length;
  if (new RegExp(`(^|[^a-z0-9])${esc(p)}([^a-z0-9]|$)`).test(lower)) return p.split(" ").length * 10 + p.length / 100;
  return 0;
}
const bareName = (name) => normalize(String(name).replace(/\([^)]*\)/g, " ").replace(/[:/]/g, " "));

const NUMBER_WORDS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, sixty: 60, ninety: 90, half: 0.5, "a half": 0.5, "one half": 0.5, "a third": 1 / 3, "one third": 1 / 3, "two thirds": 2 / 3, "a quarter": 0.25, "one quarter": 0.25, "three quarters": 0.75 };
const HELP = /^(\?+|help|what|what\?|huh|explain|what is that|what does that mean|what's that|whats that|more|tell me more)$/;
const UNSURE = /^(i don'?t know|dont know|idk|dunno|not sure|no idea|whatever|you pick|you choose|default|safe|the safe one|safe answer|the default|any|anything|ok|okay)$/;
const SKIP = /^(skip|leave it out|leave out|nothing|no|nope|none|n\/a|na|not needed|no thanks|off|don'?t want it|do not want it)$/;

const enumOf = (node) => node?.enum || node?.anyOf?.find((b) => b.enum)?.enum || null;
const takesNumber = (node) => ["number", "integer"].includes(node?.type) || !!node?.anyOf?.some((b) => ["number", "integer"].includes(b.type));
const isInteger = (node) => node?.type === "integer";
const patternOf = (node) => node?.pattern || null;
const round = (v, d) => +(+v).toFixed(d);
const describeRange = (n) => {
  const lo = n.minimum ?? n.exclusiveMinimum, hi = n.maximum ?? n.exclusiveMaximum;
  if (lo !== undefined && hi !== undefined) return `a number from ${lo}${n.exclusiveMinimum !== undefined ? " (not counting it)" : ""} to ${hi}${n.exclusiveMaximum !== undefined ? " (not counting it)" : ""}`;
  if (lo !== undefined) return n.exclusiveMinimum !== undefined ? `a number above ${lo}` : `a number of ${lo} or more`;
  if (hi !== undefined) return `a number up to ${hi}`;
  return "a number";
};
function inRange(n, v) {
  if (n.minimum !== undefined && v < n.minimum) return false;
  if (n.maximum !== undefined && v > n.maximum) return false;
  if (n.exclusiveMinimum !== undefined && v <= n.exclusiveMinimum) return false;
  if (n.exclusiveMaximum !== undefined && v >= n.exclusiveMaximum) return false;
  return true;
}

/** The choices a field offers, as phrases a person might type: enum words, the named choices' terms, the term's answers. */
function candidates(node, term, terms) {
  const out = [];
  for (const v of enumOf(node) || []) { out.push({ phrase: v, value: v, label: v }); if (v.includes("-")) out.push({ phrase: v.replace(/-/g, " "), value: v, label: v }); }
  for (const id of node?.["x-value-terms"] || []) {
    const t = terms[id];
    if (!t || t.value === undefined) continue;
    for (const p of [t.value, bareName(t.name), id.replace(/-/g, " "), ...(t.also_called || []), ...(t.says || [])]) out.push({ phrase: p, value: t.value, label: t.name, term: id });
  }
  for (const [p, v] of Object.entries(term?.answers || {})) out.push({ phrase: p, value: v, label: p, answer: true });
  return out;
}

/** The best candidates for a text; ambiguous when the best score is shared by different values. */
function bestCandidate(lower, list) {
  let best = 0, top = [];
  for (const c of list) {
    const s = phraseScore(lower, c.phrase);
    if (s > best) { best = s; top = [c]; } else if (s && s === best) top.push(c);
  }
  const values = [...new Map(top.map((c) => [JSON.stringify(c.value), c])).values()];
  return { score: best, picks: values };
}

/** Read a number out of plain words: "15 down", "1.6 m", "160 cm", "a third", "50%", "540 px", "48 frames", "2x slower". */
function readNumber(lower, term, node, context) {
  const unit = term?.unit;
  let value, said;
  const m = lower.match(/(-|−|minus |negative )?\s*(\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*(\d+(?:\.\d+)?))?/);
  if (m) {
    value = Number(m[2]);
    if (m[3]) value = value / Number(m[3]);
    if (m[1]) value = -value;
    said = m[0].trim();
  } else {
    let best = "";
    for (const w of Object.keys(NUMBER_WORDS)) if (phraseScore(lower, w) && w.length > best.length) best = w;
    if (!best) return null;
    value = NUMBER_WORDS[best];
    said = best;
  }
  const notes = [];
  const has = (re) => re.test(lower);
  if (has(/%|percent/)) {
    if (unit === "share" || unit === "x") { value = value / 100; notes.push("a percent is a share"); }
    else return { problem: `a percent does not fit here. Type ${describeRange(node)}` };
  }
  if (unit === "m") {
    if (has(/\bcm\b|centimet/)) { value /= 100; notes.push("centimeters to meters"); }
    else if (has(/\bmm\b|millimet/)) { value /= 1000; notes.push("millimeters to meters"); }
    else if (has(/\bft\b|\bfeet\b|\bfoot\b|'/)) { value *= 0.3048; notes.push("feet to meters"); }
    else if (has(/\binch|\bin\b|"/)) { value *= 0.0254; notes.push("inches to meters"); }
  }
  if (unit === "share" && has(/\bpx\b|pixel/)) {
    if (!(context.frameHeight > 0)) return { problem: "this takes a share of the frame from 0 to 1, not pixels. Set edit.resolution so pixels can be worked out, or type a share like 0.5" };
    notes.push(`${value} px of a ${context.frameHeight} px frame`);
    value = value / context.frameHeight;
  }
  if (unit === "s") {
    if (has(/\bms\b|millisec/)) { value /= 1000; notes.push("milliseconds to seconds"); }
    else if (has(/\bmin\b|minute/)) { value *= 60; notes.push("minutes to seconds"); }
    else if (has(/\bframes?\b/)) {
      if (!(context.fps > 0)) return { problem: "frames need a frame rate to turn into seconds. Set edit.frame_rate, or type seconds" };
      notes.push(`${value} frames at ${context.fps} fps`);
      value = value / context.fps;
    }
  }
  if (unit === "x" && has(/slower/) && value > 1) { notes.push(`${value} times slower`); value = 1 / value; }
  if (term?.down_is_minus) {
    if (has(/\b(down|downward|downwards|below|lower)\b/) && value > 0) { value = -value; notes.push("down is minus"); }
  }
  // other words around the number that changed nothing: say which number was read, so nothing is misread in silence
  const rest = lower.replace(said, " ").replace(/\b(mm|millimeters?|m|meters?|metres?|cm|centimeters?|ft|feet|foot|inch(es)?|in|s|secs?|seconds?|ms|min|minutes?|frames?|fps|deg|degrees?|px|pixels?|x|times|percent|wps|words?( a| per)? second|a|an|the|about|around|roughly|is|at|of|it|its|please|faster|slower|up|upward|upwards|above|down|downward|downwards|below|lower|minus|negative|plus)\b|[°%'"+\-.,]/g, " ").trim();
  if (rest && !notes.length) notes.push(`read the number ${said} from "${lower}"`);
  return { value, said, notes };
}

/** Patterned text a beginner writes another way: 1920 by 1080, 1/87, Warm Amber, 5 seconds as timecode. */
function readPatterned(raw, lower, node, term, context) {
  const pattern = new RegExp(patternOf(node));
  const ok = (v, note) => (pattern.test(v) ? { value: v, note } : null);
  if (pattern.test(raw.trim())) return { value: raw.trim() };
  const p = patternOf(node);
  if (p === "^[0-9]+x[0-9]+$") {
    const m = lower.match(/(\d{2,5})\s*(?:x|by|\*)\s*(\d{2,5})/);
    if (m) return ok(`${m[1]}x${m[2]}`, "written width x height");
  }
  if (p.startsWith("^1:")) {
    const rev = lower.match(/^(\d+(?:\.\d+)?)\s*:\s*1$/);
    if (rev && Number(rev[1]) > 1) return { problem: `${rev[1]}:1 means ${rev[1]} times bigger than life. For a small world write 1:${rev[1]}`, suggest: `1:${rev[1]}` };
    const m = lower.match(/^1\s*(?::|\/|to|in)\s*(\d+(?:\.\d+)?)$/) || lower.match(/^(\d+(?:\.\d+)?)$/);
    if (m) return ok(`1:${m[1]}`, "written 1:N");
  }
  if (p.startsWith("^[a-z0-9]+([._-]")) {
    if (/^#?[0-9a-f]{3}([0-9a-f]{3})?([0-9a-f]{2})?$/.test(lower) && /[0-9]/.test(lower) && (lower.startsWith("#") || /[a-f]/.test(lower))) return { problem: "that is a color code. Write the name the color has in your palette instead, like warm-amber; the palette owns the colors" };
    if (/^(rgb|hsl)/.test(lower)) return { problem: "that is a color code. Write the name the color has in your palette instead, like warm-amber" };
    const slug = lower.replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
    return ok(slug, "lower case, words joined by dashes");
  }
  if (p.includes("[:;][0-9]{2}$")) {
    const secs = lower.match(/^(\d+(?:\.\d+)?)\s*(s|sec|secs|second|seconds)$/);
    if (secs && context.fps > 0) {
      const total = Math.round(Number(secs[1]) * context.fps), fps = Math.round(context.fps);
      const ff = total % fps, s = Math.floor(total / fps), hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
      const two = (n) => String(n).padStart(2, "0");
      return ok(`${two(hh)}:${two(mm)}:${two(ss)}:${two(ff)}`, `${secs[1]} s at ${context.fps} fps`);
    }
    const parts = lower.split(/[:;]/);
    if (parts.length === 4 && parts.every((x) => /^\d{1,2}$/.test(x))) {
      const [h, mi, s, f] = parts.map((x) => x.padStart(2, "0"));
      return ok(`${h}:${mi}:${s}${lower.includes(";") ? ";" : ":"}${f}`, "two digits in each box");
    }
  }
  if (p === "^[^/]+/[^/]+$") {
    const m = lower.match(/^([^\s/]+)\s*(?:\/|\s)\s*([^\s/]+)$/);
    if (m) return ok(`${m[1]}/${m[2]}`, "written scene/shot");
  }
  return null;
}

/**
 * Read one plain answer for a field. Returns one of:
 *   { value, note }   what was understood, and how (always shown, so nothing is misread in silence);
 *   { useDefault }    Enter, or "not sure": take the safe value;
 *   { skip }          leave the field out;
 *   { help }          show more about the term;
 *   { problem, suggest? }  what could not be read, and the one fix.
 */
export function parseAnswer(text, { node, termId, film = loadFilm(), context = {} } = {}) {
  const raw = String(text ?? "").trim();
  const lower = normalize(raw);
  const term = film.terms[termId];
  if (!lower) return { useDefault: true };
  if (HELP.test(lower)) return { help: true };
  if (UNSURE.test(lower)) return { useDefault: true, note: "taking the safe answer" };
  const enums = enumOf(node) || [];
  const list = candidates(node, term, film.terms);
  if (SKIP.test(lower) && !enums.includes(lower) && !list.some((c) => normalize(c.phrase) === lower)) return { skip: true };
  const numeric = takesNumber(node);
  const fromPhrases = () => {
    const { score, picks } = bestCandidate(lower, list);
    if (!score) return null;
    if (picks.length > 1) return { problem: `"${raw}" could mean ${picks.map((c) => `${JSON.stringify(c.value)} (${term?.choices?.[c.value] || c.label})`).join(" or ")}. Type the one you mean` };
    const c = picks[0];
    const note = c.answer ? `"${c.phrase}" means ${JSON.stringify(c.value)}${term?.answers_note ? `. ${term.answers_note}` : ""}` : normalize(c.phrase) === normalize(String(c.value)) ? undefined : `"${c.phrase}" is ${c.label}`;
    return { value: c.value, note };
  };
  // a free-text field (shot size) keeps what was typed unless it is exactly one of the usual words
  function exactPhrase() {
    const plainLower = lower.replace(/^(an?|the) /, "").replace(/ shot$/, "");
    const hit = list.find((c) => normalize(c.phrase) === lower || normalize(c.phrase) === plainLower);
    return hit ? { value: hit.value, note: normalize(String(hit.value)) === lower ? undefined : `"${raw}" is ${hit.label}` } : null;
  }
  // a number field reads the number first ("20 degrees, looking down"); a word field reads its words first
  if (numeric && /\d/.test(lower)) {
    const n = readNumber(lower, term, node, context);
    if (n?.problem) return n;
    if (n) return checkNumber(n, node, term, lower);
  }
  const freeText = !enums.length && !numeric && !patternOf(node) && (node?.type === "string");
  const phrased = freeText ? exactPhrase() : fromPhrases();
  if (phrased) {
    if (typeof phrased.value === "number") return checkNumber({ value: phrased.value, notes: phrased.note ? [phrased.note] : [] }, node, term, "");
    return phrased;
  }
  if (numeric) {
    const n = readNumber(lower, term, node, context);
    if (n?.problem) return n;
    if (n) return checkNumber(n, node, term, lower);
  }
  if (enums.length) return { problem: `"${raw}" is not one of the choices. Type one of: ${enums.join(", ")}` };
  if (patternOf(node)) {
    const p = readPatterned(raw, lower, node, term, context);
    if (p) return p;
    return { problem: `"${raw}" is not in the right form. Write it like ${term?.form || term?.safe_value || "the example"}` };
  }
  if (node?.type === "string" || node?.anyOf?.some((b) => b.type === "string")) {
    const known = node?.["x-value-terms"]?.length;
    const near = known ? bestCandidate(lower, list).picks[0] : null;
    if (known && !near) return { value: raw, unsure: true, note: `"${raw}" is not one of the usual words (${node["x-value-terms"].map((id) => film.terms[id]?.value).filter(Boolean).join(", ")})` };
    return { value: raw, note: known ? `kept as you wrote it; it reads as ${near.label}` : undefined };
  }
  if (numeric) return { problem: `"${raw}" is not a number. Type ${describeRange(node)}` };
  return { problem: `"${raw}" does not fit here` };
}

function checkNumber({ value, notes = [] }, node, term, lower) {
  let v = value;
  const n = node?.anyOf ? node.anyOf.find((b) => ["number", "integer"].includes(b.type)) : node;
  if (n?.minimum === 0 && n?.exclusiveMaximum === 360 && (v < 0 || v >= 360)) { const w = ((v % 360) + 360) % 360; notes.push(`${round(v, 2)} degrees is the same place as ${round(w, 2)}`); v = w; }
  if (isInteger(n) && !Number.isInteger(v)) { notes.push(`rounded to ${Math.round(v)}`); v = Math.round(v); }
  v = Math.abs(v) < 1 ? round(v, 2) : round(v, 3);
  if (n && !inRange(n, v)) return { problem: `${v} is out of range. Type ${describeRange(n)}` };
  const confirm = [];
  if (term?.down_is_minus && v > 0 && lower && !/\b(up|upward|upwards|above|plus)\b|\+/.test(lower)) confirm.push(`${v} means tipped ${v} degrees UP, looking up. For down, type -${v} or "${v} down"`);
  for (const w of term?.warn || []) if ((w.below !== undefined && v < w.below) || (w.above !== undefined && v > w.above)) (w.confirm ? confirm : notes).push(`${v} ${w.note}`);
  return { value: v, note: notes.length ? notes.join("; ") : undefined, ...(confirm.length ? { confirm: confirm.join("; ") } : {}) };
}

// ---- presets ----

const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
function setPath(obj, dotted, value) {
  const keys = dotted.split(".");
  let o = obj;
  for (const k of keys.slice(0, -1)) { if (!isObj(o[k])) o[k] = {}; o = o[k]; }
  o[keys[keys.length - 1]] = value;
}
/** a under b: every value b sets wins; objects merge one key at a time. */
function underlay(a, b) {
  const out = clone(a) || {};
  for (const [k, v] of Object.entries(b || {})) out[k] = isObj(v) && isObj(out[k]) ? underlay(out[k], v) : clone(v);
  return out;
}

/** The shot values one preset sets, as a piece of a shot: { size, camera: {...}, timing: {...}, scale: {...} }. */
export function presetFragment(preset) {
  const frag = {};
  for (const s of preset.sets || []) setPath(frag, s.field, clone(s.value));
  return frag;
}

/** Edit distance, for a near miss such as toy-towm. */
export function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** Presets that match plain words ("make it look tiny"), best first: [{ id, score }]. */
export function matchPresets(text, presets = loadFilm().presets) {
  const lower = normalize(text);
  const out = [];
  for (const [id, p] of Object.entries(presets)) {
    // every phrase that matches adds to the score, longest first, and a word counts once: "small and lonely" beats "look small"
    const phrases = [...new Set([id.replace(/-/g, " "), normalize(p.name), ...(p.says || []).map(normalize)])].sort((a, b) => b.length - a.length);
    const used = new Set();
    let score = 0;
    for (const phrase of phrases) {
      const s = phraseScore(lower, phrase);
      if (!s) continue;
      const words = phrase.split(" ");
      if (words.every((w) => used.has(w))) continue;
      for (const w of words) used.add(w);
      score += s;
    }
    if (!score && distance(lower, id) <= 2) score = 1;
    if (score) out.push({ id, score });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** One shot with its presets filled in under its own values. Returns { shot, problems }. */
export function applyPresets(shot, presets = loadFilm().presets) {
  if (!isObj(shot) || shot.preset === undefined) return { shot, problems: [] };
  const names = [].concat(shot.preset);
  const problems = [];
  let base = {};
  for (const name of names) {
    const p = presets[name];
    if (!p) {
      const near = Object.keys(presets).filter((id) => distance(String(name), id) <= 2);
      const said = near.length ? near : matchPresets(String(name), presets).slice(0, 2).map((m) => m.id);
      problems.push(`preset "${name}" is not a preset${said.length ? `. Did you mean ${said.map((id) => `${id} (${presets[id].name})`).join(" or ")}?` : "."} Fix: use one of ${Object.keys(presets).join(", ")}; node scripts/plan-film.mjs --looks shows what each one sets`);
      continue;
    }
    base = underlay(base, presetFragment(p));
  }
  const { preset, ...own } = shot;
  return { shot: { ...underlay(base, own), preset }, problems };
}

/** A sheet with every shot's presets filled in. Returns { sheet, problems }; the sheet given is not changed. */
export function withPresets(sheet, presets = loadFilm().presets, sheetFile = "the shot sheet") {
  const problems = [];
  if (!isObj(sheet?.scenes)) return { sheet, problems };
  let touched = false;
  const scenes = {};
  for (const [slug, scene] of Object.entries(sheet.scenes)) {
    if (!isObj(scene) || !Array.isArray(scene.shots) || !scene.shots.some((s) => isObj(s) && s.preset !== undefined)) { scenes[slug] = scene; continue; }
    touched = true;
    scenes[slug] = { ...scene, shots: scene.shots.map((s, i) => {
      const r = applyPresets(s, presets);
      for (const p of r.problems) problems.push(`${sheetFile}: ${slug}: shot ${isObj(s) && s.id ? s.id : i + 1}: ${p}`);
      return r.shot;
    }) };
  }
  return { sheet: touched ? { ...sheet, scenes } : sheet, problems };
}

// ---- finding and showing terms ----

/** Terms that match plain words ("what is a dolly"), best first: [{ id, score }]. */
export function lookupTerms(text, terms = loadFilm().terms) {
  const lower = normalize(text).replace(/^(what('s| is| are| does)?|explain|define|tell me about|meaning of)\s+(an?\s+|the\s+)?/, "").replace(/\s+mean\??$/, "");
  const out = [];
  for (const [id, t] of Object.entries(terms)) {
    let score = 0;
    const phrases = [id.replace(/-/g, " "), bareName(t.name), normalize(t.name), ...(t.also_called || []), ...(t.says || []), ...(t.value ? [t.value] : [])];
    for (const p of phrases) score = Math.max(score, phraseScore(lower, p));
    // a short word inside a longer name: "dolly" finds Dolly push-in and Dolly pull-out
    if (!score && lower.length > 2) for (const p of phrases) if (phraseScore(normalize(p), lower)) score = Math.max(score, 5);
    if (!score && lower.length > 3 && distance(lower, bareName(t.name)) <= 2) score = 1;
    if (score) out.push({ id, score });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** A term as plain lines for a terminal: what it means, what it does, when, the safe answer, and where to read more. */
export function termCard(id, { film = loadFilm(), full = true } = {}) {
  const t = film.terms[id];
  if (!t) return [`no term "${id}"`];
  const lines = [`${t.name}`, `  Means: ${t.plain}`];
  if (full) lines.push(`  On the picture: ${t.does_to_picture}`, `  Pick it when: ${t.when_to_pick}`);
  lines.push(`  Not sure? ${t.safe_default}`);
  if (t.tokens) lines.push(`  Your tokens (names in your palette file): ${t.tokens}`);
  if (t.feels_like) lines.push(`  Feels like: ${t.feels_like}`);
  if (t.choices) for (const [k, v] of Object.entries(t.choices)) lines.push(`    ${k}: ${v}`);
  if (full) {
    lines.push(`  Mistakes: ${t.mistakes.join(" ")}`);
    lines.push(`  Picture: ${t.sketch}`);
    lines.push(`  More: ${glossaryLink(id)}, or run node scripts/plan-film.mjs --explain ${id}`);
  }
  return lines;
}

// ---- explaining a schema error in plain words ----

/** Where a path points, in words: "scene 14-read, shot 14b: camera.elevation_deg". */
function whereOf(segs, data) {
  const s = [...segs];
  if (s[0] === "scenes" && s.length > 1) {
    const slug = s[1];
    if (s[2] === "shots" && typeof s[3] === "number") {
      const shot = getAt(data, ["scenes", slug, "shots", s[3]]);
      const name = isObj(shot) && shot.id ? shot.id : `number ${s[3] + 1}`;
      return { lead: `scene ${slug}, shot ${name}`, field: fieldName(s.slice(4)) };
    }
    return { lead: `scene ${slug}`, field: fieldName(s.slice(2)) };
  }
  if (s[0] === "render_surfaces" && s.length > 1) return { lead: `render surface ${s[1]}`, field: fieldName(s.slice(2)) };
  return { lead: "", field: fieldName(s) };
}
const fieldName = (segs) => segs.map((k, i) => (typeof k === "number" ? `[${k}]` : i ? `.${k}` : k)).join("");

/** Sibling fields (and fields one block down) that a wrong field name was probably meant to be. */
function nearField(container, key, root, terms) {
  const k = normalize(String(key).replace(/_/g, " "));
  const bare = (name) => normalize(name.replace(/_(deg|s|mm|m|px|wps)$/, "").replace(/_/g, " "));
  const scored = [];
  const consider = (name, node, prefix) => {
    const t = node?.["x-term"] ? terms[node["x-term"]] : null;
    let score = 0;
    if (bare(name) === k || normalize(name) === k) score = 100;
    else if (bare(name).split(" ").includes(k) || k.split(" ").includes(bare(name))) score = 40;
    if (t) for (const p of [bareName(t.name), ...(t.also_called || [])]) if (normalize(p) === k) score = Math.max(score, 90);
    if (!score && k.length > 3 && distance(k, bare(name)) <= 2) score = 30;
    if (score) scored.push({ path: prefix ? `${prefix}.${name}` : name, node, score, inside: !!prefix });
  };
  const n = deref(container, root);
  for (const [name, node] of Object.entries(n?.properties || {})) {
    consider(name, deref(node, root), "");
    const inner = deref(node, root);
    if (inner?.type === "object" && inner.properties) for (const [sub, sn] of Object.entries(inner.properties)) consider(sub, deref(sn, root), name);
  }
  scored.sort((a, b) => b.score - a.score || a.inside - b.inside);
  return scored[0] || null;
}

/**
 * Turn one problem from validate() into plain words, when the field is a film field (its schema node, or a block it sits
 * in, names a term). It names the term, says what it means, and gives the one fix and the safe answer. Other problems
 * come back unchanged. data is the file that was checked, so the fix can quote the value; context may hold frameHeight.
 */
export function explainSchemaProblem(problem, { schema, data, film = loadFilm(), context = {} } = {}) {
  const m = String(problem).match(/^(\$[^:]*): (.*)$/s);
  if (!m || !schema) return problem;
  const [, at, msg] = m;
  const segs = parsePath(at);
  const chain = chainAt(schema, segs);
  const known = chain.length === segs.length + 1;
  const ctx = { ...context };
  // the frame height, read leniently: a mistyped resolution ("1920 by 1080") should not hide a second fix
  const res = isObj(data?.edit) ? String(data.edit.resolution || "").match(/(\d{2,5})\s*(?:x|by|\*)\s*(\d{2,5})/i) : null;
  if (!ctx.frameHeight && res) ctx.frameHeight = Number(res[2]);
  if (!ctx.fps && isObj(data?.edit)) ctx.fps = data.edit.frame_rate;
  const unknown = msg.match(/^unknown field (\S+)/);
  const missing = msg.match(/^missing (\S+)$/);
  const filmBlock = chain.some((n) => n?.["x-term"]) || (unknown && segs[0] === "scenes" && segs[2] === "shots") || segs[0] === "edit" || segs[0] === "grades";
  if (!known || !filmBlock) return problem;
  const { lead, field } = whereOf(segs, data);
  const prefix = lead ? `${lead}: ` : "";
  if (unknown) {
    const container = chain[chain.length - 1];
    const near = nearField(container, unknown[1], schema, film.terms);
    const fullField = field ? `${field}.${unknown[1]}` : unknown[1];
    if (near) {
      const t = near.node?.["x-term"] ? film.terms[near.node["x-term"]] : null;
      const there = getAt(data, [...segs, ...near.path.split(".")]) !== undefined;
      if (there) return `${prefix}${fullField} is not a field here, and ${field ? `${field}.` : ""}${near.path} is already set.${t ? ` ${t.name}: ${lowerFirst(t.plain)}` : ""} Fix: delete ${unknown[1]}${near.path.endsWith("text_ref") ? "; the words live in the copy file, so to change them, edit the line text_ref points at" : ""}.${t ? ` More: ${glossaryLink(near.node["x-term"])}` : ""}`;
      const place = near.inside ? `${field ? `${field}.` : ""}${near.path}, inside the ${near.path.split(".")[0]} block` : `${field ? `${field}.` : ""}${near.path}`;
      return `${prefix}${fullField} is not a field here. Did you mean ${place}?${t ? ` ${t.name}: ${lowerFirst(t.plain)}` : ""} Fix: rename it to ${near.path.split(".").pop()}${near.inside ? ` and move it inside "${near.path.split(".")[0]}"` : ""}.${t ? ` More: ${glossaryLink(near.node["x-term"])}` : ""}`;
    }
    const sounds = lookupTerms(String(unknown[1]).replace(/_/g, " "), film.terms)[0];
    const st = sounds && sounds.score >= 10 ? film.terms[sounds.id] : null;
    const hint = st ? ` It sounds like ${st.name}: ${lowerFirst(st.plain)} ${st.when_to_pick}` : "";
    return `${prefix}${fullField} is not a field here.${hint} Fix: remove it, or start its name with _ (such as _${unknown[1]}) to keep it as a note the checker skips. The film fields are listed in ${st ? glossaryLink(sounds.id) : GLOSSARY_PAGE}`;
  }
  const node = missing ? childNode(chain[chain.length - 1], missing[1], schema) : chain[chain.length - 1];
  const termHolder = missing ? [...chain, node].reverse().find((n) => n?.["x-term"]) : [...chain].reverse().find((n) => n?.["x-term"]);
  const id = termHolder?.["x-term"];
  const t = id ? film.terms[id] : null;
  if (!t) return problem;
  const meaning = `${t.name}: ${lowerFirst(t.plain)}`;
  const tail = ` Not sure? ${t.safe_default} More: ${glossaryLink(id)}`;
  const name = missing ? (field ? `${field}.${missing[1]}` : missing[1]) : field;
  if (missing) return `${prefix}${name} is missing. ${meaning} Fix: add ${missing[1]}${t.safe_value !== undefined ? `, such as ${JSON.stringify(t.safe_value)}` : t.form ? `, such as ${JSON.stringify(t.form)}` : ""}.${tail}`;
  const value = getAt(data, segs);
  const shown = JSON.stringify(value);
  let what = msg, fix = "";
  const read = value !== undefined && value !== null && typeof value !== "object" ? parseAnswer(String(value), { node, termId: id, film, context: ctx }) : null;
  const suggestion = read && read.value !== undefined && JSON.stringify(read.value) !== shown ? read.value : read?.suggest;
  if (/^expected (number|integer), got string$/.test(msg)) {
    what = `is ${shown}, words in quotes, but it takes a number`;
    fix = suggestion !== undefined ? `write ${JSON.stringify(suggestion)} with no quotes${read?.note ? ` (${read.note})` : ""}.` : `write ${describeRange(node)}, with no quotes.`;
  } else if (/^expected /.test(msg)) {
    what = `is ${shown}, but ${msg.replace(/^expected (\w+), got (\w+)$/, "it takes $1, not $2")}`;
    fix = suggestion !== undefined ? `write ${JSON.stringify(suggestion)}.` : t.form ? `write it like ${JSON.stringify(t.form)}.` : `see the choices below.`;
  } else if (/^must be one of /.test(msg)) {
    what = `is ${shown}, which is not one of its words`;
    const list = (enumOf(node) || []).map((v) => (t.choices?.[v] ? `${v} (${t.choices[v]})` : v)).join("; ");
    fix = `${suggestion !== undefined ? `did you mean ${JSON.stringify(suggestion)}? ` : ""}Write one of: ${list}.`;
  } else if (/does not match the expected form/.test(msg)) {
    what = `is ${shown}, which is not in the right form`;
    fix = suggestion !== undefined ? `write ${JSON.stringify(suggestion)}${read?.note ? ` (${read.note})` : ""}.` : read?.problem ? `${read.problem}.` : `write it like ${JSON.stringify(t.form || t.safe_value || "the example")}.`;
  } else if (/^(below|above|must be above|must be below) /.test(msg)) {
    what = `is ${shown}, out of range`;
    const share = t.unit === "share" && typeof value === "number" && value > 1;
    fix = share
      ? `this is a share of the frame from 0 to 1, not pixels.${ctx.frameHeight ? ` ${value} px of a ${ctx.frameHeight} px frame is ${round(value / ctx.frameHeight, 2)}.` : ""} Type ${describeRange(node)}.`
      : `${suggestion !== undefined && typeof suggestion === "number" ? `did you mean ${suggestion}${read?.note ? ` (${read.note})` : ""}? If not, type` : "type"} ${describeRange(node)}.`;
  } else if (msg === "empty") {
    what = "is empty";
    fix = `write a value${t.safe_value !== undefined ? `, such as ${JSON.stringify(t.safe_value)}` : ""}, or leave the field out.`;
  } else if (node?.anyOf) {
    what = `is ${shown}, which does not fit`;
    fix = suggestion !== undefined ? `write ${JSON.stringify(suggestion)}.` : `${node.description?.split(". ").slice(-1)[0] || "see the term below"}.`;
  } else {
    return `${prefix}${name}: ${msg}. ${meaning}${tail}`;
  }
  return `${prefix}${name} ${what}. ${meaning} Fix: ${upperFirst(fix)}${tail}`;
}

const lowerFirst = (s) => (s && /^[A-Z](?:[a-z]|\s)/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const upperFirst = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// ---- checks and plain summaries the gate and the guided mode share ----

/** A scene whose light does not fit its time of day (daylight at night): one plain line, or null. Data: the term's clashes. */
export function lightingClash(scene, film = loadFilm()) {
  const regime = scene?.lighting?.regime, time = normalize(scene?.time_of_day || "");
  if (!regime || !time) return null;
  for (const c of film.terms["lighting-regime"]?.clashes || []) {
    if (c.regimes.includes(regime) && c.times.some((t) => phraseScore(time, t))) return `lighting.regime ${regime} ${c.note} (time_of_day: ${scene.time_of_day}). More: ${glossaryLink("lighting-regime")}`;
  }
  return null;
}

/** Shot values that are allowed but often a mistake (a phone's real lens number): plain lines. Data: each term's warn with confirm. */
export function shotWarnings(shot, schema, film = loadFilm()) {
  const out = [];
  for (const f of termFields(schema)) {
    if (!f.path.startsWith("scenes.*.shots[].")) continue;
    const t = film.terms[f.term];
    const warns = (t?.warn || []).filter((w) => w.confirm);
    if (!warns.length) continue;
    const v = getAt(shot, f.path.replace("scenes.*.shots[].", "").split("."));
    if (typeof v !== "number") continue;
    for (const w of warns) if ((w.below !== undefined && v < w.below) || (w.above !== undefined && v > w.above)) out.push(`${f.path.replace("scenes.*.shots[].", "")} ${v} ${w.note}. More: ${glossaryLink(f.term)}`);
  }
  return out;
}

/** A shot in plain words, one field a line: "Shot size: wide (Wide shot / long shot)". */
export function describeShot(shot, schema, film = loadFilm()) {
  const lines = [];
  const fields = termFields(schema).filter((f) => f.path.startsWith("scenes.*.shots[].") && !f.path.includes("overlays"));
  const shared = new Set(fields.map((f) => f.term).filter((id, i, all) => all.indexOf(id) !== i));
  for (const f of fields) {
    const v = getAt(shot, f.path.replace("scenes.*.shots[].", "").split("."));
    if (v === undefined || isObj(v)) continue;
    const t = film.terms[f.term];
    const choice = (f.node["x-value-terms"] || []).map((id) => film.terms[id]).find((x) => x?.value === v);
    const said = choice ? ` (${choice.name})` : t?.choices?.[v] ? ` (${t.choices[v]})` : t?.unit ? ` ${{ fps: "frames a second", x: "times real speed", s: "seconds", mm: "mm", m: "meters", deg: "degrees", share: "of the frame", px: "pixels", wps: "words a second" }[t.unit]}` : "";
    // two fields with one term (transition in and out) say which is which
    const which = shared.has(f.term) ? `, ${f.path.split(".").pop().replace(/_/g, " ").replace(/^transition /, "")}` : "";
    lines.push(`${t?.name || f.path}${which}: ${v}${said}`);
  }
  return lines;
}

/** Names typed in a line become tokens ("Sam waits" -> "{{sam-hayes}} waits"), so the line passes the names gate. */
export function tokenizeNames(text, registry) {
  let out = String(text);
  const changes = [];
  const people = Object.entries(registry?.characters || {}).filter(([, e]) => e?.kind !== "prop").flatMap(([id, e]) => [e.name, ...(e.aliases || [])].filter(Boolean).map((n) => [n, id]));
  people.sort((a, b) => b[0].length - a[0].length);
  for (const [n, id] of people) {
    const re = new RegExp(`(?<![\\w{])${esc(n)}(?![\\w}])`, "g");
    if (re.test(out)) { out = out.replace(re, `{{${id}}}`); changes.push(`${n} → {{${id}}}`); }
  }
  return { text: out, changes };
}

