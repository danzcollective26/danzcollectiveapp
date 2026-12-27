/** La cartelera del cine: tres cortos propios, dibujados al vuelo. Salen de la hora: toda la sala ve lo mismo. */
type Ctx = CanvasRenderingContext2D
export type Film = { title: string; by: string; time: number; subs: Array<[from: number, to: number, text: string]>; paint: (c: Ctx, t: number) => void }
export const W = 160, H = 62
const R = (c: Ctx, x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h) }
const O = (c: Ctx, x: number, y: number, r: number, col: string, flat = 1) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, r * flat, 0, 0, 7); c.fill() }
const P = (c: Ctx, col: string, ...pts: number[]) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i]!, pts[i + 1]!); c.fill() }
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a))

function duck(c: Ctx, x: number, y: number, s: number, look: number, open = 0) {
  O(c, x, y, 13 * s, "#ffc21a", 0.8); O(c, x, y - 14 * s, 9 * s, "#ffd23f")
  if (look < 0.5) { R(c, x - 2 * s, y - 25 * s, 4 * s, 3 * s, "#ffc21a"); return }
  for (const k of [-1, 1]) { O(c, x + k * 4 * s, y - 16 * s, 3 * s, "#fff"); O(c, x + k * 4 * s, y - 16 * s, 1.5 * s, "#e3123d") }
  R(c, x - 7 * s, y - 21 * s, 5 * s, 1.5 * s, "#7a3b10"); R(c, x + 2 * s, y - 21 * s, 5 * s, 1.5 * s, "#7a3b10")
  O(c, x, y - 10 * s, 5 * s, "#ff8a3c", 0.45); if (open) O(c, x, y - 9 * s, 3 * s, "#5a1020", 0.6 * open)
}
function runner(c: Ctx, x: number, y: number, f: number, shirt: string) {
  const k = Math.sin(f * 9) * 3
  R(c, x - 2 + k, y - 6, 2, 6, "#26324f"); R(c, x + 1 - k, y - 6, 2, 6, "#26324f"); R(c, x - 3, y - 14, 7, 8, shirt); R(c, x - 2, y - 20, 6, 6, "#e0a47e"); R(c, x - 3, y - 22, 8, 3, "#2a1a14")
}
function dog(c: Ctx, x: number, y: number, f: number) {
  const k = Math.sin(f * 12) * 3
  for (const [a, b] of [[-7, k], [-4, -k], [4, -k], [7, k]] as const) R(c, x + a + b, y - 5, 2, 5, "#8a5a30")
  R(c, x - 9, y - 12, 18, 8, "#c98a4b"); R(c, x + 7, y - 18, 9, 9, "#c98a4b"); R(c, x + 15, y - 13, 4, 3, "#17131c"); R(c, x + 11, y - 16, 2, 2, "#17131c"); R(c, x + 6, y - 19, 3, 8, "#8a5a30"); R(c, x - 12, y - 15 + k / 2, 4, 3, "#c98a4b"); R(c, x + 7, y - 9, 7, 2, "#e3123d")
}

export const FILMS: Film[] = [
  { title: "EL PATO MIRA", by: "Una de miedo", time: 40, subs: [[4, 8, "Solo hay que llegar al otro lado."], [11, 15, "Un, dos, tres…"], [16, 19, "¿Se ha movido?"], [22, 26, "No respires."], [30, 34, "Cuac."], [35, 39, "Gana el pato. Siempre."]], paint(c, t) {
    if (t < 28) {
      // el pasillo, con luces que se apagan de fondo a frente
      R(c, 0, 0, W, H, "#0d0a1a"); P(c, "#2a1c45", 0, 0, 60, 18, 60, 40, 0, H); P(c, "#221638", W, 0, 100, 18, 100, 40, W, H); P(c, "#3b2863", 0, H, 60, 40, 100, 40, W, H); R(c, 60, 18, 40, 22, "#160f28")
      for (let i = 1; i < 6; i++) { const k = i / 6, on = t < 9 + (6 - i) * 1.4; P(c, on ? "#ffe9a8" : "#2f2350", 80 - 40 * k, 9 - 9 * k + 6, 80 + 40 * k, 15 - 9 * k, 80 + 36 * k, 17 - 9 * k, 80 - 36 * k, 17 - 9 * k) }
      const turn = (t > 15 && t < 20) || t > 21.5 ? 1 : 0, near = 0.55 + span(t, 20, 28) * 0.9
      duck(c, 80, 38 + near * 9, near, turn)
      const go = t < 15 ? span(t, 2, 15) * 26 : 26 + span(t, 20, 21.5) * 4
      runner(c, 34 + go, 59 - go * 0.35, t < 15 || (t > 20 && t < 21.5) ? t : 0, "#d9ff6b")
      if (turn) { c.globalAlpha = 0.14 + 0.08 * Math.sin(t * 9); R(c, 0, 0, W, H, "#e3123d"); c.globalAlpha = 1 }
    } else if (t < 34.5) { R(c, 0, 0, W, H, "#5a0f1c"); duck(c, 80, 76, 2.7 + span(t, 28, 30) * 0.8, 1, t > 30 && t < 31.2 ? 1 : 0) }
    else { R(c, 0, 0, W, H, "#ff9ac4"); for (let i = 0; i < 9; i++) R(c, i * 20, 40, 10, 22, "#f58ab7"); duck(c, 80, 48, 1, 1); R(c, 74, 17, 12, 3, "#f2c14e"); for (const x of [74, 79, 84]) R(c, x, 13, 2, 5, "#f2c14e") }
  } },
  { title: "TARO Y LA SALCHICHA", by: "Una de acción", time: 38, subs: [[3, 6.5, "Barcelona, seis de la mañana."], [8, 11, "¡Guau!"], [15, 19, "Esa salchicha tiene dueño."], [23, 26, "El salto imposible."], [31, 36, "Al final, la compartió."]], paint(c, t) {
    const day = span(t, 4, 30), run = t < 30 ? t * 34 : 1020
    R(c, 0, 0, W, H, "#34285f"); c.globalAlpha = day; R(c, 0, 0, W, H, "#f7a072"); c.globalAlpha = 1; O(c, 118, 44 - day * 26, 9, "#ffe066")
    for (let i = 0; i < 16; i++) { const x = ((i * 26 - run * 0.3) % 416 + 416) % 416 - 40, h = 16 + ((i * 37) % 20); R(c, x, 48 - h, 22, h, i % 2 ? "#513a7a" : "#43306a"); for (let k = 0; k < 6; k++) if ((i * 7 + k * 3) % 4) R(c, x + 3 + (k % 3) * 6, 51 - h + Math.floor(k / 3) * 7, 3, 3, "#ffd97a") }
    R(c, 0, 48, W, 14, "#2c2445"); for (let i = 0; i < 12; i++) R(c, ((i * 20 - run) % 240 + 240) % 240 - 20, 55, 10, 1, "#fffdf5")
    if (t < 30) {
      const jump = Math.sin(span(t, 23, 25.5) * Math.PI) * 26
      if (t > 22 && t < 27) { const x = 74 - (t - 24.2) * 60; R(c, x, 46, 34, 16, "#120b20"); R(c, x - 2, 44, 3, 18, "#8e939c"); R(c, x + 33, 44, 3, 18, "#8e939c") }
      dog(c, 58 + Math.sin(t * 1.3) * 6, 56 - jump, t); const sx = 104 + Math.sin(t * 1.7) * 10, sy = 46 - Math.abs(Math.sin(t * 7)) * 7
      R(c, sx, sy, 14, 5, "#c0432f"); R(c, sx + 1, sy + 1, 11, 1, "#e8735a"); for (const k of [2, 9]) R(c, sx + k, sy + 5, 2, 4 + Math.sin(t * 20 + k), "#17131c")
    } else { dog(c, 60, 56, 0); R(c, 82, 51, 6, 5, "#c0432f"); R(c, 98, 51, 6, 5, "#c0432f"); runner(c, 114, 56, 0, "#6ad7ff"); for (let i = 0; i < 3; i++) O(c, 84 + i * 9, 30 - ((t * 9 + i * 7) % 22), 2.5, "#ff5fa8") }
  } },
  { title: "TRES VUELTAS", by: "Una de carreras", time: 36, subs: [[3, 7, "Jokano dijo que ganaría."], [9, 12, "Jokano dice muchas cosas."], [16, 19, "Suelta antes de la curva…"], [24, 27, "¡TROMPO!"], [31, 35, "Fin. (Quiere la revancha.)"]], paint(c, t) {
    const sky = ["#2a1c5a", "#e0559a", "#ff9a5c"]; sky.forEach((s, i) => R(c, 0, i * 9, W, 10, s)); O(c, 80, 27, 12, "#ffe066"); for (let i = 0; i < 4; i++) R(c, 66, 20 + i * 3, 28, 1, "#ff9a5c")
    R(c, 0, 27, W, 35, "#2f8f5a")
    const bend = Math.sin(t * 0.45) * 34, spin = t > 23.5 && t < 27.5, move = spin ? 23.5 * 11 : t * 11
    for (let y = 0; y < 35; y++) {
      const k = (y + 1) / 35, z = 1 / k, w = 78 * k + 3, x = 80 + bend * (1 - k) * (1 - k), stripe = Math.floor(z * 2.2 + move) % 2 === 0
      if (stripe) R(c, 0, 27 + y, W, 1, "#349c63")
      R(c, x - w - 6 * k, 27 + y, (w + 6 * k) * 2, 1, stripe ? "#e3123d" : "#fffdf5"); R(c, x - w, 27 + y, w * 2, 1, "#4a4356"); if (stripe) R(c, x - k, 27 + y, Math.max(1, 3 * k), 1, "#fffdf5")
    }
    const kart = (x: number, y: number, s: number, col: string, tilt = 0) => { c.save(); c.translate(x, y); c.rotate(tilt); R(c, -9 * s, -5 * s, 18 * s, 6 * s, col); R(c, -11 * s, -3 * s, 4 * s, 6 * s, "#17131c"); R(c, 7 * s, -3 * s, 4 * s, 6 * s, "#17131c"); R(c, -4 * s, -13 * s, 8 * s, 8 * s, "#fffdf5"); R(c, -4 * s, -10 * s, 8 * s, 2 * s, "#17131c"); c.restore() }
    const far = t < 23.5 ? 0.55 : 0.55 + span(t, 23.5, 27.5) * 1.3
    if (t < 27.5) kart(80 + bend * 0.25 + Math.sin(t * 2) * 6, 40 + far * 9, far, "#e3123d", spin ? (t - 23.5) * 8 : 0)
    kart(80 + Math.sin(t * 1.1) * 22 - bend * 0.2, 58, 1.1, "#3fb8ff", Math.cos(t * 1.1) * 0.08)
    if (spin) for (let i = 0; i < 6; i++) { c.globalAlpha = 0.5; O(c, 80 + Math.cos(i * 2 + t * 5) * 15, 48 + Math.sin(i * 2) * 5, 5, "#fffdf5"); c.globalAlpha = 1 }
    if (t > 29.5) for (let i = 0; i < 40; i++) R(c, (i % 20) * 8, 4 + Math.floor(i / 20) * 8, 8, 8, (i + Math.floor(i / 20)) % 2 ? "#17131c" : "#fffdf5")
  } },
]
/** Descanso entre cortos, con el siguiente anunciado. */
export const BREAK = 8
const TOTAL = FILMS.reduce((n, f) => n + f.time + BREAK, 0)
/** Qué se proyecta ahora. t negativo: falta ese tiempo para que empiece. id distingue cada pase. */
export function showing(ms: number): { film: Film; t: number; id: number } {
  const clock = ms / 1000, lap = Math.floor(clock / TOTAL)
  let t = clock - lap * TOTAL
  for (let i = 0; ; i++) { const film = FILMS[i]!; if (t < film.time + BREAK || i === FILMS.length - 1) return { film, t: t - BREAK, id: lap * FILMS.length + i }; t -= film.time + BREAK }
}
export function paintFilm(c: Ctx, ms: number) {
  const { film, t } = showing(ms)
  if (t < 0) {
    R(c, 0, 0, W, H, "#160a1e"); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + ms / 4000; P(c, "#241033", 80, 31, 80 + Math.cos(a) * 120, 31 + Math.sin(a) * 120, 80 + Math.cos(a + 0.26) * 120, 31 + Math.sin(a + 0.26) * 120) }
    return
  }
  film.paint(c, t)
  // funde al empezar y al acabar
  const dark = Math.max(1 - t / 1.2, (t - film.time + 1.2) / 1.2)
  if (dark > 0) { c.globalAlpha = Math.min(1, dark); R(c, 0, 0, W, H, "#0a0508"); c.globalAlpha = 1 }
}
export const subtitle = (ms: number) => { const { film, t } = showing(ms); return film.subs.find(([a, b]) => t >= a && t < b)?.[2] ?? "" }
