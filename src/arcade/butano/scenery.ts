import { INK, dot, line, type Ctx } from './hero'
import { box, bottle } from './cast'
import { surface } from './engine'
import { H, W, type Floor, type Level } from './levels'

/** BUTANO · what does not move: painted once per screen and size, then blitted. */
export const DISPLAY = "'Groove Anton',Impact,'Arial Narrow',Arial,sans-serif"
const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed & 0xffff) / 0xffff }
const shade = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16), f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})` }
const wash = (ctx: Ctx, stops: [number, string][], x0 = 0, y0 = 0, x1 = 0, y1 = H) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of stops) g.addColorStop(o, c); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) }

function bricks(ctx: Ctx, base: string, mortar: string, seed: number, bw = 15, bh = 5.2) {
  const r = rng(seed); ctx.fillStyle = mortar; ctx.fillRect(0, 0, W, H)
  for (let y = 0, row = 0; y < H; y += bh, row++) for (let x = row % 2 ? -bw / 2 : 0; x < W; x += bw) { ctx.fillStyle = shade(base, 0.86 + r() * 0.26); ctx.fillRect(x + 0.45, y + 0.45, bw - 0.9, bh - 0.9) }
}
function shutterWindow(ctx: Ctx, x: number, y: number, w: number, h: number, open: number, lit = false) {
  box(ctx, x - 3, y - 3, w + 6, h + 6, 1, '#5b2f33', 0); ctx.fillStyle = lit ? '#ffcf7d' : '#28324a'; ctx.fillRect(x, y, w, h)
  if (!lit) { ctx.fillStyle = '#ffffff14'; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w * 0.55, y); ctx.lineTo(x + w * 0.8, y); ctx.lineTo(x + w * 0.25, y + h); ctx.fill() }
  const sh = h * (1 - open); ctx.fillStyle = '#6f7f74'; ctx.fillRect(x, y, w, sh); ctx.fillStyle = '#53625a'; for (let i = 0; i < sh; i += 3.4) ctx.fillRect(x, y + i, w, 1)
  ctx.fillStyle = '#c99a7d'; ctx.fillRect(x - 5, y + h + 2, w + 10, 3.4)
}
function balcony(ctx: Ctx, x: number, y: number, w: number, seed: number) {
  const r = rng(seed); ctx.strokeStyle = '#2f2030'; ctx.lineWidth = 1.1
  ctx.beginPath(); for (let i = 0; i <= w; i += 4.4) { ctx.moveTo(x + i, y); ctx.lineTo(x + i, y + 20) } ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 1, y); ctx.lineTo(x + w + 1, y); ctx.moveTo(x - 1, y + 20); ctx.lineTo(x + w + 1, y + 20); ctx.stroke()
  for (let i = 0; i < 3; i++) { const px = x + 6 + r() * (w - 12); for (let k = 0; k < 7; k++) dot(ctx, px + (r() - 0.5) * 11, y + 1 - r() * 6 + (r() > 0.7 ? 9 : 0), 1.6 + r() * 1.8, ['#47684f', '#5a7f5b', '#38543f'][k % 3]); if (r() > 0.4) dot(ctx, px, y - 5, 1.5, '#c95a6a') }
}

/** Walkable edges: always the brightest thing on the wall, so you never doubt where you can stand. */
function ledge(ctx: Ctx, f: Floor, top: string, body: string, under: string, deep = 9) {
  const y0 = f.y0, y1 = f.y1, a = f.x0 <= 0 ? -4 : f.x0, b = f.x1 >= W ? W + 4 : f.x1
  const quad = (o0: number, o1: number, c: string) => { ctx.beginPath(); ctx.moveTo(a, y0 + o0); ctx.lineTo(b, y1 + o0); ctx.lineTo(b, y1 + o1); ctx.lineTo(a, y0 + o1); ctx.closePath(); ctx.fillStyle = c; ctx.fill() }
  quad(deep, deep + 9, 'rgba(20,8,24,.34)'); quad(-1.6, deep + 1.6, INK); quad(0, deep, body); quad(0, 3.4, top); quad(deep - 2.4, deep, under)
  ctx.strokeStyle = 'rgba(27,18,36,.28)'; ctx.lineWidth = 1; for (let x = a + 24; x < b - 6; x += 24) { const y = surface(f, x); ctx.beginPath(); ctx.moveTo(x, y + 3.4); ctx.lineTo(x, y + deep - 2); ctx.stroke() }
  if (f.x0 > 0) { ctx.fillStyle = INK; ctx.fillRect(a - 1.6, y0 - 1.6, 1.8, deep + 3.2) } if (f.x1 < W) { ctx.fillStyle = INK; ctx.fillRect(b - 0.2, y1 - 1.6, 1.8, deep + 3.2) }
}
function ladder(ctx: Ctx, level: Level, i: number) {
  const l = level.ladders[i], low = surface(level.floors[l.lower], l.x), high = surface(level.floors[l.upper], l.x) - (l.broken ? -9 : 9)
  const cut0 = low - (low - high) * 0.44, cut1 = high + (low - high) * 0.22
  const parts: [number, number][] = l.broken ? [[low, cut0], [cut1, high]] : [[low, high]]
  for (const pass of [0, 1]) for (const [b, t] of parts) {
    ctx.strokeStyle = pass ? (l.broken ? '#b3ab9d' : '#ffe9a8') : INK; ctx.lineCap = 'round'; ctx.lineWidth = pass ? 2.4 : 5
    ctx.beginPath(); for (const dx of [-9, 9]) { ctx.moveTo(l.x + dx, b - 1); ctx.lineTo(l.x + dx, t) } ctx.stroke()
    ctx.lineWidth = pass ? 2 : 4.4; ctx.beginPath(); for (let y = b - 7; y > t + 2; y -= 8.6) { ctx.moveTo(l.x - 9, y); ctx.lineTo(l.x + 9, y) } ctx.stroke()
  }
  if (l.broken) { ctx.save(); ctx.translate(l.x + 9, cut0 + 1); ctx.rotate(0.7); line(ctx, [[0, 0], [-14, 2]], 4.4, INK); line(ctx, [[0, 0], [-14, 2]], 2, '#b3ab9d'); ctx.restore(); ctx.save(); ctx.translate(l.x, cut0 + 13); box(ctx, -8, -5, 16, 10, 2, '#ffd84a', 1.6); line(ctx, [[-3, -2.4], [3, 2.6]], 1.7, INK); line(ctx, [[3, -2.4], [-3, 2.6]], 1.7, INK); ctx.restore() }
}
function pavement(ctx: Ctx, y: number) {
  ctx.fillStyle = '#6d6474'; ctx.fillRect(0, y, W, H - y); ctx.strokeStyle = '#4f4758'; ctx.lineWidth = 1
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(0, y + 5 + i * 8); ctx.lineTo(W, y + 5 + i * 8); ctx.stroke() } for (let x = -30; x < W + 30; x += 15) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (x - 180) * 0.12, H); ctx.stroke() }
  const r = rng(9); for (let i = 0; i < 16; i++) leaf(ctx, r() * W, y + 5 + r() * (H - y - 8), r() * 6, ['#d98a3a', '#b9602f', '#e0ab4a'][i % 3], 0.8 + r() * 0.5)
}
/** Plane-tree leaf. */
export function leaf(ctx: Ctx, x: number, y: number, rot: number, c: string, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, 5); for (const [a, b] of [[-2, 2], [-5, 2.4], [-3.6, -0.6], [-5.4, -3], [-2, -2.6], [0, -6], [2, -2.6], [5.4, -3], [3.6, -0.6], [5, 2.4], [2, 2]] as const) ctx.lineTo(a, b); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#0003'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(0, 6.5); ctx.lineTo(0, -4); ctx.stroke(); ctx.restore()
}

function fachada(ctx: Ctx, level: Level) {
  bricks(ctx, '#8a4a47', '#5d3238', 5)
  // Course bands and the perforated brick panel of the ground floor.
  ctx.fillStyle = '#74383b'; for (const y of [150, 234, 318, 402, 486]) { ctx.fillRect(0, y, W, 6); for (let x = 0; x < W; x += 6) { ctx.fillStyle = x % 12 ? '#7f4141' : '#6a3338'; ctx.fillRect(x, y, 5, 6) } }
  const rows = [30, 146, 230, 312, 396]
  rows.forEach((y, i) => { for (const [k, x] of [18, 104, 216, 306].entries()) { if (y === 30 && k === 1) continue; const lit = (i * 3 + k * 5) % 7 === 2; shutterWindow(ctx, x, y, 34, 34, ((i * 5 + k * 3) % 4) / 3.4, lit); if ((i + k) % 2 === 0) balcony(ctx, x - 5, y + 21, 44, i * 9 + k + 3) } })
  // Drainpipe, meter box, a poster of ours.
  line(ctx, [[347, 0], [347, 500]], 7, '#3a2a35'); line(ctx, [[346, 0], [346, 500]], 3, '#5e6a78'); for (let y = 40; y < 500; y += 70) { ctx.fillStyle = '#2d2230'; ctx.fillRect(341, y, 12, 4) }
  // Street level: shop with its shutter down, doorway, delivery truck.
  ctx.fillStyle = '#53303a'; ctx.fillRect(0, 468, W, 80); box(ctx, 108, 500, 70, 42, 1, '#7d8794', 1.6); ctx.fillStyle = '#68717e'; for (let y = 503; y < 540; y += 4) ctx.fillRect(110, y, 66, 1.4)
  ctx.save(); ctx.translate(64, 516); ctx.rotate(-0.06); ctx.font = `23px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.fillStyle = '#e94b8a'; ctx.fillText('DANZ', 0, 6); ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.6; ctx.strokeText('DANZ', 0, 6); ctx.restore()
  box(ctx, 214, 478, 40, 62, 1, '#2f3f4c', 1.8); ctx.fillStyle = '#4c6070'; ctx.fillRect(218, 483, 14, 52); ctx.fillRect(236, 483, 14, 52); dot(ctx, 234, 512, 1.6, '#ffd84a')
  box(ctx, -30, 494, 52, 34, 4, '#ff8a30', 2); ctx.fillStyle = '#fff1dc'; ctx.fillRect(-28, 508, 48, 5); bottle(ctx, 4, 483, 0.95); bottle(ctx, -8, 483, 0.95); box(ctx, 14, 520, 11, 6, 1, '#d8dde8', 1.2); dot(ctx, 2, 533, 8, INK); dot(ctx, 2, 533, 4, '#8f96a6')
  pavement(ctx, 540)
  wash(ctx, [[0, 'rgba(255,170,96,.30)'], [0.35, 'rgba(255,120,110,.08)'], [1, 'rgba(28,16,60,.42)']], W, 0, 40, H)
  // Home: the only open window, light on.
  const gx = level.goal.x, gy = surface(level.floors[level.goal.floor], gx)
  box(ctx, gx - 21, gy - 62, 42, 62, 1, '#f5e6cf', 2); ctx.fillStyle = '#ffd98a'; ctx.fillRect(gx - 17, gy - 58, 34, 58); ctx.fillStyle = '#e8a95d'; ctx.fillRect(gx - 17, gy - 16, 34, 16); box(ctx, gx - 14, gy - 13, 28, 10, 3, '#fff7ea', 1.2); box(ctx, gx - 13, gy - 16, 10, 6, 3, '#dfe6f5', 1.2)
}

function patio(ctx: Ctx) {
  // Rendered inner walls: cool, worn, with a shaft of light down the middle.
  wash(ctx, [[0, '#7fb0ab'], [0.5, '#4f7f86'], [1, '#2c4a5c']])
  const r = rng(21); for (let i = 0; i < 70; i++) { ctx.globalAlpha = 0.05 + r() * 0.07; ctx.fillStyle = r() > 0.5 ? '#fff' : '#12303c'; ctx.beginPath(); ctx.ellipse(r() * W, r() * H, 10 + r() * 34, 6 + r() * 20, r() * 3, 0, Math.PI * 2); ctx.fill() } ctx.globalAlpha = 1
  ctx.fillStyle = 'rgba(16,40,52,.34)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(116, 0); ctx.lineTo(116, H); ctx.lineTo(0, H); ctx.fill(); ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(244, 0); ctx.lineTo(244, H); ctx.lineTo(W, H); ctx.fill()
  ctx.strokeStyle = 'rgba(14,34,46,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(116, 130); ctx.lineTo(116, H); ctx.moveTo(244, 130); ctx.lineTo(244, H); ctx.stroke()
  for (const [i, y] of [148, 232, 316, 400, 484].entries()) { for (const [k, x] of [58, 268].entries()) { const lit = (i + k) % 3 === 1; box(ctx, x, y, 30, 26, 1, '#e4efe9', 0); ctx.fillStyle = lit ? '#ffd27d' : '#1e3446'; ctx.fillRect(x + 3, y + 3, 24, 20); ctx.fillStyle = '#e4efe9'; ctx.fillRect(x + 14, y + 3, 2, 20); if (!lit) { ctx.fillStyle = '#ffffff1e'; ctx.fillRect(x + 4, y + 4, 9, 18) } } if (i % 2) { box(ctx, 164, y - 2, 32, 22, 2, '#dfe7ea', 1.2); ctx.strokeStyle = '#8fa3ab'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(175, y + 9, 7, 0, Math.PI * 2); ctx.stroke(); for (let q = 0; q < 4; q++) { ctx.fillStyle = '#9db0b8'; ctx.fillRect(185, y + 3 + q * 4, 8, 1.4) } } }
  for (const x of [108, 252]) { line(ctx, [[x, 130], [x, 540]], 6, '#1f3a48'); line(ctx, [[x - 0.8, 130], [x - 0.8, 540]], 2.4, '#8fb7bb') }
  // Still laundry in the background.
  const cloth = ['#f6d5dd', '#ffe39a', '#bfe3ff', '#e7e2ff', '#ffc09b']
  for (const [n, y] of [250, 334, 418, 496].entries()) { ctx.strokeStyle = 'rgba(230,244,246,.5)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(116, y - 60 + 40); ctx.quadraticCurveTo(180, y - 12, 244, y - 20); ctx.stroke(); ctx.globalAlpha = 0.4; for (let i = 0; i < 4; i++) { ctx.fillStyle = cloth[(i + n) % 5]; ctx.fillRect(126 + i * 29, y - 17, 17, 18 + ((i * 7 + n * 5) % 11)) } ctx.globalAlpha = 1 }
  // Top gallery: the neighbour's long window.
  ctx.fillStyle = '#c7ddd6'; ctx.fillRect(0, 18, W, 102); ctx.fillStyle = '#a9c6c0'; ctx.fillRect(0, 96, W, 24); for (let x = 6; x < W; x += 12) { ctx.fillStyle = '#93b4b0'; ctx.fillRect(x, 100, 6, 6); ctx.fillRect(x + 6, 107, 6, 6) }
  box(ctx, 68, 26, 224, 40, 2, '#33485a', 2.2); wash2(ctx, 70, 28, 220, 36, '#2a3b52', '#56779a'); ctx.fillStyle = '#e8b9c8'; ctx.beginPath(); ctx.moveTo(70, 28); ctx.quadraticCurveTo(90, 40, 76, 64); ctx.lineTo(70, 64); ctx.fill(); ctx.beginPath(); ctx.moveTo(290, 28); ctx.quadraticCurveTo(270, 40, 284, 64); ctx.lineTo(290, 64); ctx.fill()
  // Way out to the roof.
  box(ctx, 26, 58, 40, 62, 1, '#2f6b58', 2.2); ctx.fillStyle = '#fff0b8'; ctx.fillRect(31, 63, 30, 57); ctx.fillStyle = '#ffd36b'; ctx.fillRect(31, 63, 30, 12)
  wash(ctx, [[0, 'rgba(255,226,170,.34)'], [0.4, 'rgba(255,226,170,.05)'], [1, 'rgba(10,18,52,.4)']])
}
function wash2(ctx: Ctx, x: number, y: number, w: number, h: number, a: string, b: string) { const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(x, y, w, h) }

function azotea(ctx: Ctx, level: Level) {
  wash(ctx, [[0, '#4b2f73'], [0.24, '#a34a7f'], [0.46, '#ee7a66'], [0.68, '#ffb765'], [1, '#ffe0a0']])
  const sun = ctx.createRadialGradient(262, 330, 10, 262, 330, 200); sun.addColorStop(0, 'rgba(255,246,204,.95)'); sun.addColorStop(0.16, 'rgba(255,226,140,.6)'); sun.addColorStop(1, 'rgba(255,180,110,0)'); ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H); dot(ctx, 262, 330, 40, '#fff3c4')
  for (const [x, y, w, o] of [[60, 80, 90, 0.35], [250, 56, 120, 0.28], [130, 170, 150, 0.25], [320, 210, 110, 0.3], [30, 260, 120, 0.22]] as const) { ctx.globalAlpha = o; ctx.fillStyle = '#ffd6c4'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(x + (i - 2.5) * w * 0.16, y + Math.sin(i * 2) * 3, w * 0.17, 5.5, 0, 0, Math.PI * 2); ctx.fill() } } ctx.globalAlpha = 1
  // Two layers of rooftops against the light.
  const r = rng(33)
  for (const [base, c, hmin, hmax] of [[430, '#b45a6d', 50, 130], [500, '#7a3b63', 40, 120]] as const) { ctx.fillStyle = c; let x = -10; while (x < W) { const w = 22 + r() * 34, h = hmin + r() * (hmax - hmin); ctx.fillRect(x, base - h, w, H); if (r() > 0.45) { ctx.fillRect(x + w * 0.4, base - h - 16, 1.4, 16); ctx.fillRect(x + w * 0.4 - 6, base - h - 14, 13, 1.3); ctx.fillRect(x + w * 0.4 - 4, base - h - 9, 9, 1.3) } else if (r() > 0.5) { ctx.fillRect(x + 4, base - h - 9, 11, 9) } ctx.fillStyle = '#ffd98a'; for (let k = 0; k < 4; k++) if (r() > 0.5) ctx.fillRect(x + 4 + r() * (w - 10), base - h + 8 + r() * (h - 14), 2.4, 3.4); ctx.fillStyle = c; x += w + 1 } }
  // Terrace walls under every floor.
  for (const f of level.floors) {
    if (f.id === 0) continue
    const drop = 26, g = ctx.createLinearGradient(0, f.y0 + 8, 0, f.y0 + 8 + drop); g.addColorStop(0, 'rgba(74,34,74,.92)'); g.addColorStop(1, 'rgba(74,34,74,0)'); ctx.fillStyle = g; ctx.fillRect(f.x0 + 3, f.y0 + 8, f.x1 - f.x0 - 6, drop)
    for (const x of [f.x0 + 8, f.x1 - 14]) if (x > 0 && x < W - 8) { ctx.fillStyle = '#4a224a'; ctx.fillRect(x, f.y0 + 8, 6, 78) }
  }
  // Aerials, dish, water tank: silhouettes, clearly not walkable.
  const mast = (x: number, y: number, h: number) => { line(ctx, [[x, y], [x, y - h]], 2, '#3b1d43'); for (const [o, w] of [[0, 11], [5, 8], [10, 5]] as const) line(ctx, [[x - w, y - h + o], [x + w, y - h + o]], 1.4, '#3b1d43') }
  mast(26, 456, 46); mast(334, 288, 44); mast(306, 204, 40); mast(20, 288, 38)
  ctx.save(); ctx.translate(140, 360); ctx.rotate(-0.5); ctx.fillStyle = '#d9b7bd'; ctx.beginPath(); ctx.ellipse(0, 0, 12, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); line(ctx, [[140, 360], [140, 372]], 2, '#3b1d43')
  box(ctx, 96, 512, 34, 28, 3, '#8f5670', 1.4); box(ctx, 92, 507, 42, 7, 3, '#a96a80', 1.4); box(ctx, 236, 518, 46, 22, 2, '#7d4a68', 1.4)
  // The stair head: home is behind this door.
  const x = level.goal.x, y = surface(level.floors[level.goal.floor], x)
  box(ctx, x - 27, y - 68, 56, 68, 1, '#f3e2d4', 2.2); ctx.fillStyle = '#d9bfb6'; ctx.fillRect(x + 12, y - 66, 15, 66); box(ctx, x - 32, y - 74, 66, 9, 2, '#c4584c', 2)
}

export function paint(ctx: Ctx, level: Level) {
  if (level.id === 'fachada') fachada(ctx, level); else if (level.id === 'patio') patio(ctx); else azotea(ctx, level)
  const look = { fachada: ['#fff0d2', '#e3bd97', '#a87560'], patio: ['#f2fff4', '#a9d3c4', '#5f9189'], azotea: ['#ffd9b0', '#d9705a', '#93404d'] }[level.id]
  for (const f of level.floors) if (f.id || level.id !== 'fachada') ledge(ctx, f, look[0], look[1], look[2], f.id ? 9 : 40); else ledge(ctx, f, '#d9d2dc', '#a29aaa', '#7a7284', 7)
  level.ladders.forEach((_, i) => ladder(ctx, level, i))
}
