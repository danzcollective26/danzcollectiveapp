import type { RaceStats } from './stats.ts'

/**
 * v14 MISIONES DE LA SEMANA: three goals a week that pay fichas, so the money has somewhere to come from after the
 * cups and a reason to race again. Local to this device, like everything else in the arcade: no DANZPOINTS.
 */
export type MissionResult = { stats: RaceStats; place: number | null; crew: boolean; clean: boolean; finished: boolean }
export type Mission = { id: string; name: string; goal: number; pay: number; count: (r: MissionResult) => number }
export const MISSIONS: Mission[] = [
  { id:'morado', name:'Suelta 5 turbos morados', goal:5, pay:450, count:r => r.stats.purple ?? 0 },
  { id:'remonta', name:'Adelanta 15 veces a LA CREW', goal:15, pay:400, count:r => r.crew ? r.stats.overtakes : 0 },
  { id:'limpio', name:'Termina 3 carreras sin dañar el kart', goal:3, pay:500, count:r => r.finished && r.clean ? 1 : 0 },
  { id:'podio', name:'Sube al podio 4 veces con LA CREW', goal:4, pay:450, count:r => r.crew && r.place !== null && r.place <= 3 ? 1 : 0 },
  { id:'turbos', name:'Haz 30 turbos de derrape', goal:30, pay:350, count:r => r.stats.turbos },
  { id:'rebufo', name:'Pasa 60 s en el rebufo de otro kart', goal:60, pay:350, count:r => Math.floor(r.stats.draftMs/1000) },
  { id:'objetos', name:'Usa 12 objetos', goal:12, pay:300, count:r => r.stats.items },
  { id:'gana', name:'Gana 3 carreras con LA CREW', goal:3, pay:600, count:r => r.crew && r.place === 1 ? 1 : 0 },
]
export const MISSIONS_KEY = 'danzporter-missions-v1'
/** Monday of this week, as YYYY-MM-DD in local time: the missions change on Monday at midnight. */
export function weekKey(date: Date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate()); d.setDate(d.getDate()-((d.getDay()+6) % 7))
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}
const hash = (s: string) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h }
export function weekMissions(week: string = weekKey()): Mission[] {
  const pool = [...MISSIONS], out: Mission[] = []; let h = hash(week)
  while (out.length < 3) { out.push(pool.splice(h % pool.length, 1)[0]); h = hash(String(h)) }
  return out
}
export type MissionState = { week: string; progress: Record<string, number>; paid: string[] }
export function readMissions(week: string = weekKey()): MissionState {
  try {
    const v = JSON.parse(localStorage.getItem(MISSIONS_KEY) ?? 'null'), ids = weekMissions(week).map(m => m.id)
    if (v?.week !== week) return { week, progress: {}, paid: [] }
    const progress: Record<string, number> = {}; for (const id of ids) { const n = Number(v.progress?.[id]); if (Number.isFinite(n) && n > 0) progress[id] = Math.min(1e4, Math.floor(n)) }
    return { week, progress, paid: Array.isArray(v.paid) ? v.paid.filter((x: unknown): x is string => typeof x === 'string' && ids.includes(x)) : [] }
  } catch { return { week, progress: {}, paid: [] } }
}
/** Adds one race to this week's missions. Returns the missions it just completed and the fichas they pay. */
export function recordMissions(result: MissionResult, week: string = weekKey()): { done: Mission[]; fichas: number; state: MissionState } {
  const before = readMissions(week), state: MissionState = { week, progress: { ...before.progress }, paid: [...before.paid] }, done: Mission[] = []
  for (const m of weekMissions(week)) {
    state.progress[m.id] = Math.min(m.goal, (state.progress[m.id] ?? 0)+Math.max(0, m.count(result)))
    if (state.progress[m.id] >= m.goal && !state.paid.includes(m.id)) { state.paid.push(m.id); done.push(m) }
  }
  try { localStorage.setItem(MISSIONS_KEY, JSON.stringify(state)) } catch { return { done: [], fichas: 0, state: before } }
  return { done, fichas: done.reduce((n, m) => n+m.pay, 0), state }
}
