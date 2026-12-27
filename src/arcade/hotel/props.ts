/** Loose pieces of EL LOCAL: scenery that is bought, tokens, floor marks, rat, barriers. All seen from above. */
import type { DecorId, NightId } from './more.ts'
import type { Sculpt } from '../edificio/sculpt.ts'
import { flight } from './newRooms.ts'
import { speaker } from '../edificio/rooms.ts'

const METAL = { gloss: 0.8 }, SHINE = { glow: 1 }
/** The flower always has exactly six petals. */
export const petals = (s: Sculpt, color: string, core: string, r: number, h: number, y = 0) => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s.tube(color, r * 0.4, h, Math.cos(a) * r * 0.62, y, Math.sin(a) * r * 0.62, { gloss: 0.4, sides: 12 }) } s.tube(color, r * 0.5, h, 0, y, 0, { sides: 12 }).tube(core, r * 0.3, h + 0.012, 0, y, 0, { sides: 12 }) }
export const token = (s: Sculpt) => petals(s, '#d9ff6b', '#121214', 0.19, 0.05)
/** Corners of gaffer tape: where to stand. */
export const mark = (s: Sculpt) => { for (const x of [-1, 1]) for (const z of [-1, 1]) s.box('#ffffff', 0.34, 0.012, 0.085, x * 0.45, 0.012, z * 0.58, { ...SHINE, r: 0 }).box('#ffffff', 0.085, 0.012, 0.3, x * 0.58, 0.013, z * 0.43, { ...SHINE, r: 0 }) }
export const tape = (s: Sculpt) => {
  for (const x of [-0.72, 0.72]) s.lathe('#ff7a3c', [[0.17, 0], [0.17, 0.03], [0.11, 0.04], [0.035, 0.6], [0, 0.61]], x, 0, 0, { gloss: 0.3 }).tube('#f3f0e8', 0.085, 0.12, x, 0.24, 0, {}, 0.068)
  for (let i = 0; i < 12; i++) s.box(i % 2 ? '#d9ff6b' : '#121214', 0.121, 0.11, 0.012, -0.66 + i * 0.12, 0.44 - Math.sin((i + 0.5) / 12 * Math.PI) * 0.06, 0, { r: 0, glow: 0.6 })
}
export const rat = (s: Sculpt) => { s.ball('#8b8796', 0.17, 0, 0.15, -0.05, { gloss: 0.1 }, 0.85, 0.8, 1.35).ball('#8b8796', 0.11, 0, 0.17, 0.2, { gloss: 0.1 }, 0.9, 0.9, 1.2).ball('#ff789f', 0.03, 0, 0.17, 0.34).ball('#121214', 0.02, 0.05, 0.22, 0.28).ball('#121214', 0.02, -0.05, 0.22, 0.28); for (const k of [-1, 1]) s.ball('#ff9fbc', 0.065, k * 0.09, 0.27, 0.14, {}, 1, 1, 0.4); s.cable('#ff9fbc', 0.02, [0, 0.12, -0.25], [0.15, 0.08, -0.62], -0.12) }
export const DECOR_SHAPE: Record<DecorId, (s: Sculpt) => void> = {
  sofa: s => { s.box('#ff789f', 1.3, 0.24, 0.55, 0, 0.1, 0, { r: 0.07 }).box('#ff789f', 1.3, 0.45, 0.18, 0, 0.24, 0.24, { r: 0.07 }); for (const k of [-1, 1]) s.box('#d9577d', 0.2, 0.42, 0.58, k * 0.68, 0.1, 0, { r: 0.07 }).box('#ffb3c8', 0.58, 0.1, 0.42, k * 0.3, 0.33, -0.03, { r: 0.04 }); s.box('#d9ff6b', 0.3, 0.26, 0.1, 0.35, 0.42, 0.08, { r: 0.04, rz: 0.2 }).box('#f3f0e8', 0.34, 0.03, 0.2, -0.3, 0.44, -0.03, { r: 0.01, ry: 0.4 }) },
  flor: s => { s.box('#201f25', 0.6, 0.18, 0.5, 0, 0, 0, { r: 0.02 }).rod('#d8d3e2', 0.03, [0, 0.18, 0], [0, 0.62, 0], METAL); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; s.ring('#d9ff6b', 0.16, 0.032, Math.cos(a) * 0.29, 1.0 + Math.sin(a) * 0.29, 0, { rx: Math.PI / 2, glow: 1, sides: 18 }) } s.ball('#ffffff', 0.13, 0, 1.0, 0, SHINE) },
  bafles: s => { for (const x of [-0.48, 0.48]) { speaker(s, x, 0, 0, 0.72, 0, '#d9ff6b'); speaker(s, x, 0.73, 0, 0.6, 0, '#f3f0e8') } flight(s, 0, 0, -0.4, 1.3, 0.3, 0.3, 0, false) },
  recreativa: s => { s.box('#ba9efa', 0.62, 0.78, 0.6, 0, 0, 0, { r: 0.03 }).box('#ba9efa', 0.62, 0.62, 0.36, 0, 0.78, -0.12, { r: 0.03 }).box('#d9ff6b', 0.46, 0.36, 0.03, 0, 0.9, 0.09, { rx: -0.2, glow: 1, r: 0 }).box('#121214', 0.1, 0.1, 0.03, -0.08, 1.02, 0.11, { rx: -0.2, r: 0 }).box('#ff789f', 0.6, 0.15, 0.08, 0, 1.32, 0.07, { glow: 1, r: 0.01 }).box('#17151c', 0.58, 0.05, 0.26, 0, 0.78, 0.17, { rx: 0.15, r: 0.01 }).ball('#ff5b4a', 0.045, -0.14, 0.9, 0.2) },
  bola: s => { s.tube('#201f25', 0.3, 0.05, 0, 0, 0).rod('#d8d3e2', 0.03, [0, 0, 0], [0, 0.7, 0], METAL); for (let r = 0; r < 7; r++) { const b = (r + 0.5) / 7 * Math.PI, n = Math.max(4, Math.round(Math.sin(b) * 14)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; s.box(['#ffffff', '#ba9efa', '#8dd8c8', '#dfe6ea'][(i * 3 + r) % 4], 0.11, 0.11, 0.11, Math.sin(b) * Math.cos(a) * 0.33, 1.0 + Math.cos(b) * 0.33, Math.sin(b) * Math.sin(a) * 0.33, { ry: -a, glow: (i + r) % 3 ? 0.4 : 1, r: 0 }) } } },
  barra: s => { flight(s, 0, 0, 0, 1.25, 0.6, 0.45); s.box('#c98a54', 1.35, 0.05, 0.52, 0, 0.69, 0, { r: 0.01 }); for (let i = 0; i < 5; i++) s.tube(['#d98a2b', '#8dd8c8', '#d98a2b', '#ff789f', '#d98a2b'][i], 0.055, 0.2, -0.45 + i * 0.17, 0.74, -0.08, { gloss: 1 }).tube('#f3f0e8', 0.025, 0.1, -0.45 + i * 0.17, 0.94, -0.08); s.tube('#ffb347', 0.06, 0.09, 0.45, 0.74, 0.08, { gloss: 1 }) },
  humo: s => { s.box('#201f25', 0.6, 0.4, 0.45, 0, 0.05, 0, { r: 0.03 }).tube('#d8d3e2', 0.09, 0.14, 0, 0.45, 0, METAL); for (const [x, y, z, r] of [[0, 0.75, 0, 0.17], [0.16, 0.95, 0.05, 0.22], [-0.14, 1.1, -0.04, 0.25], [0.12, 1.32, 0, 0.27]]) s.ball('#f3f0e8', r, x, y, z, { glow: 0.35 }) },
  laser: s => { for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) s.rod('#d8d3e2', 0.025, [x, 0, z], [x, 1.4, z], METAL); for (let i = 0; i < 5; i++) for (const z of [-0.2, 0.2]) s.rod('#d8d3e2', 0.014, [-0.2, i * 0.28, z], [0.2, i * 0.28 + 0.28, z], METAL); s.box('#201f25', 0.5, 0.2, 0.5, 0, 1.4, 0, { r: 0.02 }); for (const [c, x, z] of [['#d9ff6b', -1, 0.6], ['#ff789f', 0.3, 1], ['#ba9efa', 1, 0.5], ['#8dd8c8', -0.4, 1.1]] as const) s.rod(c, 0.022, [x * 0.2, 1.5, z * 0.2], [x * 1.1, 2.1, z * 0.9], SHINE) },
}

const GOLD = { gloss: 1 }
/** Trophies of the special nights, on the wall by the door. */
export const TROPHY: Record<NightId, (s: Sculpt) => void> = {
  inauguracion: s => { base(s); s.rod('#d8d3e2', 0.022, [-0.13, 0.16, 0], [0.1, 0.52, 0], METAL).rod('#d8d3e2', 0.022, [0.13, 0.16, 0], [-0.1, 0.52, 0], METAL); for (const x of [-0.13, 0.13]) s.ring('#d2342f', 0.065, 0.02, x, 0.14, 0.02, { rx: Math.PI / 2 }); s.box('#ff789f', 0.5, 0.07, 0.02, 0, 0.3, 0.05, { rz: 0.1, r: 0 }) },
  manos: s => { base(s); s.box('#f2b92e', 0.2, 0.22, 0.09, 0, 0.14, 0, { ...GOLD, r: 0.04 }); for (let i = 0; i < 4; i++) s.tube('#f2b92e', 0.027, 0.17 + (i === 1 || i === 2 ? 0.05 : 0), -0.075 + i * 0.05, 0.33, 0, GOLD); s.rod('#f2b92e', 0.03, [0.09, 0.2, 0], [0.18, 0.34, 0], GOLD) },
  vecinos: s => { base(s); s.lathe('#8d5a9a', [[0.17, 0], [0.12, 0.26], [0.16, 0.36], [0.05, 0.42]], 0, 0.1, 0, { gloss: 0.1 }).tube('#f3f0e8', 0.135, 0.045, 0, 0.32, 0).ball('#f2b92e', 0.085, 0, 0.58, 0, GOLD) },
  festival: s => { base(s); s.group(0, 0.1, 0, 0, () => { s.box('#f2b92e', 0.3, 0.46, 0.24, 0, 0, 0, { ...GOLD, r: 0.02 }); for (const [y, r] of [[0.15, 0.1], [0.35, 0.06]]) s.tube('#17151c', r, 0.02, 0, y, 0.12, { rx: Math.PI / 2 }).ball('#f3f0e8', r * 0.45, 0, y, 0.135) }) },
  plomos: s => { base(s); s.box('#f3f0e8', 0.32, 0.32, 0.08, 0, 0.14, 0, { r: 0.05, gloss: 0.5 }).tube('#f2b92e', 0.11, 0.02, 0, 0.3, 0.04, { ...GOLD, rx: Math.PI / 2 }); for (const x of [-0.045, 0.045]) s.tube('#17151c', 0.02, 0.03, x, 0.3, 0.05, { rx: Math.PI / 2 }) },
  alfombra: s => { base(s, '#a8283a'); for (const x of [-0.13, 0.13]) s.rod('#f2b92e', 0.022, [x, 0.1, 0], [x, 0.44, 0], GOLD).ball('#f2b92e', 0.045, x, 0.47, 0, GOLD); s.cable('#a8283a', 0.028, [-0.13, 0.42, 0], [0.13, 0.42, 0], 0.1) },
}
function base(s: Sculpt, color = '#17151c') { s.box(color, 0.42, 0.07, 0.24, 0, 0, 0, { gloss: 0.5, r: 0.01 }).box('#f2b92e', 0.36, 0.03, 0.2, 0, 0.07, 0, { ...GOLD, r: 0.01 }) }
