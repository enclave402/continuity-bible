#!/usr/bin/env node
/**
 * check-panel-spec.mjs: the panel spec check. It reads one compiled panel prompt and fails it when the prompt fights itself.
 *
 * What this is: a check for one panel spec: the prompt, the cast, and the pictures sent with it.
 * Why it exists: text alone cannot hold a face, and a prompt that asks for two outfits or for text and no text makes drifted art.
 * How to use it: node scripts/check-panel-spec.mjs <spec.json | -> [--root <dir>]. Exit 0 is pass, 1 is fail, 2 is a usage error.
 * Next step: fix the line it prints in the scene data or the compiler, never in the spec by hand. Then compile and check again.
 *
 * Terms, each with its concept page in the continuity bible:
 *   panel contract: docs/4-explanation/concepts/PANEL-CONTRACT.md
 *   character card: docs/4-explanation/concepts/CHARACTER-CARD.md
 *   one home for each fact: docs/4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md
 *
 * Spec fields read: scene_slug, scene_cast [ids], assembled_positive_prompt, assembled_negative_prompt,
 * reference_attachments [{ role: identity | style | prop, character?, path }], continuity.characters [{ id, wardrobe, wardrobe_layers? }],
 * scene_extras [labels of walk-on roles with no character card, such as "Manager"], rules.no_text.
 * When a character has wardrobe_layers ({ slot: text }), each slot is checked on its own: one slot that names two pieces
 * of one kind ("black heels, then boots") is two outfits; a shirt in one slot and a tee in another is layering.
 * Word lists: scripts/panel-spec-rules.config.json, beside this file.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const RULES_PATH = path.join(HERE, "panel-spec-rules.config.json");

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const has = (text, word) => new RegExp(`\\b${esc(word)}\\b`, "i").test(text);

/** The prompt with its "draw no words" style sentences taken out, so a ban is not read as a request. */
export function withoutNegations(text, rules) {
  const neg = new RegExp(rules.negation_sentence, "i");
  return String(text).split(/(?<=[.;])\s+/).filter((s) => !neg.test(s)).join(" ");
}

/** Garments named per layer. More than one in a layer is two outfits. */
export function layersOf(text, rules) {
  const out = {};
  for (const [layer, words] of Object.entries(rules.garment_layers)) {
    const found = words.filter((w) => has(text, w));
    // "slip dress" also matches "dress"; keep the longest names only.
    const kept = found.filter((w) => !found.some((o) => o !== w && o.includes(w)));
    if (kept.length) out[layer] = kept;
  }
  return out;
}

/** Every problem with one spec, as plain lines. An empty list is a pass. */
export function checkSpec(spec, rules, root = process.cwd()) {
  const p = [];
  const at = `panel spec ${spec.scene_slug || "(no scene_slug)"}`;
  for (const f of ["scene_slug", "scene_cast", "assembled_positive_prompt", "reference_attachments"]) {
    if (spec[f] === undefined) p.push(`${at}: missing ${f}. Fix: the compiler must write ${f}.`);
  }
  if (p.length) return p;
  const cast = spec.scene_cast;
  const refs = spec.reference_attachments;
  const chars = spec.continuity?.characters || [];
  const positive = String(spec.assembled_positive_prompt);
  const asked = withoutNegations(positive, rules);

  for (const id of cast) {
    if (!refs.some((r) => r.role === "identity" && r.character === id)) p.push(`${at}: no identity picture for ${id}. Why: text alone cannot hold a face. Fix: attach ${id}'s approved face picture as role "identity".`);
  }
  if (!refs.some((r) => r.role === "style")) p.push(`${at}: no style picture. Why: the look drifts without one. Fix: attach the story's style plate as role "style".`);
  for (const r of refs) {
    if (!r.path || !fs.existsSync(path.resolve(root, r.path))) p.push(`${at}: ${r.role} picture ${r.path || "(no path)"} is not on disk. Fix: point to the real file.`);
  }

  const extras = new Set(spec.scene_extras || []);
  const inSpec = new Set(chars.map((c) => c.id));
  for (const id of inSpec) if (!cast.includes(id) && !extras.has(id)) p.push(`${at}: ${id} is in the prompt but not in the scene's cast. Fix: draw only the scene's cast (${cast.join(", ")}).`);
  for (const id of cast) if (chars.length && !inSpec.has(id)) p.push(`${at}: ${id} is in the scene's cast but not in the prompt. Fix: add ${id}'s continuity to the spec.`);

  const noText = spec.rules?.no_text === true || rules.no_text_markers.some((m) => has(positive, m));
  if (noText) {
    const hits = rules.text_terms.filter((t) => has(asked, t));
    if (hits.length) p.push(`${at}: asks for text ("${hits.join('", "')}") and also for no text. Fix: drop the text from the scene, or drop the no-text rule for this scene.`);
  }

  const twoInLayer = (where, text) => {
    for (const [layer, found] of Object.entries(layersOf(text, rules))) {
      if (found.length > 1) p.push(`${at}: ${where} names two ${layer} pieces ("${found.join('", "')}"). Why: two outfits in one picture. Fix: the scene's wardrobe names one per layer.`);
    }
  };
  for (const c of chars) {
    if (c.wardrobe_layers && typeof c.wardrobe_layers === "object") {
      for (const [slot, text] of Object.entries(c.wardrobe_layers)) if (text) twoInLayer(`${c.id}'s ${slot}`, String(text));
    } else if (c.wardrobe) twoInLayer(`${c.id}'s wardrobe`, String(c.wardrobe));
  }
  if (cast.length === 1) twoInLayer("the prompt", asked);

  const shown = rules.shown_phrases.filter((s) => has(asked, s));
  const hidden = rules.hidden_phrases.filter((s) => has(asked, s));
  if (shown.length && hidden.length) p.push(`${at}: a prop is both shown ("${shown[0]}") and hidden ("${hidden[0]}"). Fix: pick one for this scene.`);

  const negs = String(spec.assembled_negative_prompt || "").split(",").map((s) => s.trim()).filter(Boolean);
  const leaked = negs.filter((n) => has(asked, n));
  if (leaked.length) p.push(`${at}: the prompt asks for words it also bans ("${leaked.join('", "')}"). Fix: remove them from the prompt or the ban list.`);
  return p;
}

function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => a === "-" || !a.startsWith("--"));
  const rootAt = args.indexOf("--root");
  const root = rootAt >= 0 ? args[rootAt + 1] : process.cwd();
  if (!file) {
    console.error("panel spec: give a spec file, or - to read it from stdin. Fix: node scripts/check-panel-spec.mjs <spec.json>");
    process.exit(2);
  }
  let spec;
  try { spec = JSON.parse(fs.readFileSync(file === "-" ? 0 : file, "utf8")); } catch (e) {
    console.error(`panel spec: could not read ${file} as JSON (${e.message}). Fix: pass the compiler's JSON output.`);
    process.exit(2);
  }
  const problems = checkSpec(spec, JSON.parse(fs.readFileSync(RULES_PATH, "utf8")), root);
  if (problems.length) {
    for (const line of problems) console.error(line);
    console.error(`panel spec: fail (${problems.length})`);
    process.exit(1);
  }
  console.log(`panel spec: pass (${spec.scene_slug})`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
