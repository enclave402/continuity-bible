#!/usr/bin/env node
/**
 * What this is: an example phase check for the plan gate. Its one item fails, because the work is not built.
 * Why it exists: an open phase must fail until its work is real. This shows that with a file that does not exist yet.
 * How to use it: node examples/plan/phase-build.mjs --json. The plan gate adds --json for you.
 * Next step: in your own check, test what the work does, not only that a file exists.
 */
import fs from "node:fs";
const built = fs.existsSync("examples/plan/not-built-yet.mjs");
const items = [{ id: "p1.example-build", text: "the example tool is built", ok: built, evidence: built ? "examples/plan/not-built-yet.mjs exists" : "missing examples/plan/not-built-yet.mjs" }];
if (process.argv.includes("--json")) console.log(JSON.stringify(items));
else for (const it of items) console.log(`${it.ok ? "PASS" : "FAIL"} ${it.id}: ${it.evidence}`);
process.exit(items.every((it) => it.ok) ? 0 : 1);
