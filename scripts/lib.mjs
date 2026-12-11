/**
 * lib.mjs: thin re-export file for old scripts.
 *
 * What this is: a thin lib shim that points to core/.
 * Why it exists: old scripts still load lib.mjs, while core/ holds the code.
 * How to use it: load helpers from here, or load them straight from core/.
 * Next step: run npm test when core/ changes.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
// Three layouts, in order: a pinned copy (core/ sits beside this file), this repo (core/ one level up),
// and the old flattened name. The first one that exists wins, so the same shim works in a story repo.
const CANDIDATES = [
  path.resolve(HERE, "core", "registry.mjs"),
  path.resolve(HERE, "..", "core", "registry.mjs"),
  path.resolve(HERE, "core-registry.mjs"),
];
const TARGET = CANDIDATES.find((file) => fs.existsSync(file));
if (!TARGET) {
  const error = new Error(
    `lib.mjs cannot find core/registry.mjs. Tried: ${CANDIDATES.join(", ")}. Fix: pin core/registry.mjs in the sync manifest (target scripts/<folder>/core/registry.mjs), then run --pull.`,
  );
  error.exitCode = 1;
  throw error;
}
const core = await import(pathToFileURL(TARGET).href);

export const {
  DEFAULT_REGISTRY_FILE,
  SCHEMA_PATH,
  SCHEMA_V2_PATH,
  SPINE_CONFIG_PATH,
  DEFAULT_FIELDS,
  DEFAULT_SPLIT,
  DEFAULT_HEADING,
  pathExistsFailClosed,
  uuidV5,
  keyedId,
  classifyFailure,
  readJson,
  parseJson,
  registryPath,
  loadRegistry,
  loadRegistryAt,
  resolveSchema,
  validate,
  cleanLabel,
  buildIndex,
  resolve,
  surfacesOf,
  walk,
  scenesIn,
  storyTextProblems,
  globToRegExp,
  textFiles,
  editDistance,
  closestIds,
  withEnding,
  nearbyFiles,
  checkTokenSourceFile,
  avoidWords,
  CARDS_SCHEMA_PATH,
  SHOT_SHEET_SCHEMA_PATH,
  CARD_REQUIRED,
  SCENE_REQUIRED,
  WARDROBE_LAYERS,
  WARDROBE_SCHEMA_PATH,
  readWardrobe,
  outfitOf,
  CHANGE_KEYS,
  withoutNotes,
  castId,
  continuityStories,
  stateFromCard,
  surfaceCarriesContinuity,
  sceneCarriesContinuity,
  renderPhrases,
  referenceOnlyWorks,
  timecodeFrames,
  wordCount,
  copyReader,
  WHOLE_FIGURE_SIZES,
  carryContinuity,
  MODEL_SHEET_CONFIG_PATH,
  MODEL_SHEET_FACT_FIELDS,
  modelSheetStatus,
  checkModelSheet,
  checkSpineLogDerivedBoundary,
  checkPathSafetyAndPrivateRecords,
  checkRegistry,
  suggest,
  writeJsonLike,
} = core;
