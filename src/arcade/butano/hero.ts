/**
 * BUTANO · the lead, drawn in code (no photo ships with the app). Loose curls with short sides, thin
 * moustache, septum ring, two hoops, grey zip hoodie, dark marbled trousers, a red strap swinging from
 * the pocket and an orange festival band. Units: 100 tall, feet at the origin, facing right.
 */
export type P = [number, number]
export type Ctx = CanvasRenderingContext2D
export type Pose = 'idle' | 'run' | 'jump' | 'fall' | 'climb' | 'hurt' | 'stun' | 'win' | 'horns' | 'sleepy'
export type HeroState = { pose: Pose; t: number; stride: number; facing: -1 | 1; lag: number; lift: number; blink?: boolean }

export const INK = '#1b1224'
const SKIN = '#f0ba94', SKIN_DARK = '#d28e69', HOOD = '#cfd4e6', HOOD_DARK = '#a3a9c6', HOOD_LIGHT = '#eef1fb'
const HAIR = '#2a1a18', HAIR_LIGHT = '#6b4536', TROUSER = '#262b3d', TROUSER_LIGHT = '#4a5373', SHOE = '#f4f5fa', BAND = '#ff7a1a', STRAP = '#e0343f'
const O = 3.3

type Limb = { pts: P[]; w: number; c: string }
export function trace(ctx: Ctx, pts: P[]) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1])
  if (pts.length === 3) {
    // Round the joint a little: elbows and knees read softer than a hard polyline.
    const [a, b, c] = pts
    ctx.quadraticCurveTo(b[0] * 1.24 - (a[0] + c[0]) * 0.12, b[1] * 1.24 - (a[1] + c[1]) * 0.12, c[0], c[1])
  } else for (const q of pts.slice(1)) ctx.lineTo(q[0], q[1])
}
/** Ink first, colour on top: overlapping limbs share a single outline. */
export function limbs(ctx: Ctx, parts: Limb[]) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.strokeStyle = INK; for (const p of parts) { ctx.lineWidth = p.w + O * 2; trace(ctx, p.pts); ctx.stroke() }
  for (const p of parts) { ctx.strokeStyle = p.c; ctx.lineWidth = p.w; trace(ctx, p.pts); ctx.stroke() }
}
export function dot(ctx: Ctx, x: number, y: number, r: number, c: string) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill() }
export function line(ctx: Ctx, pts: P[], w: number, c: string) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; trace(ctx, pts); ctx.stroke() }

export const joint = (a: P, b: P, bend: number): P => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [(a[0] + b[0]) / 2 - (dy / l) * bend, (a[1] + b[1]) / 2 + (dx / l) * bend] }

function hand(ctx: Ctx, at: P, horns: boolean, angle: number, band: boolean) {
  ctx.save(); ctx.translate(at[0], at[1]); ctx.rotate(angle)
  if (horns) limbs(ctx, [{ pts: [[0, 0], [0, -2]], w: 8, c: SKIN }, { pts: [[-3.4, -3], [-5, -12.5]], w: 2.7, c: SKIN }, { pts: [[3.2, -3], [5.2, -10.5]], w: 2.5, c: SKIN }, { pts: [[-4, 1], [-8.4, -2.4]], w: 2.6, c: SKIN }])
  else limbs(ctx, [{ pts: [[0, 0], [0, -1.6]], w: 7.4, c: SKIN }])
  if (horns) { dot(ctx, -0.6, -3.4, 1.9, '#fbd8ba'); dot(ctx, 2.2, -2.6, 1.7, '#fbd8ba') }
  if (band) { ctx.fillStyle = BAND; ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.rect(-4.6, 3, 9.2, 3); ctx.fill(); ctx.stroke() }
  ctx.restore()
}

function arm(ctx: Ctx, s: P, h: P, bend: number, horns: boolean, band: boolean) {
  const e = joint(s, h, bend), a = Math.atan2(h[1] - e[1], h[0] - e[0]) + Math.PI / 2
  const cuff: P = [h[0] + (e[0] - h[0]) * 0.46, h[1] + (e[1] - h[1]) * 0.46]
  hand(ctx, h, horns, a, band)
  limbs(ctx, [{ pts: [s, e, cuff], w: 10, c: HOOD }])
  line(ctx, [[cuff[0] + Math.cos(a) * 3.6, cuff[1] + Math.sin(a) * 3.6], [cuff[0] - Math.cos(a) * 3.6, cuff[1] - Math.sin(a) * 3.6]], 3.6, HOOD_LIGHT)
}

function leg(ctx: Ctx, h: P, f: P, bend: number, toe: number) {
  const k = joint(h, f, bend)
  limbs(ctx, [{ pts: [h, k, [f[0], f[1] - 4]], w: 11, c: TROUSER }])
  line(ctx, [[h[0] - 2, h[1] + 5], [k[0] - 1.5, k[1]]], 1.5, TROUSER_LIGHT); line(ctx, [[k[0] + 2, k[1] + 1], [f[0] + 1.6, f[1] - 8]], 1.3, TROUSER_LIGHT)
  ctx.save(); ctx.translate(f[0], f[1]); ctx.rotate(toe)
  limbs(ctx, [{ pts: [[-2, -2.8], [6, -2.4]], w: 5.4, c: SHOE }]); line(ctx, [[-3.4, -0.6], [7.4, -0.4]], 1.6, BAND)
  ctx.restore()
}

const CURLS: [number, number, number][] = [[-12.5, -13.5, 4.8], [-13.5, -19, 5.2], [-8, -23.5, 5.6], [-0.5, -25.6, 6], [7.5, -24.4, 5.6], [13.6, -20, 5], [14.4, -15, 3.8], [-6, -16.6, 5.2], [1, -18.4, 5.6], [8, -17.4, 5]]
function hair(ctx: Ctx, bounce: number, back: boolean) {
  const at = CURLS.map(([x, y, r], i): [number, number, number] => [x, y + Math.sin(i * 1.7 + bounce) * 0.9 - (y < -15 ? bounce * 0.12 : 0), r])
  for (const [x, y, r] of at) dot(ctx, x, y, r + O * 0.85, INK)
  for (const [x, y, r] of at) dot(ctx, x, y, r, HAIR)
  // A loose curl over the forehead and one that never stays down.
  line(ctx, [[-2, -29 - bounce * 0.2], [3, -34.5 - bounce * 0.3], [6.5, -30.5]], 4.6, INK); line(ctx, [[-2, -29 - bounce * 0.2], [3, -34.5 - bounce * 0.3], [6.5, -30.5]], 2.2, HAIR)
  if (back) { ctx.fillStyle = HAIR; ctx.beginPath(); ctx.ellipse(0, -13, 13.4, 9, 0, 0, Math.PI * 2); ctx.fill() }
  ctx.lineWidth = 1.4; ctx.strokeStyle = HAIR_LIGHT; ctx.lineCap = 'round'
  at.forEach(([x, y, r], i) => { const turn = ((i * 5) % 7 - 3) * 0.22; ctx.beginPath(); ctx.arc(x, y + 0.6, r * 0.62, Math.PI * (1.0 + turn), Math.PI * (1.75 + turn)); ctx.stroke() })
}

function hoop(ctx: Ctx, x: number, y: number) { ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.stroke() }

function face(ctx: Ctx, pose: Pose, blink: boolean, bounce: number) {
  const laugh = pose === 'jump' || pose === 'win' || pose === 'horns', ow = pose === 'hurt' || pose === 'stun', yawn = pose === 'sleepy'
  // Skull and jaw, three quarters to the right.
  ctx.beginPath(); ctx.moveTo(-14, -12); ctx.bezierCurveTo(-15, 2, -11, 12, -2, 17); ctx.bezierCurveTo(6, 20.5, 14, 15, 16, 5); ctx.bezierCurveTo(17.5, -4, 17, -12, 14, -17); ctx.lineTo(-12, -17); ctx.closePath()
  ctx.fillStyle = SKIN; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = O; ctx.stroke()
  ctx.save(); ctx.clip()
  // Faded side, stubble, blush.
  ctx.globalAlpha = 0.8; ctx.fillStyle = HAIR; ctx.beginPath(); ctx.moveTo(-18, -20); ctx.lineTo(-4, -20); ctx.quadraticCurveTo(-7, -10, -8, -3); ctx.lineTo(-10.5, 6); ctx.lineTo(-18, 4); ctx.fill()
  ctx.globalAlpha = 0.2; ctx.fillStyle = '#4c3038'; ctx.beginPath(); ctx.moveTo(-12, 4); ctx.quadraticCurveTo(-3, 13, 6, 12.5); ctx.quadraticCurveTo(13, 12, 17, 4); ctx.lineTo(17, 22); ctx.lineTo(-14, 22); ctx.fill()
  ctx.globalAlpha = 0.4; dot(ctx, -1, 4, 3.6, '#ef7f6a'); ctx.globalAlpha = 1
  ctx.restore()
  // Ear and hoop.
  ctx.fillStyle = SKIN; ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(-8.6, 0.5, 3.8, 5, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  line(ctx, [[-9.4, -1.4], [-7.8, 2]], 1.3, SKIN_DARK); hoop(ctx, -8.6, 7.8)
  // Eyes: a permanent laughing squint; wide crosses when it hurts.
  for (const [ex, w] of [[2.6, 3.7], [11.6, 3.1]] as const) {
    if (ow) { line(ctx, [[ex - 2.3, -5.6], [ex + 2.3, -1.6]], 2, INK); line(ctx, [[ex + 2.3, -5.6], [ex - 2.3, -1.6]], 2, INK) }
    else if (laugh || blink || yawn) { ctx.strokeStyle = INK; ctx.lineWidth = 2.3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(ex, yawn ? -5 : -1.4, w, yawn ? 0.15 * Math.PI : 1.15 * Math.PI, yawn ? 0.85 * Math.PI : 1.85 * Math.PI); ctx.stroke() }
    else { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, -3, w, 2.7, 0, 0, Math.PI * 2); ctx.fill(); dot(ctx, ex + 1.1, -3, 2, '#2b1712'); dot(ctx, ex + 1.7, -3.8, 0.7, '#fff'); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(ex, -1.8, w + 0.4, 1.14 * Math.PI, 1.86 * Math.PI); ctx.stroke() }
  }
  const brow = ow ? 1.8 : laugh ? -1.4 : 0
  line(ctx, [[-1.6, -8.6 + brow], [2.6, -10.8 + brow * 0.4], [6.6, -9.2 - brow * 0.4]], 2.7, HAIR); line(ctx, [[9.4, -9.4 - brow * 0.3], [12.4, -10.6 + brow * 0.3], [15.4, -8.6 + brow]], 2.5, HAIR)
  // Mouth under a thin moustache.
  if (ow) { ctx.fillStyle = '#5d1626'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(7.6, 11, 3.6, 2.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
  else {
    const open = yawn ? 5.4 : laugh ? 7.2 : 4.4, half = yawn ? 3.8 : 6.4
    ctx.beginPath(); ctx.moveTo(7.4 - half, 7.4); ctx.quadraticCurveTo(7.4, 6.6, 7.4 + half, 6.8); ctx.bezierCurveTo(7.4 + half, 7 + open, 7.4 - half * 0.5, 9 + open, 7.4 - half, 7.4); ctx.closePath()
    ctx.fillStyle = '#5d1626'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 6, 16, yawn ? 1 : 3.4); if (laugh || yawn) dot(ctx, 8, 14.5, 3.4, '#e5647a'); ctx.restore()
    ctx.strokeStyle = INK; ctx.lineWidth = 1.7; ctx.stroke()
  }
  line(ctx, [[1.4, 6.9], [4.6, 4.9], [7.6, 5]], 1.6, HAIR); line(ctx, [[8.6, 5], [11.4, 4.8], [14.2, 6.4]], 1.5, HAIR)
  // Nose and ring.
  line(ctx, [[7.4, -4.6], [10.4, 1.6], [6.4, 2.6]], 1.9, SKIN_DARK)
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(8.6, 3, 1.7, 0, Math.PI); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.1; ctx.stroke()
  dot(ctx, -2.2, 6.2, 0.75, '#6d3d2c'); dot(ctx, 13.2, 1, 0.6, '#6d3d2c')
  hair(ctx, bounce, false)
}

export function drawHero(ctx: Ctx, x: number, y: number, k: number, s: HeroState) {
  const { pose, t } = s
  ctx.save(); ctx.translate(x, y); ctx.scale(k * (pose === 'climb' ? 1 : s.facing), k)
  const ph = s.stride * Math.PI * 5.2
  if (pose === 'climb') { climb(ctx, ph * 0.9); ctx.restore(); return }
  const run = pose === 'run', air = pose === 'jump' || pose === 'fall', dance = pose === 'win' || pose === 'horns'
  const breath = Math.sin(t * 3) * 0.7
  const bob = run ? -Math.abs(Math.sin(ph)) * 4 : dance ? -Math.abs(Math.sin(t * 9)) * 5 : pose === 'idle' ? breath * 0.4 : pose === 'stun' ? 5 : 0
  const lean = run ? 0.13 : pose === 'jump' ? 0.06 : pose === 'hurt' ? -0.35 : pose === 'fall' ? -0.05 : 0
  const hip: P = [0, -29 + bob]
  ctx.rotate(lean)
  let near: P, far: P, bend = -5, toeN = 0, toeF = 0
  if (run) {
    near = [Math.cos(ph) * 15, -Math.max(0, Math.sin(ph)) * 12]; far = [-Math.cos(ph) * 15, -Math.max(0, -Math.sin(ph)) * 12]
    toeN = Math.sin(ph) > 0 ? 0.5 : -0.12; toeF = Math.sin(ph) < 0 ? 0.5 : -0.12; bend = -7
  } else if (pose === 'jump') { near = [11, -13]; far = [-9, -4]; toeN = -0.2; toeF = 0.7; bend = -8 }
  else if (pose === 'fall') { near = [8, -3]; far = [-9, -8]; toeN = 0.2; toeF = 0.4; bend = -6 }
  else if (pose === 'hurt') { near = [13, -9]; far = [4, -3]; toeN = -0.6; toeF = -0.3 }
  else if (pose === 'stun') { near = [13, 0]; far = [-11, 0]; bend = -9 }
  else { near = [6.5, 0]; far = [-7, 0]; bend = -2 }
  if (dance) { near = [8 + Math.sin(t * 9) * 2, 0]; far = [-8, 0]; bend = -4 }

  // Strap: hangs from the back pocket and trails what he does.
  const swing = Math.sin(t * 7 + ph) * (run ? 3 : 1.4), trail = Math.max(-16, Math.min(16, -s.lag * 15)), rise = Math.max(-9, Math.min(12, s.lift * 11))
  const strap: P[] = [[-7, hip[1] + 1], [-10 + trail * 0.5, hip[1] + 9 - rise * 0.6], [-11 + trail + swing, hip[1] + 20 - rise * 1.5]]
  limbs(ctx, [{ pts: strap, w: 3.4, c: STRAP }]); line(ctx, [strap[1], strap[2]], 0.9, INK)

  const shoulderF: P = [6, -52 + bob], shoulderN: P = [-5, -51 + bob]
  let handF: P, handN: P, bendF = 6, bendN = 6, horns = false
  if (run) { handF = [6 - Math.cos(ph) * -13, -37 + bob - Math.abs(Math.cos(ph)) * 4]; handN = [-3 + Math.cos(ph + Math.PI) * 14, -36 + bob - Math.abs(Math.cos(ph)) * 4]; bendF = 8; bendN = 8 }
  else if (pose === 'jump') { handF = [19, -70]; handN = [-18, -66]; bendF = 6; bendN = -6; horns = true }
  else if (pose === 'fall') { const w = Math.sin(t * 22) * 3; handF = [20, -56 + w]; handN = [-20, -54 - w]; bendF = 4; bendN = -4 }
  else if (pose === 'hurt') { handF = [18, -62]; handN = [10, -66]; bendF = 5; bendN = 5 }
  else if (pose === 'stun') { handF = [10, -72 + bob]; handN = [-9, -72 + bob]; bendF = 10; bendN = -10 }
  else if (dance) { const w = Math.sin(t * 9) * 2; handF = [22, -76 + bob + w]; handN = [-22, -76 + bob - w]; bendF = 9; bendN = -9; horns = true }
  else if (pose === 'sleepy') { handF = [11, -62]; handN = [-10, -31]; bendF = 9; bendN = 3 }
  else { handF = [10, -31 + breath]; handN = [-10, -31 + breath]; bendF = 3; bendN = 3 }

  leg(ctx, [2, hip[1]], far, bend, toeF)
  arm(ctx, shoulderF, handF, bendF, horns, false)
  leg(ctx, [-2, hip[1]], near, bend, toeN)
  // Hood down at the back, then the hoodie.
  ctx.lineWidth = O; ctx.strokeStyle = INK; ctx.fillStyle = HOOD_DARK
  ctx.beginPath(); ctx.ellipse(-8, -57 + bob, 9, 6.4, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  const torso = new Path2D(`M-10 ${-58 + bob} Q-15 ${-44 + bob} -12 ${-26 + bob} Q0 ${-22 + bob} 12 ${-26 + bob} Q15 ${-44 + bob} 10 ${-58 + bob} Z`)
  ctx.fillStyle = HOOD; ctx.fill(torso); ctx.save(); ctx.clip(torso)
  ctx.fillStyle = HOOD_DARK; ctx.globalAlpha = 0.65; ctx.beginPath(); ctx.moveTo(-16, -60 + bob); ctx.lineTo(-7, -60 + bob); ctx.quadraticCurveTo(-11, -42 + bob, -6, -22 + bob); ctx.lineTo(-16, -22 + bob); ctx.fill(); ctx.globalAlpha = 1
  line(ctx, [[-12, -28.4 + bob], [0, -25 + bob], [12, -28.4 + bob]], 1.4, HOOD_DARK)
  line(ctx, [[2.4, -37 + bob], [-1.4, -28 + bob]], 1.5, HOOD_DARK)
  ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = O; ctx.stroke(torso)
  // White tee, collar and zip.
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(1, -58 + bob); ctx.lineTo(11, -58 + bob); ctx.lineTo(6.4, -50 + bob); ctx.fill()
  line(ctx, [[1, -58 + bob], [6.4, -50 + bob]], 2.6, HOOD_LIGHT); line(ctx, [[11, -58 + bob], [6.4, -50 + bob]], 2.4, HOOD_LIGHT); line(ctx, [[6.4, -49 + bob], [6.6, -26.5 + bob]], 1.5, INK)

  ctx.save(); ctx.translate(2 + (run ? 2 : 0), -73 + bob * 1.15 + (pose === 'stun' ? 3 : 0)); ctx.rotate(-lean * 0.6 + (dance ? Math.sin(t * 9) * 0.1 : pose === 'jump' ? -0.12 : pose === 'sleepy' ? -0.14 : Math.sin(t * 2) * 0.02)); face(ctx, pose, s.blink === true, run ? Math.sin(ph * 2) * 5 : air ? -s.lift * 6 : breath); ctx.restore()
  arm(ctx, shoulderN, handN, bendN, horns, true)
  ctx.restore()
}

/** Seen from behind on a ladder. */
function climb(ctx: Ctx, ph: number) {
  const a = Math.sin(ph), up = a * 8
  const strap: P[] = [[8, -30], [11, -21], [10 + a * 3, -9]]
  leg(ctx, [-4, -30], [-6, -3 - Math.max(0, up)], 4, 0); leg(ctx, [4, -30], [6, -3 - Math.max(0, -up)], -4, 0)
  arm(ctx, [-9, -52], [-20, -76 + up], -7, false, true); arm(ctx, [9, -52], [20, -76 - up], 7, false, false)
  ctx.lineWidth = O; ctx.strokeStyle = INK; ctx.fillStyle = HOOD
  ctx.beginPath(); ctx.moveTo(-10, -58); ctx.quadraticCurveTo(-15, -44, -12, -26); ctx.quadraticCurveTo(0, -22, 12, -26); ctx.quadraticCurveTo(15, -44, 10, -58); ctx.closePath(); ctx.fill(); ctx.stroke()
  line(ctx, [[-12, -28.4], [0, -25], [12, -28.4]], 1.4, HOOD_DARK)
  limbs(ctx, [{ pts: strap, w: 3.4, c: STRAP }])
  ctx.save(); ctx.translate(a * 0.8, -72)
  ctx.fillStyle = SKIN; ctx.strokeStyle = INK; ctx.lineWidth = 2.2
  for (const f of [-1, 1]) { ctx.beginPath(); ctx.ellipse(f * 14, 1, 3.2, 4.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); hoop(ctx, f * 14, 8); ctx.fillStyle = SKIN; ctx.strokeStyle = INK; ctx.lineWidth = 2.2 }
  ctx.lineWidth = O; ctx.beginPath(); ctx.moveTo(-13, -10); ctx.quadraticCurveTo(-13, 12, -6, 15); ctx.lineTo(6, 15); ctx.quadraticCurveTo(13, 12, 13, -10); ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.save(); ctx.clip(); ctx.globalAlpha = 0.82; ctx.fillStyle = HAIR; ctx.fillRect(-16, -14, 32, 20); ctx.globalAlpha = 0.35; ctx.fillRect(-16, 6, 32, 4); ctx.restore()
  hair(ctx, a * 3, true)
  ctx.restore()
  ctx.fillStyle = HOOD_LIGHT; ctx.strokeStyle = INK; ctx.lineWidth = O
  ctx.beginPath(); ctx.moveTo(-10, -60); ctx.quadraticCurveTo(-13, -46, 0, -43); ctx.quadraticCurveTo(13, -46, 10, -60); ctx.quadraticCurveTo(0, -54, -10, -60); ctx.closePath(); ctx.fill(); ctx.stroke()
}
