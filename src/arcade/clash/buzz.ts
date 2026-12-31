/**
 * TEKNO K.O. — what the room feels. It listens to the fight and says how much the crowd, the lights
 * and the screens have to move. It only looks: the fight never depends on it. No three.js here.
 */
import { BEAT_FRAMES, ROUNDS_TO_WIN, STAGE, defOf, type ClashEvent, type ClashState, type PlayerId } from './engine.ts'

export interface Mood {
  /** Seconds of music and beat; they go on when the fight is over. */
  time: number; beat: number; pulse: number
  /** From 0 to 1. tense: somebody is about to fall. ooh: a great blow, just now. wild: a DROP or a K.O. */
  tense: number; ooh: number; wild: number
  /** A DROP: 0 to 1, and seconds since it began. */
  drop: number; dropAge: number
  /** Somebody won the round: 0 to 1, and seconds since then. */
  party: number; partyAge: number
  /** Both fighters are walking in. */
  entry: number
  /** Whose moment it is: colour and place, measured from the middle of the stage. */
  color: number; x: number; way: number
  /** Seconds since something heavy hit the floor, and where. */
  jolt: number; joltX: number
  /** What screens and signs say; null is the usual. */
  word: string | null
  /** The round that decides, and the K.O. that decided. */
  last: boolean; won: boolean
}
export const QUIET: Readonly<Mood> = { time: 0, beat: 0, pulse: 0, tense: 0, ooh: 0, wild: 0, drop: 0, dropAge: 99, party: 0, partyAge: 0, entry: 0, color: 0xff4f8f, x: 0, way: 1, jolt: 99, joltX: 0, word: null, last: false, won: false }

/** Share of life that makes the room hold its breath. */
const LOW = 0.3
const ease = (from: number, to: number, share: number) => from + (to - from) * Math.min(1, share)

export class Buzz implements Mood {
  time = 0; beat = 0; pulse = 0; tense = 0; ooh = 0; wild = 0; drop = 0; dropAge = 99; party = 0; partyAge = 0; entry = 0
  color = QUIET.color; x = 0; way = 1; jolt = 99; joltX = 0; word: string | null = null; last = false; won = false
  /** Frames since the engine stopped, and what the last great blow still echoes. */
  private after = 0
  private echo = 0
  private winner: PlayerId | null = null
  private reduced: boolean
  constructor(reduced = false) { this.reduced = reduced }

  hear(events: readonly ClashEvent[], state: ClashState) {
    for (const e of events) {
      if (e.type === 'round') { this.winner = null; this.after = 0 }
      else if (e.type === 'ko') { this.winner = e.value === -1 ? null : e.player; this.partyAge = 0; this.won = state.fighters.some(f => f.rounds >= ROUNDS_TO_WIN); this.echo = 1 }
      else if (e.type === 'fall') { this.jolt = 0; this.joltX = e.x - STAGE.width / 2 }
      else if (e.type === 'super') this.dropAge = 0
      else if (e.type === 'break' || e.type === 'cut' || e.type === 'armor') this.echo = Math.max(this.echo, 0.6)
      else if (e.type === 'hit' || e.type === 'throw') this.echo = Math.max(this.echo, e.final ? 1 : e.encore || e.counter ? 0.9 : e.type === 'throw' || e.slot === 'special' || e.slot === 'special2' || e.slot === 'antiair' ? 0.75 : e.slot === 'heavy' ? 0.55 : 0)
    }
  }

  /** `k` is how many 60 Hz frames have passed. */
  step(state: ClashState, k: number, /** The countdown is running: the music does not stop. */ waiting = false) {
    const s = k / 60, { fighters: [a, b] } = state, ended = state.phase === 'ko' || state.phase === 'over'
    if (state.phase === 'over' || waiting) this.after += k
    if (state.phase === 'intro') this.winner = null
    const frame = state.frame + this.after
    this.time = frame / 60; this.beat = Math.floor(frame / BEAT_FRAMES); this.pulse = this.reduced ? 0.4 : Math.max(0, 1 - (frame % BEAT_FRAMES) / BEAT_FRAMES * 2.4)
    this.jolt += s; this.dropAge += s; this.echo = Math.max(0, this.echo - s / 1.1)
    const dropper = state.fighters.findIndex(f => f.state === 'attack' && f.move === 'super'), hero = this.winner !== null && ended ? this.winner : dropper
    const low = Math.min(a.hp / defOf(a).health, b.hp / defOf(b).health), late = state.phase === 'fight' && !state.training
    this.last = a.rounds === ROUNDS_TO_WIN - 1 && b.rounds === ROUNDS_TO_WIN - 1
    this.tense = ease(this.tense, late ? Math.max(0, Math.min(1, (LOW - low) / LOW * 1.6), this.last ? 0.35 : 0) : 0, 0.05 * k)
    this.drop = ease(this.drop, dropper >= 0 && !ended ? 1 : 0, 0.12 * k)
    if (this.winner !== null && ended) this.partyAge += s
    this.party = ease(this.party, this.winner !== null && ended ? 1 : 0, 0.1 * k)
    this.entry = ease(this.entry, state.phase === 'intro' ? 1 : 0, 0.06 * k)
    this.ooh = this.echo; this.wild = Math.max(this.drop * 0.8, this.echo > 0.7 ? (this.echo - 0.7) * 2.5 : 0)
    if (hero >= 0) { const f = state.fighters[hero]; this.color = Number.parseInt(defOf(f).color.slice(1), 16); this.x = f.x - STAGE.width / 2; this.way = f.facing }
    this.word = this.winner !== null && ended ? this.partyAge < 1.6 && !this.reduced ? 'K.O.' : defOf(state.fighters[this.winner]).name : dropper >= 0 ? defOf(state.fighters[dropper]).name : this.last && state.phase === 'intro' ? 'ÚLTIMO ASALTO' : null
    return this
  }
}
