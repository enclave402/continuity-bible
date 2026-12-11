#!/usr/bin/env node
/**
 * spine.mjs: one command for status, reindex, lookup, compose and verify.
 *
 * What this is: the command-line face of the spine in core/.
 * Why it exists: so a person or an agent can ask one place instead of reading five files.
 * How to use it: node scripts/spine.mjs status | reindex | resolve <name> | entry <INV-000> | compose | verify [--json].
 * Next step: run node scripts/spine.mjs status to see what the spine holds and whether the index is current.
 */
import path from "node:path";
import { open, problems, readAllRecords, MAX_AS_OF } from "../core/spine.mjs";
import { composeEntry, composeAll } from "../core/compose.mjs";
import { writeIndex, INDEX_REL } from "../core/index.mjs";
import { BUNDLES_REL, buildReceipt, checkReceipt, latestReceipt, outputRow, writeBundles, writeReceipt } from "../core/receipts.mjs";
import { ensureGenesis, history, verifyChain, detectHandEdits, recover } from "../core/journal.mjs";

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
    if (command === "history") return printHistory();
    if (command === "journal-verify") return journalVerify();
    console.error(`unknown command: ${command}. Use status, reindex, resolve, entry, compose, verify, genesis, history or journal-verify.`);
    process.exit(2);
  } catch (err) {
    console.error(err.message);
    process.exit(err.exitCode || 2);
  }
}

function status(spine) {
  const { counts } = spine.index;
  const records = readAllRecords(spine.root, { asOf: MAX_AS_OF });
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

function genesis() {
  const entry = ensureGenesis(root, { force: args.includes("--rebaseline"), author: process.env.AGENT_NAME || "agent:deepseek", reason: "a recorded re-baseline after a governed structural change" });
  if (json) return print({ genesis: entry.hash, at: entry.at, files: entry.state.length });
  print(`genesis ${entry.hash.slice(0, 19)} over ${entry.state.length} authority files`);
}

function printHistory() {
  const rows = history(root);
  if (json) return print({ count: rows.length, entries: rows });
  for (const row of rows) print(`${String(row.seq ?? row.line).padStart(3)} ${row.op || "-"} ${row.at || "-"} ${row.author || "-"} ${String(row.hash || "").slice(0, 19)}`);
  if (!rows.length) print("no history yet. Fix: run node scripts/spine.mjs genesis");
}

function journalVerify() {
  const recovered = recover(root);
  const chain = verifyChain(root);
  const edits = detectHandEdits(root);
  const problems = [...chain.problems, ...edits.map((row) => `${row.path}: ${row.why}${row.recorded ? ` (recorded ${row.recorded.slice(0, 19)}, now ${String(row.actual).slice(0, 19)})` : ""}. Fix: run the change through core/store.mjs.`)];
  if (json) return print({ ok: problems.length === 0, recovered, chain, handEdits: edits, problems });
  if (problems.length) {
    for (const problem of problems) print(`- ${problem}`);
    process.exit(1);
  }
  print(`journal ok — ${chain.count} chained entries, no hand edits${recovered.recovered ? `, recovered ${recovered.idempotencyKey}` : ""}`);
}

function normalize(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function print(value) {
  if (typeof value === "string") console.log(value);
  else console.log(JSON.stringify(value, null, 2));
}
