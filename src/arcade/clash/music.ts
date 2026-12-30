/**
 * TEKNO K.O. — the score. Pure: given a beat and how the fight is going it says which notes sound, and
 * audio.ts plays them. Everything is original and at the 120 BPM of the engine. There is always a drum on the
 * beat, also in the breaks, because hitting AL BEAT depends on hearing it.
 */
import { HYPE_MAX, ROUNDS_TO_WIN, type ClashState } from './engine.ts'
import { FIGHTERS } from './fighters.ts'
import type { ClashStageName } from './scenery'

/** From the empty floor to the peak, and what a DROP that lands sets off. */
export type Section = 0 | 1 | 2 | 3 | 'drop'
export interface Fight { /** Life left of whoever has less, 0 to 1. */ life: number; /** The fullest HYPE bar, 0 to 1. */ hype: number; /** Whoever wins this round wins the fight. */ decider: boolean }
export const CALM: Fight = { life: 1, hype: 0, decider: false }
/** Training refills the bars all the time: there the music stays calm. */
export const fightOf = (s: ClashState): Fight => s.training ? CALM : {
  life: Math.min(...s.fighters.map(f => f.hp / FIGHTERS[f.def].health)), hype: Math.max(...s.fighters.map(f => f.hype / HYPE_MAX)),
  decider: s.fighters.every(f => f.rounds === ROUNDS_TO_WIN - 1),
}
export type Part = 'kick' | 'hat' | 'open' | 'clap' | 'snare' | 'bass' | 'stab' | 'lead' | 'crash'
export interface Note { part: Part; /** Sixteenths after the beat, 0 to 3. */ at: number; vol: number; freq?: number }

export const DROP_BEATS = 16
/** Beats of the way in at the start of each round. */
const WAY_IN = 4

interface Venue { /** Bass note, in hertz. */ root: number; /** Semitones of the root, two bars each. */ moves: number[]; chord: number[]; scale: number[]; /** Sixteenths where the bass sounds. */ bass: number[][] }
export const VENUES: Record<ClashStageName, Venue> = {
  // LA NOCHE: driving techno in A minor.
  pista: { root: 55, moves: [0, 0, 3, -2], chord: [0, 3, 7], scale: [0, 3, 5, 7, 10], bass: [[1, 2, 3], [2, 3], [1, 2, 3], [1, 3]] },
  // EL ESTUDIO: warm house, seventh chords off the beat.
  estudio: { root: 49, moves: [0, 5, 3, 7], chord: [0, 3, 7, 10], scale: [0, 2, 3, 7, 10], bass: [[2], [1, 2], [2], [2, 3]] },
  // LA PUERTA: dark and industrial; the half tone is the rain and the bouncer.
  puerta: { root: 41.2, moves: [0, 0, 1, 0], chord: [0, 1, 7], scale: [0, 1, 5, 7, 8], bass: [[1, 2, 3], [1, 2, 3], [1, 2, 3], [0, 2, 3]] },
}
export const up = (hertz: number, semitones: number) => hertz * 2 ** (semitones / 12)

export function sectionOf({ life, hype, decider }: Fight, since: number): Section {
  const level = life < 0.25 || hype >= 1 ? 3 : life < 0.55 || hype >= 0.6 || decider ? 2 : 1
  return since < WAY_IN ? Math.min(1, level - 1) as Section : level
}

/** The kick stays put and everything else comes up around it. */
const LOUD = [0.7, 0.8, 1.2, 1.4, 1.6]

/** Notes of one beat. `beat` counts from the start of the round. */
export function score(place: ClashStageName, section: Section, beat: number): Note[] {
  const v = VENUES[place], bar = Math.floor(beat / 4), step = beat % 4, root = up(v.root, v.moves[Math.floor(bar / 2) % v.moves.length])
  const drop = section === 'drop', level = drop ? 4 : section, notes: Note[] = [], put = (part: Part, at: number, vol: number, freq?: number) => { notes.push({ part, at, vol: part === 'kick' ? vol : vol * LOUD[level], freq }) }
  // Every eight bars the floor holds its breath for one bar: the roll climbs and the kick comes back.
  const held = !drop && level >= 2 && bar % 8 === 7
  if (drop && beat === 0 || !drop && level >= 2 && beat && beat % 32 === 0) put('crash', 0, drop ? 0.5 : 0.3)
  if (held) {
    put('clap', 0, 0.42)
    for (let at = 0; at < 4; at += step < 2 ? 2 : 1) put('snare', at, 0.12 + (step * 4 + at) * 0.016)
    put('lead', 2, 0.07, up(root * 8, v.scale[step]))
    return notes
  }
  put('kick', 0, 0.4)
  put(place === 'estudio' || drop ? 'open' : 'hat', 2, 0.3)
  if (!level) return notes
  if (step % 2) put('clap', 0, 0.42)
  for (const at of v.bass[step]) put('bass', at, 0.17, root * (at === 3 && bar % 2 ? 4 : 2))
  if (level >= 2 || place === 'estudio' || bar % 4 > 1) {
    const hits = place === 'estudio' ? step % 2 ? [2] : [] : place === 'puerta' ? step === 3 ? [2] : [] : step === 1 ? [2] : step === 2 ? [1] : []
    for (const at of drop ? [0, 3] : hits) for (const n of v.chord) put('stab', at, drop ? 0.075 : 0.05, up(root * 4, n))
  }
  // The tune: eight bars, the same every time, so it can be recognised.
  if (level >= 2) for (const at of drop ? [1, 2] : [(step * 3 + bar) % 3 + 1]) put('lead', at, drop ? 0.09 : 0.065, up(root * 8, v.scale[(beat * 2 + at + bar) % v.scale.length]))
  if (level >= 3) { for (const at of [1, 3]) put('hat', at, 0.18); if (!drop) put('lead', 0, 0.05, up(root * 8, v.scale[step] + 12)) }
  return notes
}

/** What plays outside the fight: the menu, and how it ended. */
export type Scene = 'menu' | 'win' | 'lose'
export function loop(scene: Scene, place: ClashStageName, beat: number): Note[] {
  const v = VENUES[place], bar = Math.floor(beat / 4), step = beat % 4, notes: Note[] = [], put = (part: Part, at: number, vol: number, freq?: number) => { notes.push({ part, at, vol, freq }) }
  if (scene === 'win') {
    // Out of the minor: four bright chords.
    const root = up(v.root, [0, 5, 7, 5][bar % 4])
    put('kick', 0, 0.42); put('open', 2, 0.25); if (step % 2) put('clap', 0, 0.36)
    put('bass', 2, 0.15, root * 2)
    if (step !== 1) for (const n of [0, 4, 7]) put('stab', step === 2 ? 2 : 0, 0.06, up(root * 4, n))
    put('lead', 2, 0.06, up(root * 8, [0, 4, 7, 12][step]))
    return notes
  }
  const root = up(v.root, v.moves[Math.floor(bar / 2) % v.moves.length])
  if (scene === 'lose') {
    if (!step) for (const n of v.chord) put('stab', 0, 0.055, up(root * 4, n))
    if (step === 2) put('bass', 0, 0.12, root * 2)
    if (step % 2) put('hat', 0, 0.12)
    return notes
  }
  put('kick', 0, 0.36); put('hat', 2, 0.2)
  if (bar % 8 > 1) { for (const at of v.bass[step]) put('bass', at, 0.11, root * 2); if (step % 2) put('clap', 0, 0.22) }
  if (bar % 8 > 3 && step === 1) for (const n of v.chord) put('stab', 2, 0.045, up(root * 4, n))
  return notes
}
