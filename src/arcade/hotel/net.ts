/**
 * La sala en directo: Supabase Realtime (Broadcast + Presence). No guarda nada en la
 * base de datos: ni mensajes, ni posiciones, ni nombres. Al salir, desaparece todo.
 */
import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js"
import type { Kind } from "./partida.ts"
import type { RoomId } from "./salas.ts"
import { hostOf, parseAbroad, parseMember, parseWire, Throttle, type Abroad, type Look, type Member, type Wire } from "./wire.ts"

/** Gente por copia de la sala. El plan gratuito reparte 100 mensajes por segundo entre todos. */
export const ROOM_MAX = 12
export const ROOM_COPIES = 5
/** Se cambia al cambiar los mensajes: dos versiones distintas de la app no se mezclan. */
const TOPIC = "hotel-danz:5"

const MOVE_MS = 300

export type NetStatus = "connecting" | "online" | "offline" | "full"
export type NetEvents = {
  onStatus: (status: NetStatus, room: number) => void
  onMembers: (members: Member[], host: string | null) => void
  onWire: (from: string, msg: Wire) => void
}
export type Me = { id: string; name: string; look: Look; guest: boolean }

export class HotelNet {
  private channel: RealtimeChannel | null = null
  private room = 1
  private at = Date.now()
  private away = false
  private members: Member[] = []
  private throttle = new Throttle()
  private closed = false
  private readonly client: SupabaseClient
  private me: Me
  private readonly on: NetEvents
  private readonly place: string

  /** place: la sala, o la habitación de alguien. */
  constructor(client: SupabaseClient, place: string, me: Me, on: NetEvents) {
    this.place = place
    this.client = client
    this.me = me
    this.on = on
  }

  connect(room = 1) {
    this.room = room
    this.on.onStatus("connecting", room)
    const channel = this.client.channel(`${TOPIC}:${this.place}:${room}`, { config: { broadcast: { self: false, ack: false }, presence: { key: this.me.id } } })
    this.channel = channel
    channel
      .on("presence", { event: "sync" }, () => { if (this.channel === channel) this.sync(channel) })
      .on("broadcast", { event: "m" }, ({ payload }) => { if (this.channel === channel) this.receive(payload) })
      .subscribe((status) => {
        if (this.channel !== channel || this.closed) return
        if (status === "SUBSCRIBED") void this.track()
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          // la librería reintenta sola; al volver se entra como la primera vez
          this.members = []
          this.on.onStatus("offline", room)
        }
      })
  }

  private track() {
    return this.channel?.track({ n: this.me.name, l: this.me.look, at: this.at, v: this.away, g: this.me.guest })
  }

  private sync(channel: RealtimeChannel) {
    const state = channel.presenceState<Record<string, unknown>>()
    const members: Member[] = []
    for (const [id, metas] of Object.entries(state)) {
      const m = parseMember(id, metas.at(-1))
      if (m) members.push(m)
    }
    const mine = members.find((m) => m.id === this.me.id)
    if (!mine) return
    // sala llena: quien llegó después pasa a la siguiente copia
    const rank = [...members].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)).indexOf(mine)
    if (rank >= ROOM_MAX) {
      this.leaveChannel()
      if (this.room < ROOM_COPIES) this.connect(this.room + 1)
      else this.on.onStatus("full", this.room)
      return
    }
    const first = !this.members.some((m) => m.id === this.me.id)
    this.members = members
    if (first) this.on.onStatus("online", this.room)
    this.on.onMembers(members, hostOf(members))
    if (first) this.send({ t: "hola" })
  }

  private receive(payload: unknown) {
    if (typeof payload !== "object" || payload === null) return
    const { i, m } = payload as { i?: unknown; m?: unknown }
    if (typeof i !== "string" || i === this.me.id) return
    const who = this.members.find((p) => p.id === i)
    if (!who || !this.throttle.ok(i, performance.now())) return
    const msg = parseWire(m)
    if (!msg || (msg.t === "say" && who.guest)) return
    this.on.onWire(i, msg)
  }

  /** De varios toques seguidos sale solo el último destino: cada mensaje se reparte a toda la sala. */
  private late: { timer: number; msg: Wire } | null = null
  private movedAt = -1e9
  send(msg: Wire) {
    if (msg.t !== "mv") {
      // el orden importa: lo que se retrasaba sale antes que lo siguiente
      this.flush()
      return this.post(msg)
    }
    const wait = MOVE_MS - (performance.now() - this.movedAt)
    if (this.late) { this.late.msg = msg; return }
    if (wait <= 0) { this.movedAt = performance.now(); return this.post(msg) }
    this.late = { msg, timer: window.setTimeout(() => this.flush(), wait) }
  }
  private flush() {
    const late = this.late
    if (!late) return
    window.clearTimeout(late.timer)
    this.late = null
    this.movedAt = performance.now()
    this.post(late.msg)
  }
  private post(msg: Wire) {
    if (!this.members.some((m) => m.id === this.me.id)) return
    void this.channel?.send({ type: "broadcast", event: "m", payload: { i: this.me.id, m: msg } })
  }

  update(me: Me) {
    this.me = me
    void this.track()
  }

  setAway(away: boolean) {
    if (this.away === away) return
    this.away = away
    void this.track()
  }

  private leaveChannel() {
    const channel = this.channel
    this.channel = null
    this.members = []
    if (channel) void this.client.removeChannel(channel)
  }

  close() {
    this.closed = true
    if (this.late) window.clearTimeout(this.late.timer)
    this.leaveChannel()
  }
}

/** La recepción: quién está en cada sala y quién busca gente para jugar. Solo presencia, sin mensajes. */
export type Here = { name: string; room: RoomId; open: boolean; kind: Kind | null }
export class HotelDesk {
  private channel: RealtimeChannel | null
  private ready = false
  private here: Here
  private timer = 0
  private readonly client: SupabaseClient
  constructor(client: SupabaseClient, id: string, here: Here, onList: (list: Abroad[]) => void) {
    this.client = client
    this.here = here
    const channel = this.channel = client.channel(`${TOPIC}:todos`, { config: { presence: { key: id } } })
    channel.on("presence", { event: "sync" }, () => {
      if (this.channel !== channel) return
      const list: Abroad[] = []
      for (const [who, metas] of Object.entries(channel.presenceState<Record<string, unknown>>())) { const p = parseAbroad(who, metas.at(-1)); if (p) list.push(p) }
      onList(list)
    }).subscribe((status) => {
      this.ready = status === "SUBSCRIBED"
      if (this.ready) this.track(); else if (this.channel === channel) onList([])
    })
  }
  private track() { const { name, room, open, kind } = this.here; if (this.ready) void this.channel?.track({ n: name, r: room, o: open, k: kind }) }
  /** Cruzar varias salas seguidas cuenta como un solo aviso. */
  update(here: Here) {
    if (JSON.stringify(here) === JSON.stringify(this.here)) return
    this.here = here
    window.clearTimeout(this.timer)
    this.timer = window.setTimeout(() => this.track(), 500)
  }
  close() { window.clearTimeout(this.timer); const c = this.channel; this.channel = null; if (c) void this.client.removeChannel(c) }
}
