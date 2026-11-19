/**
 * test/panel-contract.test.mjs: tests for the panel contract schema, its check and the sample chapter.
 *
 * What this is: tests for the panel contract schema, its check and the sample chapter.
 * Why it exists: a story repo copies the schema and the check, so a broken rule would spread to each one.
 * How to use it: run node --test test/panel-contract.test.mjs to check the schema, the rules and the sample.
 * Next step: add a test here when the contract gains a field or a rule.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { validate, loadRegistry } from "../scripts/lib.mjs";
import { checkChapter, wordCount, sharedRun } from "../scripts/check-panel-contract.mjs";

const schema = JSON.parse(fs.readFileSync(path.resolve("schemas/panel-contract.v1.schema.json"), "utf8"));
const registry = loadRegistry(path.resolve("character-registry.json"));
const sample = () => JSON.parse(fs.readFileSync(path.resolve("examples/panel-contract/chapter.json"), "utf8"));
const check = (chapter, s = schema) => checkChapter(chapter, { schema: s, registry });

// Test-only rows. The text is made for the test and is not story data.
const row = (i, extra = {}) => ({
  id: `p${i}`,
  status: "ready",
  art: `slot-${i}`,
  art_notes: `A wide shot of an empty room, picture ${i}.`,
  balloon: { speaker: "{{alex-rivera}}", text: "I keep waiting for the other shoe." },
  ...extra,
});
const readyChapter = (n = 6) => {
  const panels = Array.from({ length: n }, (_, i) => row(i + 1));
  panels[n - 1].stamp = { time: "Friday, 7:30 AM", presentation: "reaching" };
  return { _about: { what: "w", why: "y", how: "h", next: "n" }, schema_version: "panel-contract.v1", chapter: { id: "test", story: "main-story", title: "Test" }, panels };
};

test("the sample chapter fits the schema", () => {
  assert.deepEqual(validate(schema, sample()), []);
});

test("the sample chapter passes the check, and its ending rule waits while rows are draft", () => {
  const r = check(sample());
  assert.deepEqual(r.fails, []);
  assert.equal(r.waits.length, 1);
  assert.ok(r.ready >= 1 && r.draft >= 1);
});

test("the sample moves text only: each art note and balloon is in the sample story", () => {
  const story = JSON.parse(fs.readFileSync(path.resolve(sample().chapter.source), "utf8")).scenes;
  for (const p of sample().panels) {
    const scene = story[p.source.scene];
    assert.ok(scene, `${p.id}: no scene ${p.source.scene}`);
    assert.ok(scene.picture.toLowerCase().includes(p.art_notes.toLowerCase().replace(/\.$/, "")), `${p.id}: art notes not from the scene picture`);
    if (p.balloon) assert.ok(scene.dialogue.some((d) => d.speaker === p.balloon.speaker && d.text === p.balloon.text), `${p.id}: balloon not from the scene`);
  }
});

test("a draft row with only art and art notes is valid", () => {
  const c = readyChapter();
  c.panels[2] = { id: "p3", status: "draft", art: "slot-3", art_notes: "A door." };
  assert.deepEqual(check(c).fails, []);
});

test("a full ready chapter that ends in a stamp passes", () => {
  const r = check(readyChapter());
  assert.deepEqual(r.fails, []);
  assert.deepEqual(r.waits, []);
});

test("a ready chapter whose last panel has no call_it or stamp is refused", () => {
  const c = readyChapter();
  delete c.panels[5].stamp;
  assert.ok(check(c).fails.some((f) => f.includes("no call_it and no stamp")));
});

test("a ready chapter may end in a call_it instead", () => {
  const c = readyChapter();
  delete c.panels[5].stamp;
  c.panels[5].call_it = { question: "What happens next?", options: ["She waits", "She asks", "She leaves"], answer: "She asks", finding_id: "f-01" };
  assert.deepEqual(check(c).fails, []);
});

test("a chapter of 5 or of 9 panels is refused", () => {
  assert.ok(check(readyChapter(5)).fails.some((f) => f.includes("it has 5 panels")));
  assert.ok(check(readyChapter(9)).fails.some((f) => f.includes("it has 9 panels")));
});

test("a caption with no finding id is refused", () => {
  const c = readyChapter();
  c.panels[0].caption = { text: "Waiting feels longer when you watch the clock." };
  assert.ok(check(c).fails.some((f) => f.includes("missing finding_id")));
});

test("a balloon over 12 words and a caption over 25 words are refused", () => {
  const c = readyChapter();
  c.panels[0].balloon.text = "one two three four five six seven eight nine ten eleven twelve thirteen";
  c.panels[1].caption = { finding_id: "f-01", text: Array.from({ length: 26 }, (_, i) => `w${i}`).join(" ") };
  const fails = check(c).fails;
  assert.ok(fails.some((f) => f.includes("balloon has 13 words")));
  assert.ok(fails.some((f) => f.includes("caption has 26 words")));
});

test("the word limits are read from the schema, not the check", () => {
  const s = structuredClone(schema);
  s["x-limits"].balloon_max_words = 3;
  assert.ok(check(readyChapter(), s).fails.some((f) => f.includes("more than 3")));
});

test("a typed name and an unknown token are refused", () => {
  const c = readyChapter();
  c.panels[0].balloon.text = "Alex keeps waiting.";
  c.panels[1].balloon.speaker = "{{no-such-person}}";
  const fails = check(c).fails;
  assert.ok(fails.some((f) => f.includes('types the name "Alex"')));
  assert.ok(fails.some((f) => f.includes("{{no-such-person}}, which is not in the registry")));
});

test("words copied from the art notes into a balloon or caption are refused", () => {
  const c = readyChapter();
  c.panels[0].caption = { finding_id: "f-01", text: "A wide shot of an empty room is where waiting starts." };
  assert.ok(check(c).fails.some((f) => f.includes("caption repeats the art notes")));
  assert.equal(sharedRun("one two three four", "x one two three four y", 4), "one two three four");
  assert.equal(sharedRun("one two three", "one two three", 4), "");
});

test("a call_it needs three options and an answer among them", () => {
  const c = readyChapter();
  c.panels[5].call_it = { question: "Next?", options: ["A", "B"], answer: "C", finding_id: "f-01" };
  const fails = check(c).fails;
  assert.ok(fails.some((f) => f.includes("needs 3 item(s)")));
  assert.ok(fails.some((f) => f.includes("answer is not one of its three options")));
});

test("a ready row needs a balloon or a caption and no open items", () => {
  const c = readyChapter();
  delete c.panels[0].balloon;
  c.panels[1].open_items = ["needs a finding id"];
  const fails = check(c).fails;
  assert.ok(fails.some((f) => f.includes("needs a balloon or a caption")));
  assert.ok(fails.some((f) => f.includes("still lists open items")));
});

test("one picture is used in one panel only", () => {
  const c = readyChapter();
  c.panels[1].art = c.panels[0].art;
  assert.ok(check(c).fails.some((f) => f.includes("is used twice")));
});

test("word count counts a name token as one word", () => {
  assert.equal(wordCount("{{jordan-lee:nickname}}, is this a red flag?"), 6);
});
