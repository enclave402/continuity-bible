#!/usr/bin/env node
/**
 * g25-proposals.mjs: the g25 proposals gate. It fails when a proposal is malformed or built on old canon.
 *
 * What this is: a blocker gate over proposals/*.json, the only write path in the spine.
 * Why it exists: a proposal that cannot be tied to the canon it read, or that aims at canon, can overwrite truth.
 * How to use it: run node scripts/gates/g25-proposals.mjs, or add --test to prove the gate itself.
 * Next step: fix the first line it prints, then run it again.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, schemaProblems, evidenceProblems, report, selfTest, requireSpine } from "./record-gate-lib.mjs";
import { open } from "../../core/spine.mjs";

const WRITABLE = new Set([
  "character-registry.json",
  "registry/props.json",
  "registry/facts.json",
  "registry/timeline.json",
]);

/** True when a proposal may aim at this file. Canon and the plates are never writable by a proposal. */
export function writableTarget(registry = "") {
  return WRITABLE.has(registry) || /^registry\/(?:knowledge|world)\//.test(registry);
}

export function run(spine) {
  requireSpine(spine);
  const problems = [];
  const files = spine.snapshots?.proposals || [];
  const canonHash = spine.canon?.canonHash || null;

  for (const { rel, record } of files) {
    for (const problem of schemaProblems(record, "proposal")) problems.push(`${rel}: ${problem}`);
    const stem = path.basename(rel, ".json");
    if (record.id !== stem) problems.push(`${rel}: id "${record.id}" does not match the file name "${stem}". Fix: name the file after its id.`);
    const target = record.target?.registry || "";
    if (!writableTarget(target)) problems.push(`${rel}: target.registry "${target}" is not a writable record. Fix: proposals never write to canon/ or another folder.`);
    if (canonHash && record.builtOn?.canonHash !== canonHash) {
      problems.push(`${rel}: built on ${record.builtOn?.canonHash || "no canon hash"}, but canon is ${canonHash}. Fix: rebuild the proposal on current canon.`);
    }
    problems.push(...evidenceProblems(spine.root, record.evidence, `${rel}: target ${record.target?.record || "-"}`));
  }
  return { problems, checked: files.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const options = parseArgs();
    if (options.test) selfTest("g25-proposals", run, /does not match the expected form/);
    report("g25-proposals", run(open(options.root, { allowPartial: true })), options.json);
  } catch (error) {
    console.error(`g25-proposals: ${error.message}`);
    process.exit(error.exitCode || 1);
  }
}
