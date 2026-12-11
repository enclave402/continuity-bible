/**
 * What this is: tests for pronoun tokens such as {{alex-rivera:subject}}, which names.mjs fills from the registry.
 * Why it exists: a story must never guess a pronoun. The words come from the character's entry, or the build stops.
 * How to use it: node --test test/pronoun-tokens.test.mjs
 * Next step: if you add a pronoun slot to PRONOUN_SLOTS in scripts/names.mjs, add its case here first.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadNames, PRONOUN_SLOTS } from "../scripts/names.mjs";

/** A temp folder holding only a registry with these entries, read back through loadNames. */
function namesFor(characters) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ntssot-pronouns-"));
  fs.writeFileSync(path.join(dir, "character-registry.json"), JSON.stringify({ characters }, null, 2));
  try { return loadNames(dir); } finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }); }
}

const SHE = { subject: "she", object: "her", possessive: "her", possessive_pronoun: "hers", reflexive: "herself", source: "canon.md" };
const names = namesFor({
  "rowan-thorne": { name: "Rowan", kind: "person", story: "s", pronouns: SHE },
  "kit-vale": { name: "Kit", kind: "person", story: "s", pronouns: "unknown" },
  "ash-moor": { name: "Ash", kind: "person", story: "s" },
  "lee-park": { name: "Lee", kind: "person", story: "s", pronouns: { ...SHE, subject: "he/they" } },
  "jo-reed": { name: "Jo", kind: "person", story: "s", pronouns: { subject: "he", object: "him", possessive: "his", source: "canon.md" } },
});

test("each pronoun slot reads its word from the entry, and independent reads possessive_pronoun", () => {
  assert.deepEqual(Object.keys(PRONOUN_SLOTS), ["subject", "object", "possessive", "independent", "reflexive"]);
  assert.equal(names.resolveTokens("{{rowan-thorne}} said {{rowan-thorne:subject}} would go."), "Rowan said she would go.");
  assert.equal(names.resolveTokens("{{rowan-thorne:object}} {{rowan-thorne:possessive}} {{rowan-thorne:independent}} {{rowan-thorne:reflexive}}"), "her her hers herself");
});

test("pronouns the registry calls unknown, or never states, stop the build with a fix", () => {
  assert.throws(() => names.resolveTokens("{{kit-vale:subject}}"), /no subject pronoun: the registry says pronouns are "unknown" for kit-vale\. Fix:/);
  assert.throws(() => names.resolveTokens("{{ash-moor:object}}"), /no object pronoun: the registry says pronouns are missing for ash-moor\. Fix:/);
  assert.throws(() => names.resolveTokens("{{jo-reed:reflexive}}"), /no reflexive pronoun: the registry says pronouns have no reflexive for jo-reed\. Fix:/);
});

test("a slot holding two words is ambiguous and stops the build", () => {
  assert.throws(() => names.resolveTokens("{{lee-park:subject}}"), /is ambiguous: the registry holds "he\/they" for lee-park/);
});

test("a form the entry declares with a pronoun slot's name still wins, as every declared form does", () => {
  const own = namesFor({ "sky-ward": { name: "Sky", kind: "person", story: "s", pronouns: SHE, forms: { subject: "Sky herself" } } });
  assert.equal(own.resolveTokens("{{sky-ward:subject}}"), "Sky herself");
});

test("the registry check accepts a pronoun slot in a token source, and still names a slot that does not exist", async () => {
  const { spawnSync } = await import("node:child_process");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ntssot-pronoun-gate-"));
  try {
    const registry = { registry_version: 1, characters: { "rowan-thorne": { name: "Rowan", kind: "person", story: "s", role: "lead", pronouns: SHE } }, token_sources: [{ file: "page.md" }], coverage: { ignore: ["**"] } };
    fs.writeFileSync(path.join(dir, "character-registry.json"), JSON.stringify(registry, null, 2));
    fs.writeFileSync(path.join(dir, "canon.md"), "Rowan: she/her.\n");
    fs.writeFileSync(path.join(dir, "page.md"), "{{rowan-thorne}} said {{rowan-thorne:subject}} would bring {{rowan-thorne:possessive}} key.\n");
    const ok = spawnSync(process.execPath, [path.resolve("scripts/check.mjs"), "--registry", path.join(dir, "character-registry.json")], { cwd: dir, encoding: "utf8" });
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    fs.writeFileSync(path.join(dir, "page.md"), "{{rowan-thorne}} said {{rowan-thorne:subjekt}} would go.\n");
    const bad = spawnSync(process.execPath, [path.resolve("scripts/check.mjs"), "--registry", path.join(dir, "character-registry.json")], { cwd: dir, encoding: "utf8" });
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /\{\{rowan-thorne:subjekt\}\}: rowan-thorne has no form "subjekt"\. Fix: use one of .*\{\{rowan-thorne:subject\}\}/);
  } finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }); }
});
