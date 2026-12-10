/**
 * hash.mjs: one canonical hash for any record bundle. Same inputs give the same hash, every run.
 *
 * What this is: the hashing rule the spine uses for indexes, bundles and receipts.
 * Why it exists: a hash that changes when nothing changed cannot prove anything.
 * How to use it: import { canonicalJson, hashOf } from "../core/hash.mjs".
 * Next step: run npm test after any change to the volatile key list.
 */
import crypto from "node:crypto";

// Keys that change on every run. A hash that includes them proves nothing.
const VOLATILE = new Set(["builtAt", "mtime", "generatedAt", "timestamp", "checkedAt", "_file", "_root", "inputHash"]);

// Sort object keys, keep array order, drop volatile fields, no whitespace.
export function canonicalJson(value) {
  const walk = (node) => {
    if (Array.isArray(node)) return node.map(walk);
    if (node && typeof node === "object") {
      const out = {};
      for (const key of Object.keys(node).sort()) {
        if (VOLATILE.has(key)) continue;
        if (node[key] === undefined) continue;
        out[key] = walk(node[key]);
      }
      return out;
    }
    return node;
  };
  return JSON.stringify(walk(value));
}

export function hashOf(value) {
  return "sha256:" + crypto.createHash("sha256").update(canonicalJson(value), "utf8").digest("hex");
}

export function fileHash(file, fs) {
  return "sha256:" + crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}
