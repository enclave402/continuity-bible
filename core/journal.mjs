/**
 * journal.mjs: the append-only, hash-chained change log under logs/story-mutations.jsonl.
 *
 * What this is: the one history of every change to canon and the story records.
 * Why it exists: a log anyone can hand-edit proves nothing. A chain of hashes shows where the first edit happened.
 * How to use it: import { verifyJournal, history, ensureGenesis, stateHashes, replay } from "../core/journal.mjs".
 * Next step: run node scripts/spine.mjs journal-verify to check the links, rebuild the state, and catch an edit made by hand.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import crypto, { randomUUID } from "node:crypto";
import { hashOf, fileHash } from "./hash.mjs";

export const LOG_REL = path.join("logs", "story-mutations.jsonl");
export const LOCK_REL = path.join("logs", ".story-mutations.lock");
export const PENDING_REL = path.join("logs", ".story-mutations.pending.json");
const SCHEMA = "continuity/journal@1";
const ANCHOR_OP = "recovery-anchor";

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

/** A record file under registry/: one json file at its top, or one under knowledge/ or world/. */
export function isRecordPath(rel) {
  return /^registry\/(?:[^/]+\.json|knowledge\/(?:[^/]+\/)*[^/]+\.json|world\/(?:[^/]+\/)*[^/]+\.json)$/.test(rel);
}

/** True for a record file of a story folder: its scenes.json, its parked-art.json or one file of its editions folder. */
export function isStoryRecord(root, rel) {
  const dir = path.dirname(rel);
  const name = path.basename(rel);
  if (path.basename(dir) === "editions" && name.endsWith(".json")) {
    return fs.existsSync(path.join(root, path.dirname(dir), "scenes.json"));
  }
  return (name === "scenes.json" || name === "parked-art.json") && fs.existsSync(path.join(root, dir, "scenes.json"));
}

/** The record files of every story folder in examples/, as repo-relative paths. Gate G21 covers the same stories. */
export function storyRecords(root) {
  const examples = path.join(root, "examples");
  if (!fs.existsSync(examples)) return [];
  const out = [];
  for (const entry of fs.readdirSync(examples, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    // A story sits at examples/<name>/story (the shape gate G21 looks for) or is itself examples/<name>.
    const dir = [path.join(examples, entry.name, "story"), path.join(examples, entry.name)].find((at) => fs.existsSync(path.join(at, "scenes.json")));
    if (!dir) continue;
    const rel = toPosix(path.relative(root, dir));
    for (const name of ["scenes.json", "parked-art.json"]) if (fs.existsSync(path.join(dir, name))) out.push(`${rel}/${name}`);
    const editions = path.join(dir, "editions");
    if (fs.existsSync(editions)) for (const file of fs.readdirSync(editions)) if (file.endsWith(".json")) out.push(`${rel}/editions/${file}`);
  }
  return out;
}

/**
 * Every file whose change must be recorded: canon, the character registry, the records under registry/, and the
 * story records under examples/. A file an earlier journal line tracked stays tracked. Derived folders are never here.
 */
export function authorityFiles(root, options = {}) {
  const found = [];
  for (const rel of [path.join("canon", "CANON.md"), "character-registry.json"]) if (fs.existsSync(path.join(root, rel))) found.push(toPosix(rel));
  for (const file of listJson(path.join(root, "registry"))) {
    const rel = toPosix(path.relative(root, file));
    if (isRecordPath(rel)) found.push(rel);
  }
  found.push(...storyRecords(root));
  for (const row of readLog(root, options)) for (const item of row.entry.state || []) if (fs.existsSync(path.join(root, item.path))) found.push(item.path);
  return [...new Set(found)].sort();
}

/** One {path, sha256} row per authority file, read fresh from disk. A file that is not there gets sha256 null. */
export function stateHashes(root, files = authorityFiles(root)) {
  return files.map((rel) => ({ path: rel, sha256: fs.existsSync(path.join(root, rel)) ? fileHash(path.join(root, rel), fs) : null }));
}

/** Parse the log. A line that is not JSON stops the read and is named: guessing is worse than a clear failure. */
export function readLog(root, { logRel = LOG_REL } = {}) {
  const file = path.join(root, logRel);
  if (!fs.existsSync(file)) return [];
  const rows = [];
  for (const [index, line] of fs.readFileSync(file, "utf8").split("\n").entries()) {
    if (!line.trim()) continue;
    try {
      rows.push({ line: index + 1, entry: JSON.parse(line) });
    } catch (error) {
      const wrapped = new Error(`${logRel}:${index + 1} is not valid JSON (${error.message}). Fix: restore the last good line, or rebuild the log from git.`);
      wrapped.exitCode = 1;
      throw wrapped;
    }
  }
  return rows;
}

/** Every chained entry in the log, oldest first. Legacy lines stay in the log but are not part of the chain. */
export function chainedRows(root, options = {}) {
  return readLog(root, options).filter((row) => row.entry.schema === SCHEMA);
}

/** The hash of the last chained entry, or null when the log holds no chain yet. */
export function tailHash(rows) {
  for (let i = rows.length - 1; i >= 0; i -= 1) if (rows[i].entry.schema === SCHEMA) return rows[i].entry.hash;
  return null;
}

/**
 * A new entry, numbered after the last one and bound to the previous hash. The hash covers every field but itself.
 * `attests` is carried only by a recovery anchor. `view` holds the fields a legacy reader of this line expects
 * (the story-mutation worklog fields); they sit at the top level of the same line, under the same hash.
 */
export function makeEntry({ seq, prev, op, author, reason, changes = [], state, idempotencyKey = null, at = new Date().toISOString(), attests = [], view = null }) {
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
    ...(attests.length ? { attests } : {}),
    ...(view || {}),
  };
  return { ...body, hash: hashOf(body) };
}

function appendLine(root, entry, logRel) {
  fs.mkdirSync(path.dirname(path.join(root, logRel)), { recursive: true });
  fs.appendFileSync(path.join(root, logRel), `${JSON.stringify(entry)}\n`);
}

/** Append one entry for a caller that holds the lock. A duplicate idempotency key is refused; a stale tail is refused. */
export function appendHeld(root, entry, { logRel = LOG_REL } = {}) {
  const rows = readLog(root, { logRel });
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
  appendLine(root, entry, logRel);
  return entry;
}

/** Append one entry under the exclusive lock. A caller that already holds the lock uses core/store.mjs. */
export function appendEntry(root, entry, options = {}) {
  const lock = acquireLock(root);
  try {
    return appendHeld(root, entry, options);
  } finally {
    releaseLock(root, lock);
  }
}

/**
 * Mint the starting checkpoint once, so replay has one base to fold from. When a chain already exists this only
 * returns its first entry: nothing is ever written over it. There is no re-baseline. A file changed by hand is
 * restored from git and then changed again through core/store.mjs, which records the before and after hash.
 */
export function ensureGenesis(root, { author = "system:genesis", reason = "the starting checkpoint", logRel = LOG_REL } = {}) {
  const lock = acquireLock(root);
  try {
    const existing = chainedRows(root, { logRel });
    if (existing.length) return existing[0].entry;
    const state = stateHashes(root).map((row) => ({
      ...row,
      bytes: row.sha256 ? fs.readFileSync(path.join(root, row.path)).toString("base64") : null,
    }));
    const entry = makeEntry({ seq: 0, prev: null, op: "genesis", author, reason, changes: [], state, idempotencyKey: "genesis" });
    return appendHeld(root, entry, { logRel });
  } finally {
    releaseLock(root, lock);
  }
}

const stateMap = (rows) => new Map((rows || []).map((row) => [row.path, row.sha256]));
const show = (hash) => hash || "absent";

/**
 * Fold the chain in order. The first entry is the checkpoint. Each later entry applies its recorded changes
 * (before hash to after hash) to the state built so far. A hash that moved with no recorded change is rebuilt
 * only when a later recovery anchor attests that exact move; otherwise it is named as unexplained and the state
 * built from the recorded changes is kept. Nothing is guessed and no recorded state is adopted on trust.
 *
 * Returns { ok, problems, state, revisions, unexplained }: the rebuilt head state as {path: sha256}, every
 * revision in order, each with its own rebuilt state.
 */
const bufHash = (buf) => `sha256:${crypto.createHash("sha256").update(buf).digest("hex")}`;

export function replay(root, options = {}) {
  const logRel = options.logRel || LOG_REL;
  const rows = chainedRows(root, options);
  if (!rows.length) return { ok: false, problems: [`${logRel}: no chain yet. Fix: run node scripts/spine.mjs genesis once.`], state: {}, bytes: {}, revisions: [], unexplained: [], unverifiedIntermediate: [] };
  const problems = [];
  const unexplained = [];
  const unverifiedIntermediate = [];
  const attestations = new Map();
  for (const row of rows) for (const item of row.entry.attests || []) attestations.set(`${item.seq}:${item.path}`, item);

  /** Every change an entry names must land on the hash its own recorded state holds for that file. */
  const agree = (entry, line) => {
    for (const change of entry.changes || []) {
      if (state.get(change.path) !== change.after) problems.push(`${logRel}:${line}: seq ${entry.seq} says a change moved ${change.path} to ${show(change.after)}, but its recorded state holds ${show(state.get(change.path))}. Fix: the line was edited; restore it from git.`);
    }
  };

  const first = rows[0].entry;
  if (!Array.isArray(first.state) || !first.state.length) problems.push(`${logRel}:${rows[0].line}: the first entry (seq 0) records no state, so there is no checkpoint to fold from. Fix: restore it from git.`);
  if (first.op === "rebaseline") problems.push(`${logRel}:${rows[0].line}: seq 0 is a re-baseline, not a checkpoint. Fix: restore the log from git and mint a genesis.`);
  const state = stateMap(first.state);
  const byteState = new Map();
  for (const item of first.state || []) {
    if (typeof item.bytes === "string") {
      const buf = Buffer.from(item.bytes, "base64");
      if (bufHash(buf) !== item.sha256) problems.push(`${logRel}:${rows[0].line}: seq 0 checkpoint bytes for ${item.path} do not match ${show(item.sha256)}.`);
      else byteState.set(item.path, buf);
    } else if (item.git && item.sha256 !== null) {
      const blob = gitBlob(root, item.git, item.path);
      if (!blob || bufHash(blob) !== item.sha256) problems.push(`${logRel}:${rows[0].line}: seq 0 git ref ${item.git} for ${item.path} does not match ${show(item.sha256)}.`);
      else byteState.set(item.path, blob);
    }
  }
  agree(first, rows[0].line);
  const revisions = [{ seq: first.seq, id: first.id, op: first.op, at: first.at, state: Object.fromEntries(state), bytes: Object.fromEntries(byteState) }];

  for (const row of rows.slice(1)) {
    const entry = row.entry;
    const where = `${logRel}:${row.line}`;
    for (const change of entry.changes || []) {
      const held = state.get(change.path) ?? null;
      if (held !== change.before) problems.push(`${where}: seq ${entry.seq} says ${change.path} was ${show(change.before)} before the change, but the state built so far holds ${show(held)}. Fix: a line was edited or is out of order; restore it from git.`);
      if (change.after === null) {
        state.delete(change.path);
        byteState.delete(change.path);
      } else {
        state.set(change.path, change.after);
        if (typeof change.afterBytes === "string") {
          const buf = Buffer.from(change.afterBytes, "base64");
          if (bufHash(buf) !== change.after) problems.push(`${where}: seq ${entry.seq} payload bytes for ${change.path} do not match ${show(change.after)}.`);
          else byteState.set(change.path, buf);
        } else {
          byteState.delete(change.path);
        }
      }
    }
    const recorded = stateMap(entry.state);
    for (const rel of new Set([...state.keys(), ...recorded.keys()])) {
      const held = state.get(rel) ?? null;
      const now = recorded.get(rel) ?? null;
      if (held === now) continue;
      const item = attestations.get(`${entry.seq}:${rel}`);
      if (item && item.before === held && item.after === now) {
        if (item.status === "unverified-intermediate-rebaseline") {
          const later = entry.op === "rebaseline" && Number.isInteger(item.supersededBySeq) && item.supersededBySeq > entry.seq ? attestations.get(`${item.supersededBySeq}:${rel}`) : null;
          const laterBlob = later?.afterGit ? gitBlob(root, later.afterGit, rel) : null;
          if (!later || !laterBlob || bufHash(laterBlob) !== later.after) {
            problems.push(`${where}: seq ${entry.seq} unverified-intermediate-rebaseline for ${rel} has no valid superseding git attestation.`);
            continue;
          }
          unverifiedIntermediate.push({ seq: entry.seq, path: rel, before: held, after: now, supersededBySeq: item.supersededBySeq });
          if (now === null) state.delete(rel); else state.set(rel, now);
          byteState.delete(rel);
          continue;
        }
        if (now === null) {
          state.delete(rel);
          byteState.delete(rel);
        } else {
          state.set(rel, now);
          if (item.afterGit) {
            const blob = gitBlob(root, item.afterGit, rel);
            if (!blob || bufHash(blob) !== now) problems.push(`${where}: seq ${entry.seq} attestation ${item.afterGit} for ${rel} does not match ${show(now)}.`);
            else byteState.set(rel, blob);
          }
        }
        continue;
      }
      unexplained.push({ seq: entry.seq, line: row.line, path: rel, before: held, after: now });
    }
    if (entry.op === ANCHOR_OP) {
      for (const item of entry.state || []) {
        if (item.git && item.sha256 !== null) {
          const blob = gitBlob(root, item.git, item.path);
          if (!blob || bufHash(blob) !== item.sha256) problems.push(`${where}: anchor git ref ${item.git} for ${item.path} does not match ${show(item.sha256)}.`);
          else byteState.set(item.path, blob);
        }
      }
    }
    agree(entry, row.line);
    revisions.push({ seq: entry.seq, id: entry.id, op: entry.op, at: entry.at, state: Object.fromEntries(state), bytes: Object.fromEntries(byteState) });
  }
  for (const row of unexplained) problems.push(`${logRel}: seq ${row.seq}: ${row.path} moved from ${show(row.before)} to ${show(row.after)} with no recorded change and no attestation. Fix: restore the file, or attest the move in a recovery anchor with its git commit.`);
  return { ok: problems.length === 0, problems, state: Object.fromEntries(state), bytes: Object.fromEntries(byteState), revisions, unexplained, unverifiedIntermediate };
}

/** The rebuilt state at one revision: what the journal can prove each tracked file was at that point. */
export function revisionState(root, seq, options = {}) {
  const revisions = replay(root, options).revisions;
  const found = revisions.find((row) => row.seq === seq);
  if (!found) {
    const error = new Error(`no revision ${seq} in ${options.logRel || LOG_REL}. Fix: name a seq from 0 to ${revisions.length ? revisions.at(-1).seq : "none"}.`);
    error.exitCode = 1;
    throw error;
  }
  return found;
}

/** The reconstructed bytes at one revision for every tracked file backed by checkpoint, payload, or git. */
export function revisionBytes(root, seq, options = {}) {
  return revisionState(root, seq, options).bytes;
}

/** The audit history: every entry, chained or legacy, oldest first, with its line number. */
export function history(root, options = {}) {
  return readLog(root, options).map((row) => ({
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
export function verifyChain(root, options = {}) {
  const problems = [];
  const logRel = options.logRel || LOG_REL;
  const rows = chainedRows(root, options);
  if (!rows.length) {
    problems.push(`${logRel}: no chain yet. Fix: run node scripts/spine.mjs genesis once.`);
    return { ok: false, problems, count: 0 };
  }
  let prev = null;
  let seq = 0;
  for (const row of rows) {
    const { hash, ...body } = row.entry;
    const recomputed = hashOf(body);
    if (recomputed !== hash) problems.push(`${logRel}:${row.line}: hash does not recompute (recorded ${String(hash).slice(0, 19)}, from fields ${recomputed.slice(0, 19)}). Fix: the line was edited; restore it from git.`);
    if (row.entry.prev !== prev) problems.push(`${logRel}:${row.line}: prev is ${row.entry.prev || "empty"}, but the line before ends ${prev || "empty"}. Fix: a line is missing or out of order; restore it from git.`);
    if (row.entry.seq !== seq) problems.push(`${logRel}:${row.line}: seq is ${row.entry.seq}, expected ${seq}. Fix: restore the missing line.`);
    prev = hash;
    seq += 1;
  }
  return { ok: problems.length === 0, problems, count: rows.length };
}

/**
 * Compare the files on disk to the accepted state: the state the journal rebuilds from its recorded changes.
 * A difference means someone edited a tracked file by hand (or an unrecorded tool did), so the change has no
 * history. Names the file and both hashes. With no chain, no edit can be trusted.
 */
export function detectHandEdits(root, options = {}) {
  const folded = replay(root, options);
  if (!folded.revisions.length) return [{ path: options.logRel || LOG_REL, recorded: null, actual: null, why: "no chain yet, so no edit can be trusted. Fix: run node scripts/spine.mjs genesis." }];
  const accepted = new Map(Object.entries(folded.state));
  const problems = [];
  for (const row of stateHashes(root)) {
    const recorded = accepted.get(row.path) ?? null;
    if (recorded === row.sha256) {
      const expectedBytes = folded.bytes?.[row.path];
      if (Buffer.isBuffer(expectedBytes)) {
        const diskBytes = fs.readFileSync(path.join(root, row.path));
        if (Buffer.compare(expectedBytes, diskBytes) !== 0) {
          problems.push({ path: row.path, recorded, actual: row.sha256, why: "reconstructed bytes differ from disk" });
        }
      }
      continue;
    }
    const why = recorded === null ? "added outside the gate" : "changed outside the gate";
    problems.push({ path: row.path, recorded, actual: row.sha256, why });
  }
  for (const [rel, recorded] of accepted) {
    if (fs.existsSync(path.join(root, rel))) continue;
    problems.push({ path: rel, recorded, actual: null, why: "removed outside the gate" });
  }
  return problems;
}

/** The whole journal verdict: the hash links, the rebuilt state, and the files on disk against that state. */
export function verifyJournal(root, options = {}) {
  const chain = verifyChain(root, options);
  const folded = replay(root, options);
  const edits = detectHandEdits(root, options);
  const problems = [...chain.problems, ...folded.problems, ...edits.map((row) => `${row.path}: ${row.why}${row.recorded ? ` (recorded ${row.recorded.slice(0, 19)}, now ${String(row.actual).slice(0, 19)})` : ""}. Fix: restore the file from git, then run the change through core/store.mjs.`)];
  return { ok: problems.length === 0, problems, chain, replay: folded, handEdits: edits };
}

function restoreBytes(root, row) {
  const full = path.join(root, row.path);
  if (row.bytes === null) fs.rmSync(full, { force: true });
  else {
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, Buffer.from(row.bytes, "base64"));
  }
}

/**
 * Crash recovery for a caller that holds the lock. A pending marker whose change is in the log means the files and
 * the history both finished, so only the marker is removed. A marker whose change is not in the log means the
 * files were written and the history was not: every file is put back from the bytes the marker saved.
 */
export function recoverHeld(root) {
  const marker = path.join(root, PENDING_REL);
  if (!fs.existsSync(marker)) return { recovered: false };
  let pending;
  try {
    pending = JSON.parse(fs.readFileSync(marker, "utf8"));
  } catch (error) {
    const wrapped = new Error(`${PENDING_REL} cannot be read (${error.message}), so the interrupted change cannot be put back. Fix: restore the files it names from git, then delete the marker.`);
    wrapped.exitCode = 1;
    throw wrapped;
  }
  if (typeof pending.idempotencyKey !== "string" || !Array.isArray(pending.before)) {
    const wrapped = new Error(`${PENDING_REL} names no key or no list of saved files, so the interrupted change cannot be put back. Fix: restore the files from git, then delete the marker.`);
    wrapped.exitCode = 1;
    throw wrapped;
  }
  const logged = readLog(root).some((row) => row.entry.idempotencyKey === pending.idempotencyKey);
  if (logged) {
    fs.rmSync(marker, { force: true });
    return { recovered: false, note: "the log already holds this change" };
  }
  for (const row of pending.before) restoreBytes(root, row);
  fs.rmSync(marker, { force: true });
  return { recovered: true, idempotencyKey: pending.idempotencyKey, restored: pending.before.map((row) => row.path) };
}

/** Crash recovery for a caller that holds no lock: take the lock, recover, release it. */
export function recover(root) {
  const lock = acquireLock(root);
  try {
    return recoverHeld(root);
  } finally {
    releaseLock(root, lock);
  }
}

/** Write the marker that lets an interrupted change be put back, whole or not at all. The key is the journal entry's key. */
export function writePending(root, idempotencyKey, before) {
  const marker = path.join(root, PENDING_REL);
  fs.mkdirSync(path.dirname(marker), { recursive: true });
  const temp = `${marker}.tmp-${randomUUID()}`;
  fs.writeFileSync(temp, JSON.stringify({ idempotencyKey, before }));
  fs.renameSync(temp, marker);
}

export function clearPending(root) {
  fs.rmSync(path.join(root, PENDING_REL), { force: true });
}

function holderOf(file) {
  try {
    const holder = JSON.parse(fs.readFileSync(file, "utf8"));
    return Number.isInteger(holder.pid) ? holder : null;
  } catch {
    return null;
  }
}

function isRunning(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
}

function refusal(text) {
  const error = new Error(text);
  error.exitCode = 1;
  return error;
}

/**
 * Acquire the lock file. It is linked into place whole, so it is never seen half-written. A lock whose holder is
 * still running is never removed, whatever its age. A lock whose holder has stopped is stale: it is removed and the
 * take is tried once more. A lock that names no holder cannot be shown to be free, so it is left alone and named.
 */
export function acquireLock(root) {
  const file = path.join(root, LOCK_REL);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const holder = JSON.stringify({ pid: process.pid, at: new Date().toISOString() });
    const taken = (() => {
      const temp = `${file}.tmp-${process.pid}-${randomUUID()}`;
      fs.writeFileSync(temp, holder);
      try {
        fs.linkSync(temp, file);
        return true;
      } catch (error) {
        // A volume that cannot hard-link still gets a lock made in one exclusive create.
        if (["EPERM", "ENOTSUP", "EOPNOTSUPP", "EMLINK", "EXDEV"].includes(error.code)) {
          try {
            const fd = fs.openSync(file, "wx");
            fs.writeSync(fd, holder);
            fs.closeSync(fd);
            return true;
          } catch (fallback) {
            if (fallback.code !== "EEXIST") throw fallback;
          }
        } else if (error.code !== "EEXIST") throw error;
        return false;
      } finally {
        fs.rmSync(temp, { force: true });
      }
    })();
    if (taken) return file;
    const held = holderOf(file);
    if (held === null) throw refusal(`${LOCK_REL} is there but names no holder (pid), so it cannot be shown to be free. Fix: make sure no change is running, then delete logs/.story-mutations.lock.`);
    if (isRunning(held.pid)) throw refusal(`another change is in progress (${LOCK_REL}, pid ${held.pid}, since ${held.at}). Fix: wait for it, or stop that process. A running holder's lock is never taken over.`);
    fs.rmSync(file, { force: true });
  }
  throw refusal(`${LOCK_REL} could not be taken: another change took it between two tries. Fix: run the change again.`);
}

export function releaseLock(root, file = path.join(root, LOCK_REL)) {
  fs.rmSync(file, { force: true });
}

function gitBlob(root, commit, rel) {
  const env = { ...process.env };
  for (const key of ["GIT_DIR", "GIT_INDEX_FILE", "GIT_WORK_TREE", "GIT_PREFIX", "GIT_COMMON_DIR", "GIT_OBJECT_DIRECTORY"]) delete env[key];
  try {
    return execFileSync("git", ["show", `${commit}:${rel}`], { cwd: root, env, maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return null;
  }
}

/** The sha256 of a file as a commit holds it, or null when that commit does not hold the file. */
export function gitFileHash(root, commit, rel) {
  const blob = gitBlob(root, commit, rel);
  return blob ? `sha256:${crypto.createHash("sha256").update(blob).digest("hex")}` : null;
}

/** The first commit in `commits` whose bytes of a file hash to `sha256`, or null when none does. */
export function gitCommitHolding(root, commits, rel, sha256) {
  for (const commit of commits) if (gitFileHash(root, commit, rel) === sha256) return commit;
  return null;
}

/**
 * Establish a verified recovery anchor: one appended entry that attests the moves earlier entries made without
 * recording a change, and the files the journal starts tracking here. Every attestation must match a move the
 * journal itself recorded (the before and after hash of that seq), and the after bytes must be in git at the
 * commit named for them. Nothing is written over: the anchor is appended and every line before it is kept as is.
 *
 * attestations: [{ seq, path, afterCommit, beforeCommit? }]. register: [{ path, commit }].
 * commits: the commits, newest first, that may be named as the git evidence of a tracked file's current bytes.
 */
export function anchorRecovery(root, { author, reason, attestations = [], register = [], commits = [], logRel = LOG_REL }) {
  if (!author || !/^(agent|human|operator|system):[A-Za-z0-9._-]+$/.test(author)) throw refusal(`author "${author || ""}" must be agent:<name> or human:<name>. Fix: name who established the anchor.`);
  if (!reason || !String(reason).trim()) throw refusal("reason is empty. Fix: say why the anchor is needed.");
  const lock = acquireLock(root);
  try {
    const chain = verifyChain(root, { logRel });
    if (!chain.ok) throw refusal([`${logRel}: the chain is broken, so no anchor can be built on it.`, ...chain.problems].join("\n"));
    const rows = chainedRows(root, { logRel });
    const bySeq = new Map(rows.map((r) => [r.entry.seq, r.entry]));
    const folded = replay(root, { logRel });
    const wanted = new Map(attestations.map((row) => [`${row.seq}:${row.path}`, row]));
    const attests = [];
    const resolvedByPath = new Map();
    for (const move of folded.unexplained) {
      if (resolvedByPath.get(move.path)?.after === move.after) continue;
      const row = wanted.get(`${move.seq}:${move.path}`);
      if (!row) throw refusal(`seq ${move.seq} moved ${move.path} with no recorded change, and no attestation names it. Fix: attest it with the commit that holds its bytes, or restore the file.`);
      if (row.unverifiedIntermediate) {
        const entry = bySeq.get(move.seq);
        if (!entry || entry.op !== "rebaseline") throw refusal(`seq ${move.seq}: unverifiedIntermediate is only allowed for a rebaseline entry.`);
        const later = Number.isInteger(row.supersededBySeq) && row.supersededBySeq > move.seq ? wanted.get(`${row.supersededBySeq}:${move.path}`) : null;
        if (!later || !later.afterCommit) throw refusal(`seq ${move.seq}: ${move.path} unverifiedIntermediate requires a superseding attestation with a verified afterCommit.`);
        attests.push({ seq: move.seq, path: move.path, before: move.before, after: move.after, beforeGit: null, afterGit: null, status: "unverified-intermediate-rebaseline", supersededBySeq: row.supersededBySeq });
        resolvedByPath.set(move.path, { seq: move.seq, after: move.after });
        wanted.delete(`${move.seq}:${move.path}`);
        continue;
      }
      const expectedBefore = resolvedByPath.has(move.path) ? resolvedByPath.get(move.path).after : move.before;
      const after = gitFileHash(root, row.afterCommit, move.path);
      if (after !== move.after) throw refusal(`seq ${move.seq}: ${move.path} at ${row.afterCommit} hashes to ${show(after)}, but the journal recorded ${show(move.after)}. Fix: name the commit that holds those bytes.`);
      const before = row.beforeCommit ? gitFileHash(root, row.beforeCommit, move.path) : null;
      if (row.beforeCommit && before !== expectedBefore) throw refusal(`seq ${move.seq}: ${move.path} at ${row.beforeCommit} hashes to ${show(before)}, but the journal recorded ${show(expectedBefore)}. Fix: name the commit that holds those bytes.`);
      attests.push({ seq: move.seq, path: move.path, before: expectedBefore, after: move.after, beforeGit: row.beforeCommit || null, afterGit: row.afterCommit });
      resolvedByPath.set(move.path, { seq: move.seq, after: move.after });
      wanted.delete(`${move.seq}:${move.path}`);
    }
    if (wanted.size) throw refusal(`an attestation names a move the journal does not hold: ${[...wanted.keys()].join(", ")}. Fix: attest only the moves replay reports as unexplained.`);

    const anchorSeq = rows.length;
    const accepted = new Map(Object.entries(folded.state));
    for (const item of attests) {
      if (item.after === null) accepted.delete(item.path); else accepted.set(item.path, item.after);
    }
    const state = [];
    for (const row of stateHashes(root)) {
      if (row.sha256 === (accepted.get(row.path) ?? null)) {
        const git = row.sha256 === null ? null : gitCommitHolding(root, commits, row.path, row.sha256);
        if (row.sha256 !== null && !git) throw refusal(`${row.path} on disk (${show(row.sha256)}) is not verified in any named git commit. Fix: an anchor must bind verified Git evidence, never bless unverified disk changes.`);
        state.push({ path: row.path, sha256: row.sha256, git });
        continue;
      }
      const added = register.find((item) => item.path === row.path && item.commit === gitCommitHolding(root, [item.commit], row.path, row.sha256));
      if (!added) throw refusal(`${row.path} on disk hashes to ${show(row.sha256)}, which is neither the accepted state (${show(accepted.get(row.path))}) nor a file registered with the commit that holds its bytes. Fix: restore the file, or register it with that commit.`);
      state.push({ path: row.path, sha256: row.sha256, git: added.commit });
      attests.push({ seq: anchorSeq, path: row.path, before: null, after: row.sha256, beforeGit: null, afterGit: added.commit });
    }
    const entry = makeEntry({ seq: anchorSeq, prev: tailHash(rows), op: ANCHOR_OP, author, reason, changes: [], state, idempotencyKey: `recovery-anchor-${anchorSeq}`, attests });
    return appendHeld(root, entry, { logRel });
  } finally {
    releaseLock(root, lock);
  }
}
