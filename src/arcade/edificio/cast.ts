/** The team as vinyl toys: big head, short body. Every figure is six loose pieces that move at the joint. */
import type { CastId } from './floors.ts'
import { Sculpt, type Finish } from './sculpt.ts'

export type Piece = 'body' | 'head' | 'armL' | 'armR' | 'legL' | 'legR'
/** Joints from the floor, in room units: a figure is about 1.3 tall. */
export const JOINT: Record<Piece, readonly [number, number, number]> = { body: [0, 0.3, 0], head: [0, 0.71, 0], armL: [0.205, 0.65, 0], armR: [-0.205, 0.65, 0], legL: [0.09, 0.32, 0], legR: [-0.09, 0.32, 0] }
export type Look = { skin: string; top: string; legs: string; shoe: string; sleeve?: 0 | 1 | 2; shorts?: boolean; brow: string; eyes?: boolean; mouth?: 'line' | 'smile' | 'grin'; size?: number }

const LOOK: Record<CastId, Look> = {
  luitzmi: { skin: '#c98a5c', top: '#1d1b24', legs: '#23212b', shoe: '#f7f3f5', sleeve: 1, brow: '#15121a', eyes: false, mouth: 'smile' },
  chicharro: { skin: '#f0c4a0', top: '#e3243a', legs: '#4a4d5c', shoe: '#22212a', sleeve: 2, brow: '#3b2a22' },
  roncero: { skin: '#eabb93', top: '#22202a', legs: '#1f1d27', shoe: '#0f0e14', sleeve: 2, brow: '#17111a', size: 1.04 },
  juanfran: { skin: '#efc29c', top: '#2a2836', legs: '#282632', shoe: '#1f8fff', sleeve: 2, brow: '#1b1419' },
  cosa: { skin: '#edc09c', top: '#f4f1ea', legs: '#9b9ba6', shoe: '#1b1a21', sleeve: 2, brow: '#17131a', size: 1.04 },
  alpi: { skin: '#efc3a0', top: '#22202b', legs: '#37505a', shoe: '#1a1920', sleeve: 1, shorts: true, brow: '#5a3522', eyes: false, mouth: 'smile' },
  mike: { skin: '#efbf98', top: '#f7f4ee', legs: '#474752', shoe: '#1d1c23', sleeve: 1, shorts: true, brow: '#38241c', mouth: 'smile' },
  jokano: { skin: '#eebf99', top: '#5a5d6b', legs: '#3d404b', shoe: '#5a3826', sleeve: 2, brow: '#16121a' },
  leon: { skin: '#e2a878', top: '#e2a878', legs: '#54565f', shoe: '#6b4428', sleeve: 0, brow: '#4a2f1c', eyes: false, mouth: 'grin', size: 1.03 },
  tomy: { skin: '#eebd96', top: '#2f9a45', legs: '#3a4a72', shoe: '#e4e0e8', sleeve: 2, brow: '#1b161c', mouth: 'smile', size: 0.96 },
  baul: { skin: '#e8b28a', top: '#23212b', legs: '#34456a', shoe: '#3a2a20', sleeve: 1, brow: '#4b4648', mouth: 'grin', size: 1.03 },
  mono: { skin: '#dba679', top: '#24222d', legs: '#24222d', shoe: '#111017', sleeve: 1, brow: '#17131a', size: 1.12 },
  amanda: { skin: '#f2c8a4', top: '#e94f6b', legs: '#26324f', shoe: '#f7f3f5', sleeve: 1, brow: '#4a2c1c', mouth: 'smile', size: 0.9 },
  crowd0: { skin: '#d9a06f', top: '#ffd24a', legs: '#34456a', shoe: '#f7f3f5', sleeve: 1, brow: '#2a1a14', mouth: 'grin', size: 0.95 },
  crowd1: { skin: '#f2c8a4', top: '#4fb8d6', legs: '#f1ede4', shoe: '#e2574c', sleeve: 1, shorts: true, brow: '#8a5a24', mouth: 'smile', size: 0.93 },
  crowd2: { skin: '#8d5a3a', top: '#f1ede4', legs: '#7b4bc4', shoe: '#1d1c23', sleeve: 1, brow: '#120e12', mouth: 'grin', size: 0.97 },
  crowd3: { skin: '#eebd96', top: '#36c98a', legs: '#23212b', shoe: '#f7f3f5', sleeve: 2, brow: '#7a2f1c', mouth: 'smile', size: 0.94 },
  crowd4: { skin: '#a56a42', top: '#ff7a3c', legs: '#4a4d5c', shoe: '#f7f3f5', sleeve: 1, shorts: true, brow: '#17111a', mouth: 'grin' },
  crowd5: { skin: '#f0c4a0', top: '#7b4bc4', legs: '#1f1d27', shoe: '#ffd24a', sleeve: 2, brow: '#5a5f6b', size: 0.98 },
  crowd6: { skin: '#c98a5c', top: '#f7f3f5', legs: '#e2574c', shoe: '#22212a', sleeve: 1, brow: '#1b1419', mouth: 'smile', size: 0.92 },
  vip: { skin: '#dba679', top: '#f2b92e', legs: '#17151c', shoe: '#f2b92e', sleeve: 2, brow: '#17111a', eyes: false, mouth: 'line', size: 1.06 },
  jefe: { skin: '#e8b48c', top: '#c9f24e', legs: '#2a2836', shoe: '#ffffff', sleeve: 2, brow: '#2a1a14', mouth: 'smile', size: 1.04 },
}
export const sizeOf = (id: CastId) => LOOK[id].size ?? 1
export const SKIN: Finish = { gloss: 0.32 }, CLOTH: Finish = { gloss: 0.08 }, HAIR: Finish = { gloss: 0.35 }, GOLD: Finish = { gloss: 1 }

export type Parts = Record<Piece, Sculpt>
export const tufts = (h: Sculpt, color: string, spike: number) => {
  h.ball(color, 0.3, 0, 0.33, -0.035, HAIR, 1, 0.84, 0.98)
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + 0.2, r = i % 2 ? 0.2 : 0.13; h.lathe(color, [[0.075, 0], [0.05, spike * 0.6], [0.004, spike]], Math.cos(a) * r, 0.5 - r * 0.3, Math.sin(a) * r - 0.03, { ...HAIR, rx: Math.sin(a) * 0.8, rz: -Math.cos(a) * 0.8, sides: 7 }) }
  for (const [x, t] of [[-0.15, 0.5], [-0.03, 0.2], [0.1, -0.25]]) h.lathe(color, [[0.07, 0], [0.055, 0.06], [0.004, 0.17]], x, 0.42, 0.2, { ...HAIR, rx: 2.5, rz: t, sides: 7 })
}
export const cropped = (h: Sculpt, color: string, y = 0.33) => h.ball(color, 0.297, 0, y, -0.03, { gloss: 0.18 }, 1, 0.8, 0.97)
const shades = (h: Sculpt, color = '#121018', shine = '#8fb6d8') => { for (const x of [-0.115, 0.115]) h.box(color, 0.19, 0.125, 0.05, x, 0.235, 0.255, { gloss: 1, r: 0.045 }).box(shine, 0.07, 0.022, 0.01, x - 0.03, 0.315, 0.279, { r: 0.004, rz: 0.4, glow: 0.35 }); h.box('#c9ccd6', 0.42, 0.018, 0.02, 0, 0.355, 0.268, { gloss: 1, r: 0.005 }) }
const beard = (h: Sculpt, color: string, long = 0) => { h.box(color, 0.42, 0.16, 0.24, 0, 0.005, 0.12, { ...HAIR, r: 0.07 }).box(color, 0.19, 0.032, 0.03, 0, 0.165, 0.27, { ...HAIR, r: 0.012 }); if (long) h.box(color, 0.3, long, 0.16, 0, 0.05 - long, 0.18, { ...HAIR, r: 0.07 }).box(color, 0.17, long * 0.7, 0.12, 0, 0.05 - long * 1.35, 0.19, { ...HAIR, r: 0.05 }) }
const cans = (s: Sculpt, y: number, z: number, r: number, cup: string, tilt = 0) => { s.ring('#23202b', r, 0.02, 0, y, z, { rx: Math.PI / 2 + tilt, gloss: 0.6 }, 0.5); for (const k of [-1, 1]) s.tube('#23202b', 0.085, 0.07, k * r, y - 0.035, z, { rz: Math.PI / 2, gloss: 0.6 }).tube(cup, 0.05, 0.09, k * r, y - 0.045, z, { rz: Math.PI / 2, gloss: 0.7 }) }
const diamonds = (b: Sculpt) => { b.box('#f7f3ea', 0.15, 0.15, 0.02, 0, 0.13, 0.142, { r: 0.004, rz: Math.PI / 4 }); for (const k of [-1, 1]) b.box('#f7f3ea', 0.06, 0.17, 0.02, k * 0.125, 0.16, 0.136, { r: 0.004, rz: k * -0.5 }); b.tube('#f7f3ea', 0.1, 0.05, 0, 0.375, 0, CLOTH) }

const DETAIL: Record<CastId, (p: Parts) => void> = {
  luitzmi: ({ body, head }) => {
    cropped(head, '#3a2a26'); for (let i = 0; i < 24; i++) { const a = i * 2.4, r = Math.sqrt(i / 24) * 0.245; head.ball(i % 3 ? '#17131c' : '#2c2530', 0.077, Math.cos(a) * r, 0.545 - r * r * 1.9, Math.sin(a) * r - 0.03, { ...HAIR, sides: 9 }) }
    shades(head); diamonds(body); for (const k of [-1, 1]) head.ring('#ffd24a', 0.035, 0.008, k * 0.285, 0.12, 0, { ...GOLD, rx: Math.PI / 2, ry: Math.PI / 2 }); head.box('#3a2a26', 0.13, 0.022, 0.02, 0, 0.16, 0.268, { r: 0.008 })
  },
  chicharro: ({ body, head }) => { cropped(head, '#4d3a31'); diamonds(body); cans(body, 0.42, 0.02, 0.17, '#e3243a', -0.5) },
  roncero: ({ body, head, armL, armR }) => {
    head.ball('#17121c', 0.3, 0, 0.32, -0.045, HAIR, 1, 0.86, 1).box('#17121c', 0.5, 0.34, 0.2, 0, 0.1, -0.18, { ...HAIR, r: 0.09 }).ball('#17121c', 0.1, 0, 0.18, -0.33, HAIR).box('#17121c', 0.13, 0.34, 0.1, 0, -0.16, -0.35, { ...HAIR, r: 0.05 }); head.box('#17121c', 0.17, 0.03, 0.03, 0, 0.16, 0.268, { r: 0.01 }).box('#17121c', 0.13, 0.1, 0.05, 0, -0.005, 0.25, { ...HAIR, r: 0.025 }); for (const k of [-1, 1]) head.box('#17121c', 0.025, 0.13, 0.03, k * 0.085, 0.04, 0.262, { r: 0.01 })
    body.box('#f7f3ea', 0.13, 0.32, 0.02, 0, 0.06, 0.137, { r: 0.004 }); for (const k of [-1, 1]) body.box('#43405a', 0.06, 0.3, 0.03, k * 0.085, 0.07, 0.136, { gloss: 0.7, r: 0.01, rz: k * -0.24 }).box('#2f6bff', 0.075, 0.065, 0.05, k * 0.045, 0.35, 0.13, { gloss: 0.6, r: 0.018, rz: k * 0.25 }); body.ball('#1f4bd0', 0.024, 0, 0.383, 0.155)
    for (const a of [armL, armR]) a.tube('#f7f3ea', 0.068, 0.03, 0, -0.245, 0)
  },
  juanfran: ({ body, head, armL, armR }) => {
    head.ball('#2a2834', 0.315, 0, 0.36, -0.02, { gloss: 0.03 }, 1, 0.86, 0.98).tube('#3a3848', 0.318, 0.11, 0, 0.3, -0.005, { gloss: 0.03, r: 0.03, sides: 24 }); head.box('#2a1c1c', 0.17, 0.02, 0.02, 0, 0.165, 0.27, { r: 0.008 })
    body.box('#1f8fff', 0.018, 0.4, 0.02, 0, 0.0, 0.14, { r: 0.003 }).ring('#ffd24a', 0.125, 0.016, 0, 0.36, 0.03, { rx: 0.35 }).box('#ffd24a', 0.03, 0.26, 0.012, 0.1, 0.09, 0.148, { r: 0.004 }).box('#ffd24a', 0.03, 0.19, 0.012, -0.1, 0.16, 0.148, { r: 0.004 }); for (const [a, k] of [[armL, 1], [armR, -1]] as const) a.box('#1f8fff', 0.02, 0.24, 0.035, k * 0.068, -0.23, 0, { r: 0.004 })
  },
  cosa: ({ body, head, armL, armR }) => {
    cropped(head, '#4c3c38').ball('#17131a', 0.24, 0, 0.44, 0.0, HAIR, 1, 0.62, 1); beard(head, '#17131a', 0.2)
    body.ring('#e6e2da', 0.155, 0.055, 0, 0.36, -0.03, { gloss: 0.04 }).box('#dedad0', 0.2, 0.11, 0.03, 0, 0.05, 0.135, { r: 0.02 }); for (const k of [-1, 1]) body.box('#24222c', 0.1, 0.42, 0.3, k * 0.16, -0.08, -0.005, { ...CLOTH, r: 0.045 }); body.box('#24222c', 0.4, 0.46, 0.05, 0, -0.1, -0.15, { ...CLOTH, r: 0.02 }); for (const a of [armL, armR]) a.tube('#24222c', 0.082, 0.21, 0, -0.17, 0, CLOTH, 0.088)
  },
  alpi: ({ body, head }) => { tufts(head, '#7a4a2c', 0.13); const c = ['#ff3b5c', '#ff9d2e', '#ffe23f', '#3fe07a', '#2ec8ff', '#7a5cff']; head.box('#15131a', 0.5, 0.15, 0.07, 0, 0.225, 0.235, { gloss: 1, r: 0.05 }); c.forEach((k, i) => head.box(k, 0.072, 0.1, 0.02, -0.18 + i * 0.072, 0.25, 0.268, { glow: 0.5, gloss: 1, r: 0.004 })); ['#2f6bff', '#36c95f', '#ff3b4c'].forEach((k, i) => body.box(k, 0.372, 0.028, 0.275, 0, 0.25 - i * 0.055, 0, { r: 0.01 })) },
  mike: ({ body, head, armL }) => { tufts(head, '#4a2f24', 0.12); head.box('#a5795f', 0.36, 0.09, 0.2, 0, 0.005, 0.14, { r: 0.04, gloss: 0.1 }); for (let i = 0; i < 15; i++) { const a = -0.3 + i / 14 * (Math.PI + 0.6); body.ball('#ffcb2e', 0.024, Math.cos(a) * 0.125, 0.36 - Math.sin(a) * 0.17, 0.09 + Math.sin(a) * 0.065, GOLD) } body.ball('#ffcb2e', 0.045, 0, 0.17, 0.155, GOLD, 1, 1, 0.5); armL.tube('#ffcb2e', 0.066, 0.035, 0, -0.24, 0, GOLD) },
  jokano: ({ body, head, armR }) => {
    tufts(head, '#1d1922', 0.15); for (const x of [-0.115, 0.115]) head.ring('#15131a', 0.088, 0.013, x, 0.24, 0.272, { rx: Math.PI / 2, gloss: 0.8 }); head.box('#15131a', 0.06, 0.018, 0.02, 0, 0.245, 0.275, { r: 0.004 }).box('#7a5c4a', 0.4, 0.1, 0.2, 0, 0, 0.13, { r: 0.045, gloss: 0.1 }).box('#5a4438', 0.15, 0.022, 0.02, 0, 0.162, 0.268, { r: 0.008 })
    body.tube('#474a57', 0.1, 0.045, 0, 0.375, 0, CLOTH); for (let i = 0; i < 4; i++) armR.tube(i % 2 ? '#d96a0c' : '#ff9d3f', 0.092 + i * 0.005, 0.034, 0, -0.17 - i * 0.034, 0, { gloss: 0.4 }); armR.box('#ff8a1f', 0.2, 0.18, 0.2, 0, -0.42, 0.01, { gloss: 0.4, r: 0.05 }); for (const x of [-0.06, 0, 0.06]) armR.box('#ffb45c', 0.05, 0.07, 0.06, x, -0.44, 0.09, { gloss: 0.4, r: 0.015 })
  },
  leon: ({ body, head }) => {
    const bronze = '#d09a42', deep = '#8a6224'
    head.ball(bronze, 0.325, 0, 0.35, -0.015, GOLD, 1, 0.88, 1).box(deep, 0.6, 0.045, 0.6, 0, 0.3, -0.005, { gloss: 0.9, r: 0.02 }).box('#c81e30', 0.075, 0.17, 0.56, 0, 0.56, -0.04, { r: 0.035, gloss: 0.05 }); for (const k of [-1, 1]) head.box(bronze, 0.055, 0.3, 0.3, k * 0.28, 0.02, 0.05, { ...GOLD, r: 0.025 }); head.box(bronze, 0.52, 0.32, 0.08, 0, 0.0, -0.25, { ...GOLD, r: 0.03 })
    for (const x of [-0.105, 0.105]) head.box('#120f16', 0.18, 0.1, 0.04, x, 0.2, 0.26, { gloss: 1, r: 0.03 }).box('#8fb6d8', 0.06, 0.018, 0.01, x - 0.02, 0.265, 0.279, { glow: 0.3, r: 0.003, rz: 0.4 })
    body.box('#c81e30', 0.46, 0.62, 0.045, 0, -0.24, -0.17, { ...CLOTH, r: 0.02, rx: 0.12 }).ring('#c81e30', 0.15, 0.045, 0, 0.36, -0.01, CLOTH).box('#7a4a2a', 0.37, 0.07, 0.275, 0, 0.0, 0, { r: 0.02, gloss: 0.4 }).box('#f0c667', 0.08, 0.07, 0.03, 0, 0, 0.135, GOLD); for (const k of [-1, 1]) body.ball('#ecb688', 0.085, k * 0.08, 0.24, 0.09, SKIN, 1, 0.75, 0.6)
  },
  tomy: ({ body, head }) => { head.ball('#1f1b22', 0.302, 0, 0.33, -0.03, HAIR, 1, 0.84, 0.98).box('#1f1b22', 0.5, 0.2, 0.26, 0, 0.18, -0.13, { ...HAIR, r: 0.08 }); for (let i = 0; i < 6; i++) head.box('#1f1b22', 0.085, 0.13, 0.05, -0.19 + i * 0.076, 0.35 - (i % 2) * 0.02, 0.215, { ...HAIR, r: 0.02, rz: 0.16, rx: -0.2 }); body.tube('#217a35', 0.1, 0.045, 0, 0.375, 0, CLOTH).box('#217a35', 0.372, 0.06, 0.278, 0, 0.0, 0, { ...CLOTH, r: 0.025 }).box('#ffd24a', 0.13, 0.09, 0.012, 0, 0.17, 0.142, { r: 0.02 }) },
  baul: ({ body, head }) => { head.ball('#ffd21f', 0.325, 0, 0.36, -0.01, { gloss: 0.8 }, 1, 0.82, 1).box('#ffd21f', 0.64, 0.035, 0.7, 0, 0.325, 0.045, { gloss: 0.8, r: 0.016 }).box('#f0b400', 0.1, 0.05, 0.5, 0, 0.6, -0.02, { gloss: 0.8, r: 0.02 }).box('#5a4a45', 0.19, 0.035, 0.03, 0, 0.165, 0.268, { r: 0.012 }).box('#5a4a45', 0.1, 0.06, 0.04, 0, 0.005, 0.25, { r: 0.02 }); for (const k of [-1, 1]) body.box('#e9f01c', 0.14, 0.4, 0.29, k * 0.12, 0, 0, { r: 0.04, gloss: 0.15 }).box('#f4f6ff', 0.143, 0.045, 0.296, k * 0.12, 0.09, 0, { r: 0.01, gloss: 0.8 }).box('#f4f6ff', 0.035, 0.39, 0.296, k * 0.12, 0.005, 0, { r: 0.01, gloss: 0.8 }) },
  mono: ({ body, head, armL }) => { cropped(head, '#2a2126', 0.32); beard(head, '#1c161c'); head.ball('#f4f2f6', 0.028, 0.29, 0.19, 0.03).cable('#f4f2f6', 0.008, [0.29, 0.19, 0.02], [0.2, -0.03, -0.12], 0.05); armL.tube('#ffd400', 0.096, 0.07, 0, -0.14, 0, { gloss: 0.3 }); body.box('#15141b', 0.375, 0.06, 0.28, 0, 0, 0, { r: 0.02, gloss: 0.4 }).box('#c6ccd6', 0.08, 0.055, 0.03, 0, 0, 0.138, GOLD).box('#15141b', 0.12, 0.09, 0.02, 0.09, 0.2, 0.138, { r: 0.01 }) },
  amanda: ({ body, head }) => { head.ball('#6b3a22', 0.305, 0, 0.32, -0.04, HAIR, 1, 0.88, 1).box('#6b3a22', 0.56, 0.52, 0.22, 0, -0.12, -0.17, { ...HAIR, r: 0.1 }); for (const k of [-1, 1]) head.box('#6b3a22', 0.11, 0.42, 0.24, k * 0.255, -0.06, -0.02, { ...HAIR, r: 0.05 }).ball('#ffd24a', 0.024, k * 0.22, 0.06, 0.17, GOLD); head.box('#6b3a22', 0.3, 0.1, 0.06, -0.08, 0.38, 0.19, { ...HAIR, r: 0.03, rz: 0.25, rx: -0.4 }).box('#d8385a', 0.1, 0.028, 0.02, 0, 0.09, 0.274, { r: 0.012, gloss: 0.7 }); body.box('#fff1df', 0.12, 0.12, 0.01, 0, 0.14, 0.142, { r: 0.05 }) },
  crowd0: ({ body, head }) => { head.tube('#e2574c', 0.305, 0.17, 0, 0.36, -0.02, { gloss: 0.1, r: 0.1, sides: 24 }, 0.26).box('#e2574c', 0.32, 0.03, 0.24, 0, 0.36, 0.3, { r: 0.014 }); cropped(head, '#2a1a14', 0.28); body.box('#e2574c', 0.16, 0.1, 0.012, 0, 0.17, 0.142, { r: 0.03 }) },
  crowd1: ({ body, head }) => { head.ball('#e8b44a', 0.3, 0, 0.33, -0.04, HAIR, 1, 0.86, 1).ball('#e8b44a', 0.13, 0, 0.62, -0.08, HAIR).box('#e8b44a', 0.5, 0.26, 0.2, 0, 0.08, -0.17, { ...HAIR, r: 0.08 }); shades(head, '#ff5f8f', '#ffffff'); body.box('#f1ede4', 0.374, 0.05, 0.278, 0, 0.16, 0, { ...CLOTH, r: 0.015 }) },
  crowd2: ({ body, head }) => { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 0.3; head.ball(i % 4 ? '#1a1418' : '#2c2228', 0.11, Math.cos(a) * r, 0.58 - r * r * 2.1, Math.sin(a) * r - 0.05, { gloss: 0.05, sides: 9 }) } body.box('#7b4bc4', 0.13, 0.13, 0.012, 0, 0.14, 0.142, { r: 0.004, rz: 0.78 }) },
  crowd3: ({ body, head }) => { head.ball('#c2512c', 0.302, 0, 0.33, -0.04, HAIR, 1, 0.86, 1); for (const k of [-1, 1]) head.ball('#c2512c', 0.12, k * 0.3, 0.3, -0.08, HAIR).box('#c2512c', 0.09, 0.3, 0.1, k * 0.33, -0.02, -0.08, { ...HAIR, r: 0.04 }); body.box('#f7f3ea', 0.374, 0.07, 0.278, 0, 0.13, 0, { ...CLOTH, r: 0.015 }) },
  crowd4: ({ head, body }) => { head.ball('#a56a42', 0.285, 0, 0.32, -0.02, { gloss: 0.5 }, 1, 0.84, 0.98).tube('#f7f3f5', 0.3, 0.07, 0, 0.3, -0.01, { gloss: 0.1, r: 0.02, sides: 24 }); beard(head, '#17111a'); body.box('#17151c', 0.12, 0.12, 0.012, 0, 0.16, 0.142, { r: 0.05 }) },
  crowd5: ({ body, head }) => { head.ball('#aab0bd', 0.302, 0, 0.35, -0.02, { gloss: 0.05 }, 1, 0.84, 0.99).tube('#8f95a3', 0.306, 0.1, 0, 0.29, -0.01, { gloss: 0.04, r: 0.03, sides: 24 }).ball('#ffd24a', 0.075, 0, 0.64, -0.02, { gloss: 0.05 }); for (const x of [-0.115, 0.115]) head.ring('#ffd24a', 0.088, 0.012, x, 0.24, 0.272, { rx: Math.PI / 2, gloss: 0.8 }); body.box('#ffd24a', 0.1, 0.1, 0.012, -0.08, 0.2, 0.142, { r: 0.02 }) },
  crowd6: ({ body, head }) => { head.ball('#1b1419', 0.3, 0, 0.33, -0.04, HAIR, 1, 0.86, 1).box('#1b1419', 0.54, 0.4, 0.2, 0, -0.04, -0.17, { ...HAIR, r: 0.09 }); cans(head, 0.36, 0, 0.3, '#ff5f8f'); body.box('#ff5f8f', 0.17, 0.13, 0.012, 0, 0.13, 0.142, { r: 0.03 }) },
  vip: ({ body, head }) => { cropped(head, '#17111a'); shades(head, '#121018', '#ffe08a'); head.tube('#ffcb2e', 0.2, 0.09, 0, 0.56, -0.02, GOLD, 0.23); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; head.lathe('#ffcb2e', [[0.05, 0], [0.004, 0.13]], Math.cos(a) * 0.2, 0.63, Math.sin(a) * 0.2 - 0.02, { ...GOLD, sides: 6 }) } body.box('#fff6e6', 0.13, 0.3, 0.02, 0, 0.06, 0.137, { r: 0.004 }).box('#17151c', 0.05, 0.2, 0.02, 0, 0.12, 0.147, { r: 0.004 }).ring('#fff6e6', 0.15, 0.05, 0, 0.36, -0.02, { gloss: 0.04 }) },
  jefe: ({ body, head }) => {
    // Lime hoodie and cap turned back, easy to find from above, and the white flower on the chest.
    head.ball('#c9f24e', 0.312, 0, 0.35, -0.02, { gloss: 0.12 }, 1, 0.84, 1).box('#8fb32e', 0.3, 0.035, 0.17, 0, 0.32, -0.34, { gloss: 0.2, r: 0.016 }).ball('#8fb32e', 0.035, 0, 0.615, -0.02).box('#1d1a26', 0.16, 0.07, 0.02, 0, 0.4, 0.28, { r: 0.02 }).box('#2a1a14', 0.36, 0.06, 0.04, 0, 0.31, 0.235, { ...HAIR, r: 0.02 })
    body.ring('#b2da3d', 0.165, 0.06, 0, 0.35, -0.04, CLOTH).box('#b2da3d', 0.24, 0.12, 0.03, 0, 0.03, 0.135, { r: 0.03 }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; body.ball('#ffffff', 0.03, Math.cos(a) * 0.045, 0.23 + Math.sin(a) * 0.045, 0.14, CLOTH, 1, 1, 0.4) } body.ball('#ffffff', 0.024, 0, 0.23, 0.145, CLOTH, 1, 1, 0.4); for (const k of [-1, 1]) body.rod('#ffffff', 0.008, [k * 0.05, 0.36, 0.13], [k * 0.06, 0.25, 0.15])
  },
}

export const sculptFigure = (id: CastId): Parts => sculptBody(LOOK[id], DETAIL[id])
/** A body with any look; `detail` adds hair, prints and whatever makes it somebody. */
export function sculptBody(k: Look, detail: (p: Parts) => void): Parts {
  const p: Parts = { body: new Sculpt(), head: new Sculpt(), armL: new Sculpt(), armR: new Sculpt(), legL: new Sculpt(), legR: new Sculpt() }
  p.body.box(k.top, 0.36, 0.4, 0.27, 0, 0, 0, { ...(k.sleeve === 0 ? SKIN : CLOTH), r: 0.1 }).box(k.legs, 0.345, 0.12, 0.26, 0, -0.03, 0, { ...CLOTH, r: 0.05 }).tube(k.skin, 0.075, 0.08, 0, 0.37, 0, SKIN)
  const h = p.head
  h.box(k.skin, 0.55, 0.5, 0.5, 0, -0.02, 0, { ...SKIN, r: 0.2, cell: 0.2 }).ball(k.skin, 0.06, -0.28, 0.2, -0.01, SKIN, 0.6, 1, 0.9).ball(k.skin, 0.06, 0.28, 0.2, -0.01, SKIN, 0.6, 1, 0.9).ball(k.skin, 0.042, 0, 0.17, 0.262, SKIN, 0.9, 0.8, 0.8)
  if (k.eyes !== false) for (const x of [-0.115, 0.115]) h.ball('#ffffff', 0.062, x, 0.245, 0.225, { gloss: 0.8 }, 1, 1.12, 0.5).ball('#1a1218', 0.036, x * 0.95, 0.242, 0.247, { gloss: 1 }, 1, 1.2, 0.5).ball('#ffffff', 0.011, x * 0.95 + 0.012, 0.262, 0.265, { glow: 0.8 })
  for (const x of [-1, 1]) h.box(k.brow, 0.115, 0.03, 0.03, x * 0.118, 0.325, 0.25, { r: 0.012, rz: x * 0.12, rx: -0.2 })
  if (k.mouth === 'grin') h.box('#6d1f26', 0.17, 0.06, 0.02, 0, 0.065, 0.247, { r: 0.028 }).box('#ffffff', 0.14, 0.026, 0.02, 0, 0.09, 0.252, { r: 0.01, gloss: 0.7 })
  else if (k.mouth === 'smile') h.ring('#7c2f2a', 0.055, 0.01, 0, 0.125, 0.252, { rx: Math.PI / 2, sides: 16 }, 0.5)
  else h.box('#7c2f2a', 0.09, 0.02, 0.02, 0, 0.09, 0.25, { r: 0.008 })
  for (const arm of ['armL', 'armR'] as const) {
    const a = p[arm], sleeve = k.sleeve ?? 1
    a.ball(sleeve ? k.top : k.skin, 0.085, 0, 0, 0, sleeve ? CLOTH : SKIN).tube(sleeve === 2 ? k.top : k.skin, 0.058, 0.25, 0, -0.26, 0, sleeve === 2 ? CLOTH : SKIN, 0.07).ball(k.skin, 0.077, 0, -0.31, 0.005, SKIN)
    if (sleeve === 1) a.tube(k.top, 0.09, 0.13, 0, -0.12, 0, CLOTH, 0.084)
  }
  for (const leg of ['legL', 'legR'] as const) {
    const l = p[leg]
    if (k.shorts) l.tube(k.legs, 0.088, 0.17, 0, -0.14, 0, CLOTH, 0.08).tube(k.skin, 0.052, 0.12, 0, -0.24, 0, SKIN).tube('#f7f3f5', 0.056, 0.04, 0, -0.25, 0)
    else l.tube(k.legs, 0.077, 0.27, 0, -0.25, 0, CLOTH, 0.084)
    l.box(k.shoe, 0.15, 0.1, 0.23, 0, -0.32, 0.03, { gloss: 0.5, r: 0.045 }).box(leg && k.shoe === '#f7f3f5' ? '#ff6f9f' : '#f1ede4', 0.155, 0.025, 0.235, 0, -0.325, 0.03, { r: 0.01 })
  }
  detail(p)
  return p
}

export type DogPiece = 'body' | 'head' | 'tail' | 'legA' | 'legB'
export const DOG_JOINT: Record<DogPiece, readonly [number, number, number]> = { body: [0, 0, 0], head: [0, 0.4, 0.24], tail: [0, 0.4, -0.25], legA: [0, 0.2, 0], legB: [0, 0.2, 0] }
/** Taro, American Bully: cream coat, white face and chest, cropped ears and the lime collar. */
export function sculptTaro(): Record<DogPiece, Sculpt> {
  const coat = '#e3c49a', white = '#fbf5ea', d = { body: new Sculpt(), head: new Sculpt(), tail: new Sculpt(), legA: new Sculpt(), legB: new Sculpt() }
  d.body.box(coat, 0.32, 0.27, 0.56, 0, 0.17, 0, { gloss: 0.15, r: 0.11 }).box(white, 0.24, 0.22, 0.14, 0, 0.16, 0.22, { gloss: 0.15, r: 0.07 }).ring('#d9ff6b', 0.13, 0.026, 0, 0.4, 0.2, { rx: 0.9, gloss: 0.5 }).ball('#f0c667', 0.028, 0, 0.28, 0.31, GOLD)
  d.head.box(coat, 0.32, 0.28, 0.29, 0, -0.04, 0.05, { gloss: 0.15, r: 0.1 }).box(white, 0.21, 0.15, 0.14, 0, -0.05, 0.22, { gloss: 0.2, r: 0.055 }).box(white, 0.06, 0.16, 0.03, 0, 0.07, 0.18, { r: 0.014 }).ball('#1d1b24', 0.032, 0, 0.09, 0.295, { gloss: 1 }).box('#c9596a', 0.06, 0.05, 0.03, 0, -0.07, 0.27, { r: 0.014 }); for (const k of [-1, 1]) d.head.lathe(coat, [[0.05, 0], [0.035, 0.07], [0.004, 0.13]], k * 0.12, 0.2, 0.02, { rz: k * -0.25, sides: 7 }).ball('#1d1b24', 0.024, k * 0.085, 0.13, 0.19, { gloss: 1 })
  d.tail.tube(coat, 0.03, 0.18, 0, 0, 0, { rx: -0.6 }, 0.012)
  for (const [leg, k] of [[d.legA, 1], [d.legB, -1]] as const) for (const z of [-1, 1]) leg.tube(coat, 0.055, 0.18, k * z * 0.11, -0.18, z * 0.2, { gloss: 0.15 }).ball(white, 0.062, k * z * 0.11, -0.17, z * 0.2 + 0.015, { gloss: 0.15 }, 1, 0.65, 1.15)
  return d
}
