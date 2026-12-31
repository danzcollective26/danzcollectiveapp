/**
 * TEKNO K.O. — help for whoever is learning: a chain that comes out by itself on FÁCIL, one piece of
 * advice after losing, taken from what really happened, and the list of moves of each fighter.
 */
import type { ClashEvent, ClashInput, ClashState } from './engine.ts'
import { FIGHTERS, common, type FighterDef, type MoveSlot } from './fighters.ts'

/** On FÁCIL the third GOLPE in a row, if the first two landed, comes out as the heavy one. */
export function easyChain(state: ClashState, input: ClashInput): ClashInput {
  const [me, rival] = state.fighters, pressed = input.a && !me.prev.a
  // Still inside the second jab, or just out of it with the rival still shaken.
  const chaining = me.streak >= 1 && me.lastSlot === 'jab' && (me.state === 'attack' ? me.contact === 'hit' || rival.combo > 0 : me.state === 'idle' && rival.combo > 0)
  return pressed && input.x === 0 && input.y === 0 && chaining ? { ...input, x: me.facing } : input
}

/** What has gone wrong in this fight, counted from the engine events. */
export interface Tally { thrown: number; swept: number; jumped: number; shot: number; blocks: number; drops: number; own: Partial<Record<MoveSlot, number>>; full: boolean }
export const newTally = (): Tally => ({ thrown: 0, swept: 0, jumped: 0, shot: 0, blocks: 0, drops: 0, own: {}, full: false })
export function tallyUp(t: Tally, state: ClashState, events: ClashEvent[]) {
  if (state.fighters[0].hype >= 100) t.full = true
  for (const e of events) {
    if (e.type === 'super' && e.player === 0) t.drops++
    else if (e.type === 'swing' && e.player === 0 && e.slot) t.own[e.slot] = (t.own[e.slot] ?? 0) + 1
    if (e.player !== 1) continue
    if (e.type === 'block') t.blocks++
    else if (e.type === 'throw') t.thrown++
    else if (e.type === 'hit') {
      if (e.slot === 'low') t.swept++
      else if (e.slot === 'air') t.jumped++
      else if (e.slot === 'special' && e.by && FIGHTERS[e.by].moves.special.projectile) t.shot++
    }
  }
}
/** The one thing that would have helped most. */
export function tipFor(t: Tally): string {
  const own = Object.values(t.own), used = own.reduce((a, b) => a + b, 0)
  const worst = ([
    [t.thrown / 3, 'Te ha agarrado mucho. Cuando se pegue a ti, pulsa GOLPE y te sueltas.'],
    [t.swept / 4, 'Te barre los pies. Bloquea agachado: atrás y abajo a la vez.'],
    [t.jumped / 3, 'Salta mucho. Abajo + ESPECIAL lo tumba en el aire.'],
    [t.shot / 4, 'Sus disparos se saltan hacia delante o se bloquean con atrás.'],
    [used > 12 && Math.max(...own) / used > 0.6 ? 1.2 : 0, 'Repites mucho el mismo golpe y cada vez pega menos. Mézclalo con adelante y abajo.'],
    [t.full && t.drops === 0 ? 1.1 : 0, 'Tenías el DROP cargado. Úsalo justo después de acertar un golpe.'],
    [t.blocks < 3 ? 1 : 0, 'Mantén atrás para bloquear. Después de parar un golpe fuerte te toca pegar a ti.'],
  ] as [number, string][]).sort((a, b) => b[0] - a[0])[0]
  return worst[0] >= 1 ? worst[1] : 'Si aciertas GOLPE, sigue con adelante + GOLPE y luego ESPECIAL.'
}

const BUTTONS: [MoveSlot, string][] = [
  ['jab', 'GOLPE'], ['heavy', 'ADELANTE + GOLPE'], ['low', 'ABAJO + GOLPE'], ['throw', 'PEGADO: ADELANTE + GOLPE'], ['air', 'EN EL AIRE: GOLPE'],
  ['special', 'ESPECIAL'], ['special2', 'ADELANTE + ESPECIAL'], ['antiair', 'ABAJO + ESPECIAL'], ['super', 'DROP CON LA BARRA LLENA'],
]
/** Every move of a fighter: how it comes out, its name and what it is for. */
export function moveList(id: FighterDef['id']) {
  return BUTTONS.map(([slot, how]) => {
    const m = FIGHTERS[id].moves[slot]
    const what = m.level === 'throw' ? 'No se puede bloquear.' : m.projectile ? 'Llega de lejos.' : m.armor ? 'Aguanta un golpe sin pararse.'
      : slot === 'antiair' ? 'Tumba a quien salta.' : m.level === 'low' ? 'Hay que bloquearlo agachado.' : m.level === 'high' ? 'Hay que bloquearlo de pie.' : m.launch ? 'Levanta al rival.' : m.push < 0 ? 'Tira de él hacia ti.' : m.hits ? `Da ${m.hits} golpes seguidos.` : m.knockdown ? 'Tira al suelo.' : slot === 'heavy' ? 'El fuerte: después entra ESPECIAL.' : slot === 'jab' ? 'Rápido: para empezar un combo.' : m.hitstun > 30 ? 'Le deja aturdido más tiempo.' : m.box[0] + m.box[2] >= 200 ? 'Llega desde lejos.' : ''
    // One of the four moves everybody shares is their own.
    const own = slot in common && m.name !== common[slot as keyof typeof common].name
    return { slot, how, name: m.name, what: [own ? 'Solo suyo.' : '', what].filter(Boolean).join(' ') }
  })
}
