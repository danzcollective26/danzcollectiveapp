const KEY = 'danz-seis-progress-v1'

export const SEIS_BACKS = [
  { id: 'clasico', name: 'CLÁSICO', wins: 0 },
  { id: 'lima', name: 'LIMA', wins: 1 },
  { id: 'rosa', name: 'ROSA', wins: 3 },
  { id: 'violeta', name: 'VIOLETA', wins: 7 },
  { id: 'oro', name: 'ORO · 6 LOGROS', wins: Number.POSITIVE_INFINITY },
] as const

export type SeisProgress = { wins: number; streak: number; best: number; perfect: number; back: string }

const empty = (): SeisProgress => ({ wins: 0, streak: 0, best: 0, perfect: 0, back: 'clasico' })

export function readSeisProgress(): SeisProgress {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '') as Partial<SeisProgress>
    const back = SEIS_BACKS.some(item => item.id === saved.back) ? String(saved.back) : 'clasico'
    return {
      wins: positive(saved.wins),
      streak: positive(saved.streak),
      best: positive(saved.best),
      perfect: positive(saved.perfect),
      back,
    }
  } catch {
    return empty()
  }
}

export function unlockedBacks(progress: SeisProgress) {
  const gold = readLogros().size >= GOLD_AT
  return SEIS_BACKS.filter(item => progress.wins >= item.wins || (item.id === 'oro' && gold))
}

export function recordSeisResult(won: boolean, perfect: boolean) {
  const current = readSeisProgress()
  const next: SeisProgress = won
    ? { ...current, wins: current.wins + 1, streak: current.streak + 1, best: Math.max(current.best, current.streak + 1), perfect: current.perfect + (perfect ? 1 : 0) }
    : { ...current, streak: 0 }
  if (!unlockedBacks(next).some(item => item.id === next.back)) next.back = 'clasico'
  write(next)
  return next
}

export function chooseSeisBack(id: string) {
  const current = readSeisProgress()
  const next = unlockedBacks(current).some(item => item.id === id) ? { ...current, back: id } : current
  write(next)
  return next
}

function positive(value: unknown) {
  return Number.isSafeInteger(value) && Number(value) >= 0 ? Number(value) : 0
}
function write(progress: SeisProgress) {
  try { localStorage.setItem(KEY, JSON.stringify(progress)) } catch { /* El marcador local es opcional. */ }
}

/** SE-DAILY: the same practice table for everyone on a given day (Madrid date), 2 rivals, normal level. */
const DAILY_KEY = 'danz-seis-daily-v1'
export type SeisDaily = { day: string; played: number; won: boolean; best: number | null }

export function dailyDay(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}
export function dailySeed(day: string) {
  let hash = 2166136261
  for (const char of `seis:${day}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0
  return 1 + (hash % 2147483645)
}
export function readDaily(day = dailyDay()): SeisDaily {
  try {
    const saved = JSON.parse(localStorage.getItem(DAILY_KEY) ?? '') as Partial<SeisDaily>
    if (saved.day === day) return { day, played: positive(saved.played), won: saved.won === true, best: Number.isSafeInteger(saved.best) && Number(saved.best) > 0 ? Number(saved.best) : null }
  } catch { /* First try today. */ }
  return { day, played: 0, won: false, best: null }
}
/** Racha del reto: días seguidos en los que el PRIMER intento fue victoria (repetir no cuenta). */
const STREAK_KEY = 'danz-seis-daily-streak-v1'
export type SeisStreak = { last: string; streak: number; best: number }
const dayBefore = (day: string) => { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10) }
export function readStreak(today = dailyDay()): SeisStreak {
  try {
    const saved = JSON.parse(localStorage.getItem(STREAK_KEY) ?? '') as Partial<SeisStreak>
    const last = typeof saved.last === 'string' ? saved.last : '', best = positive(saved.best)
    const alive = last === today || last === dayBefore(today)
    return { last, streak: alive ? positive(saved.streak) : 0, best }
  } catch { return { last: '', streak: 0, best: 0 } }
}
function recordStreak(day: string, won: boolean) {
  const current = readStreak(day)
  if (current.last === day) return current
  const streak = won ? current.streak + 1 : 0
  const next = { last: won ? day : current.last, streak, best: Math.max(current.best, streak) }
  try { localStorage.setItem(STREAK_KEY, JSON.stringify(next)) } catch { /* optional */ }
  return next
}
export function recordDaily(day: string, won: boolean, turns: number) {
  const current = readDaily(day)
  if (current.played === 0) recordStreak(day, won)
  const next: SeisDaily = { day, played: current.played + 1, won: current.won || won, best: won ? Math.min(current.best ?? turns, turns) : current.best }
  try { localStorage.setItem(DAILY_KEY, JSON.stringify(next)) } catch { /* Kept for this session only. */ }
  return next
}

/** SE-FELT: three table felts, «hora de la noche», unlocked by local wins. Purely visual. */
export const SEIS_FELTS = [
  { id: 'previa', name: 'PREVIA', wins: 0, note: 'Luz cálida de casa antes de salir.' },
  { id: 'pista', name: 'PISTA', wins: 2, note: 'Luces de club sobre la mesa.' },
  { id: 'amanecer', name: 'SEIS IN THE MORNING', wins: 5, note: 'Amanecer rosa: la fiesta no se acaba.' },
] as const
const FELT_KEY = 'danz-seis-felt-v1'
export function unlockedFelts(progress: SeisProgress) {
  return SEIS_FELTS.filter(item => progress.wins >= item.wins)
}
export function readSeisFelt(progress: SeisProgress) {
  try {
    const saved = localStorage.getItem(FELT_KEY)
    if (unlockedFelts(progress).some(item => item.id === saved)) return saved as string
  } catch { /* Default felt. */ }
  return 'previa'
}
export function chooseSeisFelt(progress: SeisProgress, id: string) {
  if (!unlockedFelts(progress).some(item => item.id === id)) return readSeisFelt(progress)
  try { localStorage.setItem(FELT_KEY, id) } catch { /* Kept for this visit. */ }
  return id
}

/** SE-LOGROS: joke achievements kept in this browser. Six of them unlock the gold back. */
export const GOLD_AT = 6
export const LOGROS = [
  { id: 'primera', icon: '🌸', name: 'PRIMERA MANO VACÍA', note: 'Gana tu primera partida.' },
  { id: 'perfecto', icon: '6️⃣', name: 'SEIS DE MANUAL', note: 'Canta el SEIS y gana esa misma mano.' },
  { id: 'sinrobar', icon: '🧘', name: 'NI UNA CARTA', note: 'Gana sin robar ni una sola carta.' },
  { id: 'jacks', icon: '🃏', name: 'TRÍO DE JACKS', note: 'Juega tres Jacks en la misma partida.' },
  { id: 'remontada', icon: '🧗', name: 'REMONTADA DE AFTER', note: 'Gana después de haber tenido 10 cartas o más.' },
  { id: 'marrones', icon: '🧺', name: 'COLECCIONISTA', note: 'Cómete 10 cartas o más en una partida.' },
  { id: 'gallo', icon: '🐓', name: 'DORMILÓN', note: 'Que te cante el gallo por callarte el SEIS.' },
  { id: 'dj', icon: '🎨', name: 'DJ RESIDENTE', note: 'Cambia el color tres veces en una partida.' },
  { id: 'racha', icon: '🔥', name: 'NOCHE LARGA', note: 'Tres victorias seguidas.' },
  { id: 'reto', icon: '📅', name: 'RETO SUPERADO', note: 'Gana el reto del día.' },
  { id: 'parejas', icon: '🤝', name: 'NOCHE DE PAREJAS', note: 'Termina una partida por parejas en pasa el móvil.' },
  { id: 'portero', icon: '🚨', name: 'PORTERO DE DISCOTECA', note: 'Pon una multa del portero en pasa el móvil.' },
] as const
export type LogroId = typeof LOGROS[number]['id']
const LOGROS_KEY = 'danz-seis-logros-v1'
export function readLogros() {
  try {
    const ids = JSON.parse(localStorage.getItem(LOGROS_KEY) ?? '[]') as unknown
    return new Set<LogroId>(Array.isArray(ids) ? ids.filter((id): id is LogroId => LOGROS.some(item => item.id === id)) : [])
  } catch { return new Set<LogroId>() }
}
/** Saves the new ones and returns only those that were not unlocked before. */
export function unlockLogros(ids: LogroId[]) {
  const have = readLogros()
  const fresh = ids.filter(id => !have.has(id))
  if (!fresh.length) return []
  for (const id of fresh) have.add(id)
  try { localStorage.setItem(LOGROS_KEY, JSON.stringify([...have])) } catch { /* Shown this time only. */ }
  return fresh
}
export type LogroInput = { solo: boolean; won: boolean; perfect: boolean; daily: boolean; streak: number; teams: boolean; drawn: number; jacks: number; maxHand: number; forgot: number; colors: number; fines: number }
export function earnedLogros(game: LogroInput): LogroId[] {
  const out: LogroId[] = []
  if (game.teams) out.push('parejas')
  if (game.fines > 0) out.push('portero')
  if (!game.solo) return out
  if (game.won) out.push('primera')
  if (game.won && game.perfect) out.push('perfecto')
  if (game.won && game.drawn === 0) out.push('sinrobar')
  if (game.jacks >= 3) out.push('jacks')
  if (game.won && game.maxHand >= 10) out.push('remontada')
  if (game.drawn >= 10) out.push('marrones')
  if (game.forgot > 0) out.push('gallo')
  if (game.colors >= 3) out.push('dj')
  if (game.streak >= 3) out.push('racha')
  if (game.won && game.daily) out.push('reto')
  return out
}

/** SE-TOYS: SEIS shouts, unlocked by playing. Purely cosmetic. */
export const SHOUTS = [
  { id: 'seis', text: '¡SEIS!', need: 'Siempre disponible.', open: () => true },
  { id: 'morning', text: '¡SEIS IN THE MORNING!', need: 'Gana 1 partida.', open: (p: SeisProgress) => p.wins >= 1 },
  { id: 'flor', text: '¡FLOR Y FUERA!', need: 'Gana con un SEIS perfecto.', open: (p: SeisProgress) => p.perfect >= 1 },
  { id: 'tiembla', text: '¡QUE TIEMBLE LA MESA!', need: 'Gana 3 partidas.', open: (p: SeisProgress) => p.wins >= 3 },
  { id: 'portero', text: '¡ABRE EL PORTERO!', need: 'Consigue 3 logros.', open: (_: SeisProgress, logros: number) => logros >= 3 },
  { id: 'after', text: '¡ESTO NO ACABA AQUÍ!', need: 'Consigue 6 logros.', open: (_: SeisProgress, logros: number) => logros >= 6 },
] as const
const SHOUT_KEY = 'danz-seis-shout-v1'
export function readShout(progress: SeisProgress, logros: number): string {
  let id = 'seis'
  try { id = localStorage.getItem(SHOUT_KEY) ?? 'seis' } catch { /* optional */ }
  const item = SHOUTS.find(shout => shout.id === id)
  return item && item.open(progress, logros) ? item.id : 'seis'
}
export function chooseShout(progress: SeisProgress, logros: number, id: string) {
  const item = SHOUTS.find(shout => shout.id === id)
  if (!item || !item.open(progress, logros)) return readShout(progress, logros)
  try { localStorage.setItem(SHOUT_KEY, id) } catch { /* optional */ }
  return id
}
export const shoutText = (id: string) => SHOUTS.find(shout => shout.id === id)?.text ?? '¡SEIS!'

/** SE-STATS: lifetime numbers for this browser. Only looks back, never changes rules or points. */
export type SeisLifetime = { played: number; won: number; hot: number; fastest: number; seis: number; specials: number; drawn: number; colors: number }
const STATS_KEY = 'danz-seis-stats-v1'
const blankLifetime = (): SeisLifetime => ({ played: 0, won: 0, hot: 0, fastest: 0, seis: 0, specials: 0, drawn: 0, colors: 0 })
export function readLifetime(): SeisLifetime {
  try {
    const raw = JSON.parse(localStorage.getItem(STATS_KEY) ?? '{}') as Partial<SeisLifetime>
    const base = blankLifetime()
    for (const key of Object.keys(base) as (keyof SeisLifetime)[]) { const value = Number(raw[key]); if (Number.isSafeInteger(value) && value >= 0) base[key] = value }
    return base
  } catch { return blankLifetime() }
}
export function recordLifetime(game: { hot: boolean; won: boolean; steps: number; seis: number; specials: number; drawn: number; colors: number }) {
  const current = readLifetime()
  const next: SeisLifetime = game.hot
    ? { ...current, hot: current.hot + 1 }
    : { ...current, played: current.played + 1, won: current.won + (game.won ? 1 : 0), fastest: game.won && (!current.fastest || game.steps < current.fastest) ? game.steps : current.fastest, seis: current.seis + game.seis, specials: current.specials + game.specials, drawn: current.drawn + game.drawn, colors: current.colors + game.colors }
  try { localStorage.setItem(STATS_KEY, JSON.stringify(next)) } catch { /* optional */ }
  return next
}
