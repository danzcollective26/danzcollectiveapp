/**
 * TEKNO K.O. between two phones: rollback. Each phone runs the whole fight, guesses that the rival keeps
 * holding what they were holding, and replays the last few frames when the guess was wrong. Only buttons travel.
 * The engine is exact and repeatable (engine.ts), so both phones always agree on the frames both know.
 */
import { NO_INPUT, cloneClash, clashSignature, stepClash, type Axis, type ClashEvent, type ClashInput, type ClashState, type PlayerId } from './engine.ts'

/** Frames your own buttons wait: hides most of the trip, too short to notice. */
export const DELAY = 3
/** Most frames a phone may run ahead of what it knows about the rival. Changes travel at once, so replays are far shorter than this. */
export const MAX_AHEAD = 20
/** Realtime counts every message twice, once out and once in: these keep a duel around 40 a second (free plan: 100). */
const MIN_GAP = 4, IDLE_GAP = 10, CHECK_EVERY = 60
/** Shown only when both phones agree they happened. */
const FIRM = new Set<ClashEvent['type']>(['ko', 'timeup', 'round', 'over'])

/** Buttons of one side from frame `s`: value, how many frames, value, how many... */
export type InputPacket = { t: 'i'; s: number; d: number[]; /** Last frame known of the other side. */ a: number; /** Frame being played and how far ahead it feels. */ n: number; l: number; /** Frame and fingerprint of the fight, to notice if the phones ever disagree. */ c?: [number, number] }

export const packInput = (i: ClashInput) => (i.x + 1) | (i.y + 1) << 2 | (i.a ? 16 : 0) | (i.b ? 32 : 0) | (i.c ? 64 : 0)
export const unpackInput = (v: number): ClashInput => ({ x: Math.min(1, (v & 3) - 1) as Axis, y: Math.min(1, (v >> 2 & 3) - 1) as Axis, a: Boolean(v & 16), b: Boolean(v & 32), c: Boolean(v & 64) })
const NEUTRAL = packInput(NO_INPUT)
export function hash(text: string) { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
const whole = (v: unknown): v is number => Number.isInteger(v)
export function isPacket(m: unknown): m is InputPacket {
  const p = m as InputPacket
  return Boolean(p) && p.t === 'i' && whole(p.s) && p.s >= 0 && whole(p.a) && whole(p.n) && Number.isFinite(p.l) && Array.isArray(p.d) && p.d.length <= 400 && p.d.length % 2 === 0 && p.d.every((v, i) => whole(v) && (i % 2 ? v > 0 && v <= 600 : v >= 0 && v < 128))
    && (p.c === undefined || (Array.isArray(p.c) && p.c.length === 2 && p.c.every(whole)))
}

export class Rollback {
  /** Next frame to play. */
  n = 0
  /** Both phones reached a different fight: it cannot go on. */
  broken = false
  /** True while this phone waits for the rival. */
  waiting = false
  private mine: number[] = Array(DELAY).fill(NEUTRAL)
  private theirs: number[] = Array(DELAY).fill(NEUTRAL)
  private acked = DELAY - 1
  private guessed: number[] = []
  private saved = new Map<number, ClashState>()
  private redo = Infinity
  private firm: { frame: number; event: ClashEvent }[] = []
  private shown = new Map<number, Set<string>>()
  private theirFrame = 0
  /** How far ahead each phone felt when the last message arrived. */
  private lead = 0
  private theirLead = 0
  private sinceSend = IDLE_GAP
  private sinceSkip = 0
  private changed = false
  /** Buttons tapped while no frame was played: they go in the next one. */
  private owed = 0
  private checks = new Map<number, number>()
  private theirChecks = new Map<number, number>()
  private lastCheck: [number, number] | undefined
  state: ClashState
  readonly me: PlayerId
  private send: (p: InputPacket) => void
  constructor(state: ClashState, me: PlayerId, send: (p: InputPacket) => void) { this.state = state; this.me = me; this.send = send }

  /** Buttons of P1 and P2 in every frame played, for the replay. */
  get said(): [number[], number[]] { const mine = this.mine.slice(0, this.n), theirs = this.theirs.slice(0, this.n); return this.me === 0 ? [mine, theirs] : [theirs, mine] }
  /** The whole fight as this phone knows it, for a rival who comes back after a cut: their buttons and mine. */
  get past(): [theirs: number[], mine: number[]] { return [[...this.theirs], [...this.mine]] }
  /** Back in a fight from what the rival kept of it. Everything both know is played at once, without showing it. */
  static back(state: ClashState, me: PlayerId, [mine, theirs]: [number[], number[]], send: (p: InputPacket) => void): Rollback {
    const net = new Rollback(state, me, send), n = Math.max(0, Math.min(mine.length, theirs.length) - DELAY)
    for (let k = 0; k < n; k++) { const a = unpackInput(mine[k]!), b = unpackInput(theirs[k]!); stepClash(state, me === 0 ? [a, b] : [b, a]) }
    state.events = []
    net.mine = [...mine]; net.theirs = [...theirs]; net.guessed = theirs.slice(0, n); net.acked = mine.length - 1; net.n = n
    // The rest, already said but not known by both, is played as always: guessing.
    while (net.n < mine.length - DELAY) { net.play(net.n, []); net.n++ }
    return net
  }
  /** The fight as far as both sides have really said, without guesses. */
  get sure(): ClashState {
    const from = Math.min(this.n, this.theirs.length, this.redo), s = cloneClash(from >= this.n ? this.state : this.saved.get(from) ?? this.state)
    // Buttons that have arrived and are still to be shown count too: the rival may have left with the last blow.
    for (let k = from; k < Math.min(this.theirs.length, this.mine.length) && s.phase !== 'over'; k++) { const mine = unpackInput(this.mine[k]!), their = unpackInput(this.theirs[k]!); stepClash(s, this.me === 0 ? [mine, their] : [their, mine]) }
    return s
  }
  /** There and back between the phones, in frames. */
  get trip() { return Math.max(0, this.lead + this.theirLead) }
  /** Last frame known of the rival. */
  get known() { return this.theirs.length - 1 }

  receive(p: InputPacket) {
    if (p.a > this.acked && p.a < this.mine.length) this.acked = p.a
    if (p.n >= this.theirFrame) { this.theirFrame = p.n; this.theirLead = p.l; this.lead = this.n - p.n }
    let frame = p.s
    for (let i = 0; i < p.d.length; i += 2) for (let k = 0; k < p.d[i + 1]!; k++, frame++) {
      if (frame !== this.theirs.length) continue // Known already, or a hole that the next message fills.
      this.theirs.push(p.d[i]!)
      if (frame < this.n && this.guessed[frame] !== p.d[i]) this.redo = Math.min(this.redo, frame)
    }
    if (p.c) { this.theirChecks.set(p.c[0], p.c[1]); this.compare(p.c[0]) }
  }

  /** One 60 Hz turn: plays a frame, or waits. Returns what the screen and the speakers must show now. */
  step(input: ClashInput): ClashEvent[] {
    const out: ClashEvent[] = []
    if (this.broken) return out
    if (this.redo < this.n) this.replay(out)
    this.redo = Infinity
    this.sinceSkip++; this.sinceSend++
    this.waiting = this.n - this.known > MAX_AHEAD
    // Whoever is ahead lets one frame go by now and then, so neither phone carries all the guessing.
    // The further ahead, the more often: a slow phone must not leave the fast one going in fits and starts.
    const ahead = this.lead - this.theirLead, skip = !this.waiting && ahead > 3 && this.sinceSkip > (ahead > 14 ? 3 : ahead > 8 ? 6 : 12)
    if (skip) this.sinceSkip = 0
    if (!this.waiting && !skip) {
      const v = packInput(input) | this.owed; this.owed = 0
      if (v !== this.mine.at(-1)) this.changed = true
      this.mine.push(v)
      this.play(this.n, out); this.n++
    } else this.owed |= packInput(input) & 112
    this.settle(out)
    if (this.changed ? this.sinceSend >= MIN_GAP : this.sinceSend >= IDLE_GAP) this.flush()
    return out
  }

  private play(frame: number, out: ClashEvent[]) {
    this.saved.set(frame, cloneClash(this.state))
    const their = this.theirs[frame] ?? this.theirs.at(-1)!
    this.guessed[frame] = their
    const mine = unpackInput(this.mine[frame]!), other = unpackInput(their)
    stepClash(this.state, this.me === 0 ? [mine, other] : [other, mine])
    for (const event of this.state.events) {
      if (FIRM.has(event.type)) { this.firm.push({ frame, event }); continue }
      const key = `${event.type}${event.player}`
      // A replayed frame may move a hit by a frame or two: it was already seen and heard.
      if ([-3, -2, -1, 0, 1, 2, 3].some(d => this.shown.get(frame + d)?.has(key))) continue
      let seen = this.shown.get(frame); if (!seen) this.shown.set(frame, seen = new Set())
      seen.add(key); out.push(event)
    }
  }
  private replay(out: ClashEvent[]) {
    const from = this.redo
    this.state = this.saved.get(from)!
    this.firm = this.firm.filter(f => f.frame < from)
    for (let k = from; k < this.n; k++) this.play(k, out)
  }
  /** Frames both phones know: show what was held back, compare fingerprints and forget the past. */
  private settle(out: ClashEvent[]) {
    const agreed = Math.min(this.known, this.n - 1)
    while (this.firm.length && this.firm[0]!.frame <= agreed) out.push(this.firm.shift()!.event)
    for (const k of this.saved.keys()) {
      if (k > agreed) break
      if (k % CHECK_EVERY === 0 && k > 0) { const h = hash(clashSignature(this.saved.get(k)!)); this.lastCheck = [k, h]; this.checks.set(k, h); this.compare(k) }
      this.saved.delete(k); this.shown.delete(k - 4)
    }
  }
  private compare(frame: number) {
    const a = this.checks.get(frame), b = this.theirChecks.get(frame)
    if (a === undefined || b === undefined) return
    // One last message, so the other phone finds out too.
    if (a !== b && !this.broken) { this.broken = true; this.flush() }
    this.checks.delete(frame); this.theirChecks.delete(frame)
  }
  private flush() {
    this.sinceSend = 0; this.changed = false
    const s = this.acked + 1, d: number[] = []
    for (let k = s; k < this.mine.length; k++) { const v = this.mine[k]!; if (d.length && d.at(-2) === v) d[d.length - 1]!++; else d.push(v, 1) }
    this.send({ t: 'i', s, d, a: this.known, n: this.n, l: this.lead, ...(this.lastCheck ? { c: this.lastCheck } : {}) })
  }
}
