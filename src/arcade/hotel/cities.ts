/** How each city looks: ground, street, light and what stands around. Everything is baked with the floor. */
import { neon, plant, type Paint } from '../edificio/rooms.ts'
import { dice, mix, type Sculpt } from '../edificio/sculpt.ts'
import type { CityId } from './more.ts'

export type Scenery = {
  /** Aisle and strips in front of the rooms, both from their own corner. */
  aisle: Paint; strip: Paint; lines: string; wall: string; edge: string; gloss: number
  /** Letters on the floor, light over everything and colour far away. */
  stencil: string; tint: readonly [number, number, number]; back: string; sky: string; ground: string; lamp: string; fill: number
}
const noise = (seed: number) => dice(seed)
const slab = (a: string, b: string, line: string, w: number, d: number, seed: number): Paint => { const roll = noise(seed); return (x, z) => x % w < 0.03 || z % d < 0.03 ? line : mix(a, b, roll()) }
const boards = (a: string, b: string, line: string): Paint => (x, z) => { const row = Math.floor(z / 0.28); return z % 0.28 < 0.05 ? line : mix(a, b, Math.abs(Math.sin(row * 12.9 + Math.floor((x + row * 0.7) / 1.4) * 7) * 43758) % 1) }
export const SCENERY: Record<CityId, Scenery> = {
  madrid: { aisle: slab('#1a1a1e', '#26262b', '#0c0c0e', 1.85, 1.9, 17), strip: slab('#1a1a1e', '#26262b', '#0c0c0e', 1.85, 1.9, 18), lines: '#ffffff', wall: '#3a3a40', edge: '#f3f0e8', gloss: 0.2, stencil: '#f3f0e8', tint: [1, 1, 1], back: '#121214', sky: '#e8e4f0', ground: '#6a6a70', lamp: '#ffd9a8', fill: 0.44 },
  ibiza: { aisle: boards('#c79a66', '#d9b07c', '#8a6238'), strip: (() => { const roll = noise(5); return (x: number, z: number) => Math.sin(x * 3 + Math.sin(z * 5) * 1.2) > 0.93 ? '#d9bd8c' : mix('#ecd3a2', '#f4dfb6', roll()) })(), lines: '#fff8ea', wall: '#f4efe4', edge: '#3f8fc4', gloss: 0.08, stencil: '#8a5a34', tint: [1.07, 1.01, 0.92], back: '#2a7fa8', sky: '#fff0d0', ground: '#d8b888', lamp: '#ffe2ac', fill: 0.85 },
  berlin: { aisle: slab('#77787c', '#85868a', '#4a4a4e', 1.4, 1.3, 9), strip: slab('#8b8c90', '#999a9e', '#58585c', 2.1, 1.3, 10), lines: '#ff3b3b', wall: '#8d8e92', edge: '#ff3b3b', gloss: 0.25, stencil: '#e4e6e8', tint: [1.06, 0.74, 0.76], back: '#160a0c', sky: '#c8a0a8', ground: '#5a3038', lamp: '#ff8a70', fill: 0.36 },
  tokio: { aisle: (x, z) => z % 6 > 3.2 && z % 6 < 4.9 && x % 0.42 < 0.24 ? '#dfe3ee' : Math.sin(x * 4 + z * 1.7) > 0.9 ? '#5a3f78' : Math.sin(x * 3 - z * 2.3) > 0.92 ? '#2f6a86' : '#1b1d2a', strip: (x, z) => Math.sin(x * 2.1 + z * 3) > 0.9 ? '#6a3a70' : Math.sin(x * 1.7 - z * 4) > 0.92 ? '#2f6f86' : x % 0.6 < 0.03 || z % 0.6 < 0.03 ? '#12131c' : '#222536', lines: '#8df0ff', wall: '#2a2c40', edge: '#ff4fa0', gloss: 0.85, stencil: '#ffd9ea', tint: [0.96, 0.92, 1.08], back: '#0b0b18', sky: '#b8b0ff', ground: '#4a3a78', lamp: '#ff9ad0', fill: 0.42 },
  mexico: { aisle: (x, z) => { const u = Math.floor(x / 0.45), v = Math.floor(z / 0.45), d = Math.hypot(x % 0.45 - 0.225, z % 0.45 - 0.225); return x % 0.45 < 0.03 || z % 0.45 < 0.03 ? '#b98a5c' : d < 0.08 ? '#f2b632' : d < 0.16 ? (u + v) % 2 ? '#2f6fb0' : '#c8443c' : '#f4ead2' }, strip: slab('#b8603c', '#c9714a', '#8f4528', 0.5, 0.5, 21), lines: '#f2b632', wall: '#d8487c', edge: '#f2b632', gloss: 0.3, stencil: '#4a1a30', tint: [1.05, 0.99, 0.93], back: '#3a1630', sky: '#ffe6c8', ground: '#b87048', lamp: '#ffd08a', fill: 0.6 },
  nuevayork: { aisle: (() => { const roll = noise(3); return (x: number, z: number) => Math.sin(x * 2.4 + z * 0.9) + Math.sin(z * 1.7 - x) > 1.15 ? mix('#e9eef6', '#ffffff', roll()) : x % 0.9 < 0.03 || z % 0.9 < 0.03 ? '#55585f' : mix('#777a82', '#858892', roll()) })(), strip: (() => { const roll = noise(4); return (x: number, z: number) => Math.sin(x * 1.3 + 1) + Math.sin(z * 2.6 + x * 0.6) > 0.95 ? mix('#e9eef6', '#ffffff', roll()) : x % 1.2 < 0.03 || z % 0.9 < 0.03 ? '#565961' : mix('#7f828b', '#8d909a', roll()) })(), lines: '#f2c53a', wall: '#9a4a38', edge: '#f4f7fc', gloss: 0.2, stencil: '#26262c', tint: [0.95, 0.99, 1.07], back: '#1a2030', sky: '#dfe9ff', ground: '#7a8098', lamp: '#ffe0b0', fill: 0.62 },
}
const glow = { glow: 1 }, METAL = { gloss: 0.8 }
function palm(s: Sculpt, x: number, z: number, h = 1.5) {
  for (let i = 0; i < 6; i++) s.tube(i % 2 ? '#a57a4c' : '#8f6539', 0.075 - i * 0.005, h / 6 + 0.01, x + Math.sin(i * 0.4) * 0.06, i * h / 6, z, { sides: 9 }, 0.085 - i * 0.005)
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; for (let k = 0; k < 4; k++) s.ball(k % 2 ? '#3f9a56' : '#57b36a', 0.16, x + Math.cos(a) * (0.12 + k * 0.14), h + 0.08 - k * k * 0.035, z + Math.sin(a) * (0.12 + k * 0.14), { gloss: 0.3, ry: -a, sides: 8 }, 1, 0.22, 0.5) } for (const k of [0, 2, 4]) s.ball('#6b4630', 0.06, x + Math.cos(k) * 0.09, h - 0.02, z + Math.sin(k) * 0.09)
}
const lantern = (s: Sculpt, x: number, z: number, y = 0.9, color = '#ff4a3c') => s.rod('#17151c', 0.02, [x, 0, z], [x, y + 0.34, z], METAL).ball(color, 0.17, x, y + 0.14, z, { glow: 0.9 }, 1, 1.15, 1).tube('#17151c', 0.09, 0.03, x, y - 0.06, z).tube('#17151c', 0.09, 0.03, x, y + 0.31, z)
const marigolds = (s: Sculpt, x: number, z: number) => { s.tube('#c8563a', 0.16, 0.22, x, 0, z, { gloss: 0.3 }, 0.21); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = Math.sqrt(i / 13) * 0.2; s.ball(i % 3 ? '#ff9d1e' : '#ffc23a', 0.075, x + Math.cos(a) * r, 0.3 - r * 0.3, z + Math.sin(a) * r, { gloss: 0.1, sides: 7 }) } }
const hydrant = (s: Sculpt, x: number, z: number) => s.tube('#d2342f', 0.1, 0.36, x, 0, z, { gloss: 0.5 }).ball('#d2342f', 0.11, x, 0.37, z, { gloss: 0.5 }).rod('#d2342f', 0.045, [x - 0.17, 0.24, z], [x + 0.17, 0.24, z], { gloss: 0.5 }).ball('#ffffff', 0.09, x, 0.45, z, {}, 1, 0.5, 1)
/** Paper flags from one side to the other of the aisle. */
const bunting = (s: Sculpt, z: number, wide: number, seed: number) => { const c = ['#ff4f8e', '#2fa8c8', '#ffb52e', '#6bbf4a', '#8a5cd0', '#ff6a3c']; for (let i = 0; i < 12; i++) { const t = (i + 0.5) / 12, x = -wide + t * wide * 2, y = 2.1 - Math.sin(t * Math.PI) * 0.35; s.box(c[(i + seed) % 6], wide / 6.6, 0.02, 0.24, x, y, z, { r: 0, rx: 0.5, ghost: true, glow: 0.25 }).box('#fff6e6', 0.05, 0.022, 0.05, x, y + 0.004, z, { r: 0, rx: 0.5, ry: 0.78, ghost: true, glow: 0.3 }) } }

/** What stands on the strip between two rows, `z` 0 at the rooms and growing towards the door. */
export function furnish(s: Sculpt, city: CityId, wide: number, near: number) {
  if (city === 'ibiza') for (const k of [-1, 1]) { palm(s, k * (wide - 0.35), near + 0.15, 1.45); s.box(k > 0 ? '#ff7a5c' : '#3fa8c8', 0.42, 0.02, 0.8, k * 4.35, 0.005, near + 0.1, { r: 0, ry: 0.2 }).box('#fff8ea', 0.1, 0.022, 0.8, k * 4.35, 0.006, near + 0.1, { r: 0, ry: 0.2 }) }
  if (city === 'berlin') for (const k of [-1, 1]) { neon(s, '#ff3b3b', [k * 0.98, 0.03, near - 0.6], [k * 0.98, 0.03, near + 0.7], 0.022, 0.8); s.tube('#6a6c72', 0.15, 1.0, k * (wide - 0.2), 0, near + 0.2, { gloss: 0.6 }).tube('#ffd24a', 0.155, 0.08, k * (wide - 0.2), 0.5, near + 0.2, { gloss: 0.4 }) }
  if (city === 'tokio') for (const k of [-1, 1]) { lantern(s, k * 1.15, near + 0.25, 0.75); s.box('#17151c', 0.3, 1.5, 0.12, k * (wide - 0.25), 0, near + 0.2, { r: 0.02 }); for (let i = 0; i < 4; i++) s.box(['#ff4fa0', '#8df0ff', '#fff06a', '#b58aff'][(i + (k > 0 ? 1 : 0)) % 4], 0.22, 0.26, 0.03, k * (wide - 0.25), 0.18 + i * 0.32, near + 0.27, { ...glow, pulse: 0.4, r: 0.01 }) }
  if (city === 'mexico') { bunting(s, near - 0.2, 1.35, 0); for (const k of [-1, 1]) { marigolds(s, k * 1.2, near + 0.3); marigolds(s, k * (wide - 0.3), near + 0.2); s.tube('#3f8a4a', 0.1, 0.6, k * (wide - 0.75), 0, near + 0.25, { gloss: 0.2 }).ball('#3f8a4a', 0.1, k * (wide - 0.75), 0.6, near + 0.25).rod('#3f8a4a', 0.05, [k * (wide - 0.75), 0.3, near + 0.25], [k * (wide - 0.55), 0.45, near + 0.25]) } }
  if (city === 'nuevayork') for (const k of [-1, 1]) { if (k > 0) hydrant(s, k * 1.2, near + 0.25); else s.rod('#26262c', 0.03, [k * 1.2, 0, near + 0.25], [k * 1.2, 1.25, near + 0.25], METAL).ball('#fff0c8', 0.13, k * 1.2, 1.35, near + 0.25, glow); for (let i = 0; i < 4; i++) s.ball('#ffffff', 0.22, k * (wide - 0.15 - i * 0.24), 0.02, near + 0.25 + (i % 2) * 0.05, { gloss: 0.1 }, 1.2, 0.5 + (i % 2) * 0.2, 0.8) }
  if (city === 'madrid') for (const k of [-1, 1]) plant(s, k * (wide - 0.25), near + 0.15, 0.95, '#c8714e')
}
const wheel = (s: Sculpt, x: number, z: number) => s.tube('#17151c', 0.2, 0.14, x, 0.2, z - 0.07, { rx: Math.PI / 2 })
/** Street, beach or station: what there is outside the door. `from` is the kerb. */
export function outside(s: Sculpt, city: CityId, wide: number, front: number) {
  const roll = dice(4), W = wide * 2 + 6, sheet = (paint: Paint, gloss = 0.2) => s.sheet(paint, [-wide - 3, -0.06, front + 6.6], [W, 0, 0], [0, 0, -6.6], 170, 66, { gloss })
  if (city === 'ibiza') {
    // Sand, foam and sea; the boat waits.
    sheet((x, z) => { const shore = 3.6 + Math.sin(x * 1.1) * 0.25; return z > shore ? mix('#ecd3a2', '#f4dfb6', roll()) : z > shore - 0.22 ? '#ffffff' : z > shore - 0.8 ? mix('#7fd8d8', '#93e2de', roll()) : Math.sin(x * 2 + z * 6) > 0.9 ? '#6cc4dc' : mix('#2f9cc4', '#3aa8cc', roll()) }, 0.5)
    s.group(3.1, 0, front + 4.1, 0.15, () => { s.box('#ffffff', 2.0, 0.3, 0.8, 0, 0, 0, { r: 0.12, gloss: 0.5, cell: 0.2 }).box('#d9ff6b', 2.02, 0.07, 0.82, 0, 0.2, 0, { r: 0.03 }).box('#c79a66', 1.5, 0.04, 0.5, -0.1, 0.3, 0).box('#ffffff', 0.5, 0.35, 0.5, 0.25, 0.3, 0, { r: 0.06 }).box('#2f6fa0', 0.06, 0.18, 0.44, -0.02, 0.42, 0) }); for (const x of [-3.6, -2.0]) { s.rod('#ffffff', 0.025, [x, 0, front + 1.7], [x, 1.2, front + 1.7]).lathe(x < -3 ? '#ff7a5c' : '#ffd24a', [[0.62, 0], [0.4, 0.14], [0.02, 0.24]], x, 1.05, front + 1.7, { sides: 12 }).box('#ffffff', 0.45, 0.08, 0.95, x + 0.6, 0.06, front + 1.8, { r: 0.03 }) } palm(s, 1.9, front + 1.6, 1.7); return
  }
  if (city === 'tokio' || city === 'berlin') {
    // The train stops at the door.
    const t = city === 'tokio', body = t ? '#e9eef2' : '#f2c21e', band = t ? '#3fc46a' : '#17151c'
    sheet((x, z) => z > 4.9 ? (z < 5.05 ? '#ffd24a' : x % 0.6 < 0.03 || z % 0.6 < 0.03 ? '#3a3a44' : '#5d5f6a') : z > 4.75 ? '#17181e' : x % 0.5 < 0.16 ? '#4a3c34' : Math.abs(z % 1.2 - 0.6) < 0.05 ? '#b8bcc8' : '#26272e', 0.4)
    s.group(0, -0.06, front + 2.5, 0, () => { s.box(body, W * 0.78, 1.0, 1.05, 0, 0.14, 0, { r: 0.1, gloss: 0.6, cell: 0.3 }).box(band, W * 0.78 + 0.01, 0.1, 1.07, 0, 0.3, 0, { r: 0.02, cell: 0.4 }); for (let i = 0; i < 11; i++) { const x = -5.6 + i * 1.12; s.box(i % 3 === 1 ? '#8a94a0' : '#fff0c0', i % 3 === 1 ? 0.5 : 0.72, i % 3 === 1 ? 0.8 : 0.34, 0.02, x, i % 3 === 1 ? 0.2 : 0.6, -0.54, i % 3 === 1 ? METAL : { glow: 0.8 }).box(t ? '#c9d0d8' : '#d8aa14', 0.6, 0.06, 0.6, x, 1.14, 0, { r: 0.02 }) } })
    if (t) for (const x of [-3.2, 3.2]) lantern(s, x, front + 1.0, 0.9); else for (const x of [-2.6, 2.6]) s.box('#1f5fb0', 0.5, 0.5, 0.08, x, 1.0, front + 1.0, { glow: 0.7, r: 0.02 }).box('#ffffff', 0.09, 0.32, 0.09, x - 0.11, 1.1, front + 1.0, glow).box('#ffffff', 0.09, 0.32, 0.09, x + 0.11, 1.1, front + 1.0, glow).box('#ffffff', 0.3, 0.09, 0.09, x, 1.08, front + 1.0, glow).rod('#8b8796', 0.03, [x, 0, front + 1.0], [x, 1.0, front + 1.0], METAL); return
  }
  const snow = city === 'nuevayork', mex = city === 'mexico'
  sheet((x, z) => { const kerb = z > 4.9 && z < 5, walk = z > 5; if (snow && (Math.sin(x * 1.3) + Math.sin(z * 2.2 + x * 0.5) > (walk ? 0.7 : 1.35))) return mix('#e6ecf5', '#ffffff', roll()); return kerb ? '#c9c5ba' : walk ? mex ? (Math.floor(x / 0.5) + Math.floor(z / 0.5)) % 2 ? '#c9714a' : '#b8603c' : x % 0.5 < 0.04 || z % 0.5 < 0.04 ? '#3a3a40' : '#5a5a60' : z < 1.42 && z > 1.3 ? '#8a8a90' : Math.abs(z - 2.9) < 0.05 && x % 1 < 0.55 ? snow ? '#f2c53a' : '#f3f0e8' : mix(mex ? '#3a3034' : '#1c1c20', mex ? '#463a3e' : '#28282d', roll()) })
  if (snow || mex) {
    // Yellow cab, or a pink and white one.
    const color = snow ? '#f2c21e' : '#ff5fa0'; s.group(3.2, -0.06, front + 2.1, 0, () => { s.box(color, 2.1, 0.42, 0.95, 0, 0.18, 0, { r: 0.1, gloss: 0.6, cell: 0.2 }).box(mex ? '#ffffff' : color, 1.1, 0.34, 0.82, 0.1, 0.56, 0, { r: 0.1, gloss: 0.6 }).box('#17151c', 1.12, 0.2, 0.7, 0.1, 0.62, 0, { r: 0.03 }).box('#fff0c8', 0.36, 0.13, 0.2, 0.1, 0.9, 0, { glow: 0.9, r: 0.02 }); for (const x of [-0.7, 0.7]) for (const z of [-0.45, 0.45]) wheel(s, x, z); if (snow) { for (let i = 0; i < 9; i++) s.box(i % 2 ? '#17151c' : '#ffffff', 0.12, 0.07, 0.97, -0.5 + i * 0.12, 0.38, 0, { r: 0 }); s.ball('#ffffff', 0.3, -0.75, 0.6, 0, {}, 1, 0.25, 1.2) } })
    if (mex) { bunting(s, front + 0.9, 4.6, 2); marigolds(s, -1.6, front + 0.95); marigolds(s, 1.6, front + 0.95); for (let i = 0; i < 5; i++) s.ball('#e9e0cc', 0.1, -3.4 + i * 0.35, 0.05, front + 1.0).box('#17151c', 0.03, 0.03, 0.02, -3.43 + i * 0.35, 0.07, front + 1.1).box('#17151c', 0.03, 0.03, 0.02, -3.37 + i * 0.35, 0.07, front + 1.1) }
    else for (const x of [-3.6, -2.7]) s.ball('#ffffff', 0.3, x, 0.16, front + 1.2).ball('#ffffff', 0.21, x, 0.55, front + 1.2).ball('#ffffff', 0.15, x, 0.83, front + 1.2).lathe('#ff8a2c', [[0.03, 0], [0.002, 0.14]], x, 0.83, front + 1.33, { rx: Math.PI / 2 })
    return
  }
  // Madrid: the lime van that takes the place on tour.
  s.group(3.4, -0.06, front + 2.1, 0, () => { s.box('#d9ff6b', 2.3, 0.95, 1.05, 0.2, 0.16, 0, { r: 0.08, gloss: 0.4, cell: 0.2 }).box('#d9ff6b', 0.7, 0.55, 1.0, -1.25, 0.16, 0, { r: 0.08, gloss: 0.4 }).box('#17151c', 0.06, 0.36, 0.86, -0.97, 0.66, 0, { rz: -0.3 }); for (const x of [-1.1, 0.95]) for (const z of [-0.5, 0.5]) wheel(s, x, z); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s.ring('#17151c', 0.11, 0.025, 0.3 + Math.sin(a) * 0.22, 1.12, Math.cos(a) * 0.22, { sides: 14 }) } s.tube('#17151c', 0.09, 0.02, 0.3, 1.11, 0) })
}

/** Two things of each city that every room has: one on the floor and one on the wall, centred on their own spot. */
export const SOUVENIRS: Record<CityId, readonly [(s: Sculpt) => void, (s: Sculpt) => void]> = {
  madrid: [s => plant(s, 0, 0, 0.75, '#c8714e'), s => { s.box('#f3f0e8', 0.62, 0.42, 0.04, 0, 0, 0, { r: 0.01 }).box('#d9ff6b', 0.52, 0.32, 0.05, 0, 0.05, 0.005, { r: 0 }); for (let i = 0; i < 6; i++) s.tube('#17151c', 0.045, 0.012, Math.cos(i * Math.PI / 3) * 0.07, 0.21 + Math.sin(i * Math.PI / 3) * 0.07, 0.03, { rx: Math.PI / 2 }) }],
  ibiza: [s => { s.tube('#fff8ea', 0.17, 0.26, 0, 0, 0, { gloss: 0.3 }, 0.21); for (let i = 0; i < 9; i++) { const a = i * 2.4; s.ball(i % 2 ? '#3f9a56' : '#57b36a', 0.1, Math.cos(a) * 0.13, 0.36 + (i % 3) * 0.09, Math.sin(a) * 0.13, { gloss: 0.3, ry: -a, sides: 8 }, 1.4, 0.4, 0.7) } s.ball('#ff5a8c', 0.07, 0.05, 0.62, 0.05).ball('#ff5a8c', 0.06, -0.09, 0.52, 0.09) }, s => { s.box('#fff8ea', 0.2, 0.95, 0.05, 0, -0.25, 0, { r: 0.09 }).box('#3fa8c8', 0.21, 0.14, 0.055, 0, 0.1, 0, { r: 0.01 }).box('#ff7a5c', 0.21, 0.07, 0.055, 0, 0.27, 0, { r: 0.01 }) }],
  berlin: [s => { s.tube('#6a6c72', 0.15, 0.62, 0, 0, 0, { gloss: 0.6 }).tube('#ffd24a', 0.156, 0.08, 0, 0.32, 0, { gloss: 0.4 }) }, s => neon(s, '#ff3b3b', [-0.42, 0.1, 0.05], [0.42, 0.1, 0.05], 0.025, 0.9)],
  tokio: [s => lantern(s, 0, 0, 0.5), s => { s.box('#17151c', 0.3, 0.9, 0.08, 0, -0.25, 0, { r: 0.02 }); for (let i = 0; i < 3; i++) s.box(['#ff4fa0', '#8df0ff', '#fff06a'][i], 0.22, 0.22, 0.03, 0, -0.18 + i * 0.27, 0.05, { ...glow, pulse: 0.4, r: 0.01 }) }],
  mexico: [s => marigolds(s, 0, 0), s => { const c = ['#ff4f8e', '#2fa8c8', '#ffb52e', '#6bbf4a', '#8a5cd0']; for (let i = 0; i < 5; i++) s.box(c[i], 0.2, 0.24, 0.02, -0.46 + i * 0.23, 0.12 - Math.sin((i + 0.5) / 5 * Math.PI) * 0.1, 0.02, { r: 0, glow: 0.25 }) }],
  nuevayork: [s => hydrant(s, 0, 0), s => s.box('#2f7a4a', 0.78, 0.24, 0.04, 0, 0, 0, { r: 0.03 }).box('#ffffff', 0.5, 0.05, 0.05, 0, 0.1, 0.005, { r: 0.01 })],
}
