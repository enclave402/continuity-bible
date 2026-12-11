#!/usr/bin/env node
/**
 * spine.mjs: one command for status, reindex, lookup, compose and verify.
 *
 * What this is: the command-line face of the spine in core/.
 * Why it exists: so a person or an agent can ask one place instead of reading five files.
 * How to use it: node scripts/spine.mjs status | reindex | resolve <name> | entry <INV-000> | compose | verify [--json].
 * Next step: run node scripts/spine.mjs status to see what the spine holds and whether the index is current.
 */
import fs from "node:fs";
import path from "node:path";
import { open, problems, recordsAt, MAX_AS_OF } from "../core/spine.mjs";
import { composeEntry, composeAll } from "../core/compose.mjs";
import { writeIndex, INDEX_REL } from "../core/index.mjs";
import { BUNDLES_REL, buildReceipt, checkReceipt, latestReceipt, outputRow, writeBundles, writeReceipt } from "../core/receipts.mjs";
import { ensureGenesis, history, verifyJournal, recover, revisionState } from "../core/journal.mjs";
import { anchor } from "../core/store.mjs";

const argv = process.argv.slice(2);
const rootFlag = argv.indexOf("--root");
const root = rootFlag >= 0 ? path.resolve(argv[rootFlag + 1]) : process.cwd();
const json = argv.includes("--json");
const args = argv.filter((a, i) => a !== "--json" && !(rootFlag >= 0 && (i === rootFlag || i === rootFlag + 1)));
const command = args[0] || "status";

main();

function main() {
  try {
    // The receipt goes first for verify: a changed byte must fail with both hashes, before any file is parsed.
    if (command === "verify") {
      const drift = receiptDrift();
      if (drift) return reportDrift(drift);
    }
    const spine = open(root);
    if (command === "status") return status(spine);
    if (command === "reindex") return reindex(spine);
    if (command === "resolve") return resolve(spine, args[1]);
    if (command === "entry") return entry(spine, args[1]);
    if (command === "compose") return compose(spine);
    if (command === "verify") return verify(spine);
    if (command === "genesis") return genesis();
    if (command === "anchor") return printAnchor();
    if (command === "revision") return printRevision();
    if (command === "history") return printHistory();
    if (command === "journal-verify") return journalVerify();
    console.error(`unknown command: ${command}. Use status, reindex, resolve, entry, compose, verify, genesis, anchor, revision, history or journal-verify.`);
    process.exit(2);
  } catch (err) {
    console.error(err.message);
    process.exit(err.exitCode || 2);
  }
}

function status(spine) {
  const { counts } = spine.index;
  const records = recordsAt(spine.root, MAX_AS_OF);
  const recordCounts = {
    props: records.props.length,
    facts: records.facts.length,
    timeline: records.timeline.length,
    knowledge: records.knowledge.length,
    world: records.world.length,
  };
  if (json) return print({
    counts: { ...counts, records: recordCounts },
    canonHash: spine.canon.canonHash,
    inputHash: spine.index.inputHash,
    stale: spine.staleness.stale,
    why: spine.staleness.why || null,
    indexFile: INDEX_REL,
  });
  print(`canon      ${counts.canonEntries} entries from ${spine.canon.source} (${spine.canon.canonHash.slice(0, 19)})`);
  print(`characters ${counts.characters} (${counts.persons} people, ${counts.props} props), ${counts.aliases} names`);
  print(`plates     ${counts.plates}`);
  print(`rules      ${counts.textInvariants} text invariants`);
  print(`records    ${recordCounts.props} props, ${recordCounts.facts} facts, ${recordCounts.timeline} events, ${recordCounts.knowledge} knowledge files, ${recordCounts.world} world versions`);
  print(`index      ${spine.staleness.stale ? "STALE — " + spine.staleness.why : "current"}`);
  const orphans = Object.entries(spine.index.platesByToken).filter(([token]) => !spine.index.byId[token]);
  if (orphans.length) print(`unlinked   ${orphans.length} plates name a character this registry does not hold: ${orphans.map(([t]) => t).join(", ")}`);
}

function reindex(spine) {
  const file = writeIndex(spine.root, spine.index);
  const check = open(root);
  if (json) return print({ indexFile: path.relative(root, file), inputHash: spine.index.inputHash, stale: check.staleness.stale });
  print(`wrote ${path.relative(root, file)}`);
  print(`inputs ${spine.index.inputHash.slice(0, 19)} · canon ${spine.index.canonHash.slice(0, 19)}`);
  print(check.staleness.stale ? `STILL STALE: ${check.staleness.why}` : "index is current");
}

function resolve(spine, name) {
  if (!name) {
    console.error("usage: node scripts/spine.mjs resolve <name-or-id>");
    process.exit(2);
  }
  const id = spine.index.byId[name] ? name : spine.index.byAlias[normalize(name)];
  if (!id) {
    const near = Object.keys(spine.index.byAlias).filter((a) => a.includes(normalize(name).split(" ")[0])).slice(0, 5);
    console.error(`no character matches "${name}".${near.length ? ` Near: ${near.join(", ")}` : ""}`);
    process.exit(1);
  }
  const record = spine.index.byId[id];
  if (json) return print({ id, ...record });
  print(`${id} — ${record.full_name || record.name} (${record.kind})`);
  print(`aliases: ${(record.aliases || []).join(" | ")}`);
  print(`form: ${record.forms?.formal || "-"}`);
  print(`story: ${record.story || "-"}`);
}

function entry(spine, id) {
  if (!id) {
    console.error("usage: node scripts/spine.mjs entry <INV-000>");
    process.exit(2);
  }
  const bundle = composeEntry({ id, spine });
  if (json) return print(bundle);
  print(`${bundle.id} — ${bundle.statement}`);
  print(`owner: ${bundle.owningRepo} · enforcement: ${bundle.enforcement?.status || "-"}/${bundle.enforcement?.coverage || "-"}`);
  print(`evidence: ${bundle.evidence.map((e) => `${e.file}:${e.line}`).join(", ") || "-"}`);
  print(`cast: ${bundle.cast.map((c) => c.id).join(", ") || "-"}`);
  print(`props: ${bundle.props.map((c) => c.id).join(", ") || "-"}`);
  print(`plates: ${bundle.plates.map((p) => p.character_token).join(", ") || "-"}`);
  print(`rules: ${bundle.textInvariants.map((r) => r.name).join(", ") || "-"}`);
  print(`inputHash: ${bundle.inputHash}`);
}

function compose(spine) {
  const bundles = composeAll({ spine });
  const saved = mint(spine, "compose", [{ id: "compose", status: "pass" }], bundles);
  if (json) return print({ count: bundles.length, inputHash: spine.index.inputHash, receipt: saved.runId, bundles });
  print(`${bundles.length} bundles · spine ${spine.index.inputHash.slice(0, 19)}`);
  for (const bundle of bundles) print(`${bundle.id}  ${bundle.inputHash.slice(0, 19)}  cast=${bundle.cast.length} props=${bundle.props.length} plates=${bundle.plates.length}`);
}

function verify(spine) {
  const list = problems(spine);
  if (spine.staleness.stale && !list.length) list.push(spine.staleness.why);
  if (list.length) {
    if (json) return print({ ok: false, count: list.length, problems: list });
    for (const problem of list) print(`- ${problem}`);
    process.exit(1);
  }
  const saved = mint(spine, "verify", [{ id: "spine", status: "pass" }]);
  if (json) return print({ ok: true, count: 0, problems: [], receipt: saved.runId });
  print(`spine ok — ${spine.index.counts.canonEntries} entries, ${spine.index.counts.characters} characters, ${spine.index.counts.plates} plates, index current · receipt ${saved.runId}`);
}

/** Compare the files on disk to the newest receipt. Returns null when they match, or when no receipt exists. */
function receiptDrift() {
  const latest = latestReceipt(root);
  if (!latest) return null;
  const check = checkReceipt(root, latest);
  return check.ok ? null : check;
}

/** Name every changed file with the hash the receipt holds and the hash on disk now. */
function reportDrift(check) {
  if (json) print({ ok: false, receipt: check.runId, mismatches: check.mismatches });
  else {
    for (const row of check.mismatches) print(`receipt ${row.path}: recorded ${row.recorded}, now ${row.actual || "missing"}`);
    print(`receipt ${check.runId} does not match the files on disk. Fix: restore the file, or run node scripts/gates/g28-receipts.mjs --accept.`);
  }
  process.exit(1);
}

/** Write the bundles and the receipt for this run, and return the run id. */
function mint(spine, command, gates, bundles) {
  const list = bundles || composeAll({ spine });
  writeBundles(root, list);
  const receipt = buildReceipt({ command, root, spine, gates, outputs: [outputRow(root, BUNDLES_REL)] });
  writeReceipt(root, receipt);
  return receipt;
}

/** Mint the starting checkpoint once. There is no re-baseline: a file changed by hand is restored, then changed through the store. */
function genesis() {
  if (args.includes("--rebaseline")) {
    console.error("genesis takes no --rebaseline. A re-baseline made a hand edit look recorded. Fix: restore the file with git checkout -- <path>, then run the change you want through core/store.mjs.");
    process.exit(2);
  }
  const entry = ensureGenesis(root, { author: process.env.AGENT_NAME || "system:genesis", reason: "the starting checkpoint" });
  if (json) return print({ genesis: entry.hash, at: entry.at, files: entry.state.length });
  print(`genesis ${entry.hash.slice(0, 19)} over ${entry.state.length} authority files`);
}

/**
 * Establish a verified recovery anchor from a JSON file: { author, reason, commits, attestations, register }.
 * Every attestation must name the move the journal recorded and the git commit that holds its bytes.
 */
function printAnchor() {
  const where = args.indexOf("--file");
  const file = where >= 0 ? args[where + 1] : "";
  if (!file) {
    console.error("usage: node scripts/spine.mjs anchor --file <anchor.json>");
    process.exit(2);
  }
  const plan = JSON.parse(fs.readFileSync(path.resolve(file), "utf8"));
  const entry = anchor(root, plan);
  if (json) return print({ anchor: entry.hash, seq: entry.seq, attests: entry.attests.length, files: entry.state.length, unverified: entry.state.filter((row) => !row.git).map((row) => row.path) });
  print(`anchor ${entry.hash.slice(0, 19)} at seq ${entry.seq}: ${entry.attests.length} attested move(s), ${entry.state.length} tracked file(s), ${entry.state.filter((row) => !row.git).length} not found in git`);
}

/** The state the journal can prove at one revision: revision <seq>. With no seq, the head. */
function printRevision() {
  const folded = verifyJournal(root);
  const last = folded.replay.revisions.at(-1);
  const seq = args[1] === undefined ? last?.seq : Number(args[1]);
  const revision = revisionState(root, seq);
  if (json) return print(revision);
  print(`revision ${revision.seq} (${revision.op}, ${revision.at})`);
  for (const [file, sha256] of Object.entries(revision.state).sort()) print(`${sha256 ? sha256.slice(0, 19) : "absent            "} ${file}`);
}

function printHistory() {
  const rows = history(root);
  if (json) return print({ count: rows.length, entries: rows });
  for (const row of rows) print(`${String(row.seq ?? row.line).padStart(3)} ${row.op || "-"} ${row.at || "-"} ${row.author || "-"} ${String(row.hash || "").slice(0, 19)}`);
  if (!rows.length) print("no history yet. Fix: run node scripts/spine.mjs genesis");
}

function journalVerify() {
  const recovered = recover(root);
  const verdict = verifyJournal(root);
  if (json) return print({ ok: verdict.ok, recovered, chain: verdict.chain, replay: verdict.replay, handEdits: verdict.handEdits, problems: verdict.problems });
  if (verdict.problems.length) {
    for (const problem of verdict.problems) print(`- ${problem}`);
    process.exit(1);
  }
  print(`journal ok — ${verdict.chain.count} chained entries, state rebuilt from the recorded changes and matching every file on disk${recovered.recovered ? `, recovered ${recovered.idempotencyKey}` : ""}`);
}

function normalize(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function print(value) {
  if (typeof value === "string") console.log(value);
  else console.log(JSON.stringify(value, null, 2));
}
