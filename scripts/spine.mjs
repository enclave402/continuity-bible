#!/usr/bin/env node
/**
 * spine.mjs: one command for status, reindex, lookup, compose and verify.
 *
 * What this is: the command-line face of the spine in core/.
 * Why it exists: so a person or an agent can ask one place instead of reading five files.
 * How to use it: node scripts/spine.mjs status | reindex | resolve <name> | entry <INV-000> | verify [--json].
 * Next step: run node scripts/spine.mjs status to see what the spine holds and whether the index is current.
 */
import path from "node:path";
import { open, problems } from "../core/spine.mjs";
import { composeEntry, composeAll } from "../core/compose.mjs";
import { writeIndex, INDEX_REL } from "../core/index.mjs";

const argv = process.argv.slice(2);
const rootFlag = argv.indexOf("--root");
const root = rootFlag >= 0 ? path.resolve(argv[rootFlag + 1]) : process.cwd();
const json = argv.includes("--json");
const args = argv.filter((a, i) => a !== "--json" && !(rootFlag >= 0 && (i === rootFlag || i === rootFlag + 1)));
const command = args[0] || "status";

main();

function main() {
  try {
    const spine = open(root);
    if (command === "status") return status(spine);
    if (command === "reindex") return reindex(spine);
    if (command === "resolve") return resolve(spine, args[1]);
    if (command === "entry") return entry(spine, args[1]);
    if (command === "compose") return compose(spine);
    if (command === "verify") return verify(spine);
    console.error(`unknown command: ${command}. Use status, reindex, resolve, entry, compose or verify.`);
    process.exit(2);
  } catch (err) {
    console.error(err.message);
    process.exit(err.exitCode || 2);
  }
}

function status(spine) {
  const { counts } = spine.index;
  if (json) return print({
    counts,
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
  if (json) return print({ count: bundles.length, inputHash: spine.index.inputHash, bundles });
  print(`${bundles.length} bundles · spine ${spine.index.inputHash.slice(0, 19)}`);
  for (const bundle of bundles) print(`${bundle.id}  ${bundle.inputHash.slice(0, 19)}  cast=${bundle.cast.length} props=${bundle.props.length} plates=${bundle.plates.length}`);
}

function verify(spine) {
  const list = problems(spine);
  if (spine.staleness.stale && !list.length) list.push(spine.staleness.why);
  if (json) return print({ ok: list.length === 0, count: list.length, problems: list });
  if (!list.length) return print(`spine ok — ${spine.index.counts.canonEntries} entries, ${spine.index.counts.characters} characters, ${spine.index.counts.plates} plates, index current`);
  for (const problem of list) print(`- ${problem}`);
  process.exit(1);
}

function normalize(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function print(value) {
  if (typeof value === "string") console.log(value);
  else console.log(JSON.stringify(value, null, 2));
}
