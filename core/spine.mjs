/**
 * spine.mjs: opens every source once, builds the index, and hands out one object to all callers.
 *
 * What this is: the entry point for scripts that need canon, the registry, the plates or the index.
 * Why it exists: so no consumer reads five files on its own and disagrees with the next consumer.
 * How to use it: import { open } from "../core/spine.mjs"; const spine = open(root).
 * Next step: call problems(spine) and stop if any problem is found.
 */
import fs from "node:fs";
import path from "node:path";
import { loadRegistry } from "./registry.mjs";
import { loadCanon } from "./canon.mjs";
import { buildIndex, isStale } from "./index.mjs";

export function open(root = process.cwd(), { registryFile = "character-registry.json" } = {}) {
  const registryPath = path.isAbsolute(registryFile) ? registryFile : path.resolve(root, registryFile);
  const registry = loadRegistry(registryPath);
  const canon = loadCanon(root);
  const platesFile = path.join(root, "registry", "climax-plates.json");
  const plates = fs.existsSync(platesFile) ? JSON.parse(fs.readFileSync(platesFile, "utf8")) : { climax_plates: {} };
  const index = buildIndex({ registry, canon, plates });
  return { root, registry, canon, plates, index, staleness: isStale(root, index) };
}

// Problems a caller should fail on, in one list, each naming the file and the fix.
export function problems(spine) {
  const list = [...spine.canon.problems];
  for (const duplicate of spine.index.duplicates) {
    list.push(`alias "${duplicate.name}" points at both ${duplicate.first} and ${duplicate.second}. Fix: keep one.`);
  }
  for (const entry of spine.canon.entries) {
    for (const item of entry.evidence || []) {
      if (!fs.existsSync(path.join(spine.root, item.file))) {
        list.push(`${entry.id}: evidence file missing: ${item.file}. Fix: correct the path or remove the claim.`);
      }
    }
  }
  for (const token of tokensIn(spine.canon.entries)) {
    if (!spine.index.byId[token]) list.push(`canon uses {{${token}}} but no character has that id. Fix: add it or remove the token.`);
  }
  return list;
}

// Placeholder names that describe the rule, not a person. "{{id}} tokens" is an example, not a reference.
const PLACEHOLDERS = new Set(["id", "name", "token", "character"]);

function tokensIn(entries) {
  const found = new Set();
  for (const entry of entries) {
    const text = [entry.statement, entry.directive, entry.enforcement?.mechanism].filter(Boolean).join(" ");
    for (const match of text.matchAll(/\{\{\s*([a-z0-9-]+)\s*\}\}/g)) if (!PLACEHOLDERS.has(match[1])) found.add(match[1]);
  }
  return [...found].sort();
}
