/**
 * MIKE&MONEY · picks how much of the 3D look a phone can hold. It has no idea of the screen: it is fed the time
 * between frames and answers with a level, so every rule here can be tested with made-up paces.
 *
 * - It goes down one level at a time, after two slow spells in a row, never because of a single hiccup.
 * - It climbs back when the pace is good again, and waits longer each time a climb fails, so it does not flicker.
 * - If going down does not make it faster (a phone that caps the web at 30, for instance), the look is not to
 *   blame: it returns to the best level that runs at that same pace.
 * - It never leaves the 3D look.
 */
export const QUALITY = ['low', 'light', 'mid', 'full'] as const
export type Level = 0 | 1 | 2 | 3
export const QUALITY_NAME = { low: 'mínima', light: 'ligera', mid: 'alta', full: 'completa' } as const

/** Slowest pace, in seconds a frame, that still counts as fluid. */
const FLUID = 1 / 50
/** Seconds of play judged at once, rest after a change (shaders and shadows settle) and first wait before climbing. */
const SPELL = 1.5, REST = .8, CLIMB = 12

export function createQuality(start: Level = 3) {
  let level: Level = start, rest = REST, spell: number[] = [], length = 0, slow = 0, good = 0, wait = CLIMB, trial = false, target = FLUID, pace = 1 / 60
  const paces: Partial<Record<Level, number>> = {}
  const go = (to: number, isTrial = false) => { level = to as Level; rest = REST; spell = []; length = 0; slow = 0; good = 0; trial = isTrial; return level }
  return {
    get level() { return level },
    /** Frames a second over the last spell. */
    get fps() { return Math.round(1 / pace) },
    /** One frame of play that took `gap` seconds. Returns the new level when it changes. */
    sample(gap: number): Level | null {
      if (gap <= 0 || gap > .4) return null // a pause, a call or another tab
      if (rest > 0) { rest -= gap; return null }
      spell.push(gap); length += gap
      if (length < SPELL) return null
      // The middle frame, so one long stutter among many good ones changes nothing.
      pace = spell.sort((a, b) => a - b)[spell.length >> 1]; paces[level] = pace; const spent = length; spell = []; length = 0
      if (pace < target * .7) target = Math.max(FLUID, pace * 1.15) // the cap is gone
      if (pace <= target) {
        slow = 0; good += spent; if (trial && good > 4) { trial = false; wait = CLIMB }
        if (level < 3 && good >= wait) return go(level + 1, true)
        return null
      }
      good = 0
      if (trial) { wait = Math.min(180, wait * 3); return go(level - 1) }
      if (++slow < 2) return null
      if (level > 0) return go(level - 1)
      // Nothing left to remove. If more look costs no time, the brake is elsewhere: give the look back.
      const best = ([3, 2, 1] as Level[]).find(l => paces[l] !== undefined && paces[l]! <= pace * 1.12)
      target = pace * 1.15; slow = 0
      return best ? go(best) : null
    },
  }
}
