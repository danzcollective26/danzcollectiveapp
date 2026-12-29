import { createRace, cpuInput, stepRace, startRace, angleDifference, type Race, type TrackId } from './engine.ts'

/** A recorded run: one sample every GHOST_STEP ms of race time, as [x, y, angle]. Presentation only. */
export type GhostRun = { ms: number; color: string; label: string; samples: number[] }
export const GHOST_STEP = 100, GHOST_KEY = 'danzporter-ghosts-v2'
const MAX_SAMPLES = 1900

export function ghostAt(ghost: GhostRun, elapsed: number) {
  const count = ghost.samples.length/3
  if (!count) return null
  const at = Math.max(0, Math.min(count-1, elapsed/GHOST_STEP)), i = Math.floor(at), j = Math.min(count-1, i+1), t = at-i
  const a = i*3, b = j*3, s = ghost.samples
  return { x: s[a]+(s[b]-s[a])*t, y: s[a+1]+(s[b+1]-s[a+1])*t, angle: s[a+2]+angleDifference(s[b+2], s[a+2])*t, done: elapsed >= ghost.ms }
}
/** Records car 0 on a fixed race-time grid, independent of the frame rate. */
export function createGhostRecorder() {
  let samples: number[] = []
  return {
    reset() { samples = [] },
    sample(s: Race) {
      const car = s.cars[0]
      while (samples.length/3 <= s.elapsed/GHOST_STEP && samples.length < MAX_SAMPLES*3) samples.push(Math.round(car.x*10)/10, Math.round(car.y*10)/10, Math.round(car.angle*1000)/1000)
    },
    finish(ms: number, color: string): GhostRun { return { ms, color, label: 'TU FANTASMA', samples: [...samples] } },
  }
}
function valid(v: unknown): v is GhostRun {
  const g = v as GhostRun
  return Boolean(g) && Number.isFinite(g.ms) && g.ms > 0 && typeof g.color === 'string' && /^#[0-9a-f]{6}$/i.test(g.color) && Array.isArray(g.samples) && g.samples.length % 3 === 0 && g.samples.length <= MAX_SAMPLES*3 && g.samples.every(Number.isFinite)
}
export function readGhost(course: string): GhostRun | null {
  try { const g = JSON.parse(localStorage.getItem(GHOST_KEY) ?? '{}')[course]; return valid(g) ? { ...g, label: 'TU FANTASMA' } : null } catch { return null }
}
/** Keeps only the fastest run per course. Returns true when it replaced the stored ghost. */
export function saveGhost(course: string, ghost: GhostRun): boolean {
  if (!valid(ghost)) return false
  try {
    const all = JSON.parse(localStorage.getItem(GHOST_KEY) ?? '{}'), previous = readGhost(course)
    if (previous && previous.ms <= ghost.ms) return false
    localStorage.setItem(GHOST_KEY, JSON.stringify({ ...all, [course]: ghost })); return true
  } catch { return false }
}
const crewCache = new Map<string, Promise<GhostRun>>()
/** Until you set a time, you chase LA CREW: the CPU line at 92% gas, simulated once per course in
 * short slices so the menu never freezes on a slow phone. */
export function crewGhost(track: TrackId, reverse: boolean, slice = 6): Promise<GhostRun> {
  const key = `${track}${reverse ? '-r' : ''}`, cached = crewCache.get(key)
  if (cached) return cached
  const run = new Promise<GhostRun>(resolve => {
    let s = startRace(createRace('time', track, [], reverse)); s = { ...s, phase: 'playing', countdown: 0 }
    const recorder = createGhostRecorder()
    const work = () => {
      const until = performance.now()+slice
      while (s.phase === 'playing' && performance.now() < until) { recorder.sample(s); const input = cpuInput(s, s.cars[0]); s = stepRace(s, [{ ...input, throttle: .92 }], 100) }
      if (s.phase === 'playing') { setTimeout(work, 0); return }
      recorder.sample(s); resolve({ ...recorder.finish(s.cars[0].finishedAt ?? s.elapsed, '#bfefff'), label: 'LA CREW' })
    }
    work()
  })
  crewCache.set(key, run); return run
}

/** v8 MEDALLAS (contrarreloj): beat LA CREW for bronze, 5% faster for silver, 10% faster for gold. */
export type Medal = 'oro' | 'plata' | 'bronce'
export const MEDAL_CUTS: [Medal, number][] = [['oro', .86], ['plata', .93], ['bronce', 1]]
export function medalTimes(crewMs: number) { return MEDAL_CUTS.map(([medal, cut]) => ({ medal, ms: Math.floor(crewMs*cut/10)*10 })) }
/** SIGUIENTE OBJETIVO: the next medal above this time and how much faster it needs, or null at gold. */
export function nextMedal(ms: number | null, crewMs: number | null): { medal: Medal; gap: number } | null {
  if (ms === null || crewMs === null) return null
  const next = [...medalTimes(crewMs)].reverse().find(m => ms > m.ms)
  return next ? { medal: next.medal, gap: ms-next.ms } : null
}
export function medalFor(ms: number | null, crewMs: number | null): Medal | null {
  if (ms === null || crewMs === null) return null
  return medalTimes(crewMs).find(m => ms <= m.ms)?.medal ?? null
}
