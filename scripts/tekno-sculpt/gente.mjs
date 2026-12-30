/**
 * The crowd: eight people and the DJ, cut from the same pieces as the fighters. They are never drawn as bodies in the
 * game: crowd.mjs takes their picture in a few dancing poses and the stages use those. Nobody real is portrayed.
 */
import { armsOf, bareLegsOf, bodyOf, box, capOf, cone, cut, dice, ears, egg, flat, hairLine, hands, headPart, join, legsOf, lerp, lock, locks, neckband, onHead, ruffled, shoes, step, strip, sub, topOf, torus, clamp } from './wardrobe.mjs'
import { bristle, chin, facesOf, jawline, moustache } from './facekit.mjs'

const INK = '#100c18', low = (front, side, back) => t => { const a = Math.abs(t); return a < 58 ? front : a < 105 ? side : back }
/** Straight hair round the head down to `end`, open at the face with a parting. */
const helmet = ({ end = 4, wide = 28, part = 6, fringe = 47 } = {}) => () => p => { const wave = 0.6 * Math.cos(Math.atan2(p[0], p[2] + 5) * 17 + p[1] * 0.05), y = Math.max(p[1], 36), top = egg([p[0], y, p[2]], [0, 36, -5], [wide, 27.5, 31]) + wave, x = Math.abs(p[0]), face = Math.max(15.5 + Math.max(0, 30 - p[1]) * 0.12 - x, 0) , open = p[2] > 4 && face > 0 ? Math.min(face, fringe - Math.abs(p[0] - part) * 0.22 - p[1] + 4) : -9; return cut(cut(top, end + 2.4 * Math.abs(Math.sin(p[0] * 0.4)) - p[1], 3), open, 2) }
/** Hair under a hat. */
const under = (f, y) => b => { const g = f(b); return p => cut(g(p), p[1] - y, 1) }
/** Hair that falls down the back in strands. */
const mane = (color, { end = 196, w = 21, curl = 1 } = {}) => ({ name: 'mane', f: p => { const t = clamp((292 - p[1]) / 100), strand = Math.cos(p[0] * 0.7 + p[1] * 0.04), z = -20 - t * 8, width = w + curl * Math.sin(p[1] * 0.13) * 1.8, d = (Math.hypot(p[0] / width, (p[2] - z) / (lerp(13, 7, t) + strand)) - 1) * 9; return cut(cut(d, end + 10 * Math.abs(Math.sin(p[0] * 0.36)) - p[1], 5), p[1] - 296, 8) }, box: [[-30, end - 8, -46], [30, 300, 2]], h: 2.3, rig: 'mane', mat: 'hair', color, paint: [] })
const TAIL = [[0, 284, -20], [0, 252, -27], [0, 220, -30]]
const curls = (seed, r, from) => { const n = dice(seed), all = []; for (let i = 0; i < 110; i++) { const y = 1 - (i + 0.5) / 110 * 1.25, a = i * 2.39996, s = Math.sqrt(Math.max(0, 1 - y * y)), c = [Math.sin(a) * s * (22 + r), 38 + y * (21 + r), -4 + Math.cos(a) * s * (25 + r)]; if (c[2] > 6 && c[1] < 50 || c[1] < from) continue; all.push([c, 5 + n() * 2.4]) } return p => { let d = 1e9; for (const [c, k] of all) if (Math.abs(p[0] - c[0]) + Math.abs(p[1] - c[1]) + Math.abs(p[2] - c[2]) < 24) d = join(d, Math.hypot(...sub(p, c)) - k, 1.2); return d } }
const shades = (color, glass, round = 1) => [
  p => { const m = flat(p), x = m[0] - 10.4, y = p[1] - 31, z = 28.6 - (m[0] - 3) ** 2 * 0.021; return cut(round ? Math.hypot(x, y) - 7.4 : box([x, y, 0], [0, 0, 0], [8, 4.6, 9], 2), Math.abs(p[2] - z) - 1.4, 0.9) },
  p => { const m = flat(p); return Math.min(cone(m, [0, 33.6, 29], [5, 34, 28.6], 0.9, 0.9), cone(m, [17.6, 33, 24.6], [23, 32, -3], 1, 0.9)) }, color, glass]

function person({ sex = 'm', skin, shade, hair, style, top: T, bottom: B, shoe = '#f1eff5', sole = '#d8d5e2', look = {}, wear = [], size = {} }) {
  const she = sex === 'f', long = style.long ?? 0
  const body = bodyOf({ wide: she ? 0.8 : 0.98, waist: she ? 0.72 : 0.96, deep: she ? 0.92 : 1, arm: she ? 0.74 : 1, leg: she ? 0.92 : 1, hips: she ? 1.1 : 1, big: she ? 1.02 : 1.07, hand: she ? 1.02 : 1.24, neck: she ? 9.4 : 12.6, ...(long && { tail: TAIL }), face: she ? { jaw: 0.86, chin: 0.78, cheek: 1.03, nose: 0.82 } : { jaw: 0.97, chin: 0.94 }, ...size })
  const short = T.sleeve !== 'long', top = topOf(body, { sleeve: short ? 'short' : 'long', to: short ? T.to ?? 0.5 : 0.92, loose: T.loose ?? 0.8, gather: T.gather ?? 0, hem: T.hem ?? 147, collar: 14 }), pants = legsOf(body, B.short ? { short: true, to: B.to ?? 0.6 } : { end: B.end ?? 'straight' })
  const arms = armsOf(body, { from: 0.25, line: 0.35 }), bare = bareLegsOf(body), parts = [
    { name: 'top', f: she ? p => top.f(p, q => 3.4 * Math.exp(-(((Math.abs(q[0]) - 11) / 8) ** 2 + ((q[1] - 206) / 8) ** 2)) * step(4, 10, q[2])) : top.f, box: top.box, h: 3.3, rig: 'top', arm: top.arm, mat: 'cloth', color: T.color, paint: [...(T.print?.(top) ?? []), ...top.ink(T.ink ?? INK)] },
    neckband(body, T.band ?? T.color, 14, 1.9), headPart(body, skin, style.shaved ? [[p => { const q = p.map(v => v / body.big); return Math.min(hairLine(style.shaved)(q), ears(q)) }, style.fade ?? hair, 'hair']] : []),
    { name: 'pants', f: pants.f, box: pants.box, h: 3.5, rig: 'legs', mat: 'cloth', color: B.color, paint: [...pants.seams(INK), ...pants.ink(INK)] },
    ...hands(body, skin), ...shoes(body, { upper: shoe, sole, laces: sole }),
  ]
  if (short) parts.push({ name: 'arms', f: arms.f, box: arms.box, h: 2.6, rig: 'arms', mat: 'skin', color: skin, paint: arms.ink(shade) })
  if (B.short) parts.push({ name: 'legs', f: bare.f, box: bare.box, h: 2.9, rig: 'legs', mat: 'skin', color: skin, paint: bare.ink(shade) })
  const room = [[-44, -4, -50], [44, 90, 44]]
  if (style.f) parts.push(onHead(body, 'hair', style.f(body), hair, room, { h: 2.2 }))
  if (long) parts.push(mane(hair, typeof long === 'object' ? long : {}))
  for (const [name, f, color, mat = 'cloth', paint = []] of wear) parts.push(onHead(body, name, f, color, room, { h: 1.9, mat, paint }))
  return { parts, body, cells: facesOf({ line: shade, ...(she ? { lash: 1.35, lip: '#b8405a', nose: 0.8, brow: { thick: 0.62, color: hair, up: 0.8 }, frown: false, gaunt: false } : { brow: { color: hair, up: 0.4 }, frown: false }), calm: 'smile', win: 'beam', ...look }) }
}
const glasses = ([lens, frame, color, glass]) => [['frame', p => Math.min(lens(p) - 0.9, frame(p)), color, 'leather', [[p => -lens([p[0], p[1], flat(p)[2]]) + 0.2, glass, 'metal']]]]
const swept = (line, o) => b => { const cap = capOf(b, hairLine(line)), r = ruffled(o.seed, b, o); return p => join(cap(p), r(p), 1.1) }
const flower = color => top => [[p => { if (p[2] < 8 || top.onTrunk(p) < 0) return -9; const x = p[0], y = p[1] - 208, a = Math.atan2(y, x) - Math.PI / 2; return 11 * (0.55 + 0.45 * Math.abs(Math.cos(a * 2.5))) - Math.hypot(x, y) }, color], [p => p[2] < 8 ? -9 : 2.8 - Math.hypot(p[0], p[1] - 208), '#ffd23f']]
const stripes = (color, gap = 12) => top => [208, 208 - gap, 208 - gap * 2, 208 - gap * 3, 208 - gap * 4].map(y => strip(p => p[1] - y, 1.9, color, p => top.onTrunk(p) > -2))

export const people = {
  ana: person({ sex: 'f', skin: '#efbf9a', shade: '#a8643f', hair: '#3a231d', style: { long: { end: 186, w: 27 }, f: helmet({ end: -2, part: -5 }) }, top: { color: '#ffc93c', ink: '#b5761a', to: 0.3, hem: 164 }, bottom: { color: '#2d2a3c', end: 'jogger' } }),
  rober: person({ skin: '#e8b48c', shade: '#9b5a38', hair: '#3b2a26', style: { shaved: { front: 46, side: 33, ear: 25, back: 20 }, fade: '#9a7462' }, top: { color: '#2b2838', print: flower('#ff6fae') }, bottom: { color: '#4a5a86' }, look: { grow: bristle(jawline, { count: 700, long: 1.1, wide: 0.6, opacity: 1, color: '#3b2a26' }) + bristle(moustache, { count: 160, long: 0.9, wide: 0.6, opacity: 1, color: '#3b2a26' }) } }),
  lucia: person({ sex: 'f', skin: '#a9714a', shade: '#6b3d24', hair: '#231a20', style: { f: b => { const c = curls(9, 11, 16), cap = capOf(b, hairLine({ front: 50, side: 26, ear: 20, back: 6 }), 6); return p => join(cap(p), c(p), 3) } }, top: { color: '#c79bff', ink: '#7d50c4', to: 0.3, hem: 160 }, bottom: { color: '#f0ece2', short: true, to: 0.42 }, wear: glasses(shades('#ffd23f', '#5a2a6a')) }),
  nico: person({ skin: '#f2c8a6', shade: '#ab6845', hair: '#a8693a', style: { f: under(swept({ front: 47, side: 28, ear: 22, back: 8 }, { seed: 11, low: low(44, 14, 2), thick: 5, lift: 2, stand: 2 }), 46) }, top: { color: '#3fae74', ink: '#1c6a45', sleeve: 'long', gather: 5 }, bottom: { color: '#c8b48c' }, wear: [['bucket', p => { const r = Math.hypot(p[0], (p[2] + 3) * 0.9), brim = cut(Math.abs(p[1] - 47 + (r - 24) * 0.55) - 1.6, r - 38, 1.6); return join(cut(cone(p, [0, 44, -3], [0, 61, -3], 28.6, 24), 45 - p[1], 1), cut(brim, 22 - r, 1), 1.6) }, '#f2ede0', 'cloth', [strip(p => p[1] - 49, 1.6, '#ff5a5f', p => Math.hypot(p[0], p[2] + 3) < 29)]]] }),
  sara: person({ sex: 'f', skin: '#f6d0b4', shade: '#b8735a', hair: '#ff5fa2', style: { f: helmet({ end: 3, wide: 30, part: 0, fringe: 43 }) }, top: { color: '#f4f1f8', ink: '#9d97ad', to: 0.42, hem: 150, print: stripes('#3d3a56') }, bottom: { color: '#33304a' } }),
  omar: person({ skin: '#7d4d33', shade: '#4a2a1c', hair: '#17131a', style: { f: b => { const c = curls(4, 3, 40), cap = capOf(b, hairLine({ front: 49, side: 38, ear: 25, back: 28 }), 3); return p => join(cap(p), c(p), 1.6) } }, top: { color: '#ff7f3a', ink: '#a8431a', loose: 1.4, to: 0.62 }, bottom: { color: '#3a3f4e', short: true, to: 0.74 }, look: { lip: '#8a4a3c', grow: bristle(chin, { count: 90, long: 0.8, wide: 0.5, opacity: 0.9, color: '#17131a' }) } }),
  pau: person({ skin: '#eab993', shade: '#a05f3d', hair: '#5a3823', style: { f: under(swept({ front: 48, side: 26, ear: 20, back: 4 }, { seed: 8, low: low(46, 6, -14), thick: 5.4, lift: 2, stand: 2 }), 44) }, top: { color: '#e9f1f6', ink: '#8fa4b4', print: stripes('#2f7fd0', 11), sleeve: 'long', gather: 5 }, bottom: { color: '#6a4a3a' }, look: { grow: bristle(moustache, { count: 200, long: 1, wide: 0.6, opacity: 1, color: '#5a3823' }) }, wear: [['beanie', p => { const f = p => egg(p, [0, 42, -3], [27, 26, 30.4]); return join(cut(f(p), 44 - p[1], 1), cut(f(p) - 1.8, Math.abs(p[1] - 46 - p[2] * 0.06) - 5, 1.4), 0.6) }, '#e8434f', 'cloth', [strip(p => Math.sin(Math.atan2(p[0], p[2] + 3) * 15), 0.16, '#9d1f33', p => p[1] < 51)]]] }),
  eva: person({ sex: 'f', skin: '#f4cba8', shade: '#b06d48', hair: '#f0c65a', style: { f: b => { const cap = capOf(b, hairLine({ front: 48, side: 28, ear: 23, back: 16 }), 3.2); return p => join(cap(p) + 0.45 * Math.cos(Math.atan2(p[0], p[1] - 34) * 16), egg(p, [0, 69, -10], [12.5, 11.5, 12.5]) + 0.7 * Math.cos(p[0] * 1.1 + p[1] * 0.7), 3) } }, top: { color: '#ff4f5e', ink: '#a01f3a', sleeve: 'long' }, bottom: { color: '#5b8fd0', short: true, to: 0.4 } }),
  dj: person({ skin: '#eeb98f', shade: '#a5623d', hair: '#241c2a', style: { f: swept({ front: 50, side: 30, ear: 24, back: 12 }, { seed: 21, low: low(40, 10, -8), thick: 5.8, lift: 3, stand: 9 }) }, top: { color: '#ff4f8f', ink: '#a81f58', loose: 1.6, to: 0.66, print: flower('#fff4f8') }, bottom: { color: '#2a2638' }, look: { grow: bristle(jawline, { count: 220, long: 0.4, opacity: 0.6 }) }, wear: [...glasses(shades('#17131f', '#2a2140', 0)),
    ['band', p => cut(torus([p[0], p[1], p[2] + 4], [0, 38, 0], [0, 0, 1], 29.5, 2.6), 34 - p[1], 1), '#ffd23f', 'leather'], ['cups', p => { const m = flat(p); return cut(Math.hypot(p[1] - 30, p[2] + 3) - 11, Math.abs(m[0] - 27) - 4.6, 2.4) }, '#ffd23f', 'leather', [[p => { const m = flat(p); return m[0] > 30.4 ? 6.6 - Math.hypot(p[1] - 30, p[2] + 3) : -9 }, '#17131f']]]] }),
}
