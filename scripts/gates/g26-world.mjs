#!/usr/bin/env node
/**
 * g26-world.mjs: the g26 world gate. It fails when a world entry skips a version or overwrites one.
 *
 * What this is: a warn gate over registry/world/<entry>/v<N>.json, which is append-only.
 * Why it exists: a world fact that is overwritten loses the version that explained an older scene.
 * How to use it: run node scripts/gates/g26-world.mjs, or add --test to prove the gate itself.
 * Next step: add the missing version as a new file, then run it again.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, readJson, schemaProblems, evidenceProblems, listJsonFiles, report, selfTest, spineRoot, isSpine, recordFor } from "./record-gate-lib.mjs";
import { RECORD_PATHS } from "../../core/spine.mjs";

export function run(spine) {
  const root = spineRoot(spine);
  const problems = [];
  const dir = path.join(root, RECORD_PATHS.world);
  const files = isSpine(spine)
    ? recordFor(spine, "world", root).rows.filter((row) => /^v[0-9]+\.json$/.test(path.basename(row.rel)))
    : listJsonFiles(dir).filter((file) => /^v[0-9]+\.json$/.test(path.basename(file))).map((file) => ({ rel: path.relative(root, file).split(path.sep).join("/"), file }));
  const byEntry = new Map();
  for (const { rel, file, record: held } of files) {
    const record = held || readJson(file, rel);
    for (const problem of schemaProblems(record, "world-entry")) problems.push(`${rel}: ${problem}`);
    const folder = path.basename(path.dirname(rel));
    const fileVersion = Number(path.basename(rel, ".json").slice(1));
    if (record.entry !== folder) problems.push(`${rel}: entry "${record.entry}" does not match its folder "${folder}". Fix: move the file or correct the entry.`);
    if (record.version !== fileVersion) problems.push(`${rel}: version ${record.version} does not match the file name v${fileVersion}. Fix: name the file after its version.`);
    problems.push(...evidenceProblems(root, record.evidence, rel));
    if (!byEntry.has(record.entry)) byEntry.set(record.entry, []);
    byEntry.get(record.entry).push({ rel, record });
  }

  for (const [entry, versions] of byEntry.entries()) {
    versions.sort((a, b) => a.record.version - b.record.version);
    let want = 1;
    for (const { rel, record } of versions) {
      if (record.version !== want) problems.push(`${rel}: version ${want} is missing. Fix: add it as a new file; never renumber the old ones.`);
      const expected = want === 1 ? null : want - 1;
      if (record.supersedes !== expected) problems.push(`${rel}: supersedes is ${record.supersedes}, expected ${expected}. Fix: point it at the version it replaces.`);
      want = record.version + 1;
    }
    for (const [index, item] of versions.entries()) {
      const next = versions[index + 1]?.record.version;
      if (next !== undefined && item.record.superseded_by !== next) problems.push(`${item.rel}: superseded_by is ${item.record.superseded_by}, expected ${next}. Fix: record the newer version.`);
    }
  }
  return { problems, checked: files.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const options = parseArgs();
    if (options.test) selfTest("g26-world", run, /version 1 is missing/);
    report("g26-world", run(options.root), options.json);
  } catch (error) {
    console.error(`g26-world: ${error.message}`);
    process.exit(error.exitCode || 1);
  }
}
