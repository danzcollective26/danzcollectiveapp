import { AI_NAMES, cardLabel, COLORS, colorName, symbolName, type Phase, type SeisState, type Shown } from './engine.ts'

// Salas online: lo que el servidor manda a cada móvil y cómo se pinta con la mesa de siempre.
export type RoomSeat = { seat: number; bot: boolean; cards: number; shield: boolean; skip: boolean; blind: boolean; said: boolean }
export type RoomGame = {
  phase: Phase; current: number; actor: number | null; direction: 1 | -1; color: number; lock: string | null
  discard: number[]; deck: number; step: number; winner: number | null; capped: boolean
  seats: RoomSeat[]; hand: number[]; legal: number[]; wish: number[]; strobe: Shown[]; give: number | null
  log: RoomEntry[]
}
/** Una jugada del registro, con la foto pública de la mesa justo después. */
export type RoomEntry = { n: number; seat: number; a: string; top: number; color: number; cards: number[] }
export type RoomPlayer = { alias: string; seat: number | null; me: boolean; host: boolean; wins: number; left: boolean; react?: string | null; react_n?: number }
/** Seis reacciones fijas, sin texto libre. */
export const REACTIONS = ['👏', '😂', '😱', '🔥', '😴', '🌸'] as const
export type RoomView = {
  id: string; code: string; game: 'seis'; status: 'lobby' | 'playing' | 'over' | 'closed'; seats: number; bots: boolean
  version: number; round: number; deadline: string | null; now: string; host: boolean; me: number | null
  players: RoomPlayer[]; game_state: RoomGame | null
  /** Mesa con premio contra la casa, y su resultado cuando acaba. */
  prize?: boolean; award?: { won: boolean; points: number; reason: string } | null
}

const CODE = /^[A-HJ-NP-Z2-9]{5}$/
export const cleanCode = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5)
export const validCode = (value: string) => CODE.test(value)
export const cleanAlias = (value: string) => value.replace(/[@<>\p{Cc}]/gu, '').trim().toUpperCase().slice(0, 14)

/** Nombres por asiento: alias de quien se sienta ahí; si se fue, «ALIAS (YEPPO)»; los bots de relleno, por asiento. */
export function seatNames(view: RoomView) {
  const game = view.game_state
  if (!game) return []
  return game.seats.map(seat => {
    const person = view.players.find(player => player.seat === seat.seat)
    if (person && !seat.bot && !person.left) return person.alias
    if (person) return `${person.alias} (YEPPO)`
    return AI_NAMES[seat.seat % AI_NAMES.length]
  })
}
/** Personas que siguen en la sala (las que se fueron solo dan nombre a su asiento). */
export const present = (view: RoomView) => view.players.filter(player => !player.left)
/** Jugadas nuevas desde la última que se vio, sin contar las propias (esas ya se vieron al tocar). */
export function freshEntries(log: RoomEntry[], seen: number, me: number | null) {
  return log.filter(entry => entry.n > seen && entry.seat !== me)
}
/** Sonido de cada jugada reproducida. */
export function entryCue(entry: RoomEntry): 'card' | 'special' | 'draw' | 'color' | 'seis' | 'rooster' {
  const kind = entry.a[0]
  if (kind === 'p') return Number(entry.a.slice(1)) >= 70 ? 'special' : 'card'
  if (kind === 'd' || kind === 'r') return 'draw'
  if (kind === 'c') return 'color'
  if (kind === 's') return 'seis'
  if (kind === 'n') return 'rooster'
  return 'card'
}

/** La vista del servidor como una mesa del motor: las manos ajenas son solo dorsos (-1). */
export function toState(view: RoomView): SeisState | null {
  const game = view.game_state
  if (!game) return null
  return {
    level: 'normal', rng: 1, deck: Array.from({ length: game.deck }, () => -1), discard: game.discard,
    players: game.seats.map(seat => ({
      hand: seat.seat === view.me ? [...game.hand] : Array.from({ length: seat.cards }, () => -1),
      ai: seat.bot, shield: seat.shield, skip: seat.skip, pendingDraw: 0, resaca: false, blind: seat.blind, saidSeis: seat.said, missed: 0,
    })),
    current: game.current, direction: game.direction, color: COLORS[game.color] ?? 'lima', lock: game.lock, covers: [],
    wish: game.wish, strobe: game.strobe, give: game.give, phase: game.phase, step: game.step, winner: game.winner,
    perfect: false, capped: game.capped, log: [], names: seatNames(view), caller: game.phase === 'seis' ? game.actor ?? 0 : undefined,
  }
}

const SYMBOL_CODE: Record<string, string> = { f: 'flor', v: 'vinilo', j: 'jack', l: 'luz' }
/** Una línea legible por cada jugada del registro. */
export function logLine(names: string[], entry: { seat: number; a: string }) {
  const who = names[entry.seat] ?? `J${entry.seat + 1}`
  const [kind, rest] = [entry.a[0], entry.a.slice(1)]
  const n = Number(rest)
  switch (kind) {
    case 'p': return `${who} juega ${cardLabel(n)}.`
    case 'd': return `${who} roba.`
    case 'c': return `${who} pide color ${colorName(COLORS[n] ?? 'lima')}.`
    case 'y': return rest === '-' ? `${who} no exige nada.` : `${who} exige ${/^[0-9]$/.test(rest) ? `un ${rest}` : symbolName(SYMBOL_CODE[rest] ?? rest)}.`
    case 'a': return `${who} hace panas con ${names[n] ?? 'alguien'}.`
    case 'm': return n === 0 ? `${who} elige protección mutua.` : `${who} intercambia una carta.`
    case 'w': return `${who} se queda una de la wishlist.`
    case 'o': return `${who} ordena el mazo.`
    case 'r': return n === 0 ? `${who} pasa la resaca descartando una.` : `${who} roba dos por la resaca.`
    case 'q': return `${who} descarta ${cardLabel(n)}.`
    case 'l': return `${who} elige una carta del estrobo.`
    case 'g': return rest === '-' ? `${who} se queda la carta.` : `${who} le da la carta a ${names[n] ?? 'alguien'}.`
    case 'e': case 'b': return n === 0 ? `${who} se pone escudo.` : kind === 'e' ? `${who} roba y juega con Yeppo.` : `${who} pide consejo.`
    case 's': return `¡${who} canta SEIS!`
    case 'n': return `${who} se calla el SEIS y roba dos.`
    default: return `${who} mueve.`
  }
}

/** Segundos que le quedan a quien tiene el turno, corrigiendo la hora del móvil con la del servidor. */
export function secondsLeft(view: RoomView, clientNow: number, fetchedAt: number) {
  if (!view.deadline) return null
  const skew = Date.parse(view.now) - fetchedAt
  return Math.max(0, Math.ceil((Date.parse(view.deadline) - (clientNow + skew)) / 1000))
}

export function roomError(code: string | undefined, message = '') {
  if (code === 'P0002') return 'No hay ninguna mesa con ese código.'
  if (code === '53400') return 'Esa mesa ya está llena.'
  if (code === '55000') return /not playing/i.test(message) ? 'La partida ya ha terminado.' : /playing/i.test(message) ? 'Esa mesa ya ha empezado.' : 'La mesa está ocupada; prueba en un momento.'
  if (code === '40001') return 'La mesa ha cambiado mientras jugabas. Mírala y vuelve a tocar.'
  if (code === '54000') return 'Demasiadas mesas en una hora. Prueba en un rato.'
  if (code === '42501') return 'Inicia sesión para jugar online.'
  if (code === '22023') return /alias/i.test(message) ? 'Ese nombre no vale en la mesa: usa de 2 a 14 letras y nada feo.' : /two/i.test(message) ? 'Hacen falta al menos dos personas.' : 'Esa jugada no vale ahora.'
  return 'No se ha podido conectar con la mesa.'
}
