/**
 * test/invariants.test.mjs: tests for story invariants and semantic contract checks.
 *
 * What this is: tests for the story invariants gate and semantic contract validator.
 * Why it exists: invariants and semantic contracts catch plot slips and schema drift before ship.
 * How to use it: run node --test test/invariants.test.mjs to verify both checks.
 * Next step: add test cases when new invariant rules or contract fields are defined.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { checkStoryInvariants, validateSemanticContract } from "../scripts/check-story-invariants.mjs";

test("validateSemanticContract passes valid substrate and catches missing/invalid fields", () => {
  const validSubstrate = {
    anti_ekphrastic_banned_nouns: ["wristwatch", "chore jacket", "whiskey tumbler"],
    autonomic_state: "sympathetic_hyperarousal",
    predictive_vector: {
      trigger: "delayed reply timestamp over 12 minutes",
      internal_threat_prediction: "abandonment sequence initiated",
      predicted_action: "compulsive secondary check ping"
    },
    charm_calculus: {
      ipc_coordinate: "NO",
      unbuffered_failure_mode: "anxious pursuit cycle",
      buffering_countermove: "ten-second somatic hold before responding"
    },
    canon_lexicon_ids: ["f-active-inference-social", "f-dual-process-attachment"]
  };

  const okProblems = validateSemanticContract(validSubstrate);
  assert.deepEqual(okProblems, []);

  const invalidSubstrate = {
    ...validSubstrate,
    autonomic_state: "invalid_state"
  };
  const badProblems = validateSemanticContract(invalidSubstrate);
  assert.equal(badProblems.length > 0, true);
  assert.match(badProblems[0], /autonomic_state/);
});

test("checkStoryInvariants passes when no invariants are violated", () => {
  const fakeRegistry = {
    _root: process.cwd(),
    invariants: [
      {
        pattern: "approved of (Morgan|\\{\\{morgan-chen\\}\\})",
        name: "Bob Barker approved of Morgan",
        why: "Bob Barker never met Morgan."
      }
    ]
  };

  const cleanText = "Alex called Jordan from the porch.";
  const result = checkStoryInvariants({
    registry: fakeRegistry,
    files: ["examples/scenes.json"]
  });

  assert.equal(result.pass, true);
  assert.equal(result.hits.length, 0);
  assert.equal(result.invariantsCount, 1);
});

test("checkStoryInvariants detects banned assertion and reports exact file and line", () => {
  import("node:fs").then((fs) => {
    import("node:path").then((path) => {
      import("node:os").then((os) => {
        const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "invariant-test-"));
        const testFile = path.join(tmpDir, "scene.md");
        fs.writeFileSync(testFile, "Line 1: Alex was pacing.\nLine 2: Bob Barker approved of Morgan.\nLine 3: The end.\n");

        const fakeRegistry = {
          _root: tmpDir,
          invariants: [
            {
              pattern: "approved of (Morgan|\\{\\{morgan-chen\\}\\})",
              name: "Bob Barker approved of Morgan",
              why: "Bob Barker was not alive when Alex met Morgan."
            }
          ]
        };

        const result = checkStoryInvariants({
          registry: fakeRegistry,
          root: tmpDir,
          files: [testFile]
        });

        assert.equal(result.pass, false);
        assert.equal(result.hits.length, 1);
        assert.equal(result.hits[0].line, 2);
        assert.equal(result.hits[0].name, "Bob Barker approved of Morgan");
        assert.match(result.hits[0].why, /Bob Barker was not alive/);

        // Cleanup
        fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
      });
    });
  });
});
