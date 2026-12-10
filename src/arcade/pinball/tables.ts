import { createWorld, polyline, type Bumper, type Flipper, type Scoop, type Segment, type Sensor, type World } from './engine.ts'

/**
 * DANZ PINBALL · tables. One table per venue where the collective has thrown parties (owner's decision,
 * 08/12/2026). Each table is bigger and harder than the previous one and is unlocked by a harder goal.
 * Table 1 is a generic dive club («El Antro»); table 2 is Amazonia Club (Alcalá) and waits for the
 * owner's references of the venue before it is built. Geometry lives in a 360×640 world.
 */
export const W = 360, H = 640
export const LANE_X = 335, LANE_REST_Y = 616

export type TableId = 'antro' | 'amazonia'
export type UnlockGoal = { table: TableId; rank: number; score: number; text: string }
export type TableMeta = { id: TableId; number: number; name: string; venue: string; tagline: string; built: boolean; unlock: UnlockGoal | null }

export const TABLES: TableMeta[] = [
  { id: 'antro', number: 1, name: 'EL ANTRO', venue: 'Un antro de toda la vida', tagline: 'Suelo pegajoso, cola en el baño y la cabina al fondo.', built: true, unlock: null },
  { id: 'amazonia', number: 2, name: 'AMAZONIA CLUB', venue: 'Amazonia Club · Alcalá', tagline: 'La segunda sala: más grande, más rápida y con más rutas.', built: false,
    unlock: { table: 'antro', rank: 3, score: 250_000, text: 'En EL ANTRO, llega a BACKSTAGE (3 misiones) y haz 250.000 puntos en la misma partida.' } },
]

/** Named spots the rules and the renderer share (lamps, labels, kickback). */
export type AntroLayout = {
  lanes: { id: string; x: number; letter: string }[]
  pops: Bumper[]
  drops: Segment[]
  standups: Segment[]
  scoop: Scoop
  flippers: Flipper[]
  slings: Segment[]
}

const ARC = { cx: 180, cy: 150, rx: 168, ry: 130 }
export function arcPoint(t: number): [number, number] {
  const a = Math.PI + t * Math.PI
  return [ARC.cx + Math.cos(a) * ARC.rx, ARC.cy + Math.sin(a) * ARC.ry]
}

function flipper(id: string, side: 1 | -1, px: number, py: number): Flipper {
  const rest = side === 1 ? 0.5 : Math.PI - 0.5, up = side === 1 ? -0.45 : Math.PI + 0.45
  return { id, side, px, py, len: 58, r0: 9, r1: 5, rest, up, angle: rest, omega: 0, pressed: false, speedUp: 28, speedDown: 14 }
}
const seg = (id: string, ax: number, ay: number, bx: number, by: number, r = 3, e = 0.5, extra: Partial<Segment> = {}): Segment => ({ id, ax, ay, bx, by, r, e, on: true, ...extra })
const line = (id: string, ax: number, ay: number, bx: number, by: number, dx: number, dy: number): Sensor => ({ id, ax, ay, bx, by, dx, dy })
const mirror = (x: number) => 334 - x

/** EL ANTRO: forgiving first table. Two orbits (baño / cabina), four DANZ lanes, three speaker pops, four glasses on the bar, three spotlights, the cloakroom scoop and MONOLITO's kickback. */
export function buildAntro(): { world: World; layout: AntroLayout } {
  const segments: Segment[] = []
  const arc: [number, number][] = []
  for (let i = 0; i <= 28; i++) arc.push(arcPoint(i / 28))
  segments.push(...polyline('wall', [[12, H + 40], [12, 150], ...arc.slice(1, -1), [348, 150], [348, H + 40]]))
  // Plunger lane and its one-way gate: out going up, closed coming down (it rolls into the cabina lane).
  segments.push(seg('wall', 322, H + 40, 322, 214))
  segments.push(seg('gate', 348, 186, 322, 208, 2.5, 0.3, { oneWay: { nx: -0.646, ny: -0.763 } }))
  segments.push(seg('wall', 322, LANE_REST_Y + 10, 348, LANE_REST_Y + 10))
  // Orbits: left «vuelta al baño», right «rampa de la cabina» with the three spotlights on its inner wall.
  segments.push(seg('wall', 52, 170, 52, 330))
  segments.push(seg('wall', 282, 204, 282, 266))
  const standups = [270, 296, 322].map((y, i) => seg(`focus-${i}`, 282, y, 282, y + 20, 3, 0.45))
  segments.push(...standups, seg('wall', 282, 346, 282, 360))
  // Deflectors at the orbit exits keep plunges and orbit returns out of the outlanes.
  segments.push(seg('wall', 12, 368, 46, 404), seg('wall', 322, 368, 288, 404))
  // Top lanes D-A-N-Z.
  const posts = [110, 145, 180, 215, 250]
  for (const x of posts) segments.push(seg('post', x, 64, x, 96, 3, 0.4))
  const lanes = ['D', 'A', 'N', 'Z'].map((letter, i) => ({ id: `lane-${i}`, x: (posts[i] + posts[i + 1]) / 2, letter }))
  // The bar: four glasses, one continuous slope so a ball never rests on top.
  const drops = [0, 1, 2, 3].map(i => { const x0 = 116 + i * 25, x1 = x0 + 25, y = (x: number) => 280 + (x - 116) * 0.25; return seg(`drop-${i}`, x0, y(x0), x1, y(x1), 3, 0.35) })
  segments.push(...drops)
  // Lower playfield: separators, inlane guides and slingshots (active hypotenuse kicks).
  segments.push(seg('wall', 36, 430, 36, 500), seg('wall', mirror(36), 430, mirror(36), 500))
  segments.push(seg('guide', 36, 500, 96, 556), seg('guide', mirror(36), 500, mirror(96), 556))
  const slingL = { a: [62, 425], b: [62, 485], c: [94, 507] }
  const slings = [
    seg('sling-0', slingL.a[0], slingL.a[1], slingL.c[0], slingL.c[1], 3, 0.3, { kick: 540 }),
    seg('sling-1', mirror(slingL.a[0]), slingL.a[1], mirror(slingL.c[0]), slingL.c[1], 3, 0.3, { kick: 540 }),
  ]
  segments.push(...slings,
    seg('wall', slingL.a[0], slingL.a[1], slingL.b[0], slingL.b[1]), seg('wall', slingL.b[0], slingL.b[1], slingL.c[0], slingL.c[1]),
    seg('wall', mirror(slingL.a[0]), slingL.a[1], mirror(slingL.b[0]), slingL.b[1]), seg('wall', mirror(slingL.b[0]), slingL.b[1], mirror(slingL.c[0]), slingL.c[1]))
  const pops: Bumper[] = [[145, 150], [205, 150], [175, 200]].map(([x, y], i) => ({ id: `pop-${i}`, x, y, r: 17, e: 0.4, kick: 430 }))
  const scoop: Scoop = { id: 'scoop', x: 88, y: 232, r: 11, holdMs: 1100, ejectVx: 300, ejectVy: 140, on: true }
  const flippers = [flipper('flipper-0', 1, 100, 566), flipper('flipper-1', -1, 234, 566)]
  const sensors: Sensor[] = [
    ...lanes.map(l => line(l.id, l.x - 14, 82, l.x + 14, 82, 0, 1)),
    line('loop', 14, 250, 50, 250, 0, -1), line('spinner', 14, 300, 50, 300, 0, -1),
    line('ramp', 284, 240, 320, 240, 0, -1),
    line('inlane-0', 38, 470, 60, 470, 0, 1), line('inlane-1', mirror(60), 470, mirror(38), 470, 0, 1),
    line('outlane-0', 14, 520, 34, 520, 0, 1), line('outlane-1', mirror(34), 520, mirror(14), 520, 0, 1),
  ]
  const world = createWorld(W, H, { segments, bumpers: pops, flippers, sensors, scoops: [scoop] })
  return { world, layout: { lanes, pops, drops, standups, scoop, flippers, slings } }
}

/** True when a ball rests at the bottom of the plunger lane, ready to be launched. */
export function ballInLane(b: { x: number; y: number; vx: number; vy: number }) {
  return b.x > 324 && b.y > LANE_REST_Y - 12 && Math.hypot(b.vx, b.vy) < 40
}
