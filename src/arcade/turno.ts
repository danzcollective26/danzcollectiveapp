import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * A live match only starts when there is room for it: the free Supabase plan shares 100 messages per second among
 * the whole app and cuts connections past that. The server (migration danz_live_turns) keeps the queue; whoever
 * leads the room asks here, waits in order and gives the place back at the end.
 */
export type TurnGame = 'tekno-ko' | 'merendola' | 'letra-pequena' | 'rey-del-cano'
/** in: play. wait: place in the queue. full: the queue itself is full. off: the server does not answer. */
export type Turn = { state: 'in' } | { state: 'wait'; place: number } | { state: 'full' } | { state: 'off' }
export type AskTurn = (game: TurnGame, size: number, on: (turn: Turn) => void) => () => void
export const WAIT_MS = 4000, PLAY_MS = 15000

export function parseTurn(v: unknown): Turn {
  const t = (typeof v === 'object' && v !== null ? v : {}) as { state?: unknown; place?: unknown }
  if (t.state === 'in' || t.state === 'full') return { state: t.state }
  if (t.state === 'wait' && Number.isInteger(t.place) && (t.place as number) > 0) return { state: 'wait', place: t.place as number }
  return { state: 'off' }
}

/** One number for the other phones of the room: 0 no wait, 1… place in the queue, -1 queue full, -2 no answer. */
export const turnCode = (t: Turn) => t.state === 'in' ? 0 : t.state === 'wait' ? t.place : t.state === 'full' ? -1 : -2
/** What everybody in the room reads while they wait. */
export const turnText = (code: number) => code === 0 ? ''
  : code === -1 ? 'El online está lleno y hay mucha cola. Seguimos probando: no cierres esta pantalla.'
  : code === -2 ? 'No podemos comprobar si hay sitio. Seguimos probando.'
  : `El online está lleno. ${code === 1 ? 'Sois los siguientes' : `Tenéis ${code - 1} ${code === 2 ? 'partida' : 'partidas'} delante`}: en cuanto acabe otra partida, empezáis.`

export function liveTurns(client: Pick<SupabaseClient, 'rpc'>): AskTurn {
  return (game, size, on) => {
    const key = crypto.randomUUID()
    let closed = false, playing = false, timer: ReturnType<typeof setTimeout> | undefined, asking: Promise<unknown> = Promise.resolve()
    const ask = async () => {
      let turn: Turn = { state: 'off' }
      try { const { data, error } = await client.rpc('danz_live_turn', { p_key: key, p_game: game, p_size: size }).abortSignal(AbortSignal.timeout(8000)); if (!error) turn = parseTurn(data) } catch { /* no network: asks again in a moment */ }
      if (closed) return
      timer = setTimeout(next, playing || turn.state === 'in' ? PLAY_MS : WAIT_MS)
      // Once playing nobody is thrown out, whatever a late answer says.
      if (!playing) { playing = turn.state === 'in'; on(turn) }
    }
    const next = () => { asking = ask() }
    next()
    return () => {
      if (closed) return
      closed = true; clearTimeout(timer)
      // After the last question, so that a late one does not take the place again.
      void asking.then(() => client.rpc('danz_live_leave', { p_key: key })).then(() => undefined, () => undefined)
    }
  }
}
