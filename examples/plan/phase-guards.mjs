#!/usr/bin/env node
/**
 * What this is: an example phase check for the plan gate. Its one item passes.
 * Why it exists: it shows the shape every phase check prints with --json: a list of { id, text, ok, evidence }.
 * How to use it: node examples/plan/phase-guards.mjs --json. The plan gate adds --json for you.
 * Next step: copy it for your own phase and make each item test one real thing.
 */
const items = [{ id: "p0.example-guard", text: "the example guard holds", ok: true, evidence: "nothing to break in the example" }];
if (process.argv.includes("--json")) console.log(JSON.stringify(items));
else for (const it of items) console.log(`${it.ok ? "PASS" : "FAIL"} ${it.id}: ${it.evidence}`);
process.exit(items.every((it) => it.ok) ? 0 : 1);
