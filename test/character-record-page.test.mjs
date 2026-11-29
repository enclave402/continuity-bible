// What this is: a test that the character record explainer page and ADR-015 show the same map.
// Why it exists: the page is a view for people; ADR-015 is the one canonical copy. A view that drifts teaches the wrong thing.
// How to use it: run npm test, or node --test test/character-record-page.test.mjs.
// Next step: when you change the map, change ADR-015 first, then the page, and run this test.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const ADR = "docs/4-explanation/decisions/ADR-015-one-character-record.md";
const PAGE = "docs/4-explanation/CHARACTER-RECORD.html";
const KIND = { master: "master", derived: "derived", log: "log", gone: "copy" };

function adrRows() {
  const map = fs.readFileSync(ADR, "utf8").split("## The map")[1].split("\n## ")[0];
  return map.split("\n").filter((l) => /^\| `/.test(l)).map((l) => {
    const [, where, kind] = l.split("|").map((c) => c.trim());
    return { f: where.replace(/^`|`$/g, ""), k: kind };
  });
}
function pageRows() {
  const src = fs.readFileSync(PAGE, "utf8");
  return [...src.matchAll(/\{k:"(\w+)", f:"([^"]+)"/g)].map((m) => ({ f: m[2], k: KIND[m[1]] }));
}

test("the page lists the same homes, with the same kinds, in the same order as ADR-015", () => {
  const adr = adrRows(), page = pageRows();
  assert.ok(adr.length >= 19, `ADR-015 map has ${adr.length} rows`);
  assert.deepEqual(page, adr);
});

test("the page opens with the four header lines and names its canonical copy", () => {
  const head = fs.readFileSync(PAGE, "utf8").slice(0, 1200);
  for (const line of ["What this is:", "Why it exists:", "How to use it:", "Next step:"]) assert.ok(head.includes(line), line);
  assert.ok(head.includes(ADR));
});
