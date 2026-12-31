/** Dibujo del parque: noria, tiovivo, montaña rusa, tirolina, cañón y karts. */
import { box, dot, fillPoly, hair, shade, type Ctx, type Pt } from "../idle/studio/pixel.ts"
import { CIRCUIT, COASTER, KART, KART_STEP, NORIA } from "./parque.ts"
import { at, C, prism, sprite, type Sprite } from "./pincel.ts"

export const SEAT_COLORS = ["#ff5fa8", "#3fb8ff", "#ffd23f", "#5fd35a", "#ff8a3c", "#b18cff", "#f4f1fb", "#e3123d"]
const TURN = Math.PI * 2
const bucket = (a: number, n: number) => ((Math.round((a / TURN) * n) % n) + n) % n

// ---------- noria ----------
export const CABINS = 8
const RIM = NORIA.r / 18
/** El hierro gira con ocho radios: basta con guardar un octavo de vuelta. */
export function wheelSprite(angle: number): Sprite {
  const n = 12, f = bucket(angle * CABINS, n)
  return sprite(`noria|${f}`, 9, 1, NORIA.z + NORIA.r, (ctx, o) => {
    const c = { x: 4.5, y: 0.5 }, P = (a: number, k: number, y = 0) => at(o, c.x + Math.sin(a) * RIM * k, c.y + y, NORIA.z - Math.cos(a) * NORIA.r * k)
    const turn = (f / n / CABINS) * TURN
    for (const y of [-0.35, 0.35]) {
      const col = y < 0 ? "#8b2f63" : "#ff5fa8"
      for (let i = 0; i < CABINS; i++) { const a = turn + (i / CABINS) * TURN; for (const e of [-0.02, 0.02]) hair(ctx, P(a + e, 0.08, y), P(a + e * 0.4, 1, y), y < 0 ? "#8e7bb5" : "#f7f3ff") }
      for (const k of [1, 0.93, 0.5]) for (let i = 0; i < 48; i++) { const a = (i / 48) * TURN, b = ((i + 1) / 48) * TURN; for (const e of k === 0.5 ? [0] : [-0.008, 0, 0.008]) hair(ctx, P(a, k + e, y), P(b, k + e, y), k === 0.5 ? shade(col, 0.2) : col) }
    }
    for (let i = 0; i < CABINS * 3; i++) { const a = turn + (i / CABINS / 3) * TURN, p = P(a, 0.965, 0.35); ctx.fillStyle = i % 3 ? "#ffe066" : "#d9ff6b"; ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3) }
    const hub = P(0, 0, 0.35); ctx.fillStyle = "#ffd23f"; ctx.fillRect(hub.x - 5, hub.y - 5, 10, 10)
  })
}
export const wheelLegs = (): Sprite => sprite("noria-patas", 9, 3, NORIA.z + 8, (ctx, o) => {
  box(ctx, o, 1.6, 0.4, 0, 5.8, 2.2, 5, C("#4b3a78"))
  for (const y of [0.55, 2.35]) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) hair(ctx, at(o, 4.5 + s * (2.2 + i * 0.03), y, 5), at(o, 4.5 + i * 0.03, y, NORIA.z), i < 2 ? "#cbbfe0" : "#f7f3ff")
}, 10)
export const cabinSprite = (color: string, front: boolean): Sprite => sprite(`cabina|${color}|${front}`, 1, 1, 58, (ctx, o) => {
  if (front) { box(ctx, o, 0.1, 0.72, 0, 0.8, 0.1, 13, C(color)); box(ctx, o, 0.8, 0.2, 0, 0.1, 0.55, 13, C(shade(color, -0.1))); return }
  box(ctx, o, 0.1, 0.2, -3, 0.8, 0.6, 3, C(shade(color, -0.2)))
  box(ctx, o, 0.1, 0.18, 0, 0.8, 0.08, 13, C(shade(color, -0.25)))
  for (const [x, y] of [[0.12, 0.2], [0.82, 0.2], [0.12, 0.74], [0.82, 0.74]] as const) box(ctx, o, x, y, 0, 0.06, 0.06, 44, C("#f7f3ff"))
  box(ctx, o, 0.02, 0.12, 44, 0.96, 0.76, 4, C(color)); box(ctx, o, 0.25, 0.3, 48, 0.5, 0.4, 4, C("#fffdf5"))
}, 12)

// ---------- tiovivo ----------
const ellipse = (o: Pt, r: number, z: number, n = 24) => Array.from({ length: n }, (_, i) => at(o, 2.5 + Math.cos((i / n) * TURN) * r, 2.5 + Math.sin((i / n) * TURN) * r, z))
export const carouselBase = (): Sprite => sprite("tiovivo-base", 5, 5, 60, (ctx, o) => {
  for (let z = 0; z < 7; z++) fillPoly(ctx, ellipse(o, 2.45, z), z % 3 === 1 ? "#ffd23f" : "#b8326b")
  fillPoly(ctx, ellipse(o, 2.45, 7), "#f7e2bd"); fillPoly(ctx, ellipse(o, 1.3, 7), "#e8c78f")
  box(ctx, o, 2.1, 2.1, 7, 0.8, 0.8, 47, C("#ffd23f"))
  for (const z of [16, 30, 44]) box(ctx, o, 2.05, 2.05, z, 0.9, 0.9, 3, C("#ff5fa8"))
})
export function carouselRoof(angle: number): Sprite {
  const n = 8, f = bucket(angle * 6, n)
  return sprite(`tiovivo-techo|${f}`, 5, 5, 100, (ctx, o) => {
    const top = at(o, 2.5, 2.5, 90), turn = (f / n / 6) * TURN, P = (i: number, z: number) => { const a = turn + (i / 12) * TURN; return at(o, 2.5 + Math.cos(a) * 2.6, 2.5 + Math.sin(a) * 2.6, z) }
    const order = Array.from({ length: 12 }, (_, i) => i).sort((a, b) => { const s = (i: number) => Math.sin(turn + ((i + 0.5) / 12) * TURN + Math.PI / 4); return s(a) - s(b) })
    for (const i of order) {
      const col = i % 2 ? "#fffdf5" : "#ff5fa8"
      fillPoly(ctx, [top, P(i, 60), P(i + 1, 60)], col)
      fillPoly(ctx, [P(i, 60), P(i + 1, 60), P(i + 1, 53), P(i, 53)], i % 2 ? "#ffd23f" : "#c43a79")
    }
    ctx.fillStyle = "#ffd23f"; ctx.fillRect(top.x - 3, top.y - 6, 6, 8)
  })
}
export const horseSprite = (angle: number, color: string): Sprite => {
  const f = bucket(angle, 16), a = (f / 16) * TURN
  return sprite(`caballo|${f}|${color}`, 2, 2, 60, (ctx, o) => {
    const c = { x: 1, y: 1 }
    for (const [s, l] of [[0.32, -0.08], [-0.32, -0.08], [0.32, 0.08], [-0.32, 0.08]] as const) prism(ctx, o, { x: 1 - Math.sin(a) * l, y: 1 + Math.cos(a) * l }, a, s - 0.05, s + 0.05, 0.04, -5, 3, shade(color, -0.2))
    prism(ctx, o, c, a, -0.42, 0.4, 0.15, 3, 11, color)
    prism(ctx, o, c, a, -0.12, 0.14, 0.17, 11, 13, "#e3123d")
    prism(ctx, o, c, a, 0.28, 0.48, 0.08, 9, 21, color); prism(ctx, o, c, a, 0.4, 0.74, 0.08, 16, 22, color); prism(ctx, o, c, a, 0.24, 0.32, 0.09, 12, 23, "#7a3b22")
    const p = at(o, 1, 1, 13), q = at(o, 1, 1, 46); for (const dx of [0, 0.5, 1]) hair(ctx, { x: p.x + dx, y: p.y }, { x: q.x + dx, y: q.y }, dx ? "#ffe9a8" : "#c99a2e")
  })
}

// ---------- montaña rusa ----------
export const CHUNK_LEN = 4
/** Un trozo de vía con sus patas. */
export function trackSprite(i: number): { s: Sprite; x: number; y: number } {
  const n = COASTER.length, pts = Array.from({ length: CHUNK_LEN + 1 }, (_, k) => COASTER[(i + k) % n]!)
  const x = Math.floor(Math.min(...pts.map((p) => p.x))) - 1, y = Math.floor(Math.min(...pts.map((p) => p.y))) - 1
  const s = sprite(`rusa|${i}`, 5, 5, 130, (ctx, o) => {
    const Q = (k: number, side: number, dz = 0) => { const p = pts[k]!, a = COASTER[(i + k + n - 1) % n]!, b = COASTER[(i + k + 1) % n]!, d = Math.hypot(b.x - a.x, b.y - a.y); return at(o, p.x - x + 0.5 - ((b.y - a.y) / d) * side, p.y - y + 0.5 + ((b.x - a.x) / d) * side, p.z + dz) }
    const leg = pts[0]!
    if (leg.z > 10) { box(ctx, o, leg.x - x + 0.43, leg.y - y + 0.43, 0, 0.14, 0.14, leg.z - 4, C("#cbbfe0")); box(ctx, o, leg.x - x + 0.3, leg.y - y + 0.3, 0, 0.4, 0.4, 3, C("#8e7bb5")) }
    for (let k = 0; k < CHUNK_LEN; k++) {
      fillPoly(ctx, [Q(k, 0.08, -5), Q(k + 1, 0.08, -5), Q(k + 1, 0.08, 0), Q(k, 0.08, 0)], "#b20f31")
      fillPoly(ctx, [Q(k, -0.07, 0), Q(k + 1, -0.07, 0), Q(k + 1, 0.07, 0), Q(k, 0.07, 0)], "#e3123d")
      for (const d of [0, 1]) hair(ctx, Q(k, -0.27, 1 + d), Q(k, 0.27, 1 + d), "#7b2140")
      for (const side of [-0.25, 0.25]) for (const d of [2, 2.5, 3]) hair(ctx, Q(k, side, d), Q(k + 1, side, d), d > 2.5 ? "#ffe066" : "#c98a1c")
    }
  })
  return { s, x, y }
}
export const carSprite = (angle: number, color: string): Sprite => {
  const f = bucket(angle, 24), a = (f / 24) * TURN, c = { x: 1, y: 1 }
  return sprite(`vagon|${f}|${color}`, 2, 2, 24, (ctx, o) => { prism(ctx, o, c, a, -0.36, 0.42, 0.26, 2, 6, "#26232c"); prism(ctx, o, c, a, -0.4, 0.5, 0.3, 6, 13, color, 0.7); prism(ctx, o, c, a, -0.4, -0.3, 0.3, 13, 20, shade(color, -0.12)); prism(ctx, o, c, a, 0.3, 0.42, 0.18, 13, 15, "#ffe066") })
}

// ---------- karts ----------
export const kartSprite = (angle: number, color: string): Sprite => {
  const f = bucket(angle, 32), a = (f / 32) * TURN, c = { x: 1, y: 1 }
  return sprite(`kart|${f}|${color}`, 2, 2, 24, (ctx, o) => {
    const wheel = (fw: number, s: number) => prism(ctx, o, { x: 1 + Math.cos(a) * fw - Math.sin(a) * s, y: 1 + Math.sin(a) * fw + Math.cos(a) * s }, a, -0.13, 0.13, 0.07, 0, 7, "#26232c")
    // primero las ruedas que quedan detrás
    const near = Math.cos(a) - Math.sin(a) > 0 ? 1 : -1
    for (const fw of [-0.38, 0.4]) wheel(fw, -0.34 * near)
    prism(ctx, o, c, a, -0.55, 0.6, 0.25, 2, 6, color, 0.75); prism(ctx, o, c, a, 0.6, 0.72, 0.3, 1, 5, "#fffdf5")
    prism(ctx, o, c, a, -0.5, -0.3, 0.24, 6, 13, shade(color, -0.2)); prism(ctx, o, c, a, 0.2, 0.55, 0.13, 6, 9, "#fffdf5", 0.6)
    for (const fw of [-0.38, 0.4]) wheel(fw, 0.34 * near)
  })
}

/** El asfalto con pianos, línea y parrilla de salida. */
export function paintCircuit(ctx: Ctx, o: Pt) {
  const n = CIRCUIT.length, P = (i: number, side: number) => { const p = CIRCUIT[((i % n) + n) % n]!; return at(o, p.x + 0.5 - p.ty * side, p.y + 0.5 + p.tx * side) }
  const band = (i: number, a: number, b: number, c: string, step = 1) => fillPoly(ctx, [P(i, a), P(i + step, a), P(i + step, b), P(i, b)], c)
  for (let i = 0; i < n; i++) {
    band(i, -KART.half - 0.28, KART.half + 0.28, Math.floor(i / 3) % 2 ? "#ffffff" : "#e3123d")
    band(i, -KART.half, KART.half, "#4a4458")
  }
  for (let i = 0; i < n; i += 2) { band(i, -0.05, 0.05, i % 8 < 4 ? "#ffd23f" : "#4a4458", 2); const p = P(i, Math.sin(i * 2.3) * 1.4); dot(ctx, p.x, p.y, "#5a5468"); const q = P(i, Math.cos(i * 1.7) * 1.4); dot(ctx, q.x, q.y, "#3b3648") }
  // antes de cada curva, dos flechas pintadas que ya giran hacia donde va
  for (let i = 0; i < n; i++) {
    const a = CIRCUIT[i]!, b = CIRCUIT[(i + 6) % n]!
    if (!a.curve || CIRCUIT[(i + n - 1) % n]!.curve) continue
    const s = Math.sign(a.tx * b.ty - a.ty * b.tx) || 1
    for (const k of [11, 24]) if (![k, k - 4, k - 9].some((m) => CIRCUIT[(i + n - m) % n]!.curve)) for (const [c, e] of [["#2b2636", 0.05], ["#fffdf5", 0]] as const) {
      band(i - k, -0.14 - e, 0.14 + e, c, 6)
      fillPoly(ctx, [P(i - k + 4, s * -0.14), P(i - k + 7, s * -0.14), P(i - k + 7, s * 0.55), P(i - k + 4, s * 0.55)], c)
      fillPoly(ctx, [P(i - k + 2, s * (0.5 - e)), P(i - k + 9, s * (0.5 - e)), P(i - k + 5.5 | 0, s * (1.15 + e))], c)
    }
  }
  const line = Math.round((KART.start + 0.75) / KART_STEP)
  for (let k = 0; k < 2; k++) for (let j = 0; j < 10; j++) band(line + k, -KART.half + j * 0.35, -KART.half + (j + 1) * 0.35, (j + k) % 2 ? "#ffffff" : "#17131c")
  for (let j = 0; j < 8; j++) band(line - 7, (j - 3.5) * 0.4 - 0.16, (j - 3.5) * 0.4 + 0.16, "#ffffff")
}
