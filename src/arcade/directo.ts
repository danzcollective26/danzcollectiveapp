import type { SupabaseClient } from '@supabase/supabase-js'
import { liveRooms, type LiveRoom, type OpenLiveRoom } from './letra/liveRoom.ts'
import { liveTurns, type AskTurn } from './turno.ts'

/**
 * The live rooms of the fast games. They go through Cloudflare (cloudflare/salas), whose free plan has no limit per
 * second. If it is full for today or cannot be reached (some Spanish networks block it at times), the room goes
 * through Supabase as before, and there the match waits in the queue.
 *
 * Everybody in a room must be on the same side. So whoever is on Cloudflare also listens to the Supabase channel: a
 * message there means that somebody could not get in, and then the whole room moves.
 */
export const SERVER: string = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_DIRECTO_URL ?? 'wss://danz-salas.danzcollective.workers.dev'
const FULL = 4001, TRY_MS = 3000, TRIES = 2, CUTS = 3, PING_MS = 1500, DEAD_MS = 2500, MOVE = 'pasa'
type Side = 'cloudflare' | 'supabase'
type Client = Pick<SupabaseClient, 'channel' | 'removeChannel' | 'rpc'>
type Socket = Pick<WebSocket, 'send' | 'close' | 'readyState' | 'onopen' | 'onmessage' | 'onclose'>

/** Is this phone online at all? It asks our own website, past any cache. */
const online = (): Promise<boolean> => typeof location === 'undefined' ? Promise.resolve(true)
  : fetch(`${location.origin}/robots.txt?${Date.now()}`, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(2500) }).then(() => true, () => false)

export function directo(client: Client, server = SERVER, socket: (url: string) => Socket = url => new WebSocket(url), alive = online): { open: OpenLiveRoom; ask: AskTurn } {
  const supabase = liveRooms(client), turns = liveTurns(client)
  if (!server) return { open: supabase, ask: turns }
  /** Where each room ended up. The match of a room (merendola-ABCDE-1-0) goes where its room is. */
  const sides = new Map<string, Side>()
  /** The matches of each room, to move them along with it. */
  const matches = new Map<string, Set<() => void>>()
  let last: Side = 'cloudflare'

  const open: OpenLiveRoom = (name, onMessage, onReady) => {
    const parent = [...sides.keys()].find(k => name.startsWith(`${k}-`)), given = parent && sides.get(parent)
    if (given === 'supabase') return supabase(name, onMessage, onReady)
    let side: Side = 'cloudflare', closed = false, ws: Socket | null = null, ever = false, fails = 0, asked = 0, answered = true
    let retry: ReturnType<typeof setTimeout> | undefined, limit: ReturnType<typeof setTimeout> | undefined, spare: LiveRoom | null = null, spareReady = false
    const settle = (s: Side) => { side = last = s; if (parent) return; sides.set(name, s); if (s === 'supabase') for (const m of [...(matches.get(name) ?? [])]) m() }
    const drop = () => { const w = ws; ws = null; clearTimeout(limit); if (w) { w.onopen = w.onmessage = w.onclose = null; try { w.close() } catch { /* already closed */ } } }
    const move = () => {
      if (closed || side === 'supabase') return
      if (ws?.readyState === 1) ws.send(MOVE)
      const was = ws?.readyState === 1; settle('supabase'); clearTimeout(retry); clearInterval(ping); drop()
      if (was) onReady(false)
      spare ??= listen()
      if (spareReady) onReady(true)
    }
    const listen = () => supabase(name, m => { if (closed) return; if (side === 'cloudflare') move(); onMessage(m) }, ok => { spareReady = ok; if (!closed && side === 'supabase') onReady(ok) })
    const again = () => {
      if (closed || side === 'supabase') return
      if (!ever && ++fails >= TRIES) { move(); return }
      const later = () => { retry = setTimeout(connect, ever ? Math.min(5000, 500 * 2 ** fails++) : 300) }
      // It was working and it no longer answers. If the rest of the internet does, the room goes on through the spare.
      // A match never moves alone: it follows its room, which is where the others are listening.
      if (!ever || fails < CUTS || parent) { later(); return }
      void alive().then(ok => { if (closed || side === 'supabase' || ws) return; if (ok) move(); else later() })
    }
    const connect = () => {
      let w: Socket
      try { w = socket(`${server}/sala/${name}`) } catch { again(); return }
      ws = w; limit = setTimeout(() => { drop(); again() }, TRY_MS)
      w.onmessage = ({ data }: MessageEvent) => {
        if (closed || ws !== w) return
        answered = true
        // The first beat back means that the room let us in: a refusal also opens the socket for a moment.
        if (data === 'p') { if (limit !== undefined) { clearTimeout(limit); limit = undefined; ever = true; fails = 0; settle('cloudflare'); onReady(true) } return }
        if (data === MOVE) { move(); return }
        let m: unknown; try { m = JSON.parse(data as string) } catch { return }
        onMessage(m)
      }
      w.onclose = e => { if (ws !== w) return; const was = limit === undefined; drop(); if (was) onReady(false); if (e.code === FULL) move(); else again() }
      w.onopen = () => { w.send('p') }
    }
    const ping = setInterval(() => {
      if (ws?.readyState !== 1 || limit !== undefined) return
      // A connection can die without a word: a beat with no answer means that it is gone.
      if (answered) { answered = false; asked = Date.now(); ws.send('p') } else if (Date.now() - asked > DEAD_MS) { answered = true; drop(); onReady(false); again() }
    }, PING_MS)
    // The phone is back online: do not wait for the next try.
    const back = () => { if (closed || side === 'supabase' || ws) return; clearTimeout(retry); fails = 0; drop(); connect() }
    globalThis.addEventListener?.('online', back)
    if (parent) { if (!matches.has(parent)) matches.set(parent, new Set()); matches.get(parent)!.add(move) }
    connect(); if (!parent) spare = listen()
    return {
      manda: m => { if (closed) return; if (side === 'supabase') spare?.manda(m); else if (ws?.readyState === 1 && limit === undefined) ws.send(JSON.stringify(m)) },
      cierra: () => { if (closed) return; closed = true; globalThis.removeEventListener?.('online', back); if (parent) matches.get(parent)?.delete(move); else matches.delete(name); clearTimeout(retry); clearInterval(ping); drop(); spare?.cierra(); if (!parent) sides.delete(name) },
    }
  }
  /** On Cloudflare there is nothing to wait for. */
  const ask: AskTurn = (game, size, on) => {
    if (last === 'supabase') return turns(game, size, on)
    let gone = false; queueMicrotask(() => { if (!gone) on({ state: 'in' }) }); return () => { gone = true }
  }
  return { open, ask }
}
