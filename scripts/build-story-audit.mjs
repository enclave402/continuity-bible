#!/usr/bin/env node
/**
 * build-story-audit.mjs: builds the interactive story review console.
 *
 * What this is: the tool that builds the story audit review console HTML page.
 * Why it exists: reviewers need a fast way to check story art and export fix receipts for agents.
 * How to use it: node scripts/build-story-audit.mjs [--story <dir>] [--output <file>] [--check]
 * Next step: open the built HTML file in any browser to review the story.
 *
 * Terms, each with its concept page in the continuity bible:
 *   story audit: docs/4-explanation/concepts/STORY-AUDIT.md
 *   self-explaining part: docs/4-explanation/concepts/SELF-EXPLAINING-PART.md
 *   two masters: docs/4-explanation/concepts/TWO-MASTERS.md
 *   one home for each fact: docs/4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { artState, loadStory, projectAtSpread } from "./story.mjs";
import { checkRegistry, loadRegistry, pathExistsFailClosed, registryPath } from "./lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));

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

/**
 * Compile story audit dataset from story folder and character registry.
 */
export function compileAuditData(storyDir, { registryFile, editionId } = {}, outputHtmlPath = "") {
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
    const proj = projectAtSpread(story, registry, spread.slug, { editionId: targetEdition, mode: "reader" });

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

    return {
      spread_num: spread.number,
      total_spreads: spread.of,
      scene_slug: spread.slug,
      title: spread.title,
      act: spread.part || "Act 1",
      characters: spread.characters || [],
      character_ids: charIds,
      props: spread.props || [],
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
        hidden: proj.hidden,
      },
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
  const jsonBlob = JSON.stringify(auditData, null, 2);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Story Audit Console · ${auditData.story_title}</title>
  <style>
    :root {
      --bg: #0d1117;
      --surface: #161b22;
      --surface-hover: #1f242c;
      --border: #30363d;
      --text: #c9d1d9;
      --text-bright: #f0f6fc;
      --text-muted: #8b949e;
      --accent: #58a6ff;
      --accent-hover: #79c0ff;
      --danger: #f85149;
      --danger-bg: rgba(248, 81, 73, 0.12);
      --success: #3fb950;
      --success-bg: rgba(63, 185, 80, 0.12);
      --warning: #d29922;
      --warning-bg: rgba(210, 153, 34, 0.15);
      --radius: 8px;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
      height: 100vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    /* Header */
    header {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 10px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-shrink: 0;
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      padding: 3px 8px;
      font-size: 11px;
      font-weight: 600;
      border-radius: 12px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .badge-primary { background: var(--accent); color: #0d1117; }
    .badge-clean { background: var(--success-bg); color: var(--success); border: 1px solid var(--success); }
    .badge-flagged { background: var(--danger-bg); color: var(--danger); border: 1px solid var(--danger); }

    .story-title {
      font-size: 16px;
      font-weight: 700;
      color: var(--text-bright);
    }
    .header-center {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .view-btn, .filter-btn, .action-btn {
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text);
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 13px;
      cursor: pointer;
      transition: all 0.15s ease;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .view-btn:hover, .filter-btn:hover, .action-btn:hover {
      background: var(--surface-hover);
      color: var(--text-bright);
      border-color: var(--text-muted);
    }
    .view-btn.active, .filter-btn.active {
      background: var(--accent);
      color: #0d1117;
      font-weight: 600;
      border-color: var(--accent);
    }
    .action-btn.primary {
      background: #238636;
      color: #fff;
      border-color: rgba(255,255,255,0.1);
      font-weight: 600;
    }
    .action-btn.primary:hover {
      background: #2ea043;
    }
    .header-right {
      display: flex;
      align-items: center;
      gap: 10px;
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
      flex: 1.2;
      background: #000;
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
      max-height: calc(100vh - 140px);
      object-fit: contain;
      border-radius: 4px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.6);
      background: #111;
      border: 1px solid #222;
    }
    .triptych .panel-art {
      max-height: calc(100vh - 160px);
      max-width: 31%;
    }
    .canvas-toolbar {
      position: absolute;
      bottom: 16px;
      left: 16px;
      background: rgba(22, 27, 34, 0.85);
      backdrop-filter: blur(8px);
      padding: 4px 10px;
      border-radius: 6px;
      border: 1px solid var(--border);
      font-size: 11px;
      color: var(--text-muted);
      display: flex;
      align-items: center;
      gap: 8px;
    }

    /* Inspector / Prose Pane */
    .inspector-pane {
      flex: 1;
      background: var(--surface);
      border-left: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      overflow-y: auto;
    }
    .inspector-content {
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    /* Navigation Bar */
    .nav-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--border);
      padding-bottom: 16px;
    }
    .spread-indicator {
      font-size: 14px;
      font-weight: 600;
      color: var(--text-bright);
    }
    .nav-controls {
      display: flex;
      gap: 6px;
    }

    /* Scene Header */
    .scene-meta {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .scene-act {
      font-size: 12px;
      font-weight: 600;
      color: var(--accent);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .scene-title {
      font-size: 22px;
      font-weight: 700;
      color: var(--text-bright);
    }
    .slug-badge {
      font-family: monospace;
      font-size: 11px;
      background: rgba(255,255,255,0.06);
      padding: 2px 6px;
      border-radius: 4px;
      color: var(--text-muted);
      align-self: flex-start;
    }

    /* Character Chips */
    .chips-section {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .section-label {
      font-size: 12px;
      font-weight: 600;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .chips-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .chip {
      background: var(--bg);
      border: 1px solid var(--border);
      padding: 4px 10px;
      border-radius: 16px;
      font-size: 12px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.15s ease;
    }
    .chip:hover {
      border-color: var(--text);
    }
    .chip.affected {
      background: var(--danger-bg);
      border-color: var(--danger);
      color: var(--danger);
      font-weight: 600;
    }

    /* Prose Box */
    .prose-card {
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .prose-text {
      font-size: 14px;
      color: var(--text);
      line-height: 1.6;
    }
    .prose-dialogue {
      font-size: 13px;
      color: var(--text-bright);
      padding-left: 10px;
      border-left: 2px solid var(--accent);
      margin-top: 4px;
    }
    .prose-margin {
      font-size: 12px;
      font-style: italic;
      color: var(--warning);
      background: var(--warning-bg);
      padding: 8px 12px;
      border-radius: 4px;
    }
    .picture-prompt {
      font-size: 12px;
      color: var(--text-muted);
      background: rgba(255,255,255,0.03);
      padding: 8px 12px;
      border-radius: 4px;
      border-left: 2px solid var(--border);
    }

    /* Defect Checklist */
    .defect-card {
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .defect-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .defect-item {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      background: var(--surface);
      padding: 8px 10px;
      border-radius: 6px;
      border: 1px solid var(--border);
      cursor: pointer;
      user-select: none;
      transition: all 0.15s ease;
    }
    .defect-item:hover {
      background: var(--surface-hover);
      border-color: var(--text-muted);
    }
    .defect-item.checked {
      background: var(--danger-bg);
      border-color: var(--danger);
    }
    .defect-item input {
      margin-top: 3px;
      accent-color: var(--danger);
    }
    .defect-info {
      display: flex;
      flex-direction: column;
    }
    .defect-name {
      font-size: 12px;
      font-weight: 600;
      color: var(--text-bright);
    }
    .defect-desc {
      font-size: 11px;
      color: var(--text-muted);
      line-height: 1.3;
    }
    .defect-key {
      font-size: 10px;
      color: var(--text-muted);
      font-family: monospace;
      margin-left: auto;
      padding: 1px 4px;
      background: rgba(255,255,255,0.05);
      border-radius: 3px;
    }

    /* Notes Area */
    .notes-card {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .notes-textarea {
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--text-bright);
      padding: 10px;
      border-radius: 6px;
      font-family: inherit;
      font-size: 13px;
      resize: vertical;
      min-height: 70px;
    }
    .notes-textarea:focus {
      outline: none;
      border-color: var(--accent);
    }

    /* Gallery Grid View */
    .gallery-view {
      display: none;
      width: 100%;
      height: 100%;
      overflow-y: auto;
      padding: 24px;
    }
    .gallery-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 20px;
      max-width: 1400px;
      margin: 0 auto;
    }
    .gallery-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: hidden;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      transition: all 0.2s ease;
    }
    .gallery-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 16px rgba(0,0,0,0.4);
      border-color: var(--accent);
    }
    .gallery-card.flagged {
      border-color: var(--danger);
    }
    .gallery-thumb-wrap {
      width: 100%;
      height: 200px;
      background: #000;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .gallery-thumb {
      max-width: 100%;
      max-height: 100%;
      object-fit: cover;
    }
    .gallery-card-content {
      padding: 12px 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .gallery-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .gallery-card-title {
      font-size: 14px;
      font-weight: 600;
      color: var(--text-bright);
    }
    .gallery-grid.big-mode {
      grid-template-columns: repeat(auto-fill, minmax(420px, 1fr));
    }
    .gallery-grid.big-mode .gallery-thumb-wrap {
      height: 320px;
    }
    .gallery-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 14px;
      flex-wrap: wrap;
    }
    .gallery-text-row {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 10px 14px;
      display: grid;
      grid-template-columns: 90px 1fr 90px 110px 1fr;
      gap: 12px;
      align-items: center;
      cursor: pointer;
    }
    .anchor-bar {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 6px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12px;
      color: var(--text-muted);
    }
    .problem-drawer {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 10px 16px;
      font-size: 12px;
    }
    .reader-tag {
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--text-bright);
      border-radius: 6px;
      padding: 4px 10px;
      font-size: 12px;
      cursor: pointer;
    }
    .reader-legend {
      display: flex;
      gap: 12px;
      font-size: 11px;
      color: var(--text-muted);
      margin-top: 6px;
    }

    /* Toast Notification */
    #toast {
      position: fixed;
      bottom: 24px;
      right: 24px;
      background: #1f6feb;
      color: white;
      padding: 10px 16px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 500;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      opacity: 0;
      pointer-events: none;
      transform: translateY(10px);
      transition: all 0.2s ease;
      z-index: 100;
    }
    #toast.show {
      opacity: 1;
      transform: translateY(0);
    }
  </style>
</head>
<body>

<header>
  <div class="header-left">
    <span class="badge badge-primary">Story Audit Console</span>
    <span class="story-title" id="header-story-title">${auditData.story_title}</span>
    <span class="badge" id="stats-badge">Loading...</span>
  </div>

  <div class="header-center">
    <button class="view-btn active" id="btn-split" onclick="setViewMode('split')">Split View</button>
    <button class="view-btn" id="btn-gallery" onclick="setViewMode('gallery')">Gallery Grid</button>
    <button class="view-btn" id="btn-reader-view" onclick="toggleReaderView()">Reader's View</button>
    <button class="view-btn" id="btn-problems" onclick="toggleProblemDrawer()">Problems</button>
    <div style="width: 1px; height: 16px; background: var(--border); margin: 0 4px;"></div>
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
  <span id="entity-breadcrumb">${auditData.story_title} / Act 1 / Spread 1</span>
  <span id="entity-summary">Review one spread at a time and note anything that needs a fix.</span>
</div>

<div class="problem-drawer" id="problem-drawer" style="display: none;"></div>

<main id="app-container">
  <!-- Split View -->
  <div class="split-view" id="split-view">
    <div class="canvas-pane" id="canvas-pane">
      <div class="image-wrapper" id="image-wrapper">
        <!-- Rendered panel art -->
      </div>
      <div class="canvas-toolbar" id="canvas-toolbar">
        <span id="canvas-path-badge">...</span>
      </div>
    </div>

    <div class="inspector-pane">
      <div class="inspector-content">
        <!-- Nav -->
        <div class="nav-bar">
          <div class="spread-indicator" id="spread-indicator">Spread 1 of 5</div>
          <div class="nav-controls">
            <button class="action-btn" onclick="prevSpread()" title="Previous (Left / A)">← Prev</button>
            <button class="action-btn" onclick="nextSpread()" title="Next (Right / D)">Next →</button>
          </div>
        </div>

        <!-- Meta -->
        <div class="scene-meta">
          <span class="scene-act" id="scene-act">Act 1</span>
          <h2 class="scene-title" id="scene-title">Scene Title</h2>
          <span class="slug-badge" id="scene-slug">slug</span>
        </div>

        <!-- Characters -->
        <div class="chips-section">
          <span class="section-label">Characters (Click to flag drift)</span>
          <div class="chips-row" id="chips-row">
            <!-- Chips -->
          </div>
          <div class="reader-legend" id="reader-legend">
            <span>Legend:</span>
            <span>Whole = introduced</span>
            <span>Known-of = teaser stub</span>
            <span>Hidden = future count only</span>
          </div>
          <div id="reader-tag-detail" style="font-size: 12px; color: var(--text-muted); margin-top: 6px;"></div>
        </div>

        <!-- Defect Checklist -->
        <div class="defect-card">
          <span class="section-label">Universal Defect Checklist (1-8 keys)</span>
          <div class="defect-grid" id="defect-grid">
            <!-- Checkboxes generated here -->
          </div>
        </div>

        <!-- Notes -->
        <div class="notes-card">
          <span class="section-label">Auditor Notes & Remediation Instructions</span>
          <textarea class="notes-textarea" id="notes-input" placeholder="Explain what needs to be fixed on this spread..." oninput="updateNotes(this.value)"></textarea>
        </div>

        <!-- Prose -->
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
    <div class="gallery-grid" id="gallery-grid">
      <!-- Cards rendered here -->
    </div>
  </div>
</main>

<div id="toast">Copied to clipboard</div>

<script id="audit-data" type="application/json">
${jsonBlob}
</script>

<script>
  const storyData = JSON.parse(document.getElementById("audit-data").textContent);
  const STORAGE_KEY = "story_audit_" + storyData.story_id + "_" + storyData.edition_id;

  let currentSpreadIdx = 0;
  let viewMode = "split";
  let activeFilter = "all";
  let isReaderView = false;
  let isTextMode = false;
  let isBigMode = false;
  let isProblemDrawerOpen = false;
  let bulkUndoStack = [];

  // State store initialized from local storage or defaults
  let auditState = {
    auditor: "Human Reviewer",
    spreads: {}
  };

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

    // Ensure every spread has an entry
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
    if (flagged > 0) {
      badge.className = "badge badge-flagged";
    } else {
      badge.className = "badge badge-clean";
    }
  }

  function toggleReaderView() {
    isReaderView = !isReaderView;
    const btn = document.getElementById("btn-reader-view");
    if (btn) btn.className = "view-btn" + (isReaderView ? " active" : "");
    renderCurrentSpread();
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
    if (viewMode === "gallery") {
      bc.textContent = storyData.story_title + " / Gallery (" + storyData.spreads.length + " spreads)";
      sum.textContent = "Scan all spreads at once, toggle text or big thumbnails, or run bulk review actions.";
    } else {
      const spread = storyData.spreads[currentSpreadIdx];
      if (!spread) return;
      bc.textContent = storyData.story_title + " / " + spread.act + " / Spread " + spread.spread_num;
      sum.textContent = "Inspecting " + spread.title + " (" + (spread.file_status || "ready") + " on disk).";
    }
  }

  function renderCurrentSpread() {
    const spread = storyData.spreads[currentSpreadIdx];
    if (!spread) return;

    const state = getSpreadState(spread.spread_num);
    updateAnchorBar();

    // Nav
    document.getElementById("spread-indicator").textContent =
      "Spread " + spread.spread_num + " of " + spread.total_spreads + (state.flagged ? " [NEEDS A LOOK]" : " [READY]");
    document.getElementById("scene-act").textContent = spread.act;
    document.getElementById("scene-title").textContent = spread.title;
    document.getElementById("scene-slug").textContent = spread.scene_slug;

    // Art canvas
    const imgWrapper = document.getElementById("image-wrapper");
    imgWrapper.className = "image-wrapper " + (spread.layout === "triptych" ? "triptych" : "single");
    imgWrapper.innerHTML = "";
    spread.art_paths.forEach(src => {
      const img = document.createElement("img");
      img.className = "panel-art";
      img.src = src;
      img.alt = spread.title;
      imgWrapper.appendChild(img);
    });
    document.getElementById("canvas-path-badge").textContent = spread.art_paths.join(" · ");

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

    // Defect Checklist
    const defectGrid = document.getElementById("defect-grid");
    defectGrid.innerHTML = "";
    storyData.categories.forEach(cat => {
      const checked = state.categories.includes(cat.id);
      const item = document.createElement("div");
      item.className = "defect-item" + (checked ? " checked" : "");
      item.onclick = function(e) {
        if (e.target.tagName !== "INPUT") {
          toggleCategory(cat.id);
        }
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
      defectGrid.appendChild(item);
    });

    // Notes
    document.getElementById("notes-input").value = state.notes || "";

    // Prose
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

  function toggleCategory(catId) {
    const spread = storyData.spreads[currentSpreadIdx];
    const state = getSpreadState(spread.spread_num);
    const idx = state.categories.indexOf(catId);
    if (idx >= 0) {
      state.categories.splice(idx, 1);
    } else {
      state.categories.push(catId);
    }
    state.flagged = state.categories.length > 0 || state.affected_characters.length > 0;
    saveState();
    renderCurrentSpread();
  }

  function toggleCharacter(cid) {
    const spread = storyData.spreads[currentSpreadIdx];
    const state = getSpreadState(spread.spread_num);
    const idx = state.affected_characters.indexOf(cid);
    if (idx >= 0) {
      state.affected_characters.splice(idx, 1);
    } else {
      state.affected_characters.push(cid);
      if (!state.categories.includes("character_drift")) {
        state.categories.push("character_drift");
      }
    }
    state.flagged = state.categories.length > 0 || state.affected_characters.length > 0;
    saveState();
    renderCurrentSpread();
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
      renderCurrentSpread();
    }
  }

  function nextSpread() {
    if (currentSpreadIdx < storyData.spreads.length - 1) {
      currentSpreadIdx++;
      renderCurrentSpread();
    }
  }

  function setViewMode(mode) {
    viewMode = mode;
    document.getElementById("btn-split").className = "view-btn" + (mode === "split" ? " active" : "");
    document.getElementById("btn-gallery").className = "view-btn" + (mode === "gallery" ? " active" : "");

    if (mode === "split") {
      document.getElementById("split-view").style.display = "flex";
      document.getElementById("gallery-view").style.display = "none";
      renderCurrentSpread();
    } else {
      document.getElementById("split-view").style.display = "none";
      document.getElementById("gallery-view").style.display = "block";
      updateAnchorBar();
      renderGallery();
    }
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
      const thumb = document.createElement("img");
      thumb.className = "gallery-thumb";
      thumb.src = spread.art_paths[0] || "";
      thumb.alt = spread.title;
      thumbWrap.appendChild(thumb);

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
        flagged: state.flagged,
        categories: state.categories,
        affected_characters: state.affected_characters,
        notes: state.notes || ""
      };
    });

    return {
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
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      prevSpread();
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      nextSpread();
    } else if (e.key === "g" || e.key === "G") {
      setViewMode(viewMode === "split" ? "gallery" : "split");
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
  renderCurrentSpread();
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
