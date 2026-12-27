/** El balón del campo pequeño: rueda, rebota y entra. Cada pantalla lo mueve igual a partir de la última patada. */
import type { Rect } from "./plano.ts"

export type Ball = { x: number; y: number; vx: number; vy: number }
export const PITCH: Rect = { x: 30, y: 7, w: 14, d: 8 }
export const MOUTH = { from: PITCH.y + 2, to: PITCH.y + 6 }
const R = 0.28
export const centre = (): Ball => ({ x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.d / 2, vx: 0, vy: 0 })

/** Avanza el balón. Devuelve 0 o 1 si marca el equipo de ese lado. */
export function rollBall(b: Ball, dt: number): 0 | 1 | null {
  let left = Math.min(dt, 0.25)
  while (left > 0) {
    // pasos cortos: un chut fuerte no atraviesa la valla
    const step = Math.min(left, 0.02)
    left -= step
    b.x += b.vx * step; b.y += b.vy * step
    const drag = Math.exp(-1.15 * step)
    b.vx *= drag; b.vy *= drag
    const mouth = b.y > MOUTH.from + R && b.y < MOUTH.to - R
    if (b.x < PITCH.x + R) { if (mouth) { if (b.x < PITCH.x - R) return 1 } else { b.x = PITCH.x + R; b.vx = Math.abs(b.vx) * 0.75 } }
    if (b.x > PITCH.x + PITCH.w - R) { if (mouth) { if (b.x > PITCH.x + PITCH.w + R) return 0 } else { b.x = PITCH.x + PITCH.w - R; b.vx = -Math.abs(b.vx) * 0.75 } }
    if (b.y < PITCH.y + R) { b.y = PITCH.y + R; b.vy = Math.abs(b.vy) * 0.75 }
    if (b.y > PITCH.y + PITCH.d - R) { b.y = PITCH.y + PITCH.d - R; b.vy = -Math.abs(b.vy) * 0.75 }
  }
  if (Math.hypot(b.vx, b.vy) < 0.12) b.vx = b.vy = 0
  return null
}

/** Chut a puerta: a cada equipo le toca una portería (0 la de la derecha). */
export function shootAt(b: Ball, side: 0 | 1, wobble = 0): Ball {
  const dx = (side === 0 ? PITCH.x + PITCH.w + 0.6 : PITCH.x - 0.6) - b.x, dy = (MOUTH.from + MOUTH.to) / 2 + wobble - b.y, n = Math.hypot(dx, dy) || 1
  return { x: b.x, y: b.y, vx: (dx / n) * 11.5, vy: (dy / n) * 11.5 }
}

/** Patada de quien pasa: sale hacia donde apunta el pie. px,py es el centro de la persona. */
export function kickFrom(b: Ball, px: number, py: number, dx: number, dy: number): Ball {
  let ax = b.x - px, ay = b.y - py
  const a = Math.hypot(ax, ay) || 1, d = Math.hypot(dx, dy) || 1
  ax = ax / a + (dx / d) * 1.3; ay = ay / a + (dy / d) * 1.3
  const n = Math.hypot(ax, ay) || 1
  return { x: b.x, y: b.y, vx: (ax / n) * 8, vy: (ay / n) * 8 }
}
