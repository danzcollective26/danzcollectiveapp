/**
 * TEKNO K.O. — ARCADE: the other 11 of the studio in a row, harder as you climb, with the doorman
 * waiting at the club door. Each fighter keeps their own climb, so changing character loses nothing.
 */
import { levelName, type Difficulty } from './ai.ts'
import { FIGHTER_IDS, type FighterDef } from './fighters.ts'
import type { ClashStageName } from './scenery.ts'

type FighterId = FighterDef['id']
export interface Rung { rival: FighterId; /** 0 FÁCIL, 1 NORMAL, 2 DIFÍCIL. */ level: number; difficulty: Difficulty; stage: ClashStageName; boss: boolean }
/** `losses` in a row on this rung, and how many times it has been made softer. Both start again on the next one. */
export interface Climb { step: number; continues: number; losses?: number; ease?: number }
/** `cleared` holds the fewest continues used to reach the end with each fighter. */
export interface ArcadeSave { climbs: Partial<Record<FighterId, Climb>>; cleared: Partial<Record<FighterId, number>> }

export const ARCADE_KEY = 'danz-clash-arcade-v1'
export const ARCADE_STEPS = FIGHTER_IDS.length - 1
/** Every rival is a little better than the one before. */
const LEVELS = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.85, 0.95, 1.05, 1.2, 1.4], EASE = 0.3
/** Losses on a rung before offering a softer rival. */
export const PATIENCE = 2
const START: Climb = { step: 0, continues: 0 }

/** MONOLITO guards the door; whoever plays as MONOLITO finds LEÓNIDAS there instead. */
export const bossFor = (id: FighterId): FighterId => id === 'monolito' ? 'leonidas' : 'monolito'

export function arcadeLadder(id: FighterId): Rung[] {
  const boss = bossFor(id), from = FIGHTER_IDS.indexOf(id)
  // Everybody starts with the next in the roster, so each fighter climbs a different ladder.
  const rivals = FIGHTER_IDS.map((_, i) => FIGHTER_IDS[(from + i) % FIGHTER_IDS.length]).filter(r => r !== id && r !== boss)
  return [...rivals, boss].map((rival, i) => ({
    rival, boss: rival === boss,
    level: LEVELS[i], difficulty: levelName(LEVELS[i]),
    stage: rival === boss ? 'puerta' : i % 2 ? 'estudio' : 'pista',
  }))
}

export const climbOf = (save: ArcadeSave, id: FighterId): Climb => save.climbs[id] ?? START

/** Score a finished fight. A loss keeps the rung and costs a continue; the last win ends the climb. */
export function arcadeResult(save: ArcadeSave, id: FighterId, won: boolean): ArcadeSave {
  const { step, continues, losses = 0, ease } = climbOf(save, id), climbs = { ...save.climbs }
  if (!won) return { ...save, climbs: { ...climbs, [id]: { step, continues: continues + 1, losses: losses + 1, ...(ease ? { ease } : {}) } } }
  if (step + 1 < ARCADE_STEPS) return { ...save, climbs: { ...climbs, [id]: { step: step + 1, continues } } }
  delete climbs[id]
  return { climbs, cleared: { ...save.cleared, [id]: Math.min(continues, save.cleared[id] ?? Infinity) } }
}

/** How hard the current rung really is, once softened. */
export const rungLevel = (rung: Rung, climb: Climb) => Math.max(0, rung.level - (climb.ease ?? 0) * EASE)
/** The same rival, one point softer. */
export function easeRung(save: ArcadeSave, id: FighterId): ArcadeSave {
  const { step, continues, ease = 0 } = climbOf(save, id)
  return { ...save, climbs: { ...save.climbs, [id]: { step, continues, ease: ease + 1 } } }
}

export function parseArcade(raw: string | null): ArcadeSave {
  const save: ArcadeSave = { climbs: {}, cleared: {} }
  const count = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0
  try {
    const v = JSON.parse(raw ?? 'null')
    for (const id of FIGHTER_IDS) {
      const climb = v?.climbs?.[id], cleared = v?.cleared?.[id]
      if (count(climb?.step) && climb.step < ARCADE_STEPS) save.climbs[id] = { step: climb.step, continues: count(climb.continues) ? climb.continues : 0, ...(count(climb.losses) && climb.losses ? { losses: climb.losses } : {}), ...(count(climb.ease) && climb.ease ? { ease: climb.ease } : {}) }
      if (count(cleared)) save.cleared[id] = cleared
    }
  } catch { /* A broken save starts from zero. */ }
  return save
}
