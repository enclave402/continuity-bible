/**
 * film-sketches.mjs: draws one small line picture for each film word in the glossary.
 *
 * What this is: the sketch maker for film words. It turns one entry of film-terms.v1.json into a small drawing.
 * Why it exists: a picture shows a lens or a camera angle faster than words. Each one is drawn from real math, so the angles are right.
 * How to use it: import sketchSvg and call it with a word id and its entry. It gives back the SVG text.
 * Next step: when you add a word to film-terms.v1.json, add a line for it to PLAN below, then run the tests.
 *
 * Rules for every sketch: plain lines and boxes, gray ink, and one orange accent for the main thing.
 * No outside pictures, no links, no scripts. The same input always gives the same bytes.
 * Signs: up is plus and down is minus. Azimuth 0 is in front of the subject, at the bottom of a top view.
 * Azimuth 90 is the subject's own left, the right of the page. A focus band is 0 at the bottom and 1 at the top.
 */

// ---------- style ----------
const INK = "#333";
const FILL = "#ddd";
const PALE = "#eee";
const ACC = "#d9480f";
const GREEN = "#2f9e44"; // approval-status only: its sketch_shows asks for a green check
const W = 320;
const H = 180;

// ---------- geometry helpers (exported for the tests) ----------

/** Full-frame sensor width in mm; a 35 mm-equivalent lens number is measured against it. */
export const FULL_FRAME_WIDTH_MM = 36;

/** Horizontal angle of view in degrees for a 35 mm-equivalent focal length: 2 atan(36 / 2f). */
export function angleOfViewDeg(mm, sensorWidth = FULL_FRAME_WIDTH_MM) {
  return (2 * Math.atan(sensorWidth / (2 * mm)) * 180) / Math.PI;
}

/** Easing curves: position (0 to 1) against time (0 to 1). */
export const easeNone = (t) => t;
export const easeIn = (t) => t * t;
export const easeOut = (t) => 1 - (1 - t) * (1 - t);
export const easeInOut = (t) => t * t * (3 - 2 * t); // smoothstep
export const EASINGS = { none: easeNone, in: easeIn, out: easeOut, "in-out": easeInOut };

/** Speed of an easing at time t (its slope), zero before the move starts and after it ends. */
export function easingSpeed(fn, t, h = 1e-4) {
  if (t < 0 || t > 1) return 0;
  const a = Math.max(0, t - h);
  const b = Math.min(1, t + h);
  return (fn(b) - fn(a)) / (b - a);
}

/** Radial lens distortion r' = r (1 + k r^2) on a point (x, y) measured from the center. k < 0 is barrel, k > 0 is pincushion. */
export function distortPoint(x, y, k) {
  const f = 1 + k * (x * x + y * y);
  return [x * f, y * f];
}

/** A point on a circle, with the angle in degrees counted counterclockwise from the right (y grows down on the page). */
export function polar(cx, cy, r, deg) {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
}

/** Azimuth on a top view whose subject faces the bottom: 0 bottom (front), 90 right (the subject's own left), 180 top. */
export function azimuthPoint(cx, cy, r, deg) {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.sin(a), cy + r * Math.cos(a)];
}

/** How long one frame catches light, in seconds: (shutter angle / 360) / frames per second. 180 at 24 fps is 1/48 s. */
export function shutterSeconds(angleDeg, fps) {
  return angleDeg / 360 / fps;
}

/** How tall a thing is at a model scale 1:n, in mm, from its real height in cm. 175 cm at 1:87 is about 20 mm. */
export function modelHeightMm(realCm, n) {
  return (realCm * 10) / n;
}

/** Forced perspective: how tall a near thing must be to fill the same view as a far one (similar triangles). */
export function forcedHeight(farHeight, nearDistance, farDistance) {
  return (farHeight * nearDistance) / farDistance;
}

/** A speed ramp: 1 (real time), eased down to low, held, eased back to 1. t and the four times run from 0 to 1. */
export function rampSpeed(t, { low, down, slow, up, back }) {
  if (t <= down) return 1;
  if (t <= slow) return 1 + (low - 1) * easeInOut((t - down) / (slow - down));
  if (t <= up) return low;
  if (t <= back) return low + (1 - low) * easeInOut((t - up) / (back - up));
  return 1;
}

// ---------- tiny SVG writer ----------
let DEFS = [];
let NEXT = 0;
let PREFIX = "s";
// ids start with the sketch id, so two sketches on one page never share an id
const uid = (p) => `${PREFIX}-${p}${++NEXT}`;

const num = (v) => {
  const r = Math.round(v * 10) / 10;
  return r === 0 ? "0" : String(r);
};
const num4 = (v) => String(Math.round(v * 10000) / 10000);
export const escapeXml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const ALIAS = { sw: "stroke-width", dash: "stroke-dasharray", op: "opacity", fop: "fill-opacity", anchor: "text-anchor", size: "font-size", weight: "font-weight", tf: "transform", clip: "clip-path", filt: "filter" };
function at(o) {
  let s = "";
  for (const [k, v] of Object.entries(o || {})) if (v !== undefined && v !== null && v !== false) s += ` ${ALIAS[k] || k}="${typeof v === "number" ? num(v) : v}"`;
  return s;
}
const line = (x1, y1, x2, y2, o) => `<line x1="${num(x1)}" y1="${num(y1)}" x2="${num(x2)}" y2="${num(y2)}"${at(o)}/>`;
const rect = (x, y, w, h, o) => `<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}"${at(o)}/>`;
const circ = (cx, cy, r, o) => `<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(r)}"${at(o)}/>`;
const ell = (cx, cy, rx, ry, o) => `<ellipse cx="${num(cx)}" cy="${num(cy)}" rx="${num(rx)}" ry="${num(ry)}"${at(o)}/>`;
const path = (d, o) => `<path d="${d}"${at(o)}/>`;
const pts = (list) => list.map(([x, y]) => `${num(x)},${num(y)}`).join(" ");
const poly = (list, o) => `<polygon points="${pts(list)}"${at(o)}/>`;
const pline = (list, o) => `<polyline points="${pts(list)}"${at(o)}/>`;
const g = (inner, o) => `<g${at(o)}>${inner}</g>`;
function text(x, y, s, o = {}) {
  const size = o.size ?? 11;
  if (size < 10) throw new Error(`film-sketches: font-size ${size} is below 10 for "${s}"`);
  return `<text x="${num(x)}" y="${num(y)}"${at({ fill: INK, stroke: "none", anchor: "middle", ...o, size })}>${escapeXml(s)}</text>`;
}

function blur(sd) {
  const id = `${PREFIX}-b${String(sd).replace(".", "-")}`;
  if (!DEFS.some((d) => d.includes(`id="${id}"`))) DEFS.push(`<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${sd}"/></filter>`);
  return `url(#${id})`;
}
function clipTo(x, y, w, h) {
  const id = uid("k");
  DEFS.push(`<clipPath id="${id}">${rect(x, y, w, h)}</clipPath>`);
  return `url(#${id})`;
}
/** A horizontal gradient in page units; stops are [offset, color, opacity]. */
function hGrad(x1, x2, stops) {
  const id = uid("g");
  DEFS.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${num(x1)}" y1="0" x2="${num(x2)}" y2="0">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`);
  return `url(#${id})`;
}
/** A frame: its contents clipped to the box, then the border. */
function framed(x, y, w, h, inner, o = {}) {
  return (o.bg ? rect(x, y, w, h, { fill: o.bg, stroke: "none" }) : "") + g(inner, { clip: clipTo(x, y, w, h) }) + rect(x, y, w, h, { stroke: o.stroke || INK, sw: o.sw || 1.5, dash: o.dash });
}

// ---------- marks ----------
function arrowHead(x, y, ang, color = INK, size = 7) {
  const a1 = ang + Math.PI - 0.42;
  const a2 = ang + Math.PI + 0.42;
  return poly([[x, y], [x + size * Math.cos(a1), y + size * Math.sin(a1)], [x + size * Math.cos(a2), y + size * Math.sin(a2)]], { fill: color, stroke: color, sw: 1 });
}
function arrow(x1, y1, x2, y2, o = {}) {
  const c = o.color || INK;
  const hs = o.head || 7;
  const a = Math.atan2(y2 - y1, x2 - x1);
  const back = hs * 0.7;
  const sx = o.both ? x1 + Math.cos(a) * back : x1;
  const sy = o.both ? y1 + Math.sin(a) * back : y1;
  let s = line(sx, sy, x2 - Math.cos(a) * back, y2 - Math.sin(a) * back, { stroke: c, sw: o.sw || 1.5, dash: o.dash });
  s += arrowHead(x2, y2, a, c, hs);
  if (o.both) s += arrowHead(x1, y1, a + Math.PI, c, hs);
  return s;
}
function arcPath(cx, cy, r, a0, a1) {
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  return `M${num(x0)} ${num(y0)} A${num(r)} ${num(r)} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 0 : 1} ${num(x1)} ${num(y1)}`;
}
function arcArrow(cx, cy, r, a0, a1, o = {}) {
  const c = o.color || INK;
  let s = path(arcPath(cx, cy, r, a0, a1), { stroke: c, sw: o.sw || 1.5, dash: o.dash });
  const tip = (a, up) => {
    const [x, y] = polar(cx, cy, r, a);
    const t = (a * Math.PI) / 180;
    return arrowHead(x, y, up ? Math.atan2(-Math.cos(t), -Math.sin(t)) : Math.atan2(Math.cos(t), Math.sin(t)), c, o.head || 7);
  };
  s += tip(a1, a1 > a0);
  if (o.both) s += tip(a0, a0 > a1);
  return s;
}
/** A bracket along a line from (x1,y1) to (x2,y2), ticks pointing to side +1 or -1, with a label. */
function bracket(x1, y1, x2, y2, label, o = {}) {
  const c = o.color || ACC;
  const vertical = Math.abs(x2 - x1) < Math.abs(y2 - y1);
  const t = (o.side || -1) * 5;
  let s = vertical
    ? path(`M${num(x1 - t)} ${num(y1)} H${num(x1)} V${num(y2)} H${num(x2 - t)}`, { stroke: c, sw: 1.5 })
    : path(`M${num(x1)} ${num(y1 - t)} V${num(y1)} H${num(x2)} V${num(y2 - t)}`, { stroke: c, sw: 1.5 });
  if (label) {
    if (vertical) s += text(x1 + (o.side || -1) * -6, (y1 + y2) / 2 + 4, label, { fill: c, anchor: (o.side || -1) < 0 ? "start" : "end", size: o.size });
    else s += text((x1 + x2) / 2, y1 + (o.side || -1) * 7 + ((o.side || -1) > 0 ? 9 : 0), label, { fill: c, size: o.size });
  }
  return s;
}
const check = (x, y, s = 1, color = ACC) => path(`M${num(x - 7 * s)} ${num(y)} L${num(x - 2 * s)} ${num(y + 5 * s)} L${num(x + 8 * s)} ${num(y - 6 * s)}`, { stroke: color, sw: 3 });
const cross = (x, y, s = 1, color = ACC) => path(`M${num(x - 6 * s)} ${num(y - 6 * s)} L${num(x + 6 * s)} ${num(y + 6 * s)} M${num(x + 6 * s)} ${num(y - 6 * s)} L${num(x - 6 * s)} ${num(y + 6 * s)}`, { stroke: color, sw: 3 });

// ---------- things in the pictures ----------

/** A camera seen from the side or above, body centered at (x, y), lens pointing at dir degrees (0 right, 90 up). */
function camera(x, y, dir = 0, o = {}) {
  const s = o.s || 1;
  const inner = rect(-13, -8, 19, 16, { rx: 2.5, fill: o.fill || FILL }) + poly([[6, -4], [14, -7], [14, 7], [6, 4]], { fill: o.lens || PALE }) + rect(-9, -11, 7, 3, { fill: o.fill || FILL });
  return g(inner, { tf: `translate(${num(x)} ${num(y)}) rotate(${num(-dir)})${s !== 1 ? ` scale(${s})` : ""}`, stroke: o.color || INK, sw: s !== 1 ? num(1.5 / s) : undefined, dash: o.dash, op: o.op });
}
const lensAt = (x, y, dir, s = 1) => polar(x, y, 14 * s, dir);
const tripod = (x, y, gy) => line(x, y + 8, x - 14, gy) + line(x, y + 8, x + 14, gy) + line(x, y + 8, x, gy);

/**
 * A blocky person. (cx, top) is the top of the head; u is one head height in px (a person is 8 heads tall).
 * Drawn in hundredths of a head. Body lines: eyes 0.56, chin 1.0, shoulders 1.2 to 1.55, chest 2, waist 3, crotch 4.3,
 * mid thigh 5, knee 6, feet 8. view: front, three (three-quarter), side (profile facing right), back. flip mirrors it.
 */
export const BODY = { eyes: 0.56, chin: 1.0, shoulders: 1.4, armpits: 1.75, chest: 2.0, waist: 3.0, midThigh: 5.0, knees: 6.0, feet: 8.0 };
function person(cx, top, u, o = {}) {
  const k = u / 100;
  const sw = (o.sw || 1.4) / k;
  const skin = o.skin || PALE;
  const cloth = o.cloth || PALE;
  const pants = o.pants || FILL;
  const ink = o.ink || INK;
  const view = o.view || "front";
  const P = (d, f) => `<path d="${d}" fill="${f}"/>`;
  const arms = (d) => `<path d="${d}" stroke-width="30"/><path d="${d}" stroke="${cloth}" stroke-width="${num(Math.max(4, 30 - 2 * sw))}"/>`;
  let s = "";
  if (view === "side") {
    if (!o.upper) s += P("M-30 300H32L30 772H-24Z", pants) + P("M-26 800V768H32Q58 772 60 800Z", ink);
    s += P("M-32 302-36 158Q-34 120-6 120H14Q36 124 36 162L32 302Z", cloth);
    if (o.belt) s += P("M-33 286H35V304H-33Z", ink);
    s += P("M-10 88H14V124H-10Z", skin) + arms("M-2 152-8 240 30 270") + `<circle cx="34" cy="272" r="14" fill="${skin}"/>`;
    s += P("M32 44 52 68 34 72Z", skin) + `<ellipse cx="0" cy="52" rx="38" ry="50" fill="${skin}"/>`;
    s += P("M-38 56A38 50 0 0 1 34 30Q4 26-6 52Q-14 70-38 64Z", ink) + `<ellipse cx="-4" cy="62" rx="7" ry="11" fill="${skin}"/>`;
    if (!o.noFace) {
      s += `<circle cx="22" cy="54" r="${o.mouth === "o" ? 6 : 4.5}" fill="${ink}"/>`;
      s += o.mouth === "o" ? `<ellipse cx="29" cy="85" rx="5" ry="7" fill="${ink}"/><path d="M14 34 30 30"/>` : `<path d="M24 85 35 83M15 42H31"/>`;
    }
  } else {
    // a three-quarter body is drawn a little narrower, as a turned body looks
    let b = o.upper ? "" : P("M-66 300H66L70 395 62 772H12L0 430-12 772H-62L-70 395Z", pants) + P("M-76 800V782Q-76 768-60 768H-12V800ZM76 800V782Q76 768 60 768H12V800Z", ink);
    b += P("M-62 302-80 158Q-80 122-48 120H48Q80 122 80 158L62 302Z", cloth);
    if (o.belt) b += P("M-64 286H64L63 304H-63Z", ink) + `<rect x="-9" y="283" width="18" height="24" fill="${skin}"/>`;
    if (o.holster) b += P("M62 300H92L88 404H66ZM70 300 76 262H96L92 300Z", ink);
    b += P("M-13 88H13V124H-13Z", skin) + arms("M-76 148-98 240-54 276M76 148 98 240 54 276");
    b += `<circle cx="-52" cy="278" r="14" fill="${skin}"/><circle cx="52" cy="278" r="14" fill="${skin}"/>`;
    s += view === "three" ? `<g transform="scale(0.86 1)">${b}</g>` : b;
    if (u >= 15) s += `<ellipse cx="-41" cy="60" rx="7" ry="11" fill="${skin}"/>` + (view === "three" ? "" : `<ellipse cx="41" cy="60" rx="7" ry="11" fill="${skin}"/>`);
    if (view === "back") {
      s += `<ellipse cx="0" cy="52" rx="40" ry="50" fill="${ink}"/>`;
    } else {
      s += `<ellipse cx="0" cy="52" rx="40" ry="50" fill="${skin}"/>` + P(view === "three" ? "M-40 52A40 50 0 0 1 40 52Q-4 22-40 52Z" : "M-40 52A40 50 0 0 1 40 52Q14 22-40 44Z", ink);
      if (!o.noFace) {
        const ns = o.nose || 1;
        if (view === "three") {
          s += `<circle cx="2" cy="56" r="4.5" fill="${ink}"/><circle cx="28" cy="56" r="3.5" fill="${ink}"/><path d="M-6 45 8 43M22 43 33 45"/>`;
          s += P(`M18 58 ${num(18 + 14 * ns)} ${num(70 + 6 * (ns - 1))} 18 73Z`, skin);
          s += o.mouth === "o" ? `<ellipse cx="14" cy="85" rx="6" ry="7" fill="${ink}"/>` : `<path d="M4 84Q14 89 24 83"/>`;
        } else {
          s += `<circle cx="-15" cy="56" r="4.5" fill="${ink}"/><circle cx="15" cy="56" r="4.5" fill="${ink}"/><path d="M-23 45-8 43M8 43 23 45"/>`;
          s += P(`M0 58 ${num(-6 * ns)} ${num(70 + 8 * (ns - 1))} ${num(6 * ns)} ${num(70 + 8 * (ns - 1))}Z`, skin);
          s += o.mouth === "o" ? `<ellipse cx="0" cy="85" rx="6" ry="7" fill="${ink}"/>` : `<path d="M-11 83Q0 89 11 83"/>`;
        }
      }
    }
  }
  return `<g transform="translate(${num(cx)} ${num(top)}) scale(${num4(o.flip ? -k : k)} ${num4(k)})"${ink !== INK ? ` stroke="${ink}"` : ""} stroke-width="${num(sw)}">${s}</g>`;
}
/** A person seen from straight above, facing faceDeg (0 right, -90 down the page). */
function topPerson(cx, cy, faceDeg, o = {}) {
  const s = o.s || 1;
  const inner = ell(0, 0, 8, 18, { fill: o.fill || FILL }) + circ(0, 0, 8.5, { fill: PALE }) + poly([[8, -3.5], [14, 0], [8, 3.5]], { fill: o.nose || INK });
  return g(inner, { tf: `translate(${num(cx)} ${num(cy)}) rotate(${num(-faceDeg)})${s !== 1 ? ` scale(${s})` : ""}`, sw: s !== 1 ? num(1.4 / s) : undefined });
}
const tree = (x, gy, h, o = {}) => rect(x - h * 0.06, gy - h * 0.45, h * 0.12, h * 0.45, { fill: FILL }) + circ(x, gy - h * 0.66, h * 0.3, { fill: o.fill || PALE });
const house = (x, gy, w, h, o = {}) => rect(x, gy - h * 0.6, w, h * 0.6, { fill: o.fill || PALE }) + poly([[x - w * 0.08, gy - h * 0.6], [x + w / 2, gy - h], [x + w * 1.08, gy - h * 0.6]], { fill: FILL }) + rect(x + w * 0.4, gy - h * 0.3, w * 0.2, h * 0.3, { fill: FILL });
function sun(x, y, r, o = {}) {
  let d = "";
  for (let a = 0; a < 360; a += 45) {
    const [x1, y1] = polar(x, y, r + 3, a);
    const [x2, y2] = polar(x, y, r + 8, a);
    d += `M${num(x1)} ${num(y1)}L${num(x2)} ${num(y2)}`;
  }
  return circ(x, y, r, { fill: o.fill || PALE, stroke: o.stroke }) + path(d, { stroke: o.stroke });
}
const cloud = (x, y, s = 1) => path(`M${num(x - 22 * s)} ${num(y)} a${num(9 * s)} ${num(9 * s)} 0 0 1 ${num(10 * s)} ${num(-10 * s)} a${num(12 * s)} ${num(12 * s)} 0 0 1 ${num(22 * s)} ${num(-2 * s)} a${num(9 * s)} ${num(9 * s)} 0 0 1 ${num(12 * s)} ${num(12 * s)} Z`, { fill: PALE });
const hills = (x, y, w, h) => path(`M${num(x)} ${num(y)} Q${num(x + w * 0.25)} ${num(y - h)} ${num(x + w * 0.5)} ${num(y - h * 0.4)} T${num(x + w)} ${num(y - h * 0.6)} V${num(y)} Z`, { fill: PALE });
/** A plain test picture (hills, sun, tree) inside a box. */
const scenery = (x, y, w, h) => hills(x - 2, y + h, w + 4, h * 0.55) + sun(x + w * 0.75, y + h * 0.28, Math.min(w, h) * 0.09) + tree(x + w * 0.25, y + h * 0.92, h * 0.55);

// ---------- kinds: each takes the params from PLAN and returns the picture ----------

// Kind 1: side view, camera elevation. Ground line, level line = 0, up is plus, down is minus.
function sideView(p) {
  const v = p.v;
  const G = p.ground ?? 150;
  let s = "";
  if (v === "angle") {
    // a camera on a stand looking along a line of sight at elev degrees at a figure
    const [cx, cy] = p.cam;
    const [lx, ly] = lensAt(cx, cy, p.elev);
    if (p.sky) s += sun(285, 28, 9) + cloud(205, 40, 1) + cloud(120, 30, 0.8);
    s += line(8, G, 312, G);
    s += tripod(cx, cy, G);
    const L = p.len;
    const [ex, ey] = polar(lx, ly, L, p.elev);
    const [ux, uy] = polar(lx, ly, L, p.elev + p.fov / 2);
    const [dx, dy] = polar(lx, ly, L, p.elev - p.fov / 2);
    s += g(poly([[lx, ly], [ux, uy], [dx, dy]], { fill: ACC, fop: 0.08, stroke: ACC, op: 0.35, sw: 1 }), { clip: clipTo(0, 0, W, G) });
    s += person(p.fig.x, G - p.fig.h, p.fig.h / 8, { view: "side", flip: true });
    s += line(lx, ly, lx + 70, ly, { dash: "4 4", op: 0.6 });
    s += line(lx, ly, ex, ey, { stroke: ACC, sw: 2 });
    s += camera(cx, cy, p.elev);
    s += path(arcPath(lx, ly, 44, 0, p.elev), { stroke: ACC, sw: 1.5 });
    const [tx, ty] = polar(lx, ly, 62, p.elev / 2);
    s += text(tx, ty + 5, p.label, { fill: ACC, size: 13, weight: "bold", anchor: "start" });
    s += text(lx + 4, ly + (p.elev < 0 ? -5 : 13), "level 0", { anchor: "start", size: 10 });
  } else if (v === "rays") {
    // elevation: rays at +20, 0 and -20 with a curved arrow
    const [cx, cy] = p.cam;
    const [lx, ly] = lensAt(cx, cy, 0);
    s += line(8, G, 312, G) + tripod(cx, cy, G);
    for (const a of p.rays) {
      const [ex, ey] = polar(lx, ly, p.len, a);
      s += line(lx, ly, ex, ey, a === 0 ? { dash: "5 4" } : { stroke: ACC, sw: 2 });
      s += text(ex + 6, ey + 4, a > 0 ? `+${a}` : String(a), { anchor: "start", size: 13, weight: "bold", fill: a === 0 ? INK : ACC });
    }
    s += arcArrow(lx, ly, 62, p.rays[2], p.rays[0], { color: ACC, both: true });
    s += camera(cx, cy, 0);
    s += text(lx + 92, G + 14, "up is plus, down is minus", { size: 10 });
  } else if (v === "height") {
    // camera height: camera at the figure's eye line, height marked
    const eyeY = G - p.fig.h + BODY.eyes * (p.fig.h / 8);
    const cx = p.camX;
    s += line(8, G, 312, G) + tripod(cx, eyeY, G);
    s += person(p.fig.x, G - p.fig.h, p.fig.h / 8, { view: "side", flip: true });
    const [lx] = lensAt(cx, eyeY, 0);
    s += line(lx, eyeY, p.fig.x - 6, eyeY, { dash: "4 4" });
    s += camera(cx, eyeY, 0);
    s += arrow(p.dimX, G, p.dimX, eyeY, { color: ACC, both: true, head: 6 });
    s += text(p.dimX - 6, (G + eyeY) / 2 + 5, p.label, { fill: ACC, anchor: "end", size: 13, weight: "bold" });
    s += text((lx + p.fig.x) / 2, eyeY - 6, "eye line", { size: 10 });
  } else if (v === "birdseye") {
    // a small side view at -75, then the town square seen from far above
    const [cx, cy] = [38, 30];
    const [lx, ly] = lensAt(cx, cy, p.elev, 0.8);
    s += line(10, G, 108, G);
    const t = (G - ly) / Math.tan((-p.elev * Math.PI) / 180);
    s += line(lx, ly, lx + 46, ly, { dash: "3 3", op: 0.6 }) + line(lx, ly, lx + t, G, { stroke: ACC, sw: 2 });
    s += camera(cx, cy, p.elev, { s: 0.8 });
    s += path(arcPath(lx, ly, 26, 0, p.elev), { stroke: ACC });
    s += text(lx + 34, ly + 26, String(p.elev), { fill: ACC, anchor: "start", size: 13, weight: "bold" });
    const fx = 122, fy = 16, fw = 186, fh = 148;
    let town = rect(fx + 40, fy + 30, 106, 88, { fill: PALE, stroke: "none" }) + circ(fx + 93, fy + 74, 10, { fill: FILL });
    const blocks = [[fx + 4, fy + 4, 30, 22], [fx + 44, fy + 4, 44, 20], [fx + 98, fy + 4, 50, 20], [fx + 154, fy + 6, 28, 40], [fx + 4, fy + 36, 28, 40], [fx + 4, fy + 88, 30, 52], [fx + 154, fy + 58, 28, 44], [fx + 154, fy + 112, 28, 32], [fx + 44, fy + 126, 46, 20], [fx + 100, fy + 126, 44, 20]];
    for (const [x, y, w, h] of blocks) town += poly([[x + w, y], [x + w + 14, y + 10], [x + w + 14, y + h + 10], [x + 14, y + h + 10], [x, y + h]], { fill: INK, fop: 0.22, stroke: "none" }) + rect(x, y, w, h, { fill: FILL });
    const dots = [[60, 44], [72, 58], [118, 46], [128, 92], [68, 100], [104, 104], [138, 66], [84, 84]];
    for (const [x, y] of dots) town += line(fx + x, fy + y, fx + x + 9, fy + y + 6, { op: 0.4, sw: 2.5 }) + circ(fx + x, fy + y, 2.4, { fill: INK, stroke: "none" });
    s += framed(fx, fy, fw, fh, town);
  } else if (v === "topdown") {
    // camera above a table, arrow straight down, the table a flat rectangle
    s += camera(160, 26, -90);
    s += arrow(160, 44, 160, 100, { color: ACC, sw: 2.5, head: 9 });
    s += text(172, 76, "-90", { fill: ACC, anchor: "start", size: 13, weight: "bold" });
    s += text(172, 90, "straight down", { anchor: "start", size: 10 });
    s += rect(70, 104, 180, 66, { rx: 3, fill: PALE });
    s += circ(104, 136, 13, { fill: "#fff" }) + circ(104, 136, 8) + rect(140, 116, 40, 46, { fill: "#fff", tf: "rotate(-8 160 139)" });
    s += line(146, 124, 172, 120) + line(147, 132, 174, 128) + line(148, 140, 168, 137);
    s += line(196, 150, 236, 122, { sw: 4 }) + circ(222, 120, 7, { fill: FILL });
  }
  return s;
}

// Kind 2: top view around a subject. The subject faces the bottom of the page unless told otherwise.
function topView(p) {
  const v = p.v;
  let s = "";
  if (v === "blocking") {
    s += rect(30, 12, 260, 120, { fill: PALE }) + text(36, 26, "seen from above", { anchor: "start", size: 10 }) + text(284, 26, "X: stops. 1 moves first, then 2", { anchor: "end", size: 10 });
    s += line(160, 144, 78, 52, { dash: "2 4", op: 0.3 }) + line(160, 144, 242, 52, { dash: "2 4", op: 0.3 });
    p.moves.forEach(([x0, y0, x1, y1, who, n]) => {
      const len = Math.hypot(x1 - x0, y1 - y0), side = n % 2 ? 1 : -1;
      const [lx, ly] = [(x0 + x1) / 2 - (side * 15 * (y1 - y0)) / len, (y0 + y1) / 2 + (side * 15 * (x1 - x0)) / len];
      s += circ(x0, y0, 10, { fill: "#fff" }) + text(x0, y0 + 4, who, { size: 11, weight: "bold" });
      s += arrow(x0 + ((x1 - x0) * 12) / len, y0 + ((y1 - y0) * 12) / len, x1, y1, { color: ACC, sw: 2, head: 7, dash: "5 3" });
      s += cross(x1, y1 + 10, 0.5, INK) + circ(lx, ly, 8, { fill: "#fff", stroke: ACC }) + text(lx, ly + 4, String(n), { size: 11, weight: "bold", fill: ACC });
    });
    s += camera(160, 158, 90) + text(184, 166, "camera", { anchor: "start", size: 10 });
    return s;
  }
  if (v === "azimuth" || v === "orbit") {
    const [cx, cy, r] = [160, 88, 60];
    s += circ(cx, cy, r, { dash: v === "orbit" ? "4 4" : undefined, op: v === "orbit" ? 0.7 : 1 });
    s += topPerson(cx, cy, -90);
    s += arrow(cx, cy + 14, cx, cy + 34, { head: 6 }) + text(cx - 5, cy + 36, "faces", { anchor: "end", size: 10 });
    if (v === "azimuth") {
      for (const [deg, lab, dx, dy, anchor] of p.marks) {
        const [x1, y1] = azimuthPoint(cx, cy, r - 5, deg);
        const [x2, y2] = azimuthPoint(cx, cy, r + 5, deg);
        s += line(x1, y1, x2, y2, { sw: 2 });
        const [tx, ty] = azimuthPoint(cx, cy, r + 12, deg);
        s += text(tx + dx, ty + dy, lab, { anchor, size: 11 });
      }
      for (const [x, y, lab, anchor] of p.notes) s += text(x, y, lab, { anchor, size: 10 });
      const [kx, ky] = azimuthPoint(cx, cy, r, p.cam);
      s += line(cx, cy, kx, ky, { stroke: ACC, dash: "3 3" });
      s += camera(kx, ky, p.cam + 90, { color: ACC, fill: PALE });
    } else {
      const [a0, a1] = p.arc;
      for (let a = 0; a <= 330; a += 30) {
        const [x1, y1] = azimuthPoint(cx, cy, r - 3, a);
        const [x2, y2] = azimuthPoint(cx, cy, r + 3, a);
        s += line(x1, y1, x2, y2, { op: 0.5 });
      }
      // azimuth grows toward the page's right; the arrow runs along the circle from a0 to a1
      s += arcArrow(cx, cy, r + 14, a0 - 90, a1 - 90, { color: ACC, sw: 2.5, head: 9 });
      const [kx, ky] = azimuthPoint(cx, cy, r, a0);
      const [qx, qy] = azimuthPoint(cx, cy, r, a1);
      s += camera(qx, qy, a1 + 90, { op: 0.35, dash: "2 2" }) + camera(kx, ky, a0 + 90, { fill: PALE });
      s += text(52, 30, "camera circles,", { size: 10 }) + text(52, 43, "subject stays", { size: 10 }) + text(52, 56, "in the middle", { size: 10 });
    }
  } else if (v === "rule180") {
    const cy = 78;
    s += path(`M65 ${cy} A95 95 0 0 0 255 ${cy} Z`, { fill: PALE, stroke: "none" });
    s += line(14, cy, 306, cy, { stroke: ACC, sw: 2, dash: "7 5" }) + text(300, cy - 8, "the line", { fill: ACC, anchor: "end", size: 11 });
    s += topPerson(115, cy, 0) + topPerson(205, cy, 180);
    s += text(115, cy - 24, "A", { size: 12, weight: "bold" }) + text(205, cy - 24, "B", { size: 12, weight: "bold" });
    for (const [x, y] of [[95, 140], [160, 158], [228, 136]]) s += camera(x, y, (Math.atan2(y - cy, 160 - x) * 180) / Math.PI);
    s += text(160, 108, "cameras stay on this side", { size: 10 });
    s += text(160, 30, "never cross to here", { size: 10, op: 0.7 });
  } else if (v === "keylight") {
    const [cx, cy] = [160, 80];
    const [lx, ly] = [70, 140];
    const a = Math.atan2(cy - ly, cx - lx);
    s += ell(cx + 46 * Math.cos(a), cy + 46 * Math.sin(a), 34, 13, { fill: INK, fop: 0.25, stroke: "none", tf: `rotate(${num((a * 180) / Math.PI)} ${num(cx + 46 * Math.cos(a))} ${num(cy + 46 * Math.sin(a))})` });
    s += topPerson(cx, cy, -90);
    s += circ(lx, ly, 11, { fill: ACC, fop: 0.25, stroke: ACC, sw: 2 });
    for (let k = 0; k < 8; k++) {
      const [x1, y1] = polar(lx, ly, 14, k * 45);
      const [x2, y2] = polar(lx, ly, 19, k * 45);
      s += line(x1, y1, x2, y2, { stroke: ACC });
    }
    s += arrow(lx + 16 * Math.cos(a), ly + 16 * Math.sin(a), cx - 13 * Math.cos(a), cy - 13 * Math.sin(a), { color: ACC, sw: 2.5, head: 9 });
    s += text(lx, ly + 30, "key light (frame left)", { fill: ACC, size: 11 });
    s += camera(160, 158, 90) + text(190, 162, "camera", { anchor: "start", size: 10 });
    s += text(cx + 82, cy - 30, "shadow", { size: 10 });
  } else if (v === "fill") {
    const [cx, cy, r] = [160, 66, 92];
    s += line(cx, cy, 160, 150, { dash: "3 4", op: 0.5 }) + topPerson(cx, cy, -90);
    for (const [deg, rad, c, fop, labs] of p.lamps) {
      const [lx, ly] = azimuthPoint(cx, cy, r, deg);
      s += line(cx, cy, lx, ly, { dash: "3 4", op: 0.5 }) + circ(lx, ly, rad, { fill: c, fop, stroke: c, sw: 2 });
      for (let k = 0; k < 8; k++) s += line(...polar(lx, ly, rad + 3, k * 45), ...polar(lx, ly, rad + 3 + rad * 0.5, k * 45), { stroke: c });
      labs.forEach((lab, k) => { s += text(lx, ly + rad + 18 + k * 12, lab, { fill: c, size: k ? 10 : 12, weight: k ? undefined : "bold" }); });
      const [tx, ty] = azimuthPoint(cx, cy, 40, deg / 2);
      s += text(tx, ty + 4, "45°", { size: 10 });
    }
    s += camera(160, 160, 90) + text(142, 164, "camera", { anchor: "end", size: 10 }) + text(cx + 16, cy - 8, "character", { anchor: "start", size: 10 });
  } else if (v === "focalplane") {
    const [cx, cy] = [42, 90];
    const px = 200;
    s += camera(cx, cy, 0);
    s += line(cx + 14, cy, px, cy, { dash: "3 4", op: 0.6 });
    s += line(px, 14, px, 166, { stroke: ACC, sw: 2.5 });
    s += topPerson(px, 56, 180) + topPerson(px, 124, 180);
    s += text(px + 10, 22, "sharpest here", { fill: ACC, anchor: "start", size: 11 });
    s += text(px + 10, 36, "(plane of focus)", { anchor: "start", size: 10 });
    s += text(120, cy - 8, "focus distance", { size: 10 });
  } else if (v === "truck") {
    s += line(14, 140, 306, 140) + line(14, 152, 306, 152);
    for (let x = 24; x < 306; x += 22) s += line(x, 137, x, 155, { op: 0.6 });
    s += camera(110, 134, 90, { fill: PALE });
    s += arrow(140, 124, 230, 124, { color: ACC, sw: 2.5, head: 9 }) + text(185, 116, "camera slides", { fill: ACC, size: 11 });
    s += topPerson(110, 58, 0);
    s += arrow(134, 58, 224, 58, { sw: 2, head: 8 }) + text(179, 46, "walks the same way", { size: 10 });
    s += line(110, 120, 110, 74, { dash: "3 3", op: 0.5 });
    s += text(160, 172, "rail", { size: 10 });
  }
  return s;
}

// Kind 3: a frame that cuts a figure at a body line (shot sizes and framing).
const FX = 40, FY = 12, FW = 240, FH = 135;
/** A figure framed so the head unit range topU..botU fills the frame height. */
function cutFigure(x, y, w, h, topU, botU, o = {}) {
  const u = h / (botU - topU);
  return person(x + w * (o.at ?? 0.5), y - topU * u, u, { upper: botU < 3.2, ...(o.person || {}) });
}
function shotFrame(p) {
  const v = p.v;
  let s = "";
  const cutLabel = (lab) => line(FX, FY + FH, FX + FW, FY + FH, { stroke: ACC, sw: 3 }) + text(160, FY + FH + 20, lab, { fill: ACC, size: 12 });
  if (v === "cut") {
    s += framed(FX, FY, FW, FH, cutFigure(FX, FY, FW, FH, p.top, p.bottom, { person: p.person }));
    s += cutLabel(p.label);
  } else if (v === "ecu") {
    let face = rect(FX, FY, FW, FH, { fill: PALE, stroke: "none" });
    for (const ex of [FX + 66, FX + 174]) {
      face += path(`M${ex - 50} ${FY + 2} Q${ex} ${FY - 26} ${ex + 50} ${FY + 4}`, { sw: 16 });
      face += path(`M${ex - 46} ${FY + 82} Q${ex} ${FY + 38} ${ex + 46} ${FY + 82} Q${ex} ${FY + 112} ${ex - 46} ${FY + 82} Z`, { fill: "#fff", sw: 2 });
      face += circ(ex, FY + 82, 20, { fill: FILL, sw: 2 }) + circ(ex, FY + 82, 8, { fill: INK }) + circ(ex + 5, FY + 77, 3, { fill: "#fff", stroke: "none" });
    }
    s += framed(FX, FY, FW, FH, face);
    s += line(FX, FY, FX + FW, FY, { stroke: ACC, sw: 3 }) + text(160, FY + FH + 20, p.label, { fill: ACC, size: 12 });
  } else if (v === "wide") {
    const fl = FY + 118;
    let room = rect(FX, fl, FW, FH, { fill: PALE, stroke: "none" }) + line(FX, fl, FX + FW, fl);
    room += rect(FX + 26, fl - 82, 40, 82, { fill: FILL }) + circ(FX + 58, fl - 40, 2, { fill: INK });
    room += rect(FX + 160, fl - 34, 52, 6, { fill: FILL }) + line(FX + 166, fl - 28, FX + 166, fl) + line(FX + 206, fl - 28, FX + 206, fl);
    room += rect(FX + 214, fl - 40, 4, 40, { fill: FILL }) + rect(FX + 214, fl - 22, 18, 4, { fill: FILL });
    room += rect(FX + 150, fl - 100, 34, 26, { fill: "#fff" }) + line(FX + 150, fl - 87, FX + 184, fl - 87, { op: 0.5 });
    room += person(FX + 110, fl - 96, 12);
    s += framed(FX, FY, FW, FH, room);
    s += bracket(FX + 132, fl - 96, FX + 132, fl, "", { side: 1 });
    s += text(160, FY + FH + 20, p.label, { fill: ACC, size: 12 });
  } else if (v === "extreme-wide") {
    let land = rect(FX, FY, FW, FH, { fill: "#fff", stroke: "none" }) + sun(FX + 196, FY + 26, 9) + cloud(FX + 80, FY + 30, 0.9);
    land += path(`M${FX} ${FY + 92} Q${FX + 60} ${FY + 50} ${FX + 120} ${FY + 80} T${FX + 240} ${FY + 70} V${FY + FH} H${FX} Z`, { fill: PALE });
    land += path(`M${FX} ${FY + 112} Q${FX + 90} ${FY + 84} ${FX + 160} ${FY + 104} T${FX + 240} ${FY + 98} V${FY + FH} H${FX} Z`, { fill: FILL });
    land += path(`M${FX + 112} ${FY + FH} Q${FX + 128} ${FY + 112} ${FX + 150} ${FY + 104} Q${FX + 168} ${FY + 98} ${FX + 180} ${FY + 86}`, { stroke: "#fff", sw: 7 });
    land += person(FX + 152, FY + 92, 1.2, { sw: 0.8 });
    s += framed(FX, FY, FW, FH, land);
    s += circ(FX + 152, FY + 97, 9, { stroke: ACC, sw: 2 }) + text(160, FY + FH + 20, p.label, { fill: ACC, size: 12 });
  } else if (v === "establishing") {
    const gl = FY + 108;
    let sc = rect(FX, gl, FW, 40, { fill: PALE, stroke: "none" }) + line(FX, gl, FX + FW, gl);
    sc += sun(FX + 26, gl - 16, 11, { fill: ACC, stroke: ACC });
    sc += rect(FX + 70, gl - 62, 120, 62, { fill: PALE }) + poly([[FX + 62, gl - 62], [FX + 130, gl - 88], [FX + 198, gl - 62]], { fill: FILL });
    sc += rect(FX + 104, gl - 58, 52, 11, { fill: "#fff" }) + text(FX + 130, gl - 49, "SCHOOL", { size: 10, weight: "bold" });
    for (const wx of [FX + 78, FX + 96, FX + 164, FX + 180]) sc += rect(wx, gl - 42, 10, 12, { fill: "#fff" });
    sc += rect(FX + 120, gl - 28, 20, 28, { fill: FILL });
    sc += rect(FX + 158, gl - 26, 78, 24, { rx: 4, fill: FILL }) + circ(FX + 172, gl - 2, 5, { fill: INK }) + circ(FX + 222, gl - 2, 5, { fill: INK });
    for (const wx of [FX + 164, FX + 182, FX + 200]) sc += rect(wx, gl - 22, 13, 9, { fill: "#fff" });
    sc += line(FX + 240, gl - 18, FX + 252, gl - 18, { op: 0.6 }) + line(FX + 240, gl - 10, FX + 256, gl - 10, { op: 0.6 });
    sc += rect(FX + 6, FY + 6, 86, 18, { rx: 3, fill: "#fff", stroke: ACC }) + text(FX + 49, FY + 19, "Scene 3 start", { fill: ACC, size: 10 });
    s += framed(FX, FY, FW, FH, sc);
    s += text(160, FY + FH + 20, "morning, low sun, bus pulling up", { size: 11 });
  } else if (v === "insert") {
    let sc = rect(FX, FY, FW, FH, { fill: "#fff", stroke: "none" });
    sc += g(rect(FX + 46, FY + 18, 160, 96, { fill: PALE, sw: 1.5 }) + text(FX + 126, FY + 58, "MEET ME", { size: 22, weight: "bold" }) + text(FX + 126, FY + 88, "AT 6", { size: 22, weight: "bold", fill: ACC }), { tf: `rotate(-4 ${FX + 126} ${FY + 66})` });
    sc += path(`M${FX + 14} ${FY + FH + 4} L${FX + 30} ${FY + 104} Q${FX + 36} ${FY + 92} ${FX + 52} ${FY + 92} L${FX + 70} ${FY + 92} Q${FX + 80} ${FY + 94} ${FX + 78} ${FY + 102} L${FX + 60} ${FY + 106} L${FX + 62} ${FY + FH + 4} Z`, { fill: FILL });
    sc += path(`M${FX + 50} ${FY + 98} Q${FX + 62} ${FY + 84} ${FX + 82} ${FY + 86}`, { sw: 1.5 });
    s += framed(FX, FY, FW, FH, sc);
    s += text(160, FY + FH + 20, "only the hand and the note", { size: 11 });
  } else if (v === "two") {
    const top = -0.35, bot = 3.3;
    const u = FH / (bot - top);
    const inner = person(FX + 72, FY - top * u, u, { view: "three" }) + person(FX + 168, FY - top * u, u, { view: "three", flip: true });
    s += framed(FX, FY, FW, FH, inner);
    s += text(160, FY + FH + 20, "two people, waist up, turned in", { size: 11 });
  } else if (v === "ots") {
    const u = 38;
    let inner = person(FX + 152, FY + 22, u, { view: "three", flip: true });
    inner += person(FX + 2, FY + 50, 62, { view: "back", skin: INK, cloth: INK, pants: INK });
    s += framed(FX, FY, FW, FH, inner);
    s += text(FX + 40, FY + FH + 20, "near shoulder", { size: 11 }) + text(FX + 152, FY + FH + 20, "lit face", { fill: ACC, size: 11 });
  } else if (v === "pov") {
    const fy = 46, fw = 92, fh = 62;
    const xs = [10, 114, 218];
    s += framed(xs[0], fy, fw, fh, person(xs[0] + 62, fy + 8, 24, { view: "side", flip: true }));
    s += framed(xs[1], fy, fw, fh, rect(xs[1] + 26, fy + 26, 40, 30, { fill: PALE }) + line(xs[1] + 46, fy + 26, xs[1] + 46, fy + 56, { stroke: ACC, sw: 3 }) + path(`M${xs[1] + 46} ${fy + 26} q-12 -12 -14 0 M${xs[1] + 46} ${fy + 26} q12 -12 14 0`, { stroke: ACC, sw: 2 }), { stroke: ACC, sw: 2.5 });
    s += framed(xs[2], fy, fw, fh, person(xs[2] + 62, fy + 8, 24, { view: "side", flip: true, mouth: "o" }) + text(xs[2] + 20, fy + 30, "!", { size: 20, weight: "bold", fill: ACC }));
    s += arrow(104, fy + 31, 112, fy + 31, { head: 6 }) + arrow(208, fy + 31, 216, fy + 31, { head: 6 });
    s += text(56, fy + fh + 18, "looks left", { size: 11 }) + text(160, fy + fh + 18, "what they see", { fill: ACC, size: 11 }) + text(264, fy + fh + 18, "reacts", { size: 11 });
  } else if (v === "headroom") {
    const fy = 22, fw = 90, fh = 68, u = 30;
    const eyes = BODY.eyes * u;
    const tops = [30, -4, fh / 3 - eyes];
    const labels = ["too much", "none", "right"];
    [12, 115, 218].forEach((x, i) => {
      let inner = person(x + fw / 2, fy + tops[i], u);
      if (i === 2) inner += line(x, fy + fh / 3, x + fw, fy + fh / 3, { stroke: ACC, dash: "3 3", sw: 1 });
      s += framed(x, fy, fw, fh, inner, i === 2 ? { stroke: ACC, sw: 2 } : {});
      s += text(x + fw / 2, fy + fh + 18, labels[i], { size: 11, fill: i === 2 ? ACC : INK });
    });
    s += check(263, 136, 1.4) + cross(57, 136, 0.9, INK) + cross(160, 136, 0.9, INK);
    s += text(263, fy + fh + 32, "eyes on the 1/3 line", { fill: ACC, size: 10 });
  } else if (v === "leadroom") {
    let inner = line(FX + 80, FY, FX + 80, FY + FH, { dash: "3 4", op: 0.4 }) + line(FX + 160, FY, FX + 160, FY + FH, { dash: "3 4", op: 0.4 });
    inner += person(FX + 80, FY + 22, 30, { view: "side" });
    inner += arrow(FX + 100, FY + 42, FX + 222, FY + 42, { color: ACC, sw: 2.5, head: 9 });
    inner += text(FX + 160, FY + 72, "lead room", { fill: ACC, size: 13, weight: "bold" });
    s += framed(FX, FY, FW, FH, inner);
    s += text(160, FY + FH + 20, "face on the left third, space where it looks", { size: 11 });
  } else if (v === "thirds") {
    const u = 22;
    let inner = person(FX + 80, FY + 45 - BODY.eyes * u, u);
    for (const k of [1, 2]) inner += line(FX + (FW * k) / 3, FY, FX + (FW * k) / 3, FY + FH, { stroke: ACC, dash: "5 4", sw: 1.5 }) + line(FX, FY + (FH * k) / 3, FX + FW, FY + (FH * k) / 3, { stroke: ACC, dash: "5 4", sw: 1.5 });
    s += framed(FX, FY, FW, FH, inner);
    s += text(160, FY + FH + 20, "lines at 1/3 and 2/3; face on a crossing", { size: 11 });
  } else if (v === "eyeline") {
    const fy = 40, fw = 140, fh = 90, u = 28;
    const ey = fy + 14 + 0.54 * u;
    s += framed(14, fy, fw, fh, person(64, fy + 14, u, { view: "side" }));
    s += framed(166, fy, fw, fh, person(256, fy + 14, u, { view: "side", flip: true }));
    s += line(64 + 0.22 * u, ey, 256 - 0.22 * u, ey, { stroke: ACC, sw: 2, dash: "2 5" });
    s += text(84, fy + fh + 18, "looks right", { size: 11 }) + text(236, fy + fh + 18, "looks left", { size: 11 });
  } else if (v === "dutch") {
    const [cx, cy] = [160, 84];
    let inner = g(rect(cx - 220, cy, 440, 160, { fill: PALE }) + house(cx + 30, cy, 60, 56) + rect(cx - 72, cy - 66, 5, 66, { fill: FILL }) + path(`M${cx - 70} ${cy - 66} q16 -4 22 8`, { sw: 3 }) + circ(cx - 46, cy - 54, 5, { fill: ACC, stroke: ACC }), { tf: `rotate(${-p.roll} ${cx} ${cy})` });
    s += framed(FX, FY, FW, FH, inner);
    s += line(cx - 110, cy, cx + 110, cy, { dash: "4 4", op: 0.6 });
    const [hx, hy] = polar(cx, cy, 108, p.roll);
    s += line(cx, cy, hx, hy, { stroke: ACC, sw: 2.5 });
    s += path(arcPath(cx, cy, 70, 0, p.roll), { stroke: ACC, sw: 2 }) + text(cx + 84, cy - 6, `${p.roll}°`, { fill: ACC, size: 13, weight: "bold", anchor: "start" });
    s += text(160, FY + FH + 20, "the horizon slants, the lamppost leans", { size: 11 });
  } else if (v === "sizes") {
    const top = 14, u = 18.75, x = 110;
    s += person(x, top, u);
    for (const [k, lab] of p.lines) {
      const y = top + BODY[k] * u;
      s += line(58, y, 168, y, { stroke: ACC, sw: 1.5, dash: "5 3" }) + text(176, y + 4, lab, { anchor: "start", size: 11, fill: ACC });
    }
  }
  return s;
}

// Kind 4: focus. Sharp parts are drawn crisp, soft parts blurred; a focus band is measured 0 at the bottom, 1 at the top.
/** A town seen from above, used inside focus band frames. */
function cityTop(x, y, w, h) {
  let s = rect(x, y, w, h, { fill: PALE, stroke: "none" });
  const rw = Math.round(w / 6 - 6);
  const R = Math.round;
  const box = (bx, by, bw, bh) => `M${R(bx)} ${R(by)}h${R(bw)}v${R(bh)}h${R(-bw)}z`;
  let gray = "", white = "";
  for (const [ry, rh, n0] of [[0.04, 0.26, 0], [0.38, 0.24, 1]]) {
    for (let i = 0; i < 6; i++) {
      const bx = x + 3 + i * (w / 6);
      const d = box(bx, y + ry * h, rw, rh * h);
      if ((i + n0) % 3 === 0) gray += d; else white += d;
    }
  }
  s += path(gray, { fill: FILL }) + path(white, { fill: "#fff" });
  s += rect(x, y + 0.68 * h, w, 0.24 * h, { fill: FILL, stroke: "none" }) + line(x, y + 0.8 * h, x + w, y + 0.8 * h, { stroke: "#fff", sw: 2, dash: "10 8" });
  let cars = "";
  for (let i = 0; i < 4; i++) if (i !== 1) cars += box(x + 12 + i * (w / 4), y + (i % 2 ? 0.7 : 0.82) * h, 22, 0.08 * h);
  s += path(cars, { fill: "#fff" }) + rect(x + 12 + w / 4, y + 0.7 * h, 22, 0.08 * h, { fill: ACC });
  return s;
}
/** A frame with a sharp band at pos (0 bottom, 1 top) and height (share of frame); the rest is blurred. */
function bandFrame(x, y, w, h, pos, height, o = {}) {
  const bandTop = y + h * (1 - pos - height / 2);
  const bandH = h * height;
  const content = (o.content || cityTop)(x, y, w, h);
  let inner = g(content, { filt: blur(o.blur || 3) });
  inner += g(content, { clip: clipTo(x, bandTop, w, bandH) });
  inner += line(x, bandTop, x + w, bandTop, { stroke: ACC, sw: 2 }) + line(x, bandTop + bandH, x + w, bandTop + bandH, { stroke: ACC, sw: 2 });
  return framed(x, y, w, h, inner);
}
function focusKind(p) {
  const v = p.v;
  let s = "";
  if (v === "position") {
    const [x, y, w, h] = [40, 15, 200, 150];
    s += bandFrame(x, y, w, h, p.pos, p.height);
    const rx = 258;
    s += line(rx, y, rx, y + h, { sw: 2 });
    for (const t of [0, 0.25, 0.5, 0.75, 1]) s += line(rx, y + h * (1 - t), rx + ((t * 4) % 2 ? 5 : 9), y + h * (1 - t));
    s += text(rx + 14, y + h + 4, "0", { anchor: "start", size: 12, weight: "bold" }) + text(rx + 14, y + 4, "1", { anchor: "start", size: 12, weight: "bold" });
    s += text(rx + 14, y + h * (1 - p.pos) + 4, String(p.pos), { anchor: "start", size: 12, weight: "bold", fill: ACC });
    s += arrow(rx - 2, y + h * (1 - p.pos), x + w + 3, y + h * (1 - p.pos), { color: ACC, head: 6 });
    s += text(x - 4, y + h * (1 - p.pos) + 4, "sharp", { fill: ACC, size: 11, weight: "bold", anchor: "end" });
    s += text(rx + 14, y + h - 14, "bottom", { anchor: "start", size: 10 }) + text(rx + 14, y + 18, "top", { anchor: "start", size: 10 });
  } else if (v === "height") {
    const [y, w, h] = [22, 118, 112];
    p.heights.forEach(([ht, lab], i) => {
      const x = 14 + i * 150;
      s += bandFrame(x, y, w, h, 0.5, ht);
      const t = y + h * (0.5 - ht / 2);
      s += bracket(x + w + 5, t, x + w + 5, t + h * ht, "", { side: -1 });
      s += text(x + w / 2, y + h + 18, lab, { fill: ACC, size: 11 });
    });
  } else if (v === "miniature") {
    const [x, y, w, h] = [30, 14, 236, 152];
    s += bandFrame(x, y, w, h, 0.5, 0.26, { blur: 3.5 });
    s += text(x + w + 6, y + 26, "soft", { anchor: "start", size: 11 }) + text(x + w + 6, y + h / 2 + 4, "sharp", { anchor: "start", size: 11, fill: ACC, weight: "bold" }) + text(x + w + 6, y + h - 20, "soft", { anchor: "start", size: 11 });
  } else if (v === "falloff") {
    const y = 40, bh = 40;
    s += rect(130, y, 60, bh, { fill: INK, stroke: "none" });
    s += rect(20, y, 110, bh, { fill: hGrad(20, 130, [["0", INK, 0], ["1", INK, 1]]), stroke: "none" });
    s += rect(190, y, 4, bh, { fill: hGrad(190, 194, [["0", INK, 1], ["1", INK, 0]]), stroke: "none" });
    s += text(75, y + bh + 20, "soft", { fill: ACC, size: 13, weight: "bold" }) + text(240, y + bh + 20, "hard", { fill: ACC, size: 13, weight: "bold" });
    s += text(160, y - 10, "sharp part", { size: 11 }) + line(160, y - 6, 160, y - 1, { stroke: INK });
    const gy = 160, gt = 112;
    s += line(20, gy, 300, gy, { op: 0.5 });
    s += path(`M20 ${gy} C70 ${gy} 100 ${gt} 130 ${gt} H190 V${gy} H300`, { stroke: ACC, sw: 2 });
    s += text(24, gt + 2, "sharpness", { anchor: "start", size: 10 });
  } else if (v === "dof") {
    const z = [1, 1.5, 2.2, 3.3, 5];
    [[14, p.left], [166, p.right]].forEach(([fx, mode], i) => {
      let inner = rect(fx, 60, 140, 70, { fill: PALE, stroke: "none" });
      z.forEach((d, k) => {
        const base = 60 + 66 / d;
        const ph = 90 / d;
        const px = fx + 18 + 110 * (1 - 1 / d);
        const sharp = mode === "all" || k === 2;
        const post = rect(px - 7 / d, base - ph, 14 / d, ph, { fill: FILL, stroke: sharp && mode !== "all" ? ACC : INK, sw: sharp && mode !== "all" ? 2 : 1.5 });
        inner += sharp ? post : g(post, { filt: blur(2.5) });
      });
      s += framed(fx, 30, 140, 100, inner);
      s += text(fx + 70, 148, i === 0 ? "only the middle post sharp" : "every post sharp", { size: 11, fill: i === 0 ? ACC : INK });
    });
  } else if (v === "coc") {
    const cy = 80;
    s += circ(60, cy, 2, { fill: INK, stroke: "none" }) + g(circ(140, cy, 6, { fill: INK, stroke: "none" }), { filt: blur(1) }) + g(circ(250, cy, 20, { fill: INK, stroke: "none", fop: 0.6 }), { filt: blur(4) });
    s += text(60, 126, "1", { size: 12 }) + text(140, 126, "2", { size: 12 }) + text(250, 126, "3", { size: 12 });
    s += arrow(76, cy, 118, cy, { head: 6 }) + arrow(160, cy, 212, cy, { head: 6, op: 0.6 });
    s += line(190, 30, 190, 140, { stroke: ACC, sw: 2.5, dash: "6 4" });
    s += text(100, 40, "still looks sharp", { fill: ACC, size: 12, weight: "bold" }) + text(252, 40, "blurry", { size: 12 });
    s += text(160, 162, "a point of light grows into a soft disc", { size: 10 });
  } else if (v === "hyperfocal") {
    const G = 140;
    s += line(8, G, 312, G);
    s += path(`M230 ${G} L262 ${G - 62} L284 ${G - 40} L300 ${G - 70} L316 ${G - 34} V${G} Z`, { fill: PALE });
    s += camera(30, G - 22, 0) + tripod(30, G - 22, G);
    const lx = 44, near = 110, focus = lx + 2 * (near - lx);
    s += bracket(near, G - 82, 304, G - 82, "all sharp", { side: -1 });
    s += line(near, G - 76, near, G, { stroke: ACC, dash: "3 3", sw: 1 });
    s += line(focus, G - 6, focus, G + 6, { sw: 2.5 }) + text(focus, G + 20, "focus here", { size: 10 });
    s += text(near, G + 20, "half way", { size: 10 }) + text(276, G + 20, "far away", { size: 10 });
    s += g(tree(76, G, 34), { filt: blur(2) });
  } else if (v === "bokeh") {
    let inner = rect(30, 14, 260, 152, { fill: INK, stroke: "none" });
    let discs = "";
    for (const [x, y, r] of [[200, 50, 16], [236, 74, 12], [262, 40, 14], [214, 104, 11], [252, 120, 15], [180, 86, 9], [60, 44, 13], [84, 74, 10], [276, 96, 9]]) discs += circ(x, y, r, { fill: ACC, fop: 0.55, stroke: "none" });
    inner += g(discs, { filt: blur(2) });
    inner += person(128, 38, 22, { ink: "#fff", skin: INK, cloth: INK, pants: INK, sw: 2 });
    s += framed(30, 14, 260, 152, inner);
  } else if (v === "rack") {
    const face = (x, y) => person(x, y, 26);
    const phone = (x, y, edge) => rect(x, y, 26, 44, { rx: 4, fill: FILL, stroke: edge, sw: edge ? 2 : undefined }) + rect(x + 4, y + 5, 18, 30, { fill: "#fff" });
    s += framed(14, 36, 132, 92, face(54, 50) + g(phone(100, 62), { filt: blur(2.5) }));
    s += framed(174, 36, 132, 92, g(face(214, 50), { filt: blur(2.5) }) + phone(260, 62, ACC));
    s += arrow(150, 82, 170, 82, { color: ACC, sw: 2, head: 7 });
    s += text(80, 146, "face sharp, phone soft", { size: 11 }) + text(240, 146, "face soft, phone sharp", { size: 11, fill: ACC });
  } else if (v === "aperture") {
    [[85, 2, "f/2", "blurry trees"], [235, 16, "f/16", "sharp trees"]].forEach(([cx, N, lab, under]) => {
      s += circ(cx, 38, 26, { fill: INK }) + circ(cx, 38, 44 / N, { fill: "#fff", stroke: ACC, sw: 1.5 });
      s += text(cx + 34, 43, lab, { anchor: "start", size: 13, weight: "bold", fill: ACC });
      const fx = cx - 65, fy = 76, fw = 130, fh = 72;
      const trees = tree(fx + 20, fy + 52, 40) + tree(fx + 50, fy + 50, 34) + tree(fx + 108, fy + 52, 42);
      const inner = rect(fx, fy + 50, fw, 30, { fill: PALE, stroke: "none" }) + (N < 5 ? g(trees, { filt: blur(2.5) }) : trees) + person(fx + 80, fy + 14, 16);
      s += framed(fx, fy, fw, fh, inner);
      s += text(cx, fy + fh + 16, under, { size: 11 });
    });
  } else if (v === "distance") {
    const y = 92;
    s += camera(40, y, 0);
    s += line(56, y, 236, y, { stroke: ACC, sw: 2, dash: "2 5" });
    s += person(262, y - 18, 32, { view: "side", flip: true });
    s += text(146, y - 10, "focus: 3 m", { fill: ACC, size: 13, weight: "bold" });
    s += line(56, y + 30, 56, y + 40) + line(240, y + 30, 240, y + 40) + line(56, y + 35, 240, y + 35, { op: 0.6 });
  }
  return s;
}

// Kind 5: lens. Field of view wedges use the true angle of view, 2 atan(36 / 2f).
function wedge(x, y, dir, fov, len, o = {}) {
  const [ux, uy] = polar(x, y, len, dir + fov / 2);
  const [dx, dy] = polar(x, y, len, dir - fov / 2);
  return path(`M${num(x)} ${num(y)} L${num(ux)} ${num(uy)} A${num(len)} ${num(len)} 0 0 1 ${num(dx)} ${num(dy)} Z`, { fill: o.fill || PALE, fop: o.fop, stroke: o.stroke || INK, sw: o.sw, dash: o.dash });
}
function lensKind(p) {
  const v = p.v;
  let s = "";
  if (v === "angle") {
    const [cx, cy] = [36, 90];
    const [lx, ly] = lensAt(cx, cy, 0);
    const [wide, narrow] = p.mm;
    s += wedge(lx, ly, 0, angleOfViewDeg(wide), 150, { fill: PALE });
    s += wedge(lx, ly, 0, angleOfViewDeg(narrow), 262, { fill: ACC, fop: 0.18, stroke: ACC, sw: 2 });
    s += camera(cx, cy, 0);
    s += text(150, 44, `${wide} mm`, { size: 13, weight: "bold" }) + text(150, 58, `${Math.round(angleOfViewDeg(wide))}°, wide`, { size: 10 });
    s += text(246, 94, `${narrow} mm`, { size: 13, weight: "bold", fill: ACC }) + text(250, 148, `${Math.round(angleOfViewDeg(narrow))}°, narrow`, { size: 10, fill: ACC });
    s += text(36, 122, "camera", { size: 10 }) + text(36, 134, "from above", { size: 10 });
  } else if (v === "three") {
    p.mm.forEach((mm, i) => {
      const fx = 12 + i * 102, fy = 66, fw = 92, fh = 58;
      s += wedge(fx + fw / 2, 60, 90, angleOfViewDeg(mm), 48, { fill: ACC, fop: 0.15, stroke: ACC, sw: 1.5 });
      let inner = "";
      if (i === 0) {
        inner += rect(fx + 26, fy + 10, 40, 28, { fill: PALE }) + line(fx, fy, fx + 26, fy + 10) + line(fx + fw, fy, fx + 66, fy + 10) + line(fx, fy + fh, fx + 26, fy + 38) + line(fx + fw, fy + fh, fx + 66, fy + 38);
        inner += rect(fx + 32, fy + 18, 10, 20, { fill: FILL }) + person(fx + 46, fy + 24, 13, { nose: 2.4, upper: true });
      } else if (i === 1) {
        inner += rect(fx + 8, fy + 8, 20, 16, { fill: PALE }) + person(fx + 46, fy + 10, 20, { upper: true });
      } else {
        inner += person(fx + 46, fy + 2, 46, { nose: 0.7, upper: true });
      }
      s += framed(fx, fy, fw, fh, inner);
      s += text(fx + fw / 2, fy + fh + 16, `${mm} mm`, { size: 12, weight: "bold", fill: ACC });
      s += text(fx + fw / 2, fy + fh + 30, p.notes[i], { size: 10 });
    });
  } else if (v === "equivalent") {
    const aov = angleOfViewDeg(p.eq);
    const cams = [[52, 50, 1.4, `${p.big} mm, full frame`], [52, 128, 0.8, `${p.small} mm x crop ${p.eq / p.small}`]];
    for (const [cx, cy, sc, lab] of cams) {
      const [lx, ly] = lensAt(cx, cy, 0, sc);
      s += wedge(lx, ly, 0, aov, 86, { fill: ACC, fop: 0.12, stroke: ACC });
      s += camera(cx, cy, 0, { s: sc });
      s += text(cx - 8, cy + 14 * sc + 14, lab, { size: 10, anchor: "start" });
      s += arrow(lx + 92, ly, 196, 90 + (cy < 90 ? -12 : 12), { color: ACC, head: 6 });
    }
    s += framed(200, 60, 104, 60, scenery(200, 60, 104, 60), { stroke: ACC, sw: 2 });
    s += text(252, 138, `same view = ${p.eq} mm eq.`, { fill: ACC, size: 11, weight: "bold" });
  } else if (v === "zoom") {
    const [cx, cy] = [30, 50];
    const [lx, ly] = lensAt(cx, cy, 0);
    const [a, b] = p.mm;
    s += wedge(lx, ly, 0, angleOfViewDeg(a), 54, { fill: PALE, dash: "3 3" }) + wedge(lx, ly, 0, angleOfViewDeg(b), 64, { fill: ACC, fop: 0.2, stroke: ACC });
    s += camera(cx, cy, 0) + tripod(cx, cy, 92);
    s += text(30, 112, "camera", { size: 10 }) + text(30, 124, "stays still", { size: 10 });
    const fy = 60, fw = 100, fh = 66;
    const content = (fx, k) => {
      const mx = fx + fw / 2, my = fy + fh / 2;
      const inner = rect(fx - 10, fy + 44, fw + 20, 40, { fill: PALE, stroke: "none" }) + house(fx + 56, fy + 44, 26, 30) + tree(fx + 24, fy + 46, 30) + person(fx + 46, fy + 24, 4.5, { sw: 0.9 });
      return g(inner, { tf: `translate(${num(mx)} ${num(my)}) scale(${num4(k)}) translate(${num(-mx)} ${num(-my)})`, sw: num(1.5 / k) });
    };
    s += framed(96, fy, fw, fh, content(96, 1)) + framed(212, fy, fw, fh, content(212, b / a), { stroke: ACC, sw: 2 });
    s += text(146, fy + fh + 16, `${a} mm: small face`, { size: 11 }) + text(262, fy + fh + 16, `${b} mm: all of it big`, { size: 11, fill: ACC });
    s += arrow(160, 34, 250, 34, { color: ACC, sw: 2 }) + text(205, 26, "zoom in", { fill: ACC, size: 11 });
  } else if (v === "crop") {
    const [x, y, w, h] = [52, 14, 216, 144];
    const cw = w / p.crop, ch = h / p.crop;
    s += framed(x, y, w, h, scenery(x, y, w, h));
    s += rect(x + (w - cw) / 2, y + (h - ch) / 2, cw, ch, { stroke: ACC, sw: 2.5 });
    s += text(x + 6, y + 14, "full frame", { anchor: "start", size: 11, weight: "bold" });
    s += text(x + (w - cw) / 2 + 5, y + (h - ch) / 2 + 14, `crop x${p.crop}`, { anchor: "start", size: 11, weight: "bold", fill: ACC });
    s += text(160, 174, "same picture, a smaller sensor sees the middle", { size: 10 });
  } else if (v === "tiltshift") {
    const body = (x) => rect(x, 64, 50, 56, { rx: 4, fill: FILL }) + rect(x + 8, 56, 16, 8, { fill: FILL }) + line(x + 10, 72, x + 10, 112, { op: 0.6 });
    s += body(30) + rect(80, 72, 36, 40, { dash: "3 3", op: 0.5 }) + rect(80, 54, 36, 40, { fill: ACC, fop: 0.2, stroke: ACC, sw: 2 });
    s += arrow(126, 100, 126, 60, { color: ACC, sw: 2, head: 7 });
    s += text(80, 150, "shift: lens slides up", { size: 11 });
    s += body(180) + rect(230, 72, 36, 40, { dash: "3 3", op: 0.5 }) + rect(230, 72, 36, 40, { fill: ACC, fop: 0.2, stroke: ACC, sw: 2, tf: "rotate(22 230 92)" });
    s += arcArrow(230, 92, 50, 20, -10, { color: ACC, sw: 2, head: 7 });
    s += text(230, 150, "tilt: lens tips forward", { size: 11 });
  } else if (v === "scheimpflug") {
    const P = [70, 164];
    const dirOf = (x, y) => [x - P[0], y - P[1]];
    const ext = (d, t) => [P[0] + d[0] * t, P[1] + d[1] * t];
    const sensor = dirOf(70, 20), lens = dirOf(120, 20), slice = dirOf(306, 44);
    s += line(...ext(sensor, -0.08), ...ext(sensor, 1), { sw: 3 }) + text(62, 26, "sensor", { anchor: "end", size: 11 });
    s += line(...ext(lens, -0.08), ...ext(lens, 1), { sw: 2 }) + ell(...ext(lens, 0.6), 7, 26, { fill: PALE, tf: `rotate(${num((Math.atan2(lens[0], -lens[1]) * 180) / Math.PI)} ${num(ext(lens, 0.6)[0])} ${num(ext(lens, 0.6)[1])})` }) + text(126, 26, "lens", { anchor: "start", size: 11 });
    s += line(...ext(slice, -0.04), ...ext(slice, 1), { stroke: ACC, sw: 3 }) + text(290, 36, "sharp slice", { anchor: "end", size: 11, fill: ACC });
    s += circ(P[0], P[1], 5, { fill: ACC, stroke: ACC }) + text(P[0] + 14, P[1] + 4, "all three meet here", { anchor: "start", size: 11, fill: ACC });
  } else if (v === "tstop") {
    const ring = (cx, lab) => rect(cx - 50, 40, 100, 56, { rx: 6, fill: FILL }) + rect(cx - 50, 56, 100, 24, { fill: PALE }) + text(cx, 74, lab, { size: 16, weight: "bold" });
    s += ring(82, "T2.8") + ring(238, "f/2.8");
    // about equal, not equal: at T2.8 a lens's f-number is a little lower, so the blur is close, not the same
    s += text(160, 76, "\u2248", { fill: ACC, size: 28, weight: "bold" });
    s += g(circ(82, 130, 13, { fill: INK, stroke: "none", fop: 0.6 }) + circ(238, 130, 13, { fill: INK, stroke: "none", fop: 0.6 }), { filt: blur(2.5) });
    s += text(160, 134, "about the same blur", { fill: ACC, size: 11, weight: "bold" });
    s += text(82, 164, "light that gets through", { size: 10 }) + text(238, 164, "size of the hole", { size: 10 });
  }
  return s;
}

// Kind 6: geometry. A distorted square grid, r' = r (1 + k r^2), and the two cube projections.
function distortGrid(p) {
  const [cx, cy, sc, n] = [160, 90, 64, 6];
  let s = rect(cx - sc, cy - sc, 2 * sc, 2 * sc, { dash: "3 3", op: 0.4 });
  const lineAt = (fixed, vertical) => {
    const list = [];
    for (let i = 0; i <= 16; i++) {
      const t = -1 + (2 * i) / 16;
      const [x, y] = distortPoint(vertical ? fixed : t, vertical ? t : fixed, p.k);
      list.push([cx + x * sc, cy + y * sc]);
    }
    return list;
  };
  for (let i = 0; i <= n; i++) {
    const f = -1 + (2 * i) / n;
    const edge = i === 0 || i === n;
    const o = edge ? { stroke: ACC, sw: 2.5 } : { sw: 1.2 };
    s += pline(lineAt(f, true), o) + pline(lineAt(f, false), o);
  }
  s += text(42, 82, p.label, { size: 13, weight: "bold", fill: ACC }) + text(42, 98, p.note, { size: 10 });
  s += text(278, 82, "dashed:", { size: 10 }) + text(278, 94, "straight", { size: 10 }) + text(278, 106, "grid", { size: 10 });
  return s;
}
/** Project a 3D point. Perspective divides by depth (far is smaller); orthographic does not. */
export function projectPoint([x, y, z], { yaw, pitch, perspective, distance = 6 }) {
  const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180;
  const x1 = x * Math.cos(a) + z * Math.sin(a);
  const z1 = -x * Math.sin(a) + z * Math.cos(a);
  const y2 = y * Math.cos(b) - z1 * Math.sin(b);
  const z2 = y * Math.sin(b) + z1 * Math.cos(b);
  const f = perspective ? distance / (distance - z2) : 1;
  return [x1 * f, y2 * f, z2];
}
function cube(cx, cy, size, perspective, ext) {
  const view = perspective ? { yaw: 25, pitch: 22, perspective: true, distance: 5 } : { yaw: 45, pitch: 35.26, perspective: false };
  const toPage = (v) => { const [x, y] = projectPoint(v, view); return [cx + x * size, cy - y * size]; };
  const depth = (v) => projectPoint(v, { ...view, perspective: false })[2];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const at = (axis, sign, [b, c]) => { const v = [0, 0, 0]; v[axis] = sign; v[(axis + 1) % 3] = b; v[(axis + 2) % 3] = c; return v; };
  const visible = (axis, sign) => {
    const nrm = at(axis, sign, [0, 0]);
    const tip = depth(nrm.map((q) => q * 2)) - depth(nrm);
    if (!perspective) return tip > 0;
    const c = projectPoint(nrm, { ...view, perspective: false });
    const n2 = projectPoint(nrm.map((q) => q * 2), { ...view, perspective: false });
    const nv = [n2[0] - c[0], n2[1] - c[1], n2[2] - c[2]];
    return nv[0] * -c[0] + nv[1] * -c[1] + nv[2] * (view.distance - c[2]) > 0;
  };
  const fills = [FILL, PALE, "#fff"];
  let s = "";
  const shown = [];
  for (const axis of [0, 1, 2]) for (const sign of [-1, 1]) if (visible(axis, sign)) { shown.push([axis, sign]); s += poly(corners.map((bc) => toPage(at(axis, sign, bc))), { fill: fills[axis], sw: 2 }); }
  // run the visible edges that point most away from us a little further, so you can see if they meet or stay parallel
  let away = null;
  for (const axis of [0, 2]) for (const sign of [-1, 1]) { const v = at(axis, sign, [0, 0]); const d = depth(v); if (!away || d < away.d) away = { axis, sign, d }; }
  const A = away.axis;
  const B = (A + 1) % 3, C = (A + 2) % 3;
  // in perspective those edges meet at a vanishing point: where the direction lands at infinite distance
  const dir = projectPoint(at(A, away.sign, [0, 0]), { ...view, perspective: false });
  const vp = [cx + (size * dir[0] * (view.distance || 1)) / -dir[2], cy - (size * dir[1] * (view.distance || 1)) / -dir[2]];
  for (const [sb, sc] of corners) {
    if (!shown.some(([ax, sg]) => (ax === B && sg === sb) || (ax === C && sg === sc))) continue;
    const from = toPage(at(A, away.sign, [sb, sc]));
    const to = perspective ? vp : toPage(at(A, away.sign * (1 + ext), [sb, sc]));
    s += line(...from, ...to, { stroke: ACC, sw: 1.5, dash: "4 3" });
  }
  if (perspective) s += circ(...vp, 3.5, { fill: ACC, stroke: ACC });
  return s;
}
function projectionKind(p) {
  let s = cube(112, 92, 31, true, p.ext) + cube(248, 92, 28, false, p.ext);
  s += text(92, 166, "perspective: edges meet", { size: 11 }) + text(240, 166, "orthographic: edges stay parallel", { size: 10 });
  return s;
}

// Kind 7: time. Bars on a seconds ruler, frame strips and clocks.
function ruler(x, y, w, from, to, step, o = {}) {
  let s = line(x, y, x + w, y);
  for (let t = from; t <= to + 1e-9; t += step) {
    const tx = x + ((t - from) / (to - from)) * w;
    s += line(tx, y, tx, y + 5) + text(tx, y + 17, `${Math.round(t * 10) / 10}${o.unit && t === to ? ` ${o.unit}` : ""}`, { size: 10 });
  }
  return s;
}
function timeKind(p) {
  const v = p.v;
  let s = "";
  if (v === "framerate") {
    const [x, y, cw, h] = [16, 70, 12, p.frames];
    const w = cw * h;
    s += rect(x, y, w, 40, { fill: PALE });
    let holes = "";
    for (let i = 0; i < h; i++) holes += `M${num(x + i * cw + 4)} ${y + 3}h4v4h-4z M${num(x + i * cw + 4)} ${y + 33}h4v4h-4z `;
    s += path(holes.trim(), { fill: INK, stroke: "none" });
    let cuts = "";
    for (let i = 1; i < h; i++) cuts += `M${num(x + i * cw)} ${y + 9}V${y + 31}`;
    s += path(cuts, { sw: 1 });
    s += bracket(x, y - 10, x + w, y - 10, "1 s", { side: -1, size: 13 });
    s += text(160, y + 64, `${h} frames in one second = ${h} fps`, { size: 12 });
  } else if (v === "cadence") {
    const bw = 30, gap = 4, x0 = 46;
    p.rows.forEach(([lab, letters], r) => {
      const y = 40 + r * 64;
      s += text(8, y + 22, lab, { anchor: "start", size: 12, weight: "bold" });
      letters.split(" ").forEach((L, i) => {
        s += rect(x0 + i * (bw + gap), y, bw, 34, { fill: r === 1 && i % 2 === 1 ? PALE : "#fff" }) + text(x0 + i * (bw + gap) + bw / 2, y + 23, L, { size: 15, weight: "bold" });
      });
      if (r === 1) for (let i = 0; i < 8; i += 2) s += line(x0 + i * (bw + gap) + 3, y + 42, x0 + (i + 1) * (bw + gap) + bw - 3, y + 42, { stroke: ACC, sw: 3 });
    });
    s += text(180, 30, "frames 1 to 8", { size: 10 }) + text(180, 166, "each drawing held for two frames", { size: 10, fill: ACC });
  } else if (v === "timecode") {
    s += rect(12, 36, 296, 66, { rx: 10, fill: PALE });
    p.boxes.forEach(([val, lab], i) => {
      const x = 24 + i * 74;
      s += rect(x, 48, 52, 42, { rx: 4, fill: "#fff", stroke: i === 3 ? ACC : INK, sw: i === 3 ? 2.5 : 1.5 }) + text(x + 26, 78, val, { size: 22, weight: "bold", fill: i === 3 ? ACC : INK });
      if (i < 3) s += text(x + 63, 77, ":", { size: 22, weight: "bold" });
      s += text(x + 26, 122, lab, { size: 11, fill: i === 3 ? ACC : INK });
    });
    s += text(160, 152, "00:00:05:12 = 5 seconds and 12 frames", { size: 11 });
  } else if (v === "timescale") {
    p.clocks.forEach(([k, sweep, lab], i) => {
      const cx = 60 + i * 100, cy = 78, r = 32;
      s += circ(cx, cy, r, { fill: "#fff", sw: 2 });
      for (let a = 0; a < 360; a += 30) {
        const [x1, y1] = polar(cx, cy, r - 4, a);
        const [x2, y2] = polar(cx, cy, r, a);
        s += line(x1, y1, x2, y2, { sw: 1 });
      }
      if (sweep > 90) for (let a = 0; a < sweep; a += 30) { const [hx, hy] = polar(cx, cy, r - 8, 90 - a); s += line(cx, cy, hx, hy, { op: 0.35 }); }
      const [hx, hy] = polar(cx, cy, r - 8, 90 - sweep);
      s += line(cx, cy, hx, hy, { sw: 2.5 });
      s += arcArrow(cx, cy, r + 7, 90, 90 - Math.min(sweep, 330), { color: ACC, sw: 2, head: 6 });
      s += text(cx, cy + r + 30, String(k), { size: 15, weight: "bold", fill: ACC }) + text(cx, cy + r + 44, lab, { size: 10 });
    });
  } else if (v === "length") {
    const [x, w] = [30, 260];
    s += ruler(x, 110, w, 0, 6, 1, { unit: "s" });
    s += rect(x, 70, (w * p.secs) / 6, 30, { fill: ACC, fop: 0.25, stroke: ACC, sw: 2 }) + text(x + (w * p.secs) / 12, 90, `${p.secs} s`, { size: 14, weight: "bold", fill: ACC });
    s += text(160, 50, "one shot", { size: 11 });
  } else if (v === "transition") {
    s += text(10, 52, "cut", { anchor: "start", size: 13, weight: "bold" });
    s += rect(70, 36, 110, 26, { fill: INK, stroke: "none" }) + rect(180, 36, 110, 26, { fill: ACC, stroke: "none" });
    s += text(125, 54, "A", { size: 13, weight: "bold", fill: "#fff" }) + text(235, 54, "B", { size: 13, weight: "bold", fill: "#fff" });
    s += line(180, 28, 180, 70, { sw: 3 });
    s += text(10, 122, "dissolve", { anchor: "start", size: 13, weight: "bold" });
    s += rect(70, 96, 140, 24, { fill: hGrad(150, 210, [["0", INK, 1], ["1", INK, 0]]), stroke: "none" }) + rect(150, 124, 140, 24, { fill: hGrad(150, 210, [["0", ACC, 0], ["1", ACC, 1]]), stroke: "none" });
    s += text(100, 113, "A fades out", { size: 10, fill: "#fff" }) + text(260, 141, "B fades in", { size: 10, fill: "#fff" });
    s += line(150, 90, 150, 154, { dash: "3 3", op: 0.6 }) + line(210, 90, 210, 154, { dash: "3 3", op: 0.6 });
    s += text(180, 168, "overlap", { size: 10 });
  } else if (v === "translength") {
    const [x, w] = [30, 260];
    const px = (t) => x + (t / 6) * w;
    s += rect(px(0), 60, px(p.at + p.len) - px(0), 26, { fill: INK, fop: 0.75, stroke: "none" }) + rect(px(p.at), 92, px(6) - px(p.at), 26, { fill: ACC, fop: 0.75, stroke: "none" });
    s += text(px(0) + 14, 78, "A", { size: 13, weight: "bold", fill: "#fff" }) + text(px(6) - 14, 110, "B", { size: 13, weight: "bold", fill: "#fff" });
    s += bracket(px(p.at), 50, px(p.at + p.len), 50, `${p.len} s`, { side: -1, size: 13 });
    s += line(px(p.at), 54, px(p.at), 118, { dash: "3 3", op: 0.6 }) + line(px(p.at + p.len), 54, px(p.at + p.len), 118, { dash: "3 3", op: 0.6 });
    s += ruler(x, 132, w, 0, 6, 1, { unit: "s" });
  } else if (v === "editorder") {
    const card = (x, y, k, hot) => rect(x, y, 40, 32, { rx: 4, fill: hot ? PALE : "#fff", stroke: hot ? ACC : INK, sw: hot ? 2 : 1.5 }) + text(x + 20, y + 21, String(k), { size: 14, weight: "bold", fill: hot ? ACC : INK });
    const xs = [24, 82, 140, 198, 256];
    xs.forEach((x, i) => { s += card(x, 20, i + 1, false); });
    p.order.forEach((k, i) => {
      const moved = k !== i + 1;
      s += line(xs[k - 1] + 20, 54, xs[i] + 20, 104, { stroke: moved ? ACC : INK, sw: moved ? 2 : 1, op: moved ? 1 : 0.4 });
      s += card(xs[i], 108, k, moved);
      if (i < 4) s += arrow(xs[i] + 42, 124, xs[i + 1] - 2, 124, { head: 5 });
    });
    s += text(160, 162, "the order the film plays: 1, 3, 2, 4, 5", { size: 11 });
  } else if (v === "runtime") {
    const [x, w] = [20, 270];
    const px = (t) => x + (t / p.total) * w;
    let t = 0;
    p.shots.forEach((d, i) => {
      s += rect(px(t), 70, px(t + d) - px(t), 34, { fill: i % 2 ? PALE : FILL }) + text((px(t) + px(t + d)) / 2, 92, `${d} s`, { size: 10 });
      t += d;
    });
    s += ruler(x, 112, w, 0, p.total, 5);
    s += line(px(p.total), 20, px(p.total), 108, { stroke: ACC, sw: 2.5 }) + poly([[px(p.total), 20], [px(p.total) + 22, 28], [px(p.total), 36]], { fill: ACC, stroke: ACC });
    s += text(px(p.total) - 6, 32, `${p.total} s`, { anchor: "end", size: 13, weight: "bold", fill: ACC });
    s += text(160, 156, "the shots add up to the target", { size: 11 });
  } else if (v === "shutter") {
    p.angles.forEach(([ang, lab], i) => {
      const cx = 60 + i * 100, cy = 50, r = 28;
      const [x0, y0] = polar(cx, cy, r, 90 - ang / 2);
      const [x1, y1] = polar(cx, cy, r, 90 + ang / 2);
      s += circ(cx, cy, r, { fill: FILL });
      s += path(`M${num(cx)} ${num(cy)} L${num(x0)} ${num(y0)} A${r} ${r} 0 ${ang > 180 ? 1 : 0} 0 ${num(x1)} ${num(y1)} Z`, { fill: "#fff", stroke: ACC, sw: 2 });
      s += text(cx, cy + r + 15, `${ang}° open`, { size: 11, weight: "bold", fill: ACC });
      const trail = 70 * (ang / 360);
      s += rect(cx + 14 - trail, 112, trail, 12, { fill: ACC, fop: 0.3, stroke: "none" }) + circ(cx + 20, 118, 7, { fill: INK, stroke: "none" });
      s += text(cx, 142, `1/${Math.round(1 / shutterSeconds(ang, p.fps))} s`, { size: 11 }) + text(cx, 158, lab, { size: 10 });
    });
    s += text(160, 174, `white: open; orange trail: the blur, at ${p.fps} fps`, { size: 10 });
  } else if (v === "timelapse") {
    s += framed(20, 10, 280, 112, rect(20, 98, 280, 24, { fill: PALE, stroke: "none" }) + house(140, 98, 40, 40), { bg: "#fff" });
    p.clouds.forEach((x, i) => { s += g(cloud(x, 40, 0.8), { op: num(0.25 + (0.75 * i) / (p.clouds.length - 1)) }); });
    s += arrow(p.clouds[0] - 10, 50, p.clouds.at(-1) + 10, 50, { color: ACC, head: 6 });
    s += text(160, 142, `${p.realMin} real minutes become ${p.screenS} seconds on screen`, { size: 11 });
    s += text(160, 160, `time scale ${(p.realMin * 60) / p.screenS}`, { size: 13, weight: "bold", fill: ACC });
  } else if (v === "ramp") {
    const [x, y, w, h] = [44, 22, 256, 108];
    const py = (sp) => y + h - (sp / 1.2) * h;
    s += line(x, y + h, x + w, y + h) + line(x, y, x, y + h);
    for (const sp of [1, p.ramp.low]) s += line(x, py(sp), x + w, py(sp), { dash: "3 3", op: 0.5 }) + text(x - 5, py(sp) + 4, String(sp), { anchor: "end", size: 10 });
    const list = [];
    for (let i = 0; i <= 64; i++) { const t = i / 64; list.push([x + t * w, py(rampSpeed(t, p.ramp))]); }
    s += pline(list, { stroke: ACC, sw: 2.5 });
    s += text(x + w / 2, py(p.ramp.low) + 14, "slow motion", { size: 10, fill: ACC }) + text(x + 40, py(1) - 6, "real time", { size: 10 });
    s += text(x + w / 2, y + h + 18, "time in one shot", { size: 10 }) + text(x - 26, y + h / 2, "speed", { size: 10, tf: `rotate(-90 ${num(x - 26)} ${num(y + h / 2)})` });
  } else if (v === "asl") {
    const [x, w] = [20, 280];
    const total = p.shots.reduce((a, b) => a + b, 0);
    const px = (t) => x + (t / total) * w;
    let t = 0;
    p.shots.forEach((d, i) => { s += rect(px(t), 46, px(t + d) - px(t), 32, { fill: i % 2 ? PALE : FILL }) + text((px(t) + px(t + d)) / 2, 66, `${d}`, { size: 10 }); t += d; });
    s += ruler(x, 86, w, 0, total, 5, { unit: "s" });
    const avg = Math.round((total / p.shots.length) * 10) / 10;
    s += bracket(px(0), 36, px(avg), 36, `average ${avg} s`, { side: -1, size: 10 });
    s += text(160, 140, `${total} s divided by ${p.shots.length} shots = about ${avg} s a shot`, { size: 12, weight: "bold", fill: ACC });
  } else if (v === "animatic") {
    const [x, w] = [20, 280];
    const total = p.shots.reduce((a, b) => a + b, 0);
    const px = (t) => x + (t / total) * w;
    let t = 0;
    p.shots.forEach((d, i) => {
      const x0 = px(t) + 2, x1 = px(t + d) - 2, cx = (x0 + x1) / 2;
      let inner = rect(x0, 96, x1 - x0, 12, { fill: PALE, stroke: "none" });
      if (i === 0) inner += house(cx - 12, 96, 24, 28);
      else inner += circ(cx, 66, 6, { fill: PALE }) + rect(cx - 5, 73, 10, 22, { fill: FILL });
      s += framed(x0, 42, x1 - x0, 66, inner) + text(cx, 34, `${d} s`, { size: 10, weight: "bold", fill: ACC });
      t += d;
    });
    const wave = [];
    for (let i = 0; i <= 70; i++) { const u = i / 70; wave.push([x + u * w, 128 + 6 * Math.sin(u * 37) * Math.sin(u * 5 + 1)]); }
    s += pline(wave, { sw: 1 }) + text(x, 119, "rough sound", { anchor: "start", size: 10 }) + ruler(x, 144, w, 0, total, 2, { unit: "s" });
  } else if (v === "overlaytime") {
    const [x, w] = [30, 260];
    const px = (t) => x + (t / 5) * w;
    s += rect(px(0), 100, px(5) - px(0), 24, { fill: PALE }) + text(px(0) + 6, 116, "shot", { anchor: "start", size: 11 });
    s += rect(px(p.in), 70, px(p.out) - px(p.in), 24, { rx: 4, fill: ACC, fop: 0.25, stroke: ACC, sw: 2 }) + text((px(p.in) + px(p.out)) / 2, 86, "caption", { size: 11, fill: ACC, weight: "bold" });
    s += line(px(p.in), 40, px(p.in), 124, { dash: "3 3", stroke: ACC }) + line(px(p.out), 40, px(p.out), 124, { dash: "3 3", stroke: ACC });
    s += text(px(p.in), 34, `in ${p.in} s`, { size: 11, fill: ACC }) + text(px(p.out), 34, `out ${p.out} s`, { size: 11, fill: ACC });
    s += ruler(x, 136, w, 0, 5, 1, { unit: "s" });
  }
  return s;
}

// Kind 8: curves. Speed against time, from the real easing functions above.
function curveKind(p) {
  let s = "";
  const panel = (x, y, w, h, fn, lab, hot) => {
    const t0 = -0.15, t1 = 1.15, vmax = 1.7;
    const px = (t) => x + ((t - t0) / (t1 - t0)) * w;
    const py = (v) => y + h - (v / vmax) * h;
    let out = line(x, y + h, x + w, y + h) + line(x, y, x, y + h);
    let list;
    if (fn === easeNone) list = [[t0, 0], [0, 0], [0, 1], [1, 1], [1, 0], [t1, 0]];
    else { list = [[t0, 0]]; for (let i = 0; i <= 24; i++) { const t = i / 24; list.push([t, easingSpeed(fn, t)]); } list.push([t1, 0]); }
    out += pline(list.map(([t, v]) => [px(t), py(v)]), { stroke: hot ? ACC : INK, sw: 2.5 });
    out += text(x + w / 2, y - 8, lab, { size: 12, weight: "bold", fill: hot ? ACC : INK });
    out += text(x + w / 2, y + h + 16, "time", { size: 10 }) + text(x - 6, y + h / 2, "speed", { size: 10, tf: `rotate(-90 ${num(x - 6)} ${num(y + h / 2)})` });
    return out;
  };
  s += panel(36, 34, 118, 100, EASINGS[p.eased], "eased (in-out)", true) + panel(190, 34, 118, 100, easeNone, "no easing", false);
  s += text(95, 170, "a gentle hill", { size: 10, fill: ACC }) + text(249, 170, "sharp corners: a jolt", { size: 10 });
  return s;
}

// Kind 9: cards, boards and boxes with short labels.
function cardKind(p) {
  const v = p.v;
  let s = "";
  if (v === "styleframe") {
    s += framed(20, 46, 116, 76, scenery(20, 46, 116, 76), { stroke: ACC, sw: 3 }) + text(78, 140, "target", { size: 13, weight: "bold", fill: ACC });
    for (const y of [14, 68, 122]) { s += rect(196, y, 78, 44, { fill: "#fff" }); s += arrow(192, y + 22, 142, 84 + (y - 68) * 0.35, { head: 7 }); }
  } else if (v === "moodboard") {
    s += rect(76, 6, 168, 168, { rx: 4, fill: PALE });
    const cells = p.cells;
    cells.forEach((c, i) => {
      const x = 86 + (i % 3) * 52, y = 16 + Math.floor(i / 3) * 52;
      if (c === "photo") s += framed(x, y, 44, 44, scenery(x, y, 44, 44), { bg: "#fff" });
      else if (c === "texture") { let h = rect(x, y, 44, 44, { fill: "#fff", stroke: "none" }); for (let k = -44; k < 44; k += 7) h += line(x + k, y + 44, x + k + 44, y, { sw: 1 }); s += framed(x, y, 44, 44, h); }
      else if (c === "word") s += rect(x, y, 44, 44, { fill: "#fff" }) + text(x + 22, y + 27, "cozy", { size: 13, weight: "bold", fill: ACC });
      else s += rect(x, y, 44, 44, { fill: c === "accent" ? ACC : c === "accent-soft" ? "#f0b89c" : c });
    });
  } else if (v === "refboard") {
    p.parts.forEach((part, i) => {
      const fx = 10 + i * 77, fy = 40, fw = 69, fh = 60;
      const bx = fx + fw / 2, by = fy + 38;
      const hot = (k) => (k === part ? { stroke: ACC, sw: 2.5 } : {});
      let bike = circ(bx - 18, by, 12, hot("wheel size")) + circ(bx + 18, by, 12, hot("wheel size"));
      bike += pline([[bx - 18, by], [bx - 2, by], [bx - 8, by - 20], [bx - 18, by]]) + pline([[bx - 2, by], [bx + 12, by - 18], [bx - 8, by - 20]]) + line(bx + 12, by - 18, bx + 18, by);
      bike += line(bx + 12, by - 18, bx + 10, by - 26, hot("handlebars")) + line(bx + 4, by - 26, bx + 16, by - 26, hot("handlebars"));
      bike += line(bx - 14, by - 22, bx - 4, by - 22, part === "seat" ? { stroke: ACC, sw: 4 } : { sw: 3 });
      bike += circ(bx - 2, by, 4, part === "gears" ? { stroke: ACC, sw: 2.5, fill: PALE } : { fill: PALE });
      if (part === "wheel size") bike += arrow(bx + 4, by + 16, bx + 32, by + 16, { color: ACC, both: true, head: 4, sw: 1 });
      s += framed(fx, fy, fw, fh, bike, { bg: "#fff" });
      s += text(fx + fw / 2, fy + fh + 18, part, { size: 11, fill: ACC });
    });
  } else if (v === "lookbible") {
    s += rect(60, 14, 166, 152, { rx: 6, fill: PALE, sw: 2 }) + rect(60, 14, 18, 152, { rx: 4, fill: FILL });
    for (const y of [40, 90, 140]) s += circ(69, y, 4, { fill: "#fff" });
    s += text(150, 98, "Look", { size: 30, weight: "bold", fill: ACC });
    p.tabs.forEach((t, i) => { const y = 18 + i * 30; s += rect(226, y, 80, 26, { rx: 4, fill: i === p.tabs.length - 1 ? "#fff" : FILL, stroke: i === p.tabs.length - 1 ? ACC : INK }) + text(266, y + 17, t, { size: 11, fill: i === p.tabs.length - 1 ? ACC : INK }); });
  } else if (v === "turnaround") {
    const top = 22, u = 16;
    for (const k of ["eyes", "waist", "feet"]) s += line(8, top + BODY[k] * u, 312, top + BODY[k] * u, { stroke: ACC, sw: 1, dash: "4 4", op: 0.8 });
    p.views.forEach(([view, lab], i) => {
      const cx = 46 + i * 76;
      s += person(cx, top, u, { view });
      s += text(cx, 168, lab, { size: 11 });
    });
  } else if (v === "colorkey") {
    p.keys.forEach((k, i) => {
      const x = 10 + i * 61, y = 52;
      const [bg, a, b] = k;
      s += framed(x, y, 56, 40, rect(x, y, 56, 40, { fill: bg, stroke: "none" }) + ell(x + 18, y + 26, 16, 10, { fill: a, stroke: "none" }) + circ(x + 40, y + 14, 8, { fill: b, stroke: "none" }));
      s += text(x + 28, y + 60, String(i + 1), { size: 13, weight: "bold" });
    });
    s += text(160, 36, "one color key per scene", { size: 11 }) + text(160, 140, "scene", { size: 10 });
  } else if (v === "stylelock") {
    for (const [x, y] of [[30, 62], [50, 46], [70, 30]]) s += framed(x, y, 170, 104, scenery(x, y, 170, 104), { bg: "#fff" });
    s += g(rect(186, 10, 116, 70, { fill: "#f8d9c8", stroke: ACC, sw: 1.5 }) + text(244, 38, p.lines[0], { size: 11 }) + text(244, 54, p.lines[1], { size: 11 }), { tf: "rotate(4 244 45)" });
  } else if (v === "refonly") {
    s += framed(60, 14, 200, 112, scenery(60, 14, 200, 112));
    s += g(rect(96, 50, 128, 40, { rx: 4, stroke: ACC, sw: 3 }) + text(160, 78, "REF ONLY", { size: 20, weight: "bold", fill: ACC }), { tf: "rotate(-12 160 70)" });
    s += text(60, 152, "from: (link)", { anchor: "start", size: 13 }) + line(60, 158, 260, 158, { op: 0.5 });
  } else if (v === "licensenote") {
    s += rect(50, 12, 220, 156, { rx: 6, fill: PALE }) + text(160, 34, "License note", { size: 13, weight: "bold" });
    p.fields.forEach((f, i) => { const y = 64 + i * 30; s += text(66, y, `${f}:`, { anchor: "start", size: 12 }) + line(136, y + 2, 252, y + 2, { stroke: ACC, sw: 1.5 }); });
  } else if (v === "approval") {
    const xs = [14, 117, 220];
    p.states.forEach((st, i) => {
      s += framed(xs[i], 30, 86, 60, scenery(xs[i], 30, 86, 60), { dash: i === 0 ? "5 4" : undefined });
      s += text(xs[i] + 43, 112, st, { size: 12, weight: "bold" });
    });
    s += check(160, 138, 1.6, GREEN) + cross(263, 138, 1.2, "#c92a2a");
  } else if (v === "token") {
    s += rect(24, 40, 84, 84, { rx: 4, fill: ACC, stroke: INK }) + rect(24, 124, 84, 24, { fill: "#fff" }) + text(66, 140, p.name, { size: 11, weight: "bold" });
    for (const y of [14, 70, 126]) { s += framed(196, y, 100, 42, rect(196, y + 26, 100, 16, { fill: PALE, stroke: "none" }) + circ(216, y + 16, 7, { fill: ACC, stroke: "none" }) + rect(250, y + 12, 30, 22, { fill: ACC, fop: 0.5, stroke: "none" })); s += arrow(112, 82, 192, y + 21, { color: ACC, head: 7 }); }
  } else if (v === "lut") {
    const grays = ["#444", "#777", "#999", "#bbb", "#e0e0e0"];
    const tint = ["#6b3f2f", "#a05a3c", "#c2784f", "#dd9d72", "#f4cfb2"];
    grays.forEach((c, i) => { s += rect(40 + i * 50, 18, 40, 30, { fill: c }); s += rect(40 + i * 50, 132, 40, 30, { fill: tint[i] }); });
    s += rect(120, 72, 80, 36, { rx: 4, fill: PALE, stroke: ACC, sw: 2 }) + text(160, 96, "LUT", { size: 15, weight: "bold", fill: ACC });
    s += arrow(160, 52, 160, 128, { sw: 2, head: 8 });
    s += text(14, 38, "plain", { anchor: "start", size: 10 }) + text(14, 152, "tinted", { anchor: "start", size: 10 });
  } else if (v === "grade") {
    p.grades.forEach(([bg, a, name], i) => {
      const x = 10 + i * 61, y = 50;
      s += framed(x, y, 56, 40, rect(x, y, 56, 40, { fill: bg, stroke: "none" }) + rect(x, y + 28, 56, 12, { fill: a, stroke: "none", fop: 0.8 }) + circ(x + 40, y + 13, 6, { fill: a, stroke: "none" }));
      s += rect(x + 2, y + 50, 52, 18, { rx: 9, fill: "#fff" }) + text(x + 28, y + 63, name, { size: 10 });
    });
    s += text(160, 34, p.title || "the color script, one look per scene", { size: 11 });
    if (p.arrow) s += arrow(20, 136, 300, 136, { head: 7 }) + text(160, 156, p.arrow, { size: 10 });
  } else if (v === "medium") {
    s += framed(20, 52, 100, 66, scenery(20, 52, 100, 66)) + text(70, 140, "still", { size: 13, weight: "bold" });
    s += rect(146, 46, 160, 78, { fill: INK, stroke: "none" });
    for (let i = 0; i < 4; i++) s += rect(152 + i * 38, 56, 34, 58, { fill: "#fff" }) + path(`M${152 + i * 38} 106q17 -16 34 -4v12h-34z`, { fill: PALE }) + circ(160 + i * 38 + i * 5, 72, 4, { fill: FILL });
    s += circ(226, 85, 16, { fill: ACC, fop: 0.9, stroke: "#fff", sw: 2 }) + poly([[220, 76], [234, 85], [220, 94]], { fill: "#fff", stroke: "none" });
    s += text(226, 144, "video", { size: 13, weight: "bold", fill: ACC });
  } else if (v === "codec") {
    s += rect(30, 76, 80, 50, { rx: 4, fill: PALE, stroke: ACC, sw: 2 }) + text(70, 98, "H.264", { size: 13, weight: "bold", fill: ACC }) + text(70, 114, "web", { size: 11 });
    s += rect(150, 24, 150, 132, { rx: 6, fill: PALE }) + text(225, 86, "ProRes", { size: 16, weight: "bold" }) + text(225, 104, "editing", { size: 12 });
    s += text(70, 146, "small file", { size: 10 }) + text(225, 172, "big file", { size: 10 });
  } else if (v === "textref") {
    s += rect(14, 46, 110, 86, { rx: 4, fill: PALE }) + text(69, 66, "shot s01", { size: 12, weight: "bold" });
    s += line(26, 84, 112, 84, { op: 0.5 }) + line(26, 98, 100, 98, { op: 0.5 }) + text(26, 120, "text_ref", { anchor: "start", size: 10, fill: ACC });
    s += path("M186 14 H286 L306 34 V166 H186 Z", { fill: "#fff" }) + path("M286 14 V34 H306", {}) + text(246, 28, "copy file", { size: 10 });
    for (let i = 0; i < 8; i++) { const y = 46 + i * 15; s += i === 4 ? rect(192, y - 6, 108, 12, { fill: ACC, fop: 0.2, stroke: ACC, sw: 1.5 }) : line(196, y, 290 - (i % 3) * 14, y, { op: 0.5 }); }
    s += arrow(76, 116, 188, 106, { color: ACC, sw: 2, head: 8 });
    s += text(130, 150, p.ref, { size: 10, fill: ACC, weight: "bold" });
  } else if (v === "gradecard") {
    const [x, y] = [14, 34];
    s += framed(x, y, 120, 80, rect(x, y, 120, 80, { fill: "#555", stroke: "none" }) + g(circ(x + 60, y + 30, 26, { fill: ACC, fop: 0.5, stroke: "none" }), { filt: blur(5) }) + poly([[x + 50, y + 34], [x + 70, y + 34], [x + 65, y + 22], [x + 55, y + 22]], { fill: ACC, stroke: "#fff" }) + rect(x, y + 60, 120, 20, { fill: "#777", stroke: "none" }));
    s += rect(x + 4, y + 90, 112, 20, { rx: 10, fill: "#fff" }) + text(x + 60, y + 104, p.name, { size: 11, weight: "bold" });
    p.rows.forEach(([field, token], i) => {
      const ry = 46 + i * 32;
      s += text(150, ry + 4, field, { anchor: "start", size: 11 }) + rect(226, ry - 10, 84, 20, { rx: 3, fill: "#fff", stroke: ACC }) + text(268, ry + 4, token, { size: 10, fill: ACC });
    });
    s += text(160, 22, "one grade: a look made of token names", { size: 11 });
  } else if (v === "container") {
    s += rect(36, 18, 248, 142, { rx: 8, fill: PALE, sw: 2 }) + text(54, 44, ".mp4", { anchor: "start", size: 16, weight: "bold" }) + text(270, 42, "the box", { anchor: "end", size: 10 });
    p.parts.forEach(([lab, sub, acc], i) => {
      const x = 52 + i * 74;
      s += rect(x, 62, 66, 76, { rx: 4, fill: "#fff", stroke: acc ? ACC : INK, sw: acc ? 2 : 1.5 }) + text(x + 33, 96, lab, { size: 12, weight: "bold", fill: acc ? ACC : INK });
      if (sub) s += text(x + 33, 112, sub, { size: 10, fill: acc ? ACC : INK });
    });
  } else if (v === "poster") {
    const [x, y, w, h] = [70, 6, 180, 101];
    s += framed(x, y, w, h, rect(x, y, w, h, { fill: PALE, stroke: "none" }) + person(x + w / 2, y + 16, 34, { upper: true }));
    s += circ(x + w - 26, y + h - 24, 15, { fill: ACC, fop: 0.9, stroke: "#fff", sw: 2 }) + poly([[x + w - 31, y + h - 32], [x + w - 18, y + h - 24], [x + w - 31, y + h - 16]], { fill: "#fff", stroke: "none" });
    for (let i = 0; i < p.frames; i++) s += rect(20 + i * 48, 126, 40, 26, { fill: i === p.pick ? PALE : "#fff" });
    s += ell(40 + p.pick * 48, 139, 28, 19, { stroke: ACC, sw: 2.5 }) + text(160, 172, "one frame from the film, shown first", { size: 10 });
  }
  return s;
}

// Kind 10: words on screen.
/** A stopwatch at (cx, cy) whose hand and shaded slice show secs seconds of one minute. */
function stopwatch(cx, cy, r, secs) {
  const end = 90 - (secs / 60) * 360;
  let s = rect(cx - 6, cy - r - 10, 12, 8, { fill: FILL }) + circ(cx, cy, r, { fill: "#fff", sw: 2 });
  s += path(`M${cx} ${cy} L${num(polar(cx, cy, r - 4, 90)[0])} ${num(polar(cx, cy, r - 4, 90)[1])} ${arcPath(cx, cy, r - 4, 90, end).replace(/^M[^A]*/, "")} Z`, { fill: ACC, fop: 0.35, stroke: "none" });
  return s + line(cx, cy, ...polar(cx, cy, r - 6, end), { stroke: ACC, sw: 2.5 }) + text(cx, cy + 20, `${secs} s`, { size: 14, weight: "bold", fill: ACC });
}
function bubble(x, y, w, h, tx, ty, o = {}) {
  const tailX = Math.min(Math.max(tx, x + 14), x + w - 26);
  return path(`M${num(x + 8)} ${num(y)} H${num(x + w - 8)} Q${num(x + w)} ${num(y)} ${num(x + w)} ${num(y + 8)} V${num(y + h - 8)} Q${num(x + w)} ${num(y + h)} ${num(x + w - 8)} ${num(y + h)} H${num(tailX + 14)} L${num(tx)} ${num(ty)} L${num(tailX)} ${num(y + h)} H${num(x + 8)} Q${num(x)} ${num(y + h)} ${num(x)} ${num(y + h - 8)} V${num(y + 8)} Q${num(x)} ${num(y)} ${num(x + 8)} ${num(y)} Z`, { fill: o.fill || "#fff", stroke: o.stroke || INK, sw: o.sw || 1.5 });
}
function wordsKind(p) {
  const v = p.v;
  let s = "";
  if (v === "reading") {
    s += bubble(16, 26, 176, 76, 50, 128);
    for (let i = 0; i < 6; i++) s += rect(30 + (i % 3) * 54, 40 + Math.floor(i / 3) * 28, 46, 18, { rx: 3, fill: FILL });
    s += stopwatch(256, 70, 34, p.secs);
    s += text(160, 158, `${p.words} words at ${p.wps} a second = ${p.words / p.wps} s`, { size: 13, weight: "bold" });
  } else if (v === "overlay") {
    const pic = "matrix(1 0 0.4 0.5 60 112)", sheet = "matrix(1 0 0.4 0.5 60 30)";
    s += g(rect(0, 0, 180, 100, { fill: PALE, sw: 3 }) + hills(0, 100, 180, 50) + sun(140, 26, 10), { tf: pic });
    s += g(rect(0, 0, 180, 100, { fill: "#fff", fop: 0.5, stroke: ACC, sw: 3, dash: "8 6" }) + bubble(60, 18, 90, 40, 70, 80, { stroke: ACC, sw: 3 }), { tf: sheet });
    s += arrow(296, 54, 296, 118, { color: ACC, sw: 2, head: 8 });
    s += text(8, 46, "clear sheet", { anchor: "start", size: 10, fill: ACC }) + text(8, 58, "with words", { anchor: "start", size: 10, fill: ACC }) + text(8, 140, "picture", { anchor: "start", size: 10 });
    s += text(290, 96, "lies on top", { anchor: "end", size: 10, fill: ACC });
  } else if (v === "types") {
    p.types.forEach((t, i) => {
      const x = 6 + i * 62, y = 50, w = 56, h = 42;
      let inner = rect(x, y, w, h, { fill: PALE, stroke: "none" });
      if (t === "bubble") inner += bubble(x + 6, y + 5, 36, 18, x + 18, y + 34, { stroke: ACC });
      else if (t === "thought") inner += ell(x + 26, y + 15, 18, 10, { fill: "#fff", stroke: ACC, dash: "4 2" }) + circ(x + 16, y + 30, 3, { fill: "#fff", stroke: ACC }) + circ(x + 11, y + 36, 2, { fill: "#fff", stroke: ACC });
      else if (t === "caption") inner += rect(x + 4, y + 28, w - 8, 10, { fill: "#fff", stroke: ACC });
      else if (t === "lower-third") inner += rect(x + 3, y + 26, 30, 9, { fill: ACC, stroke: "none" }) + rect(x + 3, y + 35, 22, 4, { fill: INK, stroke: "none" });
      else inner += text(x + w / 2, y + 26, "TITLE", { size: 13, weight: "bold", fill: ACC });
      s += framed(x, y, w, h, inner);
      s += text(x + w / 2, y + h + 18, t, { size: 10 });
    });
  } else if (v === "speaker") {
    s += person(110, 46, 15);
    s += bubble(150, 14, 120, 44, 117, 58, { stroke: ACC, sw: 2 }) + rect(166, 28, 50, 6, { fill: FILL, stroke: "none" }) + rect(166, 40, 80, 6, { fill: FILL, stroke: "none" });
    s += rect(96, 84, 50, 18, { rx: 3, fill: "#fff", stroke: ACC, sw: 1.5 }) + text(121, 97, "{{id}}", { size: 10, fill: ACC, weight: "bold" }) + text(90, 92, "the name,", { size: 10, anchor: "end" }) + text(90, 104, "as a token", { size: 10, anchor: "end" });
    s += text(230, 120, "the tail points", { size: 10 }) + text(230, 133, "at the mouth", { size: 10 });
  } else if (v === "anchor") {
    let inner = "";
    for (const k of [1, 2]) inner += line(FX + (FW * k) / 3, FY, FX + (FW * k) / 3, FY + FH, { dash: "3 4", op: 0.45 }) + line(FX, FY + (FH * k) / 3, FX + FW, FY + (FH * k) / 3, { dash: "3 4", op: 0.45 });
    inner += person(FX + 186, FY + 52, 13);
    inner += rect(FX + 92, FY + 8, 56, 20, { rx: 3, fill: "#fff", stroke: ACC }) + text(FX + 120, FY + 22, "top-center", { size: 10, fill: ACC });
    inner += rect(FX + 104, FY + 28, 68, 20, { rx: 3, fill: "#fff", stroke: ACC }) + text(FX + 138, FY + 42, "above-left", { size: 10, fill: ACC }) + line(FX + 172, FY + 46, FX + 180, FY + 54, { stroke: ACC });
    inner += rect(FX + 8, FY + 98, 108, 24, { rx: 3, fill: "#fff", stroke: ACC }) + text(FX + 62, FY + 114, "lower-third", { size: 11, fill: ACC });
    s += framed(FX, FY, FW, FH, inner);
    s += text(160, FY + FH + 20, "a three by three grid of places", { size: 11 });
  } else if (v === "balloon") {
    s += person(222, 80, 12);
    s += bubble(36, 14, 152, 52, 212, 86, { stroke: ACC, sw: 2 }) + rect(54, 30, 96, 6, { fill: FILL, stroke: "none" }) + rect(54, 44, 116, 6, { fill: FILL, stroke: "none" });
    s += text(100, 90, "speech balloon", { size: 12, weight: "bold", fill: ACC }) + text(100, 140, "the tail aims", { size: 11 }) + text(100, 154, "at the mouth", { size: 11 });
  } else if (v === "tail") {
    const B = [161, 70], M = [262, 120];
    const tip = [B[0] + p.share * (M[0] - B[0]), B[1] + p.share * (M[1] - B[1])];
    s += person(262, 100, 24, { upper: true });
    s += bubble(30, 18, 150, 52, tip[0], tip[1], { stroke: ACC, sw: 2 }) + rect(48, 34, 96, 6, { fill: FILL, stroke: "none" }) + rect(48, 48, 110, 6, { fill: FILL, stroke: "none" });
    s += line(tip[0], tip[1], M[0] - 4, M[1] - 2, { dash: "2 4", stroke: ACC, sw: 1.5 });
    s += text(30, 104, "it stops a little", { anchor: "start", size: 11, fill: ACC }) + text(30, 118, "past halfway", { anchor: "start", size: 11, fill: ACC }) + text(30, 140, "and aims at the mouth", { anchor: "start", size: 11 });
  } else if (v === "caption") {
    let inner = rect(FX, FY, FW, FH, { fill: PALE, stroke: "none" }) + hills(FX, FY + FH, FW, 60) + sun(FX + 196, FY + 28, 10);
    inner += rect(FX + 56, FY + FH - 40, 128, 32, { rx: 3, fill: "#fff", stroke: ACC, sw: 2 }) + rect(FX + 66, FY + FH - 33, 108, 6, { fill: FILL, stroke: "none" }) + rect(FX + 78, FY + FH - 20, 84, 6, { fill: FILL, stroke: "none" });
    s += framed(FX, FY, FW, FH, inner);
    const [ix, iy] = [308, 30];
    s += poly([[ix - 12, iy - 4], [ix - 6, iy - 4], [ix, iy - 10], [ix, iy + 10], [ix - 6, iy + 4], [ix - 12, iy + 4]], { fill: FILL }) + line(ix - 16, iy + 12, ix + 6, iy - 12, { stroke: ACC, sw: 2.5 });
    s += text(160, FY + FH + 20, "two short lines, bottom center", { size: 11 });
  } else if (v === "vtt") {
    s += path("M40 10 H262 L284 32 V170 H40 Z", { fill: "#fff" }) + path("M262 10 V32 H284");
    s += text(56, 38, "WEBVTT", { anchor: "start", size: 13, weight: "bold", fill: ACC });
    s += text(56, 72, `${p.from} --> ${p.to}`, { anchor: "start", size: 11 }) + text(56, 90, "a line of words", { anchor: "start", size: 11 });
    s += text(56, 120, "(a blank line, then the next one)", { anchor: "start", size: 10, op: 0.7 });
    s += text(56, 154, "SRT writes the time 00:00:01,000", { anchor: "start", size: 10 });
  } else if (v === "cps") {
    const per = Math.ceil(p.chars / 2);
    s += rect(14, 36, 196, 64, { rx: 4, fill: "#fff" });
    for (let i = 0; i < p.chars; i++) s += rect(22 + (i % per) * 11, 46 + Math.floor(i / per) * 24, 9, 16, { rx: 1, fill: FILL, stroke: "none" });
    s += stopwatch(256, 70, 34, p.secs);
    s += text(160, 158, `${p.chars} characters at ${p.cps} a second = ${p.chars / p.cps} s`, { size: 13, weight: "bold" });
  } else if (v === "safe") {
    const [x, y, w, h] = [48, 8, 224, 126];
    s += rect(x, y, w, h, { fill: PALE, sw: 2 });
    for (const [share, c, dash] of [[p.action, INK, "2 3"], [p.words, ACC, "6 3"]]) s += rect(x + w * share, y + h * share, w * (1 - 2 * share), h * (1 - 2 * share), { stroke: c, dash, sw: 1.5 });
    s += rect(x + w * 0.3, y + h * (1 - p.words) - 18, w * 0.4, 12, { fill: ACC, fop: 0.8, stroke: "none" });
    // one corner, z times bigger, so the two boxes can be told apart
    const [ix, iy, iw, ih, z] = [104, 18, 112, 60, 5];
    const [ax, ay, wx, wy] = [ix + z * w * p.action, iy + z * h * p.action, ix + z * w * p.words, iy + z * h * p.words];
    s += rect(ix, iy, iw, ih, { fill: "#fff", sw: 1 }) + path(`M${num(ix + iw)} ${iy} H${ix} V${num(iy + ih)}`, { sw: 3 });
    s += path(`M${num(ax)} ${num(iy + ih)} V${num(ay)} H${num(ix + iw)}`, { dash: "2 3" }) + path(`M${num(wx)} ${num(iy + ih)} V${num(wy)} H${num(ix + iw)}`, { dash: "6 3", stroke: ACC });
    s += text(ax - 2, iy + ih + 13, "action", { anchor: "end", size: 10 }) + text(wx + 2, iy + ih + 13, "words", { anchor: "start", size: 10, fill: ACC });
    s += line(x, 152, x + 18, 152, { dash: "2 3" }) + text(x + 24, 156, `action: ${Math.round(p.action * 1000) / 10}% in`, { anchor: "start", size: 11 });
    s += line(x + 124, 152, x + 142, 152, { dash: "6 3", stroke: ACC }) + text(x + 148, 156, `words: ${Math.round(p.words * 1000) / 10}% in`, { anchor: "start", size: 11, fill: ACC });
    s += text(160, 174, `to scale on 16:9; the white box is one corner, ${z} times bigger`, { size: 10 });
  }
  return s;
}

// Kind 11: tone and color. Gray strips, swatches of one hue, soft and stark faces.
const hex2 = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
function hsl(h, sat, l) {
  const c = (1 - Math.abs(2 * l - 1)) * sat;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, gg, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return `#${hex2((r + m) * 255)}${hex2((gg + m) * 255)}${hex2((b + m) * 255)}`;
}
function toneKind(p) {
  const v = p.v;
  let s = "";
  if (v === "strip") {
    const [x, y, n, bw] = [25, 72, 11, 24.5];
    for (let i = 0; i < n; i++) { const c = hex2((255 * i) / (n - 1)); s += rect(x + i * bw, y, bw, 34, { fill: `#${c}${c}${c}`, stroke: "none" }); }
    s += rect(x, y, n * bw, 34, {});
    const cx = x + bw * (p.at * (n - 1) + 0.5);
    s += ell(cx, y + 17, 30, 26, { stroke: ACC, sw: 3 });
    s += text(cx, y - 30, p.label, { size: 15, weight: "bold", fill: ACC, anchor: p.at === 0 ? "start" : p.at === 1 ? "end" : "middle" }) + text(160, 162, `${p.label}: ${p.part}`, { size: 11 });
    s += text(x, y + 64, "black", { anchor: "start", size: 10 }) + text(x + n * bw, y + 64, "white", { anchor: "end", size: 10 });
  } else if (v === "saturation") {
    p.swatches.forEach(([sat, lab], i) => {
      const x = 24 + i * 100;
      s += rect(x, 36, 72, 72, { rx: 4, fill: hsl(p.hue, sat, 0.5) }) + text(x + 36, 128, lab, { size: 12 });
    });
    s += text(160, 160, "the same color, from gray to bright", { size: 11 });
  } else if (v === "contrast") {
    const face = (fx, bg, skin, ink, lab) => framed(fx, 26, 130, 100, rect(fx, 26, 130, 100, { fill: bg, stroke: "none" }) + person(fx + 65, 40, 34, { skin, cloth: skin, ink, pants: ink }), { stroke: INK }) + text(fx + 65, 146, lab, { size: 11 });
    s += face(20, "#cfcfcf", "#e2e2e2", "#9a9a9a", "low: soft grays") + face(170, "#111", "#fff", "#111", "high: black and white");
  } else if (v === "kelvin") {
    const [x0, x1, y, h] = [30, 290, 66, 30];
    const kx = (k) => x0 + ((k - p.from) / (p.to - p.from)) * (x1 - x0);
    s += rect(x0, y, x1 - x0, h, { fill: hGrad(x0, x1, p.stops.map(([k, c]) => [num4((k - p.from) / (p.to - p.from)), c, 1])) });
    for (const [k, lab] of p.marks) s += line(kx(k), y - 6, kx(k), y + h + 6, { sw: 2 }) + text(kx(k), y - 12, `${k} K`, { size: 11, weight: "bold" }) + text(kx(k), y + h + 20, lab, { size: 10 });
    s += text(x0, 150, "warm", { anchor: "start", size: 11, fill: ACC, weight: "bold" }) + text(x1, 150, "cool", { anchor: "end", size: 11, weight: "bold" }) + text(160, 168, "a bigger number is a bluer light", { size: 10 });
  } else if (v === "gamut") {
    const P = ([x, y]) => [24 + x * 290, 172 - y * 190];
    s += poly(p.locus.map(P), { fill: PALE }) + poly(p.srgb.map(P), { fill: "#fff", stroke: ACC, sw: 2.5 });
    const [tx, ty] = P(p.token);
    s += circ(tx, ty, 4, { fill: ACC, stroke: "none" }) + rect(232, 40, 80, 22, { rx: 3, fill: "#fff", stroke: ACC }) + text(272, 55, p.tokenName, { size: 10, fill: ACC, weight: "bold" }) + arrow(232, 54, tx + 6, ty - 3, { color: ACC, head: 7 });
    s += text(...P([0.3, 0.27]), "sRGB", { size: 13, weight: "bold", fill: ACC }) + text(100, 24, "every color eyes can see", { anchor: "start", size: 10 });
  }
  return s;
}

// Kind 12: shapes to scale. Frame shapes, pixel sizes and scale models.
function scaleKind(p) {
  const v = p.v;
  let s = "";
  if (v === "aspect") {
    const h = 54;
    let x = 8;
    p.ratios.forEach(([wr, hr, lab]) => {
      const r = wr / hr;
      const [w, hh] = r >= 1 ? [h * r, h] : [h, h / r];
      const y = 78 - hh / 2;
      s += rect(x, y, w, hh, { fill: PALE, stroke: ACC, sw: 2 }) + text(x + w / 2, 146, lab, { size: 13, weight: "bold" });
      x += w + 12;
    });
    s += text(160, 168, "drawn to scale", { size: 10 });
  } else if (v === "resolution") {
    const k = 0.07;
    p.sizes.forEach(([w, h], i) => {
      const x = i === 0 ? 24 : 214, y = i === 0 ? 36 : 8;
      s += rect(x, y, w * k, h * k, { fill: PALE, stroke: ACC, sw: 2 }) + text(x + (w * k) / 2, y + h * k + 17, `${w} x ${h}`, { size: 12, weight: "bold" });
      s += text(x + (w * k) / 2, y + h * k + 30, i === 0 ? "lying down" : "standing up", { size: 10 });
    });
  } else if (v === "scenescale") {
    const G = 150;
    s += line(8, G, 312, G);
    s += house(30, G, 100, 110) + text(80, G + 20, p.big, { size: 14, weight: "bold" });
    s += rect(190, G - 18, 110, 18, { fill: PALE }) + house(214, G - 18, 12, 13, { fill: ACC });
    s += rect(236, G - 30, 60, 10, { fill: "#fff" });
    for (let i = 0; i <= 10; i++) s += line(238 + i * 5.6, G - 30, 238 + i * 5.6, G - (i % 5 ? 26 : 23), { sw: 1 });
    s += text(220, G + 20, p.small, { size: 14, weight: "bold", fill: ACC }) + text(266, G - 36, "ruler", { size: 10 });
    s += text(250, 60, "a model house", { size: 10 }) + text(250, 73, "on a table", { size: 10 });
  } else if (v === "figheight") {
    const G = 164, k = 6, rx = 46;
    s += line(rx, G, 312, G);
    s += line(rx, G, rx, G - 25 * k);
    for (let mm = 0; mm <= 25; mm += 5) s += line(rx, G - mm * k, rx - 6, G - mm * k, { sw: 1 }) + text(rx - 9, G - mm * k + 4, `${mm}${mm === 25 ? " mm" : ""}`, { anchor: "end", size: 10 });
    s += text(312, 14, `a person ${p.realCm} cm tall, at two scales`, { anchor: "end", size: 11 });
    p.scales.forEach(([n, cx]) => {
      const mm = modelHeightMm(p.realCm, n);
      s += person(cx, G - mm * k, (mm * k) / 8, { sw: 1, cloth: n === 87 ? "#f8d9c8" : PALE });
      s += line(rx, G - mm * k, cx - 4, G - mm * k, { dash: "3 3", stroke: ACC, op: 0.7 });
      s += text(cx + 22, G - 30, `1:${n}`, { anchor: "start", size: 12, weight: "bold", fill: ACC }) + text(cx + 22, G - 16, `${Math.round(mm)} mm`, { anchor: "start", size: 11 });
    });
  } else if (v === "forced") {
    const G = 150, [lx, ly] = p.lens;
    const [farX, farH, nearX] = [p.farX, p.farH, p.nearX];
    const rayY = (x, ty) => ly + ((ty - ly) * (x - lx)) / (farX - lx);
    const nearBase = rayY(nearX, G);
    const nearH = forcedHeight(farH, nearX - lx, farX - lx);
    s += line(8, G, 312, G);
    s += house(farX - farH * 0.4, G, farH * 0.8, farH) + text(farX, G + 18, "big and far", { size: 11 });
    s += rect(nearX - 12, nearBase, 24, G - nearBase, { fill: PALE }) + house(nearX - nearH * 0.4, nearBase, nearH * 0.8, nearH, { fill: ACC });
    s += line(lx, ly, farX, G - farH, { dash: "4 3", stroke: ACC }) + line(lx, ly, farX, G, { dash: "4 3", stroke: ACC });
    s += text(nearX, G + 18, "small and near", { size: 11, fill: ACC }) + text(nearX + 15, (nearBase + G) / 2 + 10, "on a stand", { anchor: "start", size: 10 });
    s += tripod(lx - 14, ly, G) + camera(lx - 14, ly, 0) + text(160, 14, "both fill the same view lines", { size: 11 });
  } else if (v === "minsize") {
    const [x, y, h] = [44, 14, 150];
    const w = (h * 16) / 9;
    const fh = (h * p.px) / p.frame;
    s += framed(x, y, w, h, rect(x, y + h - 28, w, 28, { fill: PALE, stroke: "none" }) + person(x + 150, y + h - 26 - fh, fh / 8, { sw: 0.8 }));
    s += bracket(x - 8, y, x - 8, y + h, "", { side: 1, color: INK }) + text(x - 16, y + h / 2, `${p.frame} px`, { size: 11, weight: "bold", tf: `rotate(-90 ${x - 16} ${y + h / 2})` });
    s += bracket(x + 164, y + h - 26 - fh, x + 164, y + h - 26, `${p.px} px`, { side: -1, size: 12 });
  }
  return s;
}

// Kind 13: camera moves, as a little diagram plus the frames it makes.
function moveKind(p) {
  const v = p.v;
  let s = "";
  const view = (x, y, w, h, inner, o) => framed(x, y, w, h, inner, o);
  if (v === "pan") {
    s += circ(160, 150, 4, { fill: INK }) + camera(160, 134, 90);
    s += arcArrow(160, 150, 44, 140, 40, { color: ACC, sw: 2.5, head: 9 });
    s += view(16, 16, 120, 70, rect(16, 66, 120, 20, { fill: PALE, stroke: "none" }) + tree(56, 70, 44) + tree(96, 70, 30));
    s += view(184, 16, 120, 70, rect(184, 66, 120, 20, { fill: PALE, stroke: "none" }) + house(222, 70, 46, 46));
    s += text(76, 102, "start", { size: 11 }) + text(244, 102, "end", { size: 11 });
    s += text(212, 140, "turns left to right", { size: 10, fill: ACC, anchor: "start" });
  } else if (v === "tilt") {
    const [cx, cy] = [62, 95];
    const [lx, ly] = lensAt(cx, cy, 0);
    s += circ(cx - 2, cy + 8, 3.5, { fill: INK }) + tripod(cx - 2, cy + 4, 168);
    for (const a of [p.up, p.down]) { const [ex, ey] = polar(lx, ly, (176 - lx) / Math.cos((a * Math.PI) / 180), a); s += line(lx, ly, ex, ey, { dash: "4 4", op: 0.6 }); s += text(lx + 46, ly + (a > 0 ? -30 : 38), a > 0 ? `+${a}` : String(a), { size: 12, weight: "bold", fill: ACC }); }
    s += camera(cx, cy, 0) + arcArrow(cx, cy, 32, -40, 40, { color: ACC, sw: 2.5, both: true, head: 8 });
    const yc = ly - (176 - lx) * Math.tan((p.up * Math.PI) / 180), yf = ly + (176 - lx) * Math.tan((-p.down * Math.PI) / 180);
    s += view(176, yc - 26, 120, 52, rect(176, yc - 26, 120, 14, { fill: PALE, stroke: "none" }) + line(236, yc - 12, 236, yc) + path(`M226 ${num(yc + 8)} L230 ${num(yc)} H242 L246 ${num(yc + 8)} Z`, { fill: ACC, fop: 0.3, stroke: ACC }) + text(282, yc + 20, "2 ceiling", { anchor: "end", size: 10 }));
    let floor = rect(176, yf - 26, 120, 52, { fill: PALE, stroke: "none" });
    for (let i = 0; i < 6; i++) floor += line(176 + i * 24, yf - 26, 166 + i * 28, yf + 26, { op: 0.6 });
    s += view(176, yf - 26, 120, 52, floor + text(290, yf - 12, "1 floor", { anchor: "end", size: 10 }));
  } else if (v === "dolly") {
    const inward = p.dir === "in";
    const G = 120;
    s += line(8, G + 12, 172, G + 12) + camera(40, G - 18, 0) + rect(24, G - 10, 34, 10, { fill: FILL }) + circ(30, G + 5, 6, { fill: PALE }) + circ(52, G + 5, 6, { fill: PALE });
    s += inward ? arrow(70, G - 30, 118, G - 30, { color: ACC, sw: 2.5, head: 9 }) : arrow(118, G - 30, 70, G - 30, { color: ACC, sw: 2.5, head: 9 });
    s += person(150, G + 12 - 64, 8, { view: "side", flip: true });
    s += text(94, G - 40, inward ? "rolls in" : "rolls back", { size: 11, fill: ACC });
    const fx = 196, fw = 112, fh = 62;
    const small = (y) => rect(fx, y + 44, fw, 18, { fill: PALE, stroke: "none" }) + line(fx + 20, y, fx + 30, y + 44, { op: 0.5 }) + line(fx + fw - 20, y, fx + fw - 30, y + 44, { op: 0.5 }) + person(fx + fw / 2, y + 12, 4.4, { sw: 0.8 });
    const big = (y) => person(fx + fw / 2, y + 6, 22);
    const [a, b] = inward ? [small, big] : [big, small];
    s += view(fx, 14, fw, fh, a(14)) + view(fx, 104, fw, fh, b(104));
    s += text(fx - 6, 50, "1", { anchor: "end", size: 12, weight: "bold" }) + text(fx - 6, 140, "2", { anchor: "end", size: 12, weight: "bold" });
    s += arrow(fx + fw / 2, 80, fx + fw / 2, 100, { head: 6 });
  } else if (v === "pedestal") {
    s += rect(48, 160, 44, 7, { fill: FILL }) + rect(66, 30, 8, 130, { fill: PALE });
    s += camera(72, 130, 0, { op: 0.4, dash: "2 2" }) + camera(72, 44, 0);
    s += arrow(40, 130, 40, 44, { color: ACC, sw: 2.5, both: true, head: 8 });
    s += line(86, 44, 186, 44, { dash: "4 4", op: 0.7 }) + line(86, 130, 186, 130, { dash: "4 4", op: 0.7 }) + text(130, 38, "level", { size: 10 }) + text(130, 124, "level", { size: 10 });
    s += view(190, 16, 112, 56, person(246, 22, 22));
    let shoes = rect(190, 136, 112, 20, { fill: PALE, stroke: "none" }) + line(190, 136, 302, 136);
    shoes += path("M218 136 L218 126 Q218 118 228 118 L240 118 L240 136 Z", { fill: INK }) + path("M252 136 L252 118 L264 118 Q274 118 274 126 L274 136 Z", { fill: INK });
    shoes += rect(220, 100, 18, 18, { fill: FILL }) + rect(254, 100, 18, 18, { fill: FILL });
    s += view(190, 102, 112, 56, shoes);
    s += text(246, 86, "2 face", { size: 10 }) + text(246, 172, "1 shoes", { size: 10 });
  } else if (v === "crane") {
    const [px, py, L] = [86, 122, 92];
    s += line(px, py, px, 158, { sw: 4 }) + rect(px - 20, 158, 40, 6, { fill: FILL }) + line(8, 164, 210, 164);
    const arm = (a, o) => { const [ex, ey] = polar(px, py, L, a); const [bx, by] = polar(px, py, 30, a + 180); return line(bx, by, ex, ey, { sw: 3, ...o }) + rect(bx - 6, by - 6, 12, 12, { fill: FILL, ...o }); };
    s += arm(p.low, { op: 0.35 }) + arm(p.high, {});
    s += camera(...polar(px, py, L, p.low), 0, { op: 0.4, dash: "2 2" }) + camera(...polar(px, py, L, p.high), -35);
    s += circ(px, py, 4, { fill: INK }) + arcArrow(px, py, L + 16, p.low, p.high, { color: ACC, sw: 2.5, head: 9 });
    s += view(214, 14, 94, 56, (() => { let r = rect(214, 14, 94, 56, { fill: PALE, stroke: "none" }); for (const [x, y] of [[220, 20], [246, 24], [276, 18], [222, 46], [258, 48], [286, 44]]) r += rect(x, y, 20, 16, { fill: FILL }) + line(x, y + 8, x + 20, y + 8, { op: 0.6 }); return r; })());
    s += view(214, 104, 94, 56, person(261, 110, 22));
    s += text(261, 84, "2 rooftops", { size: 10 }) + text(261, 174, "1 a face", { size: 10 });
  } else if (v === "digitalzoom") {
    const [ax, ay, w, h] = [14, 44, 130, 80];
    const [bx, by, br] = [ax + 82, ay + 34, 7];
    s += view(ax, ay, w, h, rect(ax, ay + 58, w, 22, { fill: PALE, stroke: "none" }) + circ(bx, by, br, { fill: FILL }) + tree(ax + 30, ay + 62, 40));
    const cw = w / 5, ch = h / 5;
    s += rect(bx - cw / 2, by - ch / 2, cw, ch, { stroke: ACC, sw: 2 });
    s += arrow(150, 84, 170, 84, { color: ACC, sw: 2, head: 7 });
    const [cx, cy] = [176, 44];
    let px = "";
    const step = 10;
    for (let i = 0; i < w / step; i++) for (let j = 0; j < h / step; j++) {
      const sx = bx - cw / 2 + ((i + 0.5) * step) / 5, sy = by - ch / 2 + ((j + 0.5) * step) / 5;
      if ((sx - bx) ** 2 + (sy - by) ** 2 <= br * br) px += `M${cx + i * step} ${cy + j * step}h${step}v${step}h-${step}z`;
    }
    s += view(cx, cy, w, h, path(px, { fill: INK, fop: 0.45, stroke: "none" }), { stroke: ACC, sw: 2 });
    s += text(79, 142, "crop a small part", { size: 11 }) + text(241, 142, "stretched: jagged edges", { size: 11, fill: ACC });
  } else if (v === "handheld") {
    let d = "";
    const [x, y, w, h] = [50, 24, 200, 120];
    const wob = (t, k) => 2.2 * Math.sin(t * 0.09 + k);
    for (let t = 0; t <= w; t += 10) d += `${d ? "L" : "M"}${num(x + t)} ${num(y + wob(t, 0))}`;
    for (let t = 0; t <= h; t += 10) d += `L${num(x + w + wob(t, 1))} ${num(y + t)}`;
    for (let t = w; t >= 0; t -= 10) d += `L${num(x + t)} ${num(y + h + wob(t, 2))}`;
    for (let t = h; t >= 0; t -= 10) d += `L${num(x + wob(t, 3))} ${num(y + t)}`;
    s += g(scenery(x + 4, y + 4, w - 8, h - 8), { tf: "rotate(-1.5 150 84)" }) + path(`${d}Z`, { sw: 2 });
    for (const [ax, ay, a] of [[282, 40, 20], [292, 56, -60], [276, 64, 160], [288, 28, 110]]) { const [ex, ey] = polar(ax, ay, 12, a); s += arrow(ax, ay, ex, ey, { color: ACC, head: 5 }); }
    s += text(150, 166, "edges wobble: the camera shakes a little", { size: 11 });
  } else if (v === "locked") {
    const G = 150;
    s += line(8, G, 130, G) + tripod(66, 70, G) + camera(66, 70, 0);
    s += rect(56, 90, 20, 16, { rx: 2, fill: ACC, stroke: ACC }) + path("M60 90 V84 Q66 76 72 84 V90", { stroke: ACC, sw: 2.5 });
    let room = rect(150, 112, 154, 28, { fill: PALE, stroke: "none" }) + rect(170, 54, 36, 30, { fill: "#fff" }) + line(188, 54, 188, 84) + rect(232, 92, 50, 6, { fill: FILL }) + line(238, 98, 238, 112) + line(276, 98, 276, 112) + rect(248, 74, 10, 18, { fill: FILL }) + circ(253, 68, 9, { fill: PALE });
    s += view(150, 40, 154, 100, room);
    s += text(227, 158, "nothing moves", { size: 11 }) + text(66, 170, "locked", { size: 11, fill: ACC });
  } else if (v === "aerial") {
    const G = 160;
    s += line(8, G, 190, G);
    for (const [x, w, h] of [[16, 26, 30], [50, 34, 40], [92, 22, 26], [124, 30, 36], [160, 24, 30]]) s += house(x, G, w, h);
    const [dx, dy] = [70, 46];
    s += line(dx - 26, dy - 6, dx + 26, dy - 6, { sw: 2 }) + ell(dx - 28, dy - 10, 12, 3, { fill: PALE }) + ell(dx + 28, dy - 10, 12, 3, { fill: PALE }) + line(dx - 26, dy - 6, dx - 28, dy - 10) + line(dx + 26, dy - 6, dx + 28, dy - 10);
    s += camera(dx, dy + 4, -20, { s: 0.9 });
    s += arrow(dx + 36, dy + 6, dx + 96, dy + 6, { color: ACC, sw: 2.5, head: 9 }) + text(dx + 66, dy - 2, "flies forward", { size: 10, fill: ACC });
    let roofs = rect(206, 60, 100, 70, { fill: PALE, stroke: "none" });
    for (const [x, y] of [[210, 64], [240, 66], [272, 62], [214, 96], [248, 100], [280, 94]]) roofs += rect(x, y, 22, 22, { fill: FILL }) + line(x, y + 11, x + 22, y + 11, { op: 0.6 });
    s += view(206, 60, 100, 70, roofs) + text(256, 148, "rooftops below", { size: 10 });
  } else if (v === "parallax") {
    const fy = 34, fw = 132, fh = 86;
    const scene = (fx, post, tr) => rect(fx, fy + 62, fw, 24, { fill: PALE, stroke: "none" }) + tree(fx + tr, fy + 64, 34) + rect(fx + post - 7, fy + 6, 14, 80, { fill: FILL, sw: 2 });
    s += view(14, fy, fw, fh, scene(14, p.post, p.tree));
    const shift = (dist) => (p.move * 1) / dist;
    const post2 = p.post - shift(p.near), tree2 = p.tree - shift(p.far);
    s += view(174, fy, fw, fh, rect(174 + p.post - 7, fy + 6, 14, 80, { dash: "3 3", op: 0.4 }) + scene(174, post2, tree2));
    s += arrow(174 + p.post, fy + fh + 12, 174 + post2, fy + fh + 12, { color: ACC, sw: 2.5, head: 7 }) + arrow(174 + p.tree, fy + 28, 174 + tree2, fy + 28, { color: ACC, sw: 2.5, head: 5 });
    s += text(174 + (p.post + post2) / 2, fy + fh + 30, "near post: big jump", { size: 10, fill: ACC }) + text(80, fy + fh + 30, "before", { size: 10 });
    s += text(240 + 24, fy - 10, "far tree: tiny move", { size: 10, fill: ACC });
    s += arrow(40, 18, 120, 18, { head: 6 }) + text(80, 12, "camera slides right", { size: 10 });
  } else if (v === "speed") {
    s += view(30, 18, 260, 132, "");
    p.speeds.forEach(([lab, len], i) => {
      const y = 52 + i * 38;
      s += text(46, y + 4, lab, { anchor: "start", size: 11 });
      if (i === 2) for (let k = 1; k <= 3; k++) s += line(110 - k * 8, y - 6 + k * 3, 110 + len - 20 - k * 10, y - 6 + k * 3, { stroke: ACC, op: 0.5 - k * 0.12, sw: 2 });
      s += arrow(110, y, 110 + len, y, { color: ACC, sw: i === 2 ? 3 : 2, head: 9 });
    });
    s += text(160, 168, "how fast the camera moves", { size: 10 });
  } else if (v === "drift") {
    s += camera(44, 90, 0);
    let wav = "M30 120";
    for (let i = 1; i <= 8; i++) wav += ` Q${30 + i * 4 - 2} ${i % 2 ? 114 : 126} ${30 + i * 4} 120`;
    s += path(wav, { stroke: ACC, sw: 2 }) + arrowHead(63, 120, 0, ACC, 6);
    const content = (x, y) => scenery(x, y, 100, 66);
    s += view(98, 46, 100, 66, content(98, 46)) + view(210, 46, 100, 66, g(content(210, 46), { tf: "translate(3 1.5)" }) + g(content(210, 46), { op: 0.25 }));
    s += text(148, 130, "start", { size: 11 }) + text(260, 130, "a hair later", { size: 11, fill: ACC });
    s += text(44, 146, "slow float", { size: 10 });
  } else if (v === "moves") {
    const [cx, cy] = [150, 96];
    s += camera(cx, cy, 0);
    s += arrow(cx + 22, cy, cx + 82, cy, { color: ACC, sw: 2.5, head: 8 }) + text(cx + 52, cy + 18, "move forward", { size: 11, fill: ACC });
    s += arrow(cx, cy - 16, cx, cy - 58, { color: ACC, sw: 2.5, head: 8 }) + text(cx + 6, cy - 50, "rise", { anchor: "start", size: 11, fill: ACC });
    s += arrow(cx - 18, cy + 14, cx - 54, cy + 44, { color: ACC, sw: 2.5, head: 8 }) + text(cx - 64, cy + 58, "slide", { size: 11, fill: ACC });
    s += path(`M${cx - 30} ${cy - 30} A30 10 0 1 1 ${cx + 26} ${cy - 34}`, { stroke: ACC, sw: 2 }) + arrowHead(cx + 28, cy - 33, -0.6, ACC, 7) + text(cx - 52, cy - 34, "turn", { anchor: "end", size: 11, fill: ACC });
    s += path(`M${cx + 40} ${cy + 56} A60 30 0 0 0 ${cx + 130} ${cy + 20}`, { stroke: ACC, sw: 2, dash: "5 4" }) + arrowHead(cx + 132, cy + 16, -1.2, ACC, 8) + text(cx + 128, cy + 66, "circle", { size: 11, fill: ACC });
    s += text(cx, 172, "five ways a camera can move", { size: 10 });
  }
  return s;
}

// Kind 14: light. Where the light comes from and the shadow it throws.
function lightKind(p) {
  const v = p.v;
  let s = "";
  if (v === "regimes") {
    p.regimes.forEach(([kind, lab], i) => {
      const x = 8 + i * 78, y = 26, w = 70, h = 84, G = y + 66;
      let inner = rect(x, y, w, h, { fill: kind === "lamp" ? INK : "#fff", stroke: "none" }) + rect(x, G, w, h - 66, { fill: kind === "lamp" ? "#555" : PALE, stroke: "none" });
      const post = rect(x + 30, G - 30, 10, 30, { fill: FILL });
      if (kind === "hard") inner += sun(x + 14, y + 14, 6, { fill: ACC, stroke: ACC }) + poly([[x + 30, G], [x + 40, G], [x + 58, G + 12], [x + 48, G + 12]], { fill: INK, stroke: "none" });
      if (kind === "soft") inner += cloud(x + 26, y + 20, 0.8) + g(poly([[x + 28, G], [x + 42, G], [x + 50, G + 10], [x + 36, G + 10]], { fill: INK, fop: 0.5, stroke: "none" }), { filt: blur(2.5) });
      if (kind === "low") inner += sun(x + 8, G - 6, 6, { fill: ACC, stroke: ACC }) + poly([[x + 40, G], [x + 40, G + 6], [x + 70, G + 16], [x + 70, G + 8]], { fill: INK, stroke: "none" }) + line(x, G, x + w, G);
      if (kind === "lamp") inner += g(circ(x + 14, y + 22, 14, { fill: ACC, fop: 0.5, stroke: "none" }), { filt: blur(3) }) + poly([[x + 8, y + 26], [x + 20, y + 26], [x + 17, y + 18], [x + 11, y + 18]], { fill: ACC, stroke: "#fff" }) + line(x + 14, y + 26, x + 14, G, { stroke: "#fff" }) + poly([[x + 40, G], [x + 30, G], [x + 54, G + 14], [x + 66, G + 14]], { fill: "#000", fop: 0.7, stroke: "none" });
      inner += post.replace(`fill="${FILL}"`, `fill="${kind === "lamp" ? "#777" : FILL}"`);
      s += framed(x, y, w, h, inner);
      lab.split("|").forEach((part, k) => { s += text(x + w / 2, y + h + 18 + k * 12, part, { size: 10 }); });
    });
  } else if (v === "practical") {
    let inner = rect(30, 14, 260, 152, { fill: INK, stroke: "none" });
    inner += g(circ(96, 70, 34, { fill: ACC, fop: 0.45, stroke: "none" }), { filt: blur(6) });
    inner += poly([[80, 76], [112, 76], [104, 52], [88, 52]], { fill: ACC, stroke: "#fff" }) + line(96, 76, 96, 120, { stroke: "#fff", sw: 2 }) + rect(80, 120, 32, 6, { fill: "#777", stroke: "#fff" }) + rect(50, 126, 92, 40, { fill: "#555", stroke: "none" });
    for (const [x2, y2] of [[218, 52], [220, 63], [218, 74]]) inner += line(116, 64 + (y2 - 63) * 0.4, x2, y2, { stroke: ACC, sw: 2, dash: "6 4" });
    inner += person(234, 44, 26, { view: "side", flip: true, ink: INK });
    s += framed(30, 14, 260, 152, inner);
    s += text(160, 32, "the lamp is in the shot", { size: 10, fill: "#fff" });
  } else if (v === "rim") {
    const dark = "#2b2b2b";
    let inner = rect(60, 10, 200, 130, { fill: INK, stroke: "none" });
    inner += g(circ(186, 46, 13, { fill: ACC, fop: 0.7, stroke: "none" }), { filt: blur(4) });
    inner += person(160, 40, 30, { upper: true, noFace: true, skin: ACC, cloth: ACC, ink: ACC, sw: 6 });
    inner += person(160, 40, 30, { upper: true, noFace: true, skin: dark, cloth: dark, ink: dark });
    s += framed(60, 10, 200, 130, inner);
    s += text(250, 28, "lamp behind", { size: 10, fill: "#fff", anchor: "end" });
    s += text(160, 160, "a bright edge from a light behind", { size: 11, fill: ACC });
  } else if (v === "sunpos") {
    const [x, y, w, h, G] = [30, 12, 260, 124, 104];
    let inner = rect(x, y, w, h, { fill: p.sky, stroke: "none" }) + rect(x, G, w, y + h - G, { fill: p.ground, stroke: "none" });
    if (p.sun === "low") {
      // the figure is fig px tall; a sun elev degrees up casts a shadow fig / tan(elev) long
      const feet = G + 12, fx = 110, L = p.fig / Math.tan((p.elev * Math.PI) / 180);
      inner += sun(54, G - 9, 9, { fill: ACC, stroke: ACC }) + poly([[fx - 3, feet], [fx + 3, feet], [fx + 3 + L, feet + 3], [fx - 3 + L, feet + 6]], { fill: INK, fop: 0.75, stroke: "none" });
      inner += person(fx, feet - p.fig, p.fig / 8, { sw: 0.8 });
    } else {
      inner += house(196, G + 14, 54, 52, { fill: "#4a5878" }) + rect(204, G - 15, 11, 9, { fill: ACC, stroke: "none" });
      inner += text(70, G - 8, "sun just below", { size: 10, fill: "#fff" });
    }
    s += framed(x, y, w, h, inner) + line(x, G, x + w, G, { sw: 1.5 });
    if (p.sun !== "low") s += circ(70, G + 12, 9, { dash: "3 3", stroke: ACC, sw: 2 });
    s += text(160, y + h + 22, p.label, { size: 11 });
  } else if (v === "dayfornight") {
    const fw = 130, fh = 86, y = 30;
    s += framed(14, y, fw, fh, rect(14, y, fw, fh, { fill: "#fff", stroke: "none" }) + scenery(14, y, fw, fh));
    const night = rect(176, y, fw, fh, { fill: "#26324d", stroke: "none" }) + path(`M174 ${y + fh} Q${176 + fw * 0.25} ${y + fh * 0.45} ${176 + fw * 0.5} ${y + fh * 0.78} T${178 + fw} ${y + fh * 0.67} V${y + fh} Z`, { fill: "#3b4766", stroke: "none" }) + tree(176 + fw * 0.25, y + fh * 0.92, fh * 0.55, { fill: "#4a5878" }) + circ(176 + fw * 0.75, y + fh * 0.28, 8, { fill: PALE, stroke: "none" }) + circ(176 + fw * 0.75 + 4, y + fh * 0.28 - 3, 7, { fill: "#26324d", stroke: "none" });
    s += framed(176, y, fw, fh, night);
    s += arrow(148, y + fh / 2, 172, y + fh / 2, { color: ACC, sw: 2, head: 7 });
    s += text(79, y + fh + 20, "filmed by day", { size: 11 }) + text(241, y + fh + 20, "darker and bluer: night", { size: 11, fill: ACC });
  }
  return s;
}

// ---------- the plan: every glossary id, its kind and its numbers ----------
const SHOT = (top, bottom, label, person) => ["shot", { v: "cut", top, bottom, label, person }];
export const PLAN = {
  // A: how the film looks
  "style-frame": ["card", { v: "styleframe" }],
  "mood-board": ["card", { v: "moodboard", cells: ["photo", "accent", "photo", "texture", "word", INK, FILL, "photo", "accent-soft"] }],
  "reference-board": ["card", { v: "refboard", parts: ["gears", "handlebars", "wheel size", "seat"] }],
  "look-bible": ["card", { v: "lookbible", tabs: ["Characters", "Places", "Colors", "Light", "Never"] }],
  turnaround: ["card", { v: "turnaround", views: [["front", "front"], ["three", "three-quarter"], ["side", "side"], ["back", "back"]] }],
  "color-key": ["card", { v: "colorkey", keys: [[PALE, ACC, "#fff"], [INK, "#f0b89c", ACC], ["#f8d9c8", FILL, ACC], [FILL, "#fff", INK], ["#555", ACC, PALE]] }],
  "style-lock": ["card", { v: "stylelock", lines: ["Keep soft ink", "and warm light."] }],
  "reference-only": ["card", { v: "refonly" }],
  "license-note": ["card", { v: "licensenote", fields: ["Owner", "License", "Allowed", "Link"] }],
  "approval-status": ["card", { v: "approval", states: ["draft", "approved", "rejected"] }],
  // B: the lens
  "focal-length": ["lens", { v: "three", mm: [24, 50, 85], notes: ["whole room, big nose", "normal", "face fills, flat"] }],
  "lens-equivalent": ["lens", { v: "equivalent", eq: 50, big: 50, small: 25 }],
  "angle-of-view": ["lens", { v: "angle", mm: [24, 85] }],
  "crop-factor": ["lens", { v: "crop", crop: 1.5 }],
  aperture: ["focus", { v: "aperture" }],
  "t-stop": ["lens", { v: "tstop" }],
  "focus-distance": ["focus", { v: "distance" }],
  "focal-plane": ["top", { v: "focalplane" }],
  "depth-of-field": ["focus", { v: "dof", left: "middle", right: "all" }],
  "circle-of-confusion": ["focus", { v: "coc" }],
  "hyperfocal-distance": ["focus", { v: "hyperfocal" }],
  bokeh: ["focus", { v: "bokeh" }],
  "tilt-shift": ["lens", { v: "tiltshift" }],
  scheimpflug: ["lens", { v: "scheimpflug" }],
  "miniature-faking": ["focus", { v: "miniature" }],
  "focus-band-position": ["focus", { v: "position", pos: 0.5, height: 0.2 }],
  "focus-band-height": ["focus", { v: "height", heights: [[0.08, "thin bar"], [1 / 3, "a third (0.33)"]] }],
  "blur-falloff": ["focus", { v: "falloff" }],
  "barrel-distortion": ["grid", { k: -0.12, label: "barrel", note: "bows outward" }],
  "pincushion-distortion": ["grid", { k: 0.12, label: "pincushion", note: "pinches inward" }],
  projection: ["cube", { ext: 2.2 }],
  // C: where the camera stands and what the frame holds
  "camera-height": ["side", { v: "height", camX: 92, dimX: 52, fig: { x: 236, h: 120 }, label: "1.6 m", ground: 160 }],
  elevation: ["side", { v: "rays", cam: [96, 80], rays: [20, 0, -20], len: 160, ground: 160 }],
  "high-angle": ["side", { v: "angle", elev: -15, cam: [48, 52], len: 200, fov: 30, fig: { x: 250, h: 48 }, label: "-15" }],
  "low-angle": ["side", { v: "angle", elev: 15, cam: [48, 134], len: 230, fov: 50, fig: { x: 244, h: 118 }, label: "+15", sky: true }],
  "birds-eye-view": ["side", { v: "birdseye", elev: -75 }],
  "top-down": ["side", { v: "topdown" }],
  azimuth: ["top", { v: "azimuth", cam: 45, marks: [[0, "0 front", 0, 6, "middle"], [45, "45", 18, 10, "start"], [90, "90 side", 0, 0, "start"], [180, "180 back", 0, 0, "middle"], [270, "270 side", 0, 0, "end"]], notes: [[232, 101, "(their left)", "start"], [88, 101, "(their right)", "end"]] }],
  "dutch-angle": ["shot", { v: "dutch", roll: 15 }],
  "extreme-close-up": ["shot", { v: "ecu", label: "eyes only, brows cut at the top" }],
  "close-up": SHOT(-0.2, 1.7, "head and top of the shoulders"),
  "medium-close-up": SHOT(-0.2, 1.95, "cut just below the armpits"),
  "medium-shot": SHOT(-0.25, 3.05, "cut at the waist, hands in view"),
  "medium-wide-shot": SHOT(-0.25, 5.0, "cut at mid thigh, belt and holster in", { belt: true, holster: true }),
  "wide-shot": ["shot", { v: "wide", label: "the whole figure, head to feet" }],
  "extreme-wide-shot": ["shot", { v: "extreme-wide", label: "a tiny figure on the road" }],
  "establishing-shot": ["shot", { v: "establishing" }],
  insert: ["shot", { v: "insert" }],
  "two-shot": ["shot", { v: "two" }],
  "over-the-shoulder": ["shot", { v: "ots" }],
  "point-of-view": ["shot", { v: "pov" }],
  headroom: ["shot", { v: "headroom" }],
  "lead-room": ["shot", { v: "leadroom" }],
  "rule-of-thirds": ["shot", { v: "thirds" }],
  eyeline: ["shot", { v: "eyeline" }],
  "rule-180": ["top", { v: "rule180" }],
  "shot-size": ["shot", { v: "sizes", lines: [["eyes", "ECU, eyes"], ["chest", "MCU, chest"], ["waist", "MS, waist"], ["midThigh", "MWS, thighs"], ["feet", "WS, feet"]] }],
  // D: how the camera moves
  pan: ["move", { v: "pan" }],
  tilt: ["move", { v: "tilt", up: 30, down: -30 }],
  "push-in": ["move", { v: "dolly", dir: "in" }],
  "pull-out": ["move", { v: "dolly", dir: "out" }],
  truck: ["top", { v: "truck" }],
  pedestal: ["move", { v: "pedestal" }],
  crane: ["move", { v: "crane", low: -8, high: 48 }],
  orbit: ["top", { v: "orbit", arc: [20, 110] }],
  zoom: ["lens", { v: "zoom", mm: [24, 85] }],
  "digital-zoom": ["move", { v: "digitalzoom" }],
  "rack-focus": ["focus", { v: "rack" }],
  handheld: ["move", { v: "handheld" }],
  "locked-off": ["move", { v: "locked" }],
  aerial: ["move", { v: "aerial" }],
  parallax: ["move", { v: "parallax", post: 96, tree: 52, move: 72, near: 1, far: 9 }],
  "move-speed": ["move", { v: "speed", speeds: [["slow", 40], ["medium", 90], ["fast", 150]] }],
  easing: ["curve", { eased: "in-out" }],
  drift: ["move", { v: "drift" }],
  "camera-move": ["move", { v: "moves" }],
  // E: time and motion
  "frame-rate": ["time", { v: "framerate", frames: 24 }],
  "shutter-angle": ["time", { v: "shutter", fps: 24, angles: [[45, "sharp, choppy"], [180, "normal"], [270, "smeary"]] }],
  "motion-cadence": ["time", { v: "cadence", rows: [["ones", "A B C D E F G H"], ["twos", "A A B B C C D D"]] }],
  "time-scale": ["time", { v: "timescale", clocks: [[0.5, 15, "slow motion"], [1, 30, "real time"], [10, 300, "time-lapse"]] }],
  "time-lapse": ["time", { v: "timelapse", clouds: [50, 100, 150, 200, 250], realMin: 2, screenS: 4 }],
  "speed-ramp": ["time", { v: "ramp", ramp: { low: 0.25, down: 0.28, slow: 0.42, up: 0.6, back: 0.74 } }],
  // F: editing
  "shot-length": ["time", { v: "length", secs: 4 }],
  "average-shot-length": ["time", { v: "asl", shots: [3, 5, 4, 6, 2, 4, 6] }],
  timecode: ["time", { v: "timecode", boxes: [["00", "hours"], ["00", "minutes"], ["05", "seconds"], ["12", "frames"]] }],
  transition: ["time", { v: "transition" }],
  "transition-length": ["time", { v: "translength", at: 2.5, len: 1 }],
  "edit-order": ["time", { v: "editorder", order: [1, 3, 2, 4, 5] }],
  animatic: ["time", { v: "animatic", shots: [3, 5, 2, 4] }],
  runtime: ["time", { v: "runtime", total: 30, shots: [4, 6, 3, 5, 4, 8] }],
  // G: scale and staging
  "scene-scale": ["scale", { v: "scenescale", big: "1:1", small: "1:87" }],
  "figure-height": ["scale", { v: "figheight", realCm: 175, scales: [[160, 120], [87, 220]] }],
  "forced-perspective": ["scale", { v: "forced", lens: [40, 110], nearX: 100, farX: 260, farH: 100 }],
  "min-subject-size": ["scale", { v: "minsize", frame: 1080, px: 216 }],
  blocking: ["top", { v: "blocking", moves: [[90, 46, 140, 92, "A", 1], [240, 44, 186, 92, "B", 2]] }],
  // H: light
  "lighting-regime": ["light", { v: "regimes", regimes: [["hard", "day-hard|sharp shadow"], ["soft", "day-soft|soft shadow"], ["low", "golden-hour|long shadow"], ["lamp", "night-practical|lamp, dark room"]] }],
  "key-light": ["top", { v: "keylight" }],
  "practical-light": ["light", { v: "practical" }],
  "fill-light": ["top", { v: "fill", lamps: [[-45, 11, ACC, 0.3, ["key"]], [45, 7, INK, 0.12, ["fill", "half as bright"]]] }],
  "rim-light": ["light", { v: "rim" }],
  "color-temperature": ["tone", { v: "kelvin", from: 1500, to: 9000, stops: [[1500, "#ff7a1a"], [2000, "#ff8f3a"], [3200, "#ffc183"], [5600, "#fff6ea"], [9000, "#bcd0ff"]], marks: [[2000, "sunrise"], [3200, "lamp"], [5600, "daylight"]] }],
  "golden-hour": ["light", { v: "sunpos", sun: "low", elev: 10, fig: 24, sky: "#fff4e8", ground: PALE, label: "sun 10 degrees up: a shadow over 5 times as long" }],
  "blue-hour": ["light", { v: "sunpos", sun: "below", sky: "#3d5a8a", ground: "#2a3550", label: "a blue sky, a warm window, no shadows" }],
  "day-for-night": ["light", { v: "dayfornight" }],
  // I: color
  "color-script": ["card", { v: "grade", title: "the color script: one look per part, in story order", arrow: "story order", grades: [["#f8d9c8", ACC, "start"], ["#fff", "#f0b89c", "fun"], ["#3d5a8a", PALE, "low point"], [INK, ACC, "last try"], ["#f8d9c8", ACC, "end"]] }],
  grade: ["card", { v: "gradecard", name: "late-night-kitchen", rows: [["key light", "warm-amber"], ["saturation", "sat-low"], ["contrast", "contrast-soft"]] }],
  "design-token": ["card", { v: "token", name: "warm-amber" }],
  saturation: ["tone", { v: "saturation", hue: 17, swatches: [[0.15, "grayish"], [0.55, "normal"], [1, "very bright"]] }],
  contrast: ["tone", { v: "contrast" }],
  lift: ["tone", { v: "strip", at: 0, label: "lift", part: "the shadows" }],
  gamma: ["tone", { v: "strip", at: 0.5, label: "gamma", part: "the mid-tones" }],
  gain: ["tone", { v: "strip", at: 1, label: "gain", part: "the highlights" }],
  lut: ["card", { v: "lut" }],
  // CIE 1931 spectral locus (400 to 700 nm) and the sRGB primaries, in xy
  "color-space": ["tone", { v: "gamut", locus: [[0.1733, 0.0048], [0.144, 0.0297], [0.1241, 0.0578], [0.0913, 0.1327], [0.0454, 0.295], [0.0082, 0.5384], [0.0139, 0.7502], [0.0743, 0.8338], [0.1547, 0.8059], [0.2296, 0.7543], [0.3016, 0.6923], [0.3731, 0.6245], [0.4441, 0.5547], [0.5125, 0.4866], [0.5752, 0.4242], [0.627, 0.3725], [0.6915, 0.3083], [0.7347, 0.2653]], srgb: [[0.64, 0.33], [0.3, 0.6], [0.15, 0.06]], token: [0.47, 0.42], tokenName: "warm-amber" }],
  // J: words on screen
  "reading-speed": ["words", { v: "reading", words: 6, wps: 3, secs: 2 }],
  overlay: ["words", { v: "overlay" }],
  "overlay-type": ["words", { v: "types", types: ["bubble", "thought", "caption", "lower-third", "title"] }],
  "speech-balloon": ["words", { v: "balloon" }],
  "balloon-tail": ["words", { v: "tail", share: 0.55 }],
  caption: ["words", { v: "caption" }],
  "caption-file": ["words", { v: "vtt", from: "00:00:01.000", to: "00:00:03.000" }],
  "characters-per-second": ["words", { v: "cps", chars: 34, cps: 17, secs: 2 }],
  "title-safe": ["words", { v: "safe", action: 0.035, words: 0.05 }],
  speaker: ["words", { v: "speaker" }],
  "overlay-anchor": ["words", { v: "anchor" }],
  "overlay-time": ["time", { v: "overlaytime", in: 0.5, out: 3.5 }],
  "text-ref": ["card", { v: "textref", ref: "#s01-caption-1" }],
  // K: the finished file
  resolution: ["scale", { v: "resolution", sizes: [[1920, 1080], [1080, 1920]] }],
  "aspect-ratio": ["scale", { v: "aspect", ratios: [[16, 9, "16:9"], [9, 16, "9:16"], [2.39, 1, "2.39:1"]] }],
  medium: ["card", { v: "medium" }],
  codec: ["card", { v: "codec" }],
  container: ["card", { v: "container", parts: [["video", "H.264", true], ["sound", "", false], ["details", "name, length", false]] }],
  "poster-frame": ["card", { v: "poster", frames: 6, pick: 3 }],
};

/** The drawing kinds; PLAN names one of these for each id. */
export const KINDS = { side: sideView, top: topView, shot: shotFrame, focus: focusKind, lens: lensKind, grid: distortGrid, cube: projectionKind, time: timeKind, curve: curveKind, card: cardKind, words: wordsKind, tone: toneKind, scale: scaleKind, move: moveKind, light: lightKind };

/** Every id this file can draw. */
export const SKETCH_IDS = Object.keys(PLAN);

/** The SVG text for one glossary entry. term is terms[id] from film-terms.v1.json. */
export function sketchSvg(id, term) {
  const plan = PLAN[id];
  if (!plan) throw new Error(`film-sketches: no drawing for "${id}". Fix: add a line for "${id}" to PLAN in scripts/film-sketches.mjs.`);
  if (!term || typeof term.name !== "string" || typeof term.sketch_shows !== "string") throw new Error(`film-sketches: the entry for "${id}" needs a name and a sketch_shows line.`);
  DEFS = [];
  NEXT = 0;
  PREFIX = id.replace(/[^a-z0-9-]/gi, "");
  const [kind, params] = plan;
  const body = KINDS[kind](params);
  const defs = DEFS.length ? `<defs>${DEFS.join("")}</defs>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d"><title id="t">${escapeXml(term.name)}</title><desc id="d">${escapeXml(term.sketch_shows)}</desc>${defs}<rect width="${W}" height="${H}" fill="#fff"/><g fill="none" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" font-family="sans-serif">${body}</g></svg>\n`;
}
