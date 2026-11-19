#!/usr/bin/env node
/**
 * compile-panel.mjs: the panel prompt compiler for graphic novel and story panels.
 *
 * What this is: the tool that turns one story panel into a clear prompt for an art tool.
 * Why it exists: when prompts are typed by hand, clothes and props drift across scenes.
 * How to use it: run it with a scene name: node scripts/compile-panel.mjs --scene <slug>.
 * Next step: pass the prompt and the picture links to your art tool.
 *
 * Terms, each with its concept page in the continuity bible:
 *   panel contract: docs/4-explanation/concepts/PANEL-CONTRACT.md
 *   one home for each fact: docs/4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md
 *   model-agnostic art style: docs/4-explanation/concepts/MODEL-AGNOSTIC-ART-STYLE.md
 *
 *   node scripts/compile-panel.mjs --scene <slug> [--story <id>] [--manifest <path>] [--registry <path>] [--out <file>] [--json]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadNames } from "./names.mjs";
import { loadRegistry, outfitOf, readJson, readWardrobe, registryPath, surfacesOf, WARDROBE_LAYERS } from "./lib.mjs";
import { wardrobeLine } from "./compile-shot.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");

const filled = (v) => v !== null && v !== undefined && String(v).trim() !== "";

/**
 * Collect all negative tokens for an outfit or wardrobe layer.
 */
export function outfitNegatives(wardrobe, characterOutfits) {
  const found = outfitOf(wardrobe, characterOutfits);
  if (!found || !Array.isArray(found.negative_tokens)) return [];
  return found.negative_tokens.filter(filled);
}

/**
 * Assemble positive prompt for a panel from scene, characters, props, and setting.
 */
export function assemblePositivePrompt({ visualDescription, characters = [], continuityNotes = "", propBlocks = [], promptSuffix = "" }) {
  const parts = [];
  if (filled(visualDescription)) parts.push(visualDescription.trim());
  if (filled(continuityNotes)) parts.push(continuityNotes.trim());
  if (propBlocks.length) parts.push(propBlocks.filter(filled).join(" "));
  if (filled(promptSuffix)) parts.push(promptSuffix.trim());
  return parts.filter(Boolean).join(" ");
}

/**
 * Assemble negative prompt from prop negatives, outfit negatives, exclusive markers, and banned tokens.
 */
export function assembleNegativePrompt({ propNegatives = [], outfitNegativesList = [], exclusiveMarkers = [], bannedTokens = [] }) {
  const set = new Set();
  for (const t of [...propNegatives, ...outfitNegativesList, ...exclusiveMarkers, ...bannedTokens]) {
    if (filled(t)) set.add(String(t).trim());
  }
  return [...set].join(", ");
}

/**
 * Assemble the reference pictures in the shape the panel spec check reads (scripts/check-panel-spec.mjs):
 * one "identity" picture per cast member (with its character id), one "style" picture, and "prop" pictures.
 * identityAnchors items are { character, path } or a bare path.
 */
export function assembleReferenceAttachments({ identityAnchors = [], styleAnchors = [], propAnchors = [] }) {
  const attachments = [];
  for (const a of identityAnchors) {
    const item = typeof a === "string" ? { path: a } : a || {};
    if (filled(item.path)) attachments.push({ role: "identity", ...(item.character ? { character: item.character } : {}), kind: "face_and_turnaround", path: String(item.path).trim(), description: "Subject identity anchor" });
  }
  for (const p of styleAnchors) {
    if (filled(p)) attachments.push({ role: "style", kind: "lighting_and_palette", path: String(p).trim(), description: "Style and atmosphere anchor" });
  }
  for (const p of propAnchors) {
    if (filled(p)) attachments.push({ role: "prop", kind: "hero_prop_turnaround", path: String(p).trim(), description: "Hero prop detail anchor" });
  }
  return attachments;
}

/** The registry id a scene's character entry names: its id, a {{token}}, an id, or a name, alias or form. */
export function characterIdOf(char, characters = {}) {
  if (char && typeof char === "object" && char.id) return char.id;
  const raw = String(typeof char === "string" ? char : char?.name || "").trim();
  const token = raw.match(/^\{\{([a-z0-9-]+)(?::[a-z]+)?\}\}$/);
  if (token) return token[1];
  if (characters[raw]) return raw;
  const want = raw.toLowerCase();
  for (const [id, entry] of Object.entries(characters)) {
    const labels = [entry?.name, ...(entry?.aliases || []), ...Object.values(entry?.forms || {})].filter(Boolean).map((l) => String(l).toLowerCase());
    if (labels.includes(want)) return id;
  }
  return null;
}

/** A character's face picture: the scene's own anchor, else the card's chosen anchor, else its first model sheet picture. */
function identityAnchorOf(char, entry) {
  return (typeof char === "object" && char.identity_anchor) || entry?.anchor?.image || entry?.model_sheet?.anchors?.[0] || "";
}

/**
 * Compile a scene into a validated panel prompt specification.
 */
export function compilePanel(options = {}) {
  const root = options.root || ROOT;
  const regPath = options.registry || registryPath(process.argv, process.env, root);
  const reg = fs.existsSync(regPath) ? loadRegistry(regPath) : { characters: {} };
  const names = loadNames(root);

  const sceneData = options.sceneData || {};
  const sceneSlug = options.scene || sceneData.slug || sceneData.id || "panel-01";
  const storyId = options.story || sceneData.story || "default-story";

  const visualDescription = sceneData.visualDescription || sceneData.visual_description || sceneData.art_notes || "";
  const promptSuffix = sceneData.prompt_suffix || options.promptSuffix || "Draw no words, letters, numerals, or timestamps.";

  const characters = sceneData.characters || [];
  const continuityNotesList = [];
  const propBlocks = [];
  const propNegatives = [];
  const outfitNegativesList = [];
  const identityAnchors = [];
  const propAnchors = [];

  const cards = reg.characters || {};
  const sceneCast = [];
  const sceneExtras = [];
  for (const char of characters) {
    const id = characterIdOf(char, cards);
    const entry = id ? cards[id] : null;
    // A generic card (an unnamed stand-in) or a label with no card is an extra: no fixed face, no identity picture.
    if (id && entry && !entry.generic) {
      if (!sceneCast.includes(id)) sceneCast.push(id);
      const face = identityAnchorOf(char, entry);
      if (face) identityAnchors.push({ character: id, path: face });
    } else {
      sceneExtras.push(id || String(typeof char === "string" ? char : char.name || ""));
    }
  }

  for (const char of characters) {
    const rawName = typeof char === "string" ? char : char.name || "";
    const resolvedName = names.nameOf(rawName) || rawName;
    const wardrobe = char.wardrobe || {};
    const spokenWardrobe = wardrobeLine(wardrobe, char.outfits);
    if (spokenWardrobe) continuityNotesList.push(`${resolvedName}: ${spokenWardrobe}.`);

    const negs = outfitNegatives(wardrobe, char.outfits);
    outfitNegativesList.push(...negs);

    if (char.hair_and_makeup) continuityNotesList.push(`${resolvedName} hair: ${char.hair_and_makeup}.`);
    if (char.action) continuityNotesList.push(`${resolvedName} action: ${char.action}.`);


    for (const prop of char.props || []) {
      if (prop.prompt_tokens) propBlocks.push(prop.prompt_tokens);
      if (Array.isArray(prop.negative_tokens)) propNegatives.push(...prop.negative_tokens);
      if (prop.reference_image_path) propAnchors.push(prop.reference_image_path);
    }
  }

  const styleAnchors = [];
  for (const p of [sceneData.style_anchor, sceneData.atmosphere_anchor, options.styleAnchor, options.atmosphereAnchor]) {
    if (filled(p) && !styleAnchors.includes(p)) styleAnchors.push(p);
  }

  const positivePrompt = assemblePositivePrompt({
    visualDescription,
    characters,
    continuityNotes: continuityNotesList.join(" "),
    propBlocks,
    promptSuffix,
  });

  const negativePrompt = assembleNegativePrompt({
    propNegatives,
    outfitNegativesList,
    exclusiveMarkers: sceneData.exclusive_markers || [],
    bannedTokens: options.bannedTokens || [],
  });

  const attachments = assembleReferenceAttachments({
    identityAnchors,
    styleAnchors,
    propAnchors,
  });

  const artOrigin = options.artOrigin || sceneData.art_origin || {
    _about: {
      what: "The art origin contract for an image run.",
      why: "When art engines swap or use forbidden cutouts, the look drifts.",
      how: "Put this block in each story file and check it before a run.",
      next: "Add the forbidden redo paths for your tool."
    },
    schema_version: "art-origin.v1",
    record: options.manifest || "story.json",
    engine: "ChatGPT",
    engine_surface: "https://chatgpt.com/",
    skill: "chatgpt-image-studio",
    process: [
      "Open an ego-browser session on the verified paying account.",
      "Attach reference anchors in order: identity, atmosphere, and hero prop.",
      "Send compiled positive prompt and negative tokens.",
      "Evaluate render against biometric and style gates. Reject unconditioned outputs."
    ],
    forbidden_redo_paths: [
      "local inpainting",
      "a different image model",
      "PIL or OpenCV cutout",
      "ComfyUI",
      "SDXL",
      "code-drawn replacement art"
    ]
  };
  if (!artOrigin._about) {
    artOrigin._about = {
      what: "The art origin contract for an image run.",
      why: "When art engines swap or use forbidden cutouts, the look drifts.",
      how: "Put this block in each story file and check it before a run.",
      next: "Add the forbidden redo paths for your tool."
    };
  }
  if (!artOrigin.schema_version) {
    artOrigin.schema_version = "art-origin.v1";
  }

  const payload = {
    _about: {
      what: "The compiled panel prompt specification for an image run.",
      why: "When prompts are typed by hand, clothes layers, prop negatives and visual anchors drift.",
      how: "Run compile-panel.mjs to generate this payload.",
      next: "Pass the compiled spec to the authorized image engine."
    },
    schema_version: "panel-prompt-spec.v1",
    story: storyId,
    scene_slug: sceneSlug,
    scene_cast: sceneCast,
    scene_extras: sceneExtras,
    assembled_positive_prompt: positivePrompt,
    assembled_negative_prompt: negativePrompt,
    reference_attachments: attachments,
    rules: { no_text: /draw no words/i.test(positivePrompt) },
    art_origin: artOrigin,
    continuity: {
      scene: sceneSlug,
      story_day: sceneData.story_day || "day-1",
      time_of_day: sceneData.time_of_day || "",
      set: sceneData.set || sceneData.location || "",
      tone: sceneData.tone || "",
      temperature: sceneData.temperature || "",
      characters: characters.map((c) => ({
        id: characterIdOf(c, cards) || String(typeof c === "string" ? c : c.name || ""),
        name: typeof c === "string" ? names.nameOf(c) || c : names.nameOf(c.name) || c.name,
        ...(c && typeof c.wardrobe === "object" ? { wardrobe_layers: Object.fromEntries(Object.entries(c.wardrobe).filter(([, v]) => typeof v === "string" && v && v !== "none")) } : {}),
        wardrobe: wardrobeLine(c.wardrobe, c.outfits),
        props_in_hand: (c.props || []).map((p) => p.name || p).join(", "),
        action: c.action || "",
        hair_and_makeup: c.hair_and_makeup || "",
      }))
    },
    redo: {
      engine: artOrigin.engine,
      skill: artOrigin.skill,
      process: artOrigin.process,
      edit_prompt: positivePrompt,
      attach: attachments.map((a) => (typeof a === "string" ? a : a.path))
    }
  };

  if (sceneData.story_day) payload.story_day = sceneData.story_day;
  if (sceneData.in_universe_time) payload.in_universe_time = sceneData.in_universe_time;

  return payload;
}

function parseArgs(argv) {
  const args = { scene: "", story: "", manifest: "", registry: "", out: "", json: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--scene") args.scene = argv[++i] || "";
    else if (a === "--story") args.story = argv[++i] || "";
    else if (a === "--manifest") args.manifest = argv[++i] || "";
    else if (a === "--registry") args.registry = argv[++i] || "";
    else if (a === "--out") args.out = argv[++i] || "";
    else if (a === "--json") args.json = true;
  }
  return args;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = parseArgs(process.argv);
  if (!args.scene) {
    process.stderr.write("usage: node scripts/compile-panel.mjs --scene <slug> [--story <id>] [--manifest <path>] [--out <file>] [--json]\n");
    process.exit(2);
  }

  let sceneData = { slug: args.scene };
  if (args.manifest && fs.existsSync(args.manifest)) {
    const raw = readJson(args.manifest);
    const scenes = raw.scenes || raw;
    if (scenes[args.scene]) sceneData = { ...scenes[args.scene], slug: args.scene };
  }

  const result = compilePanel({
    scene: args.scene,
    story: args.story,
    manifest: args.manifest,
    registry: args.registry,
    sceneData
  });

  const outputText = JSON.stringify(result, null, 2) + "\n";
  if (args.out) {
    fs.writeFileSync(args.out, outputText, "utf8");
  } else {
    process.stdout.write(outputText);
  }
}
