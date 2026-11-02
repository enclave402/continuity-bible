#!/usr/bin/env node
/**
 * guard-publish-target.mjs: refuses a push to the publish target (GitHub) unless it is main sent by the publish script.
 *
 * What this is: the check git runs before a push to GitHub. It reads the remote name and the refs being pushed.
 * Why it exists: GitHub only gets finished main from the publish script. A branch pushed there by hand makes the two remotes drift apart.
 * How to use it: scripts/git-hooks/pre-push runs it with the remote name, the remote url and git's ref lines on stdin.
 * Next step: if it refuses, push your branch to origin and open a merge request there. To publish main, run bash scripts/publish-to-github.sh.
 *
 * Terms, each with its concept page in the continuity bible:
 *   gate: docs/4-explanation/concepts/GATE.md
 *   one home for each fact (the remotes file): docs/4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md
 *
 *   printf '%s\n' "<local_ref> <local_sha> <remote_ref> <remote_sha>" | node scripts/guard-publish-target.mjs <remote-name> <remote-url>
 *   Exit 0: not the publish target, or main sent with BIBLE_PUBLISH=1. Exit 1: refused, with the reason and the fix.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CONFIG = path.join(HERE, "remotes.config.json");

export function loadRemotes(file = CONFIG) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

/** True when the push goes to the publish target, by remote name or by url. */
export function isPublishTarget(cfg, remoteName, remoteUrl) {
  if (remoteName && remoteName === cfg.publish.remote) return true;
  return Boolean(remoteUrl) && new RegExp(cfg.publish.url_match).test(remoteUrl);
}

/**
 * Decide a push. refLines are git's pre-push stdin lines. Returns { ok, problems: [] }.
 * Pure: the environment is passed in, so the tests can set it.
 */
export function guard(cfg, remoteName, remoteUrl, refLines, env = process.env) {
  if (!isPublishTarget(cfg, remoteName, remoteUrl)) return { ok: true, problems: [] };
  const want = `refs/heads/${cfg.publish.branch}`;
  const problems = [];
  const lines = refLines.map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) problems.push(`nothing to push was listed, so the push cannot be checked.`);
  for (const line of lines) {
    const [localRef, localSha, remoteRef] = line.split(/\s+/);
    if (/^0+$/.test(localSha || "")) problems.push(`deleting ${remoteRef} on ${cfg.publish.host} is refused: the publish target is never edited by hand.`);
    else if (remoteRef !== want) problems.push(`${localRef} -> ${remoteRef} is a branch push to ${cfg.publish.host}. Only ${want} goes there.`);
  }
  if (env[cfg.publish_env] !== "1") problems.push(`${cfg.publish_env}=1 is not set. Only scripts/publish-to-github.sh sets it, so only that script may push to ${cfg.publish.host}.`);
  return { ok: problems.length === 0, problems };
}

function main() {
  const [remoteName = "", remoteUrl = ""] = process.argv.slice(2);
  const cfg = loadRemotes();
  const stdin = fs.readFileSync(0, "utf8");
  const result = guard(cfg, remoteName, remoteUrl, stdin.split("\n"));
  if (result.ok) return 0;
  console.error(`guard-publish-target: push to ${cfg.publish.host} (${cfg.publish.remote}) refused.`);
  for (const p of result.problems) console.error(`  ${p}`);
  console.error(`Why: ${cfg.record.remote} (${cfg.record.host}) is the record, where every branch and merge request goes. ${cfg.publish.host} only receives finished ${cfg.publish.branch}.`);
  console.error(`Fix: git push ${cfg.record.remote} <your-branch> and open a merge request. To publish main: bash scripts/publish-to-github.sh`);
  return 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
