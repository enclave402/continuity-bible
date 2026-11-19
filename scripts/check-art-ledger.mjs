#!/usr/bin/env node
/**
 * What this is: The art ledger check. It reads a ledger file and says if each plate row is valid.
 * Why it exists: Picture tries get lost in chat. This check keeps the prompt, the hash, and the fail reason.
 * How to use it: Run node scripts/check-art-ledger.mjs path/to/ledger.json, or pass --test to run the built-in fixtures.
 *   Append-only mode: --base <old ledger> --head <new ledger> fails when a past try is changed or a plate is removed,
 *   or when a new try reuses an earlier try's sha256 (the same picture logged as a new try).
 * Next step: Fix the line it prints, then run the check again.
 *
 * Terms, each with its concept page in the continuity bible:
 *   rules the computer checks: docs/4-explanation/concepts/RULES-THE-COMPUTER-CHECKS.md
 *   second checker: docs/4-explanation/concepts/SECOND-CHECKER.md
 *   quality gate: docs/4-explanation/concepts/GATE.md
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validate } from "./lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SCHEMA_PATH = path.join(HERE, "..", "schemas", "art-ledger.v1.schema.json");

const STATUSES = ["pending", "prompt_ready", "candidate", "verified", "wired"];
const REF_SLOTS = ["atmosphere", "subject_a", "subject_b"];

/** Load the art ledger schema from disk. */
export function loadSchema(file = SCHEMA_PATH) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function banList(schema) {
  const list = schema["x-banned-prompt-tokens"];
  if (!Array.isArray(list) || list.length === 0) {
    return { list: [], problem: "art ledger: the schema has no ban list. Why: cartoon words need one home. Fix: set x-banned-prompt-tokens on the art ledger schema." };
  }
  return { list, problem: "" };
}

function rowProblems(key, row, banned) {
  const problems = [];
  const at = `art ledger: row ${key}`;
  if (row.plate_id !== key) {
    problems.push(`${at}: plate_id is "${row.plate_id}" but the row key is "${key}". Why: the key and the id must be the same fact. Fix: make them match.`);
  }
  if (row.attempts_count !== row.history.length) {
    const tries = row.history.length === 1 ? "try" : "tries";
    problems.push(`${at}: attempts_count is ${row.attempts_count} but history has ${row.history.length} ${tries}. Why: the count is the history length. Fix: set attempts_count to ${row.history.length}.`);
  }
  row.history.forEach((item, i) => {
    const want = i + 1;
    const tryAt = `${at}: try ${item.attempt}`;
    if (item.attempt !== want) {
      problems.push(`${tryAt}: attempt numbers must run 1, 2, 3 with no gaps. Why: a gap hides a lost try. Fix: set this try to ${want}.`);
    }
    if (!String(item.prompt).trim()) {
      problems.push(`${tryAt}: the prompt is empty. Why: a try with no words cannot be repeated. Fix: paste the prompt.`);
    }
    const low = String(item.prompt).toLowerCase();
    for (const token of banned) {
      if (low.includes(token)) {
        problems.push(`${tryAt}: the prompt has banned words "${token}". Why: those words pull hard cartoon lines. Fix: name real cloth and soft edges, then drop "${token}".`);
      }
    }
    const hasFile = item.candidate_path !== "";
    const hasHash = item.sha256 !== "";
    if (hasFile !== hasHash) {
      problems.push(`${tryAt}: the picture path and the sha256 must both be set, or both be empty. Why: a file with no hash can be swapped. Fix: fill both, or clear both.`);
    }
    if (item.grade === "fail" && String(item.failure_reason).trim().length < 12) {
      problems.push(`${tryAt}: a fail needs a physical failure_reason. Why: "bad" does not tell the next try what to change. Fix: name the miss, such as harsh edges, a wide gap, flat cloth, a wrong wrist, or a face that does not match.`);
    }
    if (item.grade === "pass" && String(item.failure_reason).trim()) {
      problems.push(`${tryAt}: a pass must have an empty failure_reason. Why: a pass and a fail reason disagree. Fix: clear the reason, or set the grade to fail.`);
    }
    if (item.grade === "pending" && String(item.failure_reason).trim()) {
      problems.push(`${tryAt}: a pending grade has no failure_reason yet. Why: the judge has not spoken. Fix: clear the reason, or set the grade to fail.`);
    }
    if (item.grade === "pass" && !hasHash) {
      problems.push(`${tryAt}: a pass needs a picture path and a sha256. Why: a pass with no file cannot be wired. Fix: save the file and its hash.`);
    }
    if (item.grade === "pass" && i !== row.history.length - 1) {
      problems.push(`${tryAt}: only the last try may pass. Why: an older pass means a later try patched the old file. Fix: keep the old file, and let only the newest try pass.`);
    }
  });

  const last = row.history[row.history.length - 1];
  if (!STATUSES.includes(row.status)) {
    problems.push(`${at}: status "${row.status}" is not a known step. Fix: use pending, prompt_ready, candidate, verified, or wired.`);
  }
  if (row.status === "pending" && row.history.length) {
    problems.push(`${at}: pending means no tries yet. Why: the prompt is not saved. Fix: clear history, or move status to prompt_ready.`);
  }
  if (row.status !== "pending" && !row.history.length) {
    problems.push(`${at}: status ${row.status} needs at least one try. Fix: add a history item, or move status back to pending.`);
  }
  if (row.status !== "pending") {
    for (const slot of REF_SLOTS) {
      if (!row.refs[slot]) {
        problems.push(`${at}: refs.${slot} is empty. Why: the prompt needs the three anchor pictures. Fix: set atmosphere, subject_a, and subject_b.`);
      }
    }
  }
  if (row.status === "prompt_ready" && row.history.some((item) => item.candidate_path || item.sha256 || item.grade !== "pending")) {
    problems.push(`${at}: prompt_ready means the words are saved and no picture file exists yet. Why: a file means the plate is a candidate. Fix: move status to candidate, or clear the path, the sha256, and set grade to pending.`);
  }
  if (row.status === "candidate") {
    if (!last?.sha256 || !last?.candidate_path) {
      problems.push(`${at}: candidate needs a picture path and a sha256 on the last try. Fix: save the file and its hash.`);
    }
    if (last?.grade === "pass") {
      problems.push(`${at}: a pass is status verified, not candidate. Fix: set status to verified after a different judge passes the picture.`);
    }
  }
  if (row.status === "verified" || row.status === "wired") {
    if (last?.grade !== "pass" || !last?.sha256 || !last?.candidate_path) {
      problems.push(`${at}: status ${row.status} needs the last try to pass, with a path and a sha256. Why: the maker does not grade its own work, and a fail cannot be wired. Fix: a different judge must pass the last try first.`);
    }
  }
  return problems;
}

/** Check one ledger object. Returns a list of plain errors. An empty list means it passed. */
export function checkLedger(data, schema = loadSchema()) {
  const shape = validate(schema, data);
  if (shape.length) {
    return shape.map((line) => `art ledger: ${line}. Why: the file must match the art ledger schema. Fix: change the field the line names.`);
  }
  const ban = banList(schema);
  if (ban.problem) return [ban.problem];
  const problems = [];
  for (const [key, row] of Object.entries(data)) {
    if (key === "_about" || key === "schema_version") continue;
    problems.push(...rowProblems(key, row, ban.list));
  }
  return problems;
}

const ABOUT = {
  what: "A ledger of picture tries for one story.",
  why: "A failed try stays written down so the next try can use it.",
  how: "Add one row per plate, log each try, and run the check.",
  next: "Run the art ledger check on this file before you use a picture."
};

const HASH = "ab".repeat(32);

function refs(filled) {
  return filled
    ? { atmosphere: "anchors/light.png", subject_a: "anchors/face-a.png", subject_b: "anchors/face-b.png" }
    : { atmosphere: "", subject_a: "", subject_b: "" };
}

function attempt(over) {
  return {
    attempt: 1,
    prompt: "A close two-shot, soft edges, wool cloth, warm window light.",
    candidate_path: "",
    sha256: "",
    grade: "pending",
    failure_reason: "",
    ...over
  };
}

/** Built-in valid and invalid ledgers. Each item says if it should pass. */
export function fixtures(schema = loadSchema()) {
  const banned = schema["x-banned-prompt-tokens"][0];
  const empty = { _about: ABOUT, schema_version: "art-ledger.v1" };
  const pending = {
    ...empty,
    "plate-01": {
      plate_id: "plate-01",
      scene_slug: "kitchen-talk",
      aspect_ratio: "2:3",
      refs: refs(false),
      model: "picture-maker",
      attempts_count: 0,
      status: "pending",
      history: []
    }
  };
  const ready = {
    ...empty,
    "plate-01": {
      ...pending["plate-01"],
      refs: refs(true),
      attempts_count: 1,
      status: "prompt_ready",
      history: [attempt()]
    }
  };
  const candidate = {
    ...empty,
    "plate-01": {
      ...ready["plate-01"],
      attempts_count: 1,
      status: "candidate",
      history: [attempt({
        candidate_path: "art/plate-01-try-1.png",
        sha256: HASH,
        grade: "fail",
        failure_reason: "Harsh black edge lines on the wool coat."
      })]
    }
  };
  const verified = {
    ...empty,
    "plate-01": {
      ...candidate["plate-01"],
      attempts_count: 2,
      status: "verified",
      history: [
        attempt({
          candidate_path: "art/plate-01-try-1.png",
          sha256: HASH,
          grade: "fail",
          failure_reason: "Harsh black edge lines on the wool coat."
        }),
        attempt({
          attempt: 2,
          prompt: "A close two-shot, soft lost edges, tactile wool weave, warm window light.",
          candidate_path: "art/plate-01-try-2.png",
          sha256: "cd".repeat(32),
          grade: "pass"
        })
      ]
    }
  };
  const wired = {
    ...verified,
    "plate-01": { ...verified["plate-01"], status: "wired" }
  };
  const extra = structuredClone(pending);
  extra["plate-01"].note = "nope";
  const badStatus = structuredClone(pending);
  badStatus["plate-01"].status = "done";
  const badCount = structuredClone(ready);
  badCount["plate-01"].attempts_count = 9;
  const verifiedFail = structuredClone(candidate);
  verifiedFail["plate-01"].status = "verified";
  const bannedPrompt = structuredClone(ready);
  bannedPrompt["plate-01"].history[0].prompt = `A ${banned} panel with flat fill.`;
  const passReason = structuredClone(verified);
  passReason["plate-01"].history[1].failure_reason = "This pass still names a miss.";
  const keyMismatch = structuredClone(pending);
  keyMismatch["plate-01"].plate_id = "plate-99";
  const badHash = structuredClone(candidate);
  badHash["plate-01"].history[0].sha256 = "not-a-hash";
  const missingVersion = { _about: ABOUT };
  return [
    { name: "empty ledger", data: empty, ok: true },
    { name: "pending row", data: pending, ok: true },
    { name: "prompt ready", data: ready, ok: true },
    { name: "failed candidate", data: candidate, ok: true },
    { name: "verified row", data: verified, ok: true },
    { name: "wired row", data: wired, ok: true },
    { name: "unknown field", data: extra, ok: false, match: "unknown field" },
    { name: "bad status", data: badStatus, ok: false, match: "status" },
    { name: "attempts count", data: badCount, ok: false, match: "attempts_count" },
    { name: "verified while failing", data: verifiedFail, ok: false, match: "verified" },
    { name: "banned prompt", data: bannedPrompt, ok: false, match: "banned words" },
    { name: "pass with a fail reason", data: passReason, ok: false, match: "failure_reason" },
    { name: "plate id mismatch", data: keyMismatch, ok: false, match: "plate_id" },
    { name: "bad sha256", data: badHash, ok: false, match: "sha256" },
    { name: "missing schema version", data: missingVersion, ok: false, match: "schema_version" }
  ];
}

/** Run the built-in fixtures. Returns lines and whether every fixture did what it should. */
export function selfTest(schema = loadSchema()) {
  const lines = [];
  let ok = true;
  for (const item of fixtures(schema)) {
    const problems = checkLedger(item.data, schema);
    const passed = problems.length === 0;
    const matched = !item.match || problems.some((line) => line.includes(item.match));
    const good = item.ok ? passed : !passed && matched;
    if (!good) ok = false;
    const detail = passed ? "pass" : problems[0];
    lines.push(`${good ? "ok" : "FAIL"} ${item.name}: ${detail}`);
  }
  return { ok, lines };
}

const plateRows = (ledger) => Object.entries(ledger || {}).filter(([k, v]) => k !== "_about" && k !== "schema_version" && v && Array.isArray(v.history));

/** Append-only problems between an old and a new ledger. An empty list is a pass. */
export function appendProblems(base, head) {
  const problems = [];
  const now = Object.fromEntries(plateRows(head));
  for (const [key, row] of plateRows(base)) {
    if (!now[key]) { problems.push(`art ledger: plate ${key} was removed. Why: the ledger only grows. Fix: put the plate back.`); continue; }
    row.history.forEach((item, i) => {
      if (JSON.stringify(item) !== JSON.stringify(now[key].history[i])) problems.push(`art ledger: plate ${key}, try ${i + 1} was changed. Why: a past try is a record, not a draft. Fix: restore it and log a new try instead.`);
    });
  }
  for (const [key, row] of plateRows(head)) {
    const seen = new Set();
    for (const item of row.history) {
      if (item.sha256 && seen.has(item.sha256)) problems.push(`art ledger: plate ${key}, try ${item.attempt} reuses sha256 ${item.sha256.slice(0, 12)} from an earlier try. Why: a new try must be a new picture. Fix: log only a fresh render.`);
      if (item.sha256) seen.add(item.sha256);
    }
  }
  return problems;
}

function main() {
  const args = process.argv.slice(2);
  const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
  if (flag("--base") || flag("--head")) {
    const [b, h] = [flag("--base"), flag("--head")];
    if (!b || !h) { console.error("art ledger: append-only mode needs both files. Fix: --base <old.json> --head <new.json>"); process.exit(2); }
    const problems = appendProblems(JSON.parse(fs.readFileSync(b, "utf8")), JSON.parse(fs.readFileSync(h, "utf8")));
    if (problems.length) { for (const line of problems) console.error(line); console.error(`art ledger append-only: fail (${problems.length})`); process.exit(1); }
    console.log("art ledger append-only: pass");
    return;
  }
  if (args.includes("--test")) {
    const result = selfTest();
    for (const line of result.lines) console.log(line);
    if (!result.ok) {
      console.error("art ledger self-test: fail");
      process.exit(1);
    }
    console.log(`art ledger self-test: pass (${result.lines.length} fixtures)`);
    return;
  }
  const file = args.find((arg) => !arg.startsWith("--"));
  if (!file) {
    console.error("art ledger: give a ledger file, or pass --test. Fix: node scripts/check-art-ledger.mjs <ledger.json>");
    process.exit(2);
  }
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    console.error(`art ledger: could not read ${file} as JSON (${error.message}). Fix: save the ledger as JSON.`);
    process.exit(1);
  }
  const problems = checkLedger(data);
  if (problems.length) {
    for (const line of problems) console.error(line);
    console.error(`art ledger: fail (${problems.length})`);
    process.exit(1);
  }
  const rows = Object.keys(data).filter((key) => key !== "_about" && key !== "schema_version").length;
  console.log(`art ledger: pass (${rows} row${rows === 1 ? "" : "s"})`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
