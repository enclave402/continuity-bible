#!/usr/bin/env node
/**
 * build-story-audit.mjs: builds the interactive story review console.
 *
 * What this is: the tool that builds one HTML page to review story art and text.
 * Why it exists: reviewers need a fast way to check each shot against its past shots and export fix lists.
 * How to use it: node scripts/build-story-audit.mjs [--story <dir>] [--edition <id>] [--output <file>] [--check]
 * Next step: open the built HTML file in any browser, or pass ?view=sequence&shot=<slug>&predecessors=4 in the URL.
 *
 * Also called:
 *   story audit: acceptance testing, visual gate, spread audit
 *   focused sequence: sequential continuity strip, turnaround sequence check
 *   url deep-link: permalink state restoration
 *   one home for each fact: single source of truth (SSOT)
 *   maker vs judge: separation of duties
 *   docs:
 *     docs/4-explanation/concepts/STORY-AUDIT.md
 *     docs/4-explanation/concepts/SELF-EXPLAINING-PART.md
 *     docs/4-explanation/concepts/TWO-MASTERS.md
 *     docs/4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { artState, loadStory, projectAtSpread } from "./story.mjs";
import { checkRegistry, loadRegistry, pathExistsFailClosed, registryPath } from "./lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const NOT_RECORDED = "Not recorded";

export const DEFECT_CATEGORIES = [
  {
    id: "prohibitive_text",
    name: "Prohibitive Text",
    description: "Bad text, watermarks, or garbled signs in the art.",
    key: "1"
  },
  {
    id: "missing_art",
    name: "Missing Art",
    description: "A missing panel, blank box, or empty picture slot.",
    key: "2"
  },
  {
    id: "continuity_break",
    name: "Continuity Break",
    description: "Wrong background, wrong time of day, or missing prop.",
    key: "3"
  },
  {
    id: "wardrobe_mismatch",
    name: "Wardrobe Mismatch",
    description: "Wrong clothes, wrong coat, or changed outfit colors.",
    key: "4"
  },
  {
    id: "character_drift",
    name: "Character Drift",
    description: "A face, skin tone, eye shape, or hair cut that slips from the card.",
    key: "5"
  },
  {
    id: "legacy_naming",
    name: "Legacy Naming",
    description: "Old names, wrong tokens, or bad character words in the text.",
    key: "6"
  },
  {
    id: "pacing_drag",
    name: "Pacing Drag",
    description: "A slow beat, repeated scene, or picture that stalls the story.",
    key: "7"
  },
  {
    id: "other",
    name: "Other Defect",
    description: "Bad lighting, strange shapes, or other art slips.",
    key: "8"
  }
];

/** Extract character IDs from scene tokens (e.g. {{sam-hayes}} -> sam-hayes). */
function extractCharacterIds(charTokens = []) {
  const ids = [];
  for (const raw of charTokens) {
    if (typeof raw !== "string") continue;
    const m = raw.match(/\{\{([a-z0-9-]+)(?::[^}]+)?\}\}/);
    if (m) ids.push(m[1]);
    else if (/^[a-z0-9-]+$/.test(raw)) ids.push(raw);
  }
  return [...new Set(ids)];
}

/** Format a string or object value into readable text without inventing missing facts. */
function formatRecordedValue(val) {
  if (val === undefined || val === null) return "";
  if (typeof val === "string") return val.trim();
  if (Array.isArray(val)) {
    return val.map(formatRecordedValue).filter(Boolean).join("; ");
  }
  if (typeof val === "object") {
    return Object.entries(val)
      .map(([k, v]) => {
        const inner = formatRecordedValue(v);
        return inner ? `${k}: ${inner}` : "";
      })
      .filter(Boolean)
      .join(" | ");
  }
  return String(val).trim();
}

/**
 * Derive SSOT continuity metadata for a single spread without ever inferring or fabricating absent fields.
 */
export function extractSpreadContinuityMeta(spread = {}, rawScene = {}, proj = null, artPaths = []) {
  const timeVal = formatRecordedValue(rawScene.time ?? spread.time);
  const lightingVal = formatRecordedValue(
    rawScene.lighting ?? spread.lighting ?? proj?.scene_context?.scene?.lighting
  );

  // Wardrobe from scene SSOT or resolved scene_context visual_state / spine
  const wardrobeParts = [];
  const sceneWardrobe = formatRecordedValue(rawScene.wardrobe ?? rawScene.outfit ?? spread.wardrobe);
  if (sceneWardrobe) wardrobeParts.push(sceneWardrobe);

  const footwearParts = [];
  const sceneFootwear = formatRecordedValue(
    rawScene.footwear ??
      rawScene.shoes ??
      spread.footwear ??
      rawScene.wardrobe?.footwear ??
      rawScene.wardrobe?.shoes
  );
  if (sceneFootwear) footwearParts.push(sceneFootwear);

  const ctxChars = proj?.scene_context?.characters || [];
  for (const ch of ctxChars) {
    const vs = ch.visual_state || {};
    const wl = ch.spine?.wardrobe_layers || {};
    const wText = formatRecordedValue(vs.wardrobe ?? vs.outfit ?? wl.outfit ?? wl.top);
    if (wText && !sceneWardrobe) {
      wardrobeParts.push(`${ch.character_id}: ${wText}`);
    }
    const fText = formatRecordedValue(vs.footwear ?? vs.shoes ?? wl.footwear ?? wl.shoes);
    if (fText && !sceneFootwear) {
      footwearParts.push(`${ch.character_id}: ${fText}`);
    }
  }

  const propsList = Array.isArray(spread.props) ? spread.props.filter((p) => typeof p === "string" && p.trim()) : [];

  return {
    time: timeVal || NOT_RECORDED,
    wardrobe: wardrobeParts.join(" · ") || NOT_RECORDED,
    footwear: footwearParts.join(" · ") || NOT_RECORDED,
    lighting: lightingVal || NOT_RECORDED,
    props: propsList,
    source_art_path: artPaths.length > 0 ? artPaths.join(" · ") : NOT_RECORDED
  };
}

/**
 * Compute the Focused Sequence window (selected shot + up to `predecessors` immediately preceding shots)
 * strictly in canonical edition order. Handles positions 1-4 with fewer than 4 predecessors cleanly.
 */
export function buildSequenceWindow(spreads = [], selectedIndex = 0, predecessors = 4) {
  if (!Array.isArray(spreads) || spreads.length === 0) {
    return { selectedIndex: 0, predecessors: 0, window: [] };
  }
  const safeIdx = Math.max(0, Math.min(spreads.length - 1, Number(selectedIndex) || 0));
  const safePred = Math.max(0, Math.min(4, Number.isFinite(Number(predecessors)) ? Math.trunc(Number(predecessors)) : 4));
  const start = Math.max(0, safeIdx - safePred);
  return {
    selectedIndex: safeIdx,
    predecessors: safePred,
    window: spreads.slice(start, safeIdx + 1)
  };
}

/**
 * Parse URL query parameters for edition, shot, view, and predecessors restoration.
 */
export function parseDeepLinkParams(search = "", auditData = {}) {
  const cleanSearch = String(search || "").replace(/^\?/, "");
  const params = new URLSearchParams(cleanSearch);
  const spreads = Array.isArray(auditData.spreads) ? auditData.spreads : [];
  const editions = Array.isArray(auditData.editions) ? auditData.editions : [];

  const reqEdition = params.get("edition");
  const edition = reqEdition && editions.includes(reqEdition) ? reqEdition : auditData.edition_id || editions[0] || "";

  const rawView = (params.get("view") || "").toLowerCase();
  let view = "split";
  if (rawView === "gallery") view = "gallery";
  else if (rawView === "sequence" || rawView === "focused" || rawView === "focused_sequence") view = "sequence";

  const rawPred = params.get("predecessors");
  let predecessors = 4;
  if (rawPred !== null && rawPred !== "") {
    const parsedPred = parseInt(rawPred, 10);
    if (!Number.isNaN(parsedPred)) {
      predecessors = Math.max(0, Math.min(4, parsedPred));
    }
  }

  let spreadIndex = 0;
  const rawShot = params.get("shot");
  if (rawShot && spreads.length > 0) {
    const bySlug = spreads.findIndex((s) => s.scene_slug === rawShot);
    if (bySlug >= 0) {
      spreadIndex = bySlug;
    } else {
      const asNum = parseInt(rawShot, 10);
      if (!Number.isNaN(asNum)) {
        const byNum = spreads.findIndex((s) => s.spread_num === asNum);
        if (byNum >= 0) spreadIndex = byNum;
        else spreadIndex = Math.max(0, Math.min(spreads.length - 1, asNum - 1));
      }
    }
  }

  return { edition, view, predecessors, spreadIndex };
}

/**
 * Compile story audit dataset from story folder and character registry.
 */
export function compileAuditData(
  storyDir,
  { registryFile, editionId, chronology, ledger, continuityCards } = {},
  outputHtmlPath = ""
) {
  const story = loadStory(storyDir, { registry: registryFile });
  const registry = loadRegistry(registryFile || registryPath(storyDir));

  const availableEditions = Object.keys(story.editions);
  const targetEdition = editionId && story.editions[editionId] ? editionId : availableEditions[0];
  if (!targetEdition) {
    throw new Error(`story audit: story folder "${storyDir}" has no editions`);
  }

  const spreadsList = story.spreads(targetEdition);
  const diskArt = artState(story);
  const gate = checkRegistry(registry);
  const outDir = outputHtmlPath ? path.dirname(path.resolve(outputHtmlPath)) : process.cwd();

  // Build character lookup map
  const charactersMap = {};
  for (const [id, char] of Object.entries(registry.characters || {})) {
    charactersMap[id] = {
      id,
      name: char.name || id,
      full_name: char.full_name || char.name || id,
      role: char.role || "",
      look: char.forms?.look || "",
      face: char.forms?.face || "",
      negative_drift_tokens: char.facial_dna?.negative_drift_tokens || []
    };
  }

  const spreadsData = spreadsList.map((spread) => {
    const rawScene = story.scenes[spread.slug] || {};
    const charIds = extractCharacterIds(rawScene.characters || []);
    const proj = projectAtSpread(story, registry, spread.slug, {
      editionId: targetEdition,
      mode: "reader",
      chronology,
      ledger,
      continuityCards
    });

    // Resolve relative path to art images from output HTML location and derive file_status via artState SSOT
    let hasMissing = (spread.art || []).length === 0;
    let hasBroken = false;
    const artPaths = (spread.art || []).map((artFile) => {
      const absArt = path.resolve(storyDir, story.artFolder, artFile);
      if (!diskArt.onDisk.has(artFile) || !pathExistsFailClosed(absArt)) {
        hasMissing = true;
      } else if (fs.statSync(absArt).size === 0) {
        hasBroken = true;
      }
      const relToHtml = path.relative(outDir, absArt).split(path.sep).join("/");
      return relToHtml.startsWith(".") ? relToHtml : `./${relToHtml}`;
    });
    const fileStatus = hasMissing ? "missing" : hasBroken ? "broken" : "ready";
    const meta = extractSpreadContinuityMeta(spread, rawScene, proj, artPaths);

    return {
      spread_num: spread.number,
      total_spreads: spread.of,
      scene_slug: spread.slug,
      title: spread.title,
      act: spread.part || "Act 1",
      characters: spread.characters || [],
      character_ids: charIds,
      props: meta.props,
      time: meta.time,
      wardrobe: meta.wardrobe,
      footwear: meta.footwear,
      lighting: meta.lighting,
      source_art_path: meta.source_art_path,
      paragraphs: spread.paragraphs || [],
      dialogue: spread.dialogue || [],
      margin_note: spread.margin_note || "",
      margin_author: spread.margin_author || "",
      footnote: spread.footnote || "",
      picture: spread.picture || "",
      layout: spread.layout || "single",
      art_paths: artPaths,
      file_status: fileStatus,
      default_validation_status: "neutral",
      projection: {
        read_only: true,
        as_of_spread: proj.as_of_spread,
        visible_character_ids: Object.keys(proj.characters),
        known_of: proj.known_of,
        hidden: proj.hidden
      }
    };
  });

  return {
    story_id: story.story || path.basename(storyDir),
    story_title: story.title || "Untitled Story",
    edition_id: targetEdition,
    editions: availableEditions,
    categories: DEFECT_CATEGORIES,
    characters: charactersMap,
    diagnostics: gate.diagnostics || [],
    spreads: spreadsData
  };
}

/**
 * Render the standalone, zero-dependency HTML Story Audit Console.
 */
export function renderAuditHtml(auditData) {
  const jsonBlob = JSON.stringify(auditData, null, 2).replace(/<\//g, "<\\/");
  const editionsOptions = (auditData.editions || [auditData.edition_id])
    .map((ed) => `<option value="${ed}"${ed === auditData.edition_id ? " selected" : ""}>${ed}</option>`)
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Story Audit Console · ${auditData.story_title}</title>
  <style>
    :root {
      --bg: #0b0f14;
      --surface: #131922;
      --surface-elevated: #1a2230;
      --surface-hover: #212b3b;
      --border: #2a3444;
      --text: #cbd5e1;
      --text-bright: #f8fafc;
      --text-muted: #94a3b8;
      --accent: #60a5fa;
      --accent-soft: rgba(96, 165, 250, 0.14);
      --gold: #fbbf24;
      --danger: #f87171;
      --danger-bg: rgba(248, 113, 113, 0.14);
      --success: #4ade80;
      --success-bg: rgba(74, 222, 128, 0.14);
      --warning: #fbbf24;
      --warning-bg: rgba(251, 191, 36, 0.14);
      --radius: 10px;
      --shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
      min-height: 100vh;
      height: 100vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    /* Header */
    header {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 10px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      flex-shrink: 0;
    }
    .header-left, .header-center, .header-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      padding: 3px 9px;
      font-size: 11px;
      font-weight: 700;
      border-radius: 999px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .badge-primary { background: var(--accent); color: #0b0f14; }
    .badge-clean { background: var(--success-bg); color: var(--success); border: 1px solid rgba(74, 222, 128, 0.45); }
    .badge-flagged { background: var(--danger-bg); color: var(--danger); border: 1px solid rgba(248, 113, 113, 0.45); }
    .badge-muted { background: rgba(148, 163, 184, 0.12); color: var(--text-muted); border: 1px solid var(--border); font-style: italic; text-transform: none; font-weight: 500; }

    .story-title {
      font-size: 15px;
      font-weight: 700;
      color: var(--text-bright);
    }

    .view-btn, .filter-btn, .action-btn, .control-select {
      background: var(--surface-elevated);
      border: 1px solid var(--border);
      color: var(--text);
      padding: 6px 11px;
      border-radius: 7px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.15s ease;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .view-btn:hover, .filter-btn:hover, .action-btn:hover, .control-select:hover {
      background: var(--surface-hover);
      color: var(--text-bright);
      border-color: var(--text-muted);
    }
    .view-btn.active, .filter-btn.active {
      background: var(--accent);
      color: #0b0f14;
      font-weight: 700;
      border-color: var(--accent);
    }
    .action-btn.primary {
      background: #16a34a;
      color: #fff;
      border-color: rgba(255,255,255,0.12);
      font-weight: 600;
    }
    .action-btn.primary:hover { background: #15803d; }

    .anchor-bar {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 6px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 12px;
      color: var(--text-muted);
      flex-shrink: 0;
    }
    .problem-drawer {
      background: var(--surface-elevated);
      border-bottom: 1px solid var(--border);
      padding: 10px 18px;
      font-size: 12px;
      flex-shrink: 0;
    }

    /* Main Container */
    #app-container {
      flex: 1;
      display: flex;
      overflow: hidden;
      position: relative;
    }

    /* Split View */
    .split-view {
      display: flex;
      width: 100%;
      height: 100%;
    }
    .canvas-pane {
      flex: 1.15;
      background: #06080b;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      position: relative;
      overflow: auto;
      padding: 20px;
    }
    .image-wrapper {
      max-width: 100%;
      max-height: 100%;
      display: flex;
      gap: 12px;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
    }
    .panel-art {
      max-width: 100%;
      max-height: calc(100vh - 170px);
      object-fit: contain;
      border-radius: 6px;
      box-shadow: var(--shadow);
      background: #11161f;
      border: 1px solid var(--border);
    }
    .triptych .panel-art { max-width: 31%; }
    .art-missing-box {
      width: 320px;
      min-height: 220px;
      border: 2px dashed var(--danger);
      border-radius: var(--radius);
      background: var(--danger-bg);
      color: var(--danger);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 20px;
      gap: 8px;
      font-size: 13px;
    }
    .canvas-toolbar {
      position: absolute;
      bottom: 14px;
      left: 14px;
      background: rgba(19, 25, 34, 0.9);
      backdrop-filter: blur(8px);
      padding: 4px 10px;
      border-radius: 6px;
      border: 1px solid var(--border);
      font-size: 11px;
      color: var(--text-muted);
      font-family: ui-monospace, monospace;
      max-width: calc(100% - 28px);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .inspector-pane {
      flex: 1;
      background: var(--surface);
      border-left: 1px solid var(--border);
      overflow-y: auto;
    }
    .inspector-content {
      padding: 22px;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .nav-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--border);
      padding-bottom: 14px;
      gap: 10px;
    }
    .spread-indicator { font-size: 14px; font-weight: 700; color: var(--text-bright); }
    .nav-controls { display: flex; gap: 6px; }

    .scene-meta { display: flex; flex-direction: column; gap: 6px; }
    .scene-act { font-size: 11px; font-weight: 700; color: var(--accent); text-transform: uppercase; letter-spacing: 0.6px; }
    .scene-title { font-size: 21px; font-weight: 700; color: var(--text-bright); }
    .slug-badge {
      font-family: ui-monospace, monospace;
      font-size: 11px;
      background: rgba(255,255,255,0.06);
      padding: 2px 7px;
      border-radius: 4px;
      color: var(--text-muted);
      align-self: flex-start;
    }

    /* Continuity Metadata Grid */
    .meta-card {
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px 14px;
    }
    .meta-field {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .meta-field.full { grid-column: 1 / -1; }
    .meta-key {
      font-size: 11px;
      font-weight: 700;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .meta-val {
      font-size: 13px;
      color: var(--text-bright);
      word-break: break-word;
    }
    .meta-val.not-recorded {
      color: var(--text-muted);
      font-style: italic;
    }

    /* Character Chips */
    .chips-section { display: flex; flex-direction: column; gap: 8px; }
    .section-label { font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; }
    .chips-row { display: flex; flex-wrap: wrap; gap: 6px; }
    .chip {
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--text);
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.15s ease;
    }
    .chip:hover { border-color: var(--text); }
    .chip.affected { background: var(--danger-bg); border-color: var(--danger); color: var(--danger); font-weight: 600; }

    /* Prose Box */
    .prose-card {
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .prose-text { font-size: 14px; color: var(--text); line-height: 1.6; }
    .prose-dialogue { font-size: 13px; color: var(--text-bright); padding-left: 10px; border-left: 2px solid var(--accent); margin-top: 4px; }
    .prose-margin { font-size: 12px; font-style: italic; color: var(--warning); background: var(--warning-bg); padding: 8px 12px; border-radius: 6px; }
    .picture-prompt { font-size: 12px; color: var(--text-muted); background: rgba(255,255,255,0.03); padding: 8px 12px; border-radius: 6px; border-left: 2px solid var(--border); }

    /* Defect Checklist */
    .defect-card {
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .defect-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .defect-item {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      background: var(--surface);
      padding: 8px 10px;
      border-radius: 7px;
      border: 1px solid var(--border);
      cursor: pointer;
      user-select: none;
      transition: all 0.15s ease;
    }
    .defect-item:hover { background: var(--surface-hover); border-color: var(--text-muted); }
    .defect-item.checked { background: var(--danger-bg); border-color: var(--danger); }
    .defect-item input { margin-top: 3px; accent-color: var(--danger); }
    .defect-info { display: flex; flex-direction: column; }
    .defect-name { font-size: 12px; font-weight: 600; color: var(--text-bright); }
    .defect-desc { font-size: 11px; color: var(--text-muted); line-height: 1.3; }
    .defect-key { font-size: 10px; color: var(--text-muted); font-family: ui-monospace, monospace; margin-left: auto; padding: 1px 5px; background: rgba(255,255,255,0.05); border-radius: 4px; }

    .notes-card { display: flex; flex-direction: column; gap: 6px; }
    .notes-textarea {
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--text-bright);
      padding: 10px;
      border-radius: 7px;
      font-family: inherit;
      font-size: 13px;
      resize: vertical;
      min-height: 70px;
    }
    .notes-textarea:focus { outline: none; border-color: var(--accent); }

    /* Gallery Grid View */
    .gallery-view { display: none; width: 100%; height: 100%; overflow-y: auto; padding: 22px; }
    .gallery-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 18px; max-width: 1440px; margin: 0 auto; }
    .gallery-grid.big-mode { grid-template-columns: repeat(auto-fill, minmax(400px, 1fr)); }
    .gallery-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; cursor: pointer; display: flex; flex-direction: column; transition: all 0.18s ease; }
    .gallery-card:hover { transform: translateY(-2px); box-shadow: var(--shadow); border-color: var(--accent); }
    .gallery-card.flagged { border-color: var(--danger); }
    .gallery-thumb-wrap { width: 100%; height: 190px; background: #06080b; display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .gallery-grid.big-mode .gallery-thumb-wrap { height: 300px; }
    .gallery-thumb { max-width: 100%; max-height: 100%; object-fit: cover; }
    .gallery-card-content { padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
    .gallery-card-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .gallery-card-title { font-size: 13px; font-weight: 600; color: var(--text-bright); }
    .gallery-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
    .gallery-text-row { background: var(--surface); border: 1px solid var(--border); border-radius: 7px; padding: 10px 14px; display: grid; grid-template-columns: 90px 1fr 90px 110px 1fr; gap: 12px; align-items: center; cursor: pointer; }

    /* Focused Sequence View */
    .sequence-view {
      display: none;
      width: 100%;
      height: 100%;
      overflow-y: auto;
      padding: 18px 22px 28px;
      flex-direction: column;
      gap: 16px;
    }
    .sequence-controls {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 12px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .sequence-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
      gap: 12px;
    }
    .seq-tile {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: hidden;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      transition: all 0.16s ease;
      text-align: left;
      color: inherit;
    }
    .seq-tile:hover { border-color: var(--accent); transform: translateY(-2px); }
    .seq-tile.selected {
      border: 2px solid var(--gold);
      box-shadow: 0 0 0 2px rgba(251, 191, 36, 0.2), var(--shadow);
    }
    .seq-tile.flagged { border-color: var(--danger); }
    .seq-thumb-box {
      height: 126px;
      background: #06080b;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      overflow: hidden;
    }
    .seq-thumb-box img { width: 100%; height: 100%; object-fit: cover; }
    .seq-num-pill {
      position: absolute;
      top: 8px;
      left: 8px;
      background: rgba(11, 15, 20, 0.88);
      border: 1px solid var(--border);
      color: var(--text-bright);
      font-family: ui-monospace, monospace;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 5px;
    }
    .seq-role-pill {
      position: absolute;
      top: 8px;
      right: 8px;
      font-size: 10px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 999px;
      text-transform: uppercase;
    }
    .seq-role-pill.current { background: var(--gold); color: #0b0f14; }
    .seq-role-pill.prev { background: var(--accent-soft); color: var(--accent); border: 1px solid rgba(96, 165, 250, 0.35); }
    .seq-tile-body { padding: 10px 12px; display: flex; flex-direction: column; gap: 4px; }
    .seq-tile-title { font-size: 13px; font-weight: 600; color: var(--text-bright); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .seq-tile-sub { font-size: 11px; color: var(--text-muted); display: flex; justify-content: space-between; gap: 6px; }

    .sequence-stage {
      display: grid;
      grid-template-columns: 1.15fr 1fr;
      gap: 18px;
      align-items: start;
    }
    .sequence-art-panel {
      background: #06080b;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 18px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      min-height: 360px;
    }
    .sequence-art-panel .panel-art { max-height: 58vh; }
    .sequence-inspector {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .reader-tag { background: var(--bg); border: 1px solid var(--border); color: var(--text-bright); border-radius: 6px; padding: 4px 10px; font-size: 12px; cursor: pointer; }
    .reader-legend { display: flex; gap: 12px; font-size: 11px; color: var(--text-muted); margin-top: 4px; flex-wrap: wrap; }

    /* Toast Notification */
    #toast {
      position: fixed;
      bottom: 24px;
      right: 24px;
      background: var(--accent);
      color: #0b0f14;
      padding: 10px 16px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 700;
      box-shadow: var(--shadow);
      opacity: 0;
      pointer-events: none;
      transform: translateY(10px);
      transition: all 0.2s ease;
      z-index: 100;
    }
    #toast.show { opacity: 1; transform: translateY(0); }

    @media (max-width: 900px) {
      body { height: auto; overflow: auto; }
      #app-container { overflow: visible; }
      .split-view { flex-direction: column; height: auto; }
      .inspector-pane { border-left: none; border-top: 1px solid var(--border); }
      .sequence-stage { grid-template-columns: 1fr; }
      .defect-grid, .meta-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>

<header>
  <div class="header-left">
    <span class="badge badge-primary">Story Audit Console</span>
    <span class="story-title" id="header-story-title">${auditData.story_title}</span>
    <select class="control-select" id="edition-select" title="Canonical edition order" onchange="changeEdition(this.value)">
      ${editionsOptions}
    </select>
    <span class="badge" id="stats-badge">Loading...</span>
  </div>

  <div class="header-center">
    <button class="view-btn active" id="btn-split" onclick="setViewMode('split')">Split View</button>
    <button class="view-btn" id="btn-gallery" onclick="setViewMode('gallery')">Gallery Grid</button>
    <button class="view-btn" id="btn-sequence" onclick="setViewMode('sequence')">Focused Sequence</button>
    <button class="view-btn" id="btn-reader-view" onclick="toggleReaderView()">Reader's View</button>
    <button class="view-btn" id="btn-problems" onclick="toggleProblemDrawer()">Problems</button>
    <div style="width: 1px; height: 16px; background: var(--border); margin: 0 2px;"></div>
    <button class="filter-btn active" id="filter-all" onclick="setFilter('all')">All</button>
    <button class="filter-btn" id="filter-flagged" onclick="setFilter('flagged')">Needs a look</button>
    <button class="filter-btn" id="filter-clean" onclick="setFilter('clean')">Ready</button>
  </div>

  <div class="header-right">
    <input type="text" id="auditor-input" placeholder="Auditor Name" value="Human Reviewer" style="background: var(--bg); border: 1px solid var(--border); color: var(--text-bright); padding: 5px 10px; border-radius: 6px; font-size: 12px; width: 130px;">
    <button class="action-btn" onclick="copyAgentPrompt()" title="Copy prompt with flagged defects for any LLM">Copy Agent Prompt</button>
    <button class="action-btn primary" onclick="exportReceipt()" title="Download JSON receipt">Export Receipt (JSON)</button>
  </div>
</header>

<div class="anchor-bar" id="anchor-bar">
  <span id="entity-breadcrumb">${auditData.story_title} / Edition: ${auditData.edition_id} / Spread 1</span>
  <span id="entity-summary">Review one spread at a time or open Focused Sequence to compare up to 4 prior shots.</span>
</div>

<div class="problem-drawer" id="problem-drawer" style="display: none;"></div>

<main id="app-container">
  <!-- Split View -->
  <div class="split-view" id="split-view">
    <div class="canvas-pane" id="canvas-pane">
      <div class="image-wrapper" id="image-wrapper"></div>
      <div class="canvas-toolbar" id="canvas-toolbar">
        <span id="canvas-path-badge">...</span>
      </div>
    </div>

    <div class="inspector-pane">
      <div class="inspector-content">
        <div class="nav-bar">
          <div class="spread-indicator" id="spread-indicator">Spread 1 of 5</div>
          <div class="nav-controls">
            <button class="action-btn" onclick="prevSpread()" title="Previous (Left / A)">← Prev</button>
            <button class="action-btn" onclick="nextSpread()" title="Next (Right / D)">Next →</button>
          </div>
        </div>

        <div class="scene-meta">
          <span class="scene-act" id="scene-act">Act 1</span>
          <h2 class="scene-title" id="scene-title">Scene Title</h2>
          <span class="slug-badge" id="scene-slug">slug</span>
        </div>

        <div class="meta-card">
          <span class="section-label">SSOT Continuity Metadata</span>
          <div class="meta-grid" id="split-meta-grid"></div>
        </div>

        <div class="chips-section">
          <span class="section-label">Characters (Click to flag drift)</span>
          <div class="chips-row" id="chips-row"></div>
          <div class="reader-legend" id="reader-legend">
            <span>Legend:</span>
            <span>Whole = introduced</span>
            <span>Known-of = teaser stub</span>
            <span>Hidden = future count only</span>
          </div>
          <div id="reader-tag-detail" style="font-size: 12px; color: var(--text-muted); margin-top: 4px;"></div>
        </div>

        <div class="defect-card">
          <span class="section-label">Universal Defect Checklist (1-8 keys)</span>
          <div class="defect-grid" id="defect-grid"></div>
        </div>

        <div class="notes-card">
          <span class="section-label">Auditor Notes & Remediation Instructions</span>
          <textarea class="notes-textarea" id="notes-input" placeholder="Explain what needs to be fixed on this spread..." oninput="updateNotes(this.value)"></textarea>
        </div>

        <div class="prose-card">
          <span class="section-label">Scene Content & Direction</span>
          <div class="picture-prompt" id="prose-picture"></div>
          <div class="prose-text" id="prose-paragraphs"></div>
          <div id="prose-dialogue"></div>
          <div class="prose-margin" id="prose-margin" style="display: none;"></div>
        </div>
      </div>
    </div>
  </div>

  <!-- Gallery View -->
  <div class="gallery-view" id="gallery-view">
    <div class="gallery-toolbar">
      <div style="display: flex; gap: 8px;">
        <button class="view-btn" id="btn-text-mode" onclick="toggleTextMode()">Text Mode</button>
        <button class="view-btn" id="btn-big-mode" onclick="toggleBigMode()">Big Thumbnails</button>
      </div>
      <div style="display: flex; gap: 8px;">
        <button class="action-btn" onclick="bulkSetStatus('validated')">Bulk Mark Ready</button>
        <button class="action-btn" onclick="bulkSetStatus('rejected')">Bulk Needs a Look</button>
        <button class="action-btn" id="btn-bulk-undo" onclick="undoBulkAction()">Undo Bulk</button>
      </div>
    </div>
    <div class="gallery-grid" id="gallery-grid"></div>
  </div>

  <!-- Focused Sequence View -->
  <div class="sequence-view" id="sequence-view">
    <div class="sequence-controls">
      <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
        <span class="spread-indicator" id="seq-indicator">Shot #1 of 5</span>
        <span class="slug-badge" id="seq-window-badge">Showing 0 predecessors</span>
      </div>
      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
        <label for="predecessors-select" style="font-size: 12px; color: var(--text-muted);">Prior shots:</label>
        <select class="control-select" id="predecessors-select" onchange="setPredecessorCount(this.value)">
          <option value="0">0 prior</option>
          <option value="1">1 prior</option>
          <option value="2">2 prior</option>
          <option value="3">3 prior</option>
          <option value="4" selected>4 prior</option>
        </select>
        <button class="action-btn" onclick="prevSpread()">← Prev</button>
        <button class="action-btn" onclick="nextSpread()">Next →</button>
        <button class="action-btn" onclick="copyDeepLink()">Copy Sequence Link</button>
      </div>
    </div>

    <div class="sequence-strip" id="sequence-strip"></div>

    <div class="sequence-stage">
      <div class="sequence-art-panel">
        <div class="image-wrapper" id="seq-image-wrapper"></div>
        <div class="slug-badge" id="seq-art-path">Not recorded</div>
      </div>

      <div class="sequence-inspector">
        <div class="scene-meta">
          <span class="scene-act" id="seq-act">Act 1</span>
          <h2 class="scene-title" id="seq-title">Scene Title</h2>
          <span class="slug-badge" id="seq-slug">slug</span>
        </div>

        <div class="meta-card">
          <span class="section-label">SSOT Continuity Metadata</span>
          <div class="meta-grid" id="seq-meta-grid"></div>
        </div>

        <div class="defect-card">
          <span class="section-label">Quick Defect Check (1-8 keys)</span>
          <div class="defect-grid" id="seq-defect-grid"></div>
        </div>

        <div class="notes-card">
          <span class="section-label">Auditor Notes</span>
          <textarea class="notes-textarea" id="seq-notes-input" placeholder="Record wardrobe, footwear, or continuity findings..." oninput="updateNotes(this.value)"></textarea>
        </div>
      </div>
    </div>
  </div>
</main>

<div id="toast">Copied to clipboard</div>

<script id="audit-data" type="application/json">
${jsonBlob}
</script>

<script>
  const storyData = JSON.parse(document.getElementById("audit-data").textContent);
  const NOT_RECORDED = "Not recorded";
  let currentEditionId = storyData.edition_id;
  const STORAGE_KEY = "story_audit_" + storyData.story_id + "_" + currentEditionId;

  let currentSpreadIdx = 0;
  let viewMode = "split";
  let activeFilter = "all";
  let predecessorCount = 4;
  let isReaderView = false;
  let isTextMode = false;
  let isBigMode = false;
  let isProblemDrawerOpen = false;
  let bulkUndoStack = [];

  let auditState = {
    auditor: "Human Reviewer",
    spreads: {}
  };

  function parseDeepLinkFromLocation() {
    try {
      const params = new URLSearchParams(window.location.search || "");
      const reqEdition = params.get("edition");
      if (reqEdition && Array.isArray(storyData.editions) && storyData.editions.includes(reqEdition)) {
        currentEditionId = reqEdition;
        const edSelect = document.getElementById("edition-select");
        if (edSelect) edSelect.value = reqEdition;
      }

      const rawView = (params.get("view") || "").toLowerCase();
      if (rawView === "gallery") viewMode = "gallery";
      else if (rawView === "sequence" || rawView === "focused" || rawView === "focused_sequence") viewMode = "sequence";
      else if (rawView === "split") viewMode = "split";

      const rawPred = params.get("predecessors");
      if (rawPred !== null && rawPred !== "") {
        const parsed = parseInt(rawPred, 10);
        if (!Number.isNaN(parsed)) {
          predecessorCount = Math.max(0, Math.min(4, parsed));
        }
      }
      const predSelect = document.getElementById("predecessors-select");
      if (predSelect) predSelect.value = String(predecessorCount);

      const rawShot = params.get("shot");
      if (rawShot && storyData.spreads.length > 0) {
        const bySlug = storyData.spreads.findIndex(s => s.scene_slug === rawShot);
        if (bySlug >= 0) {
          currentSpreadIdx = bySlug;
        } else {
          const asNum = parseInt(rawShot, 10);
          if (!Number.isNaN(asNum)) {
            const byNum = storyData.spreads.findIndex(s => s.spread_num === asNum);
            currentSpreadIdx = byNum >= 0 ? byNum : Math.max(0, Math.min(storyData.spreads.length - 1, asNum - 1));
          }
        }
      }
    } catch (e) {
      console.warn("Deep-link parse skipped:", e);
    }
  }

  function syncUrlState() {
    try {
      const spread = storyData.spreads[currentSpreadIdx];
      if (!spread || !window.history || !window.history.replaceState) return;
      const url = new URL(window.location.href);
      url.searchParams.set("edition", currentEditionId);
      url.searchParams.set("shot", spread.scene_slug);
      url.searchParams.set("view", viewMode);
      url.searchParams.set("predecessors", String(predecessorCount));
      window.history.replaceState(null, "", url.toString());
    } catch (e) {
      // Ignore file:// history restrictions if any
    }
  }

  function copyDeepLink() {
    syncUrlState();
    const link = window.location.href;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(link).then(() => showToast("Sequence link copied!")).catch(() => showToast("URL updated in address bar"));
    } else {
      showToast("URL updated in address bar");
    }
  }

  function changeEdition(ed) {
    currentEditionId = ed;
    syncUrlState();
    updateAnchorBar();
  }

  function setPredecessorCount(val) {
    const parsed = parseInt(val, 10);
    predecessorCount = Number.isNaN(parsed) ? 4 : Math.max(0, Math.min(4, parsed));
    syncUrlState();
    if (viewMode === "sequence") renderFocusedSequence();
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        auditState = Object.assign(auditState, parsed);
        if (auditState.auditor) {
          document.getElementById("auditor-input").value = auditState.auditor;
        }
      }
    } catch (e) {
      console.warn("Could not load saved state from localStorage:", e);
    }

    storyData.spreads.forEach(spread => {
      if (!auditState.spreads[spread.spread_num]) {
        auditState.spreads[spread.spread_num] = {
          flagged: false,
          categories: [],
          affected_characters: [],
          notes: ""
        };
      }
    });
  }

  function saveState() {
    try {
      auditState.auditor = document.getElementById("auditor-input").value || "Human Reviewer";
      localStorage.setItem(STORAGE_KEY, JSON.stringify(auditState));
    } catch (e) {
      console.warn("Could not save state to localStorage:", e);
    }
    updateStatsBadge();
  }

  function getSpreadState(num) {
    if (!auditState.spreads[num]) {
      auditState.spreads[num] = {
        flagged: false,
        categories: [],
        affected_characters: [],
        notes: ""
      };
    }
    return auditState.spreads[num];
  }

  function updateStatsBadge() {
    let flagged = 0;
    let clean = 0;
    storyData.spreads.forEach(s => {
      const state = getSpreadState(s.spread_num);
      if (state.flagged) flagged++;
      else clean++;
    });

    const badge = document.getElementById("stats-badge");
    badge.textContent = flagged + " Flagged · " + clean + " Clean";
    badge.className = flagged > 0 ? "badge badge-flagged" : "badge badge-clean";
  }

  function renderContinuityMetadataGrid(containerEl, spread) {
    if (!containerEl || !spread) return;
    const charNames = (spread.character_ids || []).map(cid => (storyData.characters[cid]?.name || cid));
    const fields = [
      { label: "Story Position", value: "#" + spread.spread_num + " of " + spread.total_spreads + " (" + (spread.act || NOT_RECORDED) + ")" },
      { label: "Time", value: spread.time || NOT_RECORDED },
      { label: "Characters", value: charNames.length ? charNames.join(", ") : NOT_RECORDED },
      { label: "Wardrobe", value: spread.wardrobe || NOT_RECORDED },
      { label: "Footwear", value: spread.footwear || NOT_RECORDED },
      { label: "Lighting", value: spread.lighting || NOT_RECORDED },
      { label: "Props", value: (spread.props && spread.props.length) ? spread.props.join(", ") : NOT_RECORDED },
      { label: "Source Art Path", value: spread.source_art_path || (spread.art_paths && spread.art_paths.length ? spread.art_paths.join(" · ") : NOT_RECORDED), full: true }
    ];
    containerEl.innerHTML = "";
    fields.forEach(f => {
      const cell = document.createElement("div");
      cell.className = "meta-field" + (f.full ? " full" : "");
      const k = document.createElement("span");
      k.className = "meta-key";
      k.textContent = f.label;
      const v = document.createElement("span");
      const isMissing = !f.value || f.value === NOT_RECORDED;
      v.className = "meta-val" + (isMissing ? " not-recorded" : "");
      v.textContent = isMissing ? NOT_RECORDED : f.value;
      cell.appendChild(k);
      cell.appendChild(v);
      containerEl.appendChild(cell);
    });
  }

  function renderDefectChecklist(containerEl, spread, state) {
    if (!containerEl) return;
    containerEl.innerHTML = "";
    storyData.categories.forEach(cat => {
      const checked = state.categories.includes(cat.id);
      const item = document.createElement("div");
      item.className = "defect-item" + (checked ? " checked" : "");
      item.onclick = function(e) {
        if (e.target.tagName !== "INPUT") toggleCategory(cat.id);
      };

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = checked;
      cb.onchange = function() { toggleCategory(cat.id); };

      const info = document.createElement("div");
      info.className = "defect-info";
      info.innerHTML = '<span class="defect-name">' + cat.name + '</span><span class="defect-desc">' + cat.description + '</span>';

      const key = document.createElement("span");
      key.className = "defect-key";
      key.textContent = "[" + cat.key + "]";

      item.appendChild(cb);
      item.appendChild(info);
      item.appendChild(key);
      containerEl.appendChild(item);
    });
  }

  function renderArtBox(wrapperEl, spread) {
    if (!wrapperEl) return;
    wrapperEl.className = "image-wrapper " + (spread.layout === "triptych" ? "triptych" : "single");
    wrapperEl.innerHTML = "";
    if (!spread.art_paths || spread.art_paths.length === 0 || spread.file_status === "missing") {
      const box = document.createElement("div");
      box.className = "art-missing-box";
      box.innerHTML = "<strong>Missing Art</strong><span>" + (spread.source_art_path || NOT_RECORDED) + "</span>";
      wrapperEl.appendChild(box);
      return;
    }
    spread.art_paths.forEach(src => {
      const img = document.createElement("img");
      img.className = "panel-art";
      img.src = src;
      img.alt = spread.title;
      img.onerror = function() {
        img.replaceWith(Object.assign(document.createElement("div"), {
          className: "art-missing-box",
          innerHTML: "<strong>Art Not Found</strong><span>" + src + "</span>"
        }));
      };
      wrapperEl.appendChild(img);
    });
  }

  function toggleReaderView() {
    isReaderView = !isReaderView;
    const btn = document.getElementById("btn-reader-view");
    if (btn) btn.className = "view-btn" + (isReaderView ? " active" : "");
    renderActiveView();
  }

  function toggleProblemDrawer() {
    isProblemDrawerOpen = !isProblemDrawerOpen;
    const drawer = document.getElementById("problem-drawer");
    if (!drawer) return;
    drawer.style.display = isProblemDrawerOpen ? "block" : "none";
    if (isProblemDrawerOpen) renderProblemDrawer();
  }

  function renderProblemDrawer() {
    const drawer = document.getElementById("problem-drawer");
    if (!drawer) return;
    const diags = storyData.diagnostics || [];
    if (diags.length === 0) {
      drawer.textContent = "0 continuity problems. Run npm run verify after your next edit.";
      return;
    }
    const order = ["registry_wide", "character_scene", "shot_field"];
    const sorted = [...diags].sort((a, b) => order.indexOf(a.reach) - order.indexOf(b.reach));
    drawer.innerHTML = "";
    sorted.forEach(d => {
      const row = document.createElement("div");
      row.style.display = "flex";
      row.style.justifyContent = "space-between";
      row.style.gap = "8px";
      row.style.padding = "4px 0";
      const label = document.createElement("span");
      label.textContent = "[" + d.reach + "] " + (d.file || "(unknown)") + (d.line ? ":" + d.line : "") + " — " + d.message;
      const btn = document.createElement("button");
      btn.className = "action-btn";
      btn.textContent = "Copy Fix";
      btn.onclick = function() {
        if (navigator.clipboard) navigator.clipboard.writeText(d.copy_fix || "");
        showToast("Copied fix to clipboard");
      };
      row.appendChild(label);
      row.appendChild(btn);
      drawer.appendChild(row);
    });
  }

  function updateAnchorBar() {
    const bc = document.getElementById("entity-breadcrumb");
    const sum = document.getElementById("entity-summary");
    if (!bc || !sum) return;
    const spread = storyData.spreads[currentSpreadIdx];
    if (viewMode === "gallery") {
      bc.textContent = storyData.story_title + " / Edition: " + currentEditionId + " / Gallery (" + storyData.spreads.length + " spreads)";
      sum.textContent = "Scan all spreads at once, toggle text or big thumbnails, or run bulk review actions.";
    } else if (viewMode === "sequence" && spread) {
      bc.textContent = storyData.story_title + " / Edition: " + currentEditionId + " / Focused Sequence / Shot #" + spread.spread_num;
      sum.textContent = "Comparing " + spread.title + " against up to " + predecessorCount + " canonical predecessor(s).";
    } else if (spread) {
      bc.textContent = storyData.story_title + " / Edition: " + currentEditionId + " / " + spread.act + " / Spread " + spread.spread_num;
      sum.textContent = "Inspecting " + spread.title + " (" + (spread.file_status || "ready") + " on disk).";
    }
  }

  function renderCurrentSpread() {
    const spread = storyData.spreads[currentSpreadIdx];
    if (!spread) return;

    const state = getSpreadState(spread.spread_num);
    updateAnchorBar();
    syncUrlState();

    document.getElementById("spread-indicator").textContent =
      "Spread " + spread.spread_num + " of " + spread.total_spreads + (state.flagged ? " [NEEDS A LOOK]" : " [READY]");
    document.getElementById("scene-act").textContent = spread.act;
    document.getElementById("scene-title").textContent = spread.title;
    document.getElementById("scene-slug").textContent = spread.scene_slug;

    renderArtBox(document.getElementById("image-wrapper"), spread);
    document.getElementById("canvas-path-badge").textContent = spread.source_art_path || NOT_RECORDED;
    renderContinuityMetadataGrid(document.getElementById("split-meta-grid"), spread);

    // Characters
    const chipsRow = document.getElementById("chips-row");
    const tagDetail = document.getElementById("reader-tag-detail");
    if (tagDetail) tagDetail.textContent = "";
    chipsRow.innerHTML = "";
    const visibleIds = isReaderView && spread.projection ? spread.projection.visible_character_ids : spread.character_ids;
    if (visibleIds.length === 0) {
      chipsRow.innerHTML = '<span style="font-size: 12px; color: var(--text-muted);">None visible yet</span>';
    } else {
      visibleIds.forEach(cid => {
        const char = storyData.characters[cid] || { name: cid };
        if (isReaderView) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "reader-tag";
          btn.textContent = char.name + " [whole]";
          btn.onclick = function() {
            if (tagDetail) tagDetail.textContent = char.name + (char.role ? " — " + char.role : "");
          };
          chipsRow.appendChild(btn);
        } else {
          const chip = document.createElement("button");
          const isAffected = state.affected_characters.includes(cid);
          chip.className = "chip" + (isAffected ? " affected" : "");
          chip.textContent = char.name + (isAffected ? " (Needs a look)" : "");
          chip.title = (char.role ? char.role + " · " : "") + (char.look || cid);
          chip.onclick = function() { toggleCharacter(cid); };
          chipsRow.appendChild(chip);
        }
      });
    }
    if (isReaderView && spread.projection) {
      Object.values(spread.projection.known_of || {}).forEach(stub => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "reader-tag";
        btn.textContent = stub.label + " [known-of]";
        btn.onclick = function() {
          if (tagDetail) tagDetail.textContent = "Reader stub only — canonical identity stays hidden until first appearance.";
        };
        chipsRow.appendChild(btn);
      });
      const hiddenCount = spread.projection.hidden ? spread.projection.hidden.future_characters_count : 0;
      if (hiddenCount > 0) {
        const hiddenBadge = document.createElement("span");
        hiddenBadge.style.fontSize = "12px";
        hiddenBadge.style.color = "var(--text-muted)";
        hiddenBadge.textContent = "+" + hiddenCount + " hidden";
        chipsRow.appendChild(hiddenBadge);
      }
    }

    renderDefectChecklist(document.getElementById("defect-grid"), spread, state);
    document.getElementById("notes-input").value = state.notes || "";

    document.getElementById("prose-picture").textContent = "PROMPT / ART DIRECTION: " + (spread.picture || "None");
    document.getElementById("prose-paragraphs").innerHTML = (spread.paragraphs || []).map(p => "<p>" + p + "</p>").join("<br>");

    const diagDiv = document.getElementById("prose-dialogue");
    if (spread.dialogue && spread.dialogue.length > 0) {
      diagDiv.innerHTML = spread.dialogue.map(d => '<div class="prose-dialogue"><strong>' + d.speaker + ':</strong> "' + d.text + '"</div>').join("");
    } else {
      diagDiv.innerHTML = "";
    }

    const marginDiv = document.getElementById("prose-margin");
    if (spread.margin_note) {
      marginDiv.style.display = "block";
      marginDiv.textContent = "MARGIN: " + spread.margin_note + (spread.margin_author ? " — " + spread.margin_author : "");
    } else {
      marginDiv.style.display = "none";
    }
  }

  function renderFocusedSequence() {
    const spread = storyData.spreads[currentSpreadIdx];
    if (!spread) return;

    const state = getSpreadState(spread.spread_num);
    updateAnchorBar();
    syncUrlState();

    const start = Math.max(0, currentSpreadIdx - predecessorCount);
    const windowSpreads = storyData.spreads.slice(start, currentSpreadIdx + 1);
    const actualPredCount = windowSpreads.length - 1;

    document.getElementById("seq-indicator").textContent =
      "Shot #" + spread.spread_num + " of " + spread.total_spreads + (state.flagged ? " [NEEDS A LOOK]" : " [READY]");
    document.getElementById("seq-window-badge").textContent =
      "Showing " + actualPredCount + " predecessor" + (actualPredCount === 1 ? "" : "s") + " (canonical order)";

    const strip = document.getElementById("sequence-strip");
    strip.innerHTML = "";
    windowSpreads.forEach((item, wIdx) => {
      const realIdx = start + wIdx;
      const isSelected = realIdx === currentSpreadIdx;
      const itemState = getSpreadState(item.spread_num);

      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "seq-tile" + (isSelected ? " selected" : "") + (itemState.flagged ? " flagged" : "");
      tile.onclick = function() {
        currentSpreadIdx = realIdx;
        renderFocusedSequence();
      };

      const thumbBox = document.createElement("div");
      thumbBox.className = "seq-thumb-box";
      if (item.art_paths && item.art_paths.length > 0 && item.file_status !== "missing") {
        const img = document.createElement("img");
        img.src = item.art_paths[0];
        img.alt = item.title;
        thumbBox.appendChild(img);
      } else {
        const miss = document.createElement("span");
        miss.className = "badge badge-muted";
        miss.textContent = "Missing Art";
        thumbBox.appendChild(miss);
      }

      const numPill = document.createElement("span");
      numPill.className = "seq-num-pill";
      numPill.textContent = "#" + item.spread_num;
      thumbBox.appendChild(numPill);

      const rolePill = document.createElement("span");
      rolePill.className = "seq-role-pill " + (isSelected ? "current" : "prev");
      rolePill.textContent = isSelected ? "Selected" : "Prior";
      thumbBox.appendChild(rolePill);

      const body = document.createElement("div");
      body.className = "seq-tile-body";
      const tTitle = document.createElement("span");
      tTitle.className = "seq-tile-title";
      tTitle.textContent = item.title;
      const tSub = document.createElement("div");
      tSub.className = "seq-tile-sub";
      tSub.innerHTML = "<span>" + item.scene_slug + "</span><span>" + (itemState.flagged ? "Flagged" : "Ready") + "</span>";
      body.appendChild(tTitle);
      body.appendChild(tSub);

      tile.appendChild(thumbBox);
      tile.appendChild(body);
      strip.appendChild(tile);
    });

    // Enlarged selected-shot stage
    renderArtBox(document.getElementById("seq-image-wrapper"), spread);
    document.getElementById("seq-art-path").textContent = spread.source_art_path || NOT_RECORDED;
    document.getElementById("seq-act").textContent = spread.act;
    document.getElementById("seq-title").textContent = spread.title;
    document.getElementById("seq-slug").textContent = spread.scene_slug;

    renderContinuityMetadataGrid(document.getElementById("seq-meta-grid"), spread);
    renderDefectChecklist(document.getElementById("seq-defect-grid"), spread, state);
    document.getElementById("seq-notes-input").value = state.notes || "";
  }

  function renderActiveView() {
    if (viewMode === "gallery") renderGallery();
    else if (viewMode === "sequence") renderFocusedSequence();
    else renderCurrentSpread();
  }

  function toggleCategory(catId) {
    const spread = storyData.spreads[currentSpreadIdx];
    const state = getSpreadState(spread.spread_num);
    const idx = state.categories.indexOf(catId);
    if (idx >= 0) state.categories.splice(idx, 1);
    else state.categories.push(catId);
    state.flagged = state.categories.length > 0 || state.affected_characters.length > 0;
    saveState();
    renderActiveView();
  }

  function toggleCharacter(cid) {
    const spread = storyData.spreads[currentSpreadIdx];
    const state = getSpreadState(spread.spread_num);
    const idx = state.affected_characters.indexOf(cid);
    if (idx >= 0) {
      state.affected_characters.splice(idx, 1);
    } else {
      state.affected_characters.push(cid);
      if (!state.categories.includes("character_drift")) state.categories.push("character_drift");
    }
    state.flagged = state.categories.length > 0 || state.affected_characters.length > 0;
    saveState();
    renderActiveView();
  }

  function updateNotes(text) {
    const spread = storyData.spreads[currentSpreadIdx];
    const state = getSpreadState(spread.spread_num);
    state.notes = text;
    saveState();
  }

  function prevSpread() {
    if (currentSpreadIdx > 0) {
      currentSpreadIdx--;
      renderActiveView();
    }
  }

  function nextSpread() {
    if (currentSpreadIdx < storyData.spreads.length - 1) {
      currentSpreadIdx++;
      renderActiveView();
    }
  }

  function setViewMode(mode) {
    viewMode = mode;
    document.getElementById("btn-split").className = "view-btn" + (mode === "split" ? " active" : "");
    document.getElementById("btn-gallery").className = "view-btn" + (mode === "gallery" ? " active" : "");
    document.getElementById("btn-sequence").className = "view-btn" + (mode === "sequence" ? " active" : "");

    document.getElementById("split-view").style.display = mode === "split" ? "flex" : "none";
    document.getElementById("gallery-view").style.display = mode === "gallery" ? "block" : "none";
    document.getElementById("sequence-view").style.display = mode === "sequence" ? "flex" : "none";

    syncUrlState();
    updateAnchorBar();
    renderActiveView();
  }

  function toggleTextMode() {
    isTextMode = !isTextMode;
    const btn = document.getElementById("btn-text-mode");
    if (btn) btn.className = "view-btn" + (isTextMode ? " active" : "");
    renderGallery();
  }

  function toggleBigMode() {
    isBigMode = !isBigMode;
    const btn = document.getElementById("btn-big-mode");
    if (btn) btn.className = "view-btn" + (isBigMode ? " active" : "");
    renderGallery();
  }

  function bulkSetStatus(status) {
    const targets = storyData.spreads.filter(s => {
      const st = getSpreadState(s.spread_num);
      if (activeFilter === "flagged") return st.flagged;
      if (activeFilter === "clean") return !st.flagged;
      return true;
    });
    if (!targets.length) return;
    if (!window.confirm("Update validation status to '" + status + "' for " + targets.length + " spread(s)?")) return;
    const snapshot = targets.map(s => ({
      spread_num: s.spread_num,
      flagged: getSpreadState(s.spread_num).flagged,
      validation_status: getSpreadState(s.spread_num).validation_status || "neutral"
    }));
    bulkUndoStack.push(snapshot);
    targets.forEach(s => {
      const st = getSpreadState(s.spread_num);
      st.validation_status = status;
      st.flagged = status === "rejected";
    });
    saveState();
    renderGallery();
  }

  function undoBulkAction() {
    const last = bulkUndoStack.pop();
    if (!last) return;
    last.forEach(item => {
      const st = getSpreadState(item.spread_num);
      st.flagged = item.flagged;
      st.validation_status = item.validation_status;
    });
    saveState();
    renderGallery();
  }

  function setFilter(filter) {
    activeFilter = filter;
    document.getElementById("filter-all").className = "filter-btn" + (filter === "all" ? " active" : "");
    document.getElementById("filter-flagged").className = "filter-btn" + (filter === "flagged" ? " active" : "");
    document.getElementById("filter-clean").className = "filter-btn" + (filter === "clean" ? " active" : "");
    if (viewMode === "gallery") renderGallery();
  }

  function renderGallery() {
    const grid = document.getElementById("gallery-grid");
    grid.className = "gallery-grid" + (isBigMode ? " big-mode" : "");
    grid.innerHTML = "";

    storyData.spreads.forEach((spread, idx) => {
      const state = getSpreadState(spread.spread_num);
      if (activeFilter === "flagged" && !state.flagged) return;
      if (activeFilter === "clean" && state.flagged) return;

      const valStatus = state.validation_status || (state.flagged ? "rejected" : "neutral");
      if (isTextMode) {
        const row = document.createElement("div");
        row.className = "gallery-text-row";
        row.onclick = function() {
          currentSpreadIdx = idx;
          setViewMode("split");
        };
        row.innerHTML = "<strong>Spread " + spread.spread_num + "</strong>" +
          "<span>" + spread.title + "</span>" +
          "<span>" + (spread.file_status || "ready") + "</span>" +
          "<span>" + valStatus + "</span>" +
          "<span style='color:var(--text-muted)'>" + (state.notes || "—") + "</span>";
        grid.appendChild(row);
        return;
      }

      const card = document.createElement("div");
      card.className = "gallery-card" + (state.flagged ? " flagged" : "");
      card.onclick = function() {
        currentSpreadIdx = idx;
        setViewMode("split");
      };

      const thumbWrap = document.createElement("div");
      thumbWrap.className = "gallery-thumb-wrap";
      if (spread.art_paths && spread.art_paths[0] && spread.file_status !== "missing") {
        const thumb = document.createElement("img");
        thumb.className = "gallery-thumb";
        thumb.src = spread.art_paths[0];
        thumb.alt = spread.title;
        thumbWrap.appendChild(thumb);
      } else {
        const miss = document.createElement("span");
        miss.className = "badge badge-muted";
        miss.textContent = "Missing Art";
        thumbWrap.appendChild(miss);
      }

      const content = document.createElement("div");
      content.className = "gallery-card-content";

      const top = document.createElement("div");
      top.className = "gallery-card-top";
      top.innerHTML = '<span class="gallery-card-title">Spread ' + spread.spread_num + ': ' + spread.title + '</span>' +
        '<span class="badge ' + (state.flagged ? "badge-flagged" : "badge-clean") + '">' + (state.flagged ? "Flagged" : "Clean") + '</span>';

      const tags = document.createElement("div");
      tags.style.display = "flex";
      tags.style.flexWrap = "wrap";
      tags.style.gap = "4px";
      if (state.flagged) {
        state.categories.forEach(c => {
          const t = document.createElement("span");
          t.className = "badge badge-flagged";
          t.style.fontSize = "10px";
          t.textContent = c;
          tags.appendChild(t);
        });
      }

      content.appendChild(top);
      if (state.flagged) content.appendChild(tags);

      card.appendChild(thumbWrap);
      card.appendChild(content);
      grid.appendChild(card);
    });
  }

  function buildReceiptPayload() {
    const auditor = document.getElementById("auditor-input").value || "Human Reviewer";
    const dateStr = new Date().toISOString();

    const byCat = {
      prohibitive_text: 0,
      missing_art: 0,
      continuity_break: 0,
      wardrobe_mismatch: 0,
      character_drift: 0,
      legacy_naming: 0,
      pacing_drag: 0,
      other: 0
    };

    let flaggedCount = 0;
    let cleanCount = 0;

    const spreadsExport = storyData.spreads.map(spread => {
      const state = getSpreadState(spread.spread_num);
      if (state.flagged) {
        flaggedCount++;
        state.categories.forEach(c => {
          if (byCat[c] != null) byCat[c]++;
          else byCat.other++;
        });
      } else {
        cleanCount++;
      }

      return {
        spread_num: spread.spread_num,
        scene_slug: spread.scene_slug,
        title: spread.title,
        act: spread.act,
        art_path: spread.art_paths[0] || "",
        file_status: spread.file_status || "missing",
        validation_status: state.validation_status || (state.flagged ? "rejected" : "neutral"),
        time: spread.time || NOT_RECORDED,
        wardrobe: spread.wardrobe || NOT_RECORDED,
        footwear: spread.footwear || NOT_RECORDED,
        lighting: spread.lighting || NOT_RECORDED,
        props: Array.isArray(spread.props) ? spread.props : [],
        flagged: state.flagged,
        categories: state.categories,
        affected_characters: state.affected_characters,
        notes: state.notes || ""
      };
    });

    const selectedSpread = storyData.spreads[currentSpreadIdx] || storyData.spreads[0];
    const start = Math.max(0, currentSpreadIdx - predecessorCount);
    const windowSpreads = storyData.spreads.slice(start, currentSpreadIdx + 1);

    const payload = {
      $schema: "https://github.com/enclave402/continuity-bible/blob/main/schemas/story-audit.v1.schema.json",
      _about: {
        what: "A story review receipt with checkbox checks for each spread.",
        why: "Story audits need clear fix lists that agents can read.",
        how: "Pick tags in the review console and export this JSON file.",
        next: "Give the exported file to an agent to fix each spread."
      },
      schema_version: "1.0.0",
      audit_id: "audit-" + storyData.story_id + "-" + Date.now(),
      story_id: storyData.story_id,
      story_title: storyData.story_title,
      edition_id: currentEditionId,
      view_mode: viewMode,
      auditor: auditor,
      created_at: dateStr,
      summary: {
        total_spreads: storyData.spreads.length,
        flagged_spreads: flaggedCount,
        clean_spreads: cleanCount,
        by_category: byCat
      },
      spreads: spreadsExport
    };

    if (selectedSpread && viewMode === "sequence") {
      payload.focused_sequence = {
        selected_spread_num: selectedSpread.spread_num,
        selected_scene_slug: selectedSpread.scene_slug,
        predecessors: predecessorCount,
        window_spread_nums: windowSpreads.map(s => s.spread_num),
        window_scene_slugs: windowSpreads.map(s => s.scene_slug)
      };
    }

    return payload;
  }

  function exportReceipt() {
    saveState();
    const receipt = buildReceiptPayload();
    const str = JSON.stringify(receipt, null, 2);
    const blob = new Blob([str], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const d = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = "audit-receipt-" + storyData.story_id + "-" + d + ".json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Downloaded " + a.download);
  }

  function copyAgentPrompt() {
    saveState();
    const receipt = buildReceiptPayload();
    const flagged = receipt.spreads.filter(s => s.flagged);

    let md = "# Story Audit Remediation: " + receipt.story_title + "\\n\\n";
    md += "**Edition:** " + receipt.edition_id + "  \\n";
    md += "**Auditor:** " + receipt.auditor + "  \\n";
    md += "**Date:** " + receipt.created_at.slice(0, 10) + "  \\n";
    md += "**Total Spreads:** " + receipt.summary.total_spreads + " | **Flagged:** " + receipt.summary.flagged_spreads + " | **Clean:** " + receipt.summary.clean_spreads + "\\n\\n";

    if (flagged.length === 0) {
      md += "## Audit Status: CLEAN\\n";
      md += "All " + receipt.summary.total_spreads + " spreads passed visual and continuity inspection with 0 defect flags.\\n";
    } else {
      md += "## Remediation Required\\n";
      md += "Please review each flagged spread below and generate the necessary fixes:\\n";
      md += "- For art defects (missing art, character drift, wardrobe mismatch, continuity break): provide updated scene prompts that restore continuity.\\n";
      md += "- For text defects (prohibitive text, legacy naming, pacing drag): provide revised scene prose or token corrections.\\n\\n";

      md += "### Flagged Spreads Table\\n";
      md += "| Spread | Scene Slug | Title | Defect Categories | Affected Characters | Auditor Notes |\\n";
      md += "| :--- | :--- | :--- | :--- | :--- | :--- |\\n";
      flagged.forEach(s => {
        const cats = s.categories.join(", ") || "flagged";
        const chars = s.affected_characters.map(cid => {
          const c = storyData.characters[cid];
          return c ? c.name + " (" + cid + ")" : cid;
        }).join(", ") || "None";
        const note = (s.notes || "Defect flagged; inspect art and text.").replace(/\\|/g, "/");
        md += "| " + s.spread_num + " | \\x60" + s.scene_slug + "\\x60 | " + s.title + " | " + cats + " | " + chars + " | " + note + " |\\n";
      });

      md += "\\n### Character Continuity References\\n";
      const charIdsInvolved = new Set();
      flagged.forEach(s => s.affected_characters.forEach(c => charIdsInvolved.add(c)));
      charIdsInvolved.forEach(cid => {
        const c = storyData.characters[cid];
        if (c) {
          md += "- **" + c.name + " (\\x60" + c.id + "\\x60):** " + (c.full_name ? c.full_name + ". " : "") + (c.role ? c.role + ". " : "") + "\\n";
          if (c.look) md += "  - *Look:* " + c.look + "\\n";
          if (c.face) md += "  - *Face:* " + c.face + "\\n";
          if (c.negative_drift_tokens && c.negative_drift_tokens.length > 0) {
            md += "  - *Banned drift:* " + c.negative_drift_tokens.join(", ") + "\\n";
          }
        }
      });

      md += "\\n### Instructions for Fix\\n";
      md += "1. Output the replacement prompts or text for each flagged spread in order.\\n";
      md += "2. Keep all character names strictly as \\x60{{id}}\\x60 tokens.\\n";
      md += "3. Verify each fix satisfies the specific category flagged.\\n";
    }

    navigator.clipboard.writeText(md).then(() => {
      showToast("Agent prompt copied to clipboard!");
    }).catch(err => {
      console.error("Clipboard copy failed:", err);
      showToast("Clipboard copy failed, check console.");
    });
  }

  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.className = "show";
    setTimeout(() => { t.className = ""; }, 2500);
  }

  // Keyboard Navigation
  window.addEventListener("keydown", function(e) {
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT") return;

    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      prevSpread();
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      nextSpread();
    } else if (e.key === "g" || e.key === "G") {
      setViewMode(viewMode === "gallery" ? "split" : "gallery");
    } else if (e.key === "s" || e.key === "S") {
      setViewMode(viewMode === "sequence" ? "split" : "sequence");
    } else if (e.key === "e" || e.key === "E") {
      exportReceipt();
    } else if (e.key === "p" || e.key === "P") {
      copyAgentPrompt();
    } else if (e.key >= "1" && e.key <= "8") {
      const idx = parseInt(e.key, 10) - 1;
      if (storyData.categories[idx]) {
        toggleCategory(storyData.categories[idx].id);
      }
    }
  });

  // Init
  loadState();
  parseDeepLinkFromLocation();
  setViewMode(viewMode);
  updateStatsBadge();
</script>

</body>
</html>
`;
}

/** CLI entry point */
export function main() {
  const args = process.argv.slice(2);
  let storyDir = "examples/story";
  let registryFile = "character-registry.json";
  let editionId = null;
  let outputPath = "examples/story-audit/index.html";
  let checkMode = false;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--story" && args[i + 1]) {
      storyDir = args[++i];
    } else if (args[i] === "--registry" && args[i + 1]) {
      registryFile = args[++i];
    } else if (args[i] === "--edition" && args[i + 1]) {
      editionId = args[++i];
    } else if (args[i] === "--output" && args[i + 1]) {
      outputPath = args[++i];
    } else if (args[i] === "--check") {
      checkMode = true;
    }
  }

  const auditData = compileAuditData(storyDir, { registryFile, editionId }, outputPath);
  const html = renderAuditHtml(auditData);

  if (checkMode) {
    if (!fs.existsSync(outputPath)) {
      console.error(`story audit check: ${outputPath} does not exist. Run node scripts/build-story-audit.mjs to build it.`);
      process.exit(1);
    }
    const current = fs.readFileSync(outputPath, "utf8");
    if (current !== html) {
      console.error(`story audit check: ${outputPath} is out of date. Run node scripts/build-story-audit.mjs to rebuild it.`);
      process.exit(1);
    }
    console.log(`story audit check: ${outputPath} is up to date (${auditData.spreads.length} spreads).`);
    return;
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, html, "utf8");
  console.log(`story audit: built ${outputPath} (${auditData.spreads.length} spreads, edition: ${auditData.edition_id})`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
