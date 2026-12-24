/**
 * ARCADANZ PINBALL · one table per venue where the collective has played (owner's decision, 08/12/2026).
 * Pure data, no Phaser: the cabinet (frame, flippers, slings, outlanes, plunger, loop and ramp lanes) is shared,
 * and each table brings its own toys, colours, words and difficulty. Tables and art are original.
 */
export type TableId = 'antro' | 'amazonia' | 'shango' | 'jokano'

export type TableText = {
  /** Three stand-up targets at the top; completing them lights the Super Jackpot. */
  letters: [string, string, string]
  /** Timed mode started by two drop banks or a ramp right after a loop. */
  mode: string
  /** First ball message. */
  first: string
  /** Ball save message. */
  save: string
  /** Idle message before launching. */
  idle: string
  /** Name of the moving target that comes out from level 3. */
  mover?: string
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
}

/** A side lane: the guide rail at x from top to bottom; the lane runs between the rail and the outer wall. */
export type SideLane = { x: number; top: number; bottom: number }

export type MissionKey = 'letterSets' | 'banks' | 'saucers' | 'bestChain' | 'rages' | 'ragesDone' | 'supers' | 'minis' | 'multiballs' | 'skyramps'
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
  tagline: string
  story: string
  text: TableText
  layout: TableLayout
  /** Score thresholds for BRONCE, PLATA and ORO. */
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
    id: 'antro', order: 1, name: 'EL ANTRO', venue: 'Un antro de toda la vida', city: 'Cualquier barrio',
    tagline: 'Techo bajo, bola de espejos y el bajo pegando en el pecho.',
    story: 'La primera sala: barra pegajosa, humo, la cabina al fondo y la pista a reventar. Enciende B-P-M, tumba las dianas de la barra y aguanta la HORA PUNTA.',
    text: { letters: ['B', 'P', 'M'], mode: 'HORA PUNTA', first: 'BOLA 1 · Abren puertas.', save: 'BALL SAVE. Vuelve a la pista.', idle: 'Tira del lanzador. Suena el primer tema.', saucer: 'CABINA DEL DJ', mover: 'EL PORTERO', wizard: 'AFTER HASTA EL AMANECER', lanes: ['V', 'I', 'P'], sideNames: ['BAÑOS', 'TERRAZA'] },
    layout: {
      pops: [{ x: 132, y: 250, r: 17 }, { x: 196, y: 250, r: 17 }, { x: 164, y: 300, r: 17 }],
      drops: { x: 48, y: 320, count: 4, dx: 0, dy: 26 },
      // Speaker stack on the right wall, opposite the bar: B-P-M are side shots from the left flipper.
      letters: { at: [{ x: 304, y: 336, a: 90 }, { x: 304, y: 366, a: 90 }, { x: 304, y: 396, a: 90 }] },
      posts: [{ x: 164, y: 360, r: 5 }],
      guides: [[316, 304, 304, 320]],
      // Both side lanes: the orbit on the left (loop and spinner) and the terrace lane on the right.
      lanes: { left: { x: 62, top: 160, bottom: 300 }, right: { x: 262, top: 180, bottom: 300 } },
      // V-I-P rollovers under the DJ booth.
      topLanes: { xs: [118, 164, 210], y: 134 },
      // The DJ booth scoop on the right and a small flipper on the left button under the bar.
      saucer: { x: 226, y: 386, kick: { x: -5, y: -12 } },
      miniFlipper: { x: 72, y: 426, side: 1, len: 40 },
      gravity: 1.5,
    },
    bpm: 126,
    missions: [
      { key: 'letterSets', target: 1, label: 'Enciende B-P-M' },
      { key: 'banks', target: 2, label: 'Vacía la barra dos veces' },
      { key: 'saucers', target: 2, label: 'Entra 2 veces en la cabina del DJ' },
      { key: 'rages', target: 1, label: 'Llega a la HORA PUNTA' },
    ],
    ranks: [150_000, 400_000, 1_000_000],
    unlock: null,
    palette: { base: 0x0e0a14, floor: 0x1a1022, accent: 0xff3d8b, accent2: 0x9b5cff, accent3: 0xffc94a, rail: 0x3b2f48, css: '#ff3d8b' },
  },
  {
    id: 'amazonia', order: 2, name: 'AMAZONIA', venue: 'Amazonia Club', city: 'Alcalá de Henares',
    tagline: 'Columnas pintadas de neón, bolas de pinchos naranjas y murales de hojas.',
    story: 'Segunda sala, más grande y más rápida, como la de Alcalá: las bolas de pinchos naranjas hacen de bumpers, las columnas pintadas de neón rebotan, la cabina con su pantalla al fondo y el relieve verde en los carriles. El jaguar del relieve guarda la bola y enciende una letra. Enciende A-M-Z y desata la FIEBRE DE LA SELVA.',
    text: { letters: ['A', 'M', 'Z'], mode: 'FIEBRE DE LA SELVA', first: 'BOLA 1 · Bienvenida a la selva.', save: 'BALL SAVE. La selva te devuelve.', idle: 'Tira del lanzador. Ruge el sistema.', saucer: 'CUEVA DEL JAGUAR', mover: 'EL MONO LOCO', wizard: 'LA SELVA ARDE', lanes: ['S', 'O', 'L'], sideNames: ['RÍO', ''] },
    layout: {
      // The spiked totems sit in their own clearing on the right, away from the liana's way up.
      pops: [{ x: 172, y: 226, r: 15 }, { x: 226, y: 218, r: 15 }, { x: 250, y: 266, r: 15 }, { x: 194, y: 278, r: 15 }],
      drops: { x: 280, y: 330, count: 5, dx: 0, dy: 22 },
      // A fan of three targets over the totems.
      letters: { at: [{ x: 156, y: 180, a: -16 }, { x: 204, y: 174, a: 0 }, { x: 252, y: 180, a: 16 }] },
      posts: [{ x: 110, y: 380, r: 5 }, { x: 214, y: 392, r: 5 }],
      guides: [[70, 330, 92, 360]],
      // Only the river orbit on the left: the right side stays open for the liana's way down and the drop wall.
      lanes: { left: { x: 62, top: 176, bottom: 296 }, right: null },
      // S-O-L rollovers, offset from the letters so a ball out of a lane drops between them.
      topLanes: { xs: [152, 200, 248], y: 138 },
      saucer: { x: 40, y: 380, kick: { x: 4.5, y: -12 } },
      miniFlipper: { x: 252, y: 432, side: -1, len: 42 },
      // The liana: a raised ramp from the middle-left, over the top and down to the right flipper.
      ramp: {
        path: [[118, 334], [112, 290], [122, 240], [112, 190], [134, 144], [172, 118], [216, 112], [256, 126], [284, 158], [292, 206], [306, 252], [294, 300], [304, 350], [288, 404], [276, 444]],
        height: 30,
        exit: { x: -0.4, y: 4.5 },
      },
      gravity: 1.7,
    },
    bpm: 132,
    missions: [
      { key: 'saucers', target: 3, label: 'Visita 3 veces al jaguar' },
      { key: 'letterSets', target: 2, label: 'Enciende A-M-Z dos veces' },
      { key: 'skyramps', target: 3, label: 'Sube 3 veces por la liana' },
      { key: 'ragesDone', target: 1, label: 'Completa la FIEBRE DE LA SELVA' },
    ],
    ranks: [300_000, 800_000, 2_000_000],
    unlock: { table: 'antro', rank: 1 },
    palette: { base: 0x0b0a0e, floor: 0x141218, accent: 0xff3fae, accent2: 0xff7a1a, accent3: 0xb6ff2e, rail: 0x34323a, css: '#b6ff2e' },
  },
  {
    id: 'shango', order: 3, draft: true, name: 'SHANGÓ', venue: 'Sala Shangó', city: 'Sala del colectivo',
    tagline: 'Luz naranja, cegadoras LED, faroles de papel y la cabina a reventar.',
    story: 'Tercera sala, la más grande: el truss lleno de cabezas móviles naranjas, las cegadoras LED, los faroles de papel colgando y el letrero de DanzCollective encendido detrás de la cabina. Dos rampas elevadas, RAYO y TRUENO, se cruzan por encima de la mesa: encadénalas para el RELÁMPAGO; golpea el TAMBOR del centro para bloquear bolas y enciende S-H-G para desatar la TORMENTA DE FUEGO.',
    text: { letters: ['S', 'H', 'G'], mode: 'TORMENTA DE FUEGO', first: 'BOLA 1 · Se enciende el naranja.', save: 'BALL SAVE. Shangó te devuelve.', idle: 'Tira del lanzador. Truena el bajo.', saucer: 'EL TAMBOR', mover: 'EL RAYO', wizard: 'EL TRUENO DE SHANGÓ', lanes: ['L', 'E', 'D'], sideNames: ['FUEGO', ''], ramps: ['RAYO', 'TRUENO'] },
    layout: {
      // Built like an altar: two ramps with their mouths side by side that cross in an X above the lanterns, and the
      // drum between them at the end of the centre shot.
      pops: [{ x: 143, y: 212, r: 15 }, { x: 183, y: 212, r: 15 }, { x: 163, y: 248, r: 15 }],
      drops: { x: 257, y: 322, count: 4, dx: 9, dy: 18 },
      letters: { at: [{ x: 64, y: 364, a: -90 }, { x: 64, y: 390, a: -90 }, { x: 64, y: 416, a: -90 }] },
      posts: [],
      guides: [[88, 358, 103, 338], [146, 358, 133, 338], [176, 362, 191, 338], [231, 350, 226, 338]],
      lanes: { left: { x: 62, top: 170, bottom: 300 }, right: null },
      saucer: { x: 163, y: 302, kick: { x: 2.2, y: 6 } },
      miniFlipper: { x: 252, y: 432, side: -1, len: 42 },
      topLanes: { xs: [117, 163, 209], y: 114 },
      ramp: {
        path: [[118, 334], [117, 290], [118, 240], [128, 196], [156, 158], [196, 136], [238, 138], [274, 166], [292, 214], [298, 280], [296, 346], [288, 404], [276, 444]],
        height: 24,
        exit: { x: -0.4, y: 4.5 },
      },
      ramp2: {
        path: [[208, 334], [209, 290], [208, 240], [198, 196], [170, 158], [130, 136], [88, 138], [52, 166], [34, 214], [26, 280], [24, 346], [28, 404], [46, 444]],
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
    ],
    ranks: [400_000, 1_000_000, 2_500_000],
    unlock: { table: 'amazonia', rank: 1 },
    palette: { base: 0x0d0706, floor: 0x1a0e09, accent: 0xff6a1a, accent2: 0x22d8d0, accent3: 0xffd27a, rail: 0x3d2a20, css: '#ff6a1a' },
  },
  {
    id: 'jokano', order: 9, draft: true, name: 'EL AFTER', venue: 'Mesa extra de Jokano', city: 'Afterparty',
    tagline: 'El primer prototipo: club destrozado, la cabina sigue sonando.',
    story: 'Afterparty postapocalíptico. Rampas y loops seguidos suben el multiplicador; dos bancos de dianas despiertan la rabia de Jokano.',
    text: { letters: ['J', 'K', 'O'], mode: 'JOKANO RAGE', first: 'BOLA 1 · Jokano a dos manos.', save: 'BALL SAVE. Otra vez, Jokano.', idle: 'Tira del lanzador. La cabina sigue sonando.', saucer: '', mover: 'JOKANO' },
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
