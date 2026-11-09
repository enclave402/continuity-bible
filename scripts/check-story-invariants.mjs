#!/usr/bin/env node
/**
 * check-story-invariants.mjs: checks negative story invariants and semantic contracts.
 *
 * What this is: a gate that checks story files for banned lore and scene contracts.
 * Why it exists: writers bring back cut plot points and skip scene fields.
 * How to use it: set rules in character-registry.json and run node scripts/check-story-invariants.mjs.
 * Next step: add rules for any plot slips or contract gaps.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRegistry, registryPath, validate } from './lib.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const SEMANTIC_CONTRACT_SCHEMA_PATH = path.resolve(__dirname, '../schemas/narrative-semantic-contract.v1.schema.json');

export function validateSemanticContract(substrate, schemaPath = SEMANTIC_CONTRACT_SCHEMA_PATH) {
  if (!fs.existsSync(schemaPath)) {
    throw new Error(`semantic contract schema missing at ${schemaPath}`);
  }
  const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
  return validate(schema, substrate);
}

export function checkStoryInvariants({ registry, root, files } = {}) {
  const rootDir = root || registry?._root || process.cwd();
  const invariants = registry?.invariants || [];

  // Compile invariant regexes
  const compiled = invariants.map((inv) => {
    let regex;
    try {
      regex = new RegExp(inv.pattern, 'i');
    } catch {
      regex = new RegExp(inv.pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    }
    return {
      ...inv,
      regex
    };
  });

  // Determine files to scan if not explicitly provided
  let targetFiles = files;
  if (!targetFiles || !targetFiles.length) {
    const gathered = new Set();

    // Add files from surfaces
    if (registry?.surfaces) {
      for (const s of registry.surfaces) {
        if (s.file) {
          const resolved = path.isAbsolute(s.file) ? s.file : path.join(rootDir, s.file);
          if (fs.existsSync(resolved)) gathered.add(resolved);
        }
      }
    }

    // Add token sources
    if (registry?.token_sources) {
      for (const ts of registry.token_sources) {
        const pattern = ts.file;
        if (pattern && !pattern.includes('*')) {
          const resolved = path.isAbsolute(pattern) ? pattern : path.join(rootDir, pattern);
          if (fs.existsSync(resolved)) gathered.add(resolved);
        }
      }
    }

    // Also scan examples directory if it exists
    const examplesDir = path.join(rootDir, 'examples');
    if (fs.existsSync(examplesDir)) {
      function walk(dir) {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            if (entry.name !== 'node_modules' && !entry.name.startsWith('.')) walk(full);
          } else if (/\.(json|md|txt|html)$/.test(entry.name)) {
            gathered.add(full);
          }
        }
      }
      walk(examplesDir);
    }

    targetFiles = Array.from(gathered);
  }

  const hits = [];
  let scannedCount = 0;

  for (const filePath of targetFiles) {
    if (!fs.existsSync(filePath)) continue;
    let content = '';
    try {
      content = fs.readFileSync(filePath, 'utf8');
    } catch {
      continue;
    }
    scannedCount++;
    const lines = content.split('\n');
    const rel = path.relative(rootDir, filePath);

    // Validate any structured semantic contracts inside JSON files
    if (filePath.endsWith('.json')) {
      try {
        const parsed = JSON.parse(content);
        const candidates = [];
        if (parsed.semantic_substrate) candidates.push({ key: 'semantic_substrate', data: parsed.semantic_substrate });
        if (parsed.semantic_contract) candidates.push({ key: 'semantic_contract', data: parsed.semantic_contract });
        if (parsed.scenes && typeof parsed.scenes === 'object' && !Array.isArray(parsed.scenes)) {
          for (const [scKey, scVal] of Object.entries(parsed.scenes)) {
            if (scVal?.semantic_substrate) candidates.push({ key: `scenes.${scKey}.semantic_substrate`, data: scVal.semantic_substrate });
            if (scVal?.semantic_contract) candidates.push({ key: `scenes.${scKey}.semantic_contract`, data: scVal.semantic_contract });
          }
        }
        for (const c of candidates) {
          const problems = validateSemanticContract(c.data);
          for (const prob of problems) {
            hits.push({
              file: rel,
              line: 1,
              name: `Semantic Contract Violation (${c.key})`,
              why: prob,
              text: c.key
            });
          }
        }
      } catch {
        // Not a JSON object or parse error, regex scan will still handle lines
      }
    }

    lines.forEach((line, index) => {
      for (const inv of compiled) {
        if (inv.regex.test(line)) {
          hits.push({
            file: rel,
            line: index + 1,
            name: inv.name || inv.pattern,
            why: inv.why,
            text: line.trim()
          });
        }
      }
    });
  }

  return {
    pass: hits.length === 0,
    hits,
    filesScanned: scannedCount,
    invariantsCount: invariants.length
  };
}

// CLI execution
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  if (args.includes('--help')) {
    console.log(`Story Invariants Checker (Guardrail against recurring plot mistakes)

WHY:
  Prevents AI or authors from reintroducing plot points you previously decided against.

HOW:
  node scripts/check-story-invariants.mjs [--registry path/to/character-registry.json]

CONFIGURATION (in character-registry.json):
  "invariants": [
    {
      "pattern": "phrase to ban",
      "name": "Short title",
      "why": "Plain explanation of why this cannot happen in your story"
    }
  ]
`);
    process.exit(0);
  }

  let reg;
  try {
    reg = loadRegistry(registryPath());
  } catch (err) {
    console.error(`check-story-invariants: failed to load registry: ${err.message}`);
    process.exit(1);
  }

  const result = checkStoryInvariants({ registry: reg });
  if (!result.pass) {
    console.error(`\n❌ Story Invariant Violated! Found banished assertion:\n`);
    for (const h of result.hits) {
      console.error(`  File: ${h.file} (line ${h.line})`);
      console.error(`  Matched: "${h.text}"`);
      console.error(`  Rule: ${h.name}`);
      console.error(`  Why: ${h.why}\n`);
    }
    console.error(`FIX: Edit the file to remove or fix the sentence, or update your rule in character-registry.json if the story intentionally changed.\n`);
    process.exit(1);
  }

  if (result.invariantsCount === 0) {
    console.log(`check-story-invariants: ${result.message}`);
  } else {
    console.log(`check-story-invariants: OK (${result.filesScanned} files scanned, ${result.invariantsCount} invariants held)`);
  }
}
