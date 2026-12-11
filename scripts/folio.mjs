#!/usr/bin/env node
/**
 * What this is: the read-only folio. It renders what the spine holds as one plain page, with no script and no write back.
 * Why it exists: a person needs one page to see canon, what is derived, what is only proposed, and the evidence.
 * How to use it: node scripts/folio.mjs [--root .] [--out folio/index.html]. It refuses while the spine has problems.
 * Next step: open folio/index.html. Deleting the folder changes no gate outcome.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { open, problems } from "../core/spine.mjs";
import { composeAll } from "../core/compose.mjs";
import { hashOf, fileHash } from "../core/hash.mjs";
import { history } from "../core/journal.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_OUT = path.join("folio", "index.html");

function parseArgs(argv) {
  const out = { root: process.cwd(), out: null };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--root") out.root = path.resolve(argv[++i] || ".");
    else if (argv[i] === "--out") out.out = path.resolve(argv[++i] || "");
    else throw new Error(`unknown argument ${argv[i]}. Fix: use --root <dir> or --out <file>.`);
  }
  return out;
}

const escape = (value) => String(value).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const stamp = () => new Date().toISOString();

/** One block, labelled with its state, and an envelope that names its source and hash. */
function block({ state, title, body, sourcePath, sha256 }) {
  return `<section class="block ${state === "CANON" ? "canon" : "not-canon"}">
  <header><span class="state">${escape(state)}</span><h2>${escape(title)}</h2></header>
  ${body}
  <footer class="envelope">source: <code>${escape(sourcePath)}</code> . sha256: <code>${escape(String(sha256).slice(0, 19))}</code> . built: <code>${escape(stamp())}</code></footer>
</section>`;
}

function proposalsAt(root) {
  const dir = path.join(root, "proposals");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isFile() && entry.name.endsWith(".json")).map((entry) => path.join(dir, entry.name));
}

function render(root) {
  const spine = open(root);
  const list = problems(spine);
  if (list.length) {
    const error = new Error(`folio refused: the spine has ${list.length} problem(s): ${list.slice(0, 3).join("; ")}. Fix them, then run again.`);
    error.exitCode = 1;
    throw error;
  }
  const bundles = composeAll({ spine });
  const entries = spine.canon.entries;
  const counts = spine.index.counts;

  const canonBody = `<ol class="rows">${entries.map((entry) => `<li><b>${escape(entry.id)}</b> ${escape(entry.statement)}</li>`).join("")}</ol>`;
  const derivedBody = `<dl class="grid">
    <div><dt>characters</dt><dd>${counts.characters}</dd></div>
    <div><dt>people</dt><dd>${counts.persons}</dd></div>
    <div><dt>props</dt><dd>${counts.props}</dd></div>
    <div><dt>plates</dt><dd>${counts.plates}</dd></div>
    <div><dt>bundles</dt><dd>${bundles.length}</dd></div>
    <div><dt>index hash</dt><dd><code>${escape(spine.index.inputHash.slice(0, 19))}</code></dd></div>
  </dl>`;
  const proposalFiles = proposalsAt(root);
  const proposalBody = proposalFiles.length
    ? `<ul class="rows">${proposalFiles.map((file) => `<li><code>${escape(path.relative(root, file))}</code> ${escape(JSON.parse(fs.readFileSync(file, "utf8")).status || "unknown")}</li>`).join("")}</ul>`
    : `<p>No proposal is waiting. A change to canon lands as a proposal first.</p>`;
  const events = history(root).slice(-8).reverse();
  const evidenceBody = `<ul class="rows">${events.map((row) => `<li><code>${escape(row.op || "-")}</code> ${escape(row.at || "")} <code>${escape(String(row.hash || "").slice(0, 19))}</code></li>`).join("")}</ul>`;

  const sections = [
    block({ state: "CANON", title: "Canon", body: canonBody, sourcePath: "canon/CANON.md", sha256: spine.canon.canonHash }),
    block({ state: "DERIVED — NOT CANON", title: "Derived index and bundles", body: derivedBody, sourcePath: "registry/.index/records.json", sha256: spine.index.inputHash }),
    block({ state: "PROPOSED — NOT CANON", title: "Proposals", body: proposalBody, sourcePath: "proposals/", sha256: hashOf(proposalFiles.map((file) => fileHash(file, fs))) }),
    block({ state: "EVIDENCE", title: "Latest history", body: evidenceBody, sourcePath: "logs/story-mutations.jsonl", sha256: hashOf(events) }),
  ].join("\n");

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Continuity folio</title>
<style>
  :root { color-scheme: light; }
  body { margin: 0; background: #f6f1e8; color: #231f1a; font: 17px/1.65 Georgia, "Iowan Old Style", serif; }
  main { max-width: 46rem; margin: 0 auto; padding: 2.5rem 1.25rem 4rem; }
  h1 { font-size: 1.6rem; letter-spacing: .02em; margin: 0 0 .25rem; }
  .lead { color: #5c5348; margin-top: 0; }
  .block { margin: 1.5rem 0; padding: 1rem 1.25rem; background: #fffdf8; border: 1px solid #d9cfbe; border-radius: 10px; }
  .block.canon { border-color: #8a6f3d; box-shadow: inset 4px 0 0 #8a6f3d; }
  .block.not-canon { background: #fbf7ef; }
  header { display: flex; align-items: baseline; gap: .75rem; flex-wrap: wrap; }
  .state { font: 600 .72rem/1 ui-sans-serif, system-ui, sans-serif; letter-spacing: .08em; text-transform: uppercase; color: #6b4f22; }
  h2 { font-size: 1.05rem; margin: .1rem 0 .6rem; }
  .rows { margin: .3rem 0; padding-left: 1.2rem; }
  .rows li { margin: .35rem 0; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: .6rem 1rem; margin: .4rem 0; }
  .grid dt { font: 600 .75rem ui-sans-serif, system-ui, sans-serif; text-transform: uppercase; color: #6a6053; }
  .grid dd { margin: 0; }
  code { font: .86em ui-monospace, "SF Mono", Menlo, monospace; }
  .envelope { margin-top: .8rem; padding-top: .5rem; border-top: 1px dashed #d9cfbe; color: #6a6053; font-size: .78rem; overflow-wrap: anywhere; }
  .receipt { margin-top: 2rem; padding: 1rem 1.25rem; border: 1px solid #d9cfbe; border-radius: 10px; }
</style></head>
<body><main>
<h1>Continuity folio</h1>
<p class="lead">A read-only view of one story state. It writes nothing back into canon.</p>
${sections}
<section class="receipt" aria-label="receipt">
  <h2>Receipt</h2>
  <p>This page is built from the spine at hash <code>${escape(spine.index.inputHash.slice(0, 19))}</code>. Deleting this folder changes no gate outcome.</p>
</section>
</main></body></html>
`;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const html = render(options.root);
  const out = options.out || path.join(options.root, DEFAULT_OUT);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  console.log(`folio: wrote ${path.relative(options.root, out)} (${Buffer.byteLength(html)} bytes, no script)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`folio: ${error.message}`);
    process.exit(error.exitCode || 1);
  }
}
