import { fontsFor, type TableFonts } from './fonts'
import { LANE_STUBS, RETURN_GUIDES, dropSpots, inFront, rampGeometry, rampsOf, sideLanes, topLaneGuides, type TableDef } from './tables'

/**
 * DANZ PINBALL · painted playfields (owner, 12/12/2026: "too many joined polygons, the Windows 98 PC pinball looked
 * like a real table"). The static art is painted once with the Canvas 2D API at twice the physics resolution, the way
 * printed playfield art looks: gradients and airbrushed glows, soft contact shadows under every toy, glossy insert
 * lenses, wood grain, concrete and a fine print grain. Everything is drawn in code (no image files), in each venue's
 * own colours and motifs. The lights that move (lasers, LED wall, lit inserts) stay in art.ts `drawLights`.
 */
type C = CanvasRenderingContext2D
/** Canvas pixels per table unit: 2 in the 2D view, 3 for the 3D playfield (set by paintPlayfield). */
let S = 2
/** Extra height of the table being painted; its top is at y = -E. */
let E = 0
/** Paint something designed for the top of the first table at the top of this one. */
const atTop = (c: C, draw: () => void) => { c.save(); c.translate(0, -E); draw(); c.restore() }
const TAU = Math.PI * 2

const rgb = (n: number) => [(n >> 16) & 255, (n >> 8) & 255, n & 255]
const css = (n: number, a = 1) => { const [r, g, b] = rgb(n); return `rgba(${r},${g},${b},${a})` }
/** Mix a colour towards white (k > 0) or black (k < 0). */
const tint = (n: number, k: number, a = 1) => { const t = k > 0 ? 255 : 0, m = Math.abs(k); const [r, g, b] = rgb(n).map(v => Math.round(v + (t - v) * m)); return `rgba(${r},${g},${b},${a})` }
/** Deterministic pseudo-random numbers, so every phone paints the same table. */
const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }

function shadowed(c: C, draw: () => void, blur = 5, alpha = 0.6, dx = 1.5, dy = 3) {
  c.save(); c.shadowColor = `rgba(0,0,0,${alpha})`; c.shadowBlur = blur * S; c.shadowOffsetX = dx * S; c.shadowOffsetY = dy * S; draw(); c.restore()
}
function glow(c: C, color: number, blur: number, draw: () => void) {
  c.save(); c.shadowColor = css(color, 0.95); c.shadowBlur = blur * S; draw(); c.restore()
}
function rr(c: C, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, r) }
function linear(c: C, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, s]) => g.addColorStop(o, s)); return g }
function radial(c: C, x: number, y: number, r0: number, r1: number, stops: [number, string][]) { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, s]) => g.addColorStop(o, s)); return g }
/** Airbrushed light pool. */
function pool(c: C, x: number, y: number, r: number, color: number, a: number) { c.fillStyle = radial(c, x, y, 0, r, [[0, css(color, a)], [1, css(color, 0)]]); c.fillRect(x - r, y - r, r * 2, r * 2) }

/** Glossy insert lens set into the playfield: coloured plastic, dark rim, specular highlight, chrome trim. */
function lens(c: C, x: number, y: number, r: number, color: number) {
  c.fillStyle = radial(c, x - r * 0.3, y - r * 0.3, 0, r * 1.2, [[0, tint(color, 0.15)], [0.55, tint(color, -0.35)], [1, tint(color, -0.75)]])
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill()
  c.strokeStyle = 'rgba(210,214,224,0.85)'; c.lineWidth = 0.9; c.stroke()
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.4, r * 0.38, r * 0.22, -0.6, 0, TAU); c.fill()
}
function arrowLens(c: C, x: number, y: number, w: number, h: number, color: number) {
  c.beginPath(); c.moveTo(x, y - h / 2); c.lineTo(x + w / 2, y + h / 2); c.lineTo(x - w / 2, y + h / 2); c.closePath()
  c.fillStyle = linear(c, x, y - h / 2, x, y + h / 2, [[0, tint(color, 0.1)], [1, tint(color, -0.7)]]); c.fill()
  c.strokeStyle = 'rgba(210,214,224,0.8)'; c.lineWidth = 0.8; c.stroke()
  c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.moveTo(x, y - h / 2 + 2); c.lineTo(x + w / 6, y); c.lineTo(x - w / 6, y); c.closePath(); c.fill()
}

/** Lettering of the table being painted (set by paintPlayfield). */
let F: TableFonts = fontsFor('shango')
function neonText(c: C, x: number, y: number, text: string, color: number, size: number, angle = 0, font = F.display) {
  c.save(); c.translate(x, y); c.rotate(angle * Math.PI / 180)
  c.font = `${font === F.display ? F.displayWeight : ''} ${size}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'
  // Printed drop shadow, then the glowing tube with a white-hot core.
  c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillText(text, 1.5, 2.5)
  glow(c, color, 14, () => { c.lineWidth = 3.2; c.strokeStyle = css(color); c.strokeText(text, 0, 0) })
  glow(c, color, 6, () => { c.fillStyle = linear(c, 0, -size / 2, 0, size / 2, [[0, '#ffffff'], [1, tint(color, 0.55)]]); c.fillText(text, 0, 0) })
  c.restore()
}
function printText(c: C, x: number, y: number, text: string, color: number, size = 9, angle = 0) {
  c.save(); c.translate(x, y); c.rotate(angle * Math.PI / 180)
  c.font = `${F.labelWeight} ${size * (F.label.startsWith('"Bebas') ? 1.35 : 1)}px ${F.label}`; c.textAlign = 'center'; c.textBaseline = 'middle'
  c.fillStyle = 'rgba(0,0,0,0.7)'; c.fillText(text, 0.6, 0.9)
  c.fillStyle = css(color); c.fillText(text, 0, 0)
  c.restore()
}

/** Floor of the playfield: base colour with an arch at the top. */
function base(c: C, def: TableDef, fill: string | CanvasGradient) {
  c.fillStyle = css(def.palette.base); c.fillRect(0, -E, 360, 640 + E)
  c.save(); clipField(c)
  c.fillStyle = fill; c.fillRect(0, -E, 360, 640 + E); c.restore()
}
function clipField(c: C) { c.beginPath(); c.ellipse(180, 124 - E, 170, 116, 0, Math.PI, TAU); c.rect(10, 124 - E, 340, 516 + E); c.clip() }

function speaker(c: C, x: number, y: number, w: number, h: number, rim: number) {
  shadowed(c, () => { rr(c, x, y, w, h, 3); c.fillStyle = linear(c, x, y, x + w, y + h, [[0, '#24242b'], [1, '#08080a']]); c.fill() }, 6)
  c.strokeStyle = css(rim, 0.55); c.lineWidth = 1; rr(c, x, y, w, h, 3); c.stroke()
  for (const [cy, r] of [[y + h * 0.28, w * 0.22], [y + h * 0.68, w * 0.34]]) {
    c.fillStyle = radial(c, x + w / 2 - r * 0.2, cy - r * 0.2, r * 0.1, r, [[0, '#3a3a44'], [0.7, '#141418'], [1, '#050506']]); c.beginPath(); c.arc(x + w / 2, cy, r, 0, TAU); c.fill()
    c.strokeStyle = 'rgba(160,160,175,0.35)'; c.lineWidth = 0.7; c.stroke()
    c.fillStyle = radial(c, x + w / 2, cy, 0, r * 0.35, [[0, '#4a4a55'], [1, '#0c0c0f']]); c.beginPath(); c.arc(x + w / 2, cy, r * 0.35, 0, TAU); c.fill()
  }
}
function discoBall(c: C, x: number, y: number, r: number) {
  c.strokeStyle = 'rgba(150,150,160,0.8)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, y - r - 60); c.lineTo(x, y - r); c.stroke()
  shadowed(c, () => { c.fillStyle = radial(c, x - r * 0.35, y - r * 0.35, r * 0.1, r * 1.1, [[0, '#ffffff'], [0.35, '#c8c6d2'], [1, '#3a3842']]); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill() }, 8, 0.6, 3, 8)
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip()
  const rnd = rng(x * 7 + y)
  for (let gy = -r; gy < r; gy += 2.6) for (let gx = -r; gx < r; gx += 2.6) { c.fillStyle = `rgba(${rnd() > 0.85 ? '255,255,255,0.8' : rnd() > 0.5 ? '40,38,48,0.35' : '210,210,225,0.25'})`; c.fillRect(x + gx + 0.3, y + gy + 0.3, 2, 2) }
  c.restore()
}
function crowd(c: C, rim: number, seed: number) {
  const rnd = rng(seed)
  for (let i = 0; i < 19; i++) {
    const x = 10 + i * 17 + rnd() * 6, h = 6 + rnd() * 8, head = 5.5 + rnd() * 1.5
    c.fillStyle = linear(c, 0, 600 - h, 0, 640, [[0, '#0b0b10'], [1, '#020203']])
    c.beginPath(); c.arc(x, 612 - h, head, 0, TAU); c.fill(); rr(c, x - 9, 618 - h, 18, 30, 6); c.fill()
    c.strokeStyle = css(rim, 0.7); c.lineWidth = 0.9; c.beginPath(); c.arc(x, 612 - h, head, Math.PI * 1.05, Math.PI * 1.95); c.stroke()
    if (rnd() > 0.7) { c.strokeStyle = 'rgba(10,10,14,1)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 6, 620 - h); c.lineTo(x + 12, 598 - h - rnd() * 6); c.stroke() }
  }
}
function wood(c: C, x: number, y: number, w: number, h: number, baseCol: number, seed: number, vertical = false) {
  c.save(); rr(c, x, y, w, h, 1.5); c.clip()
  c.fillStyle = linear(c, x, y, vertical ? x + w : x, vertical ? y : y + h, [[0, tint(baseCol, 0.08)], [1, tint(baseCol, -0.25)]]); c.fillRect(x, y, w, h)
  const rnd = rng(seed)
  for (let i = 0; i < (vertical ? w : h) * 1.4; i++) {
    const o = rnd() * (vertical ? w : h), wav = rnd() * 2
    c.strokeStyle = rnd() > 0.5 ? tint(baseCol, -0.4, 0.35) : tint(baseCol, 0.2, 0.25); c.lineWidth = 0.35 + rnd() * 0.5
    c.beginPath()
    for (let t = 0; t <= 1; t += 0.1) { const a = (vertical ? h : w) * t, b = o + Math.sin(t * 6 + wav) * 0.8; if (vertical) c.lineTo(x + b, y + a); else c.lineTo(x + a, y + b) }
    c.stroke()
  }
  c.restore()
}
function bottles(c: C, x: number, y0: number, n: number, step: number) {
  const cols = [0x3fae5a, 0xc98a2c, 0x7ab8d9, 0xe04a6a]
  for (let i = 0; i < n; i++) {
    const y = y0 + i * step, col = cols[i % 4]
    c.fillStyle = linear(c, x, 0, x + 6, 0, [[0, tint(col, -0.5)], [0.35, tint(col, 0.35)], [1, tint(col, -0.6)]])
    rr(c, x, y, 6, 10, 1.5); c.fill(); c.fillRect(x + 2, y - 4, 2, 4)
    c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(x + 1.2, y + 1.5, 0.8, 6)
  }
}

/** Soft contact shadows under everything that stands on the playfield (posts, rails, toys), plus the lane inserts. */
function contactShadows(c: C, def: TableDef) {
  const L = def.layout
  c.save(); c.filter = `blur(${2.5 * S}px)`; c.fillStyle = 'rgba(0,0,0,0.55)'; c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineCap = 'round'
  for (const p of L.pops) { c.beginPath(); c.ellipse(p.x + 2, p.y + 4, p.r + 3, p.r + 2, 0, 0, TAU); c.fill() }
  for (const p of L.posts) { c.beginPath(); c.arc(p.x + 1.5, p.y + 3, p.r + 2, 0, TAU); c.fill() }
  const lines: number[][] = [[320, 200 - E, 320, 626], [40, 520, 92, 560], [286, 520, 234, 560], [40, 456, 40, 520], [286, 456, 286, 520], ...laneRails(def), ...L.guides, ...LANE_STUBS, ...RETURN_GUIDES]
  c.lineWidth = 7
  for (const [a, b, d, e] of lines) { c.beginPath(); c.moveTo(a + 2, b + 3.5); c.lineTo(d + 2, e + 3.5); c.stroke() }
  c.beginPath(); c.moveTo(71, 456); c.lineTo(98, 508); c.lineTo(71, 508); c.closePath(); c.fill()
  c.beginPath(); c.moveTo(260, 456); c.lineTo(260, 508); c.lineTo(234, 508); c.closePath(); c.fill()
  for (const t of [...dropSpots(L), ...L.letters.at]) { c.save(); c.translate(t.x + 2, t.y + 3); c.rotate(t.a * Math.PI / 180); c.fillRect(-11, -4, 22, 8); c.restore() }
  for (const [x, y] of [[102, 566], [224, 566], ...(L.upperFlippers ?? []).map(f => [f.x, f.y])]) { c.beginPath(); c.arc(x + 2, y + 3, 8, 0, TAU); c.fill() }
  if (L.miniFlipper) { c.beginPath(); c.arc(L.miniFlipper.x + 2, L.miniFlipper.y + 3, 7, 0, TAU); c.fill() }
  for (const r of rampsOf(L)) { const g = rampGeometry(r); c.globalAlpha = 0.4; c.lineWidth = 20; c.beginPath(); for (let i = 0; i <= 80; i++) { const q = g.at(g.total * i / 80); c.lineTo(q.x + 6, q.y + 9) } c.stroke() }
  c.restore()
  // Saucer: a real hole with a dark throat.
  if (L.saucer) {
    const { x, y } = L.saucer
    c.fillStyle = radial(c, x, y, 2, 13, [[0, '#000'], [0.65, '#050505'], [0.8, 'rgba(60,60,70,0.9)'], [1, 'rgba(0,0,0,0)']]); c.beginPath(); c.arc(x, y, 13, 0, TAU); c.fill()
  }
}

function inserts(c: C, def: TableDef) {
  const L = def.layout, p = def.palette
  for (const t of L.letters.at) { const q = inFront(t, 18); lens(c, q.x, q.y, 4.2, p.accent3) }
  for (const t of dropSpots(L)) { const q = inFront(t, 14); lens(c, q.x, q.y, 3.2, p.accent3) }
  const SL = sideLanes(L)
  if (SL.right) arrowLens(c, SL.right.cx, SL.right.top + 90, 16, 14, p.accent)
  if (SL.left) arrowLens(c, SL.left.cx, SL.left.top + 90, 16, 14, p.accent2)
  for (let i = 0; i < 4; i++) lens(c, 146 + i * 12, 536, 3.6, p.accent3)
  // A soft sheen down each side lane.
  for (const l of [SL.left, SL.right]) if (l) { const x = l.cx; c.fillStyle = linear(c, x - 20, 0, x + 20, 0, [[0, 'rgba(0,0,0,0)'], [0.5, 'rgba(255,255,255,0.06)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(x - 20, l.top, 40, l.bottom - l.top) }
  // Top rollover lanes: a dark channel per lane, a round insert and the lane's letter above it.
  if (L.topLanes) {
    const { xs, y } = L.topLanes, w = xs[1] - xs[0] - 6
    xs.forEach((x, i) => {
      c.fillStyle = linear(c, x - w / 2, 0, x + w / 2, 0, [[0, 'rgba(0,0,0,0.05)'], [0.5, 'rgba(0,0,0,0.45)'], [1, 'rgba(0,0,0,0.05)']]); c.fillRect(x - w / 2, y - 14, w, 30)
      lens(c, x, y + 2, 5, p.accent3)
      printText(c, x, y - 7, def.text.lanes?.[i] ?? String(i + 1), 0xf3f0e8, 8)
    })
  }
}

/** Shooter lane: a lit strip in the venue colours with chevrons that point the way up, instead of a black gap. */
function shooterLane(c: C, def: TableDef) {
  const p = def.palette
  c.save(); c.beginPath(); c.rect(322, 196 - E, 29, 444 + E); c.clip()
  c.fillStyle = linear(c, 0, 196 - E, 0, 640, [[0, css(p.accent, 0.15)], [0.3, tint(p.accent, -0.55)], [0.75, tint(p.accent2, -0.6)], [1, '#050307']]); c.fillRect(322, 196 - E, 29, 444 + E)
  const n = 9 + Math.floor(E / 40)
  for (let i = 0; i < n; i++) {
    const y = 556 - (n - 1 - i) * 40
    c.beginPath(); c.moveTo(326, y + 13); c.lineTo(336.5, y); c.lineTo(347, y + 13); c.lineTo(347, y + 21); c.lineTo(336.5, y + 8); c.lineTo(326, y + 21); c.closePath()
    c.fillStyle = css(i % 2 ? p.accent2 : p.accent3, 0.9 - i / n * 0.45); c.fill(); c.lineWidth = 1.2; c.strokeStyle = '#050307'; c.stroke()
  }
  c.restore()
}

/** Art of the top plate that fills the corners behind the arch. Same units as the table; it starts at y = -20. */
export const CORNERS = { y: -20, h: 146 }
export function paintCorners(def: TableDef): HTMLCanvasElement {
  F = fontsFor(def.id); S = 3
  const p = def.palette, canvas = document.createElement('canvas'); canvas.width = 360 * S; canvas.height = CORNERS.h * S
  const c = canvas.getContext('2d')!; c.scale(S, S); c.translate(0, -CORNERS.y)
  c.fillStyle = linear(c, 0, -20, 0, 126, [[0, tint(p.accent, -0.35)], [1, tint(def.id === 'amazonia' ? 0x14653a : p.accent2, -0.45)]]); c.fillRect(0, -20, 360, 146)
  for (const s of [-1, 1]) {
    c.save(); c.translate(180, 0); c.scale(s, 1); c.translate(-180, 0) // the left corner, mirrored on the right
    if (def.id === 'amazonia') {
      for (let i = 0; i < 11; i++) frond(c, 4 + (i % 3) * 5, 118 - i * 13, 62 - i * 1.5, 20, -0.95 + (i % 4) * 0.42, [css(p.accent), '#1f9d55', '#37c26b', css(p.accent2)][i % 4])
    } else if (def.id === 'shango') {
      for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + i / 12 * Math.PI / 2 * 1.05; c.fillStyle = css([p.accent, 0xc42a08, p.accent3, 0x7a1604][i % 4]); c.beginPath(); c.moveTo(0, 126); c.lineTo(Math.cos(a) * 260, 126 + Math.sin(a) * 260); c.lineTo(Math.cos(a + 0.14) * 260, 126 + Math.sin(a + 0.14) * 260); c.fill(); c.lineWidth = 1; c.strokeStyle = '#160500'; c.stroke() }
    } else {
      const cx = 26, cy = 12
      c.fillStyle = '#070409'; c.beginPath(); c.arc(cx, cy, 44, 0, TAU); c.fill(); c.lineWidth = 2; c.strokeStyle = css(p.accent3); c.stroke()
      for (let r = 20; r < 43; r += 2.6) { c.lineWidth = 0.6; c.strokeStyle = r > 34 ? css(p.accent2, 0.8) : 'rgba(255,255,255,0.18)'; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke() }
      c.fillStyle = css(p.accent); c.beginPath(); c.arc(cx, cy, 15, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, cy, 2.4, 0, TAU); c.fill()
      for (let i = 0; i < 6; i++) for (let k = 0; k < 6 - i; k++) { c.fillStyle = css(k > 3 ? p.accent3 : p.accent, 0.95); c.fillRect(3 + i * 6, 118 - k * 7, 4.6, 5) }
    }
    c.restore()
  }
  // Middle of the plate, over the arch: more of the venue instead of repeating the name of the game.
  if (def.id === 'antro') for (let i = 0; i < 25; i++) { const x = 180 + (i - 12) * 7.4, n = 2 + Math.round(1.6 + 1.6 * Math.sin(i * 1.9)); for (let k = 0; k < n; k++) { c.fillStyle = css(k > 2 ? p.accent3 : k > 1 ? p.accent2 : 0x2a0a2e, 0.95); c.fillRect(x - 2.8, 3 - k * 5, 5.6, 3.6) } }
  if (def.id === 'amazonia') for (let i = 0; i < 15; i++) frond(c, 180 + (i - 7) * 14, 8, 30, 13, -Math.PI / 2 + (i - 7) * 0.09, [css(p.accent2), '#1f9d55', '#b6ff2e', '#37c26b'][i % 4])
  return canvas
}

/** The venue's name over the art, printed last so nothing covers it, and the names of the shots. */
function marquee(c: C, def: TableDef) {
  const p = def.palette
  if (def.id === 'antro') { neonText(c, 164, 480, 'EL ANTRO', p.accent, 22, -5); printText(c, 164, 503, 'ABIERTO HASTA QUE CIERRE', 0xffffff, 7) }
  if (def.id === 'amazonia') { neonText(c, 158, 468, 'AMAZONIA', p.accent, 23, -4); printText(c, 164, 489, 'CLUB · ALCALÁ', 0xffffff, 7) }
  if (def.id === 'shango') {
    neonText(c, 163, 480, 'SHANGÓ', 0xff3a0a, 31, -4)
    rampsOf(def.layout).forEach((r, i) => printText(c, r.path[0][0], r.path[0][1] + 21, def.text.ramps?.[i] ?? '', 0xffffff, 8))
  }
}

/** Chrome rails of the side lanes and the top lane guides, as [x1, y1, x2, y2]. */
function laneRails(def: TableDef): number[][] {
  const SL = sideLanes(def.layout)
  return [...[SL.left, SL.right].flatMap(l => l ? [[l.x, l.top, l.x, l.bottom]] : []), ...topLaneGuides(def.layout)]
}

/** Chevron insert pointing at a shot: coloured plastic, keyline, chrome trim and a highlight. */
function chevron(c: C, x: number, y: number, angle: number, size: number, color: number) {
  c.save(); c.translate(x, y); c.rotate(angle)
  const path = () => { c.beginPath(); c.moveTo(0, -size); c.lineTo(size * 0.9, size * 0.55); c.lineTo(0, size * 0.1); c.lineTo(-size * 0.9, size * 0.55); c.closePath() }
  path(); c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.stroke()
  c.fillStyle = linear(c, 0, -size, 0, size, [[0, tint(color, 0.35)], [0.5, css(color)], [1, tint(color, -0.6)]]); c.fill()
  c.lineWidth = 0.9; c.strokeStyle = 'rgba(225,228,236,0.9)'; c.stroke()
  c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.moveTo(0, -size + 2); c.lineTo(size * 0.35, 0); c.lineTo(0, -size * 0.2); c.closePath(); c.fill()
  c.restore()
}
/** Painted band with a black keyline and a thin white inline, the way playfield lanes are screen-printed. */
function band(c: C, pts: [number, number][], color: number, color2: number) {
  const ys = pts.map(q => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys)
  c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath()
  c.fillStyle = linear(c, 0, y0, 0, y1, [[0, css(color, 0.95)], [1, css(color2, 0.95)]]); c.fill()
  c.lineWidth = 2.6; c.strokeStyle = 'rgba(0,0,0,0.9)'; c.stroke()
  c.save(); c.clip(); c.lineWidth = 0.8; c.strokeStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.translate(0, 0); c.stroke(); c.restore()
}
/** Bold, full-coverage playfield art for the approved tables: colour everywhere, lane bands, shot arrows, a stage
 *  ring behind the bumpers and halftone. Real playfields are packed edge to edge; empty dark floor reads as cheap. */
function proArt(c: C, def: TableDef) {
  const p = def.palette, L = def.layout, m = (x: number) => 326 - x
  const main = L.pops.slice(0, def.id === 'amazonia' ? 4 : 3), cx = main.reduce((a, q) => a + q.x, 0) / main.length, cy = main.reduce((a, q) => a + q.y, 0) / main.length
  if (def.id === 'amazonia') { jungleArt(c, def, cx, cy); return }
  c.save(); clipField(c)
  if (def.id === 'shango') {
    // Printed rays in solid orange and red from the drum, with a dark keyline between them.
    const o = L.saucer ?? { x: 163, y: 300 }
    for (let i = 0; i < 22; i++) {
      const a0 = i / 22 * TAU + 0.07, a1 = a0 + TAU / 22 * 0.52
      c.fillStyle = radial(c, o.x, o.y, 20, 330 + E * 0.6, [[0, css(i % 2 ? 0xff8a2a : 0xe02a0a, 0.62)], [0.6, css(i % 2 ? p.accent : 0xb01c06, 0.42)], [1, css(0x5a1204, 0.25)]])
      c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(o.x + Math.cos(a0) * 700, o.y + Math.sin(a0) * 700); c.lineTo(o.x + Math.cos(a1) * 700, o.y + Math.sin(a1) * 700); c.closePath(); c.fill()
      c.lineWidth = 0.8; c.strokeStyle = 'rgba(10,2,0,0.6)'; c.stroke()
    }
    // Light tubes leaning over the crowd, white-hot with a turquoise halo.
    // Upstairs: a giant speaker cone behind the lanterns, with bolts bursting out of it.
    for (let i = 0; i < 10; i++) {
      c.save(); c.translate(163, -114); c.rotate(i / 10 * TAU + 0.16)
      c.beginPath(); c.moveTo(-9, -84); c.lineTo(7, -122); c.lineTo(1, -124); c.lineTo(18, -176); c.lineTo(8, -132); c.lineTo(15, -130); c.lineTo(9, -84); c.closePath()
      c.fillStyle = css(i % 2 ? p.accent3 : p.accent); c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#1a0500'; c.stroke(); c.restore()
    }
    for (const [R, col] of [[92, '#160806'], [86, '#d8420a'], [76, '#1c0a06'], [70, '#ff8a1e'], [58, '#8e1a04'], [46, '#1c0a06'], [42, '#ffb648'], [30, '#c43408']] as const) { c.beginPath(); c.arc(163, -114, R, 0, TAU); c.fillStyle = col; c.fill(); c.lineWidth = 1.2; c.strokeStyle = '#120403'; c.stroke() }
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; lens(c, 163 + Math.cos(a) * 81, -114 + Math.sin(a) * 81, 2, i % 2 ? p.accent2 : p.accent3) }
    floorTwo(c, def)
    for (const [x0, y0, x1, y1] of [[84, -118, 76, -50], [238, -154, 286, -118], [250, -190, 296, -214]]) glow(c, p.accent2, 9, () => { c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = css(p.accent2); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.lineWidth = 1.8; c.strokeStyle = '#f2ffff'; c.stroke() })
  } else {
  // Sunburst from the stage, filling the floor with colour.
  c.globalCompositeOperation = 'screen'
  const rays = 28
  for (let i = 0; i < rays; i++) {
    const a0 = i / rays * TAU, a1 = (i + 0.5) / rays * TAU
    c.fillStyle = css(i % 2 ? p.accent : p.accent2, 0.11)
    c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a0) * 700, cy + Math.sin(a0) * 700); c.lineTo(cx + Math.cos(a1) * 700, cy + Math.sin(a1) * 700); c.closePath(); c.fill()
  }
  // Halftone dots that grow towards the edges, like a printed poster.
  for (let y = 150; y < 600; y += 7) for (let x = 14; x < 318; x += 7) {
    const d = Math.hypot(x - cx, y - cy) / 260, r = Math.min(2.6, d * 2.2)
    if (r < 0.5) continue
    c.fillStyle = css((x + y) % 14 ? p.accent2 : p.accent, 0.12); c.beginPath(); c.arc(x + ((y / 7) % 2 ? 3.5 : 0), y, r, 0, TAU); c.fill()
  }
  c.globalCompositeOperation = 'source-over'
  // Stage ring behind the bumpers.
  const R = 58
  c.lineWidth = 9; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke()
  c.lineWidth = 6; c.strokeStyle = linear(c, cx - R, cy - R, cx + R, cy + R, [[0, css(p.accent)], [0.5, css(p.accent3)], [1, css(p.accent2)]]); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke()
  c.lineWidth = 0.8; c.strokeStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(cx, cy, R - 2, 0, TAU); c.stroke()
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; lens(c, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 2.2, i % 2 ? p.accent3 : 0xffffff) }
  }
  c.restore()
  // Outlane and inlane bands with their rollover lights.
  const out: [number, number][] = [[13, 440], [37, 440], [37, 604], [13, 604]]
  const inl: [number, number][] = [[43, 452], [64, 452], [64, 470], [100, 540], [92, 552], [43, 506]]
  for (const flip of [false, true]) {
    const f = (pts: [number, number][]) => pts.map(([x, y]) => [flip ? m(x) : x, y] as [number, number])
    band(c, f(out), def.id === 'shango' ? 0xc42a08 : p.accent2, p.base)
    band(c, f(inl), def.id === 'shango' ? 0xffa83a : p.accent, def.id === 'shango' ? 0xc42a08 : p.accent2)
  }
  if (def.id === 'shango') { handsArt(c, p); ledWall(c, p) } else recordArt(c, p)
  for (const flip of [false, true]) {
    const X = (x: number) => flip ? m(x) : x
    lens(c, X(25), 500, 4.6, p.accent3); lens(c, X(25), 560, 4.6, 0xffffff)
    lens(c, X(54), 474, 4.2, p.accent3)
    printText(c, X(25), 532, 'KICK', 0xffffff, 5.5, flip ? 90 : -90)
  }
  // Shot arrows: three chevrons leading to each lane.
  const sh = def.id === 'shango' ? [[226, 404, 0.6]] : [[262, 348, 0.35], [92, 306, -0.6]]
  for (const [x, y, a] of sh) for (let k = 0; k < 3; k++) chevron(c, x + Math.sin(a) * k * 15, y - Math.cos(a) * k * 15, a, 6.5, [p.accent3, p.accent, p.accent2][k])
}

/** Shangó's second floor: a wall of printed flames that climbs from the edge of the stage, over the crowd downstairs. */
function floorTwo(c: C, def: TableDef) {
  const p = def.palette
  c.save(); c.beginPath(); c.moveTo(8, -200); c.lineTo(320, -200); c.lineTo(320, 45); c.lineTo(238, 106); c.lineTo(192, 126); c.lineTo(134, 126); c.lineTo(88, 106); c.lineTo(8, 45); c.closePath(); c.clip()
  for (const [k, top, col] of [[0, -96, 0x8e1a04], [1, -52, 0xe0380a], [2, -14, p.accent], [3, 22, 0xf0941e], [4, 52, 0xd9640c]] as const) {
    const n = 9 - k, w = 312 / n
    c.beginPath(); c.moveTo(8, 100); c.lineTo(8, 60)
    for (let i = 0; i < n; i++) {
      const x = 8 + i * w, d = Math.abs(i - (n - 1) / 2) / n, y = top + d * 60 + (i % 2) * 20, lean = (i % 2 ? 9 : -9)
      c.bezierCurveTo(x + w * 0.1, 44 + k * 8, x + w * 0.2 + lean, y + 44, x + w * 0.5 + lean, y)
      c.bezierCurveTo(x + w * 0.62 + lean, y + 40, x + w * 0.95, 50 + k * 8, x + w, 66 + k * 5)
    }
    c.lineTo(320, 130); c.lineTo(8, 130); c.closePath(); c.fillStyle = css(col, 0.96); c.fill(); c.lineWidth = 2; c.strokeStyle = '#1a0500'; c.stroke()
  }
  c.restore()
  // Edge of the stage: a dark step that follows the ledges down to the trapdoor between the flippers.
  c.beginPath(); c.moveTo(8, 28); c.lineTo(90, 90); c.lineTo(136, 116); c.lineTo(190, 116); c.lineTo(236, 90); c.lineTo(320, 28); c.lineTo(320, 62); c.lineTo(240, 122); c.lineTo(194, 138); c.lineTo(132, 138); c.lineTo(86, 122); c.lineTo(8, 62); c.closePath()
  c.fillStyle = linear(c, 0, 28, 0, 138, [[0, '#2a1a14'], [1, '#0a0504']]); c.fill(); c.lineWidth = 2; c.strokeStyle = css(p.accent3); c.stroke()
  for (const s of [-1, 1]) { c.save(); c.translate(163 + s * 108, 86); c.rotate(-s * 0.63); printText(c, 0, 4, 'PLANTA 2', p.accent3, 11); c.restore() }
  for (const s of [-1, 1]) for (const i of [-0.6, 3.4]) lens(c, 163 + s * (90 + i * 17), 98 - i * 13, 2.6, p.accent2)
}

/** Amazonia halfway up: the river that crosses the jungle under the canopy, with foam, stones and a few piranhas. */
function riverArt(c: C, p: TableDef['palette']) {
  const path = (o: number) => { c.beginPath(); c.moveTo(-10, 118 + o); c.bezierCurveTo(60, 100 + o, 110, 172 + o, 176, 158 + o); c.bezierCurveTo(238, 145 + o, 270, 214 + o, 340, 214 + o) }
  c.lineCap = 'round'
  for (const [w, col] of [[96, '#05140c'], [90, '#0a4f63'], [74, '#0f86a0'], [44, '#25c3cf']] as const) { path(24); c.lineWidth = w; c.strokeStyle = col; c.stroke() }
  for (const [o, d] of [[-12, 0], [6, 14], [24, 5], [42, 20], [56, 9]]) { path(o); c.setLineDash([26, 16, 8, 20]); c.lineDashOffset = d; c.lineWidth = 2.2; c.strokeStyle = 'rgba(230,255,250,0.75)'; c.stroke(); c.setLineDash([]) }
  for (const [x, y, s, col] of [[52, 134, 1, p.accent], [118, 178, -1, p.accent2], [250, 214, 1, p.accent], [292, 246, -1, p.accent3]] as const) {
    c.save(); c.translate(x, y); c.scale(s, 1); c.rotate(-0.25); c.lineWidth = 1.6; c.strokeStyle = '#04120c'; c.fillStyle = css(col)
    c.beginPath(); c.moveTo(-9, 0); c.lineTo(-18, -7); c.lineTo(-16, 7); c.closePath(); c.fill(); c.stroke()
    c.beginPath(); c.ellipse(0, 0, 12, 8, 0, 0, TAU); c.fill(); c.stroke()
    c.fillStyle = '#fff'; c.beginPath(); c.arc(5, -2.5, 2.6, 0, TAU); c.fill(); c.fillStyle = '#000'; c.beginPath(); c.arc(5.6, -2.5, 1.2, 0, TAU); c.fill()
    c.fillStyle = '#fff'; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(4 + k * 2.4, 3); c.lineTo(5.2 + k * 2.4, 6); c.lineTo(6.4 + k * 2.4, 3); c.fill() }
    c.restore()
  }
  for (const [x, y, w] of [[78, 158, 11], [216, 176, 13], [150, 190, 9]]) { c.fillStyle = linear(c, x, y - 8, x, y + 8, [[0, '#8f9a92'], [1, '#37423c']]); c.beginPath(); c.ellipse(x, y, w, w * 0.62, 0.2, 0, TAU); c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#07130c'; c.stroke() }
}

/** A pointed leaf with a midrib, drawn from its stem along angle a. */
function frond(c: C, x: number, y: number, len: number, wid: number, a: number, fill: string, rib = 'rgba(0,0,0,0.35)') {
  c.save(); c.translate(x, y); c.rotate(a)
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.45, -wid, len, 0); c.quadraticCurveTo(len * 0.45, wid, 0, 0); c.closePath()
  c.fillStyle = fill; c.fill(); c.lineWidth = 1.4; c.strokeStyle = 'rgba(0,0,0,0.7)'; c.stroke()
  c.strokeStyle = rib; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, 0); c.lineTo(len * 0.92, 0); c.stroke()
  for (let k = 1; k < 6; k++) { const t = k / 6 * len; c.beginPath(); c.moveTo(t, 0); c.lineTo(t + len * 0.1, -wid * 0.55 * Math.sin(Math.PI * k / 6)); c.moveTo(t, 0); c.lineTo(t + len * 0.1, wid * 0.55 * Math.sin(Math.PI * k / 6)); c.stroke() }
  c.restore()
}

/** Amazonia's own printed art: jungle fronds instead of the club sunburst, a vine ring round the totems,
 *  leaf-green lanes and leaf arrows, so it reads as a different machine from El Antro. */
function jungleArt(c: C, def: TableDef, cx: number, cy: number) {
  const p = def.palette, m = (x: number) => 326 - x
  c.save(); clipField(c)
  // Dawn over the canopy: a printed sun behind the totems whose rays reach the river.
  c.save(); c.beginPath(); c.rect(8, -160, 312, 300); c.clip()
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * TAU, w = TAU / 52
    c.beginPath(); c.moveTo(210, 24); c.lineTo(210 + Math.cos(a) * 330, 24 + Math.sin(a) * 330); c.lineTo(210 + Math.cos(a + w) * 330, 24 + Math.sin(a + w) * 330); c.closePath()
    c.fillStyle = radial(c, 210, 24, 40, 300, [[0, css(i % 2 ? p.accent2 : p.accent, 0.85)], [0.55, css(i % 2 ? 0x8a2a6a : 0x14603a, 0.7)], [1, 'rgba(6,20,14,0)']]); c.fill()
  }
  for (const [R, col] of [[62, '#ff5a1f'], [54, '#ff9a1f'], [44, '#ffd23f']] as const) { c.beginPath(); c.arc(210, 24, R, 0, TAU); c.fillStyle = col; c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#2a0a10'; c.stroke() }
  c.restore()
  riverArt(c, p)
  // The bank below the river: a dune of printed grass and flowers that covers the start of the parquet.
  for (const [y0, col, n, h] of [[262, 0x0f4d2c, 26, 34], [282, 0x14653a, 24, 32], [302, 0x1f9d55, 28, 26]] as const) {
    c.beginPath(); c.moveTo(8, y0 + 18)
    for (let i = 0; i < n; i++) { const w = 312 / n, x = 8 + i * w, k = Math.sin(i * 2.4 + y0) * 0.5 + 0.5; c.quadraticCurveTo(x + w * 0.3, y0, x + w * (0.35 + k * 0.4), y0 - h * (0.45 + k * 0.55)); c.quadraticCurveTo(x + w * 0.7, y0, x + w, y0 + 18) }
    c.closePath(); c.fillStyle = css(col); c.fill(); c.lineWidth = 1.2; c.strokeStyle = '#04120c'; c.stroke()
  }
  for (const [x, y, col] of [[34, 268, p.accent], [84, 290, p.accent2], [150, 262, p.accent], [228, 292, p.accent3], [296, 272, p.accent]] as const) {
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.beginPath(); c.ellipse(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 5, 3.2, a, 0, TAU); c.fillStyle = css(col); c.fill(); c.lineWidth = 0.9; c.strokeStyle = '#1a0512'; c.stroke() }
    c.beginPath(); c.arc(x, y, 3.2, 0, TAU); c.fillStyle = '#ffe07a'; c.fill(); c.stroke()
  }
  // Big fronds growing in from both sides and the bottom corners.
  const greens = ['#1f9d55', '#14653a', '#37c26b', '#0f4d2c']
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  c.globalAlpha = 0.5
  for (let i = 0; i < 40; i++) {
    const left = i % 2 === 0, y = 170 - E + rnd() * (400 + E), x = left ? 6 + rnd() * 20 : 320 - rnd() * 20
    const a = (left ? 0 : Math.PI) + (rnd() - 0.5) * 1.1, len = 50 + rnd() * 50
    frond(c, x, y, len, len * 0.32, a, i % 5 === 0 ? css(p.accent, 0.9) : greens[i % 4])
  }
  c.globalAlpha = 1
  // Lianas: thick green curves hanging from the top arch.
  c.lineCap = 'round'
  atTop(c, () => { for (const [x0, x1, sag] of [[30, 140, 70], [190, 300, 60], [90, 240, 110]] as [number, number, number][]) {
    c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.beginPath(); c.moveTo(x0, 150); c.quadraticCurveTo((x0 + x1) / 2, 150 + sag, x1, 150); c.stroke()
    c.lineWidth = 3.5; c.strokeStyle = '#2f8a3e'; c.stroke()
    for (let k = 1; k < 6; k++) { const t = k / 6, x = x0 + (x1 - x0) * t, y = 150 + sag * 2 * t * (1 - t); frond(c, x, y, 14, 5, Math.PI / 2 + (k % 2 ? 0.5 : -0.5), k % 2 ? '#37c26b' : css(p.accent)) }
  } })
  // Vine ring round the totems with small leaves and lenses.
  const R = 62
  c.lineWidth = 10; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke()
  c.lineWidth = 5; c.strokeStyle = '#3f7d2a'; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke()
  c.lineWidth = 2; c.strokeStyle = '#8bd14a'; c.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU, r = R + Math.sin(a * 14) * 2.5; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) } c.stroke()
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; frond(c, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 12, 4.5, a + (i % 2 ? 0.8 : -0.8), i % 3 ? '#37c26b' : css(p.accent2)) }
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; lens(c, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 2.2, i % 2 ? p.accent3 : p.accent) }
  c.restore()
  // Outlanes and inlanes in leaf green and orange, with rollover lights.
  const out: [number, number][] = [[13, 440], [37, 440], [37, 604], [13, 604]]
  const inl: [number, number][] = [[43, 452], [64, 452], [64, 470], [100, 540], [92, 552], [43, 506]]
  for (const flip of [false, true]) {
    const f = (pts: [number, number][]) => pts.map(([x, y]) => [flip ? m(x) : x, y] as [number, number])
    band(c, f(out), 0x14653a, p.base)
    band(c, f(inl), p.accent2, 0x1f9d55)
  }
  for (const flip of [false, true]) {
    const X = (x: number) => flip ? m(x) : x
    lens(c, X(25), 500, 4.6, p.accent3); lens(c, X(25), 560, 4.6, p.accent)
    lens(c, X(54), 474, 4.2, p.accent3)
    printText(c, X(25), 532, 'KICK', 0xffffff, 5.5, flip ? 90 : -90)
  }
  jaguarArt(c, p)
  printText(c, 118, 352, 'LIANA', p.accent3, 9)
  // Shot arrows as leaves pointing up each lane.
  for (const [x, y, a] of [[92, 72, -0.7]] as [number, number, number][]) for (let k = 0; k < 3; k++) {
    const px = x + Math.sin(a) * k * 15, py = y - Math.cos(a) * k * 15
    frond(c, px - Math.sin(a) * 7, py + Math.cos(a) * 7, 15, 6, a - Math.PI / 2, [css(p.accent3), css(p.accent), css(p.accent2)][k])
  }
}

/** El Antro, between the slings: a giant record with the level meters of the desk climbing on both sides. */
function recordArt(c: C, p: TableDef['palette']) {
  const x = 164, y = 592
  c.save(); c.beginPath(); c.rect(66, 456, 196, 184); c.clip()
  for (let i = 0; i < 14; i++) for (const side of [-1, 1]) {
    const h = 5 + Math.round(4 + 3.5 * Math.sin(i * 1.3) + (i % 3)), bx = x + side * (8 + i * 9) - 3.5
    for (let k = 0; k < h; k++) { c.fillStyle = css(k > h - 3 ? p.accent3 : k > h - 6 ? p.accent : p.accent2, 0.55); c.fillRect(bx, 560 - k * 7, 7, 5) }
  }
  c.fillStyle = '#050307'; c.beginPath(); c.arc(x, y, 92, 0, TAU); c.fill()
  c.lineWidth = 3; c.strokeStyle = css(p.accent); c.stroke()
  for (let r = 40; r < 90; r += 2.4) { c.lineWidth = 0.7; c.strokeStyle = r % 12 < 2.4 ? css(p.accent2, 0.75) : 'rgba(255,255,255,0.13)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke() }
  for (const [a, col] of [[-2.2, p.accent], [-1.15, p.accent2]] as const) { c.fillStyle = css(col, 0.4); c.beginPath(); c.moveTo(x, y); c.arc(x, y, 90, a, a + 0.34); c.closePath(); c.fill() }
  c.fillStyle = linear(c, x, y - 36, x, y + 36, [[0, css(p.accent3)], [1, css(p.accent)]]); c.beginPath(); c.arc(x, y, 36, 0, TAU); c.fill(); c.lineWidth = 2; c.strokeStyle = '#050307'; c.stroke()
  printText(c, x, y - 20, 'CARA A', 0x1a0716, 8)
  c.restore()
}

/** Amazonia, between the slings: the jaguar of the club, face to face with the player. Flat colour and thick keylines. */
function jaguarArt(c: C, p: TableDef['palette']) {
  const K = '#07130a'
  c.save(); c.translate(164, 556); c.lineJoin = 'round'
  // Mane of leaves.
  for (let i = 0; i < 19; i++) { const a = Math.PI * 0.98 + i / 18 * Math.PI * 1.04; c.save(); c.rotate(a); frond(c, 40, 0, 44 + (i % 2) * 12, 17, 0, [css(p.accent), '#1f9d55', '#37c26b', css(p.accent2)][i % 4]); c.restore() }
  const shape = (pts: number[][], fill: string | CanvasGradient, w = 2.2) => { for (const s of [1, -1]) { c.beginPath(); pts.forEach(([a, b, q, r], i) => { if (!i) c.moveTo(a * s, b); else if (q === undefined) c.lineTo(a * s, b); else c.quadraticCurveTo(a * s, b, q * s, r) }); c.closePath(); c.fillStyle = fill; c.fill(); if (w) { c.lineWidth = w; c.strokeStyle = K; c.stroke() } } }
  shape([[22, -40], [32, -66, 52, -52], [58, -34, 46, -22]], '#2f8f3a'); shape([[30, -42], [36, -56, 47, -47], [50, -36, 42, -30]], css(p.accent), 0)
  // Head: the two halves share the centre line.
  c.beginPath(); c.moveTo(0, -48); c.bezierCurveTo(40, -50, 62, -20, 54, 12); c.bezierCurveTo(48, 40, 26, 54, 0, 56); c.bezierCurveTo(-26, 54, -48, 40, -54, 12); c.bezierCurveTo(-62, -20, -40, -50, 0, -48)
  c.fillStyle = linear(c, 0, -48, 0, 56, [[0, '#b6ff2e'], [0.45, '#37c26b'], [1, '#0f6a3a']]); c.fill(); c.lineWidth = 3; c.strokeStyle = K; c.stroke()
  // Brows, eyes, muzzle, nose and open mouth.
  shape([[6, -14], [22, -30, 46, -20], [30, -22, 10, -6]], K, 0)
  shape([[9, -5], [22, -22, 42, -12], [32, 4, 9, -5]], linear(c, 0, -16, 0, 2, [[0, '#fff27a'], [1, css(p.accent2)]]))
  shape([[24, -15], [28.5, -8, 25, 0], [20.5, -8, 24, -15]], K, 0)
  shape([[0, 12], [30, 8, 32, 26], [24, 40, 0, 34]], '#e9ffc0', 1.6)
  c.beginPath(); c.moveTo(-12, 8); c.quadraticCurveTo(0, 3, 12, 8); c.quadraticCurveTo(8, 20, 0, 21); c.quadraticCurveTo(-8, 20, -12, 8); c.fillStyle = css(p.accent); c.fill(); c.lineWidth = 2; c.strokeStyle = K; c.stroke()
  // Rosettes.
  for (const s of [-1, 1]) for (const [x, y, r] of [[12, -34, 4], [27, -36, 3.4], [44, -4, 4], [46, 12, 3.6], [38, 24, 3.4]]) { c.fillStyle = K; c.beginPath(); c.ellipse(x * s, y, r * 1.25, r * 0.85, s * (0.5 + y * 0.02), 0, TAU); c.fill(); c.fillStyle = '#37c26b'; c.beginPath(); c.ellipse(x * s, y, r * 0.6, r * 0.35, s * (0.5 + y * 0.02), 0, TAU); c.fill() }
  c.restore()
}

/** Shangó, between the slings: hands up against the orange light, like the photos of the night. */
function handsArt(c: C, p: TableDef['palette']) {
  c.save(); c.beginPath(); c.rect(66, 440, 196, 200); c.clip()
  const x = 163, y = 612
  for (const [r, col] of [[128, 0x7a1604], [100, 0xc43408], [74, p.accent], [48, 0xffa83a], [24, 0xffe6a8]] as const) { c.fillStyle = css(col, 0.92); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill() }
  for (let i = 0; i < 13; i++) { const a = Math.PI + (i + 0.25) / 13 * Math.PI; c.fillStyle = 'rgba(60,8,0,0.28)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 150, a, a + 0.11); c.closePath(); c.fill() }
  // Arms: tapered silhouettes with open hands, fists and one phone, rim-lit in orange.
  const arm = (bx: number, hx: number, hy: number, kind: number, k: number) => {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'
    const a = Math.atan2(hy - 625, hx - bx)
    const strokes = (grow: number, col: string) => {
      c.strokeStyle = col; c.fillStyle = col
      c.lineWidth = 9 * k + grow; c.beginPath(); c.moveTo(bx, 640); c.quadraticCurveTo(bx + (hx - bx) * 0.2, hy + (625 - hy) * 0.45, hx, hy); c.stroke()
      c.save(); c.translate(hx, hy); c.rotate(a + Math.PI / 2)
      c.beginPath(); c.ellipse(0, -4 * k, 5.6 * k + grow / 2, 6.6 * k + grow / 2, 0, 0, TAU); c.fill()
      if (kind === 0) for (const f of [-0.75, -0.3, 0.05, 0.4]) { c.lineWidth = 2.7 * k + grow; c.beginPath(); c.moveTo(Math.sin(f) * 4 * k, -7 * k); c.lineTo(Math.sin(f) * 14 * k, -8 * k - Math.cos(f) * 10 * k); c.stroke() }
      if (kind === 2) for (const f of [-2.6, 2.6]) { c.lineWidth = 3 * k + grow; c.beginPath(); c.moveTo(f * k, -8 * k); c.lineTo(f * 1.7 * k, -19 * k); c.stroke() }
      if (kind === 3) { c.lineWidth = grow; rr(c, -5 * k, -24 * k, 10 * k, 17 * k, 1.5); c.fill(); if (grow) c.stroke(); else { c.fillStyle = css(p.accent2); c.fillRect(-3.8 * k, -22.5 * k, 7.6 * k, 13 * k) } }
      c.restore()
    }
    strokes(2.4, css(0xffb35c)); strokes(0, '#120503'); c.restore()
  }
  arm(84, 90, 540, 0, 1.45); arm(116, 121, 520, 2, 1.45); arm(214, 206, 520, 3, 1.45); arm(244, 238, 540, 1, 1.5)
  // Heads of the front row, one with a cap turned back.
  for (const [hx, hy, r] of [[102, 594, 13], [136, 602, 12], [163, 592, 13], [192, 602, 12], [226, 594, 13]]) {
    c.fillStyle = '#120503'; c.strokeStyle = css(0xffb35c); c.lineWidth = 1.6
    rr(c, hx - r * 1.7, hy + r * 0.8, r * 3.4, 40, 10); c.fill(); c.stroke(); c.beginPath(); c.arc(hx, hy, r, 0, TAU); c.fill(); c.stroke()
  }
  c.restore()
}

/** Shangó, centre of the table: a LED wall with a lightning bolt drawn in dots. */
export const LED = { x: 100, y: 366, cols: 19, rows: 13, step: 7 }
export function ledBolt(col: number, row: number) {
  const x = col - 9, y = row - 6, slant = -y * 0.55
  return y < 0 ? x >= slant - 3 && x <= slant + 1.5 : y === 0 ? x >= -5 && x <= 5 : x >= slant - 1 && x <= slant + 3 - y * 0.35
}
function ledWall(c: C, p: TableDef['palette']) {
  const { x, y, cols, rows, step } = LED, w = cols * step, h = rows * step
  shadowed(c, () => { rr(c, x - 4, y - 4, w + 7, h + 7, 4); c.fillStyle = '#080403'; c.fill() }, 6)
  c.lineWidth = 1.6; c.strokeStyle = linear(c, x, y, x + w, y + h, [[0, '#d8c8bc'], [0.5, '#5a463a'], [1, '#c8b6a8']]); c.stroke()
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const on = ledBolt(k, r), cx = x + k * step + 3, cy = y + r * step + 3
    c.fillStyle = on ? radial(c, cx, cy, 0, 3, [[0, '#fff6d8'], [0.6, css(p.accent3)], [1, css(p.accent)]]) : '#3a1608'
    c.beginPath(); c.arc(cx, cy, on ? 2.9 : 1.9, 0, TAU); c.fill()
  }
}

/** Final pass: soft vignette, gloss sweep of the clear coat and a fine print grain. */
function finish(c: C, canvas: HTMLCanvasElement, seed: number) {
  c.save(); clipField(c)
  c.globalCompositeOperation = 'multiply'
  c.fillStyle = radial(c, 180, 330 - E / 2, 120 + E / 2, 420 + E / 2, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(120,115,130,1)']]); c.fillRect(0, -E, 360, 640 + E)
  c.globalCompositeOperation = 'screen'
  c.fillStyle = linear(c, 0, 0, 360, 640, [[0, 'rgba(255,255,255,0)'], [0.42, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,0.05)'], [0.58, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(0, -E, 360, 640 + E)
  // Ball wear: the clear coat dulls where the ball rolls most (in front of the flippers, the inlanes, the centre
  // shot and the top orbit), like a table that has been played.
  c.globalCompositeOperation = 'screen'; c.lineCap = 'round'
  const wear = (w: number, a: number, path: (c: C) => void) => { c.save(); c.filter = 'blur(6px)'; c.strokeStyle = `rgba(220,215,230,${a})`; c.lineWidth = w; c.beginPath(); path(c); c.stroke(); c.restore() }
  wear(34, 0.05, k => { k.moveTo(120, 566); k.quadraticCurveTo(164, 590, 208, 566) })
  wear(14, 0.045, k => { k.moveTo(56, 470); k.lineTo(118, 556) }); wear(14, 0.045, k => { k.moveTo(272, 470); k.lineTo(210, 556) })
  wear(18, 0.035, k => { k.moveTo(164, 560); k.lineTo(164, 330) })
  wear(12, 0.03, k => { k.ellipse(180, 124 - E, 150, 98, 0, Math.PI * 1.05, Math.PI * 1.95) })
  // Fine scratches in the clear coat.
  const sr = rng(seed + 5)
  for (let i = 0; i < 70 + E / 6; i++) { const x = 30 + sr() * 300, y = 160 - E + sr() * (420 + E), l = 6 + sr() * 18, a = sr() * Math.PI; c.strokeStyle = `rgba(255,255,255,${0.02 + sr() * 0.03})`; c.lineWidth = 0.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke() }
  c.restore()
  const ctx = canvas.getContext('2d')!, img = ctx.getImageData(0, 0, canvas.width, canvas.height), px = img.data, rnd = rng(seed)
  for (let i = 0; i < px.length; i += 4) { const n = (rnd() - 0.5) * 14; px[i] += n; px[i + 1] += n; px[i + 2] += n }
  ctx.putImageData(img, 0, 0)
}

function paintAntro(c: C, def: TableDef) {
  const p = def.palette
  base(c, def, linear(c, 0, 0, 0, 640, [[0, '#1d1226'], [0.5, '#170e1f'], [1, '#0d0812']]))
  c.save(); clipField(c)
  // Brick wall under the arch, each brick with its own shade and a mortar line.
  const rnd = rng(11)
  for (let y = 18; y < 142; y += 10) for (let x = (y / 10) % 2 ? -6 : 8; x < 360; x += 28) {
    const k = rnd() * 0.25
    c.fillStyle = linear(c, x, y, x, y + 9, [[0, tint(0x4a2232, 0.05 + k)], [1, tint(0x2a1220, -k)]]); c.fillRect(x + 1, y + 1, 26, 8.5)
    c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(x + 1, y + 1, 26, 1)
  }
  c.fillStyle = linear(c, 0, 110, 0, 150, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(23,14,31,1)']]); c.fillRect(0, 110, 360, 40)
  // Carpet-like floor texture and coloured light pools from the booth.
  for (let i = 0; i < 2600; i++) { c.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.12)'; c.fillRect(12 + rnd() * 306, 140 + rnd() * 470, 1.2, 1.2) }
  c.globalCompositeOperation = 'screen'
  pool(c, 164, 210, 140, p.accent2, 0.22); pool(c, 164, 420, 110, p.accent, 0.16); pool(c, 60, 360, 70, p.accent3, 0.1)
  c.globalCompositeOperation = 'source-over'
  c.restore()
  // Worn floor stencil of the collective, gaffer tape holding cables and drink rings by the bar.
  c.save(); c.globalAlpha = 0.07; c.font = `${F.displayWeight} 40px ${F.display}`; c.textAlign = 'center'; c.fillStyle = '#ffffff'; c.translate(164, 345); c.rotate(-0.08); c.fillText('DANZ', 0, 0); c.restore()
  for (const [x, y, a] of [[70, 300, 0.5], [250, 330, -0.4], [200, 470, 0.1]] as [number, number, number][]) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = 'rgba(40,40,44,0.85)'; c.fillRect(-14, -3, 28, 6); c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(-14, -3, 28, 1); c.restore() }
  c.strokeStyle = 'rgba(10,6,14,0.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(70, 300); c.bezierCurveTo(120, 250, 210, 360, 250, 330); c.stroke()
  for (const [x, y, r] of [[48, 440, 5], [54, 448, 4.2], [40, 452, 4.6]] as [number, number, number][]) { c.strokeStyle = 'rgba(201,138,44,0.18)'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, r, 0.3, TAU - 0.4); c.stroke() }
  // DJ booth: brushed metal desk, two decks with vinyl grooves and a mixer.
  shadowed(c, () => { rr(c, 112, 74, 104, 40, 5); c.fillStyle = linear(c, 0, 74, 0, 114, [[0, '#2b2a33'], [1, '#09090c']]); c.fill() }, 8)
  c.strokeStyle = css(p.accent2, 0.9); c.lineWidth = 1.6; glow(c, p.accent2, 6, () => { rr(c, 112, 74, 104, 40, 5); c.stroke() })
  for (const x of [136, 192]) {
    c.fillStyle = radial(c, x - 3, 89, 1, 14, [[0, '#2d2d36'], [1, '#060608']]); c.beginPath(); c.arc(x, 92, 13, 0, TAU); c.fill()
    for (let r = 4; r < 12; r += 1.3) { c.strokeStyle = 'rgba(255,255,255,0.06)'; c.lineWidth = 0.4; c.beginPath(); c.arc(x, 92, r, 0, TAU); c.stroke() }
    c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, 92, 10, -2.3, -1.4); c.stroke()
    lens(c, x, 92, 2.6, p.accent)
  }
  c.fillStyle = linear(c, 156, 0, 172, 0, [[0, '#1a1a20'], [0.5, '#34343e'], [1, '#141418']]); c.fillRect(156, 80, 16, 26)
  for (let i = 0; i < 3; i++) { c.fillStyle = css(p.accent3, 0.9); c.fillRect(158.5 + i * 4.5, 84 + i * 4, 2.2, 7) }
  speaker(c, 72, 66, 30, 52, p.accent2); speaker(c, 226, 66, 30, 52, p.accent2)
  discoBall(c, 164, 198, 13)
  // Dance floor: a chrome-edged stage, then glass tiles with depth, lit from below by drawLights.
  shadowed(c, () => { c.fillStyle = '#07050a'; c.fillRect(107, 374, 112, 80) }, 4)
  c.strokeStyle = linear(c, 107, 374, 219, 454, [[0, '#f2f3f8'], [0.5, '#8d8f9c'], [1, '#e6e8ef']]); c.lineWidth = 2; c.strokeRect(107, 374, 112, 80)
  for (let r = 0; r < 4; r++) for (let col = 0; col < 6; col++) {
    const x = 111 + col * 18, y = 378 + r * 18
    shadowed(c, () => { c.fillStyle = linear(c, x, y, x + 16, y + 16, [[0, '#2a1c34'], [1, '#0d0712']]); c.fillRect(x, y, 16, 16) }, 2, 0.5, 0.5, 1)
    c.fillStyle = 'rgba(255,255,255,0.07)'; c.fillRect(x, y, 16, 1.2); c.fillRect(x, y, 1.2, 16)
  }
  // Bar along the drop targets: wooden counter with bottles behind glass.
  shadowed(c, () => wood(c, 12, 304, 22, 110, 0x5a3418, 5, true), 6)
  bottles(c, 16, 312, 6, 17)
  { const SL = sideLanes(def.layout), n = def.text.sideNames ?? ['', '']; if (SL.left && n[0]) printText(c, SL.left.cx, SL.left.top + 26, n[0], 0xff3d8b, 9); if (SL.right && n[1]) printText(c, SL.right.cx, SL.right.top + 26, n[1], 0xffc94a, 8) }
  printText(c, 23, 430, 'BARRA', 0xc98a2c, 7, -90)
  
}

function leaf(c: C, x: number, y: number, len: number, w: number, angle: number, color: number, alpha = 1) {
  c.save(); c.translate(x, y); c.rotate(angle); c.globalAlpha = alpha
  c.beginPath(); c.moveTo(-len / 2, 0); c.quadraticCurveTo(0, -w, len / 2, 0); c.quadraticCurveTo(0, w, -len / 2, 0)
  c.fillStyle = linear(c, 0, -w / 2, 0, w / 2, [[0, tint(color, 0.3)], [0.5, css(color)], [1, tint(color, -0.45)]]); c.fill()
  c.strokeStyle = tint(color, -0.6, 0.6); c.lineWidth = 0.6; c.beginPath(); c.moveTo(-len / 2, 0); c.lineTo(len / 2, 0); c.stroke()
  c.restore()
}

function paintAmazonia(c: C, def: TableDef) {
  const p = def.palette, rnd = rng(23)
  base(c, def, linear(c, 0, 0, 0, 640, [[0, '#121016'], [1, '#0a090d']]))
  c.save(); clipField(c)
  // Graffiti mural: magenta and green leaves on the dark wall under the arch and down the outer lanes.
  const mural = [0xe0218a, 0xff5fb8, 0x1f9d55, 0x37c26b, 0x8a1f6b, 0x14653a]
  atTop(c, () => { for (let i = 0; i < 46; i++) { const a = Math.PI + (i / 45) * Math.PI, rr2 = 0.82 + rnd() * 0.18, x = 180 + Math.cos(a) * 160 * rr2, y = 124 + Math.sin(a) * 104 * rr2; leaf(c, x, y, 28 + rnd() * 16, 13, a + Math.PI / 2 + (rnd() - 0.5) * 1.4, mural[i % 6], 0.92) } })
  for (let y = 150 - Math.floor(E / 18) * 18, k = 0; y < 450; y += 18, k++) { leaf(c, 16 + rnd() * 6, y, 26, 12, 0.3 + rnd(), mural[k % 6], 0.8); leaf(c, 312 + rnd() * 4, y + 9, 26, 12, Math.PI - 0.3 - rnd(), mural[(k * 2) % 6], 0.8) }
  // Parquet: planks with their own tone, grain lines and a varnish sheen.
  for (let y = 300; y < 600; y += 8) {
    const off = ((y / 8) % 3) * 22
    for (let x = 12 - off; x < 318; x += 66) {
      const x0 = Math.max(12, x), w = Math.min(65, 318 - x0), tone = [0x4a3220, 0x3e2a1b, 0x45301e, 0x3a2718][Math.floor(rnd() * 4)]
      c.fillStyle = linear(c, x0, y, x0, y + 8, [[0, tint(tone, 0.12)], [1, tint(tone, -0.2)]]); c.fillRect(x0, y, w, 7.5)
      for (let k = 0; k < 3; k++) { c.strokeStyle = tint(tone, -0.45, 0.4); c.lineWidth = 0.3; c.beginPath(); c.moveTo(x0, y + 1.5 + k * 2.2 + rnd()); c.bezierCurveTo(x0 + w * 0.3, y + 1 + k * 2.2 + rnd() * 2, x0 + w * 0.7, y + 2 + k * 2.2, x0 + w, y + 1.5 + k * 2.2 + rnd()); c.stroke() }
      c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(x0, y, 0.6, 7.5)
    }
    c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(12, y + 7.5, 306, 0.6)
  }
  c.fillStyle = linear(c, 0, 290, 0, 312, [[0, 'rgba(18,16,22,1)'], [1, 'rgba(18,16,22,0)']]); c.fillRect(12, 290, 306, 22)
  c.globalCompositeOperation = 'screen'
  pool(c, 164, 160 - E, 150, p.accent, 0.14); pool(c, 92, 352, 70, p.accent3, 0.1); pool(c, 238, 322, 70, p.accent2, 0.12); pool(c, 164, 470, 90, p.accent, 0.12)
  c.globalCompositeOperation = 'source-over'
  // Leaf shadows from the plants over the dance floor, soft and dark.
  c.save(); c.filter = 'blur(3px)'; c.globalCompositeOperation = 'multiply'
  for (let k = 0; k < 18; k++) { const x = k % 2 ? 30 + rnd() * 60 : 240 + rnd() * 70, y = 310 + rnd() * 250; leaf(c, x, y, 30 + rnd() * 20, 12, rnd() * Math.PI, 0x2a2a2a, 0.35) }
  c.restore()
  c.restore()
  atTop(c, () => {
  // Green carved relief in the side lanes, embossed: light from the top left, shadow bottom right.
  for (const [x0, w] of [[12, 48], [266, 50]] as const) {
    shadowed(c, () => { c.fillStyle = linear(c, x0, 160, x0 + w, 305, [[0, '#86b44c'], [1, '#4d7a2a']]); c.fillRect(x0, 160, w, 145) }, 5)
    for (let k = 0; k < 6; k++) for (const [dy, col] of [[0.9, 'rgba(255,255,255,0.35)'], [-0.9, 'rgba(20,45,10,0.8)']] as const) {
      c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath()
      for (let t = 0; t <= 24; t++) { const yy = 168 + k * 24 + Math.sin(t * 0.45 + k) * 5 + dy, xx = x0 + t * w / 24; if (t) c.lineTo(xx, yy); else c.moveTo(xx, yy) }
      c.stroke()
    }
    c.fillStyle = 'rgba(20,45,10,0.85)'; c.beginPath(); c.arc(x0 + w * 0.35, 236, 2.6, 0, TAU); c.arc(x0 + w * 0.65, 236, 2.6, 0, TAU); c.fill(); c.fillRect(x0 + w * 0.35, 246, w * 0.3, 2)
  }
  // Light truss and moving heads.
  c.strokeStyle = linear(c, 0, 38, 0, 48, [[0, '#9a9aa4'], [1, '#45454c']]); c.lineWidth = 2
  c.beginPath(); c.moveTo(70, 40); c.lineTo(290, 40); c.moveTo(70, 46); c.lineTo(290, 46); for (let x = 70; x < 290; x += 10) { c.moveTo(x, 40); c.lineTo(x + 10, 46) } c.stroke()
  for (const x of [90, 140, 220, 270]) shadowed(c, () => { rr(c, x - 6, 46, 12, 10, 2.5); c.fillStyle = linear(c, x - 6, 46, x + 6, 56, [[0, '#3a3a42'], [1, '#0b0b0e']]); c.fill() }, 3)
  // Booth with the AMAZONIA LED screen between two plants.
  shadowed(c, () => { rr(c, 114, 96, 100, 22, 3); c.fillStyle = linear(c, 0, 96, 0, 118, [[0, '#8cbc52'], [1, '#4d7a2a']]); c.fill() }, 6)
  shadowed(c, () => { c.fillStyle = '#16061c'; c.fillRect(122, 62, 84, 30) }, 6)
  c.strokeStyle = '#3a3a44'; c.lineWidth = 2; c.strokeRect(122, 62, 84, 30)
  neonText(c, 164, 77, 'AMAZONIA', p.accent, 15, 0)
  for (const x of [104, 224]) {
    shadowed(c, () => { c.fillStyle = linear(c, x - 6, 0, x + 6, 0, [[0, '#45454e'], [1, '#18181c']]); c.fillRect(x - 6, 104, 12, 14) }, 3)
    for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.3; leaf(c, x + Math.cos(a) * 10, 98 + Math.sin(a) * 12, 24, 5.5, a, k % 2 ? 0x2f8f3a : 0x4fc25a) }
  }
  })
  // Bar with bottles behind the drop bank.
  shadowed(c, () => { c.fillStyle = linear(c, 292, 0, 316, 0, [[0, '#26262d'], [1, '#0e0e12']]); c.fillRect(292, 312, 24, 112) }, 6)
  bottles(c, 301, 320, 6, 17)
  // Columns painted in neon blobs around the posts.
  for (const q of def.layout.posts) {
    const blobs = [0xff3fae, 0xb6ff2e, 0xff7a1a, 0x3d8bff, 0xffe14a]
    shadowed(c, () => { c.fillStyle = '#111'; c.beginPath(); c.arc(q.x, q.y, 13, 0, TAU); c.fill() }, 5)
    for (let k = 0; k < 11; k++) { const a = k * 2.4, r = 4 + (k % 3) * 2; c.fillStyle = radial(c, q.x + Math.cos(a) * 6 - 1, q.y + Math.sin(a) * 6 - 1, 0, r, [[0, tint(blobs[k % 5], 0.35)], [1, tint(blobs[k % 5], -0.3)]]); c.beginPath(); c.arc(q.x + Math.cos(a) * 6, q.y + Math.sin(a) * 6, r, 0, TAU); c.fill() }
  }
  // Jaguar carved around the saucer.
  if (def.layout.saucer) {
    const { x, y } = def.layout.saucer
    shadowed(c, () => { c.fillStyle = radial(c, x - 6, y - 10, 2, 28, [[0, '#9ccc5c'], [1, '#3f6420']]); c.beginPath(); c.ellipse(x, y - 4, 22, 26, 0, 0, TAU); c.fill() }, 6)
    c.fillStyle = 'rgba(20,45,10,0.9)'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 10, y - 26); c.lineTo(x + s * 18, y - 34); c.lineTo(x + s * 19, y - 22); c.closePath(); c.fill() }
  }
  for (const [x, y] of [[92, 330], [238, 300]] as const) discoBall(c, x, y, 9)
  printText(c, 36, 154 - E, 'MURAL', p.accent, 7); printText(c, 291, 154 - E, 'RELIEVE', p.accent3, 7); printText(c, 40, 412, 'JAGUAR', p.accent2, 6)
  
}

/** Paper lantern hanging from a wire, glowing orange, as in the club. */
function lantern(c: C, x: number, y: number, w: number, h: number) {
  c.strokeStyle = 'rgba(40,30,25,0.9)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, y - h / 2 - 40); c.lineTo(x, y - h / 2); c.stroke()
  glow(c, 0xff8a2a, 14, () => { rr(c, x - w / 2, y - h / 2, w, h, w * 0.25); c.fillStyle = linear(c, x - w / 2, 0, x + w / 2, 0, [[0, '#b8420a'], [0.5, '#ffb35c'], [1, '#b8420a']]); c.fill() })
  c.strokeStyle = 'rgba(90,30,5,0.6)'; c.lineWidth = 0.6; for (let k = 1; k < 5; k++) { const yy = y - h / 2 + k * h / 5; c.beginPath(); c.moveTo(x - w / 2 + 1, yy); c.lineTo(x + w / 2 - 1, yy); c.stroke() }
  c.fillStyle = '#1a0c06'; c.fillRect(x - w / 2 - 1, y - h / 2 - 2, w + 2, 2.5); c.fillRect(x - w / 2 - 1, y + h / 2 - 0.5, w + 2, 2.5)
}
/** LED blinder: a 5×5 grid of amber cells in a black frame (lit on the beat by drawLights). */
function blinder(c: C, x: number, y: number, s: number) {
  shadowed(c, () => { rr(c, x, y, s, s, 2); c.fillStyle = '#060404'; c.fill() }, 5)
  const cell = s / 5
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { c.fillStyle = radial(c, x + cell * (i + 0.5), y + cell * (j + 0.5), 0, cell * 0.45, [[0, '#ffd9a0'], [0.5, '#c2601a'], [1, '#2a1208']]); c.beginPath(); c.arc(x + cell * (i + 0.5), y + cell * (j + 0.5), cell * 0.36, 0, TAU); c.fill() }
}

function paintShango(c: C, def: TableDef) {
  const p = def.palette, rnd = rng(53)
  base(c, def, linear(c, 0, 0, 0, 640, [[0, '#1a0c07'], [0.5, '#120806'], [1, '#0a0504']]))
  c.save(); clipField(c)
  // Black-painted floor with a fine flake, warm haze from the moving heads and teal spill from the decks.
  for (let i = 0; i < 3400; i++) { c.fillStyle = rnd() > 0.5 ? 'rgba(255,160,90,0.05)' : 'rgba(0,0,0,0.3)'; c.fillRect(12 + rnd() * 306, 120 - E + rnd() * (490 + E), 0.9, 0.9) }
  c.globalCompositeOperation = 'screen'
  c.translate(0, -E)
  pool(c, 164, 120, 170, p.accent, 0.22); pool(c, 164, 330, 130, p.accent, 0.12); pool(c, 164, 70, 70, p.accent2, 0.2); pool(c, 260, 430, 90, 0xff3a10, 0.1)
  // Moving-head beams crossing the room from the truss, like the photos.
  const beam = (x0: number, y0: number, x1: number, y1: number, w: number, a: number) => {
    c.save(); c.filter = 'blur(3px)'; c.fillStyle = linear(c, x0, y0, x1, y1, [[0, css(0xffb070, a)], [1, css(p.accent, 0)]])
    const ang = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(ang), ny = Math.cos(ang)
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 + nx * w, y1 + ny * w); c.lineTo(x1 - nx * w, y1 - ny * w); c.closePath(); c.fill(); c.restore()
  }
  beam(70, 44, 290, 420, 26, 0.32); beam(290, 44, 60, 440, 26, 0.32); beam(120, 44, 220, 560, 18, 0.2); beam(240, 44, 110, 560, 18, 0.2)
  c.globalCompositeOperation = 'source-over'
  c.restore()
  atTop(c, () => {
  // Ceiling: black truss with moving heads and LED blinders.
  c.strokeStyle = linear(c, 0, 26, 0, 36, [[0, '#a4a7b0'], [1, '#4a4d55']]); c.lineWidth = 1.8
  c.beginPath(); c.moveTo(56, 28); c.lineTo(304, 28); c.moveTo(56, 35); c.lineTo(304, 35); for (let x = 56; x < 304; x += 9) { c.moveTo(x, 28); c.lineTo(x + 9, 35) } c.stroke()
  for (const x of [70, 120, 240, 290]) { shadowed(c, () => { rr(c, x - 6, 36, 12, 10, 3); c.fillStyle = '#0b0b0d'; c.fill() }, 3); c.fillStyle = radial(c, x, 44, 0, 4, [[0, '#fff3d6'], [1, css(p.accent, 0.4)]]); c.beginPath(); c.arc(x, 44, 3, 0, TAU); c.fill() }
  blinder(c, 40, 54, 22); blinder(c, 298, 54, 22)
  // The neon sign of the collective, tilted on the back wall.
  neonText(c, 164, 50, 'DANZCOLLECTIVE', p.accent, 12, -4, F.label)
  // DJ booth: two decks and a mixer with teal screens.
  shadowed(c, () => { rr(c, 102, 62, 124, 32, 4); c.fillStyle = linear(c, 0, 62, 0, 94, [[0, '#1c1c22'], [1, '#07070a']]); c.fill() }, 8)
  for (const x of [124, 204]) {
    c.fillStyle = radial(c, x, 78, 2, 12, [[0, '#2c2f36'], [0.8, '#0c0d10'], [1, '#3a3d45']]); c.beginPath(); c.arc(x, 78, 11, 0, TAU); c.fill()
    glow(c, p.accent2, 6, () => { c.strokeStyle = css(p.accent2, 0.9); c.lineWidth = 1.2; c.beginPath(); c.arc(x, 78, 11, 0, TAU); c.stroke() })
    c.fillStyle = css(p.accent2, 0.5); c.beginPath(); c.arc(x, 78, 3, 0, TAU); c.fill()
  }
  glow(c, p.accent2, 6, () => { c.fillStyle = linear(c, 146, 66, 182, 74, [[0, css(p.accent2, 0.8)], [1, css(0x0a6f7a)]]); c.fillRect(146, 66, 36, 9) })
  for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) { c.fillStyle = (k + j) % 3 ? '#3a3d45' : css(p.accent, 0.9); c.beginPath(); c.arc(150 + k * 9, 81 + j * 4.5, 1.3, 0, TAU); c.fill() }
  })
  // Paper lanterns hanging along the sides.
  lantern(c, 298, 286, 12, 18); lantern(c, 298, 386, 12, 18); lantern(c, 28, 170, 12, 18); lantern(c, 300, -10, 12, 18)
  // The drum (centre lock): hide, rim and rope tension.
  if (def.layout.saucer) {
    const { x, y } = def.layout.saucer
    shadowed(c, () => { c.fillStyle = radial(c, x - 4, y - 4, 2, 26, [[0, '#e9d3a8'], [0.7, '#b08a5a'], [1, '#5a3a1a']]); c.beginPath(); c.arc(x, y, 24, 0, TAU); c.fill() }, 7)
    c.strokeStyle = '#2a1608'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 23, 0, TAU); c.stroke()
    c.strokeStyle = 'rgba(240,220,180,0.8)'; c.lineWidth = 0.9
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, b = (k + 0.5) / 16 * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * 23, y + Math.sin(a) * 23); c.lineTo(x + Math.cos(b) * 16, y + Math.sin(b) * 16); c.stroke() }
    
  }
}

function paintJokano(c: C, def: TableDef) {
  const p = def.palette
  base(c, def, linear(c, 0, 0, 0, 640, [[0, '#1b1b21'], [1, '#0e0e12']]))
  c.save(); clipField(c)
  c.globalCompositeOperation = 'screen'; pool(c, 164, 260, 160, p.accent2, 0.14); pool(c, 164, 470, 100, p.accent, 0.14); c.globalCompositeOperation = 'source-over'
  c.restore()
  neonText(c, 164, 480, 'JOKANO', p.accent, 30, -6)
  printText(c, 164, 505, 'TWO HANDS · AFTERPARTY', p.accent2, 6)
}

/** Paints the whole static playfield of a table into a canvas (720 × 1280). */
export function paintPlayfield(def: TableDef, scale = 2): HTMLCanvasElement {
  S = scale; E = def.layout.extra ?? 0
  F = fontsFor(def.id)
  const canvas = document.createElement('canvas'); canvas.width = 360 * S; canvas.height = (640 + E) * S
  const c = canvas.getContext('2d')!
  c.scale(S, S); c.translate(0, E)
  if (def.id === 'antro') paintAntro(c, def)
  else if (def.id === 'amazonia') paintAmazonia(c, def)
  else if (def.id === 'shango') paintShango(c, def)
  else paintJokano(c, def)
  if (def.id === 'antro' || def.id === 'amazonia' || def.id === 'shango') proArt(c, def)
  shooterLane(c, def)
  contactShadows(c, def)
  inserts(c, def)
  marquee(c, def)
  if (def.id !== 'shango') crowd(c, def.palette.accent, def.order * 7 + 3)
  // Apron: printed instruction band under the flippers.
  c.fillStyle = linear(c, 0, 600, 0, 640, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.7)']]); c.fillRect(0, 600, 360, 40)
  finish(c, canvas, def.order * 101 + 7)
  return canvas
}
