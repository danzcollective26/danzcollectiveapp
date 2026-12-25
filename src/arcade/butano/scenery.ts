import { surface } from './engine'
import { H, W, type Floor, type Level } from './levels'
import { BOTTLE, PALETTE as C, sprite } from './sprites'

/**
 * BUTANO · the three sets, painted once per screen on a 180 × 282 board (half the logical size).
 * Whole pixels only: no gradients, no smoothing. Black stays black so the cast reads at a glance.
 */
export const PW = W / 2
export const PH = H / 2
type Ctx = CanvasRenderingContext2D
const rect = (c: Ctx, x: number, y: number, w: number, h: number, color: string) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h) }
const frame = (c: Ctx, x: number, y: number, w: number, h: number, color: string) => { rect(c, x, y, w, 1, color); rect(c, x, y + h - 1, w, 1, color); rect(c, x, y, 1, h, color); rect(c, x + w - 1, y, 1, h, color) }
const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed & 0xffff) / 0xffff }
export const py = (f: Floor, x: number) => Math.round(surface(f, x * 2) / 2)

type Look = { top: string; body: string; dark: string; ladder: string; rung: string }
const LOOK: Record<Level['id'], Look> = {
  fachada: { top: '#fcd8a0', body: '#d0582c', dark: '#7c2814', ladder: C.y, rung: '#c89010' },
  patio: { top: '#e0fcf0', body: '#30a890', dark: '#105850', ladder: C.v, rung: '#b0407c' },
  azotea: { top: '#fcc4f0', body: '#a038c0', dark: '#501870', ladder: C.c, rung: '#1c84b8' },
}

/** A floor is five pixels thick: a bright lip, two courses of brick, tile or rivets, and a dark base. */
function floor(c: Ctx, level: Level, f: Floor) {
  const look = LOOK[level.id], a = Math.round(f.x0 / 2), b = Math.round(f.x1 / 2)
  for (let x = a; x < b; x++) {
    const y = py(f, x), i = x - a
    rect(c, x, y - 1, 1, 8, C.k); rect(c, x, y, 1, 1, look.top)
    if (level.id === 'fachada') { rect(c, x, y + 1, 1, 2, i % 8 === 7 ? look.dark : look.body); rect(c, x, y + 3, 1, 1, look.dark); rect(c, x, y + 4, 1, 2, i % 8 === 3 ? look.dark : look.body) }
    else if (level.id === 'patio') { const q = Math.floor(i / 4) % 2; rect(c, x, y + 1, 1, 2, q ? look.body : look.dark); rect(c, x, y + 3, 1, 2, q ? look.dark : look.body); rect(c, x, y + 5, 1, 1, look.dark) }
    else { rect(c, x, y + 1, 1, 4, look.body); rect(c, x, y + 5, 1, 1, look.dark); if (i % 10 === 4) rect(c, x, y + 2, 1, 2, look.top); if (i % 10 === 9) rect(c, x, y + 1, 1, 4, look.dark) }
  }
}
function ladder(c: Ctx, level: Level, i: number) {
  const l = level.ladders[i], look = LOOK[level.id], x = Math.round(l.x / 2) - 4, low = py(level.floors[l.lower], l.x / 2), high = py(level.floors[l.upper], l.x / 2)
  const bit = (top: number, bottom: number) => { rect(c, x - 1, top, 11, bottom - top, C.k); for (let y = bottom - 3; y > top; y -= 4) rect(c, x + 1, y, 7, 1, look.rung); rect(c, x, top, 1, bottom - top, look.ladder); rect(c, x + 8, top, 1, bottom - top, look.ladder) }
  if (!l.broken) { bit(high - 5, low); return }
  bit(low - Math.round((low - high) * 0.44), low); bit(high + 6, high + 14)
  // Missing rungs, bent rail and a red cross: this one does not get you up.
  const y = low - Math.round((low - high) * 0.44); rect(c, x + 8, y, 1, 4, C.k); rect(c, x + 9, y + 1, 1, 3, look.ladder)
  for (let k = 0; k < 5; k++) { rect(c, x + 2 + k, y - 8 + k, 1, 1, C.r); rect(c, x + 6 - k, y - 8 + k, 1, 1, C.r) }
}
function pane(c: Ctx, x: number, y: number, w: number, h: number, lit: string | null, edge: string) {
  frame(c, x, y, w, h, edge); if (lit) { rect(c, x + 1, y + 1, w - 2, h - 2, lit); rect(c, x + (w >> 1), y + 1, 1, h - 2, edge); rect(c, x + 1, y + (h >> 1), w - 2, 1, edge) } else for (let i = y + 2; i < y + h - 1; i += 2) rect(c, x + 2, i, w - 4, 1, edge)
}
/** DANZ in 5 × 7 blocks. */
const LETTERS = [['1111.', '1...1', '1...1', '1...1', '1...1', '1...1', '1111.'], ['.111.', '1...1', '1...1', '11111', '1...1', '1...1', '1...1'], ['1...1', '11..1', '11..1', '1.1.1', '1..11', '1..11', '1...1'], ['11111', '....1', '...1.', '..1..', '.1...', '1....', '11111']]
function danz(c: Ctx, x: number, y: number, color: string, shade: string) { for (const [o, col] of [[1, shade], [0, color]] as const) LETTERS.forEach((g, n) => g.forEach((r, j) => [...r].forEach((v, i) => { if (v === '1') rect(c, x + n * 7 + i + o, y + j + o, 1, 1, col) }))) }

function fachada(c: Ctx, level: Level) {
  const r = rng(12), dim = '#301434', line = '#48204c'
  // A few loose bricks tell you it is a wall; the rest is night.
  for (let i = 0; i < 74; i++) { const x = Math.floor(r() * 22) * 8 + 2, y = Math.floor(r() * 62) * 4 + 6; rect(c, x + (y % 8 ? 4 : 0), y, 7, 3, dim) }
  for (const [row, y] of [16, 72, 114, 156, 198].entries()) for (const [k, x] of [14, 58, 106, 150].entries()) {
    if (row === 0 && k < 2) continue
    const lit = (row * 3 + k * 5) % 7; pane(c, x, y, 15, 17, lit === 2 ? '#c88018' : lit === 5 ? '#205890' : null, line)
    if ((row + k) % 2) { for (let i = 0; i < 21; i += 3) rect(c, x - 3 + i, y + 11, 1, 8, '#6c3880'); rect(c, x - 3, y + 11, 21, 1, '#6c3880'); rect(c, x - 3, y + 18, 21, 1, '#6c3880'); rect(c, x + 1, y + 9, 3, 2, '#186830'); rect(c, x + 9, y + 9, 4, 2, '#186830'); rect(c, x + 10, y + 8, 1, 1, '#a02848') }
  }
  // Street level: shutter, front door, the tag on the wall and the delivery truck.
  for (let y = 252; y < 269; y += 2) rect(c, 55, y, 35, 1, '#404868'); frame(c, 54, 250, 37, 20, '#5c6890')
  frame(c, 108, 240, 20, 30, '#7058a8'); rect(c, 110, 242, 7, 26, '#302058'); rect(c, 119, 242, 7, 26, '#302058'); rect(c, 124, 256, 1, 2, C.y)
  danz(c, 25, 251, '#fc4c9c', '#58104c')
  c.drawImage(sprite(BOTTLE), -6, 233); c.drawImage(sprite(BOTTLE), 1, 233)
  rect(c, 0, 248, 12, 15, C.o); rect(c, 0, 253, 12, 2, C.w); rect(c, 0, 261, 12, 2, C.O); rect(c, 11, 258, 2, 2, C.r); rect(c, 0, 263, 8, 5, C.K); rect(c, 1, 264, 4, 3, C.b)
  for (let y = 271; y < PH; y += 4) for (let x = (y % 8 ? 0 : -6); x < PW; x += 12) { rect(c, x, y, 11, 3, '#2c3450') }
  for (let i = 0; i < 15; i++) { const x = Math.floor(r() * PW), y = 272 + Math.floor(r() * 8); rect(c, x, y, 2, 1, i % 2 ? '#c86818' : '#a03c10'); rect(c, x + 1, y - 1, 1, 1, '#fca030') }
  // Home: the one open window, light on, bed made.
  const x = level.goal.x / 2, y = py(level.floors[level.goal.floor], x)
  rect(c, x - 11, y - 31, 22, 31, C.w); rect(c, x - 9, y - 29, 18, 29, '#fcc84c'); rect(c, x - 9, y - 29, 18, 2, C.Y); rect(c, x - 9, y - 6, 18, 6, '#3c50b8'); rect(c, x - 9, y - 8, 7, 3, C.w); rect(c, x - 9, y - 5, 18, 1, C.c)
}

function patio(c: Ctx) {
  const line = '#184858', r = rng(5)
  for (let i = 0; i < 60; i++) rect(c, Math.floor(r() * PW), 66 + Math.floor(r() * 200), 2, 1, '#0c2834')
  for (const x of [57, 122]) { rect(c, x, 65, 1, 205, line); rect(c, x + 2, 65, 1, 205, line); for (let y = 76; y < 268; y += 21) rect(c, x - 1, y, 5, 2, '#286c7c') }
  for (const [i, y] of [72, 114, 156, 198, 240].entries()) for (const [k, x] of [28, 136].entries()) pane(c, x, y, 15, 15, (i + k) % 3 === 1 ? '#c88018' : (i + k) % 3 === 2 ? '#1c4c80' : null, '#2c7c88')
  for (const y of [84, 168, 246]) { frame(c, 82, y, 17, 11, '#50708c'); frame(c, 85, y + 2, 7, 7, '#38506c'); rect(c, 94, y + 3, 3, 1, '#38506c'); rect(c, 94, y + 5, 3, 1, '#38506c') }
  // Top gallery, where the neighbour lives, and the way out to the roof.
  for (let x = 0; x < PW; x += 8) for (let y = 38; y < 60; y += 8) { rect(c, x, y, 4, 4, '#103844'); rect(c, x + 4, y + 4, 4, 4, '#103844') }
  rect(c, 34, 11, 113, 23, C.w); rect(c, 36, 13, 109, 20, '#101c50'); for (const x of [36, 139]) { rect(c, x, 13, 6, 20, C.V); rect(c, x + 2, 13, 1, 20, C.v); rect(c, x + 4, 13, 1, 20, C.v) }
  rect(c, 32, 33, 117, 2, '#30a890'); rect(c, 32, 35, 117, 1, '#105850')
  rect(c, 13, 29, 20, 31, '#e0fcf0'); rect(c, 15, 31, 16, 29, '#fcc84c'); for (let y = 34; y < 58; y += 4) rect(c, 15 + (y - 34) / 3, y, 16 - (y - 34) / 3, 2, C.Y)
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
function azotea(c: Ctx, level: Level) {
  // Dawn in five inks, ordered dither between them. No orange: the cylinders need that colour to themselves.
  const inks = ['#000000', '#1c0838', '#441058', '#741c70', '#a42c78', '#d04c84']
  for (let y = 84; y < PH; y++) { const v = Math.min(1, (y - 84) / 128) * (inks.length - 1.01), n = Math.floor(v); for (let x = 0; x < PW; x++) rect(c, x, y, 1, 1, inks[(v - n) * 16 > BAYER[(y % 4) * 4 + (x % 4)] ? n + 1 : n]) }
  const r = rng(77)
  for (let i = 0; i < 46; i++) rect(c, Math.floor(r() * PW), Math.floor(r() * 120), 1, 1, i % 5 ? '#7868a8' : C.w)
  for (let j = -9; j <= 9; j++) { const w = Math.floor(Math.sqrt(90 - j * j)); rect(c, 24 - w, 26 + j, w * 2, 1, '#fcf0c0') } for (const [x, y, w] of [[19, 22, 3], [26, 28, 4], [21, 31, 2]] as const) rect(c, x, y, w, 2, '#d8b878')
  for (const [base, ink, light] of [[246, '#2c0c40', '#fca848'], [270, '#140420', '#fcdc6c']] as const) { let x = -4; while (x < PW) { const w = 10 + Math.floor(r() * 15), h = 18 + Math.floor(r() * 40); rect(c, x, base - h, w, PH, ink); if (r() > 0.5) { rect(c, x + 4, base - h - 8, 1, 8, ink); rect(c, x + 2, base - h - 7, 5, 1, ink); rect(c, x + 3, base - h - 4, 3, 1, ink) } for (let k = 0; k < 5; k++) if (r() > 0.45) rect(c, x + 2 + Math.floor(r() * (w - 4)), base - h + 4 + Math.floor(r() * h * 0.8), 1, 2, light); x += w } }
  for (const f of level.floors) if (f.id) for (const x of [f.x0 / 2 + 4, f.x1 / 2 - 7]) if (x > 0 && x < PW - 3) { rect(c, x, f.y0 / 2 + 6, 3, 37, '#380c50'); rect(c, x, f.y0 / 2 + 6, 1, 37, '#681c84') }
  for (const [x, y, h] of [[14, 228, 24], [167, 144, 22], [153, 102, 20], [10, 144, 18]] as const) { rect(c, x, y - h, 1, h, '#c0a0d8'); for (const [o, w] of [[0, 9], [3, 7], [6, 5]] as const) rect(c, x - (w >> 1), y - h + o, w, 1, '#c0a0d8') }
  // Stair head: home is behind this door.
  const x = level.goal.x / 2, y = level.floors[level.goal.floor].y0 / 2
  rect(c, x - 14, y - 34, 28, 34, '#e0a8f0'); rect(c, x - 12, y - 32, 24, 32, '#501870'); rect(c, x - 16, y - 37, 32, 4, C.r); rect(c, x - 16, y - 37, 32, 1, C.p)
}

export function paint(c: Ctx, level: Level) {
  rect(c, 0, 0, PW, PH, '#000')
  if (level.id === 'fachada') fachada(c, level); else if (level.id === 'patio') patio(c); else azotea(c, level)
  for (const f of level.floors) floor(c, level, f)
  if (level.id === 'patio' || level.id === 'azotea') { const look = LOOK[level.id]; for (let y = 276; y < PH; y += 4) for (let x = 0; x < PW; x += 8) rect(c, x + (y % 8 ? 0 : 4), y, 7, 3, look.dark) }
  level.ladders.forEach((_, i) => ladder(c, level, i))
}
