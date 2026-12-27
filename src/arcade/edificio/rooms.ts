/**
 * The rooms of the building, piece by piece. A room is 4.7 wide, 2.75 high and 3.2 deep, open at the
 * front (z = 0); the lift runs at its right. `stage` 0–3 is how much of it has been paid for.
 */
import type { CastId, FloorId } from './floors.ts'
import { bake, type Baked, type Lamp, type Mood } from './bake.ts'
import { dice, mix, Sculpt, type Finish, type V3 } from './sculpt.ts'

export const ROOM = { w: 4.7, h: 2.75, d: 3.2, slab: 0.3, lift: 1.05 } as const
export const PITCH = ROOM.h + ROOM.slab
export const X0 = -ROOM.w / 2, X1 = ROOM.w / 2, BACK = -ROOM.d
/** For the single-floor version (src/arcade/hotel): low walls, seen from above, without slab, lift or ceiling. */
let flat = false
/** Paint chosen by the player: replaces the colours of the walls or of the floor. */
export type Cover = { wall?: Paint; floor?: Paint }
let cover: Cover = {}
const LOW = 1.98
export const LIFT_X = X1 + 0.1 + ROOM.lift / 2
export type PartId = FloorId | 'tejado' | 'calle'

/** What somebody does in a room when there is no DROP. */
export type Act = 'desk' | 'decks' | 'sing' | 'film' | 'stand' | 'carry' | 'drink' | 'dance' | 'walk' | 'haul' | 'hold' | 'sleep'
export type Staff = { id: CastId; x: number; z: number; ry?: number; act: Act; from: number; /** Height of the feet. */ y?: number }
export const STAFF: Record<FloorId, readonly Staff[]> = {
  envios: [{ id: 'baul', x: -0.2, z: -0.75, act: 'carry', from: 0 }, { id: 'mono', x: -1.95, z: -0.4, ry: 0.35, act: 'stand', from: 1 }],
  musica: [{ id: 'luitzmi', x: -1.05, z: -2.05, ry: 0.1, y: 0.15, act: 'decks', from: 0 }, { id: 'chicharro', x: 0.72, z: -1.6, ry: -0.35, act: 'sing', from: 1 }],
  moda: [{ id: 'roncero', x: -1.25, z: -1.85, ry: 0.15, y: 0.13, act: 'desk', from: 0 }, { id: 'juanfran', x: 0.7, z: -1.95, ry: -0.1, y: 0.13, act: 'desk', from: 1 }],
  video: [{ id: 'cosa', x: -1.4, z: -1.95, ry: 0.2, y: 0.13, act: 'desk', from: 0 }, { id: 'alpi', x: 0.15, z: -0.95, ry: 1.9, act: 'film', from: 1 }],
  primos: [{ id: 'mike', x: -0.35, z: -1.95, ry: 0, y: 0.13, act: 'desk', from: 0 }, { id: 'jokano', x: 1.15, z: -1.25, ry: -0.5, act: 'stand', from: 1 }],
  sello: [{ id: 'leon', x: -0.75, z: -2.15, ry: 0.1, y: 0.13, act: 'desk', from: 0 }, { id: 'tomy', x: 1.35, z: -1.45, ry: -0.6, act: 'stand', from: 1 }],
  azotea: [{ id: 'crowd0', x: -0.9, z: -1.05, ry: 0.4, act: 'dance', from: 0 }, { id: 'crowd1', x: 0.25, z: -0.75, ry: -0.3, act: 'dance', from: 0 }, { id: 'luitzmi', x: 0, z: -2.62, y: 0.28, act: 'decks', from: 0 }, { id: 'amanda', x: -1.72, z: -2.15, ry: 0.45, act: 'drink', from: 1 }, { id: 'crowd2', x: 1.2, z: -1.2, ry: -0.6, act: 'dance', from: 2 }, { id: 'crowd0', x: 0.55, z: -1.5, ry: 0.2, act: 'dance', from: 3 }],
}
/** Flat artwork: neon words, posters and the real shirts. */
export type Decal = { art: string; x: number; y: number; z: number; w: number; h: number; ry?: number; rx?: number; /** Neon shines by itself. */ neon?: boolean; from?: number }
export const DECALS: Partial<Record<PartId, readonly Decal[]>> = {
  envios: [{ art: 'lista', x: -1.72, y: 1.5, z: BACK + 0.05, w: 0.5, h: 0.66 }, { art: 'fragil', x: 0.62, y: 1.72, z: BACK + 0.05, w: 0.9, h: 0.34 }],
  musica: [{ art: 'onair', x: 1.62, y: 1.72, z: BACK + 0.09, w: 0.98, h: 0.4, neon: true }, { art: 'cartel-noche', x: X0 + 0.03, y: 1.35, z: -0.75, w: 0.62, h: 0.9, ry: Math.PI / 2 }],
  moda: [{ art: 'moda', x: -1.3, y: 1.56, z: BACK + 0.06, w: 1.25, h: 0.42, neon: true }, { art: 'tee-tracks', x: 1.72, y: 1.38, z: BACK + 0.12, w: 0.86, h: 0.86, from: 0 }, { art: 'cartel-rosa', x: X0 + 0.03, y: 1.35, z: -0.8, w: 0.62, h: 0.9, ry: Math.PI / 2 }, { art: 'tee-club', x: 0.98, y: 1.38, z: BACK + 0.12, w: 0.86, h: 0.86, from: 3 }, { art: 'tee-disco', x: 0.24, y: 1.38, z: BACK + 0.12, w: 0.86, h: 0.86, from: 3 }],
  video: [{ art: 'rec', x: -1.45, y: 1.74, z: BACK + 0.06, w: 0.82, h: 0.38, neon: true }, { art: 'cartel-cine', x: X0 + 0.03, y: 1.35, z: -0.8, w: 0.62, h: 0.9, ry: Math.PI / 2 }],
  primos: [{ art: 'primos', x: 0.98, y: 1.72, z: BACK + 0.06, w: 1.5, h: 0.42, neon: true }, { art: 'cartel-plano', x: X0 + 0.03, y: 1.35, z: -0.8, w: 0.62, h: 0.9, ry: Math.PI / 2 }],
  sello: [{ art: 'sello', x: 0.16, y: 1.74, z: BACK + 0.1, w: 1.05, h: 0.37, neon: true }, { art: 'cartel-disco', x: X0 + 0.03, y: 1.35, z: -0.8, w: 0.62, h: 0.9, ry: Math.PI / 2 }],
  tejado: [{ art: 'danz', x: 0, y: 1.02, z: -1.98, w: 3.1, h: 1.02, neon: true }],
  azotea: [{ art: 'flor', x: 0, y: 2.55, z: -3.02, w: 1.5, h: 1.5, neon: true }],
}

export const METAL: Finish = { gloss: 0.7 }, WOOD: Finish = { gloss: 0.3, r: 0.025 }, PLASTIC: Finish = { gloss: 0.5 }

/* ---------- pieces used in several rooms ---------- */
export function table(s: Sculpt, color: string, w: number, d: number, h = 0.62, legs = '#2a2630') {
  s.box(color, w, 0.07, d, 0, h - 0.07, 0, { ...WOOD, r: 0.03, cell: 0.16 })
  for (const x of [-1, 1]) for (const z of [-1, 1]) s.box(legs, 0.06, h - 0.07, 0.06, x * (w / 2 - 0.08), 0, z * (d / 2 - 0.08), { gloss: 0.4, r: 0.012 })
}
export function screen(s: Sculpt, w: number, h: number, x: number, y: number, z: number, color: string, ry = 0, back = false) {
  s.group(x, y, z, ry, () => {
    s.box('#1b1922', w, h, 0.05, 0, 0.09, 0, { gloss: 0.5, r: 0.02 }).box('#2b2833', 0.05, 0.12, 0.04, 0, 0, -0.02).box('#2b2833', w * 0.45, 0.02, 0.16, 0, 0, 0)
    // Seen from behind there is a small flower-like mark; from the front, moving colour.
    if (back) s.box(color, 0.07, 0.07, 0.012, 0, 0.05 + h / 2, 0.028, { glow: 0.7, r: 0.02 })
    else { s.box(mix(color, '#101018', 0.72), w - 0.05, h - 0.05, 0.012, 0, 0.115, 0.024, { glow: 0.55, r: 0 }); const n = Math.max(3, Math.round(w / 0.09)); for (let i = 0; i < n; i++) s.box(i % 3 ? color : '#ffffff', (w - 0.12) / n * 0.62, 0.03 + (h - 0.16) * (0.3 + 0.7 * Math.abs(Math.sin(i * 1.9 + w * 9))) * 0.8, 0.012, -w / 2 + 0.06 + (i + 0.5) * (w - 0.12) / n, 0.14, 0.032, { glow: 0.85, pulse: 0.8, r: 0 }) }
  })
}
export function speaker(s: Sculpt, x: number, y: number, z: number, h: number, ry = 0, cone = '#f1ede4', body = '#1f1c27') {
  s.group(x, y, z, ry, () => {
    const w = h * 0.6
    s.box(body, w, h, w * 0.9, 0, 0, 0, { gloss: 0.35, r: 0.03, cell: 0.2 })
    for (const [cy, r] of [[h * 0.33, w * 0.36], [h * 0.76, w * 0.2]]) s.tube('#0f0d14', r, 0.03, 0, cy, w * 0.45, { rx: Math.PI / 2, ghost: true }).ring('#8b8796', r, 0.012, 0, cy + 0.015, w * 0.45 + 0.02, { rx: Math.PI / 2, gloss: 0.9 }).ball(cone, r * 0.72, 0, cy + 0.015, w * 0.45, { gloss: 0.3, pulse: 1 }, 1, 1, 0.35)
  })
}
export function plant(s: Sculpt, x: number, z: number, size = 1, pot = '#e8e1d2', y = 0) {
  s.group(x, y, z, x * 3, () => {
    s.tube(pot, 0.13, 0.24, 0, 0, 0, { gloss: 0.4 }, 0.17).tube('#3a2a20', 0.15, 0.02, 0, 0.225, 0)
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, up = 0.3 + (i % 4) * 0.12, out = 0.1 + (i % 3) * 0.075, green = ['#2f8f55', '#3fae66', '#237548'][i % 3]
      s.rod('#2c6b42', 0.009, [0, 0.22, 0], [Math.cos(a) * out, 0.2 + up, Math.sin(a) * out]).ball(green, 0.115, Math.cos(a) * out * 1.5, 0.24 + up, Math.sin(a) * out * 1.5, { gloss: 0.35, ry: -a, rz: 0.6, sides: 9 }, 1.25, 0.16, 0.62)
    }
  }, size)
}
export function vinyl(s: Sculpt, x: number, y: number, z: number, r: number, label: string, f: Finish = {}, disc = '#121017') {
  s.tube(disc, r, 0.016, x, y, z, { gloss: 1, sides: 26, ghost: true, ...f }).tube(label, r * 0.36, 0.02, x, y, z, { gloss: 0.3, sides: 16, ghost: true, ...f }).ring(mix(disc, '#ffffff', 0.12), r * 0.72, 0.004, x, y + 0.008, z, { ...f, gloss: 1 })
}
export function goldDisc(s: Sculpt, x: number, y: number, color = '#f2b92e', size = 0.44) {
  s.box('#14121a', size, size * 1.12, 0.05, x, y, BACK + 0.05, { gloss: 0.6, r: 0.015 }).box('#e9dfc8', size - 0.05, size * 1.12 - 0.05, 0.012, x, y + 0.025, BACK + 0.08, { r: 0 })
  s.tube(color, size * 0.36, 0.014, x, y + size * 0.6, BACK + 0.095, { rx: Math.PI / 2, gloss: 1, sides: 26, ghost: true }).tube('#7a1f3c', size * 0.12, 0.018, x, y + size * 0.6, BACK + 0.096, { rx: Math.PI / 2, ghost: true }).box(color, size * 0.4, 0.045, 0.014, x, y + 0.07, BACK + 0.09, { gloss: 1, r: 0 })
}
/** Ceiling lamp hanging from the slab above. */
function pendant(s: Sculpt, x: number, z: number, color: string, shade = '#23202b', y = 2.2) {
  if (flat) return
  s.rod('#17151c', 0.01, [x, y + 0.16, z], [x, ROOM.h, z]).lathe(shade, [[0.19, 0], [0.17, 0.05], [0.07, 0.17], [0.03, 0.2], [0, 0.2]], x, y, z, { gloss: 0.6, ghost: true }).ball(color, 0.085, x, y + 0.01, z, { glow: 1 }).halo(color, 0.75, x, y, z + 0.1)
}
export function neon(s: Sculpt, color: string, a: V3, b: V3, r = 0.022, pulse = 0.5) {
  s.rod(color, r, a, b, { glow: 1, pulse, sides: 8 })
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.14)), soft = mix(color, '#000000', 0.45)
  for (let i = 0; i <= n; i++) { const t = i / n; s.halo(soft, 0.5, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + 0.05, pulse) }
}
export function crate(s: Sculpt, x: number, y: number, z: number, w: number, color = '#c98f55', ry = 0, h = w * 0.78) {
  s.group(x, y, z, ry, () => { s.box(color, w, h, w * 0.85, 0, 0, 0, { gloss: 0.08, r: 0.012, cell: 0.2 }).box(mix(color, '#ffffff', 0.35), w * 0.2, h + 0.006, w * 0.85 + 0.006, 0, -0.001, 0, { gloss: 0.4, r: 0, ghost: true }) })
}
export function shelf(s: Sculpt, x: number, z: number, w: number, h: number, rows: number, color: string, fill: (row: number, y: number) => void, y0 = 0) {
  s.group(x, y0, z, 0, () => {
    for (const k of [-1, 1]) s.box(color, 0.05, h, 0.36, k * (w / 2 - 0.025), 0, 0, { gloss: 0.3, r: 0.01, cell: 0.3 })
    for (let i = 0; i <= rows; i++) s.box(color, w - 0.06, 0.04, 0.36, 0, i * (h - 0.04) / rows, 0, { gloss: 0.3, r: 0.008, cell: 0.2 })
    for (let i = 0; i < rows; i++) fill(i, i * (h - 0.04) / rows + 0.04)
  })
}

/* ---------- walls and floors ---------- */
export type Paint = (a: number, b: number) => string | null
export const planks = (a: string, b: string, line: string, wide = 0.3): Paint => (x, z) => { const row = Math.floor(z / wide), along = x + (row % 3) * 0.55; return Math.abs(along % 1.6) < 0.05 ? line : mix(a, b, (Math.sin(row * 12.9 + Math.floor(along / 1.6) * 78.2) * 43758.5 % 1 + 1) % 1) }
export const tiles = (a: string, b: string, size = 0.4): Paint => (x, z) => (Math.floor(x / size) + Math.floor(z / size)) % 2 ? a : b
export function shell(s: Sculpt, floor: Paint, wall: Paint, side: Paint, skirting: string, shine: number, accent: string) {
  const { w, d } = ROOM, h = flat ? LOW : ROOM.h; floor = cover.floor ?? floor; wall = cover.wall ?? wall; side = cover.wall ?? side
  s.sheet(floor, [X0, 0, 0], [w, 0, 0], [0, 0, -d], 47, 32, { gloss: shine })
  s.sheet(wall, [X0, 0, BACK], [w, 0, 0], [0, h, 0], 42, 25, { gloss: 0.1 })
  s.sheet(side, [X0, 0, 0], [0, 0, -d], [0, h, 0], 28, 25, { gloss: 0.1 })
  s.box(skirting, w, 0.12, 0.04, 0, 0, BACK + 0.02, { r: 0.01, cell: 0.2, ghost: true }).box(skirting, 0.04, 0.12, d, X0 + 0.02, 0, BACK / 2, { r: 0.01, cell: 0.2, ghost: true })
  frame(s, accent)
  if (flat) { for (const [bw, bd, x, z] of [[w + 0.26, 0.14, -0.08, BACK - 0.08], [0.14, d + 0.02, X0 - 0.08, BACK / 2]] as const) s.box('#6b647b', bw, h - 0.02, bd, x, 0, z, { gloss: 0.15, r: 0.01, cell: 0.3 }).box(accent, bw + 0.03, 0.07, bd + 0.03, x, h - 0.02, z, { gloss: 0.5, r: 0.02, cell: 0.2 }); return }
  s.block(w + 0.4, 0.3, d, 0, h, BACK / 2)
}
/** Slab, outside wall and lift shaft: the same on every floor, so they pile up. */
function frame(s: Sculpt, accent: string, roofed = true) {
  const { w, h, d, slab, lift } = ROOM, total = w + 0.3 + lift + 0.2, mid = X0 - 0.15 + total / 2
  if (flat) { neon(s, accent, [X0 + 0.05, 0.012, 0.05], [X1 - 0.05, 0.012, 0.05], 0.02, 0.35); return }
  s.box('#4a4557', total, slab - 0.02, d + 0.12, mid, -slab, BACK / 2, { gloss: 0.18, r: 0.03, cell: 0.35 })
  // The edge of the slab carries the colour of the floor.
  s.box('#26232f', w + 0.02, 0.13, 0.03, 0, -0.225, 0.065, { gloss: 0.5, r: 0.01, ghost: true }); neon(s, accent, [X0 + 0.05, -0.05, 0.07], [X1 - 0.05, -0.05, 0.07], 0.018, 0.35)
  if (!roofed) return
  s.box('#5a5468', 0.15, h, d + 0.06, X0 - 0.075, 0, BACK / 2, { gloss: 0.12, r: 0.015, cell: 0.3 }).box('#6b647b', 0.2, h, 0.16, X0 - 0.08, 0, -0.02, { gloss: 0.2, r: 0.03, cell: 0.4 })
  shaft(s, h)
}
function shaft(s: Sculpt, h: number) {
  const { lift } = ROOM, left = X1 + 0.05, right = X1 + 0.15 + lift
  s.sheet((_, y) => Math.abs(y % 0.55) < 0.06 ? '#2c2838' : '#443f58', [left, -ROOM.slab, -1.75], [right - left, 0, 0], [0, h + ROOM.slab, 0], 10, 26, { gloss: 0.3 })
  for (const x of [left + 0.04, right - 0.02]) s.box('#6b647b', 0.09, h, 0.09, x, 0, -0.02, { gloss: 0.4, r: 0.02, cell: 0.4 })
  s.box('#6b647b', 0.09, h, 0.09, right - 0.02, 0, -1.68, { gloss: 0.4, r: 0.02, cell: 0.4 })
  for (const x of [left + 0.22, right - 0.22]) s.box('#8f8a9f', 0.04, h + ROOM.slab, 0.05, x, -ROOM.slab, -1.68, { gloss: 0.8, r: 0.01, cell: 0.4, ghost: true })
}

/* ---------- the rooms ---------- */
export type Maker = (s: Sculpt, stage: number) => Mood
export const warm = (x: number, z: number, power = 3.1, y = 2.02): Lamp => ({ p: [x, y, z], color: '#ffc98a', power, soft: 0.16 })

const MAKE: Record<PartId, Maker> = {
  envios: (s, stage) => {
    const roll = dice(11)
    shell(s, (x, z) => z < 0.35 && z > 0.12 ? (Math.floor((x + z) / 0.2) % 2 ? '#e8b62f' : '#2a2832') : tiles('#8f8996', '#827c8b', 0.5)(x, z), (_, y) => y < 0.9 ? '#b9823f' : Math.abs(y - 0.95) < 0.07 ? '#f3e6c8' : '#d8c7a4', (_, y) => y < 0.9 ? '#a87436' : '#cbb994', '#3a3340', 0.42, '#ffb347')
    // Roller door at the back, bench with the parcel scale and the first shelves.
    for (let i = 0; i < 13; i++) s.box(i % 2 ? '#8f98a8' : '#a3acbc', 1.5, 0.125, 0.05, 1.45, i * 0.13, BACK + 0.05, { gloss: 0.55, r: 0.02, cell: 0.2 })
    s.box('#e8b62f', 0.1, 1.8, 0.12, 0.66, 0, BACK + 0.06, { gloss: 0.4 }).box('#e8b62f', 0.1, 1.8, 0.12, 2.24, 0, BACK + 0.06, { gloss: 0.4 }).box('#e8b62f', 1.68, 0.14, 0.2, 1.45, 1.72, BACK + 0.1, { gloss: 0.4 })
    shelf(s, -1.05, BACK + 0.24, 1.5, 1.75, 3, '#4c5b86', (row, y) => { for (let i = 0; i < 4; i++) if (stage > 1 || (i + row) % 2 === 0) crate(s, -0.54 + i * 0.35, y, (roll() - 0.5) * 0.05, 0.25 + roll() * 0.05, ['#c98f55', '#d8a468', '#b97b45'][i % 3], (roll() - 0.5) * 0.2) })
    s.group(-1.55, 0, -1.35, 0.12, () => { table(s, '#a87444', 1.15, 0.6); crate(s, -0.25, 0.62, 0, 0.32); s.box('#e23e57', 0.2, 0.1, 0.16, 0.18, 0.62, 0.05, PLASTIC).tube('#f1ede4', 0.07, 0.05, 0.42, 0.62, 0, { gloss: 0.6 }) })
    if (stage >= 1) { s.group(0.75, 0, -1.55, 0, () => {
      s.box('#3f4b72', 2.5, 0.12, 0.62, 0, 0.34, 0, { gloss: 0.5, cell: 0.2 }).box('#1d1b24', 2.44, 0.03, 0.5, 0, 0.455, 0, { gloss: 0.35, r: 0.01, cell: 0.16 })
      for (let i = 0; i < 12; i++) s.box('#34313d', 0.03, 0.012, 0.5, -1.15 + i * 0.21, 0.483, 0, { r: 0, ghost: true })
      for (const x of [-1.1, 0, 1.1]) for (const z of [-0.24, 0.24]) s.box('#e8b62f', 0.07, 0.34, 0.07, x, 0, z, { gloss: 0.4 })
      crate(s, -0.8, 0.49, 0, 0.32); crate(s, -0.05, 0.49, 0.02, 0.36, '#d8a468', 0.1); crate(s, 0.75, 0.49, 0, 0.28, '#b97b45', -0.1)
      s.box('#2a2733', 0.34, 0.6, 0.74, 0.32, 0.49, 0, { gloss: 0.4, ghost: true }).box('#ff4a5e', 0.3, 0.04, 0.02, 0.32, 0.95, 0.375, { glow: 1, pulse: 0.6 })
    }); }
    if (stage >= 2) { crate(s, 1.75, 0, -2.5, 0.55); crate(s, 1.2, 0, -2.6, 0.46, '#d8a468', 0.2); crate(s, 1.6, 0.43, -2.5, 0.42, '#b97b45', -0.15); plant(s, -2.05, -2.55, 1.1)
      s.group(-0.35, 0, -2.45, 0.3, () => { s.box('#e23e57', 0.5, 0.06, 0.7, 0, 0.08, 0, PLASTIC).box('#e23e57', 0.46, 0.9, 0.05, 0, 0.1, -0.33, PLASTIC); for (const x of [-0.2, 0.2]) for (const z of [-0.28, 0.28]) s.ball('#1a1820', 0.05, x, 0.05, z) }) }
    if (stage >= 3) { for (let i = 0; i < 3; i++) s.group(0.35 + i * 0.52, 0.49, -1.5, 0, () => s.box('#f2b92e', 0.3, 0.24, 0.26, 0, 0, 0, { gloss: 1, r: 0.02 })); neon(s, '#ffd24a', [0.66, 1.92, BACK + 0.14], [2.24, 1.92, BACK + 0.14]) }
    pendant(s, -1.15, -1.25, '#ffd9a0', '#e8b62f'); pendant(s, 0.95, -1.25, '#ffd9a0', '#e8b62f')
    return { lamps: [warm(-1.15, -1.25, 4.1), warm(0.95, -1.25, 4.1)], sky: '#a9a6d0', ground: '#6b4f3c', fill: 0.36 }
  },
  musica: (s, stage) => {
    const roll = dice(5)
    shell(s, planks('#7a4a34', '#8f5a3e', '#4d2c22'), (_, y) => y < 0.12 ? '#251b42' : '#4a3486', (_, y) => y < 0.8 ? '#36265f' : '#4a3486', '#1c1430', 0.55, '#a77bff')
    // Sound-proof foam: wedges that catch the light.
    const wall = (from: number, to: number, y0: number, y1: number, tone: string) => { for (let x = from; x < to - 0.01; x += 0.3) for (let y = y0; y < y1 - 0.01; y += 0.3) { const flip = Math.round((x + y) / 0.3) % 2 === 0; for (let i = 0; i < 3; i++) s.box(tone, flip ? 0.27 : 0.07, flip ? 0.07 : 0.27, 0.07, x + 0.15 + (flip ? 0 : (i - 1) * 0.09), y + (flip ? 0.03 + i * 0.09 : 0.015), BACK + 0.05, { r: 0.017, gloss: 0.03, ghost: true, cell: 1 }) } }
    wall(-2.3, 0.1, 0.75, 1.95, '#5b3fa6'); wall(1.1, 2.3, 0.3, 1.2, '#5b3fa6')
    s.tube('#e0527e', 1.05, 0.02, -0.9, 0.001, -1.35, { gloss: 0.02, sides: 34, ghost: true, r: 0.008 }).ring('#ffd0a8', 0.86, 0.012, -0.9, 0.022, -1.35, { sides: 34, gloss: 0.02 }).ring('#ffd0a8', 0.5, 0.012, -0.9, 0.022, -1.35, { sides: 30, gloss: 0.02 })
    // The desk: console with faders, two decks and screens seen from behind.
    s.group(-1.05, 0, -1.5, 0.1, () => {
      s.box('#2b2140', 1.75, 0.5, 0.5, 0, 0, 0, { gloss: 0.35, r: 0.04, cell: 0.16 }).box('#c98a54', 1.95, 0.06, 0.66, 0, 0.5, 0, { ...WOOD, cell: 0.14 })
      s.box('#d9ff6b', 1.55, 0.03, 0.02, 0, 0.1, 0.255, { glow: 0.9, pulse: 0.7 }).halo('#d9ff6b', 0.9, 0, 0.1, 0.3, 0.7, 0.5)
      s.box('#23202b', 0.72, 0.1, 0.46, 0, 0.56, 0.02, { gloss: 0.5, rx: 0.12 })
      for (let i = 0; i < 9; i++) { s.box('#0e0c13', 0.012, 0.012, 0.24, -0.29 + i * 0.072, 0.662, 0.08, { r: 0, rx: 0.12, ghost: true }).box(i % 3 ? '#f1ede4' : '#ff5f8f', 0.04, 0.03, 0.05, -0.29 + i * 0.072, 0.665, 0.02 + roll() * 0.15, { gloss: 0.4, r: 0.008, ghost: true }).tube(['#ffd24a', '#4fd6ff', '#ff5f8f'][i % 3], 0.014, 0.03, -0.29 + i * 0.072, 0.68, -0.12, { ghost: true }) }
      for (const x of [-0.66, 0.66]) { s.box('#ddd8cc', 0.46, 0.07, 0.42, x, 0.56, 0.02, { gloss: 0.6, r: 0.02 }); vinyl(s, x - 0.03, 0.635, 0.02, 0.17, x < 0 ? '#ff5f8f' : '#ffd24a'); s.rod('#cfd3dd', 0.01, [x + 0.18, 0.68, -0.12], [x + 0.08, 0.67, 0.1], METAL).tube('#cfd3dd', 0.03, 0.05, x + 0.18, 0.63, -0.12, METAL) }
    })
    speaker(s, -2.02, 0.62, -2.62, 0.52, 0.35); s.box('#2b2140', 0.36, 0.62, 0.34, -2.02, 0, -2.62, { gloss: 0.3, cell: 0.2 })
    if (stage < 1) { s.group(0.75, 0, -2.3, -0.25, () => { s.box('#7d4d33', 0.9, 0.05, 0.3, 0, 0.42, 0, WOOD).box('#1d1b24', 0.86, 0.07, 0.26, 0, 0.47, 0); for (let i = 0; i < 14; i++) s.box('#f6f1e4', 0.05, 0.02, 0.16, -0.36 + i * 0.056, 0.54, 0.04, { r: 0.004, gloss: 0.6, ghost: true }); for (const x of [-0.4, 0.4]) s.box('#2a2630', 0.05, 0.42, 0.26, x, 0, 0) }); crate(s, 1.75, 0, -2.6, 0.5); crate(s, 1.7, 0.39, -2.6, 0.38, '#d8a468', 0.3) }
    if (stage >= 1) {
      // Vocal booth: warm light behind a frame, microphone with its pop filter.
      s.box('#c98a54', 0.08, 2.05, 0.08, 0.22, 0, -2.35, WOOD).box('#c98a54', 0.08, 2.05, 0.08, 1.06, 0, -2.35, WOOD).box('#c98a54', 0.92, 0.09, 0.08, 0.64, 1.98, -2.35, WOOD).box('#ffb56b', 0.78, 0.05, 0.05, 0.64, 1.9, -2.42, { glow: 1 }).halo('#ffb56b', 1.1, 0.64, 1.9, -2.3)
      wall(0.2, 1.1, 0.15, 1.8, '#c2557f')
      s.tube('#2a2630', 0.15, 0.03, 0.42, 0, -1.25, METAL).rod('#cfd3dd', 0.014, [0.42, 0, -1.25], [0.42, 0.95, -1.25], METAL).box('#f1ede4', 0.08, 0.17, 0.08, 0.44, 0.92, -1.28, { gloss: 0.7, r: 0.035 }).ring('#17151c', 0.085, 0.008, 0.5, 1.0, -1.36, { rx: Math.PI / 2, ry: -0.5 })
    }
    if (stage >= 2) {
      s.group(1.72, 0, -2.72, -0.12, () => { s.box('#2b2140', 0.95, 0.4, 0.42, 0, 0, 0, { gloss: 0.3, cell: 0.2 }).box('#d7b48a', 0.95, 0.34, 0.3, 0, 0.4, -0.02, { ...WOOD, rx: -0.2 }); for (let i = 0; i < 24; i++) s.tube(['#1d1b24', '#ff5f8f', '#ffd24a'][i % 3], 0.022, 0.03, -0.38 + (i % 8) * 0.108, 0.47 + Math.floor(i / 8) * 0.085, 0.15 - Math.floor(i / 8) * 0.018, { rx: Math.PI / 2 - 0.2, ghost: true }); s.cable('#ff5f8f', 0.01, [-0.3, 0.6, 0.18], [0.2, 0.5, 0.2], 0.16).cable('#4fd6ff', 0.01, [-0.05, 0.62, 0.18], [0.38, 0.62, 0.18], 0.2).cable('#d9ff6b', 0.01, [-0.4, 0.5, 0.2], [0.05, 0.5, 0.2], 0.12) })
      speaker(s, 1.95, 0, -1.75, 0.95, -0.5, '#ff5f8f'); plant(s, -2.05, -0.65, 1.05, '#ff5f8f')
      s.group(-0.02, 0, -2.75, 0.15, () => { s.ball('#c0392f', 0.17, 0, 0.3, 0, { gloss: 0.9 }, 1, 1.05, 0.32).ball('#c0392f', 0.13, 0, 0.52, 0, { gloss: 0.9 }, 1, 1, 0.34).tube('#1d1b24', 0.05, 0.02, 0, 0.36, 0.06, { rx: Math.PI / 2 }).box('#7d4d33', 0.05, 0.62, 0.03, 0, 0.58, 0.02, WOOD).box('#1d1b24', 0.09, 0.14, 0.03, 0, 1.18, 0.02) })
    }
    if (stage >= 3) { for (let i = 0; i < 4; i++) goldDisc(s, -1.98 + i * 0.52, 1.32, i === 2 ? '#e8edf5' : '#f2b92e'); neon(s, '#ff5f8f', [-2.28, 1.22, BACK + 0.13], [-0.08, 1.22, BACK + 0.13]) }
    s.ball('#e8edf5', 0.001); pendant(s, -1.05, -1.35, '#ffcf96', '#ff5f8f')
    return { lamps: [warm(-0.75, -1.1, 5.6), { p: [1.55, 1.75, -2.6], color: '#ff4f86', power: 1.1, soft: 0.25 }, { p: [0.64, 1.75, -2.1], color: '#ffa860', power: stage ? 1.9 : 0.9 }, { p: [-1, 0.25, -0.9], color: '#c8ff5a', power: 0.22 }, { p: [1.4, 1.95, -0.7], color: '#8f78ff', power: 1.7, soft: 0.3 }], sky: '#a99aff', ground: '#8a5560', fill: 0.36 }
  },
  moda: (s, stage) => {
    const roll = dice(8), fabrics = ['#ff6f9f', '#ffd24a', '#4fb8d6', '#f1ede4', '#7b4bc4', '#36b37e', '#ef7d3c', '#22202a']
    shell(s, tiles('#f0dccb', '#e5c9b6', 0.4), (_, y) => y < 0.85 ? '#d9647f' : Math.abs(y - 0.9) < 0.06 ? '#fff1df' : '#f6cdbb', (_, y) => y < 0.85 ? '#c95672' : '#eebfac', '#fff1df', 0.6, '#ff6f9f')
    s.tube('#fff1df', 0.95, 0.02, -0.4, 0.001, -1.0, { gloss: 0.02, sides: 34, ghost: true, r: 0.008 }).ring('#d9647f', 0.8, 0.014, -0.4, 0.022, -1, { sides: 34, gloss: 0.02 })
    // Sewing machine.
    s.group(-1.25, 0, -1.35, 0.12, () => {
      table(s, '#e9c79a', 1.25, 0.58, 0.6, '#d9647f')
      s.box('#fbf7ee', 0.5, 0.06, 0.2, -0.05, 0.6, 0, { gloss: 0.8, r: 0.02 }).box('#fbf7ee', 0.13, 0.32, 0.17, 0.15, 0.64, 0, { gloss: 0.8, r: 0.045 }).box('#fbf7ee', 0.44, 0.12, 0.15, -0.04, 0.86, 0, { gloss: 0.8, r: 0.05 }).tube('#cfd3dd', 0.012, 0.16, -0.21, 0.7, 0, METAL).tube('#ff6f9f', 0.07, 0.03, 0.235, 0.78, 0, { rz: Math.PI / 2, gloss: 0.6 }).tube('#ffd24a', 0.028, 0.07, 0.08, 0.98, 0).box('#36b37e', 0.42, 0.012, 0.36, -0.3, 0.605, 0.08, { gloss: 0.03, r: 0.004, ghost: true })
      for (let i = 0; i < 4; i++) s.tube(fabrics[i], 0.035, 0.08, 0.38 + (i % 2) * 0.1, 0.6, -0.12 + Math.floor(i / 2) * 0.12, { gloss: 0.2 })
    })
    // Rail with the collection.
    s.group(1.55, 0, -2.25, -0.18, () => {
      for (const x of [-0.6, 0.6]) s.rod('#cfa56a', 0.02, [x, 0, 0.12], [x, 1.05, 0], METAL).rod('#cfa56a', 0.02, [x, 0, -0.12], [x, 1.05, 0], METAL)
      s.rod('#cfa56a', 0.02, [-0.6, 1.05, 0], [0.6, 1.05, 0], METAL)
      const n = 6 + stage * 2; for (let i = 0; i < n; i++) { const x = -0.5 + i / (n - 1) * 1, c = fabrics[(i * 3 + 1) % 8]; s.box(c, 0.05, 0.46, 0.36, x, 0.5, 0, { r: 0.02, gloss: 0.05, ry: (roll() - 0.5) * 0.16, cell: 0.2 }).box(c, 0.048, 0.16, 0.5, x, 0.78, 0, { r: 0.02, gloss: 0.05 }).ring('#cfd3dd', 0.03, 0.006, x, 1.01, 0, { rx: Math.PI / 2, ry: Math.PI / 2 }) }
    })
    if (stage < 1) { crate(s, 0.35, 0, -2.6, 0.48); crate(s, 0.42, 0.375, -2.62, 0.36, '#d8a468', 0.2) }
    if (stage >= 1) {
      // Cutting table: a cloth that falls over the edge, scissors, tape.
      s.group(0.7, 0, -1.4, -0.08, () => {
        table(s, '#fff1df', 1.2, 0.62, 0.62, '#cfa56a')
        s.box('#4fb8d6', 0.72, 0.02, 0.64, -0.12, 0.62, 0.02, { gloss: 0.04, r: 0.008, cell: 0.15, ghost: true }).box('#4fb8d6', 0.72, 0.26, 0.02, -0.12, 0.38, 0.335, { gloss: 0.04, r: 0.008, cell: 0.12 })
        s.ring('#ff5f4a', 0.035, 0.012, 0.36, 0.635, 0.1).ring('#ff5f4a', 0.035, 0.012, 0.44, 0.635, 0.06).box('#dfe3ec', 0.03, 0.012, 0.2, 0.36, 0.63, -0.04, { ry: 0.4, gloss: 1, r: 0, ghost: true }).tube('#ffd24a', 0.05, 0.03, 0.46, 0.62, -0.16)
      })
    }
    if (stage >= 2) {
      const mannequin = (x: number, z: number, c: string, d: string, ry: number) => s.group(x, 0, z, ry, () => { s.tube('#cfa56a', 0.16, 0.03, 0, 0, 0, METAL).tube('#cfa56a', 0.018, 0.5, 0, 0, 0, METAL).lathe(c, [[0.1, 0], [0.19, 0.06], [0.14, 0.26], [0.19, 0.46], [0.17, 0.56], [0.06, 0.63]], 0, 0.45, 0, { gloss: 0.05 }).tube('#f0dcc0', 0.055, 0.1, 0, 1.06, 0).ball('#cfa56a', 0.045, 0, 1.18, 0, METAL).box(d, 0.2, 0.12, 0.02, 0, 0.78, 0.165, { r: 0.008, rx: -0.12, ghost: true }) })
      mannequin(-2.0, -2.25, '#22202a', '#ffd24a', 0.4); mannequin(-0.35, -2.6, '#f1ede4', '#7b4bc4', 0.1)
      s.group(-1.95, 0, -0.8, 0.9, () => { s.box('#fff1df', 0.62, 1.35, 0.06, 0, 0.05, 0, { r: 0.03, gloss: 0.5, cell: 0.3 }).box('#b9d6e8', 0.48, 1.2, 0.02, 0, 0.12, 0.03, { gloss: 1, r: 0.01 }); for (let i = 0; i < 5; i++) for (const x of [-0.275, 0.275]) s.ball('#fff0c4', 0.03, x, 0.22 + i * 0.26, 0.05, { glow: 1 }); s.halo('#ffe2b0', 1.3, 0, 0.75, 0.12) })
    }
    if (stage >= 3) { s.box('#d9647f', 2.3, 0.05, 0.3, 0.98, 0.86, BACK + 0.15, { gloss: 0.4 }); neon(s, '#ff6f9f', [-0.1, 1.86, BACK + 0.09], [2.12, 1.86, BACK + 0.09]) }
    else shelf(s, 0.3, BACK + 0.2, 0.95, 0.75, 2, '#fff1df', (_, y) => { for (let i = 0; i < 5; i++) s.tube(fabrics[(i * 2 + Math.round(y * 9)) % 8], 0.075, 0.3, -0.34 + i * 0.17, y + 0.075 - 0.15, 0, { rx: Math.PI / 2, gloss: 0.05 }) }, 0.95)
    pendant(s, -1.2, -1.2, '#ffe0b4', '#fff1df'); pendant(s, 0.75, -1.2, '#ffe0b4', '#fff1df')
    return { lamps: [warm(-1.2, -1.15, 3.7), warm(0.75, -1.15, 3.7), { p: [-1.3, 1.6, -2.7], color: '#ff4f86', power: 1, soft: 0.3 }], sky: '#ffd6d6', ground: '#c97f73', fill: 0.4 }
  },
  video: (s, stage) => {
    shell(s, (x, z) => (Math.floor(x / 0.6) + Math.floor(z / 0.6)) % 2 ? '#3f5570' : '#48607e', (_, y) => y < 0.12 ? '#10202c' : '#1f4a5e', (_, y) => y < 0.8 ? '#173a4b' : '#1f4a5e', '#0f1c27', 0.7, '#4fd6ff')
    // Edit desk.
    s.group(-1.42, 0, -1.45, 0.2, () => {
      table(s, '#d9d4c8', 1.4, 0.58, 0.6, '#1b2733'); screen(s, 0.5, 0.32, -0.32, 0.6, -0.02, '#4fd6ff', 0.12, true); screen(s, 0.5, 0.32, 0.26, 0.6, -0.02, '#ff5f8f', -0.12, true)
      s.box('#23202b', 0.36, 0.025, 0.12, -0.02, 0.6, 0.2, PLASTIC).tube('#ff5f8f', 0.04, 0.09, 0.58, 0.6, 0.12, { gloss: 0.6 })
    })
    // The set: a paper curve that comes down from the wall and runs over the floor.
    const paper = stage >= 2 ? '#3ddc84' : '#ff7aa8', curve = (t: number): [number, number] => t < 0.5 ? [1.95 - t * 3.1, BACK + 0.16] : t < 0.7 ? [0.4 * (1 - Math.sin((t - 0.5) / 0.2 * Math.PI / 2)), BACK + 0.16 + 0.4 * (1 - Math.cos((t - 0.5) / 0.2 * Math.PI / 2))] : [0.012, BACK + 0.56 + (t - 0.7) * 3.6]
    for (let i = 0; i < 24; i++) { const [y0, z0] = curve(i / 24), [y1, z1] = curve((i + 1) / 24); s.sheet(() => paper, [0.28, Math.max(0.012, y1), z1], [1.85, 0, 0], [0, y0 - y1, z0 - z1], 14, 1, { gloss: 0.12 }) }
    s.rod('#dfe3ec', 0.03, [0.16, 1.96, BACK + 0.16], [2.24, 1.96, BACK + 0.16], METAL)
    // What is being filmed: a turntable with a record that never stops.
    s.tube('#f1ede4', 0.3, 0.34, 1.28, 0.01, -2.1, { gloss: 0.4 }); s.box('#ffd24a', 0.4, 0.09, 0.34, 1.28, 0.35, -2.1, { gloss: 0.6 }); vinyl(s, 1.25, 0.44, -2.1, 0.14, '#ff5f8f')
    const softbox = (x: number, z: number, ry: number, h: number) => s.group(x, 0, z, ry, () => { for (let i = 0; i < 3; i++) s.rod('#23202b', 0.013, [Math.cos(i * 2.1) * 0.22, 0, Math.sin(i * 2.1) * 0.22], [0, 0.35, 0], METAL); s.rod('#23202b', 0.014, [0, 0.3, 0], [0, h, 0], METAL).box('#17151c', 0.5, 0.42, 0.14, 0, h - 0.1, 0, { gloss: 0.3, rx: 0.25 }).box('#fff6e2', 0.44, 0.36, 0.03, 0, h - 0.09, 0.075, { glow: 1, rx: 0.25 }).halo('#fff0d2', 1.15, 0, h + 0.08, 0.2) })
    softbox(2.05, -1.0, -2.3, 1.35)
    const cam = (x: number, z: number, ry: number) => s.group(x, 0, z, ry, () => { for (let i = 0; i < 3; i++) s.rod('#23202b', 0.016, [Math.cos(i * 2.1 + 0.5) * 0.24, 0, Math.sin(i * 2.1 + 0.5) * 0.24], [0, 0.72, 0], METAL); s.box('#23202b', 0.18, 0.2, 0.34, 0, 0.74, 0, { gloss: 0.5, r: 0.03 }).tube('#17151c', 0.075, 0.18, 0, 0.75, 0.2, { rx: Math.PI / 2, gloss: 0.7 }).tube('#4fd6ff', 0.055, 0.02, 0, 0.83, 0.3, { rx: Math.PI / 2, gloss: 1 }).box('#ff3b4c', 0.03, 0.03, 0.03, 0.06, 0.95, 0.1, { glow: 1, pulse: 1 }) })
    cam(0.75, -0.75, 2.75)
    if (stage < 2) { s.box('#23202b', 0.5, 0.34, 0.36, -0.35, 0, -2.75, { gloss: 0.5 }).box('#8b919d', 0.52, 0.03, 0.38, -0.35, 0.2, -2.75, METAL).box('#23202b', 0.4, 0.28, 0.32, -0.33, 0.34, -2.75, { gloss: 0.5, ry: 0.2 }) }
    if (stage >= 1) { s.group(-0.62, 0, -0.62, 0.5, () => { s.box('#e2a24a', 0.34, 0.03, 0.3, 0, 0.44, 0.02, { r: 0.015 }).box('#e2a24a', 0.34, 0.16, 0.03, 0, 0.66, -0.13); for (const x of [-0.17, 0.17]) s.rod('#23202b', 0.014, [x, 0, 0.14], [x, 0.85, -0.14]).rod('#23202b', 0.014, [x, 0, -0.14], [x, 0.46, 0.14]) }); s.box('#f1ede4', 0.3, 0.22, 0.03, -0.4, 0.01, -0.35, { rx: -0.35, ry: 0.4 }).box('#17151c', 0.32, 0.06, 0.035, -0.4, 0.22, -0.42, { rx: -0.35, ry: 0.4 }) }
    if (stage >= 2) {
      softbox(0.12, -2.35, 0.9, 1.45); plant(s, -2.05, -0.55, 1, '#4fd6ff')
      s.rod('#23202b', 0.02, [0.1, 2.3, -1.6], [2.3, 2.3, -1.6], METAL); if (flat) for (const x of [0.1, 2.3]) s.rod('#23202b', 0.02, [x, 0, -1.6], [x, 2.3, -1.6], METAL); for (const [x, c] of [[0.6, '#ff5f8f'], [1.3, '#ffd24a'], [2, '#4fd6ff']] as const) s.tube('#17151c', 0.08, 0.2, x, 2.05, -1.62, { gloss: 0.5, rx: -0.3 }).tube(c, 0.065, 0.02, x, 2.04, -1.58, { glow: 1, pulse: 0.8, rx: -0.3 }).halo(c, 0.6, x, 2.02, -1.5, 0.8)
    }
    if (stage >= 3) { s.box('#0f1c27', 1.75, 0.62, 0.06, -1.42, 0.92, BACK + 0.05, { gloss: 0.6 }); for (let i = 0; i < 3; i++) s.group(-1.98 + i * 0.56, 0.96, BACK + 0.09, 0, () => { const c = ['#4fd6ff', '#ff5f8f', '#ffd24a'][i]; s.box(mix(c, '#101018', 0.7), 0.5, 0.54, 0.012, 0, 0, 0, { glow: 0.6, r: 0 }); for (let k = 0; k < 6; k++) s.box(k % 3 ? c : '#fff', 0.05, 0.08 + Math.abs(Math.sin(k * 2 + i)) * 0.36, 0.012, -0.19 + k * 0.077, 0.05, 0.01, { glow: 0.9, pulse: 1, r: 0 }); s.halo(c, 0.8, 0, 0.27, 0.1, 0.6) }) }
    pendant(s, -1.4, -1.2, '#ffe4bd', '#4fd6ff')
    return { lamps: [warm(-1.4, -1.15, 3.3), { p: [1.95, 1.45, -1.1], color: '#fff0d8', power: 4, soft: 0.28 }, { p: [-1.45, 1.6, -2.7], color: '#ff3b4c', power: 0.8, soft: 0.3 }, { p: [0.3, 1.9, -0.4], color: '#4fb8ff', power: 1.2, soft: 0.3 }, ...(stage >= 2 ? [{ p: [0.2, 1.5, -2.2] as V3, color: '#fff0d8', power: 1.8, soft: 0.28 }] : [])], sky: '#6fb6e0', ground: '#2f5a78', fill: 0.36 }
  },
  primos: (s, stage) => {
    const roll = dice(21), spool = ['#ff5f4a', '#ffd24a', '#36c98a', '#4fb8ff', '#a77bff', '#ff7ab0', '#f1ede4', '#2a2832']
    shell(s, (x, z) => z % 0.5 < 0.05 || x % 0.5 < 0.05 ? '#c9bfae' : '#ddd3c1', (_, y) => y < 0.12 ? '#8a3f1a' : '#f0e6d4', (_, y) => y < 0.8 ? '#ef7f35' : '#e8dcc7', '#ef7f35', 0.5, '#ff8a3c')
    s.tube('#3f7fb0', 1.0, 0.02, 0.35, 0.001, -1.05, { gloss: 0.02, sides: 34, ghost: true, r: 0.008 }).ring('#fff1df', 0.84, 0.014, 0.35, 0.022, -1.05, { sides: 34, gloss: 0.02 }).ring('#ffd24a', 0.45, 0.014, 0.35, 0.022, -1.05, { sides: 30, gloss: 0.02 })
    // Peg board with tools.
    s.box('#ef8f45', 1.55, 1.0, 0.05, -1.45, 0.95, BACK + 0.04, { gloss: 0.2, cell: 0.2 })
    for (let i = 0; i < 6; i++) s.box('#5a3b28', 0.035, 0.18, 0.03, -2.05 + i * 0.23, 1.1 + (i % 2) * 0.34, BACK + 0.09, WOOD).box('#c6ccd6', 0.1, 0.07, 0.035, -2.05 + i * 0.23, 1.27 + (i % 2) * 0.34, BACK + 0.09, METAL)
    const toy = (x: number, y: number, z: number, color: string, k: number) => { if (k % 3 === 0) s.ball(color, 0.055, x, y + 0.055, z, { gloss: 0.5 }).ball(color, 0.04, x, y + 0.14, z, { gloss: 0.5 }).tube(color, 0.008, 0.05, x - 0.02, y + 0.17, z).tube(color, 0.008, 0.05, x + 0.02, y + 0.17, z); else if (k % 3 === 1) s.tube(color, 0.05, 0.03, x, y, z).tube(color, 0.012, 0.05, x, y + 0.03, z).lathe(color, [[0.02, 0], [0.06, 0.09], [0.055, 0.1]], x, y + 0.07, z, { gloss: 0.6 }); else s.box(color, 0.09, 0.09, 0.09, x, y, z, { gloss: 0.5, ry: 0.5 }).ball(color, 0.045, x, y + 0.12, z, { gloss: 0.5 }) }
    const printer = (x: number, z: number, ry: number, c: string, body: string, y = 0.62, size = 1) => s.group(x, y, z, ry, () => {
      s.box(body, 0.58, 0.1, 0.5, 0, 0, 0, { gloss: 0.6, cell: 0.2 }).box(body, 0.58, 0.09, 0.5, 0, 0.57, 0, { gloss: 0.6, ghost: true }).box(body, 0.58, 0.5, 0.04, 0, 0.09, -0.23, { gloss: 0.4, cell: 0.12 })
      for (const k of [-1, 1]) s.box(body, 0.05, 0.5, 0.05, k * 0.265, 0.09, 0.22, { gloss: 0.6, ghost: true })
      s.box('#fff0d0', 0.42, 0.02, 0.03, 0, 0.545, 0.1, { glow: 1 }).halo('#ffd9a0', 0.8, 0, 0.35, 0.2).box('#23202b', 0.44, 0.02, 0.36, 0, 0.13, 0, { gloss: 0.8 }).rod('#c6ccd6', 0.012, [-0.25, 0.44, 0], [0.25, 0.44, 0], METAL).box('#23202b', 0.09, 0.1, 0.09, 0.06, 0.4, 0, PLASTIC).box(c, 0.3, 0.05, 0.02, 0, 0.025, 0.25, { glow: 0.8, pulse: 0.6 })
      for (let i = 0; i < 6; i++) s.tube(c, 0.1 - i * 0.009, 0.035, 0.02, 0.15 + i * 0.034, 0, { gloss: 0.5, sides: 12, r: 0.012, ghost: true })
    }, size)
    s.group(-0.95, 0, -1.4, 0, () => { table(s, '#c98a54', 2.2, 0.66, 0.62, '#4a4350') })
    printer(-1.6, -1.42, 0.2, '#ff5f4a', '#2f2b38')
    toy(-0.95, 0.62, -1.25, '#ffd24a', 0); toy(-0.72, 0.62, -1.2, '#36c98a', 1); toy(-0.02, 0.62, -1.22, '#4fb8ff', 2); s.box('#f1ede4', 0.3, 0.01, 0.22, -0.4, 0.62, -1.24, { ry: 0.2, r: 0 }).rod('#ff5f4a', 0.01, [-0.45, 0.64, -1.2], [-0.3, 0.64, -1.14])
    if (stage >= 1) { s.group(1.55, 0, -2.45, -0.15, () => table(s, '#c98a54', 1.35, 0.6, 0.62, '#4a4350')); printer(1.25, -2.45, -0.1, '#4fb8ff', '#f1ede4'); toy(1.75, 0.62, -2.25, '#ff7ab0', 0); toy(1.97, 0.62, -2.3, '#a77bff', 1) }
    else { crate(s, 1.6, 0, -2.55, 0.55); crate(s, 1.5, 0.43, -2.55, 0.4, '#d8a468', 0.3); crate(s, 1.05, 0, -2.7, 0.4, '#b97b45', -0.2) }
    if (stage >= 2) { for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const x = 0.35 + i * 0.44, y = 1.0 + r * 0.32; s.tube(spool[(i + r * 3) % 8], 0.125, 0.12, x, y, BACK + 0.12, { rx: Math.PI / 2, gloss: 0.5, sides: 18 }).tube('#f6efe2', 0.05, 0.14, x, y, BACK + 0.12, { rx: Math.PI / 2 }) } plant(s, 2.05, -1.35, 1, '#ef7f35'); s.group(0.2, 0, -2.75, 0, () => shelf(s, 0, 0, 0.5, 0.8, 2, '#ef7f35', (row, y) => { for (let i = 0; i < 2; i++) toy(-0.1 + i * 0.2, y, 0, spool[(row * 2 + i) % 8], i + row) })) }
    else for (let i = 0; i < 4; i++) s.tube(spool[i], 0.12, 0.1, 0.42 + (i % 2) * 0.02, i * 0.1, -2.72, { gloss: 0.5 })
    if (stage >= 3) { printer(-2.0, -2.75, 0.1, '#36c98a', '#2f2b38', 0, 0.95); printer(-1.35, -2.75, 0, '#ffd24a', '#f1ede4', 0, 0.95); printer(1.9, -0.65, -0.7, '#ff7ab0', '#2f2b38', 0, 1.1); s.tube('#f2b92e', 0.14, 0.05, 1.98, 0.62, -2.6, METAL); s.lathe('#f2b92e', [[0.04, 0], [0.04, 0.12], [0.13, 0.26], [0.14, 0.4], [0.11, 0.4]], 1.98, 0.67, -2.6, { gloss: 1 }) }
    for (let i = 0; i < 9; i++) s.box(spool[Math.floor(roll() * 7)], 0.05, 0.012, 0.03, -1.4 + roll() * 2.6, 0.001, -0.35 - roll() * 0.6, { ry: roll() * 3, r: 0, ghost: true })
    pendant(s, -1.0, -1.25, '#ffe0b0', '#ef7f35'); pendant(s, 1.1, -1.5, '#ffe0b0', '#ef7f35')
    return { lamps: [warm(-1.0, -1.2, 3.5), warm(1.1, -1.45, 3.2), { p: [0.95, 1.65, -2.7], color: '#ff7a2c', power: 1.2, soft: 0.3 }], sky: '#ffe6c8', ground: '#c98a5a', fill: 0.36 }
  },
  sello: (s, stage) => {
    const roll = dice(33), backs = ['#c0392f', '#e8b62f', '#2f7fa8', '#efe6d2', '#7b4bc4', '#2f8f62', '#e27a35', '#1d1b24']
    shell(s, (x, z) => { const k = 0.4, i = Math.floor(x / k), j = Math.floor(z / k); return ((i + j) % 2 ? x % k > z % k : x % k > k - z % k) ? '#6b3d28' : '#824c30' }, (x, y) => y < 0.95 ? (x % 0.62 < 0.06 || y > 0.86 ? '#7d4a2c' : '#5f3621') : '#1f5a4a', (x, y) => y < 0.95 ? (x % 0.62 < 0.06 || y > 0.86 ? '#7d4a2c' : '#5f3621') : '#1f5a4a', '#3a2115', 0.75, '#ffd24a')
    s.box('#a8263e', 2.6, 0.02, 1.5, -0.5, 0.001, -1.2, { gloss: 0.02, r: 0.006, cell: 0.12, ghost: true }); for (const [w, d] of [[2.4, 1.3], [1.9, 0.85]]) for (const k of [-1, 1]) s.box('#f0c667', w, 0.006, 0.03, -0.5, 0.021, -1.2 + k * d / 2, { r: 0, ghost: true, cell: 0.12 }).box('#f0c667', 0.03, 0.006, d, -0.5 + k * w / 2, 0.021, -1.2, { r: 0, ghost: true, cell: 0.12 })
    // The desk where everything is signed.
    s.group(-0.75, 0, -1.55, 0.08, () => {
      s.box('#4a2817', 0.46, 0.56, 0.56, -0.58, 0, 0, { ...WOOD, cell: 0.14 }).box('#4a2817', 0.46, 0.56, 0.56, 0.58, 0, 0, { ...WOOD, cell: 0.14 }).box('#5d3520', 0.8, 0.4, 0.04, 0, 0.14, 0.2, { ...WOOD, cell: 0.14 }).box('#7d4a2c', 1.75, 0.08, 0.72, 0, 0.56, 0, { gloss: 0.8, r: 0.03, cell: 0.14 }).box('#1f5a4a', 0.8, 0.012, 0.4, 0, 0.635, 0.04, { gloss: 0.1, r: 0.004, ghost: true })
      for (const x of [-0.58, 0.58]) for (const y of [0.12, 0.34]) s.box('#6b3d24', 0.38, 0.17, 0.02, x, y, 0.28, WOOD).ball('#f0c667', 0.02, x, y + 0.085, 0.3, METAL)
      s.box('#f6f0e2', 0.26, 0.014, 0.34, 0.02, 0.645, 0.06, { r: 0, ry: 0.1 }).rod('#f0c667', 0.01, [0.1, 0.67, 0.14], [0.2, 0.74, 0.02], METAL)
      s.tube('#f0c667', 0.09, 0.02, 0.62, 0.64, -0.05, METAL).rod('#f0c667', 0.012, [0.62, 0.65, -0.05], [0.62, 0.9, -0.05], METAL).box('#2f9a72', 0.3, 0.09, 0.14, 0.62, 0.88, -0.02, { gloss: 0.9, r: 0.04 }).box('#d8ffe0', 0.24, 0.02, 0.08, 0.62, 0.87, -0.02, { glow: 1 }).halo('#a8ffc8', 0.6, 0.62, 0.9, 0.08)
      s.box('#17151c', 0.2, 0.09, 0.2, -0.6, 0.64, 0.02, { gloss: 0.7, r: 0.03 }).box('#c0392f', 0.24, 0.045, 0.07, -0.6, 0.735, 0.02, { gloss: 0.7, r: 0.02 })
    })
    const records = (x: number, z: number, w: number, h: number, rows: number, y0 = 0) => shelf(s, x, z, w, h, rows, '#4a2817', (_, y) => { const top = (h - 0.04) / rows - 0.08; let at = -w / 2 + 0.07; while (at < w / 2 - 0.09) { const t = 0.022 + roll() * 0.02; s.box(backs[Math.floor(roll() * 8)], t, top * (0.86 + roll() * 0.12), 0.28, at + t / 2, y, 0, { r: 0, gloss: 0.3, ghost: true, cell: 1 }); at += t + 0.003 } }, y0)
    if (stage >= 1) records(1.45, BACK + 0.22, 1.55, 1.7, 4); else { records(1.7, BACK + 0.22, 1, 0.9, 2); crate(s, 0.85, 0, -2.75, 0.45) }
    if (stage >= 2) {
      // Chester sofa and a gramophone.
      s.group(1.72, 0, -0.95, -1.15, () => { s.box('#8f3a22', 1.1, 0.24, 0.5, 0, 0.1, 0, { gloss: 0.6, r: 0.07, cell: 0.2 }).box('#8f3a22', 1.1, 0.42, 0.18, 0, 0.26, -0.22, { gloss: 0.6, r: 0.08, cell: 0.2 }); for (const x of [-0.53, 0.53]) s.box('#7d301b', 0.18, 0.44, 0.54, x, 0.1, 0, { gloss: 0.6, r: 0.08, cell: 0.2 }); for (const x of [-0.24, 0.24]) s.box('#a5472c', 0.45, 0.1, 0.42, x, 0.33, 0.03, { gloss: 0.6, r: 0.045 }); for (let i = 0; i < 8; i++) s.ball('#5c2212', 0.014, -0.4 + i * 0.115, 0.54 - (i % 2) * 0.1, -0.125) })
      s.group(-2.0, 0, -0.75, 0.7, () => { s.box('#5d3520', 0.46, 0.5, 0.42, 0, 0, 0, { ...WOOD, cell: 0.15 }).box('#7d4a2c', 0.36, 0.12, 0.34, 0, 0.5, 0, WOOD); vinyl(s, 0, 0.63, 0, 0.15, '#c0392f'); s.lathe('#f0c667', [[0.02, 0], [0.03, 0.1], [0.07, 0.24], [0.17, 0.36], [0.24, 0.4]], -0.14, 0.72, -0.12, { gloss: 1, rx: 0.5, rz: -0.3 }) })
      plant(s, -2.05, -2.65, 1.25, '#f0c667')
    }
    if (stage >= 3) for (let i = 0; i < 3; i++) goldDisc(s, -1.72 + i * 1.0 - (i === 1 ? 0 : 0), 0.98, '#e8edf5', 0.42)
    else goldDisc(s, -1.75, 1.05)
    pendant(s, -0.75, -1.35, '#ffd694', '#f0c667'); pendant(s, 1.35, -1.75, '#ffd694', '#f0c667')
    return { lamps: [warm(-0.75, -1.3, 3.9), warm(1.35, -1.6, 3.4), { p: [-0.7, 1.7, -2.7], color: '#ffc040', power: 1.1, soft: 0.3 }], sky: '#ffdca8', ground: '#7a3a26', fill: 0.3 }
  },
  azotea: (s, stage) => {
    frame(s, '#d9ff6b', false)
    const { w, d } = ROOM, dance = (x: number, z: number) => x > 1.3 && x < 3.95 && z > 0.45 && z < 2.05
    s.sheet((x, z) => stage >= 2 && dance(x, z) ? null : planks('#a9744a', '#bd855a', '#6e4428', 0.2)(x, z), [X0, 0, 0], [w, 0, 0], [0, 0, -d], 47, 32, { gloss: 0.35 })
    if (!flat) s.box('#4a4557', ROOM.lift + 0.2, 0.1, 1.75, LIFT_X, 0, -0.87, { cell: 0.3 }).box('#5a5468', ROOM.lift + 0.1, 1.1, 1.2, LIFT_X, 0.1, -2.5, { cell: 0.25 })
    // Rail of glass and brass, booth and string lights.
    for (let i = 0; i <= 6; i++) s.box('#e2b765', 0.04, 0.5, 0.04, X0 + 0.06 + i * (w - 0.12) / 6, 0, BACK + 0.05, METAL); s.rod('#e2b765', 0.022, [X0 + 0.06, 0.5, BACK + 0.05], [X1 - 0.06, 0.5, BACK + 0.05], METAL)
    for (let i = 0; i <= 4; i++) s.box('#e2b765', 0.04, 0.5, 0.04, X0 + 0.05, 0, -0.05 - i * 0.77, METAL); s.rod('#e2b765', 0.022, [X0 + 0.05, 0.5, -0.05], [X0 + 0.05, 0.5, BACK + 0.05], METAL)
    s.box('#2b2140', 2.1, 0.28, 1, 0, 0, -2.55, { gloss: 0.4, cell: 0.14 }).box('#d9ff6b', 2.1, 0.03, 0.02, 0, 0.12, -2.04, { glow: 1, pulse: 1 }).halo('#d9ff6b', 1.2, 0, 0.13, -2, 1, 0.4)
    s.box('#1d1930', 1.35, 0.5, 0.42, 0, 0.28, -2.25, { gloss: 0.5, r: 0.04, cell: 0.14 }); for (let i = 0; i < 7; i++) s.box(['#ff5f8f', '#ffd24a', '#4fd6ff'][i % 3], 0.12, 0.09 + Math.abs(Math.sin(i * 1.7)) * 0.26, 0.012, -0.5 + i * 0.167, 0.34, -2.035, { glow: 0.9, pulse: 1, r: 0 })
    for (const x of [-0.4, 0.4]) { s.box('#ddd8cc', 0.38, 0.05, 0.36, x, 0.78, -2.25, { gloss: 0.6 }); vinyl(s, x, 0.835, -2.25, 0.14, '#ff5f8f') } s.box('#23202b', 0.26, 0.07, 0.34, 0, 0.78, -2.25, PLASTIC)
    speaker(s, -1.32, 0, -2.75, 1.25, 0.2, '#d9ff6b'); speaker(s, 1.32, 0, -2.75, 1.25, -0.2, '#d9ff6b')
    const posts: V3[] = [[X0 + 0.1, 2.05, -0.1], [X0 + 0.1, 2.25, BACK + 0.1], [X1 - 0.1, 2.25, BACK + 0.1], [X1 - 0.1, 2.05, -0.1]]
    for (const p of posts) s.rod('#3a3340', 0.026, [p[0], 0, p[2]], p, METAL)
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [0, 2], [1, 3]]) { const p = posts[a], q = posts[b]; s.cable('#17151c', 0.008, p, q, 0.28); for (let i = 1; i < 9; i++) { const t = i / 9, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t - Math.sin(t * Math.PI) * 0.28 - 0.05, z = p[2] + (q[2] - p[2]) * t; s.ball('#ffdf9e', 0.034, x, y, z, { glow: 1, pulse: 0.3 }); if (i % 2) s.halo('#ffc873', 0.34, x, y, z, 0.3) } }
    const palm = (x: number, z: number, h: number) => s.group(x, 0, z, x, () => { s.tube('#e8e1d2', 0.2, 0.3, 0, 0, 0, { gloss: 0.4 }, 0.25); for (let i = 0; i < 6; i++) s.tube(i % 2 ? '#8a5f3c' : '#7a5232', 0.055 - i * 0.004, h / 6 + 0.02, Math.sin(i * 0.35) * 0.05, 0.28 + i * h / 6, 0, { sides: 9 }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; for (let k = 0; k < 4; k++) { const r = 0.1 + k * 0.14, y = 0.32 + h + 0.08 - k * k * 0.045; s.ball(k % 2 ? '#2f9a5c' : '#268550', 0.1, Math.sin(0.35 * 5) * 0.05 + Math.cos(a) * r, y, Math.sin(a) * r, { gloss: 0.4, ry: -a, rz: -0.25 - k * 0.24, sides: 8 }, 1.05, 0.14, 0.42) } } })
    palm(2.0, -1.0, 0.95); palm(-2.02, -0.55, 0.75)
    if (stage >= 1) s.group(-1.6, 0, -1.62, 0.45, () => { s.box('#e2574c', 1.0, 0.62, 0.36, 0, 0, 0, { gloss: 0.4, cell: 0.14 }).box('#f6efe2', 1.14, 0.06, 0.5, 0, 0.62, 0, { gloss: 0.8, cell: 0.14 }); for (let i = 0; i < 5; i++) s.box('#f6efe2', 0.06, 0.5, 0.015, -0.4 + i * 0.2, 0.05, 0.185, { r: 0, ghost: true }); for (let i = 0; i < 4; i++) s.tube(['#36c98a', '#ffd24a', '#ff5f8f', '#4fb8ff'][i], 0.03, 0.15, -0.42 + i * 0.1, 0.68, -0.08, { gloss: 1 }).tube('#17151c', 0.012, 0.06, -0.42 + i * 0.1, 0.83, -0.08); s.lathe('#bfeaff', [[0.03, 0], [0.012, 0.02], [0.012, 0.08], [0.06, 0.15]], 0.3, 0.68, 0.05, { gloss: 1, ghost: true }).tube('#ff7a3c', 0.05, 0.02, 0.3, 0.8, 0.05, { ghost: true }) })
    if (stage >= 2) { const c = ['#ff5f8f', '#4fd6ff', '#ffd24a', '#a77bff', '#d9ff6b']; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) s.box(c[(i * 2 + j * 3) % 5], 0.4, 0.02, 0.36, X0 + 1.3 + 0.225 + i * 0.442, 0.004, -0.45 - 0.2 - j * 0.4, { glow: 0.42, pulse: 1, gloss: 0.9, r: 0.006, ghost: true }); s.halo('#a77bff', 2.6, 0.3, 0.15, -0.9, 1, 0.35) }
    if (stage >= 3) { s.box('#14121a', 2.7, 1.35, 0.1, 0, 1.75, BACK - 0.05, { gloss: 0.5, cell: 0.4 }); const c = ['#ff5f8f', '#a77bff', '#4fd6ff', '#d9ff6b']; for (let i = 0; i < 16; i++) for (let j = 0; j < 7; j++) if (Math.hypot(i - 7.5, (j - 3) * 1.1) > 4.4) s.box(c[(i + j) % 4], 0.12, 0.13, 0.012, -1.24 + i * 0.165, 1.86 + j * 0.17, BACK + 0.005, { glow: 0.7, pulse: 1, r: 0 }); for (const x of [-1.3, 1.3]) s.rod('#3a3340', 0.04, [x, 0, BACK - 0.05], [x, 1.8, BACK - 0.05], METAL) }
    return { lamps: [{ p: [0, 2, -1.2], color: '#ffc070', power: 2.6, soft: 0.4 }, { p: [-1.6, 1.7, -1], color: '#ffb060', power: 1.6, soft: 0.3 }, { p: [1.7, 1.7, -1], color: '#ffb060', power: 1.6, soft: 0.3 }, { p: [0, 1.0, -1.8], color: '#d4ff5a', power: 0.7, soft: 0.4 }], sky: '#8f86d8', ground: '#6b4a5c', fill: 0.42, open: true }
  },
  tejado: s => {
    // The top while there is no rooftop club: tank, vents and the sign that is seen from the whole street.
    frame(s, '#d9ff6b', false)
    const { w, d, lift } = ROOM
    s.sheet((x, z) => x % 0.6 < 0.05 || z % 0.6 < 0.05 ? '#57516a' : '#676079', [X0, 0, 0], [w, 0, 0], [0, 0, -d], 47, 32, { gloss: 0.2 })
    for (const z of [-0.06, BACK + 0.06]) s.box('#7b7490', w + 0.2, 0.2, 0.14, 0, 0, z, { cell: 0.25, gloss: 0.2 }); s.box('#7b7490', 0.14, 0.2, d, X0 - 0.02, 0, BACK / 2, { cell: 0.25, gloss: 0.2 })
    s.box('#5a5468', lift + 0.2, 0.75, 1.9, LIFT_X, 0, -1, { cell: 0.25 }).box('#7b7490', lift + 0.3, 0.1, 2, LIFT_X, 0.75, -1, { cell: 0.3 }).box('#ff4a5e', 0.06, 0.06, 0.06, LIFT_X, 1.3, -1, { glow: 1, pulse: 1 }).rod('#c6ccd6', 0.014, [LIFT_X, 0.85, -1], [LIFT_X, 1.3, -1], METAL).halo('#ff4a5e', 0.6, LIFT_X, 1.33, -1, 1)
    for (const x of [-1.35, 0, 1.35]) s.rod('#2f2b38', 0.026, [x, 0, -2.05], [x, 1.45, -2.05], METAL).rod('#2f2b38', 0.02, [x, 0, -2.75], [x, 1.1, -2.05], METAL)
    s.rod('#2f2b38', 0.026, [-1.55, 0.6, -2.05], [1.55, 0.6, -2.05], METAL).rod('#2f2b38', 0.026, [-1.55, 1.4, -2.05], [1.55, 1.4, -2.05], METAL); for (const x of [-0.95, 0, 0.95]) s.halo('#d9ff6b', 1.9, x, 1.02, -1.9, 0.4)
    s.box('#8b919d', 0.6, 0.42, 0.5, -1.6, 0, -1.05, { gloss: 0.5, cell: 0.2 }).tube('#3a3744', 0.19, 0.03, -1.6, 0.42, -1.05).tube('#8b919d', 0.12, 0.35, 1.7, 0, -0.75, METAL).lathe('#a3acbc', [[0.17, 0], [0.19, 0.08], [0.04, 0.16]], 1.7, 0.38, -0.75, { gloss: 0.6 })
    for (let i = 0; i < 5; i++) crate(s, 0.2 + (i % 3) * 0.42, i > 2 ? 0.29 : 0, -0.7, 0.36, ['#c98f55', '#d8a468'][i % 2], i * 0.3)
    return { lamps: [{ p: [0, 1.0, -1.5], color: '#cfff5a', power: 2.4, soft: 0.5 }, { p: [1.9, 1.5, -0.4], color: '#ff9a6a', power: 0.7, soft: 0.3 }], sky: '#8f86d8', ground: '#4a4468', fill: 0.42, open: true }
  },
  calle: s => {
    const roll = dice(3), W = 11, front = 4.2, back = -4.6, mid = 0.55
    // The model stands on its own base, like a piece on a shelf.
    s.box('#2c2838', W + 0.5, 0.5, front - back + 0.5, mid, -0.86, (front + back) / 2, { r: 0.12, gloss: 0.4, cell: 0.5 })
    s.sheet((x, z) => z > 1.0 && z < 2.95 ? (Math.abs(z - 1.98) < 0.06 && x % 0.9 < 0.5 && x > 3.6 ? '#f3e6c8' : mix('#3b3848', '#423e50', roll())) : z % 0.45 < 0.06 || (x + (Math.floor(z / 0.45) % 2) * 0.3) % 0.6 < 0.05 ? '#8f8599' : '#aaa0b2', [mid - W / 2, -0.3, front], [W, 0, 0], [0, 0, back - front], 110, 88, { gloss: 0.45 })
    for (const z of [front - 1.0, front - 2.95]) s.box('#d6cdd9', W, 0.05, 0.09, mid, -0.31, z, { cell: 0.2, gloss: 0.3, r: 0.015 })
    for (let i = 0; i < 5; i++) s.box('#f3e6c8', 0.24, 0.008, 1.6, -3.5 + i * 0.42, -0.298, front - 1.98, { r: 0, cell: 0.3, ghost: true })
    const lamp = (x: number, z: number) => { s.tube('#23202b', 0.1, 0.1, x, -0.3, z, METAL).rod('#23202b', 0.032, [x, -0.3, z], [x, 2.15, z], { gloss: 0.6, sides: 8 }).rod('#23202b', 0.024, [x, 2.15, z], [x + (x < 0 ? 0.4 : -0.4), 2.25, z + 0.1], METAL).lathe('#23202b', [[0.17, 0], [0.12, 0.09], [0.03, 0.12]], x + (x < 0 ? 0.4 : -0.4), 2.15, z + 0.1, METAL).ball('#ffd9a0', 0.09, x + (x < 0 ? 0.4 : -0.4), 2.15, z + 0.1, { glow: 1 }).halo('#ffb866', 1.7, x + (x < 0 ? 0.4 : -0.4), 2.12, z + 0.2) }
    lamp(-3.6, 0.65); lamp(4.7, 0.65)
    const tree = (x: number, z: number, k: number) => s.group(x, -0.3, z, k, () => { s.box('#5c4a3a', 0.5, 0.05, 0.5, 0, 0, 0, { r: 0.01 }).tube('#6b4a34', 0.07, 0.9, 0, 0, 0, {}, 0.05); for (let i = 0; i < 9; i++) { const a = i * 2.4; s.ball(['#2f8a5a', '#3da36a', '#27774c'][i % 3], 0.3 + (i % 3) * 0.05, Math.cos(a) * 0.26, 1.15 + (i % 4) * 0.19, Math.sin(a) * 0.26, { gloss: 0.08, sides: 11 }) } })
    tree(-4.3, -0.4, 0.9); tree(5.35, -0.7, 1.4); tree(-3.7, -2.9, 2.2); tree(4.9, -3, 0.2)
    // Bench, bins, hydrant, terrace table.
    s.group(-3.35, -0.3, -0.35, 0.35, () => { for (let i = 0; i < 3; i++) s.box('#c98a54', 0.95, 0.04, 0.1, 0, 0.28, -0.12 + i * 0.12, WOOD); for (let i = 0; i < 2; i++) s.box('#c98a54', 0.95, 0.1, 0.03, 0, 0.42 + i * 0.13, -0.2, WOOD); for (const x of [-0.38, 0.38]) s.box('#23202b', 0.05, 0.62, 0.36, x, 0, -0.04, { gloss: 0.5 }) })
    s.tube('#e2574c', 0.09, 0.32, 4.15, -0.3, 0.75, { gloss: 0.6 }).ball('#e2574c', 0.095, 4.15, 0.04, 0.75, { gloss: 0.6 }).tube('#e2574c', 0.05, 0.26, 4.15, -0.12, 0.75, { rz: Math.PI / 2, gloss: 0.6 })
    s.box('#2f8f62', 0.42, 0.55, 0.36, 4.45, -0.3, -1.3, { gloss: 0.5, r: 0.05 }).box('#ffd24a', 0.42, 0.55, 0.36, 4.95, -0.3, -1.35, { gloss: 0.5, r: 0.05 }).box('#1d1b24', 0.44, 0.07, 0.4, 4.45, 0.25, -1.3, PLASTIC).box('#1d1b24', 0.44, 0.07, 0.4, 4.95, 0.25, -1.35, PLASTIC)
    // Cones and the red rope of the queue: tonight there is a list.
    for (const x of [-2.2, -1.55, -0.9]) s.tube('#f0c667', 0.09, 0.03, x, -0.3, 0.72, METAL).rod('#f0c667', 0.018, [x, -0.3, 0.72], [x, 0.18, 0.72], METAL).ball('#f0c667', 0.035, x, 0.2, 0.72, METAL)
    s.cable('#d0203a', 0.022, [-2.2, 0.15, 0.72], [-1.55, 0.15, 0.72], 0.14).cable('#d0203a', 0.022, [-1.55, 0.15, 0.72], [-0.9, 0.15, 0.72], 0.14)
    s.box('#a8263e', 0.9, 0.012, 0.55, -1.55, -0.3, 0.36, { r: 0, gloss: 0.03, cell: 0.15, ghost: true })
    s.block(6.2, 6, 3.3, 0.55, -0.3, -1.65)
    return { lamps: [{ p: [-3.2, 2.05, 0.85], color: '#ffb866', power: 5, soft: 0.2 }, { p: [4.3, 2.05, 0.85], color: '#ffb866', power: 5, soft: 0.2 }, { p: [0.3, 1.2, 0.9], color: '#ffc98a', power: 2.6, soft: 0.6 }], sky: '#8078c8', ground: '#3a3352', fill: 0.5, spots: [[-1.6, 3, 2.4], [0.5, 3.4, 2.4], [2.7, 3, 2.4]], open: true }
  },
}

export const PART_IDS = Object.keys(MAKE) as PartId[]
export function makeRoom(id: PartId, stage: number): { baked: Baked; mood: Mood } { const s = new Sculpt(), mood = MAKE[id](s, stage); return { baked: bake(s, mood), mood } }
/** Lamps only, for whoever walks through the room. */
export function moodOf(id: PartId, stage: number): Mood { return MAKE[id](new Sculpt(), stage) }
/** One room of the single-floor version. */
export function makeLow(make: PartId | Maker, stage: number, paint: Cover = {}): { baked: Baked; mood: Mood } { flat = true; cover = paint; try { const s = new Sculpt(), mood = (typeof make === 'string' ? MAKE[make] : make)(s, stage); return { baked: bake(s, mood), mood } } finally { flat = false; cover = {} } }
