/**
 * What this is: Tests for the continuity-bible essential skills and manifest.
 * Why it exists: Proves all 6 agent skills conform to Karpathy principles and Agent Skills standards.
 * How to use it: Run node --test test/skills-manifest.test.mjs to execute these checks.
 * Next step: Run npm test to verify the full suite.
 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fkGrade } from "../scripts/reading-grade.mjs";

const ROOT = path.resolve(new URL(import.meta.url).pathname, "../..");

test("skills manifest exists and defines the 6 essential skills", () => {
  const manifestPath = path.join(ROOT, "skills/skills-manifest.json");
  assert.ok(fs.existsSync(manifestPath), "skills-manifest.json must exist");

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  assert.equal(manifest.name, "continuity-bible-skills");

  const expectedSkills = [
    "continuity-bible",
    "character-lock",
    "same-art-style",
    "scene-continuity",
    "fix-drift",
    "reader-panel"
  ];

  for (const id of expectedSkills) {
    assert.ok(manifest.skills[id], `Manifest must define skill ${id}`);
    assert.ok(manifest.skills[id].plain_title, `Skill ${id} must have plain_title`);
    assert.ok(manifest.skills[id].seo_primary, `Skill ${id} must have seo_primary`);
    assert.ok(manifest.skills[id].cli_command, `Skill ${id} must have cli_command`);
    assert.ok(manifest.skills[id].interactive_prompt, `Skill ${id} must have interactive_prompt`);
  }
});

test("every skill matches directory name, has Karpathy preamble and reads at grade <= 8.0", () => {
  const manifestPath = path.join(ROOT, "skills/skills-manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

  for (const [id, meta] of Object.entries(manifest.skills)) {
    const skillFile = path.join(ROOT, meta.path);
    assert.ok(fs.existsSync(skillFile), `SKILL.md must exist at ${meta.path}`);
    const content = fs.readFileSync(skillFile, "utf8");

    // Frontmatter name matches folder
    const nameMatch = content.match(/^name:\s*([a-z0-9-]+)/m);
    assert.ok(nameMatch, `Skill ${id} must have frontmatter name`);
    assert.equal(nameMatch[1], id, `Frontmatter name must equal folder name for ${id}`);

    // Description is non-empty and under 300 chars
    const descMatch = content.match(/^description:\s*"([^"]+)"/m);
    assert.ok(descMatch, `Skill ${id} must have a quoted description`);
    assert.ok(descMatch[1].length <= 300, `Description for ${id} must be <= 300 chars (got ${descMatch[1].length})`);

    // Karpathy preamble checks
    assert.match(content, /# ROLE:/, `Skill ${id} must have ROLE in preamble`);
    assert.match(content, /# READS LIKE:/, `Skill ${id} must have READS LIKE in preamble`);
    assert.match(content, /# COMPANION:/, `Skill ${id} must have COMPANION in preamble`);
    assert.match(content, /# DO NOT:/, `Skill ${id} must have DO NOT in preamble`);

    // Amnesiac header checks
    const lines = [
      content.match(/\*\*What this is:\*\*\s*(.+)/)?.[1] || "",
      content.match(/\*\*Why it exists:\*\*\s*(.+)/)?.[1] || "",
      content.match(/\*\*How to use it:\*\*\s*(.+)/)?.[1] || "",
      content.match(/\*\*Next step:\*\*\s*(.+)/)?.[1] || ""
    ].filter(Boolean);
    assert.equal(lines.length, 4, `Skill ${id} must have all 4 amnesiac lines`);

    const headerText = lines.join(" ");
    const grade = fkGrade(headerText);
    assert.ok(grade !== null && grade <= 8.0, `Header FK grade for ${id} must be <= 8.0, got ${grade}`);

    // Privacy check: no private names or local paths
    const forbidden = [
      new RegExp("\\b" + ["T", "h", "e", "o"].join("") + "\\b", "i"),
      new RegExp("\\b" + ["S", "a", "m"].join("") + "\\b(?![-_]tonneau)", "i"),
      new RegExp(["/Users/", "return", "to", "innocense"].join(""), "i"),
      new RegExp(["relator", "-app"].join(""), "i")
    ];
    for (const pat of forbidden) {
      assert.ok(!pat.test(content), `Skill ${id} must not match forbidden pattern ${pat}`);
    }
  }
});
