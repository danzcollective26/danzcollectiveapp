/** The standing pose the bodies are sculpted in, shared with src/arcade/clash/sculpt3d.ts through the baked file. */
import { add, cross, norm, sub, lerp } from './sdf.mjs'
export const BONES = ['hips', 'waist', 'chest', 'neck', 'head', ...['L', 'R'].flatMap(s => ['clav', 'arm', 'elbow', 'fore', 'fist', 'open', 'glute', 'thigh', 'knee', 'shin', 'foot', 'grip'].map(b => b + s)), 'tail0', 'tail1', 'tail2', 'item']
const THIGH = 72, SHIN = 70, ARM = 47, FORE = 45
const side = (x, wide, hips) => {
  const flip = d => [d[0] * x, d[1], d[2]]
  const shoulder = [wide * x, 232, 0], elbow = add(shoulder, flip(norm([0.55, -0.8, 0.08])), ARM), wrist = add(elbow, flip(norm([0.2, -0.5, 0.84])), FORE)
  const hip = [hips * x, 144, 0], knee = add(hip, flip(norm([0.17, -1, 0.2])), THIGH), ankle = add(knee, flip(norm([0.07, -1, -0.24])), SHIN)
  return { shoulder, elbow, wrist, hip, knee, ankle }
}
/** Joints of a body with these half widths of shoulders and hips. `tail` is where cloth or long hair bends; what the rear hand holds is sculpted apart, at `item`. */
export const jointsOf = (wide = 38, hips = 15, tail) => ({ L: side(1, wide, hips), R: side(-1, wide, hips), hips: [0, 150, 0], chest: [0, 158, 0], neck: [0, 246, 0], item: [260, 120, 0], ...(tail && { tail }) })
/** Axes of a limb that goes from a to b and then to c: y back up the limb, z the side it bends to (or away from, for a knee). */
export const hinge = (a, b, c, bend = 1) => norm(cross(sub(c, b), sub(b, a)).map(v => v * bend))
export const frame = (from, to, x) => { const y = norm(sub(from, to)), z = norm(cross(x, y)); return [cross(y, z), y, z] }
export const armAxes = j => { const h = hinge(j.shoulder, j.elbow, j.wrist); return { upper: frame(j.shoulder, j.elbow, h), fore: frame(j.elbow, j.wrist, h) } }
export const mid = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))
