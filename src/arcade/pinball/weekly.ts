import type { MissionKey, TableId } from './tables'

/**
 * RETO DE LA SEMANA: one objective per table, the same for everybody, that changes every Monday at
 * midnight in Madrid. It comes out of the date alone, so it needs no server; what each player has
 * done stays in this browser. Local practice: no DANZPOINTS.
 */
export type WeeklyGoal = { key: MissionKey | 'score'; target: number; label: string }
export type WeeklyMark = { best: number; done: boolean }
export type WeeklyRecord = { week: number; tables: Partial<Record<TableId, WeeklyMark>>; /** Challenges finished in all weeks. */ total: number }

/** Every goal asks for one shot again and again, added up over the games of the week, or for a round score in a single game. */
const POOLS: Record<TableId, readonly WeeklyGoal[]> = {
  antro: [
    { key: 'saucers', target: 10, label: 'Entra 10 veces en la cabina del DJ' },
    { key: 'letterSets', target: 4, label: 'Enciende B-P-M cuatro veces' },
    { key: 'banks', target: 3, label: 'Vacía la barra tres veces' },
    { key: 'rages', target: 2, label: 'Llega dos veces a la HORA PUNTA' },
    { key: 'multiballs', target: 1, label: 'Desata un MULTIBALL' },
    { key: 'score', target: 500_000, label: 'Haz 500.000 puntos en una sesión' },
  ],
  amazonia: [
    { key: 'skyramps', target: 10, label: 'Sube 10 veces por la liana' },
    { key: 'bosses', target: 2, label: 'Vence dos veces a EL CAIMÁN' },
    { key: 'saucers', target: 12, label: 'Visita 12 veces al jaguar' },
    { key: 'letterSets', target: 3, label: 'Enciende A-M-Z tres veces' },
    { key: 'multiballs', target: 1, label: 'Desata un MULTIBALL' },
    { key: 'score', target: 900_000, label: 'Haz 900.000 puntos en una sesión' },
  ],
  shango: [
    { key: 'skyramps', target: 5, label: 'Sube 5 veces por las rampas' },
    { key: 'saucers', target: 5, label: 'Toca 5 veces el TAMBOR' },
    { key: 'bosses', target: 1, label: 'Apaga LA BOLA DE FUEGO' },
    { key: 'ragesDone', target: 1, label: 'Completa la TORMENTA DE FUEGO' },
    { key: 'multiballs', target: 1, label: 'Desata un MULTIBALL' },
    { key: 'score', target: 800_000, label: 'Haz 800.000 puntos en una sesión' },
  ],
  jokano: [{ key: 'score', target: 300_000, label: 'Haz 300.000 puntos en una sesión' }],
}
const DAY = 86_400_000
/** Days since 1970 on the Madrid calendar, whatever the phone's own time zone. */
const madridDay = (at: number) => {
  const part = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at).map(p => [p.type, p.value]))
  return Date.UTC(Number(part.year), Number(part.month) - 1, Number(part.day)) / DAY
}
/** Weeks since Monday 5 January 1970. */
export const weekOf = (at: number) => Math.floor((madridDay(at) - 4) / 7)
/** Days left including today: 7 on Monday, 1 on Sunday. */
export const daysLeft = (at: number) => 7 - ((madridDay(at) - 4) % 7)
/** Goes through the whole pool before repeating; each table starts at a different point so they do not match. */
export function weeklyGoal(table: TableId, week: number): WeeklyGoal {
  const pool = POOLS[table], shift = { antro: 0, amazonia: 1, shango: 3, jokano: 0 }[table]
  return pool[(((week + shift) % pool.length) + pool.length) % pool.length]
}
export const weeklyProgress = (goal: WeeklyGoal, s: { score: number; counts: Record<MissionKey, number> }) => goal.key === 'score' ? s.score : s.counts[goal.key]

/** Everything but a score adds up from game to game. */
export const addsUp = (goal: WeeklyGoal) => goal.key !== 'score'

const KEY = 'danz-pinball-semana-v1', TABLE_IDS = Object.keys(POOLS) as TableId[]
const whole = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
/** A new week starts from zero but keeps the total. */
export function cleanWeekly(raw: unknown, week: number): WeeklyRecord {
  const old = (raw && typeof raw === 'object' ? raw : {}) as Partial<WeeklyRecord>, tables: WeeklyRecord['tables'] = {}
  if (old.week === week && old.tables && typeof old.tables === 'object') for (const id of TABLE_IDS) { const m = old.tables[id]; if (m && typeof m === 'object') tables[id] = { best: whole(m.best), done: m.done === true } }
  return { week, tables, total: whole(old.total) }
}
export function markWeekly(record: WeeklyRecord, table: TableId, amount: number): WeeklyRecord {
  const goal = weeklyGoal(table, record.week), before = record.tables[table], best = Math.max(before?.best ?? 0, whole(amount)), done = Boolean(before?.done) || best >= goal.target
  if (before && before.best === best && before.done === done) return record
  return { ...record, tables: { ...record.tables, [table]: { best, done } }, total: record.total + (done && !before?.done ? 1 : 0) }
}
export function readWeekly(at = Date.now()): WeeklyRecord { let raw: unknown = null; try { raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') } catch { /* Damaged or blocked storage starts clean. */ } return cleanWeekly(raw, weekOf(at)) }
export function saveWeekly(record: WeeklyRecord) { try { localStorage.setItem(KEY, JSON.stringify(record)) } catch { /* Private mode. */ } }
