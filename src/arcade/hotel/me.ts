/** The player, dressed with what they chose. Seen from above and from behind most of the time, so prints go on both sides. */
import { cropped, sculptBody, SKIN, tufts, type Parts } from '../edificio/cast.ts'
import type { Sculpt } from '../edificio/sculpt.ts'
import { HAIRS, LEGS, SHOES, SKINS, TINTS, TOPS, type Look } from './looks.ts'

const HAIR = { gloss: 0.35 }, CLOTH = { gloss: 0.08 }
/** Prints of the real shirts, simplified: a setting sun, club letters and a cocktail. `k` 1 is the chest, −1 the back. */
function print(b: Sculpt, art: 'club' | 'disco' | 'tracks', ink: string, k: 1 | -1) {
  const z = k * 0.139, big = k < 0 ? 1.35 : 1, y = 0.21, bar = (color: string, w: number, h: number, x: number, up: number) => b.box(color, w * big, h * big, 0.014, x * big, y + up * big, z, { r: 0.002 })
  if (art === 'club') { for (const r of [0.075, 0.05]) b.ring(ink, r * big, 0.007, 0, y + 0.02, z, { rx: Math.PI / 2, sides: 18 }); b.tube(ink, 0.026 * big, 0.014, 0, y + 0.02, z - 0.007, { rx: Math.PI / 2 }); bar(ink, 0.13, 0.016, 0, -0.11) }
  else if (art === 'disco') { bar(ink, 0.17, 0.02, 0, 0.06); bar(ink, 0.12, 0.035, 0, 0.01); bar('#e2674a', 0.17, 0.02, 0, -0.03); bar(ink, 0.08, 0.014, 0, -0.07) }
  else { bar(ink, 0.075, 0.022, -0.065, 0.02); bar(ink, 0.075, 0.022, 0.065, 0.02); b.lathe('#3faa5a', [[0, 0], [0.004, 0.04], [0.036 * big, 0.085 * big]], 0.02, y - 0.01, z, { sides: 10 }).box('#3faa5a', 0.05, 0.008, 0.012, 0.02, y - 0.016, z, { r: 0 }) }
}
export function sculptMe(look: Look): Parts {
  const top = TOPS[look.top], skin = SKINS[look.skin].color, tint = TINTS[look.tint].color, hair = HAIRS[look.hair].id, cap = hair === 'gorra' || hair === 'gorro', dark = cap ? '#2a1a14' : tint, light = look.top === 0 && look.tint === 0 ? '#8fb32e' : tint
  return sculptBody({ skin, top: top.color, legs: LEGS[look.legs].color, shoe: SHOES[look.shoes].color, sleeve: top.kind === 'hoodie' ? 2 : 1, brow: hair === 'rapado' ? '#2a1a14' : dark, mouth: 'smile', size: 1.04 }, ({ body, head, armL, armR }) => {
    if (cap) head.box('#2a1a14', 0.36, 0.06, 0.04, 0, 0.31, 0.235, { ...HAIR, r: 0.02 })
    if (hair === 'gorra') head.ball(tint, 0.312, 0, 0.35, -0.02, { gloss: 0.12 }, 1, 0.84, 1).box(light, 0.3, 0.035, 0.17, 0, 0.32, -0.34, { gloss: 0.2, r: 0.016 }).ball(light, 0.035, 0, 0.615, -0.02)
    else if (hair === 'gorro') head.ball(tint, 0.305, 0, 0.35, -0.02, { gloss: 0.05 }, 1, 0.9, 1).tube(tint, 0.313, 0.1, 0, 0.28, -0.01, { gloss: 0.04, r: 0.03, sides: 24 }).ball('#f3f0e8', 0.07, 0, 0.66, -0.02)
    else if (hair === 'corto') tufts(head, tint, 0.1)
    else if (hair === 'rizos') for (let i = 0; i < 30; i++) { const a = i * 2.4, r = Math.sqrt(i / 30) * 0.3; head.ball(tint, 0.1, Math.cos(a) * r, 0.57 - r * r * 2.1, Math.sin(a) * r - 0.05, { gloss: 0.1, sides: 9 }) }
    else if (hair === 'melena') { head.ball(tint, 0.305, 0, 0.32, -0.04, HAIR, 1, 0.88, 1).box(tint, 0.56, 0.52, 0.22, 0, -0.12, -0.17, { ...HAIR, r: 0.1 }); for (const k of [-1, 1]) head.box(tint, 0.11, 0.4, 0.24, k * 0.255, -0.05, -0.02, { ...HAIR, r: 0.05 }); head.box(tint, 0.34, 0.09, 0.06, 0, 0.38, 0.19, { ...HAIR, r: 0.03, rx: -0.4 }) }
    else if (hair === 'trenzas') { cropped(head, tint); for (let i = 0; i < 11; i++) { const a = Math.PI + i / 10 * Math.PI; head.rod(tint, 0.034, [Math.cos(a) * 0.24, 0.42, Math.sin(a) * 0.22], [Math.cos(a) * 0.33, -0.06 - (i % 2) * 0.05, Math.sin(a) * 0.3], HAIR).ball(i % 3 ? tint : '#ffd24a', 0.04, Math.cos(a) * 0.33, -0.08 - (i % 2) * 0.05, Math.sin(a) * 0.3) } }
    else if (hair === 'cresta') { cropped(head, '#2a1a14', 0.31); for (let i = 0; i < 8; i++) head.lathe(tint, [[0.075, 0], [0.05, 0.13], [0.006, 0.22]], 0, 0.5 - Math.abs(i - 3) * 0.02, 0.17 - i * 0.065, { ...HAIR, rx: -0.1 - i * 0.12, sides: 8 }) }
    else head.ball(skin, 0.285, 0, 0.32, -0.02, SKIN, 1, 0.84, 0.98)
    if (top.kind === 'hoodie') { const deep = top.color === '#c9f24e' ? '#b2da3d' : top.color; body.ring(deep, 0.165, 0.06, 0, 0.35, -0.04, CLOTH).box(deep, 0.24, 0.12, 0.03, 0, 0.03, 0.135, { r: 0.03 }); for (const k of [-1, 1]) body.rod('#ffffff', 0.008, [k * 0.05, 0.36, 0.13], [k * 0.06, 0.25, 0.15]) }
    // The flower of the house, six petals, on everything that has no print of its own.
    const flower = (y: number, z: number, r: number) => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; body.ball('#ffffff', r * 0.66, Math.cos(a) * r, y + Math.sin(a) * r, z, CLOTH, 1, 1, 0.3) } body.ball('#ffffff', r * 0.5, 0, y, z, CLOTH, 1, 1, 0.4) }
    if (top.print) { print(body, top.print, top.ink!, 1); print(body, top.print, top.ink!, -1) }
    else if (top.kind === 'vest') { for (const y of [0.07, 0.24]) body.box('#f4f6ff', 0.372, 0.045, 0.28, 0, y, 0, { r: 0.01, gloss: 0.8 }); for (const a of [armL, armR]) a.tube('#f3f0e8', 0.092, 0.14, 0, -0.13, 0, CLOTH, 0.088) }
    else { flower(0.23, 0.14, 0.045); flower(0.2, -0.14, 0.07) }
  })
}
