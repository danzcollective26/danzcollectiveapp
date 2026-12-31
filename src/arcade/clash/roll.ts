/** TEKNO K.O. — LA LISTA DEL CLUB: everything you have with the twelve of them in one place, and the name it gives you at the door. */
import type { ArcadeSave } from './arcade.ts'
import { TRIALS_OF_CLUB, starsOf, type ClubSave } from './club.ts'
import { FIGHTER_IDS } from './fighters.ts'

export const STARS = FIGHTER_IDS.length * TRIALS_OF_CLUB
export const RANKS: readonly (readonly [stars: number, name: string])[] = [[0, 'EN LA COLA'], [10, 'EN LA LISTA'], [25, 'ZONA VIP'], [40, 'RESIDENTE'], [STARS, 'DUEÑO DEL CLUB']]
export function rollOf(club: ClubSave, arcade: ArcadeSave) {
  const stars = FIGHTER_IDS.reduce((n, id) => n + starsOf(club, id), 0), crowns = FIGHTER_IDS.filter(id => arcade.cleared[id] !== undefined).length
  const at = RANKS.filter(([n]) => stars >= n).length - 1, next = RANKS[at + 1]
  return { stars, crowns, rank: RANKS[at]![1], next: next ? { name: next[1], left: next[0] - stars } : null }
}
