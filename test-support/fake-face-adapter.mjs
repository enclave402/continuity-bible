#!/usr/bin/env node
/** Deterministic fake embedding adapter for synthetic gate tests. */
import fs from "node:fs";

const file = process.argv[2];
if (!file) process.exit(2);
const bytes = fs.readFileSync(file);
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
const x = Math.round(width * 0.32), y = Math.round(height * 0.28);
const eye = Math.max(8, Math.round(width * 0.14));
const cy = Math.round(height * 0.42);
console.log(JSON.stringify({ faces: [{
  box: [x, y, Math.round(width * 0.36), Math.round(height * 0.42)],
  kps: [[x, cy], [x + eye, cy], [x + eye / 2, cy + 14], [x + 8, cy + 28], [x + eye - 8, cy + 28]],
  embedding: [1, 0, 0]
}] }));
