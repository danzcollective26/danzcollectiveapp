/** Pieces of EL LOCAL that the building does not have: reception, floors, entrance and rooms under construction. */
import type { FloorId } from '../edificio/floors.ts'
import { flight, NEW_ROOMS } from './newRooms.ts'
import { BACK, crate, DECALS, makeLow, METAL, neon, planks, shell, STAFF, tiles, warm, X0, type Cover, type Decal, type Maker, type Staff } from '../edificio/rooms.ts'
import type { Baked, Mood } from '../edificio/bake.ts'
import { dice, mix, type Sculpt } from '../edificio/sculpt.ts'
import { AISLE, CENTER, ROW, type PlaceId } from './local.ts'
import { furnish, outside, SCENERY } from './cities.ts'
import { FLOORS, WALLS, type FloorKind, type Paint } from './looks.ts'
import type { CityId } from './more.ts'

export type LocalPart = PlaceId | 'obra' | 'suelo' | 'entrada'
/** Half of the width of the whole place. */
export const WIDE = CENTER + 2.5
const DEEP = -BACK

/** Crowd barrier, the kind that is in front of every stage. */
function fence(s: Sculpt, x: number, z: number, ry: number, w = 1.3) { s.group(x, 0, z, ry, () => { for (const y of [0.12, 0.72]) s.rod('#d8d3e2', 0.024, [-w / 2, y, 0], [w / 2, y, 0], METAL); for (let i = 0; i <= 8; i++) s.rod('#d8d3e2', i % 8 ? 0.011 : 0.024, [-w / 2 + i * w / 8, i % 8 ? 0.12 : 0, 0], [-w / 2 + i * w / 8, 0.72, 0], METAL) }) }
const recepcion: Maker = (s, stage) => {
  shell(s, (x, z) => (x + z) % 0.9 < 0.42 && z < 0.4 ? '#d9ff6b' : x % 1.17 < 0.03 || z % 1.06 < 0.03 ? '#4a4a50' : '#6a6a70', (x, y) => { const k = (x * 0.9 + y) % 0.7; return y > 1.2 ? '#e9e5da' : k < 0.1 ? '#6f8a2c' : '#a9cc4a' }, (_, y) => y > 1.2 ? '#d8d4c8' : '#93b43c', '#17151c', 0.3, '#d9ff6b')
  // Counter made of flight cases: list, stamp, wristbands and a lamp.
  flight(s, -0.95, 0, -1.5, 1.15, 0.5, 0.5); flight(s, 0.25, 0, -1.5, 1.15, 0.5, 0.5); s.box('#f3f0e8', 2.5, 0.05, 0.62, -0.35, 0.59, -1.5, { gloss: 0.3, r: 0.01, cell: 0.16 })
  s.box('#d9ff6b', 0.3, 0.012, 0.4, -0.1, 0.645, -1.42, { r: 0, ry: 0.15 }); for (let i = 0; i < 5; i++) s.box('#17151c', 0.2, 0.006, 0.018, -0.1, 0.658, -1.55 + i * 0.06, { r: 0, ry: 0.15 }); s.box('#17151c', 0.18, 0.05, 0.14, 0.35, 0.64, -1.4, { r: 0.01 }).tube('#ff5b4a', 0.045, 0.13, 0.35, 0.69, -1.4)
  for (let i = 0; i < 4; i++) s.ring(['#ff789f', '#ba9efa', '#8dd8c8', '#ffd24a'][i], 0.075, 0.022, 0.68, 0.665 + i * 0.045, -1.42, { gloss: 0.4 }); s.rod('#17151c', 0.016, [-1.35, 0.64, -1.6], [-1.35, 1.0, -1.65], METAL).rod('#17151c', 0.016, [-1.35, 1.0, -1.65], [-1.1, 1.08, -1.5], METAL).ball('#fff3d0', 0.08, -1.1, 1.05, -1.5, { glow: 1 })
  s.box('#17151c', 0.85, 1.35, 0.06, 1.75, 0, BACK + 0.06, { gloss: 0.5 }).box('#d9ff6b', 0.5, 0.18, 0.05, 1.75, 1.45, BACK + 0.06, { glow: 1, r: 0.01 }); crate(s, -2.0, 0, -2.75, 0.5); crate(s, -1.95, 0.4, -2.75, 0.38, '#d8a468', 0.3)
  if (stage >= 1) { fence(s, -2.0, -1.3, Math.PI / 2, 1.1); s.group(2.05, 0, -1.75, 0, () => { for (const k of [0, 2.1, 4.2]) s.rod('#17151c', 0.022, [Math.cos(k) * 0.22, 0, Math.sin(k) * 0.22], [0, 1.1, 0], METAL); s.tube('#17151c', 0.17, 0.26, 0, 1.1, 0.1, { rx: 1.1, gloss: 0.5 }).tube('#fff3d0', 0.14, 0.02, 0, 1.06, 0.24, { rx: 1.1, glow: 1 }) }) }
  if (stage >= 2) { for (const x of [-1.75, 1.15]) s.box('#17151c', 0.12, 1.75, 0.12, x, 0, -2.2, METAL); s.box('#17151c', 3.02, 0.12, 0.12, -0.3, 1.75, -2.2, METAL); for (let i = 0; i < 10; i++) s.ball('#fff3d0', 0.05, -1.6 + i * 0.29, 1.81, -2.12, { glow: 1, pulse: 1 }); for (const x of [-1.75, 1.15]) for (let i = 0; i < 5; i++) s.ball('#fff3d0', 0.045, x, 0.3 + i * 0.3, -2.12, { glow: 1, pulse: 1 }) }
  if (stage >= 3) { s.box('#ffd24a', 2.54, 0.03, 0.66, -0.35, 0.64, -1.5, { gloss: 1, r: 0.01, ghost: true }); for (let i = 0; i < 4; i++) s.group(X0 + 0.1, 0, -0.55 - i * 0.62, 0, () => s.box('#14121a', 0.05, 0.5, 0.44, 0, 1.1, 0, { r: 0.015 }).tube('#ffd24a', 0.17, 0.02, 0.035, 1.35, 0, { rz: Math.PI / 2, sides: 22, ghost: true })) }
  return { lamps: [warm(-0.9, -1.2, 4), warm(1.0, -1.1, 3.8), { p: [-0.7, 1.45, -2.7], color: '#c8ff5a', power: 1.5, soft: 0.4 }], sky: '#e8f0d8', ground: '#6a6a5a', fill: 0.4 }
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
/** Aisle and strip in front of the rooms: stage floor in Madrid, boards and sand in Ibiza and so on. */
function ground(s: Sculpt, from: number, back: number, city: CityId) {
  const c = SCENERY[city]
  s.sheet(c.strip, [-WIDE, 0, from], [WIDE * 2, 0, 0], [0, 0, -from], 100, Math.round(from / 0.13), { gloss: c.gloss }); s.sheet(c.aisle, [-AISLE, 0.001, from], [AISLE * 2, 0, 0], [0, 0, -DEEP - 0.14 - from], 26, 74, { gloss: c.gloss })
  for (const x of [-0.78, 0.78]) for (let z = from - 0.25; z > back; z -= 0.62) s.box(c.lines, 0.05, 0.006, 0.38, x, 0.004, z - 0.1, { r: 0, glow: 0.9, ghost: true })
  for (const k of [-1, 1]) s.box(c.wall, 0.16, 0.7, from, k * (WIDE + 0.08), 0, from / 2, { gloss: 0.15, r: 0.02, cell: 0.3 }).box(c.edge, 0.18, 0.05, from, k * (WIDE + 0.08), 0.7, from / 2, { glow: 0.5, cell: 0.3 })
}
const mood = (city: CityId, more: Mood['lamps'] = []): Mood => { const c = SCENERY[city], l = (x: number, z: number, power: number) => ({ ...warm(x, z, power), color: c.lamp }); return { lamps: [l(-3.3, 1.0, 3.3), l(3.3, 1.0, 3.3), l(0, 0.9, 3.2), l(0, -1.9, 2.6), ...more], sky: c.sky, ground: c.ground, fill: c.fill } }
const suelo = (city: CityId): Maker => s => {
  ground(s, ROW - DEEP - 0.14, -DEEP, city); for (const k of [-1, 1]) flight(s, k * 4.2, 0, 2.4, 1.0, 0.42, 0.45, 0.06 * k)
  s.tube('#e9e5da', 0.2, 0.09, -4.2, 0.52, 2.4).tube('#17151c', 0.09, 0.1, -4.2, 0.52, 2.4); furnish(s, city, WIDE, 2.2); return mood(city)
}
/** The way in: shutter, barriers and a piece of the city outside. */
const entrada = (city: CityId): Maker => s => {
  const front = 2.35, c = SCENERY[city]; ground(s, front, -DEEP, city)
  for (const k of [-1, 1]) {
    s.box(c.wall, WIDE - 1.2, 0.46, 0.2, k * (WIDE + 1.2) / 2, 0, front + 0.1, { gloss: 0.2, r: 0.02, cell: 0.25 }).box(c.edge, WIDE - 1.2, 0.05, 0.24, k * (WIDE + 1.2) / 2, 0.46, front + 0.1, { glow: 0.5, cell: 0.25 }); neon(s, '#d9ff6b', [k * 1.35, 0.3, front + 0.22], [k * (WIDE - 0.15), 0.3, front + 0.22], 0.02, 0.4)
    s.box('#17151c', 0.2, 1.5, 0.2, k * 1.25, 0, front + 0.1, { gloss: 0.4, r: 0.02, cell: 0.2 }); for (let i = 0; i < 6; i++) s.box(i % 2 ? '#17151c' : '#d9ff6b', 0.21, 0.16, 0.21, k * 1.25, 0.1 + i * 0.22, front + 0.1, { r: 0.01, glow: i % 2 ? 0 : 0.5 }); s.ball('#fff3d0', 0.12, k * 1.25, 1.6, front + 0.1, { glow: 1 })
    if (city === 'madrid') fence(s, k * 2.4, front + 0.75, 0, 1.6)
  }
  outside(s, city, WIDE, front)
  return mood(city, [{ p: [3, 2.2, front + 2.8], color: c.lamp, power: 3, soft: 0.2 }])
}
/** Walls and floors in the colours the player picked. */
function coverOf({ wall, floor }: Paint) {
  const f = FLOORS[floor], w = WALLS[wall].color, dark = mix(f.color || '#888888', '#000000', 0.28), light = mix(f.color || '#888888', '#ffffff', 0.14), roll = dice(31)
  const floors: Record<FloorKind, Cover['floor']> = { same: undefined, planks: planks(f.color, light, dark, 0.32), checks: tiles(f.color, '#2b2a2f', 0.47), terrazzo: () => { const n = roll(); return n > 0.93 ? '#b5644a' : n > 0.86 ? '#5f7a6c' : n > 0.8 ? '#f6f1e6' : f.color }, carpet: () => mix(f.color, dark, roll() * 0.5), concrete: (x, z) => x % 1.55 < 0.04 || z % 1.58 < 0.04 ? dark : mix(f.color, light, roll()), tiles: (x, z) => x % 0.5 < 0.05 || z % 0.5 < 0.05 ? '#d8b896' : mix(f.color, dark, (Math.floor(x / 0.5) * 7 + Math.floor(z / 0.5) * 3) % 4 / 6) }
  // A darker band below, so the wall does not look like a sheet of paper.
  const wallPaint = w ? (_: number, y: number) => y < 0.62 ? mix(w, '#000000', 0.16) : y < 0.67 ? mix(w, '#ffffff', 0.4) : w : undefined
  return { floor: floors[f.kind], wall: wallPaint } satisfies Cover
}
const MINE = { recepcion, obra, ...NEW_ROOMS } as const

/** People and signs of each place, in the coordinates of a left room. The first of each list is the one that gets hired. */
const helper = (id: Staff['id'], s: Staff): Staff => ({ ...s, id })
export const CREW: Record<PlaceId, readonly Staff[]> = {
  // Whoever has a room of their own is not in two places; only Baul can do that.
  ...STAFF, envios: [], recepcion: [{ id: 'mono', x: -0.35, z: -2.1, act: 'desk', from: 0 }], musica: [STAFF.musica[0], helper('crowd6', STAFF.musica[1])], video: [STAFF.video[0], helper('crowd2', STAFF.video[1])], primos: [STAFF.primos[0], helper('crowd4', STAFF.primos[1])], sello: [STAFF.sello[0], helper('crowd5', STAFF.sello[1])],
  azotea: [{ id: 'amanda', x: 0, z: -2.62, y: 0.28, act: 'decks', from: 0 }, { id: 'crowd0', x: -0.9, z: -1.15, ry: 0.4, act: 'dance', from: 2 }, { id: 'crowd2', x: 0.75, z: -1.25, ry: -0.5, act: 'dance', from: 2 }, { id: 'crowd3', x: 0.1, z: -1.6, ry: 0.1, act: 'dance', from: 3 }],
  tienda: [{ id: 'alpi', x: -0.95, z: -2.15, act: 'desk', from: 0 }, { id: 'crowd1', x: 1.1, z: -1.7, ry: 2.6, act: 'stand', from: 2 }], radio: [{ id: 'chicharro', x: -1.0, z: -2.5, ry: 0.35, act: 'desk', from: 0 }, { id: 'crowd3', x: 1.45, z: -2.95, act: 'desk', from: 2 }],
  arcade: [{ id: 'jokano', x: 0.1, z: -2.15, act: 'desk', from: 0 }, { id: 'crowd6', x: -1.5, z: -1.5, y: 0.05, ry: 2.8, act: 'dance', from: 2 }], sala: [{ id: 'tomy', x: -0.2, z: -2.45, y: 0.28, act: 'decks', from: 0 }, { id: 'crowd4', x: 1.1, z: -3.0, y: 0.28, ry: -0.2, act: 'desk', from: 1 }, { id: 'crowd0', x: -1.1, z: -2.1, y: 0.28, ry: 0.3, act: 'dance', from: 3 }],
}
export const SIGNS: Record<PlaceId, readonly Decal[]> = { ...(DECALS as Record<PlaceId, readonly Decal[]>), tienda: [{ art: 'tee-club', x: 1.0, y: 1.42, z: BACK + 0.06, w: 0.8, h: 0.8 }, { art: 'tee-disco', x: 1.8, y: 1.42, z: BACK + 0.06, w: 0.8, h: 0.8, from: 1 }], radio: [{ art: 'onair', x: -0.3, y: 1.6, z: BACK + 0.06, w: 1.1, h: 0.45, neon: true }], arcade: [], sala: [{ art: 'flor', x: -0.2, y: 1.25, z: BACK + 0.08, w: 1.1, h: 1.1, neon: true }], envios: [DECALS.envios![0], { art: 'fragil', x: 0.14, y: 1.7, z: BACK + 0.05, w: 0.74, h: 0.28 }], recepcion: [{ art: 'danz', x: -0.75, y: 1.42, z: BACK + 0.1, w: 2.3, h: 0.76, neon: true }] }

export function makePart(id: LocalPart, stage: number, mirror: boolean, city: CityId = 'madrid', paint: Paint = { wall: 0, floor: 0 }): { baked: Baked; mood: Mood } {
  const { baked, mood } = makeLow(id === 'suelo' ? suelo(city) : id === 'entrada' ? entrada(city) : id in MINE ? MINE[id as keyof typeof MINE] : id as FloorId, stage, coverOf(paint))
  if (!mirror) return { baked, mood }
  for (let i = 0; i < baked.position.length; i += 3) baked.position[i] *= -1
  for (let i = 0; i < baked.normal.length; i += 4) baked.normal[i] *= -1
  for (let i = 0; i < baked.index.length; i += 3) { const a = baked.index[i]; baked.index[i] = baked.index[i + 1]; baked.index[i + 1] = a }
  // Party spots swap sides with the room, so their stored light still matches.
  return { baked: { ...baked, halos: baked.halos.map(h => ({ ...h, p: [-h.p[0], h.p[1], h.p[2]] })) }, mood: { ...mood, lamps: mood.lamps.map(l => ({ ...l, p: [-l.p[0], l.p[1], l.p[2]] })) } }
}
