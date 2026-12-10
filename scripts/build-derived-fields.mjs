#!/usr/bin/env node
/**
 * What this is: a builder that derives summary fields from each character's spine.
 * Why it exists: hand-typed look lines, face lines, prompt tokens, and canon tags drift from the spine.
 * How to use it: node scripts/build-derived-fields.mjs --input character-registry.json [--output out.json | --in-place | --check]
 * Next step: run with --check in CI so a hand edit to a derived field fails at once.
 */
import fs from "node:fs";
import path from "node:path";
import { open } from "../core/spine.mjs";

const listOf = (value) => Array.isArray(value) ? value.map((v) => String(v).trim()).filter(Boolean) : [];

function extractLines(section) {
  if (!section) return [];
  if (Array.isArray(section)) return listOf(section);
  if (typeof section === "object" && Array.isArray(section.lines)) return listOf(section.lines);
  if (typeof section === "string" && section.trim() && section.trim() !== "unknown") return [section.trim()];
  return [];
}

function buildFaceLine(spine) {
  const body = spine?.body || {};
  const dna = body.face_dna;
  if (dna && typeof dna === "object") {
    const parts = [
      dna.bone_structure,
      dna.skin_phenotype,
      dna.eyes_and_brows,
      dna.nose_and_mouth,
      dna.rooted_hair
    ].map((v) => (v ? String(v).trim() : "")).filter(Boolean);
    if (parts.length) return `${parts.join(", ")}.`;
  }
  const faceLines = extractLines(body.face);
  return faceLines.length ? `${faceLines.join(", ")}.` : "";
}

function buildLookLine(spine) {
  const body = spine?.body || {};
  const parts = [];
  if (body.height_cm) parts.push(`${body.height_cm} cm`);
  if (body.heads_tall) parts.push(`${body.heads_tall} heads tall`);
  if (body.build && typeof body.build === "object" && !Array.isArray(body.build)) {
    const buildLines = extractLines(body.build);
    const buildText = [body.build.somatotype ? `${body.build.somatotype} build` : "", ...buildLines].filter(Boolean).join("; ");
    if (buildText) parts.push(buildText);
  } else {
    parts.push(...extractLines(body.build));
  }
  if (body.skin_tone) {
    const tone = typeof body.skin_tone === "string" ? body.skin_tone : [body.skin_tone.monk ? `Monk ${body.skin_tone.monk}` : "", body.skin_tone.undertone || "", body.skin_tone.label || ""].filter(Boolean).join(" ");
    if (tone.trim()) parts.push(tone.trim());
  }
  if (body.skin && typeof body.skin === "object" && !Array.isArray(body.skin)) {
    const skinMeta = [body.skin.monk_scale ? `Monk ${body.skin.monk_scale}` : "", body.skin.undertone || "", body.skin.hex || ""].filter(Boolean).join(" ");
    if (skinMeta) parts.push(skinMeta);
  }
  parts.push(...extractLines(body.skin));
  if (body.hair && typeof body.hair === "object" && !Array.isArray(body.hair)) {
    const hairMeta = [body.hair.type ? `type ${body.hair.type}` : "", body.hair.hex || ""].filter(Boolean).join(" ");
    if (hairMeta) parts.push(hairMeta);
  }
  parts.push(...extractLines(body.hair));
  if (body.eyes && typeof body.eyes === "object" && !Array.isArray(body.eyes)) {
    const eyesMeta = [body.eyes.color || "", body.eyes.hex || ""].filter(Boolean).join(" ");
    if (eyesMeta) parts.push(eyesMeta);
  }
  parts.push(...extractLines(body.eyes));
  parts.push(...extractLines(body.face));
  for (const mark of Array.isArray(spine?.marks) ? spine.marks : []) {
    if (mark?.kind && mark?.location) parts.push(`${mark.kind} on ${mark.location}`);
    else if (mark?.description) parts.push(String(mark.description).trim());
  }
  for (const device of Array.isArray(spine?.devices) ? spine.devices : []) {
    if (device?.name) parts.push(String(device.name).trim());
    else if (device?.description) parts.push(String(device.description).trim());
  }
  const unique = [...new Set(parts.filter(Boolean))];
  return unique.length ? `${unique.join(", ")}.` : "";
}

function buildCanonTags(spine) {
  const tags = {};
  const body = spine?.body || {};
  if (body.height_cm) tags.height_cm = body.height_cm;
  if (body.heads_tall) tags.heads_tall = body.heads_tall;
  if (body.face_dna && typeof body.face_dna === "object") {
    for (const key of ["bone_structure", "skin_phenotype", "eyes_and_brows", "nose_and_mouth", "rooted_hair"]) {
      if (body.face_dna[key]) tags[key] = String(body.face_dna[key]).trim();
    }
  }
  if (Array.isArray(spine?.never) && spine.never.length) {
    tags.avoid = listOf(spine.never).join(", ");
  }
  return tags;
}

export function deriveForCharacter(entry) {
  const spine = entry?.spine;
  if (!spine || typeof spine !== "object") return null;
  const look = buildLookLine(spine);
  const face = buildFaceLine(spine);
  const promptTokens = [];
  if (look) promptTokens.push(look.replace(/\.$/, ""));
  if (face && face !== look) promptTokens.push(face.replace(/\.$/, ""));
  const negativeTokens = listOf(spine.never);
  const canonTags = buildCanonTags(spine);
  return {
    forms: {
      ...(look ? { look } : {}),
      ...(face ? { face } : {})
    },
    prompt_tokens: promptTokens,
    negative_tokens: negativeTokens,
    canon_tags: canonTags
  };
}

export function buildDerivedRegistry(input) {
  const registry = JSON.parse(JSON.stringify(input));
  const drifts = [];
  const updated = [];
  for (const [id, entry] of Object.entries(registry.characters || {})) {
    const derived = deriveForCharacter(entry);
    if (!derived) continue;
    const prev = entry.derived;
    if (JSON.stringify(prev) !== JSON.stringify(derived)) {
      drifts.push(`${id}: derived block is out of date or hand-edited. Fix: run node scripts/build-derived-fields.mjs --in-place`);
      entry.derived = derived;
      updated.push(id);
    }
  }
  return { registry, drifts, updated };
}

function parseArgs(argv) {
  const get = (name) => { const i = argv.indexOf(name); return i === -1 ? "" : argv[i + 1] || ""; };
  return {
    input: get("--input"),
    output: get("--output"),
    inPlace: argv.includes("--in-place"),
    check: argv.includes("--check"),
    help: argv.includes("--help") || argv.includes("-h")
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log("Usage: node scripts/build-derived-fields.mjs --input <registry.json> [--output <out.json> | --in-place | --check]");
    process.exit(0);
  }
  const inputPath = opts.input ? path.resolve(opts.input) : "";
  const opened = inputPath ? null : open(process.cwd()).registry;
  const { _file, _root, _caseNote, ...openedBare } = opened || {};
  const source = inputPath ? JSON.parse(fs.readFileSync(inputPath, "utf8")) : openedBare;
  const resolvedInput = inputPath || _file;
  const result = buildDerivedRegistry(source);
  if (opts.check) {
    if (result.drifts.length) {
      console.error(result.drifts.join("\n"));
      process.exit(1);
    }
    console.log("build-derived-fields: pass (all derived fields match their spines)");
    process.exit(0);
  }
  const dest = opts.inPlace ? resolvedInput : opts.output ? path.resolve(opts.output) : "";
  if (dest) {
    const tmp = `${dest}.tmp-${process.pid}`;
    fs.writeFileSync(tmp, `${JSON.stringify(result.registry, null, 2)}\n`);
    fs.renameSync(tmp, dest);
    console.log(`build-derived-fields: wrote ${dest} (${result.updated.length} entry/entries updated)`);
  } else {
    console.log(JSON.stringify({ updated: result.updated, drifts: result.drifts }, null, 2));
  }
}
