/**
 * gaps.mjs: the one dated-gap ledger. A known miss may stand only until a date, and only at a counted size.
 *
 * What this is: the rule behind gaps/continuity-gaps.json. One engine, two bindings (framework rules and art rules).
 * Why it exists: a known miss that nobody counts becomes permanent, and a count that falls silently looks like progress.
 * How to use it: const gaps = loadGaps(root); const problems = checkGaps(gaps, actualCounts, { today }).
 * Next step: lower the count when the real miss count falls, and delete the entry when it reaches zero.
 */
import fs from "node:fs";
import path from "node:path";

export const GAPS_REL = path.join("gaps", "continuity-gaps.json");
const SCHEMA = "continuity/gaps@1";

/** Read the ledger. A missing file means no gaps are allowed, which is a valid state. */
export function loadGaps(root) {
  const file = path.join(root, GAPS_REL);
  if (!fs.existsSync(file)) return { schema: SCHEMA, gaps: [] };
  const ledger = JSON.parse(fs.readFileSync(file, "utf8"));
  if (ledger.schema !== SCHEMA) {
    const error = new Error(`${GAPS_REL}: schema is ${ledger.schema || "missing"}, expected ${SCHEMA}. Fix: correct the header.`);
    error.exitCode = 1;
    throw error;
  }
  return ledger;
}

/**
 * The one gap verdict. Both the story rule checker and the framework gap gate call this, so there is one rule and one wording.
 * Returns {fail} for a broken gap, or {line} for a gap that still stands.
 */
export function gapVerdict({ gap, found, today, label }) {
  if (gap.until < today) return { fail: `[EXPIRED] ${label}: the gap was open until ${gap.until}, and today is ${today}. Fix: fill the misses until the count is 0, then delete the gap.` };
  if (found > gap.count) return { fail: `[ROSE] ${label}: ${found} misses, up from ${gap.count}. A gap can only shrink. Fix: fill the ${found - gap.count} new misses the engine listed.` };
  if (found === 0) return { fail: `[CLOSED] ${label}: no misses are left. Fix: delete this gap.` };
  if (found < gap.count) return { fail: `[SHRANK] ${label}: ${found} misses, down from ${gap.count}. Fix: set its count to ${found}, so it cannot grow back.` };
  return { line: `[GAP] ${label}: ${found} misses, open until ${gap.until}. Why: ${gap.reason}` };
}

/** The same verdict for a flat ledger (no story id), with the same four failures. */
export function checkGaps(ledger, actual, { today = new Date().toISOString().slice(0, 10) } = {}) {
  const problems = [];
  const seen = new Set();
  for (const gap of ledger.gaps || []) {
    const name = gap.rule;
    if (!name || seen.has(name)) {
      problems.push(`gap for "${name || ""}" is missing a rule name or is listed twice. Fix: one entry per rule.`);
      continue;
    }
    seen.add(name);
    const count = Number(gap.count);
    const now = Number(actual[name] || 0);
    if (!Number.isInteger(count) || count < 0) problems.push(`gap ${name}: count must be a whole number, not ${gap.count}. Fix: count the real misses.`);
    if (!gap.reason || !String(gap.reason).trim()) problems.push(`gap ${name}: reason is empty. Fix: say why the miss is allowed to stand.`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(gap.until || ""))) problems.push(`gap ${name}: until "${gap.until}" is not a date (YYYY-MM-DD). Fix: date it.`);
    else {
      const verdict = gapVerdict({ gap: { ...gap, count }, found: now, today, label: name });
      if (verdict.fail) problems.push(verdict.fail);
    }
  }
  return problems;
}

/** The miss counts a gate provides, keyed by the same rule names the ledger uses. */
export function countsOf(rows) {
  const out = {};
  for (const row of rows || []) out[row.rule] = (out[row.rule] || 0) + (Number(row.count) || 0);
  return out;
}
