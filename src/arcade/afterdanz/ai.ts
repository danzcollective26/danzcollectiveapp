// Rival automático: elige la mejor acción de una en una con una evaluación
// del tablero. No hace trampas: solo mira su mano y lo que está a la vista.
import { cardOf } from './engine.ts'
import { apply, legalActions, life, power, type Action, type Side, type State } from './engine.ts'

export type Level = 'normal' | 'dificil'

function unitValue(s: State, side: Side) {
  let v = 0
  for (const u of s.players[side].board) if (u) {
    const k = cardOf(u.card).keywords ?? []
    v += power(u) * 1.6 + life(u) * 1.1 + (k.includes('guardia') ? 1.5 : 0) + (k.includes('regenera') ? 1 : 0) + 1.5
  }
  return v
}

/** Valor del estado desde el punto de vista de `me`. */
export function evaluate(s: State, me: Side) {
  if (s.winner !== null) return s.winner === me ? 10000 : -10000
  const foe: Side = me === 0 ? 1 : 0
  const a = s.players[me], b = s.players[foe]
  let v = 0
  v += (a.refuge - b.refuge) * 2.2
  v += unitValue(s, me) - unitValue(s, foe)
  v += (a.hand.length - b.hand.length) * 1.2
  v += (a.vinyls - b.vinyls) * 1.4
  v += (a.ritmo - b.ritmo) * 0.5 + (a.dropUsed ? 0 : 0) - (b.dropUsed ? 0 : 0)
  // Presión: el rival cerca de morir vale más.
  if (b.refuge <= 6) v += (7 - b.refuge) * 2
  if (a.refuge <= 6) v -= (7 - a.refuge) * 2
  return v
}

export function chooseAction(s: State, level: Level = 'normal'): Action {
  const me = s.turn
  const actions = legalActions(s)
  let best: Action = { type: 'end' }, bestScore = evaluate(s, me)
  for (const action of actions) {
    if (action.type === 'end') continue
    // Pinchar solo si quedan cartas o el Eco aún es bajo.
    if (action.type === 'pinchar') {
      const p = s.players[me]
      if (p.ecoBase + p.vinyls >= 7 || p.hand.length < 3) continue
    }
    const next = apply(s, action)
    if (next === s) continue
    let score = evaluate(next, me)
    if (action.type === 'pinchar') {
      // Pincha la carta menos útil: la más barata que no sea héroe.
      const c = cardOf(s.players[me].hand[action.hand])
      score += 1.2 - c.cost * 0.35 - (c.hero ? 3 : 0)
    }
    if (level === 'normal') score += (((s.seed + action.type.length * 7) % 10) - 5) * 0.04
    if (score > bestScore + 0.01) { best = action; bestScore = score }
  }
  return best
}

/** Juega el turno entero de la IA. Devuelve los pasos para animarlos. */
export function aiTurn(s: State, level: Level = 'normal', limit = 40): State[] {
  const steps: State[] = []
  let cur = s
  const me = s.turn
  for (let i = 0; i < limit && cur.turn === me && cur.winner === null; i++) {
    const a = chooseAction(cur, level)
    const next = apply(cur, a)
    steps.push(next)
    if (a.type === 'end' || next === cur) { if (next === cur) steps.push(apply(cur, { type: 'end' })); break }
    cur = next
  }
  const last = steps[steps.length - 1]
  if (!last || (last.turn === me && last.winner === null)) steps.push(apply(last ?? s, { type: 'end' }))
  return steps
}
