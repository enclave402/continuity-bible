// What this is: the balloon drawer. It places each balloon beside its speaker's face and draws its shape and tail in SVG.
// Why it exists: a balloon placed by hand lands anywhere. A speech tail must point at the mouth and a thought trail at the
//   head, and no balloon may cover a face (continuity bible findings ehk-14, ehk-15, ehk-10).
// How to use it: load it as a module on a page whose panels hold balloons. The picture needs its speaker in
//   site-src/speaker-anchors.json; the build writes that onto the <img> as data-speakers.
// Next step: run node scripts/check-balloons.mjs (add --browser to measure the drawn tails).
//
// The rules, in order (design/canon/entries.json "balloon-points-at-speaker"):
//  1. Find the speaker's mouth (speech) or head (thought) and face box on the picture as it is cropped on screen.
//  2. Place the balloon in the free space nearest that point: above the face first, then upper left, upper right, left,
//     right. Cover as little of the face and the caption as the crop allows (the face counts double), always inside the panel. Above and to the left wins a tie,
//     because a reader reads top to bottom, left to right.
//  3. Speech: one tapered tail from the balloon's edge toward the mouth. It stops at 55% of the gap (50-60% rule).
//  4. Thought: no tail. Three circles that shrink toward the head, the last at 60% of the gap, and none on the face.
//  5. No anchor for the speaker: leave the CSS fallback in place (the check fails that page).
// A balloon may ask for a side with data-place="above|left|right|upper-left|upper-right".

const SVGNS = 'http://www.w3.org/2000/svg'
const TIP = 0.55 // speech tail length, as a share of the gap from balloon edge to mouth
const TRAIL = [[0.16, 1], [0.37, 0.66], [0.6, 0.42]] // thought trail: [share of the gap, radius as a share of the first]

// A small repeatable random, so the same words always draw the same cloud.
function seeded (text) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296
}

// Where a point of the master picture lands inside the panel, given object-fit: cover and object-position.
function mapper (img, panel) {
  const p = panel.getBoundingClientRect()
  const r = img.getBoundingClientRect()
  const iw = img.naturalWidth || +img.getAttribute('width')
  const ih = img.naturalHeight || +img.getAttribute('height')
  const s = Math.max(r.width / iw, r.height / ih)
  const [px, py] = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100)
  const ox = r.left - p.left + (r.width - iw * s) * (Number.isNaN(px) ? 0.5 : px)
  const oy = r.top - p.top + (r.height - ih * s) * (Number.isNaN(py) ? 0.5 : py)
  return ([x, y]) => ({ x: ox + x * iw * s, y: oy + y * ih * s })
}

const area = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0))
const box = (cx, cy, rx, ry) => ({ x0: cx - rx, y0: cy - ry, x1: cx + rx, y1: cy + ry })

// Pick the balloon's centre: the free spot nearest the anchor (rule 2).
function place (want, rx, ry, face, anchor, blocked, W, H, gap) {
  const m = 8 + Math.min(rx, ry) * 0.3 // the cloud's puffs and the tail's join reach past the oval; keep them inside the panel
  const spots = {
    above: [anchor.x, face.y0 - gap - ry],
    'upper-left': [face.x0 - gap - rx, face.y0 - ry * 0.3],
    'upper-right': [face.x1 + gap + rx, face.y0 - ry * 0.3],
    left: [face.x0 - gap - rx, (face.y0 + face.y1) / 2],
    right: [face.x1 + gap + rx, (face.y0 + face.y1) / 2],
  }
  const order = want && spots[want] ? [want] : Object.keys(spots)
  let best = null
  order.forEach((k, i) => {
    let [cx, cy] = spots[k]
    const ncx = Math.min(Math.max(cx, rx + m), W - rx - m)
    const ncy = Math.min(Math.max(cy, ry + m), H - ry - m)
    const moved = Math.hypot(ncx - cx, ncy - cy)
    cx = ncx; cy = ncy
    const b = box(cx, cy, rx, ry)
    // covering the face or the caption costs the most; then distance from the anchor, then being pushed by the panel edge
    const covered = area(b, face) * 4 + blocked.reduce((t, x) => t + area(b, x), 0) * 2
    const score = covered + Math.hypot(cx - anchor.x, cy - anchor.y) + moved * 2 + i * 4
    if (!best || score < best.score) best = { cx, cy, score, side: k, hits: area(b, face) > 0 }
  })
  return best
}

// The point on an ellipse in the direction of a target.
function edge (cx, cy, rx, ry, t) {
  const a = Math.atan2((t.y - cy) / ry, (t.x - cx) / rx)
  return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a), a }
}

const f = (n) => n.toFixed(1)

// Where a line from p to q first enters a box, as a share of the line (1 when it never does). Liang-Barsky.
function entry (p, q, b) {
  const dx = q.x - p.x, dy = q.y - p.y
  let t0 = 0, t1 = 1
  for (const [pp, qq] of [[-dx, p.x - b.x0], [dx, b.x1 - p.x], [-dy, p.y - b.y0], [dy, b.y1 - p.y]]) {
    if (pp === 0) { if (qq < 0) return 1; continue }
    const t = qq / pp
    if (pp < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t)
    if (t0 > t1) return 1
  }
  return t0
}

function speechPath (cx, cy, rx, ry, target) {
  // body: an ellipse, drawn as two arcs
  const body = `M${f(cx - rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 1 ${f(cx + rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 1 ${f(cx - rx)} ${f(cy)}Z`
  // tail: a tapered wedge from just inside the edge, bent a little, ending at 55% of the gap
  // the tip is measured from the balloon's true edge; the base starts a little inside it so the join is hidden
  const out = edge(cx, cy, rx, ry, target)
  const tip = { x: out.x + (target.x - out.x) * TIP, y: out.y + (target.y - out.y) * TIP }
  const e = edge(cx, cy, rx * 0.86, ry * 0.86, target)
  const half = Math.max(7, Math.min(14, Math.min(rx, ry) * 0.32))
  const nx = -Math.sin(e.a), ny = Math.cos(e.a)
  const l = { x: e.x + nx * half, y: e.y + ny * half }
  const r = { x: e.x - nx * half, y: e.y - ny * half }
  const bend = 0.18 * Math.hypot(tip.x - e.x, tip.y - e.y)
  const mid = (p) => ({ x: (p.x + tip.x) / 2 + nx * bend, y: (p.y + tip.y) / 2 + ny * bend })
  const ml = mid(l), mr = mid(r)
  const tail = `M${f(l.x)} ${f(l.y)}Q${f(ml.x)} ${f(ml.y)} ${f(tip.x)} ${f(tip.y)}Q${f(mr.x)} ${f(mr.y)} ${f(r.x)} ${f(r.y)}Z`
  return { shapes: [body, tail], tip }
}

function thoughtPath (cx, cy, rx, ry, target, rand, face) {
  // body: a cloud of uneven puffs around an ellipse
  const per = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)))
  const n = Math.max(8, Math.min(14, Math.round(per / (Math.min(rx, ry) * 0.62 + 16))))
  const step = (2 * Math.PI) / n
  const pts = []
  for (let i = 0; i < n; i++) {
    const a = i * step + (rand() - 0.5) * step * 0.45
    pts.push({ x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) })
  }
  let d = `M${f(pts[0].x)} ${f(pts[0].y)}`
  for (let i = 0; i < n; i++) {
    const p = pts[(i + 1) % n], q = pts[i]
    const r = (Math.hypot(p.x - q.x, p.y - q.y) / 2) * (1.02 + rand() * 0.3)
    d += `A${f(r)} ${f(r)} 0 0 1 ${f(p.x)} ${f(p.y)}`
  }
  d += 'Z'
  // trail: three circles shrinking toward the head
  const e = edge(cx, cy, rx * 1.08, ry * 1.08, target)
  const r1 = Math.max(6, Math.min(12, Math.min(rx, ry) * 0.2))
  const shapes = [d]
  let last = { x: e.x, y: e.y }
  // the trail never enters the face: when the face is nearer than 60% of the gap, the whole trail shrinks to fit before it
  const full = Math.hypot(target.x - e.x, target.y - e.y) || 1
  const stop = entry(e, target, face) * full
  const lastShare = TRAIL[TRAIL.length - 1][0]
  const reach = Math.min(lastShare * full, stop - 3)
  // three circles always: in a tight spot they shrink to fit the room before the face, never fewer than three
  const size = Math.max(2.5, Math.min(r1, reach / 4.4))
  for (const [t, k] of reach > 8 ? TRAIL : []) { // no room at all: no trail, and the check reports the balloon on the face
    const r = size * k
    const dist = (t / lastShare) * (reach - r)
    const x = e.x + (target.x - e.x) * dist / full, y = e.y + (target.y - e.y) * dist / full
    shapes.push(`M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`)
    last = { x, y }
  }
  return { shapes, tip: last }
}

function draw (balloon) {
  const panel = balloon.closest('[data-part="panel"]')
  const img = panel && panel.querySelector('img[data-speakers]')
  const who = balloon.dataset.speaker
  let anchors
  try { anchors = img && JSON.parse(img.dataset.speakers)[who] } catch { anchors = null }
  panel?.querySelector(`svg[data-balloon-art="${balloon.dataset.balloonId}"]`)?.remove()
  if (!anchors || !img.complete || !panel.clientWidth) { balloon.removeAttribute('data-drawn'); return }

  const at = mapper(img, panel)
  const W = panel.clientWidth, H = panel.clientHeight
  const thought = balloon.dataset.kind === 'thought'
  const target = at(thought ? anchors.head : anchors.mouth)
  const a = at([anchors.face[0], anchors.face[1]]), b = at([anchors.face[2], anchors.face[3]])
  const face = { x0: a.x, y0: a.y, x1: b.x, y1: b.y }

  // the words' own box sets the balloon's size (wrapped to a short measure by the CSS); the oval is a little wider than the words
  balloon.setAttribute('data-drawn', '')
  const range = document.createRange()
  range.selectNodeContents(balloon)
  const tr = range.getBoundingClientRect()
  const rx = tr.width / 2 * 1.2 + 10, ry = tr.height / 2 * 1.5 + 8
  const p = panel.getBoundingClientRect()
  const blocked = [...panel.querySelectorAll('[data-part="caption"], [data-part="orb"]')].map((n) => {
    const r = n.getBoundingClientRect()
    return { x0: r.left - p.left, y0: r.top - p.top, x1: r.right - p.left, y1: r.bottom - p.top }
  })
  const gap = Math.max(14, Math.min(48, W * 0.04))
  // a thought balloon keeps more room, so its trail of circles fits between it and the head
  const spot = place(balloon.dataset.place, rx, ry, face, target, blocked, W, H, thought ? gap * 2 : gap)

  // put the words at the balloon's centre
  const br = balloon.getBoundingClientRect()
  balloon.style.left = `${spot.cx - br.width / 2}px`
  balloon.style.top = `${spot.cy - br.height / 2}px`
  balloon.style.right = 'auto'
  balloon.style.marginInline = '0'

  const css = getComputedStyle(balloon)
  const fill = css.getPropertyValue('--balloon-fill').trim()
  const ink = css.getPropertyValue('--balloon-edge').trim()
  const line = parseFloat(css.getPropertyValue('--balloon-line')) || 3
  const { shapes, tip } = thought ? thoughtPath(spot.cx, spot.cy, rx, ry, target, seeded(balloon.textContent), face) : speechPath(spot.cx, spot.cy, rx, ry, target)

  const svg = document.createElementNS(SVGNS, 'svg')
  svg.setAttribute('class', 'balloon-art')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('data-balloon-art', balloon.dataset.balloonId)
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
  // geometry for the browser check: the target, the tip and whether the balloon had to sit on the face
  svg.dataset.target = `${f(target.x)},${f(target.y)}`
  svg.dataset.tip = `${f(tip.x)},${f(tip.y)}`
  svg.dataset.edge = (() => { const e = edge(spot.cx, spot.cy, rx, ry, target); return `${f(e.x)},${f(e.y)}` })()
  svg.dataset.overFace = String(spot.hits)
  // outline layer under a fill layer: the union of body and tail reads as one shape with one clean edge
  for (const [paint, width] of [[ink, line * 2], [fill, 0]]) {
    const g = document.createElementNS(SVGNS, 'g')
    g.setAttribute('fill', paint)
    if (width) { g.setAttribute('stroke', paint); g.setAttribute('stroke-width', width); g.setAttribute('stroke-linejoin', 'round') }
    for (const d of shapes) { const path = document.createElementNS(SVGNS, 'path'); path.setAttribute('d', d); g.append(path) }
    svg.append(g)
  }
  balloon.before(svg)
}

let n = 0
const all = () => document.querySelectorAll('[data-part="panel"] [data-part="balloon"]')
function drawAll () { for (const b of all()) draw(b) }
for (const b of all()) {
  b.dataset.balloonId ||= String(++n)
  const img = b.closest('[data-part="panel"]').querySelector('img')
  img?.addEventListener('load', () => draw(b))
  new ResizeObserver(() => draw(b)).observe(b.closest('[data-part="panel"]'))
}
document.fonts?.ready.then(drawAll)
drawAll()
