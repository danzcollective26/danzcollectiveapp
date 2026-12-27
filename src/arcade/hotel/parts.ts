/** Pieces of EL LOCAL that the building does not have: reception, floors, entrance and rooms under construction. */
import { BACK, crate, DECALS, makeLow, METAL, neon, plant, screen, shell, speaker, STAFF, table, vinyl, warm, WOOD, X0, type Decal, type Maker, type Staff } from '../edificio/rooms.ts'
import type { Baked, Mood } from '../edificio/bake.ts'
import { dice, mix, type Sculpt } from '../edificio/sculpt.ts'
import { AISLE, CENTER, ROW, type PlaceId } from './local.ts'

export type LocalPart = PlaceId | 'obra' | 'suelo' | 'entrada'
/** Half of the width of the whole place. */
export const WIDE = CENTER + 2.5
const DEEP = -BACK

function sofa(s: Sculpt, x: number, z: number, ry: number, color: string, w = 1.25) {
  s.group(x, 0, z, ry, () => { const soft = { gloss: 0.12, r: 0.07, cell: 0.2 }; s.box(color, w, 0.24, 0.52, 0, 0.1, 0, soft).box(color, w, 0.44, 0.18, 0, 0.24, -0.23, soft); for (const k of [-1, 1]) s.box(mix(color, '#000000', 0.12), 0.18, 0.42, 0.56, k * (w / 2 + 0.03), 0.1, 0, soft).box(mix(color, '#ffffff', 0.18), w / 2 - 0.05, 0.1, 0.44, k * w / 4, 0.33, 0.03, { gloss: 0.12, r: 0.045 }) })
}
const recepcion: Maker = (s, stage) => {
  shell(s, (x, z) => { const k = 0.47, a = Math.floor(x / k), b = Math.floor(z / k), u = Math.abs(x % k - k / 2) + Math.abs(z % k - k / 2); return u < 0.09 ? '#e2574c' : (a + b) % 2 ? '#f3e6d2' : '#e9d8c0' }, (x, y) => y < 0.9 ? (x % 0.31 < 0.05 || y > 0.8 ? '#a8663c' : '#c17d4b') : '#33235f', (x, y) => y < 0.9 ? (x % 0.31 < 0.05 || y > 0.8 ? '#a8663c' : '#c17d4b') : '#33235f', '#5d3520', 0.7, '#d9ff6b')
  s.box('#a8263e', 1.5, 0.02, 1.0, -0.1, 0.001, -0.42, { gloss: 0.02, r: 0.006, cell: 0.12, ghost: true }); for (const k of [-1, 1]) s.box('#f0c667', 0.03, 0.006, 0.9, -0.1 + k * 0.67, 0.021, -0.42, { r: 0, ghost: true, cell: 0.12 })
  // Counter: ribbed front in lime, wooden top, bell, screen and flyers.
  s.group(-0.35, 0, -1.5, 0, () => {
    s.box('#2b2140', 2.5, 0.6, 0.5, 0, 0, 0, { gloss: 0.4, r: 0.05, cell: 0.16 }); for (let i = 0; i < 24; i++) s.tube(i % 2 ? '#d9ff6b' : '#bfe552', 0.048, 0.48, -1.15 + i * 0.1, 0.07, 0.25, { gloss: 0.5, sides: 8, ghost: true })
    s.box('#c98a54', 2.7, 0.07, 0.68, 0, 0.6, 0.02, { ...WOOD, cell: 0.14, r: 0.03 }).box('#d9ff6b', 2.4, 0.025, 0.02, 0, 0.03, 0.31, { glow: 1, pulse: 0.5 }).halo('#d9ff6b', 1.3, 0, 0.05, 0.35, 0.5, 0.35)
    s.lathe('#f0c667', [[0.09, 0], [0.085, 0.03], [0.05, 0.07], [0.012, 0.085]], 0.75, 0.68, 0.14, { gloss: 1 }).ball('#f0c667', 0.018, 0.75, 0.775, 0.14, METAL); screen(s, 0.5, 0.32, -0.7, 0.67, -0.04, '#d9ff6b', 0.1, true)
    for (let i = 0; i < 5; i++) s.box(['#ff5f8f', '#ffd24a', '#4fd6ff'][i % 3], 0.17, 0.012, 0.24, 0.2 + i * 0.012, 0.67 + i * 0.012, 0.08, { r: 0, ry: i * 0.13 }); vinyl(s, 1.08, 0.68, -0.05, 0.15, '#ff5f8f')
  })
  // Keys with the shape of small records, one for each client.
  s.box('#7d4a2c', 1.3, 0.8, 0.08, 1.55, 0.95, BACK + 0.05, { ...WOOD, cell: 0.2 }); for (let i = 0; i < 12; i++) s.tube(['#ff5f8f', '#ffd24a', '#4fd6ff', '#d9ff6b'][(i * 5) % 4], 0.075, 0.02, 1.08 + (i % 4) * 0.31, 1.13 + Math.floor(i / 4) * 0.23, BACK + 0.12, { rx: Math.PI / 2, gloss: 0.8, ghost: true })
  plant(s, -2.05, -2.7, 1.25, '#d9ff6b')
  if (stage >= 1) { sofa(s, -1.98, -0.85, 1.45, '#ff6f9f'); s.group(1.95, 0, -2.45, 0, () => table(s, '#c98a54', 0.6, 0.5, 0.42)); s.tube('#ff7a3c', 0.05, 0.13, 1.85, 0.42, -2.4, { gloss: 0.7 }).box('#f1ede4', 0.2, 0.02, 0.26, 2.05, 0.42, -2.4, { r: 0, ry: 0.3 }) } else { crate(s, 1.85, 0, -2.6, 0.46); crate(s, 1.8, 0.36, -2.62, 0.34, '#d8a468', 0.3) }
  if (stage >= 2) {
    s.group(1.98, 0, -1.55, -0.25, () => { s.box('#e2574c', 0.62, 1.35, 0.5, 0, 0, 0, { gloss: 0.6, r: 0.05, cell: 0.2 }).box('#bfeaff', 0.48, 0.92, 0.02, 0, 0.32, 0.25, { glow: 0.45, r: 0 }); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) s.tube(['#36c98a', '#ffd24a', '#ff5f8f', '#4fb8ff'][(i + r) % 4], 0.04, 0.18, -0.17 + i * 0.115, 0.37 + r * 0.3, 0.28, { gloss: 1, ghost: true }); s.halo('#9fdcff', 1.1, 0, 0.8, 0.35) })
    speaker(s, -2.0, 0, -1.85, 0.85, 0.7, '#d9ff6b')
  }
  if (stage >= 3) { for (let i = 0; i < 4; i++) s.group(X0 + 0.1, 0, -0.55 - i * 0.62, 0, () => s.box('#14121a', 0.05, 0.5, 0.44, 0, 1.1, 0, { gloss: 0.6, r: 0.015 }).tube('#f2b92e', 0.17, 0.02, 0.035, 1.35, 0, { rz: Math.PI / 2, gloss: 1, sides: 22, ghost: true }).tube('#7a1f3c', 0.055, 0.024, 0.036, 1.35, 0, { rz: Math.PI / 2, ghost: true })); s.box('#f2b92e', 2.74, 0.03, 0.72, -0.35, 0.655, -1.48, { gloss: 1, r: 0.01, cell: 0.2, ghost: true }) }
  return { lamps: [warm(-0.9, -1.2, 4), warm(1.0, -1.1, 3.6), { p: [-0.7, 1.45, -2.7], color: '#c8ff5a', power: 1.5, soft: 0.4 }], sky: '#cfb8ff', ground: '#8a5a48', fill: 0.4 }
}
/** Waiting for its turn: bare concrete, a ladder and boxes still to open. */
const obra: Maker = (s) => {
  const roll = dice(61)
  shell(s, (x, z) => x % 1.17 < 0.05 || z % 1.06 < 0.05 ? '#443f55' : mix('#565068', '#665f7b', roll()), () => mix('#5b5470', '#666080', roll()), () => mix('#514b66', '#5d5675', roll()), '#3a3548', 0.15, '#6b647b')
  for (let i = 0; i < 7; i++) crate(s, -1.7 + (i % 4) * 0.62, i > 3 ? 0.42 : 0, -2.55 + (i % 2) * 0.12, 0.5, ['#c98f55', '#d8a468', '#b97b45'][i % 3], (roll() - 0.5) * 0.5)
  s.group(1.4, 0, -2.6, 0, () => { for (const x of [-0.22, 0.22]) s.rod('#e8b62f', 0.03, [x, 0, 0.35], [x * 0.8, 1.7, -0.3], { gloss: 0.4 }); for (let i = 1; i < 7; i++) s.rod('#e8b62f', 0.02, [-0.21, i * 0.24, 0.35 - i * 0.093], [0.21, i * 0.24, 0.35 - i * 0.093], { gloss: 0.4 }) })
  s.group(1.75, 0, -1.2, 0.5, () => { s.tube('#d8d3e2', 0.17, 0.26, 0, 0, 0, { gloss: 0.5 }, 0.19).tube('#ff5f8f', 0.165, 0.02, 0, 0.25, 0, { gloss: 0.8 }).rod('#c98a54', 0.02, [0.05, 0.2, 0], [0.32, 0.6, 0.1]) }); s.tube('#4fd6ff', 0.15, 0.22, 1.3, 0, -1.0, { gloss: 0.5 }, 0.17)
  s.group(-1.5, 0, -1.1, 0.3, () => { for (const x of [-0.45, 0.45]) { s.rod('#8b8796', 0.025, [x, 0, -0.18], [x, 0.62, 0]); s.rod('#8b8796', 0.025, [x, 0, 0.18], [x, 0.62, 0]) } for (let i = 0; i < 9; i++) s.box(i % 2 ? '#1d1b24' : '#ffd24a', 0.14, 0.2, 0.04, -0.56 + i * 0.14, 0.42, 0.02, { gloss: 0.3, r: 0 }) })
  return { lamps: [warm(0, -1.2, 2.6)], sky: '#8f86c8', ground: '#4a4468', fill: 0.36 }
}
/** Aisle and strip in front of the rooms. */
function ground(s: Sculpt, from: number) {
  const paint = (x: number, z: number) => {
    const wx = Math.abs(x - WIDE); if (wx < 0.62) return wx > 0.52 ? '#d9ff6b' : (Math.floor(x / 0.18) + Math.floor(z / 0.18)) % 2 ? '#5a3a86' : '#64429a'
    const u = x % 0.92, v = z % 0.92; return u < 0.04 || v < 0.04 ? '#c9b6c4' : u < 0.2 && v < 0.2 ? '#ff8fb0' : (Math.floor(x / 0.92) + Math.floor(z / 0.92)) % 2 ? '#efe0dc' : '#e4d2d6'
  }
  s.sheet(paint, [-WIDE, 0, from], [WIDE * 2, 0, 0], [0, 0, -from], 124, Math.round(from / 0.093), { gloss: 0.55 })
  s.sheet((x, z) => paint(x + WIDE - AISLE, z + from), [-AISLE, 0, 0], [AISLE * 2, 0, 0], [0, 0, -DEEP - 0.14], 20, 36, { gloss: 0.55 })
}
const suelo: Maker = s => {
  ground(s, ROW - DEEP - 0.14)
  for (const k of [-1, 1]) { s.box('#6b647b', 0.16, 0.7, ROW - DEEP, k * (WIDE + 0.08), 0, (ROW - DEEP) / 2, { gloss: 0.15, r: 0.02, cell: 0.3 }).box('#d9ff6b', 0.18, 0.05, ROW - DEEP, k * (WIDE + 0.08), 0.7, (ROW - DEEP) / 2, { gloss: 0.5, cell: 0.3 }); plant(s, k * (WIDE - 0.35), 1.5, 1.35, '#fff1df'); sofa(s, k * 3.2, 2.35, Math.PI, k > 0 ? '#4fb8d6' : '#ffb347', 1.4) }
  return { lamps: [warm(-3.3, 1.0, 3.4), warm(3.3, 1.0, 3.4), warm(0, 0.9, 3.2), warm(0, -1.9, 2.6)], sky: '#e3cfff', ground: '#9a6a6a', fill: 0.44 }
}
/** The way in: front wall, door mat, rope and a piece of street. */
const entrada: Maker = s => {
  const front = 2.35, roll = dice(4); ground(s, front)
  for (const k of [-1, 1]) {
    s.box('#6b647b', 0.16, 0.7, front, k * (WIDE + 0.08), 0, front / 2, { gloss: 0.15, r: 0.02, cell: 0.3 }).box('#d9ff6b', 0.18, 0.05, front, k * (WIDE + 0.08), 0.7, front / 2, { gloss: 0.5, cell: 0.3 })
    s.box('#4a3486', WIDE - 1.2, 0.46, 0.2, k * (WIDE + 1.2) / 2, 0, front + 0.1, { gloss: 0.3, r: 0.02, cell: 0.25 }).box('#d9ff6b', WIDE - 1.2, 0.06, 0.24, k * (WIDE + 1.2) / 2, 0.46, front + 0.1, { gloss: 0.5, cell: 0.25 }); neon(s, '#ff5f8f', [k * 1.35, 0.3, front + 0.22], [k * (WIDE - 0.15), 0.3, front + 0.22], 0.02, 0.4)
    s.box('#2b2140', 0.26, 1.25, 0.26, k * 1.25, 0, front + 0.1, { gloss: 0.4, r: 0.04, cell: 0.2 }).ball('#ffd9a0', 0.15, k * 1.25, 1.4, front + 0.1, { glow: 1 }).halo('#ffb866', 1.5, k * 1.25, 1.4, front + 0.2)
    plant(s, k * 1.75, front + 0.6, 1.2, '#ff5f8f', -0.06); plant(s, k * (WIDE - 0.4), 1.75, 1.3, '#fff1df')
  }
  sofa(s, 3.5, 1.95, Math.PI, '#4fb8d6', 1.5)
  for (const [x, z] of [[-4.0, 1.75], [-2.7, 1.98], [-1.55, 2.02]] as const) s.tube('#f0c667', 0.09, 0.03, x, 0, z, METAL).rod('#f0c667', 0.02, [x, 0, z], [x, 0.5, z], METAL).ball('#f0c667', 0.036, x, 0.52, z, METAL)
  s.cable('#d0203a', 0.024, [-4, 0.47, 1.75], [-2.7, 0.47, 1.98], 0.16).cable('#d0203a', 0.024, [-2.7, 0.47, 1.98], [-1.55, 0.47, 2.02], 0.14)
  // Pavement and road.
  s.sheet((x, z) => z > 5 ? (z < 5.08 ? '#d6cdd9' : x % 0.5 < 0.05 || z % 0.5 < 0.05 ? '#7d7389' : '#988da3') : z > 4.9 || z < 0 ? '#d6cdd9' : z < 0 ? (z > 1.42 ? '#d6cdd9' : x % 0.5 < 0.05 || z % 0.5 < 0.05 ? '#7d7389' : '#988da3') : Math.abs(z - 2.9) < 0.05 && x % 1 < 0.55 ? '#f3e6c8' : mix('#3b3848', '#433f52', roll()), [-WIDE - 3, -0.06, front + 6.6], [WIDE * 2 + 6, 0, 0], [0, 0, -6.6], 170, 66, { gloss: 0.4 })
  s.box('#1d1b24', 1.7, 0.02, 0.8, 0, -0.045, front + 0.65, { r: 0, gloss: 0.03, cell: 0.15, ghost: true }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s.ring('#d9ff6b', 0.09, 0.016, Math.sin(a) * 0.16, -0.022, front + 0.65 + Math.cos(a) * 0.16, { sides: 14, gloss: 0.1 }) }
  return { lamps: [warm(-3.3, 1.0, 3.2), warm(3.3, 1.0, 3.2), warm(0, 0.9, 3.4), warm(0, -1.9, 2.6), { p: [-1.25, 1.5, front + 0.45], color: '#ffb866', power: 2.4, soft: 0.2 }, { p: [1.25, 1.5, front + 0.45], color: '#ffb866', power: 2.4, soft: 0.2 }], sky: '#e3cfff', ground: '#9a6a6a', fill: 0.44 }
}
const MINE = { recepcion, obra, suelo, entrada } as const

/** People and signs of each place, in the coordinates of a left room. The first of each list is the one that gets hired. */
export const CREW: Record<PlaceId, readonly Staff[]> = {
  ...STAFF, envios: [], recepcion: [{ id: 'mono', x: -0.35, z: -2.1, act: 'desk', from: 0 }],
  azotea: [{ id: 'amanda', x: 0, z: -2.62, y: 0.28, act: 'decks', from: 0 }, { id: 'crowd0', x: -0.9, z: -1.15, ry: 0.4, act: 'dance', from: 2 }, { id: 'crowd2', x: 0.75, z: -1.25, ry: -0.5, act: 'dance', from: 2 }, { id: 'crowd3', x: 0.1, z: -1.6, ry: 0.1, act: 'dance', from: 3 }],
}
export const SIGNS: Record<PlaceId, readonly Decal[]> = { ...(DECALS as Record<PlaceId, readonly Decal[]>), envios: [DECALS.envios![0], { art: 'fragil', x: 0.14, y: 1.7, z: BACK + 0.05, w: 0.74, h: 0.28 }], recepcion: [{ art: 'danz', x: -0.75, y: 1.42, z: BACK + 0.1, w: 2.3, h: 0.76, neon: true }] }

export function makePart(id: LocalPart, stage: number, mirror: boolean): { baked: Baked; mood: Mood } {
  const { baked, mood } = makeLow(id in MINE ? MINE[id as keyof typeof MINE] : id as Exclude<PlaceId, 'recepcion'>, stage)
  if (!mirror) return { baked, mood }
  for (let i = 0; i < baked.position.length; i += 3) baked.position[i] *= -1
  for (let i = 0; i < baked.normal.length; i += 4) baked.normal[i] *= -1
  for (let i = 0; i < baked.index.length; i += 3) { const a = baked.index[i]; baked.index[i] = baked.index[i + 1]; baked.index[i + 1] = a }
  // Party spots swap sides with the room, so their stored light still matches.
  return { baked: { ...baked, halos: baked.halos.map(h => ({ ...h, p: [-h.p[0], h.p[1], h.p[2]] })) }, mood: { ...mood, lamps: mood.lamps.map(l => ({ ...l, p: [-l.p[0], l.p[1], l.p[2]] })) } }
}
