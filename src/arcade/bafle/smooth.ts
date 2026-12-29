import type { Game } from './engine'

type Place = { x: number; y: number }
/** Further than this in one step is not a movement but a new place: no blending. */
const JUMP = 2
/**
 * The rules run sixty times a second and a phone may paint ninety or a hundred and twenty. This remembers where
 * everything was a step ago, lends the picture a place in between and then gives the game its own back.
 */
export function createSmooth() {
  const who: Place[] = [], from: number[] = [], real: number[] = []; let cam = 0, camReal = 0, on = false
  const all = (g: Game, f: (p: Place) => void) => { f(g.hero); f(g.van); if (g.boss) f(g.boss); for (const l of [g.foes, g.shots, g.sweeps as unknown as Place[], g.pickups]) for (const p of l) f(p) }
  return {
    /** Call before the last step of a frame. */
    remember(g: Game) { who.length = from.length = 0; all(g, p => { who.push(p); from.push(p.x, p.y) }); cam = g.cam; on = true },
    /** `k`: how much of the next step has gone by, 0–1. */
    lend(g: Game, k: number) {
      real.length = 0; camReal = g.cam; if (!on) return
      const blend = (a: number, b: number) => Math.abs(b - a) < JUMP ? a + (b - a) * k : b
      who.forEach((p, i) => { real.push(p.x, p.y); p.x = blend(from[i * 2], p.x); if (p.y !== undefined) p.y = blend(from[i * 2 + 1], p.y) }); g.cam = blend(cam, g.cam)
    },
    giveBack(g: Game) { if (!on || !real.length) return; who.forEach((p, i) => { p.x = real[i * 2]; if (p.y !== undefined) p.y = real[i * 2 + 1] }); g.cam = camReal },
    forget() { on = false; who.length = 0 },
  }
}
