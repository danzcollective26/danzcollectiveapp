import type { WeaponId } from './engine.ts'
import { LEVELS, type Level } from './level.ts'

/**
 * ORDEN DEL DÍA: the same mission, with the same rule and the same deal, for everybody and for one day.
 * It turns the page at midnight in Madrid, like the rest of the daily challenges. It gives no DANZPOINTS
 * and does not enter the tables: a mission with a rule is not comparable with one without.
 */
export type RuleId = 'unavida' | 'humo' | 'cohetes' | 'confeti' | 'apagon' | 'pleno'
export interface Rule { id: RuleId; name: string; brief: string; /** Lives. */ most?: number; /** The only weapon, and it never runs out. */ only?: WeaponId; change?: (l: Level) => Partial<Level> }
export const RULES: readonly Rule[] = [
  { id: 'unavida', name: 'UNA VIDA', brief: 'Una vida. La comunidad no perdona', most: 1 },
  { id: 'humo', name: 'SOLO HUMO', brief: 'Humo sin límite y nada más', only: 'humo' },
  { id: 'apagon', name: 'APAGÓN', brief: 'Se va la luz cada dos por tres', change: l => ({ blackout: [0, l.boss.from] }) },
  { id: 'cohetes', name: 'SOLO COHETES', brief: 'Cohetes sin límite y nada más', only: 'cohete' },
  { id: 'pleno', name: 'JUNTA PLENA', brief: 'Las oleadas vienen de dos en dos', change: l => ({ attackers: l.attackers + 2, ambushes: l.ambushes.map(a => ({ ...a, waves: a.waves.flatMap((w, i) => i % 2 ? [] : [[...w, ...(a.waves[i + 1] ?? [])]]) })) }) },
  { id: 'confeti', name: 'SOLO CONFETI', brief: 'Confeti sin límite: arrímate', only: 'confeti' },
]
export interface Today { day: string; level: Level; rule: Rule; seed: number }
export const dayOf = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
export function ordenDelDia(now = new Date()): Today {
  const day = dayOf(now), n = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000)
  // Any 24 days in a row go through the 24 pairs, and never the same mission two days running.
  const r = n % RULES.length, rule = RULES[r], base = LEVELS[(r + 3 * Math.floor(n / RULES.length)) % LEVELS.length]
  return { day, rule, level: rule.change ? { ...base, ...rule.change(base) } : base, seed: n * 7919 % 1_000_000 }
}
