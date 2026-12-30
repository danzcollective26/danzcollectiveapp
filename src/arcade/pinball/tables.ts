/**
 * ARCADANZ PINBALL · one table per venue where the collective has played (owner's decision, 08/12/2026).
 * Pure data, no Phaser: the cabinet (frame, flippers, slings, outlanes, plunger, loop and ramp lanes) is shared,
 * and each table brings its own toys, colours, words and difficulty. Tables and art are original.
 */
export type TableId = 'antro' | 'amazonia' | 'shango' | 'jokano'

export type TableText = {
  /** Three stand-up targets at the top; completing them lights the Super Jackpot. */
  letters: [string, string, string]
  /** Timed mode started by a full drop bank or a ramp right after a loop. */
  mode: string
  /** First ball message. */
  first: string
  /** Ball save message. */
  save: string
  /** Idle message before launching. */
  idle: string
  /** Name of the moving target that comes out from level 3. */
  mover?: string
  /** Name of the table's boss. */
  boss?: string
  /** Saucer award, only on tables that have one. A table with a saucer locks balls there for multiball. */
  saucer: string
  /** Final (wizard) mode, reached after a multiball, a completed mode and three letter sets. */
  wizard?: string
  /** Words on the three top rollover lanes (tables with top lanes). */
  lanes?: [string, string, string]
  /** Names of the raised ramps, for the messages (table with two ramps: hitting them alternately pays a combo). */
  ramps?: string[]
  /** Names printed on the side lanes (left, right). */
  sideNames?: [string, string]
  /** Name of a single raised ramp. */
  ramp?: string
  /** Short names for the 128-dot display: mode (10 characters), saucer (11) and the lines for the last ball and the tilt (21). */
  short: { mode: string; saucer: string; last: string; tilt: string }
}

/** A side lane: the guide rail at x from top to bottom; the lane runs between the rail and the outer wall. */
export type SideLane = { x: number; top: number; bottom: number }

export type MissionKey = 'letterSets' | 'banks' | 'saucers' | 'bestChain' | 'rages' | 'ragesDone' | 'supers' | 'minis' | 'multiballs' | 'skyramps' | 'bosses'
export type Mission = { key: MissionKey; target: number; label: string }

export type Spot = { x: number; y: number; a: number }
export type Ramp = { path: [number, number][]; height: number; exit: { x: number; y: number } }

export type TableLayout = {
  pops: { x: number; y: number; r: number }[]
  /** Drop target bank: first target and step between targets. The targets follow the line of the bank. */
  drops: { x: number; y: number; count: number; dx: number; dy: number }
  /** Stand-up targets. By default a row facing the player; `at` places each one with its own angle in degrees (90 faces left, -90 faces right). */
  letters: { at: [Spot, Spot, Spot] }
  /** Rubber posts. */
  posts: { x: number; y: number; r: number }[]
  /** Extra guide walls [x1, y1, x2, y2]. */
  guides: [number, number, number, number][]
  /** Kick-out hole that holds the ball and spots a letter. */
  saucer?: { x: number; y: number; kick: { x: number; y: number } }
  /** Upper flipper on the right button. Pivot and side (1 points right, -1 points left). */
  miniFlipper?: { x: number; y: number; side: 1 | -1; len: number }
  /**
   * Raised wire ramp (3D): a ball that rolls up through the mouth at the first point rides the path above the
   * playfield and drops out at the last point. Path in playfield pixels; height of the top in pixels.
   */
  ramp?: Ramp
  /** Second raised ramp, crossing above the first. */
  ramp2?: Ramp
  /**
   * Side lanes. Left: the orbit lane with the loop and spinner. Right: the ramp lane. Leave one out (null) to open
   * that side of the table. Undefined keeps the classic pair.
   */
  lanes?: { left: SideLane | null; right: SideLane | null }
  /** Three rollover lanes at the top, separated by short guides. Rolling all three raises the bonus multiplier. */
  topLanes?: { xs: [number, number, number]; y: number }
  /**
   * Extra height over the first table, in pixels. The flipper end keeps its coordinates and the table grows upwards,
   * so its top is at y = -extra; the camera follows the ball. Each venue is bigger than the one before.
   */
  extra?: number
  /** More flippers higher up the table (a second floor has its own pair). Side 1 points right (left button), -1 left. */
  upperFlippers?: { x: number; y: number; side: 1 | -1; len: number; button: 'left' | 'right' }[]
  /**
   * The table's boss: a big target that roams its own zone and takes `hits` blows. `slope` tilts its run, `bob` is its
   * vertical sway. The first venue has none; each later boss takes more hits and moves faster.
   */
  boss?: { x: number; y: number; r: number; amp: number; slope: number; bob: number; speed: number; hits: number }
  /** Length of the two main flippers: shorter leaves a wider gap to the drain. */
  flipperLen?: number
  /** Plunger: launch speed with no charge, and what a full charge adds. */
  plunger?: [number, number]
  /** Gravity: steeper tables play faster. */
  gravity: number
}

/** Where a target's light goes: `d` pixels in front of its face. */
export const inFront = (s: Spot, d: number) => { const r = s.a * Math.PI / 180; return { x: s.x - Math.sin(r) * d, y: s.y + Math.cos(r) * d } }
/** Drop targets with the angle of the bank; the face looks to the player, or to the middle of the table on a vertical bank. */
export function dropSpots(L: TableLayout): Spot[] {
  const d = L.drops, a = d.dx === 0 ? (d.x < 180 ? -90 : 90) : Math.atan2(d.dy, d.dx) * 180 / Math.PI
  return Array.from({ length: d.count }, (_, i) => ({ x: d.x + i * d.dx, y: d.y + i * d.dy, a }))
}
export const rampsOf = (L: TableLayout): Ramp[] => [L.ramp, L.ramp2].filter((r): r is Ramp => Boolean(r))

/** Arrows printed in front of each aimed shot. They light with what the shot is worth (see shotLights in scoring.ts). */
export type ShotSpot = { shot: 'loop' | 'ramp' | 'ramp2' | 'saucer'; x: number; y: number; a: number }
export function shotSpots(L: TableLayout): ShotSpot[] {
  const { left, right } = sideLanes(L), out: ShotSpot[] = []
  if (left) out.push({ shot: 'loop', x: left.cx, y: left.bottom + 16, a: 0 })
  if (right) out.push({ shot: 'ramp', x: right.cx - 2, y: right.bottom + 20, a: 0 })
  rampsOf(L).forEach((r, i) => out.push({ shot: i ? 'ramp2' : 'ramp', x: r.path[0][0], y: r.path[0][1] + 24, a: 0 }))
  if (L.saucer) { const s = L.saucer, side = s.x < 100 ? 1 : s.x > 200 ? -1 : 0; out.push({ shot: 'saucer', x: s.x + side * 13, y: s.y + 27, a: -side * 26 }) }
  return out
}
export const SHOT_COLORS = { jackpot: 0xffffff, mode: 0xff9a1f, lock: 0x3d8bff } as const
const CLASSIC_LANES = { left: { x: 62, top: 170, bottom: 300 }, right: { x: 262, top: 170, bottom: 300 } }
/** The side lanes of a layout, with the sensor centre of each (between the rail and the outer wall). */
export function sideLanes(L: TableLayout) {
  const l = L.lanes ?? CLASSIC_LANES
  return {
    left: l.left ? { ...l.left, cx: (6 + l.left.x) / 2 } : null,
    right: l.right ? { ...l.right, cx: (l.right.x + 320) / 2 } : null,
  }
}
/** Guides of the top lanes: one between each pair of lanes and one outside each end, 22 px long. */
export function topLaneGuides(L: TableLayout): [number, number, number, number][] {
  if (!L.topLanes) return []
  const { xs, y } = L.topLanes, g = (xs[1] - xs[0]) / 2
  return [xs[0] - g, (xs[0] + xs[1]) / 2, (xs[1] + xs[2]) / 2, xs[2] + g].map(x => [x, y - 11, x, y + 11])
}

export type TableDef = {
  id: TableId
  order: number
  name: string
  venue: string
  city: string
  /** How the agenda writes this venue, in lower case and without accents: ties the table to its real nights. */
  venueKeys?: string[]
  tagline: string
  story: string
  text: TableText
  layout: TableLayout
  /** Difficulty tier, 0 to 2: speed, ball save, side lanes and moving target (see levelInfo in scoring.ts). */
  tier: 0 | 1 | 2
  /** Size in words, for the table picker. */
  size: string
  /** Club beat tempo: drives the lights and the synthesized beat. */
  bpm: number
  /** Session missions: each pays 100.000 once per session. */
  missions: Mission[]
  ranks: [number, number, number]
  /** The table opens once this table reaches this rank index (1 = PLATA). */
  unlock: { table: TableId; rank: 0 | 1 | 2 } | null
  /** Not approved yet: shown only with every table open for testing (/test or ?mesas=todas). */
  draft?: true
  palette: { base: number; floor: number; accent: number; accent2: number; accent3: number; rail: number; css: string }
}

export const RANK_NAMES = ['BRONCE', 'PLATA', 'ORO'] as const

export const TABLES: TableDef[] = [
  {
    id: 'antro', order: 1, tier: 0, size: '1 planta', name: 'EL ANTRO', venue: 'Un antro de toda la vida', city: 'Cualquier barrio',
    tagline: 'Techo bajo, bola de espejos y el bajo pegando en el pecho.',
    story: 'Barra pegajosa, humo y la cabina al fondo. Tumba las dianas de la barra y empieza la HORA PUNTA. Enciende B-P-M y mete la bola en la cabina: a la segunda, multiball.',
    text: { letters: ['B', 'P', 'M'], mode: 'HORA PUNTA', first: 'BOLA 1 · Abren puertas.', save: 'Vuelve a la pista.', idle: 'Tira del lanzador. Suena el primer tema.', saucer: 'CABINA DEL DJ', mover: 'EL PORTERO', wizard: 'AFTER HASTA EL AMANECER', lanes: ['V', 'I', 'P'], sideNames: ['BAÑOS', 'TERRAZA'], short: { mode: 'HORA PUNTA', saucer: 'LA CABINA', last: 'ENCIENDEN LAS LUCES', tilt: 'TE VIO EL PORTERO' } },
    layout: {
      pops: [{ x: 132, y: 250, r: 17 }, { x: 196, y: 250, r: 17 }, { x: 164, y: 300, r: 17 }],
      // The bar stands against the wall, so the orbit behind the rail is wide enough for the ball.
      drops: { x: 22, y: 332, count: 3, dx: 0, dy: 30 },
      // Speaker stack on the right wall, opposite the bar: B-P-M are side shots from the left flipper.
      letters: { at: [{ x: 304, y: 336, a: 90 }, { x: 304, y: 366, a: 90 }, { x: 304, y: 396, a: 90 }] },
      posts: [{ x: 164, y: 360, r: 5 }],
      guides: [[316, 304, 304, 320]],
      // Both side lanes: the orbit on the left (loop and spinner) and the terrace lane on the right.
      lanes: { left: { x: 66, top: 160, bottom: 270 }, right: { x: 262, top: 180, bottom: 300 } },
      // V-I-P rollovers under the DJ booth.
      topLanes: { xs: [118, 164, 210], y: 134 },
      // The DJ booth scoop on the right and a small flipper on the left button under the bar.
      saucer: { x: 222, y: 370, kick: { x: -3, y: -4 } },
      miniFlipper: { x: 52, y: 426, side: 1, len: 30 },
      gravity: 1.5, plunger: [20.5, 4.5],
    },
    bpm: 126,
    missions: [
      { key: 'letterSets', target: 1, label: 'Enciende B-P-M' },
      { key: 'banks', target: 2, label: 'Vacía la barra dos veces' },
      { key: 'saucers', target: 2, label: 'Entra 2 veces en la cabina del DJ' },
      { key: 'rages', target: 1, label: 'Llega a la HORA PUNTA' },
    ],
    ranks: [150_000, 400_000, 4_500_000],
    unlock: null,
    palette: { base: 0x0e0a14, floor: 0x1a1022, accent: 0xff3d8b, accent2: 0x9b5cff, accent3: 0xffc94a, rail: 0x3b2f48, css: '#ff3d8b' },
  },
  {
    id: 'amazonia', order: 2, tier: 1, size: 'Planta y media', name: 'AMAZONIA', venue: 'Amazonia Club', city: 'Alcalá de Henares', venueKeys: ['amazonia'],
    tagline: 'Columnas pintadas de neón, bolas de pinchos naranjas y murales de hojas.',
    story: 'Neón, hojas y un caimán con mal despertar. Enciende A-M-Z y mete la bola en el jaguar: a la segunda, multiball. Tumba las dianas y sube la FIEBRE DE LA SELVA.',
    text: { letters: ['A', 'M', 'Z'], mode: 'FIEBRE DE LA SELVA', first: 'BOLA 1 · Bienvenida a la selva.', save: 'La selva te devuelve.', idle: 'Tira del lanzador. Ruge el sistema.', saucer: 'CUEVA DEL JAGUAR', mover: 'EL MONO LOCO', boss: 'EL CAIMÁN', wizard: 'LA SELVA ARDE', lanes: ['S', 'O', 'L'], sideNames: ['RÍO', ''], ramp: 'LA LIANA', short: { mode: 'FIEBRE', saucer: 'EL JAGUAR', last: 'EL CAIMÁN HA CENADO', tilt: 'LA SELVA NO SE MUEVE' } },
    layout: {
      extra: 220, flipperLen: 55,
      // The caiman swims along the river, right under the way out of the left orbit.
      boss: { x: 84, y: 138, r: 15, amp: 38, slope: 0.3, bob: 3, speed: 0.9, hits: 3 },
      // Four spiked totems in the canopy, at the top; two more guard the river halfway up.
      pops: [{ x: 172, y: 6, r: 15 }, { x: 226, y: -2, r: 15 }, { x: 250, y: 46, r: 15 }, { x: 194, y: 58, r: 15 }, { x: 160, y: 182, r: 14 }, { x: 204, y: 226, r: 14 }],
      drops: { x: 280, y: 330, count: 5, dx: 0, dy: 22 },
      // A fan of three targets over the totems.
      letters: { at: [{ x: 156, y: -40, a: -16 }, { x: 204, y: -46, a: 0 }, { x: 252, y: -40, a: 16 }] },
      posts: [{ x: 110, y: 380, r: 5 }, { x: 214, y: 392, r: 5 }],
      // The ledge on the right feeds the halfway flipper, which shoots back up to the canopy.
      guides: [[70, 330, 92, 360], [317, 118, 275, 142]],
      upperFlippers: [{ x: 268, y: 150, side: -1, len: 44, button: 'right' }],
      // Only the river orbit on the left: the right side stays open for the liana's way down and the drop wall.
      lanes: { left: { x: 62, top: -44, bottom: 76 }, right: null },
      // S-O-L rollovers, offset from the letters so a ball out of a lane drops between them.
      topLanes: { xs: [152, 200, 248], y: -82 },
      saucer: { x: 40, y: 380, kick: { x: 2, y: -4 } },
      miniFlipper: { x: 252, y: 432, side: -1, len: 42 },
      // The liana: a raised ramp from the middle-left, over the top and down to the right flipper.
      ramp: {
        path: [[118, 334], [110, 280], [124, 220], [104, 160], [118, 100], [100, 40], [112, -20], [128, -70], [172, -102], [216, -108], [256, -94], [284, -62], [296, 0], [288, 60], [306, 120], [292, 180], [306, 240], [294, 300], [304, 350], [288, 404], [276, 444]],
        height: 30,
        exit: { x: -0.4, y: 4.5 },
      },
      gravity: 1.6,
    },
    bpm: 132,
    missions: [
      { key: 'saucers', target: 3, label: 'Visita 3 veces al jaguar' },
      { key: 'letterSets', target: 2, label: 'Enciende A-M-Z dos veces' },
      { key: 'skyramps', target: 3, label: 'Sube 3 veces por la liana' },
      { key: 'ragesDone', target: 1, label: 'Completa la FIEBRE DE LA SELVA' },
      { key: 'bosses', target: 1, label: 'Vence a EL CAIMÁN (3 golpes)' },
    ],
    ranks: [300_000, 800_000, 3_500_000],
    unlock: { table: 'antro', rank: 1 },
    palette: { base: 0x0b0a0e, floor: 0x141218, accent: 0xff3fae, accent2: 0xff7a1a, accent3: 0xb6ff2e, rail: 0x34323a, css: '#b6ff2e' },
  },
  {
    id: 'shango', order: 3, tier: 2, size: '2 plantas', name: 'SHANGÓ', venue: 'Sala Shangó', city: '', venueKeys: ['shango'],
    tagline: 'Luz naranja, cegadoras LED, faroles de papel y la cabina a reventar.',
    story: 'Naranja hasta en las pestañas. RAYO y TRUENO seguidos hacen RELÁMPAGO. S-H-G abre el TAMBOR: dos bolas dentro, multiball. Tumba las dianas y cae la TORMENTA DE FUEGO.',
    text: { letters: ['S', 'H', 'G'], mode: 'TORMENTA DE FUEGO', first: 'BOLA 1 · Se enciende el naranja.', save: 'Shangó te devuelve.', idle: 'Tira del lanzador. Truena el bajo.', saucer: 'EL TAMBOR', mover: 'EL RAYO', boss: 'LA BOLA DE FUEGO', wizard: 'EL TRUENO DE SHANGÓ', lanes: ['L', 'E', 'D'], sideNames: ['FUEGO', ''], ramps: ['RAYO', 'TRUENO'], short: { mode: 'TORMENTA', saucer: 'EL TAMBOR', last: 'QUEDA UN TEMA', tilt: 'SALTARON LOS PLOMOS' } },
    layout: {
      // Two ramps with their mouths side by side cross in an X and climb to the second floor, with the drum between
      // them at the end of the centre shot.
      extra: 340, flipperLen: 51,
      // The fireball guards the stage, between the lanterns and the upper flippers.
      boss: { x: 163, y: -26, r: 18, amp: 82, slope: 0, bob: 14, speed: 1.3, hits: 5 },
      // Two floors. Three lanterns on the stage upstairs; downstairs two at the sides and one over the drum.
      pops: [{ x: 143, y: -132, r: 15 }, { x: 183, y: -132, r: 15 }, { x: 163, y: -96, r: 15 }, { x: 60, y: 226, r: 14 }, { x: 266, y: 216, r: 14 }, { x: 163, y: 214, r: 13 }],
      // The upper floor has its own pair of flippers, with a trapdoor between them to the floor below.
      upperFlippers: [{ x: 94, y: 92, side: 1, len: 40, button: 'left' }, { x: 232, y: 92, side: -1, len: 40, button: 'right' }],
      drops: { x: 257, y: 322, count: 4, dx: 9, dy: 18 },
      letters: { at: [{ x: 64, y: 364, a: -90 }, { x: 64, y: 390, a: -90 }, { x: 64, y: 416, a: -90 }] },
      posts: [],
      guides: [[88, 358, 103, 338], [146, 358, 133, 338], [176, 362, 191, 338], [231, 350, 226, 338], [10, 28, 86, 84], [317, 28, 240, 84]],
      lanes: { left: { x: 62, top: -170, bottom: -50 }, right: null },
      saucer: { x: 163, y: 302, kick: { x: 2.2, y: 6 } },
      topLanes: { xs: [117, 163, 209], y: -226 },
      ramp: {
        path: [[118, 334], [115, 280], [118, 230], [134, 180], [168, 132], [210, 84], [250, 34], [282, -14], [300, -40], [306, -20], [296, 0]],
        height: 24,
        exit: { x: -0.4, y: 4.5 },
      },
      ramp2: {
        path: [[208, 334], [211, 280], [208, 230], [192, 180], [158, 132], [116, 84], [76, 34], [44, -14], [26, -40], [20, -20], [30, 0]],
        height: 42,
        exit: { x: 0.4, y: 4.5 },
      },
      gravity: 1.6,
    },
    bpm: 128,
    missions: [
      { key: 'skyramps', target: 3, label: 'Sube 3 veces por las rampas' },
      { key: 'saucers', target: 3, label: 'Toca 3 veces el TAMBOR' },
      { key: 'letterSets', target: 2, label: 'Enciende S-H-G dos veces' },
      { key: 'ragesDone', target: 1, label: 'Completa la TORMENTA DE FUEGO' },
      { key: 'multiballs', target: 1, label: 'Desata un MULTIBALL' },
      { key: 'bosses', target: 1, label: 'Apaga LA BOLA DE FUEGO (5 golpes)' },
    ],
    ranks: [200_000, 700_000, 3_000_000],
    unlock: { table: 'amazonia', rank: 1 },
    palette: { base: 0x0d0706, floor: 0x1a0e09, accent: 0xff6a1a, accent2: 0x22d8d0, accent3: 0xffd27a, rail: 0x3d2a20, css: '#ff6a1a' },
  },
  {
    id: 'jokano', order: 9, tier: 0, size: '1 planta', draft: true, name: 'EL AFTER', venue: 'Mesa extra de Jokano', city: 'Afterparty',
    tagline: 'El primer prototipo: club destrozado, la cabina sigue sonando.',
    story: 'Afterparty postapocalíptico. Rampas y loops seguidos suben el multiplicador; las dianas despiertan la rabia de Jokano.',
    text: { letters: ['J', 'K', 'O'], mode: 'JOKANO RAGE', first: 'BOLA 1 · Jokano a dos manos.', save: 'Otra vez, Jokano.', idle: 'Tira del lanzador. La cabina sigue sonando.', saucer: '', mover: 'JOKANO', short: { mode: 'RABIA', saucer: '', last: 'ÚLTIMA BOLA', tilt: 'SIN FLIPPERS' } },
    layout: {
      pops: [{ x: 132, y: 250, r: 17 }, { x: 196, y: 250, r: 17 }, { x: 164, y: 300, r: 17 }],
      drops: { x: 48, y: 320, count: 4, dx: 0, dy: 26 },
      letters: { at: [{ x: 118, y: 150, a: 0 }, { x: 164, y: 150, a: 0 }, { x: 210, y: 150, a: 0 }] },
      posts: [],
      guides: [],
      gravity: 1.55,
    },
    bpm: 120,
    missions: [],
    ranks: [150_000, 400_000, 1_000_000],
    unlock: null,
    palette: { base: 0x0d0d10, floor: 0x16161b, accent: 0xff789f, accent2: 0x2fd3e0, accent3: 0xd9ff6b, rail: 0x3a3a40, css: '#ff789f' },
  },
]

export const tableById = (id: string | null | undefined) => TABLES.find(t => t.id === id) ?? TABLES[0]

export function rankFor(table: TableDef, score: number) {
  let rank = -1
  table.ranks.forEach((r, i) => { if (score >= r) rank = i })
  return rank
}

/** Locked unless the previous table reached the rank, or every table is opened for testing. */
export function isUnlocked(table: TableDef, bestOf: (id: TableId) => number, openAll = false) {
  if (openAll || !table.unlock) return true
  const prev = tableById(table.unlock.table)
  return bestOf(prev.id) >= prev.ranks[table.unlock.rank]
}

/** Return guides under the side lanes: a ball falling along the outer wall is steered into the inlane instead of the outlane. */
export const RETURN_GUIDES: [number, number, number, number][] = [[10, 436, 42, 460], [316, 436, 284, 460]]
/** Rails that carry the ball from the inlanes to the flippers. They reach the pivot: with a gap there, a ball let go from a raised bat sat in it. */
export const INLANE_GUIDES: [number, number, number, number][] = [[40, 516, 101, 559.4], [286, 516, 225, 559.4]]
/** Short deflectors above the side lanes: a ball that rolls down the wall is pushed off it, so an open lane catches bad
 * shots and not every ball that comes round the arch. */
export const LANE_STUBS: [number, number, number, number][] = [[8, 418, 20, 430], [318, 418, 306, 430]]
/** The moving target of levels 3 and 4 crosses the middle of the table on this line (clear of the posts, slings and mini flipper). */
export const MOVER = { x: 163, y: 428, r: 7, amp: 34 }

/** Raised ramp geometry shared by the physics and the 3D view: point at a distance along the path and height there. */
export function rampGeometry(ramp: Ramp) {
  // Catmull-Rom through the points of the path, so the wires and the ball follow a curve without corners.
  const K = ramp.path, P: [number, number][] = []
  for (let i = 0; i < K.length - 1; i++) {
    const [a, b, c, d] = [K[Math.max(0, i - 1)], K[i], K[i + 1], K[Math.min(K.length - 1, i + 2)]]
    for (let k = 0; k < 8; k++) {
      const t = k / 8, f = (j: 0 | 1) => b[j] + 0.5 * t * (c[j] - a[j] + t * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + t * (3 * (b[j] - c[j]) + d[j] - a[j])))
      P.push([f(0), f(1)])
    }
  }
  P.push(K[K.length - 1])
  const len: number[] = [0]
  for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
  const total = len[len.length - 1]
  const at = (d: number) => {
    let i = 1
    while (i < len.length - 1 && len[i] < d) i++
    const k = Math.max(0, Math.min(1, (d - len[i - 1]) / ((len[i] - len[i - 1]) || 1)))
    return { x: P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, y: P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k }
  }
  /** Climbs over the first 14 % of the path, stays up, comes down over the last 16 %. */
  const height = (d: number) => { const t = Math.max(0, Math.min(1, d / total)), sm = (x: number) => x * x * (3 - 2 * x); return ramp.height * (t < 0.14 ? sm(t / 0.14) : t > 0.84 ? sm((1 - t) / 0.16) : 1) }
  return { total, at, height }
}
