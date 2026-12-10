#!/usr/bin/env node
/**
 * face-scope.mjs: determines which cast members require face identity calibration.
 *
 * What this is: the face-scope gate that picks cast members for face checks.
 * Why it exists: only cast who appear in enough panels need face checks.
 * How to use it: import determineFaceScope or run node scripts/gates/face-scope.mjs.
 * Next step: pass the chosen cast to the face check tool.
 *
 * Plain explanation for an 8th grader:
 * In a comic or picture book, main characters appear in many panels. They need face checks
 * so their faces do not drift or change. Characters who only show up in one cameo, or props,
 * or background crowd members do not need face checks. This gate reads the panel count
 * and filters out anyone below the min_panels threshold.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { DEFAULT_REGISTRY_FILE, parseJson, pathExistsFailClosed } from "../../core/registry.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_THRESHOLDS_PATH = path.join(HERE, "thresholds.v1.json");
export const DEFAULT_REGISTRY_PATH = path.resolve(HERE, "..", "..", DEFAULT_REGISTRY_FILE);

/**
 * Strips formatting tokens to return a clean character id.
 * Handles tokens like {{alex-rivera:formal}} or {{jordan-lee}} or plain "alex-rivera".
 */
export function normalizeCharacterId(rawId) {
  if (typeof rawId !== "string") return String(rawId ?? "").trim();
  const trimmed = rawId.trim();
  const tokenMatch = trimmed.match(/^\{\{\s*([a-zA-Z0-9_-]+)(?::[a-zA-Z0-9_-]+)?\s*\}\}$/);
  if (tokenMatch) return tokenMatch[1];
  return trimmed;
}

/**
 * Loads and parses a thresholds JSON file from disk.
 */
export function loadThresholds(thresholdsPath = DEFAULT_THRESHOLDS_PATH) {
  if (!thresholdsPath || !pathExistsFailClosed(thresholdsPath)) {
    throw new Error(`face-scope: missing thresholds file at ${thresholdsPath}. Why: thresholds are kept in data, never in code. Fix: check the file path.`);
  }
  try {
    return parseJson(fs.readFileSync(thresholdsPath, "utf8"), thresholdsPath);
  } catch (err) {
    throw new Error(`face-scope: cannot parse thresholds file at ${thresholdsPath}: ${err.message}. Why: JSON must be valid. Fix: correct the syntax error.`);
  }
}

/**
 * Resolves and validates the identity_scope configuration block.
 * Fails loudly with a plain-language error if min_panels is missing or invalid.
 */
export function resolveScopeConfig(configOrThresholds) {
  if (!configOrThresholds || typeof configOrThresholds !== "object") {
    throw new Error("face-scope: missing configuration object. Why: scope rules must come from data. Fix: provide an identity_scope config object or thresholds file.");
  }

  const scope = configOrThresholds.identity_scope ?? configOrThresholds;
  const minPanels = scope.min_panels;

  if (typeof minPanels !== "number" || !Number.isInteger(minPanels) || minPanels < 1) {
    throw new Error("face-scope: missing or invalid min_panels config. Why: min_panels must be a positive integer in config. Fix: set identity_scope.min_panels in thresholds config.");
  }

  return {
    min_panels: minPanels,
    eligible_kinds: Array.isArray(scope.eligible_kinds) ? scope.eligible_kinds : null,
    excluded_kinds: Array.isArray(scope.excluded_kinds) ? scope.excluded_kinds : null,
    excluded_roles: Array.isArray(scope.excluded_roles) ? scope.excluded_roles : null,
    stand_in_flags: Array.isArray(scope.stand_in_flags) ? scope.stand_in_flags : null,
    why: scope.why ?? scope._about?.why ?? ""
  };
}

/**
 * Checks whether a character record is eligible for face identity scope based entirely on config.
 * Generic stand-ins, props, and crowd members are filtered out via config lists and flags.
 */
export function isEligibleCharacter(character, scopeConfig) {
  if (!character || typeof character !== "object") {
    return { eligible: false, reason: "character record is not an object" };
  }

  // 1. Check generic stand-in boolean flags from config
  if (Array.isArray(scopeConfig?.stand_in_flags)) {
    for (const flag of scopeConfig.stand_in_flags) {
      if (Boolean(character[flag]) === true) {
        return { eligible: false, reason: `character has stand-in flag "${flag}" set to true` };
      }
    }
  }

  // 2. Check excluded kinds from config
  if (Array.isArray(scopeConfig?.excluded_kinds) && character.kind !== undefined && character.kind !== null) {
    const charKind = String(character.kind).trim().toLowerCase();
    const isExcluded = scopeConfig.excluded_kinds.some(
      (k) => String(k).trim().toLowerCase() === charKind
    );
    if (isExcluded) {
      return { eligible: false, reason: `kind "${character.kind}" matches excluded kinds` };
    }
  }

  // 3. Check eligible kinds from config
  if (Array.isArray(scopeConfig?.eligible_kinds)) {
    const charKind = character.kind !== undefined && character.kind !== null
      ? String(character.kind).trim().toLowerCase()
      : "";
    const isEligible = scopeConfig.eligible_kinds.some(
      (k) => String(k).trim().toLowerCase() === charKind
    );
    if (!isEligible) {
      return { eligible: false, reason: `kind "${character.kind ?? "(none)"}" is not in eligible kinds` };
    }
  }

  // 4. Check excluded roles from config
  if (Array.isArray(scopeConfig?.excluded_roles) && character.role !== undefined && character.role !== null) {
    const charRole = String(character.role).trim().toLowerCase();
    const roleTokens = charRole.split(/[\s,.;:_-]+/);
    const isExcludedRole = scopeConfig.excluded_roles.some((r) => {
      const target = String(r).trim().toLowerCase();
      return charRole === target || roleTokens.includes(target);
    });
    if (isExcludedRole) {
      return { eligible: false, reason: `role "${character.role}" matches excluded role filter` };
    }
  }

  return { eligible: true, reason: "character is an eligible person" };
}

/**
 * Counts appearances per character from a variety of input formats:
 * - A numeric map: { "alex-rivera": 4, "jordan-lee": 1 }
 * - An array of panel/scene objects: [ { characters: ["alex-rivera"] }, ... ]
 * - A scenes structure: { scenes: { "s1": { characters: [...] } } }
 * - An array of panel occurrences per character: { "alex-rivera": ["p1", "p2"] }
 */
export function countAppearances(appearances) {
  const counts = new Map();

  const add = (id) => {
    const clean = normalizeCharacterId(id);
    if (!clean) return;
    counts.set(clean, (counts.get(clean) || 0) + 1);
  };

  if (!appearances) return counts;

  if (appearances instanceof Map) {
    for (const [k, v] of appearances) {
      const clean = normalizeCharacterId(k);
      const num = typeof v === "number" ? v : (Array.isArray(v) ? v.length : 1);
      counts.set(clean, (counts.get(clean) || 0) + num);
    }
    return counts;
  }

  if (Array.isArray(appearances)) {
    for (const item of appearances) {
      if (typeof item === "string") {
        add(item);
      } else if (item && typeof item === "object") {
        const castList = item.characters || item.scene_cast || item.cast || [];
        if (Array.isArray(castList)) {
          const seen = new Set();
          for (const c of castList) {
            const clean = normalizeCharacterId(c);
            if (clean && !seen.has(clean)) {
              seen.add(clean);
              add(clean);
            }
          }
        } else if (item.character || item.character_id || item.id) {
          add(item.character || item.character_id || item.id);
        }
      }
    }
    return counts;
  }

  if (typeof appearances === "object") {
    const scenesObj = appearances.scenes && typeof appearances.scenes === "object" ? appearances.scenes : null;
    if (scenesObj) {
      for (const scene of Object.values(scenesObj)) {
        if (!scene || typeof scene !== "object") continue;
        const castList = scene.characters || scene.scene_cast || scene.cast || [];
        if (Array.isArray(castList)) {
          const seen = new Set();
          for (const c of castList) {
            const clean = normalizeCharacterId(c);
            if (clean && !seen.has(clean)) {
              seen.add(clean);
              add(clean);
            }
          }
        }
      }
      return counts;
    }

    for (const [k, v] of Object.entries(appearances)) {
      const clean = normalizeCharacterId(k);
      if (typeof v === "number") {
        counts.set(clean, v);
      } else if (Array.isArray(v)) {
        counts.set(clean, v.length);
      }
    }
    return counts;
  }

  return counts;
}

/**
 * Determines which characters are in scope for face identity checks.
 *
 * Given:
 * (a) registry: character registry object or cast list
 * (b) appearances: appearance counts or panel records per character
 * (c) config / thresholdsPath: identity scope configuration defining min_panels and filtering rules
 *
 * Returns:
 * {
 *   in_scope: string[],
 *   in_scope_details: Array<{ id, name, panels, eligible }>,
 *   out_of_scope: Array<{ id, name, panels, eligible, reason }>,
 *   min_panels: number,
 *   counts: Record<string, number>,
 *   thresholds: ScopeConfig
 * }
 */
export function determineFaceScope({ registry, appearances, config, thresholdsPath }) {
  let resolvedConfig = config;
  if (!resolvedConfig) {
    const tPath = thresholdsPath || DEFAULT_THRESHOLDS_PATH;
    resolvedConfig = loadThresholds(tPath);
  }
  const scopeConfig = resolveScopeConfig(resolvedConfig);

  const charMap = new Map();
  if (registry) {
    if (registry.characters && typeof registry.characters === "object") {
      for (const [id, charObj] of Object.entries(registry.characters)) {
        charMap.set(normalizeCharacterId(id), charObj);
      }
    } else if (Array.isArray(registry)) {
      for (const item of registry) {
        if (item && typeof item === "object") {
          const id = normalizeCharacterId(item.id || item.character_id);
          if (id) charMap.set(id, item);
        }
      }
    } else if (registry instanceof Map) {
      for (const [id, charObj] of registry.entries()) {
        charMap.set(normalizeCharacterId(id), charObj);
      }
    } else if (typeof registry === "object") {
      for (const [id, charObj] of Object.entries(registry)) {
        charMap.set(normalizeCharacterId(id), charObj);
      }
    }
  }

  const countMap = countAppearances(appearances);

  // Ensure all characters in registry have an appearance record (defaults to 0)
  for (const id of charMap.keys()) {
    if (!countMap.has(id)) {
      countMap.set(id, 0);
    }
  }

  const in_scope = [];
  const in_scope_details = [];
  const out_of_scope = [];

  for (const [id, charObj] of charMap) {
    const panels = countMap.get(id) ?? 0;
    const name = charObj?.name || id;
    const eligibility = isEligibleCharacter(charObj, scopeConfig);

    if (!eligibility.eligible) {
      out_of_scope.push({
        id,
        name,
        panels,
        eligible: false,
        reason: eligibility.reason
      });
      continue;
    }

    if (panels >= scopeConfig.min_panels) {
      in_scope.push(id);
      in_scope_details.push({
        id,
        name,
        panels,
        eligible: true
      });
    } else {
      out_of_scope.push({
        id,
        name,
        panels,
        eligible: true,
        reason: `panel count ${panels} is below min_panels threshold (${panels} < ${scopeConfig.min_panels})`
      });
    }
  }

  in_scope.sort();
  in_scope_details.sort((a, b) => a.id.localeCompare(b.id));
  out_of_scope.sort((a, b) => a.id.localeCompare(b.id));

  return {
    in_scope,
    in_scope_details,
    out_of_scope,
    min_panels: scopeConfig.min_panels,
    counts: Object.fromEntries(countMap),
    thresholds: scopeConfig
  };
}

/** CLI entry point */
function main() {
  const argv = process.argv.slice(2);
  const options = {
    registry: null,
    appearances: null,
    config: null,
    minPanels: null,
    json: false
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--registry" && argv[i + 1]) options.registry = argv[++i];
    else if (arg === "--appearances" && argv[i + 1]) options.appearances = argv[++i];
    else if (arg === "--scenes" && argv[i + 1]) options.appearances = argv[++i];
    else if (arg === "--config" && argv[i + 1]) options.config = argv[++i];
    else if (arg === "--thresholds" && argv[i + 1]) options.config = argv[++i];
    else if (arg === "--min-panels" && argv[i + 1]) options.minPanels = parseInt(argv[++i], 10);
    else if (arg === "--json") options.json = true;
    else if (arg === "--help" || arg === "-h") {
      process.stdout.write("Usage: node scripts/gates/face-scope.mjs [--registry <file>] [--appearances <file>] [--config <file>] [--min-panels <n>] [--json]\n");
      process.exit(0);
    }
  }

  let registryData = null;
  const regPath = options.registry || (pathExistsFailClosed(DEFAULT_REGISTRY_PATH) ? DEFAULT_REGISTRY_PATH : null);
  if (regPath && pathExistsFailClosed(regPath)) {
    registryData = parseJson(fs.readFileSync(regPath, "utf8"), regPath);
  }

  let appearancesData = null;
  if (options.appearances && pathExistsFailClosed(options.appearances)) {
    appearancesData = parseJson(fs.readFileSync(options.appearances, "utf8"), options.appearances);
  }

  let thresholdsData = null;
  const cfgPath = options.config || (pathExistsFailClosed(DEFAULT_THRESHOLDS_PATH) ? DEFAULT_THRESHOLDS_PATH : null);
  if (cfgPath && pathExistsFailClosed(cfgPath)) {
    thresholdsData = parseJson(fs.readFileSync(cfgPath, "utf8"), cfgPath);
  }

  if (options.minPanels !== null) {
    thresholdsData = thresholdsData || {};
    thresholdsData.identity_scope = thresholdsData.identity_scope || {};
    thresholdsData.identity_scope.min_panels = options.minPanels;
  }

  try {
    const result = determineFaceScope({
      registry: registryData,
      appearances: appearancesData,
      config: thresholdsData
    });

    if (options.json) {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    } else {
      process.stdout.write(`face-scope: pass (${result.in_scope.length} character(s) in face-identity scope, min_panels: ${result.min_panels})\n`);
      for (const c of result.in_scope_details) {
        process.stdout.write(`  in-scope:  ${c.id} (${c.panels} panels)\n`);
      }
      for (const c of result.out_of_scope) {
        process.stdout.write(`  out-scope: ${c.id} (${c.panels} panels: ${c.reason})\n`);
      }
    }
    process.exit(0);
  } catch (err) {
    process.stderr.write(`face-scope: error: ${err.message}\n`);
    process.exit(1);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main();
}
