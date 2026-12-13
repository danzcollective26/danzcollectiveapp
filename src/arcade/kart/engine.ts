import type { GhostRun } from './ghost.ts'
import { DEFAULT_BUILD, KART_COLORS, buildKey, kartStats, normalizeBuild, type KartBuild, type Tune } from './garage.ts'

export type KartMode = 'race' | 'duel' | 'time' | 'career'
/** Modes with three CPU rivals on the grid. */
export const withCrew = (mode: KartMode) => mode === 'race' || mode === 'career'
export type TrackId = 'dock' | 'backstage' | 'speedway' | 'vinilo' | 'terraza' | 'ocho' | 'cuesta'
export type Point = { x: number; y: number }
export type KartInput = { turn: number; drift: boolean; brake: boolean; throttle?:number; pit?:boolean; vector?: Point }
export type PadKind = 'boost' | 'slick' | 'rough' | 'spin'
/** A patch of road with its own physics: at/span in lap progress, offset/width across the road (left is negative). */
export type Pad = { kind: PadKind; at: number; span: number; offset: number; width: number; force: number }
/** Live hazards: each circuit has one moving thing that forces a decision (timing or line), driven by race time. */
export type HazardKind = 'forklift' | 'co2' | 'drone' | 'arm' | 'sprinkler'
export type Hazard = { kind: HazardKind; at: number; period: number; phase: number; side: 1 | -1 }
export type HazardState = { kind: HazardKind; active: boolean; solid: boolean; x: number; y: number; angle: number; ax: number; ay: number; bx: number; by: number; radius: number; lateral: number; amount: number; span: number }
/** ATAJO: a narrow side road between two points of the lap. Progress along it maps onto the lap it skips. */
export type Shortcut = { name: string; points: Point[]; lengths: number[]; length: number; from: number; span: number; width: number; surface: 'gravel' | 'plank'; z: [number, number] }
/** z: road height per point (bridges, hills). Flat circuits are all zero. */
export type Track = { id: TrackId; name: string; subtitle: string; points: Point[]; z: number[]; length: number; lengths: number[]; accent: string; pads: Pad[]; hazards: Hazard[]; reverse: boolean; shortcut: Shortcut | null }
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
}
export type Race = {
  mode: KartMode; track: TrackId; phase: 'ready' | 'countdown' | 'playing' | 'paused' | 'finished'
  resume: 'countdown' | 'playing'; cars: Car[]; elapsed: number; countdown: number; carry: number; reverse?: boolean
  /** Countdown left when each human first pressed gas (null: not pressed yet). */
  revs?: (number | null)[]
  /** Time trial only: the run to chase. Never touches the simulation. */
  ghost?: GhostRun | null
  /** Career cups make the crew faster: a multiplier on CPU top speed (1 = Crew Race). */
  cpuPace?: number
}
export const KART_WIDTH = 1000, KART_HEIGHT = 720, ROAD_WIDTH = 94, KART_RADIUS = 18
export const LAUNCH_WINDOW = 500, EARLY_REV = 1500
export const RACE_LAPS = 3, RACE_LIMIT = 180000, KART_RECORD_KEY = 'danzporter-best-v3'
export const PIT_ENTRY=.015,PIT_EXIT=.15,SERVICE_MS=3500,TOW_MS=3000
/** Drift charge tiers, as in the genre: blue (short), orange (medium) and purple (long) release boosts. */
export const DRIFT_TIERS = [.35, .7, 1] as const
const DRIFT_BOOST = [0, .8, 1.1, 1.45]
export function driftTier(charge: number): 0 | 1 | 2 | 3 { return charge >= DRIFT_TIERS[2] ? 3 : charge >= DRIFT_TIERS[1] ? 2 : charge >= DRIFT_TIERS[0] ? 1 : 0 }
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
  // Reverse runs the same road the other way: start mirrored on the main straight so the service lane fits before the bend.
  if (reverse) { let start = 0; points.forEach((p, i) => { if (Math.hypot(p.x-287, p.y-625) < Math.hypot(points[start].x-287, points[start].y-625)) start = i }); points = [...points.slice(start), ...points.slice(0, start)]; z = [...z.slice(start), ...z.slice(0, start)] }
  const lengths = [0]
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i+1) % points.length]
    lengths.push(lengths[i] + Math.hypot(b.x-a.x,b.y-a.y))
  }
  return { id, name, subtitle, accent, points, z, lengths, length: lengths.at(-1)!, pads: [], hazards: [], reverse, shortcut: null }
}
const TRACK_DATA: [TrackId, string, string, string, number[][]][] = [
  ['dock', 'AFTERHOURS DOCK', 'El último ferry sale contigo.', '#c9f56d', [[740,625],[500,625],[220,580],[120,420],[155,235],[310,125],[570,120],[760,135],[825,175],[850,235],[825,295],[760,320],[620,275],[430,280],[365,310],[340,360],[360,415],[420,450],[500,465],[700,475],[820,475],[873,497],[895,550],[873,603],[820,625]]],
  ['backstage', 'BACKSTAGE RING', 'Flightcases fuera. Cero excusas.', '#82dadd', [[740,625],[500,625],[215,580],[120,420],[160,230],[310,120],[440,125],[560,165],[680,140],[770,130],[835,165],[865,220],[850,280],[805,320],[735,330],[620,300],[520,300],[450,295],[390,320],[365,380],[390,440],[450,465],[530,475],[740,475],[820,475],[873,497],[895,550],[873,603],[820,625]]],
  // Circuits added in v4. Same start straight and service lane as the originals; every
  // bend is built from arcs of radius 80+ so the kerbs never fold (see tests/kart.test.ts).
  ['speedway', 'DROP SPEEDWAY', 'Recta a 127 BPM. Gas a fondo.', '#ffb627', [[740,625],[500,625],[260,625],[145,580],[105,470],[115,330],[150,200],[240,110],[420,95],[620,95],[780,110],[870,175],[905,290],[880,370],[850,435],[873,497],[895,550],[873,603],[820,625]]],
  ['vinilo', 'CURVA DEL VINILO', 'Dos eses, como un scratch.', '#ff6fa8', [[740,625],[500,625],[300,625],[180,625],[116,599],[90,535],[116,471],[180,445],[240,445],[295,422],[318,367],[295,312],[240,289],[180,289],[108,259],[78,187],[108,115],[180,85],[320,85],[480,85],[640,85],[780,85],[844,111],[870,175],[844,239],[780,265],[700,265],[640,290],[615,350],[640,410],[700,435],[800,445],[873,497],[895,550],[873,603],[820,625]]],
  ['terraza', 'TERRAZA 6AM', 'Tres horquillas y amanece.', '#ba9efa', [[740,625],[500,625],[300,625],[170,625],[113,602],[90,545],[113,488],[170,465],[300,465],[520,470],[670,470],[727,446],[751,389],[727,332],[670,308],[560,305],[350,310],[220,295],[150,240],[150,160],[220,105],[400,95],[600,95],[780,105],[870,160],[895,260],[890,380],[890,470],[895,550],[873,603],[820,625]]],
  // v6: the first circuits that leave the ground. EL OCHO crosses itself on a bridge (third value = height);
  // LA CUESTA climbs a hill, drops into a gully and climbs again.
  ['ocho', 'EL OCHO', 'Por arriba y por abajo.', '#ff8a3d', [[740,625],[500,625],[300,625],[170,625],[103,597],[75,530],[103,463],[170,435],[240,438],[320,420,12],[410,380,32],[500,340,40],[590,300,32],[680,260,12],[760,222],[830,232],[894,204],[920,140],[894,76],[830,48],[500,48],[170,48],[106,76],[80,140],[106,204],[170,232],[240,228],[320,260],[410,300],[500,340],[590,380],[680,420],[760,458],[820,475],[873,497],[895,550],[873,603],[820,625]]],
  ['cuesta', 'LA CUESTA', 'Sube, cae y vuelve a subir.', '#7fe0a0', [[740,625],[500,625],[300,625,4],[180,610,14],[110,540,26],[100,440,40],[110,320,52],[140,190,58],[220,110,56],[330,95,48],[390,150,34],[410,290,14],[436,354,6],[500,380,4],[564,354,6],[590,290,14],[610,150,30],[670,95,40],[790,100,44],[870,150,40],[900,250,28],[895,360,14],[890,450,4],[873,497],[895,550],[873,603],[820,625]]],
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
const PAD_RULES: Record<TrackId, PadRule[]> = {
  dock: [{ kind:'boost', where:'straight', side:'centre', count:2, length:60, width:34 }, { kind:'slick', where:'bend', side:'outside', count:3, length:80, width:42 }],
  backstage: [{ kind:'boost', where:'exit', side:'outside', count:3, length:54, width:32 }, { kind:'rough', where:'straight', side:'alternate', count:3, length:40, width:46 }],
  speedway: [{ kind:'boost', where:'straight', side:'alternate', count:4, length:64, width:34 }, { kind:'boost', where:'exit', side:'outside', count:2, length:54, width:32 }],
  vinilo: [{ kind:'spin', where:'bend', side:'centre', count:2, length:110, width:84, force:46 }, { kind:'boost', where:'straight', side:'centre', count:2, length:56, width:32 }],
  terraza: [{ kind:'rough', where:'bend', side:'inside', count:3, length:95, width:44 }, { kind:'boost', where:'exit', side:'outside', count:3, length:54, width:32 }],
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
 * unless you arrive with a turbo; the plank over LA CUESTA's gully is narrow and unforgiving.
 */
const SHORTCUTS: Partial<Record<TrackId, { name: string; nodes: number[][]; width: number; surface: Shortcut['surface'] }>> = {
  dock: { name: 'ATAJO DEL ALMACÉN', nodes: [[575,278],[490,292],[465,370],[490,448],[575,463]], width: 78, surface: 'gravel' },
  backstage: { name: 'PASILLO DE CARGA', nodes: [[680,137],[748,165],[768,230],[748,300],[680,316]], width: 78, surface: 'gravel' },
  speedway: { name: 'VÍA ESTRECHA', nodes: [[106,440],[125,340],[215,225],[330,135],[480,95]], width: 62, surface: 'plank' },
  vinilo: { name: 'CALLEJÓN DEL SCRATCH', nodes: [[150,449],[203,428],[218,367],[203,306],[150,286]], width: 76, surface: 'gravel' },
  terraza: { name: 'PASO DE LA PISCINA', nodes: [[560,470],[635,452],[658,390],[635,326],[560,307]], width: 78, surface: 'gravel' },
  cuesta: { name: 'LA PASARELA', nodes: [[392,160],[425,200],[500,214],[575,200],[608,160]], width: 60, surface: 'plank' },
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
  return { name: def.name, points, lengths, length: lengths.at(-1)!, from, span, width: def.width, surface: def.surface, z: [heightAt(track, from), heightAt(track, from+span)] }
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
for (const track of [...Object.values(TRACKS), ...Object.values(REVERSE_TRACKS)]) { track.pads = placePads(track, PAD_RULES[track.id]); track.hazards = placeHazards(track); track.shortcut = makeShortcut(track) }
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
export type Located = { x: number; y: number; progress: number; distance: number; edge: number; z: number; slope: number; shortcut: boolean; gravel: boolean }
/** Where a kart is: on the lap or on the ATAJO, with the barrier distance that applies there. */
export function locate(track: Track, point: Point, hint?: number): Located {
  const main = projectTrack(track, point, hint), edge = ROAD_WIDTH/2-KART_RADIUS
  const onLap: Located = { ...main, edge, z: heightAt(track, main.progress), slope: slopeAt(track, main.progress), shortcut: false, gravel: false }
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
  return { x: near.x, y: near.y, distance: near.distance, edge: sideEdge, progress: wrap(sc.from+sc.span*near.u), z: sc.z[0]+(sc.z[1]-sc.z[0])*near.u, slope: (sc.z[1]-sc.z[0])/sc.length, shortcut: true, gravel: sc.surface === 'gravel' && main.distance > edge }
}
/** Decor (containers, palms, floodlights) is only placed where it leaves the road and its kerbs clear. */
export function clearOfTrack(track: Track, x: number, y: number, margin: number) { return projectTrack(track, { x, y }).distance > ROAD_WIDTH/2+margin }
export function createRace(mode: KartMode = 'race', track: TrackId = 'dock',builds:readonly KartBuild[]=[],reverse=false,career:{tune?:Tune;cpuPace?:number}={}): Race {
  const course = courseOf({ track, reverse }), count = withCrew(mode) ? 4 : mode === 'duel' ? 2 : 1
  const cars = Array.from({ length: count }, (_, id): Car => {
    const progress = .02-id*.014, p = trackPoint(course, progress), side = id%2 ? -20 : 20
    const build=normalizeBuild(builds[id],{...DEFAULT_BUILD,color:KART_COLORS[id%KART_COLORS.length],chassis:id===2?'hauler':id===3?'sprint':'club',wheels:id===1?'grip':id===2?'endurance':'street',livery:id===1?'rayas':id===2?'cuadros':id===3?'llamas':'liso',glow:id===3?'#ff6fa8':id===1?'#2fd3e0':'off'})
    return { ...(id===0&&career.tune?{tune:career.tune}:{}), id, x: p.x-Math.sin(p.angle)*side, y: p.y+Math.cos(p.angle)*side, angle: p.angle, speed: 0, progress: wrap(progress), distance: progress, laps: 0, checkpoint: 1, charge: 0, boosting: 0, drifting: false, finishedAt: null, lapAt: 0, bestLap: null,build,steering:0,health:1,tires:1,damageCooldown:0,impacts:0,pitRequested:false,pitHeld:false,pit:null,service:0,tow:0,stops:0 }
  })
  return { mode, track, reverse, cpuPace: career.cpuPace, phase: 'ready', resume: 'playing', cars, elapsed: 0, countdown: 3000, carry: 0 }
}
export function startRace(s: Race): Race {
  if (s.phase === 'paused') return { ...s, phase: s.resume, carry: 0 }
  const fresh = createRace(s.mode, s.track,s.cars.map(c=>c.build),Boolean(s.reverse),{tune:s.cars[0]?.tune,cpuPace:s.cpuPace})
  return { ...fresh, ghost: s.ghost, phase: 'countdown' }
}
export function pauseRace(s: Race): Race {
  return s.phase === 'playing' || s.phase === 'countdown' ? { ...s, phase: 'paused', resume: s.phase, carry: 0 } : s
}
export function raceOrder(s: Race): Car[] {
  return [...s.cars].sort((a,b) => a.finishedAt !== null ? b.finishedAt !== null ? a.finishedAt-b.finishedAt : -1 : b.finishedAt !== null ? 1 : b.distance-a.distance)
}
export function cpuInput(s: Race, car: Car): KartInput {
  const track = courseOf(s), ahead = car.progress + (46+car.speed*.15)/track.length, road = trackPoint(track, ahead)
  // The crew reads the circuit: it lines up with turbo pads and steers around puddles and sand.
  const pad = track.pads.find(p => Math.abs(((ahead-p.at+1.5)%1)-.5) <= p.span/2+.025)
  let lane = !pad || pad.kind === 'spin' ? 0 : pad.kind === 'boost' ? pad.offset : pad.offset === 0 ? 24 : -Math.sign(pad.offset)*Math.min(20, Math.abs(pad.offset))
  // ...and it dodges whatever moves: the far side from a forklift, drone or tonearm.
  const hazard = track.hazards.find(h => SOLID.includes(h.kind) && ((h.at-car.progress+1.5)%1)-.5 > 0 && ((h.at-car.progress+1.5)%1)-.5 < .05)
  if (hazard) { const eta = (((hazard.at-car.progress+1.5)%1)-.5)*track.length/Math.max(60, car.speed), state = hazardState(track, hazard, s.elapsed+eta*1000); if (state.active || hazard.kind === 'arm') lane = hazard.kind === 'arm' ? -hazard.side*30 : -Math.sign(state.lateral || 1)*28 }
  const point = { x: road.x-Math.sin(road.angle)*lane, y: road.y+Math.cos(road.angle)*lane }
  const difference = angleDifference(Math.atan2(point.y-car.y,point.x-car.x),car.angle)
  return { turn: clamp(difference*1.85,-1,1), drift: false, brake: Math.abs(difference) > .85 && car.speed > 60,throttle:1 }
}

/** A separate, guided service lane rejoins the same ordered race checkpoints. */
export function pitPoint(track:Track,t:number):Point&{angle:number}{
  const at=(u:number)=>{const p=trackPoint(track,PIT_ENTRY+(PIT_EXIT-PIT_ENTRY)*clamp(u,0,1)),offset=(track.reverse?78:-78)*Math.sin(Math.PI*clamp(u,0,1));return{x:p.x-Math.sin(p.angle)*offset,y:p.y+Math.cos(p.angle)*offset}}
  const p=at(t),before=at(t-.001),after=at(t+.001)
  return {...p,angle:Math.atan2(after.y-before.y,after.x-before.x)}
}
function hit(car:Car,closingSpeed:number):Car{
  if(car.damageCooldown>0||closingSpeed<42||car.pit!==null||car.tow>0)return car
  const stats=kartStats(car.build,car.tune),severity=Math.min(.42,(closingSpeed-28)*.0017)
  return {...car,health:Math.max(0,car.health-severity/stats.durability),tires:Math.max(.05,car.tires-severity*.5/stats.tireDurability),damageCooldown:.65,impacts:car.impacts+1,charge:0}
}
function serviceCar(car:Car,track:Track,dt:number,elapsed:number):Car{
  if(car.service>0){
    const ms=Math.min(car.service,dt*1000),fraction=ms/car.service,service=Math.max(0,car.service-ms)
    return {...car,speed:0,service,health:car.health+(1-car.health)*fraction,tires:car.tires+(1-car.tires)*fraction}
  }
  const length=track.length*(PIT_EXIT-PIT_ENTRY),next=Math.min(1,(car.pit??0)+72*dt/length)
  const arriving=(car.pit??0)<.5&&next>=.5,t=arriving?.5:next,p=pitPoint(track,t)
  const updated=updateCheckpoint({...car,...p,speed:arriving?0:72,drifting:false,charge:0,boosting:0,pit:next>=1?null:t,service:arriving?SERVICE_MS:0,pitRequested:false},PIT_ENTRY+(PIT_EXIT-PIT_ENTRY)*t,elapsed)
  return next>=1?{...updated,damageCooldown:.8}:updated
}

/** Ordered quarters prevent reverse laps and shortcuts from counting. */
export function updateCheckpoint(car: Car, progress: number, elapsed: number): Car {
  const delta = ((progress-car.progress+1.5)%1)-.5
  if (Math.abs(delta) > .08) return { ...car, progress }
  let next = { ...car, progress, distance: car.distance+delta }
  const gap = wrap((car.checkpoint%4)/4-car.progress)
  if (delta > 0 && gap <= delta + .000001) {
    if (car.checkpoint === 4) {
      const lap = elapsed-car.lapAt
      next = { ...next, laps: car.laps+1, checkpoint: 1, lapAt: elapsed, bestLap: car.bestLap === null ? lap : Math.min(car.bestLap,lap), finishedAt: car.laps+1 === RACE_LAPS ? elapsed : null }
    } else next.checkpoint++
  }
  return next
}
function integrate(s: Race, inputs: readonly KartInput[], dt: number): Race {
  const elapsed=s.elapsed+dt*1000,track=courseOf(s),hazards=track.hazards.map(h=>hazardState(track,h,elapsed))
  let cars=s.cars.map(previous=>{
    if(previous.finishedAt!==null)return previous
    const cpu=withCrew(s.mode)&&previous.id>0,input=cpu?cpuInput(s,previous):inputs[previous.id]??NO_INPUT
    const request=input.pit&&!previous.pitHeld?!previous.pitRequested:previous.pitRequested
    let car:Car={...previous,damageCooldown:Math.max(0,previous.damageCooldown-dt),pitHeld:Boolean(input.pit),pitRequested:request||(cpu&&(previous.health<.48||previous.tires<.4))}
    if(car.tow>0){
      const tow=Math.max(0,car.tow-dt*1000)
      if(tow>0)return {...car,tow,speed:0}
      const p=pitPoint(track,.5)
      return {...car,...p,tow:0,pit:.5,service:SERVICE_MS,speed:0,stops:car.stops+1,checkpoint:1,progress:PIT_ENTRY+(PIT_EXIT-PIT_ENTRY)*.5,distance:car.laps+PIT_ENTRY+(PIT_EXIT-PIT_ENTRY)*.5}
    }
    if(car.health<=0&&car.pit===null)return {...car,tow:TOW_MS,speed:0,boosting:0,drifting:false,charge:0,pitRequested:false}
    if(car.pit!==null)return serviceCar(car,track,dt,elapsed)
    if(car.pitRequested&&car.progress>=PIT_ENTRY&&car.progress<=PIT_ENTRY+.025){
      const t=(car.progress-PIT_ENTRY)/(PIT_EXIT-PIT_ENTRY)
      return serviceCar({...car,pit:t,stops:car.stops+1,pitRequested:false},track,dt,elapsed)
    }
    const stats=kartStats(car.build,car.tune),vector=input.vector,aiming=vector&&Math.hypot(vector.x,vector.y)>.15
    const wanted=aiming?clamp(angleDifference(Math.atan2(vector.y,vector.x),car.angle)*1.7,-1,1):clamp(Number.isFinite(input.turn)?input.turn:0,-1,1)
    const steering=car.steering+(wanted-car.steering)*Math.min(1,dt*11*stats.grip*(.7+car.tires*.3))
    const drifting=input.drift&&Math.abs(steering)>.18&&car.speed>80&&!input.brake
    const pad=padAt(track,car,car.progress),zone=hazardZoneAt(hazards,car),grip=pad?.kind==='slick'||zone==='sprinkler'?.5:1
    let charge=drifting?Math.min(1,car.charge+dt*.7*stats.drift):0,boosting=Math.max(0,car.boosting-dt)
    if(pad?.kind==='boost')boosting=Math.max(boosting,.6*stats.boostTime)
    if(car.drifting&&!input.drift&&driftTier(car.charge)>0){boosting=DRIFT_BOOST[driftTier(car.charge)]*stats.boostTime;charge=0}
    const pedal=clamp(Number.isFinite(input.throttle)?input.throttle!:0,0,1)
    // Drift also applies gas, allowing steering + drift with two thumbs.
    const throttle=input.brake?0:boosting>0||input.drift?1:pedal
    const ground=locate(track,car,car.progress),condition=.55+car.health*.45,target=input.brake?0:stats.speed*(cpu?(.88+car.id*.025)*(s.cpuPace??1):1)*condition*(boosting>0?stats.boost:1)*(pad?.kind==='rough'&&boosting<=0?.62:1)*(zone==='co2'&&boosting<=0?.5:1)*(ground.gravel&&boosting<=0?.8:1)*clamp(1-ground.slope*1.5,.78,1.22)*throttle
    const rate=input.brake?7:throttle>0?stats.acceleration:.38
    const speed=Math.max(0,car.speed+(target-car.speed)*Math.min(1,dt*rate))
    const angle=car.angle+steering*stats.steering*(drifting?1.2:1)*dt*Math.min(1,speed/70)*(.8+.2*car.tires)*grip
    const slip=(drifting?-steering*.28*stats.drift/stats.grip:0)+(grip<1?-steering*.18:0)
    let x=car.x+Math.cos(angle+slip)*speed*dt,y=car.y+Math.sin(angle+slip)*speed*dt,nextSpeed=speed
    if(pad?.kind==='spin'){const road=trackPoint(track,car.progress);x+=-Math.sin(road.angle)*pad.force*dt;y+=Math.cos(road.angle)*pad.force*dt}
    const projection=locate(track,{x,y},car.progress),edge=projection.edge
    if(projection.distance>edge){
      const nx=(x-projection.x)/projection.distance,ny=(y-projection.y)/projection.distance
      const vx=Math.cos(angle+slip)*speed,vy=Math.sin(angle+slip)*speed
      const outward=Math.max(0,vx*nx+vy*ny)
      car=hit(car,outward)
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
      charge=0
      return updateCheckpoint({...car,x,y,z:projection.z,angle:correctedAngle,steering,speed:nextSpeed,drifting:false,charge,boosting,tires:Math.max(.05,car.tires-(drifting?dt*.003/stats.tireDurability:0))},locate(track,{x,y},car.progress).progress,elapsed)
    }
    return updateCheckpoint({...car,x,y,z:projection.z,angle,steering,speed:nextSpeed,drifting,charge,boosting,tires:Math.max(.05,car.tires-(drifting?dt*.003/stats.tireDurability:0))},projection.progress,elapsed)
  })
  // Separate vehicles physically; only closing impacts cause damage, never resting contact.
  for(let a=0;a<cars.length;a++)for(let b=a+1;b<cars.length;b++){
    const first=cars[a],second=cars[b],dx=second.x-first.x,dy=second.y-first.y,d=Math.hypot(dx,dy)
    if(first.finishedAt!==null||second.finishedAt!==null||first.pit!==null||second.pit!==null||first.tow>0||second.tow>0||d>=KART_RADIUS*2||d<.001||Math.abs((first.z??0)-(second.z??0))>12)continue
    const nx=dx/d,ny=dy/d,closing=Math.max(0,-((Math.cos(second.angle)*second.speed-Math.cos(first.angle)*first.speed)*nx+(Math.sin(second.angle)*second.speed-Math.sin(first.angle)*first.speed)*ny))
    const push=(KART_RADIUS*2-d)/2
    cars[a]={...hit(first,closing),x:first.x-nx*push,y:first.y-ny*push}
    cars[b]={...hit(second,closing),x:second.x+nx*push,y:second.y+ny*push}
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
  cars=cars.map(car=>{
    if(car.pit!==null||car.tow>0)return car
    const p=locate(track,car,car.progress),edge=p.edge
    return p.distance<=edge?car:{...car,x:p.x+(car.x-p.x)*edge/p.distance,y:p.y+(car.y-p.y)*edge/p.distance}
  })
  const ended=(withCrew(s.mode)?cars[0].finishedAt!==null:cars.some(c=>c.finishedAt!==null))||elapsed>=RACE_LIMIT
  return {...s,elapsed,cars,phase:ended?'finished':'playing'}
}
/** Fixed 120 Hz physics, capped catch-up; menus never advance a race. */
export function stepRace(s: Race, inputs: readonly KartInput[], delta: number): Race {
  if (!Number.isFinite(delta) || delta <= 0 || !['playing','countdown'].includes(s.phase)) return s
  let remaining = Math.min(delta,250)
  if (s.phase === 'countdown') {
    const countdown = Math.max(0,s.countdown-remaining)
    // Gas held through the lights: the moment it went down decides the launch. Letting go resets it.
    const revs = inputs.map((input, i) => (input.throttle ?? 0) > 0 ? (s.revs?.[i] ?? s.countdown) : null)
    if (countdown > 0) return { ...s, countdown, revs }
    remaining = Math.max(0,remaining-s.countdown)
    const cars = s.cars.map(car => { const at = revs[car.id]; if (at === undefined || at === null) return car
      if (at <= LAUNCH_WINDOW) return { ...car, launch: 'perfect' as const, boosting: Math.max(car.boosting, .9*kartStats(car.build,car.tune).boostTime), speed: Math.max(car.speed, 40) }
      return at >= EARLY_REV ? { ...car, launch: 'early' as const } : car })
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
