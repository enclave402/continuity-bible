/**
 * journal.mjs: the append-only, hash-chained change log under logs/story-mutations.jsonl.
 *
 * What this is: the one history of every change to canon and the story records.
 * Why it exists: a log anyone can hand-edit proves nothing. A chain of hashes shows where the first edit happened.
 * How to use it: import { appendEntry, verifyChain, history, ensureGenesis, stateHashes } from "../core/journal.mjs".
 * Next step: run node scripts/gates/g29-journal.mjs to check the chain and to catch an edit made by hand.
 */
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { hashOf, fileHash } from "./hash.mjs";

export const LOG_REL = path.join("logs", "story-mutations.jsonl");
export const LOCK_REL = path.join("logs", ".story-mutations.lock");
export const PENDING_REL = path.join("logs", ".story-mutations.pending.json");
const SCHEMA = "continuity/journal@1";
const LOCK_STALE_MS = 120000;

/** Every file whose change must be recorded. Derived folders (.index, receipts) are never here. */
export function authorityFiles(root) {
  const found = [];
  const fixed = [
    path.join("canon", "CANON.md"),
    "character-registry.json",
    path.join("registry", "climax-plates.json"),
    path.join("registry", "props.json"),
    path.join("registry", "facts.json"),
    path.join("registry", "timeline.json"),
  ];
  for (const rel of fixed) if (fs.existsSync(path.join(root, rel))) found.push(toPosix(rel));
  for (const dir of [path.join("registry", "knowledge"), path.join("registry", "world")]) {
    for (const file of listJson(path.join(root, dir))) found.push(toPosix(path.relative(root, file)));
  }
  return [...new Set(found)].sort();
}

/** One {path, sha256} row per authority file, read fresh from disk. */
export function stateHashes(root, files = authorityFiles(root)) {
  return files.map((rel) => ({ path: rel, sha256: fileHash(path.join(root, rel), fs) }));
}

/** Parse the log. A line that is not JSON stops the read and is named: guessing is worse than a clear failure. */
export function readLog(root) {
  const file = path.join(root, LOG_REL);
  if (!fs.existsSync(file)) return [];
  const rows = [];
  for (const [index, line] of fs.readFileSync(file, "utf8").split("\n").entries()) {
    if (!line.trim()) continue;
    try {
      rows.push({ line: index + 1, entry: JSON.parse(line) });
    } catch (error) {
      const wrapped = new Error(`${LOG_REL}:${index + 1} is not valid JSON (${error.message}). Fix: restore the last good line, or rebuild the log from git.`);
      wrapped.exitCode = 1;
      throw wrapped;
    }
  }
  return rows;
}

/** The hash of the last chained entry, or null when the log holds no chain yet. */
export function tailHash(rows) {
  for (let i = rows.length - 1; i >= 0; i -= 1) if (rows[i].entry.schema === SCHEMA) return rows[i].entry.hash;
  return null;
}

/** A new entry, numbered after the last one and bound to the previous hash. The hash covers every field but itself. */
export function makeEntry({ seq, prev, op, author, reason, changes = [], state, idempotencyKey = null, at = new Date().toISOString() }) {
  const body = {
    schema: SCHEMA,
    seq,
    id: `mut-${randomUUID()}`,
    at,
    op,
    author,
    reason,
    idempotencyKey,
    changes,
    state,
    prev,
  };
  return { ...body, hash: hashOf(body) };
}

/** Append one entry under an exclusive lock. A stale lock is broken; a duplicate idempotency key is refused. */
export function appendEntry(root, entry) {
  const lock = acquireLock(root);
  try {
    const rows = readLog(root);
    const already = entry.idempotencyKey && rows.find((row) => row.entry.idempotencyKey === entry.idempotencyKey);
    if (already) {
      const error = new Error(`idempotency key "${entry.idempotencyKey}" is already applied at line ${already.line}. Fix: this change is done; do not run it twice.`);
      error.exitCode = 1;
      error.alreadyApplied = true;
      throw error;
    }
    const expected = tailHash(rows);
    if (entry.prev !== expected) {
      const error = new Error(`stale write: the log tail is ${expected || "empty"}, but this change was built on ${entry.prev || "empty"}. Fix: re-read and try again.`);
      error.exitCode = 1;
      throw error;
    }
    fs.appendFileSync(path.join(root, LOG_REL), `${JSON.stringify(entry)}\n`);
    return entry;
  } finally {
    releaseLock(root, lock);
  }
}

/** Mint the starting checkpoint once, so replay has one trusted base. Refuses when a chain already exists. */
export function ensureGenesis(root, { author = "system:genesis", reason = "the verified starting checkpoint", force = false } = {}) {
  const rows = readLog(root);
  const chained = rows.filter((row) => row.entry.schema === SCHEMA);
  if (chained.length && !force) return chained[0].entry;
  const entry = chained.length
    ? makeEntry({ seq: chained.length, prev: chained[chained.length - 1].entry.hash, op: "rebaseline", author, reason, changes: [], state: stateHashes(root), idempotencyKey: `rebaseline-${Date.now()}` })
    : makeEntry({ seq: 0, prev: null, op: "genesis", author, reason, changes: [], state: stateHashes(root), idempotencyKey: "genesis" });
  const file = path.join(root, LOG_REL);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(entry)}\n`);
  return entry;
}

/** Fold the chained entries in order. Returns the seq numbers and the state each one recorded. */
export function replay(root) {
  const rows = readLog(root).filter((row) => row.entry.schema === SCHEMA);
  return rows.map((row) => ({ seq: row.entry.seq, id: row.entry.id, op: row.entry.op, at: row.entry.at, changes: row.entry.changes, state: row.entry.state }));
}

/** The audit history: every entry, chained or legacy, oldest first, with its line number. */
export function history(root) {
  return readLog(root).map((row) => ({
    line: row.line,
    chained: row.entry.schema === SCHEMA,
    seq: row.entry.seq ?? null,
    id: row.entry.id || null,
    op: row.entry.op || row.entry.event_type || null,
    at: row.entry.at || row.entry.timestamp || null,
    author: row.entry.author || null,
    hash: row.entry.hash || null,
    prev: row.entry.prev ?? null,
  }));
}

/** Check every link: each hash recomputes, each prev matches, seq rises by one. */
export function verifyChain(root) {
  const problems = [];
  const rows = readLog(root).filter((row) => row.entry.schema === SCHEMA);
  if (!rows.length) {
    problems.push(`${LOG_REL}: no chain yet. Fix: run node scripts/spine.mjs genesis once.`);
    return { ok: false, problems, count: 0 };
  }
  let prev = null;
  let seq = 0;
  for (const row of rows) {
    const { hash, ...body } = row.entry;
    const recomputed = hashOf(body);
    if (recomputed !== hash) problems.push(`${LOG_REL}:${row.line}: hash does not recompute (recorded ${String(hash).slice(0, 19)}, from fields ${recomputed.slice(0, 19)}). Fix: the line was edited; restore it from git.`);
    if (row.entry.prev !== prev) problems.push(`${LOG_REL}:${row.line}: prev is ${row.entry.prev || "empty"}, but the line before ends ${prev || "empty"}. Fix: a line is missing or out of order; restore it from git.`);
    if (row.entry.seq !== seq) problems.push(`${LOG_REL}:${row.line}: seq is ${row.entry.seq}, expected ${seq}. Fix: restore the missing line.`);
    prev = hash;
    seq += 1;
  }
  return { ok: problems.length === 0, problems, count: rows.length };
}

/**
 * Compare the files on disk to the newest chained state. A difference means someone edited a tracked file by hand
 * (or an unrecorded tool did), so the change has no history. Names the file and both hashes.
 */
export function detectHandEdits(root) {
  const rows = readLog(root).filter((row) => row.entry.schema === SCHEMA);
  if (!rows.length) return [{ path: LOG_REL, why: "no chain yet, so no edit can be trusted. Fix: run node scripts/spine.mjs genesis." }];
  const last = rows[rows.length - 1].entry;
  const recorded = new Map((last.state || []).map((row) => [row.path, row.sha256]));
  const now = stateHashes(root, [...recorded.keys()].filter((rel) => fs.existsSync(path.join(root, rel))));
  const nowMap = new Map(now.map((row) => [row.path, row.sha256]));
  const problems = [];
  for (const [rel, sha] of recorded) {
    if (!nowMap.has(rel)) problems.push({ path: rel, recorded: sha, actual: null, why: "removed outside the gate" });
    else if (nowMap.get(rel) !== sha) problems.push({ path: rel, recorded: sha, actual: nowMap.get(rel), why: "changed outside the gate" });
  }
  for (const [rel, sha] of nowMap) if (!recorded.has(rel)) problems.push({ path: rel, recorded: null, actual: sha, why: "added outside the gate" });
  return problems;
}

/** Crash recovery: a pending marker with no matching log entry means the write happened and the log did not. */
export function recover(root) {
  const marker = path.join(root, PENDING_REL);
  if (!fs.existsSync(marker)) return { recovered: false };
  const pending = JSON.parse(fs.readFileSync(marker, "utf8"));
  const rows = readLog(root);
  const logged = rows.some((row) => row.entry.idempotencyKey === pending.idempotencyKey);
  if (logged) {
    fs.rmSync(marker, { force: true });
    return { recovered: false, note: "the log already holds this change" };
  }
  for (const row of pending.before || []) {
    if (row.bytes === null) fs.rmSync(path.join(root, row.path), { force: true });
    else fs.writeFileSync(path.join(root, row.path), Buffer.from(row.bytes, "base64"));
  }
  fs.rmSync(marker, { force: true });
  return { recovered: true, idempotencyKey: pending.idempotencyKey, restored: (pending.before || []).map((row) => row.path) };
}

/** Acquire the lock file with O_EXCL. A lock older than two minutes is stale and is removed. */
export function acquireLock(root) {
  const file = path.join(root, LOCK_REL);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  try {
    const fd = fs.openSync(file, "wx");
    fs.writeSync(fd, JSON.stringify({ pid: process.pid, at: new Date().toISOString() }));
    fs.closeSync(fd);
    return file;
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    const age = Date.now() - fs.statSync(file).mtimeMs;
    if (age > LOCK_STALE_MS) {
      fs.rmSync(file, { force: true });
      return acquireLock(root);
    }
    const wrapped = new Error(`another change is in progress (${LOCK_REL}, ${Math.round(age / 1000)}s old). Fix: wait, or delete the lock if no change is running.`);
    wrapped.exitCode = 1;
    throw wrapped;
  }
}

export function releaseLock(root, file = path.join(root, LOCK_REL)) {
  fs.rmSync(file, { force: true });
}

function listJson(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listJson(full);
    return entry.name.endsWith(".json") ? [full] : [];
  });
}

function toPosix(value) {
  return value.split(path.sep).join("/");
}
