import { CAREER } from './career.ts'
import { ROUTE, type Level } from './levels.ts'

/**
 * RETO DEL DÍA: three of the fifteen maps, one easy, one middling and one hard, under a rule that touches
 * all three. It only depends on the date, so everybody gets the same one, no two days in a row repeat
 * a map or a rule, and the same three maps do not come back for 125 days.
 */
export type DayRule = { id: string; name: string; text: string; bend: (l: Level) => Partial<Level> }
export const RULES: DayRule[] = [
  { id: 'luna', name: 'CASI NADA PESA', text: 'Saltas más alto y caes más despacio.', bend: l => ({ float: l.float ?? 0.7, /* Hanging in the air over a cat that never stops is not fun. */ walkers: l.walkers.filter(w => w.kind !== 'gato') }) },
  { id: 'punta', name: 'HORA PUNTA', text: 'Todo cae más seguido y más deprisa.', bend: l => ({ heat: (l.heat ?? 0) + 1.2, walkers: [], boss: { ...l.boss, every: l.boss.throws === 'zapatilla' ? l.boss.every : Math.max(3, l.boss.every - 1) } }) },
  { id: 'fregado', name: 'SUELO MOJADO', text: 'Todo está recién fregado: resbalas.', bend: l => ({ floors: l.floors.map(f => ({ ...f, wet: true })) }) },
  { id: 'apagon', name: 'SIN LUZ', text: 'Solo ves lo que tienes cerca.', bend: () => ({ night: true }) },
  { id: 'ronda', name: 'LA CASA BAILA', text: 'El edificio entero se balancea y te arrastra.', bend: l => ({ sway: l.sway ?? { push: 30, period: 5.6 } }) },
  { id: 'corazon', name: 'CON LO JUSTO', text: 'Dos corazones en vez de tres.', bend: () => ({ lives: 2 }) },
]
const POOLS: Level[][] = [[ROUTE[0], ...CAREER.slice(0, 4)], [ROUTE[1], ...CAREER.slice(4, 8)], [ROUTE[2], ...CAREER.slice(8, 12)]]
/** Gentler than in the career: whoever comes in for the challenge may never have seen the map. */
const HEAT = [0.3, 0.9, 1.5]

/** `day` is a date written as 20261228. */
export function dailyPlan(day: number): { rule: DayRule; route: Level[] } {
  const n = Math.round(Date.UTC(Math.floor(day / 10000), Math.floor(day / 100) % 100 - 1, day % 100) / 864e5)
  // Every day moves the three pools on by a different step, and each block of five shifts the last two: the 125 trios go by before one comes back.
  const at = [n, 2 * n + Math.floor(n / 5), 3 * n + Math.floor(n / 25)], rule = RULES[n % RULES.length]
  return { rule, route: POOLS.map((pool, i) => { const l = { ...pool[at[i] % pool.length], number: i + 1, heat: HEAT[i] }; return { ...l, ...rule.bend(l) } }) }
}
