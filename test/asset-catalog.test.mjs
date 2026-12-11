// What this is: Unit tests for scripts/asset-catalog.mjs.
// Why it exists: Tests prove the tool stops copies and fails closed when the list is gone.
// How to use it: Run node --test test/asset-catalog.test.mjs.
// Next step: Add a test when you add a new command or rule.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { loadCatalog, checkCatalog, searchBeforeRender, postRenderCheck, hammingHex } from "../scripts/asset-catalog.mjs";

function makeSampleCatalog(filePath, content = "sample-image-bytes") {
  const sha = crypto.createHash("sha256").update(content).digest("hex");
  return {
    catalog_version: "1.0.0",
    generated_at: "2026-11-30T00:00:00Z",
    summary: {
      total_files: 2,
      unique_sha256: 2,
      exact_duplicate_groups: 0,
      exact_duplicate_extra_copies: 0,
      similarity_candidate_pairs: 0,
      reconciled_registries: ["images.json"],
    },
    exact_duplicate_groups: [],
    similarity_candidates: [],
    assets: [
      {
        asset_id: "img-0001",
        sha256: sha,
        phash: "0f0f0f0f0f0f0f0f",
        canonical_path: filePath,
        format: "png",
        mime_type: "image/png",
        bytes: Buffer.byteLength(content),
        width: 1024,
        height: 1024,
        aspect_ratio: "1:1",
        category: "character_reference",
        role: "front_full_body",
        approval_status: "approved",
        provenance: { registries: ["images.json"] },
        subject_refs: { characters: ["lead-one"], locations: ["studio"], scenes: ["opening"] },
        relationships: { exact_duplicates: [], similar_candidates: [], approved_alternatives: [] },
        history: [{ at: "2026-11-30T00:00:00Z", event: "indexed", by: "test" }],
      },
      {
        asset_id: "img-0002",
        sha256: "a".repeat(64),
        phash: "ffffffffffffffff",
        canonical_path: "art/rejected.png",
        format: "png",
        mime_type: "image/png",
        bytes: 10,
        width: 512,
        height: 512,
        aspect_ratio: "1:1",
        category: "character_reference",
        role: "front_full_body",
        approval_status: "rejected",
        provenance: { registries: ["art-log"] },
        subject_refs: { characters: ["lead-one"], locations: [], scenes: [] },
        relationships: { exact_duplicates: [], similar_candidates: [], approved_alternatives: ["img-0001"] },
        history: [{ at: "2026-11-30T00:00:00Z", event: "rejected", by: "test" }],
      },
    ],
  };
}

test("loadCatalog fails closed when the catalog is missing or invalid", () => {
  assert.throws(() => loadCatalog("/nonexistent/catalog.json"), /fail-closed/);
  assert.throws(() => loadCatalog(""), /required/);
});

test("checkCatalog validates well-formed catalogs and rejects broken ones", () => {
  const cat = makeSampleCatalog("art/lead.png");
  assert.deepEqual(checkCatalog(cat), []);
  cat.assets[0].sha256 = "not-a-sha";
  assert.match(checkCatalog(cat).join("\n"), /invalid sha256/);
});

test("searchBeforeRender separates approved references from rejected assets and logs decisions", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cb-catalog-"));
  try {
    const cat = makeSampleCatalog("art/lead.png");
    const logPath = path.join(dir, "search-log.jsonl");
    const res = searchBeforeRender(cat, { character: "lead-one", decision: "reuse", reason: "approved exists", logPath });
    assert.equal(res.approved_references.length, 1);
    assert.equal(res.do_not_reuse.length, 1);
    assert.equal(res.recommendation, "reuse_or_anchor_from_approved");
    assert.ok(fs.existsSync(logPath));
    const lines = fs.readFileSync(logPath, "utf8").trim().split("\n");
    assert.equal(lines.length, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  }
});

test("postRenderCheck blocks exact SHA-256 duplicates and flags perceptually similar candidates", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cb-post-"));
  try {
    const f1 = path.join(dir, "dup.png");
    fs.writeFileSync(f1, "sample-image-bytes");
    const f2 = path.join(dir, "near.png");
    fs.writeFileSync(f2, "different-bytes-but-similar");
    const cat = makeSampleCatalog("art/lead.png", "sample-image-bytes");

    const dup = postRenderCheck(cat, { filePath: f1, phash: "0f0f0f0f0f0f0f0f" });
    assert.equal(dup.exact_duplicate, true);
    assert.equal(dup.promote_allowed, false);
    assert.equal(dup.verdict, "exact_duplicate_blocked");

    const near = postRenderCheck(cat, { filePath: f2, phash: "0f0f0f0f0f0f0f0e", maxHamming: 4 });
    assert.equal(near.exact_duplicate, false);
    assert.equal(near.promote_allowed, true);
    assert.equal(near.review_required, true);
    assert.equal(near.verdict, "similar_candidate_flagged_for_review");
    assert.equal(near.similar_candidates[0].hamming_distance, 1);

    assert.equal(hammingHex("0000", "000f"), 4);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  }
});
