/**
 * store.mjs: the one boundary every change to canon or a story record goes through.
 *
 * What this is: a small transaction. Stage the bytes, run the checks, append one history line, or put every byte back.
 * Why it exists: a second write path is how the last three-spine mess happened. One door makes "no bypass" true.
 * How to use it: import { applyMutation, applyProposal, readAuthority } from "../core/store.mjs".
 * Next step: run node scripts/gates/g24-props.mjs after a prop change, then node scripts/gates/g29-journal.mjs.
 */
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileHash, hashOf } from "./hash.mjs";
import { open as openSpine } from "./spine.mjs";
import { appendEntry, acquireLock, makeEntry, readLog, recover, releaseLock, stateHashes, tailHash, PENDING_REL, authorityFiles, LOG_REL } from "./journal.mjs";
import { buildReceipt, outputRow, writeReceipt } from "./receipts.mjs";

const ALLOWED_EXT = new Set([".json", ".md"]);
const NEVER = ["node_modules", ".git"];

/** Refuse any path that leaves the repo, hides in a dot folder, or is not a record file. */
export function assertInside(root, rel) {
  const full = path.resolve(root, rel);
  const inside = full === path.resolve(root) || full.startsWith(path.resolve(root) + path.sep);
  if (!inside) throw new StoreError(`${rel} is outside the repo. Fix: name a file inside ${root}.`);
  const parts = path.relative(root, full).split(path.sep);
  if (parts.some((part) => part.startsWith("."))) throw new StoreError(`${rel} is in a hidden folder. Fix: records are not hidden files.`);
  if (parts.some((part) => NEVER.includes(part))) throw new StoreError(`${rel} is in ${parts.join("/")}. Fix: that folder is never a record.`);
  if (!ALLOWED_EXT.has(path.extname(full))) throw new StoreError(`${rel} is not a .json or .md file. Fix: the store writes records only.`);
  return full;
}

export class StoreError extends Error {
  constructor(message) {
    super(message);
    this.exitCode = 1;
  }
}

/** Read an authority file, fail closed when it is missing. */
export function readAuthority(root, rel) {
  const full = assertInside(root, rel);
  if (!fs.existsSync(full)) throw new StoreError(`${rel}: file missing. Fix: restore it, or point --root at the repo that holds it.`);
  return JSON.parse(fs.readFileSync(full, "utf8"));
}

/** Write bytes by staging then renaming, so a crash leaves either the old file or the new one, never half of each. */
export function writeAtomic(root, writes) {
  const plan = writes.map(({ path: rel, bytes }) => ({ rel, full: assertInside(root, rel), bytes }));
  const saved = plan.map((row) => ({ rel: row.rel, bytes: fs.existsSync(row.full) ? fs.readFileSync(row.full) : null }));
  const staged = [];
  try {
    for (const row of plan) {
      fs.mkdirSync(path.dirname(row.full), { recursive: true });
      const temp = `${row.full}.stage-${randomUUID()}`;
      fs.writeFileSync(temp, row.bytes);
      staged.push({ temp, full: row.full });
    }
    for (const row of staged) fs.renameSync(row.temp, row.full);
  } catch (error) {
    for (const row of staged) fs.rmSync(row.temp, { force: true });
    restore(root, saved);
    throw new StoreError(`${error.message}. Fix: every file was put back; correct the problem and run again.`);
  }
  return { restore: () => restore(root, saved) };
}

function restore(root, saved) {
  for (const row of saved) {
    const full = path.join(root, row.rel);
    if (row.bytes === null) fs.rmSync(full, { force: true });
    else fs.writeFileSync(full, row.bytes);
  }
}

/**
 * One governed change. Returns {status:"applied", entry} or throws with a named reason.
 * verify(spine) must return an array of problems; an empty list means the change may stand.
 */
export async function applyMutation({ root, op, author, reason, changes, verify, idempotencyKey = null, allowHandEdit = false }) {
  if (!author || !/^(agent|human|operator|system):[A-Za-z0-9._-]+$/.test(author)) {
    throw new StoreError(`author "${author || ""}" must be agent:<name> or human:<name>. Fix: name who made the change.`);
  }
  if (!reason || !String(reason).trim()) throw new StoreError("reason is empty. Fix: say why this change is needed.");
  if (!Array.isArray(changes) || !changes.length) throw new StoreError("no changes. Fix: name at least one file.");

  recover(root);
  const lock = acquireLock(root);
  try {
    const currentRows = stateHashes(root);
    const recorded = new Map(currentRows.map((row) => [row.path, row.sha256]));
    const before = changes.map((change) => {
      const full = assertInside(root, change.path);
      const exists = fs.existsSync(full);
      return {
        path: change.path,
        full,
        bytes: exists ? fs.readFileSync(full) : null,
        beforeHash: exists ? fileHash(full, fs) : null,
        after: change.bytes !== undefined ? Buffer.isBuffer(change.bytes) ? change.bytes : Buffer.from(String(change.bytes)) : Buffer.from(`${JSON.stringify(change.value, null, 2)}\n`),
      };
    });

    if (!allowHandEdit) {
      for (const row of before) {
        if (recorded.has(row.path) && recorded.get(row.path) !== row.beforeHash) {
          throw new StoreError(`${row.path} changed outside the gate (recorded ${String(recorded.get(row.path)).slice(0, 19)}, now ${String(row.beforeHash).slice(0, 19)}). Fix: restore it from git, or run the recorded change through this store.`);
        }
      }
    }

    const marker = path.join(root, PENDING_REL);
    fs.mkdirSync(path.dirname(marker), { recursive: true });
    fs.writeFileSync(marker, JSON.stringify({
      idempotencyKey: idempotencyKey || `mut-${randomUUID()}`,
      before: before.map((row) => ({ path: row.path, bytes: row.bytes ? row.bytes.toString("base64") : null })),
    }));

    const transaction = writeAtomic(root, before.map((row) => ({ path: row.path, bytes: row.after })));
    let problems;
    try {
      problems = (await verify(openSpine(root))) || [];
    } catch (error) {
      problems = [error.message];
    }
    if (problems.length) {
      transaction.restore();
      fs.rmSync(marker, { force: true });
      throw new StoreError([...problems, "the change was refused, so every file was put back"].join("\n"));
    }

    const afterRows = stateHashes(root);
    const rows = readLog(root);
    const already = idempotencyKey && rows.find((row) => row.entry.idempotencyKey === idempotencyKey);
    if (already) {
      transaction.restore();
      fs.rmSync(marker, { force: true });
      return { status: "already-applied", entry: already.entry };
    }
    const entry = makeEntry({
      seq: rows.filter((row) => row.entry.schema === "continuity/journal@1").length,
      prev: tailHash(rows),
      op,
      author,
      reason,
      changes: before.map((row) => ({
        path: row.path,
        before: row.beforeHash,
        after: fileHash(row.full, fs),
      })),
      state: afterRows,
      idempotencyKey,
    });
    fs.appendFileSync(path.join(root, LOG_REL), `${JSON.stringify(entry)}\n`);
    fs.rmSync(marker, { force: true });
    return { status: "applied", entry };
  } finally {
    releaseLock(root, lock);
  }
}

// Journal reads are imported once at the top: no lazy import, no second copy of the chain rule.

/** The current canonical hash of canon, for a proposal's builtOn check. */
export function canonHash(root) {
  return hashOf({ entries: JSON.parse(fs.readFileSync(path.join(root, "canon", "CANON.md"), "utf8").match(/```json canon-data\r?\n([\s\S]*?)```/)[1]).entries });
}

/**
 * Apply one approved proposal. Refuses a pending proposal (not approved) and a stale one (built on another canon).
 * The op is read from the proposal; only record ops are applied, and canon is never written by a proposal.
 */
export async function applyProposal({ root, proposal, verify }) {
  const { validate } = await import("./registry.mjs");
  const schema = JSON.parse(fs.readFileSync(path.join(root, "schemas", "continuity", "proposal.v1.schema.json"), "utf8"));
  const base = JSON.parse(fs.readFileSync(path.join(root, "schemas", "continuity", "base.v1.schema.json"), "utf8"));
  const problems = [...validate(base, proposal, "$"), ...validate(schema, proposal, "$")];
  if (problems.length) throw new StoreError(`proposal ${proposal.id}: ${problems.join("; ")}`);
  if (proposal.status !== "approved") throw new StoreError(`proposal ${proposal.id} is ${proposal.status}, not approved. Fix: an approval is the only path to canon.`);
  const current = canonHash(root);
  if (proposal.builtOn.canonHash !== current) {
    throw new StoreError(`proposal ${proposal.id} is stale: built on ${proposal.builtOn.canonHash.slice(0, 19)}, canon is now ${current.slice(0, 19)}. Fix: build a new proposal against current canon.`);
  }
  if (!proposal.target.registry.startsWith("registry/")) {
    throw new StoreError(`proposal ${proposal.id} targets ${proposal.target.registry}. Fix: a proposal writes a record under registry/, never canon.`);
  }
  const record = readAuthority(root, proposal.target.registry);
  const next = structuredClone(record);
  const applied = setRecordPath(next, proposal.target.record, proposal.payload);
  if (!applied) throw new StoreError(`proposal ${proposal.id}: target record ${proposal.target.record} was not found. Fix: name an existing record path.`);
  const result = await applyMutation({
    root,
    op: proposal.op,
    author: proposal.approval?.author || "human:owner",
    reason: proposal.rationale,
    changes: [{ path: proposal.target.registry, value: next }],
    verify,
    idempotencyKey: proposal.id,
  });
  if (result.status === "already-applied") return result;
  const spine = openSpine(root);
  const receipt = buildReceipt({ command: "proposal", root, spine, gates: [{ id: "mutation", status: "pass" }], outputs: [outputRow(root, proposal.target.registry)] });
  receipt.proposal = proposal.id;
  const receiptFile = writeReceipt(root, receipt);
  return { ...result, receipt: receipt.runId, receiptFile };
}

/** Set a dotted record path such as "props[id=brass-key].state". Returns false when the record is not found. */
export function setRecordPath(record, recordPath, payload) {
  const [collection, ...rest] = recordPath.split(".");
  const target = matchCollection(record, collection);
  if (target === undefined) return false;
  const field = rest.join(".");
  if (!field) return false;
  if (Array.isArray(target)) {
    const id = (collection.match(/\[id=([^\]]+)\]/) || [])[1];
    const item = target.find((row) => row && row.id === id);
    if (!item) return false;
    Object.assign(item, payload);
    return true;
  }
  return false;
}

function matchCollection(record, collection) {
  const key = collection.replace(/\[.*$/, "");
  return Array.isArray(record[key]) ? record[key] : undefined;
}

/** Every authority file the store may touch, for a caller that wants to show the set. */
export function guardedFiles(root) {
  return authorityFiles(root);
}
