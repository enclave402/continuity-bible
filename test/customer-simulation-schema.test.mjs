// What this is: tests for schemas/customer-simulation.v1.schema.json, the shape of one simulated reader run.
// Why it exists: a run file is only comparable and honest if a bad one fails, such as a run that says it is not simulated.
// How to use it: node --test test/customer-simulation-schema.test.mjs (also part of npm run verify).
// Next step: when the schema gains a rule, add a case here that shows it failing first.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const schema = JSON.parse(fs.readFileSync("schemas/customer-simulation.v1.schema.json", "utf8"));

/** A small checker for the keywords this schema uses. Node's own library only. Returns a list of problems. */
function check(value, node, root, at = "$") {
  if (node.$ref) return check(value, node.$ref.slice(2).split("/").reduce((o, k) => o[k], root), root, at);
  const out = [];
  const kind = Array.isArray(value) ? "array" : value === null ? "null" : Number.isInteger(value) ? "integer" : typeof value;
  if ("const" in node && value !== node.const) return [`${at}: must be ${JSON.stringify(node.const)}`];
  if (node.enum && !node.enum.includes(value)) return [`${at}: not one of ${node.enum.join(", ")}`];
  if (node.type) {
    const ok = node.type === "number" ? typeof value === "number" : node.type === kind;
    if (!ok) return [`${at}: want ${node.type}, got ${kind}`];
  }
  if (typeof value === "number") {
    if (node.minimum != null && value < node.minimum) out.push(`${at}: under ${node.minimum}`);
    if (node.maximum != null && value > node.maximum) out.push(`${at}: over ${node.maximum}`);
  }
  if (typeof value === "string") {
    if (node.minLength != null && value.length < node.minLength) out.push(`${at}: too short`);
    if (node.pattern && !new RegExp(node.pattern).test(value)) out.push(`${at}: pattern`);
  }
  if (Array.isArray(value)) {
    if (node.minItems != null && value.length < node.minItems) out.push(`${at}: needs ${node.minItems} items`);
    if (node.uniqueItems && new Set(value.map((v) => JSON.stringify(v))).size !== value.length) out.push(`${at}: items repeat`);
    if (node.items) value.forEach((v, i) => out.push(...check(v, node.items, root, `${at}[${i}]`)));
  }
  if (kind === "object") {
    for (const k of node.required || []) if (!(k in value)) out.push(`${at}: missing ${k}`);
    const props = node.properties || {};
    for (const [k, v] of Object.entries(value)) {
      if (props[k]) out.push(...check(v, props[k], root, `${at}.${k}`));
      else if (node.additionalProperties === false) out.push(`${at}: unknown field ${k}`);
    }
  }
  for (const rule of node.allOf || []) {
    const cond = rule.if ? check(value, rule.if, root, at).length === 0 : true;
    if (cond && rule.then) out.push(...check(value, rule.then, root, at));
  }
  return out;
}

const gate = { key: "therapy_speak", kind: "noul", instructions: "The copy uses clinical language a reader would find preachy.", threshold: 0.91, direction: "flag-at-or-above", calibrated_on_rows: 0 };
const persona = (id, read = true) => ({
  id, read, edition: "first",
  demographics: { age: 29, device: "phone", monthly_budget_usd: 4300 },
  attachment_style: "anxious", reading_patience: 2, skepticism_level: 3,
  card: "A designer who reads in short bursts in bed.",
});
const planned = () => ({
  schema_version: "customer-simulation.v1", simulated: true, run_id: "example-run-1", status: "planned",
  personas: [persona("anxious-designer"), persona("avoidant-engineer"), persona("no-read-control", false)],
  config: {
    phases: ["read", "delayed"], seed: "example", delayed_days: 9,
    counterbalance: { editions: ["first", "second"], assign: "alternate-by-persona" },
    sandbox: { amnesiac: true, blind: true, one_folder_per_reader: true, answer_key_outside_sandbox: true, final_message: "one-json-object" },
    jev_gates: { prescreen: [gate], grading: [{ ...gate, key: "concept_retention", kind: "score", direction: "flag-below", threshold: 0.5 }], model: "pin-me" },
    model_routing: { mechanical: "script", reader: "isolated-session", judge: "different-tier" },
    quote_check: { mode: "verbatim-substring-in-named-spread", min_words: 6, max_words: 30 },
    control: { max_quiz_correct: 0 },
  },
});
const complete = () => ({
  ...planned(), status: "complete",
  results: {
    heatmap: [{ fold: 1, spread_from: 1, spread_to: 11, readers_reaching: 2, bounce_rate: 0.5, mean_interest: 3.5, mean_clarity: 4 }],
    retention: { immediate_pct: 70, delayed_pct: 40 },
    control: { readers: 1, max_quiz_correct_seen: 0, quiz_valid: true },
    friction_points: [{ spread: 4, kind: "eye-roll", readers: ["anxious-designer"] }],
    quotes: [{ reader: "anxious-designer", spread: 4, text: "copied words", kind: "eye-roll", verbatim: true }],
    disclaimer: "Simulated. This is not a human audience. The script does not decide which text wins.",
  },
});
const problems = (doc) => check(doc, schema, schema);

test("the schema is well formed, every $ref resolves and the header has its four lines", () => {
  assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema");
  const refs = JSON.stringify(schema).match(/"\$ref":\s*"[^"]+"/g) || [];
  assert.ok(refs.length > 0);
  for (const r of refs) {
    const target = r.match(/"#\/([^"]+)"/)[1].split("/").reduce((o, k) => o?.[k], schema);
    assert.ok(target, `unresolved ${r}`);
  }
  for (const w of ["What this is:", "Why it exists:", "How to use it:", "Next step:"]) assert.ok(schema.description.includes(w), w);
});

test("a planned run and a complete run both pass", () => {
  assert.deepEqual(problems(planned()), []);
  assert.deepEqual(problems(complete()), []);
});

test("a run that says it is not simulated fails", () => {
  assert.ok(problems({ ...planned(), simulated: false }).some((p) => p.includes("simulated")));
});

test("a complete run with no results fails", () => {
  const { results, ...rest } = complete();
  assert.ok(problems(rest).some((p) => p.includes("missing results")));
});

test("an unknown field, a bad dial and a bad attachment style all fail", () => {
  const d = planned();
  d.personas[0].colour = "red";
  d.personas[1].reading_patience = 6;
  d.personas[0].attachment_style = "chaotic";
  const p = problems(d);
  assert.ok(p.some((x) => x.includes("unknown field colour")));
  assert.ok(p.some((x) => x.includes("reading_patience")));
  assert.ok(p.some((x) => x.includes("attachment_style")));
});

test("the sandbox rules cannot be turned off", () => {
  const d = planned();
  d.config.sandbox.blind = false;
  d.config.sandbox.answer_key_outside_sandbox = false;
  const p = problems(d);
  assert.ok(p.some((x) => x.includes("blind")));
  assert.ok(p.some((x) => x.includes("answer_key_outside_sandbox")));
});

test("the report must carry the simulated disclaimer and a rate between 0 and 1", () => {
  const d = complete();
  d.results.disclaimer = "A human audience.";
  d.results.heatmap[0].bounce_rate = 1.5;
  const p = problems(d);
  assert.ok(p.some((x) => x.includes("disclaimer")));
  assert.ok(p.some((x) => x.includes("bounce_rate")));
});

test("a gate with a threshold outside 0 to 1 or a bad direction fails", () => {
  const d = planned();
  d.config.jev_gates.prescreen[0].threshold = 91;
  d.config.jev_gates.prescreen[0].direction = "sideways";
  const p = problems(d);
  assert.ok(p.some((x) => x.includes("threshold")));
  assert.ok(p.some((x) => x.includes("direction")));
});
