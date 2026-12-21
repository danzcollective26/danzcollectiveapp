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
  /** Names printed on the side lanes (left, right). */
  sideNames?: [string, string]
}

/** A side lane: the guide rail at x from top to bottom; the lane runs between the rail and the outer wall. */
export type SideLane = { x: number; top: number; bottom: number }

export type MissionKey = 'letterSets' | 'banks' | 'saucers' | 'bestChain' | 'rages' | 'ragesDone' | 'supers' | 'minis' | 'multiballs' | 'skyramps'
export type Mission = { key: MissionKey; target: number; label: string }

export type TableLayout = {
  pops: { x: number; y: number; r: number }[]
  /** Drop target bank: first target and step between targets; vertical banks use 8×20 targets. */
  drops: { x: number; y: number; count: number; dx: number; dy: number }
  letters: { xs: [number, number, number]; y: number }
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
  ramp?: { path: [number, number][]; height: number; exit: { x: number; y: number } }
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
      letters: { xs: [118, 164, 210], y: 162 },
      posts: [{ x: 164, y: 360, r: 5 }],
      guides: [],
      // Both side lanes: the orbit on the left (loop and spinner) and the terrace lane on the right.
      lanes: { left: { x: 62, top: 160, bottom: 300 }, right: { x: 262, top: 180, bottom: 300 } },
      // V-I-P rollovers under the DJ booth, right above the letters.
      topLanes: { xs: [118, 164, 210], y: 112 },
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
      pops: [{ x: 120, y: 236, r: 15 }, { x: 178, y: 220, r: 15 }, { x: 212, y: 272, r: 15 }, { x: 146, y: 290, r: 15 }],
      drops: { x: 280, y: 330, count: 5, dx: 0, dy: 22 },
      letters: { xs: [112, 162, 212], y: 146 },
      posts: [{ x: 110, y: 380, r: 5 }, { x: 214, y: 392, r: 5 }],
      guides: [[70, 330, 92, 360], [256, 300, 256, 318]],
      // Only the river orbit on the left: the right side stays open for the liana's way down and the drop wall.
      lanes: { left: { x: 62, top: 176, bottom: 296 }, right: null },
      // S-O-L rollovers, offset from the letters so a ball out of a lane drops between them.
      topLanes: { xs: [138, 186, 234], y: 124 },
      saucer: { x: 40, y: 380, kick: { x: 4.5, y: -12 } },
      miniFlipper: { x: 252, y: 432, side: -1, len: 42 },
      // The liana: a raised ramp from the middle-left, over the top and down to the right flipper.
      ramp: {
        path: [[118, 334], [117, 290], [114, 240], [118, 190], [136, 146], [168, 116], [214, 108], [256, 124], [286, 160], [300, 214], [302, 280], [298, 346], [288, 404], [276, 444]],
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
    story: 'Tercera sala, la más grande: el truss lleno de cabezas móviles naranjas, las cegadoras LED, los faroles de papel colgando y el letrero de DanzCollective encendido detrás de la cabina. Sube la bola por el RAYO, la rampa elevada que cruza toda la mesa; golpea el TAMBOR del centro para bloquear bolas y enciende S-H-G para desatar la TORMENTA DE FUEGO.',
    text: { letters: ['S', 'H', 'G'], mode: 'TORMENTA DE FUEGO', first: 'BOLA 1 · Se enciende el naranja.', save: 'BALL SAVE. Shangó te devuelve.', idle: 'Tira del lanzador. Truena el bajo.', saucer: 'EL TAMBOR', mover: 'EL RAYO', wizard: 'EL TRUENO DE SHANGÓ', lanes: ['L', 'E', 'D'], sideNames: ['TRUENO', 'FUEGO'] },
    layout: {
      // Three paper lanterns as bumpers, the drum in the centre as the lock, the drop bank on the left,
      // the RAYO raised ramp from the centre-left over the top to the right flipper and a small flipper on the right.
      pops: [{ x: 178, y: 226, r: 16 }, { x: 226, y: 240, r: 16 }, { x: 200, y: 282, r: 16 }],
      drops: { x: 48, y: 330, count: 4, dx: 0, dy: 24 },
      letters: { xs: [112, 162, 212], y: 160 },
      posts: [{ x: 214, y: 392, r: 5 }],
      guides: [[90, 358, 103, 338], [146, 358, 133, 338]],
      saucer: { x: 164, y: 346, kick: { x: 3, y: -12 } },
      miniFlipper: { x: 252, y: 432, side: -1, len: 42 },
      topLanes: { xs: [112, 162, 212], y: 112 },
      ramp: {
        path: [[118, 334], [117, 290], [116, 240], [120, 190], [136, 146], [168, 116], [214, 108], [256, 124], [286, 160], [300, 214], [302, 280], [298, 346], [288, 404], [276, 444]],
        height: 30,
        exit: { x: -0.4, y: 4.5 },
      },
      gravity: 1.6,
    },
    bpm: 128,
    missions: [
      { key: 'skyramps', target: 3, label: 'Sube 3 veces por el RAYO' },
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
      letters: { xs: [118, 164, 210], y: 150 },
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
export function rampGeometry(ramp: NonNullable<TableLayout['ramp']>) {
  const P = ramp.path, len: number[] = [0]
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
