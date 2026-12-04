#!/usr/bin/env node
/**
 * resolve-scene-context.mjs: builds one scene context for dialogue, art, voice, or playback.
 *
 * What this is: a builder that joins scene, time, look, voice, and state into one file.
 * Why it exists: dialogue, art, voice, and playback must read the exact same scene facts.
 * How to use it: call resolveSceneContext({ story_id, scene_slug, medium, data }).
 * Next step: check the built context with scripts/gates/check-scene-context.mjs.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ageOn, filterSpineForContext } from "./character-spine.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const VALID_MEDIUMS = new Set(["dialogue", "art", "voice", "playback"]);

function extractYear(anchor) {
  if (typeof anchor !== "string") return null;
  const m = anchor.match(/\b(19\d{2}|20\d{2})\b/);
  return m ? Number(m[1]) : null;
}

function resolveAge(entry, storyTimeAnchor, year, characterId, unresolved) {
  if (!entry || year === null) {
    unresolved.push({
      code: "AGE_UNCERTAIN",
      character_id: characterId,
      message: `Cannot resolve age for "${characterId}": story year is missing.`,
    });
    return { age: null, age_status: "AGE_UNCERTAIN" };
  }
  const spineBorn = entry.spine?.identity?.born;
  if (typeof spineBorn === "string" && /^\d{4}/.test(spineBorn)) {
    const asOf = /^\d{4}-\d{2}(-\d{2})?$/.test(String(storyTimeAnchor || ""))
      ? String(storyTimeAnchor).slice(0, 10)
      : `${year}-12-31`;
    const age = ageOn(spineBorn, asOf);
    const era = entry.spine?.identity?.era;
    if (era && (year < era.from || year > era.to)) {
      unresolved.push({
        code: "ERA_MISMATCH",
        character_id: characterId,
        message: `Scene year ${year} is outside "${characterId}" spine era (${era.from}-${era.to}).`,
      });
    }
    return { age, age_status: "confirmed" };
  }
  // Deprecated v1 fallbacks
  if (entry.ages && Object.prototype.hasOwnProperty.call(entry.ages, String(year))) {
    return { age: entry.ages[String(year)], age_status: "confirmed" };
  }
  if (Number.isInteger(entry.born)) {
    return { age: year - entry.born, age_status: "confirmed" };
  }
  unresolved.push({
    code: "AGE_UNCERTAIN",
    character_id: characterId,
    message: `Cannot resolve age for "${characterId}" in ${year}: spine.identity.born, born, and ages[${year}] are missing.`,
  });
  return { age: null, age_status: "AGE_UNCERTAIN" };
}

function filterModelSheet(sheet, age) {
  if (!sheet || typeof sheet !== "object") return {};
  const out = {
    face: sheet.face || [],
    skin: sheet.skin || [],
    hair: sheet.hair || [],
    body: sheet.body || [],
    signature_items: sheet.signature_items || [],
    never: sheet.never || [],
  };
  if (Array.isArray(sheet.by_age)) {
    out.by_age = sheet.by_age.filter((item) => {
      if (age === null) return false;
      const fromOk = !Number.isInteger(item.from_age) || age >= item.from_age;
      const toOk = !Number.isInteger(item.to_age) || age <= item.to_age;
      return fromOk && toOk;
    });
  }
  return out;
}

function filterVoiceCard(voiceCard, age, medium) {
  if (!voiceCard || typeof voiceCard !== "object") return {};
  const variants = Array.isArray(voiceCard.variants) ? voiceCard.variants : [];
  const matching = variants.filter((v) => {
    const medOk = !v.medium || v.medium === medium;
    const ageOk = age === null || ((!Number.isInteger(v.from_age) || age >= v.from_age) && (!Number.isInteger(v.to_age) || age <= v.to_age));
    return medOk && ageOk;
  });
  return { ...voiceCard, variants: matching };
}

function extractCastIds(scene) {
  const ids = new Set();
  for (const raw of scene?.characters || []) {
    for (const m of String(raw).matchAll(/\{\{([a-z0-9-]+)(?::[a-z]+)?\}\}/g)) {
      ids.add(m[1]);
    }
    if (typeof raw === "string" && /^[a-z0-9-]+$/.test(raw)) ids.add(raw);
  }
  return [...ids].sort();
}

/**
 * Deterministically resolve unified scene context for one scene and medium.
 */
export function resolveSceneContext({ story_id, scene_slug, medium, edition_id = null, data = {} } = {}) {
  if (!story_id) throw new Error("resolveSceneContext: story_id is required.");
  if (!scene_slug) throw new Error("resolveSceneContext: scene_slug is required.");
  if (!VALID_MEDIUMS.has(medium)) {
    throw new Error(`resolveSceneContext: medium must be one of dialogue, art, voice, playback (got "${medium}").`);
  }

  const scenes = data.scenes || {};
  const scene = scenes[scene_slug] || {};
  const editionOrder = Array.isArray(data.edition?.order) ? data.edition.order : [];
  const editionIdx = editionOrder.indexOf(scene_slug);
  const edition_index = editionIdx >= 0 ? editionIdx + 1 : null;

  const chronEntries = Array.isArray(data.chronology?.entries) ? data.chronology.entries : [];
  const chronIdx = chronEntries.findIndex((e) => e.id === scene_slug || e.scene_ref === scene_slug);
  const chronEntry = chronIdx >= 0 ? chronEntries[chronIdx] : {};
  const prevChron = chronIdx > 0 ? chronEntries[chronIdx - 1]?.id || null : null;
  const nextChron = chronIdx >= 0 && chronIdx + 1 < chronEntries.length ? chronEntries[chronIdx + 1]?.id || null : null;

  const storyTimeAnchor = chronEntry.storyTimeAnchor ?? scene.time ?? null;
  const year = extractYear(storyTimeAnchor);
  const chronology = {
    storyTimeAnchor,
    relativeTime: chronEntry.relativeTime ?? null,
    chronologyPosition: chronEntry.chronologyPosition ?? null,
    before: chronEntry.before || (nextChron ? [nextChron] : []),
    after: chronEntry.after || (prevChron ? [prevChron] : []),
    flashback: Boolean(chronEntry.flashback || (data.chronology?.flashbacks || []).includes(scene_slug)),
    flashforward: Boolean(chronEntry.flashforward),
    counterfactual: Boolean(chronEntry.counterfactual),
  };

  const unresolved = [];
  const registryChars = data.registry?.characters || data.registry || {};
  const ledgerRecords = Array.isArray(data.ledger?.records) ? data.ledger.records : [];
  const cardsByChar = data.continuityCards?.cards || {};
  const storyDay = scene.story_day || null;

  const castIds = extractCastIds(scene);
  const characters = castIds.map((cid) => {
    const regEntry = registryChars[cid];
    const { age, age_status } = resolveAge(regEntry, storyTimeAnchor, year, cid, unresolved);
    const ledgerRec = ledgerRecords.find((r) => r.character_id === cid && r.scene_id === scene_slug);
    if (!ledgerRec && ledgerRecords.length > 0) {
      unresolved.push({
        code: "LEDGER_MISSING",
        character_id: cid,
        message: `No character-state-ledger record for (${cid}, ${scene_slug}).`,
      });
    }
    const visual_state = (storyDay && cardsByChar[cid]?.[storyDay]) || {};
    const spine = regEntry?.spine ? filterSpineForContext(regEntry.spine, { age, sceneState: scene }) : undefined;
    const model_sheet = regEntry?.model_sheet
      ? filterModelSheet(regEntry.model_sheet, age)
      : (spine ? {
          face: spine.body?.face || [],
          skin: spine.body?.skin || [],
          hair: spine.body?.hair || [],
          body: spine.body?.build || [],
          never: spine.never || [],
          by_age: spine.by_age || [],
        } : {});
    return {
      character_id: cid,
      age,
      age_status,
      ...(spine ? { spine } : {}),
      model_sheet,
      voice_card: filterVoiceCard(regEntry?.voice_card, age, medium),
      visual_state,
      entry_state: ledgerRec?.entry_state || {},
      exit_state: ledgerRec?.exit_state || {},
      _provenance: ledgerRec?.provenance || "unknown",
    };
  });

  const provs = characters.map((c) => c._provenance).filter((p) => p !== "unknown");
  const provenance = provs.length ? provs[0] : ledgerRecords.length ? "unknown" : "derived";
  const cleanChars = characters.map(({ _provenance, ...rest }) => rest);

  let projection = {};
  if (medium === "dialogue") {
    projection = {
      speakers: cleanChars.map((c) => ({
        character_id: c.character_id,
        age: c.age,
        voice_card: c.voice_card,
        entry_state: c.entry_state,
        exit_state: c.exit_state,
      })),
    };
  } else if (medium === "art") {
    projection = {
      cast_looks: cleanChars.map((c) => ({
        character_id: c.character_id,
        age: c.age,
        ...(c.spine ? { spine: c.spine } : {}),
        model_sheet: c.model_sheet,
        visual_state: c.visual_state,
      })),
    };
  } else if (medium === "voice") {
    projection = {
      voices: cleanChars.map((c) => ({
        character_id: c.character_id,
        age: c.age,
        voice_card: c.voice_card,
        emotional: c.entry_state?.emotional || {},
        regulation: c.entry_state?.regulation || {},
      })),
    };
  } else if (medium === "playback") {
    projection = {
      edition_index,
      chronologyPosition: chronology.chronologyPosition,
      flashback: chronology.flashback,
      counterfactual: chronology.counterfactual,
    };
  }

  return {
    schema_version: "scene-context.v1",
    _about: {
      what: `Resolved scene context for ${scene_slug} (${medium}).`,
      why: "Keeps dialogue, art, voice, and playback aligned on one source.",
      how: "Built deterministically by resolve-scene-context.mjs.",
      next: "Validate with check-scene-context.mjs.",
    },
    story_id,
    scene_slug,
    medium,
    edition_id,
    edition_index,
    scene: {
      title: scene.title || scene_slug,
      actKey: scene.actKey || null,
      story_day: storyDay,
      time: scene.time || null,
    },
    chronology,
    characters: cleanChars,
    provenance,
    unresolved,
    projection,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    process.stdout.write(
      "Usage: node scripts/resolve-scene-context.mjs --story <id> --scene <slug> --medium <dialogue|art|voice|playback> --bundle <bundle.json>\n"
    );
    process.exit(0);
  }
  const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const story_id = opt("--story");
  const scene_slug = opt("--scene");
  const medium = opt("--medium");
  const bundlePath = opt("--bundle");
  if (!story_id || !scene_slug || !medium || !bundlePath) {
    process.stderr.write("resolve-scene-context: missing --story, --scene, --medium, or --bundle. Run with --help.\n");
    process.exit(2);
  }
  const data = JSON.parse(fs.readFileSync(path.resolve(bundlePath), "utf8"));
  const ctx = resolveSceneContext({ story_id, scene_slug, medium, edition_id: opt("--edition"), data });
  process.stdout.write(JSON.stringify(ctx, null, 2) + "\n");
}
