import { TUNING, beamNow, bouncerY, doorShut, dueling, isKey, keysLeft, moverAt, printAt, surface, swayAt, type Game, type GameEvent, type Hazard } from './engine'
import { BILLS, CHICHARRO, COINS_ROLL, CRATE, CREW, NOTE, EGGS, MIKE, PALOMA, RAT, RECORDS_ROLL, dress } from './crew'
import { PH, PW, paint, puff } from './scenery'
import { BOTTLE, CAT, FLYING, FOUNTAIN, GASMAN, HEART, ITEMS, JET, NEIGHBOUR, PALETTE as C, PIGEON, POT, ROLLING, SPIN, TUMBLE, WITZMI, sprite, type Grid } from './sprites'

/**
 * BUTANO · renderer. Everything is drawn on a 180 × 282 board in whole pixels and then enlarged without
 * smoothing, with an optional old-telly pass on top (scan lines and darker corners).
 */
export const PIXEL = "'Butano Pixel',monospace"
type Bit = { x: number; y: number; vx: number; vy: number; g: number; life: number; max: number; size: number; color: string }
type Ring = { x: number; y: number; size: number; color: string; life: number; max: number }
type Popup = { x: number; y: number; text: string; born: number; color: string }
const SHOUTS = { butanero: ['¡BUTANO!', '¡VA!', '¡TOMA YA!'], vecina: ['¡SON LAS 7!', '¡GAMBERRO!', '¡TOMA!', '¡NO ES UN BAJO!'], tecnico: ['ESTOY CONTENTO.', '¡TOMA 47!', 'NO ME HACE GRACIA.', 'ESTA ES MI RISA.'], mike: ['¿ME DEJAS 5?', '¡CON FACTURA!', '¡LO COMPRO!', '¡EL LUNES!'], paloma: ['¡CURRUCÚ!', '¡SON MÍAS!', '¡CURRUCÚ!'] }
/** One look per level: he keeps running into the same man. */
const BAU = ['¿ESE ES BAU?', '¿OTRA VEZ BAU?', 'BAU, ¿EN UNA NUBE?', '¿TAMBIÉN MONTAS, BAU?', '¿TE HAN IMPRESO, BAU?', '¿TARO TE DEJA SITIO?', 'BAU NO HACE COLA.', 'BAU, ¿VES ALGO?', '¿TÚ NO DUERMES, BAU?', '¡CUÁNTO BAU!', 'VEO DOS BAUS.', 'VALE, VIVES AQUÍ.']
const GRUMBLES = ['¡TÍO!', '¡OYE!', '¡BUAH!', '¡EN BALI NO PASA!', '¡ME VUELVO A TOKIO!']
const WET = { g: 'c', G: 'C', t: 'w', T: 'W', h: 'C', H: 'c', d: 'C' } as Record<string, string>
const wetSuit = new Map<Grid, Grid>()
const wet = (g: Grid) => { let v = wetSuit.get(g); if (!v) { v = g.map(r => [...r].map(c => WET[c] ?? c).join('')); wetSuit.set(g, v) } return v }

/** Falling asleep: a dithered hole that closes in around him. Drawn once and kept, or every retry would stutter. */
let hole: HTMLCanvasElement | null = null
function holeMask() {
  if (hole) return hole
  hole = document.createElement('canvas'); hole.width = PW * 2; hole.height = PH * 2
  const d = hole.getContext('2d')!, img = d.createImageData(PW * 2, PH * 2), px = new Uint32Array(img.data.buffer), ink = new Uint32Array(new Uint8Array([0, 0, 0, 255]).buffer)[0]
  for (let y = 0; y < PH * 2; y++) for (let x = 0; x < PW * 2; x++) { const r = Math.hypot(x - PW, y - PH); if (r > 74 || (r > 58 && (x + y) % 2 === 0) || (r > 46 && x % 2 === 0 && y % 2 === 0)) px[y * PW * 2 + x] = ink }
  d.putImageData(img, 0, 0); return hole
}
/** A sign for each pair of doors, so that colour is never the only clue. */
const MARKS: Record<string, string[]> = { r: ['.###.', '#...#', '#...#', '#...#', '.###.'], c: ['..#..', '..#..', '#####', '..#..', '..#..'], y: ['..#..', '.###.', '.###.', '#####', '#####'], n: ['#####', '#...#', '#...#', '#...#', '#####'], v: ['..#..', '.###.', '#####', '.###.', '..#..'], o: ['#####', '.....', '#####', '.....', '#####'], w: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'] }

export function createRenderer(canvas: HTMLCanvasElement, reduced: boolean, tube = true, hoodie: Record<string, string> = {}) {
  const out = canvas.getContext('2d')!, board = document.createElement('canvas'), dark = holeMask()
  board.width = PW; board.height = PH
  const ctx = board.getContext('2d')!
  let set: HTMLCanvasElement | null = null, setFor = '', glass: HTMLCanvasElement | null = null
  let shake = 0, flash = 0, flashColor = '#fff', beatAt = -1e9, shouts = 0
  const bits: Bit[] = [], rings: Ring[] = [], popups: Popup[] = [], words = new Map<string, HTMLCanvasElement>()
  /** Where he was yesterday. He is never here. */
  const TRIPS = ['VENGO DE TOKIO', 'AYER, EN LIMA', '¿ESTO ES MADRID?', 'SALGO PARA BALI']
  let trips = 0, sawBau = '', frozen = false
  let bubble: { who: 'boss' | 'hero' | 'friend'; text: string; until: number } | null = null
  const stars = Array.from({ length: 12 }, (_, i) => ({ x: (i * 47 + 9) % PW, y: (i * 29 + 5) % 92, p: i * 1.7 }))

  function resize(w: number, h: number) {
    // Whole screen pixels per board pixel when that costs under 8 % of the size; otherwise fill the space.
    const dpr = Math.min(4, window.devicePixelRatio || 1), full = Math.min(w / PW, h / PH) * dpr, whole = Math.floor(full), k = whole >= 2 && whole / full >= 0.92 ? whole : Math.max(0.5, full)
    canvas.style.width = `${Math.round(PW * k) / dpr}px`; canvas.style.height = `${Math.round(PH * k) / dpr}px`
    // A board pixel never needs more than three of ours: the page enlarges the rest by a whole number, just as sharp and far cheaper.
    const cut = k === whole && k > 3 ? [3, 2].find(n => k % n === 0) ?? k : k, pw = Math.round(PW * cut), ph = Math.round(PH * cut)
    if (canvas.width === pw && canvas.height === ph) return
    canvas.width = pw; canvas.height = ph
    glass = document.createElement('canvas'); glass.width = pw; glass.height = ph
    // Scan lines follow the board rows, so they never beat against the picture.
    const g = glass.getContext('2d')!, line = Math.max(1, Math.round(cut / 3)); g.fillStyle = 'rgba(0,0,0,.24)'
    if (cut >= 2) for (let y = 1; y <= PH; y++) g.fillRect(0, Math.round(y * cut) - line, pw, line)
    const v = g.createRadialGradient(canvas.width / 2, canvas.height / 2, canvas.height * 0.32, canvas.width / 2, canvas.height / 2, canvas.height * 0.62); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.24)'); g.fillStyle = v; g.fillRect(0, 0, canvas.width, canvas.height)
  }

  const rect = (x: number, y: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h) }
  /** Draws a grid with its bottom centre on a point. */
  const put = (g: Grid, x: number, y: number, flip = false) => { const s = sprite(g, flip); ctx.drawImage(s, Math.round(x) - (s.width >> 1), Math.round(y) - s.height + 1) }
  const mid = (g: Grid, x: number, y: number, flip = false) => { const s = sprite(g, flip); ctx.drawImage(s, Math.round(x) - (s.width >> 1), Math.round(y) - (s.height >> 1)) }
  /** Arcade lettering: the browser smooths type, so it is hardened to whole pixels once and kept. */
  function word(text: string, color: string, edge: string | null) {
    const key = `${text}|${color}|${edge}`; let c = words.get(key)
    if (c) return c
    if (words.size > 90) words.clear()
    c = document.createElement('canvas'); c.width = text.length * 8 + 2; c.height = 12
    const x = c.getContext('2d', { willReadFrequently: true })!; x.font = `8px ${PIXEL}`; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.fillText(text, 1, 10)
    const img = x.getImageData(0, 0, c.width, c.height), on = (i: number, j: number) => i >= 0 && j >= 0 && i < c!.width && j < c!.height && img.data[(j * c!.width + i) * 4 + 3] > 110
    const cells: [number, number, string][] = []
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { if (on(i, j)) cells.push([i, j, color]); else if (edge && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))) cells.push([i, j, edge]) }
    x.clearRect(0, 0, c.width, c.height); for (const [i, j, k] of cells) { x.fillStyle = k; x.fillRect(i, j, 1, 1) }
    words.set(key, c); return c
  }
  const burst = (x: number, y: number, n: number, colors: string[], speed: number, g = 210) => { for (let i = 0; i < (reduced ? Math.ceil(n / 3) : n); i++) { const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.8) / 2; bits.push({ x: x / 2, y: y / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.2, g, life: 0, max: 0.35 + Math.random() * 0.4, size: Math.random() < 0.4 ? 2 : 1, color: colors[i % colors.length] }) } }
  const ring = (x: number, y: number, size: number, color: string, max = 0.45) => rings.push({ x: x / 2, y: y / 2, size: size / 2, color, life: 0, max })
  const say = (who: 'boss' | 'hero' | 'friend', text: string, now: number, time = 1100) => { bubble = { who, text, until: now + time } }

  const outfit = new Map<Grid, Grid>()
  const suit = (g: Grid) => { let v = outfit.get(g); if (!v) { v = dress(g, hoodie); outfit.set(g, v) } return v }

  function event(e: GameEvent, g: Game, now: number) {
    const p = g.player
    switch (e.type) {
      case 'beat': beatAt = now; break
      case 'windup': { const lines = SHOUTS[g.level.boss.kind]; if (shouts % 3 === 0) say('boss', lines[(shouts / 3) % lines.length], now); shouts++; break }
      case 'jump': burst(p.x, p.y, 3, [C.W, C.b], 30, 30); break
      case 'empty': popups.push({ x: p.x, y: p.y - 46, text: `${g.horns}/${TUNING.hornsNeed}`, born: now, color: C.l }); break
      case 'land': burst(p.x, p.y, e.hard ? 10 : 4, [C.W, C.b], e.hard ? 80 : 40, 30); if (e.hard) { if (!reduced) shake = 0.25; say('hero', '¡AY!', now, 800) } break
      case 'bounce': ring(e.x, e.y, 30, C.w, 0.3); if (e.torn) popups.push({ x: e.x, y: e.y - 10, text: '¡RAS!', born: now, color: C.y }); break
      case 'score': popups.push({ x: e.x, y: e.y, text: e.label.replace(/^\+/, ''), born: now, color: e.points >= 300 ? C.y : C.w }); break
      case 'hit': burst(p.x, p.y - 22, 14, [C.r, C.y, C.w], 130); if (!reduced) shake = 0.3; flash = 0.2; flashColor = C.r; if (e.by !== 'sueño') say('hero', e.by === 'láser' ? '¡MI BIGOTE!' : e.by === 'gato' && g.level.look === 'estudio' ? '¡LA RATA!' : e.by === 'mordisco' ? '¡MI RELOJ!' : GRUMBLES[g.hits % GRUMBLES.length], now, 900); break
      case 'yawn': say('hero', 'ZZZ...', now, 1200); break
      case 'item': burst(e.x, e.y, 12, [C.y, C.l, C.w], 90); ring(e.x, e.y, 26, C.y); break
      case 'unlock': flash = 0.2; flashColor = C.l; say('hero', g.level.dark ? '¡Y SE HIZO LA LUZ!' : g.duel ? '¡TRAE PARA ACÁ!' : '¡TODAS!', now, 1600); break
      case 'boss':
        if (e.state === 'reto') say('boss', '¡SON MÍAS!', now, 1800)
        else if (e.state === 'llega') { say('boss', '¡BAJO YO!', now, 1500); if (g.level.helper) { const q = g.level.helper; burst(q.x, surface(g.level.floors[q.floor], q.x) - 30, 16, [C.o, C.q, C.w], 110) } }
        else if (e.state === 'carga') burst(e.x, e.y, 6, [C.W, C.b], 60, 40)
        else if (e.state === 'choca') { if (!reduced) shake = 0.18; burst(e.x, e.y - 20, 8, [C.y, C.w], 80) }
        else if (e.state === 'pisada') { if (!reduced) shake = 0.25; burst(e.x, e.y, 20, e.left ? [C.b, C.w, C.B] : [C.y, C.Y, C.w], 140); ring(e.x, e.y, 34, C.w, 0.35); say('boss', ['¡CURRUCUUU!', '¡LAS MÍAS NO!', '¡ASÍ NO SE VALE!'][e.left], now, 1100) }
        break
      case 'water': burst(e.x, e.y - 34, 22, [C.c, C.w], 120); ring(p.x, p.y - 20, 50, C.c, 0.6); say('hero', '¡FRESQUITA!', now, 1300); break
      case 'horns': ring(e.x, e.y, TUNING.hornsRadius, C.l, 0.5); ring(e.x, e.y, TUNING.hornsRadius * 0.7, C.v, 0.42); if (!reduced) shake = 0.3; flash = 0.15; flashColor = C.l; say('hero', '¡JAJAJA!', now, 1200); break
      case 'smash': burst(e.x, e.y, 10, e.kind === 'zapatilla' ? [C.v, C.w] : e.kind === 'paloma' ? [C.b, C.w] : g.level.boss.kind === 'mike' ? [C.y, C.Y, C.w] : g.level.boss.kind === 'tecnico' ? [C.v, C.B, C.w] : [C.o, C.q, C.w], 110); break
      case 'door': ring(e.x, e.y - 24, 34, C.w, 0.35); burst(e.x, e.y - 24, 10, [C.w, C.c, C.v], 90, 0); break
      case 'crack': burst(e.x, e.y + 4, e.state === 'cae' ? 14 : 5, [C.a, C.E, C.y], e.state === 'cae' ? 110 : 50); break
      case 'photo': flash = 0.25; flashColor = C.w; popups.push({ x: e.x, y: e.y, text: '-500', born: now, color: C.r }); say('friend', '¡GRABADO! SON 500', now, 1500); break
      case 'stomp': burst(e.x, e.y - 8, 8, [C.b, C.w], 80, 80); break
      case 'clank': burst(e.x, e.y + 8, 4, [C.y, C.w], 60); break
      case 'pot': if (e.state === 'rota') burst(e.x, e.y - 4, 10, [C.a, C.n, C.r], 100); break
      case 'clear': for (let i = 0; i < 5; i++) burst(60 + i * 60, 120 + (i % 2) * 60, 14, [C.v, C.y, C.l, C.c], 170, 130); break
      default: break
    }
  }

  function furniture(g: Game, t: number) {
    const level = g.level, tick = reduced ? 0 : Math.floor(t * 4) % 2
    for (const f of level.floors) if (f.belt) { const way = Math.sign(f.belt), run = reduced ? 0 : Math.floor(g.levelTime * Math.abs(f.belt) / 2) % 10, a: number = Math.round(f.x0 / 2), b: number = Math.round(f.x1 / 2), y = f.y0 / 2; for (let x = a - 10; x < b; x += 10) { const o = x + (way > 0 ? run : 10 - run); for (const [dx, dy] of [[0, 1], [1, 2], [0, 3]] as const) { const px = o + (way > 0 ? dx : -dx); if (px >= a && px < b) rect(px, y + dy, 1, 1, C.y) } } }
    for (const b of level.beams ?? []) {
      const state = beamNow(g, b.id), x = Math.round(b.x / 2), y = Math.round(surface(level.floors[b.floor], b.x) / 2), top = y - TUNING.beam / 2
      
      if (b.kind === 'boca') { // Mono's doors: they shut like jaws.
        const open = state === 'on' ? 0 : state === 'aviso' && !reduced ? 9 + Math.floor(t * 16) % 2 * 3 : 14, cy = y - 13
        for (const s of [-1, 1]) { const g0 = s < 0 ? cy - open - 7 : cy + open; rect(x - 8, g0, 17, 7, C.k); rect(x - 7, g0 + (s < 0 ? 0 : 3), 15, 4, state === 'off' ? C.B : C.r); for (let i = -6; i <= 6; i += 4) { rect(x + i, s < 0 ? g0 + 4 : g0, 3, 3, C.w); rect(x + i + 1, s < 0 ? g0 + 7 : g0 - 2, 1, 2, C.w) } if (s < 0) for (const dx of [-5, 3]) { rect(x + dx - 1, g0 - 3, 5, 4, C.k); rect(x + dx, g0 - 2, 3, 2, state === 'off' ? C.W : C.y); rect(x + dx + 1, g0 - 2, 1, 2, C.k) } }
        continue
      }
      if (b.kind === 'camara') { // Rolling: anything in the frame gets billed.
        const h = y - top, lit = state === 'on'
        if (lit || (state === 'aviso' && Math.floor(t * 12) % 2)) for (let q = 0; q < h; q++) { const w = 2 + Math.round(q * 0.22); for (let i = -w + (q % 2); i <= w; i += lit ? 2 : 4) rect(x + i, top + q, 1, 1, lit ? C.w : C.b) }
        rect(x - 7, top - 9, 15, 10, C.k); rect(x - 6, top - 8, 10, 7, C.B); rect(x + 4, top - 7, 3, 5, C.K); rect(x - 2, top - 1, 4, 2, C.c); rect(x - 5, top - 7, 2, 2, lit ? C.r : C.K); if (lit) ctx.drawImage(word('REC', C.r, C.k), x + 8, top - 11)
        continue
      }
      rect(x - 4, top - 4, 9, 4, C.k); rect(x - 3, top - 4, 7, 3, C.B); rect(x - 4, y - 3, 9, 3, C.k); rect(x - 3, y - 2, 7, 2, C.B); rect(x - 1, y - 2, 3, 1, state === 'off' ? C.N : C.r)
      if (state === 'on') { const jit = reduced ? 0 : Math.floor(t * 20) % 2; rect(x - 1 - jit, top, 3 + jit * 2, y - top - 2, C.V); rect(x, top, 1, y - top - 2, C.w) } else if (state === 'aviso' && (reduced || Math.floor(t * 12) % 2)) for (let q = top; q < y - 2; q += 4) rect(x, q, 1, 2, C.v)
    }
    for (const d of level.doors ?? []) { // Two doors, one colour: that is the whole explanation.
      const x = Math.round(d.x / 2), y = Math.round(surface(level.floors[d.floor], d.x) / 2), ink = C[d.ink]
      rect(x - 8, y - 27, 17, 27, C.k); rect(x - 7, y - 26, 15, 26, ink); rect(x - 5, y - 24, 11, 24, C.k)
      for (let q = 0; q < 24; q++) for (let i = 0; i < 11; i++) if ((i + q + (reduced ? 0 : Math.floor(t * 8))) % 5 === 0 && (i + q) % 2) rect(x - 5 + i, y - 24 + q, 1, 1, ink)
      if (Math.abs(g.player.x - d.x) < 12 && g.player.floor === d.floor) for (let k = 0; k < 4; k++) rect(x - k, y - 36 + k - tick, k * 2 + 1, 1, C.w)
    }
    for (const m of level.movers) if (m.kind === 'bobina' && m.phase === 0) { // The reel behind its four platforms.
      const cx = m.x / 2, cy = m.y / 2 + 2, a0 = (g.levelTime / m.period) * Math.PI * 2, R = m.ax / 2
      for (let a = 0; a < 6.283; a += 0.022) { rect(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 2, 2, C.B); if (Math.floor(a * 14) % 2) rect(cx + Math.cos(a + a0) * (R - 3), cy - Math.sin(a + a0) * (R - 3), 1, 1, C.b) }
      for (let i = 0; i < 4; i++) for (let q = 5; q < R; q++) rect(cx + Math.sin(a0 + i * Math.PI / 2) * q, cy + Math.cos(a0 + i * Math.PI / 2) * q, 2, 2, C.B)
      rect(cx - 5, cy - 5, 11, 11, C.k); rect(cx - 4, cy - 4, 9, 9, level.id === 'c12' ? C.y : C.r); rect(cx - 1, cy - 1, 3, 3, C.w)
    }
    for (const m of level.movers) if (m.kind && m.kind !== 'cuerda') {
      const at = moverAt(level, m.id, g.levelTime), w = Math.round(at.w / 2), x0 = Math.round(at.x / 2 - at.w / 4), y = Math.round(at.y / 2)
      if (m.kind === 'nube') puff(ctx, x0, w, y)
      else if (m.kind === 'bobina') { rect(x0 - 1, y - 1, w + 2, 7, C.k); rect(x0, y, w, 1, C.w); rect(x0, y + 1, w, 4, C.K); for (let x = x0 + 1; x < x0 + w - 1; x += 4) rect(x, y + 2, 2, 2, C.y) }
      else if (m.kind === 'gancho') { for (const dx of [1, w - 2]) rect(x0 + dx, y - 14, 1, 14, C.b); for (let i = 0; i <= w - 3; i++) rect(x0 + 1 + i, y - 14 - Math.min(i, w - 3 - i) / 2, 1, 1, C.b); rect(x0 + w / 2 - 1, 0, 1, y - 20, C.b); rect(x0 + w / 2 - 2, y - 24, 4, 5, C.r); rect(x0 - 1, y - 1, w + 2, 6, C.k); rect(x0, y, w, 1, C.w); for (let i = 0; i < w; i++) rect(x0 + i, y + 1, 1, 3, Math.floor((i + 1) / 4) % 2 ? C.k : C.y) }
      else if (m.kind === 'tabla') {
        const s = g.planks[m.id]; if (s < 0) { if (s > -0.5 && Math.floor(t * 14) % 2) rect(x0, y, w, 1, C.a); continue }
        const jit = s > 0 && !reduced ? Math.floor(t * 24) % 2 : 0
        rect(x0 - 1, y - 1 + jit, w + 2, 6, C.k); rect(x0, y + jit, w, 1, C.E); rect(x0, y + 1 + jit, w, 3, s > 0.4 ? C.r : C.a); for (const dx of [2, w - 4]) rect(x0 + dx, y + 1 + jit, 2, 1, C.w); if (s > 0) rect(x0 + w / 2, y + 1 + jit, 1, 3, C.k)
        for (const dx of [3, w - 4]) rect(x0 + dx, y + 5, 1, 4, C.a)
      } else if (m.kind === 'impresa') {
        const q = printAt(m, g.levelTime), n = Math.round(w * q.grown)
        for (let x = x0; x < x0 + w; x += 3) rect(x, y, 1, 1, C.B); rect(x0 + (q.on ? n : 0) - 1, y - 9, 4, 6, C.B); rect(x0 + (q.on ? n : 0), y - 3, 2, 2, C.y)
        if (!q.on || (q.warn && !reduced && Math.floor(t * 14) % 2)) continue
        rect(x0 - 1, y - 1, n + 2, 7, C.k); for (let j = 0; j < 5; j++) rect(x0, y + j, n, 1, j === 0 ? C.w : j % 2 ? C.o : C.q); if (q.warn) for (let x = x0 + 2; x < x0 + n; x += 6) rect(x, y + 5, 1, 3 + (x % 3), C.o)
      } else { // Equaliser: green, amber, red, all the way down.
        const base = Math.round((m.y + m.ay) / 2) + 14, high = (m.y - m.ay) / 2, span = m.ay + 14
        rect(x0 - 1, y - 1, w + 2, base - y + 1, C.k); for (let q = y; q < base; q += 4) { const v = 1 - (q - high) / span; rect(x0, q, w, 3, v > 0.75 ? C.r : v > 0.45 ? C.y : C.n) } rect(x0, y, w, 1, C.w)
      }
    }
    for (const m of level.movers) {
      if (m.kind && m.kind !== 'cuerda') continue
      const at = moverAt(level, m.id, g.levelTime), w = Math.round(at.w / 2), x0 = Math.round(at.x / 2 - at.w / 4), y = Math.round(at.y / 2)
      if (m.ay) for (const dx of [2, w - 3]) rect(x0 + dx, (m.y - m.ay) / 2 - 20, 1, y - (m.y - m.ay) / 2 + 20, C.b); else rect(Math.round((m.x - m.ax - m.w / 2) / 2) - 4, y, Math.round(m.ax + m.w / 2) + 8, 1, C.b)
      if (level.look === 'club' || level.look === 'estudio') for (let i = 0; i * 9 < w - 6; i++) { const x = x0 + 3 + i * 9; rect(x, y + 3, 5, 5, C.k); rect(x + 1, y + 4, 3, 3, [C.v, C.c, C.l][(i + tick + m.id) % 3]) }
      else for (let i = 0; i * 8 < w - 6; i++) { const x = x0 + 2 + i * 8, h = 8 + ((i * 5 + m.id * 3) % 4), ink = [C.v, C.y, C.c, C.w, C.n][(i + m.id * 2) % 5]; rect(x, y + 2, 6, h, C.k); rect(x, y + 3, 5, h - 1, ink); rect(x + (tick ? 1 : 0), y + 2 + h, 5, 1, ink) }
      rect(x0 - 1, y - 1, w + 2, 5, C.k); rect(x0, y, w, 1, C.w); rect(x0, y + 1, w, 2, C.a); for (let x = x0 + 3; x < x0 + w - 1; x += 8) rect(x, y + 1, 1, 3, C.y)
    }
    level.bouncers.forEach((b, i) => {
      const s = g.bouncers[i], w = Math.round(b.w / 2), x0 = Math.round(b.x / 2 - b.w / 4), out = s.uses <= 0, y = Math.round(bouncerY(level, i) / 2) + (s.squash > 0.3 ? 2 : 0)
      if (b.uses > 50) { // Trousers, size enormous, hung by the turn-ups.
        const base = Math.round(surface(level.floors[b.floor], b.x) / 2), drop = Math.min(30, base - y - 3), half = w >> 1, blue = '#5c80e4', seam = '#34489c'
        if (b.lift > 40) rect(0, y - 1, PW, 1, C.b)
        for (let q = 0; q <= drop; q++) { const flare = Math.round(q * 0.12), gap = Math.max(0, Math.round((q - 9) * 0.22)); for (const side of [-1, 1]) { const a = side < 0 ? x0 - flare : x0 + half + gap, l = half - gap + flare; rect(a - 1, y + q, l + 2, 1, C.k); rect(a, y + q, l, 1, q > drop - 3 ? '#a8c0fc' : blue); if (q > 8) rect(a + (l >> 1), y + q, 1, 1, seam) } }
        rect(x0 - 1, y - 1, w + 2, 6, C.k); rect(x0, y, w, 4, C.a); rect(x0, y, w, 1, C.H); rect(x0 + half - 3, y, 6, 4, C.y); rect(x0 + half - 1, y + 1, 2, 2, C.a); rect(x0 + half, y + 5, 1, 7, seam); for (const dx of [3, w - 10]) { rect(x0 + dx, y + 7, 7, 1, seam); rect(x0 + dx + (dx > 9 ? 0 : 6), y + 7, 1, 5, seam) } for (const dx of [2, w - 4]) rect(x0 + dx, y - 3, 2, 4, C.y)
      } else if (level.look === 'azotea') { const base = Math.round(surface(level.floors[b.floor], b.x) / 2), top = out ? base - 3 : y; rect(x0 - 1, top - 1, w + 2, base - top + 1, C.k); rect(x0, top, w, base - top, C.w); for (let x = x0 + 2; x < x0 + w - 1; x += 4) rect(x, top + 1, 2, base - top - 1, C.C) }
      else if (level.look === 'estudio') { // Taro's sofa. Everybody else is visiting.
        const base = Math.round(surface(level.floors[b.floor], b.x) / 2), top = out ? base - 3 : y
        rect(x0 - 3, top - 7, w + 6, base - top + 7, C.k); rect(x0 - 2, top - 6, w + 4, base - top + 6, C.V); rect(x0 - 2, top - 6, w + 4, 1, C.v); rect(x0, top, w, 3, C.v); rect(x0 - 2, top - 2, 3, base - top + 2, C.v); rect(x0 + w - 1, top - 2, 3, base - top + 2, C.v); rect(x0 + (w >> 1), top, 1, base - top, C.k); for (const dx of [2, 3, 5, 6]) rect(x0 + w - 9 + dx, top - 4 + (dx % 3 ? 0 : 1), 1, 1, C.e)
      } else if (level.look === 'club') { // A subwoofer with too much bass.
        const base = Math.round(surface(level.floors[b.floor], b.x) / 2), top = out ? base - 3 : y
        rect(x0 - 1, top - 1, w + 2, base - top + 1, C.k); rect(x0, top, w, base - top, C.K); rect(x0, top, w, 1, C.c); for (let x = x0 + 2; x < x0 + w - 6; x += 9) { rect(x, top + 2, 7, Math.max(1, base - top - 3), C.B); rect(x + 2, top + 3, 3, Math.max(1, base - top - 5), out ? C.K : C.c) }
      } else for (let k = 0; k < w; k++) { const sag = out && k > w / 2 ? 5 : 0, ink = Math.floor(k / 4) % 2 ? C.w : C.N; rect(x0 + k, y - 1 + sag, 1, 10, C.k); rect(x0 + k, y + sag, 1, 1, C.y); rect(x0 + k, y + 1 + sag, 1, k % 4 === 0 || k % 4 === 3 ? 6 : 7, ink) }
      if (!out) for (const dx of [-7, 0, 7]) { const x = Math.round(b.x / 2) + dx, a = y - 5 - tick; rect(x, a, 1, 1, C.l); rect(x - 1, a + 1, 3, 1, C.l); rect(x - 2, a + 2, 5, 1, C.l) }
    })
    level.pots.forEach((q, i) => { const s = g.pots[i], ground = surface(level.floors[q.floor], q.x) / 2, x = q.x / 2; rect(x - 6, ground - q.lift / 2 + 3, 13, 2, C.b); if (s.state !== 'rota') put(POT, x + (s.state === 'tiembla' && Math.floor(t * 20) % 2 ? 1 : 0), s.y / 2 + 3); if (s.state === 'tiembla' || s.state === 'cae') for (let k = -5; k <= 5; k += 2) rect(x + k, ground - 1, 1, 1, C.r) })
    const f = level.fountain, fy = surface(level.floors[f.floor], f.x) / 2, flip = f.x < PW; put(FOUNTAIN, f.x / 2, fy, flip); if (g.fountain) put(JET[Math.floor(t * 6) % 2], f.x / 2, fy - 15, flip)
    level.items.forEach((it, i) => { if (!g.items[i]) mid(ITEMS[it.kind], it.x / 2, surface(level.floors[it.floor], it.x) / 2 - it.lift / 2 + (reduced ? 0 : Math.round(Math.sin(t * 4 + i)))) })
  }
  function doorMarks(g: Game) {
    for (const d of g.level.doors ?? []) { const x = Math.round(d.x / 2), y = Math.round(surface(g.level.floors[d.floor], d.x) / 2) - 21; rect(x - 4, y - 2, 9, 9, C.k); MARKS[d.ink].forEach((r, j) => [...r].forEach((v, i) => { if (v === '#') rect(x - 2 + i, y + j, 1, 1, C.w) })) }
  }
  /** Reduced motion keeps the picture still, so the push of the roof is told with arrows instead. */
  function lean(g: Game) {
    const s = swayAt(g.level, g.levelTime), n = Math.ceil(Math.abs(s) * 3 - 0.3), way = Math.sign(s)
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) for (const q of [-k, k]) rect(g.player.x / 2 + way * (13 + i * 5 - k), g.player.y / 2 - 14 + q, 2, 1, C.y)
  }
  function goal(g: Game, t: number) {
    const go = g.level.goal, x = go.x / 2, y = surface(g.level.floors[go.floor], go.x) / 2, locked = doorShut(g)
    const f = g.level.friend; if (f) { const hop = g.phase === 'clear' && !reduced ? Math.floor(t * 6) % 2 : 0; put(CREW[f.id], x + f.side * 21, y - hop, f.side > 0)
      if (f.id === 'tomy' && !reduced) for (let i = 0; i < 2; i++) { const k = (t * 0.6 + i / 2) % 1; put(NOTE, x + f.side * 21 + (i ? 12 : -12) + Math.round(Math.sin(k * 6) * 2), y - 20 - Math.round(k * 14)) }
    }
    if (g.level.look === 'fachada') { const s = reduced ? 0 : Math.floor(t * 2) % 2; for (const [dx, w] of [[-9, 4 + s], [5 - s, 4 + s]] as const) { rect(x + dx, y - 29, w, 20, C.w); rect(x + dx + 1, y - 27, 1, 18, C.W) } }
    if (g.level.look === 'azotea') {
      rect(x - 8, y - 27, 16, 27, locked ? C.N : '#fcc84c'); if (locked) { rect(x - 6, y - 25, 12, 10, C.n); rect(x - 5, y - 24, 10, 8, C.N); rect(x - 3, y - 14, 6, 5, C.y); rect(x - 2, y - 17, 1, 3, C.W); rect(x + 1, y - 17, 1, 3, C.W); rect(x - 1, y - 18, 2, 1, C.W); rect(x, y - 12, 1, 2, C.k) } else rect(x + 5, y - 27, 4, 27, C.N)
      if (go.needsKeys) for (let i = 0; i < 4; i++) rect(x - 7 + i * 4, y - 31, 2, 2, 4 - keysLeft(g) > i ? C.l : '#5c2c70')
    }
    if (g.level.look === 'club' && go.needsKeys) for (let i = 0; i < 4; i++) rect(x - 7 + i * 4, y - 45, 2, 2, 4 - keysLeft(g) > i ? C.l : '#5c2c70')
    if (!locked && g.phase !== 'clear' && (reduced || Math.floor(t * 4) % 2)) for (let k = 0; k < 4; k++) rect(x - 4 + k, y - 45 + k, 8 - k * 2, 1, C.l)
  }
  function hazard(h: Hazard, t: number, g: Game) {
    const who = g.level.boss.kind, disc = who === 'tecnico' ? RECORDS_ROLL : who === 'mike' ? COINS_ROLL : null
    const x = h.x / 2, y = h.y / 2, turn = (n: number) => ((Math.floor(n) % 4) + 4) % 4
    if (h.kind === 'bombona') {
      if (h.mode === 'ladder' && !disc) mid(TUMBLE[1 + (Math.floor(t * 8) % 2) * 2], x, y)
      else { mid((disc ?? ROLLING)[turn(h.spin / (Math.PI / 2))], x, y); if (h.pending !== null) { const f = Math.floor(t * 10) % 2; for (const [dx, dy] of f ? [[-3, -8], [0, -10], [3, -8]] : [[-2, -7], [1, -9], [4, -11]]) rect(x + dx, y + dy, 1, 2, C.w) } }
    } else if (h.kind === 'loca') mid((disc ?? TUMBLE)[turn(h.spin / (Math.PI / 2))], x, y - (disc ? 0 : 1))
    else if (h.kind === 'zapatilla') {
      const u = Math.min(1, h.spin), tx = h.x0 / 2, ty = h.x1 / 2, r = Math.round(9 - u * 3), on = Math.floor(t * 12) % 2 ? C.w : C.v
      rect(tx - r + 2, ty - 3, r * 2 - 3, 1, on); rect(tx - r + 2, ty, r * 2 - 3, 1, on); rect(tx - r, ty - 2, 2, 2, on); rect(tx + r - 1, ty - 2, 2, 2, on)
      mid((who === 'paloma' ? EGGS : SPIN)[turn(t * 14)], x, y)
    } else if (h.kind === 'paloma') { const away = h.mode === 'away'; put(away ? FLYING[Math.floor(t * 12) % 2] : PIGEON[Math.floor(h.spin * 7) % 2], x, y, (away ? h.vx : h.dir) < 0) }
    else put((g.level.look === 'estudio' ? RAT : CAT)[Math.floor(h.spin * 7) % 2], x, y, h.dir < 0)
  }
  /** The pigeon in person. Red and crouching is the warning; stars are the invitation. */
  function duel(g: Game, t: number) {
    const d = g.duel!, x = d.x / 2, y = d.y / 2, flap = Math.floor(t * (reduced ? 4 : 14)) % 2, ground = surface(g.level.floors[g.level.goal.floor], d.x) / 2
    const air = d.mode === 'vuela' || d.mode === 'baja' || d.mode === 'fuera', jit = d.mode === 'aviso' && !reduced ? Math.floor(t * 24) % 2 : 0
    if (d.mode === 'baja') for (const o of [-12, 10]) rect(x + o, ground - 2, 3, 2, flap ? C.w : C.r)
    if (d.mode === 'baja') rect(x - 9, ground - 1, 18, 1, flap ? C.w : C.r)
    put(air ? PALOMA.windup[flap] : d.mode === 'carga' ? (flap ? PALOMA.throw[0] : PALOMA.idle[1]) : d.mode === 'anda' ? PALOMA.idle[Math.floor(t * 7) % 2] : PALOMA.idle[1], x + jit, y + 2, d.dir < 0)
    if (d.mode === 'aviso') { const w = word('!', C.r, C.w); ctx.drawImage(w, Math.round(x + d.dir * 9) - 5, Math.round(y) - 32) }
    if (d.mode === 'mareo') for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; rect(x + d.dir * 6 + Math.cos(a) * 9, y - 21 + Math.sin(a) * 2, 2, 2, C.y) }
    if (d.left > 0) for (let i = 0; i < TUNING.duel; i++) { const g0 = sprite(HEART); ctx.globalAlpha = i < d.left ? 1 : 0.25; ctx.drawImage(g0, Math.round(x) - 14 + i * 10, Math.max(1, Math.round(y) - 31 - (d.mode === 'aviso' ? 8 : 0))) } ctx.globalAlpha = 1
  }
  function hero(g: Game, t: number) {
    const p = g.player, air = p.floor === null && p.mover === null
    if (p.invuln > 0 && p.horns <= 0 && g.phase === 'play' && Math.floor(t * 14) % 2) return
    const dance = WITZMI.horns[Math.floor(t * 5) % 2]
    const pose: Grid = g.phase === 'clear' || p.horns > 0 ? dance : g.phase === 'over' || p.stun > 0 ? WITZMI.stun : p.knock > 0 ? WITZMI.hurt : p.ladder !== null ? WITZMI.climb[Math.floor(p.stride * 6) % 2] : air ? (p.vy < 40 ? WITZMI.jump : WITZMI.fall)
      : p.landed < 0.08 ? WITZMI.land      : Math.abs(p.vx) > 14 ? WITZMI.run[Math.floor(p.stride * 10.4) % 4] : g.sleep < 0.25 && p.still > 0.8 ? WITZMI.sleepy : p.still > 5 ? dance : t % 3.7 < 0.14 ? WITZMI.blink : WITZMI.idle
    const soaked = p.water > 0 && (p.water > 1.6 || Math.floor(t * 10) % 2 === 0)
    put(soaked && (reduced || Math.floor(t * 12) % 2) ? wet(pose) : suit(pose), p.x / 2, p.y / 2, p.facing < 0)
    if (soaked && !reduced && !frozen && Math.random() < 0.5) bits.push({ x: p.x / 2 + (Math.random() - 0.5) * 12, y: p.y / 2 - Math.random() * 20, vx: -p.vx * 0.15, vy: -10, g: 130, life: 0, max: 0.4, size: 1, color: C.c })
    if (p.stun > 0) for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; rect(p.x / 2 + Math.cos(a) * 9, p.y / 2 - 27 + Math.sin(a) * 2, 2, 2, C.y) }
  }
  function speech(g: Game, now: number) {
    const p = g.player, bau = (g.level.crowd ?? (g.level.bau ? [g.level.bau] : [])).find(b => p.floor === b.floor && Math.abs(p.x - b.x) < 26)
    if (!bubble && g.phase === 'play') {
      if (bau && sawBau !== g.level.id) { sawBau = g.level.id; say('hero', BAU[g.level.number - 1], now, 1500) }
      else if (p.still > 5 && p.still < 5.1) say('hero', TRIPS[trips++ % TRIPS.length], now, 1900)
    }
    if (!bubble || now > bubble.until) { bubble = null; return }
    const b = g.level.boss, text = word(bubble.text, '#000', null), w = text.width + 5
    const f = g.level.friend, go = g.level.goal
    const [x, y] = bubble.who === 'friend' && f ? [go.x / 2 + f.side * 21, surface(g.level.floors[go.floor], go.x) / 2 - 32] : bubble.who === 'boss' && g.duel && dueling(g) ? [g.duel.x / 2, g.duel.y / 2 - 32] : bubble.who === 'hero' ? [g.player.x / 2, g.player.y / 2 - 30] : b.kind === 'vecina' ? [g.bossX / 2, 16] : b.kind === 'paloma' ? [g.bossX / 2, 22] : [b.x / 2 + 8, surface(g.level.floors[b.floor], b.x) / 2 - 46]
    const left = Math.round(Math.max(1, Math.min(PW - w - 1, x - w / 2))), top = Math.round(Math.max(1, y - 14)), tip = Math.round(Math.max(left + 4, Math.min(left + w - 5, x)))
    rect(left, top + 1, w, 11, C.k); rect(left + 1, top, w - 2, 13, C.k); rect(left + 1, top + 1, w - 2, 11, '#fff'); rect(tip - 1, top + 12, 3, 1, '#fff'); rect(tip, top + 13, 1, 1, '#fff'); ctx.drawImage(text, left + 2, top)
  }

  function draw(g: Game, now: number, dt: number, ghost: { x: number; y: number; flip: boolean } | null = null) {
    const t = now / 1000, level = g.level, blackout = level.night || (level.dark && keysLeft(g) > 0); frozen = dt === 0
    if (!set || setFor !== level.id) { set = document.createElement('canvas'); set.width = PW; set.height = PH; paint(set.getContext('2d')!, level); setFor = level.id }
    ctx.drawImage(set, 0, 0)
    if (level.look === 'azotea' && !reduced) for (const s of stars) if (Math.sin(t * 2 + s.p) > 0.4) rect(s.x, s.y, 1, 1, C.w)
    goal(g, t); furniture(g, t); if (!blackout) doorMarks(g)
    const b = level.boss, by = surface(level.floors[b.floor], b.x) / 2, up = !reduced && now - beatAt < 170 ? 1 : 0
    const helping = Boolean(level.helper) && g.throws % 2 === (g.windup ? 1 : 0), swing = Math.floor(t * 14) % 2
    const cast = (who: typeof GASMAN, on: boolean, x: number, y: number) => put(on && g.windup ? who.windup[swing] : on && g.pose > 0 ? who.throw[0] : who.idle[up], x, y)
    if (b.kind === 'vecina') { cast({ ...NEIGHBOUR, idle: [NEIGHBOUR.idle[0], NEIGHBOUR.idle[0]] }, true, g.bossX / 2, 33 - up); rect(34, 33, 113, 2, C.w) }
    else if (b.kind === 'paloma') { if (dueling(g)) duel(g, t); else cast(PALOMA, !helping, g.bossX / 2, 40 + (reduced ? 0 : Math.round(Math.sin(t * 2) * 3))) }
    else {
      const [who, pile] = b.kind === 'tecnico' ? [CHICHARRO, CRATE] : b.kind === 'mike' ? [MIKE, BILLS] : [GASMAN, BOTTLE], both = level.id === 'azotea', x = b.x / 2 + (level.look === 'fachada' && b.x < PW ? 6 : 0)
      put(pile, x - 17, by); if (both) put(pile, x + 18, by); cast(who, true, x, by)
    }
    if (level.helper && !dueling(g)) { const q = level.helper; cast(GASMAN, helping, q.x / 2, surface(level.floors[q.floor], q.x) / 2) }
    // Which ladder a hissing cylinder is about to take.
    for (const h of g.hazards) if (h.pending !== null && (reduced || Math.floor(t * 9) % 2)) { const l = level.ladders[h.pending], x = l.x / 2, y = surface(level.floors[l.upper], l.x) / 2 + 9; for (let k = 0; k < 4; k++) rect(x - 3 + k, y + k, 7 - k * 2, 1, C.r) }
    for (const h of g.hazards) if (h.kind !== 'zapatilla') hazard(h, t, g)
    if (blackout) {
      // Lights out: you see around you, the cables spark and whatever rolls glints.
      ctx.globalAlpha = reduced ? 0.7 : 0.82; ctx.drawImage(dark, Math.round(g.player.x / 2 - PW), Math.round(g.player.y / 2 - 14 - PH)); ctx.globalAlpha = 1
      for (const h of g.hazards) hazard(h, t, g)
      level.items.forEach((it, i) => { if (isKey(it) && !g.items[i]) { const x = it.x / 2, y = surface(level.floors[it.floor], it.x) / 2 - it.lift / 2; mid(ITEMS[it.kind], x, y); if (reduced || Math.floor(t * 5 + i) % 3 === 0) for (const [dx, dy] of [[-8, -3], [7, 2], [2, -8]] as const) rect(x + dx, y + dy, 1, 1, C.w) } })
    }
    if (blackout) doorMarks(g)
    // Your own best run, thin as smoke.
    if (ghost && g.phase === 'play') { ctx.globalAlpha = 0.34; put(wet(WITZMI.idle), ghost.x / 2, ghost.y / 2, ghost.flip); ctx.globalAlpha = 1 }
    hero(g, t); if (reduced && level.sway && g.phase === 'play') lean(g)
    for (const h of g.hazards) if (h.kind === 'zapatilla') hazard(h, t, g)
    for (let i = bits.length - 1; i >= 0; i--) { const q = bits[i]; q.life += dt; if (q.life >= q.max) { bits.splice(i, 1); continue } q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; rect(q.x, q.y, q.size, q.size, q.color) }
    for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.life += dt; if (q.life >= q.max) { rings.splice(i, 1); continue } const u = q.life / q.max, r = q.size * (0.25 + 0.75 * Math.sqrt(u)), n = Math.max(12, Math.round(r * (u > 0.6 ? 1.6 : 3.2))); for (let k = 0; k < n; k++) rect(q.x + Math.cos(k / n * Math.PI * 2) * r, q.y + Math.sin(k / n * Math.PI * 2) * r, u < 0.4 ? 2 : 1, u < 0.4 ? 2 : 1, q.color) }
    for (let i = popups.length - 1; i >= 0; i--) { const u = popups[i], age = (now - u.born) / 1000; if (age > 0.95) { popups.splice(i, 1); continue } if (age > 0.7 && Math.floor(age * 24) % 2) continue; const w = word(u.text, u.color, C.k); ctx.drawImage(w, Math.round(Math.max(1, Math.min(PW - w.width - 1, u.x / 2 - w.width / 2))), Math.round(Math.max(1, u.y / 2 - 6 - Math.min(8, age * 26)))) }
    speech(g, now)
    if (g.sleep < 0.28 && g.phase === 'play') { const a = Math.min(1, (0.28 - g.sleep) / 0.16); ctx.globalAlpha = 0.3 + 0.5 * a; ctx.drawImage(dark, Math.round(g.player.x / 2 - PW), Math.round(g.player.y / 2 - 12 - PH)); ctx.globalAlpha = 1 }
    if (flash > 0) { flash = Math.max(0, flash - dt); ctx.globalAlpha = reduced ? 0.1 : 0.26; rect(0, 0, PW, PH, flashColor); ctx.globalAlpha = 1 }
    // Enlarge without smoothing; shake moves by whole board pixels.
    const k = canvas.width / PW; shake = Math.max(0, shake - dt); const tilt = reduced ? 0 : swayAt(level, g.levelTime) * 9, jolt = () => shake && !frozen ? Math.round(Math.round((Math.random() - 0.5) * 9 * shake) * k) : 0, sx = jolt(), sy = jolt()
    out.imageSmoothingEnabled = false; if (shake) { out.fillStyle = '#000'; out.fillRect(0, 0, canvas.width, canvas.height) }
    // One too many: the picture leans, column by column.
    if (Math.abs(tilt) > 0.5) { out.fillStyle = '#000'; out.fillRect(0, 0, canvas.width, canvas.height); for (let x = 0; x < PW; x += 5) { const a = Math.round(x * k), b = Math.round((x + 5) * k); out.drawImage(board, x, 0, 5, PH, a + sx, Math.round((x / PW * 2 - 1) * tilt) * k + sy, b - a, canvas.height) } }
    else out.drawImage(board, sx, sy, canvas.width, canvas.height)
    if (tube && glass) out.drawImage(glass, 0, 0)
  }
  return { resize, draw, event, chink: (g: Game, now: number) => popups.push({ x: g.player.x, y: g.player.y - 24, text: '¡CLIN!', born: now, color: C.y }), setTube: (on: boolean) => { tube = on } }
}
