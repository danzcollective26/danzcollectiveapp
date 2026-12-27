/** The four rooms that only EL LOCAL has: shop, radio, arcade and live stage. Same measures as the others. */
import { BACK, crate, METAL, neon, PLASTIC, screen, shell, speaker, table, tiles, vinyl, warm, WOOD, X0, planks, type Maker } from '../edificio/rooms.ts'
import { type Sculpt } from '../edificio/sculpt.ts'

const RACK = ['#d9ff6b', '#f3f0e8', '#17151c', '#ff789f', '#ba9efa', '#8dd8c8']
/** Flight case: black panels, metal edges and wheels. The furniture of somebody who is always about to leave. */
export function flight(s: Sculpt, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0, wheels = true) {
  s.group(x, y, z, ry, () => {
    const b = wheels ? 0.09 : 0; if (wheels) for (const i of [-1, 1]) for (const k of [-1, 1]) s.ball('#8b8796', 0.05, i * (w / 2 - 0.1), 0.05, k * (d / 2 - 0.09), PLASTIC)
    s.box('#201f25', w, h, d, 0, b, 0, { gloss: 0.3, r: 0.012, cell: 0.2 }); for (const i of [-1, 1]) for (const k of [-1, 1]) s.box('#d8d3e2', 0.035, h + 0.01, 0.035, i * (w / 2 - 0.008), b - 0.005, k * (d / 2 - 0.008), { ...METAL, r: 0.006, ghost: true })
    for (const t of [0, h - 0.03]) { s.box('#d8d3e2', w + 0.012, 0.03, 0.03, 0, b + t, d / 2 - 0.006, { ...METAL, r: 0.005, ghost: true }).box('#d8d3e2', w + 0.012, 0.03, 0.03, 0, b + t, -d / 2 + 0.006, { ...METAL, r: 0.005, ghost: true }) }
    s.box('#d8d3e2', 0.12, 0.09, 0.02, 0, b + h * 0.45, d / 2 + 0.006, { ...METAL, r: 0.01, ghost: true })
  })
}
function rail(s: Sculpt, x: number, z: number, ry: number, n: number, w = 1.3) {
  s.group(x, 0, z, ry, () => { for (const k of [-1, 1]) s.rod('#d8d3e2', 0.022, [k * w / 2, 0, 0], [k * w / 2, 1.12, 0], METAL).rod('#d8d3e2', 0.02, [k * w / 2, 0.02, -0.2], [k * w / 2, 0.02, 0.2], METAL); s.rod('#d8d3e2', 0.02, [-w / 2, 1.12, 0], [w / 2, 1.12, 0], METAL); for (let i = 0; i < n; i++) s.box(RACK[(i * 5) % 6], 0.05, 0.52, 0.36, -w / 2 + 0.12 + i * (w - 0.24) / (n - 1), 0.54, 0, { gloss: 0.06, r: 0.02 }) })
}
function mic(s: Sculpt, x: number, y: number, z: number, h = 0.3, lean = 0.12) { s.tube('#23202b', 0.09, 0.02, x, y, z, METAL).rod('#8b8796', 0.012, [x, y, z], [x, y + h, z + lean], METAL).ball('#f3f0e8', 0.055, x, y + h + 0.03, z + lean, { gloss: 0.5 }) }
function cabinet(s: Sculpt, x: number, z: number, ry: number, color: string, glow: string) {
  s.group(x, 0, z, ry, () => { s.box(color, 0.62, 0.78, 0.6, 0, 0, 0, { gloss: 0.4, r: 0.03, cell: 0.2 }).box(color, 0.62, 0.62, 0.36, 0, 0.78, -0.12, { gloss: 0.4, r: 0.03, cell: 0.2 }).box('#121014', 0.52, 0.42, 0.03, 0, 0.86, 0.07, { rx: -0.2, r: 0 }).box(glow, 0.44, 0.34, 0.02, 0, 0.9, 0.095, { rx: -0.2, glow: 0.9, pulse: 0.6, r: 0 }).box('#f3f0e8', 0.6, 0.15, 0.08, 0, 1.32, 0.07, { glow: 0.7, r: 0.01 }).box('#17151c', 0.58, 0.05, 0.26, 0, 0.78, 0.17, { rx: 0.15, r: 0.01 }).rod('#d8d3e2', 0.014, [-0.14, 0.82, 0.18], [-0.14, 0.94, 0.2], METAL).ball('#ff5b4a', 0.035, -0.14, 0.95, 0.2, PLASTIC); for (let i = 0; i < 3; i++) s.tube(RACK[i], 0.028, 0.03, 0.04 + i * 0.08, 0.82, 0.2, PLASTIC) })
}
const tienda: Maker = (s, stage) => {
  shell(s, planks('#d9cfbd', '#c9bca6', '#a89a84', 0.36), (x, y) => y > 1.5 ? '#efe9dc' : x % 0.42 < 0.03 ? '#b9b0a0' : '#dcd4c5', () => '#d5ccbc', '#4a4452', 0.4, '#3fe08f')
  flight(s, -0.95, 0, -1.55, 1.7, 0.5, 0.5); s.box('#c98a54', 1.8, 0.05, 0.58, -0.95, 0.59, -1.55, WOOD); screen(s, 0.36, 0.26, -1.45, 0.64, -1.55, '#3fe08f', 0.2, true); for (let i = 0; i < 4; i++) s.box(RACK[i], 0.32, 0.045, 0.26, -0.5, 0.64 + i * 0.045, -1.5, { r: 0.012, ry: i * 0.07 })
  s.box('#f3f0e8', 0.2, 0.26, 0.1, -1.0, 0.64, -1.45, { r: 0.01 }).ring('#17151c', 0.05, 0.008, -1.0, 0.92, -1.45, { rx: Math.PI / 2 })
  rail(s, 1.25, -2.35, 0, 9, 1.7); for (let i = 0; i < 3; i++) { s.box('#f3f0e8', 0.5, 0.03, 0.26, -1.75 + i * 0.75, 1.15, BACK + 0.15, { r: 0.005 }); s.box(RACK[(i * 2) % 6], 0.3, 0.16, 0.14, -1.75 + i * 0.75, 1.18, BACK + 0.15, { r: 0.05, gloss: 0.4 }) }
  if (stage >= 1) { for (const x of [1.65, 2.25]) s.rod('#d8d3e2', 0.022, [x, 0, -1.05], [x, 1.7, -1.05], METAL); s.rod('#d8d3e2', 0.02, [1.65, 1.7, -1.05], [2.25, 1.7, -1.05], METAL); for (let i = 0; i < 6; i++) s.box(i % 2 ? '#3fe08f' : '#2fb873', 0.1, 1.45, 0.07, 1.72 + i * 0.095, 0.2, -1.05 + (i % 2) * 0.03, { r: 0.03, gloss: 0.05 }) } else crate(s, 1.85, 0, -1.25, 0.5)
  if (stage >= 2) for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) s.box(RACK[(i + r * 2) % 6], 0.27, 0.3, 0.03, -1.9 + i * 0.32, 0.45 + r * 0.36, BACK + 0.05, { r: 0.01 }).box('#17151c', 0.1, 0.1, 0.01, -1.9 + i * 0.32, 0.55 + r * 0.36, BACK + 0.07, { r: 0.03 })
  if (stage >= 3) { s.tube('#17151c', 0.42, 0.1, 0.35, 0, -2.3, METAL).tube('#3fe08f', 0.44, 0.03, 0.35, 0.1, -2.3, { glow: 1 }); s.rod('#d8d3e2', 0.02, [0.35, 0.1, -2.3], [0.35, 1.3, -2.3], METAL); s.box('#d9ff6b', 0.5, 0.5, 0.16, 0.35, 0.65, -2.3, { r: 0.06 }).box('#d9ff6b', 0.8, 0.18, 0.14, 0.35, 0.97, -2.3, { r: 0.05 }).tube('#17151c', 0.09, 0.02, 0.35, 0.9, -2.21, { rx: Math.PI / 2 }) }
  return { lamps: [warm(-0.9, -1.1, 4), warm(1.1, -1.3, 3.8)], sky: '#e6f4ea', ground: '#8a7a68', fill: 0.42 }
}
const radio: Maker = (s, stage) => {
  // Acoustic foam: wedges that catch the light on one side.
  shell(s, tiles('#8a8088', '#a0949c', 0.58), (x, y) => (Math.floor(x / 0.3) + Math.floor(y / 0.3)) % 2 ? (x % 0.1 < 0.05 ? '#c9594c' : '#ff8a7a') : (y % 0.1 < 0.05 ? '#c9594c' : '#ff8a7a'), (x, y) => (Math.floor(x / 0.3) + Math.floor(y / 0.3)) % 2 ? '#e06a5c' : '#c9594c', '#17151c', 0.3, '#ff5b4a')
  s.tube('#f0e4d2', 0.72, 0.07, -0.55, 0.55, -1.75, { ...WOOD, sides: 30, cell: 0.2 }).tube('#17151c', 0.12, 0.55, -0.55, 0, -1.75, METAL).tube('#17151c', 0.4, 0.03, -0.55, 0, -1.75, METAL)
  mic(s, -0.75, 0.62, -1.75, 0.34, -0.1); s.box('#17151c', 0.42, 0.05, 0.26, -0.3, 0.62, -1.8, { ry: -0.3, r: 0.01 }); for (let i = 0; i < 6; i++) s.box(RACK[i % 6], 0.035, 0.02, 0.09, -0.45 + i * 0.06, 0.67, -1.8, { glow: 0.5, r: 0 })
  s.box('#ff3b57', 0.62, 0.2, 0.08, 1.45, 1.55, BACK + 0.06, { glow: 1, r: 0.02 }); s.group(1.55, 0, -2.6, 0, () => table(s, '#f0e4d2', 1.1, 0.5)); screen(s, 0.5, 0.34, 1.3, 0.62, -2.65, '#ff5b4a'); vinyl(s, 1.82, 0.63, -2.6, 0.17, '#d9ff6b')
  s.tube('#23202b', 0.17, 0.05, 0.35, 0.4, -1.35, { r: 0.02 }).tube('#8b8796', 0.03, 0.4, 0.35, 0, -1.35, METAL)
  if (stage >= 1) { mic(s, -0.25, 0.62, -1.45, 0.3, 0.05); s.tube('#23202b', 0.17, 0.05, -1.55, 0.4, -1.35, { r: 0.02 }).tube('#8b8796', 0.03, 0.4, -1.55, 0, -1.35, METAL) }
  if (stage >= 2) { for (const x of [0.75, 2.2]) s.box('#f0e4d2', 0.07, 1.6, 0.07, x, 0, -1.95, { r: 0.01 }); s.box('#f0e4d2', 1.5, 0.07, 0.07, 1.47, 1.6, -1.95, { r: 0.01 }).box('#f0e4d2', 1.5, 0.6, 0.05, 1.47, 0, -1.95, { r: 0.01 }); for (let i = 0; i < 4; i++) s.box('#dff6ff', 0.02, 0.6, 0.02, 0.95 + i * 0.32, 0.8, -1.94, { rz: 0.4, r: 0, ghost: true, glow: 0.6 }); speaker(s, -2.0, 0.0, -2.8, 0.9, 0.4, '#ff5b4a') }
  if (stage >= 3) { s.group(-1.35, 0, -2.85, 0, () => { for (const k of [-1, 1]) s.rod('#f3f0e8', 0.026, [k * 0.26, 0, 0], [0, 1.95, 0], METAL); for (let i = 1; i < 6; i++) s.rod('#f3f0e8', 0.016, [-0.26 * (1 - i / 6.6), i * 0.3, 0], [0.26 * (1 - i / 6.6), i * 0.3 + 0.1, 0], METAL); s.ball('#ff3b57', 0.08, 0, 1.98, 0, { glow: 1, pulse: 1 }); for (const r of [0.2, 0.34]) s.ring('#ff5b4a', r, 0.018, 0, 1.98, 0.02, { rx: Math.PI / 2, glow: 1, pulse: 0.8 }) }) }
  return { lamps: [warm(-0.6, -1.2, 4.2), warm(1.3, -1.5, 3.6)], sky: '#ffd9cf', ground: '#6a4038', fill: 0.42 }
}
const arcade: Maker = (s, stage) => {
  shell(s, (x, z) => { const u = x % 0.94, v = z % 0.8; return Math.abs(u - v) < 0.07 ? '#8fb4ff' : Math.hypot(u - 0.7, v - 0.2) < 0.08 ? '#f3f0e8' : '#2a2c42' }, (x, y) => y > 1.55 ? '#5c93ff' : Math.floor(x / 0.235) % 2 ? '#30365a' : '#39406a', (_, y) => y > 1.55 ? '#5c93ff' : '#30365a', '#17151c', 0.5, '#5c93ff')
  cabinet(s, -1.85, -2.7, 0, '#5c93ff', '#d9ff6b'); cabinet(s, -1.1, -2.75, 0, '#f3f0e8', '#ff789f')
  flight(s, 0.1, 0, -1.7, 1.2, 0.48, 0.5); s.box('#f3f0e8', 1.3, 0.05, 0.56, 0.1, 0.57, -1.7, WOOD); for (let i = 0; i < 9; i++) s.tube('#ffd24a', 0.055, 0.018, -0.3 + (i % 3) * 0.09, 0.62 + Math.floor(i / 3) * 0.019, -1.65, METAL); s.box('#5c93ff', 0.24, 0.05, 0.16, 0.3, 0.62, -1.65, { r: 0.02, ry: 0.3 }).cable('#17151c', 0.012, [0.3, 0.64, -1.7], [0.62, 0.6, -1.85], 0.02)
  if (stage >= 1) s.group(1.75, 0, -2.1, -0.15, () => { for (const x of [-0.24, 0.24]) for (const z of [-0.5, 0.5]) s.rod('#d8d3e2', 0.025, [x, 0, z], [x, 0.55, z], METAL); s.box('#ff789f', 0.6, 0.16, 1.2, 0, 0.55, 0, { rx: 0.09, r: 0.02, cell: 0.2 }).box('#121014', 0.5, 0.02, 1.08, 0, 0.72, 0, { rx: 0.09, r: 0 }).box('#ff789f', 0.6, 0.6, 0.14, 0, 0.7, -0.6, { r: 0.02 }).box('#f3f0e8', 0.5, 0.44, 0.03, 0, 0.8, -0.52, { glow: 0.8, pulse: 0.5, r: 0 }); for (let i = 0; i < 5; i++) s.ball(RACK[i], 0.05, -0.16 + (i * 0.37) % 0.34, 0.76, -0.35 + i * 0.13, { glow: 0.8, pulse: 1 }) }); else crate(s, 1.8, 0, -2.5, 0.55)
  if (stage >= 2) { for (let x = 0; x < 3; x++) for (let z = 0; z < 2; z++) s.box((x + z) % 2 ? '#d9ff6b' : '#ba9efa', 0.4, 0.05, 0.4, -1.9 + x * 0.42, 0, -1.65 + z * 0.42, { glow: 0.75, pulse: 0.9, r: 0.01 }); s.rod('#d8d3e2', 0.03, [-2.1, 0, -1.85], [-2.1, 0.8, -1.85], METAL).rod('#d8d3e2', 0.03, [-1.1, 0, -1.85], [-1.1, 0.8, -1.85], METAL).rod('#d8d3e2', 0.03, [-2.1, 0.8, -1.85], [-1.1, 0.8, -1.85], METAL) }
  if (stage >= 3) { cabinet(s, -0.35, -2.75, 0, '#ffd24a', '#5c93ff'); cabinet(s, 0.4, -2.75, 0, '#ff5b4a', '#f3f0e8'); cabinet(s, 1.1, -2.8, 0, '#ba9efa', '#d9ff6b') }
  return { lamps: [warm(-1.1, -1.4, 3.8), warm(1.1, -1.2, 4)], sky: '#d5e0ff', ground: '#3a4068', fill: 0.42 }
}
const sala: Maker = (s, stage) => {
  shell(s, planks('#3a3238', '#463c44', '#241f25', 0.24), (x) => 0.5 + 0.5 * Math.sin(x * 21) > 0.62 ? '#ff9ad5' : 0.5 + 0.5 * Math.sin(x * 21) > 0.2 ? '#e08abb' : '#8a4670', x => Math.sin(x * 21) > 0 ? '#e08abb' : '#8a4670', '#17151c', 0.35, '#ff9ad5')
  s.box('#e8c49a', 3.6, 0.28, 1.5, -0.2, 0, -2.4, { ...WOOD, cell: 0.2 }).box('#17151c', 3.62, 0.2, 0.03, -0.2, 0.02, -1.64, { r: 0 }); for (let i = 0; i < 8; i++) s.ball('#fff3d0', 0.045, -1.85 + i * 0.47, 0.15, -1.62, { glow: 1, pulse: 0.6 })
  // Keyboard of Tomy, the one who makes the music.
  s.group(-0.2, 0.28, -2.05, 0, () => { for (const k of [-1, 1]) s.rod('#8b8796', 0.02, [-0.4, 0, k * 0.12], [0.4, 0.5, -k * 0.12], METAL); s.box('#17151c', 1.15, 0.09, 0.3, 0, 0.5, 0, { r: 0.015 }); for (let i = 0; i < 14; i++) s.box('#f3f0e8', 0.066, 0.02, 0.17, -0.5 + i * 0.077, 0.59, 0.05, { r: 0.004 }) }); mic(s, 0.55, 0.28, -1.85, 0.85, -0.05)
  if (stage >= 1) s.group(1.1, 0.28, -2.65, -0.2, () => { s.tube('#ff789f', 0.26, 0.3, 0, 0.03, 0.05, { rx: Math.PI / 2, gloss: 0.6 }).tube('#f3f0e8', 0.24, 0.02, 0, 0.27, 0.2, { rx: Math.PI / 2 }); for (const [x, y, r] of [[-0.3, 0.5, 0.14], [0.28, 0.5, 0.14], [0.45, 0.28, 0.17]]) s.tube('#ff789f', r, 0.15, x, y, 0, { gloss: 0.6 }).tube('#f3f0e8', r - 0.01, 0.01, x, y + 0.15, 0); for (const x of [-0.5, 0.55]) s.rod('#d8d3e2', 0.012, [x, 0, -0.1], [x, 0.85, -0.1], METAL).tube('#ffd24a', 0.2, 0.012, x, 0.85, -0.1, { rz: 0.15, gloss: 1 }) })
  if (stage >= 2) for (const x of [-2.0, 2.02]) { speaker(s, x, 0, -1.7, 0.75, 0, '#ff9ad5'); speaker(s, x, 0.76, -1.7, 0.62, 0, '#ff9ad5') }
  if (stage >= 3) { s.rod('#d8d3e2', 0.03, [-2.1, 1.92, -1.6], [1.8, 1.92, -1.6], METAL).rod('#d8d3e2', 0.03, [-2.1, 1.75, -1.6], [1.8, 1.75, -1.6], METAL); for (let i = 0; i < 5; i++) s.lathe('#23202b', [[0.13, 0], [0.09, 0.16], [0, 0.18]], -1.7 + i * 0.78, 1.55, -1.55, METAL).ball(RACK[i % 6], 0.09, -1.7 + i * 0.78, 1.55, -1.55, { glow: 1, pulse: 1 }) } else neon(s, '#ff9ad5', [X0 + 0.3, 1.7, BACK + 0.08], [1.9, 1.7, BACK + 0.08])
  return { lamps: [warm(-1.0, -1.3, 4.4), warm(1.0, -1.3, 4.2)], sky: '#ffdcf0', ground: '#6a4058', fill: 0.42 }
}
export const NEW_ROOMS = { tienda, radio, arcade, sala } as const
