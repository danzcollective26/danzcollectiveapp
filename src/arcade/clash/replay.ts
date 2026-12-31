/**
 * TEKNO K.O. — a finished fight written as the buttons of both sides, small enough to travel inside a link.
 * The engine is exact and repeatable, so playing the same buttons again gives the same fight; no video, no server.
 */
import { FIRST_SIGN, FPS, HYPE_MAX, ROUNDS_TO_WIN, createClash, defOf, stepClash, type ClashEvent, type ClashInput, type ClashState, type PlayerId } from './engine.ts'
import { FIGHTER_IDS, type FighterDef } from './fighters.ts'
import { dailyFor, holdDailyRule, startDailyRound, type Daily } from './daily.ts'
import { easyChain } from './help.ts'
import { packInput, unpackInput } from './rollback.ts'
import { VERSION } from './room.ts'
import type { ClashStageName } from './scenery.ts'

type FighterId = FighterDef['id']
/** Buttons of one side: value, frames, value, frames... */
type Run = number[]
export interface Tape { fighters: [FighterId, FighterId]; stage: ClashStageName; /** The day of a daily challenge: its rule is part of the fight. */ day: string | null; /** Help of FÁCIL for P1. */ easy: boolean; /** Frame at which the presentation was cut short. */ skip: number; /** Where it begins, when it is only the last round. */ from: Start | null; runs: [Run, Run] }
/** All that one round leaves to the next. */
export interface Start { round: number; frame: number; hype: [number, number]; rounds: [number, number] }
/** A fight that begins in a later round. */
export function startAt(s: ClashState, from: Start) { s.round = from.round; s.frame = from.frame; s.fighters.forEach((f, i) => { f.hype = from.hype[i]!; f.rounds = from.rounds[i]! }) }
export interface Terms { daily: Daily | null; easy: boolean }

/** One frame of a fight with everything that surrounds the engine. The fight and its replay both go through here. */
export function advance(s: ClashState, { daily, easy }: Terms, p1: ClashInput, p2: ClashInput) {
  let mine = daily ? holdDailyRule(s, daily, p1) : p1
  if (easy) mine = easyChain(s, mine)
  stepClash(s, [mine, p2])
  if (daily && s.events.some(e => e.type === 'round')) startDailyRound(s, daily)
}
export function cutIntro(s: ClashState): boolean {
  if (s.phase !== 'intro' || s.round > 1 || s.phaseFrame >= FIRST_SIGN - 1) return false
  s.phaseFrame = FIRST_SIGN - 1; return true
}

export const newTape = (fighters: Tape['fighters'], stage: ClashStageName, terms: Terms): Tape => ({ fighters, stage, day: terms.daily?.day ?? null, easy: terms.easy, skip: 0, from: null, runs: [[], []] })
export function record(tape: Tape, p1: ClashInput, p2: ClashInput) {
  [p1, p2].forEach((input, i) => { const run = tape.runs[i], v = packInput(input); if (run.length && run[run.length - 2] === v) run[run.length - 1]++; else run.push(v, 1) })
}
/** The tape of a fight between two phones. */
export function tapeOf(fighters: Tape['fighters'], stage: ClashStageName, said: [number[], number[]]): Tape {
  const tape = newTape(fighters, stage, { daily: null, easy: false })
  said[0].forEach((v, n) => record(tape, unpackInput(v), unpackInput(said[1][n] ?? NOTHING)))
  return tape
}
const lengthOf = (run: Run) => run.reduce((sum, v, i) => i % 2 ? sum + v : sum, 0)
export const framesOf = (tape: Tape) => Math.min(...tape.runs.map(lengthOf))

/** Plays a tape frame by frame. */
export class Player {
  readonly state: ClashState
  readonly tape: Tape
  private terms: Terms
  private at: [number, number, number, number] = [0, 0, 0, 0]
  n = 0
  constructor(tape: Tape) {
    this.tape = tape; this.terms = { daily: tape.day ? dailyFor(tape.day) : null, easy: tape.easy }
    this.state = createClash({ p1: tape.fighters[0], p2: tape.fighters[1] })
    if (tape.from) startAt(this.state, tape.from)
    if (this.terms.daily) startDailyRound(this.state, this.terms.daily)
  }
  private next(i: 0 | 1): ClashInput {
    const run = this.tape.runs[i], k = i * 2
    while (this.at[k] < run.length && this.at[k + 1] >= run[this.at[k] + 1]) { this.at[k] += 2; this.at[k + 1] = 0 }
    this.at[k + 1]++
    return unpackInput(run[this.at[k]] ?? NOTHING)
  }
  step(): ClashEvent[] {
    if (this.tape.skip && this.n === this.tape.skip) cutIntro(this.state)
    advance(this.state, this.terms, this.next(0), this.next(1)); this.n++
    return this.state.events
  }
}
const NOTHING = 5

export interface Finale { tape: Tape; /** Frame of the last blow, inside `tape`. */ ko: number; winner: PlayerId | 'draw' }
/** The last round on its own, which is what gets sent; null when the tape does not reach the end. */
export function finale(tape: Tape): Finale | null {
  const p = new Player(tape), last = framesOf(tape)
  let ko = 0, began = 0, from = tape.from, { round } = p.state
  while (p.n < last) {
    const events = p.step(), s = p.state
    if (events.some(e => e.type === 'ko' || e.type === 'timeup')) ko = p.n
    if (s.round !== round) { round = s.round; began = p.n; const [a, b] = s.fighters; from = { round, frame: s.frame, hype: [a.hype, b.hype], rounds: [a.rounds, b.rounds] } }
    if (s.winner !== null) return { ko: ko - began, winner: s.winner, tape: { ...tape, from, skip: began ? 0 : tape.skip, runs: [cut(tape.runs[0], began, p.n), cut(tape.runs[1], began, p.n)] } }
  }
  return null
}
// --- SUPERA ESTE K.O. -----------------------------------------------------------------------------------------
/** How good the winner of a last round was: the life they kept and the seconds they had left. It comes out of the replay itself, so nobody can write it by hand. */
export interface Mark { points: number; life: number; seconds: number }
export function markOf({ tape, winner }: Finale): Mark | null {
  if (winner === 'draw') return null
  const p = new Player(tape), last = framesOf(tape)
  while (p.n < last) if (p.step().some(e => e.type === 'ko' || e.type === 'timeup')) break
  const f = p.state.fighters[winner], life = Math.max(1, Math.round(100 * f.hp / defOf(f).health)), seconds = Math.ceil(Math.max(0, p.state.timer) / FPS)
  return { points: life * 10 + seconds * 10, life, seconds }
}
/** The same round from the winner's place, against the machine: same rival, same club and same HYPE. One round decides. */
export interface Dare { fighters: Tape['fighters']; stage: ClashStageName; from: Start; mark: Mark; level: DareLevel; seed: number }
export type DareLevel = 0 | 1 | 2 | 3
export function dareOf(f: Finale, level: DareLevel): Dare | null {
  const mark = markOf(f); if (!mark || f.winner === 'draw' || f.tape.day) return null
  const turn = <T>([a, b]: [T, T]): [T, T] => f.winner === 1 ? [b, a] : [a, b], { from } = f.tape
  return { fighters: turn(f.tape.fighters), stage: f.tape.stage, from: { round: 3, frame: from?.frame ?? 0, hype: turn(from?.hype ?? [0, 0]), rounds: [ROUNDS_TO_WIN - 1, ROUNDS_TO_WIN - 1] }, mark, level, seed: f.tape.runs.reduce((h, run) => run.reduce((v, n) => Math.imul(v ^ n, 16777619), h), 0x811c9dc5) >>> 0 }
}

/** Frames `a` to `b` of one side. */
function cut(run: Run, a: number, b: number): Run {
  const out: Run = []
  for (let i = 0, at = 0; i < run.length; at += run[i + 1], i += 2) { const n = Math.min(b, at + run[i + 1]) - Math.max(a, at); if (n > 0) out.push(run[i], n) }
  return out
}

// --- The link: base64url of bytes -----------------------------------------------------------------------------
const FORMAT = 1, PLACES: ClashStageName[] = ['pista', 'estudio', 'puerta'], DAY_ZERO = 20000, HYPE_PARTS = 64, MAX_FRAMES = 60 * 60 * 6
/** Longest text worth opening. */
export const MAX_CODE = 12000
const daysOf = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000) - DAY_ZERO

export function encodeTape(tape: Tape): string {
  const bytes: number[] = [FORMAT, VERSION >>> 24, VERSION >>> 16 & 255, VERSION >>> 8 & 255, VERSION & 255]
  const varint = (n: number) => { while (n > 127) { bytes.push(n & 127 | 128); n >>>= 7 } bytes.push(n) }
  bytes.push(FIGHTER_IDS.indexOf(tape.fighters[0]) << 4 | FIGHTER_IDS.indexOf(tape.fighters[1]), PLACES.indexOf(tape.stage) | (tape.easy ? 4 : 0) | (tape.day ? 8 : 0) | (tape.from ? 16 : 0))
  if (tape.day) varint(daysOf(tape.day))
  if (tape.from) { const { round, frame, hype, rounds } = tape.from; bytes.push(round, rounds[0] << 4 | rounds[1]); varint(frame); hype.forEach(h => varint(Math.round(h * HYPE_PARTS))) } else varint(tape.skip)
  for (const run of tape.runs) {
    varint(run.length / 2)
    // Most presses last less than half a second: the value goes with a mark when the length needs its own byte.
    for (let i = 0; i < run.length; i += 2) { bytes.push(run[i] | (run[i + 1] === 1 ? 128 : 0)); if (run[i + 1] !== 1) varint(run[i + 1]) }
  }
  let text = ''
  for (const b of bytes) text += String.fromCharCode(b)
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** `old`: a good link from another version of the game. Links come from outside, so everything is checked. */
export function decodeTape(code: string): Tape | 'old' | null {
  if (!code || code.length > MAX_CODE || !/^[\w-]+$/.test(code)) return null
  let bytes: string
  try { bytes = atob(code.replace(/-/g, '+').replace(/_/g, '/')) } catch { return null }
  let at = 0
  const byte = () => at < bytes.length ? bytes.charCodeAt(at++) : NaN
  const varint = () => { let n = 0; for (let shift = 0; shift < 28; shift += 7) { const b = byte(); if (Number.isNaN(b)) return NaN; n |= (b & 127) << shift; if (b < 128) return n } return NaN }
  if (byte() !== FORMAT) return 'old'
  if ((byte() << 24 | byte() << 16 | byte() << 8 | byte()) >>> 0 !== VERSION) return 'old'
  const who = byte(), flags = byte(), p1 = FIGHTER_IDS[who >> 4], p2 = FIGHTER_IDS[who & 15], stage = PLACES[flags & 3]
  if (!p1 || !p2 || !stage) return null
  let day: string | null = null
  if (flags & 8) { const n = varint(); if (!(n >= 0 && n < 40000)) return null; day = new Date((n + DAY_ZERO) * 86_400_000).toISOString().slice(0, 10); if (dailyFor(day).fighters.join() !== `${p1},${p2}`) return null }
  let from: Start | null = null, skip = 0
  if (flags & 16) {
    const round = byte(), won = byte(), frame = varint(), hype: [number, number] = [varint() / HYPE_PARTS, varint() / HYPE_PARTS]
    if (!(round > 1 && round < 20 && won >> 4 < ROUNDS_TO_WIN && (won & 15) < ROUNDS_TO_WIN && frame > 0 && frame <= MAX_FRAMES && hype.every(h => h >= 0 && h <= HYPE_MAX))) return null
    from = { round, frame, hype, rounds: [won >> 4, won & 15] }
  } else { skip = varint(); if (!(skip >= 0 && skip < FIRST_SIGN)) return null }
  const runs: [Run, Run] = [[], []]
  for (const run of runs) {
    const count = varint(); if (!(count > 0 && count <= bytes.length)) return null
    for (let i = 0; i < count; i++) { const v = byte(), long = v & 128 ? 1 : varint(); if (!(long > 0 && long <= MAX_FRAMES)) return null; run.push(v & 127, long) }
    if (lengthOf(run) > MAX_FRAMES) return null
  }
  return at === bytes.length ? { fighters: [p1, p2], stage, day, easy: Boolean(flags & 4), skip, from, runs } : null
}

/** `level`: how hard the machine will be for whoever tries to beat it. */
export const replayLink = (tape: Tape, level: DareLevel = 1, origin = window.location.origin) => `${origin}/tekno?ver=${encodeTape(tape)}${level === 1 ? '' : `&nivel=${level}`}`
export const homeLink = (origin = window.location.origin) => `${origin}/tekno`
export const invitedLevel = (): DareLevel => { try { const n = Number(new URLSearchParams(window.location.search).get('nivel') ?? 1); return n === 0 || n === 2 || n === 3 ? n : 1 } catch { return 1 } }
/** The replay this page was opened with. */
export const invitedTape = () => { try { return new URLSearchParams(window.location.search).get('ver') ?? '' } catch { return '' } }
/** Once read, the address forgets it: leaving the replay, or the big screen, must not open it again. */
export function forgetTape() {
  try {
    const url = new URL(window.location.href); if (!url.searchParams.has('ver') && !url.searchParams.has('pantalla')) return
    url.searchParams.delete('ver'); url.searchParams.delete('nivel'); url.searchParams.delete('pantalla'); window.history.replaceState(window.history.state, '', url)
  } catch { /* The address stays as it was. */ }
}
