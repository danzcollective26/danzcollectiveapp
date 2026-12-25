/**
 * TEKNO K.O. — RETO DEL DÍA: one fight a day with a fighter, a rival, a place and a rule chosen by
 * the date, the same for everybody. It needs no server: the calendar is the seed.
 */
import type { Difficulty } from './ai.ts'
import { GUARD_MAX, HYPE_MAX, FPS, type ClashInput, type ClashState } from './engine.ts'
import { FIGHTERS, FIGHTER_IDS, type FighterDef } from './fighters.ts'
import type { ClashStageName } from './scenery.ts'

type FighterId = FighterDef['id']
export type DailyRule = 'mitad' | 'drop' | 'cristal' | 'crono' | 'golpes' | 'debajo'
export const RULES: Record<DailyRule, [name: string, how: string]> = {
  mitad: ['MEDIA VIDA', 'Empiezas cada ronda con la mitad de vida.'],
  drop: ['TODO AL DROP', 'Los dos empezáis cada ronda con el HYPE lleno.'],
  cristal: ['GUARDIA DE CRISTAL', 'Las dos guardias se rompen con muy poco: mejor cortar que bloquear.'],
  crono: ['CONTRARRELOJ', 'Rondas de 25 segundos. Si se acaba el tiempo, gana quien tenga más vida.'],
  golpes: ['SOLO GOLPES', 'Tu botón ESPECIAL está apagado. GOLPE, CORTE y DROP.'],
  debajo: ['CONTRA LAS CUERDAS', 'El rival ya lleva una ronda ganada: no puedes perder ninguna.'],
}
const RULE_IDS = Object.keys(RULES) as DailyRule[], PLACES: ClashStageName[] = ['pista', 'estudio', 'puerta']

export interface Daily { day: string; seed: number; fighters: [FighterId, FighterId]; stage: ClashStageName; rule: DailyRule; difficulty: Difficulty }
/** `stars` and `tries` belong to `day`; `streak` counts days in a row won, up to `won`. */
export interface DailySave { day: string; stars: number; tries: number; streak: number; won: string }

export const DAILY_KEY = 'danz-clash-daily-v1'
const DAY = /^\d{4}-\d{2}-\d{2}$/
/** The day on the player's own clock. */
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const dayNumber = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000)

export function dailyFor(day: string): Daily {
  const n = dayNumber(day), total = FIGHTER_IDS.length, lap = Math.floor(n / total)
  // Everybody in the roster comes round every 12 days, with a different rule on each lap.
  const me = (n * 5 + lap) % total, rival = (me + 1 + (Math.imul(n, 2654435761) >>> 8) % (total - 1)) % total, weekday = (n + 4) % 7
  return {
    day, seed: Math.imul(n, 7919) >>> 0, fighters: [FIGHTER_IDS[me], FIGHTER_IDS[rival]], stage: PLACES[(n + lap) % PLACES.length],
    rule: RULE_IDS[n % RULE_IDS.length], difficulty: weekday === 0 || weekday === 6 ? 'dificil' : 'normal',
  }
}

/** Life the player starts each round with under this rule. */
const startLife = (daily: Daily) => FIGHTERS[daily.fighters[0]].health * (daily.rule === 'mitad' ? 0.5 : 1)
/** Call when each round is announced, the first one included. */
export function startDailyRound(state: ClashState, daily: Daily) {
  const [me, rival] = state.fighters
  if (daily.rule === 'mitad') me.hp = Math.round(startLife(daily))
  if (daily.rule === 'drop') me.hype = rival.hype = HYPE_MAX
  if (daily.rule === 'crono') state.timer = 25 * FPS
  if (daily.rule === 'debajo' && state.round === 1) rival.rounds = 1
}
/** Call before each step: the rules that last the whole fight. */
export function holdDailyRule(state: ClashState, daily: Daily, input: ClashInput): ClashInput {
  if (daily.rule === 'cristal') for (const f of state.fighters) f.guard = Math.min(f.guard, GUARD_MAX * 0.4)
  return daily.rule === 'golpes' ? { ...input, b: false } : input
}

/** One star for winning, one for not losing a round and one for keeping half of the starting life. */
export function dailyStars(state: ClashState, daily: Daily): number {
  if (state.winner !== 0) return 0
  const [me, rival] = state.fighters, lost = rival.rounds - (daily.rule === 'debajo' ? 1 : 0)
  return 1 + (lost <= 0 ? 1 : 0) + (me.hp >= startLife(daily) / 2 ? 1 : 0)
}
export function dailyResult(save: DailySave, day: string, stars: number): DailySave {
  const today = save.day === day ? save : { ...save, day, stars: 0, tries: 0 }, first = stars > 0 && save.won !== day
  const follows = DAY.test(save.won) && dayNumber(day) - dayNumber(save.won) === 1
  return { day, tries: today.tries + 1, stars: Math.max(today.stars, stars), streak: first ? (follows ? save.streak + 1 : 1) : save.streak, won: first ? day : save.won }
}
/** What the menu shows on `day`: a streak is alive while yesterday or today is won. */
export function dailyView(save: DailySave, day: string) {
  const gap = DAY.test(save.won) ? dayNumber(day) - dayNumber(save.won) : Infinity
  return { stars: save.day === day ? save.stars : 0, tries: save.day === day ? save.tries : 0, streak: gap === 0 || gap === 1 ? save.streak : 0 }
}
export function parseDaily(raw: string | null): DailySave {
  const count = (n: unknown, max = 1e6) => Number.isInteger(n) && (n as number) >= 0 ? Math.min(n as number, max) : 0, date = (d: unknown) => typeof d === 'string' && DAY.test(d) ? d : ''
  try { const v = JSON.parse(raw ?? 'null'); return { day: date(v?.day), stars: count(v?.stars, 3), tries: count(v?.tries), streak: count(v?.streak), won: date(v?.won) } } catch { return { day: '', stars: 0, tries: 0, streak: 0, won: '' } }
}
export function shareDaily(daily: Daily, view: ReturnType<typeof dailyView>) {
  const [me, rival] = daily.fighters.map(id => FIGHTERS[id].name), [, month, day] = daily.day.split('-')
  return `TEKNO K.O. · Reto del ${Number(day)}/${Number(month)}\n${me} contra ${rival} · ${RULES[daily.rule][0]}\n${'★'.repeat(view.stars)}${'☆'.repeat(3 - view.stars)} en ${view.tries} ${view.tries === 1 ? 'intento' : 'intentos'}${view.streak > 1 ? ` · racha de ${view.streak} días` : ''}`
}
