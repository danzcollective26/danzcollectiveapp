/**
 * TEKNO K.O. — animation. Each fighter has six drawn poses on one sheet; this file decides which
 * one the engine state asks for and how the drawing bends around hip, neck and feet between them,
 * so breathing, steps, wind-ups, recoils and falls are continuous instead of six stills.
 * Pure functions of the engine state: nothing here feeds back into the fight.
 */
import { BEAT_FRAMES, moveOf, risen, type Fighter } from './engine.ts'
import { moveLength } from './fighters.ts'

export const POSES = ['guard', 'crouch', 'jab', 'cross', 'upper', 'sweep'] as const
export type Pose = typeof POSES[number]
/** Sheet cell in pixels: feet on `baseline`, body centre on `anchorX`, `standing` px tall in guard. */
export const TILE = { width: 416, height: 328, anchorX: 182, baseline: 315, standing: 248, columns: 3 } as const
export const motionArt = (id: Fighter['def']) => `/arcade/tekno-ko/motion/${id}.webp`

/** Joints of every pose, in sheet pixels from the feet; `limb` is where the striking arm or leg starts. */
const JOINTS: Record<Pose, { hip: number; neck: number; limb: number; low: number; high: number }> = {
  guard: { hip: 112, neck: 196, limb: 999, low: 0, high: 0 },
  crouch: { hip: 52, neck: 126, limb: 999, low: 0, high: 0 },
  jab: { hip: 112, neck: 196, limb: 48, low: 165, high: 235 },
  cross: { hip: 98, neck: 178, limb: 48, low: 120, high: 200 },
  upper: { hip: 104, neck: 186, limb: 999, low: 0, high: 0 },
  sweep: { hip: 48, neck: 118, limb: 62, low: 0, high: 75 },
}

export interface Motion {
  pose: Pose
  /** Degrees. lean bends the trunk from the hip, head adds the neck, rot turns the whole body. Positive is forward. */
  lean: number; head: number; rot: number
  /** 1 = feet as drawn, 0 = feet together. */
  stance: number
  /** Feet off the floor, in sheet pixels. */
  front: number; back: number
  /** Extra length of the striking limb, 0 = as drawn. */
  reach: number
  /** Vertical stretch; the width compensates. */
  stretch: number
  /** Offset of the whole drawing, sheet pixels, forward and up. */
  dx: number; dy: number
}
const REST: Motion = { pose: 'guard', lean: 0, head: 0, rot: 0, stance: 1, front: 0, back: 0, reach: 0, stretch: 1, dx: 0, dy: 0 }
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const smooth = (t: number) => { const k = clamp(t); return k * k * (3 - 2 * k) }
const out = (t: number) => 1 - (1 - clamp(t)) ** 3
const RAD = Math.PI / 180

/** What the strike looks like: which drawings follow each other while it is active. */
export function strikePoses(f: Fighter): Pose[] {
  const move = moveOf(f)
  if (!move) return ['guard']
  if (f.move === 'super') return ['jab', 'cross', 'upper', 'sweep', 'cross']
  if (f.move === 'low' || f.move === 'air' || move.level === 'low' || move.level === 'high') return ['sweep']
  if (f.move === 'antiair' || f.encore) return ['upper']
  if (f.move === 'jab' && (move.hits ?? 1) === 1) return [f.streak % 2 ? 'cross' : 'jab']
  if ((move.hits ?? 1) > 1) return ['jab', 'cross']
  if (f.move === 'special' && move.projectile) return ['jab']
  return ['cross']
}

/** `beat` is the engine frame, so everybody bounces to the same 120 BPM. */
export function fighterMotion(f: Fighter, beat: number, reduced = false): Motion {
  const m: Motion = { ...REST }
  const phase = (beat % BEAT_FRAMES) / BEAT_FRAMES
  const bounce = reduced ? 0 : (1 - Math.cos(phase * Math.PI * 2)) / 2
  switch (f.state) {
    case 'idle':
      m.stretch = 1 - bounce * 0.022; m.lean = 1 + bounce * 2.4; m.head = -bounce * 2; m.stance = 1 + bounce * 0.03
      break
    case 'walk': {
      // Boxer's shuffle: feet close and open again, never crossing. The foot that travels is the one
      // in the air; the other holds the floor, and slower fighters take longer steps in time.
      const beat = Math.max(14, Math.min(24, 91 / Math.max(1, Math.abs(f.vx)))), t = reduced ? 0 : (f.frame % beat) / beat, ahead = f.vx * f.facing >= 0
      const close = Math.sin(t * Math.PI)
      m.stance = 1.06 - close * 0.5
      const lift = Math.abs(Math.sin(t * 2 * Math.PI)) * 13
      if (t < 0.5 === ahead) m.back = lift; else m.front = lift
      m.dy = close * 5; m.lean = ahead ? 6 : -5; m.head = ahead ? -3 : 3
      break
    }
    case 'dash': m.lean = 20 * (1 - f.frame / 22); m.head = -8; m.stance = 1.28; m.stretch = 0.93; m.front = 10 * Math.sin(clamp(f.frame / 14) * Math.PI); break
    case 'backdash': m.lean = -15 * (1 - f.frame / 24); m.head = 9; m.stance = 0.78; m.dy = 22 * Math.sin(clamp(f.frame / 15) * Math.PI); m.back = 12; break
    case 'crouch':
      if (f.frame < 3) { m.stretch = 0.84; m.lean = 7; m.stance = 1.08 }
      else { m.pose = 'crouch'; m.stretch = 1 - bounce * 0.02 - (f.frame < 6 ? 0.05 : 0); m.lean = bounce * 2 }
      break
    case 'jump':
      if (f.frame < 4) { m.stretch = 1.1; m.stance = 0.5; m.lean = 5 }
      else if (f.vy > 9) { m.stretch = 1.05; m.stance = 0.42; m.lean = 7; m.front = 26; m.head = -5 }
      else if (f.vy > -9) { m.pose = 'crouch'; m.stance = 0.86; m.dy = 34; m.rot = f.vx * f.facing * 1.6 }
      else { m.stance = 0.6; m.front = 18; m.lean = 8; m.stretch = 1.04 }
      break
    case 'land': m.pose = 'crouch'; m.stretch = 0.9; m.stance = 1.08; m.lean = 6; break
    case 'blockstun': {
      const push = clamp(f.stun / 12)
      if (f.crouchBlock) m.pose = 'crouch'
      m.lean = -5 - 9 * push; m.head = 5 + 6 * push; m.stretch = 0.97; m.stance = f.crouchBlock ? 1 : 1.08; m.dx = -5 * push
      break
    }
    case 'hitstun': {
      if (f.y > 0) {
        // Thrown through the air: arched back, turning with the arc.
        m.rot = -clamp(26 + (9 - f.vy) * 3.6, 12, 82); m.lean = -16; m.head = -20; m.stance = 0.55; m.front = 24; m.dy = 26
        break
      }
      const total = Math.max(1, f.stun + f.frame), snap = out(f.frame / 3) * smooth(f.stun / total * 1.6)
      const shake = reduced || f.frame > 1 ? 0 : 4
      // Alternate between head snapped back and doubled over, so a combo does not repeat one picture.
      if (f.combo % 2) { m.lean = -23 * snap; m.head = -24 * snap; m.rot = -5 * snap; m.back = 6 * snap }
      else { m.lean = 27 * snap; m.head = 20 * snap; m.stretch = 1 - 0.09 * snap; m.rot = -4 * snap }
      m.stance = 1 + 0.12 * snap; m.dx = -9 * snap - shake
      break
    }
    case 'dizzy': {
      const a = reduced ? 0 : f.frame / 8
      m.lean = Math.sin(a) * 13; m.head = Math.sin(a - 1) * 18; m.stance = 0.72; m.stretch = 0.96; m.dx = Math.sin(a) * -5
      break
    }
    case 'knockdown': case 'ko': {
      if (f.state === 'knockdown' && f.wake === 'roll' && f.frame > 30) {
        // Backwards over the shoulder, tucked in so nothing goes through the floor.
        const t = clamp((f.frame - 30) / 16)
        m.pose = 'crouch'; m.rot = reduced ? 0 : -88 - 272 * smooth(t); m.stretch = 0.92 - 0.38 * Math.sin(t * Math.PI); m.dy = 100 * Math.sin(t * Math.PI); m.lean = 14; break
      }
      const rise = f.state === 'knockdown' ? (risen(f) - 33) / 9 : 0
      if (rise > 0) { m.pose = 'crouch'; m.rot = -46 * (1 - out(rise)); m.lean = 10; m.stretch = 0.92 + 0.08 * out(rise); break }
      if (f.state === 'ko' && f.y > 0) { m.rot = -clamp(22 + (9 - f.vy) * 4, 10, 86); m.lean = -18; m.head = -22; m.stance = 0.5; m.front = 26; m.dy = 26; break }
      const hop = reduced || f.frame > 12 ? 0 : Math.sin(f.frame / 12 * Math.PI) * 16
      m.rot = -88; m.lean = -4; m.head = -7; m.stance = 0.42; m.front = 14; m.dy = hop
      break
    }
    case 'win':
      m.pose = f.frame < 8 ? 'crouch' : 'upper'; m.stretch = f.frame < 8 ? 0.94 : 1.02 - bounce * 0.05; m.stance = 0.8; m.lean = -4 - bounce * 3; m.head = -4; m.dy = bounce * 6
      break
    case 'attack': strike(f, m, reduced); break
  }
  return m
}

function strike(f: Fighter, m: Motion, reduced: boolean) {
  const move = moveOf(f)
  if (!move) return
  const poses = strikePoses(f), total = move.startup + move.active, length = moveLength(move) + f.extra
  const flying = f.move === 'air' || move.level === 'high'
  const weight = f.move === 'jab' ? 0.55 : clamp(move.damage / 95, 0.75, 1.35)
  const lowly = poses[0] === 'sweep' || poses[0] === 'upper'
  // The strike drawing appears a couple of frames before contact so the hit reads as an impact.
  const lead = Math.min(2, move.startup - 1)
  if (f.frame <= move.startup - lead) {
    const k = out(f.frame / Math.max(1, move.startup - lead))
    if (lowly) m.pose = 'crouch'
    m.lean = -15 * k * weight; m.head = 7 * k; m.stance = 1 + 0.1 * k; m.stretch = 1 - 0.06 * k * weight; m.dx = -11 * k * weight
    if (flying) { m.dy = 30; m.lean = 8 * k }
    return
  }
  const hits = Math.max(poses.length > 1 ? 2 : 1, move.hits ?? 1)
  const into = f.frame - move.startup
  const done = (f.frame - total) / Math.max(1, length - total)
  // What was left stretched out stays stretched out: the guard comes back in the last steps, not halfway.
  const back = clamp(1 - 4 / Math.max(1, length - total), 0.5, 0.9)
  if (done < back) {
    const span = move.active / hits
    const index = into < 1 ? 0 : Math.min(hits - 1, Math.floor((into - 1) / span))
    const local = into < 1 ? 0 : done > 0 ? 1 : clamp((into - 1 - index * span) / Math.max(1, span))
    m.pose = poses[index % poses.length]
    const snap = into < 1 ? 0.5 : 1 - local
    m.reach = into < 1 ? -0.18 : 0.16 * snap * weight - 0.12 * clamp(done * 2)
    m.lean = 7 * weight * snap - 3 * clamp(done * 2); m.dx = 9 * weight * (1 - clamp(done * 2))
    m.stance = 1 + 0.06 * snap
    if (m.pose === 'upper') { m.stretch = 1 + 0.12 * snap; m.lean = -5; m.head = -6; m.stance = f.y > 0 ? 0.6 : 0.95; if (f.y > 0) m.front = 20 }
    if (flying) { m.rot = -24 + 10 * local; m.dy = 44; m.lean = 0 }
    if (f.move === 'low' || (m.pose === 'sweep' && !flying)) { m.lean = -6 * snap; m.dx = -14 }
    if (reduced) { m.reach = 0; m.stretch = 1 }
    return
  }
  const settle = clamp((done - back) / (1 - back))
  if (flying && f.y > 0) { m.stance = 0.6; m.front = 18; m.lean = 8; return }
  if (lowly) { m.pose = settle < 0.6 ? 'crouch' : 'guard'; m.stretch = settle < 0.6 ? 1 : 0.92 }
  m.lean = 9 * weight * (1 - settle); m.stance = 1 + 0.12 * (1 - settle)
}

/** Bends one point of the drawing (u forward, v up, sheet pixels from the feet) into its place. */
export function bend(u: number, v: number, m: Motion): [number, number] {
  const j = JOINTS[m.pose]
  let x = u, y = v
  if (v < j.hip) {
    const down = 1 - Math.max(0, v) / j.hip
    if (m.pose !== 'sweep') x *= 1 + (m.stance - 1) * smooth(down * 1.4)
    const foot = smooth((down - 0.15) * 1.4)
    if (m.front) y += m.front * foot * smooth((u + 8) / 30)
    if (m.back) y += m.back * foot * smooth((8 - u) / 30)
  }
  if (m.reach && u > j.limb && v > j.low && v < j.high) x += (u - j.limb) * m.reach
  // Trunk and neck turn progressively, so cloth bends instead of folding at a line.
  const turn = (angle: number, pivot: number, softness: number) => {
    if (!angle || v <= pivot - softness) return
    const a = angle * RAD * smooth((v - pivot + softness) / (softness * 2.4)), dy = y - pivot, c = Math.cos(a), s = Math.sin(a)
    const nx = x * c + dy * s
    y = pivot - x * s + dy * c; x = nx
  }
  turn(m.head, j.neck, 16)
  turn(m.lean, j.hip, 26)
  y *= m.stretch; x /= Math.sqrt(m.stretch)
  if (m.rot) {
    // Lying down, the turn happens around the hips and the back ends on the floor.
    const a = m.rot * RAD, c = Math.cos(a), s = Math.sin(a), pivot = j.hip * (1 - Math.abs(s) * 0.62), dy = y - j.hip
    const nx = x * c + dy * s
    y = pivot - x * s + dy * c; x = nx
  }
  return [x + m.dx, y + m.dy]
}
