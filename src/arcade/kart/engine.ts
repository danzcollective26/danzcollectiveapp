import type { GhostRun } from './ghost.ts'
import { DEFAULT_BUILD, KART_COLORS, buildKey, kartStats, normalizeBuild, type KartBuild, type Tune } from './garage.ts'

export type KartMode = 'race' | 'duel' | 'time' | 'career'
/** Modes with three CPU rivals on the grid. */
export const withCrew = (mode: KartMode) => mode === 'race' || mode === 'career'
export type TrackId = 'dock' | 'backstage' | 'speedway' | 'vinilo' | 'terraza' | 'ocho' | 'cuesta'
export type Point = { x: number; y: number }
export type KartInput = { turn: number; drift: boolean; brake: boolean; throttle?:number; pit?:boolean; item?:boolean; vector?: Point }
/** v8 OBJETOS: what a DANZ box gives you. TURBO now, a CHARCO (oil) dropped behind, or an ESCUDO that soaks one hit. */
export type ItemKind = 'turbo' | 'charco' | 'escudo' | 'onda'
/** A row of boxes across the road: at in lap progress, offsets across it. */
export type ItemBox = { at: number; offset: number }
export type Drop = { x: number; y: number; z: number; until: number; owner: number }
export type PadKind = 'boost' | 'slick' | 'rough' | 'spin'
/** A patch of road with its own physics: at/span in lap progress, offset/width across the road (left is negative). */
export type Pad = { kind: PadKind; at: number; span: number; offset: number; width: number; force: number }
/** Live hazards: each circuit has one moving thing that forces a decision (timing or line), driven by race time. */
export type HazardKind = 'forklift' | 'co2' | 'drone' | 'arm' | 'sprinkler'
export type Hazard = { kind: HazardKind; at: number; period: number; phase: number; side: 1 | -1 }
export type HazardState = { kind: HazardKind; active: boolean; solid: boolean; x: number; y: number; angle: number; ax: number; ay: number; bx: number; by: number; radius: number; lateral: number; amount: number; span: number }
/** ATAJO: a narrow side road between two points of the lap. Progress along it maps onto the lap it skips. */
export type Shortcut = { name: string; points: Point[]; lengths: number[]; length: number; from: number; span: number; width: number; surface: 'gravel' | 'plank'; z: [number, number]; drag: number }
/** z: road height per point (bridges, hills). Flat circuits are all zero. */
export type Track = { id: TrackId; name: string; subtitle: string; points: Point[]; z: number[]; length: number; lengths: number[]; accent: string; pads: Pad[]; hazards: Hazard[]; reverse: boolean; shortcut: Shortcut | null; boxes: ItemBox[]; discs: ItemBox[] }
export type Car = Point & {
  id: number; angle: number; speed: number; progress: number; distance: number
  laps: number; checkpoint: number; charge: number; boosting: number
  drifting: boolean; finishedAt: number | null; lapAt: number; bestLap: number | null
  build:KartBuild; steering:number; health:number; tires:number; damageCooldown:number; impacts:number
  pitRequested:boolean; pitHeld:boolean; pit:number|null; service:number; tow:number; stops:number
  /** Career workshop levels; absent in every other mode. */
  tune?: Tune
  /** Height above the ground (bridges, hills); 0 when absent. */
  z?: number
  /** SALIDA PERFECTA: gas pressed in the last half second of the countdown. */
  launch?: 'perfect' | 'early'
  /** OBJETOS: the item you carry, seconds of shield left, and whether the item button is still held. */
  item?: ItemKind | null; shield?: number; itemHeld?: boolean
  /** Race time and owner of the last CHARCO that spun this kart. */
  spun?: number; spunBy?: number
  /** v9 REBUFO: 0..1, builds while you tuck in behind another kart. */
  draft?: number
  /** v10 DERRAPE: side the drift is locked to (1 right, -1 left) while the button is held. */
  driftDir?: 1 | -1
  /** v9: seconds of stalled engine after jumping the start. */
  stall?: number
  /** v9 ONDA: race time and sender of the last bass wave that hit this kart. */
  waved?: number; wavedBy?: number
  /** v11 VINILOS in the bag (0..DISC_MAX): each one adds a little top speed. */
  discs?: number
}
export type Race = {
  mode: KartMode; track: TrackId; phase: 'ready' | 'countdown' | 'playing' | 'paused' | 'finished'
  resume: 'countdown' | 'playing'; cars: Car[]; elapsed: number; countdown: number; carry: number; reverse?: boolean
  /** Countdown left when each human first pressed gas (null: not pressed yet). */
  revs?: (number | null)[]
  /** Time trial only: the run to chase. Never touches the simulation. */
  ghost?: GhostRun | null
  /** OBJETOS on (Crew Race and duel): when each box is back (race ms), and the CHARCOS on the road. */
  items?: boolean; boxes?: number[]; drops?: Drop[]
  /** v11 VINILOS: when each record is back on the road (race ms). They come and go with OBJETOS. */
  discs?: number[]
  /** Career cups make the crew faster: a multiplier on CPU top speed (1 = Crew Race). */
  cpuPace?: number
  /** v14 RELAJADA: no stall on an early launch and walls hurt the player's kart about half as much. */
  easy?: boolean
}
export const KART_WIDTH = 1000, KART_HEIGHT = 720, ROAD_WIDTH = 116, KART_RADIUS = 18
export const LAUNCH_WINDOW = 500, EARLY_REV = 1500
/** Time trials keep three laps so records, ghosts and medals stay comparable. */
export const RACE_LAPS = 3, RACE_LIMIT = 180000, KART_RECORD_KEY = 'danzporter-best-v4'
export const PIT_ENTRY=.015,PIT_EXIT=.15,PIT_OFFSET=ROAD_WIDTH/2+32,SERVICE_MS=3500,TOW_MS=3000
/** Drift charge tiers, as in the genre: blue (short), orange (medium) and purple (long) release boosts. */
export const DRIFT_TIERS = [.35, .7, 1] as const
const DRIFT_BOOST = [0, .8, 1.1, 1.45]
export function driftTier(charge: number): 0 | 1 | 2 | 3 { return charge >= DRIFT_TIERS[2] ? 3 : charge >= DRIFT_TIERS[1] ? 2 : charge >= DRIFT_TIERS[0] ? 1 : 0 }
/**
 * v10 DERRAPE. Turning hard on grip scrubs speed (up to TYRE_SCRUB of top speed), so holding gas around the
 * centre line is no longer the fastest way round. A drift scrubs nothing, locks to the side it began on (the
 * wheel only opens or tightens the arc) and its release kicks the kart forward besides the turbo.
 */
export const TYRE_SCRUB = .2
/** v13: the release punches (expert review): 22/34/46 by tier instead of 9 per tier. */
const DRIFT_KICK = [0, 22, 34, 46]
export function driftSteer(dir: 1 | -1, steering: number) { return dir*clamp(.6+.4*steering*dir, .2, 1) }
/** Crew top speed before each driver's own step. Crew Race: tuned so that drifting wins and just
 * following the road rarely does. The career keeps its own ladder (each cup multiplies this by its pace). */
/** v13 ladder (expert review): CREW RACE sits between COPA PLATA and COPA ORO instead of above ORO. */
export const CREW_PACE = { race: .85, career: .84 }
/** Each rival's pace is normalised to the stock kart, so their style (not their parts) decides who is fast. */
const RIVAL_TRIM = [1, 1, .99, 1.01], STOCK_SPEED = kartStats(DEFAULT_BUILD).speed
export const NO_INPUT: KartInput = { turn: 0, drift: false, brake: false, throttle:0, pit:false }
const STEP = 1000 / 120
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const wrap = (v: number) => ((v % 1) + 1) % 1
export const angleDifference = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b))

function makeTrack(id: TrackId, name: string, subtitle: string, accent: string, nodes: number[][], reverse = false): Track {
  if (reverse) nodes = [...nodes].reverse()
  let points: Point[] = [], z: number[] = []
  for (let i = 0; i < nodes.length; i++) {
    const [a,b,c,d] = [-1,0,1,2].map(offset => nodes[(i + offset + nodes.length) % nodes.length])
    for (let n = 0; n < 12; n++) {
      const t = n / 12, t2 = t*t, t3 = t2*t
      // A periodic cubic B-spline keeps the full-width road smooth through bends.
      const coord = (axis: number) => ((1-3*t+3*t2-t3)*(a[axis]??0)+(4-6*t2+3*t3)*(b[axis]??0)+(1+3*t+3*t2-3*t3)*(c[axis]??0)+t3*(d[axis]??0))/6
      points.push({ x: coord(0), y: coord(1) }); z.push(coord(2))
    }
  }
  // Reverse runs the same road the other way: start at the far end of the main straight so the service lane fits before the bend.
  if (reverse) { const s0 = nodes.at(-1)!, line = nodes.filter(n => Math.abs(n[1]-s0[1]) < 1), from = { x: Math.min(...line.map(n => n[0]))+30, y: s0[1] }; let start = 0; points.forEach((p, i) => { if (Math.hypot(p.x-from.x, p.y-from.y) < Math.hypot(points[start].x-from.x, points[start].y-from.y)) start = i }); points = [...points.slice(start), ...points.slice(0, start)]; z = [...z.slice(start), ...z.slice(0, start)] }
  const lengths = [0]
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i+1) % points.length]
    lengths.push(lengths[i] + Math.hypot(b.x-a.x,b.y-a.y))
  }
  return { id, name, subtitle, accent, points, z, lengths, length: lengths.at(-1)!, pads: [], hazards: [], reverse, shortcut: null, boxes: [], discs: [] }
}
const TRACK_DATA: [TrackId, string, string, string, number[][]][] = [
  // v7: seven genuinely different layouts on a wider road (ROAD_WIDTH 116). They share only the start
  // straight along the bottom (the service lane runs below it); everything else is its own shape. Built
  // from straight lines with filleted corners of radius 72+ (see tests/kart.test.ts). Third value = height.
  ['dock', 'AFTERHOURS DOCK', 'Muelles en escalera y una ese junto al agua.', '#c9f56d', [[735,625],[695,625],[654,625],[614,625],[574,625],[533,625],[493,625],[452,625],[412,625],[372,625],[331,625],[291,625],[250,625],[210,625],[171,615],[142,587],[130,549],[130,509],[130,469],[136,429],[161,397],[197,381],[237,380],[278,380],[318,380],[357,371],[387,344],[400,306],[400,266],[400,225],[400,185],[413,147],[442,120],[481,110],[521,110],[561,110],[602,110],[642,110],[683,110],[723,110],[763,110],[804,111],[840,128],[864,160],[870,199],[867,240],[848,275],[815,296],[775,300],[734,300],[694,304],[661,326],[642,362],[643,402],[663,436],[697,457],[737,460],[778,460],[818,465],[850,488],[868,524],[868,564],[849,599],[815,621],[775,625]]],
  ['backstage', 'BACKSTAGE RING', 'Serpentina entre flightcases. Cero excusas.', '#82dadd', [[733,625],[693,625],[653,625],[613,625],[573,625],[533,625],[493,625],[453,625],[412,625],[372,625],[332,625],[292,625],[252,625],[212,625],[173,615],[144,589],[131,551],[136,512],[159,480],[194,462],[234,460],[274,460],[315,460],[355,460],[395,460],[435,460],[475,460],[515,460],[555,460],[595,460],[635,458],[671,441],[694,408],[699,369],[686,332],[657,305],[619,295],[578,295],[538,295],[498,295],[458,295],[418,295],[378,295],[338,295],[298,294],[262,277],[237,246],[230,207],[242,169],[270,142],[308,130],[349,130],[389,130],[429,130],[469,130],[509,130],[549,130],[589,130],[629,130],[669,130],[709,130],[750,130],[790,130],[828,141],[857,168],[869,205],[870,245],[870,285],[870,325],[870,366],[870,406],[870,446],[870,486],[870,526],[867,566],[847,600],[813,621],[773,625]]],
  ['speedway', 'DROP SPEEDWAY', 'Triángulo a 127 BPM. Gas a fondo.', '#ffb627', [[739,625],[699,625],[658,625],[618,625],[577,625],[537,625],[496,625],[456,625],[415,625],[375,625],[334,625],[294,625],[253,625],[213,625],[174,616],[143,591],[125,555],[125,515],[143,478],[168,446],[192,414],[217,382],[242,350],[266,318],[291,286],[316,254],[341,222],[365,190],[390,158],[415,126],[446,100],[484,87],[524,88],[561,104],[590,132],[615,164],[639,196],[664,228],[689,260],[713,292],[738,324],[763,356],[787,388],[812,420],[837,452],[861,484],[876,522],[873,562],[853,596],[819,619],[780,625]]],
  ['vinilo', 'CURVA DEL VINILO', 'Un peine de horquillas, como un scratch.', '#ff6fa8', [[760,625],[719,625],[679,625],[639,625],[598,625],[558,625],[518,625],[477,625],[437,625],[397,625],[356,625],[316,625],[276,625],[235,625],[195,625],[156,615],[126,589],[111,552],[110,512],[110,472],[110,431],[110,391],[110,351],[110,310],[110,270],[110,230],[110,189],[118,150],[142,119],[178,102],[218,103],[253,123],[275,157],[280,196],[280,237],[280,277],[280,317],[291,356],[318,385],[355,399],[395,394],[428,372],[447,337],[450,297],[450,257],[450,216],[451,176],[464,138],[493,111],[532,100],[571,108],[602,133],[618,169],[620,210],[620,250],[620,290],[622,330],[638,367],[669,392],[708,400],[749,400],[789,400],[828,407],[860,431],[878,467],[880,507],[879,547],[867,585],[838,613],[800,625]]],
  ['terraza', 'TERRAZA 6AM', 'Una M con bajada a la piscina.', '#ba9efa', [[734,625],[694,625],[653,625],[613,625],[573,625],[532,625],[492,625],[452,625],[411,625],[371,625],[331,625],[291,625],[250,625],[210,625],[171,616],[140,591],[123,555],[120,515],[120,475],[120,434],[120,394],[120,354],[120,314],[120,273],[120,233],[120,193],[128,154],[152,122],[187,103],[227,100],[267,100],[307,106],[340,128],[362,162],[380,198],[399,234],[417,269],[437,304],[469,329],[508,335],[545,321],[572,291],[590,255],[608,219],[627,184],[645,148],[672,118],[708,102],[748,100],[789,100],[828,108],[859,133],[877,169],[880,209],[880,249],[880,289],[880,330],[880,370],[880,410],[880,450],[880,491],[880,531],[873,570],[849,603],[814,622],[774,625]]],
  ['ocho', 'EL OCHO', 'Por arriba y por abajo.', '#ff8a3d', [[749,625],[709,625],[669,625],[629,625],[589,625],[549,625],[508,625],[468,625],[428,625],[388,625],[348,625],[308,625],[268,625],[228,625,3],[188,625,6],[150,615,9],[121,587,12],[110,549,15],[110,509,18],[116,470,21],[139,438,24],[175,421,26],[213,410,27],[252,398,29],[290,387,30],[329,376,32],[367,364,33],[405,353,35],[444,342,36],[482,330,38],[521,319,36],[559,308,35],[598,296,33],[636,285,32],[674,274,30],[713,262,29],[751,251,27],[790,240,26],[828,228,24],[863,210,21],[886,177,18],[890,138,15],[886,98,12],[864,65,9],[829,47,6],[789,45,3],[749,45],[709,45],[669,45],[629,45],[589,45],[549,45],[508,45],[468,45],[428,45],[388,45],[348,45],[308,45],[268,45],[228,45],[188,45],[150,55],[121,83],[110,121],[111,161],[125,198],[156,223],[194,235],[232,246],[271,257],[309,269],[348,280],[386,291],[425,303],[463,314],[501,325],[540,337],[578,348],[617,359],[655,371],[694,382],[732,393],[770,405],[809,416],[847,429],[877,455],[890,492],[890,532],[886,572],[864,605],[829,623],[789,625]]],
  ['cuesta', 'LA CUESTA', 'Un caracol que sube y baja en espiral.', '#7fe0a0', [[636,625],[596,625],[556,625],[515,625],[475,625],[434,625],[394,625],[354,625],[313,625],[273,625],[232,625],[192,625],[153,615],[124,588],[111,550,6],[110,510,12],[110,470,18],[110,429,24],[110,389,30],[110,348,36],[110,308,37],[110,268,38],[110,227,40],[110,187,41],[114,147,42],[135,113,44],[170,93,45],[210,90,46],[250,90,47],[291,90,48],[331,90,50],[372,90,51],[412,90,52],[452,90,54],[493,90,55],[533,90,56],[574,90,55],[614,90,54],[655,90,53],[695,90,52],[735,90,51],[776,90,50],[816,90,49],[857,90,48],[895,102,47],[923,130,46],[935,168,39],[935,208,33],[935,249,26],[935,289,20],[935,330,13],[932,370,7],[912,405],[878,426],[838,430],[798,430],[758,430],[717,430],[677,430],[636,430],[596,430],[556,430],[515,430],[475,430],[434,430],[394,430],[354,428],[318,410],[295,377,3],[290,337,5],[302,299,8],[331,271,10],[369,260,11],[410,260,13],[450,260,15],[491,260,16],[531,260,18],[571,260,20],[612,260,21],[652,260,23],[693,260,25],[732,268,26],[763,293,28],[779,329,33],[780,370,39],[780,410,44],[780,450,39],[780,491,34],[780,531,28],[775,571,23],[752,604,15],[717,623,8],[677,625]]],
]
export const TRACKS = Object.fromEntries(TRACK_DATA.map(([id, ...rest]) => [id, makeTrack(id, ...rest)])) as Record<TrackId, Track>
export const REVERSE_TRACKS = Object.fromEntries(TRACK_DATA.map(([id, ...rest]) => [id, makeTrack(id, ...rest, true)])) as Record<TrackId, Track>
/** The course a race runs on: the circuit, in its chosen direction. */
export function courseOf(s: { track: TrackId; reverse?: boolean }): Track { return (s.reverse ? REVERSE_TRACKS : TRACKS)[s.track] }
export const recordKey = (s: { track: TrackId; reverse?: boolean }) => s.reverse ? `${s.track}-r` : s.track

// v5 signature features: each circuit places its own pads from where its straights and bends are,
// so the same rules (turbo on straights, puddles on the outside, sand on the inside, spinning platters
// in the esses) give every layout a different rhythm and racing line.
type PadRule = { kind: PadKind; where: 'straight' | 'bend' | 'exit'; side: 'centre' | 'inside' | 'outside' | 'alternate'; count: number; length: number; width: number; force?: number }
// v15: on SPEEDWAY and TERRAZA the exit turbos sit in the middle. On the outside they pulled a drifting kart into
// the wall at the exit, so drifting there lost 3 to 8 % a lap; now it gains 4 to 7 % like everywhere else.
const PAD_RULES: Record<TrackId, PadRule[]> = {
  dock: [{ kind:'boost', where:'straight', side:'centre', count:2, length:60, width:34 }, { kind:'slick', where:'bend', side:'outside', count:3, length:80, width:42 }],
  backstage: [{ kind:'boost', where:'exit', side:'outside', count:3, length:54, width:32 }, { kind:'rough', where:'straight', side:'alternate', count:3, length:40, width:46 }],
  speedway: [{ kind:'boost', where:'straight', side:'alternate', count:4, length:64, width:34 }, { kind:'boost', where:'exit', side:'centre', count:2, length:54, width:32 }],
  vinilo: [{ kind:'spin', where:'bend', side:'centre', count:2, length:110, width:84, force:46 }, { kind:'boost', where:'straight', side:'centre', count:2, length:56, width:32 }],
  terraza: [{ kind:'rough', where:'bend', side:'inside', count:3, length:95, width:44 }, { kind:'boost', where:'exit', side:'centre', count:3, length:54, width:32 }],
  ocho: [{ kind:'boost', where:'straight', side:'alternate', count:3, length:60, width:34 }, { kind:'slick', where:'bend', side:'inside', count:2, length:80, width:40 }],
  cuesta: [{ kind:'boost', where:'exit', side:'centre', count:3, length:56, width:34 }, { kind:'rough', where:'bend', side:'outside', count:2, length:80, width:40 }],
}
function bendAt(track: Track, t: number) { const a = trackPoint(track, t-.012), b = trackPoint(track, t+.012); return angleDifference(b.angle, a.angle) }
/** True where another stretch of the lap passes close by (EL OCHO's bridge): nothing is placed there. */
export function crowded(track: Track, t: number) {
  const p = trackPoint(track, t), d = wrap(t)*track.length
  return track.points.some((q, i) => { const arc = Math.abs(track.lengths[i]-d); return Math.min(arc, track.length-arc) > 320 && Math.hypot(q.x-p.x, q.y-p.y) < 150 })
}
function spots(track: Track, where: PadRule['where']) {
  const candidates: { t: number; score: number; bend: number }[] = []
  for (let t = .18; t < .97; t += .004) {
    if (crowded(track, t)) continue
    const bend = bendAt(track, t), after = bendAt(track, t-.03)
    const score = where === 'straight' ? (Math.abs(bend) < .07 && Math.abs(bendAt(track, t+.03)) < .13 && Math.abs(after) < .13 ? 1-Math.abs(bend) : -1)
      : where === 'bend' ? Math.abs(bend) : (Math.abs(bend) < .12 && Math.abs(after) > .25 ? Math.abs(after) : -1)
    if (score > 0) candidates.push({ t, score, bend: where === 'exit' ? after : bend })
  }
  return candidates.sort((a, b) => b.score-a.score)
}
const apart = (t: number, taken: number[], gap: number) => taken.every(u => Math.abs(((t-u+1.5)%1)-.5) > gap)
function placePads(track: Track, rules: PadRule[]): Pad[] {
  const pads: Pad[] = [], taken: number[] = []
  const free = (t: number) => apart(t, taken, .05)
  for (const rule of rules) {
    const candidates = spots(track, rule.where)
    let placed = 0
    for (const c of candidates) {
      if (placed >= rule.count) break
      if (!free(c.t)) continue
      const room = ROAD_WIDTH/2-rule.width/2-2, turn = Math.sign(c.bend) || 1
      const offset = rule.side === 'centre' ? 0 : rule.side === 'inside' ? turn*room : rule.side === 'outside' ? -turn*room : (placed%2 ? 1 : -1)*room
      pads.push({ kind: rule.kind, at: c.t, span: rule.length/track.length, offset, width: rule.width, force: rule.force ?? 0 }); taken.push(c.t); placed++
    }
  }
  return pads.sort((a, b) => a.at-b.at)
}
// v6 live hazards, one kind per circuit: a forklift crossing the dock, CO2 jets in the backstage,
// camera drones over the speedway, the tonearm sweeping the vinyl curve, sprinklers on the terrace.
const HAZARD_RULES: Record<TrackId, { kind: HazardKind; count: number; period: number }> = {
  dock: { kind:'forklift', count:1, period:6.5 }, backstage: { kind:'co2', count:2, period:3.6 }, speedway: { kind:'drone', count:2, period:3.8 },
  vinilo: { kind:'arm', count:1, period:7 }, terraza: { kind:'sprinkler', count:2, period:5 },
  ocho: { kind:'drone', count:2, period:4.4 }, cuesta: { kind:'sprinkler', count:2, period:5.6 },
}
/**
 * v6 ATAJOS: one risky side road per circuit (EL OCHO's trick is its bridge instead). Gravel costs speed
 * unless you arrive with a turbo; the planks (speedway, terrace pool, LA CUESTA) are narrow and unforgiving.
 */
const SHORTCUTS: Partial<Record<TrackId, { name: string; nodes: number[][]; width: number; surface: Shortcut['surface'] }>> = {
  // v7: rebuilt for the new layouts. Each one skips a single feature of its circuit.
  dock: { name: 'MUELLE EXTERIOR', nodes: [[872,215],[930,285],[945,380],[930,475],[872,545]], width: 74, surface: 'gravel' },
  backstage: { name: 'PASILLO DE CARGA', nodes: [[330,295],[330,250],[330,212],[330,175],[330,130]], width: 74, surface: 'gravel' },
  speedway: { name: 'VÍA ESTRECHA', nodes: [[289,300],[400,282],[508,276],[616,282],[725,300]], width: 62, surface: 'plank' },
  vinilo: { name: 'CALLEJÓN DEL SCRATCH', nodes: [[280,250],[322,250],[365,250],[408,250],[450,250]], width: 74, surface: 'gravel' },
  terraza: { name: 'PASO DE LA PISCINA', nodes: [[381,200],[440,192],[500,190],[560,192],[619,200]], width: 60, surface: 'plank' },
  cuesta: { name: 'LA PASARELA', nodes: [[420,430],[420,388],[420,345],[420,302],[420,260]], width: 60, surface: 'plank' },
}
function makeShortcut(track: Track): Shortcut | null {
  const def = SHORTCUTS[track.id]; if (!def) return null
  let nodes = def.nodes.map(([x, y]) => ({ x, y }))
  const a = projectTrack(track, nodes[0]), b = projectTrack(track, nodes.at(-1)!)
  let from = a.progress, span = wrap(b.progress-a.progress)
  if (span > .5) { nodes = nodes.reverse(); from = b.progress; span = wrap(a.progress-b.progress) }
  const start = trackPoint(track, from), end = trackPoint(track, from+span)
  nodes[0] = { x: start.x, y: start.y }; nodes[nodes.length-1] = { x: end.x, y: end.y }
  // Densify so renderers get a smooth strip and the projection stays exact.
  const points: Point[] = []
  for (let i = 0; i < nodes.length-1; i++) {
    const p0 = nodes[Math.max(0, i-1)], p = nodes[i], q = nodes[i+1], q1 = nodes[Math.min(nodes.length-1, i+2)], steps = Math.max(1, Math.ceil(Math.hypot(q.x-p.x, q.y-p.y)/10))
    for (let n = 0; n < steps; n++) { const t = n/steps, t2 = t*t, t3 = t2*t, cr = (a: number, b: number, c: number, d: number) => .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t2+(3*b-a-3*c+d)*t3); points.push({ x: cr(p0.x, p.x, q.x, q1.x), y: cr(p0.y, p.y, q.y, q1.y) }) }
  }
  points.push(nodes.at(-1)!)
  const lengths = [0]; for (let i = 1; i < points.length; i++) lengths.push(lengths[i-1]+Math.hypot(points[i].x-points[i-1].x, points[i].y-points[i-1].y))
  // Without a turbo the side road only saves ~2% of a lap on paper (the bends it skips add a little more);
  // with a turbo it runs at full speed and pays off. Planks are narrow, so they drag a touch less.
  const length = lengths.at(-1)!, skipped = span*track.length
  const drag = clamp(length/Math.max(length, skipped-.02*track.length)+(def.surface === 'plank' ? .06 : 0), .5, .95)
  return { name: def.name, points, lengths, length, from, span, width: def.width, surface: def.surface, z: [heightAt(track, from), heightAt(track, from+span)], drag }
}
const ARM_PIVOT = ROAD_WIDTH/2+60, ARM_REACH = 60+ROAD_WIDTH*.72
function placeHazards(track: Track): Hazard[] {
  const rule = HAZARD_RULES[track.id], hazards: Hazard[] = []
  // Hazards want calm road (a decision, not a wall in a blind bend), clear of every pad and of each other.
  const calm: { t: number; score: number }[] = []
  for (let t = .2; t < .95; t += .004) { const score = Math.abs(bendAt(track, t))+Math.abs(bendAt(track, t-.02))+Math.abs(bendAt(track, t+.02)); if (score < .5 && !crowded(track, t)) calm.push({ t, score }) }
  calm.sort((a, b) => a.score-b.score)
  for (const c of calm) {
    if (hazards.length >= rule.count) break
    if (!apart(c.t, track.pads.map(p => p.at), .035) || !apart(c.t, hazards.map(h => h.at), .12)) continue
    const road = trackPoint(track, c.t), clear = (side: number) => clearOfTrack(track, road.x-Math.sin(road.angle)*side*ARM_PIVOT, road.y+Math.cos(road.angle)*side*ARM_PIVOT, 18)
    // The tonearm pivots off the road, so it needs a clear side; the others alternate sides.
    const side = rule.kind !== 'arm' ? (hazards.length % 2 ? -1 : 1) : clear(1) ? 1 : clear(-1) ? -1 : 0
    if (!side) continue
    hazards.push({ kind: rule.kind, at: c.t, period: rule.period, phase: hazards.length*.5, side })
  }
  return hazards.sort((a, b) => a.at-b.at)
}
/** OBJETOS: two rows of three DANZ boxes on calm road, clear of pads, hazards, the ATAJO and the pit lane. */
function placeBoxes(track: Track): ItemBox[] {
  const rows: number[] = []
  for (const want of [.3, .7]) {
    let best = -1, score = Infinity
    // Second pass for crowded layouts (LA CUESTA): a wider window and a little less room around pads.
    for (const [reach, gap] of [[.12, .04], [.25, .025]]) {
      if (best >= 0) break
      for (let t = want-reach; t < want+reach; t += .004) {
        const calm = Math.abs(bendAt(track, t))+Math.abs(bendAt(track, t+.02))
        const clear = !crowded(track, t) && apart(t, track.pads.map(p => p.at), gap) && apart(t, track.hazards.map(h => h.at), gap+.01) && apart(t, rows, .2) && (!track.shortcut || apart(t, [track.shortcut.from, track.shortcut.from+track.shortcut.span], gap))
        if (clear && calm < score) { score = calm; best = t }
      }
    }
    if (best >= 0) rows.push(wrap(best))
  }
  return rows.flatMap(at => [-1, 0, 1].map(k => ({ at, offset: k*ROAD_WIDTH*.28 })))
}
/**
 * v11 VINILOS: five trails of four records. In a bend they sit on the inside line, on a straight they swap sides,
 * so there is always a line worth choosing. Clear of the boxes and the pit exit.
 */
export const DISC_MAX = 10, DISC_SPEED = .006, DISC_SPILL = 3, DISC_RESPAWN = 7000
function placeDiscs(track: Track): ItemBox[] {
  const step = 30/track.length, out: ItemBox[] = []
  for (let group = 0; group < 5; group++) {
    const want = .12+group*.18
    for (const shift of [0, .02, -.02, .04, -.04, .06, -.06]) {
      const from = want+shift, bend = bendAt(track, from+step*1.5)
      if (!Array.from({ length: 4 }, (_, n) => from+n*step).every(t => apart(t, track.boxes.map(b => b.at), .025) && apart(t, track.hazards.map(h => h.at), .02))) continue
      const offset = Math.abs(bend) > .12 ? Math.sign(bend)*30 : (group%2 ? -1 : 1)*32
      for (let n = 0; n < 4; n++) out.push({ at: wrap(from+n*step), offset })
      break
    }
  }
  return out
}
/** A hard knock spills a few records. */
const spill = (car: Car): Car => car.discs ? { ...car, discs: Math.max(0, car.discs-DISC_SPILL) } : car
export const BOX_RESPAWN = 3500, CHARCO_MS = 12000, SHIELD_S = 6
export function boxPoint(track: Track, box: ItemBox): Point & { z: number } { const p = trackPoint(track, box.at); return { x: p.x-Math.sin(p.angle)*box.offset, y: p.y+Math.cos(p.angle)*box.offset, z: heightAt(track, box.at) } }
/** ONDA: the nearest kart ahead in the race, up to a fifth of a lap away (never one in the pits). */
export function ondaTarget(s: Race, car: Car): number | null {
  let best: Car | null = null
  for (const o of s.cars) { const gap = o.distance-car.distance; if (o.id === car.id || o.finishedAt !== null || o.pit !== null || o.tow > 0 || gap <= 0 || gap > .2) continue; if (!best || gap < best.distance-car.distance) best = o }
  return best ? best.id : null
}
/** The box picks for you, by position: the leader gets defence, the back of the pack gets speed. Deterministic per race time. */
export function rollItem(rank: number, field: number, seed: number): ItemKind {
  const roll = ((seed*2654435761) >>> 0) % 100, back = field > 1 ? rank/(field-1) : 0
  // The leader mostly gets CHARCOS (defence that costs a line) and few shields; the back of the pack gets turbos.
  // v9: the back of the pack can also get an ONDA, the only item that hits the kart ahead of you.
  const turbo = 15+back*35, onda = back*30, escudo = 20-back*5
  return roll < turbo ? 'turbo' : roll < turbo+onda ? 'onda' : roll < turbo+onda+escudo ? 'escudo' : 'charco'
}
for (const track of [...Object.values(TRACKS), ...Object.values(REVERSE_TRACKS)]) { track.pads = placePads(track, PAD_RULES[track.id]); track.hazards = placeHazards(track); track.shortcut = makeShortcut(track); track.boxes = placeBoxes(track); track.discs = placeDiscs(track) }
const SOLID: HazardKind[] = ['forklift', 'drone', 'arm']
/** Where a hazard is at a race time (ms). Pure, so physics, CPU and every renderer agree. */
export function hazardState(track: Track, h: Hazard, elapsed: number): HazardState {
  const road = trackPoint(track, h.at), nx = -Math.sin(road.angle), ny = Math.cos(road.angle), tx = Math.cos(road.angle), ty = Math.sin(road.angle)
  const turn = elapsed/1000/h.period+h.phase, cycle = turn-Math.floor(turn), wave = Math.sin(cycle*Math.PI*2)
  const at = (lateral: number) => ({ x: road.x+nx*lateral, y: road.y+ny*lateral })
  const base = { kind: h.kind, solid: SOLID.includes(h.kind), angle: road.angle, span: 0 }
  if (h.kind === 'forklift' || h.kind === 'drone') {
    const lateral = h.kind === 'forklift' ? h.side*(ROAD_WIDTH/2+28)*Math.cos(cycle*Math.PI*2) : (ROAD_WIDTH/2-14)*wave
    const radius = h.kind === 'forklift' ? 13 : 10, p = at(lateral), long = h.kind === 'forklift' ? 7 : 0
    return { ...base, active: Math.abs(lateral) < ROAD_WIDTH/2+radius, x: p.x, y: p.y, ax: p.x-tx*long, ay: p.y-ty*long, bx: p.x+tx*long, by: p.y+ty*long, radius, lateral, amount: cycle }
  }
  if (h.kind === 'arm') {
    const amount = clamp(wave*1.7, 0, 1), pivot = at(h.side*ARM_PIVOT), park = (1-amount)*1.35*h.side
    const across = Math.atan2(-ny*h.side, -nx*h.side)+park, tip = { x: pivot.x+Math.cos(across)*ARM_REACH, y: pivot.y+Math.sin(across)*ARM_REACH }
    return { ...base, active: amount > .05, x: tip.x, y: tip.y, ax: pivot.x, ay: pivot.y, bx: tip.x, by: tip.y, radius: 5, lateral: h.side*(ROAD_WIDTH/2-ROAD_WIDTH*.72), amount }
  }
  const duty = h.kind === 'co2' ? .38 : .5, span = h.kind === 'co2' ? 46 : 80
  return { ...base, active: cycle < duty, x: road.x, y: road.y, ax: road.x, ay: road.y, bx: road.x, by: road.y, radius: 0, lateral: 0, amount: cycle/duty, span }
}
function segmentPoint(p: Point, h: HazardState) {
  const dx = h.bx-h.ax, dy = h.by-h.ay, length2 = dx*dx+dy*dy, t = length2 ? clamp(((p.x-h.ax)*dx+(p.y-h.ay)*dy)/length2, 0, 1) : 0
  return { x: h.ax+dx*t, y: h.ay+dy*t }
}
/** The active jet or sprinkler zone a point is in, if any. */
export function hazardZoneAt(states: HazardState[], point: Point): HazardKind | null {
  for (const h of states) {
    if (h.solid || !h.active) continue
    const along = (point.x-h.x)*Math.cos(h.angle)+(point.y-h.y)*Math.sin(h.angle)
    if (Math.abs(along) <= h.span/2 && Math.hypot(point.x-h.x, point.y-h.y) <= Math.hypot(h.span/2, ROAD_WIDTH/2)) return h.kind
  }
  return null
}
/** The pad under a point, if any. */
export function padAt(track: Track, point: Point, hint?: number): Pad | null {
  if (!track.pads.length) return null
  const projection = projectTrack(track, point, hint), road = trackPoint(track, projection.progress)
  const lateral = -(point.x-road.x)*Math.sin(road.angle)+(point.y-road.y)*Math.cos(road.angle)
  return track.pads.find(p => Math.abs(((projection.progress-p.at+1.5)%1)-.5) <= p.span/2 && Math.abs(lateral-p.offset) <= p.width/2) ?? null
}
export function trackPoint(track: Track, progress: number): Point & { angle: number } {
  const distance = wrap(progress) * track.length
  let index = 0
  while (index < track.points.length-1 && track.lengths[index+1] < distance) index++
  const a = track.points[index], b = track.points[(index+1) % track.points.length]
  const t = (distance-track.lengths[index]) / (track.lengths[index+1]-track.lengths[index])
  return { x: a.x+(b.x-a.x)*t, y: a.y+(b.y-a.y)*t, angle: Math.atan2(b.y-a.y,b.x-a.x) }
}
/** Road height at a lap progress. */
export function heightAt(track: Track, progress: number): number {
  const distance = wrap(progress)*track.length
  let index = 0
  while (index < track.points.length-1 && track.lengths[index+1] < distance) index++
  const t = (distance-track.lengths[index])/(track.lengths[index+1]-track.lengths[index])
  return track.z[index]+(track.z[(index+1)%track.z.length]-track.z[index])*t
}
/** Rise per unit of road, positive uphill in the direction of travel. */
export const slopeAt = (track: Track, progress: number) => (heightAt(track, progress+10/track.length)-heightAt(track, progress-10/track.length))/20
/**
 * Nearest point on the lap. With a hint (the kart's last progress) only nearby road counts, so a kart
 * on EL OCHO's bridge never snaps to the road underneath.
 */
export function projectTrack(track: Track, point: Point, hint?: number): Point & { progress: number; distance: number } {
  let best = { x: 0, y: 0, progress: 0, distance: Infinity }
  const around = hint === undefined || !Number.isFinite(hint) ? -1 : wrap(hint)*track.length, window = track.length*.12
  for (let i = 0; i < track.points.length; i++) {
    if (around >= 0) { const arc = Math.abs(track.lengths[i]-around); if (Math.min(arc, track.length-arc) > window) continue }
    const a = track.points[i], b = track.points[(i+1) % track.points.length]
    const dx = b.x-a.x, dy = b.y-a.y, length2 = dx*dx+dy*dy
    const t = clamp(((point.x-a.x)*dx+(point.y-a.y)*dy)/length2,0,1)
    const x = a.x+dx*t, y = a.y+dy*t, distance = Math.hypot(point.x-x,point.y-y)
    if (distance < best.distance) best = { x, y, distance, progress: (track.lengths[i]+Math.sqrt(length2)*t)/track.length }
  }
  return best.distance === Infinity ? projectTrack(track, point) : best
}
export type Located = { x: number; y: number; progress: number; distance: number; edge: number; z: number; slope: number; shortcut: boolean; gravel: boolean; drag: number }
/** Where a kart is: on the lap or on the ATAJO, with the barrier distance that applies there. */
export function locate(track: Track, point: Point, hint?: number): Located {
  const main = projectTrack(track, point, hint), edge = ROAD_WIDTH/2-KART_RADIUS
  const onLap: Located = { ...main, edge, z: heightAt(track, main.progress), slope: slopeAt(track, main.progress), shortcut: false, gravel: false, drag: 1 }
  const sc = track.shortcut
  if (!sc || hint === undefined || wrap(hint-sc.from+.04) > sc.span+.08) return onLap
  let near = { x: 0, y: 0, u: 0, distance: Infinity }
  for (let i = 0; i < sc.points.length-1; i++) {
    const a = sc.points[i], b = sc.points[i+1], dx = b.x-a.x, dy = b.y-a.y, length2 = dx*dx+dy*dy
    const t = clamp(((point.x-a.x)*dx+(point.y-a.y)*dy)/length2, 0, 1), x = a.x+dx*t, y = a.y+dy*t, distance = Math.hypot(point.x-x, point.y-y)
    if (distance < near.distance) near = { x, y, distance, u: (sc.lengths[i]+Math.sqrt(length2)*t)/sc.length }
  }
  const sideEdge = sc.width/2-KART_RADIUS
  if (near.distance-sideEdge >= main.distance-edge) return onLap
  return { x: near.x, y: near.y, distance: near.distance, edge: sideEdge, progress: wrap(sc.from+sc.span*near.u), z: sc.z[0]+(sc.z[1]-sc.z[0])*near.u, slope: (sc.z[1]-sc.z[0])/sc.length, shortcut: true, gravel: sc.surface === 'gravel' && main.distance > edge, drag: main.distance > edge ? sc.drag : 1 }
}
/** Where the lap passes over itself (EL OCHO, LA CUESTA): the spot, and the lap progress and heading of the road underneath. */
export type Crossing = Point & { at: number; angle: number; deck: number }
export function crossingOf(track: Track): Crossing | null {
  let best: Crossing | null = null, gap = 40
  track.points.forEach((p, i) => track.points.forEach((q, j) => {
    const d = Math.hypot(p.x-q.x, p.y-q.y)
    if (track.z[j]-track.z[i] < 20 || d >= gap) return
    gap = d; const at = track.lengths[i]/track.length; best = { x: q.x, y: q.y, at, angle: trackPoint(track, at).angle, deck: track.z[j] }
  }))
  return best
}
/** Decor (containers, palms, floodlights) is only placed where it leaves the road and its kerbs clear. */
export function clearOfTrack(track: Track, x: number, y: number, margin: number) { return projectTrack(track, { x, y }).distance > ROAD_WIDTH/2+margin }
export function createRace(mode: KartMode = 'race', track: TrackId = 'dock',builds:readonly KartBuild[]=[],reverse=false,career:{tune?:Tune;cpuPace?:number}={}): Race {
  const course = courseOf({ track, reverse }), count = withCrew(mode) ? 4 : mode === 'duel' ? 2 : 1
  const cars = Array.from({ length: count }, (_, id): Car => {
    // v14: with the crew on track you start at the back of the grid; the race is the comeback, not the getaway.
    const slot = withCrew(mode) ? (id === 0 ? count-1 : id-1) : id
    const progress = .02-slot*.014, p = trackPoint(course, progress), side = slot%2 ? -20 : 20
    const build=normalizeBuild(builds[id],{...DEFAULT_BUILD,color:KART_COLORS[id%KART_COLORS.length],chassis:id===2?'hauler':id===3?'sprint':'club',wheels:id===1?'grip':id===2?'endurance':'street',livery:id===1?'rayas':id===2?'cuadros':id===3?'llamas':'liso',glow:id===3?'#ff6fa8':id===1?'#2fd3e0':'off'})
    return { ...(id===0&&career.tune?{tune:career.tune}:{}), id, x: p.x-Math.sin(p.angle)*side, y: p.y+Math.cos(p.angle)*side, angle: p.angle, speed: 0, progress: wrap(progress), distance: progress, laps: 0, checkpoint: 1, charge: 0, boosting: 0, drifting: false, finishedAt: null, lapAt: 0, bestLap: null,build,steering:0,health:1,tires:1,damageCooldown:0,impacts:0,pitRequested:false,pitHeld:false,pit:null,service:0,tow:0,stops:0 }
  })
  // v13: the cups have boxes too; the career was the only mode without the chaos.
  const items = mode === 'race' || mode === 'duel' || mode === 'career'
  return { mode, track, reverse, cpuPace: career.cpuPace, phase: 'ready', resume: 'playing', cars, elapsed: 0, countdown: 3000, carry: 0, ...(items ? { items, boxes: course.boxes.map(() => 0), drops: [], discs: course.discs.map(() => 0) } : {}) }
}
export function startRace(s: Race): Race {
  if (s.phase === 'paused') return { ...s, phase: s.resume, carry: 0 }
  const fresh = createRace(s.mode, s.track,s.cars.map(c=>c.build),Boolean(s.reverse),{tune:s.cars[0]?.tune,cpuPace:s.cpuPace})
  // OBJETOS switched off in AJUSTES stays off for the restart.
  return { ...fresh, ...(s.easy ? { easy: true } : {}), ...(s.items === false ? { items: false, boxes: undefined, drops: undefined, discs: undefined } : {}), ghost: s.ghost, phase: 'countdown' }
}
export function pauseRace(s: Race): Race {
  return s.phase === 'playing' || s.phase === 'countdown' ? { ...s, phase: 'paused', resume: s.phase, carry: 0 } : s
}
export function raceOrder(s: Race): Car[] {
  return [...s.cars].sort((a,b) => a.finishedAt !== null ? b.finishedAt !== null ? a.finishedAt-b.finishedAt : -1 : b.finishedAt !== null ? 1 : b.distance-a.distance)
}
/**
 * v8 RIVALES: the three crew drivers have a name and a way of driving. Same physics and pace as before,
 * only the line they pick changes: MOMO drifts every big bend for the turbo, TITO PIT hugs the inside
 * and never lifts, LA ZURDA brakes late and dives into the ATAJO whenever she carries a turbo.
 */
export type RivalStyle = { inside: number; drift: boolean; brakeAt: number; shortcut: boolean; look: number }
export const RIVALS = [
  { name: 'MOMO', tag: 'LA DERRAPES', line: 'Cada curva es un turbo.', pass: ['Cada curva es un turbo.', 'Chispa morada, cariño.', '¿Eso era tu línea?'], passed: ['Te dejo pasar, por educación.', 'Disfruta, que dura poco.'], win: 'Derrapar es un idioma. Apúntate a clases.', lose: 'He perdido derrapando, que es como ganar.', style: { inside: 8, drift: true, brakeAt: .85, shortcut: false, look: 1 } },
  { name: 'TITO PIT', tag: 'EL TANQUE', line: 'Por dentro y sin frenar.', pass: ['Por dentro y sin frenar.', 'Permiso, que llevo prisa.', 'El interior es mío.'], passed: ['Ya te pillo en la recta.', 'Eso ha sido suerte.'], win: 'Ni he tocado el freno. Ni sé dónde está.', lose: 'Me he quedado sin gasolina. Seguro.', style: { inside: 26, drift: false, brakeAt: 1.15, shortcut: false, look: .9 } },
  { name: 'LA ZURDA', tag: 'LA AFILADA', line: 'Frena tarde y conoce el atajo.', pass: ['Frena tarde y conoce el atajo.', 'Por la izquierda, como siempre.', 'Te lo había avisado.'], passed: ['Disfruta la vista. Vuelvo.', 'El atajo es mío, la recta tuya.'], win: 'El atajo nunca falla.', lose: 'Hoy el atajo estaba cerrado.', style: { inside: 14, drift: false, brakeAt: 1, shortcut: true, look: 1.2 } },
] as const
export const PLAIN: RivalStyle = { inside: 0, drift: false, brakeAt: .85, shortcut: false, look: 1 }
/** Name on labels and results: your P1/P2, or the crew driver's name. */
/** Solo, the player is TÚ (P1/P2 also reads like a race position); in DUELO both stay P1 and P2. */
export function racerName(mode: KartMode, id: number) { return withCrew(mode) && id > 0 ? RIVALS[(id-1) % RIVALS.length].name : mode !== 'duel' && id === 0 ? 'TÚ' : `P${id+1}` }
/** Mild, honest catch-up: a rival a third of a lap behind P1 drives 4% harder, one ahead eases off 4%. Never more. */
export function crewBand(s: Race, car: Car): number {
  const p1 = s.cars[0]; if (!p1 || p1.finishedAt !== null) return 1
  return clamp(1+(p1.distance-car.distance)*.2, .93, 1.04)
}
/** Sideways nudge (track units, + = left of the road) a CPU kart takes because of the karts around it. */
export function trafficLane(s: Race, car: Car): number {
  const c = Math.cos(car.angle), n = Math.sin(car.angle)
  let shift = 0
  for (const o of s.cars) {
    if (o.id === car.id || o.finishedAt !== null || o.pit) continue
    const dx = o.x-car.x, dy = o.y-car.y, along = dx*c+dy*n, side = -dx*n+dy*c
    if (along > 0 && along < 95 && Math.abs(side) < KART_RADIUS*2+6 && o.speed < car.speed+12) shift += (side >= 0 ? -1 : 1)*(KART_RADIUS*2+8-Math.abs(side))
  }
  return clamp(shift, -46, 46)
}
/** `as` drives any kart, the player's included, with a given style: tests and balance runs use it as a stand-in driver. */
export function cpuInput(s: Race, car: Car, as?: RivalStyle): KartInput {
  const track = courseOf(s), style: RivalStyle = as ?? (withCrew(s.mode) && car.id > 0 ? RIVALS[(car.id-1) % RIVALS.length].style : PLAIN)
  const ahead = car.progress + (46+car.speed*.15*style.look)/track.length, road = trackPoint(track, ahead), bend = bendAt(track, ahead)
  // LA ZURDA: with a turbo in hand, the ATAJO. She aims down its middle and the lap keeps counting.
  const sc = track.shortcut
  if (style.shortcut && sc && car.boosting > .25) {
    const into = wrap(car.progress-sc.from)
    if (into < sc.span*.9 || wrap(sc.from-car.progress) < .012) {
      let near = 0; sc.points.forEach((p, i) => { if (Math.hypot(p.x-car.x, p.y-car.y) < Math.hypot(sc.points[near].x-car.x, sc.points[near].y-car.y)) near = i })
      if (Math.hypot(sc.points[near].x-car.x, sc.points[near].y-car.y) < sc.width) {
        const target = sc.points[Math.min(sc.points.length-1, near+6)], diff = angleDifference(Math.atan2(target.y-car.y, target.x-car.x), car.angle)
        return { turn: clamp(diff*2.2, -1, 1), drift: false, brake: false, throttle: 1 }
      }
    }
  }
  // The crew reads the circuit: it lines up with turbo pads and steers around puddles and sand.
  const pad = track.pads.find(p => Math.abs(((ahead-p.at+1.5)%1)-.5) <= p.span/2+.025)
  let lane = !pad || pad.kind === 'spin' ? Math.sign(bend)*Math.min(style.inside, Math.abs(bend)*90) : pad.kind === 'boost' ? pad.offset : pad.offset === 0 ? 24 : -Math.sign(pad.offset)*Math.min(20, Math.abs(pad.offset))
  // ...and it dodges whatever moves: the far side from a forklift, drone or tonearm.
  const hazard = track.hazards.find(h => SOLID.includes(h.kind) && ((h.at-car.progress+1.5)%1)-.5 > 0 && ((h.at-car.progress+1.5)%1)-.5 < .05)
  if (hazard) { const eta = (((hazard.at-car.progress+1.5)%1)-.5)*track.length/Math.max(60, car.speed), state = hazardState(track, hazard, s.elapsed+eta*1000); if (state.active || hazard.kind === 'arm') lane = hazard.kind === 'arm' ? -hazard.side*30 : -Math.sign(state.lateral || 1)*28 }
  // v14 TRÁFICO: a kart right ahead on the same line is passed on the side with more room, and the leader of a
  // pair closes the door on whoever sits in its slipstream. Without this the crew ran nose to tail and nobody passed.
  lane = clamp(lane+trafficLane(s, car), -(ROAD_WIDTH/2-KART_RADIUS), ROAD_WIDTH/2-KART_RADIUS)
  const point = { x: road.x-Math.sin(road.angle)*lane, y: road.y+Math.cos(road.angle)*lane }
  const difference = angleDifference(Math.atan2(point.y-car.y,point.x-car.x),car.angle)
  // MOMO holds a drift through every big bend and lets go on the exit for the boost.
  const drift = style.drift && car.speed > 95 && (Math.abs(bend) > .3 || (car.drifting && Math.abs(bend) > .12))
  // OBJETOS: shield at once, turbo on a straight, oil when someone is right behind.
  const item = !car.itemHeld && Boolean(car.item) && (car.item === 'escudo' || (car.item === 'turbo' && Math.abs(bend) < .1) || (car.item === 'onda' && ondaTarget(s, car) !== null) || (car.item === 'charco' && s.cars.some(o => o.id !== car.id && car.distance-o.distance > 0 && car.distance-o.distance < 140/track.length)))
  return { turn: clamp(difference*1.85,-1,1), drift, brake: Math.abs(difference) > style.brakeAt && car.speed > 60, throttle: 1, item }
}

/** A separate, guided service lane rejoins the same ordered race checkpoints. */
export function pitPoint(track:Track,t:number):Point&{angle:number}{
  const at=(u:number)=>{const p=trackPoint(track,PIT_ENTRY+(PIT_EXIT-PIT_ENTRY)*clamp(u,0,1)),offset=(track.reverse?PIT_OFFSET:-PIT_OFFSET)*Math.sin(Math.PI*clamp(u,0,1));return{x:p.x-Math.sin(p.angle)*offset,y:p.y+Math.cos(p.angle)*offset}}
  const p=at(t),before=at(t-.001),after=at(t+.001)
  return {...p,angle:Math.atan2(after.y-before.y,after.x-before.x)}
}
function hit(car:Car,closingSpeed:number):Car{
  if((car.shield??0)>0)return car
  // v7: karts are tougher. Taps under 48 are free and a hard hit costs about half of what it did.
  if(car.damageCooldown>0||closingSpeed<48||car.pit!==null||car.tow>0)return car
  const stats=kartStats(car.build,car.tune),severity=Math.min(.22,(closingSpeed-40)*.0009)
  return {...spill(car),health:Math.max(0,car.health-severity/stats.durability),tires:Math.max(.05,car.tires-severity*.5/stats.tireDurability),damageCooldown:.65,impacts:car.impacts+1,charge:0}
}
function serviceCar(car:Car,track:Track,dt:number,elapsed:number,laps:number):Car{
  if(car.service>0){
    const ms=Math.min(car.service,dt*1000),fraction=ms/car.service,service=Math.max(0,car.service-ms)
    return {...car,speed:0,service,health:car.health+(1-car.health)*fraction,tires:car.tires+(1-car.tires)*fraction}
  }
  const length=track.length*(PIT_EXIT-PIT_ENTRY),next=Math.min(1,(car.pit??0)+72*dt/length)
  const arriving=(car.pit??0)<.5&&next>=.5,t=arriving?.5:next,p=pitPoint(track,t)
  const updated=updateCheckpoint({...car,...p,speed:arriving?0:72,drifting:false,charge:0,boosting:0,pit:next>=1?null:t,service:arriving?SERVICE_MS:0,pitRequested:false},PIT_ENTRY+(PIT_EXIT-PIT_ENTRY)*t,elapsed,laps)
  return next>=1?{...updated,damageCooldown:.8}:updated
}

/** Ordered quarters prevent reverse laps and shortcuts from counting. */
/** v13: short circuits run more laps in a race so each one lasts about the same (expert review, circuits). */
export const TRACK_LAPS: Record<TrackId, number> = { dock: 4, backstage: 3, speedway: 5, vinilo: 3, terraza: 4, ocho: 3, cuesta: 3 }
export const lapsOf = (s: { mode: string; track: TrackId }) => s.mode === 'time' ? RACE_LAPS : TRACK_LAPS[s.track]
export function updateCheckpoint(car: Car, progress: number, elapsed: number, laps: number = RACE_LAPS): Car {
  const delta = ((progress-car.progress+1.5)%1)-.5
  if (Math.abs(delta) > .08) return { ...car, progress }
  let next = { ...car, progress, distance: car.distance+delta }
  const gap = wrap((car.checkpoint%4)/4-car.progress)
  if (delta > 0 && gap <= delta + .000001) {
    if (car.checkpoint === 4) {
      const lap = elapsed-car.lapAt
      next = { ...next, laps: car.laps+1, checkpoint: 1, lapAt: elapsed, bestLap: car.bestLap === null ? lap : Math.min(car.bestLap,lap), finishedAt: car.laps+1 === laps ? elapsed : null }
    } else next.checkpoint++
  }
  return next
}
function integrate(s: Race, inputs: readonly KartInput[], dt: number): Race {
  const elapsed=s.elapsed+dt*1000,track=courseOf(s),hazards=track.hazards.map(h=>hazardState(track,h,elapsed))
  const dropped:Drop[]=[],waves:{from:number;to:number}[]=[]
  let cars=s.cars.map(previous=>{
    if(previous.finishedAt!==null)return previous
    const cpu=withCrew(s.mode)&&previous.id>0,input=cpu?cpuInput(s,previous):inputs[previous.id]??NO_INPUT
    const request=input.pit&&!previous.pitHeld?!previous.pitRequested:previous.pitRequested
    let car:Car={...previous,damageCooldown:Math.max(0,previous.damageCooldown-dt),pitHeld:Boolean(input.pit),pitRequested:request||(cpu&&(previous.health<.48||previous.tires<.4))}
    if(car.tow>0){
      const tow=Math.max(0,car.tow-dt*1000)
      if(tow>0)return {...car,tow,speed:0}
      // Far from the pits the crane patches you up by the road (same total wait, no lap thrown away).
      if(car.progress>.25){const back=wrap(car.progress-.01),p=trackPoint(track,back);return {...car,x:p.x,y:p.y,angle:p.angle,tow:0,speed:0,health:1,tires:1,stops:car.stops+1,progress:back,distance:car.distance-.01,damageCooldown:1.5}}
      const p=pitPoint(track,.5)
      return {...car,...p,tow:0,pit:.5,service:SERVICE_MS,speed:0,stops:car.stops+1,checkpoint:1,progress:PIT_ENTRY+(PIT_EXIT-PIT_ENTRY)*.5,distance:car.laps+PIT_ENTRY+(PIT_EXIT-PIT_ENTRY)*.5}
    }
    if(car.health<=0&&car.pit===null)return {...car,tow:car.progress>.25?TOW_MS+SERVICE_MS:TOW_MS,speed:0,boosting:0,drifting:false,charge:0,pitRequested:false}
    if(car.pit!==null)return serviceCar(car,track,dt,elapsed,lapsOf(s))
    if(car.pitRequested&&car.progress>=PIT_ENTRY&&car.progress<=PIT_ENTRY+.025){
      const t=(car.progress-PIT_ENTRY)/(PIT_EXIT-PIT_ENTRY)
      return serviceCar({...car,pit:t,stops:car.stops+1,pitRequested:false},track,dt,elapsed,lapsOf(s))
    }
    // OBJETOS: a fresh press uses what you carry.
    if(car.shield)car={...car,shield:Math.max(0,car.shield-dt)}
    if(s.items&&car.item&&input.item&&!car.itemHeld){
      const kind=car.item;car={...car,item:null}
      if(kind==='turbo')car={...car,boosting:Math.max(car.boosting,1.2*kartStats(car.build,car.tune).boostTime),speed:Math.max(car.speed,70)}
      else if(kind==='escudo')car={...car,shield:SHIELD_S}
      else if(kind==='onda'){const target=ondaTarget(s,car);if(target!==null)waves.push({from:car.id,to:target})}
      else dropped.push({x:car.x-Math.cos(car.angle)*(KART_RADIUS*2+6),y:car.y-Math.sin(car.angle)*(KART_RADIUS*2+6),z:car.z??0,until:elapsed+CHARCO_MS,owner:car.id})
    }
    car={...car,itemHeld:Boolean(input.item)}
    const stats=kartStats(car.build,car.tune),vector=input.vector,aiming=vector&&Math.hypot(vector.x,vector.y)>.15
    const wanted=aiming?clamp(angleDifference(Math.atan2(vector.y,vector.x),car.angle)*1.7,-1,1):clamp(Number.isFinite(input.turn)?input.turn:0,-1,1)
    const steering=car.steering+(wanted-car.steering)*Math.min(1,dt*11*stats.grip*(.7+car.tires*.3))
    const drifting=input.drift&&!input.brake&&(car.drifting&&car.driftDir?car.speed>65:Math.abs(steering)>.18&&car.speed>80)
    const driftDir=drifting?(car.drifting&&car.driftDir)||(steering>0?1:-1):undefined
    const arc=driftDir?driftSteer(driftDir,steering):steering
    const pad=padAt(track,car,car.progress),zone=(car.shield??0)>0?null:hazardZoneAt(hazards,car),grip=pad?.kind==='slick'||zone==='sprinkler'?.5:1
    let kick=0,charge=drifting?Math.min(1,car.charge+dt*1.1*Math.max(.35,Math.abs(arc))*stats.drift):0,boosting=Math.max(0,car.boosting-dt)
    if(pad?.kind==='boost')boosting=Math.max(boosting,.6*stats.boostTime)
    if(car.drifting&&!input.drift&&driftTier(car.charge)>0){boosting=DRIFT_BOOST[driftTier(car.charge)]*stats.boostTime;kick=DRIFT_KICK[driftTier(car.charge)];charge=0}
    // A jumped start stalls the engine for a moment (steering still works).
    const stall=Math.max(0,(car.stall??0)-dt)
    const pedal=stall>0?0:clamp(Number.isFinite(input.throttle)?input.throttle!:0,0,1)
    // REBUFO: tucked in 30–150 behind another kart, nearly in line, the air gets thin and you gain up to 7%.
    const tucked=car.speed>90&&s.cars.some(o=>{if(o.id===car.id||o.finishedAt!==null||o.pit!==null||o.tow>0||Math.abs((o.z??0)-(car.z??0))>12)return false;const dx=o.x-car.x,dy=o.y-car.y,ahead=dx*Math.cos(car.angle)+dy*Math.sin(car.angle),side=Math.abs(-dx*Math.sin(car.angle)+dy*Math.cos(car.angle));return ahead>30&&ahead<150&&side<22})
    const draft=clamp((car.draft??0)+(tucked?dt*1.4:-dt*2.5),0,1)
    // Drift also applies gas, allowing steering + drift with two thumbs.
    const throttle=input.brake||stall>0?0:boosting>0||input.drift?1:pedal
    const ground=locate(track,car,car.progress),condition=.55+car.health*.45,target=input.brake?0:(cpu?STOCK_SPEED*CREW_PACE[s.mode==='race'?'race':'career']*(RIVAL_TRIM[car.id]??1)*(s.cpuPace??1)*crewBand(s,car):stats.speed)*(1+DISC_SPEED*(car.discs??0))*condition*(boosting>0?stats.boost:1)*(pad?.kind==='rough'&&boosting<=0?.62:1)*(zone==='co2'&&boosting<=0?.5:1)*(boosting<=0?ground.drag:1)*clamp(1-ground.slope*1.5,.78,1.22)*(drifting?1:1-TYRE_SCRUB*steering*steering)*(boosting<=0?1+(cpu?.03:.07)*draft:1)*throttle
    // A turbo shoves you to its speed fast; it should feel like a kick, not a slope.
    const rate=input.brake?7:boosting>0?Math.max(4,stats.acceleration):throttle>0?stats.acceleration:.38
    const speed=Math.max(0,car.speed+kick+(target-car.speed)*Math.min(1,dt*rate))
    const angle=car.angle+arc*stats.steering*(drifting?1.2:1-.22*clamp((speed-110)/110,0,1))*dt*Math.min(1,speed/70)*(.8+.2*car.tires)*grip
    const slip=(drifting?-arc*.28*stats.drift/stats.grip:0)+(grip<1?-steering*.18:0)
    let x=car.x+Math.cos(angle+slip)*speed*dt,y=car.y+Math.sin(angle+slip)*speed*dt,nextSpeed=speed
    if(pad?.kind==='spin'){const road=trackPoint(track,car.progress);x+=-Math.sin(road.angle)*pad.force*dt;y+=Math.cos(road.angle)*pad.force*dt}
    const projection=locate(track,{x,y},car.progress),edge=projection.edge
    if(projection.distance>edge){
      const nx=(x-projection.x)/projection.distance,ny=(y-projection.y)/projection.distance
      const vx=Math.cos(angle+slip)*speed,vy=Math.sin(angle+slip)*speed
      const outward=Math.max(0,vx*nx+vy*ny)
      car=hit(car,s.easy&&car.id===0?outward*.6:outward)
      // A side scrape preserves forward motion. Only the velocity into the barrier
      // is cancelled; steer gently back along the road to avoid repeated sticking.
      const tangentX=vx-outward*nx,tangentY=vy-outward*ny
      const tangentSpeed=Math.hypot(tangentX,tangentY)
      const road=trackPoint(track,projection.progress)
      const roadHeading=angleDifference(road.angle,angle)
      const guidedHeading=angle+Math.sign(roadHeading||1)*Math.min(Math.abs(roadHeading),Math.max(.06,dt*8))
      const slideHeading=tangentSpeed>12?Math.atan2(tangentY,tangentX):guidedHeading
      const correctedAngle=angle+angleDifference(slideHeading,angle)*Math.min(.85,dt*42)
      const scale=edge/projection.distance;x=projection.x+(x-projection.x)*scale;y=projection.y+(y-projection.y)*scale
      // Glancing hits cost little speed; head-on impacts still slow the kart.
      nextSpeed=Math.max(16,Math.min(speed,tangentSpeed*.96+Math.min(speed*.22,16)))
      // Brushing the barrier mid-drift pauses the charge instead of throwing it away; a real hit still ends it.
      const brushed=drifting&&outward<48
      charge=brushed?car.charge:0
      return updateCheckpoint({...car,x,y,z:projection.z,angle:correctedAngle,steering,speed:nextSpeed,drifting:brushed,driftDir:brushed?driftDir:undefined,charge,boosting,draft:0,stall,tires:Math.max(.05,car.tires-(drifting?dt*.003/stats.tireDurability:0))},locate(track,{x,y},car.progress).progress,elapsed,lapsOf(s))
    }
    return updateCheckpoint({...car,x,y,z:projection.z,angle,steering,speed:nextSpeed,drifting,driftDir,charge,boosting,draft,stall,tires:Math.max(.05,car.tires-(drifting?dt*.003/stats.tireDurability:0))},projection.progress,elapsed,lapsOf(s))
  })
  // Separate vehicles physically; only closing impacts cause damage, never resting contact.
  for(let a=0;a<cars.length;a++)for(let b=a+1;b<cars.length;b++){
    const first=cars[a],second=cars[b],dx=second.x-first.x,dy=second.y-first.y,d=Math.hypot(dx,dy)
    if(first.finishedAt!==null||second.finishedAt!==null||first.pit!==null||second.pit!==null||first.tow>0||second.tow>0||d>=KART_RADIUS*2||d<.001||Math.abs((first.z??0)-(second.z??0))>12)continue
    const nx=dx/d,ny=dy/d,closing=Math.max(0,-((Math.cos(second.angle)*second.speed-Math.cos(first.angle)*first.speed)*nx+(Math.sin(second.angle)*second.speed-Math.sin(first.angle)*first.speed)*ny))
    // v13: contact bounces a little instead of sticking: the kart that runs into the other loses speed, the one hit gets nudged.
    const push=(KART_RADIUS*2-d)/2+Math.min(6,closing*.03)
    const firstBehind=dx*Math.cos(first.angle)+dy*Math.sin(first.angle)>0,bounce=Math.min(18,closing*.18)
    // v14: rubbing while you pass is part of racing; only a real ram (closing 80+) costs health and vinilos.
    const ram=closing>=80?closing:0,a1=hit(first,ram),b1=hit(second,ram)
    cars[a]={...a1,x:first.x-nx*push,y:first.y-ny*push,speed:Math.max(0,a1.speed-(firstBehind?bounce:-bounce*.3))}
    cars[b]={...b1,x:second.x+nx*push,y:second.y+ny*push,speed:Math.max(0,b1.speed-(firstBehind?-bounce*.3:bounce))}
  }
  // Solid hazards shove the kart clear and cost speed once per contact.
  cars=cars.map(car=>{
    if(car.pit!==null||car.tow>0||car.finishedAt!==null)return car
    for(const h of hazards){
      if(!h.solid||!h.active)continue
      const q=segmentPoint(car,h),dx=car.x-q.x,dy=car.y-q.y,d=Math.hypot(dx,dy),reach=h.radius+KART_RADIUS
      if(d>=reach)continue
      const nx=d>.001?dx/d:-Math.sin(h.angle),ny=d>.001?dy/d:Math.cos(h.angle),fresh=car.damageCooldown<=0
      car={...hit(car,car.speed*.45),x:q.x+nx*reach,y:q.y+ny*reach,speed:fresh?car.speed*.45:car.speed,boosting:0,damageCooldown:Math.max(car.damageCooldown,.5)}
    }
    return car
  })
  // OBJETOS: drive through a box to take an item (one at a time); a CHARCO spins whoever hits it, unless shielded.
  let boxes=s.boxes,drops=s.drops
  if(s.items&&boxes&&drops){
    boxes=[...boxes];drops=[...drops.filter(d=>d.until>elapsed),...dropped].slice(-10)
    const order=[...cars].sort((a,b)=>b.distance-a.distance).map(c=>c.id)
    cars=cars.map(car=>{
      if(car.pit!==null||car.tow>0||car.finishedAt!==null)return car
      if(!car.item)track.boxes.forEach((box,i)=>{if(car.item||boxes![i]>elapsed)return;const b=boxPoint(track,box);if(Math.hypot(b.x-car.x,b.y-car.y)<KART_RADIUS+14&&Math.abs((car.z??0)-b.z)<12){boxes![i]=elapsed+BOX_RESPAWN;car={...car,item:rollItem(order.indexOf(car.id),cars.length,Math.floor(elapsed/50)*7+car.id*131+i*17)}}})
      const hitAt=drops!.findIndex(d=>Math.hypot(d.x-car.x,d.y-car.y)<KART_RADIUS+10&&Math.abs((car.z??0)-d.z)<12&&!(d.owner===car.id&&d.until-elapsed>CHARCO_MS-900))
      if(hitAt<0)return car
      const hitOwner=drops![hitAt].owner
      drops!.splice(hitAt,1)
      if((car.shield??0)>0)return {...car,shield:0}
      return {...spill(car),speed:car.speed*.45,angle:car.angle+(car.id%2?.9:-.9),steering:0,drifting:false,charge:0,boosting:0,spun:elapsed,spunBy:hitOwner}
    })
  }
  let discs=s.discs
  if(s.items&&discs)cars=cars.map(car=>{
    if(car.pit!==null||car.tow>0||car.finishedAt!==null||(car.discs??0)>=DISC_MAX)return car
    let bag=car.discs??0
    track.discs.forEach((disc,i)=>{
      const gap=Math.abs(((disc.at-car.progress+1.5)%1)-.5)*track.length
      if(gap>60||bag>=DISC_MAX||discs![i]>elapsed)return
      const d=boxPoint(track,disc)
      if(Math.hypot(d.x-car.x,d.y-car.y)<KART_RADIUS+10&&Math.abs((car.z??0)-d.z)<12){if(discs===s.discs)discs=[...discs!];discs![i]=elapsed+DISC_RESPAWN;bag++}
    })
    return bag===(car.discs??0)?car:{...car,discs:bag}
  })
  cars=cars.map(car=>{
    if(car.pit!==null||car.tow>0)return car
    const p=locate(track,car,car.progress),edge=p.edge
    return p.distance<=edge?car:{...car,x:p.x+(car.x-p.x)*edge/p.distance,y:p.y+(car.y-p.y)*edge/p.distance}
  })
  // ONDA: the bass wave hits the kart just ahead; a shield soaks it.
  for(const w of waves)cars=cars.map(car=>car.id!==w.to||car.finishedAt!==null?car:(car.shield??0)>0?{...car,shield:0}:{...spill(car),speed:car.speed*.55,drifting:false,charge:0,boosting:0,waved:elapsed,wavedBy:w.from})
  const ended=(withCrew(s.mode)?cars[0].finishedAt!==null:cars.some(c=>c.finishedAt!==null))||elapsed>=RACE_LIMIT
  return {...s,elapsed,cars,...(boxes?{boxes,drops}:{}),...(discs?{discs}:{}),phase:ended?'finished':'playing'}
}
/** Fixed 120 Hz physics, capped catch-up; menus never advance a race. */
export function stepRace(s: Race, inputs: readonly KartInput[], delta: number): Race {
  if (!Number.isFinite(delta) || delta <= 0 || !['playing','countdown'].includes(s.phase)) return s
  let remaining = Math.min(delta,250)
  if (s.phase === 'countdown') {
    const countdown = Math.max(0,s.countdown-remaining)
    // Gas held through the lights: the moment it went down decides the launch. Letting go resets it.
    const revs = inputs.map((input, i) => (input.throttle ?? 0) > 0 && !(withCrew(s.mode) && i > 0) ? (s.revs?.[i] ?? s.countdown) : null)
    if (countdown > 0) return { ...s, countdown, revs }
    remaining = Math.max(0,remaining-s.countdown)
    const cars = s.cars.map(car => { const at = revs[car.id]; if (at === undefined || at === null) return car
      if (at <= LAUNCH_WINDOW) return { ...car, launch: 'perfect' as const, boosting: Math.max(car.boosting, .9*kartStats(car.build,car.tune).boostTime), speed: Math.max(car.speed, 40) }
      return at >= EARLY_REV ? { ...car, launch: 'early' as const, stall: s.easy ? 0 : .7 } : car })
    s = { ...s, phase:'playing', countdown:0, cars, revs: undefined }
  }
  let next = s, carry = s.carry+remaining
  while (carry+1e-9 >= STEP && next.phase === 'playing') { next = integrate(next,inputs,STEP/1000); carry -= STEP }
  return { ...next, carry: Math.max(0,carry) }
}
export function formatRaceTime(ms: number | null) {
  if (ms === null) return '—'
  const total = Math.max(0,ms), seconds = Math.floor(total/1000)
  return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}.${String(Math.floor(total%1000/10)).padStart(2,'0')}`
}
export function readKartBest(track: string,build:KartBuild=DEFAULT_BUILD): number | null {
  try { const n = JSON.parse(localStorage.getItem(KART_RECORD_KEY) ?? '{}')[track+':'+buildKey(build)]; return Number.isFinite(n) && n > 0 && n <= RACE_LIMIT ? n : null } catch { return null }
}
export function saveKartBest(track: string, ms: number,build:KartBuild=DEFAULT_BUILD): boolean {
  if (!Number.isFinite(ms) || ms <= 0 || ms > RACE_LIMIT) return false
  try { const values = JSON.parse(localStorage.getItem(KART_RECORD_KEY) ?? '{}'), previous = readKartBest(track,build); if (previous !== null && previous <= ms) return false; localStorage.setItem(KART_RECORD_KEY,JSON.stringify({...values,[track+':'+buildKey(build)]:ms})); return true } catch { return false }
}
