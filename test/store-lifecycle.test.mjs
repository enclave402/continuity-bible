// What this is: the store lifecycle test. One prop reads, composes, proposes, refuses, writes, gates, replays and receipts.
// Why it exists: the spine is real only if one prop walks the whole road. Every refusal must be shown, not promised.
// How to use it: node --test test/store-lifecycle.test.mjs (also part of npm run verify).
// Next step: when the store gains a rule, add a case that shows the rule refusing first.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { open, readProps, readFacts, requireAsOf, MAX_AS_OF } from "../core/spine.mjs";
import { composeEntry, composeAll } from "../core/compose.mjs";
import { hashOf } from "../core/hash.mjs";
import { applyMutation, applyProposal, canonHash, StoreError } from "../core/store.mjs";
import { ensureGenesis, verifyChain, detectHandEdits, readLog, replay, revisionBytes, anchorRecovery, acquireLock, releaseLock, recover, PENDING_REL, LOG_REL, LOCK_REL } from "../core/journal.mjs";
import { latestReceipt } from "../core/receipts.mjs";
import { run as propsGate } from "../scripts/gates/g24-props.mjs";

const TMP = fs.realpathSync(os.tmpdir());
const COPY = ["canon", "registry", "schemas", "core", "scripts", "examples/story", "gaps", "character-registry.json", "package.json"];

function freshRepo() {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(TMP, "spine-life-")));
  for (const rel of COPY) fs.cpSync(rel, path.join(dir, rel), { recursive: true });
  ensureGenesis(dir);
  return dir;
}

function proposalFor(dir, overrides = {}) {
  return {
    schema: "continuity/proposal@1",
    schemaVersion: 1,
    id: "prop.brass-key-held",
    op: "prop.state.change",
    target: { registry: "registry/props.json", record: "props[id=brass-key].state" },
    payload: { state: "stored" },
    rationale: "Morgan leaves the key on its nail, so the record must say stored, not held.",
    evidence: [{ path: "examples/story/scenes.json", lines: "77-97" }],
    builtOn: { canonHash: canonHash(dir) },
    status: "approved",
    approval: { author: "human:owner", at: "2026-12-11" },
    ...overrides,
  };
}

const verifyProps = async (spine) => propsGate(spine).problems;

test("asOf read refuses without a point, then returns only what was known at that point", () => {
  const dir = freshRepo();
  assert.throws(() => readFacts(dir, {}), /asOf is required/);
  assert.throws(() => requireAsOf("facts", { chapter: 1 }), /asOf is required/);
  const early = readFacts(dir, { asOf: { chapter: 0, scene: 0 } }).facts;
  assert.equal(early.length, 0);
  const atOne = readFacts(dir, { asOf: { chapter: 1, scene: 1 } }).facts;
  assert.equal(atOne.length, 1);
  assert.equal(readProps(dir, { asOf: MAX_AS_OF }).props.length, 2);
});

test("composition is deterministic and agrees with a second fresh read", () => {
  const dir = freshRepo();
  const a = hashOf(composeAll({ spine: open(dir) }));
  const b = hashOf(composeAll({ spine: open(dir) }));
  assert.equal(a, b);
  const bundle = composeEntry({ id: "INV-024", spine: open(dir) });
  assert.equal(bundle.id, "INV-024");
  assert.match(bundle.inputHash, /^sha256:[0-9a-f]{64}$/);
});

test("a pending proposal is refused, and a stale one is refused with both hashes", async () => {
  const dir = freshRepo();
  await assert.rejects(applyProposal({ root: dir, proposal: proposalFor(dir, { status: "pending" }), verify: verifyProps }), /not approved/);
  const stale = proposalFor(dir, { builtOn: { canonHash: "sha256:" + "0".repeat(64) } });
  await assert.rejects(applyProposal({ root: dir, proposal: stale, verify: verifyProps }), /stale/);
  assert.equal(readLog(dir).filter((row) => row.entry.op !== "genesis").length, 0);
});

test("a proposal that names canon is refused: proposals never write canon", async () => {
  const dir = freshRepo();
  const bad = proposalFor(dir, { target: { registry: "canon/CANON.md", record: "x" } });
  await assert.rejects(applyProposal({ root: dir, proposal: bad, verify: verifyProps }), /registry\//);
});

test("a valid approved proposal writes, passes G24, chains the journal, replays and mints a receipt", async () => {
  const dir = freshRepo();
  const result = await applyProposal({ root: dir, proposal: proposalFor(dir), verify: verifyProps });
  assert.equal(result.status, "applied");
  const record = JSON.parse(fs.readFileSync(path.join(dir, "registry", "props.json"), "utf8"));
  assert.equal(record.props.find((row) => row.id === "brass-key").state, "stored");
  assert.deepEqual(propsGate(open(dir)).problems, []);
  const chain = verifyChain(dir);
  assert.equal(chain.ok, true);
  assert.equal(chain.count, 2);
  assert.equal(replay(dir).ok, true);
  assert.equal(replay(dir).revisions.length, 2);
  const receipt = latestReceipt(dir);
  assert.equal(receipt.proposal, "prop.brass-key-held");
  assert.equal(result.receipt, receipt.runId);
  assert.match(fs.readFileSync(path.join(dir, LOG_REL), "utf8"), /prop\.state\.change/);
});

test("the same proposal twice applies once: idempotency key stops the second write", async () => {
  const dir = freshRepo();
  await applyProposal({ root: dir, proposal: proposalFor(dir), verify: verifyProps });
  const again = await applyProposal({ root: dir, proposal: proposalFor(dir), verify: verifyProps });
  assert.equal(again.status, "already-applied");
  assert.equal(readLog(dir).filter((row) => row.entry.op !== "genesis").length, 1);
});

test("a hand edit is named, not absorbed", () => {
  const dir = freshRepo();
  const file = path.join(dir, "registry", "props.json");
  const record = JSON.parse(fs.readFileSync(file, "utf8"));
  record.props[0].state = "lost";
  fs.writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`);
  const edits = detectHandEdits(dir);
  assert.equal(edits.length, 1);
  assert.equal(edits[0].path, "registry/props.json");
  assert.equal(edits[0].why, "changed outside the gate");
});

test("a change that fails verification is put back byte for byte", async () => {
  const dir = freshRepo();
  const file = path.join(dir, "registry", "props.json");
  const before = fs.readFileSync(file);
  const record = JSON.parse(before.toString("utf8"));
  await assert.rejects(
    applyMutation({
      root: dir,
      op: "prop.bad",
      author: "agent:test",
      reason: "prove rollback",
      changes: [{ path: "registry/props.json", value: { ...record, props: record.props.map((row) => ({ ...row, state: "" })) } }],
      verify: async (spine) => propsGate(spine).problems,
    }),
    /refused/,
  );
  assert.deepEqual(fs.readFileSync(file), before);
  assert.equal(readLog(dir).filter((row) => row.entry.op !== "genesis").length, 0);
});

test("an interrupted write is recovered from the pending marker", async () => {
  const dir = freshRepo();
  const file = path.join(dir, "registry", "props.json");
  const before = fs.readFileSync(file);
  const marker = path.join(dir, PENDING_REL);
  fs.mkdirSync(path.dirname(marker), { recursive: true });
  fs.writeFileSync(marker, JSON.stringify({ idempotencyKey: "mut-crash", before: [{ path: "registry/props.json", bytes: before.toString("base64") }] }));
  fs.writeFileSync(file, "{}\n");
  const result = recover(dir);
  assert.equal(result.recovered, true);
  assert.deepEqual(fs.readFileSync(file), before);
  assert.equal(fs.existsSync(marker), false);
});

test("the store refuses a path outside the repo", async () => {
  const dir = freshRepo();
  await assert.rejects(
    applyMutation({ root: dir, op: "x", author: "agent:test", reason: "prove path refusal", changes: [{ path: "../escape.json", value: {} }], verify: async () => [] }),
    /outside the repo/,
  );
  await assert.rejects(
    applyMutation({ root: dir, op: "x", author: "agent:test", reason: "prove hidden refusal", changes: [{ path: ".hidden/record.json", value: {} }], verify: async () => [] }),
    /hidden folder|outside the repo/,
  );
  assert.equal(StoreError.prototype instanceof Error, true);
});

test("checkpoint and payload replay reconstruct exact bytes per revision and match disk", async () => {
  const dir = freshRepo();
  const propFile = path.join(dir, "registry", "props.json");
  const seq0Disk = fs.readFileSync(propFile);
  await applyProposal({ root: dir, proposal: proposalFor(dir), verify: verifyProps });
  const seq1Disk = fs.readFileSync(propFile);

  assert.deepEqual(revisionBytes(dir, 0)["registry/props.json"], seq0Disk);
  assert.deepEqual(revisionBytes(dir, 1)["registry/props.json"], seq1Disk);
  assert.deepEqual(detectHandEdits(dir), []);
});

test("the store refuses symlinked authority paths", async () => {
  const dir = freshRepo();
  const target = path.join(dir, "outside.json");
  fs.writeFileSync(target, "{}\n");
  const link = path.join(dir, "registry", "link.json");
  fs.symlinkSync(target, link);
  await assert.rejects(
    applyMutation({ root: dir, op: "record.link", author: "agent:test", reason: "prove symlink refusal", changes: [{ path: "registry/link.json", value: {} }] }),
    /runs through a link/,
  );
});

test("exclusive locking refuses a live holder and clears a stale dead-pid lock", () => {
  const dir = freshRepo();
  const lockFile = path.join(dir, LOCK_REL);
  fs.mkdirSync(path.dirname(lockFile), { recursive: true });
  fs.writeFileSync(lockFile, JSON.stringify({ pid: process.pid, at: new Date().toISOString() }));
  assert.throws(() => acquireLock(dir), /another change is in progress/);

  fs.writeFileSync(lockFile, JSON.stringify({ pid: 999999, at: new Date().toISOString() }));
  const acquired = acquireLock(dir);
  assert.equal(acquired, lockFile);
  releaseLock(dir, acquired);
});

test("anchorRecovery refuses to bless unverified disk changes without git evidence", () => {
  const dir = freshRepo();
  const propFile = path.join(dir, "registry", "props.json");
  const record = JSON.parse(fs.readFileSync(propFile, "utf8"));
  record.props[0].state = "lost";
  fs.writeFileSync(propFile, `${JSON.stringify(record, null, 2)}\n`);
  assert.throws(
    () => anchorRecovery(dir, { author: "agent:test", reason: "cannot bless disk", commits: ["HEAD"] }),
    /neither the accepted state|not found|not verified/i,
  );
});
