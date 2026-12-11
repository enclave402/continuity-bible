// What this is: tests for scripts/build-derived-fields.mjs (B3 derived fields).
// Why it exists: derived look, face, prompt tokens, and canon tags must come from the spine and fail --check if hand-edited.
// How to use it: node --test test/derived-fields.test.mjs
// Next step: keep derived builders deterministic whenever new spine fields are added.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { deriveForCharacter, buildDerivedRegistry } from "../scripts/build-derived-fields.mjs";

const sampleV2 = {
  registry_version: 2,
  characters: {
    "lead-one": {
      identity: { name: "Lead", kind: "person", stories: { story: "book-one" } },
      spine: {
        body: {
          height_cm: 170,
          heads_tall: 7.5,
          build: "lean build",
          skin: ["warm brown skin"],
          hair: ["short dark curls"],
          face: ["oval face", "brown eyes"],
          face_dna: {
            bone_structure: "oval jaw",
            skin_phenotype: "warm brown skin",
            eyes_and_brows: "dark brown eyes",
            nose_and_mouth: "straight nose",
            rooted_hair: "short dark curls"
          }
        },
        marks: [{ kind: "scar", location: "left brow" }],
        devices: [{ name: "round wire glasses" }],
        never: ["straight blonde hair", "green eyes"]
      }
    }
  }
};

test("deriveForCharacter builds forms.look, forms.face, prompt_tokens, negative_tokens, and canon_tags", () => {
  const derived = deriveForCharacter(sampleV2.characters["lead-one"]);
  assert.match(derived.forms.look, /170 cm/);
  assert.match(derived.forms.look, /scar on left brow/);
  assert.match(derived.forms.look, /round wire glasses/);
  assert.match(derived.forms.face, /oval jaw/);
  assert.deepEqual(derived.negative_tokens, ["straight blonde hair", "green eyes"]);
  assert.equal(derived.canon_tags.height_cm, 170);
  assert.equal(derived.canon_tags.avoid, "straight blonde hair, green eyes");
});

test("CLI --in-place builds derived fields and --check catches hand edits", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cb-derived-"));
  const file = path.join(dir, "character-registry.json");
  fs.writeFileSync(file, JSON.stringify(sampleV2, null, 2));

  const failBefore = spawnSync(process.execPath, ["scripts/build-derived-fields.mjs", "--input", file, "--check"], { encoding: "utf8" });
  assert.equal(failBefore.status, 1);

  const build = spawnSync(process.execPath, ["scripts/build-derived-fields.mjs", "--input", file, "--in-place"], { encoding: "utf8" });
  assert.equal(build.status, 0, build.stderr);

  const passAfter = spawnSync(process.execPath, ["scripts/build-derived-fields.mjs", "--input", file, "--check"], { encoding: "utf8" });
  assert.equal(passAfter.status, 0, passAfter.stderr);

  const tampered = JSON.parse(fs.readFileSync(file, "utf8"));
  tampered.characters["lead-one"].derived.forms.look = "hand edited look";
  fs.writeFileSync(file, JSON.stringify(tampered, null, 2));

  const failTampered = spawnSync(process.execPath, ["scripts/build-derived-fields.mjs", "--input", file, "--check"], { encoding: "utf8" });
  assert.equal(failTampered.status, 1);

  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
});
