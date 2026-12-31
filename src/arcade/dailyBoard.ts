/**
 * RETOS DE HOY: one list with the daily challenge of every game that has one.
 * Each game keeps its own rules and its own record; this only reads what they saved in this browser,
 * straight from storage, so the library does not have to download ten games to paint a list.
 * tests/daily-board.test.ts checks it against the functions the games use to save.
 */
export type DailyGame = 'snake' | 'seis' | 'kart' | 'collecta' | 'clash' | 'butano' | 'maleta' | 'bafle' | 'groove' | 'merendola'
export type DailyEntry = { id: DailyGame; name: string; done: boolean; status: string }

const read = (key: string): Record<string, unknown> => { try { const v: unknown = JSON.parse(localStorage.getItem(key) ?? 'null'); return v && typeof v === 'object' ? v as Record<string, unknown> : {} } catch { return {} } }
const count = (v: unknown) => Number.isFinite(v) && Number(v) > 0 ? Number(v) : 0
const num = (n: number) => n.toLocaleString('es-ES')
const lap = (ms: number) => `${Math.floor(ms / 60000)}:${(Math.floor(ms / 100) % 600 / 10).toFixed(1).padStart(4, '0').replace('.', ',')}`
const stars = (n: number) => `${n} ${n === 1 ? 'estrella' : 'estrellas'}`

export function dailyBoard(now = new Date()): DailyEntry[] {
  const y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate()
  const compact = y * 10000 + m * 100 + d, dashed = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  // SEIS turns the page at midnight in Madrid, like its shared table.
  const madrid = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  const entry = (id: DailyGame, name: string, done: string | false, tried = false): DailyEntry => ({ id, name, done: done !== false, status: done || (tried ? 'Empezado' : 'Pendiente') })
  const jack = read('danz-jack-daily-v1'), seis = read('danz-seis-daily-v1'), kart = read('danzporter-daily-v1'), collecta = read('danz-collecta-daily-v1'), clash = read('danz-clash-daily-v1')
  const butano = (read('danz-butano-records-v1').daily ?? {}) as Record<string, unknown>
  const maleta = (read('danz-maleta-v1').daily ?? {}) as Record<string, unknown>, packed = maleta.day === compact ? count(maleta.best) : 0
  // Left halfway on the first try: its points already count, but it is not finished.
  const waiting = read('danz-maleta-seguir-v1').dia as { day?: number; bar?: number } | undefined, halfway = waiting?.day === compact && !waiting.bar
  const bafle = (read('danz-bafle-v3').daily ?? {}) as Record<string, unknown>, bafleToday = bafle.day === madrid
  const night = read('danz-groove-night-day-v1'), nightBest = night.day === Number(madrid.replaceAll('-', '')) ? count(night.best) : 0
  const jackBest = jack.day === compact ? count(jack.best) : 0, lapMs = kart.key === dashed ? count(kart.ms) : 0, keys = butano.day === compact ? count(butano.best) : 0
  const seisToday = seis.day === madrid, collectaToday = collecta.day === compact, clashToday = clash.day === dashed, clashStars = clashToday ? count(clash.stars) : 0
  const tanks = read('merendola.diario'), tanksToday = tanks.d === madrid, tanksBest = tanksToday ? count(tanks.m) : 0
  return [
    entry('snake', 'Jack', jackBest > 0 && `${num(jackBest)} puntos`),
    entry('seis', 'SEIS', seisToday && seis.won === true && (count(seis.best) ? `Ganado en ${count(seis.best)} turnos` : 'Ganado'), seisToday && count(seis.played) > 0),
    entry('kart', 'DANZPORTER', lapMs > 0 && lap(lapMs)),
    entry('collecta', 'Collecta', collectaToday && collecta.won === true && `Ganado en ${Math.round(count(collecta.seconds))} s`, collectaToday && count(collecta.tries) > 0),
    entry('clash', 'TEKNO K.O.', clashStars > 0 && stars(clashStars), clashToday && count(clash.tries) > 0),
    entry('butano', 'Y las llaves', keys > 0 && `${num(keys)} puntos`),
    entry('maleta', 'LA MALETA', packed > 0 && !halfway && `${num(packed)} puntos`, halfway),
    entry('groove', 'Groove Ninja', nightBest > 0 && `${num(nightBest)} puntos`),
    entry('bafle', 'Operación Bafle', bafleToday && count(bafle.best) > 0 && `${num(count(bafle.best))} puntos`, bafleToday && count(bafle.tries) > 0),
    entry('merendola', 'Merendola Blindada', tanksBest > 0 && `${num(tanksBest)} puntos`, tanksToday && count(tanks.i) > 0),
  ]
}

/** The library opens a game straight on its daily challenge with `&reto=hoy`. */
export const wantsDaily = () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('reto') === 'hoy'

/** Files in public/arcade/thumbs that are not simply named after the game. */
const THUMBS: Partial<Record<DailyGame, string>> = { snake: 'jack', clash: 'clash-b', maleta: 'maleta-alpi' }
export const dailyThumb = (id: DailyGame) => `/arcade/thumbs/${THUMBS[id] ?? id}-180.webp`
