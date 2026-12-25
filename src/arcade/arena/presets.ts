import type { ArenaRules } from './engine.ts'

/** Quick rules: one tap instead of seven settings. The track, the vetoes and the number of players stay as they were. */
export type RulePreset = 'quick' | 'normal' | 'mine'
type Shared = Pick<ArenaRules, 'wins' | 'roundMs' | 'powerups' | 'suddenDeath' | 'revenge' | 'golden'>
export const PRESET_RULES: Record<Exclude<RulePreset, 'mine'>, Shared> = {
  quick: { wins: 1, roundMs: 60_000, powerups: 'all', suddenDeath: true, revenge: true, golden: true },
  normal: { wins: 3, roundMs: 60_000, powerups: 'all', suddenDeath: true, revenge: true, golden: true },
}
export function presetOf(rules: ArenaRules): RulePreset {
  const same = (preset: Shared) => (Object.keys(preset) as (keyof Shared)[]).every(key => (key === 'golden' ? rules.golden ?? true : rules[key]) === preset[key])
  return (rules.players ?? 2) > 2 ? 'mine' : same(PRESET_RULES.quick) ? 'quick' : same(PRESET_RULES.normal) ? 'normal' : 'mine'
}
export function rulesNote(rules: ArenaRules) {
  const extras = [rules.powerups === 'none' && 'sin mejoras', rules.powerups === 'classic' && 'mejoras clásicas', !rules.suddenDeath && 'sin muerte súbita', !rules.revenge && 'sin revancha', rules.golden === false && 'sin ronda de oro', (rules.players ?? 2) > 2 && `${rules.players} en pista`].filter(Boolean)
  return `${rules.wins === 1 ? 'Gana quien se lleve una ronda' : `Gana quien llegue a ${rules.wins} rondas`} de ${rules.roundMs / 1000} s${extras.length ? `, ${extras.join(', ')}` : ', con todas las mejoras'}.`
}

/** Who holds the phone decides which modes make sense. */
export type Who = 'one' | 'two'
export const MODES_FOR: Record<Who, readonly string[]> = { one: ['campaign', 'daily', 'solo', 'chase'], two: ['arena', 'chase'] }
export const whoPlays = (mode: string, chaseCpu: boolean): Who => mode === 'arena' || (mode === 'chase' && !chaseCpu) ? 'two' : 'one'
