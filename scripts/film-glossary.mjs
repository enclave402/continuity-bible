#!/usr/bin/env node
/**
 * film-glossary.mjs: builds the film terms glossary page and its sketches from the glossary data, and checks them.
 *
 * What this is: the tool that turns scripts/film-terms.v1.json into the glossary page and one small sketch per term.
 * Why it exists: the glossary data is the one home of every film word. The page, the sketches, the schema help and the
 *   presets must all agree with it, and a script checks that they do.
 * How to use it: edit scripts/film-terms.v1.json, then run node scripts/film-glossary.mjs. npm run verify runs --check.
 * Next step: open docs/3-reference/FILM-TERMS-GLOSSARY.md and read the term you changed.
 *
 *   node scripts/film-glossary.mjs           writes docs/3-reference/FILM-TERMS-GLOSSARY.md and docs/3-reference/assets/film-terms/*.svg
 *   node scripts/film-glossary.mjs --check   fails if the page or a sketch is stale, or if a rule below breaks
 *
 * Terms, each with its concept page in the continuity bible:
 *   one home for each fact: docs/4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md
 *   reading grade: docs/4-explanation/concepts/READING-GRADE.md
 *   gate: docs/4-explanation/concepts/GATE.md
 *
 * Rules it checks (each failure names the file, the term or field, and the fix):
 *   1. the glossary fits scripts/film-terms.v1.schema.json, and the presets fit scripts/film-presets.v1.schema.json;
 *   2. every field in the blocks the glossary's covers list names has an x-term that is a real term, and its schema
 *      description starts with that term's plain sentence; every x-value-terms id has a value the field allows;
 *   3. every source key is in research/SOURCES.json; a term with status unverified says UNVERIFIED in its source line;
 *      every term has the parts its group needs (groups.<letter>.needs, such as tokens for the color words);
 *   4. every term reads at the repo's grade limit or below (scripts/reading-grade.mjs), one entry at a time;
 *   5. every guided question names a field the schema has and a real term;
 *   6. every preset value fits the shot sheet schema and names a real term; no preset sets a length or a timecode;
 *   7. the page and every sketch equal what this script builds now.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJson, validate, withoutNotes } from "./lib.mjs";
import { chainAt, childNode, parsePath, presetFragment, termFields, GLOSSARY_PAGE, TERMS_FILE, PRESETS_FILE } from "./film-terms.mjs";
import { fkGrade } from "./reading-grade.mjs";
import { findLinks, proseMask, termPattern } from "./concept-links.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/");
const SHEET_SCHEMA = path.join(HERE, "shot-sheet.v1.schema.json");
const PRESET_FORBIDDEN = ["timing.duration_s", "timing.tc_in", "timing.tc_out"];

/** Everything the build and the checks read, from one repo root. */
export function loadAll(root = ROOT) {
  const g = readJson(path.join(root, rel(TERMS_FILE)));
  const p = readJson(path.join(root, rel(PRESETS_FILE)));
  const schemas = Object.fromEntries(Object.keys(g.covers || {}).filter((k) => !k.startsWith("_") && k !== "exempt").map((f) => [f, readJson(path.join(root, f))]));
  const sources = readJson(path.join(root, "research", "SOURCES.json")).sources || {};
  const selfConfig = readJson(path.join(root, "scripts", "self-explaining.config.json"));
  return { g, p, schemas, sources, maxGrade: selfConfig.max_grade ?? 8, root };
}

/** Every field each term fills, from the schemas: { term: ["shot sheet: camera.elevation_deg", ...] }. */
function fillsByTerm(schemas) {
  const out = {};
  const short = (file, p) => {
    const where = file.includes("registry") ? "registry render surface" : "shot sheet";
    const field = p.replace(/^scenes\.\*\.shots\[\]\./, "").replace(/^scenes\.\*\./, "scene ").replace(/^render_surfaces\.\*\./, "");
    return `${where}: ${field}`;
  };
  for (const [file, schema] of Object.entries(schemas)) for (const f of termFields(schema)) (out[f.term] ||= []).push(short(file, f.path));
  return out;
}

// ---- the page ----

const ESC = (s) => String(s).replace(/\|/g, "\\|");

/** The glossary page, built from the data. Concept terms are linked on first use, as the docs gate asks. */
export function buildPage({ g, p, schemas, sources }) {
  const terms = g.terms;
  const fills = fillsByTerm(schemas);
  const groups = Object.entries(g.groups);
  const L = [];
  L.push("---", "title: Film terms glossary", "doc_id: ref-film-terms-glossary", "triadic_leg: diataxis", "diataxis_mode: lookup", `canonical_path: ${GLOSSARY_PAGE}`, "status: active", `last_reviewed: ${g.reviewed}`, "canonical: true",
    "what: Every film word the shot sheet uses, in plain words, with a safe answer and a small sketch for each.",
    "why: A film field may ask for a word you do not know. This page tells you what it means and what to type, so you need no other tool.",
    "how: Find the word in the list. Read Not sure? first; it is the safe answer. Or ask the tool, node scripts/plan-film.mjs --explain followed by the word.",
    "next: Plan one shot with node scripts/plan-film.mjs --ask. It shows these words before each question.", "---", "");
  L.push("# Film terms glossary", "");
  L.push(`> **Built page.** \`scripts/film-glossary.mjs\` builds this page from \`${rel(TERMS_FILE)}\`. Do not edit it here: edit that file and run the script. Why it works this way: [ADR-010](../4-explanation/decisions/ADR-010-film-fields-explain-themselves.md).`, "");
  L.push("> **Amnesiac landing.** You are planning a short film, and a field asks for a word you do not know. You do not need to know any film words. Find the word below. Each entry says what it means, what it does to the picture, when to pick it, what to type if you are not sure, two mistakes beginners make, and the source we checked it against. Each has a small sketch too.", "");
  L.push("## How to use this page", "");
  L.push("1. Find the word in the list just below, or ask the tool: `node scripts/plan-film.mjs --explain dolly`.");
  L.push("2. Read **Not sure?** first. It is the safe answer. Type it and move on; come back when the shot needs more.");
  L.push("3. Want the tool to ask you, one question at a time? Run `node scripts/plan-film.mjs --ask`. It shows the plain words and the safe answer before each question, and it reads answers like \"15 down\" or \"make it look tiny\".");
  L.push("4. Want a ready-made look instead of numbers? Pick a preset from the table below, and write `\"preset\": \"toy-town\"` on a shot.");
  L.push("5. **Fills** says which field of the shot sheet or the registry takes the word. A field's own help text starts with the same plain sentence.", "");
  L.push("**Status** says how far each entry is checked:", "");
  for (const [k, v] of Object.entries(g.status_words || {})) L.push(`- \`${k}\`: ${v}.`);
  L.push("", "## All the terms on this page", "");
  for (const [key, grp] of groups) {
    const ids = Object.keys(terms).filter((id) => terms[id].group === key);
    if (!ids.length) continue;
    L.push(`- **[${key}] ${grp.name}** (${grp.also_called}): ${ids.map((id) => `[${terms[id].name}](#${id})`).join(" · ")}`);
  }
  L.push("", "## Presets: ready-made looks", "");
  L.push("A preset fills the camera, timing, scale and size values a shot does not set itself. The shot's own values win. Write `\"preset\": \"<id>\"` on a shot, or a list of ids; later ones win over earlier ones. The presets live in `scripts/film-presets.v1.json`.", "");
  L.push("| Preset | What it looks like | What it sets, and why |", "|---|---|---|");
  for (const [id, pr] of Object.entries(p.presets)) {
    const sets = pr.sets.map((s) => `\`${s.field}\` = \`${JSON.stringify(s.value)}\` ([${terms[s.term]?.name || s.term}](#${s.term})): ${s.why}`).join("<br>");
    L.push(`| **${ESC(pr.name)}** \`${id}\` | ${ESC(pr.plain)} | ${ESC(sets)} |`);
  }
  for (const [key, grp] of groups) {
    const ids = Object.keys(terms).filter((id) => terms[id].group === key);
    if (!ids.length) continue;
    L.push("", `## [${key}] ${grp.name}`, "", `*Also called:* ${grp.also_called}. Research task: ${grp.task}.`, "");
    for (const id of ids) {
      const t = terms[id];
      L.push(`### ${t.name}`, `<a id="${id}"></a>`, "");
      L.push(`![${ESC(t.sketch_shows)}](${path.posix.relative(path.posix.dirname(GLOSSARY_PAGE), t.sketch)})`, "");
      L.push(`- **Plain words** ${t.plain}`);
      L.push(`- **On the picture** ${t.does_to_picture}`);
      L.push(`- **Pick it when** ${t.when_to_pick}`);
      L.push(`- **Not sure?** ${t.safe_default}`);
      if (t.tokens) L.push(`- **Your tokens** (names in your palette file) ${t.tokens}`);
      if (t.feels_like) L.push(`- **Feels like** ${t.feels_like}`);
      if (t.feels_to_watch) L.push(`- **How it feels to watch** ${t.feels_to_watch}`);
      if (t.choices) L.push(`- **Choices** ${Object.entries(t.choices).map(([k, v]) => `\`${k}\`: ${v}`).join("; ")}.`);
      L.push(`- **Sketch** ${t.sketch_shows}`);
      L.push(`- **Mistakes** ${t.mistakes.join(" ")}`);
      if (fills[id]) L.push(`- **Fills** ${fills[id].map((f) => `\`${f}\``).join(", ")}`);
      else if (t.value) L.push(`- **Fills** it is one choice of a field: write \`${t.value}\`.`);
      if (t.also_called?.length) L.push(`- **Also called** ${t.also_called.join(", ")}`);
      L.push(`- **Source** ${t.source} Status: \`${t.status}\`; ${t.task}.`);
      L.push("");
    }
  }
  L.push("## Sources", "");
  L.push("Each key is an entry in `research/SOURCES.json`, checked by `scripts/research/verify.mjs`.", "");
  L.push("| Key | What it is |", "|---|---|");
  const keys = [...new Set(Object.values(terms).flatMap((t) => t.source_keys))].sort();
  for (const k of keys) L.push(`| \`${k}\` | ${ESC(sources[k]?.title || "(missing from research/SOURCES.json)")} |`);
  L.push("", "## How this page was checked", "");
  L.push(`- **Groups A to D** came from the reviewed explainer page, [CAMERA-AND-LOOK-EXPLAINERS-A-D.md](CAMERA-AND-LOOK-EXPLAINERS-A-D.md), which keeps the record of how those 73 entries were researched, read-checked and dry-run.`);
  L.push(`- **Groups E to G** came from the reviewed explainer page, [TIME-EDITING-AND-SCALE-EXPLAINERS-E-G.md](TIME-EDITING-AND-SCALE-EXPLAINERS-E-G.md), which keeps the record of how those ${Object.values(terms).filter((t) => "EFG".includes(t.group)).length} entries were researched, read-checked and dry-run.`);
  L.push(`- **Groups H to K** came from the reviewed explainer page, [LIGHT-COLOR-CAPTIONS-AND-DELIVERY-EXPLAINERS-H-K.md](LIGHT-COLOR-CAPTIONS-AND-DELIVERY-EXPLAINERS-H-K.md), which keeps the record of how those 38 entries were researched, read-checked and dry-run.`);
  L.push(`- **Reading grade.** \`node scripts/film-glossary.mjs --check\` scores every entry with \`scripts/reading-grade.mjs\` and fails one over the repo's limit.`);
  L.push("- **Sketches.** Each sketch is drawn by `scripts/film-sketches.mjs` from numbers, not copied from any film. Lens wedges, angles, focus bands and frame shapes are drawn to scale. A second reviewer checked them against their entries; the record is in ADR-010.");
  L.push("- **Eighth-grade dry run.** A fresh agent playing a 13-year-old planned a 30-second scene with only these tools. What it got stuck on, and each fix, is in [ADR-010](../4-explanation/decisions/ADR-010-film-fields-explain-themselves.md).");
  L.push("");
  return linkConcepts(L.join("\n"), GLOSSARY_PAGE);
}

/**
 * Link the first prose use of each concept term to its page, the way the docs gate asks (scripts/concept-links.mjs).
 * A term whose first use sits inside another link (a glossary entry's name in the index) cannot be linked there, so a
 * line naming it, linked, goes in just before the index.
 */
function linkConcepts(text, page, root = ROOT) {
  const data = readJson(path.join(root, "docs", "_registry", "concept_index.json"));
  const insideOther = [];
  for (const c of data.concepts || []) {
    if (c.page === page) continue;
    const m = termPattern(c.match).exec(proseMask(text, null));
    if (m && findLinks(text).some((l) => m.index >= l.start && m.index < l.end)) insideOther.push({ c, word: m[0].trim().toLowerCase() });
  }
  let out = text;
  if (insideOther.length) {
    const line = `Some words here have a page of their own, because the whole repo uses them: ${insideOther.map(({ c, word }) => `[${word}](${path.posix.relative(path.posix.dirname(page), c.page)}) (${c.term.toLowerCase()})`).join(", ")}.\n\n`;
    out = out.replace("## All the terms on this page", `${line}## All the terms on this page`);
  }
  for (const c of data.concepts || []) {
    if (c.page === page) continue;
    const re = termPattern(c.match);
    const m = re.exec(proseMask(out, null));
    if (!m) continue;
    const to = path.posix.relative(path.posix.dirname(page), c.page);
    if (findLinks(out).some((l) => path.posix.normalize(path.posix.join(path.posix.dirname(page), l.target)) === c.page && m.index >= l.start && m.index < l.end)) continue;
    out = `${out.slice(0, m.index)}[${m[0]}](${to})${out.slice(m.index + m[0].length)}`;
  }
  return out;
}

// ---- the checks ----

const leafPaths = (schema, base) => {
  const out = [];
  const segs = parsePath(`$.${base.replace(/\[\]/g, "[0]").replace(/\.\*/g, ".x")}`);
  const start = chainAt(schema, segs);
  if (start.length !== segs.length + 1) return [{ path: base, missing: true }];
  // a field is a leaf unless it holds named fields or a list of objects; a list of plain words is one field
  const walk = (node, p) => {
    if (!node || typeof node !== "object") return;
    const kids = [];
    for (const [k, v] of Object.entries(node.properties || {})) kids.push([`.${k}`, v]);
    if (node.items?.type === "object") kids.push(["[]", node.items]);
    if (node.additionalProperties && typeof node.additionalProperties === "object" && node.additionalProperties.type === "object") kids.push([".*", node.additionalProperties]);
    out.push({ path: p, node, container: kids.length > 0 });
    for (const [k, v] of kids) walk(v, `${p}${k}`);
  };
  walk(start[start.length - 1], base);
  return out;
};

/** Every rule above, as plain problems; empty means the glossary, the presets and the schemas agree. */
export function glossaryProblems(all = loadAll()) {
  const { g, p, schemas, sources, maxGrade, root } = all;
  const problems = [];
  const termsFile = rel(TERMS_FILE), presetsFile = rel(PRESETS_FILE);
  const terms = g.terms || {};
  const tSchema = readJson(path.join(root, "scripts", "film-terms.v1.schema.json"));
  const pSchema = readJson(path.join(root, "scripts", "film-presets.v1.schema.json"));
  for (const x of validate(tSchema, withoutNotes(g))) problems.push(`${termsFile}: ${x}. Fix: match scripts/film-terms.v1.schema.json`);
  for (const x of validate(pSchema, withoutNotes(p))) problems.push(`${presetsFile}: ${x}. Fix: match scripts/film-presets.v1.schema.json`);
  // 2. schema fields name real terms, and their help starts with the term's plain sentence
  const exempt = new Set(g.covers?.exempt || []);
  for (const [file, schema] of Object.entries(schemas)) {
    for (const base of g.covers[file]) {
      for (const leaf of leafPaths(schema, base)) {
        if (leaf.missing) { problems.push(`${termsFile}: covers names ${base} in ${file}, which that schema does not have. Fix: correct the path`); continue; }
        const key = leaf.path.split(/[.[]/).pop().replace("]", "");
        const id = leaf.node["x-term"];
        if (!id) { if (!leaf.container && !exempt.has(key)) problems.push(`${file}: ${leaf.path} names no term. Why: every film field explains itself through the glossary. Fix: add "x-term": "<id>" from ${termsFile}, and start its description with that term's plain sentence`); continue; }
        if (!terms[id]) { problems.push(`${file}: ${leaf.path} names term "${id}", which is not in ${termsFile}. Fix: use a real id, or add the term`); continue; }
        if (!String(leaf.node.description || "").startsWith(terms[id].plain)) problems.push(`${file}: ${leaf.path}: its description does not start with the plain sentence of "${id}". Why: the help where you type a value and the glossary must say the same thing. Fix: start the description with: ${terms[id].plain}`);
        for (const v of leaf.node["x-value-terms"] || []) {
          if (!terms[v]) problems.push(`${file}: ${leaf.path}: x-value-terms names "${v}", which is not a term. Fix: use a real id`);
          else if (terms[v].value === undefined) problems.push(`${termsFile}: ${v} is a choice of ${leaf.path} but has no value. Fix: add "value" with the word the field takes`);
          else if (leaf.node.enum && !leaf.node.enum.includes(terms[v].value)) problems.push(`${termsFile}: ${v}.value "${terms[v].value}" is not allowed by ${leaf.path} (${leaf.node.enum.join(", ")}). Fix: use one of those words`);
        }
        for (const v of leaf.node.enum || []) if (terms[id].choices && !terms[id].choices[v] && !(leaf.node["x-value-terms"] || []).some((x) => terms[x]?.value === v)) problems.push(`${termsFile}: ${id}.choices has no line for "${v}", a word ${leaf.path} allows. Fix: say what "${v}" means`);
      }
    }
  }
  // 3, 4. sources and reading grade, term by term
  for (const [id, t] of Object.entries(terms)) {
    if (!g.groups?.[t.group]) problems.push(`${termsFile}: ${id}.group "${t.group}" is not a key of groups. Fix: use one of ${Object.keys(g.groups || {}).join(", ")}`);
    for (const k of t.source_keys || []) if (!sources[k]) problems.push(`${termsFile}: ${id} cites "${k}", which is not in research/SOURCES.json. Fix: check the source with scripts/research/verify.mjs, or correct the key`);
    if (t.status === "unverified" && !/UNVERIFIED/.test(t.source)) problems.push(`${termsFile}: ${id} has status unverified but its source line does not say UNVERIFIED. Fix: say UNVERIFIED and name the task that will check it`);
    if (t.status === "sourced" && !(t.source_keys || []).length) problems.push(`${termsFile}: ${id} has status sourced but names no source key. Fix: add the key from research/SOURCES.json, or set status to unverified`);
    if (t.sketch !== `docs/3-reference/assets/film-terms/${id}.svg`) problems.push(`${termsFile}: ${id}.sketch is ${t.sketch}. Fix: use docs/3-reference/assets/film-terms/${id}.svg`);
    for (const need of g.groups?.[t.group]?.needs || []) if (!t[need]) problems.push(`${termsFile}: ${id} has no ${need}, which every term of group ${t.group} needs. Why: groups.${t.group}.needs asks for it. Fix: add a ${need} line in plain words`);
    const text = [t.plain, t.does_to_picture, t.when_to_pick, t.safe_default, t.tokens, t.feels_like, t.feels_to_watch, ...(t.mistakes || [])].filter(Boolean).join(" ");
    const grade = fkGrade(text);
    if (grade !== null && grade > maxGrade) problems.push(`${termsFile}: ${id} reads at grade ${grade}, above ${maxGrade}. Why: an eighth grader must be able to use every field. Fix: use shorter sentences and shorter words`);
  }
  // 5. guided questions
  const sheetSchema = schemas[rel(SHEET_SCHEMA)] || readJson(SHEET_SCHEMA);
  const base = { film: "$", scene: "$.scenes.x", shot: "$.scenes.x.shots[0]", overlay: "$.scenes.x.shots[0].overlays[0]" };
  for (const [step, list] of Object.entries(g.ask || {})) {
    if (step.startsWith("_")) continue;
    for (const q of list) {
      if (!terms[q.term]) problems.push(`${termsFile}: ask.${step} "${q.field}" names term "${q.term}", which is not in the glossary. Fix: use a real id`);
      if (step === "overlay" && q.field === "words") continue; // the words go to the copy file, never to the sheet
      const segs = parsePath(`${base[step]}.${q.field}`);
      if (chainAt(sheetSchema, segs).length !== segs.length + 1) problems.push(`${termsFile}: ask.${step} asks for "${q.field}", which the shot sheet schema has no field for. Fix: correct the path`);
    }
  }
  // 6. presets
  const shotNode = chainAt(sheetSchema, parsePath("$.scenes.x.shots[0]")).at(-1);
  for (const [id, pr] of Object.entries(p.presets || {})) {
    for (const s of pr.sets || []) {
      if (!terms[s.term]) problems.push(`${presetsFile}: ${id} sets ${s.field} with term "${s.term}", which is not in the glossary. Fix: use a real id`);
      if (PRESET_FORBIDDEN.includes(s.field)) problems.push(`${presetsFile}: ${id} sets ${s.field}. Why: a shot's length and place in the cut belong to that shot. Fix: remove it; say the usual length in the preset's plain line`);
    }
    for (const x of validate(shotNode, presetFragment(pr), "$", sheetSchema)) problems.push(`${presetsFile}: ${id}: ${x.replace(/^\$\.?/, "")}. Fix: use a value the shot sheet allows`);
  }
  return problems;
}

/** The files the build writes: [{ file, text }], paths from the repo root. */
export async function buildFiles(all = loadAll()) {
  const { sketchSvg } = await import("./film-sketches.mjs"); // loaded here, so the checks above run without the drawings
  const files = [{ file: GLOSSARY_PAGE, text: buildPage(all) }];
  for (const [id, t] of Object.entries(all.g.terms)) { const svg = sketchSvg(id, t); files.push({ file: t.sketch, text: svg.endsWith("\n") ? svg : `${svg}\n` }); }
  return files;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const all = loadAll();
  const problems = glossaryProblems(all);
  const files = await buildFiles(all);
  const sketchDir = path.join(ROOT, "docs", "3-reference", "assets", "film-terms");
  if (check) {
    for (const f of files) {
      const abs = path.join(ROOT, f.file);
      if (!fs.existsSync(abs)) problems.push(`${f.file} is missing. Fix: run node scripts/film-glossary.mjs`);
      else if (fs.readFileSync(abs, "utf8") !== f.text) problems.push(`${f.file} is stale: it differs from what ${rel(TERMS_FILE)} builds. Fix: run node scripts/film-glossary.mjs, and never edit the built file by hand`);
    }
    const wanted = new Set(files.map((f) => f.file));
    if (fs.existsSync(sketchDir)) for (const n of fs.readdirSync(sketchDir)) if (!wanted.has(`docs/3-reference/assets/film-terms/${n}`)) problems.push(`docs/3-reference/assets/film-terms/${n} belongs to no term. Fix: add the term, or move the file out (pictures are never deleted by a script)`);
  } else {
    for (const f of files) { fs.mkdirSync(path.dirname(path.join(ROOT, f.file)), { recursive: true }); fs.writeFileSync(path.join(ROOT, f.file), f.text); }
  }
  if (problems.length) { for (const x of problems) console.error(x); console.error(`film glossary: fail (${problems.length})`); process.exit(1); }
  const n = Object.keys(all.g.terms).length;
  console.log(`film glossary: ${check ? "pass" : "built"} (${n} terms, ${Object.keys(all.p.presets).length} presets, ${n} sketches, every film field names its term)`);
}
