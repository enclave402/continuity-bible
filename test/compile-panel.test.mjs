/**
 * test/compile-panel.test.mjs: tests for the panel prompt compiler and schemas.
 *
 * What this is: tests for the panel compiler, schemas, and CLI tool.
 * Why it exists: so panel prompts, negative tokens, and image anchors compile without drift.
 * How to use it: run node --test test/compile-panel.test.mjs to run all checks.
 * Next step: add a test here when compile-panel gains a new option.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { checkSpec } from "../scripts/check-panel-spec.mjs";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { compilePanel, outfitNegatives, assemblePositivePrompt, assembleNegativePrompt, assembleReferenceAttachments } from "../scripts/compile-panel.mjs";
import { validate, readJson } from "../scripts/lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SPEC_SCHEMA = readJson(path.join(ROOT, "schemas", "panel-prompt-spec.v1.schema.json"));
const ORIGIN_SCHEMA = readJson(path.join(ROOT, "schemas", "art-origin.v1.schema.json"));

test("outfitNegatives extracts negative tokens from matching outfits", () => {
  const outfits = {
    "rain-coat": {
      layers: { outer: "black coat" },
      negative_tokens: ["bare leg", "detached hood"]
    }
  };
  const negs = outfitNegatives("rain-coat", outfits);
  assert.deepEqual(negs, ["bare leg", "detached hood"]);
});

test("assemblePositivePrompt layers visual description, characters, props, and suffix", () => {
  const result = assemblePositivePrompt({
    visualDescription: "Night, heavy rain on Mercer St.",
    continuityNotes: "Sam: tailored wool coat over silk blouse.",
    propBlocks: ["Gold tonneau watch on left wrist."],
    promptSuffix: "Draw no words."
  });
  assert.equal(
    result,
    "Night, heavy rain on Mercer St. Sam: tailored wool coat over silk blouse. Gold tonneau watch on left wrist. Draw no words."
  );
});

test("assembleNegativePrompt deduplicates negative tokens across props and outfits", () => {
  const neg = assembleNegativePrompt({
    propNegatives: ["circular watch", "smartwatch"],
    outfitNegativesList: ["bare leg", "circular watch"],
    exclusiveMarkers: ["origami crane"],
    bannedTokens: ["comic book"]
  });
  assert.equal(neg, "circular watch, smartwatch, bare leg, origami crane, comic book");
});

test("assembleReferenceAttachments writes the roles the panel spec check reads", () => {
  const attachments = assembleReferenceAttachments({
    identityAnchors: [{ character: "sam-hayes", path: "references/sam_identity.png" }],
    styleAnchors: ["references/style_master.png"],
    propAnchors: ["references/props/watch_iso.png"]
  });
  assert.equal(attachments.length, 3);
  assert.deepEqual(attachments[0], { role: "identity", character: "sam-hayes", kind: "face_and_turnaround", path: "references/sam_identity.png", description: "Subject identity anchor" });
  assert.deepEqual(attachments[1], { role: "style", kind: "lighting_and_palette", path: "references/style_master.png", description: "Style and atmosphere anchor" });
  assert.deepEqual(attachments[2], { role: "prop", kind: "hero_prop_turnaround", path: "references/props/watch_iso.png", description: "Hero prop detail anchor" });
});

test("compilePanel produces a valid panel prompt specification matching schemas", () => {
  const sceneData = {
    slug: "the-mercer-and-prince-downpour",
    story: "dating-red-flags",
    story_day: "day-3-saturday-loft",
    in_universe_time: "Saturday Night — 11:45 PM",
    visualDescription: "Night, heavy rain. Sam stands soaked at the corner of Mercer and Prince.",
    prompt_suffix: "Draw no words, letters, numerals, or timestamps.",
    atmosphere_anchor: "references/atmosphere_mercer.png",
    characters: [
      {
        name: "{{jordan-lee}}",
        wardrobe: {
          outer: "tailored wool coat",
          top: "wine-colored silk blouse",
          bottom: "black trousers",
          shoes: "boots"
        },
        hair_and_makeup: "dark curls plastered with rain",
        action: "clutching jacket closed at collar",
        identity_anchor: "references/sam_identity.png",
        props: [
          {
            name: "Art Deco tonneau watch",
            prompt_tokens: "Vintage Art Deco tonneau watch worn on left wrist.",
            negative_tokens: ["circular watch", "round bezel", "smartwatch"],
            reference_image_path: "references/props/sam_watch_iso.png"
          }
        ]
      }
    ]
  };

  const payload = compilePanel({ sceneData, root: ROOT, registry: path.join(ROOT, "character-registry.json") });

  // Schema validations
  assert.deepEqual(validate(SPEC_SCHEMA, payload), []);
  assert.deepEqual(validate(ORIGIN_SCHEMA, payload.art_origin), []);

  // Structural assertions
  assert.equal(payload.schema_version, "panel-prompt-spec.v1");
  assert.equal(payload.scene_slug, "the-mercer-and-prince-downpour");
  assert.match(payload.assembled_positive_prompt, /tailored wool coat over wine-colored silk blouse/);
  assert.match(payload.assembled_positive_prompt, /Vintage Art Deco tonneau watch/);
  assert.match(payload.assembled_negative_prompt, /circular watch/);
  assert.equal(payload.reference_attachments.length, 3);
  assert.ok(payload.art_origin.forbidden_redo_paths.includes("local inpainting"));
  assert.ok(payload.art_origin.forbidden_redo_paths.includes("a different image model"));
});

test("compile-panel.mjs CLI executes successfully with --scene and --json", () => {
  const cli = path.join(ROOT, "scripts", "compile-panel.mjs");
  const stdout = execFileSync("node", [cli, "--scene", "cli-test-panel", "--json"], { encoding: "utf8" });
  const data = JSON.parse(stdout);
  assert.equal(data.scene_slug, "cli-test-panel");
  assert.deepEqual(validate(SPEC_SCHEMA, data), []);
});

test("compile-panel.mjs CLI fails with exit code 2 when --scene is missing", () => {
  const cli = path.join(ROOT, "scripts", "compile-panel.mjs");
  assert.throws(
    () => execFileSync("node", [cli], { encoding: "utf8" }),
    (error) => error.status === 2
  );
});

// The compiler and the panel spec check state one contract. These tests run one through the other.
const RULES = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts", "panel-spec-rules.config.json"), "utf8"));
const cornerScene = (extra = {}) => ({
  slug: "the-corner-in-the-rain",
  story: "example",
  visualDescription: "Night, heavy rain. {{jordan-lee}} stands alone on a street corner, a cracked phone held up close.",
  prompt_suffix: "Draw no words, letters, numerals, or timestamps.",
  style_anchor: "examples/story/art/main_the-porch.png",
  characters: [{ name: "{{jordan-lee}}", wardrobe: { outer: "black jacket", base: "grey top", footwear: "boots" }, identity_anchor: "docs/4-explanation/assets/before-after/sam-face-review.jpg" }],
  ...extra
});

test("a scene with its cast and anchors compiles to a spec the panel spec check passes", () => {
  const spec = compilePanel({ sceneData: cornerScene(), root: ROOT, registry: path.join(ROOT, "character-registry.json") });
  assert.deepEqual(validate(SPEC_SCHEMA, spec), []);
  assert.deepEqual(spec.scene_cast, ["jordan-lee"]);
  assert.equal(spec.rules.no_text, true);
  assert.deepEqual(checkSpec(spec, RULES, ROOT), []);
});

test("the same scene with no style picture compiles to a spec the check fails", () => {
  const spec = compilePanel({ sceneData: cornerScene({ style_anchor: undefined }), root: ROOT, registry: path.join(ROOT, "character-registry.json") });
  assert.match(checkSpec(spec, RULES, ROOT).join("\n"), /no style picture/);
});

test("a label with no character card is an extra, not cast, and needs no face picture", () => {
  const scene = cornerScene();
  scene.characters.push({ name: "Bystander" });
  const spec = compilePanel({ sceneData: scene, root: ROOT, registry: path.join(ROOT, "character-registry.json") });
  assert.deepEqual(spec.scene_cast, ["jordan-lee"]);
  assert.deepEqual(spec.scene_extras, ["Bystander"]);
  assert.deepEqual(checkSpec(spec, RULES, ROOT), []);
});
