import { asFriendly, cardLabel, cardOf, colorName, createMatch, legalPlays, seatName, symbolName, withRules, type SeisState } from './engine.ts'

/**
 * SE-LECCION: the guided first game. A short, prepared deal teaches one idea per turn, in this order:
 * same colour, same number, special card. Shouting SEIS comes on its own with the last card.
 */
const YOU = [27, 14, 87, 19, 47] // rosa 7, lima 4, doble jack, lima 9, agua 7
const RIVAL = [24, 12, 8, 39, 41] // rosa 4, lima 2, negro 8, violeta 9, agua 1
const TOP = 23 // rosa 3
export const LESSON_HAND = YOU.length
export function createLesson(seed: number): SeisState {
  const state = asFriendly(withRules(createMatch(seed, 1, 'facil'), { basic: true }))
  const used = new Set([...YOU, ...RIVAL, TOP])
  const rest = [...state.deck, ...state.discard, ...state.players.flatMap(seat => seat.hand)].filter(id => !used.has(id))
  state.players[0].hand = [...YOU]
  state.players[1].hand = [...RIVAL]
  state.discard = [TOP]
  state.color = 'rosa'
  // Plain cards come out first: nothing new to read while the basics settle. Draws take from the end.
  state.deck = [...rest.filter(id => cardOf(id).special), ...rest.filter(id => !cardOf(id).special)]
  return state
}

export type LessonStep = 'color' | 'number' | 'special'
export type Lesson = { step: LessonStep; card: number; text: string }
/** What a legal card teaches on this table. */
export function stepOf(state: SeisState, id: number): LessonStep {
  const card = cardOf(id)
  return card.special ? 'special' : card.color === state.color ? 'color' : 'number'
}
/** The next idea to teach and the one card that shows it, or null when nothing in the hand does. */
export function nextLesson(state: SeisState, taught: ReadonlySet<string>): Lesson | null {
  if (state.current !== 0 || state.phase !== 'play') return null
  const legal = legalPlays(state)
  for (const step of ['color', 'number', 'special'] as const) {
    if (taught.has(step)) continue
    const card = legal.find(id => stepOf(state, id) === step)
    if (card === undefined) continue
    const name = cardLabel(card), top = cardOf(state.discard[0])
    const text = step === 'color' ? `Tu meta: quedarte sin cartas. En la mesa manda el ${colorName(state.color)}, así que vale cualquier ${colorName(state.color)}. Toca tu ${name}.`
      : step === 'number' ? `En la mesa hay un ${top.symbol && top.symbol > '9' ? symbolName(top.symbol) : top.symbol}. Si repites número, vale aunque sea de otro color. Toca tu ${name}.`
      : 'Las cartas de borde multicolor son especiales: valen con casi cualquier color y hacen algo. Toca la que brilla y lee su truco.'
    return { step, card, text }
  }
  return null
}

/** One line that says exactly what can be played now. */
export function whatFits(state: SeisState): string {
  if (state.lock) return `esta vez solo vale ${symbolName(state.lock)}`
  const symbol = cardOf(state.discard[0]).symbol
  const same = symbol === null ? '' : symbol >= '0' && symbol <= '9' ? `, otro ${symbol}` : `, símbolo ${symbolName(symbol)}`
  return `color ${colorName(state.color)}${same} o una especial`
}
/** The race at a glance: who is closer to an empty hand. */
export function raceLine(state: SeisState): string {
  const cards = (n: number) => `${n} ${n === 1 ? 'carta' : 'cartas'}`
  return `Tú, ${cards(state.players[0].hand.length)}. ${seatName(1)}, ${cards(state.players[1].hand.length)}. Gana quien se quede antes a cero.`
}
/** Why a plain card can be played now, in the words of the table. */
export function whyFits(state: SeisState, id: number): string {
  const { color, symbol } = cardOf(id)
  if (!state.lock && color === state.color) return `Vale porque es ${colorName(state.color)}, el color que manda en la mesa.`
  if (symbol === null) return 'Vale con cualquier color.'
  return `Vale porque en la mesa ${state.lock ? 'piden' : 'también hay'} ${symbol >= '0' && symbol <= '9' ? `un ${symbol}` : `el símbolo ${symbolName(symbol)}`}, aunque cambie el color.`
}
