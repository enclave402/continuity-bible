// What this is: proof that a gate answers from the injected spine, not from a registry file it reopens.
// Why it exists: a shared loader is not enough if a consumer can bypass the validated snapshot with a decoy file.
// How to use it: node --test test/spine-authority.test.mjs (also part of npm run verify).
// Next step: when a gate gains a registry read, add the case that shows the decoy ignored.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { open } from "../core/spine.mjs";
import { run as knowledgeGate } from "../scripts/gates/g23-knowledge.mjs";
import { run as propsGate } from "../scripts/gates/g24-props.mjs";
import { run as proposalsGate } from "../scripts/gates/g25-proposals.mjs";
import { run as worldGate } from "../scripts/gates/g26-world.mjs";
import { run as factsGate } from "../scripts/gates/g27-facts.mjs";

const TMP = fs.realpathSync(os.tmpdir());
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const COPY = ["canon", "registry", "schemas", "core", "scripts", "examples/story", "gaps", "character-registry.json", "package.json", "logs"];

function freshRepo() {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(TMP, "spine-authority-")));
  for (const rel of COPY) {
    const from = path.join(ROOT, rel);
    if (fs.existsSync(from)) fs.cpSync(from, path.join(dir, rel), { recursive: true });
  }
  fs.rmSync(path.join(dir, "logs", "story-mutations.jsonl"), { force: true });
  return dir;
}

test("a gate answers from the injected spine even when the registry file is replaced with a decoy", () => {
  const dir = freshRepo();
  const spine = open(dir);
  const before = propsGate(spine).problems;
  assert.deepEqual(before, []);

  // Replace the file on disk with a registry that names no prop owner at all.
  const file = path.join(dir, "character-registry.json");
  const decoy = JSON.parse(fs.readFileSync(file, "utf8"));
  for (const id of Object.keys(decoy.characters || {})) {
    if (decoy.characters[id].kind === "prop") decoy.characters[id].kind = "person";
  }
  fs.writeFileSync(file, `${JSON.stringify(decoy, null, 2)}\n`);

  const afterInjected = propsGate(spine).problems;
  assert.deepEqual(afterInjected, before, "the gate must use the snapshot it was handed");

  const fresh = propsGate(open(dir)).problems;
  assert.notDeepEqual(fresh, [], "a fresh read of the decoy file must see the change, so the file really changed");
});

test("a gate that never opens the registry does not notice a decoy that only the spine can see", () => {
  const dir = freshRepo();
  const spine = open(dir);
  const file = path.join(dir, "registry", "facts.json");
  const decoy = JSON.parse(fs.readFileSync(file, "utf8"));
  decoy.facts.push({ id: "fact.9999", statement: "a decoy fact", establishedAt: { chapter: 1, scene: 1 }, evidence: [{ path: "examples/story/scenes.json", lines: "1" }] });
  fs.writeFileSync(file, `${JSON.stringify(decoy, null, 2)}\n`);
  assert.deepEqual(factsGate(spine).problems, [], "the injected snapshot still holds the old fact set");
  assert.equal(open(dir).index.counts.characters, spine.index.counts.characters);
});

test("no gate file imports the registry loader directly", () => {
  const gates = fs.readdirSync(path.join(ROOT, "scripts", "gates")).filter((name) => name.endsWith(".mjs"));
  const offenders = gates.filter((name) => fs.readFileSync(path.join(ROOT, "scripts", "gates", name), "utf8").includes("loadRegistryAt"));
  assert.deepEqual(offenders, [], "a gate must take run(spine), not load the file again");
});

test("the reader guard allows only the loader chain and the cross-repo comparator", () => {
  const config = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts", "guard-registry-readers.config.json"), "utf8"));
  assert.deepEqual(config.loader, ["core/registry.mjs", "core/spine.mjs", "scripts/lib.mjs", "scripts/names.mjs", "scripts/sync-continuity-ssot.mjs"]);
  assert.ok(!config.loader.some((file) => file.includes("/gates/")), "no gate is an allowed reader");
});

test("record gates reject a root string and require an opened spine", () => {
  const dir = freshRepo();
  for (const [name, gate] of [["g23", knowledgeGate], ["g24", propsGate], ["g25", proposalsGate], ["g26", worldGate], ["g27", factsGate]]) {
    assert.throws(() => gate(dir), /opened spine|spine/i, `${name} must reject a raw root string`);
  }
});

test("contradictory decoys on every authority type are ignored by the injected spine snapshot", () => {
  const dir = freshRepo();
  const spine = open(dir);
  for (const [name, gate] of [["g23", knowledgeGate], ["g24", propsGate], ["g25", proposalsGate], ["g26", worldGate], ["g27", factsGate]]) {
    assert.deepEqual(gate(spine).problems, [], `${name} must pass on clean initial spine`);
  }

  // 1. canon/CANON.md decoy
  fs.writeFileSync(path.join(dir, "canon", "CANON.md"), "# Canon\n```json canon-data\n{\"entries\":{}}\n```\n");
  assert.ok(spine.canon && Object.keys(spine.canon.entries || {}).length > 0, "injected spine keeps original canon");

  // 2. registry/props.json decoy (unknown owner)
  const propsFile = path.join(dir, "registry", "props.json");
  const propsDecoy = JSON.parse(fs.readFileSync(propsFile, "utf8"));
  propsDecoy.props.push({ id: "decoy-prop", owner: "nobody-here", state: "held", chapter: 1, scene: 1, evidence: [{ path: "examples/story/scenes.json", lines: "1" }] });
  fs.writeFileSync(propsFile, `${JSON.stringify(propsDecoy, null, 2)}\n`);
  assert.deepEqual(propsGate(spine).problems, []);
  assert.notDeepEqual(propsGate(open(dir)).problems, []);

  // 3. registry/facts.json decoy (missing evidence / bad fact)
  const factsFile = path.join(dir, "registry", "facts.json");
  const factsDecoy = JSON.parse(fs.readFileSync(factsFile, "utf8"));
  factsDecoy.facts.push({ id: "fact.decoy", statement: "broken decoy", establishedAt: { chapter: 99, scene: 99 }, evidence: [] });
  fs.writeFileSync(factsFile, `${JSON.stringify(factsDecoy, null, 2)}\n`);
  assert.deepEqual(factsGate(spine).problems, []);
  assert.notDeepEqual(factsGate(open(dir)).problems, []);

  // 4. registry/knowledge/*.json decoy (unknown fact)
  const knowFile = path.join(dir, "registry", "knowledge", "jordan-lee.json");
  const knowDecoy = JSON.parse(fs.readFileSync(knowFile, "utf8"));
  knowDecoy.knows.push({ factId: "fact.nonexistent", chapter: 1, scene: 1, evidence: [{ path: "examples/story/scenes.json", lines: "1" }] });
  fs.writeFileSync(knowFile, `${JSON.stringify(knowDecoy, null, 2)}\n`);
  assert.deepEqual(knowledgeGate(spine).problems, []);
  assert.notDeepEqual(knowledgeGate(open(dir)).problems, []);

  // 5. registry/timeline.json & registry/world/**/*.json decoys
  const timelineFile = path.join(dir, "registry", "timeline.json");
  const timeDecoy = JSON.parse(fs.readFileSync(timelineFile, "utf8"));
  timeDecoy.events.push({ id: "evt-decoy", chapter: 1, scene: 1, worldTime: "invalid-date", evidence: [] });
  fs.writeFileSync(timelineFile, `${JSON.stringify(timeDecoy, null, 2)}\n`);
  const worldFile = path.join(dir, "registry", "world", "workshop", "v1.json");
  const worldDecoy = JSON.parse(fs.readFileSync(worldFile, "utf8"));
  worldDecoy.version = 999;
  fs.writeFileSync(worldFile, `${JSON.stringify(worldDecoy, null, 2)}\n`);
  assert.deepEqual(worldGate(spine).problems, []);
  assert.notDeepEqual(worldGate(open(dir)).problems, []);

  // 6. proposals/*.json decoy
  fs.mkdirSync(path.join(dir, "proposals"), { recursive: true });
  fs.writeFileSync(path.join(dir, "proposals", "decoy-bad.json"), "{\"schema\":\"bad\",\"status\":\"approved\"}\n");
  assert.deepEqual(proposalsGate(spine).problems, []);
  assert.notDeepEqual(proposalsGate(open(dir)).problems, []);
});
