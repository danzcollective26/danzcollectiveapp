/**
 * La física de los bolos: una bola que pesa, diez bolos que se empujan entre sí. Sin dibujo ni azar.
 * Medidas en metros de verdad. x es el ancho de la pista, con 0 en el centro; y es lo que falta hasta la última fila.
 */
export const PISTAS = 8
export const MEDIA = 0.53
const R_BOLA = 0.109, R_BOLO = 0.066, M_BOLA = 5.2, M_BOLO = 1.5, PASO = 0.305
/** Los diez sitios, del primero al último de atrás. */
export const SITIOS = [0, 1, 2, 3].flatMap((f) => Array.from({ length: f + 1 }, (_, i) => ({ x: (i - f / 2) * PASO, y: f * PASO * 0.866 })))
export const TODOS = 1023
export const enPie = (m: number) => SITIOS.reduce((n, _, i) => n + ((m >> i) & 1), 0)
/** x: desde dónde sale (-1 a 1). a: hacia dónde va (-1 a 1). La pista mide mucho más que ancha: girar poco ya es mucho. */
export type Tiro = { x: number; a: number }
/** Dónde está la bola a lo ancho cuando lleva k (0 a 1) de pista. Fuera de la pista, al canal. */
export function ancho(t: Tiro, k: number): number { const x = t.x * 0.4 + t.a * 0.95 * k, tope = MEDIA + 0.06; return Math.max(-tope, Math.min(tope, x)) }
export const alCanal = (t: Tiro) => Math.abs(t.x * 0.4 + t.a * 0.95) > MEDIA
export type Bolo = { x: number; y: number; /** Hacia dónde cae; null si sigue en pie. */ cae: { x: number; y: number } | null }
export type Foto = { bola: { x: number; y: number }; bolos: Array<Bolo | null> }
/** Lo que tarda la bola en llegar y lo que dura la caída, en ms. */
export const RODAR = 1_050, CAER = 1_250
const ROCE = 4, CAIDA = 0.6, LARGO = 0.03, BOTE = 1.45
const CADA = 6, DT = 1 / 360

/** Resuelve un tiro: cuáles quedan en pie y las fotos de la caída. */
export function tirar(t: Tiro, mask: number): { queda: number; caen: number; fotos: Foto[] } {
  const pins = SITIOS.map((p, i) => ((mask >> i) & 1 ? { x: p.x, y: p.y, vx: 0, vy: 0, down: false, dx: 0, dy: 1 } : null))
  const canal = alCanal(t), ball = { x: ancho(t, 1), y: -0.36, vx: canal ? 0 : t.a * 0.95 * 1.1, vy: 6.6 }, fotos: Foto[] = []
  const steps = Math.round(CAER / 1000 / DT)
  for (let s = 0; s <= steps; s++) {
    if (s % CADA === 0) fotos.push({ bola: { x: ball.x, y: ball.y }, bolos: pins.map((p) => p && { x: p.x, y: p.y, cae: p.down ? { x: p.dx, y: p.dy } : null }) })
    ball.x += ball.vx * DT; ball.y += ball.vy * DT
    for (const p of pins) {
      if (!p) continue
      p.x += p.vx * DT; p.y += p.vy * DT
      const v = Math.hypot(p.vx, p.vy), k = Math.max(0, v - ROCE * DT) / (v || 1); p.vx *= k; p.vy *= k
      // rebota en la pared del fondo y en los lados
      if (Math.abs(p.x) > 0.72) { p.x = Math.sign(p.x) * 0.72; p.vx *= -0.55 }
      if (p.y > 1.12) { p.y = 1.12; p.vy *= -0.3 }
      if (canal) continue
      const dx = p.x - ball.x, dy = p.y - ball.y, d = Math.hypot(dx, dy), min = R_BOLA + R_BOLO
      if (d < min && ball.y < 1.2) choca(ball, p, dx / (d || 1), dy / (d || 1), M_BOLA, M_BOLO)
    }
    for (let i = 0; i < 10; i++) for (let j = 0; j < i; j++) {
      const a = pins[i], b = pins[j]
      if (!a || !b) continue
      // un bolo tumbado barre más que uno de pie
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = R_BOLO * 2 + (a.down ? LARGO : 0) + (b.down ? LARGO : 0)
      if (d < min && (a.down || b.down)) choca(a, b, dx / (d || 1), dy / (d || 1), M_BOLO, M_BOLO)
    }
    for (const p of pins) if (p && !p.down && Math.hypot(p.vx, p.vy) > CAIDA) { p.down = true; const v = Math.hypot(p.vx, p.vy); p.dx = p.vx / v; p.dy = p.vy / v }
  }
  const queda = pins.reduce((m, p, i) => (p && !p.down ? m | (1 << i) : m), 0)
  return { queda, caen: enPie(mask) - enPie(queda), fotos }
}
type Cuerpo = { x: number; y: number; vx: number; vy: number }
function choca(a: Cuerpo, b: Cuerpo, nx: number, ny: number, ma: number, mb: number) {
  const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
  if (rel <= 0) return
  const j = (BOTE * rel) / (1 / ma + 1 / mb)
  a.vx -= (j / ma) * nx; a.vy -= (j / ma) * ny; b.vx += (j / mb) * nx; b.vy += (j / mb) * ny
}
/** Lo que diría cualquiera al verlo. */
export function gritoBolos(n: number, antes: number): string {
  if (n === 10 && antes === 10) return "¡PLENO!"
  if (n === antes) return "¡SEMIPLENO!"
  if (n === 0) return "¡Al canal!"
  return n === 1 ? "Uno. Algo es algo" : `${n} ${n === 9 ? "¡por uno!" : "al suelo"}`
}
