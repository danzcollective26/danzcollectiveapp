import { surface } from './engine'
import { H, W, signWidth, type Floor, type Level, type Look } from './levels'
import { CRATE, CREW } from './crew'
import { BOTTLE, PALETTE as C, sprite } from './sprites'

/**
 * BUTANO · the five sets, painted once per screen on a 180 × 282 board (half the logical size).
 * Whole pixels only: no gradients, no smoothing. Black stays black so the cast reads at a glance.
 */
export const PW = W / 2
export const PH = H / 2
type Ctx = CanvasRenderingContext2D
const rect = (c: Ctx, x: number, y: number, w: number, h: number, color: string) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h) }
const frame = (c: Ctx, x: number, y: number, w: number, h: number, color: string) => { rect(c, x, y, w, 1, color); rect(c, x, y + h - 1, w, 1, color); rect(c, x, y, 1, h, color); rect(c, x + w - 1, y, 1, h, color) }
const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed & 0xffff) / 0xffff }
export const py = (f: Floor, x: number) => Math.round(surface(f, x * 2) / 2)

type Paint = { top: string; body: string; dark: string; ladder: string; rung: string }
const LOOK: Record<Look, Paint> = {
  fachada: { top: '#fcd8a0', body: '#d0582c', dark: '#7c2814', ladder: C.y, rung: '#c89010' },
  patio: { top: '#e0fcf0', body: '#30a890', dark: '#105850', ladder: C.v, rung: '#b0407c' },
  azotea: { top: '#fcc4f0', body: '#a038c0', dark: '#501870', ladder: C.c, rung: '#1c84b8' },
  estudio: { top: '#fce4b8', body: '#b07038', dark: '#5c3014', ladder: C.l, rung: '#7ca82c' },
  nube: { top: '#fcfcfc', body: '#c4ccf4', dark: '#8c7cd0', ladder: C.v, rung: C.V },
  club: { top: '#fcfcfc', body: '#3c2c88', dark: '#180c40', ladder: C.n, rung: '#208c48' },
}

/** Every career level has its own walls: the same set in somebody else's colours. */
const REPAINT: Record<string, Partial<Paint>> = {
  c1: { body: '#2c8cc0', dark: '#14486c', top: '#e0f4fc' }, c4: { body: '#8c3c58', dark: '#481830' }, c5: { body: '#d08020', dark: '#6c3c0c' }, c6: { body: '#a87c50', dark: '#583c20' },
  c7: { body: '#50505c', dark: '#1c1c28' }, c8: { body: '#a87018', dark: '#4c2c08' }, c9: { body: '#187c6c', dark: '#083830' }, c10: { top: '#fcf0a0', body: '#c89018', dark: '#5c3c08', ladder: C.y, rung: '#a87c10' }, c11: { top: '#fcc0cc', body: '#a82040', dark: '#4c0c20', ladder: '#fc90a8', rung: '#a83c58' }, c12: { body: '#4860b0', dark: '#202c60' },
}
const paintOf = (level: Level): Paint => ({ ...LOOK[level.look], ...REPAINT[level.id] })
/** A slide: a red metal one in the street, a tongue when it is Taro's. */
function chute(c: Ctx, level: Level, f: Floor) {
  const lick = level.look === 'estudio', a = Math.round(f.x0 / 2), b = Math.round(f.x1 / 2), right = f.y1 > f.y0, foot = right ? b : a
  if (!lick) for (const u of [0.2, 0.55]) { const x = Math.round(foot + (right ? -1 : 1) * (b - a) * (u + 0.2)), y = py(f, x); rect(c, x, y + 5, 2, Math.round(Math.max(f.y0, f.y1) / 2) - y - 5, '#405068') }
  for (let x = a; x < b; x++) {
    const y = py(f, x), end = Math.min(x - a, b - 1 - x), tip = Math.abs(x - foot)
    if (lick) { const h = tip < 3 ? 5 + tip : 9; rect(c, x, y - 1, 1, h + 2, C.k); rect(c, x, y, 1, 1, '#fcc4d0'); rect(c, x, y + 1, 1, h - 2, C.p); rect(c, x, y + h - 1, 1, 1, C.m); if (tip > 5) rect(c, x, y + 4, 1, 1, '#d0506c'); if ((x * 7) % 11 === 0) rect(c, x, y + 1, 1, 1, C.w) }
    else { rect(c, x, y - 4, 1, 11, C.k); rect(c, x, y - 3, 1, 2, end < 2 ? C.w : C.y); rect(c, x, y, 1, 1, C.w); rect(c, x, y + 1, 1, 4, (x + (right ? 0 : 3)) % 12 < 2 ? C.w : C.r); rect(c, x, y + 5, 1, 1, '#7c1420'); if (x % 9 === 0) rect(c, x, y - 1, 1, 1, C.Y) }
  }
}
/** A cloud to stand on: flat on top, puffs below. */
export function puff(c: Ctx, x0: number, w: number, y: number, look = LOOK.nube) {
  for (let i = 0; i < w; i++) { const u = (i % 12) - 6, h = Math.round(5 + Math.sqrt(Math.max(0, 36 - u * u)) * 0.7) - (i < 3 || i > w - 4 ? 3 : 0); rect(c, x0 + i, y - 1, 1, h + 2, C.k); rect(c, x0 + i, y, 1, h, look.body); rect(c, x0 + i, y, 1, 2, look.top); rect(c, x0 + i, y + h - 1, 1, 1, look.dark) }
}

/** A floor is five pixels thick: a bright lip, two courses of brick, tile or rivets, and a dark base. */
function floor(c: Ctx, level: Level, f: Floor) {
  const look = paintOf(level), a = Math.round(f.x0 / 2), b = Math.round(f.x1 / 2)
  if (f.chute) { chute(c, level, f); return }
  if (level.look === 'nube' && f.id) { puff(c, a, b - a, Math.round(f.y0 / 2)); return }
  for (let x = a; x < b; x++) {
    const y = py(f, x), i = x - a
    rect(c, x, y - 1, 1, 8, C.k); rect(c, x, y, 1, 1, look.top)
    if (f.belt) { rect(c, x, y + 1, 1, 4, '#34344c'); rect(c, x, y + 5, 1, 1, '#1c1c28'); if (i % 6 === 2) rect(c, x, y + 4, 2, 2, C.b) }
    else if (level.look === 'fachada') { rect(c, x, y + 1, 1, 2, i % 8 === 7 ? look.dark : look.body); rect(c, x, y + 3, 1, 1, look.dark); rect(c, x, y + 4, 1, 2, i % 8 === 3 ? look.dark : look.body) }
    else if (level.look === 'patio') { const q = Math.floor(i / 4) % 2; rect(c, x, y + 1, 1, 2, q ? look.body : look.dark); rect(c, x, y + 3, 1, 2, q ? look.dark : look.body); rect(c, x, y + 5, 1, 1, look.dark) }
    else if (level.look === 'estudio') { rect(c, x, y + 1, 1, 2, look.body); rect(c, x, y + 3, 1, 1, look.dark); rect(c, x, y + 4, 1, 1, look.body); rect(c, x, y + 5, 1, 1, look.dark); if (i % 14 === 9) rect(c, x, y + 1, 1, 2, look.dark); if (i % 14 === 3) rect(c, x, y + 4, 1, 1, look.dark) }
    else if (level.look === 'club') { const q = Math.floor(i / 8) % 4; rect(c, x, y + 1, 1, 4, i % 8 === 7 ? look.dark : [look.body, '#7c2c88', '#2c5cb0', '#7c2c88'][q]); rect(c, x, y + 5, 1, 1, look.dark) }
    else { rect(c, x, y + 1, 1, 4, look.body); rect(c, x, y + 5, 1, 1, look.dark); if (i % 10 === 4) rect(c, x, y + 2, 1, 2, look.top); if (i % 10 === 9) rect(c, x, y + 1, 1, 4, look.dark) }
    if (f.wet) { rect(c, x, y, 1, 1, i % 9 < 5 ? C.c : C.w); if (i % 9 < 2) rect(c, x, y + 1, 1, 1, C.c) }
  }
}
function ladder(c: Ctx, level: Level, i: number) {
  const l = level.ladders[i], look = paintOf(level), x = Math.round(l.x / 2) - 4, low = py(level.floors[l.lower], l.x / 2), high = py(level.floors[l.upper], l.x / 2)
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

/** 3 × 5 lettering for notices: small enough to be a joke you find, not a caption. */
const TINY: Record<string, string> = {
  A: '757755', B: '656566', C: '744447', D: '655556', E: '746447', F: '746444', G: '745557', H: '557555', I: '722227', J: '311157', K: '556655', L: '444447', M: '577555', N: '655555', O: '755557', P: '757444', Q: '755571', R: '756655', S: '747117', T: '722222', U: '555557', V: '555552', W: '555775', X: '552255', Y: '557222', Z: '712447',
  0: '755557', 1: '262227', 2: '717447', 3: '717117', 4: '557111', 5: '747117', 6: '747557', 7: '711222', 8: '757557', 9: '757117', '-': '007000', ':': '020020', '.': '000002', ' ': '000000',
}
const WIDE: Record<string, string[]> = { N: ['1..1', '11.1', '1111', '1.11', '1..1', '1..1'], M: ['1...1', '11.11', '1.1.1', '1...1', '1...1', '1...1'], W: ['1...1', '1...1', '1...1', '1.1.1', '11.11', '1...1'] }
const ACCENT: Record<string, string> = { Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U' }
function sign(c: Ctx, x: number, y: number, text: string, ink = 'k') {
  const letters = [...text].map(ch => WIDE[ch] ?? [...(TINY[ACCENT[ch] ?? ch] ?? TINY['-'])].map(b => Number(b).toString(2).padStart(3, '0').replaceAll('0', '.')))
  const w = signWidth(text)
  rect(c, x, y, w, 10, C.K); rect(c, x, y, w, 9, '#d8c8a0'); rect(c, x, y, w, 1, '#fcf0d0')
  let px = x + 2
  letters.forEach((g, n) => { if (ACCENT[text[n]]) rect(c, px + 1, y + 1, 1, 1, C[ink]); g.forEach((r, j) => [...r].forEach((v, i) => { if (v === '1') rect(c, px + i, y + 2 + j, 1, 1, C[ink]) })); px += g[0].length + 1 })
}
/** The first spot of the street wall that no ladder or awning covers. */
const spot = (level: Level, xs: number[]) => xs.find(x => ![...level.ladders.filter(l => l.lower === 0), ...level.bouncers.filter(b => b.floor === 0)].some(o => Math.abs(o.x / 2 - x - 14) < 20)) ?? xs[0]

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
  danz(c, spot(level, [25, 130]), 251, '#fc4c9c', '#58104c')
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
  const inks = ['#000000', '#12062a', '#260a40', '#3c1050', '#54165c', '#681c60']
  for (let y = 84; y < PH; y++) { const v = Math.min(1, (y - 84) / 128) * (inks.length - 1.01), n = Math.floor(v); for (let x = 0; x < PW; x++) rect(c, x, y, 1, 1, inks[(v - n) * 16 > BAYER[(y % 4) * 4 + (x % 4)] ? n + 1 : n]) }
  const r = rng(77)
  for (let i = 0; i < 46; i++) rect(c, Math.floor(r() * PW), Math.floor(r() * 120), 1, 1, i % 5 ? '#7868a8' : C.w)
  for (let j = -9; j <= 9; j++) { const w = Math.floor(Math.sqrt(90 - j * j)); rect(c, 24 - w, 26 + j, w * 2, 1, '#fcf0c0') } for (const [x, y, w] of [[19, 22, 3], [26, 28, 4], [21, 31, 2]] as const) rect(c, x, y, w, 2, '#d8b878')
  for (const [base, ink, light] of [[246, '#2c0c40', '#fca848'], [270, '#140420', '#fcdc6c']] as const) { let x = -4; while (x < PW) { const w = 10 + Math.floor(r() * 15), h = 18 + Math.floor(r() * 40); rect(c, x, base - h, w, PH, ink); if (r() > 0.5) { rect(c, x + 4, base - h - 8, 1, 8, ink); rect(c, x + 2, base - h - 7, 5, 1, ink); rect(c, x + 3, base - h - 4, 3, 1, ink) } for (let k = 0; k < 5; k++) if (r() > 0.45) rect(c, x + 2 + Math.floor(r() * (w - 4)), base - h + 4 + Math.floor(r() * h * 0.8), 1, 2, light); x += w } }
  for (const f of level.floors) if (f.id) for (const x of [f.x0 / 2 + 4, f.x1 / 2 - 7]) if (x > 0 && x < PW - 3) { rect(c, x, f.y0 / 2 + 6, 3, 37, '#380c50'); rect(c, x, f.y0 / 2 + 6, 1, 37, '#681c84') }
  const masts: readonly (readonly [number, number, number])[] = level.id === 'azotea' ? [[14, 228, 24], [167, 144, 22], [153, 102, 20], [10, 144, 18]] : level.floors.slice(1, -1).flatMap((f): [number, number, number][] => f.x0 === 0 && f.x1 > 80 ? [[24, f.y0 / 2, 20 + f.id]] : f.x1 === W && f.x0 < W - 80 ? [[156, f.y0 / 2, 16 + f.id]] : [])
  for (const [x, y, h] of masts) { rect(c, x, y - h, 1, h, '#c0a0d8'); for (const [o, w] of [[0, 9], [3, 7], [6, 5]] as const) rect(c, x - (w >> 1), y - h + o, w, 1, '#c0a0d8') }
  // Stair head: home is behind this door.
  const x = level.goal.x / 2, y = level.floors[level.goal.floor].y0 / 2
  rect(c, x - 14, y - 34, 28, 34, '#e0a8f0'); rect(c, x - 12, y - 32, 24, 32, '#501870'); rect(c, x - 16, y - 37, 32, 4, C.r); rect(c, x - 16, y - 37, 32, 1, C.p)
}

/** The studio: foam on the walls, a desk nobody may touch and a red lamp that says RECORDING. */
function estudio(c: Ctx, level: Level) {
  const line = '#20305c', r = rng(31)
  for (let y = 24; y < 270; y += 42) for (let x = 4; x < PW; x += 44) {
    const k = r()
    if (k < 0.34) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { rect(c, x + i * 7, y + j * 7, 6, 6, (i + j) % 2 ? '#141c40' : '#1c2858'); rect(c, x + i * 7, y + j * 7, (i + j) % 2 ? 6 : 1, (i + j) % 2 ? 1 : 6, line) }
    else if (k < 0.62) { rect(c, x, y + 20, 32, 2, '#4c2c1c'); for (let i = 0; i < 14; i++) rect(c, x + 1 + i * 2 + (i > 8 ? 2 : 0), y + 9 + (i % 4 === 1 ? 1 : 0), 1, 11, ['#8c2c40', '#2c6c88', '#8c7424', '#44346c', '#2c7848'][Math.floor(r() * 5)]) }
    else if (k < 0.82) { frame(c, x + 3, y, 14, 22, '#30406c'); for (const [dy, w] of [[6, 4], [15, 8]] as const) { rect(c, x + 10 - w / 2, y + dy - w / 2, w, w, '#141c40'); frame(c, x + 10 - w / 2, y + dy - w / 2, w, w, '#40548c') } }
    else { frame(c, x + 2, y + 2, 26, 15, '#30406c'); for (let i = 0; i < 11; i++) { const h = 2 + Math.floor(r() * 9); rect(c, x + 4 + i * 2, y + 10 - (h >> 1), 1, h, '#2c8c98') } rect(c, x + 12, y + 17, 6, 3, '#30406c') }
  }
  // Ground floor: mixing desk, chair and the neon with six petals.
  rect(c, 118, 256, 44, 3, '#5c6890'); rect(c, 120, 259, 2, 11, '#404868'); rect(c, 158, 259, 2, 11, '#404868')
  for (let i = 0; i < 12; i++) { rect(c, 121 + i * 3, 251, 1, 5, '#303858'); rect(c, 120 + i * 3, 252 + (i * 5) % 4, 2, 1, [C.r, C.y, C.n][i % 3]) }
  danz(c, spot(level, [22, 56, 88]), 248, '#fc84c0', '#58184c'); c.drawImage(sprite(CRATE), 2, 260)
  // The way out: heavy door and the red lamp.
  const x = level.goal.x / 2, y = py(level.floors[level.goal.floor], x)
  rect(c, x - 11, y - 31, 22, 31, '#5c6890'); rect(c, x - 9, y - 29, 18, 29, '#28304c'); rect(c, x - 6, y - 25, 12, 9, '#fcc84c'); rect(c, x - 6, y - 25, 12, 1, C.Y); rect(c, x + 5, y - 13, 2, 5, C.W); rect(c, x - 6, y - 37, 12, 5, C.r); rect(c, x - 5, y - 36, 10, 1, C.p)
}

/** The club: speaker stacks, a mirror ball, the bar and a crowd that never goes home. */
function club(c: Ctx, level: Level) {
  const r = rng(9)
  for (const [x, lean, ink] of [[30, 0.32, '#241048'], [92, -0.24, '#0c2c48'], [146, -0.4, '#381040']] as const) for (let y = 14; y < 262; y++) { const w = 3 + y * 0.12, left = x + y * lean; for (let i = Math.floor(left); i < left + w; i++) if ((i + y) % 2 === 0) rect(c, i, y, 1, 1, ink) }
  for (let y = 0; y < 8; y++) for (let x = 0; x < PW; x += 12) { rect(c, x, 2, 12, 1, '#40405c'); rect(c, x, 7, 12, 1, '#40405c'); rect(c, x + (y % 8), y === 0 ? 2 : Math.min(7, y), 1, 1, '#40405c') }
  for (const y of [66, 108, 150, 192, 234]) for (const x of [3, 159]) if (r() > 0.25) { rect(c, x, y, 18, 26, '#141424'); frame(c, x, y, 18, 26, '#303050'); for (const [dy, q] of [[7, 3], [18, 6]] as const) for (let j = -q; j <= q; j++) { const w = Math.floor(Math.sqrt(q * q - j * j)); rect(c, x + 9 - w, y + dy + j, w * 2 + 1, 1, Math.abs(j) < 2 && q > 3 ? '#5c4c90' : '#2c2c48') } }
  for (let j = -9; j <= 9; j++) { const w = Math.floor(Math.sqrt(90 - j * j)); for (let i = -w; i < w; i++) rect(c, 90 + i, 24 + j, 1, 1, i % 3 === 0 || j % 3 === 0 ? '#383860' : ['#8c98d0', C.w, '#5c6ca0', C.v, C.c][(i * 3 + j * 7 + 90) % 5]) } rect(c, 90, 0, 1, 15, '#8c98d0')
  // The bar, the taps and the floor full of people seen from behind.
  rect(c, 120, 248, 60, 3, '#a05c2c'); rect(c, 120, 251, 60, 19, '#48201c'); for (let x = 122; x < PW; x += 10) rect(c, x, 253, 8, 14, '#5c2c24'); for (let i = 0; i < 9; i++) { const x = 124 + i * 6; rect(c, x, 241, 3, 7, ['#2c7c58', '#8c2c40', '#8c7c24'][i % 3]); rect(c, x + 1, 239, 1, 2, '#5c5c80') }
  for (let i = 0; i < 15; i++) { const x = i * 8 + Math.floor(r() * 4) - 2, h = 9 + Math.floor(r() * 7); if (x < 114) { rect(c, x, 270 - h, 7, h, '#1c1030'); rect(c, x + 1, 266 - h, 5, 5, '#1c1030'); if (i % 3 === 0) rect(c, x + 6, 258 - h, 2, 12, '#1c1030') } }
  const x = level.goal.x / 2, y = py(level.floors[level.goal.floor], x)
  rect(c, x - 11, y - 31, 22, 31, '#383860'); rect(c, x - 9, y - 29, 18, 29, '#10081c'); for (let i = 0; i < 18; i += 3) { rect(c, x - 9 + i, y - 29, 2, 29, '#8c1c3c'); rect(c, x - 9 + i, y - 29, 1, 29, '#c8304c') } sign(c, x - 14, y - 41, 'SALIDA', 'N')
}

/** Where Roncero lives: a sunset that never ends, in rings. */
function nube(c: Ctx, level: Level) {
  const inks = ['#200c44', '#3c1464', '#5c1c74', '#7c2470', '#9c3464', '#b84858']
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const d = Math.hypot(x - 90, (y - 150) * 0.9) / 20 + Math.sin(Math.atan2(y - 150, x - 90) * 6) * 0.35; rect(c, x, y, 1, 1, inks[5 - Math.min(5, Math.max(0, Math.floor(d) % 6))]) }
  for (let y = 0; y < PH; y++) for (let x = y % 2; x < PW; x += 2) rect(c, x, y, 1, 1, '#0c0420')
  for (const [x, y] of [[12, 30], [150, 92], [20, 128], [160, 176], [10, 210], [120, 34]]) { for (const [dx, dy] of [[0, -3], [3, 0], [0, 3], [-3, 0]]) rect(c, x + dx - 1, y + dy - 1, 3, 3, '#a04c90'); rect(c, x - 1, y - 1, 3, 3, '#c0a030') }
  const x = level.goal.x / 2, y = py(level.floors[level.goal.floor], x)
  rect(c, x - 11, y - 31, 22, 31, C.w); for (const [i, ink] of [C.r, C.o, C.y, C.n, C.c, C.z].entries()) rect(c, x - 9 + i * 3, y - 29, 3, 29, ink); rect(c, x + 5, y - 14, 2, 2, C.w)
}
/** Whoever waits upstairs is also painted on the wall, two storeys of face. */
function mural(c: Ctx, level: Level) {
  if (!level.friend || level.look === 'nube') return
  // One ink and every other row: a face on the wall, never something in the way.
  const g = CREW[level.friend.id].slice(0, 19), k = 8, x0 = Math.round((PW - 20 * k) / 2), y0 = 78, look = paintOf(level)
  const light = (v: string) => { const h = C[v] ?? '#000000', n = (i: number) => parseInt(h.length === 4 ? h[i].repeat(2) : h.slice(i * 2 - 1, i * 2 + 1), 16); return (n(1) * 0.3 + n(2) * 0.6 + n(3) * 0.1) / 255 }
  g.forEach((r, j) => [...r].forEach((v, i) => { if (v === '.') return; c.globalAlpha = 0.1 + 0.42 * light(v); for (let q = 0; q < k; q += 2) rect(c, x0 + i * k, y0 + j * k + q, k, 1, look.body) })); c.globalAlpha = 1
}

export function paint(c: Ctx, level: Level) {
  rect(c, 0, 0, PW, PH, '#000')
  const sets: Record<Look, (c: Ctx, level: Level) => void> = { fachada, patio, azotea, estudio, club, nube }
  sets[level.look](c, level); mural(c, level)
  for (const q of level.signs ?? []) sign(c, q.x, q.y, q.text, q.ink)
  for (const q of level.crowd ?? (level.bau ? [level.bau] : [])) { // Behind the floors and in darker inks, so nobody takes him for something to jump over nor for a ghost.
    const s = sprite(CREW.bau), x = q.x / 2, dim = document.createElement('canvas'); dim.width = s.width; dim.height = s.height
    const d = dim.getContext('2d')!; d.drawImage(s, 0, 0); d.globalCompositeOperation = 'source-atop'; d.globalAlpha = 0.42; rect(d, 0, 0, s.width, s.height, '#180c30')
    c.drawImage(dim, Math.round(x) - 10, py(level.floors[q.floor], x) - s.height + 1)
  }
  for (const f of level.floors) floor(c, level, f)
  if (level.look !== 'fachada') { const look = paintOf(level); for (let y = 276; y < PH; y += 4) for (let x = 0; x < PW; x += 8) rect(c, x + (y % 8 ? 0 : 4), y, 7, 3, look.dark) }
  level.ladders.forEach((_, i) => ladder(c, level, i))
}
