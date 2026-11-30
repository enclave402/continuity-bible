#!/usr/bin/env node
/**
 * What this is: the gate that makes every change (a mutate) to a story: its scenes, its reading orders and its parked art.
 * Why it exists: to mutate a story in one place, so each rule is checked once and each change leaves one line in the log.
 * How to use it: run node scripts/mutate.mjs with a command and a story folder, or with --layout and a file.
 * Next step: run the verify command first. It checks a story and changes nothing.
 *
 * mutate.mjs: the single mutation gate. Every change to a story's records, reading orders and parked pictures goes
 * through here, so every invariant is checked in one place and every change leaves one entry in the story-mutation log.
 *
 *   node scripts/mutate.mjs add-scene    <story-folder> --slug <slug> --payload <json-file> [--after <slug>] --author <who> --reason <text>
 *   node scripts/mutate.mjs update-scene <story-folder> --slug <slug> --patch <json-file> --author <who> --reason <text>
 *   node scripts/mutate.mjs retire-scene <story-folder> --slug <slug> (--market-test <id> | --owner-auth <text>) --author <who> --reason <text>
 *   node scripts/mutate.mjs set-prop     <story-folder> --slug <slug> --prop <prop-id> --intrinsic-wrist <left|right>
 *                                        --camera-facing <facing|back|profile> [--toward <screen-left|screen-right>] --author <who> [--reason <text>]
 *   node scripts/mutate.mjs verify       <story-folder>
 *   every command takes --registry <path> (default: character-registry.json in the current folder);
 *   every mutation takes --worklog <repo> (default: the nearest folder above the story that holds logs/story-mutations.jsonl)
 *   and may carry --market-test <id> or --owner-auth <text> to authorize a change that loses a value.
 *   <who> is agent:<name> or human:<name>.
 *
 * A story kept in a repo's own files (not a story folder) names them in a layout file and passes --layout <file> instead of
 * the folder: the same commands, the same invariants. Its props are wardrobe item_ids, so set-prop also takes --character
 * <id>; --root <repo> points the layout at another copy of the repo (a test fixture); verify --strict fails on a wrist prop
 * whose screen side is only computed from worn_on (a story folder always fails on it). The layout's keys: LAYOUT_KEYS below,
 * and docs/3-reference/SINGLE-MUTATION-GATE-ARCHITECTURE.md.
 *
 * The invariants, each checked before anything is written (docs/3-reference/SINGLE-MUTATION-GATE-ARCHITECTURE.md):
 *   1. Additive only. A change that loses a value (a field removed, an item dropped from a list, a value overwritten,
 *      a scene taken out of a reading order) is refused unless --market-test names a test in <story>/market-tests.json
 *      that the author authorized and that lists the scene, or --owner-auth carries the owner's words. retire-scene
 *      always needs one of them. Nothing is ever deleted from disk: a retired scene keeps its record and its picture.
 *   2. Names are tokens. A written-out character or prop name in any string fails, with the token to write; characters,
 *      narrator and dialogue speakers are tokens of registered people; props are registry ids of kind prop.
 *   3. Laterality. Any change to props, prop_blocking or the picture line runs check-prop-continuity.mjs: the prop's
 *      wrist is declared, its screen side is computed from the camera facing (facing camera: the left wrist is on
 *      screen-right; back to camera: screen-left; profile: near or far side), it agrees with the canon in
 *      <story>/wardrobe-and-props.json when that file exists, and the picture line does not mix screen and body sides.
 *   4. Pictures. A picture a spread now loads leaves parked-art.json; a picture no placed spread loads any more is
 *      parked there with the reason. A picture a payload names must already be in the art folder.
 *   5. Audit. After the files are written, built/ is rebuilt and the three story gates run; then one entry is
 *      appended to logs/story-mutations.jsonl with the author, the reason, the authorization and the diff.
 *      Any failure puts every file back as it was.
 * Exit 0 on success, 1 when an invariant refuses the change (the reason and the fix are printed), 2 on usage.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { loadStory, buildStory, readParked, isSlot, SLUG, closest } from "./story.mjs";
import { readJson, writeJsonLike, loadRegistry, buildIndex, resolve } from "./lib.mjs";
import { atomicLabels, labelRegExp, TOKEN } from "./names.mjs";
import { projectLaterality, validatePropLateralityRegistry, lintPromptLaterality } from "./check-prop-continuity.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
/** This script as the current folder sees it, for the Fix: lines (scripts/mutate.mjs here; a story repo's pinned path there). */
const SELF = () => path.relative(process.cwd(), fileURLToPath(import.meta.url)).split(path.sep).join("/");
export const COMMANDS = ["add-scene", "update-scene", "retire-scene", "set-prop", "verify"];
const VALUE_FLAGS = ["slug", "payload", "patch", "after", "author", "reason", "market-test", "owner-auth", "prop", "intrinsic-wrist", "camera-facing", "toward", "registry", "worklog", "layout", "root", "character"];
const BOOLEAN_FLAGS = ["strict"];
/** Flags only a layout story takes: its repo root, and the character who wears a wardrobe prop. */
const LAYOUT_ONLY_FLAGS = ["root", "character"];
export const AUTHOR = /^(agent|human|operator|system):[A-Za-z0-9._-]+$/;
export const WRISTS = ["left", "right"];
export const FACINGS = ["facing", "back", "profile"];
export const TOWARDS = ["screen-left", "screen-right"];
/** The fields whose change makes the laterality check run: the props, their blocking, and the picture line (the prompt). */
export const LATERALITY_FIELDS = ["props", "prop_blocking", "picture"];

/** A refusal: the change breaks an invariant (exit 1) or the command is malformed (exit 2). One line per problem. */
export class Refusal extends Error {
  constructor(problems, exitCode = 1) {
    const list = Array.isArray(problems) ? problems : [problems];
    super(list.join("\n"));
    this.problems = list;
    this.exitCode = exitCode;
  }
}

const rel = (from, to) => path.relative(from, to).split(path.sep).join("/") || ".";
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isObject = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const today = () => new Date().toISOString().slice(0, 10);

/**
 * argv -> { command, dir, flags } for a story folder, or { command, flags } with flags.layout for a layout story. Throws a
 * usage Refusal (exit 2) on an unknown flag, a flag without a value, a flag given twice, or a stray word.
 */
export function parseArgs(argv) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) { positional.push(a); continue; }
    const key = a.slice(2);
    if (BOOLEAN_FLAGS.includes(key)) { flags[key] = true; continue; }
    if (!VALUE_FLAGS.includes(key)) throw new Refusal(`unknown flag --${key}. The flags are ${[...VALUE_FLAGS, ...BOOLEAN_FLAGS].map((f) => `--${f}`).join(", ")}`, 2);
    const value = argv[i + 1];
    if (value === undefined || value.startsWith("--")) throw new Refusal(`--${key} needs a value`, 2);
    if (key in flags) throw new Refusal(`--${key} is given twice. Fix: give it once`, 2);
    flags[key] = value;
    i += 1;
  }
  const [command, ...words] = positional;
  if (!COMMANDS.includes(command)) throw new Refusal(`usage: node scripts/mutate.mjs <${COMMANDS.join("|")}> (<story-folder> | --layout <file>) [flags]`, 2);
  if (flags.layout !== undefined) {
    if (words.length) throw new Refusal(`unexpected word(s) ${words.map((r) => `"${r}"`).join(", ")}: with --layout the layout file names the story, so no story folder follows the command. Fix: every value follows its flag`, 2);
    return { command, flags };
  }
  const [dir, ...rest] = words;
  if (!dir) throw new Refusal(`usage: node scripts/mutate.mjs ${command} <story-folder> [flags]: the story folder is missing (or give --layout <file> for a story kept in its own files)`, 2);
  if (rest.length) throw new Refusal(`unexpected word(s) ${rest.map((r) => `"${r}"`).join(", ")}. Fix: every value follows its flag`, 2);
  const layoutOnly = LAYOUT_ONLY_FLAGS.filter((f) => f in flags);
  if (layoutOnly.length) throw new Refusal(`${layoutOnly.map((f) => `--${f}`).join(" and ")} ${layoutOnly.length === 1 ? "is" : "are"} for a story given by --layout. A story folder keeps its props in the registry and finds its own root. Fix: drop ${layoutOnly.map((f) => `--${f}`).join(" and ")}`, 2);
  return { command, dir, flags };
}

/** RFC 7386 JSON merge patch: an object merges key by key, null removes a key, anything else replaces. */
export function mergePatch(target, patch) {
  if (!isObject(patch)) return clone(patch);
  const out = isObject(target) ? clone(target) : {};
  for (const [k, v] of Object.entries(patch)) {
    if (v === null) delete out[k];
    else out[k] = mergePatch(out[k], v);
  }
  return out;
}

/** True when every item of `old` appears in `next` in the same order (items may be added before, between or after). */
export function isSubsequence(old, next) {
  let j = 0;
  for (const item of next) if (j < old.length && same(item, old[j])) j += 1;
  return j === old.length;
}

/**
 * Every value `before` holds that `after` no longer holds, as plain lines: a removed field, a list that dropped or
 * replaced an item, an overwritten value. An empty list means the change is purely additive.
 */
export function losses(before, after, at = "") {
  const out = [];
  const where = at || "the record";
  if (isObject(before) && isObject(after)) {
    for (const [k, v] of Object.entries(before)) {
      const p = at ? `${at}.${k}` : k;
      if (!(k in after)) out.push(`${p} would be removed`);
      else out.push(...losses(v, after[k], p));
    }
    return out;
  }
  if (Array.isArray(before) && Array.isArray(after)) {
    if (!isSubsequence(before, after)) out.push(`${where} would drop or replace ${before.length > after.length ? `${before.length - after.length} item(s)` : "an item"} (only additions keep every item in order)`);
    return out;
  }
  // null -> a value fills an empty field (dialogue: null -> [...]); that loses nothing
  if (before === null && after !== null && after !== undefined) return out;
  if (!same(before, after)) out.push(`${where} would be overwritten: ${short(before)} -> ${short(after)}`);
  return out;
}

const short = (v) => { const s = JSON.stringify(v); return s === undefined ? "undefined" : s.length > 80 ? `${s.slice(0, 77)}...` : s; };

/** A structural diff for the audit entry: [{ path, op: add|remove|replace, before, after }]. Lists are compared whole. */
export function diffJson(before, after, at = "") {
  if (same(before, after)) return [];
  if (isObject(before) && isObject(after)) {
    const out = [];
    for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
      const p = at ? `${at}.${k}` : k;
      if (!(k in after)) out.push({ path: p, op: "remove", before: before[k] });
      else if (!(k in before)) out.push({ path: p, op: "add", after: after[k] });
      else out.push(...diffJson(before[k], after[k], p));
    }
    return out;
  }
  if (before === undefined) return [{ path: at, op: "add", after }];
  if (after === undefined) return [{ path: at, op: "remove", before }];
  return [{ path: at, op: "replace", before, after }];
}

/** Every string under `value`, with its path, skipping notes (keys starting with _) and $schema. */
function strings(value, at = "", out = []) {
  if (typeof value === "string") out.push([at, value]);
  else if (Array.isArray(value)) value.forEach((v, i) => strings(v, `${at}[${i}]`, out));
  else if (isObject(value)) for (const [k, v] of Object.entries(value)) if (!k.startsWith("_") && k !== "$schema") strings(v, at ? `${at}.${k}` : k, out);
  return out;
}

/** Written-out registry labels (a character's name, alias, form; a prop's name) in any string of `value`, each with its token. */
export function typedNames(registry, value, where = "payload") {
  return checkTokens(atomicLabels(registry.characters || {}).list, value, where);
}

/**
 * The same check on a label list made once (atomicLabels(characters, cards).list, so a story's cards count too): one line
 * per string of `value` that writes a label out, naming the first label found and the token to write instead.
 */
export function checkTokens(labels, value, where = "payload") {
  const out = [];
  for (const [at, text] of strings(value)) {
    const bare = text.replace(TOKEN, " ");
    for (const [label, token] of labels) {
      if (labelRegExp(label, "").test(bare)) { out.push(`${where}: ${at || "text"} writes the name "${label}". Fix: write the token ${token}; names live in the registry, never in a record`); break; }
    }
  }
  return out;
}

const PERSON_KINDS = new Set(["person", "companion"]);
const ONE_TOKEN = /^\{\{([a-z0-9][a-z0-9-]*)(?::[a-z]+)?\}\}$/;
const entryKind = (e) => e?.identity?.kind ?? e?.kind;
const entryStory = (e) => e?.identity?.stories?.story ?? e?.identity?.story ?? e?.story;
const entryAlsoIn = (e) => e?.identity?.stories?.also_in ?? e?.identity?.also_in ?? e?.also_in ?? [];
const entryName = (e) => e?.identity?.name ?? e?.name;
const entryAliases = (e) => e?.identity?.aliases ?? e?.aliases ?? [];

/** Who and what a scene record names, checked against the registry: people as tokens, props as ids. */
export function castProblems(registry, scene, storyId, where) {
  const entries = registry.characters || {};
  const out = [];
  const inStory = (e) => !storyId || entryStory(e) === storyId || entryAlsoIn(e).includes(storyId);
  const person = (value, field) => {
    if (typeof value !== "string") return;
    const m = value.match(ONE_TOKEN);
    if (!m) { out.push(`${where}: ${field} "${value}" is not a token. Fix: write one token such as {{${Object.keys(entries).find((k) => PERSON_KINDS.has(entryKind(entries[k]))) || "id"}}}`); return; }
    const e = entries[m[1]];
    if (!e) out.push(`${where}: ${field} ${value} is not in the registry${closest(m[1], Object.keys(entries))}. Fix: add the entry first; an id is never guessed`);
    else if (!PERSON_KINDS.has(entryKind(e))) out.push(`${where}: ${field} ${value} is a ${entryKind(e)}, not a person. Fix: a prop goes under props, by id`);
    else if (!inStory(e)) out.push(`${where}: ${field} ${value} belongs to ${entryStory(e)}, not ${storyId}. Fix: add "${storyId}" to its also_in, or use a character of this story`);
  };
  (scene.characters || []).forEach((c, i) => person(c, `characters[${i}]`));
  if (scene.narrator !== undefined) person(scene.narrator, "narrator");
  (scene.dialogue || []).forEach((d, i) => person(d?.speaker, `dialogue[${i}].speaker`));
  if (typeof scene.margin_author === "string" && !new RegExp(TOKEN.source).test(scene.margin_author)) out.push(`${where}: margin_author "${scene.margin_author}" holds no token. Fix: write who it is as a token, such as {{sam-hayes}} (looking back)`);
  (scene.props || []).forEach((p, i) => out.push(...propIdProblems(registry, p, storyId, `${where}: props[${i}]`)));
  return out;
}

/** A prop reference must be a registry id of kind prop in the story; a prop's name in its place is refused with the id to write. */
export function propIdProblems(registry, value, storyId, where) {
  const entries = registry.characters || {};
  const props = Object.entries(entries).filter(([, e]) => entryKind(e) === "prop");
  if (typeof value !== "string" || !value) return [`${where}: a prop is named by its registry id`];
  const tokenized = value.match(ONE_TOKEN);
  const id = tokenized ? tokenized[1] : value;
  const e = entries[id];
  if (e && entryKind(e) === "prop") {
    if (tokenized) return [`${where}: "${value}" is a token; a prop is listed by its bare id. Fix: write ${id}`];
    if (storyId && entryStory(e) !== storyId && !entryAlsoIn(e).includes(storyId)) return [`${where}: prop ${id} belongs to ${entryStory(e)}, not ${storyId}. Fix: add "${storyId}" to its also_in`];
    return [];
  }
  if (e) return [`${where}: ${id} is a ${entryKind(e)}, not a prop. Fix: people go under characters, as tokens`];
  const byName = props.find(([, p]) => [entryName(p), ...entryAliases(p)].some((l) => typeof l === "string" && l.toLowerCase() === value.toLowerCase()));
  if (byName) return [`${where}: "${value}" is the name of a prop. Fix: write its id ${byName[0]}; a prop is tracked by id, never by its name`];
  return [`${where}: "${value}" is not a prop in the registry${closest(value, props.map(([k]) => k))}. Fix: add the prop to the registry first; an id is never guessed`];
}

/** The blocking record set-prop writes: the declared wrist and facing, and the screen side computed from them. */
export function blockingFor(wrist, facing, toward) {
  if (!WRISTS.includes(wrist)) throw new Refusal(`--intrinsic-wrist must be ${WRISTS.join(" or ")} (the character's own wrist, never the viewer's side)`, 2);
  if (!FACINGS.includes(facing)) throw new Refusal(`--camera-facing must be one of ${FACINGS.join(", ")}`, 2);
  if (facing === "profile" && !TOWARDS.includes(toward)) throw new Refusal(`--camera-facing profile needs --toward ${TOWARDS.join(" or ")}: which way the character faces decides whether the ${wrist} wrist is the near side or the far side, so a profile without it is ambiguous`, 2);
  if (facing !== "profile" && toward !== undefined) throw new Refusal(`--toward applies to --camera-facing profile only. Fix: drop --toward, or use --camera-facing profile`, 2);
  const out = { intrinsic_wrist: wrist, camera_facing: facing };
  if (facing === "profile") out.profile_toward = toward;
  out.screen_side = screenSide(out);
  return out;
}

/** The screen side a blocking projects to, by check-prop-continuity.mjs's projection. */
export function screenSide(b) {
  const intrinsic = b.intrinsic_wrist === "left" ? "ANATOMICAL_LEFT_WRIST" : "ANATOMICAL_RIGHT_WRIST";
  const facing = b.camera_facing === "facing" ? "facing_camera" : b.camera_facing === "back" ? "back_to_camera" : `profile_facing_${(b.profile_toward || "").replace("-", "_")}`;
  return projectLaterality(intrinsic, facing);
}

/** <story>/wardrobe-and-props.json when it exists (the canon: which wrist each prop is worn on), else null. */
export function readWardrobe(dir) {
  const file = path.join(dir, "wardrobe-and-props.json");
  return fs.existsSync(file) ? { file, json: readJson(file) } : null;
}

/** The canonical wrist of a prop from the wardrobe file: "left", "right", or undefined when the file does not say. */
export function canonicalWrist(wardrobe, propId) {
  for (const [owner, c] of Object.entries(wardrobe?.json?.characters || {})) for (const p of c.props || []) {
    if (p.item_id !== propId) continue;
    const said = `${p.worn_on || ""} ${p.intrinsic_laterality || ""}`;
    if (/LEFT/.test(said) && !/RIGHT/.test(said)) return { wrist: "left", owner };
    if (/RIGHT/.test(said) && !/LEFT/.test(said)) return { wrist: "right", owner };
  }
  return undefined;
}

/**
 * The laterality check (check-prop-continuity.mjs) on the scenes named: every blocking well formed, its screen side the
 * projection of its wrist and facing, its prop listed on the scene, its wrist the canon's; the picture line never mixing
 * screen sides with body sides; and the wardrobe file, when there is one, valid by validatePropLateralityRegistry.
 *
 * opts (a layout story; the defaults are a story folder's): picture, the field that holds the picture line; slots: false
 * when new-* slugs are real scenes; wardrobeCheck: false when the caller checks the wardrobe itself (layout verify splits
 * it into failures and gaps); owned: true when props are wardrobe item_ids, so every listed prop must be one and each
 * blocking's character must wear it.
 */
export function lateralityProblems(scenes, slugs, wardrobe, where, { picture = "picture", slots = true, wardrobeCheck = true, owned = false } = {}) {
  const out = [];
  if (wardrobe && wardrobeCheck) for (const e of validatePropLateralityRegistry(wardrobe.json).errors) out.push(`${path.basename(wardrobe.file)}: ${e}`);
  for (const slug of slugs) {
    const scene = scenes[slug];
    if (!scene || (slots && isSlot(slug))) continue;
    const at = `${where}: ${slug}`;
    if (owned) (scene.props || []).forEach((p, i) => out.push(...wardrobePropProblems(wardrobe, p, undefined, `${at}: props[${i}]`)));
    for (const [propId, b] of Object.entries(scene.prop_blocking || {})) {
      if (!isObject(b)) { out.push(`${at}: prop_blocking.${propId} is not an object`); continue; }
      if (!(scene.props || []).includes(propId)) out.push(`${at}: prop_blocking names ${propId}, which is not in the scene's props. Fix: node ${SELF()} set-prop lists it for you`);
      if (owned) out.push(...wardrobePropProblems(wardrobe, propId, b.character, `${at}: prop_blocking.${propId}`));
      if (!WRISTS.includes(b.intrinsic_wrist)) { out.push(`${at}: prop_blocking.${propId}.intrinsic_wrist must be left or right (the character's own wrist)`); continue; }
      if (!FACINGS.includes(b.camera_facing)) { out.push(`${at}: prop_blocking.${propId}.camera_facing must be one of ${FACINGS.join(", ")}`); continue; }
      if (b.camera_facing === "profile" && !TOWARDS.includes(b.profile_toward)) { out.push(`${at}: prop_blocking.${propId} is in profile with no profile_toward (screen-left or screen-right), so near and far side are ambiguous`); continue; }
      const expected = screenSide(b);
      if (b.screen_side !== expected) out.push(`${at}: prop_blocking.${propId}.screen_side is ${b.screen_side ?? "missing"}, but a ${b.intrinsic_wrist} wrist ${b.camera_facing === "facing" ? "facing the camera" : b.camera_facing === "back" ? "with the back to the camera" : `in profile toward ${b.profile_toward}`} projects to ${expected}. Fix: node ${SELF()} set-prop computes it`);
      const canon = canonicalWrist(wardrobe, propId);
      if (canon && canon.wrist !== b.intrinsic_wrist) out.push(`${at}: ${propId} is worn on the ${canon.wrist} wrist in ${path.basename(wardrobe.file)} (${canon.owner}), but this scene blocks it on the ${b.intrinsic_wrist}. Fix: --intrinsic-wrist ${canon.wrist}; the canon decides the wrist, the camera decides the screen side`);
    }
    if (typeof scene[picture] === "string") for (const e of lintPromptLaterality(scene[picture]).errors) out.push(`${at}: ${picture}: ${e}`);
  }
  return out;
}

/** The wardrobe's props by item_id: { [id]: { owner, prop } }. `wardrobe` is { file, json } as readWardrobe returns it. */
export function wardrobeProps(wardrobe) {
  const out = {};
  for (const [owner, c] of Object.entries(wardrobe?.json?.characters || {})) for (const p of c.props || []) if (p?.item_id) out[p.item_id] = { owner, prop: p };
  return out;
}

/** A layout story's prop reference must be a wardrobe item_id; with `character`, that character must wear it. */
export function wardrobePropProblems(wardrobe, value, character, where) {
  const props = wardrobeProps(wardrobe);
  const shown = wardrobe ? path.basename(wardrobe.file) : "the wardrobe";
  if (typeof value !== "string" || !value) return [`${where}: a prop is named by its wardrobe item_id`];
  const hit = props[value];
  if (!hit) {
    const byName = Object.entries(props).find(([, { prop }]) => typeof prop.name === "string" && prop.name.toLowerCase() === value.toLowerCase());
    if (byName) return [`${where}: "${value}" is the name of a prop. Fix: write its item_id ${byName[0]}`];
    return [`${where}: "${value}" is not an item_id in ${shown}${closest(value, Object.keys(props))}. Fix: add the prop to the wardrobe first; an id is never guessed`];
  }
  if (character !== undefined && hit.owner !== character) return [`${where}: ${value} is worn by ${hit.owner} in the wardrobe, not ${character}. Fix: --character ${hit.owner}`];
  return [];
}

/**
 * The wardrobe against check-prop-continuity.mjs, split for a layout story: a wrist prop that declares intrinsic_laterality
 * or screen_projection_rules must be fully valid (a failure); one that declares only worn_on is a gap, because the gate
 * computes its projection from worn_on. verify --strict turns the gaps into failures.
 */
export function wardrobeProblems(wardrobe) {
  const failures = [], gaps = [];
  const shown = wardrobe ? path.basename(wardrobe.file) : "";
  for (const [owner, c] of Object.entries(wardrobe?.json?.characters || {})) for (const p of c.props || []) {
    if (p.worn_on !== "LEFT_WRIST_ONLY" && p.worn_on !== "RIGHT_WRIST_ONLY") continue;
    const errors = validatePropLateralityRegistry({ characters: { [owner]: { props: [p] } } }).errors;
    if (!errors.length) continue;
    if (p.intrinsic_laterality === undefined && p.screen_projection_rules === undefined) gaps.push(...errors.map((e) => `${shown}: ${e}`));
    else failures.push(...errors.map((e) => `${shown}: ${e}`));
  }
  return { failures, gaps };
}

/** The story-mutation log, relative to the repository that records the story. */
export const MUTATION_LOG = path.join("logs", "story-mutations.jsonl");

/** Find the story folder's log: --worklog, else the nearest folder at or above the story holding logs/story-mutations.jsonl. */
export function worklogRepo(dir, given) {
  if (given) {
    const repo = path.resolve(given);
    if (!fs.existsSync(path.join(repo, MUTATION_LOG))) throw new Refusal(`--worklog ${given} has no logs/story-mutations.jsonl. Fix: name the repository whose log records this story`);
    return repo;
  }
  let at = path.resolve(dir);
  for (;;) {
    if (fs.existsSync(path.join(at, MUTATION_LOG))) return at;
    const up = path.dirname(at);
    if (up === at) throw new Refusal(`no logs/story-mutations.jsonl in ${rel(process.cwd(), path.resolve(dir))} or any folder above it, so the change could not be recorded. Fix: --worklog <repo> names the repository whose log records this story`);
    at = up;
  }
}

/** Now as ISO-8601 with a numeric offset in WORKLOG_TZ (default: this machine's zone), never a bare Z. */
export function stampNow(tz = process.env.WORKLOG_TZ) {
  const zone = tz || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  const name = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longOffset" }).formatToParts(new Date()).find((p) => p.type === "timeZoneName")?.value || "GMT+00:00";
  const m = name.match(/GMT([+-])(\d{1,2})(?::?(\d{2}))?/);
  const off = m ? `${m[1]}${m[2].padStart(2, "0")}:${m[3] || "00"}` : "+00:00";
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}${off}`;
}

/**
 * Append one story-mutation entry (the fields worklog-append.mjs wrote for it) and return its one-line summary. A layout
 * story may name its own log file, scope and time zone (log.file, log.scope, log.time_zone).
 */
function appendMutationLog(repo, { author, summary, details, tags, files, verifiedBy }, { file = MUTATION_LOG, scope = "story-mutation", tz } = {}) {
  const head = (() => { try { return execFileSync("git", ["-C", repo, "rev-parse", "--short", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return "uncommitted"; } })();
  const now = stampNow(tz);
  const entry = {
    id: `wl-${randomUUID()}`, timestamp: now, edited_at: now, event_type: "action", scope, summary, details,
    tags, status: "closed", author, git_head: head, run: { files, removed: "none", verified_by: verifiedBy },
  };
  fs.appendFileSync(path.join(repo, file), JSON.stringify(entry) + "\n");
  return `${entry.id} ${entry.timestamp} ${entry.event_type} ${entry.scope}: ${entry.summary}`;
}

/**
 * The authorization a value-losing change carries, checked: --owner-auth (the owner's words, recorded verbatim in the
 * worklog) or --market-test (a test in <story>/market-tests.json, or the market-test file a layout names, that the author
 * authorized and that lists the scene). Returns null when neither flag is given.
 */
export function authorization(dir, flags, slug, file = path.join(dir, "market-tests.json")) {
  const test = flags["market-test"], owner = flags["owner-auth"];
  if (test !== undefined && owner !== undefined) throw new Refusal("give --market-test or --owner-auth, not both: one decision authorizes one change", 2);
  if (owner !== undefined) {
    if (!owner.trim()) throw new Refusal("--owner-auth is empty. Fix: quote the owner's words that authorize this change");
    return { kind: "owner", text: owner.trim() };
  }
  if (test === undefined) return null;
  const shown = rel(process.cwd(), file);
  if (!fs.existsSync(file)) throw new Refusal(`--market-test ${test}: ${shown} does not exist, so the test cannot be checked. Fix: record the test there ({ "tests": [{ "id", "decision", "authorized_by", "authorizes": ["<slug>"] }] }), or use --owner-auth with the owner's words`);
  const ledger = readJson(file);
  const entry = (Array.isArray(ledger.tests) ? ledger.tests : []).find((t) => t && t.id === test);
  if (!entry) throw new Refusal(`--market-test ${test} is not in ${shown}${closest(test, (ledger.tests || []).map((t) => t?.id).filter(Boolean))}. Fix: name a recorded test; a deletion is only ever the output of one`);
  if (typeof entry.authorized_by !== "string" || !entry.authorized_by.trim()) throw new Refusal(`market test ${test} in ${shown} has no authorized_by: the author has not authorized taking its result. Fix: the author records their authorization there first`);
  if (!Array.isArray(entry.authorizes) || !entry.authorizes.includes(slug)) throw new Refusal(`market test ${test} does not list ${slug} under authorizes, so it does not authorize changing it. Fix: add ${slug} to that test's authorizes if its result covers this scene, or use --owner-auth`);
  return { kind: "market-test", id: test, decision: entry.decision, authorized_by: entry.authorized_by };
}

const describeAuth = (auth) => (auth.kind === "owner" ? "under the owner's authorization recorded in the worklog" : `under market test ${auth.id} (authorized by ${auth.authorized_by})`);

/** Load the story or refuse: a story that is already broken is fixed before it is changed. */
function load(dir, registry, afterWrite = false) {
  try { return loadStory(dir, { registry }); }
  catch (e) {
    const shown = rel(process.cwd(), path.resolve(dir));
    throw new Refusal([...(e.problems || [e.message]), afterWrite ? "the change would leave the story unable to load, so every file was put back" : `the story must load before it is changed. Fix: correct the problems above (node scripts/mutate.mjs verify ${shown} lists them)`]);
  }
}

function requireFlags(flags, names, command) {
  const missing = names.filter((n) => flags[n] === undefined || !String(flags[n]).trim());
  if (missing.length) throw new Refusal(`${command} needs ${missing.map((m) => `--${m}`).join(", ")}`, 2);
  if (flags.author !== undefined && !AUTHOR.test(flags.author)) throw new Refusal(`--author "${flags.author}" must be agent:<name> or human:<name>, so the worklog says who made the change`, 2);
  if (flags.slug !== undefined && !SLUG.test(flags.slug)) throw new Refusal(`--slug "${flags.slug}" is not a slug: lower-case letters, digits and hyphens only`, 2);
}

function readPayload(file, flag) {
  if (!fs.existsSync(file)) throw new Refusal(`--${flag} ${file} does not exist`, 2);
  let json;
  try { json = readJson(file); } catch (e) { throw new Refusal(`--${flag} ${file}: ${e.message}`, 2); }
  if (!isObject(json)) throw new Refusal(`--${flag} ${file} must hold one JSON object`, 2);
  return json;
}

/** The story's files as they are now: scenes.json, every edition, parked-art.json; the raw JSON with notes kept. */
function snapshotState(story) {
  const parkedFile = path.join(story.dir, "parked-art.json");
  return {
    scenes: clone(story.raw),
    editions: Object.fromEntries(Object.values(story.editions).map((e) => [e.id, readJson(e.file)])),
    parked: fs.existsSync(parkedFile) ? readJson(parkedFile) : { parked: [], removed: [] },
  };
}

/**
 * Pictures follow the reading orders: a picture a placed spread loads leaves parked; a picture that was loaded before
 * and no placed spread loads now is parked with `reason`. Returns the lines for the summary.
 */
function syncArt(before, after, reason) {
  const loaded = (state) => new Set(Object.values(state.editions).flatMap((e) => e.order).flatMap((slug) => state.scenes.scenes[slug]?.art || []));
  const was = loaded(before), now = loaded(after);
  const parked = after.parked.parked || (after.parked.parked = []);
  const notes = [];
  const kept = parked.filter((p) => !now.has(p.file));
  for (const p of parked) if (now.has(p.file)) notes.push(`unparked ${p.file}: a spread loads it now`);
  after.parked.parked = kept;
  for (const file of [...was].filter((f) => !now.has(f)).sort()) {
    if (kept.some((p) => p.file === file)) continue;
    kept.push({ file, reason });
    notes.push(`parked ${file}: no placed spread loads it now`);
  }
  return notes;
}

/** The files a state writes, as [absolute path, value]. */
function filesOf(story, state) {
  return [
    [story.file, state.scenes],
    ...Object.values(story.editions).map((e) => [e.file, state.editions[e.id]]),
    [path.join(story.dir, "parked-art.json"), state.parked],
  ];
}

/** Write the new state, rebuild, run the story gates, append the log entry; on any failure put every file back. */
function commit({ story, before, after, flags, command, slug, summary, auth, notes, registry, repo }) {
  const builtDir = path.join(story.dir, "built");
  const touched = [...filesOf(story, after), ...(fs.existsSync(builtDir) ? fs.readdirSync(builtDir).filter((f) => f.endsWith(".txt")).map((f) => [path.join(builtDir, f)]) : [])];
  const saved = new Map(touched.map(([file]) => [file, fs.existsSync(file) ? fs.readFileSync(file) : null]));
  const restore = () => {
    for (const [file, buf] of saved) { if (buf === null) fs.rmSync(file, { force: true }); else fs.writeFileSync(file, buf); }
    for (const f of fs.existsSync(builtDir) ? fs.readdirSync(builtDir) : []) { const p = path.join(builtDir, f); if (!saved.has(p) && f.endsWith(".txt")) fs.rmSync(p, { force: true }); }
  };
  const changed = [];
  try {
    for (const [file, value] of filesOf(story, after)) {
      const sample = saved.get(file)?.toString("utf8") || "";
      const next = JSON.stringify(value);
      if (sample && JSON.stringify(JSON.parse(sample)) === next) continue;
      writeJsonLike(file, value, sample);
      changed.push(rel(repo, file));
    }
    const rebuilt = load(story.dir, registry, true);
    const { written } = buildStory(rebuilt);
    for (const f of written) { const abs = path.resolve(f); if (saved.get(abs)?.toString("utf8") !== fs.readFileSync(abs, "utf8")) changed.push(rel(repo, abs)); }
    const passthrough = registry ? ["--registry", registry] : [];
    const check = spawnSync(process.execPath, [path.join(HERE, "story.mjs"), "check", story.dir, ...passthrough], { encoding: "utf8" });
    if (check.status !== 0) throw new Refusal([...`${check.stdout}${check.stderr}`.trim().split("\n").filter(Boolean), "the story gates failed after the change, so every file was put back"]);
    const diff = {
      "scenes.json": diffJson(before.scenes, after.scenes),
      ...Object.fromEntries(Object.keys(after.editions).map((id) => [`editions/${id}.json`, diffJson(before.editions[id], after.editions[id])])),
      "parked-art.json": diffJson(before.parked, after.parked),
    };
    for (const k of Object.keys(diff)) if (!diff[k].length) delete diff[k];
    const details = JSON.stringify({ gate: "mutate.mjs", command, story: rel(repo, story.dir), slug, author: flags.author, reason: flags.reason, authorization: auth || "none needed: the change only adds", art: notes, diff });
    let logLine;
    try {
      logLine = appendMutationLog(repo, {
        author: flags.author, summary, details, tags: ["mutate", command], files: changed.join(", ") || "none",
        verifiedBy: "node scripts/story.mjs check (built output, pictures, retirements) after the write",
      });
    } catch (e) { throw new Refusal([e.message, "the log entry could not be written, so every file was put back: no change goes unrecorded"]); }
    return { changed, logLine };
  } catch (e) {
    restore();
    throw e instanceof Refusal ? e : new Refusal([e.message, "every file was put back"]);
  }
}

/** Refuse a value-losing change unless it carries a checked authorization; return the authorization (or null). */
function guardLosses(lost, dir, flags, slug, file) {
  const auth = authorization(dir, flags, slug, file);
  if (lost.length && !auth) throw new Refusal([...lost.map((l) => `${slug}: ${l}`), `the change loses a value, and a story only grows unless a market test or the owner authorizes otherwise. Fix: make the change additive, or add --market-test <id> (a test in market-tests.json that lists ${slug}) or --owner-auth "<the owner's words>"`]);
  return auth;
}

/** add-scene: a new record, placed after --after (or last) in every edition; its pictures must exist and are unparked. */
export function addScene(story, flags, ctx) {
  requireFlags(flags, ["slug", "payload", "author", "reason"], "add-scene");
  const slug = flags.slug;
  if (story.scenes[slug]) throw new Refusal(`${slug} is already a scene. Fix: add-scene never overwrites; use update-scene to add to it, or pick a new slug`);
  const record = readPayload(flags.payload, "payload");
  const problems = [...typedNames(story.registry, record, `--payload ${path.basename(flags.payload)}`), ...castProblems(story.registry, record, story.story, `--payload ${path.basename(flags.payload)}`)];
  for (const name of record.art || []) if (typeof name === "string" && !fs.existsSync(path.join(story.artFolder, name))) problems.push(`--payload: art "${name}" is not in ${rel(process.cwd(), story.artFolder)}/. Fix: put the picture there first; a spread never loads a picture that is not there`);
  const before = snapshotState(story);
  const after = clone(before);
  after.scenes.scenes[slug] = record;
  for (const [id, ed] of Object.entries(after.editions)) {
    if (flags.after === undefined) { ed.order.push(slug); continue; }
    const i = ed.order.indexOf(flags.after);
    if (i === -1) problems.push(`--after ${flags.after} is not placed in edition ${id}${closest(flags.after, ed.order)}, so the new scene has no place there. Fix: name a scene every edition reads, or leave out --after to place it last`);
    else ed.order.splice(i + 1, 0, slug);
  }
  if (ctx.wardrobe || LATERALITY_FIELDS.some((f) => f in record)) problems.push(...lateralityProblems(after.scenes.scenes, [slug], ctx.wardrobe, "--payload"));
  if (problems.length) throw new Refusal(problems);
  const notes = syncArt(before, after, `unloaded on ${today()} by mutate.mjs add-scene ${slug}`);
  const at = Object.fromEntries(Object.entries(after.editions).map(([id, e]) => [id, e.order.indexOf(slug) + 1]));
  return { before, after, slug, auth: null, notes, summary: `mutate add-scene ${slug} in ${story.shown}: spread ${Object.entries(at).map(([id, n]) => `${n} of ${id}`).join(", ")}; ${flags.reason}` };
}

/** update-scene: a JSON merge patch on one record; a patch that loses a value needs an authorization. */
export function updateScene(story, flags, ctx) {
  requireFlags(flags, ["slug", "patch", "author", "reason"], "update-scene");
  const slug = flags.slug;
  if (!story.scenes[slug]) throw new Refusal(`${slug} is not a scene in ${story.shown}${closest(slug, Object.keys(story.scenes))}. Fix: add-scene makes a new one`);
  const patch = readPayload(flags.patch, "patch");
  const before = snapshotState(story);
  const after = clone(before);
  const old = before.scenes.scenes[slug];
  const next = mergePatch(old, patch);
  if (same(old, next)) throw new Refusal(`the patch changes nothing in ${slug}`);
  after.scenes.scenes[slug] = next;
  const lost = losses(old, next);
  const auth = guardLosses(lost, story.dir, flags, slug);
  const added = Object.fromEntries(diffJson(old, next).filter((d) => d.op !== "remove").map((d) => [d.path, d.after]));
  const problems = [...typedNames(story.registry, added, `--patch ${path.basename(flags.patch)}`), ...castProblems(story.registry, next, story.story, `${slug} after the patch`)];
  for (const name of next.art || []) if (typeof name === "string" && !(old.art || []).includes(name) && !fs.existsSync(path.join(story.artFolder, name))) problems.push(`--patch: art "${name}" is not in ${rel(process.cwd(), story.artFolder)}/. Fix: put the picture there first`);
  if (ctx.wardrobe || LATERALITY_FIELDS.some((f) => f in patch)) problems.push(...lateralityProblems(after.scenes.scenes, [slug], ctx.wardrobe, `${slug} after the patch`));
  if (problems.length) throw new Refusal(problems);
  const notes = syncArt(before, after, `replaced on ${today()} by mutate.mjs update-scene ${slug} ${auth ? describeAuth(auth) : ""}: ${flags.reason}`.replace(/ {2,}/g, " "));
  return { before, after, slug, auth, notes, lost, summary: `mutate update-scene ${slug} in ${story.shown}${lost.length ? ` (${lost.length} value(s) replaced, ${auth.kind === "owner" ? "owner-authorized" : `market test ${auth.id}`})` : ""}: ${flags.reason}` };
}

/** retire-scene: out of every reading order, into retired; the record stays, its pictures are parked. Always needs an authorization. */
export function retireScene(story, flags) {
  requireFlags(flags, ["slug", "author", "reason"], "retire-scene");
  const slug = flags.slug;
  if (!story.scenes[slug]) throw new Refusal(`${slug} is not a scene in ${story.shown}${closest(slug, Object.keys(story.scenes))}`);
  const placedIn = Object.values(story.editions).filter((e) => e.order.includes(slug)).map((e) => e.id);
  if (!placedIn.length) throw new Refusal(`${slug} is already retired in every edition; there is nothing to retire`);
  const auth = authorization(story.dir, flags, slug);
  if (!auth) throw new Refusal(`retire-scene takes ${slug} out of ${placedIn.join(" and ")}, and a story only grows unless a market test or the owner decides otherwise. Fix: add --market-test <id> (a test in market-tests.json that lists ${slug}) or --owner-auth "<the owner's words>"`);
  const problems = typedNames(story.registry, { reason: flags.reason }, "--reason (it is written into parked-art.json)");
  if (problems.length) throw new Refusal(problems);
  const before = snapshotState(story);
  const after = clone(before);
  for (const id of placedIn) {
    const ed = after.editions[id];
    ed.order = ed.order.filter((s) => s !== slug);
    ed.retired = [...(ed.retired || []), slug];
  }
  const notes = syncArt(before, after, `its spread was retired on ${today()} ${describeAuth(auth)}: ${flags.reason}; the record and the picture stay`);
  return { before, after, slug, auth, notes, summary: `mutate retire-scene ${slug} in ${story.shown} (${auth.kind === "owner" ? "owner-authorized" : `market test ${auth.id}`}; record and pictures kept): ${flags.reason}` };
}

/** set-prop: declare which wrist bears a prop and how the camera sees the character; the screen side is computed. */
export function setProp(story, flags, ctx) {
  requireFlags(flags, ["slug", "prop", "intrinsic-wrist", "camera-facing", "author"], "set-prop");
  const slug = flags.slug;
  if (!story.scenes[slug] || isSlot(slug)) throw new Refusal(`${slug} is not a written scene in ${story.shown}${closest(slug, Object.keys(story.scenes))}`);
  const idProblems = propIdProblems(story.registry, flags.prop, story.story, "--prop");
  if (idProblems.length) throw new Refusal(idProblems);
  const blocking = blockingFor(flags["intrinsic-wrist"], flags["camera-facing"], flags.toward);
  const before = snapshotState(story);
  const after = clone(before);
  const scene = after.scenes.scenes[slug];
  if (!(scene.props || []).includes(flags.prop)) scene.props = [...(scene.props || []), flags.prop];
  const previous = scene.prop_blocking?.[flags.prop];
  scene.prop_blocking = { ...(scene.prop_blocking || {}), [flags.prop]: blocking };
  const problems = lateralityProblems(after.scenes.scenes, [slug], ctx.wardrobe, story.shown);
  if (problems.length) throw new Refusal(problems);
  if (previous && same(previous, blocking)) throw new Refusal(`${slug} already blocks ${flags.prop} this way; nothing to change`);
  if (!flags.reason) flags.reason = `the ${blocking.intrinsic_wrist} wrist bears ${flags.prop}; camera ${blocking.camera_facing}${blocking.profile_toward ? ` toward ${blocking.profile_toward}` : ""}; on screen ${blocking.screen_side}`;
  const notes = [`${flags.prop}: ${blocking.intrinsic_wrist} wrist, ${blocking.camera_facing}${blocking.profile_toward ? ` toward ${blocking.profile_toward}` : ""} -> ${blocking.screen_side}${previous ? ` (was ${previous.intrinsic_wrist} wrist -> ${previous.screen_side}; the old value is in this entry's diff)` : ""}`];
  return { before, after, slug, auth: null, notes, summary: `mutate set-prop ${flags.prop} in ${slug} of ${story.shown}: ${blocking.intrinsic_wrist} wrist, ${blocking.screen_side}` };
}

/** verify: the story gates, the names in every record, and the laterality of every blocked prop. Writes nothing. */
export function verifyStory(dir, registry) {
  const story = load(dir, registry);
  const problems = [];
  for (const [slug, scene] of Object.entries(story.scenes)) {
    if (isSlot(slug)) continue;
    problems.push(...typedNames(story.registry, scene, `scenes.json: ${slug}`), ...castProblems(story.registry, scene, story.story, `scenes.json: ${slug}`));
  }
  problems.push(...lateralityProblems(story.scenes, Object.keys(story.scenes), readWardrobe(story.dir), "scenes.json"));
  const passthrough = registry ? ["--registry", registry] : [];
  const check = spawnSync(process.execPath, [path.join(HERE, "story.mjs"), "check", story.dir, ...passthrough], { encoding: "utf8" });
  if (check.status !== 0) problems.push(...`${check.stdout}${check.stderr}`.trim().split("\n").filter((l) => l && !/: pass\b/.test(l)));
  const blocked = Object.values(story.scenes).reduce((n, s) => n + Object.keys(s.prop_blocking || {}).length, 0);
  return { story, problems, summary: `${Object.keys(story.scenes).length} scenes, ${Object.keys(story.editions).length} editions, ${blocked} blocked prop(s): story gates, tokens and laterality` };
}

// ---- a story kept in a repo's own files: the layout port ----
//
// A story repo whose scenes are not a story folder names its files in a layout (JSON) and runs the same gate with
// --layout <file>. The layout holds only story data: where each file is and what its fields are called. Every rule is here.

/** The keys a layout file may hold; each is described in docs/3-reference/SINGLE-MUTATION-GATE-ARCHITECTURE.md. */
export const LAYOUT_KEYS = ["_about", "root", "story", "registry", "scenes", "editions", "parked", "wardrobe", "market_tests", "log", "fields", "cast", "art", "layouts", "slug_pattern", "picture_rules", "next"];

/**
 * Read a layout file into the form the gate uses. Paths in it are relative to its root: the layout's "root" (relative to
 * the layout file), or --root. Throws a usage Refusal (exit 2) naming the key when the layout is incomplete.
 */
export function loadLayout(file, rootFlag) {
  const abs = path.resolve(file);
  if (!fs.existsSync(abs)) throw new Refusal(`--layout ${file} does not exist. Fix: give the layout file of the story`, 2);
  let L;
  try { L = readJson(abs); } catch (e) { throw new Refusal(`--layout ${file}: ${e.message}`, 2); }
  const where = `--layout ${file}`;
  const unknown = Object.keys(L).filter((k) => !LAYOUT_KEYS.includes(k));
  if (unknown.length) throw new Refusal(`${where}: unknown key(s) ${unknown.join(", ")}. The keys are ${LAYOUT_KEYS.join(", ")}`, 2);
  const need = (cond, what) => { if (!cond) throw new Refusal(`${where}: ${what}`, 2); };
  need(typeof L.story === "string" && L.story, `"story" must name the story id its characters belong to`);
  need(typeof L.scenes?.file === "string", `"scenes" must be { "file": "<scene records file>", "key": "<the map of records in it>" }`);
  need(typeof L.editions === "string", `"editions" must name the folder of reading orders (one <id>.json each, with "order" and "retired")`);
  need(typeof L.parked?.file === "string" && typeof L.parked?.list === "string" && typeof L.parked?.key === "string", `"parked" must be { "file", "list", "key" }: the parked-art file, its list of entries, and the key each entry holds a path under`);
  need(typeof L.wardrobe === "string", `"wardrobe" must name the wardrobe file (props by item_id, each owned by one character)`);
  need(Array.isArray(L.art?.groups) && L.art.groups.length && typeof L.art.file === "string", `"art" must be { "file": "<pattern of a picture's file name>", "groups": [{ "name", "master", "copies", "under_key"? }] }`);
  need(L.art.groups.filter((g) => !g.under_key).length === 1, `"art.groups" must have exactly one group with no "under_key": the group a picture belongs to when no other group claims it`);
  for (const g of L.art.groups) need(typeof g.name === "string" && typeof g.master === "string" && g.master.includes("{name}") && (g.copies || []).every((c) => typeof c === "string"), `art group ${JSON.stringify(g.name)} needs "name" and a "master" path with {name} in it ("copies" may use {name} and {stem})`);
  need(L.layouts && typeof L.layouts === "object" && Object.keys(L.layouts).length, `"layouts" must list the page layouts a scene may use (each {} or { "list": "<field>", "count": <n> })`);
  const root = path.resolve(rootFlag ?? path.join(path.dirname(abs), L.root || "."));
  const at = (p) => path.join(root, p);
  return {
    file: abs, root, story: L.story,
    registry: at(L.registry || "character-registry.json"),
    scenes: { file: at(L.scenes.file), key: L.scenes.key || "scenes" },
    editions: at(L.editions),
    parked: { file: at(L.parked.file), list: L.parked.list, key: L.parked.key },
    wardrobe: at(L.wardrobe),
    marketTests: at(L.market_tests || path.join(path.dirname(L.scenes.file), "market-tests.json")),
    log: { file: L.log?.file || MUTATION_LOG, scope: L.log?.scope || "story-mutation", tz: L.log?.time_zone },
    fields: { picture: L.fields?.picture || "picture", layout: L.fields?.layout || "layout" },
    cast: { kinds: new Set(L.cast?.kinds || [...PERSON_KINDS]), tokenFields: L.cast?.token_fields || [] },
    art: { file: new RegExp(L.art.file, "i"), groups: L.art.groups.map((g) => ({ ...g, under: g.under_key ? new RegExp(g.under_key) : null, copies: g.copies || [] })) },
    layouts: L.layouts,
    slug: L.slug_pattern ? new RegExp(L.slug_pattern) : SLUG,
    pictureRules: (L.picture_rules || []).map((r) => ({ ...r, re: new RegExp(r.refuse, "i") })),
    next: L.next || "",
  };
}

/** A layout story as it is on disk: its files, the state (scene records, editions, parked art), registry, wardrobe, labels. */
export function loadLayoutStory(L) {
  const shownOf = (f) => rel(L.root, f);
  for (const [k, f] of [["scenes", L.scenes.file], ["editions", L.editions], ["parked", L.parked.file], ["wardrobe", L.wardrobe], ["registry", L.registry]]) {
    if (!fs.existsSync(f)) throw new Refusal(`${shownOf(f)} is missing (${k} in the layout); the gate cannot run. Fix: correct the path in ${rel(process.cwd(), L.file)}`, 2);
  }
  const editionFiles = Object.fromEntries(fs.readdirSync(L.editions).filter((f) => f.endsWith(".json")).sort().map((f) => [f.replace(/\.json$/, ""), path.join(L.editions, f)]));
  const state = {
    scenes: readJson(L.scenes.file),
    editions: Object.fromEntries(Object.entries(editionFiles).map(([id, f]) => [id, readJson(f)])),
    parked: readJson(L.parked.file),
  };
  if (!isObject(state.scenes[L.scenes.key])) throw new Refusal(`${shownOf(L.scenes.file)} has no "${L.scenes.key}" map of scene records (scenes.key in the layout)`, 2);
  const registry = loadRegistry(L.registry);
  const wardrobe = { file: L.wardrobe, json: readJson(L.wardrobe) };
  const labels = atomicLabels(registry.characters || {}, [wardrobe.json]).list;
  const names = { scenes: path.basename(L.scenes.file), editions: path.basename(L.editions), parked: path.basename(L.parked.file) };
  return { layout: L, root: L.root, editionFiles, state, registry, wardrobe, labels, names };
}

const recordsOf = (story, state = story.state) => state.scenes[story.layout.scenes.key];
const parkedListOf = (story, state) => (state.parked[story.layout.parked.list] ||= []);

/** Picture file names a scene record holds, by art group: a string that looks like a picture file, in the group whose under_key an enclosing key matches (else the default group). */
export function layoutArtOf(scene, art) {
  const out = new Map(art.groups.map((g) => [g.name, new Set()]));
  const fallback = art.groups.find((g) => !g.under).name;
  const walk = (v, group) => {
    if (typeof v === "string") { if (art.file.test(v)) out.get(group).add(v); }
    else if (Array.isArray(v)) v.forEach((x) => walk(x, group));
    else if (isObject(v)) for (const [k, x] of Object.entries(v)) walk(x, group !== fallback ? group : art.groups.find((g) => g.under && g.under.test(k))?.name || group);
  };
  walk(scene, fallback);
  return out;
}

/** The repo paths a scene's pictures stand for: each picture's master and its copies. */
export function layoutAssetPaths(byGroup, art) {
  const out = [];
  for (const g of art.groups) for (const name of byGroup.get(g.name) || []) {
    const fill = (t) => t.replaceAll("{name}", name).replaceAll("{stem}", name.replace(/\.[^.]+$/, ""));
    out.push(fill(g.master), ...g.copies.map(fill));
  }
  return out;
}

/** Every asset path the placed scenes (in any edition's order) load. */
function layoutLoaded(story, state) {
  const out = new Set();
  const records = recordsOf(story, state);
  for (const ed of Object.values(state.editions)) for (const slug of ed.order || []) if (records[slug]) for (const p of layoutAssetPaths(layoutArtOf(records[slug], story.layout.art), story.layout.art)) out.add(p);
  return out;
}

/** Art follows the reading orders: an asset a placed scene loads leaves the parked list; one no placed scene loads now, that was loaded before and is on disk, is parked with `reason`. */
function layoutSyncArt(story, before, after, reason) {
  const { key } = story.layout.parked;
  const was = layoutLoaded(story, before), now = layoutLoaded(story, after);
  const list = parkedListOf(story, after);
  const notes = [];
  const kept = list.filter((a) => !now.has(a[key]));
  for (const a of list) if (now.has(a[key])) notes.push(`unparked ${a[key]}: a placed scene loads it now`);
  for (const p of [...was].filter((f) => !now.has(f)).sort()) {
    if (kept.some((a) => a[key] === p) || !fs.existsSync(path.join(story.root, p))) continue;
    kept.push({ [key]: p, reason });
    notes.push(`parked ${p}: no placed scene loads it now`);
  }
  kept.sort((a, b) => (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0));
  after.parked[story.layout.parked.list] = kept;
  return notes;
}

/** Pictures a record names whose master is not on disk (copies are built from masters, so only masters must exist). */
function layoutMissingArt(story, scene, known = new Set()) {
  const out = [];
  const byGroup = layoutArtOf(scene, story.layout.art);
  for (const g of story.layout.art.groups) for (const name of byGroup.get(g.name)) {
    const master = g.master.replaceAll("{name}", name);
    if (!known.has(name) && !fs.existsSync(path.join(story.root, master))) out.push(`${g.name} "${name}" is not at ${master}. Fix: put the master there first; a spread never loads art that is not there`);
  }
  return out;
}

/** The structure every layout story keeps: slugs, layouts (and the list a layout needs), editions that place or retire every scene once. */
export function layoutStructure(story, state = story.state) {
  const out = [];
  const L = story.layout, n = story.names;
  const records = recordsOf(story, state);
  for (const [slug, s] of Object.entries(records)) {
    if (!L.slug.test(slug)) out.push(`${n.scenes}: "${slug}" is not a slug`);
    const name = s?.[L.fields.layout];
    const rule = L.layouts[name];
    if (!rule) out.push(`${n.scenes}: ${slug}: ${L.fields.layout} "${name}" is not one of ${Object.keys(L.layouts).join(", ")}`);
    else if (rule.list && !(Array.isArray(s[rule.list]) && s[rule.list].length === rule.count)) out.push(`${n.scenes}: ${slug}: ${name} needs "${rule.list}": ${rule.count} item(s)`);
  }
  for (const [id, ed] of Object.entries(state.editions)) {
    const seen = new Set();
    for (const slug of ed.order || []) {
      if (!records[slug]) out.push(`${n.editions}/${id}.json: unknown scene "${slug}"`);
      if (seen.has(slug)) out.push(`${n.editions}/${id}.json: scene "${slug}" listed twice`);
      seen.add(slug);
    }
    const retired = new Set(Array.isArray(ed.retired) ? ed.retired : []);
    for (const slug of retired) {
      if (!records[slug]) out.push(`${n.editions}/${id}.json: retired scene "${slug}" is not in the records`);
      if (seen.has(slug)) out.push(`${n.editions}/${id}.json: scene "${slug}" is both in the order and retired`);
    }
    const missing = Object.keys(records).filter((s) => !seen.has(s) && !retired.has(s));
    if (missing.length) out.push(`${n.editions}/${id}.json: scenes neither placed nor retired: ${missing.join(", ")}`);
  }
  return out;
}

/**
 * Who a layout scene names, against the registry: every token in characters, dialogue speakers and the layout's
 * token_fields is an entry of a cast kind in this story; a qualifier after the token is the story's own format
 * ("{{id}} (Text)"). A characters entry or speaker without a token must resolve to an entry by its registry label (a role
 * such as "Manager"); checkTokens refuses a written-out name before this runs.
 */
export function layoutCastProblems(registry, scene, L, where) {
  const entries = registry.characters || {};
  const { index } = buildIndex(registry);
  const out = [];
  const inStory = (e) => entryStory(e) === L.story || entryAlsoIn(e).includes(L.story);
  const tokens = (value, field) => {
    for (const id of [...value.matchAll(TOKEN)].map((m) => m[1])) {
      const e = entries[id];
      if (!e) out.push(`${where}: ${field} names {{${id}}}, which is not in the registry${closest(id, Object.keys(entries))}. Fix: add the entry first; an id is never guessed`);
      else if (!L.cast.kinds.has(entryKind(e))) out.push(`${where}: ${field} names {{${id}}}, a ${entryKind(e)}, not a person`);
      else if (!inStory(e)) out.push(`${where}: ${field} names {{${id}}}, which belongs to ${entryStory(e)}, not ${L.story}. Fix: add "${L.story}" to its also_in, or use a character of this story`);
    }
  };
  const cast = (value, field) => {
    if (typeof value !== "string") return;
    if (new RegExp(TOKEN.source).test(value)) { tokens(value, field); return; }
    const { ids, unresolved } = resolve(index, value);
    if (!ids.length || unresolved.length) out.push(`${where}: ${field} "${value}" is neither a token nor a registry label. Fix: write a token such as {{${Object.keys(entries)[0] || "id"}}}, or add the role to the registry first`);
  };
  (scene.characters || []).forEach((c, i) => cast(c, `characters[${i}]`));
  if (Array.isArray(scene.dialogue)) scene.dialogue.forEach((d, i) => cast(d?.speaker, `dialogue[${i}].speaker`));
  for (const field of L.cast.tokenFields) if (typeof scene[field] === "string") tokens(scene[field], field);
  return out;
}

/** The picture rules a layout declares: a scene whose field holds `value` may not have a picture line matching `refuse`. */
export function pictureRuleProblems(story, slug, scene) {
  const out = [];
  const picture = story.layout.fields.picture;
  for (const r of story.layout.pictureRules) {
    if (scene?.[r.field] === r.value && typeof scene[picture] === "string" && r.re.test(scene[picture])) out.push(`${story.names.scenes}: ${slug}: ${r.field}=${r.value} but ${picture} contains ${r.says}`);
  }
  return out;
}

const layoutLaterality = (story, scenes, slugs, where) => lateralityProblems(scenes, slugs, story.wardrobe, where, { picture: story.layout.fields.picture, slots: false, wardrobeCheck: false, owned: true });

/** add-scene for a layout story: a new record, placed after --after (or last) in every edition; its masters must exist. */
export function layoutAddScene(story, flags) {
  requireFlags(flags, ["slug", "payload", "author", "reason"], "add-scene");
  const slug = flags.slug;
  const before = story.state;
  if (recordsOf(story)[slug]) throw new Refusal(`${slug} is already a scene. Fix: add-scene never overwrites; use update-scene, or pick a new slug`);
  const record = readPayload(flags.payload, "payload");
  const where = `--payload ${path.basename(flags.payload)}`;
  const problems = [...checkTokens(story.labels, record, where), ...layoutCastProblems(story.registry, record, story.layout, where), ...layoutMissingArt(story, record).map((m) => `${where}: ${m}`)];
  const after = clone(before);
  recordsOf(story, after)[slug] = record;
  for (const [id, ed] of Object.entries(after.editions)) {
    if (flags.after === undefined) { ed.order.push(slug); continue; }
    const i = ed.order.indexOf(flags.after);
    if (i === -1) problems.push(`--after ${flags.after} is not placed in edition ${id}${closest(flags.after, ed.order)}. Fix: name a scene every edition reads, or leave out --after to place it last`);
    else ed.order.splice(i + 1, 0, slug);
  }
  problems.push(...layoutLaterality(story, recordsOf(story, after), [slug], where), ...layoutStructure(story, after));
  if (problems.length) throw new Refusal(problems);
  const notes = layoutSyncArt(story, before, after, `unloaded on ${today()} by mutate.mjs add-scene ${slug}`);
  const at = Object.entries(after.editions).map(([id, e]) => `${e.order.indexOf(slug) + 1} of ${id}`).join(", ");
  return { after, slug, auth: null, notes, summary: `mutate add-scene ${slug}: spread ${at}; ${flags.reason}` };
}

/** update-scene for a layout story: a JSON merge patch on one record; a patch that loses a value needs an authorization. */
export function layoutUpdateScene(story, flags) {
  requireFlags(flags, ["slug", "patch", "author", "reason"], "update-scene");
  const slug = flags.slug;
  const before = story.state;
  const old = recordsOf(story)[slug];
  if (!old) throw new Refusal(`${slug} is not a scene${closest(slug, Object.keys(recordsOf(story)))}. Fix: add-scene makes a new one`);
  const patch = readPayload(flags.patch, "patch");
  const next = mergePatch(old, patch);
  if (same(old, next)) throw new Refusal(`the patch changes nothing in ${slug}`);
  const lost = losses(old, next);
  const auth = guardLosses(lost, story.root, flags, slug, story.layout.marketTests);
  const after = clone(before);
  recordsOf(story, after)[slug] = next;
  const where = `--patch ${path.basename(flags.patch)}`;
  const added = Object.fromEntries(diffJson(old, next).filter((d) => d.op !== "remove").map((d) => [d.path, d.after]));
  const oldArt = new Set([...layoutArtOf(old, story.layout.art).values()].flatMap((s) => [...s]));
  const problems = [
    ...checkTokens(story.labels, added, where),
    ...layoutCastProblems(story.registry, next, story.layout, `${slug} after the patch`),
    ...layoutMissingArt(story, next, oldArt).map((m) => `${where}: ${m}`),
    ...layoutLaterality(story, recordsOf(story, after), [slug], `${slug} after the patch`),
    ...layoutStructure(story, after),
  ];
  if (problems.length) throw new Refusal(problems);
  const notes = layoutSyncArt(story, before, after, `replaced on ${today()} by mutate.mjs update-scene ${slug}${auth ? ` ${describeAuth(auth)}` : ""}: ${flags.reason}`);
  return { after, slug, auth, notes, lost, summary: `mutate update-scene ${slug}${lost.length ? ` (${lost.length} value(s) replaced, ${auth.kind === "owner" ? "owner-authorized" : `market test ${auth.id}`})` : ""}: ${flags.reason}` };
}

/** retire-scene for a layout story: out of every reading order, into retired; the record stays, its art is parked. Always needs an authorization. */
export function layoutRetireScene(story, flags) {
  requireFlags(flags, ["slug", "author", "reason"], "retire-scene");
  const slug = flags.slug;
  const before = story.state;
  if (!recordsOf(story)[slug]) throw new Refusal(`${slug} is not a scene${closest(slug, Object.keys(recordsOf(story)))}`);
  const placedIn = Object.entries(before.editions).filter(([, e]) => (e.order || []).includes(slug)).map(([id]) => id);
  if (!placedIn.length) throw new Refusal(`${slug} is already retired in every edition; there is nothing to retire`);
  const auth = authorization(story.root, flags, slug, story.layout.marketTests);
  if (!auth) throw new Refusal(`retire-scene takes ${slug} out of ${placedIn.join(" and ")}, and the story only grows unless a market test or the owner decides otherwise. Fix: add --market-test <id> (a test in ${path.basename(story.layout.marketTests)} that lists ${slug}) or --owner-auth "<the owner's words>"`);
  const problems = checkTokens(story.labels, { reason: flags.reason }, `--reason (it is written into ${story.names.parked})`);
  if (problems.length) throw new Refusal(problems);
  const after = clone(before);
  for (const id of placedIn) {
    const ed = after.editions[id];
    ed.order = ed.order.filter((s) => s !== slug);
    ed.retired = [...(ed.retired || []), slug];
  }
  const structural = layoutStructure(story, after);
  if (structural.length) throw new Refusal(structural);
  const notes = layoutSyncArt(story, before, after, `its spread was retired on ${today()} ${describeAuth(auth)}: ${flags.reason}; the record and the art stay`);
  return { after, slug, auth, notes, summary: `mutate retire-scene ${slug} (${auth.kind === "owner" ? "owner-authorized" : `market test ${auth.id}`}; record and art kept): ${flags.reason}` };
}

/** set-prop for a layout story: which wrist of --character bears a wardrobe prop, and how the camera sees them; the screen side is computed. */
export function layoutSetProp(story, flags) {
  requireFlags(flags, ["slug", "character", "prop", "intrinsic-wrist", "camera-facing", "author"], "set-prop");
  const slug = flags.slug;
  const before = story.state;
  if (!recordsOf(story)[slug]) throw new Refusal(`${slug} is not a scene${closest(slug, Object.keys(recordsOf(story)))}`);
  const entry = story.registry.characters?.[flags.character];
  if (!entry || !story.layout.cast.kinds.has(entryKind(entry))) throw new Refusal(`--character ${flags.character} is not a person in the registry${closest(flags.character, Object.keys(story.registry.characters || {}))}`);
  const idProblems = wardrobePropProblems(story.wardrobe, flags.prop, flags.character, "--prop");
  if (idProblems.length) throw new Refusal(idProblems);
  const blocking = { character: flags.character, ...blockingFor(flags["intrinsic-wrist"], flags["camera-facing"], flags.toward) };
  const after = clone(before);
  const scene = recordsOf(story, after)[slug];
  const previous = scene.prop_blocking?.[flags.prop];
  if (previous && same(previous, blocking)) throw new Refusal(`${slug} already blocks ${flags.prop} this way; nothing to change`);
  if (!(scene.props || []).includes(flags.prop)) scene.props = [...(scene.props || []), flags.prop];
  scene.prop_blocking = { ...(scene.prop_blocking || {}), [flags.prop]: blocking };
  const problems = layoutLaterality(story, recordsOf(story, after), [slug], slug);
  if (problems.length) throw new Refusal(problems);
  if (!flags.reason) flags.reason = `the ${blocking.intrinsic_wrist} wrist of ${flags.character} bears ${flags.prop}; camera ${blocking.camera_facing}${blocking.profile_toward ? ` toward ${blocking.profile_toward}` : ""}; on screen ${blocking.screen_side}`;
  const notes = [`${flags.prop}: ${blocking.intrinsic_wrist} wrist, ${blocking.camera_facing}${blocking.profile_toward ? ` toward ${blocking.profile_toward}` : ""} -> ${blocking.screen_side}${previous ? ` (was ${previous.intrinsic_wrist} wrist -> ${previous.screen_side}; the old value is in this entry's diff)` : ""}`];
  return { after, slug, auth: null, notes, summary: `mutate set-prop ${flags.prop} in ${slug}: ${flags.character}'s ${blocking.intrinsic_wrist} wrist, ${blocking.screen_side}` };
}

/** verify for a layout story: structure, names, cast, laterality, the wardrobe, parked art and the picture rules. Writes nothing. */
export function layoutVerify(story, { strict = false } = {}) {
  const { state } = story;
  const records = recordsOf(story);
  const problems = [...layoutStructure(story)];
  for (const [slug, scene] of Object.entries(records)) {
    problems.push(...checkTokens(story.labels, scene, `${story.names.scenes}: ${slug}`), ...layoutCastProblems(story.registry, scene, story.layout, `${story.names.scenes}: ${slug}`));
  }
  problems.push(...layoutLaterality(story, records, Object.keys(records), story.names.scenes));
  const { failures, gaps } = wardrobeProblems(story.wardrobe);
  problems.push(...failures);
  if (strict) problems.push(...gaps);
  const parked = new Set(parkedListOf(story, clone(state)).map((a) => a[story.layout.parked.key]));
  for (const p of layoutLoaded(story, state)) if (parked.has(p)) problems.push(`${story.names.parked}: ${p} is parked, but a placed scene loads it. Fix: take it off the parked list`);
  for (const [slug, scene] of Object.entries(records)) problems.push(...pictureRuleProblems(story, slug, scene));
  const blocked = Object.values(records).reduce((n, s) => n + Object.keys(s.prop_blocking || {}).length, 0);
  return { problems, gaps: strict ? [] : gaps, summary: `${Object.keys(records).length} scenes, ${Object.keys(state.editions).length} editions, ${blocked} blocked prop(s): structure, tokens, cast, laterality, parked art` };
}

/** Write a layout story's new state, re-check it from disk, log the entry; on any failure put every file back. */
function layoutCommit({ story, after, flags, command, slug, summary, auth, notes }) {
  const before = story.state;
  const L = story.layout;
  const targets = [[L.scenes.file, after.scenes], ...Object.entries(story.editionFiles).map(([id, f]) => [f, after.editions[id]]), [L.parked.file, after.parked]];
  const saved = new Map(targets.map(([file]) => [file, fs.readFileSync(file)]));
  const restore = () => { for (const [file, buf] of saved) fs.writeFileSync(file, buf); };
  const changed = [];
  try {
    for (const [file, value] of targets) {
      const sample = saved.get(file).toString("utf8");
      if (JSON.stringify(JSON.parse(sample)) === JSON.stringify(value)) continue;
      writeJsonLike(file, value, sample);
      changed.push(rel(story.root, file));
    }
    const reread = loadLayoutStory(L);
    const recheck = [...layoutStructure(reread), ...layoutLaterality(reread, recordsOf(reread), [slug], "on disk")];
    if (recheck.length) throw new Refusal([...recheck, "the change would leave the story invalid on disk, so every file was put back"]);
    const n = story.names;
    const diff = {
      [n.scenes]: diffJson(before.scenes, after.scenes),
      ...Object.fromEntries(Object.keys(after.editions).map((id) => [`${n.editions}/${id}.json`, diffJson(before.editions[id], after.editions[id])])),
      [n.parked]: diffJson(before.parked, after.parked),
    };
    for (const k of Object.keys(diff)) if (!diff[k].length) delete diff[k];
    const details = JSON.stringify({ gate: "mutate.mjs", command, layout: rel(story.root, L.file), slug, author: flags.author, reason: flags.reason, authorization: auth || "none needed: the change only adds", art: notes, files: changed, diff });
    let logLine;
    try {
      fs.mkdirSync(path.dirname(path.join(story.root, L.log.file)), { recursive: true });
      logLine = appendMutationLog(story.root, { author: flags.author, summary, details, tags: ["mutate", command], files: changed.join(", ") || "none", verifiedBy: "the layout's structure and laterality, re-read from disk after the write" }, L.log);
    } catch (e) { throw new Refusal([e.message, "the log entry could not be written, so every file was put back: no change goes unrecorded"]); }
    return { changed, logLine };
  } catch (e) {
    restore();
    throw e instanceof Refusal ? e : new Refusal([e.message, "every file was put back"]);
  }
}

/** Run one command on a layout story; returns the lines to print. */
function runLayout(command, flags) {
  const story = loadLayoutStory(loadLayout(flags.layout, flags.root));
  if (command === "verify") {
    const { problems, gaps, summary } = layoutVerify(story, { strict: Boolean(flags.strict) });
    if (problems.length) throw new Refusal([...problems, `mutate: verify: fail (${problems.length} problem(s))`]);
    return [...gaps.map((g) => `mutate: gap (the projection is computed from worn_on; --strict fails on it): ${g}`), `mutate: verify: pass (${summary})`];
  }
  const loading = layoutStructure(story);
  if (loading.length) throw new Refusal([...loading, `the story must be valid before it is changed. Fix: correct the problems above (node ${SELF()} verify --layout ${flags.layout} lists them)`]);
  const plan = { "add-scene": layoutAddScene, "update-scene": layoutUpdateScene, "retire-scene": layoutRetireScene, "set-prop": layoutSetProp }[command](story, flags);
  const { changed, logLine } = layoutCommit({ story, ...plan, flags, command });
  return [
    `mutate: ${command}: ${plan.summary}`,
    ...(plan.lost || []).map((l) => `mutate: replaced (authorized): ${l}`),
    ...plan.notes.map((n) => `mutate: ${n}`),
    `mutate: wrote ${changed.join(", ") || "nothing"}`,
    `mutate: logged ${logLine}`,
    ...(story.layout.next ? [`mutate: next: ${story.layout.next}`] : []),
  ];
}

/** Run one command; returns the lines to print. Throws a Refusal on any problem. */
export function run(argv) {
  const parsed = parseArgs(argv);
  if (parsed.flags.layout !== undefined) return runLayout(parsed.command, parsed.flags);
  const { command, dir, flags } = parsed;
  const registry = flags.registry;
  if (command === "verify") {
    const { problems, summary } = verifyStory(dir, registry);
    if (problems.length) throw new Refusal([...problems, `mutate: verify: fail (${problems.length} problem(s))`]);
    return [`mutate: verify: pass (${summary})`];
  }
  const repo = worklogRepo(dir, flags.worklog);
  const story = load(dir, registry);
  const ctx = { wardrobe: readWardrobe(story.dir) };
  const plan = { "add-scene": addScene, "update-scene": updateScene, "retire-scene": retireScene, "set-prop": setProp }[command](story, flags, ctx);
  const { changed, logLine } = commit({ story, ...plan, flags, command, registry, repo });
  return [
    `mutate: ${command}: ${plan.summary}`,
    ...(plan.lost || []).map((l) => `mutate: replaced (authorized): ${l}`),
    ...plan.notes.map((n) => `mutate: ${n}`),
    `mutate: wrote ${changed.join(", ") || "nothing"}`,
    `mutate: story gates pass; logged ${logLine}`,
  ];
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { for (const line of run(process.argv.slice(2))) console.log(line); }
  catch (e) {
    for (const line of e.problems || [e.stack || e.message]) console.error(line);
    if (e instanceof Refusal && e.exitCode === 1 && !/verify: fail/.test(e.problems.at(-1))) console.error("mutate: refused; nothing was changed");
    process.exit(e.exitCode || 1);
  }
}
