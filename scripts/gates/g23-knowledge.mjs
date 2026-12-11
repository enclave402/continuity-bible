#!/usr/bin/env node
/**
 * g23-knowledge.mjs: the g23 knowledge gate. It fails when a character knows a fact too early.
 *
 * What this is: a blocker gate over registry/knowledge/*.json and registry/facts.json.
 * Why it exists: a character who acts on knowledge learned later breaks the story, and no gate caught it.
 * How to use it: run node scripts/gates/g23-knowledge.mjs, or add --test to prove the gate itself.
 * Next step: fix the first line it prints, then run it again.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  parseArgs, readJson, schemaProblems, evidenceProblems, listJsonFiles, comparePosition, report, selfTest, spineRoot, isSpine, recordFor,
} from "./record-gate-lib.mjs";
import { RECORD_PATHS } from "../../core/spine.mjs";

export function run(spine) {
  const root = spineRoot(spine);
  const problems = [];
  let checked = 0;
  const factsRecord = recordFor(spine, "facts", root);
  const facts = new Map((factsRecord.facts || []).map((fact) => [fact.id, fact]));
  const files = isSpine(spine)
    ? recordFor(spine, "knowledge", root).rows
    : listJsonFiles(path.join(root, RECORD_PATHS.knowledge)).map((file) => ({ rel: path.relative(root, file).split(path.sep).join("/"), file }));
  if (!files.length) problems.push("knowledge: no knowledge records. Fix: add one file per character under registry/knowledge/.");

  for (const { rel, file, record: held } of files) {
    const record = held || readJson(file, rel);
    checked += 1;
    for (const problem of schemaProblems(record, "knowledge")) problems.push(`${rel}: ${problem}`);
    const seen = new Set();
    for (const [index, item] of (record.knows || []).entries()) {
      const at = `${rel}: knows[${index}]`;
      if (seen.has(item.fact)) problems.push(`${at}: fact "${item.fact}" is listed twice. Fix: keep one entry.`);
      seen.add(item.fact);
      const factId = String(item.fact || "").replace(/^canon\./, "");
      const fact = facts.get(factId);
      if (!fact) problems.push(`${at}: fact "${item.fact}" is not in registry/facts.json. Fix: add the fact or correct the id.`);
      else if (item.learnedAt && comparePosition(item.learnedAt, fact.establishedAt) < 0) {
        problems.push(`${at}: learned at chapter ${item.learnedAt.chapter} scene ${item.learnedAt.scene}, before the fact was established at chapter ${fact.establishedAt.chapter} scene ${fact.establishedAt.scene}. Fix: move the learning point after the fact.`);
      }
      problems.push(...evidenceProblems(root, [item.evidence], at));
    }
  }
  return { problems, checked };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const options = parseArgs();
    if (options.test) selfTest("g23-knowledge", run, /before the fact was established/);
    report("g23-knowledge", run(options.root), options.json);
  } catch (error) {
    console.error(`g23-knowledge: ${error.message}`);
    process.exit(error.exitCode || 1);
  }
}
