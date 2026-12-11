/**
 * store.mjs: the one boundary every change to canon, a record or a story record goes through.
 *
 * What this is: a small transaction. Stage the bytes, run the checks that cannot be skipped, append one history
 *   line, or put every byte back.
 * Why it exists: a second write path is how the last three-spine mess happened. One door makes "no bypass" true.
 * How to use it: import { applyMutation, applyProposal, readAuthority } from "../core/store.mjs".
 * Next step: run node scripts/gates/g24-props.mjs after a prop change, then node scripts/spine.mjs journal-verify.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { randomUUID } from "node:crypto";
import { fileHash, hashOf } from "./hash.mjs";
import { open as openSpine } from "./spine.mjs";
import { loadCanon } from "./canon.mjs";
import { checkRegistry } from "./registry.mjs";
import {
  acquireLock, anchorRecovery, appendHeld, authorityFiles, chainedRows, clearPending, isRecordPath, isStoryRecord,
  LOG_REL, makeEntry, recoverHeld, releaseLock, replay, stateHashes, tailHash, writePending,
} from "./journal.mjs";
import { buildReceipt, outputRow, writeReceipt } from "./receipts.mjs";
import { run as knowledgeGate } from "../scripts/gates/g23-knowledge.mjs";
import { run as propsGate } from "../scripts/gates/g24-props.mjs";
import { run as proposalsGate } from "../scripts/gates/g25-proposals.mjs";
import { run as worldGate } from "../scripts/gates/g26-world.mjs";
import { run as factsGate } from "../scripts/gates/g27-facts.mjs";
import { schemaProblems } from "../scripts/gates/record-gate-lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRIPTS = path.resolve(HERE, "..", "scripts");
const ALLOWED_EXT = new Set([".json", ".md"]);
const NEVER = ["node_modules", ".git"];
const AUTHOR = /^(agent|human|operator|system):[A-Za-z0-9._-]+$/;
const RECORD_SCHEMA = {
  "registry/props.json": "props",
  "registry/facts.json": "facts",
  "registry/timeline.json": "timeline",
};
const show = (hash) => hash || "absent";
const short = (hash) => String(hash).slice(0, 19);
const toPosix = (value) => value.split(path.sep).join("/");

/** Refuse any path that leaves the repo, hides in a dot folder, is not a record file, or runs through a link. */
export function assertInside(root, rel) {
  const full = path.resolve(root, rel);
  const inside = full === path.resolve(root) || full.startsWith(path.resolve(root) + path.sep);
  if (!inside) throw new StoreError(`${rel} is outside the repo. Fix: name a file inside ${root}.`);
  const parts = path.relative(root, full).split(path.sep);
  if (parts.some((part) => part.startsWith("."))) throw new StoreError(`${rel} is in a hidden folder. Fix: records are not hidden files.`);
  if (parts.some((part) => NEVER.includes(part))) throw new StoreError(`${rel} is in ${parts.join("/")}. Fix: that folder is never a record.`);
  if (!ALLOWED_EXT.has(path.extname(full))) throw new StoreError(`${rel} is not a .json or .md file. Fix: the store writes records only.`);
  // A link in the path would send the bytes somewhere else: every part that exists must be a real file or folder.
  let at = path.resolve(root);
  for (const part of parts) {
    at = path.join(at, part);
    if (!fs.existsSync(at)) continue;
    if (fs.lstatSync(at).isSymbolicLink()) throw new StoreError(`${rel} runs through a link (${toPosix(path.relative(root, at))}). Fix: the store writes real files only; replace the link with the file.`);
  }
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

/** The kind of file a path names, or null when no registered target matches it. */
export function targetKind(root, rel, story = null) {
  if (rel === "canon/CANON.md") return "canon";
  if (rel === "character-registry.json") return "registry";
  if (isRecordPath(rel)) return "record";
  if (isStoryRecord(root, rel) || (story?.files || []).includes(rel)) return "story";
  return null;
}

/** The story folder a story record sits in: the folder that holds its scenes.json. */
function storyFolderOf(root, full) {
  for (let dir = path.dirname(full); dir.startsWith(path.resolve(root)); dir = path.dirname(dir)) {
    if (fs.existsSync(path.join(dir, "scenes.json"))) return dir;
  }
  return path.dirname(full);
}

function recordType(rel) {
  if (RECORD_SCHEMA[rel]) return RECORD_SCHEMA[rel];
  if (/^registry\/knowledge\/[^/]+\.json$/.test(rel)) return "knowledge";
  if (/^registry\/world\/[^/]+\/v[0-9]+\.json$/.test(rel)) return "world-entry";
  return null;
}

/**
 * The checks that run on every change, whatever the caller passes in. Each kind of file has its own rule. A caller
 * can add problems; it cannot take these away.
 */
async function mandatoryProblems(root, plan, story) {
  const problems = [];
  const kinds = new Set(plan.map((row) => row.kind));
  const spineOf = () => {
    try {
      return openSpine(root);
    } catch (error) {
      problems.push(`the spine cannot be opened after this change: ${error.message}`);
      return null;
    }
  };
  if (kinds.has("canon")) for (const problem of loadCanon(root).problems) problems.push(`canon/CANON.md: ${problem}`);
  if (kinds.has("registry")) {
    const spine = spineOf();
    if (spine) for (const failure of checkRegistry(spine.registry).failures) problems.push(`character-registry.json: ${failure}`);
  }
  if (kinds.has("record")) {
    const spine = spineOf();
    if (spine) {
      for (const row of plan.filter((item) => item.kind === "record")) {
        const type = recordType(row.path);
        if (!type) continue;
        let record;
        try {
          record = JSON.parse(fs.readFileSync(row.full, "utf8"));
        } catch (error) {
          problems.push(`${row.path} is not valid JSON after this change: ${error.message}`);
          continue;
        }
        for (const problem of schemaProblems(record, type)) problems.push(`${row.path}: ${problem}`);
      }
      // A record can depend on another (a knowledge file names a fact), so every record gate whose input is here runs.
      const has = (rel) => fs.existsSync(path.join(root, rel));
      const gates = [
        [knowledgeGate, has("registry/facts.json") && has("registry/knowledge")],
        [propsGate, has("registry/props.json")],
        [proposalsGate, true],
        [worldGate, has("registry/world")],
        [factsGate, has("registry/facts.json")],
      ];
      for (const [gate, ready] of gates) {
        if (ready) for (const problem of gate(spine).problems) problems.push(problem);
      }
    }
  }
  if (kinds.has("story")) {
    const { loadStory, buildStory } = await import(pathToFileURL(path.join(SCRIPTS, "story.mjs")).href);
    const folders = new Set(plan.filter((row) => row.kind === "story" && !(story?.files || []).includes(row.path)).map((row) => storyFolderOf(root, row.full)));
    for (const dir of folders) {
      const shown = toPosix(path.relative(root, dir)) || ".";
      let loaded;
      try {
        loaded = loadStory(dir, story?.registry ? { registry: story.registry } : {});
      } catch (error) {
        problems.push(`${shown} does not load after this change: ${[...(error.problems || [error.message])].join("; ")}`);
        continue;
      }
      if (story?.rebuild) buildStory(loaded);
      const passthrough = story?.registry ? ["--registry", story.registry] : [];
      const check = spawnSync(process.execPath, [path.join(SCRIPTS, "story.mjs"), "check", dir, ...passthrough], { encoding: "utf8" });
      if (check.status !== 0) for (const line of `${check.stdout}${check.stderr}`.trim().split("\n").filter(Boolean)) problems.push(line);
    }
    if (story?.layout) {
      const { loadLayoutStory, layoutStructure } = await import(pathToFileURL(path.join(SCRIPTS, "mutate.mjs")).href);
      try {
        for (const problem of layoutStructure(loadLayoutStory(story.layout))) problems.push(problem);
      } catch (error) {
        for (const line of [...(error.problems || [error.message])]) problems.push(line);
      }
    }
  }
  return problems;
}

/** Every file a change may republish in the derived folder, as it is now. */
function snapshotDerived(derived) {
  const dir = path.resolve(derived.dir);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((name) => name.endsWith(derived.suffix)).map((name) => ({ full: path.join(dir, name), bytes: fs.readFileSync(path.join(dir, name)) }));
}

/** Put the derived folder back: every saved file as it was, and no file the change built. */
function restoreDerived(derived, saved) {
  for (const row of saved) fs.writeFileSync(row.full, row.bytes);
  if (derived && fs.existsSync(derived.dir)) {
    const kept = new Set(saved.map((row) => row.full));
    for (const name of fs.readdirSync(derived.dir)) {
      const full = path.join(derived.dir, name);
      if (name.endsWith(derived.suffix) && !kept.has(full)) fs.rmSync(full, { force: true });
    }
  }
}

/**
 * One governed change. Returns {status:"applied", entry, changed} or {status:"already-applied"} or throws
 * with a named reason.
 *
 * changes: [{ path, bytes | value }]. Every path must be a registered target: canon/CANON.md,
 * character-registry.json, a record under registry/, or the record file of a story.
 * verify(spine) is optional and can only add problems; the checks for each kind of file always run.
 * story names the files a layout story keeps when their names are not the folder shapes: { layout, files, logRel }.
 * derived names a folder of built output the change republishes: { dir, suffix }. It is never recorded as history.
 * view holds the fields a legacy reader of the log line expects; they are written on the same chained line.
 */
export async function applyMutation({ root, op, author, reason, changes, verify = null, idempotencyKey = null, story = null, derived = null, view = null }) {
  if (!author || !AUTHOR.test(author)) throw new StoreError(`author "${author || ""}" must be agent:<name> or human:<name>. Fix: name who made the change.`);
  if (!reason || !String(reason).trim()) throw new StoreError("reason is empty. Fix: say why this change is needed.");
  if (!Array.isArray(changes) || !changes.length) throw new StoreError("no changes. Fix: name at least one file.");
  const logRel = story?.logRel || LOG_REL;

  const lock = acquireLock(root);
  let pendingWritten = false;
  let published = false;
  const staged = [];
  let saved = [];
  let built = [];
  const derivedDir = derived ? { dir: path.resolve(root, derived.dir), suffix: derived.suffix } : null;
  try {
    recoverHeld(root);
    const rows = chainedRows(root, { logRel });
    const already = idempotencyKey && rows.find((row) => row.entry.idempotencyKey === idempotencyKey);
    if (already) return { status: "already-applied", entry: already.entry, changed: [] };

    const plan = changes.map((change) => {
      const rel = toPosix(change.path);
      const full = assertInside(root, rel);
      const kind = targetKind(root, rel, story);
      if (!kind) throw new StoreError(`${rel} is not a file this store may write. The store writes canon/CANON.md, character-registry.json, a record under registry/, or the record file of a story. Fix: change that file with the tool that owns it.`);
      const exists = fs.existsSync(full);
      if (exists && !fs.statSync(full).isFile()) throw new StoreError(`${rel} is not a plain file. Fix: the store writes files only.`);
      const after = change.bytes !== undefined ? (Buffer.isBuffer(change.bytes) ? change.bytes : Buffer.from(String(change.bytes))) : Buffer.from(`${JSON.stringify(change.value, null, 2)}\n`);
      return { path: rel, kind, full, bytes: exists ? fs.readFileSync(full) : null, before: exists ? fileHash(full, fs) : null, after };
    });

    const tracked = [...new Set([...authorityFiles(root, { logRel }), ...(story?.files || [])])].sort();
    // Full-state freshness: every tracked file on disk must equal the state the journal rebuilds. A file this
    // change names is written on top of its accepted bytes; any other difference is a hand edit and stops the change.
    const folded = replay(root, { logRel });
    if (folded.revisions.length) {
      if (!folded.ok) throw new StoreError([...folded.problems, "the journal cannot be rebuilt, so no change can be accepted on top of it"].join("\n"));
      const accepted = new Map(Object.entries(folded.state));
      for (const row of stateHashes(root, tracked)) {
        if (accepted.get(row.path) === row.sha256) continue;
        throw new StoreError(`${row.path} changed outside the gate (accepted ${short(accepted.get(row.path))}, now ${short(row.sha256)}). Fix: restore it from git, then run the change you want through this store so it is recorded.`);
      }
    }

    const key = idempotencyKey || `mut-${randomUUID()}`;
    saved = plan.map((row) => ({ full: row.full, bytes: row.bytes }));
    built = derivedDir ? snapshotDerived(derivedDir) : [];
    // The marker is written before any file moves, with the key the journal entry will carry.
    writePending(root, key, saved.map((row) => ({ path: toPosix(path.relative(root, row.full)), bytes: row.bytes ? row.bytes.toString("base64") : null })));
    pendingWritten = true;

    // Stage every file beside its target first, then move each one into place.
    for (const row of plan) {
      fs.mkdirSync(path.dirname(row.full), { recursive: true });
      const temp = `${row.full}.stage-${randomUUID()}`;
      fs.writeFileSync(temp, row.after);
      staged.push({ temp, full: row.full });
    }
    published = true;
    for (const row of staged) fs.renameSync(row.temp, row.full);
    staged.length = 0;

    let problems = await mandatoryProblems(root, plan, story);
    if (verify) {
      let extra;
      try {
        const spine = (() => { try { return openSpine(root); } catch { return null; } })();
        extra = (await verify(spine)) || [];
      } catch (error) {
        extra = [`the caller's check failed: ${error.message}`];
      }
      problems = [...problems, ...extra.map(String)];
    }
    if (problems.length) throw new StoreError([...problems, "the change was refused, so every file was put back"].join("\n"));

    const entry = makeEntry({
      seq: rows.length,
      prev: tailHash(rows),
      op,
      author,
      reason,
      changes: plan.map((row) => ({ path: row.path, before: row.before, after: fileHash(row.full, fs), afterBytes: row.after ? row.after.toString("base64") : null })),
      state: stateHashes(root, tracked),
      idempotencyKey: key,
      view,
    });
    appendHeld(root, entry, { logRel });
    clearPending(root);
    pendingWritten = false;
    return { status: "applied", entry, changed: [...new Set(plan.map((row) => row.path))] };
  } catch (error) {
    for (const row of staged) fs.rmSync(row.temp, { force: true });
    if (published) {
      for (const row of saved) {
        if (row.bytes === null) fs.rmSync(row.full, { force: true });
        else fs.writeFileSync(row.full, row.bytes);
      }
      if (derivedDir) restoreDerived(derivedDir, built);
    }
    if (pendingWritten) clearPending(root);
    if (error instanceof StoreError) throw error;
    throw new StoreError(`${error.message}. Fix: every file was put back; correct the problem and run again.`);
  } finally {
    releaseLock(root, lock);
  }
}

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

/** Every file the store may touch and the journal tracks, for a caller that wants to show the set. */
export function guardedFiles(root) {
  return authorityFiles(root);
}

/** Establish a verified recovery anchor. core/journal.mjs says what each attestation must prove. */
export function anchor(root, options) {
  return anchorRecovery(root, options);
}
