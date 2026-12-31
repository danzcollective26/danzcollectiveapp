/**
 * El hotel en directo. La portería (HotelDesk) pide sitio al servidor y dice cuánta gente hay; la sala (HotelNet)
 * se abre solo con ese sitio, en canales privados de Supabase Realtime. Si toda la sala llega a Cloudflare, los
 * pasos y las partidas van por ahí (linea.ts). Los gestos y movimientos no se guardan;
 * lo que se escribe pasa por el servidor, que lo firma, lo limpia y lo borra a los tres días.
 */
import type { RealtimeChannel } from "@supabase/supabase-js"
import { SERVER } from "../directo.ts"
import { corta, type Client } from "./cuenta.ts"
import { claveNueva, esClave, Linea, type Enchufe } from "./linea.ts"
import type { Kind } from "./partida.ts"
import { cleanChat, hostOf, NADIE, parseAbroad, parseCenso, parseMember, parseWire, packLook, Throttle, type Censo, type Look, type Member, type Wire } from "./wire.ts"

/** Gente por copia de la sala. El reparto lo hace el servidor (migración danz_hotel_live). */
export const ROOM_MAX = 10
/** Se cambia al cambiar los mensajes, aquí y en la migración: dos versiones distintas de la app no se mezclan. */
const TOPIC = "hotel-danz:7"
const PULSE_MS = 20_000

/**
 * Cada cuánto manda su destino cada persona. Un paso se reparte a toda la sala y el plan gratuito da 100 mensajes
 * por segundo para toda la app: con poca gente va al momento y con mucha se agrupan los toques.
 */
export const paceOf = (load: number) => Math.round(Math.max(300, Math.min(2500, load * 12)))

export type NetStatus = "connecting" | "online" | "offline" | "full" | "shut" | "banned" | "moved"
export type Seat = { state: "in"; room: number } | { state: "full" | "shut" | "moved" | "offline" } | { state: "banned"; until: number }
export type Me = { id: string; name: string; look: Look }
/** Lo que cambia para ti desde fuera: si moderas, si se puede escribir, si te han quitado el mote y cuánto hay por revisar. */
export type Aviso = { mod: boolean; chat: boolean; renamed: boolean; pending: number }
type Here = { place: string; name: string; open: boolean; kind: Kind | null }

export function parseSeat(v: unknown): Seat {
  const q = (typeof v === "object" && v !== null ? v : {}) as Record<string, unknown>
  if (q.state === "in" && Number.isInteger(q.room) && (q.room as number) >= 1 && (q.room as number) <= 8) return { state: "in", room: q.room as number }
  if (q.state === "full" || q.state === "shut" || q.state === "moved") return { state: q.state }
  if (q.state === "banned") return { state: "banned", until: Date.parse(String(q.until)) || 0 }
  return { state: "offline" }
}

export class HotelDesk {
  /** La sala abierta escucha aquí si su sitio cambia. */
  watch: ((seat: Seat) => void) | null = null
  censo: Censo = NADIE
  private here: Here
  private readonly tab = crypto.randomUUID()
  private enter = true
  private asleep = false
  private closed = false
  private timer = 0
  private soon = 0
  private queue: Promise<unknown> = Promise.resolve()
  private readonly client: Client
  private readonly on: { onCenso: (c: Censo) => void; onAviso: (a: Aviso) => void }
  constructor(client: Client, here: Here, on: { onCenso: (c: Censo) => void; onAviso: (a: Aviso) => void }) { this.client = client; this.here = here; this.on = on }

  /** De una en una: dos latidos a la vez podrían llegar cambiados de orden. */
  private pulse(): Promise<Seat> {
    const run = this.queue.then(async (): Promise<Seat> => {
      if (this.closed || this.asleep) return { state: "offline" }
      window.clearTimeout(this.timer)
      const { place, name, open, kind } = this.here, enter = this.enter
      let seat: Seat = { state: "offline" }
      try {
        const { data, error } = await this.client.rpc("danz_hotel_pulse", { p_tab: this.tab, p_place: place, p_name: name, p_open: open, p_kind: kind, p_enter: enter }).abortSignal(corta(8000))
        if (!error && data) {
          seat = parseSeat(data)
          this.enter = false
          if (seat.state !== "moved" && seat.state !== "banned") { this.censo = parseCenso(data); this.on.onCenso(this.censo) }
          const q = data as { mod?: unknown; chat?: unknown; renamed?: unknown; pending?: unknown }
          if (seat.state === "in") this.on.onAviso({ mod: q.mod === true, chat: q.chat !== false, renamed: q.renamed === true, pending: Number.isInteger(q.pending) ? (q.pending as number) : 0 })
        }
      } catch { /* sin red: el siguiente latido lo vuelve a intentar */ }
      if (this.closed || this.asleep) return { state: "offline" }
      this.timer = window.setTimeout(() => void this.pulse(), PULSE_MS)
      // si entre tanto se ha cambiado de sala, esta respuesta ya no cuenta
      if (this.here.place === place) this.watch?.(seat)
      return seat
    })
    this.queue = run.catch(() => undefined)
    return run
  }
  go(place: string) { this.asleep = false; if (this.here.place !== place) this.here = { ...this.here, place }; return this.pulse() }
  update(here: Omit<Here, "place">) {
    if (here.name === this.here.name && here.open === this.here.open && here.kind === this.here.kind) return
    this.here = { ...this.here, ...here }
    window.clearTimeout(this.soon)
    this.soon = window.setTimeout(() => void this.pulse(), 250)
  }
  /** Alguien busca gente en otra sala: se sabe al momento, sin esperar al latido. */
  heard(v: unknown) {
    const p = typeof v === "object" && v !== null && typeof (v as { i?: unknown }).i === "string" ? parseAbroad((v as { i: string }).i, v) : null
    if (!p) return
    this.censo = { ...this.censo, list: [p, ...this.censo.list.filter((q) => q.id !== p.id)] }
    this.on.onCenso(this.censo)
  }
  /** Con la pestaña oculta se suelta el sitio; al volver se entra de nuevo. */
  sleep() { if (this.asleep) return; this.asleep = true; this.enter = true; window.clearTimeout(this.timer); void this.leave() }
  private leave() { return this.client.rpc("danz_hotel_leave", { p_tab: this.tab }).then(() => undefined, () => undefined) }
  close() { this.closed = true; this.watch = null; window.clearTimeout(this.timer); window.clearTimeout(this.soon); void this.queue.then(() => this.leave()) }
}

export type NetEvents = {
  onStatus: (status: NetStatus, room: number, until?: number) => void
  onMembers: (members: Member[], host: string | null, echados: ReadonlySet<string>) => void
  onWire: (from: string, msg: Wire) => void
  onSay: (from: string, text: string) => void
}
export type Said = { state: "said" | "empty" | "slow" | "out" | "closed" } | { state: "muted"; until: number }

export class HotelNet {
  private channel: RealtimeChannel | null = null
  private voice: RealtimeChannel | null = null
  private room = 0
  private at = Date.now()
  /** Ya sé cómo va la sala. Hasta entonces no puedo llevarla, tenga la hora que tenga mi móvil. */
  private listo = false
  private sabe = 0
  /** Echados de aquí: no se les hace caso, aunque su app siga conectada. */
  private echados = new Set<string>()
  /** Iba todo por la línea rápida. */
  private iba = false
  private away = false
  private members: Member[] = []
  private throttle = new Throttle()
  private closed = false
  private readonly client: Client
  private readonly desk: HotelDesk
  private me: Me
  private readonly on: NetEvents
  private readonly place: string
  private readonly linea: Linea
  /** La clave que propongo si llevo la sala, y las que ya no valen porque se ha echado a alguien que las sabía. */
  private clave: string | null = null
  private quemadas = new Set<string>()
  /** Con qué clave está cada uno en la línea rápida, y cuál propone. */
  private lineas = new Map<string, { k: string | null; c: string | null }>()

  /** place: la sala, o la habitación de alguien. */
  constructor(client: Client, desk: HotelDesk, place: string, me: Me, on: NetEvents, server = SERVER, socket?: (url: string) => Enchufe) {
    this.client = client; this.desk = desk; this.place = place; this.me = me; this.on = on
    this.linea = new Linea(server, { cambio: () => { void this.track(); this.via() }, mensaje: (m) => this.receive(m) }, socket)
  }

  connect() {
    this.on.onStatus("connecting", 1)
    this.desk.watch = (seat) => this.sit(seat)
    void this.desk.go(this.place)
  }

  /** Cada latido trae el sitio: si es el mismo no pasa nada; si ha cambiado, se cambia de canal. */
  private sit(seat: Seat) {
    if (this.closed) return
    if (seat.state === "in") { if (seat.room !== this.room || !this.channel) this.open(seat.room); return }
    // un latido perdido no echa a nadie: el canal avisa por su cuenta si se cae
    if (seat.state === "offline" && this.channel) return
    this.leaveChannel()
    this.on.onStatus(seat.state, 1, seat.state === "banned" ? seat.until : undefined)
  }

  private open(room: number) {
    this.leaveChannel()
    this.room = room
    const topic = `${TOPIC}:${this.place}:${room}`
    const channel = this.channel = this.client.channel(topic, { config: { private: true, broadcast: { self: false, ack: false }, presence: { key: this.me.id } } })
    const voice = this.voice = this.client.channel(`${topic}:voz`, { config: { private: true } })
    const mine = () => this.channel === channel && !this.closed
    channel
      .on("presence", { event: "sync" }, () => { if (mine()) this.sync(channel) })
      .on("broadcast", { event: "m" }, ({ payload }) => { if (mine()) this.receive(payload) })
    voice
      .on("broadcast", { event: "say" }, ({ payload }) => {
        const { i, m } = (payload ?? {}) as { i?: unknown; m?: unknown }, text = cleanChat(m)
        if (mine() && typeof i === "string" && i !== this.me.id && text) this.on.onSay(i, text)
      })
      .on("broadcast", { event: "busca" }, ({ payload }) => { if (mine()) this.desk.heard(payload) })
      .on("broadcast", { event: "fuera" }, ({ payload }) => {
        if (!mine()) return
        if ((payload as { i?: unknown } | null)?.i === this.me.id) { void this.desk.go(this.place); return }
        const echado = (payload as { i?: unknown } | null)?.i
        if (typeof echado === "string") { this.echados.add(echado); this.sync(channel) }
        // quien se va echado sabía la clave: la sala cambia de línea
        for (const v of this.lineas.values()) if (v.k) this.quemadas.add(v.k)
        this.cambiaLinea()
      })
    // los canales privados miran quién eres al entrar
    void this.client.realtime.setAuth().then(() => {
      if (!mine()) return
      voice.subscribe()
      channel.subscribe((status) => {
        if (!mine()) return
        if (status === "SUBSCRIBED") { this.at = Date.now(); this.listo = false; void this.track() }
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          // la librería reintenta sola; al volver se entra como la primera vez
          this.members = []
          this.linea.ve(null)
          this.on.onStatus("offline", room)
        }
      })
    }).catch(() => { if (mine()) { this.leaveChannel(); this.on.onStatus("offline", room) } })
  }

  private track() { return this.channel?.track({ n: this.me.name, ...packLook(this.me.look), at: this.at, v: this.away, ...(this.listo ? {} : { r: 0 }), ...(this.clave ? { k: this.clave } : {}), ...(this.linea.dentro ? { c: this.linea.dentro } : {}) }) }

  /** Quien lleva la sala propone la clave y los demás la siguen. A solas no se abre línea. */
  private cambiaLinea() {
    if (!this.members.some((m) => m.id === this.me.id)) return
    const host = hostOf(this.members), buena = (k: string | null | undefined) => (k && !this.quemadas.has(k) ? k : null)
    if (this.members.length < 2) { this.linea.ve(null); return }
    if (host === this.me.id && !buena(this.clave)) {
      // si ya había línea se hereda, para no cortar a nadie
      this.clave = buena(this.linea.dentro) ?? claveNueva()
      void this.track()
    }
    this.linea.ve(buena(host === this.me.id ? this.clave : this.lineas.get(host ?? "")?.k))
  }
  /** Toda la sala está en la misma línea que yo. */
  private get todos() { const c = this.linea.dentro; return c !== null && this.members.every((m) => m.id === this.me.id || this.lineas.get(m.id)?.c === c) }

  private sync(channel: RealtimeChannel) {
    const members: Member[] = [], lineas: HotelNet["lineas"] = new Map()
    for (const [id, metas] of Object.entries(channel.presenceState<Record<string, unknown>>())) { const meta = metas.at(-1), m = this.echados.has(id) ? null : parseMember(id, meta); if (m) { members.push(m); lineas.set(id, { k: esClave(meta?.k) ? meta.k : null, c: esClave(meta?.c) ? meta.c : null }) } }
    if (!members.some((m) => m.id === this.me.id)) return
    const first = !this.members.some((m) => m.id === this.me.id)
    this.members = members; this.lineas = lineas
    if (first) {
      // la cola la ordena quien ya estaba, no el reloj de cada móvil
      const otros = members.filter((m) => m.id !== this.me.id)
      this.at = Math.max(this.at, ...otros.map((m) => m.at + 1))
      if (!otros.some((m) => !m.nuevo)) this.enterado()
      else { window.clearTimeout(this.sabe); this.sabe = window.setTimeout(() => this.enterado(), 4_000); void this.track() }
      members.find((m) => m.id === this.me.id)!.at = this.at
    }
    if (first) this.on.onStatus("online", this.room)
    this.on.onMembers(members, hostOf(members), this.echados)
    if (first) this.send({ t: "hola" })
    this.cambiaLinea()
    this.via()
  }
  private enterado() {
    window.clearTimeout(this.sabe)
    if (this.listo || this.closed) return
    this.listo = true
    const yo = this.members.find((m) => m.id === this.me.id)
    if (yo) delete yo.nuevo
    void this.track()
  }
  /** Al caerse la línea rápida puede haberse perdido algo: quien no lleva la sala vuelve a preguntar cómo va. */
  private via() {
    const ahora = this.todos && this.members.length > 1, cae = this.iba && !ahora
    this.iba = ahora
    if (cae && this.members.length > 1 && hostOf(this.members) !== this.me.id) window.setTimeout(() => { if (!this.closed) this.send({ t: "hola" }) }, 250)
  }
  /** Hay partida: la línea se vigila más de cerca. */
  set prisa(on: boolean) { this.linea.prisa = on }

  private receive(payload: unknown) {
    if (typeof payload !== "object" || payload === null) return
    const { i, m } = payload as { i?: unknown; m?: unknown }
    if (typeof i !== "string" || i === this.me.id || this.echados.has(i)) return
    if (!this.members.some((p) => p.id === i) || !this.throttle.ok(i, performance.now())) return
    const msg = parseWire(m)
    if (!msg) return
    this.on.onWire(i, msg)
    if (msg.t === "w" && i === hostOf(this.members)) this.enterado()
  }

  /** De varios toques seguidos sale solo el último destino: cada mensaje se reparte a toda la sala. */
  private late: { timer: number; msg: Wire } | null = null
  private movedAt = -1e9
  send(msg: Wire) {
    // a solas no hay a quién contárselo
    if (this.members.length < 2) return
    if (msg.t !== "mv") {
      // el orden importa: lo que se retrasaba sale antes que lo siguiente
      this.flush()
      return this.post(msg)
    }
    const wait = paceOf(this.todos ? 0 : this.desk.censo.load) - (performance.now() - this.movedAt)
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
    if (this.todos && this.linea.manda({ i: this.me.id, m: msg })) return
    void this.channel?.send({ type: "broadcast", event: "m", payload: { i: this.me.id, m: msg } })
  }

  async say(text: string): Promise<Said> {
    try {
      const { data, error } = await this.client.rpc("danz_hotel_say", { p_text: text })
      const q = (error || !data ? { state: "out" } : data) as { state: string; until?: string }
      if (q.state === "muted") return { state: "muted", until: Date.parse(q.until ?? "") || 0 }
      return { state: q.state === "said" || q.state === "empty" || q.state === "slow" || q.state === "closed" ? q.state : "out" }
    } catch { return { state: "out" } }
  }

  update(me: Me) { this.me = me; void this.track() }

  setAway(away: boolean) {
    if (this.away === away) return
    this.away = away
    // quien vuelve se pone a la cola: no puede mandar con una partida vieja
    if (!away) this.at = Math.max(Date.now(), ...this.members.filter((m) => m.id !== this.me.id).map((m) => m.at + 1))
    void this.track()
  }

  private leaveChannel() {
    const { channel, voice } = this
    this.channel = this.voice = null
    window.clearTimeout(this.sabe); this.echados.clear(); this.iba = false
    this.linea.cierra(); this.clave = null; this.quemadas.clear(); this.lineas.clear()
    this.members = []
    this.room = 0
    if (channel) void this.client.removeChannel(channel)
    if (voice) void this.client.removeChannel(voice)
  }

  close() {
    this.closed = true
    this.desk.watch = null
    if (this.late) window.clearTimeout(this.late.timer)
    this.leaveChannel()
  }
}
