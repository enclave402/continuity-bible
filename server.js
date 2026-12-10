/**
 * server.js: Node built-in HTTP web server for Continuity Bible static consoles and showcases.
 *
 * What this is: a zero-dependency web server that serves the Story Audit Console and static pages on port 3000.
 * Why it exists: AI Studio runs one web process on port 3000 while keeping INV-017 (Node built-ins only).
 * How to use it: run npm run dev and open http://localhost:3000 in your browser.
 * Next step: open / for the Story Audit Console, /showcase.html for Before & After, or /docs/4-explanation/CHARACTER-RECORD.html.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jsonl": "application/x-ndjson; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8"
};

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
}

function safeResolve(baseDir, urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]).replace(/^\/+/, "");
  const candidate = path.resolve(baseDir, clean);
  if (candidate !== baseDir && !candidate.startsWith(baseDir + path.sep)) return null;
  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    const idx = path.join(candidate, "index.html");
    return fs.existsSync(idx) && fs.statSync(idx).isFile() ? idx : null;
  }
  return fs.existsSync(candidate) && fs.statSync(candidate).isFile() ? candidate : null;
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  if (urlPath === "/health") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }
  if (urlPath === "/") {
    return sendFile(res, path.join(__dirname, "examples", "story-audit", "index.html"));
  }
  if (urlPath.startsWith("/story/")) {
    const storyTarget = safeResolve(path.join(__dirname, "examples", "story"), urlPath.slice("/story/".length));
    if (storyTarget) return sendFile(res, storyTarget);
  }
  const target = safeResolve(__dirname, urlPath);
  if (target) return sendFile(res, target);
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not found");
});

const onListen = () => {
  const addr = server.address();
  const hostLabel = addr && typeof addr === "object" ? addr.address : HOST || "0.0.0.0";
  console.log(`Continuity Bible server listening on http://${hostLabel}:${PORT}`);
};

if (HOST) server.listen(PORT, HOST, onListen);
else server.listen(PORT, onListen);

const shutdown = () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1000).unref();
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
