#!/usr/bin/env node
/**
 * g24-props.mjs: the g24 props gate. It fails when a prop has no real owner or no proof.
 *
 * What this is: a blocker gate over registry/props.json and the character registry.
 * Why it exists: a prop that changes hands without a record breaks the next scene and the next picture.
 * How to use it: run node scripts/gates/g24-props.mjs, or add --test to prove the gate itself.
 * Next step: fix the first line it prints, then run it again.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, schemaProblems, evidenceProblems, registryCharacters, report, selfTest, requireSpine, recordFor } from "./record-gate-lib.mjs";
import { open } from "../../core/spine.mjs";

/** Fields a prop entry may not repeat, because character-registry.json already holds them. */
const NOT_HERE = ["name", "kind", "story", "prompt_tokens", "negative_tokens", "forms"];

export function run(spine) {
  requireSpine(spine);
  const problems = [];
  const record = recordFor(spine, "props");
  for (const problem of schemaProblems(record, "props")) problems.push(`props.json: ${problem}`);
  const characters = registryCharacters(spine, problems);
  const seen = new Set();
  for (const [index, prop] of (record.props || []).entries()) {
    const at = `props.json: props[${index}] (${prop.id})`;
    if (seen.has(prop.id)) problems.push(`${at}: id is listed twice. Fix: keep one entry.`);
    seen.add(prop.id);
    if (!String(prop.owner || "").trim()) problems.push(`${at}: owner is empty. Fix: name the person who holds it.`);
    if (!String(prop.state || "").trim()) problems.push(`${at}: state is empty. Fix: name the current state, such as held, lost or stored.`);
    const entry = characters[prop.id];
    if (!entry) {
      problems.push(`${at}: no entry with this id in character-registry.json. Fix: add the prop there, or correct the id here.`);
    } else if (entry.kind !== "prop") {
      problems.push(`${at}: character-registry.json holds "${prop.id}" as kind ${entry.kind || "unknown"}, not a prop. Fix: list a prop id here, or change the entry's kind there.`);
    }
    const owner = characters[prop.owner];
    if (prop.owner && characters[prop.owner] === undefined) {
      problems.push(`${at}: owner "${prop.owner}" is not an id in character-registry.json. Fix: name the person who holds it, by registry id.`);
    } else if (owner && owner.kind === "prop") {
      problems.push(`${at}: owner "${prop.owner}" is itself a prop, so nobody holds it. Fix: name the person who holds it.`);
    }
    for (const field of NOT_HERE) {
      if (prop[field] !== undefined) {
        problems.push(`${at}: ${field} is written here and in character-registry.json, so it has two homes. Fix: keep a prop's identity and drawing tokens in character-registry.json, and its owner, state and role here.`);
      }
    }
    problems.push(...evidenceProblems(spine.root, prop.evidence, at));
  }
  return { problems, checked: (record.props || []).length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const options = parseArgs();
    if (options.test) selfTest("g24-props", run, /owner is empty/);
    report("g24-props", run(open(options.root, { allowPartial: true })), options.json);
  } catch (error) {
    console.error(`g24-props: ${error.message}`);
    process.exit(error.exitCode || 1);
  }
}
