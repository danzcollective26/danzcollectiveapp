/** The standing pose the bodies are sculpted in, shared with src/arcade/clash/sculpt3d.ts through the baked file. */
import { add, cross, norm, sub, lerp } from './sdf.mjs'
export const BONES = ['hips', 'waist', 'chest', 'neck', 'head', ...['L', 'R'].flatMap(s => ['clav', 'arm', 'elbow', 'fore', 'fist', 'open', 'glute', 'thigh', 'knee', 'shin', 'foot'].map(b => b + s))]
const THIGH = 72, SHIN = 70, ARM = 47, FORE = 45
const side = (x) => {
  const flip = d => [d[0] * x, d[1], d[2]]
  const shoulder = [38 * x, 232, 0], elbow = add(shoulder, flip(norm([0.55, -0.8, 0.08])), ARM), wrist = add(elbow, flip(norm([0.2, -0.5, 0.84])), FORE)
  const hip = [15 * x, 144, 0], knee = add(hip, flip(norm([0.17, -1, 0.2])), THIGH), ankle = add(knee, flip(norm([0.07, -1, -0.24])), SHIN)
  return { shoulder, elbow, wrist, hip, knee, ankle }
}
export const J = { L: side(1), R: side(-1), hips: [0, 150, 0], chest: [0, 158, 0], neck: [0, 246, 0] }
/** Axes of a limb that goes from a to b and then to c: y back up the limb, z the side it bends to (or away from, for a knee). */
export const hinge = (a, b, c, bend = 1) => { const x = norm(cross(sub(c, b), sub(b, a)).map(v => v * bend)); return x }
export const frame = (from, to, x) => { const y = norm(sub(from, to)), z = norm(cross(x, y)); return [cross(y, z), y, z] }
export const armAxes = s => { const h = hinge(J[s].shoulder, J[s].elbow, J[s].wrist); return { upper: frame(J[s].shoulder, J[s].elbow, h), fore: frame(J[s].elbow, J[s].wrist, h) } }
export const mid = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))
