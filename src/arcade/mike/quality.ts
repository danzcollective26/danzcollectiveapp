/**
 * MIKE&MONEY · picks how much of the 3D look a phone can hold. It has no idea of the screen: it is fed the time
 * between frames and answers with a level, so every rule here can be tested with made-up paces.
 *
 * - It goes down one level at a time, after two slow spells in a row, never because of a single hiccup.
 * - It climbs back when the pace is good again, and waits longer each time a climb fails, so it does not flicker.
 * - Stutters that keep coming also take it down, though never below «ligera»: they may not be its fault.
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
  let level: Level = start, rest = REST, spell: number[] = [], length = 0, slow = 0, good = 0, bumpy = 0, wait = CLIMB, trial = false, target = FLUID, pace = 1 / 60
  let frames = 0, seconds = 0, hitches = 0, jerky = 0, usual = 1 / 60; const times = new Uint32Array(801) // one slot every half millisecond
  const paces: Partial<Record<Level, number>> = {}
  const go = (to: number, isTrial = false) => { level = to as Level; rest = REST; spell = []; length = 0; jerky = 0; slow = 0; good = 0; trial = isTrial; return level }
  return {
    get level() { return level },
    /** Frames a second over the last spell. */
    get fps() { return Math.round(1 / pace) },
    /** The whole run: real average, pace of its worst 5 % of frames, and stutters (frames that took twice as long as normal and could be seen). */
    get run() {
      if (!frames) return null
      const few = Math.max(1, Math.ceil(frames * .05)); let left = few, sum = 0
      for (let i = 800; i > 0 && left > 0; i--) { const n = Math.min(left, times[i]); left -= n; sum += n * i / 2000 }
      return { fps: Math.round(frames / seconds), low: Math.round(few / sum), hitches }
    },
    /** One frame of play that took `gap` seconds. Returns the new level when it changes. */
    sample(gap: number): Level | null {
      if (gap <= 0 || gap > 2.5) return null // a call or another tab
      // A freeze that long is a stutter anyone sees. It counts for the run, but says nothing about the look.
      if (gap > .4) { frames++; seconds += gap; times[800]++; hitches++; return null }
      const jerk = gap > Math.max(.042, usual * 2.2); usual += (gap - usual) * .08
      frames++; seconds += gap; times[Math.max(1, Math.min(800, Math.round(gap * 2000)))]++; if (jerk) hitches++
      if (jerk) jerky++
      if (rest > 0) { rest -= gap; return null }
      spell.push(gap); length += gap
      if (length < SPELL) return null
      // The average without its worst tenth: one long stutter changes nothing, and a phone that loses a frame out of two cannot hide it.
      const calm = spell.sort((a, b) => a - b).slice(0, Math.ceil(spell.length * .9)); pace = calm.reduce((n, s) => n + s, 0) / calm.length; paces[level] = pace; const spent = length, rough = jerky >= 3; spell = []; length = 0; jerky = 0
      if (pace < target * .7) target = Math.max(FLUID, pace * 1.15) // the cap is gone
      // Stutter after stutter is not fluid either, whatever the middle frame says. That alone never costs more than the glow.
      if (rough && pace <= target && level > 1) { good = 0; if (++bumpy >= 2) { bumpy = 0; wait = Math.min(180, wait * 2); return go(level - 1) } return null }
      if (!rough) bumpy = 0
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
