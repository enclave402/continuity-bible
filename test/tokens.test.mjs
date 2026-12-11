// What this is: tests for tokenizing names into registry tokens.
// Why it exists: plain names in drafts must become tokens before check passes.
// How to use it: run node --test test/tokens.test.mjs.
// Next step: add test cases when adding token forms or rules.
import test from "node:test";
import assert from "node:assert/strict";
import { loadNames, atomicLabels } from "../scripts/names.mjs";
import { tokenizeText } from "../scripts/tokenize.mjs";

const names = loadNames(process.cwd());
const draft = "Alex texted Morgan at midnight. Morgan Chen never answered, so Alexandra called Jordy.";

test("tokenize replaces every registered name, the main names included", () => {
  assert.equal(
    tokenizeText(draft),
    "{{alex-rivera}} texted {{morgan-chen}} at midnight. {{morgan-chen:full}} never answered, so {{alex-rivera:formal}} called {{jordan-lee:nickname}}.",
  );
});

test("tokenize then resolve gives back the original text", () => {
  assert.equal(names.resolveTokens(tokenizeText(draft)), draft);
});

test("tokenize never rewrites inside an existing token", () => {
  assert.equal(tokenizeText("{{alex-rivera}} and Alex"), "{{alex-rivera}} and {{alex-rivera}}");
});

test("one entry owning a label twice is not shared, and the bare token wins", () => {
  const { list, shared } = atomicLabels({ sam: { name: "Alex", forms: { short: "Alex" } } });
  assert.deepEqual(shared, []);
  assert.deepEqual(list, [["Alex", "{{sam}}"]]);
});

test("a label two entries share is skipped and reported", () => {
  const { list, shared } = atomicLabels({ a: { name: "Alex" }, b: { name: "Alex", full_name: "Alex Kim" } });
  assert.deepEqual(shared, ["Alex"]);
  assert.deepEqual(list, [["Alex Kim", "{{b:full}}"]]);
});

test("an unknown id fails the build instead of printing a name", () => {
  assert.throws(() => names.resolveTokens("He texted {{theo-vanse}} back."), /unknown token \{\{theo-vanse\}\}/);
});

test("check passes on the examples and fails on a written-out name, with the token to write", async () => {
  const { spawnSync } = await import("node:child_process");
  const fs = await import("node:fs");
  const os = await import("node:os");
  const path = await import("node:path");
  const pass = spawnSync(process.execPath, ["scripts/check.mjs"], { encoding: "utf8" });
  assert.equal(pass.status, 0, pass.stderr);
  assert.match(pass.stdout, /character registry: pass \(5 entries, 69 labels resolved on 5 surfaces/); // three people, two props; scenes, art, cards, shot sheet with a product card, and the story folder's scene records
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ntssot-"));
  fs.cpSync(process.cwd(), dir, { recursive: true, filter: (src) => !path.relative(process.cwd(), src).split(path.sep).some((p) => [".git", "node_modules", ".worktrees", ".context", "research"].includes(p)) });
  fs.appendFileSync(path.join(dir, "examples/sample-scene.md"), "\nAlex waited.\n");
  const fail = spawnSync(process.execPath, ["scripts/check.mjs"], { cwd: dir, encoding: "utf8" });
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  assert.equal(fail.status, 1);
  assert.match(fail.stderr, /names "Alex" in a token source\. Fix: write \{\{alex-rivera\}\}/);
});

test("tokenize never rewrites a card's own label (scene_name) unless told to", async () => {
  const { tokenizeValue } = await import("../scripts/tokenize.mjs");
  const card = { characters: { "alex-rivera": { scene_name: "Alex", note: "Alex wears the watch" } } };
  const out = tokenizeValue(card, "");
  assert.equal(out.characters["alex-rivera"].scene_name, "Alex");
  assert.equal(out.characters["alex-rivera"].note, "{{alex-rivera}} wears the watch");
});
