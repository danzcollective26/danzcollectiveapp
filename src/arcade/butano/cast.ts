import { INK, dot, joint, limbs, line, type Ctx, type P } from './hero'
import type { ItemKind } from './levels'

/** BUTANO · everyone and everything that moves apart from the lead. Drawn here, no external art. */
const GAS = '#ff7f1f', GAS_DARK = '#c9520c', GAS_LIGHT = '#ffb36b'
const box = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, o = 1.6) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); if (o) { ctx.strokeStyle = INK; ctx.lineWidth = o; ctx.stroke() } }

/** Upright butane bottle, 22 tall, base at the origin. */
export function bottle(ctx: Ctx, x: number, y: number, k = 1, rot = 0, hot = false) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k); ctx.translate(0, 11)
  if (hot) { ctx.shadowColor = '#ffe27a'; ctx.shadowBlur = 12 }
  box(ctx, -7.5, -17, 15, 17, 4.5, GAS, 1.8); ctx.shadowBlur = 0
  ctx.fillStyle = GAS_DARK; ctx.fillRect(3, -14.6, 3.4, 12.4); ctx.fillStyle = GAS_LIGHT; ctx.fillRect(-5.4, -14.4, 2.2, 11)
  ctx.fillStyle = '#fff1dc'; ctx.fillRect(-6.6, -9.6, 13.2, 3)
  box(ctx, -4.6, -21.4, 9.2, 5.4, 1.6, GAS_DARK, 1.5); box(ctx, -1.6, -22.6, 3.2, 4.4, 0.8, '#e8ecf4', 1)
  ctx.restore()
}
/** Rolling: seen from its base, with the valve in the middle and a white mark so the spin reads. */
export function rolling(ctx: Ctx, x: number, y: number, r: number, spin: number, hot: boolean, t: number) {
  ctx.save(); ctx.translate(x, y)
  if (hot) { ctx.shadowColor = '#fff2a8'; ctx.shadowBlur = 14 }
  dot(ctx, 0, 0, r + 1, INK); ctx.shadowBlur = 0; dot(ctx, 0, 0, r - 0.8, hot && Math.floor(t * 14) % 2 ? '#ffe27a' : GAS)
  ctx.rotate(spin)
  ctx.strokeStyle = GAS_DARK; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.stroke()
  ctx.strokeStyle = '#fff1dc'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, r * 0.62, -0.5, 0.75); ctx.stroke()
  dot(ctx, 0, 0, 2.9, INK); dot(ctx, 0, 0, 1.7, '#e8ecf4')
  ctx.restore()
  ctx.strokeStyle = '#ffd3a1'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, r - 2.6, Math.PI * 1.15, Math.PI * 1.55); ctx.stroke()
  if (hot) for (let i = 0; i < 3; i++) { const u = (t * 2.4 + i / 3) % 1; ctx.globalAlpha = 0.75 * (1 - u); dot(ctx, x + Math.sin(i * 9 + t * 5) * 4, y - r - u * 13, 1.6 + u * 3, '#fff'); ctx.globalAlpha = 1 }
}

/** The gas man, 62 tall. Always in a hurry, never looks down. */
export function gasMan(ctx: Ctx, x: number, y: number, s: { windup: boolean; throwing: boolean; dir: -1 | 1; t: number; pulse: number }) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s.dir, 1)
  const up = s.windup, b = up ? -2 : s.pulse * -1.4, lean = s.throwing ? 0.2 : up ? -0.12 : 0
  limbs(ctx, [{ pts: [[-5, -20], [-7, -10], [-7, -3]], w: 9, c: '#e0621a' }, { pts: [[5, -20], [7, -10], [7, -3]], w: 9, c: '#e0621a' }])
  limbs(ctx, [{ pts: [[-8, -2], [-4, -2]], w: 5, c: '#3a3140' }, { pts: [[6, -2], [11, -2]], w: 5, c: '#3a3140' }])
  ctx.rotate(lean); ctx.translate(0, b)
  const L: P = [-11, -39], R: P = [11, -39]
  const hl: P = up ? [-8, -66] : s.throwing ? [16, -30] : [-14, -24], hr: P = up ? [9, -66] : s.throwing ? [22, -34] : [15, -24]
  limbs(ctx, [{ pts: [L, joint(L, hl, up ? -5 : 4), hl], w: 7.5, c: '#d95a14' }])
  ctx.beginPath(); ctx.moveTo(-13, -43); ctx.quadraticCurveTo(-18, -27, -12, -16); ctx.lineTo(12, -16); ctx.quadraticCurveTo(18, -27, 13, -43); ctx.closePath(); ctx.fillStyle = GAS; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke()
  line(ctx, [[-14, -26], [14, -26]], 3, '#e9edf6'); line(ctx, [[0, -42], [0, -17]], 1.2, GAS_DARK)
  box(ctx, 3, -38, 7, 5, 1, '#fff1dc', 1)
  // Head: cap, thick moustache, big nose.
  ctx.save(); ctx.translate(1, -51); ctx.rotate(-lean * 0.7)
  dot(ctx, 0, 0, 11, INK); dot(ctx, 0, 0, 9.4, '#dfa07a'); dot(ctx, -8.6, 1, 2.8, '#dfa07a')
  ctx.beginPath(); ctx.arc(0, -2.2, 10.4, Math.PI, 0); ctx.closePath(); ctx.fillStyle = GAS; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); box(ctx, 1, -4.4, 14, 3.4, 1.6, GAS_DARK, 1.6)
  dot(ctx, 3, 0.6, 1.5, INK); dot(ctx, 8, 0.6, 1.4, INK); dot(ctx, 7, 3.6, 2.5, '#c97e58')
  line(ctx, [[-1, 7.4], [5, 5], [11, 7.4]], 3.8, '#2d1f1e'); if (up || s.throwing) { dot(ctx, 5, 9.6, 2.3, '#5d1626') }
  ctx.restore()
  limbs(ctx, [{ pts: [R, joint(R, hr, up ? 5 : -4), hr], w: 7.5, c: '#e0621a' }])
  dot(ctx, hl[0], hl[1], 4.4, INK); dot(ctx, hl[0], hl[1], 3, '#dfa07a'); dot(ctx, hr[0], hr[1], 4.4, INK); dot(ctx, hr[0], hr[1], 3, '#dfa07a')
  if (up) bottle(ctx, 0, -78, 0.95, Math.sin(s.t * 26) * 0.05)
  ctx.restore()
}

/** The neighbour: curlers, pink robe and a slipper with your name on it. Drawn from the waist up. */
export function neighbour(ctx: Ctx, x: number, y: number, s: { windup: boolean; throwing: boolean; t: number; look: number }) {
  ctx.save(); ctx.translate(x, y)
  const up = s.windup, shake = up ? Math.sin(s.t * 30) * 0.7 : 0
  ctx.translate(shake, 0)
  const R: P = [11, -15], h: P = up ? [19, -40] : s.throwing ? [15, 4] : [17, -4]
  ctx.beginPath(); ctx.moveTo(-15, 2); ctx.quadraticCurveTo(-17, -18, -8, -20); ctx.lineTo(8, -20); ctx.quadraticCurveTo(17, -18, 15, 2); ctx.closePath(); ctx.fillStyle = '#ff8fb8'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke()
  line(ctx, [[-5, -20], [0, -8], [5, -20]], 2.4, '#ffe3ee')
  limbs(ctx, [{ pts: [[-11, -15], [-17, -6], [-9, 0]], w: 6.5, c: '#ff8fb8' }]); dot(ctx, -8, 0, 3.4, INK); dot(ctx, -8, 0, 2.2, '#eab38e')
  ctx.save(); ctx.translate(s.look * 2, -28)
  for (const [cx, cy] of [[-9, -5], [-5, -10], [1, -12], [7, -9], [10, -4]] as const) { box(ctx, cx - 3.4, cy - 2.6, 6.8, 5.2, 2.4, '#8bd8e8', 1.4); line(ctx, [[cx - 1, cy - 1.4], [cx - 1, cy + 1.4]], 0.8, '#4a9fb3') }
  dot(ctx, 0, 0, 10, INK); dot(ctx, 0, 0, 8.5, '#eab38e'); ctx.fillStyle = '#6d4a8f'; ctx.beginPath(); ctx.arc(0, -1.5, 8.6, Math.PI * 1.05, Math.PI * 1.95); ctx.fill()
  const e = s.look * 1.6
  line(ctx, [[-6 + e, -3.4], [-1.4 + e, up ? -1 : -2.4]], 1.7, INK); line(ctx, [[6 + e, -3.4], [1.4 + e, up ? -1 : -2.4]], 1.7, INK); dot(ctx, -3.4 + e, 0.2, 1.3, INK); dot(ctx, 3.4 + e, 0.2, 1.3, INK)
  if (up || s.throwing) { ctx.fillStyle = '#5d1626'; ctx.beginPath(); ctx.ellipse(e, 5, 3.2, 2.4, 0, 0, Math.PI * 2); ctx.fill() } else line(ctx, [[-2.6 + e, 5], [e, 4.2], [2.6 + e, 5]], 1.4, INK)
  dot(ctx, -8.6, 4, 1.4, '#ffd84a'); dot(ctx, 8.6, 4, 1.4, '#ffd84a')
  ctx.restore()
  limbs(ctx, [{ pts: [R, joint(R, h, up ? 5 : -4), h], w: 6.5, c: '#ff8fb8' }]); dot(ctx, h[0], h[1], 3.6, INK); dot(ctx, h[0], h[1], 2.4, '#eab38e')
  if (up) slipper(ctx, h[0] + 1, h[1] - 6, -1.2 + Math.sin(s.t * 24) * 0.15, 0.9)
  ctx.restore()
}
export function slipper(ctx: Ctx, x: number, y: number, rot: number, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k)
  ctx.beginPath(); ctx.ellipse(0, 0, 10, 4.6, 0, 0, Math.PI * 2); ctx.fillStyle = '#fff0f5'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke()
  ctx.beginPath(); ctx.moveTo(0, -5); ctx.quadraticCurveTo(12, -8, 10, 1); ctx.quadraticCurveTo(8, 6, 0, 4.6); ctx.closePath(); ctx.fillStyle = '#ff5d9a'; ctx.fill(); ctx.stroke(); dot(ctx, 4, -1.4, 2.6, '#fff'); dot(ctx, 4, -1.4, 1.1, '#ffd84a')
  ctx.restore()
}

export function pigeon(ctx: Ctx, x: number, y: number, dir: number, walk: number, flying: boolean, t: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1)
  const bob = Math.sin(walk * 16) * 1.6
  if (!flying) { line(ctx, [[-1, -5], [-1 + Math.sin(walk * 16) * 2.4, 0]], 1.6, '#ff8d7a'); line(ctx, [[2, -5], [2 - Math.sin(walk * 16) * 2.4, 0]], 1.6, '#ff8d7a') }
  ctx.strokeStyle = INK; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(-13, -7); ctx.quadraticCurveTo(-4, -16, 5, -12); ctx.quadraticCurveTo(10, -5, 1, -3); ctx.quadraticCurveTo(-6, -3, -13, -7); ctx.closePath(); ctx.fillStyle = '#93a0bd'; ctx.fill(); ctx.stroke()
  const w = flying ? Math.sin(t * 40) * 11 : 0
  ctx.beginPath(); ctx.moveTo(-9, -8); ctx.quadraticCurveTo(-4, -12 - w, 3, -9 - w * 0.5); ctx.quadraticCurveTo(-1, -5, -9, -8); ctx.closePath(); ctx.fillStyle = '#6d7a9b'; ctx.fill(); ctx.stroke()
  dot(ctx, 7 + bob * 0.8, -14, 5.2, INK); dot(ctx, 7 + bob * 0.8, -14, 3.9, '#7f8cab'); ctx.fillStyle = '#54b89a'; ctx.beginPath(); ctx.ellipse(5.4 + bob * 0.4, -10, 3.2, 2, 0.5, 0, Math.PI * 2); ctx.fill()
  dot(ctx, 8.6 + bob * 0.8, -14.8, 1.6, '#ffb13d'); dot(ctx, 8.9 + bob * 0.8, -14.8, 0.8, INK); line(ctx, [[11.4 + bob * 0.8, -13.4], [14 + bob * 0.8, -12.6]], 2, '#f2e2c4')
  ctx.restore()
}
export function cat(ctx: Ctx, x: number, y: number, dir: number, walk: number, t: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1)
  const s = Math.sin(walk * 13) * 3, F = '#2b2535'
  ctx.lineCap = 'round'; line(ctx, [[-10, -10], [-19, -16], [-17 + Math.sin(t * 4) * 2, -26]], 4.6, INK); line(ctx, [[-10, -10], [-19, -16], [-17 + Math.sin(t * 4) * 2, -26]], 2, '#5c5270')
  for (const [lx, d] of [[-8, s], [-5, -s], [6, -s], [9, s]] as const) line(ctx, [[lx, -7], [lx + d, -0.8]], 3.6, INK)
  ctx.beginPath(); ctx.ellipse(0, -10, 13, 6.4, 0, 0, Math.PI * 2); ctx.fillStyle = F; ctx.fill(); ctx.strokeStyle = '#0d0912'; ctx.lineWidth = 1.6; ctx.stroke(); line(ctx, [[-8, -14.6], [0, -16], [7, -14.8]], 1.5, '#6a6080')
  ctx.fillStyle = F; ctx.beginPath(); ctx.moveTo(8, -19); ctx.lineTo(9, -27); ctx.lineTo(13, -21.4); ctx.lineTo(17, -27); ctx.lineTo(18.6, -18); ctx.closePath(); ctx.fill(); dot(ctx, 13, -16.4, 6.8, F)
  dot(ctx, 11.6, -17.2, 1.9, '#c8ff5a'); dot(ctx, 16.2, -17.2, 1.7, '#c8ff5a'); dot(ctx, 12, -17.2, 0.8, INK); dot(ctx, 16.6, -17.2, 0.8, INK); dot(ctx, 14.6, -14, 0.9, '#ff9ab5')
  ctx.restore()
}
export function pot(ctx: Ctx, x: number, y: number, rot: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot)
  for (const [a, b, c] of [[-6, -13, '#4da167'], [5, -14, '#3d8a58'], [0, -17, '#5fbf7c'], [-3, -10, '#4da167']] as const) { ctx.beginPath(); ctx.ellipse(a, b, 5, 3, a * 0.12, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill(); ctx.beginPath(); ctx.ellipse(a, b, 3.8, 2, a * 0.12, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill() }
  dot(ctx, 1, -19, 2.8, '#ff4f6d'); dot(ctx, -5, -15, 2.2, '#ff7f9a')
  ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(6, -6); ctx.lineTo(4.4, 5); ctx.lineTo(-4.4, 5); ctx.closePath(); ctx.fillStyle = '#d96a46'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke(); box(ctx, -7.4, -8, 14.8, 4, 1.4, '#ee8560', 1.6)
  ctx.restore()
}
export function item(ctx: Ctx, kind: ItemKind, x: number, y: number, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k)
  if (kind === 'movil') { box(ctx, -5, -9, 10, 18, 2.4, '#1f2638', 1.8); ctx.fillStyle = '#7ff0ff'; ctx.fillRect(-3.2, -6.4, 6.4, 11.4); line(ctx, [[-1.6, -3.4], [1.8, 0.8]], 1.1, '#fff'); dot(ctx, 0, 7, 0.9, '#fff') }
  else if (kind === 'cartera') { box(ctx, -9, -6.4, 18, 13, 2.6, '#8a5232', 1.8); box(ctx, 2, -2.6, 8.4, 5.4, 1.6, '#b8764c', 1.4); dot(ctx, 5.4, 0.1, 1.1, '#ffe27a'); line(ctx, [[-7, -3.8], [0, -3.8]], 1, '#c88d63') }
  else if (kind === 'gafas') { line(ctx, [[-10, -2], [10, -2]], 4, INK); for (const f of [-1, 1]) { box(ctx, f * 5.4 - 4.8, -4.4, 9.6, 8.6, 3.6, '#ff4fa0', 2); line(ctx, [[f * 5.4 - 2, 1.4], [f * 5.4 + 1.4, -2]], 1.3, '#ffd0e4') } }
  else { ctx.strokeStyle = INK; ctx.lineWidth = 5.4; ctx.beginPath(); ctx.arc(0, -5.4, 4.4, 0, Math.PI * 2); ctx.stroke(); line(ctx, [[0, -1], [0, 9]], 5.4, INK); line(ctx, [[0, 8], [4.6, 8]], 5, INK); line(ctx, [[0, 4], [3.6, 4]], 5, INK); ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(0, -5.4, 4.4, 0, Math.PI * 2); ctx.stroke(); line(ctx, [[0, -1], [0, 9]], 2.6, '#ffd84a'); line(ctx, [[0, 8], [4.6, 8]], 2.2, '#ffd84a'); line(ctx, [[0, 4], [3.6, 4]], 2.2, '#ffd84a') }
  ctx.restore()
}
/** Street drinking fountain: dark post, steel bowl, a push button. */
export function fountain(ctx: Ctx, x: number, y: number, on: boolean, t: number, flip: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1)
  box(ctx, -5.5, -32, 11, 32, 1.4, '#3a3d4b', 1.8); ctx.fillStyle = '#565b6e'; ctx.fillRect(-4, -30, 2.2, 28)
  ctx.beginPath(); ctx.moveTo(-8, -38); ctx.lineTo(9, -34); ctx.lineTo(6, -30); ctx.lineTo(-6.4, -30); ctx.closePath(); ctx.fillStyle = '#c4ccd9'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.7; ctx.stroke()
  box(ctx, -2.8, -24, 6, 8, 1, '#aab3c4', 1); dot(ctx, 0.2, -20, 1.6, '#eef2fa')
  if (on) { ctx.strokeStyle = '#7fe3ff'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-5, -38); ctx.quadraticCurveTo(-1, -49 - Math.sin(t * 9) * 1.4, 5, -35); ctx.stroke(); ctx.strokeStyle = '#eafcff'; ctx.lineWidth = 0.9; ctx.stroke(); const u = (t * 1.7) % 1; dot(ctx, 5 + u * 5, -35 - Math.sin(u * 3) * 5, 1.2, '#bff2ff') }
  ctx.restore()
}
export { box }
