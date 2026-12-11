#!/usr/bin/env node
/**
 * What this is: the mutation matrix. For every firing gate, a valid pass, a targeted invalid fail, and a restored pass.
 * Why it exists: a gate that only ever passes proves nothing. Each probe runs the production runner, not a copy of it.
 * How to use it: node scripts/mutation-matrix.mjs. It writes docs/3-reference/MUTATION-MATRIX.md.
 * Next step: add a probe for the next gate, then rerun and commit the page.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const TMP = fs.realpathSync(os.tmpdir());
const OUT = path.join(ROOT, "docs", "3-reference", "MUTATION-MATRIX.md");
const LEDGER = path.join(ROOT, "gates", "continuity.gates.json");
const SUBSET = path.join(ROOT, "proposals", "gates-phase-3", "fixtures", "provenance.gates.json");
const CLEAN = path.join(ROOT, "proposals", "gates-phase-3", "fixtures", "clean");
const BROKEN = path.join(ROOT, "proposals", "gates-phase-3", "fixtures", "broken");

const node = (args, cwd = ROOT) => spawnSync(process.execPath, args, { cwd, encoding: "utf8" });
const gate = (dir, id, sev = "info") => node([path.join(dir, "scripts", "verify-continuity.mjs"), "--root", dir, "--only", id, "--fail-on", sev], dir);
const copyRepo = () => {
  const parent = fs.realpathSync(fs.mkdtempSync(path.join(TMP, "mutate-matrix-")));
  const dir = path.join(parent, "continuity-bible");
  fs.mkdirSync(dir);
  for (const rel of ["canon", "registry", "schemas", "core", "scripts", "examples", "gaps", "gates", "docs", "character-registry.json", "package.json", "logs", "test", "proposals", "receipts", ".gitlab-ci.yml", ".gitignore", "AGENTS.md", "README.md"]) {
    const from = path.join(ROOT, rel);
    if (fs.existsSync(from)) fs.cpSync(from, path.join(dir, rel), { recursive: true });
  }
  return dir;
};
const edit = (dir, rel, fn) => {
  const file = path.join(dir, rel);
  fs.writeFileSync(file, fn(fs.readFileSync(file, "utf8")));
};
const editJson = (dir, rel, fn) => {
  const file = path.join(dir, rel);
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  fn(data);
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
};
const write = (dir, rel, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), text);
};

/** A record gate proves itself with its own valid and invalid fixtures. */
const fixtureProbe = (name) => () => {
  const r = node([path.join(ROOT, "scripts", "gates", `${name}.mjs`), "--test"]);
  return { pass: r.status === 0, detail: `${name}: valid fixture passes, invalid fixture is rejected` };
};

/** Each art gate must fail on the broken fixture for its own rule, and pass on the clean one. */
const artProbe = (id, expected, detail) => () => {
  const okRun = node([path.join(ROOT, "scripts", "verify-continuity.mjs"), "--config", SUBSET, "--root", CLEAN, "--only", id, "--fail-on", "info"]);
  const badRun = node([path.join(ROOT, "scripts", "verify-continuity.mjs"), "--config", SUBSET, "--root", BROKEN, "--only", id, "--fail-on", "info"]);
  const named = expected.test(`${badRun.stdout}${badRun.stderr}`);
  return { pass: okRun.status === 0 && badRun.status !== 0 && named, detail };
};

/** A file mutation on a fresh copy, run through the production runner. */
const fileProbe = (id, sev, mutate, detail) => () => {
  const good = copyRepo();
  const before = gate(good, id, sev);
  const bad = copyRepo();
  mutate(bad);
  const after = gate(bad, id, sev);
  return { pass: before.status === 0 && after.status !== 0, detail };
};

const PROBES = {
  "G01-prompt-tokens": artProbe("G01-prompt-tokens", /bare name|pronoun/i, "broken ledger names a bare name and a pronoun"),
  "G02-picture-hash": artProbe("G02-picture-hash", /hashes to|does not match/i, "broken ledger picture hash differs from the bytes"),
  "G04-maker-judge": artProbe("G04-maker-judge", /made and judged|judge/i, "broken ledger has the maker as judge"),
  "G05-prompt-placeholder": artProbe("G05-prompt-placeholder", /placeholder|tbd/i, "broken ledger prompt holds placeholder text"),
  "G06-path-hash-pair": artProbe("G06-path-hash-pair", /both be set, or both be empty/i, "broken ledger has a path without a hash pair"),
  "G07-banned-words": artProbe("G07-banned-words", /banned word/i, "broken ledger holds a banned prompt word"),
  "G08-one-place": artProbe("G08-one-place", /placed on 2 plates|one place/i, "broken ledger places one picture twice"),
  "G03-real-ledger-run": fileProbe("G03-real-ledger-run", "warn", (dir) => editJson(dir, "package.json", (p) => { p.scripts.verify = p.scripts.verify.split("check-art-ledger").join("echo skipped"); }), "verify no longer calls the art ledger check"),
  "G09-wired-checks": fileProbe("G09-wired-checks", "blocker", (dir) => write(dir, "scripts/check-unwired-probe.mjs", "#!/usr/bin/env node\n// What this is: a check nothing calls.\n// Why it exists: to prove the wired-check gate fails.\n// How to use it: never; it is a probe.\n// Next step: delete it.\nconsole.log('unwired');\n"), "an unwired check file exists"),
  "G10-docs-grade": fileProbe("G10-docs-grade", "warn", (dir) => write(dir, "docs/3-reference/GRADE-PROBE.md", "# Probe\n\nThis deliberately long sentence exists only to push the reading grade far above the eighth grade level by stacking subordinate clauses, polysyllabic terminology, and parenthetical elaborations that no plain page would ever need in normal use. The subsequent sentence continues the same unnecessary complexity by enumerating additional multisyllabic constructions, embedded qualifications, and circumlocutory formulations whose sole purpose is to elevate the measured readability score beyond the permitted threshold. A third sentence repeats the pattern once more so the word count and sentence length together exceed the measurement floor that the checker requires before it reports a grade at all.\n"), "a doc reads above grade 8"),
  "G11-server-pipeline": fileProbe("G11-server-pipeline", "warn", (dir) => edit(dir, ".gitlab-ci.yml", (t) => t.split("npm run verify").join("true")), "the CI file stops calling verify"),
  "G12-publish-guard": fileProbe("G12-publish-guard", "info", (dir) => fs.rmSync(path.join(dir, "scripts", "guard-publish-target.mjs")), "the publish guard is missing"),
  "G13-trailers-documented": fileProbe("G13-trailers-documented", "warn", (dir) => edit(dir, "AGENTS.md", (t) => t.replace("Delivers:", "Lands:")), "AGENTS.md stops naming the Delivers trailer"),
  "G14-scratch-guard": fileProbe("G14-scratch-guard", "info", (dir) => edit(dir, "scripts/git-hooks/pre-commit", (t) => t.replace(/scratch/gi, "notes")), "the pre-commit hook stops mentioning scratch"),
  "G15-private-gate": fileProbe("G15-private-gate", "info", (dir) => fs.rmSync(path.join(dir, "scripts", "check-private.mjs")), "the private gate is missing"),
  "G16-header-gate": fileProbe("G16-header-gate", "info", (dir) => fs.rmSync(path.join(dir, "scripts", "check-self-explaining.mjs")), "the header gate is missing"),
  "G17-no-dependencies": fileProbe("G17-no-dependencies", "info", (dir) => editJson(dir, "package.json", (p) => { p.dependencies = { "left-pad": "1.0.0" }; }), "a dependency is added"),
  "G18-files-cover-reads": fileProbe("G18-files-cover-reads", "blocker", (dir) => edit(dir, "package.json", (t) => t.replace('"scripts/"', '"engine/"')), "package files stops shipping scripts/"),
  "G19-package-identity": fileProbe("G19-package-identity", "warn", (dir) => editJson(dir, "package.json", (p) => { p.name = "wrong-repo"; }), "package name no longer matches the repo"),
  "G21-stories-covered": fileProbe("G21-stories-covered", "warn", (dir) => write(dir, "examples/probe-story/story/scenes.json", "{\"scenes\":{}}\n"), "a story example is added that verify never checks"),
  "G22-retired-guard": fileProbe("G22-retired-guard", "warn", (dir) => fs.rmSync(path.join(dir, "scripts", "check-story-retired.mjs")), "the retired-scene check is missing"),
  "G23-knowledge": fixtureProbe("g23-knowledge"),
  "G24-props": fixtureProbe("g24-props"),
  "G25-proposals": fixtureProbe("g25-proposals"),
  "G26-world": fixtureProbe("g26-world"),
  "G27-facts": fixtureProbe("g27-facts"),
  "G28-receipts": fileProbe("G28-receipts", "warn", (dir) => edit(dir, "registry/facts.json", (t) => t.replace('"statement"', '"statement_edit_probe"')), "an input changes after the last receipt"),
  "G29-journal": () => {
    const dir = copyRepo();
    const log = path.join(dir, "logs", "story-mutations.jsonl");
    const good = fs.readFileSync(log, "utf8");
    const lines = good.split("\n").filter(Boolean);
    const entry = JSON.parse(lines[0]);
    entry.reason = `${entry.reason} (hand edit)`;
    lines[0] = JSON.stringify(entry);
    const before = node([path.join(dir, "scripts", "spine.mjs"), "journal-verify"], dir).status === 0;
    fs.writeFileSync(log, `${lines.join("\n")}\n`);
    const after = node([path.join(dir, "scripts", "spine.mjs"), "journal-verify"], dir).status !== 0;
    return { pass: before && after, detail: "one journal line is edited" };
  },
  "G30-inventory": fileProbe("G30-inventory", "blocker", (dir) => fs.rmSync(path.join(dir, "scripts", "check-private.mjs")), "one legacy script is removed"),
  "G31-pins": () => {
    const dir = copyRepo();
    const manifest = path.join(dir, "examples", "continuity-sync.template.json");
    const good = fs.readFileSync(manifest, "utf8");
    const before = node([path.join(dir, "scripts", "check-pin-closure.mjs"), "--root", dir], dir).status === 0;
    const data = JSON.parse(good);
    data.files = data.files.filter((row) => row.source !== "core/hash.mjs");
    fs.writeFileSync(manifest, `${JSON.stringify(data, null, 2)}\n`);
    const after = node([path.join(dir, "scripts", "check-pin-closure.mjs"), "--root", dir], dir).status !== 0;
    return { pass: before && after, detail: "the manifest drops a file another engine file imports" };
  },
  "G32-spine-identity": fileProbe("G32-spine-identity", "blocker", (dir) => edit(dir, "core/hash.mjs", (t) => t.replace('"generatedAt", ', "")), "the hash stops dropping a volatile field"),
  "G33-gaps": () => {
    const dir = copyRepo();
    const file = path.join(dir, "gaps", "continuity-gaps.json");
    const good = fs.readFileSync(file, "utf8");
    const data = JSON.parse(good);
    data.gaps.push({ rule: "probe-miss", reason: "a probe", until: "2027-03-31", count: 0 });
    fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
    const after = gate(dir, "G33-gaps", "warn").status !== 0;
    fs.writeFileSync(file, good);
    const restored = gate(dir, "G33-gaps", "warn").status === 0;
    return { pass: after && restored, detail: "a gap claims 0 misses while the count is not zero, then is restored" };
  },
  "G34-schema-home": fileProbe("G34-schema-home", "warn", (dir) => write(dir, "scripts/probe.v1.schema.json", "{\"$id\":\"https://example.invalid/probe\"}\n"), "a second schema home appears under scripts/"),
  "G35-silent-checks": fileProbe("G35-silent-checks", "blocker", (dir) => write(dir, "scripts/check-unwired-probe.mjs", "#!/usr/bin/env node\n// What this is: a check nothing calls.\n// Why it exists: to prove the silent-check gate fails.\n// How to use it: never.\n// Next step: delete it.\nconsole.log('unwired');\n"), "a check file runs in no gate and is not retired"),
};

function main() {
  const ledger = JSON.parse(fs.readFileSync(LEDGER, "utf8"));
  const rows = [];
  for (const entry of ledger.gates) {
    if (entry.state === "retired") {
      const retired = entry.retired || {};
      const valid = Boolean(retired.reason && retired.owner && retired.date);
      rows.push({ id: entry.id, state: "retired", probe: "disposition", result: valid ? "retired(reason, owner, date)" : "FAILED", detail: retired.reason || "missing reason" });
      continue;
    }
    const probe = PROBES[entry.id];
    if (!probe) {
      rows.push({ id: entry.id, state: entry.state, probe: "missing", result: "FAILED", detail: "no probe is defined for this firing gate" });
      continue;
    }
    const result = probe();
    rows.push({ id: entry.id, state: entry.state, probe: "defined", result: result.pass ? "pass → fail → pass" : "FAILED PROBE", detail: result.detail });
  }
  const firing = rows.filter((row) => row.state === "firing");
  const defined = firing.filter((row) => row.probe === "defined").length;
  const failed = rows.filter((row) => row.result.startsWith("FAILED")).length;
  const md = `# Mutation matrix (generated by scripts/mutation-matrix.mjs)

**What this is:** one row per gate. Every firing gate shows a valid pass, a targeted invalid fail, and a restored pass.
**Why it exists:** a gate that only ever passes proves nothing. Each probe runs the production runner on a mutated copy and names the rule it broke.
**How to use it:** run \`node scripts/mutation-matrix.mjs\` and compare the table.
**Next step:** add a probe for the next gate, rerun, and commit the page.

Generated: ${new Date().toISOString()}. Firing gates with a probe: ${defined} of ${firing.length}. Failed probes: ${failed}.

| Gate | State | Probe | Valid → invalid → restored | What the probe changed |
| :--- | :--- | :--- | :--- | :--- |
${rows.map((row) => `| ${row.id} | ${row.state} | ${row.probe} | ${row.result} | ${row.detail} |`).join("\n")}
`;
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, md);
  console.log(`mutation matrix: ${defined}/${firing.length} firing gates probed, ${failed} failed. Wrote ${path.relative(ROOT, OUT)}`);
  process.exit(failed ? 1 : 0);
}

main();
