#!/usr/bin/env node
/**
 * compile-shot.mjs: the continuity block for one scene (or one shot) of a shot sheet, ready to paste into an image chatbot
 * or an API prompt. The cards and the sheet hold tokens and ids; this prints the words.
 *
 * What this is: the tool that turns one shot of a shot sheet into the block of words you paste into a picture tool.
 * Why it exists: you write each fact once. This tool prints them all for each shot, so no prompt is typed by hand.
 * How to use it: run it with a scene name. Add --json to get the same shots as data.
 * Next step: paste one block per shot into your picture tool. For a film shot, the CAMERA and TIMING lines go to the motion tool too.
 *
 *   node scripts/compile-shot.mjs <scene> [--shot <id>] [--story <id>] [--out <file>] [--json] [--registry <path>]
 *
 * Reads the registry's shot-sheet and continuity-cards surfaces (--story when more than one sheet holds a scene of that
 * name), carries state from the first shot of the story day to the shots asked for, and prints one block per shot:
 *   - every present character, in cast order, as CHARACTER n: the look (the surface's `lead` form, default look; the name
 *     when the entry has no such form), WEARING, HAIR, ACCESSORIES, MARKS, IN HAND, ACTION, EYELINE, POSITION;
 *   - WEARING is written layer by layer: coat (with its hood), top, one-piece outfit, trousers or skirt, shoes, cloth.
 *     Why: "a hooded silk pantsuit" in one phrase makes an image model draw bare legs under the coat or forget the hood;
 *     naming each piece once stops that. How: when a card (or a change) names an outfit id, and the continuity-cards
 *     surface links a wardrobe file (its `wardrobe` key), the outfit's layers are filled in from that file;
 *   - SHOT size, SETTING (the location's look), TIME, WEATHER; props in frame; the staging line;
 *   - CHANGED SINCE THE LAST SHOT, in words, or "nothing" (the first shot of a story day has no previous shot);
 *   - KEEP, from the render surface the shot is for (registry.render_surfaces, named by the shot or its scene header):
 *     the surface's style_lock, must_keep, hands_rule and no_text sentence, in the author's words, labelled with its name
 *     and size; this script holds no rule phrase of its own;
 *   - AVOID: the held props' negative tokens, the negative tokens of every outfit worn in the shot (bare leg, detached
 *     hood: what the model tends to get wrong about that outfit), every other value's words of the sheet surface's
 *     exclusive markers, and the render surface's exclude list (plus the word text when its no_text is true);
 *   - for a film shot (ADR-009), after the SHOT line: CAMERA (lens, height, elevation, azimuth, roll, move, speed, easing,
 *     focus band, scale) and TIMING (length, frame rate, timecode, cadence, time scale, transitions). These two lines
 *     are the motion prompt for an image-to-video tool. A video surface adds its frame rate and aspect to the KEEP label.
 *     Overlays are carried in --json (who, when, the words from the copy file) and never printed in the block: the
 *     picture carries no words, and naming a balloon in an image prompt invites the model to draw one. A shot with no
 *     film blocks prints exactly as it did before them.
 * The character comes first and the setting after, the order the carded research recommends for a prompt. The whole gate
 * runs first: nothing is compiled from a sheet the gate fails, so a block never carries a contradiction. Exit 1 on a named
 * problem, 2 on usage. --json prints the same shots as data; --out writes built output (never edit it; edit the sheet).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadNames } from "./names.mjs";
import { garmentTopologyConstraints } from "./character-spine.mjs";
import { CARD_REQUIRED, SCENE_REQUIRED, WARDROBE_LAYERS, avoidWords, buildIndex, carryContinuity, checkRegistry, continuityStories, copyReader, loadRegistry, outfitOf, readJson, readWardrobe, registryPath, surfacesOf } from "./lib.mjs";
import { loadStory, projectAtSpread } from "./story.mjs";

const filled = (v) => v !== null && v !== undefined && String(v).trim() !== "";
const scalarsOf = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => !k.startsWith("_") && ["string", "number", "boolean"].includes(typeof v)));
const sentence = (parts) => parts.filter((p) => typeof p === "string" && p.trim()).map((p) => p.trim().replace(/\.$/, "")).join(". ") + ".";
const articled = (text) => `the ${String(text).replace(/^(a|an|the)\s+/i, "")}`;
const problem = (message, exitCode = 1) => { const e = new Error(message); e.exitCode = exitCode; return e; };

/**
 * One line of clothes, in the order a camera reads a body from the outside in and top to bottom:
 * "camel wool coat over wine silk blouse, black wide-leg trousers, black ankle boots".
 * Order: outer (with hood_or_cowl when there is one) over the next layer, then top, outfit, bottom, shoes, footwear,
 * fabric_spec (as "fabric: ..."), then any layer the card invented. Why the hood rides on the coat: a hood is part of the
 * coat's collar, and saying so keeps the model from drawing a separate hoodie.
 * `wardrobe` is an object of layers, or an outfit id string; pass the character's outfits (from the linked wardrobe file)
 * and an outfit id becomes that outfit's layers. An id with no outfit is printed as written.
 */
export function wardrobeLine(wardrobe = {}, characterOutfits) {
  const found = outfitOf(wardrobe, characterOutfits);
  const layers = found ? found.layers : typeof wardrobe === "string" ? (filled(wardrobe) ? { outfit: wardrobe.trim() } : {}) : wardrobe || {};
  const keys = [...WARDROBE_LAYERS.filter((k) => filled(layers[k])), ...Object.keys(layers).filter((k) => !WARDROBE_LAYERS.includes(k) && filled(layers[k]))];
  const text = (k) => String(layers[k]).trim();
  const hood = keys.includes("outer") && keys.includes("hood_or_cowl");
  const parts = keys.filter((k) => !(hood && k === "hood_or_cowl")).map((k) => k === "outer" && hood ? `${text("outer")} with ${text("hood_or_cowl")}` : k === "fabric_spec" ? `fabric: ${text(k)}` : text(k));
  if (!parts.length) return "";
  if (keys[0] === "outer" && parts.length > 1) return [`${parts[0]} over ${parts[1]}`, ...parts.slice(2)].join(", ");
  return parts.join(", ");
}

/** One applied change in plain words. People are named by their label in the shot (CHARACTER 2) or, off-screen, by name. */
export function describeChange(change, labelOf, propText) {
  const who = labelOf(change.who);
  switch (change.kind) {
    case "wardrobe":
      if (!change.layer) return `${who} now wears ${change.to}`;
      if (change.to === undefined) return change.from ? `${who} has taken off ${articled(change.from)}` : `${who} has nothing on the ${change.layer} layer`;
      return change.from ? `${who} has swapped ${articled(change.from)} for ${change.to}` : `${who} has put on ${change.to}`;
    case "hair": return `${who}'s hair is now ${change.to}`;
    case "accessories": return change.add !== undefined ? `${who} has put on ${change.add}` : `${who} has taken off ${articled(change.remove)}`;
    case "marks": return change.add !== undefined ? `${who} now has ${change.add}` : `${who} no longer has ${articled(change.remove)}`;
    case "carries": return change.add !== undefined ? `${who} now carries ${propText(change.add)}` : `${who} no longer carries ${propText(change.remove)}`;
    case "hands": return `${who} hands ${propText(change.prop)} to ${change.to ? labelOf(change.to) : "someone off-screen"}`;
    default: return "";
  }
}

/** One compiled shot as data plus its pasteable block. */
/** The KEEP items and AVOID items a render surface contributes, in the author's words; nothing here is a rule of the engine's. */
export function surfaceRules(renderSurface) {
  if (!renderSurface || typeof renderSurface !== "object") return { keep: [], avoid: [], label: "" };
  const list = (v) => (Array.isArray(v) ? v : filled(v) ? [v] : []).filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim());
  const keep = [...list(renderSurface.style_lock), ...list(renderSurface.must_keep), ...list(renderSurface.hands_rule), ...(typeof renderSurface.no_text === "string" ? list(renderSurface.no_text) : [])];
  const avoid = [...list(renderSurface.exclude), ...(renderSurface.no_text === true ? ["text"] : [])];
  const size = filled(renderSurface.size) ? renderSurface.size : filled(renderSurface.aspect) ? renderSurface.aspect : "";
  // a video surface's delivery spec goes on the label too: its aspect (unless the size already says it) and its frame rate
  const video = renderSurface.medium === "video" ? [filled(renderSurface.aspect) && !String(size).includes(renderSurface.aspect) ? renderSurface.aspect : "", filled(renderSurface.fps) ? `${renderSurface.fps} fps` : ""] : [];
  const label = [renderSurface.name, size, ...video].filter(filled).join(", ");
  return { keep, avoid, label };
}

const AZIMUTH_WORDS = ["in front of the subject", "at the subject's own front-left", "at the subject's own left side", "at the subject's own back-left", "behind the subject", "at the subject's own back-right", "at the subject's own right side", "at the subject's own front-right"];
const CADENCE_WORDS = { ones: "on ones", twos: "on twos", threes: "on threes", stepped: "stepped (held poses)", mixed: "mixed cadence" };
const pct = (n) => `${Math.round(n * 100)}%`;

/**
 * The CAMERA line of a film shot: where the camera stands, its lens, how it moves and what is sharp, from the shot's camera
 * block and its scale (ADR-009). Azimuth uses the subject's own sides, as the sheet does (0 in front, 90 their left).
 * Empty when the shot has no camera block.
 */
export function cameraLine(camera, scale = {}) {
  if (!camera || typeof camera !== "object") return "";
  const c = camera;
  const num = (v) => typeof v === "number" && Number.isFinite(v);
  const lens = [num(c.lens_equiv_mm) ? `${c.lens_equiv_mm} mm lens` : "", filled(c.projection) ? c.projection : ""].filter(filled).join(", ");
  const elevation = num(c.elevation_deg) ? `elevation ${c.elevation_deg} deg (${c.elevation_deg === 0 ? "level" : c.elevation_deg === -90 ? "straight down" : c.elevation_deg === 90 ? "straight up" : c.elevation_deg < 0 ? "looking down" : "looking up"})` : "";
  const azimuth = num(c.azimuth_deg) ? `azimuth ${c.azimuth_deg} deg (${AZIMUTH_WORDS[Math.round(c.azimuth_deg / 45) % 8]})` : "";
  const move = filled(c.camera_move) || filled(c.move_speed) || filled(c.easing)
    ? `move ${[filled(c.camera_move) ? c.camera_move : "", num(c.move_speed) ? `${c.move_speed} m/s` : filled(c.move_speed) ? c.move_speed : "", filled(c.easing) ? `easing ${c.easing}` : ""].filter(filled).join(", ")}` : "";
  const fp = c.focus_plane && num(c.focus_plane.position) ? c.focus_plane : null;
  const blur = c.dof_falloff && (filled(c.dof_falloff.top) || filled(c.dof_falloff.bottom)) ? `blur ${[filled(c.dof_falloff.top) ? `${c.dof_falloff.top} above` : "", filled(c.dof_falloff.bottom) ? `${c.dof_falloff.bottom} below` : ""].filter(filled).join(" and ")}` : "";
  const focus = fp ? [`focus band centred ${pct(fp.position)} up the frame`, num(fp.height) ? `${pct(fp.height)} of the frame tall` : "", blur].filter(filled).join(", ") : blur;
  const parts = [lens, num(c.height_m) ? `height ${c.height_m} m` : "", elevation, azimuth, num(c.roll_deg) ? `roll ${c.roll_deg} deg` : "", move, focus, filled(c.bokeh) ? `bokeh ${c.bokeh}` : "", filled(scale?.scene_scale) ? `scale ${scale.scene_scale}` : ""].filter(filled);
  return parts.length ? `CAMERA: ${parts.join("; ")}.` : "";
}

/**
 * The TIMING line of a film shot: how long, at what frame rate, where in the cut, the animation cadence, the speed of the
 * world and the transitions. The length and frame rate are the ones carryContinuity worked out (the shot's own, or from
 * timecode and the edit block). Empty when the shot has no timing block.
 */
export function timingLine(timing) {
  if (!timing || typeof timing !== "object") return "";
  const t = timing;
  const num = (v) => typeof v === "number" && Number.isFinite(v);
  const length = [num(t.duration_s) ? `${t.duration_s} s` : "", num(t.frame_rate) ? `at ${t.frame_rate} fps` : ""].filter(filled).join(" ");
  const tc = filled(t.tc_in) && filled(t.tc_out) ? `${t.tc_in} to ${t.tc_out}` : "";
  const scale = num(t.time_scale) ? `time scale ${t.time_scale} (${t.time_scale === 1 ? "real time" : t.time_scale > 1 ? "time-lapse" : "slow motion"})` : "";
  const moves = [filled(t.transition_in) ? `in by ${t.transition_in}` : "", filled(t.transition_out) ? `out by ${t.transition_out}` : "", num(t.transition_s) ? `transition ${t.transition_s} s` : ""].filter(filled).join(", ");
  const parts = [length, tc, CADENCE_WORDS[t.motion_cadence] || "", scale, moves].filter(filled);
  return parts.length ? `TIMING: ${parts.join("; ")}.` : "";
}

export const REGIME_WORDS = {
  "day-hard": "bright sun with sharp, dark shadows",
  "day-soft": "daylight with soft shadows, like through a thin cloud",
  "overcast": "a gray sky and almost no shadows",
  "golden-hour": "low warm sun near sunrise or sunset, with long shadows",
  "blue-hour": "the cool blue light just after sunset or before sunrise",
  "night-moonlight": "dim, cool moonlight",
  "night-practical": "night, lit by lamps and screens in the shot",
  "interior-practical": "a room lit by its own lamps and windows",
  "mixed": "two kinds of light about as strong as each other, like a bright lamp by a window at dusk",
};

/**
 * The LIGHT line of a film shot: the lighting regime in plain words, the key light direction, and any practical lights
 * seen in frame. Empty when the scene or shot has no lighting block.
 */
export function lightLine(lighting, propText = (p) => p) {
  if (!lighting || typeof lighting !== "object") return "";
  const l = lighting;
  const regime = filled(l.regime) ? (REGIME_WORDS[l.regime] || l.regime) : "";
  const key = filled(l.key_direction) ? `key ${l.key_direction}` : "";
  const practicals = Array.isArray(l.practicals) && l.practicals.length
    ? `practicals in frame: ${l.practicals.map(propText).join(", ")}`
    : "";
  const parts = [regime, key, practicals].filter(filled);
  return parts.length ? `LIGHT: ${parts.join("; ")}.` : "";
}

export function formatShot(scene, shot, { names, story, surface, characters, lead = "look", renderSurfaces = {}, outfits = {} }) {
  const context = { ...scalarsOf(scene), ...scalarsOf(shot) };
  const r = (text, extra = {}) => names.resolveTokens(String(text), story, { context: { ...context, ...extra } });
  const propText = (id) => r(characters[id]?.prompt_tokens || characters[id]?.name || id);
  const labelOf = (id) => { const i = shot.in_shot.indexOf(id); return i === -1 ? r(`{{${id}}}`) : `CHARACTER ${i + 1}`; };
  const people = shot.characters.map((c, i) => {
    const own = scalarsOf(c);
    const leadText = characters[c.id]?.forms?.[lead] !== undefined ? r(`{{${c.id}:${lead}}}`, own) : r(`{{${c.id}}}`, own);
    // carryContinuity has already turned a card's outfit id into its layers (so a scene can take one off) and kept the id in
    // state.outfit, which says whose AVOID words apply; a state built by hand with { outfit: "<id>" } is expanded here
    const outfit = outfitOf(c.state.outfit || c.state.wardrobe, outfits?.[c.id]?.outfits);
    const topo = outfit?.garment_topology ? garmentTopologyConstraints(outfit.garment_topology) : null;
    const layers = c.state.outfit ? c.state.wardrobe : outfit ? outfit.layers : c.state.wardrobe;
    const wearing = wardrobeLine(Object.fromEntries(Object.entries(layers).map(([k, v]) => [k, r(v, own)])));
    const out = {
      id: c.id, label: `CHARACTER ${i + 1}`, lead: leadText, wearing, outfit: outfit ? outfit.id : "", outfit_avoid: outfit ? outfit.negative_tokens.map((t) => r(t, own)) : [],
      ...(outfit?.garment_topology ? { garment_topology: outfit.garment_topology, topology_constraints: topo.lines, topology_avoid: topo.avoid } : {}),
      hair: filled(c.state.hair) ? r(c.state.hair, own) : "",
      accessories: c.state.accessories.map((a) => r(a, own)), marks: c.state.marks.map((m) => r(m, own)),
      in_hand: [...c.holding], in_hand_text: c.holding.map(propText),
      action: filled(c.action) ? r(c.action, own) : "", eyeline: filled(c.eyeline) ? r(c.eyeline, own) : "", position: filled(c.position) ? r(c.position, own) : "",
    };
    out.line = sentence([
      `${out.label}: ${out.lead}`,
      out.wearing && `WEARING: ${out.wearing}`,
      topo && `TOPOLOGY: ${topo.lines.join("; ")}`,
      out.hair && `HAIR: ${out.hair}`,
      out.accessories.length ? `ACCESSORIES: ${out.accessories.join(", ")}` : "",
      out.marks.length ? `MARKS: ${out.marks.join(", ")}` : "",
      `IN HAND: ${out.in_hand_text.length ? out.in_hand_text.join("; ") : "nothing"}`,
      out.action && `ACTION: ${out.action}`,
      out.eyeline && `EYELINE: ${out.eyeline}`,
      out.position && `POSITION: ${out.position}`,
    ]);
    return out;
  });
  const setting = filled(scene.place?.look) ? r(scene.place.look) : filled(scene.location) ? String(scene.location) : "";
  const weather = filled(scene.weather) ? r(scene.weather) : filled(scene.day?.weather) ? r(scene.day.weather) : "";
  const changes = shot.changes.map((c) => describeChange(c, labelOf, propText)).filter(Boolean);
  const renderSurface = shot.surface ? renderSurfaces?.[shot.surface] : undefined;
  const rules = surfaceRules(renderSurface);
  const keep = rules.keep.map((k) => r(k));
  const continuity = shot.continuity !== false;
  const avoid = [...new Set([
    ...shot.characters.flatMap((c) => c.holding.flatMap((p) => characters[p]?.negative_tokens || [])),
    ...shot.props.flatMap((p) => characters[p]?.negative_tokens || []),
    ...people.flatMap((p) => p.outfit_avoid),
    ...people.flatMap((p) => p.topology_avoid || []),
    ...avoidWords(surface, scene),
    ...rules.avoid.map((a) => r(a)),
  ])];
  const lines = [
    `=== ${scene.slug} · shot ${shot.id}${filled(shot.size) ? ` (${shot.size})` : ""}${filled(scene.story_day) ? ` · ${scene.story_day}${filled(scene.day?.label) ? `: ${r(scene.day.label)}` : ""}` : ""} ===`,
    ...people.map((p) => p.line),
    sentence([filled(shot.size) && `SHOT: ${shot.size}`, setting && `SETTING: ${setting}`, filled(scene.time_of_day) && `TIME: ${scene.time_of_day}`, weather && `WEATHER: ${weather}`]),
    cameraLine(shot.camera, shot.scale),
    timingLine(shot.timing),
    lightLine(scene.lighting || shot.lighting, propText),
    shot.props.length ? `ALSO IN FRAME: ${shot.props.map(propText).join("; ")}.` : "",
    filled(shot.action) ? `STAGING: ${r(shot.action)}.` : "",
    changes.length ? `CHANGED SINCE THE LAST SHOT: ${changes.join("; ")}.` : shot.first_of_day || !continuity ? "" : "CHANGED SINCE THE LAST SHOT: nothing.",
    keep.length ? `KEEP${rules.label ? ` (${rules.label})` : ""}: ${keep.join("; ")}.` : "",
    avoid.length ? `AVOID: ${avoid.join(", ")}.` : "",
  ].filter((l) => l && l !== ".");
  return {
    scene: scene.slug, shot: shot.id, size: shot.size ?? "", story_day: scene.story_day ?? "", story_day_label: filled(scene.day?.label) ? r(scene.day.label) : "",
    time_of_day: scene.time_of_day ?? "", location: scene.location ?? "", setting, weather,
    characters: people.map(({ line, ...rest }) => rest), also_in_frame: shot.props.map((p) => ({ id: p, text: propText(p) })),
    staging: filled(shot.action) ? r(shot.action) : "", changes,
    surface: shot.surface ? { id: shot.surface, name: renderSurface?.name ?? "", label: rules.label, keep, avoid: rules.avoid.map((a) => r(a)), continuity } : null,
    avoid,
    // the film blocks, only when the shot has them, so a still shot's data is exactly as before
    ...(shot.camera ? { camera: shot.camera } : {}),
    ...(shot.timing ? { timing: shot.timing } : {}),
    ...(shot.scale ? { scale: shot.scale } : {}),
    ...(scene.lighting || shot.lighting ? { lighting: scene.lighting || shot.lighting } : {}),
    ...(scene.grade || shot.grade ? { grade: scene.grade || shot.grade } : {}),
    ...(shot.overlays ? { overlays: shot.overlays.map((o) => (o.text === undefined ? o : { ...o, text: r(o.text) })) } : {}),
    block: lines.join("\n"),
  };
}

/**
 * Enforce that every character in a compiled shot is visible in the given spread projection (ADR-017 / T-004).
 * Throws a problem error (exitCode 1) if any character has not yet been introduced at the projected spread.
 */
export function assertShotWithinSpreadProjection(compiledShot, projection) {
  if (!projection || typeof projection !== "object") return compiledShot;
  const visible = projection.characters || {};
  for (const person of compiledShot?.characters || []) {
    if (!visible[person.id]) {
      throw problem(`shot "${compiledShot.id || "?"}" references "${person.id}", which is not visible as of spread ${projection.as_of_spread} (${projection.as_of_slug}). Fix: advance --as-of to a spread where ${person.id} has appeared, or remove them from this shot`);
    }
  }
  return compiledShot;
}

/** The compiled shots of one scene (or one shot of it): the carry engine's result rendered through names.mjs. */
export function compileContinuity(registry, { story, scene: slug, shot: shotId } = {}) {
  const root = registry._root;
  const abs = (rel) => (path.isAbsolute(rel) ? rel : path.join(root, rel));
  const pairs = continuityStories(surfacesOf(registry)).filter((p) => p.sheet && (!story || p.story === story));
  if (!pairs.length) throw problem(`no shot-sheet surface${story ? ` for story ${story}` : ""} in ${registry._file}. Fix: declare { "type": "shot-sheet", "file": "<shot-sheet.json>", "story": "<id>" } and a continuity-cards surface for the same story`);
  const sheets = pairs.map((p) => ({ pair: p, sheet: fs.existsSync(abs(p.sheet.file)) ? readJson(abs(p.sheet.file)) : null }));
  const holders = sheets.filter((s) => s.sheet?.scenes?.[slug]);
  if (!holders.length) throw problem(`no scene "${slug}" in ${sheets.map((s) => s.pair.sheet.file).join(", ")}. Scenes: ${sheets.flatMap((s) => Object.keys(s.sheet?.scenes || {})).join(", ") || "none yet"}`);
  if (holders.length > 1) throw problem(`scene "${slug}" is in ${holders.length} shot sheets (${holders.map((h) => h.pair.story).join(", ")}). Fix: pass --story <id>`, 2);
  const { pair, sheet } = holders[0];
  if (!pair.cards) throw problem(`${registry._file}: story ${pair.story} has a shot sheet but no continuity-cards surface. Fix: declare one; the sheet carries what the cards start`);
  const cards = readJson(abs(pair.cards.file));
  const characters = registry.characters || {};
  let wardrobe;
  try { wardrobe = readWardrobe(root, pair.cards); } catch (e) { throw problem(e.message); }
  const outfits = wardrobe?.data?.characters || {};
  const carried = carryContinuity({ cards, sheet, characters, index: buildIndex(registry).index, story: pair.story, cardsFile: pair.cards.file, sheetFile: pair.sheet.file, cardRequired: pair.cards.required || CARD_REQUIRED, sceneRequired: pair.sheet.required || SCENE_REQUIRED, renderSurfaces: registry.render_surfaces, registryFile: path.basename(registry._file), outfits, copyOf: copyReader(root) });
  const compiled = carried.scenes[slug];
  const shots = shotId !== undefined ? compiled.shots.filter((s) => s.id === String(shotId)) : compiled.shots;
  if (shotId !== undefined && !shots.length) throw problem(`no shot "${shotId}" in ${slug}. Shots: ${compiled.shots.map((s) => s.id).join(", ")}`);
  const names = loadNames(root);
  return {
    story: pair.story, scene: slug, failures: carried.failures, gaps: carried.gaps,
    shots: shots.map((shot) => formatShot(compiled, shot, { names, story: pair.story, surface: pair.sheet, characters, lead: pair.sheet.lead || "look", renderSurfaces: registry.render_surfaces || {}, outfits })),
  };
}

const isMain = (() => { try { return fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url); } catch { return false; } })();
if (isMain) {
  const argv = process.argv.slice(2);
  const VALUE_FLAGS = new Set(["--shot", "--story", "--out", "--registry", "--as-of", "--story-dir", "--edition"]);
  const flag = (n) => { const i = argv.indexOf(n); return i === -1 ? "" : argv[i + 1] || ""; };
  const slug = argv.find((a, i) => !a.startsWith("--") && !VALUE_FLAGS.has(argv[i - 1]));
  if (!slug) { console.error("usage: node scripts/compile-shot.mjs <scene> [--shot <id>] [--story <id>] [--as-of <spread>] [--story-dir <dir>] [--edition <id>] [--out <file>] [--json] [--registry <path>]"); process.exit(2); }
  let registry;
  try { registry = loadRegistry(registryPath(process.argv)); } catch (e) { console.error(`compile-shot: ${e.message}`); process.exit(e.exitCode || 1); }
  const gate = checkRegistry(registry);
  if (gate.failures.length) {
    for (const f of gate.failures) console.error(f);
    console.error(`compile-shot: the gate fails (${gate.failures.length} problem(s)); nothing is compiled from a sheet with a contradiction in it. Fix the lines above, then run again`);
    process.exit(1);
  }
  let result;
  try {
    result = compileContinuity(registry, { story: flag("--story") || undefined, scene: slug, shot: flag("--shot") || undefined });
    const asOf = flag("--as-of");
    if (asOf) {
      const storyDir = flag("--story-dir") || path.join(registry._root, "examples", "story");
      const loadedStory = loadStory(storyDir, { registry: registry._file });
      const spreadArg = /^\d+$/.test(asOf) ? Number(asOf) : asOf;
      const projection = projectAtSpread(loadedStory, registry, spreadArg, { editionId: flag("--edition") || undefined, mode: "reader" });
      for (const shot of result.shots) assertShotWithinSpreadProjection(shot, projection);
    }
  }
  catch (e) { console.error(`compile-shot: ${e.message}`); process.exit(e.exitCode || 1); }
  const text = argv.includes("--json") ? JSON.stringify({ story: result.story, scene: result.scene, shots: result.shots }, null, 2) + "\n" : result.shots.map((s) => s.block).join("\n\n") + "\n";
  const dest = flag("--out");
  if (dest) {
    fs.mkdirSync(path.dirname(path.resolve(dest)), { recursive: true });
    fs.writeFileSync(dest, text);
    console.log(`compile-shot: ${slug}${flag("--shot") ? ` shot ${flag("--shot")}` : ""} -> ${dest} (${result.shots.length} shot(s); built output, do not edit)`);
  } else process.stdout.write(text);
}
