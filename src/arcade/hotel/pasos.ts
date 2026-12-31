/** Los tres bailes: ocho tiempos cada uno, a compás con la música. */
import type { Dir, Pose } from "../idle/studio/avatar.ts"

export type Paso = { dir: Dir; pose: Pose; frame: number; hop: number }
const p = (dir: Dir, pose: Pose, frame = 0, hop = 0): Paso => ({ dir, pose, frame, hop })
export const COREO: readonly (readonly Paso[])[] = [
  // House: pies rápidos a un lado y al otro, abajo y arriba
  [p("se", "walk", 1, 2), p("se", "cadera", 0), p("se", "walk", 3, 2), p("se", "cadera", 1), p("sw", "walk", 1, 2), p("sw", "walk", 3), p("sw", "agacha", 0), p("sw", "agacha", 1, 3)],
  // Disco: el dedo al techo, media vuelta y remate con los dos brazos
  [p("se", "cadera", 0), p("se", "cadera", 1), p("se", "cadera", 0), p("se", "cadera", 1), p("sw", "cadera", 0), p("nw", "stand", 0, 2), p("ne", "stand", 0, 2), p("se", "up", 1, 6)],
  // Techno: martillo con las rodillas abiertas y zancada en el sitio
  [p("sw", "agacha", 0), p("sw", "agacha", 1, 2), p("sw", "agacha", 0), p("sw", "agacha", 1, 2), p("sw", "walk", 1, 4), p("sw", "patada", 1), p("se", "walk", 3, 4), p("se", "patada", 1)],
]
/** Qué se baila en cada tiempo. Quieto si se piden menos animaciones. */
export const pasoDe = (baile: number, tiempo: number, quieto = false): Paso => { const c = COREO[baile] ?? COREO[0]!; return c[quieto ? 1 : ((tiempo % 8) + 8) % 8]! }
