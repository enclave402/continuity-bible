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
import { run as propsGate } from "../scripts/gates/g24-props.mjs";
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
