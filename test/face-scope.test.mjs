/**
 * face-scope.test.mjs: unit tests for the face-scope gate.
 *
 * What this is: tests for the face-scope gate module.
 * Why it exists: to test face-scope filtering and error rules for panel counts.
 * How to use it: run node --test test/face-scope.test.mjs.
 * Next step: run npm run verify to test the whole project.
 */

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  countAppearances,
  determineFaceScope,
  isEligibleCharacter,
  loadThresholds,
  normalizeCharacterId,
  resolveScopeConfig,
  DEFAULT_THRESHOLDS_PATH
} from "../scripts/gates/face-scope.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GATE_SCRIPT = path.join(HERE, "..", "scripts", "gates", "face-scope.mjs");

function buildSampleConfig(overrides = {}) {
  return {
    min_panels: 2,
    eligible_kinds: ["person"],
    excluded_kinds: ["prop", "object", "setting", "vehicle", "generic", "stand-in"],
    excluded_roles: ["generic", "stand-in", "crowd", "extra", "background"],
    stand_in_flags: ["stand_in", "generic", "is_generic", "is_stand_in"],
    ...overrides
  };
}

function buildSampleRegistry() {
  return {
    characters: {
      "cast-lead": {
        name: "Lead",
        kind: "person",
        role: "Main protagonist"
      },
      "cast-support": {
        name: "Support",
        kind: "person",
        role: "Partner"
      },
      "cast-cameo": {
        name: "Cameo",
        kind: "person",
        role: "Shopkeeper"
      },
      "generic-standin": {
        name: "Standin",
        kind: "person",
        stand_in: true,
        role: "Lighting stand-in"
      },
      "crowd-extra": {
        name: "Crowd",
        kind: "person",
        role: "Street crowd extra"
      },
      "prop-item": {
        name: "Item",
        kind: "prop",
        role: "Vintage key"
      },
      "vehicle-item": {
        name: "Car",
        kind: "vehicle",
        role: "Getaway vehicle"
      }
    }
  };
}

test("face-scope gate unit test suite", async (t) => {
  await t.test("1. character below min_panels is excluded from face-identity scope", () => {
    const config = buildSampleConfig({ min_panels: 3 });
    const registry = buildSampleRegistry();
    const appearances = {
      "cast-lead": 5,
      "cast-support": 2, // 2 < 3 -> below threshold
      "cast-cameo": 1    // 1 < 3 -> below threshold
    };

    const res = determineFaceScope({ registry, appearances, config });

    assert.ok(res.in_scope.includes("cast-lead"));
    assert.ok(!res.in_scope.includes("cast-support"));
    assert.ok(!res.in_scope.includes("cast-cameo"));

    const supportOut = res.out_of_scope.find((c) => c.id === "cast-support");
    assert.ok(supportOut, "cast-support must be in out_of_scope list");
    assert.equal(supportOut.panels, 2);
    assert.equal(supportOut.eligible, true);
    assert.match(supportOut.reason, /below min_panels threshold/);

    const cameoOut = res.out_of_scope.find((c) => c.id === "cast-cameo");
    assert.ok(cameoOut, "cast-cameo must be in out_of_scope list");
    assert.equal(cameoOut.panels, 1);
    assert.equal(cameoOut.eligible, true);
    assert.match(cameoOut.reason, /below min_panels threshold/);
  });

  await t.test("2. character at or above min_panels is included in face-identity scope", () => {
    const config = buildSampleConfig({ min_panels: 2 });
    const registry = buildSampleRegistry();
    const appearances = {
      "cast-lead": 10,    // 10 >= 2 -> included
      "cast-support": 2,  // 2 >= 2 -> exactly at threshold -> included
      "cast-cameo": 1     // 1 < 2 -> excluded
    };

    const res = determineFaceScope({ registry, appearances, config });

    assert.deepEqual(res.in_scope, ["cast-lead", "cast-support"]);
    assert.equal(res.in_scope_details.length, 2);
    assert.equal(res.in_scope_details[0].id, "cast-lead");
    assert.equal(res.in_scope_details[0].panels, 10);
    assert.equal(res.in_scope_details[1].id, "cast-support");
    assert.equal(res.in_scope_details[1].panels, 2);
  });

  await t.test("3. generic and non-person characters are excluded regardless of panel count", () => {
    const config = buildSampleConfig({ min_panels: 2 });
    const registry = buildSampleRegistry();
    const appearances = {
      "cast-lead": 5,
      "generic-standin": 50,  // High panels, but stand_in flag set
      "crowd-extra": 40,      // High panels, but excluded crowd role
      "prop-item": 100,       // High panels, but prop kind
      "vehicle-item": 30      // High panels, but vehicle kind
    };

    const res = determineFaceScope({ registry, appearances, config });

    // Only cast-lead is in scope
    assert.deepEqual(res.in_scope, ["cast-lead"]);

    // generic-standin excluded due to stand-in flag
    const standinOut = res.out_of_scope.find((c) => c.id === "generic-standin");
    assert.ok(standinOut);
    assert.equal(standinOut.eligible, false);
    assert.match(standinOut.reason, /stand-in flag/);

    // crowd-extra excluded due to excluded role
    const crowdOut = res.out_of_scope.find((c) => c.id === "crowd-extra");
    assert.ok(crowdOut);
    assert.equal(crowdOut.eligible, false);
    assert.match(crowdOut.reason, /matches excluded role filter/);

    // prop-item excluded due to excluded kind
    const propOut = res.out_of_scope.find((c) => c.id === "prop-item");
    assert.ok(propOut);
    assert.equal(propOut.eligible, false);
    assert.match(propOut.reason, /matches excluded kinds/);

    // vehicle-item excluded due to excluded kind
    const vehicleOut = res.out_of_scope.find((c) => c.id === "vehicle-item");
    assert.ok(vehicleOut);
    assert.equal(vehicleOut.eligible, false);
    assert.match(vehicleOut.reason, /matches excluded kinds/);
  });

  await t.test("4. missing or invalid min_panels config fails loudly with plain-language error", () => {
    // Missing config object entirely
    assert.throws(
      () => resolveScopeConfig(null),
      /face-scope: missing configuration object/
    );

    // Empty object with no min_panels
    assert.throws(
      () => resolveScopeConfig({}),
      /face-scope: missing or invalid min_panels config/
    );

    // identity_scope block without min_panels
    assert.throws(
      () => resolveScopeConfig({ identity_scope: {} }),
      /face-scope: missing or invalid min_panels config/
    );

    // Zero min_panels
    assert.throws(
      () => resolveScopeConfig({ min_panels: 0 }),
      /face-scope: missing or invalid min_panels config/
    );

    // Negative min_panels
    assert.throws(
      () => resolveScopeConfig({ min_panels: -3 }),
      /face-scope: missing or invalid min_panels config/
    );

    // String instead of number
    assert.throws(
      () => resolveScopeConfig({ min_panels: "2" }),
      /face-scope: missing or invalid min_panels config/
    );

    // Non-integer float
    assert.throws(
      () => resolveScopeConfig({ min_panels: 2.5 }),
      /face-scope: missing or invalid min_panels config/
    );

    // NaN
    assert.throws(
      () => resolveScopeConfig({ min_panels: NaN }),
      /face-scope: missing or invalid min_panels config/
    );

    // determineFaceScope without min_panels throws immediately
    assert.throws(
      () => determineFaceScope({ registry: {}, appearances: {}, config: {} }),
      /face-scope: missing or invalid min_panels config/
    );
  });

  await t.test("5. reads identity_scope default config from thresholds.v1.json", () => {
    const thresholds = loadThresholds(DEFAULT_THRESHOLDS_PATH);
    assert.ok(thresholds.identity_scope, "thresholds.v1.json must contain identity_scope block");
    assert.equal(typeof thresholds.identity_scope.min_panels, "number");
    assert.ok(thresholds.identity_scope.min_panels >= 1);

    const cfg = resolveScopeConfig(thresholds);
    assert.equal(cfg.min_panels, thresholds.identity_scope.min_panels);
    assert.ok(Array.isArray(cfg.eligible_kinds));
    assert.ok(Array.isArray(cfg.excluded_kinds));
  });

  await t.test("6. normalizes character token ids and counts multiple appearance formats", () => {
    assert.equal(normalizeCharacterId("{{cast-lead}}"), "cast-lead");
    assert.equal(normalizeCharacterId("{{cast-lead:formal}}"), "cast-lead");
    assert.equal(normalizeCharacterId("cast-lead"), "cast-lead");

    // Array of panel objects with characters
    const panels = [
      { characters: ["{{cast-lead}}", "{{cast-support}}"] },
      { characters: ["{{cast-lead}}"] },
      { characters: ["{{cast-lead}}", "{{cast-cameo}}"] }
    ];
    const counts = countAppearances(panels);
    assert.equal(counts.get("cast-lead"), 3);
    assert.equal(counts.get("cast-support"), 1);
    assert.equal(counts.get("cast-cameo"), 1);
  });

  await t.test("7. CLI execution outputs expected text and JSON", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "face-scope-test-"));
    const regFile = path.join(tmpDir, "registry.json");
    const appFile = path.join(tmpDir, "appearances.json");
    const cfgFile = path.join(tmpDir, "thresholds.json");

    fs.writeFileSync(regFile, JSON.stringify(buildSampleRegistry()), "utf8");
    fs.writeFileSync(appFile, JSON.stringify({ "cast-lead": 5, "cast-cameo": 1 }), "utf8");
    fs.writeFileSync(cfgFile, JSON.stringify({ identity_scope: buildSampleConfig({ min_panels: 2 }) }), "utf8");

    // Run CLI with --json
    const jsonOut = execFileSync("node", [
      GATE_SCRIPT,
      "--registry", regFile,
      "--appearances", appFile,
      "--config", cfgFile,
      "--json"
    ], { encoding: "utf8" });

    const parsed = JSON.parse(jsonOut);
    assert.deepEqual(parsed.in_scope, ["cast-lead"]);

    // Run CLI with text output
    const textOut = execFileSync("node", [
      GATE_SCRIPT,
      "--registry", regFile,
      "--appearances", appFile,
      "--config", cfgFile
    ], { encoding: "utf8" });

    assert.match(textOut, /face-scope: pass \(1 character\(s\) in face-identity scope, min_panels: 2\)/);
    assert.match(textOut, /in-scope:\s+cast-lead \(5 panels\)/);
  });
});
