#!/usr/bin/env node
/**
 * judge-rubric.mjs: vendor-neutral judge rubric evaluator and question builder.
 *
 * What this is: a judge tool that builds single questions and grades their answers.
 * Why it exists: big questions cause false alarms; single questions keep rubric checks clean.
 * How to use it: import the build and evaluate functions from this file.
 * Next step: pass your item lists and answers to check a scene.
 */

import { createHash } from "node:crypto";

export const ALLOWED_ANSWERS = ["yes", "no", "unsure", "not_visible"];

/**
 * Slugify an item or string for use in question IDs.
 * @param {string} text
 * @returns {string}
 */
function slugify(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Check if an item matches any generic noun entry within max words limit.
 * @param {string} itemText
 * @param {string[]} genericNouns
 * @param {number} maxWords
 * @returns {{ matched: boolean, noun: string|null, wordCount: number }}
 */
function checkGenericNoun(itemText, genericNouns, maxWords) {
  const normItem = itemText.toLowerCase().trim();
  const words = normItem.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  if (wordCount > maxWords) {
    return { matched: false, noun: null, wordCount };
  }

  for (const gn of genericNouns) {
    const normGn = String(gn).toLowerCase().trim();
    if (!normGn) continue;
    if (normItem === normGn) {
      return { matched: true, noun: gn, wordCount };
    }
    if (normGn.includes(" ")) {
      if (normItem.includes(normGn)) {
        return { matched: true, noun: gn, wordCount };
      }
    } else {
      if (words.includes(normGn)) {
        return { matched: true, noun: gn, wordCount };
      }
    }
  }

  return { matched: false, noun: null, wordCount };
}

/**
 * Build atomic questions for foreign items not owned by present characters.
 *
 * @param {object} options
 * @param {string[]|Set<string>} options.owners - Identifiers of character owners present in scene
 * @param {Record<string, Array<string|object>>} options.itemsByOwner - Map of owner ID to items
 * @param {object} options.foreignConfig - Configuration for foreign item questions
 * @returns {{ questions: Array<object>, skipped: Array<object> }}
 */
export function buildForeignItemQuestions({ owners, itemsByOwner, foreignConfig } = {}) {
  if (!foreignConfig || typeof foreignConfig !== "object") {
    throw new Error(
      "buildForeignItemQuestions: missing foreignConfig. Why: foreign item questions need configuration. Fix: provide foreignConfig object."
    );
  }

  const requiredFields = ["id", "layer", "expect", "text", "generic_nouns", "generic_max_words"];
  for (const field of requiredFields) {
    if (foreignConfig[field] === undefined || foreignConfig[field] === null) {
      throw new Error(
        `buildForeignItemQuestions: missing required config field "${field}". Why: foreignConfig must define ${requiredFields.join(", ")}. Fix: provide "${field}" in foreignConfig.`
      );
    }
  }

  if (!Array.isArray(foreignConfig.generic_nouns)) {
    throw new Error(
      "buildForeignItemQuestions: invalid generic_nouns in foreignConfig. Why: generic_nouns must be an array of strings. Fix: pass an array of generic nouns."
    );
  }

  if (typeof foreignConfig.generic_max_words !== "number" || foreignConfig.generic_max_words < 0) {
    throw new Error(
      "buildForeignItemQuestions: invalid generic_max_words in foreignConfig. Why: generic_max_words must be a non-negative number. Fix: pass a number for generic_max_words."
    );
  }

  if (!owners || (!Array.isArray(owners) && !(owners instanceof Set))) {
    throw new Error(
      "buildForeignItemQuestions: missing or invalid owners. Why: the check needs to know which character owners are present. Fix: pass owners array or Set."
    );
  }

  if (!itemsByOwner || typeof itemsByOwner !== "object" || Array.isArray(itemsByOwner)) {
    throw new Error(
      "buildForeignItemQuestions: missing or invalid itemsByOwner. Why: signature items must be mapped by owner. Fix: pass an itemsByOwner object."
    );
  }

  const presentOwners = new Set(Array.isArray(owners) ? owners : Array.from(owners));
  const questions = [];
  const skipped = [];
  const seenQuestionIds = new Set();

  for (const [ownerId, items] of Object.entries(itemsByOwner)) {
    if (presentOwners.has(ownerId)) {
      continue;
    }
    if (!Array.isArray(items)) {
      continue;
    }

    for (const rawItem of items) {
      if (!rawItem) continue;
      const itemText =
        typeof rawItem === "string"
          ? rawItem.trim()
          : (rawItem.name || rawItem.text || rawItem.item || rawItem.id || String(rawItem)).trim();
      if (!itemText) continue;

      const { matched, noun, wordCount } = checkGenericNoun(
        itemText,
        foreignConfig.generic_nouns,
        foreignConfig.generic_max_words
      );

      if (matched) {
        skipped.push({
          item: itemText,
          owner: ownerId,
          why: `Item "${itemText}" has word count ${wordCount} (<= ${foreignConfig.generic_max_words}) and matches generic noun "${noun}".`,
        });
        continue;
      }

      const itemSlug = slugify(itemText);
      let qId = foreignConfig.id.includes("{item}")
        ? foreignConfig.id.replace(/\{item\}/g, itemSlug)
        : `${foreignConfig.id}_${itemSlug}`;

      if (seenQuestionIds.has(qId)) {
        let counter = 2;
        while (seenQuestionIds.has(`${qId}_${counter}`)) {
          counter++;
        }
        qId = `${qId}_${counter}`;
      }
      seenQuestionIds.add(qId);

      const qText = foreignConfig.text.includes("{item}")
        ? foreignConfig.text.replace(/\{item\}/g, itemText)
        : `${foreignConfig.text}: ${itemText}`;

      questions.push({
        id: qId,
        layer: foreignConfig.layer,
        expect: foreignConfig.expect,
        allow_not_visible:
          foreignConfig.allow_not_visible !== undefined ? Boolean(foreignConfig.allow_not_visible) : true,
        parent: foreignConfig.parent || null,
        text: qText,
        item: itemText,
        owner: ownerId,
      });
    }
  }

  return { questions, skipped };
}

const SCENE_FIELDS = ["face", "skin", "hair", "body"];

function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === "object") {
    return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]));
  }
  return v;
}

function hashCard(sheet) {
  return createHash("sha256").update(JSON.stringify(sortKeys(sheet))).digest("hex");
}

function sceneConfigText(config, key) {
  const v = config && config[key];
  if (typeof v !== "string" || !v.trim()) {
    throw new Error(
      `buildSceneQuestions: missing config text "${key}". Why: question words come from config, not code. Fix: add "${key}" to config.`
    );
  }
  return v;
}

/**
 * Build one-line judge questions for one character in one scene.
 *
 * @param {object} options
 * @param {string} options.characterId - Registry id of the character.
 * @param {object} options.entry - Registry entry (reads model_sheet and ages).
 * @param {object} options.scene - Scene (reads story_year).
 * @param {string} options.sceneId - Id of the scene, kept in each question's source.
 * @param {{present_text: string, line_text: string, never_text: string}} options.config
 * @returns {{ questions: Array<object>, skipped: Array<object> }}
 */
export function buildSceneQuestions({ characterId, entry, scene, sceneId, config } = {}) {
  if (!characterId || typeof characterId !== "string") {
    throw new Error("buildSceneQuestions: missing characterId. Why: ids are built from it. Fix: pass the registry id.");
  }
  if (!entry || typeof entry !== "object") {
    throw new Error("buildSceneQuestions: missing entry. Why: the lines come from the card. Fix: pass the registry entry.");
  }
  if (!scene || typeof scene !== "object") {
    throw new Error("buildSceneQuestions: missing scene. Why: the story year comes from it. Fix: pass the scene.");
  }
  if (!sceneId || typeof sceneId !== "string") {
    throw new Error("buildSceneQuestions: missing sceneId. Why: each question records its scene. Fix: pass the scene id.");
  }
  const presentText = sceneConfigText(config, "present_text");
  const lineText = sceneConfigText(config, "line_text");
  const neverText = sceneConfigText(config, "never_text");

  const sheet = entry.model_sheet || {};
  const cardHash = hashCard(sheet);
  const source = (cardPath, templateId) => ({
    card_path: cardPath,
    card_sha256: cardHash,
    scene_id: sceneId,
    template_id: templateId,
  });
  const year = scene.story_year;
  const ages = entry.ages && typeof entry.ages === "object" ? entry.ages : {};
  const age =
    year !== undefined && year !== null && Object.prototype.hasOwnProperty.call(ages, String(year))
      ? ages[String(year)]
      : null;

  const parentId = `${characterId}.present`;
  const questions = [
    {
      id: parentId,
      layer: "present",
      expect: "yes",
      allow_not_visible: false,
      parent: null,
      text: presentText,
      source: source("model_sheet", "present_text"),
    },
  ];
  const skipped = [];

  const make = (id, field, line, cardPath) => ({
    id,
    layer: field,
    expect: field === "never" ? "no" : "yes",
    allow_not_visible: true,
    parent: parentId,
    text: (field === "never" ? neverText : lineText).replace(/\{line\}/g, line),
    source: source(cardPath, field === "never" ? "never_text" : "line_text"),
  });

  for (const field of [...SCENE_FIELDS, "never"]) {
    const lines = sheet[field];
    if (lines === undefined || lines === null) continue;
    if (lines === "unknown") {
      skipped.push({ field, why: `${field} is unknown on the card` });
      continue;
    }
    if (!Array.isArray(lines)) continue;
    lines.forEach((line, n) => questions.push(make(`${characterId}.${field}.${n}`, field, line, `model_sheet.${field}[${n}]`)));
  }

  const byAge = Array.isArray(sheet.by_age) ? sheet.by_age : [];
  byAge.forEach((item, n) => {
    const hasFrom = Number.isInteger(item.from_age);
    const hasTo = Number.isInteger(item.to_age);
    if (!hasFrom && !hasTo) {
      throw new Error(
        `buildSceneQuestions: by_age item ${n} for "${characterId}" has no age end. Why: a line with no age is always true and belongs in the old list. Fix: set from_age or to_age, or move the line.`
      );
    }
    if (!Number.isInteger(age)) {
      skipped.push({ field: item.field, line: item.line, why: "age unknown" });
      return;
    }
    const inRange = (!hasFrom || age >= item.from_age) && (!hasTo || age <= item.to_age);
    if (!inRange) {
      skipped.push({ field: item.field, line: item.line, why: "age out of range" });
      return;
    }
    questions.push(make(`${characterId}.by_age.${n}`, item.field, item.line, `model_sheet.by_age[${n}]`));
  });

  return { questions, skipped };
}

/**
 * Say whether an old question still matches a freshly built one.
 * True only when the id exists and text and all four source values match.
 *
 * @param {object} question - A saved question.
 * @param {Array<object>} freshQuestions - Questions built now.
 * @returns {boolean}
 */
export function isCurrent(question, freshQuestions) {
  if (!question || !Array.isArray(freshQuestions)) return false;
  const fresh = freshQuestions.find((q) => q && q.id === question.id);
  if (!fresh || !question.source || !fresh.source) return false;
  if (fresh.text !== question.text) return false;
  return ["card_path", "card_sha256", "scene_id", "template_id"].every(
    (k) => question.source[k] === fresh.source[k]
  );
}

/**
 * Evaluate rubric questions against answers and layer policy.
 *
 * @param {object} options
 * @param {Array<object>} options.questions - List of question definitions
 * @param {Record<string, string>} options.answers - Map of question ID to answer
 * @param {Record<string, "hard"|"warn">} [options.policy] - Map of layer to policy severity
 * @returns {{ ok: boolean, fails: Array<object>, warns: Array<object>, skipped: Array<object>, passed: Array<object> }}
 */
export function evaluateRubric({ questions, answers, policy } = {}) {
  if (!Array.isArray(questions)) {
    throw new Error(
      "evaluateRubric: invalid questions array. Why: evaluation requires a list of questions. Fix: pass questions array."
    );
  }

  if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
    throw new Error(
      "evaluateRubric: invalid answers object. Why: evaluation requires recorded answers. Fix: pass answers object."
    );
  }

  const policyMap = policy && typeof policy === "object" ? policy : {};
  const questionMap = new Map();
  for (const q of questions) {
    if (q && q.id) {
      questionMap.set(q.id, q);
    }
  }

  const evalState = new Map();
  const visiting = new Set();

  function evalQuestion(q) {
    if (evalState.has(q.id)) {
      return evalState.get(q.id);
    }
    if (visiting.has(q.id)) {
      const res = {
        id: q.id,
        layer: q.layer,
        text: q.text,
        status: "failed",
        why: `Cyclic dependency detected on parent "${q.parent}".`,
      };
      evalState.set(q.id, res);
      return res;
    }

    visiting.add(q.id);

    // If parent did not pass, child is marked skipped
    if (q.parent) {
      const parentQ = questionMap.get(q.parent);
      if (!parentQ) {
        visiting.delete(q.id);
        const res = {
          id: q.id,
          layer: q.layer,
          text: q.text,
          status: "skipped",
          why: `Parent question "${q.parent}" did not pass (parent not found).`,
        };
        evalState.set(q.id, res);
        return res;
      }

      const parentRes = evalQuestion(parentQ);
      if (parentRes.status !== "passed") {
        visiting.delete(q.id);
        const res = {
          id: q.id,
          layer: q.layer,
          text: q.text,
          status: "skipped",
          why: `Parent question "${q.parent}" did not pass (status: ${parentRes.status}).`,
        };
        evalState.set(q.id, res);
        return res;
      }
    }

    visiting.delete(q.id);

    const rawAnswer = answers[q.id];
    const answer = rawAnswer !== undefined ? String(rawAnswer).trim().toLowerCase() : undefined;

    // unsure ALWAYS fails
    if (answer === "unsure") {
      const res = {
        id: q.id,
        layer: q.layer,
        text: q.text,
        status: "failed",
        answer: "unsure",
        expect: q.expect,
        why: 'Answer is "unsure" (unsure always fails).',
      };
      evalState.set(q.id, res);
      return res;
    }

    // not_visible skips ONLY when allow_not_visible === true (otherwise fails)
    if (answer === "not_visible") {
      if (q.allow_not_visible === true) {
        const res = {
          id: q.id,
          layer: q.layer,
          text: q.text,
          status: "skipped",
          answer: "not_visible",
          expect: q.expect,
          why: 'Answer is "not_visible" and allow_not_visible is true.',
        };
        evalState.set(q.id, res);
        return res;
      } else {
        const res = {
          id: q.id,
          layer: q.layer,
          text: q.text,
          status: "failed",
          answer: "not_visible",
          expect: q.expect,
          why: 'Answer is "not_visible" but allow_not_visible is false.',
        };
        evalState.set(q.id, res);
        return res;
      }
    }

    // Missing answer
    if (answer === undefined) {
      const res = {
        id: q.id,
        layer: q.layer,
        text: q.text,
        status: "failed",
        answer: null,
        expect: q.expect,
        why: `Missing answer for question "${q.id}".`,
      };
      evalState.set(q.id, res);
      return res;
    }

    // Evaluate against expect
    if (answer === q.expect) {
      const res = {
        id: q.id,
        layer: q.layer,
        text: q.text,
        status: "passed",
        answer,
        expect: q.expect,
      };
      evalState.set(q.id, res);
      return res;
    } else {
      const res = {
        id: q.id,
        layer: q.layer,
        text: q.text,
        status: "failed",
        answer,
        expect: q.expect,
        why: `Expected "${q.expect}" but received "${answer}".`,
      };
      evalState.set(q.id, res);
      return res;
    }
  }

  const fails = [];
  const warns = [];
  const skipped = [];
  const passed = [];

  for (const q of questions) {
    const ev = evalQuestion(q);
    if (ev.status === "passed") {
      passed.push(ev);
    } else if (ev.status === "skipped") {
      skipped.push(ev);
    } else if (ev.status === "failed") {
      const severity = policyMap[q.layer] || "hard";
      if (severity === "warn") {
        warns.push(ev);
      } else {
        fails.push(ev);
      }
    }
  }

  return {
    ok: fails.length === 0,
    fails,
    warns,
    skipped,
    passed,
  };
}

/**
 * The judges a story may use: only those whose calibration run passed its bars (COA-1050).
 * A judge with no row, or a row with passes_bars other than true, is left out, so a fallback can never be an
 * uncalibrated model. Order is kept, so the story's preferred order still decides which judge goes first.
 *
 * @param {Array<{judge: string, passes_bars?: boolean}>} table - calibration rows, one per judge
 * @param {string[]} [order] - judge keys in the order to try; defaults to the table's order
 * @returns {string[]} the judge keys that passed, in order
 */
export function calibratedJudges(table, order) {
  if (!Array.isArray(table)) {
    throw new Error("calibratedJudges: missing calibration table. Why: only calibrated judges may answer. Fix: pass the table rows.");
  }
  const passed = new Set(table.filter((r) => r && r.passes_bars === true).map((r) => r.judge));
  const keys = Array.isArray(order) ? order : table.map((r) => r && r.judge);
  return keys.filter((k, i) => k && passed.has(k) && keys.indexOf(k) === i);
}

export const GARMENT_TOPOLOGY_JOINTS = ["shoulder", "elbow", "wrist", "knee"];
export const GARMENT_TOPOLOGY_VALUES = ["exposed", "covered"];
const GARMENT_OPENING_TERMS = [
  "opening",
  "cutout",
  "cut-out",
  "slit",
  "exposed joint ball",
  "ball joint visible",
  "joint ball visible",
  "hole in fabric",
];
const GARMENT_NEGATION_TERMS = ["no opening", "no cutout", "no slit", "intact", "no exposed"];

/**
 * Build atomic rubric questions for a garment_topology contract.
 * Covered joints require intact fabric with allow_not_visible: false so missing/occluded checks fail closed.
 *
 * @param {object} options
 * @param {string} options.characterId
 * @param {string} options.outfitId
 * @param {Record<string, "exposed"|"covered">} options.topology
 * @param {string|null} [options.parent]
 * @param {string} [options.layer]
 * @returns {Array<object>}
 */
export function buildGarmentTopologyQuestions({
  characterId,
  outfitId,
  topology,
  parent = null,
  layer = "garment_topology",
} = {}) {
  if (!characterId || typeof characterId !== "string") {
    throw new Error("buildGarmentTopologyQuestions: missing characterId. Fix: pass the registry character id.");
  }
  if (!outfitId || typeof outfitId !== "string") {
    throw new Error("buildGarmentTopologyQuestions: missing outfitId. Fix: pass the outfit id.");
  }
  if (!topology || typeof topology !== "object" || Array.isArray(topology)) {
    throw new Error("buildGarmentTopologyQuestions: topology must be an object.");
  }
  for (const joint of GARMENT_TOPOLOGY_JOINTS) {
    if (!GARMENT_TOPOLOGY_VALUES.includes(topology[joint])) {
      throw new Error(`buildGarmentTopologyQuestions: ${joint} must be exposed|covered, got ${JSON.stringify(topology[joint])}.`);
    }
  }
  return GARMENT_TOPOLOGY_JOINTS.map((joint) => {
    const state = topology[joint];
    return {
      id: `${characterId}.${outfitId}.topology.${joint}`,
      layer,
      expect: "yes",
      allow_not_visible: false,
      parent,
      text:
        state === "covered"
          ? `Is the ${joint} covered by intact fabric with no openings, cutouts, slits, or exposed joint balls?`
          : `Is the ${joint} exposed with bare skin crossing the joint?`,
    };
  });
}

/**
 * Fail-closed validator for free-text joint observations against a garment_topology contract.
 *
 * @param {object} options
 * @param {Record<string, "exposed"|"covered">} options.topology
 * @param {Record<string, string>} options.observation
 * @returns {{ ok: boolean, fails: Array<string> }}
 */
export function evaluateGarmentTopologyObservations({ topology, observation } = {}) {
  if (!topology || typeof topology !== "object" || Array.isArray(topology)) {
    return { ok: false, fails: ["contract is not an object"] };
  }
  const fails = [];
  for (const joint of GARMENT_TOPOLOGY_JOINTS) {
    if (!(joint in topology)) fails.push(`missing joint: ${joint}`);
    else if (!GARMENT_TOPOLOGY_VALUES.includes(topology[joint])) {
      fails.push(`${joint} must be exposed|covered, got ${JSON.stringify(topology[joint])}`);
    }
  }
  for (const key of Object.keys(topology)) {
    if (!GARMENT_TOPOLOGY_JOINTS.includes(key)) fails.push(`unknown joint: ${key}`);
  }
  if (fails.length) return { ok: false, fails };
  if (!observation || typeof observation !== "object" || Array.isArray(observation)) {
    return { ok: false, fails: ["observation is not an object"] };
  }
  for (const joint of GARMENT_TOPOLOGY_JOINTS) {
    const finding = observation[joint];
    if (typeof finding !== "string" || !finding.trim()) {
      fails.push(`${joint}: missing observation (fail closed)`);
      continue;
    }
    const low = finding.toLowerCase();
    if (topology[joint] === "covered" && GARMENT_OPENING_TERMS.some((t) => low.includes(t))) {
      if (!GARMENT_NEGATION_TERMS.some((n) => low.includes(n))) {
        fails.push(`${joint}: covered joint opening reported: ${finding}`);
      }
    }
  }
  return { ok: fails.length === 0, fails };
}

import path from "node:path";
import { fileURLToPath } from "node:url";

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes("--test")) {
    const questions = buildGarmentTopologyQuestions({
      characterId: "test-char",
      outfitId: "test-outfit",
      topology: { shoulder: "covered", elbow: "covered", wrist: "covered", knee: "exposed" },
    });
    const okRes = evaluateRubric({
      questions,
      answers: {
        "test-char.test-outfit.topology.shoulder": "yes",
        "test-char.test-outfit.topology.elbow": "yes",
        "test-char.test-outfit.topology.wrist": "yes",
        "test-char.test-outfit.topology.knee": "yes",
      },
    });
    const badRes = evaluateRubric({
      questions,
      answers: {
        "test-char.test-outfit.topology.shoulder": "unsure",
        "test-char.test-outfit.topology.elbow": "yes",
        "test-char.test-outfit.topology.wrist": "yes",
        "test-char.test-outfit.topology.knee": "yes",
      },
    });
    if (!okRes.ok || badRes.ok) {
      console.error("judge-rubric --test: rubric evaluation did not pass valid / fail unsure");
      process.exit(1);
    }
    console.log("judge-rubric --test: pass (valid rubric accepted, unsure rejected)");
    process.exit(0);
  }
  console.error("Usage: node scripts/gates/judge-rubric.mjs --test");
  process.exit(2);
}
