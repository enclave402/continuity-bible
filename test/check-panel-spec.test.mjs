/**
 * What this is: the tests for the panel spec check (scripts/check-panel-spec.mjs).
 * Why it exists: a check that never fails proves nothing. Each bad example must fail for its own reason, and the good one must pass.
 * How to use it: node --test test/check-panel-spec.test.mjs, or npm test.
 * Next step: when a new kind of drifted prompt shows up, add it to examples/panel-spec/ and a test here.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { checkSpec, layersOf, withoutNegations, RULES_PATH } from "../scripts/check-panel-spec.mjs";

const rules = JSON.parse(fs.readFileSync(RULES_PATH, "utf8"));
const spec = (name) => JSON.parse(fs.readFileSync(`examples/panel-spec/${name}.json`, "utf8"));
const problems = (name) => checkSpec(spec(name), rules);

test("a clean spec passes", () => assert.deepEqual(problems("good"), []));
test("a spec that fights itself fails on text, outfits and the hidden prop", () => {
  const p = problems("bad-fights-itself").join("\n");
  assert.match(p, /asks for text/);
  assert.match(p, /two shoes pieces/);
  assert.match(p, /two outer pieces/);
  assert.match(p, /both shown .* and hidden/);
});
test("no identity picture fails", () => assert.match(problems("bad-no-identity").join("\n"), /no identity picture for alex-rivera/));
test("no style picture fails", () => assert.match(problems("bad-no-style").join("\n"), /no style picture/));
test("a character outside the scene cast fails", () => assert.match(problems("bad-wrong-cast").join("\n"), /morgan-chen is in the prompt but not in the scene's cast/));
test("a banned word asked for fails", () => assert.match(problems("bad-banned-word-asked").join("\n"), /asks for words it also bans \("smartwatch"\)/));
test("a missing picture file fails", () => {
  const s = spec("good");
  s.reference_attachments[0].path = "examples/panel-spec/no-such-file.png";
  assert.match(checkSpec(s, rules).join("\n"), /not on disk/);
});
test("a ban sentence is not read as a request", () => assert.equal(withoutNegations("Rain. Draw no words or signs.", rules), "Rain."));
test("layers worn one over another are one outfit, not two", () => assert.deepEqual(layersOf("camel wool coat, cream cashmere sweater, ivory camisole, ankle boots", rules), { outer: ["coat"], mid: ["sweater"], under: ["camisole"], shoes: ["boots"] }));
test("a prop that is worn but hidden is not a contradiction", () => {
  const s = spec("good");
  s.assembled_positive_prompt = s.assembled_positive_prompt.replace("Her watch is hidden under her sleeve.", "A vintage watch is worn on the left wrist, hidden under her sleeve.");
  assert.deepEqual(checkSpec(s, rules), []);
});
test("a walk-on role listed as an extra is allowed in the prompt", () => {
  const s = spec("good");
  s.scene_extras = ["Manager"];
  s.continuity.characters.push({ id: "Manager", wardrobe: "grey suit" });
  assert.deepEqual(checkSpec(s, rules), []);
});
test("a walk-on role not listed as an extra still fails", () => {
  const s = spec("good");
  s.continuity.characters.push({ id: "Manager", wardrobe: "grey suit" });
  assert.match(checkSpec(s, rules).join(), /Manager is in the prompt but not in the scene's cast/);
});
test("two pieces in two clothing slots are layering", () => {
  const s = spec("good");
  s.continuity.characters[0].wardrobe_layers = { mid: "charcoal knit lounge shirt", base: "white tee" };
  assert.deepEqual(checkSpec(s, rules), []);
});
test("two shoes in one clothing slot fail", () => {
  const s = spec("good");
  s.continuity.characters[0].wardrobe_layers = { footwear: "black heels, then boots in the rain" };
  assert.match(checkSpec(s, rules).join(), /alex-rivera's footwear names two shoes pieces/);
});
test("a longer garment name is not counted twice", () => assert.deepEqual(layersOf("an ivory slip dress", rules), { dress: ["slip dress"] }));
