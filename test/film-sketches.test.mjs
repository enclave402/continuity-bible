// film-sketches.test.mjs: tests for the film word sketches (scripts/film-sketches.mjs).
// What this is: the proof that every film word in the glossary has one sketch, that each sketch is safe, plain SVG,
//   and that the lens, easing and distortion math behind the drawings is right.
// Why it exists: the sketches are drawn from numbers. A wrong sign or a broken tag would ship as a wrong picture.
// How to use it: run node --test test/film-sketches.test.mjs. npm test runs it too.
// Next step: when you add a drawing or a helper, add one case here that fails without it.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PLAN, SKETCH_IDS, sketchSvg, angleOfViewDeg, easeNone, easeIn, easeOut, easeInOut, EASINGS, easingSpeed, distortPoint, azimuthPoint, shutterSeconds, modelHeightMm, forcedHeight, rampSpeed } from "../scripts/film-sketches.mjs";

const terms = JSON.parse(fs.readFileSync(new URL("../scripts/film-terms.v1.json", import.meta.url), "utf8")).terms;
const ids = Object.keys(terms);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const svgs = Object.fromEntries(ids.map((id) => [id, sketchSvg(id, terms[id])]));

/** A tiny XML check: tags balance, one root, no stray < > or bad &, no repeated attribute. Returns a problem or null. */
function xmlProblem(xml) {
  const re = /<(\/?)([A-Za-z][\w:.-]*)((?:\s+[\w:.-]+="[^"]*")*)\s*(\/?)>/g;
  const stack = [];
  let last = 0;
  let roots = 0;
  let m;
  while ((m = re.exec(xml))) {
    const between = xml.slice(last, m.index);
    if (/[<>]/.test(between)) return `stray < or > near index ${m.index}`;
    if (/&(?!(amp|lt|gt|quot|apos|#\d+);)/.test(between)) return `bare & near index ${m.index}`;
    last = re.lastIndex;
    const [, close, name, attrs, self] = m;
    const attrNames = [...attrs.matchAll(/([\w:.-]+)="([^"]*)"/g)];
    if (new Set(attrNames.map((a) => a[1])).size !== attrNames.length) return `repeated attribute in <${name}${attrs}>`;
    for (const [, , v] of attrNames) if (/</.test(v) || /&(?!(amp|lt|gt|quot|apos|#\d+);)/.test(v)) return `bad character in an attribute of <${name}>`;
    if (close) {
      const open = stack.pop();
      if (open !== name) return `</${name}> closes <${open}>`;
    } else {
      if (!stack.length) roots += 1;
      if (!self) stack.push(name);
    }
  }
  if (xml.slice(last).trim()) return "text after the last tag";
  if (stack.length) return `<${stack.at(-1)}> is never closed`;
  return roots === 1 ? null : `${roots} root elements`;
}

test("SKETCH_IDS is exactly the term ids in film-terms.v1.json", () => {
  assert.equal(ids.length, 133);
  assert.deepEqual([...SKETCH_IDS].sort(), [...ids].sort());
  assert.equal(new Set(SKETCH_IDS).size, SKETCH_IDS.length);
});

test("an id with no drawing throws an error that names it", () => {
  assert.throws(() => sketchSvg("no-such-term", { name: "x", sketch_shows: "y" }), /no-such-term/);
});

test("every sketch is a standalone SVG with one title and one desc taken from its entry", () => {
  for (const id of ids) {
    const svg = svgs[id];
    assert.equal(typeof svg, "string", id);
    assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" width="320" height="180" role="img" aria-labelledby="t d">'), id);
    const titles = [...svg.matchAll(/<title id="t">([^<]*)<\/title>/g)];
    const descs = [...svg.matchAll(/<desc id="d">([^<]*)<\/desc>/g)];
    assert.equal((svg.match(/<title/g) || []).length, 1, `${id}: one <title>`);
    assert.equal((svg.match(/<desc/g) || []).length, 1, `${id}: one <desc>`);
    assert.equal(titles[0][1], esc(terms[id].name), `${id}: title`);
    assert.equal(descs[0][1], esc(terms[id].sketch_shows), `${id}: desc`);
    assert.match(svg, /<rect width="320" height="180" fill="#fff"\/>/, `${id}: white background`);
  }
});

test("no sketch holds a script, a link, an outside picture or a named font", () => {
  for (const id of ids) {
    const svg = svgs[id];
    assert.ok(!/<script/i.test(svg), `${id}: <script`);
    assert.ok(!/href=/i.test(svg), `${id}: href=`);
    assert.ok(!/<image/i.test(svg), `${id}: <image`);
    assert.ok(!/<foreignObject|@import|url\((?!#)/i.test(svg), `${id}: outside reference`);
    const fonts = [...svg.matchAll(/font-family="([^"]*)"/g)].map((f) => f[1]);
    assert.deepEqual([...new Set(fonts)], ["sans-serif"], `${id}: fonts`);
  }
});

test("every sketch is the same on every call", () => {
  for (const id of ids) assert.equal(sketchSvg(id, terms[id]), svgs[id], id);
});

test("every sketch is well-formed XML at a basic level", () => {
  for (const id of ids) assert.equal(xmlProblem(svgs[id]), null, id);
  assert.notEqual(xmlProblem("<svg><g></svg>"), null);
  assert.notEqual(xmlProblem("<svg><g/></svg><g/>"), null);
});

test("every url(#id) points at an id in the same sketch, and ids do not repeat", () => {
  for (const id of ids) {
    const svg = svgs[id];
    const defined = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(defined).size, defined.length, `${id}: repeated id`);
    for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(defined.includes(ref), `${id}: url(#${ref}) has no target`);
  }
});

test("every sketch stays small and every label is at least 10 px", () => {
  for (const id of ids) {
    assert.ok(Buffer.byteLength(svgs[id]) < 5120, `${id}: ${Buffer.byteLength(svgs[id])} bytes`);
    for (const [, size] of svgs[id].matchAll(/font-size="([^"]+)"/g)) assert.ok(Number(size) >= 10, `${id}: font-size ${size}`);
  }
});

test("angle of view uses the 36 mm full-frame width: 24, 50 and 85 mm", () => {
  assert.ok(Math.abs(angleOfViewDeg(24) - 73.74) < 0.05);
  assert.ok(Math.abs(angleOfViewDeg(50) - 39.6) < 0.05);
  assert.ok(Math.abs(angleOfViewDeg(85) - 23.91) < 0.05);
});

test("easing curves start at 0, end at 1, and in-out is halfway at the middle", () => {
  for (const fn of [easeNone, easeIn, easeOut, easeInOut]) {
    assert.equal(fn(0), 0);
    assert.equal(fn(1), 1);
  }
  assert.equal(easeInOut(0.5), 0.5);
  assert.ok(easeIn(0.25) < 0.25 && easeOut(0.25) > 0.25, "in starts slow, out starts fast");
  assert.deepEqual(Object.keys(EASINGS).sort(), Object.keys(terms.easing.choices).sort());
  assert.ok(easingSpeed(easeInOut, 0) < 0.01 && Math.abs(easingSpeed(easeInOut, 0.5) - 1.5) < 0.01, "the eased speed is a hill");
  assert.equal(easingSpeed(easeNone, -0.1), 0);
});

test("lens distortion: barrel (k < 0) pulls an edge point in, pincushion (k > 0) pushes it out", () => {
  const [bx] = distortPoint(1, 0, -0.12);
  const [px] = distortPoint(1, 0, 0.12);
  assert.ok(bx < 1, `barrel moved 1 to ${bx}`);
  assert.ok(px > 1, `pincushion moved 1 to ${px}`);
  assert.deepEqual(distortPoint(0, 0, -0.5), [0, 0]);
  // a corner moves more than an edge middle, so straight edges bow out (barrel) or pinch in (pincushion)
  assert.ok(distortPoint(1, 1, -0.12)[0] < bx);
  assert.ok(distortPoint(1, 1, 0.12)[0] > px);
});

test("azimuth on a top view: 0 at the bottom, 90 on the page's right (the subject's own left), 180 at the top", () => {
  const near = (a, b) => assert.ok(Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9, `${a} vs ${b}`);
  near(azimuthPoint(0, 0, 1, 0), [0, 1]);
  near(azimuthPoint(0, 0, 1, 90), [1, 0]);
  near(azimuthPoint(0, 0, 1, 180), [0, -1]);
  near(azimuthPoint(0, 0, 1, 270), [-1, 0]);
});

test("the count and letter sketches say exactly what their entries say", () => {
  const texts = (id) => [...svgs[id].matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
  const cad = texts("motion-cadence").filter((t) => /^[A-H]$/.test(t)).join("");
  assert.equal(cad, "ABCDEFGHAABBCCDD");
  assert.deepEqual(texts("timecode").slice(0, 11).filter((t) => /^\d\d$/.test(t)), ["00", "00", "05", "12"]);
  for (const w of ["hours", "minutes", "seconds", "frames"]) assert.ok(texts("timecode").includes(w), w);
  const cuts = svgs["frame-rate"].match(/<path d="(M[\d.]+ \d+V\d+)+"/)[0].match(/M/g).length;
  assert.equal(cuts + 1, 24, "24 frame cells");
  for (const label of ["1:1", "1:87"]) assert.ok(texts("scene-scale").includes(label), label);
  for (const label of ["16:9", "9:16", "2.39:1"]) assert.ok(texts("aspect-ratio").includes(label), label);
  assert.ok(texts("reading-speed").includes("6 words at 3 a second = 2 s"));
});

test("shutter, model height, forced perspective and speed ramp math (COA-72)", () => {
  const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);
  near(shutterSeconds(180, 24), 1 / 48);
  near(shutterSeconds(45, 24), 1 / 192);
  near(shutterSeconds(270, 24), 1 / 32);
  near(modelHeightMm(175, 87), 20.11, 0.01);
  near(modelHeightMm(175, 160), 10.94, 0.01);
  // similar triangles: a thing four times nearer must be four times smaller to fill the same view
  near(forcedHeight(100, 50, 200), 25);
  const ramp = PLAN["speed-ramp"][1].ramp;
  near(rampSpeed(0, ramp), 1);
  near(rampSpeed((ramp.slow + ramp.up) / 2, ramp), ramp.low);
  near(rampSpeed(1, ramp), 1);
  for (let t = ramp.down; t < ramp.slow; t += 0.01) assert.ok(rampSpeed(t + 0.01, ramp) <= rampSpeed(t, ramp) + 1e-12, "the ramp only slows on the way down");
});

test("the time, editing and scale sketches say what their entries say (COA-72)", () => {
  const texts = (id) => [...svgs[id].matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
  for (const label of ["1/192 s", "1/48 s", "1/32 s"]) assert.ok(texts("shutter-angle").includes(label), label);
  assert.ok(texts("time-lapse").includes("time scale 30"));
  const asl = PLAN["average-shot-length"][1].shots;
  assert.equal(asl.reduce((a, b) => a + b, 0), 30);
  assert.ok(texts("average-shot-length").some((t) => t.includes(`${asl.length} shots = about ${Math.round((30 / asl.length) * 10) / 10} s`)));
  for (const label of ["20 mm", "11 mm", "1:87", "1:160"]) assert.ok(texts("figure-height").includes(label), label);
  assert.equal(PLAN["min-subject-size"][1].px, terms["min-subject-size"].safe_value, "the sketch draws the safe value");
  assert.ok(texts("min-subject-size").includes(`${terms["min-subject-size"].safe_value} px`));
});
