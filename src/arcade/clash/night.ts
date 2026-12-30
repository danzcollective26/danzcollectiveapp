/**
 * TEKNO K.O. — a night at the club: one big screen, two pads and a queue. Whoever wins stays; if nobody plays,
 * the machine fights itself and invites people in. This is only the order of things, frame by frame.
 */
import { FPS, type ClashInput, type PlayerId } from './engine.ts'
import { FIGHTER_IDS, type FighterDef } from './fighters.ts'
import type { ClashStageName } from './scenery.ts'

type FighterId = FighterDef['id']
export interface Seat { taken: boolean; /** Place in the roster. */ at: number; ready: boolean }
export interface Night {
  phase: 'show' | 'pick' | 'fight' | 'result'
  /** Frames left of picking or of the result. */
  clock: number
  seats: [Seat, Seat]
  /** Who stays from the last fight, and how many they have won in a row. */
  champ: PlayerId | null; streak: number
  best: { id: FighterId; streak: number } | null
  /** Side played by the machine. */
  cpu: PlayerId | null
  winner: PlayerId | 'draw' | null
  /** Goes up with every fight on screen, shows included. */
  fight: number
  held: [ClashInput | null, ClashInput | null]
}
/** Short rounds keep the queue moving. */
export const NIGHT_ROUND = 45 * FPS, PICK = 20 * FPS, RESULT = 5 * FPS, ROW = 6
const PLACES: ClashStageName[] = ['pista', 'puerta', 'estudio']
export const placeOf = (n: Night) => PLACES[n.fight % PLACES.length]

export const newNight = (): Night => ({ phase: 'show', clock: 0, seats: [{ taken: false, at: 0, ready: false }, { taken: false, at: 6, ready: false }], champ: null, streak: 0, best: null, cpu: null, winner: null, fight: 0, held: [null, null] })
export const fightersOf = (n: Night): [FighterId, FighterId] => [FIGHTER_IDS[n.seats[0].at], FIGHTER_IDS[n.seats[1].at]]

const toPick = (n: Night) => { n.phase = 'pick'; n.clock = PICK }
function toFight(n: Night, cpu: PlayerId | null) {
  n.seats.forEach(s => { s.taken = s.ready = true }); n.phase = 'fight'; n.cpu = cpu; n.winner = null; n.fight++
}
/** Another pair for the show; `dice` gives a number from 0 to 1. */
export function toShow(n: Night, dice: () => number) {
  const total = FIGHTER_IDS.length, a = Math.floor(dice() * total), b = (a + 1 + Math.floor(dice() * (total - 1))) % total
  n.phase = 'show'; n.champ = null; n.streak = 0; n.cpu = null; n.winner = null; n.fight++
  n.seats = [{ taken: false, at: a, ready: false }, { taken: false, at: b, ready: false }]
}
/** The fight has ended. */
export function settle(n: Night, winner: PlayerId | 'draw') {
  n.phase = 'result'; n.clock = RESULT; n.winner = winner
  if (winner === 'draw' || winner === n.cpu) { n.champ = null; n.streak = 0; return }
  n.streak = n.champ === winner ? n.streak + 1 : 1; n.champ = winner
  if (n.streak > (n.best?.streak ?? 0)) n.best = { id: fightersOf(n)[winner], streak: n.streak }
}

/** One frame outside the fight. True when what is on screen has to change. */
export function stepNight(n: Night, inputs: [ClashInput, ClashInput], dice: () => number): boolean {
  const before = n.held, pressed = inputs.map((v, i) => { const p = before[i]; return p ? { x: v.x !== p.x ? v.x : 0, y: v.y !== p.y ? v.y : 0, a: v.a && !p.a, b: v.b && !p.b, c: v.c && !p.c } : null })
  n.held = [{ ...inputs[0] }, { ...inputs[1] }]
  let changed = false
  if (n.phase === 'show') {
    pressed.forEach((p, i) => { if (p && (p.a || p.b || p.c)) { if (n.phase === 'show') toPick(n); n.seats[i].taken = true; changed = true } })
    return changed
  }
  if (n.phase === 'result') {
    if (--n.clock > 0) return false
    n.seats.forEach((s, i) => { s.ready = false; s.taken = i === n.champ }); toPick(n); return true
  }
  if (n.phase !== 'pick') return false
  pressed.forEach((p, i) => {
    const seat = n.seats[i]; if (!p) return
    if (!seat.taken) { if (p.a || p.b || p.c) { seat.taken = changed = true; n.clock = Math.max(n.clock, PICK / 2) } return }
    if (p.a || p.c) { if (!seat.ready) seat.ready = changed = true; return }
    if (p.b && seat.ready) { seat.ready = false; changed = true }
    // The champion keeps the fighter that won.
    if (seat.ready || n.champ === i) return
    if (p.x) { seat.at = Math.floor(seat.at / ROW) * ROW + (seat.at % ROW + p.x + ROW) % ROW; changed = true }
    if (p.y) { seat.at = (seat.at + ROW) % FIGHTER_IDS.length; changed = true }
  })
  const [a, b] = n.seats, left = n.clock--
  if (a.ready && b.ready) { toFight(n, null); return true }
  if (n.clock <= 0) {
    if (a.taken && b.taken) toFight(n, null)
    else if (!a.taken && !b.taken) toShow(n, dice)
    else {
      const alone: PlayerId = a.taken ? 0 : 1, other = n.seats[alone ? 0 : 1]
      // A champion who has gone home does not hold the screen.
      if (n.champ === alone && !n.seats[alone].ready) toShow(n, dice)
      else { other.at = (n.seats[alone].at + 1 + Math.floor(dice() * (FIGHTER_IDS.length - 1))) % FIGHTER_IDS.length; toFight(n, alone ? 0 : 1) }
    }
    return true
  }
  return changed || Math.ceil(left / FPS) !== Math.ceil(n.clock / FPS)
}
