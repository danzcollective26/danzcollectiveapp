import { moveOf, type Fighter } from './engine.ts'

export const motionFrames = ['guard', 'crouch', 'jab', 'cross', 'upper', 'sweep'] as const
export type MotionFrame = typeof motionFrames[number]
export const MOTION_TILE = { width: 416, height: 328, anchorX: 182, baseline: 315, standing: 248 } as const

/** Timed against the simulation clock, including hitstop. Angles are in degrees. */
export function fighterMotion(f: Fighter) {
  let frame: MotionFrame = 'guard', angle = 0, advance = 0, lift = 0
  const move = moveOf(f)
  if (f.state === 'crouch' || (f.state === 'blockstun' && f.crouchBlock)) frame = 'crouch'
  if (f.state === 'blockstun') { angle = -7; advance = -4 }
  if (f.state === 'jump') { frame = 'crouch'; angle = f.vy > 0 ? -7 : 6 }
  if (f.state !== 'attack' || !move) return { frame, angle, advance, lift }
  const elapsed = f.frame - move.startup
  const recovery = Math.max(0, elapsed - move.active) / Math.max(1, move.recovery)
  const low = f.move === 'low' || (f.move === 'special2' && move.level === 'low')
  const aerial = f.move === 'air' || (f.move === 'special' && move.level === 'high' && !move.projectile)
  const rising = f.move === 'antiair'
  const heavy = f.move === 'heavy' || f.move === 'special2'
  const grab = move.level === 'throw'
  const hits = move.hits ?? 1

  if (elapsed < 0) {
    const preload = Math.sin(Math.PI * .5 * f.frame / Math.max(1, move.startup))
    if (low || aerial || rising) frame = 'crouch'
    angle = (heavy ? -9 : rising ? 7 : -4) * preload
    advance = (heavy ? -10 : -4) * preload
  } else if (recovery < .55) {
    if (low || aerial) frame = 'sweep'
    else if (rising) frame = 'upper'
    else if (hits > 1) {
      const beat = Math.min(hits - 1, Math.floor(Math.max(0, elapsed - 1) * hits / move.active))
      frame = beat % 2 ? 'cross' : 'jab'
    } else frame = heavy || grab ? 'cross' : 'jab'
    const follow = Math.min(1, Math.max(0, elapsed - 1) / Math.max(1, move.active))
    advance = (heavy || grab ? 11 : 4) * (1 - recovery)
    angle = aerial ? -20 + 7 * follow : rising ? -4 : heavy || grab ? 4 * (1 - follow) : 0
    lift = aerial ? 20 : 0
  } else {
    if (low || aerial || (rising && f.y < 12)) frame = 'crouch'
    angle = (heavy ? 4 : -2) * (1 - recovery)
  }
  return { frame, angle, advance, lift }
}
