// What this is: the gaps test. It proves the four ways a dated gap fails: a rise, a fall left uncounted, an expired date, and an empty miss.
// Why it exists: a known miss that nobody counts becomes permanent; each of the four failures must be shown, not promised.
// How to use it: node --test test/gaps.test.mjs (also part of npm run verify).
// Next step: when a gap rule changes, add the case that shows the new failure first.
import test from "node:test";
import assert from "node:assert/strict";
import { checkGaps } from "../core/gaps.mjs";

const ledger = (overrides = {}) => ({
  schema: "continuity/gaps@1",
  gaps: [{ rule: "rule-a", reason: "a real miss", until: "2027-03-31", count: 2, ...overrides }],
});

test("a gap at its counted size passes", () => {
  assert.deepEqual(checkGaps(ledger(), { "rule-a": 2 }, { today: "2026-12-11" }), []);
});

test("a miss that rises above the count fails", () => {
  const problems = checkGaps(ledger(), { "rule-a": 3 }, { today: "2026-12-11" });
  assert.match(problems.join(" "), /up from 2/);
});

test("a miss that falls without the count falling fails", () => {
  const problems = checkGaps(ledger(), { "rule-a": 1 }, { today: "2026-12-11" });
  assert.match(problems.join(" "), /down from 2/);
});

test("a gap whose date passed fails", () => {
  const problems = checkGaps(ledger({ until: "2026-12-10" }), { "rule-a": 2 }, { today: "2026-12-11" });
  assert.match(problems.join(" "), /was open until 2026-12-10/);
});

test("a gap with no misses left must be deleted", () => {
  const problems = checkGaps(ledger({ count: 0 }), { "rule-a": 0 }, { today: "2026-12-11" });
  assert.match(problems.join(" "), /no misses are left/);
});

test("a gap with no reason or a bad date fails", () => {
  const problems = checkGaps(ledger({ reason: "  ", until: "soon" }), { "rule-a": 2 }, { today: "2026-12-11" });
  assert.match(problems.join(" "), /reason is empty/);
  assert.match(problems.join(" "), /until "soon" is not a date/);
});
