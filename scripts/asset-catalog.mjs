#!/usr/bin/env node
/**
 * What this is: A tool that checks, searches, and logs files in an asset catalog.
 * Why it exists: Agents check the asset catalog first so they do not make the same art twice.
 * How to use it: Run node scripts/asset-catalog.mjs check, search, or post-render.
 * Next step: Run search before you make new art, then run post-render after you save it.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const VALID_STATUSES = new Set([
  "draft",
  "candidate",
  "approved",
  "published",
  "retired",
  "rejected",
  "not_reviewed",
  "unclassified",
]);

/** Compute SHA-256 hex digest of a file on disk. */
export function sha256File(filePath) {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash("sha256").update(buf).digest("hex");
}

/** Hamming distance between two equal-length hex perceptual hashes (returns null if invalid). */
export function hammingHex(a, b) {
  if (!a || !b || typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return null;
  let dist = 0;
  for (let i = 0; i < a.length; i += 1) {
    const x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    if (Number.isNaN(x)) return null;
    dist += ((x & 1) + ((x >> 1) & 1) + ((x >> 2) & 1) + ((x >> 3) & 1));
  }
  return dist;
}

/** Load and parse a canonical asset catalog. Fails closed when missing or unreadable. */
export function loadCatalog(catalogPath) {
  if (!catalogPath) throw new Error("catalog path is required (fail-closed)");
  if (!fs.existsSync(catalogPath)) {
    throw new Error(`canonical asset catalog not found at ${catalogPath} (fail-closed: cannot render without catalog access)`);
  }
  let data;
  try {
    data = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  } catch (err) {
    throw new Error(`canonical asset catalog is unreadable JSON at ${catalogPath}: ${err.message}`);
  }
  if (!data || !Array.isArray(data.assets)) {
    throw new Error(`canonical asset catalog at ${catalogPath} is missing its assets array`);
  }
  return data;
}

/** Validate catalog structure and asset records. */
export function checkCatalog(catalog, { repoRoot = null } = {}) {
  const errors = [];
  if (catalog.catalog_version !== "1.0.0") errors.push(`unexpected catalog_version: ${catalog.catalog_version}`);
  if (!Array.isArray(catalog.assets)) errors.push("assets must be an array");
  if (!Array.isArray(catalog.exact_duplicate_groups)) errors.push("exact_duplicate_groups must be an array");
  if (!Array.isArray(catalog.similarity_candidates)) errors.push("similarity_candidates must be an array");

  const seenIds = new Set();
  for (const a of catalog.assets || []) {
    if (!a.asset_id) errors.push("asset missing asset_id");
    else if (seenIds.has(a.asset_id)) errors.push(`duplicate asset_id: ${a.asset_id}`);
    else seenIds.add(a.asset_id);
    if (!/^[a-f0-9]{64}$/.test(a.sha256 || "")) errors.push(`${a.asset_id || "asset"}: invalid sha256`);
    if (!a.canonical_path) errors.push(`${a.asset_id || "asset"}: missing canonical_path`);
    if (!VALID_STATUSES.has(a.approval_status)) errors.push(`${a.asset_id || "asset"}: invalid approval_status "${a.approval_status}"`);
    if (repoRoot && a.canonical_path && !fs.existsSync(path.join(repoRoot, a.canonical_path))) {
      errors.push(`${a.asset_id}: canonical_path missing on disk: ${a.canonical_path}`);
    }
  }
  return errors;
}

/**
 * Search-before-render gate.
 * Finds existing images matching subject/character/category/role/query, separates approved references,
 * reusable candidates, existing variants, and rejected/unapproved exclusions, and optionally logs the decision.
 */
export function searchBeforeRender(catalog, {
  character = null,
  category = null,
  role = null,
  query = null,
  scene = null,
  limit = 25,
  decision = "pending",
  reason = "",
  logPath = null,
} = {}) {
  const q = query ? String(query).toLowerCase() : null;
  const ch = character ? String(character).toLowerCase() : null;
  const cat = category ? String(category).toLowerCase() : null;
  const rl = role ? String(role).toLowerCase() : null;
  const sc = scene ? String(scene).toLowerCase() : null;

  const matches = [];
  for (const asset of catalog.assets) {
    const chars = (asset.subject_refs?.characters || []).map((c) => c.toLowerCase());
    const scenes = (asset.subject_refs?.scenes || []).map((s) => s.toLowerCase());
    const haystack = [
      asset.asset_id,
      asset.canonical_path,
      asset.category,
      asset.role,
      asset.iptc?.headline || "",
      asset.iptc?.description || "",
      asset.iptc?.ai_prompt_information || "",
      ...chars,
      ...scenes,
      ...(asset.subject_refs?.locations || []),
    ].join(" ").toLowerCase();

    if (ch && !chars.includes(ch) && !haystack.includes(ch)) continue;
    if (cat && String(asset.category || "").toLowerCase() !== cat) continue;
    if (rl && String(asset.role || "").toLowerCase() !== rl) continue;
    if (sc && !scenes.includes(sc) && !haystack.includes(sc)) continue;
    if (q && !haystack.includes(q)) continue;
    matches.push(asset);
  }

  const approvedReferences = matches.filter((a) => a.approval_status === "approved" || a.approval_status === "published");
  const rejectedOrUnapproved = matches.filter((a) => a.approval_status === "rejected" || a.approval_status === "retired");
  const candidates = matches.filter((a) => !["approved", "published", "rejected", "retired"].includes(a.approval_status));

  const summarize = (a) => ({
    asset_id: a.asset_id,
    canonical_path: a.canonical_path,
    sha256: a.sha256,
    category: a.category,
    role: a.role,
    approval_status: a.approval_status,
    characters: a.subject_refs?.characters || [],
    exact_duplicate_count: (a.relationships?.exact_duplicates || []).length,
    similar_candidate_count: (a.relationships?.similar_candidates || []).length,
  });

  const result = {
    checked_at: new Date().toISOString(),
    query: { character, category, role, scene, query },
    total_matches: matches.length,
    approved_references: approvedReferences.slice(0, limit).map(summarize),
    existing_candidates: candidates.slice(0, limit).map(summarize),
    do_not_reuse: rejectedOrUnapproved.slice(0, limit).map(summarize),
    recommendation: approvedReferences.length > 0
      ? "reuse_or_anchor_from_approved"
      : candidates.length > 0
        ? "review_existing_candidates_before_rendering"
        : "no_existing_match_safe_to_render",
    decision,
    reason,
  };

  if (logPath) {
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    fs.appendFileSync(logPath, `${JSON.stringify(result)}\n`, "utf8");
  }
  return result;
}

/**
 * Post-render duplicate and perceptual similarity gate.
 * Compares a newly rendered file (by SHA-256 and optional perceptual hash) against the canonical catalog.
 * Refuses automatic promotion if an exact byte-identical duplicate exists.
 */
export function postRenderCheck(catalog, { filePath, phash = null, maxHamming = 8 } = {}) {
  if (!filePath || !fs.existsSync(filePath)) {
    throw new Error(`rendered file not found: ${filePath}`);
  }
  const sha256 = sha256File(filePath);
  const exactMatches = catalog.assets.filter((a) => a.sha256 === sha256);
  const similarMatches = [];
  if (phash) {
    for (const a of catalog.assets) {
      if (a.sha256 === sha256 || !a.phash) continue;
      const d = hammingHex(phash, a.phash);
      if (d !== null && d <= maxHamming) {
        similarMatches.push({
          asset_id: a.asset_id,
          canonical_path: a.canonical_path,
          approval_status: a.approval_status,
          hamming_distance: d,
        });
      }
    }
    similarMatches.sort((x, y) => x.hamming_distance - y.hamming_distance);
  }

  const promoteAllowed = exactMatches.length === 0;
  return {
    checked_at: new Date().toISOString(),
    file_path: filePath,
    sha256,
    phash,
    exact_duplicate: exactMatches.length > 0,
    promote_allowed: promoteAllowed,
    exact_matches: exactMatches.map((a) => ({
      asset_id: a.asset_id,
      canonical_path: a.canonical_path,
      approval_status: a.approval_status,
    })),
    similar_candidates: similarMatches.slice(0, 15),
    review_required: similarMatches.length > 0,
    verdict: exactMatches.length > 0
      ? "exact_duplicate_blocked"
      : similarMatches.length > 0
        ? "similar_candidate_flagged_for_review"
        : "new_unique_asset",
  };
}

function parseFlags(argv) {
  const flags = {};
  const pos = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) flags[k] = true;
      else { flags[k] = next; i += 1; }
    } else {
      pos.push(a);
    }
  }
  return { cmd: pos[0], pos: pos.slice(1), flags };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { cmd, flags } = parseFlags(process.argv.slice(2));
  try {
    const catalog = loadCatalog(flags.catalog);
    if (cmd === "check") {
      const errors = checkCatalog(catalog, { repoRoot: flags.root || null });
      if (errors.length) {
        for (const e of errors) console.error(`asset-catalog check: ${e}`);
        process.exit(1);
      }
      console.log(`asset-catalog check: OK (${catalog.assets.length} canonical assets, ${catalog.exact_duplicate_groups.length} duplicate groups, ${catalog.similarity_candidates.length} similarity pairs)`);
    } else if (cmd === "search") {
      const res = searchBeforeRender(catalog, {
        character: flags.character || null,
        category: flags.category || null,
        role: flags.role || null,
        scene: flags.scene || null,
        query: flags.query || null,
        limit: flags.limit ? Number(flags.limit) : 25,
        decision: flags.decision || "pending",
        reason: flags.reason || "",
        logPath: flags.log || null,
      });
      console.log(JSON.stringify(res, null, 2));
    } else if (cmd === "post-render") {
      const res = postRenderCheck(catalog, {
        filePath: flags.file,
        phash: flags.phash || null,
        maxHamming: flags["max-hamming"] ? Number(flags["max-hamming"]) : 8,
      });
      console.log(JSON.stringify(res, null, 2));
      if (!res.promote_allowed) process.exit(1);
    } else {
      console.error("usage: node scripts/asset-catalog.mjs <check|search|post-render> --catalog <path> [flags]");
      process.exit(2);
    }
  } catch (err) {
    console.error(`asset-catalog: ${err.message}`);
    process.exit(2);
  }
}
