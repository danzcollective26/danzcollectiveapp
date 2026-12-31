/**
 * TEKNO K.O. with a friend: a room for two over Supabase Realtime Broadcast. Whoever opens it is P1 and says when
 * the fight starts. Nothing is stored, and no name or account travels: only the fighter and the buttons.
 */
import type { OpenLiveRoom, LiveRoom } from '../letra/liveRoom.ts'
import { turnCode, type AskTurn } from '../turno.ts'
import { ROUNDS_TO_WIN, createClash, type ClashEvent, type ClashInput, type PlayerId } from './engine.ts'
import { FIGHTER_IDS, FIGHTERS, type FighterDef } from './fighters.ts'
import { Rollback, hash, isPacket } from './rollback.ts'
import type { ClashStageName } from './scenery.ts'

type FighterId = FighterDef['id']
/** Add one when engine.ts changes how a fight plays out. */
const RULES = 7
/** Names, phrases, colours and drawings do not change a fight: only numbers, and what kind of blow it is. */
export const fightOnly = (key: string, value: unknown) => key === 'quotes' || typeof value === 'string' && key !== 'level' && key !== 'id' ? undefined : value
/** Both phones must compute the same fight: a change in any blow is noticed by itself. */
export const VERSION = hash(`${RULES}${JSON.stringify(FIGHTERS, fightOnly)}`), BEAT = 800
/** Silence that shows the waiting sign, and silence that ends the fight. */
export const QUIET = 1500, GONE = 12000
/** In the middle of a fight there is more patience: a lift, a call or a page that reloads can come back. */
export const RETURN = 45000
/** Out of a fight, how long a phone remembers its room, and how long a room with nobody else in it stays open. */
export const KEPT = 10 * 60000
/** Pairs of numbers in each piece of a fight told again: the room server refuses long messages. */
const PIECE = 500
/** The place in a fight, kept on the phone so that a reload finds the way back. */
export interface Seat { /** Not in a fight: waiting, choosing or after one. That place is kept longer, and an update of the game does not lose it. */ rest?: boolean; code: string; host: boolean; id: string; rival: string; match: number; fighters: [FighterId, FighterId]; stage: ClashStageName; wins: [number, number]; at: number }
const SEAT_KEY = 'danz-clash-seat-v1'
const keepSeat = (seat: Seat | null) => { try { if (seat) localStorage.setItem(SEAT_KEY, JSON.stringify({ ...seat, v: VERSION })); else localStorage.removeItem(SEAT_KEY) } catch { /* Without a store there is no way back. */ } }
/** The fight this phone was in a moment ago, if it can still be reached. */
export function savedSeat(now = Date.now()): Seat | null {
  try {
    const s = JSON.parse(localStorage.getItem(SEAT_KEY) ?? 'null') as Seat & { v: number } | null
    return s && (s.rest || s.v === VERSION) && now - s.at < (s.rest ? KEPT : RETURN) && now >= s.at && Number.isInteger(s.match) && s.wins?.length === 2 && s.wins.every(Number.isInteger) && ['pista', 'estudio', 'puerta'].includes(s.stage) && typeof s.id === 'string' && typeof s.rival === 'string' && cleanCode(s.code) === s.code && s.fighters.every(f => (FIGHTER_IDS as string[]).includes(f)) ? s : null
  } catch { return null }
}
/** `v`: I am back, tell me the fight. `r`: a piece of it, first the buttons of whoever asks. */
type Back = { t: 'v'; id: string; m: number }
type Told = { t: 'r'; id: string; m: number; who: 0 | 1; k: number; of: number; d: number[] }
const runs = (list: number[]) => { const d: number[] = []; for (const v of list) if (d.length && d.at(-2) === v) d[d.length - 1]!++; else d.push(v, 1); return d }
const isTold = (m: unknown): m is Told => { const r = m as Told; return Boolean(r) && r.t === 'r' && (r.who === 0 || r.who === 1) && Number.isInteger(r.k) && Number.isInteger(r.of) && r.k >= 0 && r.k < r.of && r.of < 200 && Array.isArray(r.d) && r.d.length <= PIECE * 2 && r.d.length % 2 === 0 && r.d.every((v, i) => Number.isInteger(v) && v >= 0 && v < (i % 2 ? 40000 : 128)) }
/** Out of the fight there is no hurry: one hello every few beats leaves more room for those who are fighting. */
const CALM = 3, QUIET_CALM = 6000
/** Extra patience while the other phone builds its stage. */
const LOADING = 30000
/** Before the fight, the friend who invited may be in another app sending the link: whoever is invited waits this long. */
export const AWAY = 180000
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), n => ALPHABET[n % 32]).join('')
export const cleanCode = (text: string) => text.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 5)

export type Status = 'connecting' | 'waiting' | 'missing' | 'full' | 'old' | 'idle' | 'room' | 'fight' | 'over' | 'left' | 'broken'
export interface RoomView { status: Status; code: string; me: PlayerId; fighters: [FighterId, FighterId]; ready: [boolean, boolean]; stage: ClashStageName; /** Fights won in this room. */ wins: [number, number]; /** Changes with every fight. */ match: number; quiet: boolean; /** This phone is the one without a network. */ cut: boolean; /** Why it ended: the rival left, the rival was lost, or this phone was. */ why: 'bye' | 'lost' | 'cut' | null; /** Who takes a fight that somebody left half-way, when it counts. */ walk: PlayerId | null; /** Waiting for a place to fight, see turnText. 0: not waiting. */ queue: number }
/** Sent by both every moment, so a lost message fixes itself. Only the host's `go`, `wins` and `stage` count. */
type Hello = { t: 'h'; v: number; id: string; to: string; host: boolean; f: FighterId; r: number; go: number; stage: ClashStageName; q: number }
const isHello = (m: unknown): m is Hello => { const h = m as Hello; return Boolean(h) && h.t === 'h' && typeof h.id === 'string' && typeof h.to === 'string' && Number.isInteger(h.r) && Number.isInteger(h.go) && Number.isInteger(h.q) && (FIGHTER_IDS as string[]).includes(h.f) }

export class ClashRoom {
  view: RoomView
  net: Rollback | null = null
  private live: LiveRoom
  private id = newCode() + newCode()
  private rival = ''
  private heard = 0
  /** Last buttons received. A hidden tab still says hello, but it does not fight. */
  private fed = 0
  private opened: number
  /** Next fight each side says it is ready for. */
  private wants: [number, number] = [0, 0]
  private timer: ReturnType<typeof setInterval>
  private counted = 0
  private closed = false
  /** The channel is up right now. */
  private joined = false
  readonly host: boolean
  private changed: (view: RoomView) => void
  private now: () => number
  /** How long to look for the room. A code typed by hand may be wrong, so that one says so soon. */
  private patience: number
  private ask: AskTurn | null
  /** Gives back the place, or leaves the queue. */
  private drop: (() => void) | null = null
  private seated = false
  /** Coming back to a fight: the pieces that have arrived. */
  private returning = false
  private ofs = [0, 0]
  private told: Map<number, number[]>[] = [new Map(), new Map()]
  /** What was told to a rival who is coming back; it does not change while they gather it. */
  private tale: Told[] | null = null
  constructor(open: OpenLiveRoom, code: string, host: boolean, fighter: FighterId, stage: ClashStageName, changed: (view: RoomView) => void, now = () => Date.now(), patience = 6000, ask: AskTurn | null = null, seat: Seat | null = null) {
    this.patience = patience; this.ask = ask
    this.host = host; this.changed = changed; this.now = now
    const me: PlayerId = host ? 0 : 1
    this.view = { status: 'connecting', code, me, fighters: [fighter, fighter], ready: [false, false], stage, wins: [0, 0], match: 0, quiet: false, cut: false, why: null, walk: null, queue: 0 }
    if (seat?.rest) { this.id = seat.id; this.rival = seat.rival; this.wants = [seat.match, seat.match]; this.counted = seat.match; this.view = { ...this.view, fighters: seat.fighters, wins: seat.wins, match: seat.match, stage: seat.stage } }
    else if (seat) { this.returning = true; this.id = seat.id; this.rival = seat.rival; this.wants = [seat.match, seat.match]; this.view = { ...this.view, fighters: seat.fighters, wins: seat.wins, match: seat.match } }
    this.opened = this.heard = now()
    this.live = open(`clash-${code}`, m => this.receive(m), ready => {
      this.joined = ready; this.look()
      if (ready && this.returning) this.beat()
      else if (ready) { this.opened = this.now(); if (this.view.status === 'connecting') this.set({ status: this.rival ? 'room' : 'waiting' }); this.hello(); this.keep() }
      else if (this.view.status === 'waiting') this.set({ status: 'connecting' })
    })
    let n = 0
    this.timer = setInterval(() => { if (this.view.status === 'fight' || ++n % CALM === 0) this.beat() }, BEAT)
  }
  private get me() { return this.view.me }
  private get other(): PlayerId { return this.me === 0 ? 1 : 0 }
  private set(patch: Partial<RoomView>) { if (this.closed) return; this.view = { ...this.view, ...patch }; this.changed(this.view) }
  private hello() { this.live.manda({ t: 'h', v: VERSION, id: this.id, to: this.rival, host: this.host, f: this.view.fighters[this.me], r: this.wants[this.me], go: this.host ? this.view.match : 0, stage: this.view.stage, q: this.host ? this.view.queue : 0 } satisfies Hello) }

  /** Whose network is down: theirs or ours. */
  private look() { const cut = this.view.status !== 'connecting' && (!this.joined || globalThis.navigator?.onLine === false); if (cut !== this.view.cut) this.set({ cut }) }

  /** Every moment: say you are here, and notice if the other one is not. */
  beat() {
    if (this.closed) return
    if (this.returning) { if (this.now() - this.opened > RETURN) this.lose(true); else this.live.manda({ t: 'v', id: this.id, m: this.view.match } satisfies Back); return }
    this.look(); this.keep()
    const { status } = this.view, silence = this.now() - (status === 'fight' ? this.fed : this.heard)
    if (status === 'left' || status === 'broken' || status === 'full') return
    this.hello()
    if (status === 'old') return
    // Nobody came: a forgotten room must not take the place of others all day.
    if (this.host && status === 'waiting' && this.now() - this.opened > KEPT) { this.set({ status: 'idle' }); this.close(); return }
    if (!this.rival) { if (!this.host && (status === 'waiting' || status === 'connecting') && this.now() - this.opened > this.patience) this.set({ status: 'missing' }); return }
    // Phones put a hidden page to sleep, so a guest does not take that silence for goodbye.
    if (silence > (status === 'fight' ? RETURN : status === 'over' || !this.host || this.view.match ? AWAY : GONE)) { this.lose(true); return }
    const quiet = silence > (status === 'fight' ? QUIET : QUIET_CALM); if (quiet !== this.view.quiet) this.set({ quiet })
  }
  private keep() {
    const { status } = this.view, rest = status !== 'fight'
    if (this.closed || this.returning || rest && !['waiting', 'room', 'over', 'old'].includes(status)) return
    const { code, match, fighters, stage, wins } = this.view; keepSeat({ code, host: this.host, id: this.id, rival: this.rival, match, fighters, stage, wins, at: this.now(), rest })
  }
  /** Who takes the fight if `leaver` goes now: the K.O. is already given, or they give it up with a round finished. A cut does not count. */
  verdict(leaver: PlayerId | null): PlayerId | null {
    if (this.view.status !== 'fight' || !this.net) return null
    const { fighters } = this.net.sure, ahead = fighters.findIndex(f => f.rounds >= ROUNDS_TO_WIN)
    return ahead >= 0 ? ahead as PlayerId : leaver !== null && fighters.some(f => f.rounds > 0) ? leaver === 0 ? 1 : 0 : null
  }
  /** The rival is back from a cut: they get the fight from the beginning, in pieces. */
  private tell() {
    this.tale ??= this.net!.past.flatMap((list, who) => { const d = runs(list), of = Math.ceil(d.length / 2 / PIECE); return Array.from({ length: of }, (_, k): Told => ({ t: 'r', id: this.id, m: this.view.match, who: who as 0 | 1, k, of, d: d.slice(k * PIECE * 2, (k + 1) * PIECE * 2) })) })
    for (const piece of this.tale) this.live.manda(piece)
    this.fed = this.now()
  }
  private listen(r: Told) {
    this.told[r.who]!.set(r.k, r.d); this.heard = this.now()
    if (this.told[r.who]!.size < r.of || !this.told.every(t => t.size)) return
    const sides = this.told.map(t => [...t].sort((a, b) => a[0] - b[0]).flatMap(p => p[1]))
    if (this.ofs[r.who === 0 ? 1 : 0] !== this.told[r.who === 0 ? 1 : 0]!.size) return
    const [mine, theirs] = sides.map(d => { const out: number[] = []; for (let i = 0; i < d.length; i += 2) for (let k = 0; k < d[i + 1]! && out.length < 60_000; k++) out.push(d[i]!); return out }) as [number[], number[]]
    const [p1, p2] = this.view.fighters, { match } = this.view
    this.returning = false; this.net = Rollback.back(createClash({ p1, p2 }), this.me, [mine, theirs], p => this.live.manda({ ...p, id: this.id, m: match }))
    this.fed = this.now() + LOADING; this.set({ status: 'fight', quiet: false })
  }
  /** `bye`: they said so themselves. */
  private lose(tell = false, bye = false) {
    const walk = this.verdict(bye ? this.other : null), wins = [...this.view.wins] as RoomView['wins']
    if (walk !== null && this.counted < this.view.match) { this.counted = this.view.match; wins[walk]++ }
    this.look(); this.giveUp(); keepSeat(null)
    if (tell && (this.view.status === 'fight' || this.returning)) this.live.manda({ t: 'adios', id: this.id })
    this.net = null; this.returning = false
    // Between fights the host keeps the room open for whoever comes back with the code.
    if (this.host && this.view.status === 'room') { this.wait(); return }
    this.set({ status: 'left', quiet: false, walk, wins, why: bye ? 'bye' : this.view.cut ? 'cut' : 'lost' })
  }
  /** Stays here in case they come back, or for whoever opens the link next. */
  wait() {
    this.rival = ''; this.net = null; this.opened = this.now(); this.patience = AWAY; this.wants = [this.view.match, this.view.match]
    this.set({ status: 'waiting', ready: [false, false], quiet: false, wins: [0, 0], walk: null, why: null }); this.keep(); this.hello()
  }

  private receive(m: unknown) {
    if (this.closed) return
    if (isPacket(m)) { const from = (m as { id?: unknown }).id, match = (m as { m?: unknown }).m; if (from === this.rival && match === this.view.match && this.net) { this.fed = this.now(); this.tale = null; this.alive(); this.net.receive(m) } return }
    const back = m as Back
    if (back?.t === 'v') { if (back.id === this.rival) { if (this.returning) this.lose(true); else if (this.view.status === 'fight' && this.net && back.m === this.view.match) this.tell(); else this.live.manda({ t: 'adios', id: this.id }) } return }
    if (isTold(m)) { if (this.returning && m.id === this.rival && m.m === this.view.match) { this.ofs[m.who] = m.of; this.listen(m) } return }
    if (this.returning && (m as { t?: string })?.t !== 'adios') return
    const bye = m as { t?: string; id?: string }
    if (bye?.t === 'adios') { if (this.rival && bye.id === this.rival && this.view.status !== 'over') this.lose(false, Boolean((m as { q?: number }).q)); else if (this.rival && bye.id === this.rival) { keepSeat(null); this.set({ status: 'left', why: 'bye' }) } return }
    if (!isHello(m) || m.id === this.id || m.host === this.host) return
    // Whoever opens the link late, with this version or an old one, does not touch a fight between two.
    if (this.rival && m.id !== this.rival) return
    // Both are told, whichever of them has to update; the room is kept for when they come back.
    if (m.v !== VERSION) { if (this.view.status !== 'old') { this.rival = ''; this.set({ status: 'old' }); this.keep(); this.hello() } return }
    // Two opened the same link at once and the other one got the place.
    if (this.rival && !this.host && m.to && m.to !== this.id) { this.rival = ''; this.net = null; keepSeat(null); this.set({ status: 'full' }); return }
    if (!this.rival) {
      if (m.to && m.to !== this.id) { if (!this.host) this.set({ status: 'full' }); return }
      if (this.view.status === 'old') this.set({ status: 'room' })
      if (['left', 'broken'].includes(this.view.status)) return
      this.rival = m.id; this.alive(); this.set({ status: 'room' }); this.hello()
    }
    this.alive()
    const fighters = [...this.view.fighters] as RoomView['fighters'], playing = this.view.status === 'fight'
    if (!playing) fighters[this.other] = m.f
    this.wants[this.other] = m.r
    if (!this.host && !playing && m.q !== this.view.queue) this.set({ queue: m.q })
    const next = this.view.match + 1, ready: RoomView['ready'] = [this.wants[0] >= next, this.wants[1] >= next]
    if (!playing && (fighters[this.other] !== this.view.fighters[this.other] || ready.join() !== this.view.ready.join() || (!this.host && m.stage !== this.view.stage))) this.set({ fighters, ready, stage: this.host ? this.view.stage : m.stage })
    if (this.host) this.maybeStart(); else if (m.go > this.view.match) this.start(m.go)
  }
  private alive() { this.heard = this.now(); if (this.view.quiet && (this.view.status !== 'fight' || this.now() - this.fed <= QUIET)) this.set({ quiet: false }) }

  choose(fighter: FighterId) { if (this.view.status === 'fight' || this.view.ready[this.me]) return; const fighters = [...this.view.fighters] as RoomView['fighters']; fighters[this.me] = fighter; this.set({ fighters }); this.hello() }
  place(stage: ClashStageName) { if (this.host && this.view.status !== 'fight' && !this.view.ready[0]) { this.set({ stage }); this.hello() } }
  ready(on = true) {
    if (this.view.status !== 'room' && this.view.status !== 'over') return
    this.wants[this.me] = on ? this.view.match + 1 : this.view.match
    const ready = [...this.view.ready] as RoomView['ready']; ready[this.me] = on
    this.set({ ready }); this.hello(); if (this.host) this.maybeStart()
  }
  private maybeStart() {
    if (this.view.status !== 'room' && this.view.status !== 'over') return
    const next = this.view.match + 1
    if (this.wants[0] < next || this.wants[1] < next) { this.giveUp(); return }
    // Both are ready: the fight starts when there is a place for it.
    if (this.ask && !this.seated) {
      this.drop ??= this.ask('tekno-ko', 2, turn => {
        if (this.closed) return
        this.seated = turn.state === 'in'; const queue = turnCode(turn)
        if (queue !== this.view.queue) { this.set({ queue }); this.hello() }
        if (this.seated) this.maybeStart()
      })
      return
    }
    this.start(next); this.hello()
  }
  private giveUp() { this.drop?.(); this.drop = null; this.seated = false; if (this.view.queue) { this.set({ queue: 0 }); this.hello() } }
  private start(match: number) {
    const [p1, p2] = this.view.fighters
    this.net = new Rollback(createClash({ p1, p2 }), this.me, p => this.live.manda({ ...p, id: this.id, m: match }))
    this.fed = this.now() + LOADING; this.tale = null
    this.set({ status: 'fight', match, ready: [false, false], quiet: false, queue: 0, walk: null, why: null }); this.keep()
  }

  /** One frame of the fight, called by the stage. */
  step(input: ClashInput): ClashEvent[] {
    const net = this.net; if (!net || (this.view.status !== 'fight' && this.view.status !== 'over')) return []
    const events = net.step(input)
    if (net.broken) { this.giveUp(); keepSeat(null); this.set({ status: 'broken' }); return events }
    const over = events.find(e => e.type === 'over')
    if (over && this.counted < this.view.match) {
      this.counted = this.view.match
      const wins = [...this.view.wins] as RoomView['wins']; if (net.state.winner === 0 || net.state.winner === 1) wins[net.state.winner]++
      this.giveUp(); this.heard = this.now(); this.set({ status: 'over', wins }); this.keep()
    }
    return events
  }
  close() { if (this.closed) return; this.giveUp(); keepSeat(null); this.live.manda({ t: 'adios', id: this.id, q: 1 }); this.closed = true; clearInterval(this.timer); this.net = null; this.live.cierra() }
}
