import type { Arena } from './engine.ts'

/** The last seconds of a round, kept as the states the engine already produced (they are never edited). */
export const REPLAY_LEAD = 750
export const REPLAY_TAIL = 420
const RATE = .6, KEEP = 13_000
export type Replay = { from: number; fall: number; cell: number; ms: number }
export function createTape() {
  let tape: Arena[] = []
  return {
    record(state: Arena) {
      const last = tape[tape.length - 1]
      if (last && (last.round !== state.round || last.seed !== state.seed || last.elapsed > state.elapsed)) tape = []
      else if (last && last.elapsed === state.elapsed) return
      tape.push(state)
      if (tape.length > 64 && tape[0].elapsed < state.elapsed - KEEP) tape = tape.filter(s => s.elapsed >= state.elapsed - KEEP + 2000)
    },
    /** The fall that decided the round; null when the time ran out with nobody down. */
    cut(): Replay | null {
      for (let i = tape.length - 1; i > 0; i--) {
        const id = tape[i].players.findIndex((p, n) => !p.alive && tape[i - 1].players[n].alive)
        if (id < 0) continue
        // Where they stood: a ghost is already on its way to the stands in the next state.
        const p = tape[i - 1].players[id], fall = tape[i].elapsed
        return { from: Math.max(tape[0].elapsed, fall - REPLAY_LEAD), fall, cell: p.y * 11 + p.x, ms: (Math.min(REPLAY_LEAD, fall - tape[0].elapsed) + REPLAY_TAIL) / RATE }
      }
      return null
    },
    /** What to draw `ms` into the replay. The clock keeps running past the last state so its flames burn out. */
    at(cut: Replay, ms: number): Arena {
      const time = Math.min(cut.from + ms * RATE, cut.fall + REPLAY_TAIL)
      let low = 0, high = tape.length - 1
      while (low < high) { const mid = (low + high + 1) >> 1; if (tape[mid].elapsed <= time) low = mid; else high = mid - 1 }
      return { ...tape[low], elapsed: time, phase: 'playing' }
    },
  }
}
