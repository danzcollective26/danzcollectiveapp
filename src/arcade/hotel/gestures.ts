/**
 * What one does with the hands in each room. Twelve very short games for a single finger, without drawing
 * anything: `press` is a tap on option k, `lift` lets go and `tune` moves the dial. All of them are optional.
 */
import type { PlaceId } from './local.ts'

export type Play = {
  id: PlaceId
  /** Seconds since the first touch; nothing runs before it. */
  t: number; on: boolean
  /** What the round is about. Each game reads it its own way. */
  data: number[]
  /** Step inside the round, points won and moving part. */
  n: number; got: number; x: number; hold: boolean
  /** Last answer, to show it, and seconds since then. */
  good: boolean | null; ago: number
  /** 0, 1 or 2: grows with the level of the room. */
  hard: number
  /** 0 … 1 when finished. */
  score: number | null
}
export type GestureInfo = { title: string; how: string; /** The first touch only starts it. */ starts: boolean; seconds: number }
export const GESTURES: Record<PlaceId, GestureInfo> = {
  recepcion: { title: '¿Es el pase de hoy?', how: 'Compáralo con el del cartel', starts: false, seconds: 9 },
  envios: { title: 'Clasifica las cajas', how: 'La copa es frágil', starts: false, seconds: 8 },
  musica: { title: 'Clava el ritmo', how: 'Toca cuando el golpe llegue a la línea', starts: true, seconds: 6 },
  moda: { title: 'Lo que pide', how: 'Dale la prenda que imagina', starts: false, seconds: 9 },
  video: { title: 'Graba el momento', how: 'Toca con el salto dentro del cuadro', starts: true, seconds: 8 },
  primos: { title: 'Capa a capa', how: 'Suelta cada capa encima de la otra', starts: true, seconds: 12 },
  sello: { title: 'Firma el contrato', how: 'Une los puntos del 1 al 5', starts: false, seconds: 9 },
  azotea: { title: 'Sirve la copa', how: 'Mantén pulsado y suelta en la marca', starts: false, seconds: 9 },
  tienda: { title: 'Da el cambio', how: 'Justo, ni una moneda más', starts: false, seconds: 12 },
  radio: { title: 'Busca la emisora', how: 'Mueve el dial hasta que suene limpio', starts: false, seconds: 10 },
  arcade: { title: 'Machaca botones', how: 'Dale al que se encienda', starts: true, seconds: 5.5 },
  sala: { title: 'Sigue a Tomy', how: 'Mira y repite', starts: true, seconds: 12 },
}
type Roll = () => number
const pick = (roll: Roll, n: number) => Math.min(n - 1, Math.floor(roll() * n))
/** Beats of the song: always the same pulse, with one or two off it. */
const HALF = 60 / 124 / 2
/** In half beats of the song of the place (124 per minute), so the hits fall on its kick and its hats. */
const BEATS = [[4, 6, 8, 10, 12, 14, 16], [4, 6, 7, 9, 11, 12, 14], [4, 6, 8, 9, 11, 13, 14], [4, 5, 7, 9, 10, 12, 13]]
export const COINS = [1, 2, 5], TAKES = 2, LAYERS = 4, GARMENTS = 4, SHADES = 4
export const SHOW = 0.5, WIDTH = 0.52

export function createPlay(id: PlaceId, roll: Roll, hard = 0): Play {
  const p: Play = { id, t: 0, on: false, data: [], n: 0, got: 0, x: 0, hold: false, good: null, ago: 9, hard, score: null }
  switch (id) {
    // Today's shape and colour, and the ones on the pass.
    case 'recepcion': { const s = pick(roll, 4), c = pick(roll, 4), ok = roll() < 0.5, other = roll() < 0.5; p.data = [s, c, ok || other ? s : (s + 1 + pick(roll, 3)) % 4, ok || !other ? c : (c + 1 + pick(roll, 3)) % 4]; break }
    case 'envios': p.data = Array.from({ length: 5 + hard }, () => pick(roll, 2)); if (new Set(p.data).size < 2) p.data[2] = 1 - p.data[2]; break
    case 'musica': p.data = BEATS[pick(roll, BEATS.length)].slice(0, 5 + hard).map(n => n * HALF); break
    case 'moda': dressUp(p, roll); break
    case 'video': p.data = [roll(), (0.8 + roll() * 0.25) * (1 + hard * 0.14), 1.05 + roll() * 0.3]; break
    case 'primos': p.data = [0.5]; p.x = 0; p.got = WIDTH; break
    // Five points of a signature, always from left to right but up and down.
    case 'sello': p.data = Array.from({ length: 5 }, (_, i) => [0.1 + i * 0.2 + (roll() - 0.5) * 0.08, i % 2 ? 0.2 + roll() * 0.25 : 0.55 + roll() * 0.25]).flat(); break
    case 'azotea': p.data = [0.6 + roll() * 0.28]; break
    case 'tienda': p.data = [3 + hard * 4 + pick(roll, 11)]; break
    case 'radio': p.data = [0.12 + roll() * 0.76]; p.x = p.data[0] > 0.5 ? 0.02 : 0.98; break
    case 'arcade': p.data = Array.from({ length: 8 + hard }, () => pick(roll, 6)); for (let i = 1; i < p.data.length; i++) if (p.data[i] === p.data[i - 1]) p.data[i] = (p.data[i] + 1 + pick(roll, 4)) % 6; break
    case 'sala': p.data = Array.from({ length: 4 + hard }, () => pick(roll, 4)); break
  }
  return p
}
/** Two orders: what is asked and four things to choose from, that look alike. */
function dressUp(p: Play, roll: Roll) {
  for (let r = 0; r < 2; r++) {
    const g = pick(roll, GARMENTS), c = pick(roll, SHADES), all: number[] = [g * 4 + c]
    all.push(g * 4 + (c + 1 + pick(roll, 3)) % 4, ((g + 1 + pick(roll, 3)) % 4) * 4 + c)
    while (all.length < 4) { const k = pick(roll, 16); if (!all.includes(k)) all.push(k) }
    const at = pick(roll, 4), want = all[0]; all[0] = all[at]; all[at] = want; p.data.push(want, ...all)
  }
}
/** Best change with the fewest coins. */
export const fewest = (n: number) => Math.floor(n / 5) + [0, 1, 1, 2, 2][n % 5]
/** Where the person of the video is, −1 … 1, and how high the jump. */
export const subject = (p: Play) => Math.sin((p.t * p.data[1] * p.data[2] + p.data[0]) * Math.PI * 1.15) * 1.05
export const layerAt = (p: Play) => 0.5 + Math.sin(p.t * (2.4 + p.hard * 0.3 + p.n * 0.45) - Math.PI / 2) * 0.44
/** Pad that Tomy is showing, or −1. */
export const shown = (p: Play) => { if (p.id !== 'sala' || !p.on || p.n > 0) return -1; const k = Math.floor((p.t - 0.25) / SHOW); return p.t > 0.25 && k < p.data.length && (p.t - 0.25) % SHOW < SHOW * 0.72 ? p.data[k] : -1 }
export const watching = (p: Play) => p.id === 'sala' && p.on && p.n === 0 && p.t < 0.25 + p.data.length * SHOW
const end = (p: Play, score: number) => { p.score = Math.max(0, Math.min(1, score)); p.ago = 0; p.good = p.score >= 0.5 }
const say = (p: Play, good: boolean) => { p.good = good; p.ago = 0 }
/** Quick hands get everything; slow ones, most of it. */
const pace = (t: number, quick: number, slow: number) => 1 - 0.4 * Math.max(0, Math.min(1, (t - quick) / (slow - quick)))

export function press(p: Play, k = 0): void {
  if (p.score !== null) return
  if (!p.on) { p.on = true; if (GESTURES[p.id].starts) return }
  switch (p.id) {
    case 'recepcion': { const ok = p.data[0] === p.data[2] && p.data[1] === p.data[3]; end(p, ok === (k === 0) ? pace(p.t, 2 - p.hard * 0.3, 6 - p.hard) : 0); return }
    case 'envios': { const ok = p.data[p.n] === k; if (ok) p.got++; p.n++; say(p, ok); if (p.n >= p.data.length) end(p, p.got / p.data.length * pace(p.t, 3.5, 7)); return }
    case 'musica': {
      // The nearest beat that has not gone by; each one counts once.
      if (p.n >= p.data.length) return
      const off = Math.abs(p.data[p.n] - p.t); if (off > 0.22) { say(p, false); p.got -= 0.12; return }
      p.got += 1 - Math.max(0, off - 0.08) / 0.24; p.n++; say(p, off < 0.18); if (p.n >= p.data.length) end(p, p.got / p.data.length); return
    }
    case 'moda': { const r = p.n * 5, ok = p.data[r + 1 + k] === p.data[r]; if (ok) p.got++; p.n++; say(p, ok); if (p.n >= 2) end(p, p.got / 2 * pace(p.t, 3.2 - p.hard * 0.3, 7 - p.hard)); return }
    case 'video': { const off = Math.abs(subject(p)), ok = off < 0.3; p.got += off < 0.17 ? 1 : ok ? 0.75 : 0; p.n++; say(p, ok); if (p.n >= TAKES) end(p, p.got / TAKES); return }
    case 'primos': {
      // `data` keeps the centre of every layer and `got` the width that is left.
      const x = layerAt(p), last = p.data[p.data.length - 1], off = x - last, left = p.got - Math.abs(off); if (left <= 0.02) { say(p, false); end(p, p.n / LAYERS * 0.5); return }
      const neat = Math.abs(off) < 0.035; if (!neat) p.got = left; p.data.push(neat ? last : last + off / 2); p.n++; say(p, neat || left > p.got * 0.8); if (p.n >= LAYERS) end(p, 0.35 + 0.65 * p.got / WIDTH); return
    }
    case 'sello': if (k !== p.n) return; p.n++; say(p, true); if (p.n >= 5) end(p, pace(p.t, 2.6 - p.hard * 0.3, 7 - p.hard)); return
    case 'azotea': p.hold = true; return
    case 'tienda': { p.x += COINS[k]; p.n++; if (p.x < p.data[0]) return; end(p, p.x > p.data[0] ? 0 : (p.n <= fewest(p.data[0]) ? 1 : 0.8) * pace(p.t, 4, 9)); return }
    case 'radio': return
    case 'arcade': { const ok = p.data[p.n] === k; say(p, ok); if (!ok) { p.got -= 0.35; return } p.got++; p.n++; if (p.n >= p.data.length) end(p, p.got / p.data.length); return }
    case 'sala': if (watching(p)) return; if (p.data[p.n] !== k) { end(p, p.n / p.data.length * 0.6); return } p.n++; say(p, true); if (p.n >= p.data.length) end(p, 1); return
  }
}
export function lift(p: Play): void { if (p.id !== 'azotea' || !p.hold || p.score !== null) return; p.hold = false; const off = Math.abs(p.x - p.data[0]); end(p, p.x > 1 ? 0.15 : 1 - Math.max(0, off - 0.03) * 3.4) }
export function tune(p: Play, x: number): void { if (p.id !== 'radio' || p.score !== null) return; p.on = true; p.x = Math.max(0, Math.min(1, x)) }
/** How clean the station sounds. */
export const signal = (p: Play) => Math.max(0, 1 - Math.abs(p.x - p.data[0]) / 0.3)
export function stepPlay(p: Play, dt: number): void {
  p.ago += dt; if (!p.on || p.score !== null) return
  p.t += dt
  // The song sets when the first beat comes: see `Sound.toBeat`.
  if (p.id === 'musica') { while (p.n < p.data.length && p.t > p.data[p.n] + 0.22) { p.n++; say(p, false) } if (p.n >= p.data.length) { end(p, p.got / p.data.length); return } }
  else if (p.id === 'azotea' && p.hold) { p.x += dt * (0.55 + p.hard * 0.12); if (p.x > 1.04) lift(p) }
  else if (p.id === 'radio') { p.got = Math.abs(p.x - p.data[0]) < 0.045 - p.hard * 0.009 ? p.got + dt : Math.max(0, p.got - dt * 2); if (p.got > 0.55) { end(p, pace(p.t, 3, 8)); return } }
  if (p.t < GESTURES[p.id].seconds) return
  // Out of time: what was done counts.
  end(p, p.id === 'envios' ? p.got / p.data.length * 0.6 : p.id === 'arcade' ? p.got / p.data.length : p.id === 'primos' ? p.n / LAYERS * 0.5 : p.id === 'moda' || p.id === 'video' ? p.got / 2 * 0.6 : p.id === 'sello' ? p.n / 5 * 0.5 : 0)
}
