import { CITIES, type CityId } from './cities.ts'

/**
 * JALEO · five levels for each city, for whoever already cleans it. Each one keeps what the ones before it brought and adds
 * one thing you can see. The money grows with it. Level 1 is the city as it always was, and the only one that sets records.
 */
export const HEATS = ['Normal', 'Más gente', 'Con prisa', 'Jefes cabreados', 'Golpes que duelen'] as const
export const MAX_HEAT = HEATS.length
export const heatRules = (heat: number) => ({
  crowd: heat >= 2 ? 1.35 : 1, speed: heat >= 3 ? 1.14 : 1, angry: heat >= 4, bossHp: heat >= 4 ? 1.3 : 1, blow: heat >= 5 ? 1.6 : 1,
  /** Money picked up, against level 1. */
  pay: 1 + (heat - 1) * .25,
})

/** For each city, the hardest level open and the one chosen. */
export type Heats = Record<CityId, { open: number; pick: number }>
const STORE = 'danz-mike-money-jaleo-v1'
/** Accepts anything found in storage. A city that is already clean has level 2 open. */
export function cleanHeats(value: unknown, beaten: readonly CityId[]): Heats {
  const raw = value && typeof value === 'object' ? value as Record<string, { open?: unknown; pick?: unknown } | undefined> : {}
  const whole = (v: unknown, max: number) => typeof v === 'number' && Number.isFinite(v) ? Math.max(1, Math.min(max, Math.floor(v))) : 1
  return Object.fromEntries(CITIES.map(({ id }) => { const open = beaten.includes(id) ? Math.max(2, whole(raw[id]?.open, MAX_HEAT)) : 1; return [id, { open, pick: whole(raw[id]?.pick, open) }] })) as Heats
}
export function readHeats(beaten: readonly CityId[]): Heats { try { return cleanHeats(JSON.parse(localStorage.getItem(STORE) ?? 'null'), beaten) } catch { return cleanHeats(null, beaten) } }
export function saveHeats(h: Heats) { try { localStorage.setItem(STORE, JSON.stringify(h)) } catch { /* Private mode: they last this visit. */ } }
/** Cleaning a city at its hardest open level opens the next one. */
export const opened = (h: Heats, id: CityId, won: number): Heats => ({ ...h, [id]: { ...h[id], open: Math.max(h[id].open, Math.min(MAX_HEAT, won + 1)) } })
