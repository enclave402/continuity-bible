#!/usr/bin/env node
/**
 * g27-facts.mjs: the g27 facts gate. It fails when a fact has no unique id or no real proof.
 *
 * What this is: a blocker gate over registry/facts.json.
 * Why it exists: a fact with no proof is a rumour, and a repeated id hides the later fact behind the first.
 * How to use it: run node scripts/gates/g27-facts.mjs, or add --test to prove the gate itself.
 * Next step: fix the first line it prints, then run it again.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, schemaProblems, evidenceProblems, report, selfTest, requireSpine, recordFor } from "./record-gate-lib.mjs";
import { open } from "../../core/spine.mjs";

export function run(spine) {
  requireSpine(spine);
  const problems = [];
  const record = recordFor(spine, "facts");
  for (const problem of schemaProblems(record, "facts")) problems.push(`facts.json: ${problem}`);
  const ids = new Set();
  const statements = new Set();
  for (const [index, fact] of (record.facts || []).entries()) {
    const at = `facts.json: facts[${index}] (${fact.id})`;
    if (ids.has(fact.id)) problems.push(`${at}: id is listed twice. Fix: keep one fact, or give the later one a new id.`);
    ids.add(fact.id);
    if (statements.has(fact.statement)) problems.push(`${at}: the same statement appears twice. Fix: keep one fact and link the other record to it.`);
    statements.add(fact.statement);
    problems.push(...evidenceProblems(spine.root, fact.evidence, at));
  }
  return { problems, checked: (record.facts || []).length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const options = parseArgs();
    if (options.test) selfTest("g27-facts", run, /id is listed twice/);
    report("g27-facts", run(open(options.root, { allowPartial: true })), options.json);
  } catch (error) {
    console.error(`g27-facts: ${error.message}`);
    process.exit(error.exitCode || 1);
  }
}
