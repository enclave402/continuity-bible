#!/usr/bin/env node
// What this is: the reference balloon check, copied from relator-app's check for the bible. It fails a balloon that cannot point at its speaker, and with --browser it measures the drawn tails.
// Why it exists: balloons were placed by hand and landed anywhere. A speech tail must point at the mouth, a thought trail
//   at the head, and no balloon may sit on a face (docs/3-reference/BALLOON-RULES.md; findings ehk-14, ehk-15, ehk-10).
// How to use it: node examples/balloons/check-balloons.mjs --dir examples/balloons (static). Add --browser --url http://127.0.0.1:8463 to load
//   each page at 390 and 1440 wide and measure; add --shots <folder> to save a crop of every panel as proof.
// Next step: a FAIL names the page, the speaker and the fix. Anchors live in speaker-anchors.json beside the site folder.
// Folder: --dir <folder> (default: this folder). The folder holds speaker-anchors.json and site/.
//
// Static rules, on every built page in site/:
//  1. A balloon inside a panel whose picture has a slot must name a data-speaker.
//  2. That slot must have that speaker in speaker-anchors.json (mouth, head, face, each inside 0..1, the mouth
//     and head inside the face box widened by a quarter).
//  3. The page must load js/components/balloon.js.
// Browser rules (site/js/components/balloon.js writes the geometry on its SVG):
//  4. Every such balloon is drawn (its SVG exists).
//  5. Speech: the tail tip sits 50-60% of the way from the balloon's edge to the mouth.
//  6. Thought: the last trail circle sits outside the face box.
//  7. The balloon covers at most 15% of the face box.
// --self-test feeds a broken page and broken anchors and passes only if the check fails each by name.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(process.argv.includes('--dir') ? process.argv[process.argv.indexOf('--dir') + 1] : path.dirname(fileURLToPath(import.meta.url)))
const argv = process.argv.slice(2)
const arg = (n, d) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : d)
const ANCHORS = JSON.parse(fs.readFileSync(path.join(ROOT, 'speaker-anchors.json'), 'utf8')).slots

const inUnit = (a) => Array.isArray(a) && a.every((v) => typeof v === 'number' && v >= 0 && v <= 1)
function widened ([x0, y0, x1, y1]) { const w = (x1 - x0) / 4, h = (y1 - y0) / 4; return [x0 - w, y0 - h, x1 + w, y1 + h] }
const inside = ([x, y], [x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1

export function checkAnchors (anchors) {
  const bad = []
  for (const [slot, speakers] of Object.entries(anchors)) {
    for (const [who, a] of Object.entries(speakers)) {
      const where = `speaker-anchors.json ${slot}.${who}`
      if (!inUnit(a.mouth) || a.mouth.length !== 2) bad.push(`${where}: mouth must be [x, y] between 0 and 1`)
      if (!inUnit(a.head) || a.head.length !== 2) bad.push(`${where}: head must be [x, y] between 0 and 1`)
      if (!inUnit(a.face) || a.face.length !== 4 || a.face[0] >= a.face[2] || a.face[1] >= a.face[3]) bad.push(`${where}: face must be [x0, y0, x1, y1] between 0 and 1`)
      else {
        if (inUnit(a.mouth) && !inside(a.mouth, widened(a.face))) bad.push(`${where}: the mouth is outside the face box; measure both on the same picture`)
        if (inUnit(a.head) && !inside(a.head, widened(a.face))) bad.push(`${where}: the head is outside the face box; measure both on the same picture`)
      }
    }
  }
  return bad
}

// The balloons of one built page: each one's speaker and the slot of the picture in its panel.
export function checkPage (name, html, anchors) {
  const bad = []
  const panels = html.split(/<figure\b/).slice(1).map((s) => s.split(/<\/figure>/)[0])
  let any = false
  for (const p of panels) {
    if (!/data-part="panel"/.test(p.slice(0, 300))) continue
    const slot = (p.match(/<img[^>]*data-slot="([^"]+)"/) || [])[1]
    for (const m of p.matchAll(/<p[^>]*data-part="balloon"[^>]*>/g)) {
      if (!slot) continue
      any = true
      const who = (m[0].match(/data-speaker="([^"]+)"/) || [])[1]
      if (!who) { bad.push(Object.assign(`${name}: a balloon on ${slot} has no data-speaker. Fix: name the speaker's id from character-registry.json`, { key: `${name}|${slot}|no-speaker` })); continue }
      if (!anchors[slot]?.[who]) bad.push(Object.assign(`${name}: ${who} on ${slot} has no anchors. Fix: add mouth, head and face for ${who} under ${slot} in speaker-anchors.json`, { key: `${name}|${slot}|no-anchors` }))
    }
  }
  if (any && !/src="js\/components\/balloon\.js(\?v=[0-9a-f]+)?"/.test(html)) bad.push(Object.assign(`${name}: has balloons on pictures but does not load js/components/balloon.js. Fix: add <script type="module" src="js/components/balloon.js"></script>`, { key: `${name}||no-script` }))
  return bad
}

function staticRun () {
  const bad = checkAnchors(ANCHORS)
  const dir = path.join(ROOT, 'site')
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.html'))) bad.push(...checkPage(f, fs.readFileSync(path.join(dir, f), 'utf8'), ANCHORS))
  return bad
}

function selfTest () {
  const broken = '<figure data-part="panel"><img data-slot="example-panel-picture" src="x"><p data-part="balloon" data-kind="speech" data-speaker="nobody">Hi</p></figure>'
  const cases = [
    ['missing anchors', checkPage('t.html', broken, ANCHORS).some((b) => b.includes('nobody on example-panel-picture has no anchors'))],
    ['missing script', checkPage('t.html', broken, ANCHORS).some((b) => b.includes('does not load js/components/balloon.js'))],
    ['missing speaker', checkPage('t.html', broken.replace(' data-speaker="nobody"', ''), ANCHORS).some((b) => b.includes('has no data-speaker'))],
    ['mouth off the face', checkAnchors({ s: { a: { mouth: [0.9, 0.9], head: [0.5, 0.1], face: [0.4, 0.05, 0.6, 0.2] } } }).some((b) => b.includes('mouth is outside'))],
    ['point out of range', checkAnchors({ s: { a: { mouth: [1.5, 0.1], head: [0.5, 0.1], face: [0.4, 0.05, 0.6, 0.2] } } }).some((b) => b.includes('mouth must be'))],
    ['good page passes', checkPage('t.html', broken.replace('nobody', 'arjin') + '<script type="module" src="js/components/balloon.js"></script>', ANCHORS).length === 0],
  ]
  for (const [what, ok] of cases) console.log(`${ok ? 'ok  ' : 'FAIL'} self-test: ${what}`)
  return cases.every(([, ok]) => ok)
}

async function browserRun (base, shots) {
  const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
  const pages = fs.readdirSync(path.join(ROOT, 'site')).filter((f) => f.endsWith('.html') && /src="js\/components\/balloon\.js(\?v=[0-9a-f]+)?"/.test(fs.readFileSync(path.join(ROOT, 'site', f), 'utf8')))
  const bad = []
  const browser = await chromium.launch()
  if (shots) fs.mkdirSync(shots, { recursive: true })
  for (const [label, vp] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1440, height: 900 }]]) {
    const page = await browser.newPage({ viewport: vp, deviceScaleFactor: shots ? 2 : 1 })
    for (const f of pages) {
      await page.goto(`${base.replace(/\/$/, '')}/${f}`, { waitUntil: 'networkidle' })
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(300)
      // open sections the visitor opens later (the self-read reads), so their balloons are measured too
      await page.evaluate(async () => {
        for (const el of document.querySelectorAll('[hidden]')) if (el.querySelector('[data-part="balloon"]')) el.hidden = false
        // lazy pictures load only near the screen; load the balloon pictures now so their balloons draw
        const imgs = [...document.querySelectorAll('[data-part="panel"] img[data-speakers]')]
        for (const i of imgs) i.loading = 'eager'
        await Promise.all(imgs.map((i) => i.decode().catch(() => {})))
      })
      await page.waitForTimeout(400)
      const found = await page.evaluate(() => [...document.querySelectorAll('[data-part="panel"] [data-part="balloon"]')].map((b) => {
        const panel = b.closest('[data-part="panel"]')
        const svg = panel.querySelector(`svg[data-balloon-art="${b.dataset.balloonId}"]`)
        const pr = panel.getBoundingClientRect(), br = b.getBoundingClientRect()
        const img = panel.querySelector('img[data-speakers]')
        let face = null
        if (img && svg) {
          const a = JSON.parse(img.dataset.speakers)[b.dataset.speaker]
          // the same cover mapping the drawer uses
          const r = img.getBoundingClientRect(), iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(r.width / iw, r.height / ih)
          const [px, py] = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100)
          const ox = r.left - pr.left + (r.width - iw * s) * px, oy = r.top - pr.top + (r.height - ih * s) * py
          face = [ox + a.face[0] * iw * s, oy + a.face[1] * ih * s, ox + a.face[2] * iw * s, oy + a.face[3] * ih * s]
        }
        const pt = (v) => (v ? v.split(',').map(Number) : null)
        return { who: b.dataset.speaker, kind: b.dataset.kind, drawn: !!svg, tip: pt(svg?.dataset.tip), target: pt(svg?.dataset.target), edge: pt(svg?.dataset.edge), face,
          words: [br.left - pr.left, br.top - pr.top, br.right - pr.left, br.bottom - pr.top], panelTop: pr.top + scrollY, panelH: pr.height }
      }))
      for (const [i, g] of found.entries()) {
        const where = `${f} @${label} ${g.who}`
        if (!g.panelH) { console.log(`${where}: hidden until the visitor opens it; not measured`); continue }
        if (!g.drawn) { bad.push(`${where}: the balloon was not drawn. Fix: check its anchors and that the picture loads`); continue }
        const gap = Math.hypot(g.target[0] - g.edge[0], g.target[1] - g.edge[1])
        const got = Math.hypot(g.tip[0] - g.edge[0], g.tip[1] - g.edge[1]) / (gap || 1)
        if (g.kind !== 'thought' && (got < 0.45 || got > 0.65)) bad.push(`${where}: the tail ends at ${(got * 100).toFixed(0)}% of the gap (rule 50-60%)`)
        const [x0, y0, x1, y1] = g.face
        if (g.kind === 'thought' && g.tip[0] > x0 && g.tip[0] < x1 && g.tip[1] > y0 && g.tip[1] < y1) bad.push(`${where}: the thought trail ends on the face`)
        const [a0, b0, a1, b1] = g.words
        const cover = Math.max(0, Math.min(a1, x1) - Math.max(a0, x0)) * Math.max(0, Math.min(b1, y1) - Math.max(b0, y0)) / ((x1 - x0) * (y1 - y0))
        if (cover > 0.15) bad.push(`${where}: the balloon's words cover ${(cover * 100).toFixed(0)}% of the face (max 15%)`)
        console.log(`${where}: ${g.kind}, ${g.kind === 'thought' ? 'trail clear of the face' : `tail at ${(got * 100).toFixed(0)}% of the gap`}, face covered ${(cover * 100).toFixed(0)}%`)
        if (shots) await page.screenshot({ path: path.join(shots, `balloon-${f.replace('.html', '')}-${label}-${i + 1}.jpg`), type: 'jpeg', quality: 82, fullPage: true, clip: { x: 0, y: g.panelTop, width: vp.width, height: Math.min(g.panelH, vp.height) } })
      }
    }
    await page.close()
  }
  await browser.close()
  return bad
}

let bad
if (argv.includes('--self-test')) process.exit(selfTest() ? 0 : 1)
else if (argv.includes('--browser')) bad = [...staticRun(), ...(await browserRun(arg('--url', 'http://127.0.0.1:8463'), arg('--shots')))]
else bad = staticRun()
for (const b of bad) console.log(`FAIL ${b}`)
console.log(`check-balloons: ${bad.length ? `${bad.length} problem(s)` : 'OK'}`)
process.exit(bad.length ? 1 : 0)
