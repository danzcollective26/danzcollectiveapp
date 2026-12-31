/** La sala en la que estás, viva: quién hay, por dónde anda, qué dice y cómo se pinta. Las demás salas no existen aquí. */
import { AVATAR_H, AVATAR_W, avatarSprite, FOOT_X, FOOT_Y, specForName, type AvatarSpec, type Dir, type Pose } from "../idle/studio/avatar.ts"
import { drawBackdrop, pool, vignette } from "../idle/studio/fx.ts"
import { dirFromDelta } from "../idle/studio/layout.ts"
import { diamond, RES } from "../idle/studio/pixel.ts"
import { CABINS, cabinSprite, carouselBase, carouselRoof, carSprite, CHUNK_LEN, horseSprite, kartSprite, SEAT_COLORS, trackSprite, wheelLegs, wheelSprite } from "./atracciones.ts"
import { avisoDe, nivelDe, type Aviso } from "./avisos.ts"
import { caracterDe, FALLA, PRISA, sortea, VOLANTE } from "./bots.ts"
import { PUBLICO } from "./estadio.ts"
import { pasoDe } from "./pasos.ts"
import { centre, kickFrom, MOUTH, PITCH, rollBall, shootAt, type Ball } from "./balon.ts"
import { dayOf, type Event } from "./bolsillo.ts"
import { packCasa, parseCasa, type Casa } from "./casa.ts"
import { H as FILM_H, paintFilm, showing, subtitle, W as FILM_W } from "./cine.ts"
import { NOTAS_207 } from "./llave.ts"
import type { Nivel } from "./musica.ts"
import { activa, DICE_BAU, escondite, ESCALA, frase, GRACIAS, NOTAS, OFICIO, siguiente, type Don, type Gracia } from "./gracias.ts"
import { alive, ARENA, boardOf, CHAIR_TILES, claimChair, COLORS, createPartida, freeChairs, GOALS, goalFor, HECHO, holderOf, joinPartida, leavePartida, MATCH_TIME, nextPartida, openPartida, passBomb, PATO, PATO_LEN, people as humans, raceWin, ringAt, running, safeTiles, spotOf, startPartida, teamOf, TIMES, tickPartida, tiroBolos, wonBy, type Kind, type Partida } from "./partida.ts"
import { COASTER, COASTER_TIME, coasterAt, driveKart, houseFoot, KART, KART_GOAL, kartAt, NORIA, noriaAt, PRIZE, tiovivoAt, TIOVIVO, type Kart } from "./parque.ts"
import { findPath, inside, isWalk, ORIGIN, WORLD_H, WORLD_W, worldPt, type XY } from "./plano.ts"
import { BARS, chairAt, CLIENT_SEATS, DANCE, DUCK, FILM, FIRE, HOUSE, isWater, itemSprite, linesOf, MACHINES, paintNeon, paintRoom, PANELS, pisadaEn, PLACES, POOL, ROCKETS, sceneOf, SCREEN, SEA, slideSprite, STAGE, STAGE_Z, TAPS, WALKERS, type Painted, type Scene, type Sprite } from "./room.ts"
import { PORTALS, roomAt, type RoomId, type Way } from "./salas.ts"
import type { Ruido } from "./ruidos.ts"
import { colorDe, comida, DURA, encendida, gesto, gorro, LUZ, pintaMota, suelta, tallaDe, thingsOf, thingSprite, type Mota, type Thing } from "./tocar.ts"
import { LITTER, PATIENCE, type Client, type Job } from "./trabajos.ts"
import { ancho, CAER, enPie, PISTAS, RODAR, SITIOS, tirar, TODOS, type Foto, type Tiro } from "./bolos.ts"
import { carril, paintTren, PISTA, TREN } from "./calle.ts"
import { DE_PIE } from "./pista.ts"
import { CABLE, face2, RIDE_ANGLE, rideAt, RIDES } from "./toboganes.ts"
import { DRINKS, EMOTES, PHRASES, specOf, type Look, type Member, type Score, type Spot, type Wire } from "./wire.ts"

export type Person = XY & {
  id: string; name: string; spec: AvatarSpec; house: boolean; path: XY[]; dir: Dir; moving: boolean; step: number
  dance: boolean; baile: number; drink: number; corona: boolean; emote: { text: string; born: number } | null; says: Array<{ text: string; born: number }>
  placed: boolean; fast: number; ring: number; busy: boolean
  /** Recorrido de tobogán: cuál y desde cuándo (segundos). */
  ride: { r: number; t: number } | null
  /** Se cae de la partida: cuándo empezó y dónde aparece después. */
  fall: { born: number; to: XY } | null
  /** Avance en El Pato y si está andando. */
  prog: number; run: boolean; still: number
  /** Su kart mientras dura la carrera, y hasta qué segundo está calculado. */
  kart: (Kart & { t: number }) | null
  /** Entrando o saliendo por una conexión. d: hacia dónde queda la puerta. */
  trip: { way: Way | "agua"; out: boolean; t: number; d: XY; i: number } | null
  /** Lo que le han hecho los objetos: tamaño, gorro, volar, voltereta, correr y estar chorreando. */
  talla: { k: number; born: number; until: number } | null; gorro: { k: number; until: number } | null; flota: { born: number; globo: boolean } | null; volt: number; corre: number; moja: number; /** Cuándo chutó y hasta cuándo celebra el gol. */ pie: number; gol: number
}
export type Hud = {
  kind: Kind; phase: Partida["phase"]; round: number; left: number; seats: Array<{ id: string; name: string; alive: boolean }>
  mine: boolean; alive: boolean; /** Se me ha cortado y se espera a que vuelva. */ corte: boolean; seated: boolean; free: number; champ: string | null; iWon: boolean; target: number; stat: string; held: boolean
  bots: boolean; humans: number; team: 0 | 1 | null; score: [number, number]
  /** Bolos: el marcador entero y lo que llevas tirado en este turno. */
  tanteo: Array<{ id: string; name: string; puntos: number; hecho: boolean }>; turno: number | null
  /** Apuntados a la siguiente, y si eres uno de ellos. */
  next: string[]; otra: boolean
}
export type WorldEvents = { /** Han tocado un cartel y hay noches anunciadas. */ onNoche: () => void; onHud: (hud: Hud) => void; onPerson: (id: string) => void; onNote: (text: string) => void; /** Lo que dice cada persona, para quien usa lector de pantalla. */ onSay: (name: string, text: string) => void; onMachine: (game: string) => void; onEvent: (e: Event) => void; onLift: (portal: number) => void; onGone: (portal: number) => void; onPanel: (what: "jobs" | "shop" | "desk") => void; /** Objeto que se usa con las manos: un teclado, una prueba o la foto. */ onOpen: (i: number, kind: string, what: NonNullable<Gracia["abre"]>) => void; onFind: (kind: string) => void; onRuido: (r: Ruido) => void; onNota: (kind: string, semis: number, n: number) => void; onZone: (n: number) => void; onTile: (x: number, y: number) => void; onJob: (what: "serve" | "miss" | "clean") => void; /** Alguien habla a tantas baldosas de distancia. */ onVoz: (id: string, text: string, lejos: number) => void; /** Avisos de oído de la partida en la que juegas. */ onAviso: (a: Aviso) => void; /** Cuánto tiene que apretar la música. */ onNivel: (n: Nivel) => void; onPaso: (p: NonNullable<ReturnType<typeof pisadaEn>>) => void; onSound: (kind: "gota" | "vuelta" | "ascensor" | "fin" | "stop" | "alert" | "music" | "win" | "out" | "sit" | "drink" | "splash" | "slide" | "kick" | "goal" | "tick" | "boom" | "fire" | "crash") => void }
/** Cómo se entra: por qué conexión, con qué en la mano y, si es la habitación de alguien, de quién. */
export type Arrival = { room: RoomId; via: number | null; drink?: number; greet?: boolean; owner?: string; casa?: Casa | null }
type Drawn = { depth: number; draw: () => void }
type Spark = XY & { vx: number; vy: number; color: string; born: number }

const SPEED = 3.6
const SWIM = 0.8
/** Los paseos largos se hacen corriendo. */
const gait = (steps: number) => (steps > 30 ? 2.6 : steps > 12 ? 1.75 : 1)
const SAY_MS = 6_500
/** Lo que se guarda el sitio en la partida a quien se le corta la conexión. */
export const VUELVE_MS = 12_000
/** Si una fase se pasa tanto de su hora sin noticias, se pregunta cómo va la sala; y otra vez cada poco. */
const TARDE_MS = 3_000, PREGUNTA_MS = 5_000
const PARTY = ["#d9ff6b", "#ff7ab8", "#6ad7ff", "#f2b533", "#b18cff"]
const seed = () => Math.floor(Math.random() * 1e9)
const TEAM = ["#3fb8ff", "#ff5fa8"]
export const TEAM_NAMES = ["Azul", "Rosa"]
const row = (n: number, at: (i: number) => XY) => Array.from({ length: n }, (_, i) => at(i))
/** Desde dónde miran quienes ya han caído. */
const OUT_SPOTS: Record<Kind, XY[]> = {
  silla: [{ x: 16, y: 13 }, { x: 16, y: 7 }, { x: 8, y: 12 }, { x: 8, y: 10 }, { x: 16, y: 11 }, { x: 16, y: 9 }, { x: 9, y: 14 }, { x: 11, y: 14 }],
  colores: row(8, (i) => ({ x: 28, y: 8 + i })), tiburon: row(8, (i) => ({ x: 14, y: 23 + i })), pato: row(8, (i) => ({ x: 11, y: 21 + i })),
  karts: row(8, (i) => ({ x: 46, y: 19 + i })), bomba: row(8, (i) => ({ x: 59, y: 3 + i })), pintura: row(8, (i) => ({ x: 58, y: 4 + i })), futbol: row(8, (i) => ({ x: 33 + i, y: 15 })), bolos: row(8, (i) => ({ x: 23 + i * 2, y: 106 })),
}
type Wish = { at: XY; do: "drink" | "ride" | "machine" | "fx" | "prize" | "portal" | "panel" | "tap" | "client" | "obj"; n: number }
/** En qué sala y sitio está cada paseante. Sale de la hora, así todas las pantallas coinciden. */
const STROLL_MS = 26_000
const STOPS: Array<XY & { room: RoomId }> = [...PLACES, ...RIDES.map((r) => r.ladder), { x: 54, y: 40 }, { x: 56, y: 42 }, { x: 46, y: 22 }, { x: 4, y: 10 }, { x: 5, y: 66 }].map(({ x, y }) => ({ x, y, room: roomAt(x, y)!.id })).filter((q) => !Object.values(ARENA).some((a) => inside(a, q.x, q.y)))
const strollTo = (i: number, slot: number) => STOPS[(Math.imul(slot * 31 + i * 977 + 7, 2654435761) >>> 9) % STOPS.length]!
/** Lo que dice la gente de la casa, sin repetir hasta que se acaba la lista. */
const dichas = new Map<string, string[]>()
const algo = (id: string) => { let quedan = dichas.get(id) ?? []; const todas = linesOf(id), ultima = quedan.at(-1); quedan = quedan.slice(0, -1); if (!quedan.length) quedan = todas.filter((l) => l !== ultima || todas.length < 2); const l = quedan.splice(Math.floor(Math.random() * quedan.length), 1)[0]!; dichas.set(id, [...quedan, l]); return l }
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!
/** Lo que tarda cada paso entre salas, en segundos: salir y llegar. */
const TRIP: Record<Way | "agua", [number, number]> = { puerta: [0.45, 0.45], senal: [0.45, 0.45], ascensor: [0.7, 0.5], barra: [0.8, 1], tubo: [0.6, 0.6], trampilla: [0.6, 0.9], metro: [0.7, 0.6], agua: [0.6, 1.4] }
/** Dónde y cómo aparece quien llega por una conexión. */
export const landingOf = (i: number) => { const p = PORTALS[i]!; return p.out ?? { room: p.room, x: p.x, y: p.y, land: p.way } }
const tileOf = (p: XY) => ({ x: Math.round(p.x), y: Math.round(p.y) })

export class HotelWorld {
  people = new Map<string, Person>()
  game: Partida = createPartida()
  ball: Ball = centre()
  score: Score = [0, 0]
  scene: Scene
  readonly room: RoomId
  /** Turno de trabajo en marcha en esta sala. */
  job: Job | null = null
  litter: XY[] = []
  clients: Client[] = []
  /** Decorando: qué objeto está señalado. */
  edit: { x: number; y: number; w: number; d: number; ok: boolean } | null = null
  editing = false
  paused = false
  muted = new Set<string>()
  cam = { x: 0, y: 0, k: 0, follow: true, set: false }
  reducedMotion = false
  send: (msg: Wire) => void = () => {}
  private hostId: string
  private online = false
  get linked() { return this.online }
  private readonly me: string
  private readonly on: WorldEvents
  private marker: (XY & { born: number }) | null = null
  private painted_: Painted | null = null
  private readonly owner: string | null
  private via: number | null
  private gone = false
  private nextClient = 0
  private filmId = -1
  private film = document.createElement("canvas")
  private filmAt = -1
  private paint = new Int8Array(ARENA.pintura.w * ARENA.pintura.d).fill(-1)
  private stroll = new Map<string, number>()
  private show: { born: number; n: number } | null = null
  private passedAt = 0
  private runAt = 0
  private runKey = ""
  private sparks: Spark[] = []
  private bots = new Map<string, { at: number; chair: number | null }>()
  private sent = -1
  private nextLine = 0
  private lastSay = 0
  private lastTap = 0
  private arranque = 0
  /** Lo que cuenta para tu marca: cuándo se dio la salida, rondas aguantadas y veces que te ha visto el pato. */
  private salida = 0
  private aguante = 0
  private pillado = 0
  /** Cómo de fuerte juegan los bots contra ti en este juego, de 0 a 2. */
  rival: (k: Kind) => number = () => 0
  private get nivelBots() { return this.game.bots && humans(this.game) < 2 && this.game.seats.some((s) => s.id === this.me) ? this.rival(this.game.kind) : 0 }
  private falla(id: string) { return Math.max(0.25, caracterDe(id).falla * FALLA[this.nivelBots]!) }
  private tarda(id: string, ms: number) { return ms * caracterDe(id).ritmo * PRISA[this.nivelBots]! }
  private marca(s: Partida, now: number): number | undefined {
    const i = s.seats.findIndex((p) => p.id === this.me)
    if (s.kind === "karts" || s.kind === "pato") return wonBy(s, this.me) ? Math.max(1, Math.round((now - this.salida) / 100)) : undefined
    return s.kind === "pintura" ? this.painted(this.me) : s.kind === "bolos" ? s.chairs[i] ?? 0 : s.kind === "futbol" ? s.chairs[teamOf(s, this.me) ?? 0] ?? 0 : this.aguante
  }
  private fugaAt = -1e9
  private greetAt = 0
  private hudKey = ""
  private wish: Wish | null = null
  private kickAt = 0
  private shot: { text: string; born: number } | null = null
  private said: { text: string; who: string } | null = null
  private splashes: Array<XY & { born: number }> = []
  private freeK = 0
  /** Los objetos de la sala, en el mismo orden en todas las pantallas, y cómo está cada uno. */
  things: Thing[] = []
  private index = new Map<object, number>()
  private objs = new Map<number, { n: number; born: number }>()
  private motas: Mota[] = []
  private dichos: Array<{ i: number; text: string; born: number }> = []
  private pisadas = new Set<number>()
  private bauAt = -1
  private bauOut: { i: number; born: number } | null = null
  /** Tipos de objeto que esta persona ya ha probado: los demás brillan de vez en cuando. */
  known: ReadonlySet<string> = new Set()

  constructor(me: { id: string; name: string; look: Look }, on: WorldEvents, arrival: Arrival) {
    this.me = me.id
    this.hostId = me.id
    this.on = on
    this.room = arrival.room
    this.owner = arrival.owner ?? null
    this.via = arrival.via
    this.scene = sceneOf(arrival.room, arrival.casa)
    this.furnish()
    const { rect, spawn } = this.scene.def
    for (const h of HOUSE) if (this.room !== "casa" && inside(rect, h.x, h.y)) this.people.set(h.id, { ...this.blank(h.id, h.name, specForName(h.name, h.id === "casa:Luitzmi" ? { acc: ["headphones"] } : h.id === "casa:Mono" ? { acc: ["vest"] } : {})), house: true, x: h.x, y: h.y, dir: h.dir, placed: true })
    if (this.room !== "casa") WALKERS.forEach((h, i) => {
      const slot = this.slot(i), at = strollTo(i, slot)
      this.stroll.set(h.id, slot)
      this.people.set(h.id, { ...this.blank(h.id, h.name, specForName(h.name)), house: true, x: at.x, y: at.y, placed: at.room === this.room })
    })
    const self: Person = { ...this.blank(me.id, me.name, specOf(me.look)), x: spawn.x, y: spawn.y, placed: true, drink: arrival.drink ?? 0 }
    this.people.set(me.id, self)
    if (arrival.via !== null) this.land(self, arrival.via)
    if (!arrival.greet || this.room !== "vestibulo") { this.greetAt = -1; this.nextLine = performance.now() + 9_000 }
    this.film.width = FILM_W; this.film.height = FILM_H
  }

  /** Aparece por una barra, un tubo, una puerta… */
  private land(p: Person, i: number) {
    const to = landingOf(i), door = this.scene.portals.find((q) => q.x === to.x && q.y === to.y)
    p.x = to.x; p.y = to.y; p.path = []; p.placed = true; p.ride = null
    p.trip = { way: to.land, out: false, t: 0, d: to.land === "tubo" ? { x: 0, y: -1 } : door ? this.toward(door) : { x: 0, y: 0 }, i }
    if (p.id === this.me && ["barra", "tubo", "agua", "trampilla"].includes(to.land)) this.on.onSound("slide")
  }
  private toward(q: { x: number; y: number; wall?: { side: string }; item?: XY }): XY { return q.item ? { x: q.item.x - q.x, y: q.item.y - q.y } : q.wall?.side === "left" ? { x: -1, y: 0 } : { x: 0, y: -1 } }
  /** Sale de la sala por esa conexión. */
  depart(i: number) {
    const q = this.scene.portals.find((v) => v.i === i), p = this.self
    if (!q || p.trip || this.gone) return
    this.leaveBy(p, i)
    this.send({ t: "dep", p: i })
    if (["barra", "tubo", "trampilla"].includes(q.way)) { this.on.onSound("slide"); this.on.onEvent({ e: "way", way: q.way }) }
  }
  private leaveBy(p: Person, i: number) { const q = PORTALS[i]!; if (p.id === this.me && q.way === "ascensor") this.on.onSound("ascensor"); p.path = []; p.dance = false; p.x = q.x; p.y = q.y; p.trip = { way: q.way, out: true, t: 0, d: this.toward(q), i } }
  private inRoom(x: number, y: number) { return inside(this.scene.def.rect, x, y) }
  private floorZ(x: number, y: number) { return inside(STAGE, x, y) ? STAGE_Z : this.scene.jump(x, y) ? 11 : 0 }

  /** Cambia la decoración: la propia al editar, o la que envía quien vive aquí. */
  setCasa(casa: Casa, tell = false) {
    this.scene = sceneOf("casa", casa)
    this.furnish()
    this.painted_ = null
    if (tell) this.send({ t: "casa", c: packCasa(casa) })
    for (const p of this.people.values()) if (p.placed && !p.trip && !isWalk(this.scene.grid, Math.round(p.x), Math.round(p.y))) { p.x = this.scene.def.rect.x + 1; p.y = this.scene.def.rect.y + 3; p.path = [] }
  }

  /** Cuenta los objetos de la sala. Los que siguen en su sitio conservan su estado. */
  private furnish() {
    const sig = (t: Thing) => `${t.kind}|${t.x}|${t.y}`, was = new Map([...this.objs].map(([i, v]) => [sig(this.things[i]!), v]))
    this.things = thingsOf(this.scene.items, this.scene.def.deco, this.scene.def.rect)
    this.index = new Map(this.things.map((t, i) => [(t.item ?? t.deco)!, i]))
    this.objs = new Map(this.things.flatMap((t, i) => { const v = was.get(sig(t)); return v ? [[i, v] as const] : [] }))
    this.dichos = []; this.bauOut = null
    this.bauAt = this.room === "casa" ? -1 : escondite(dayOf(), this.room, this.things.map((t) => t.kind))
  }

  private slot(i: number) { return Math.floor(Date.now() / STROLL_MS + i / WALKERS.length) }
  private blank(id: string, name: string, spec: AvatarSpec): Person {
    return { id, name, spec, house: false, x: 2, y: 14, path: [], dir: "se", moving: false, step: 0, dance: false, baile: 0, drink: 0, busy: false, ride: null, fall: null, prog: 0, run: false, still: 0, kart: null, trip: null, talla: null, gorro: null, flota: null, volt: 0, corre: 0, moja: 0, pie: 0, gol: 0, corona: false, emote: null, says: [], placed: false, fast: 1, ring: 0 }
  }

  get self() { return this.people.get(this.me)! }
  private get isHost() { return !this.corte && (!this.online || this.hostId === this.me) }
  /** A quién se le guarda el sitio, y hasta cuándo. */
  private vuelven = new Map<string, number>()
  /** Cuándo se me ha cortado a mí en plena partida; 0, no se ha cortado. */
  private corte = 0
  private preguntado = 0
  /** Hay más gente en esta partida: cortarse no es ganarla. */
  private get conGente() { return this.playing(this.me) && humans(this.game) > 1 && this.game.phase !== "win" }

  // ---------- gente ----------
  setMembers(members: Member[], host: string | null, echados: ReadonlySet<string> = new Set()) {
    this.online = true
    if (this.corte) { this.corte = 0; this.preguntado = 0; this.on.onNote("De vuelta") }
    const was = this.isHost
    this.hostId = host ?? this.me
    let fresh = false
    for (const m of members) {
      const p = this.people.get(m.id)
      if (p) { p.name = m.name; p.spec = specOf(m.look) } else { this.people.set(m.id, this.blank(m.id, m.name, specOf(m.look))); fresh = true }
    }
    for (const id of [...this.people.keys()]) {
      const p = this.people.get(id)!
      if (p.house || id === this.me) continue
      if (members.some((m) => m.id === id)) { this.vuelven.delete(id); continue }
      // un corte de un par de segundos no echa a nadie de la partida
      if (!echados.has(id) && this.playing(id) && this.game.phase !== "win") { if (!this.vuelven.has(id)) this.vuelven.set(id, performance.now() + VUELVE_MS); continue }
      this.seVa(id)
    }
    if (this.isHost && (fresh || !was)) window.setTimeout(() => { if (this.isHost) this.sendAll() }, 350)
  }

  private seVa(id: string) {
    this.vuelven.delete(id); this.people.delete(id)
    if (this.isHost) this.change(leavePartida(this.game, id))
  }
  /** Se acaba el plazo de quien no ha vuelto, o el mío. */
  private esperas(now: number) {
    for (const [id, fin] of this.vuelven) if (now > fin) this.seVa(id)
    if (this.corte && now - this.corte > VUELVE_MS) this.sinPartida("La conexión no ha vuelto. Esa partida no cuenta")
  }
  /** La partida se queda sin acabar: ni gana ni cobra nadie en esta pantalla. */
  private sinPartida(text: string) {
    this.corte = 0
    this.apply(createPartida())
    this.on.onNote(text)
    this.goSolo()
  }

  /** Sin conexión: la sala sigue con la gente de la casa. Con una partida a medias se espera un poco, por si vuelve. */
  goSolo() {
    this.online = false
    this.hostId = this.me
    if (this.corte) return
    if (this.conGente) { this.corte = performance.now(); this.vuelven.clear(); this.on.onNote("Se ha cortado. Te guardamos el sitio unos segundos"); this.hud(); return }
    this.vuelven.clear()
    for (const [id, p] of this.people) if (!p.house && id !== this.me) { this.people.delete(id); this.change(leavePartida(this.game, id)) }
  }

  /** Cerrar bien la conexión: quien se va a propósito no hace esperar a nadie. */
  despide() {
    if (!this.online || !this.playing(this.me)) return
    if (this.isHost) this.change(leavePartida(this.game, this.me)); else { this.send({ t: "off" }); this.game = leavePartida(this.game, this.me) }
  }
  setSelf(name: string, look: Look) { const p = this.self; p.name = name; p.spec = specOf(look) }
  announce() {
    // la primera vez se cuenta por dónde se ha entrado
    if (this.via !== null) { this.send({ t: "arr", p: this.via }); this.via = null }
    const p = this.self, end = p.path.at(-1) ?? tileOf(p); this.send({ t: "mv", fx: p.x, fy: p.y, ...end }); if (p.dance || p.drink || p.busy || p.corona) this.sendState()
  }
  private sendCasa() { if (this.owner === this.me && this.scene.casa) this.send({ t: "casa", c: packCasa(this.scene.casa) }) }
  private sendState() { this.send({ t: "st", dance: this.self.dance, b: this.self.baile, drink: this.self.drink, busy: this.self.busy, c: this.self.corona }) }
  private sendAll() {
    const spots: Spot[] = [...this.people.values()].filter((p) => !p.house && p.placed).map((p) => ({ id: p.id, ...(p.ride ? RIDES[p.ride.r]!.exit : p.path.at(-1) ?? tileOf(p)), dance: p.dance, b: p.baile, drink: p.drink, busy: p.busy, c: p.corona }))
    this.send({ t: "w", p: spots, s: this.game, b: this.ball, sc: this.score, o: [...this.objs].filter(([i, v]) => v.n && GRACIAS[this.things[i]!.kind]?.estados).map(([i, v]) => [i, v.n]) })
  }

  receive(from: string, msg: Wire) {
    const p = this.people.get(from)
    if (!p || p.house) return
    const host = from === this.hostId
    switch (msg.t) {
      case "hola": if (this.isHost) this.sendAll(); this.sendCasa(); break
      case "dep": if (PORTALS[msg.p]!.room === this.room && p.placed) { this.leaveBy(p, msg.p); p.trip!.i = -1 } break
      case "arr": if (landingOf(msg.p).room === this.room) this.land(p, msg.p); break
      case "casa": { const c = from === this.owner && this.room === "casa" ? parseCasa(msg.c) : null; if (c) this.setCasa(c); break }
      case "mv":
        if (this.steered(from) || !this.inRoom(msg.x, msg.y) || !this.inRoom(Math.round(msg.fx), Math.round(msg.fy))) break
        p.ride = null
        if (!p.placed || Math.hypot(p.x - msg.fx, p.y - msg.fy) > 2.5) { p.x = msg.fx; p.y = msg.fy; p.placed = true }
        p.dance = false
        this.route(p, msg)
        break
      case "st": p.dance = msg.dance; p.baile = msg.b ?? 0; p.drink = msg.drink; p.busy = msg.busy; p.corona = msg.c === true; break
      case "ph": this.say(p, PHRASES[msg.i]!); break
      case "em": if (!this.muted.has(from)) p.emote = { text: EMOTES[msg.i]!, born: performance.now() }; break
      case "in": if (this.isHost && this.scene.def.kinds.includes(msg.k)) this.change(joinPartida(openPartida(this.game, msg.k, seed(), msg.b), from, p.name)); break
      case "nx": if (this.isHost) this.change(nextPartida(this.game, from, p.name, msg.on)); break
      case "off": if (this.isHost) this.change(leavePartida(this.game, from)); break
      case "go": if (this.isHost && this.playing(from)) this.change(startPartida(this.game, sortea(this.game.seed))); break
      case "obj": if (p.placed && this.valid(msg.i, msg.n)) this.use(msg.i, msg.n, p); break
      case "bola": {
        // en partida solo vale tu pista (o la de un bot, si lo dice la anfitriona) y con los bolos que de verdad quedaban
        const seat = running(this.game) && this.game.kind === "bolos" ? this.game.seats[msg.l] : null
        if (running(this.game) && this.game.kind === "bolos" && !(seat && (seat.id === from || (host && seat.bot)))) break
        this.bola(msg.l, msg, msg.q, seat?.id ?? from, false)
        break
      }
      case "sit": if (this.isHost) this.change(claimChair(this.game, from, msg.c)); break
      case "ride": if (!this.steered(from)) this.board(p, msg.r); break
      case "run":
        if (!this.playing(from)) break
        p.run = msg.on; p.still = performance.now()
        if (p.kart) { const k = p.kart; k.on = msg.on; k.v = msg.v; if (Math.abs(k.p - msg.p) > 0.6) k.p = msg.p } else p.prog = msg.p
        break
      case "fx": this.launch(); break
      case "botrun": { const b = this.people.get(msg.id); if (host && b?.house && this.playing(msg.id)) { b.run = msg.on; b.prog = msg.p } break }
      // se comprueba con lo que la anfitriona ha visto avanzar
      case "meta": if (this.isHost && this.game.phase === "music" && p.prog > (this.game.kind === "karts" ? KART_GOAL - 9 : PATO_LEN - 1.6)) this.change(raceWin(this.game, from)); break
      case "back": { const b = this.people.get(msg.id); if (host && b) this.caught(b); break }
      case "kick": if (host || Math.hypot(p.x + 0.5 - msg.b.x, p.y + 0.5 - msg.b.y) < 3) { this.ball = msg.b; this.shotBy = teamOf(this.game, from); this.chutan(); this.on.onSound("kick") } break
      case "gol": if (host) this.goal(msg.w, msg.s); break
      case "bot": { const b = this.people.get(msg.id); if (host && b?.house && this.playing(msg.id)) this.route(b, msg); break }
      case "g": if (host && !this.isHost) this.apply(msg.s); break
      case "w":
        if (!host || this.isHost) break
        for (const s of msg.p) {
          const q = this.people.get(s.id)
          if (!q || q.house || s.id === this.me) continue
          q.dance = s.dance; q.baile = s.b ?? 0; q.drink = s.drink; q.busy = s.busy; q.corona = s.c === true
          if (!q.placed || (!q.path.length && !q.ride && !q.fall && !this.steered(s.id) && Math.hypot(q.x - s.x, q.y - s.y) > 1)) { q.x = s.x; q.y = s.y; q.path = []; q.placed = true }
        }
        this.ball = msg.b; this.score = msg.sc
        for (const [i, n] of msg.o) if (GRACIAS[this.things[i]?.kind ?? ""]?.estados && this.valid(i, n)) { this.objs.set(i, { n, born: -1e9 }); if (this.things[i]!.kind === "jukebox") this.on.onZone(n) }
        this.apply(msg.s)
    }
  }

  // ---------- lo que hace quien juega ----------
  /** Lo que escribes. Al resto se lo reparte el servidor. */
  chat(text: string) { this.say(this.self, text) }
  /** Luitzmi viene a presentar La Hora DANZ: entra por la puerta, dice lo suyo y, con null, se marcha. */
  presenta(text: string | null) {
    const id = "casa:Luitzmi", door = this.scene.portals[0], { spawn } = this.scene.def
    // en el club ya está en su cabina
    const vive = inside(this.scene.def.rect, HOUSE[0]!.x, HOUSE[0]!.y)
    let p = this.people.get(id)
    if (text === null) { if (p && !vive && door) { this.leaving.add(id); this.route(p, door) } return }
    if (!p && door) {
      p = { ...this.blank(id, "Luitzmi", specForName("Luitzmi", { acc: ["headphones"] })), house: true, x: door.x, y: door.y, placed: true }
      p.trip = { way: "puerta", out: false, t: 0, d: this.toward(door), i: -1 }
      this.people.set(id, p)
      const sitio = [[2, 1], [1, 2], [2, 2], [1, 1], [0, 2], [2, 0]].map(([x, y]) => ({ x: spawn.x + x!, y: spawn.y + y! })).find((q) => findPath(this.scene.grid, door, q).length)
      if (sitio) this.route(p, sitio)
    }
    if (p) this.say(p, text)
  }
  /** Lo que escribe otra persona, ya firmado por el servidor. */
  hear(id: string, text: string) { const p = this.people.get(id); if (p && !p.house) this.say(p, text) }
  phrase(i: number) { this.say(this.self, PHRASES[i]!); this.send({ t: "ph", i }) }
  emote(i: number) { this.self.emote = { text: EMOTES[i]!, born: performance.now() }; this.send({ t: "em", i }) }
  baila(n: number) { const p = this.self; p.baile = n; if (p.dance) this.sendState(); else this.toggleDance() }
  toggleDance() {
    const p = this.self
    if ((running(this.game) && this.playing(this.me)) || p.ride) return
    p.dance = !p.dance
    if (p.dance) p.path = []
    this.announce()
    this.sendState()
  }
  play(kind: Kind, bots = false) { if (this.isHost) this.change(joinPartida(openPartida(this.game, kind, seed(), bots), this.me, this.self.name)); else this.send({ t: "in", k: kind, b: bots }) }
  quit() { if (this.corte) this.sinPartida("Has dejado la partida"); else if (this.isHost) this.change(leavePartida(this.game, this.me)); else this.send({ t: "off" }) }
  /** Repetir, o apuntarse a la siguiente si ahora no se juega. */
  again(on: boolean) { if (this.isHost) this.change(nextPartida(this.game, this.me, this.self.name, on)); else this.send({ t: "nx", on }) }
  startNow() { if (humans(this.game) < 2 && !this.game.bots) return; if (this.isHost) this.change(startPartida(this.game, sortea(this.game.seed))); else this.send({ t: "go" }) }

  /** El Pato: se anda mientras se aprieta. */
  setRun(on: boolean) {
    const p = this.self
    const { kind, phase } = this.game
    if (on && !(((kind === "pato" && phase === "stop") || (["pato", "karts"].includes(kind) && phase === "music")) && this.playing(this.me))) return
    if (p.run === on) return
    p.run = on
    // el kart avisa cada poco, no a cada toque: ver drive()
    if (p.kart) p.kart.on = on
    else this.send({ t: "run", on, p: Math.min(PATO_LEN, p.prog), v: 0 })
  }
  /** Cada pista: los bolos en pie y la bola que va rodando. */
  pistas: Array<{ en: number; rueda: { t: Tiro; antes: number; fotos: Foto[]; born: number } | null; desde: number }> = Array.from({ length: PISTAS }, () => ({ en: TODOS, rueda: null, desde: 0 }))
  /** Alguien tira. Todas las pantallas calculan lo mismo; los puntos los apunta la anfitriona. */
  bola(l: number, t: Tiro, en: number, who = this.me, tell = true) {
    const pista = this.pistas[l]
    if (!pista) return
    const { queda, caen, fotos } = tirar(t, en), now = performance.now(), p = this.people.get(who), pleno = caen === 10
    pista.en = queda; pista.desde = now + RODAR + CAER; pista.rueda = { t: { x: t.x, a: t.a }, antes: en, fotos, born: now }
    if (who === this.me && pleno) this.on.onEvent({ e: "strike" })
    if (tell) this.send({ t: "bola", l, x: t.x, a: t.a, q: en })
    if (p && who !== this.me) window.setTimeout(() => { p.emote = { text: pleno ? "🎳" : caen ? "👏" : "😱", born: performance.now() }; if (this.room === "bolera") this.on.onSound("kick") }, RODAR)
    const seat = this.game.seats.find((s) => s.id === who)
    if (this.isHost && this.game.kind === "bolos" && seat && enPie(en) === 10 - (seat.chair ?? 0)) this.change(tiroBolos(this.game, who, caen))
  }
  /** Mientras juega en una recreativa, la sala lo sabe. */
  setBusy(on: boolean) { this.self.busy = on; this.sendState() }

  private say(p: Person, text: string) {
    if (this.muted.has(p.id)) return
    if (inside(STAGE, Math.round(p.x), Math.round(p.y))) this.said = { text, who: p.name }
    const now = performance.now()
    p.says = [...p.says.filter((s) => now - s.born < SAY_MS), { text, born: now }].slice(-2)
    this.lastSay = now
    this.on.onVoz(p.id, text, Math.hypot(this.self.x - p.x, this.self.y - p.y))
    if (!p.house) this.on.onSay(p.name, text)
  }

  private route(p: Person, to: XY) { p.path = findPath(this.scene.grid, tileOf(p), to); p.fast = gait(p.path.length) }
  /** Llega a tiempo aunque venga de la otra punta. */
  private hurry(p: Person, to: XY, seconds: number) { p.ride = null; p.fall = null; this.route(p, to); p.fast = Math.max(p.fast, p.path.length / (SPEED * seconds)) }
  private board(p: Person, r: number) { const at = RIDES[r]!.ladder; p.x = at.x; p.y = at.y; p.path = []; p.dance = false; p.ride = { r, t: 0 }; p.placed = true; if (p.id === this.me) { this.on.onSound("slide"); this.on.onEvent({ e: "ride", r }) } }
  /** La partida lleva a esta persona: sus paseos no cuentan. */
  private steered(id: string) { const g = this.game; return this.playing(id) && ((g.kind === "silla" && g.phase === "music") || (g.kind === "pato" && ["music", "stop"].includes(g.phase)) || (g.kind === "karts" && ["music", "win"].includes(g.phase))) }
  private playing(id: string) { return this.game.phase !== "idle" && this.game.seats.some((s) => s.id === id && s.alive) }
  private taken(x: number, y: number) {
    return [...this.people.values()].some((p) => { if (p.id === this.me) return false; const e = p.path.at(-1) ?? tileOf(p); return e.x === x && e.y === y })
  }

  walk(x: number, y: number) {
    const p = this.self
    if (p.ride || p.fall || p.trip || this.gone) return
    p.dance = false
    this.wish = null
    this.rumbo = null
    this.route(p, { x, y })
    this.cam.follow = true
    const end = p.path.at(-1)
    if (end) this.marker = { ...end, born: performance.now() }
    this.announce()
  }

  tap(sx: number, sy: number, scale: number) {
    const now = performance.now()
    if (now - this.lastTap < 180) return
    this.lastTap = now
    const lx = (sx - this.cam.x) / scale, ly = (sy - this.cam.y) / scale
    const o = ORIGIN
    const tx = Math.floor(((lx - o.x) / 16 + (ly - o.y) / 8) / 2), ty = Math.floor(((ly - o.y) / 8 - (lx - o.x) / 16) / 2)
    if (this.self.ride || this.self.fall || this.self.trip || this.gone) return
    const { rect } = this.scene.def
    if (this.editing) {
      const c = worldPt(rect.x, rect.y), u = lx - c.x
      if (tx >= rect.x && ty >= rect.y) this.on.onTile(tx - rect.x, ty - rect.y); else if (u < 0) this.on.onTile(-1, Math.floor(-u / 16)); else this.on.onTile(Math.floor(u / 16), -1)
      return
    }
    const inGame = this.playing(this.me) && !["lobby", "win"].includes(this.game.phase)
    if (inGame) {
      if (this.game.kind === "silla") this.tapChair(tx, ty)
      else if (this.game.kind !== "pato" && this.game.kind !== "karts" && this.game.kind !== "bolos" && this.game.phase !== "out") {
        // dentro de la zona se va a la baldosa tocada, aunque ya haya alguien
        const a = ARENA[this.game.kind]
        this.walk(Math.max(a.x, Math.min(a.x + a.w - 1, tx)), Math.max(a.y, Math.min(a.y + a.d - 1, ty)))
      }
      return
    }
    // la persona de delante gana el toque
    const hit = [...this.people.values()].filter((p) => p.id !== this.me && p.placed && !p.trip).sort((a, b) => b.x + b.y - a.x - a.y).find((p) => {
      const at = worldPt(p.x + 0.5, p.y + 0.5, p.moving ? 0 : this.scene.seatLift(Math.round(p.x), Math.round(p.y)))
      return Math.abs(lx - at.x) <= 9 && ly <= at.y + 2 && ly >= at.y - (p.spec.dog ? 24 : 40)
    })
    if (hit?.id.startsWith("cliente:")) { const n = Number(hit.id.slice(8)), at = this.beside(hit); if (at) this.go(at, "client", n); return }
    if (hit?.id === "casa:Alpi" || hit?.id === "casa:Juanfran") { this.say(hit, algo(hit.id)); const k = PANELS.findIndex((q) => q.what === (hit.id === "casa:Alpi" ? "shop" : "desk")); return this.go(PANELS[k]!.from, "panel", k) }
    if (hit?.house && !BARS.some((b) => b.who === hit.id)) { this.say(hit, algo(hit.id)); return }
    if (hit && !hit.house) { this.on.onPerson(hit.id); return }
    const thing = this.thingAt(lx, ly, tx, ty)
    if (thing >= 0) return this.reach(thing, tx, ty)
    const bar = BARS.findIndex((b) => this.inRoom(b.area.x, b.area.y) && ((b.who !== null && b.who === hit?.id) || inside(b.area, tx, ty)))
    if (bar >= 0) { const { front } = BARS[bar]!; return this.go(front.find((q) => !this.taken(q.x, q.y)) ?? front[0]!, "drink", bar) }
    const near = (x: number, y: number, z: number, r: number) => { const q = worldPt(x + 0.5, y + 0.5, z); return Math.hypot(lx - q.x, ly - q.y) < r }
    const tap = TAPS.findIndex((q) => this.inRoom(q.x, q.y) && ((tx === q.x && ty === q.y) || near(q.x, q.y, 28, 15)))
    if (tap >= 0) return this.go({ x: TAPS[tap]!.x, y: 61 }, "tap", tap)
    const panel = PANELS.findIndex((q) => this.inRoom(q.x, q.y) && (inside(q, tx, ty) || (q.what === "jobs" && near(q.x + 1, q.y, 32, 28))))
    if (panel >= 0) return this.go(PANELS[panel]!.from, "panel", panel)
    const door = this.scene.portals.find((q) => {
      if (!q.wall) return (tx === q.item!.x && ty === q.item!.y) || near(q.item!.x, q.item!.y, 26, q.way === "senal" ? 18 : 24)
      const c = worldPt(rect.x, rect.y), a = q.wall.side === "right" ? (lx - c.x) / 16 : (c.x - lx) / 16, base = c.y + a * 8
      return a > q.wall.along - 0.25 && a < q.wall.along + 1.25 && ly < base + 3 && ly > base - 72
    })
    if (door) return this.go(door, "portal", door.i)
    const ride = RIDES.findIndex((r) => this.inRoom(r.ladder.x, r.ladder.y) && ((tx === r.ladder.x && ty === r.ladder.y) || (r.spot && near(r.spot.x, r.spot.y, r.spot.z, r.spot.r)) || r.cells.some((c) => near(c.x, c.y, (c.z0 + c.z1) / 2, 15) || (c === r.cells[0] && Math.abs(lx - worldPt(c.x + 0.5, c.y + 0.5).x) < 16 && ly < worldPt(c.x + 0.5, c.y + 1).y && ly > worldPt(c.x, c.y, r.top + 40).y))))
    if (ride >= 0) return this.go(RIDES[ride]!.ladder, "ride", ride)
    const machine = MACHINES.findIndex((m) => this.inRoom(m.x, m.y) && ((tx === m.x && ty <= 1) || near(m.x, m.y, 28, 26)))
    if (machine >= 0) return this.go({ x: MACHINES[machine]!.x, y: 1 }, "machine", machine)
    if (this.room === "playa" && ((tx === ROCKETS.x && ty === ROCKETS.y) || near(ROCKETS.x, ROCKETS.y, 14, 15))) return this.go({ x: ROCKETS.x, y: ROCKETS.y + 1 }, "fx", 0)
    if (this.room === "feria" && ((tx === PRIZE.x && ty === PRIZE.y) || near(PRIZE.x, PRIZE.y, 14, 10))) return this.go(PRIZE, "prize", 0)
    if (!inside({ x: rect.x - 1, y: rect.y - 1, w: rect.w + 2, d: rect.d + 2 }, tx, ty)) return
    if (running(this.game) && inside(ARENA[this.game.kind], tx, ty)) { this.on.onNote("Hay partida: mira desde fuera"); return }
    let goal = { x: tx, y: ty }
    if (!isWalk(this.scene.grid, tx, ty) || this.taken(tx, ty)) {
      // el sitio libre más cercano al toque
      let best = Infinity
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const c = { x: tx + dx, y: ty + dy }, d = Math.hypot(dx, dy)
        if (d < best && isWalk(this.scene.grid, c.x, c.y) && !this.taken(c.x, c.y)) { best = d; goal = c }
      }
    }
    this.walk(goal.x, goal.y)
  }

  /** Jugando, el dedo dirige: la persona corre hacia donde se arrastra. */
  steer(sx: number, sy: number, scale: number): boolean {
    const { kind, phase } = this.game
    if (!["bomba", "pintura", "futbol", "colores", "tiburon"].includes(kind) || (phase !== "music" && !(phase === "stop" && (kind === "colores" || kind === "tiburon"))) || !this.playing(this.me)) return false
    const o = ORIGIN, lx = (sx - this.cam.x) / scale, ly = (sy - this.cam.y) / scale, a = ARENA[kind], now = performance.now()
    const x = Math.max(a.x, Math.min(a.x + a.w - 1, Math.floor(((lx - o.x) / 16 + (ly - o.y) / 8) / 2))), y = Math.max(a.y, Math.min(a.y + a.d - 1, Math.floor(((ly - o.y) / 8 - (lx - o.x) / 16) / 2)))
    this.rumbo = { x, y, hasta: now + 400 }
    this.sigue(now)
    return true
  }
  private steerAt = 0
  /** Adónde apunta el dedo. En un gesto rápido, lo último que se señaló también cuenta. */
  private rumbo: (XY & { hasta: number }) | null = null
  private sigue(now: number) {
    const r = this.rumbo
    if (!r || now - this.steerAt <= 130) return
    this.rumbo = null
    const end = this.self.path.at(-1) ?? tileOf(this.self)
    if (now < r.hasta && this.playing(this.me) && ["music", "stop"].includes(this.game.phase) && (end.x !== r.x || end.y !== r.y)) { this.steerAt = now; this.walk(r.x, r.y) }
  }
  /** Chut a puerta, con el balón cerca. Cuanto más lejos de la portería, menos puntería. */
  /** Un paso con las flechas, según se ve la sala: arriba es arriba en la pantalla. */
  paso(dx: number, dy: number) {
    const p = this.self, g = this.game
    if (p.ride || p.fall || p.trip || this.gone || p.path.length > 1) return
    const jugando = this.playing(this.me) && !["lobby", "win"].includes(g.phase)
    if (jugando && (!["colores", "tiburon", "bomba", "pintura", "futbol"].includes(g.kind) || g.phase === "out" || g.phase === "ready")) return
    const a = jugando ? ARENA[g.kind] : null, t = p.path.at(-1) ?? tileOf(p), ok = (x: number, y: number) => isWalk(this.scene.grid, x, y) && (a ? inside(a, x, y) : !this.taken(x, y) && !(running(g) && inside(ARENA[g.kind], x, y)))
    const x = t.x + dx, y = t.y + dy
    const at = ok(x, y) && ok(x, t.y) && ok(t.x, y) ? { x, y } : ok(x, t.y) ? { x, y: t.y } : ok(t.x, y) ? { x: t.x, y } : null
    if (at) this.walk(at.x, at.y)
  }
  /** Lo que se puede usar más cerca de donde estás, para quien no toca la pantalla. */
  cerca(): { name: string; usa: () => void } | null {
    const me = tileOf(this.self), g = this.game
    if (this.self.ride || this.self.fall || this.self.trip || this.gone) return null
    if (this.playing(this.me) && !["lobby", "win"].includes(g.phase)) {
      const c = g.kind === "silla" && g.phase === "stop" ? freeChairs(g).map((n) => CHAIR_TILES[n]!).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0] : null
      return c ? { name: "Silla libre", usa: () => this.tapChair(c.x, c.y) } : null
    }
    const list: Array<{ d: number; name: string; usa: () => void }> = []
    const pon = (x: number, y: number, name: string, usa: () => void) => { const d = Math.hypot(x - me.x, y - me.y); if (d <= 3) list.push({ d, name, usa }) }
    this.things.forEach((t, i) => { const a = t.at, x = Math.max(a.x, Math.min(a.x + a.w - 1, me.x)), y = Math.max(a.y, Math.min(a.y + a.d - 1, me.y)), gr = GRACIAS[t.kind]; if (gr) pon(x, y, gr.name, () => this.reach(i, x, y)) })
    this.scene.portals.forEach((q) => pon(q.x, q.y, q.name, () => this.go(q, "portal", q.i)))
    PANELS.forEach((q, i) => { if (this.inRoom(q.x, q.y)) pon(q.from.x, q.from.y, q.what === "jobs" ? "Tablón de trabajos" : q.what === "shop" ? "Mostrador de la tienda" : "Recepción", () => this.go(q.from, "panel", i)) })
    BARS.forEach((b, i) => { if (this.inRoom(b.area.x, b.area.y)) b.front.forEach((q) => pon(q.x, q.y, "Barra", () => this.go(q, "drink", i))) })
    RIDES.forEach((r, i) => { if (this.inRoom(r.ladder.x, r.ladder.y)) pon(r.ladder.x, r.ladder.y, r.name, () => this.subir(i)) })
    MACHINES.forEach((m, i) => { if (this.inRoom(m.x, m.y)) pon(m.x, 1, "Máquina recreativa", () => this.go({ x: m.x, y: 1 }, "machine", i)) })
    return list.sort((a, b) => a.d - b.d)[0] ?? null
  }
  shoot() {
    const g = this.game, me = this.self, team = teamOf(g, this.me)
    if (g.kind !== "futbol" || g.phase !== "music" || team === null || !this.playing(this.me)) return
    if (Math.hypot(me.x + 0.5 - this.ball.x, me.y + 0.5 - this.ball.y) > 1.7) { this.on.onNote("Acércate más al balón"); return }
    this.kickAt = performance.now()
    this.self.pie = this.kickAt
    this.ball = shootAt(this.ball, team, (Math.random() - 0.5) * (1.2 + 0.55 * Math.abs((team === 0 ? PITCH.x + PITCH.w : PITCH.x) - this.ball.x)))
    this.shotBy = team
    this.send({ t: "kick", b: this.ball })
    this.on.onSound("kick")
  }
  private beside(p: XY): XY | null { return [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1]].map(([x, y]) => ({ x: Math.round(p.x) + x!, y: Math.round(p.y) + y! })).filter((q) => isWalk(this.scene.grid, q.x, q.y) && !this.scene.seatDir(q.x, q.y)).sort((a, b) => Math.hypot(a.x - this.self.x, a.y - this.self.y) - Math.hypot(b.x - this.self.x, b.y - this.self.y))[0] ?? null }

  // ---------- tocar los objetos ----------
  /** Qué objeto hay bajo el dedo: se mira el dibujo, no la baldosa. Lo de delante, primero. */
  private thingAt(lx: number, ly: number, tx: number, ty: number): number {
    const now = performance.now(), list = [
      ...this.things.map((t, i) => ({ i, t, depth: t.depth })),
      ...this.scene.items.filter((it) => OFICIO.has(it.kind) && it.kind !== "suelo").map((item) => ({ i: -1, t: { kind: item.kind, item, x: item.x, y: item.y, tint: item.tint } as Thing, depth: item.x + item.y })),
    ].sort((a, b) => b.depth - a.depth)
    const arena = running(this.game) ? ARENA[this.game.kind] : null, me = tileOf(this.self)
    const hit = (r: number) => list.find(({ i, t }) => {
      if (arena && inside(arena, t.x, t.y)) return false
      // por una alfombra se anda: solo salta la primera vez o si ya estás encima
      if (t.item?.flat && (r > 0 || (this.pisadas.has(i) && (me.x !== tx || me.y !== ty)))) return false
      const s = thingSprite(t, i, this.stateOf(i), now, 0), at = worldPt(t.x, t.y), x = lx - at.x + s.ox, y = ly - at.y + s.oy, m = maskOf(s)
      if (x < m.x0 - r || x > m.x1 + r || y < m.y0 - r || y > m.y1 + r) return false
      return r ? [[r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => m.on(x + a!, y + b!)) : m.on(x, y)
    })
    return (hit(0) ?? hit(4))?.i ?? -1
  }
  private stateOf(i: number) {
    // con carrera, el semáforo da la salida: rojo, ámbar y verde
    if (this.game.kind === "karts" && running(this.game) && this.things[i]?.kind === "semaforo") return this.game.phase !== "ready" ? 2 : this.game.t < TIMES.ready * 0.6 ? 0 : 1
    return this.objs.get(i)?.n ?? 0
  }
  /** Quien está más cerca del balón mueve la pierna. */
  private chutan() {
    let best: Person | null = null, d = 1.9
    for (const p of this.people.values()) { const k = Math.hypot(p.x + 0.5 - this.ball.x, p.y + 0.5 - this.ball.y); if (p.placed && k < d) { d = k; best = p } }
    if (best) best.pie = performance.now()
  }
  /** Se acerca lo justo para tocarlo; los asientos, sentándose. */
  private reach(i: number, tx: number, ty: number) {
    const t = this.things[i]!, a = t.at, me = tileOf(this.self), free = (x: number, y: number) => isWalk(this.scene.grid, x, y) && !this.taken(x, y)
    const cells = Array.from({ length: a.w * a.d }, (_, k) => ({ x: a.x + (k % a.w), y: a.y + Math.floor(k / a.w) })), far = (q: XY) => Math.hypot(q.x - me.x, q.y - me.y)
    if (t.item && (t.item.flat || t.item.seat || this.scene.jump(a.x, a.y))) {
      const at = cells.filter((q) => free(q.x, q.y)).sort((p, q) => Math.hypot(p.x - tx, p.y - ty) - Math.hypot(q.x - tx, q.y - ty) || far(p) - far(q))[0]
      if (at) return this.go(at, "obj", i)
    }
    for (let r = 1; r <= 5; r++) {
      const ring: XY[] = []
      for (let y = a.y - r; y < a.y + a.d + r; y++) for (let x = a.x - r; x < a.x + a.w + r; x++) if (free(x, y) && ((x === me.x && y === me.y) || !this.scene.seatDir(x, y))) ring.push({ x, y })
      const at = ring.sort((p, q) => far(p) - far(q)).slice(0, 10).find((q) => far(q) === 0 || findPath(this.scene.grid, me, q).length)
      if (at) return this.go(at, "obj", i)
    }
  }
  /** La persona de esta pantalla usa un objeto. Con n, el resultado ya viene decidido por la prueba o el teclado. */
  touch(i: number, n?: number) {
    const t = this.things[i], gr = t && GRACIAS[t.kind], now = performance.now()
    if (!t || !gr || (n === undefined && now - this.touchedAt < 260)) return
    this.touchedAt = now
    const me = this.self, seated = this.scene.seatDir(Math.round(me.x), Math.round(me.y))
    if (!seated) me.dir = dirFromDelta(t.at.x + (t.at.w - 1) / 2 - (t.deco?.side === "left" ? 1 : 0) - me.x, t.at.y + (t.at.d - 1) / 2 - (t.deco?.side === "right" ? 1 : 0) - me.y, me.dir)
    if (gr.abre === "maquina") { this.on.onFind(t.kind); this.on.onMachine("drop"); return }
    // la nota va antes que lo que haga el objeto: la última está en un piano
    const nota = n === undefined ? NOTAS_207[this.pista] : undefined
    if (nota && nota.kind === t.kind && nota.room === this.room) { this.burst(me); this.on.onSound("win"); this.on.onFind(t.kind); this.on.onNote(nota.dice); this.on.onEvent({ e: "pista", n: this.pista }); return }
    if ((gr.abre === "notas" || gr.abre === "pulso" || gr.abre === "bolos") && n === undefined) { this.on.onOpen(i, t.kind, gr.abre); return }
    let v = n ?? siguiente(gr, this.stateOf(i), Math.random())
    // quien busca a Luismi oye primero lo que este objeto sabe de él
    const rastro = n === undefined && this.luismi.includes(t.kind) ? gr.dice!.findIndex((d) => d.includes("Luismi")) : -1
    if (rastro >= 0) v = rastro
    else
    // dos veces seguidas la misma frase no tiene gracia
    if (n === undefined && !gr.estados && gr.dice && gr.dice.length > 1 && this.objs.has(i) && v % gr.dice.length === this.stateOf(i) % gr.dice.length) v = v ? v - 1 : 1
    this.use(i, v, me)
    // en la foto se sale de cara
    if (gr.abre === "foto") { me.dir = me.dir === "nw" || me.dir === "sw" ? "sw" : "se"; me.dance = false; this.posa = now + 700 }
    if (gr.abre === "foto") this.on.onOpen(i, t.kind, "foto")
    // las notas van más deprisa que la red: viajan las que caben
    if (gr.abre !== "notas" || now - this.noteAt > 230) { this.noteAt = now; this.send({ t: "obj", i, n: v }) }
    this.on.onFind(t.kind)
    if (t.kind === "cartelera" && this.noches.length) this.on.onNoche()
    if (gr.abre === "pulso" && v >= 10) this.on.onEvent({ e: "pleno", id: t.kind })
    if (i === this.bauAt) this.on.onEvent({ e: "bau", id: this.room })
  }
  private touchedAt = 0
  /** Por qué nota de la llave de la 207 vas; −1, ya la tienes. */
  pista = -1
  /** Los objetos que aún no han contado lo que saben de Luismi. */
  luismi: readonly string[] = []
  /** Las próximas noches de verdad, para los carteles. */
  noches: string[] = []
  private noteAt = 0
  private valid(i: number, n: number) { const gr = GRACIAS[this.things[i]?.kind ?? ""]; return Boolean(gr) && n < (gr!.estados ?? (gr!.abre === "pulso" ? 11 : gr!.abre === "notas" ? NOTAS : 60)) }
  /** Lo que pasa en todas las pantallas cuando alguien usa un objeto. */
  private use(i: number, n: number, by: Person) {
    const t = this.things[i]!, gr = GRACIAS[t.kind]!, now = performance.now(), on = activa(t.kind, gr, n), near = by.id === this.me || Math.hypot(this.self.x - t.at.x, this.self.y - t.at.y) < 11
    this.objs.set(i, { n, born: now }); this.pisadas.add(i)
    const top = this.topOf(i)
    if (gr.abre === "notas") { this.motas.push(...suelta("notas", top.x, top.y, now, true).slice(0, 1)); if (near) this.on.onNota(t.kind, ESCALA[n]!, n); return }
    if (gr.echa && on) this.motas.push(...suelta(gr.echa, top.x, top.y + 8, now, this.reducedMotion))
    if (near) this.on.onRuido(gr.ruido)
    const text = t.kind === "cartelera" && this.noches.length && (n + i) % 2 ? this.noches[(n >> 1) % this.noches.length]! : frase(t.kind, gr, n)
    if (text) this.dichos = [...this.dichos.filter((d) => d.i !== i), { i, text, born: now }].slice(-6)
    if (gr.abre === "pulso" && n >= 10) this.burst({ x: t.at.x, y: t.at.y })
    if (t.kind === "jukebox") this.on.onZone(n)
    if (gr.don && on) this.give(by, gr.don, t.kind, n, now)
    if (i === this.bauAt) { this.bauOut = { i, born: now }; this.dichos = [...this.dichos.filter((d) => d.i !== i), { i, text: `Bau: ${pick(DICE_BAU)}`, born: now }] }
  }
  private give(p: Person, don: Don, kind: string, n: number, now: number) {
    switch (don.t) {
      case "toma": p.drink = don.n; break
      case "talla": p.talla = { k: don.k, born: now, until: now + 14_000 }; break
      case "gorro": p.gorro = { k: kind === "cono" ? 5 : n % 5, until: now + 75_000 }; break
      case "flota": p.flota = { born: now, globo: kind === "globos" }; break
      case "moja": p.moja = now + 9_000; break
      case "voltereta": p.volt = now; break
      case "corre": p.corre = now + 4_000; break
      case "baila": if (!p.ride) p.dance = true; if (p.id === this.me) this.sendState(); break
      case "gesto": p.emote = { text: don.e, born: now }
    }
  }
  /** Dónde está tu personaje en la pantalla. */
  onScreen(): XY { const q = worldPt(this.self.x + 0.5, this.self.y + 0.5, 22), k = this.painted_ ? this.cam.k / this.ratio : 1; return { x: this.cam.x + q.x * k, y: this.cam.y + q.y * k } }
  private ratio = 1
  /** Medio tiempo de la música de la sala, en milisegundos. */
  compas = 246
  /** Por dónde va la música de verdad, si suena. */
  latido: () => number | null = () => null
  /** Hasta cuándo se posa: sin focos ni rótulos por delante de la cara. */
  private posa = 0
  private fondo: { key: string; at: number; c: HTMLCanvasElement } | null = null
  private borde: { key: string; c: HTMLCanvasElement } | null = null
  /** Zoom de entrada: que la sala llene el alto sin pasarse de cerca. */
  encaja(w: number, h: number, dpr: number): number {
    if (w >= 700) return Math.round(2 * dpr)
    const alto = ((h - 250) * dpr) / (this.painted_ ??= paintRoom(this.scene)).h
    return Math.max(1, Math.round(Math.max(1.5 * dpr, Math.min(2 * dpr, alto))))
  }
  /** Nadie se mueve ni hay partida: el fondo puede ir a la mitad de fotogramas. */
  tranquila(now: number): boolean {
    if (running(this.game) || this.show || this.sparks.length || this.motas.length || this.splashes.length || this.gone || !this.cam.set) return false
    if (now - this.lastTap < 900 || Math.hypot(this.ball.vx, this.ball.vy) > 0.05) return false
    for (const p of this.people.values()) if (p.moving || p.path.length || p.ride || p.trip || p.fall || p.dance || p.kart || p.flota || p.volt > now - 900 || (p.emote && now - p.emote.born < 400)) return false
    return true
  }
  /** Encima del objeto, en el plano: de ahí salen las motas y la frase. */
  private topOf(i: number): XY {
    const t = this.things[i]!, s = thingSprite(t, i, this.stateOf(i), 0, 0), m = maskOf(s), at = worldPt(t.x, t.y)
    return { x: at.x - s.ox + (m.x0 + m.x1) / 2, y: at.y - s.oy + m.y0 }
  }

  // ---------- lo que hace el botón grande de la sala ----------
  subir(ride: number) { this.go(RIDES[ride]!.ladder, "ride", ride) }
  /** La butaca libre más cercana. */
  sentarse() {
    const { rect } = this.scene.def, me = tileOf(this.self), libres: XY[] = []
    for (let y = rect.y; y < rect.y + rect.d; y++) for (let x = rect.x; x < rect.x + rect.w; x++) if (this.scene.seatDir(x, y) && isWalk(this.scene.grid, x, y) && !this.taken(x, y)) libres.push({ x, y })
    const at = libres.sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)).find((q) => findPath(this.scene.grid, me, q).length)
    if (at) this.walk(at.x, at.y); else this.on.onNote("Está todo ocupado")
  }
  metro() { const p = this.scene.portals.find((q) => q.way === "metro"); if (p) this.go(p, "portal", p.i) }

  /** Va hasta un sitio y, al llegar, hace lo que tocaba. */
  private go(at: XY, what: Wish["do"], n: number) {
    this.walk(at.x, at.y)
    this.wish = { at: { x: at.x, y: at.y }, do: what, n }
    if (!this.self.path.length) this.arrive()
  }
  private arrive() {
    const w = this.wish
    this.wish = null
    if (!w || this.self.x !== w.at.x || this.self.y !== w.at.y) return
    if (w.do === "drink") this.serve(w.n)
    if (w.do === "portal") { if (running(this.game) && this.playing(this.me)) return; if (PORTALS[w.n]!.out) this.depart(w.n); else this.on.onLift(w.n) }
    if (w.do === "panel") { this.self.dir = "ne"; this.on.onPanel(PANELS[w.n]!.what) }
    if (w.do === "tap") { this.self.drink = w.n + 1; this.self.dir = "ne"; this.on.onSound("drink"); this.sendState() }
    if (w.do === "client") this.deliver(w.n)
    if (w.do === "obj") this.touch(w.n)
    if (w.do === "ride") { this.board(this.self, w.n); this.send({ t: "ride", r: w.n }) }
    if (w.do === "fx") { if (this.show) this.on.onNote("Espera a que acaben estos"); else { this.launch(); this.send({ t: "fx" }) } }
    if (w.do === "prize") { this.burst(this.self); this.on.onSound("win"); this.on.onEvent({ e: "maze" }); this.on.onNote("¡Has llegado al centro del laberinto!"); this.emote(EMOTES.indexOf("👑")) }
    if (w.do === "machine") { this.self.dir = "ne"; this.on.onMachine(MACHINES[w.n]!.game) }
  }

  private tapChair(tx: number, ty: number) {
    if (this.game.phase !== "stop" || this.game.seats.some((s) => s.id === this.me && s.chair !== null)) return
    const near = freeChairs(this.game).map((c) => ({ c, d: Math.hypot(CHAIR_TILES[c]!.x - tx, CHAIR_TILES[c]!.y - ty) })).sort((a, b) => a.d - b.d)[0]
    if (near && near.d <= 2.3) this.walk(CHAIR_TILES[near.c]!.x, CHAIR_TILES[near.c]!.y)
  }

  /** Traca de la playa: la ve toda la sala. */
  private launch() { if (!this.show) this.show = { born: performance.now(), n: 0 } }

  private serve(bar: number) {
    const p = this.self
    const { who, menu, dir } = BARS[bar]!
    p.drink = pick(menu)
    p.dir = dir
    if (who) this.say(this.people.get(who)!, `${DRINKS[p.drink - 1]!.name}. Invita la casa.`); else this.on.onNote(`${DRINKS[p.drink - 1]!.name} recién hechas`)
    this.on.onEvent({ e: "drink" })
    this.on.onSound("drink")
    this.sendState()
  }

  // ---------- los trabajos ----------
  setJob(job: Job | null) {
    this.job = job
    this.clients = []; this.litter = []
    for (const id of [...this.people.keys()]) if (id.startsWith("cliente:")) this.people.delete(id)
    if (job === "camarero") { this.self.drink = 0; this.nextClient = 0; this.sendState() }
    if (job === "limpieza") {
      const { rect } = this.scene.def, from = tileOf(this.self)
      for (let k = 0; this.litter.length < LITTER && k < 900; k++) {
        const q = { x: rect.x + Math.floor(Math.random() * rect.w), y: rect.y + Math.floor(Math.random() * rect.d) }
        if (Math.hypot(q.x - from.x, q.y - from.y) > 3 && isWalk(this.scene.grid, q.x, q.y) && !isWater(q.x, q.y) && !this.scene.seatDir(q.x, q.y) && !this.scene.portals.some((p) => p.x === q.x && p.y === q.y) && this.litter.every((l) => Math.hypot(l.x - q.x, l.y - q.y) > 2.2) && findPath(this.scene.grid, from, q).length) this.litter.push(q)
      }
    }
  }
  private work(dt: number, now: number) {
    if (this.job === "limpieza") {
      const t = tileOf(this.self), i = this.litter.findIndex((q) => q.x === t.x && q.y === t.y)
      if (i >= 0) { this.litter.splice(i, 1); this.on.onSound("sit"); this.on.onJob("clean") }
    }
    if (this.job !== "camarero") return
    for (const c of [...this.clients]) { c.wait -= dt; if (c.wait <= 0) { this.goodbye(c, "😤"); this.on.onJob("miss") } }
    if (now < this.nextClient || this.clients.length >= 4) return
    const busy = new Set([...this.people.values()].filter((p) => p.placed).map((p) => { const e = p.path.at(-1) ?? tileOf(p); return `${e.x},${e.y}` }))
    const free = CLIENT_SEATS.map((q, i) => ({ q, i })).filter(({ q }) => !busy.has(`${q.x},${q.y}`))
    if (!free.length) return
    const { q, i } = pick(free), id = `cliente:${i}`
    this.clients.push({ seat: i, want: Math.floor(Math.random() * 4), wait: PATIENCE })
    this.people.set(id, { ...this.blank(id, "", specForName(`cliente ${Math.floor(Math.random() * 40)}`)), house: true, ...q, placed: true, dir: this.scene.seatDir(q.x, q.y) ?? "se" })
    this.nextClient = now + (this.clients.length < 3 ? 1_200 : 3_800)
  }
  private goodbye(c: Client, text: string) {
    this.clients = this.clients.filter((q) => q !== c)
    const p = this.people.get(`cliente:${c.seat}`)
    if (!p) return
    p.emote = { text, born: performance.now() }
    window.setTimeout(() => { if (!this.clients.some((q) => q.seat === c.seat)) this.people.delete(p.id) }, 1_100)
  }
  private deliver(seat: number) {
    const c = this.clients.find((q) => q.seat === seat)
    if (!c) return
    if (this.self.drink !== c.want + 1) { this.on.onNote(this.self.drink ? "Eso no es lo que pide" : "Coge antes su vaso en la barra"); this.on.onSound("out"); return }
    this.self.drink = 0; this.sendState()
    this.goodbye(c, "❤️"); this.on.onSound("drink"); this.on.onJob("serve")
  }

  // ---------- la partida ----------
  /** Solo la anfitriona decide; los demás reciben la foto. */
  private change(next: Partida) {
    if (next === this.game) return
    this.apply(next)
    this.send({ t: "g", s: next })
  }

  private apply(next: Partida) {
    const prev = this.game, { kind } = next
    // alguien ha dejado la partida, que no es lo mismo que haber caído
    if (running(prev) && prev.phase === next.phase && prev.round === next.round && prev.seats.some((s, i) => s.alive && !s.bot && next.seats[i]?.id === s.id && !next.seats[i]!.alive)) this.fugaAt = performance.now()
    this.game = next
    // los bots entran en la sala con la partida y se van con ella
    for (const s of next.seats) if (s.bot && !this.people.has(s.id)) { const at = OUT_SPOTS[next.kind][next.seats.indexOf(s)]!; this.people.set(s.id, { ...this.blank(s.id, s.name, specForName(s.name)), house: true, ...at, placed: true }) }
    if (next.phase === "idle" || (next.phase === "lobby" && prev.phase === "win")) for (const id of [...this.people.keys()]) if (id.startsWith("bot:")) this.people.delete(id)
    if (prev.phase === "lobby" && next.phase === "idle" && prev.seats.some((q) => q.id === this.me) && !prev.bots && humans(prev) < 2 && prev.t > 5_000) this.on.onNote("No ha venido nadie. Puedes probarlo con bots")
    if (prev.phase !== next.phase || prev.round !== next.round) this.enter(prev, next)
    // quien se apunta va ya hacia la zona
    if (next.phase === "lobby") for (const s of next.seats) if (prev.phase !== "lobby" || !prev.seats.some((q) => q.id === s.id)) { const p = this.people.get(s.id); if (p && !p.ride) { p.dance = false; this.route(p, spotOf(next, s.id)!); if (s.id === this.me) { this.wish = null; this.cam.follow = true } } }
    // la silla a la que iba ya no está libre
    const me = next.seats.find((s) => s.id === this.me)
    if (kind === "silla" && next.phase === "stop" && me?.alive && me.chair === null) {
      const goal = this.self.path.at(-1) ?? tileOf(this.self)
      const c = chairAt(goal.x, goal.y)
      if (c >= 0 && !freeChairs(next).includes(c)) { this.self.path = []; this.sent = -1; this.on.onNote("¡Ocupada! Busca otra") }
    }
    if (kind === "silla") for (const s of next.seats) {
      if (s.chair === null || s.id === this.me) continue
      const p = this.people.get(s.id), t = CHAIR_TILES[s.chair]!
      const end = p && (p.path.at(-1) ?? tileOf(p))
      if (p && end && (end.x !== t.x || end.y !== t.y)) this.route(p, t)
    }
    const had = holderOf(prev)?.id, has = holderOf(next)?.id
    if (has && has !== had) { this.passedAt = performance.now(); if (has === this.me) this.on.onSound("alert") }
    if (kind === "silla" && me && me.chair !== null && prev.seats.find((s) => s.id === this.me)?.chair === null) this.on.onSound("sit")
    this.hud()
  }

  private enter(prev: Partida, next: Partida) {
    const now = performance.now()
    this.sent = -1
    this.bots.clear()
    const { kind } = next
    if (next.phase === "music" && kind === "silla") this.on.onSound("music")
    if (kind === "bolos" && next.phase === "music") this.pistas = Array.from({ length: PISTAS }, () => ({ en: TODOS, rueda: null, desde: now }))
    if (next.phase === "ready") { this.paint.fill(-1); if (kind === "futbol") this.ball = centre() }
    if (next.phase === "out" && kind === "bomba") this.on.onSound("boom")
    if (next.phase === "stop") this.on.onSound(kind === "silla" ? "stop" : "alert")
    for (const s of next.seats) {
      const p = this.people.get(s.id)
      if (!p) continue
      if (next.phase === "ready" && s.alive) { p.dance = false; p.run = false; p.prog = 0; this.hurry(p, spotOf(next, s.id)!, 2.4) }
      if (next.phase === "music" && kind === "silla") { p.ring = 0; p.path = [] }
      if (next.phase === "music" && kind === "pato" && prev.phase === "ready") { p.ring = 0; p.path = [] }
      if (next.phase === "music" && kind === "karts" && prev.phase === "ready") { p.path = []; p.ring = 0; p.kart = { p: 0, v: 0, on: false, spin: 0, t: 0 } }
      if (next.phase === "stop" && s.alive) { if (kind === "silla") p.path = []; if (s.bot) this.bots.set(s.id, { at: now + this.tarda(s.id, kind === "pato" ? 120 + Math.random() * 520 : 300 + Math.random() * 1000), chair: null }) }
      if (kind === "bolos" && next.phase === "music") p.dir = "ne"
      if (next.phase === "music" && s.bot) this.bots.set(s.id, { at: now + this.tarda(s.id, kind === "bolos" ? 1_600 + Math.random() * 4_500 : 200 + Math.random() * 700), chair: null })
      if (next.phase === "out" && !s.alive && prev.seats.find((q) => q.id === s.id)?.alive) {
        p.emote = { text: kind === "tiburon" ? "🦈" : kind === "bomba" ? "💥" : "😭", born: now }
        if (kind !== "silla") { p.path = []; p.fall = { born: now, to: OUT_SPOTS[kind][next.seats.indexOf(s)]! }; if (kind === "tiburon") this.splash(p); if (kind === "bomba") this.burst(p) }
        if (s.bot) this.say(p, pick(kind === "silla" ? ["Bip. Esa silla era mía.", "Error de cálculo.", "Me he quedado sin batería."] : kind === "colores" ? ["Mi cámara no ve el rosa.", "Bip. Color no encontrado."] : kind === "bomba" ? ["¿Eso olía a quemado?", "Se me ha ido un tornillo."] : ["No soy sumergible.", "Glub. Bip."]))
        if (s.id === this.me) this.on.onSound("out")
      }
      if (next.phase === "ready" && !s.alive && inside(ARENA[kind], p.x, p.y)) this.route(p, OUT_SPOTS[kind][next.seats.indexOf(s)]!)
    }
    // quien no juega deja libre la zona
    if (next.phase === "ready") for (const p of this.people.values()) if (!next.seats.some((s) => s.id === p.id) && inside(ARENA[kind], Math.round(p.x), Math.round(p.y))) this.route(p, OUT_SPOTS[kind][p.id.length % 8]!)
    if (running(next) && !running(prev)) { this.arranque = now; this.aguante = 0; this.pillado = 0 }
    if (next.phase === "music" && prev.phase === "ready") this.salida = now
    if (next.phase === "out" && next.seats.some((s) => s.id === this.me && s.alive)) this.aguante++
    if (next.phase === "win") {
      const p = this.people.get(next.champ ?? "")
      if (p) { p.dance = true; p.run = false; p.path = []; this.burst(p); if (p.house) this.say(p, caracterDe(p.id).gana) }
      const juego = next.seats.some((q) => q.id === this.me)
      this.on.onSound(!juego || wonBy(next, this.me) ? "win" : "fin")
      // la corona cambia de cabeza: la pierde quien ha jugado con ella puesta
      if (p) { for (const s of next.seats) { const q = this.people.get(s.id); if (q) q.corona = false } p.corona = true }
      // una partida que se acaba nada más empezar, porque los demás se van, no se cobra
      if (juego) { if (now - this.arranque >= 15_000 || now - this.fugaAt > 1_500) this.on.onEvent({ e: "game", kind, won: wonBy(next, this.me), bots: humans(next) < 2, marca: this.marca(next, now), ...(kind === "pato" ? { limpio: this.pillado === 0 } : {}) }); else this.on.onNote("Demasiado corta: esta partida no da fichas") }
    }
    if ((next.phase === "idle" && prev.phase !== "idle") || (next.phase === "lobby" && running(prev))) {
      for (const p of this.people.values()) { p.run = false; p.prog = 0; if (p.kart) { p.kart = null; if (!p.house) { p.x = Math.round(p.x); p.y = Math.round(p.y) } } }
      const c = this.people.get(next.champ ?? "")
      if (c && c.id !== this.me) c.dance = false
    }
  }

  private splash(at: XY) { this.splashes.push({ x: at.x, y: at.y, born: performance.now() }) }
  /** El Pato ha visto a alguien: vuelta a la salida. */
  private caught(p: Person) {
    p.prog = 0; p.run = false; p.emote = { text: "😱", born: performance.now() }
    if (p.id === this.me) { this.pillado++; this.on.onSound("out"); this.on.onNote("¡Te ha visto! A la salida") }
  }
  private goal(who: 0 | 1, score: Score) {
    this.score = score
    this.shot = { text: score[who] >= GOALS ? "¡CAMPEONES!" : "¡GOL!", born: performance.now() }
    this.ball = centre()
    // lo celebra el equipo que marca, si hay partido; si no, quien ande por el campo
    for (const p of this.people.values()) if (running(this.game) ? teamOf(this.game, p.id) === who && this.playing(p.id) : inside(PITCH, Math.round(p.x), Math.round(p.y))) p.gol = performance.now() + 2200
    this.on.onSound("goal")
    this.burst({ x: who === 0 ? PITCH.x + PITCH.w : PITCH.x, y: PITCH.y + 4 })
  }

  private burst(p: XY) {
    if (this.reducedMotion) return
    const at = worldPt(p.x + 0.5, p.y + 0.5, 40), born = performance.now()
    for (let i = 0; i < 60; i++) this.sparks.push({ x: at.x, y: at.y, vx: (Math.random() - 0.5) * 130, vy: -40 - Math.random() * 90, color: pick(PARTY), born })
  }

  /** El marcador de los bolos, para quien juega. */
  tanteo(): Array<{ id: string; name: string; puntos: number; hecho: boolean }> { const g = this.game; return g.kind === "bolos" ? g.seats.map((s, i) => ({ id: s.id, name: s.name, puntos: g.chairs[i] ?? 0, hecho: s.chair === HECHO })) : [] }
  private stat(): string {
    const s = this.game, i = s.seats.findIndex((p) => p.id === this.me)
    // el marcador lo ve también quien mira desde la grada
    if (s.kind === "futbol" && s.phase === "music") return `${TEAM_NAMES[0]} ${s.chairs[0] ?? 0} - ${s.chairs[1] ?? 0} ${TEAM_NAMES[1]} · ${Math.max(0, Math.ceil((MATCH_TIME - s.t) / 1000))} s`
    if (i < 0 || !["music", "win"].includes(s.phase)) return ""
    const rank = (v: (id: string) => number) => 1 + s.seats.filter((q) => q.id !== this.me && q.alive && v(q.id) > v(this.me)).length
    if (s.kind === "bolos") return `Turno ${s.round} · ${s.chairs[i] ?? 0} puntos`
    if (s.kind === "karts") return `${rank((id) => this.people.get(id)?.prog ?? 0)}º · Vuelta ${Math.min(KART.laps, 1 + Math.floor(this.self.prog / KART.lap))} de ${KART.laps}`
    if (s.kind === "pintura") return `${rank((id) => this.painted(id))}º · ${this.painted(this.me)} ${this.painted(this.me) === 1 ? "baldosa" : "baldosas"} · ${Math.max(0, Math.ceil((s.ends - s.t) / 1000))} s`
    return ""
  }
  private painted(id: string) { const i = this.game.seats.findIndex((p) => p.id === id); return i < 0 ? 0 : this.paint.reduce((n, v) => n + (v === i ? 1 : 0), 0) }
  private lively(p: Person) {
    const g = this.game
    if (g.phase !== "music" || !["bomba", "pintura", "futbol"].includes(g.kind) || !this.playing(p.id)) return 1
    return g.kind === "bomba" && holderOf(g)?.id === p.id ? 1.75 : g.kind === "futbol" && p.house ? 1.2 : 1.5
  }

  hud() {
    const s = this.game
    const me = s.seats.find((p) => p.id === this.me)
    const left = Math.max(0, Math.ceil((s.ends - s.t) / 1000))
    const hud: Hud = {
      kind: s.kind, phase: s.phase, round: s.round, left: s.phase === "lobby" ? left : 0, seats: s.seats.map(({ id, name, alive }) => ({ id, name, alive })),
      stat: this.stat(), tanteo: s.phase === "idle" ? [] : this.tanteo(), turno: s.kind === "bolos" ? me?.chair ?? null : null, held: holderOf(s)?.id === this.me,
      mine: Boolean(me), alive: Boolean(me?.alive), seated: me?.chair != null, free: s.phase === "stop" ? freeChairs(s).length : s.chairs.length,
      target: s.kind === "colores" && ["stop", "out"].includes(s.phase) ? boardOf(s).target : -1,
      champ: s.champ ? this.people.get(s.champ)?.name ?? null : null, iWon: s.phase === "win" ? wonBy(s, this.me) : s.champ === this.me,
      bots: s.bots, humans: humans(s), team: s.kind === "futbol" ? teamOf(s, this.me) : null, score: [s.chairs[0] ?? 0, s.chairs[1] ?? 0],
      corte: this.corte > 0, next: s.next.map((p) => p.name), otra: s.next.some((p) => p.id === this.me),
    }
    const key = JSON.stringify(hud)
    if (key !== this.hudKey) { this.hudKey = key; this.on.onHud(hud) }
  }

  // ---------- reloj ----------
  private advance(p: Person, dt: number) {
    let left = SPEED * p.fast * this.lively(p) * dt * (isWater(p.x, p.y) && p.fast <= 2 ? SWIM : 1)
    p.moving = p.path.length > 0
    if (p.moving) p.step += dt * 8 * p.fast
    while (p.path.length && left > 0) {
      const n = p.path[0]!
      const dx = n.x - p.x, dy = n.y - p.y, d = Math.hypot(dx, dy)
      p.dir = dirFromDelta(dx, dy, p.dir)
      if (d <= left) { p.x = n.x; p.y = n.y; p.path.shift(); left -= d } else { p.x += (dx / d) * left; p.y += (dy / d) * left; left = 0 }
    }
    if (p.moving && !p.path.length) { p.fast = 1; return true }
    return false
  }

  update(dt: number, now: number) {
    if (this.room === "estadio") this.kickabout(dt, now)
    this.work(dt, now)
    if (this.room === "cine") this.watch()
    const s = this.game
    this.esperas(now)
    if (s.phase !== "idle" && !this.corte && s === this.game) {
      if (this.isHost) {
        const next = tickPartida(s, dt * 1000, { rnd: Math.random, house: sortea(s.seed), tile: (id) => { const p = this.people.get(id); return p ? tileOf(p) : null }, quieto: (id) => !this.people.get(id)?.path.length, progress: (id) => (s.kind === "pintura" ? this.painted(id) : this.people.get(id)?.prog ?? 0) })
        if (next.phase !== s.phase) this.change(next); else this.game = next
      } else {
        this.game = { ...s, t: s.t + dt * 1000 }
        // el aviso de que ha cambiado la fase se ha perdido: se pregunta
        if (this.game.t > s.ends + TARDE_MS && now - this.preguntado > PREGUNTA_MS) { this.preguntado = now; this.send({ t: "hola" }) }
      }
      this.hud()
    }
    this.avisa()
    const g = this.game
    this.sigue(now)
    this.wander()
    for (const p of this.people.values()) {
      if (p.fall) { if (now - p.fall.born > 1000) { p.x = p.fall.to.x; p.y = p.fall.to.y; p.dir = "sw"; p.fall = null } continue }
      if (p.trip) {
        const k = p.trip
        k.t += dt; p.moving = false; p.step += dt * 8
        if (k.t < TRIP[k.way][k.out ? 0 : 1]) continue
        p.trip = null
        if (k.way === "agua") { this.splash(p); if (p.id === this.me) this.on.onSound("splash") }
        if (!k.out) continue
        p.placed = false
        if (p.id === this.me) { this.gone = true; this.on.onGone(k.i) }
        continue
      }
      if (p.ride) {
        const r = RIDES[p.ride.r]!, at = rideAt(r, (p.ride.t += dt))
        p.x = at.x; p.y = at.y; p.dir = at.dir; p.moving = false; p.step += dt * 8
        if (at.done) { p.ride = null; if (at.splash) { this.splash(p); if (p.id === this.me) this.on.onSound("splash") } }
        continue
      }
      if (g.kind === "pato" && ["music", "stop"].includes(g.phase) && this.playing(p.id)) { this.stalk(p, dt, now); continue }
      if (p.kart) { this.drive(p, dt, now); continue }
      const wet = isWater(p.x, p.y)
      const ring = g.kind === "silla" && g.phase === "music" ? ringAt(g, p.id, g.t) : null
      if (ring) {
        // se funde con el corro en vez de saltar a él
        p.ring = Math.min(1, p.ring + dt * 2.5)
        p.x += (ring.x - p.x) * p.ring; p.y += (ring.y - p.y) * p.ring
        p.dir = dirFromDelta(ring.dx, ring.dy, p.dir)
        p.moving = true; p.step += dt * 8
        continue
      }
      const arrived = this.advance(p, dt)
      if (arrived && p.id === this.me && this.wish) this.arrive()
      if (wet !== isWater(p.x, p.y) && p.placed) { this.splash(p); if (p.id === this.me) this.on.onSound("splash") }
      if (g.kind === "pintura" && g.phase === "music") this.mark(p)
      if (arrived && this.leaving.has(p.id)) { this.leaving.delete(p.id); const q = this.scene.portals.find((v) => v.x === p.x && v.y === p.y); if (q) { this.leaveBy(p, q.i); continue } }
      if (arrived && p.house && !this.playing(p.id)) { const r = RIDES.findIndex((q) => q.ladder.x === p.x && q.ladder.y === p.y); if (r >= 0 && this.stroll.has(p.id)) { this.board(p, r); continue } }
      if (arrived && p.house && g.phase === "idle") { const h = HOUSE.find((q) => q.id === p.id); if (h && h.x === p.x && h.y === p.y) p.dir = h.dir }
    }
    this.pisa()
    if (g.kind === "silla" && g.phase === "stop") this.race(now)
    if (this.isHost && running(g) && g.kind !== "silla") this.think(now)
    if (this.isHost && g.kind === "bomba") this.contact(now)
    this.fireworks(now)
    this.splashes = this.splashes.filter((k) => now - k.born < 700)
    if (this.greetAt === 0) this.greetAt = now + 1200
    if (this.greetAt > 0 && now > this.greetAt) { this.greetAt = -1; this.say(this.people.get("casa:Juanfran")!, `Hola, ${this.self.name}. Las puertas llevan a otras salas y el ascensor, a otras plantas.`); this.nextLine = now + 14_000 }
    if (this.nextLine && now > this.nextLine) {
      if (now - this.lastSay > 7_000 && g.phase === "idle") { const list = [...this.people.values()].filter((p) => p.id.startsWith("casa:") && p.placed); if (list.length) { const h = pick(list); this.say(h, algo(h.id)) } }
      this.nextLine = now + 11_000 + Math.random() * 10_000
    }
    this.sparks = this.sparks.filter((k) => now - k.born < 1600)
    for (const k of this.sparks) { k.x += k.vx * dt; k.y += k.vy * dt; k.vy += 170 * dt }
    this.motas = this.motas.filter((m) => now - m.born < m.vida)
    for (const m of this.motas) if (now > m.born) { m.x += m.vx * dt; m.y += m.vy * dt; m.vy += m.g * dt; m.vx *= 1 - dt * 0.9 }
  }

  /** La partida como estaba la última vez que se miró si había algo que avisar de oído. */
  private oida: Partida = this.game
  private nivel: Nivel = "libre"
  private avisa() {
    const a = avisoDe(this.oida, this.game, this.me), n = nivelDe(this.game, this.me)
    this.oida = this.game
    if (a) this.on.onAviso(a)
    if (n !== this.nivel) { this.nivel = n; this.on.onNivel(n) }
  }
  /** Solo se oyen los pasos propios, uno por cada pie. */
  private huella = 0
  private pisa() {
    const p = this.self, pie = Math.floor(p.step / 2)
    if (pie === this.huella) return
    this.huella = pie
    if (!p.moving || p.trip || p.ride || p.kart) return
    const donde = pisadaEn(Math.round(p.x), Math.round(p.y))
    if (donde) this.on.onPaso(donde)
  }

  private leaving = new Set<string>()
  /** Quien pasea cruza de verdad: se va por una puerta y aparece por otra. */
  private wander() {
    if (this.room !== "casa") WALKERS.forEach((h, i) => {
      const slot = this.slot(i), p = this.people.get(h.id)!
      if (this.stroll.get(h.id) === slot || p.ride || p.fall || p.trip) return
      this.stroll.set(h.id, slot)
      this.leaving.delete(h.id)
      const to = strollTo(i, slot), door = this.scene.portals[slot % this.scene.portals.length]!
      if (to.room === this.room) { if (!p.placed) { p.x = door.x; p.y = door.y; p.placed = true; p.trip = { way: "puerta", out: false, t: 0, d: this.toward(door), i: -1 } } this.route(p, to) }
      else if (p.placed) { this.leaving.add(h.id); this.route(p, door); if (!p.path.length) { this.leaving.delete(h.id); this.leaveBy(p, door.i) } }
    })
  }
  /** Ver un corto entero, sentado de principio a fin, cuenta. */
  private watch() {
    const me = this.self, { film, t, id } = showing(Date.now()), sat = !me.moving && !me.trip && this.scene.seatDir(Math.round(me.x), Math.round(me.y)) !== null
    if (!sat) this.filmId = -1
    else if (t < 3) this.filmId = id
    else if (this.filmId === id && t > film.time - 1) { this.filmId = -1; this.on.onEvent({ e: "film" }) }
  }
  private mark(p: Person) {
    const a = ARENA.pintura, t = tileOf(p), i = this.game.seats.findIndex((s) => s.id === p.id && s.alive)
    if (i < 0 || !inside(a, t.x, t.y)) return
    const at = (t.y - a.y) * a.w + t.x - a.x
    if (this.paint[at] !== i && p.id === this.me) this.on.onSound("gota")
    this.paint[at] = i
  }
  /** Quien lleva la bomba la pasa al tocar a alguien; un respiro evita que rebote. */
  private contact(now: number) {
    const h = holderOf(this.game), p = h && this.people.get(h.id)
    if (!h || !p || now - this.passedAt < 900) return
    const near = alive(this.game).filter((s) => s.id !== h.id).map((s) => ({ s, q: this.people.get(s.id) })).filter(({ q }) => q && Math.hypot(q.x - p.x, q.y - p.y) < 0.95)[0]
    if (near) this.change(passBomb(this.game, h.id, near.s.id))
  }
  /** Los karts: la casa conduce igual en todas las pantallas; cada persona manda su avance. */
  private drive(p: Person, dt: number, now: number) {
    const g = this.game, k = p.kart!, lane = g.seats.findIndex((s) => s.id === p.id), bot = p.house
    if (lane < 0 || !g.seats[lane]!.alive) { p.kart = null; p.x = Math.round(p.x); p.y = Math.round(p.y); return }
    if (g.phase === "music") {
      k.t = bot ? k.t : 0
      // con el tope, una persona que conduzca bien siempre puede ganarles
      const skill = Math.min(1.3, 0.55 + (((g.seed >>> (lane * 3)) & 7) / 7) * 0.45 - (lane % 3) * 0.4 + (bot ? caracterDe(p.id).volante + VOLANTE[this.nivelBots]! : 0))
      for (let left = bot ? g.t / 1000 - k.t : dt; left > 1 / 120; left -= 1 / 60) {
        const step = bot ? 1 / 60 : Math.min(left, 1 / 60)
        if (bot) { k.on = houseFoot(k, skill); k.t += step }
        if (driveKart(k, step) && p.id === this.me) this.on.onSound("crash")
      }
      const vuelta = Math.floor(p.prog / KART.lap)
      p.prog = Math.min(KART_GOAL, k.p)
      if (p.id === this.me && k.p < KART_GOAL && Math.floor(p.prog / KART.lap) > vuelta) this.on.onSound("vuelta")
      if (p.id === this.me) {
        const state = `${k.on}:${k.spin > 0}`
        if (now - this.runAt > 600 && state !== this.runKey) { this.runAt = now; this.runKey = state; this.send({ t: "run", on: k.on, p: p.prog, v: Math.min(KART.top, k.v) }) }
      }
      if (k.p >= KART_GOAL) {
        if (this.isHost) this.change(raceWin(g, p.id))
        else if (p.id === this.me && now - p.still > 600) { p.still = now; this.send({ t: "run", on: true, p: KART_GOAL, v: Math.min(KART.top, k.v) }); this.send({ t: "meta" }) }
      }
    } else { k.v = Math.max(0, k.v - 8 * dt); k.p += k.v * dt }
    const at = kartAt(k.p, lane)
    p.ring = Math.min(1, p.ring + dt * 2)
    p.x += (at.x - p.x) * p.ring; p.y += (at.y - p.y) * p.ring
    p.dir = face2(at.tx, at.ty); p.moving = false; p.dance = false
  }
  private fireworks(now: number) {
    const s = this.show
    if (!s) return
    const due = Math.floor((now - s.born) / 520)
    if (due > 13) { this.show = null; return }
    while (s.n <= due) {
      const a = s.n * 2.4
      if (s.n < 12) this.boom(worldPt(ROCKETS.x + Math.cos(a) * 4, ROCKETS.y + Math.sin(a) * 4, 110 + (s.n % 4) * 22), PARTY[s.n % PARTY.length]!)
      s.n++
    }
  }
  private boom(at: XY, color: string) {
    const born = performance.now(), n = this.reducedMotion ? 14 : 46
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, v = this.reducedMotion ? 18 : 55 + (i % 3) * 26; this.sparks.push({ x: at.x, y: at.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, color: i % 5 ? color : "#ffffff", born }) }
    if (this.room === "playa") this.on.onSound("fire")
  }

  /** El Pato: cada cual avanza por su carril mientras aprieta. */
  private stalk(p: Person, dt: number, now: number) {
    const g = this.game, lane = ARENA.pato.x + g.seats.findIndex((s) => s.id === p.id)
    if (p.run) { p.prog = Math.min(PATO_LEN, p.prog + PATO.speed * dt); p.step += dt * 8 }
    const y = PATO.start - p.prog, back = y - p.y > 0.4
    // si le pillan, vuelve corriendo a la salida
    p.y += back ? Math.min(y - p.y, dt * 14) : y - p.y
    p.x += (lane - p.x) * Math.min(1, dt * 8)
    p.dir = back ? "sw" : "ne"; p.moving = p.run || back
    if (this.isHost && g.phase === "stop" && p.run && g.t > PATO.grace && p.prog > 0) { this.caught(p); this.send({ t: "back", id: p.id }) }
    if (p.prog >= PATO_LEN && p.run && g.phase === "music") {
      if (this.isHost) this.change(raceWin(g, p.id))
      else if (p.id === this.me && now - p.still > 600) { p.still = now; this.send({ t: "meta" }) }
    }
  }

  /** La casa también juega, y también se equivoca. */
  private think(now: number) {
    const g = this.game
    for (const s of alive(g)) {
      const p = this.people.get(s.id)
      if (!s.bot || !p || p.fall) continue
      const plan = this.bots.get(s.id)
      if (!plan || plan.chair !== null || now < plan.at) continue
      if (g.kind === "karts") continue
      if (g.kind === "bolos") {
        if (g.phase !== "music" || s.chair === HECHO) continue
        plan.at = now + 3_600 + Math.random() * 2_600
        const l = g.seats.indexOf(s), t = { x: 0, a: Math.round(((Math.random() < 0.5 ? -1 : 1) * 0.1 + (Math.random() + Math.random() - 1) * (0.12 + 0.14 * this.falla(s.id))) * 1000) / 1000 }
        this.bola(l, t, s.chair === null ? TODOS : this.pistas[l]!.en, s.id)
        continue
      }
      if (g.kind === "futbol") {
        if (g.phase !== "music") continue
        plan.at = now + 260 + Math.random() * 160
        const team = teamOf(g, s.id)!, a = ARENA.futbol, b = this.ball, d = Math.hypot(p.x + 0.5 - b.x, p.y + 0.5 - b.y), way = team === 0 ? 1 : -1
        if (d < 1) {
          // a veces chuta y a veces solo la empuja: se le puede quitar
          this.ball = Math.random() < 0.35 / PRISA[this.nivelBots]! ? shootAt(b, team, (Math.random() - 0.5) * (3 + 3 * this.falla(s.id))) : kickFrom(b, b.x - way * 0.5, b.y + (Math.random() - 0.5) * 0.8, way, (Math.random() - 0.5) * 1.4)
          this.shotBy = team; p.pie = now
          this.send({ t: "kick", b: this.ball }); this.on.onSound("kick")
          plan.at = now + 900 + Math.random() * 500
        }
        // va a por el balón quien esté más cerca; si hay una persona en el equipo, el bot se queda de portero
        const mates = alive(g).filter((q) => teamOf(g, q.id) === team).map((q) => { const v = this.people.get(q.id); return { id: q.id, d: !q.bot || !v ? 0 : Math.hypot(v.x - b.x, v.y - b.y) } }).sort((x, y) => x.d - y.d)
        const to = mates[0]?.id === s.id ? { x: Math.round(b.x - 0.5 - way * 0.6), y: Math.floor(b.y) } : { x: team === 0 ? a.x : a.x + a.w - 1, y: Math.max(MOUTH.from, Math.min(MOUTH.to - 1, Math.floor(b.y))) }
        to.x = Math.max(a.x, Math.min(a.x + a.w - 1, to.x)); to.y = Math.max(a.y, Math.min(a.y + a.d - 1, to.y))
        const end = p.path.at(-1) ?? tileOf(p)
        if (end.x !== to.x || end.y !== to.y) { this.route(p, to); this.send({ t: "bot", id: s.id, ...to }) }
        continue
      }
      if (g.kind === "bomba" || g.kind === "pintura") {
        if (g.phase !== "music") continue
        plan.at = now + this.tarda(s.id, 700 + Math.random() * 400)
        const a = ARENA[g.kind], me = tileOf(p), any = () => ({ x: a.x + Math.floor(Math.random() * a.w), y: a.y + Math.floor(Math.random() * a.d) })
        let to = any()
        if (g.kind === "pintura") {
          // va a lo que aún no es suyo y queda cerca
          const mine = g.seats.indexOf(s), score = (q: XY) => (this.paint[(q.y - a.y) * a.w + q.x - a.x] === mine ? 9 : 0) + Math.abs(Math.hypot(q.x - me.x, q.y - me.y) - 4)
          to = Array.from({ length: Math.round(2 + 3 / Math.max(0.3, this.falla(s.id))) }, any).sort((x, y) => score(x) - score(y))[0]!
        } else {
          const h = holderOf(g), hp = h && this.people.get(h.id)
          if (h?.id === s.id) { const prey = alive(g).filter((q) => q.id !== s.id).map((q) => this.people.get(q.id)!).filter(Boolean).sort((x, y) => Math.hypot(x.x - p.x, x.y - p.y) - Math.hypot(y.x - p.x, y.y - p.y))[0]; if (prey && Math.random() > 0.15 * this.falla(s.id)) { const t = tileOf(prey); to = { x: Math.max(a.x, Math.min(a.x + a.w - 1, t.x)), y: Math.max(a.y, Math.min(a.y + a.d - 1, t.y)) } } }
          else if (hp && Math.random() > 0.25 * this.falla(s.id)) to = Array.from({ length: 6 }, any).sort((x, y) => Math.hypot(y.x - hp.x, y.y - hp.y) - Math.hypot(x.x - hp.x, x.y - hp.y))[0]!
        }
        this.route(p, to); this.send({ t: "bot", id: s.id, ...to })
        continue
      }
      if (g.kind === "pato") {
        if (!["music", "stop"].includes(g.phase)) continue
        plan.chair = 0
        const on = g.phase === "music"
        if (p.run !== on) { p.run = on; this.send({ t: "botrun", id: s.id, on, p: p.prog }) }
        continue
      }
      if (g.phase !== "stop") continue
      plan.chair = 0
      const good = safeTiles(g), slip = Math.random() < (0.08 + g.round * 0.045) * this.falla(s.id)
      const a = ARENA[g.kind]
      const to = slip ? { x: a.x + Math.floor(Math.random() * a.w), y: a.y + Math.floor(Math.random() * a.d) } : good.map((t) => ({ t, d: Math.hypot(t.x - p.x, t.y - p.y) + Math.random() })).sort((x, y) => x.d - y.d)[0]!.t
      this.route(p, to)
      this.send({ t: "bot", id: s.id, ...to })
    }
  }

  private kickabout(dt: number, now: number) {
    const side = rollBall(this.ball, dt), me = this.self
    if (side !== null) {
      if (this.isHost) {
        const match = this.game.kind === "futbol" && this.game.phase === "music", next = match ? goalFor(this.game, side) : null
        const base: Score = next ? [next.chairs[0] ?? 0, next.chairs[1] ?? 0] : Math.max(...this.score) >= GOALS ? [0, 0] : [...this.score]
        if (!next) base[side]++
        this.goal(side, base)
        this.send({ t: "gol", s: base, w: side })
        if (next) this.change(next)
      } else { this.ball.vx = this.ball.vy = 0 }
    }
    if (this.isHost) this.block()
    // con partido en marcha, solo toca el balón quien juega
    if (this.game.kind === "futbol" && running(this.game) && (!this.playing(this.me) || this.game.phase !== "music")) return
    if (!me.moving || now - this.kickAt < 260 || Math.hypot(me.x + 0.5 - this.ball.x, me.y + 0.5 - this.ball.y) > 0.75) return
    const to = me.path[0] ?? me
    this.kickAt = me.pie = now
    this.ball = kickFrom(this.ball, me.x + 0.5, me.y + 0.5, to.x - me.x, to.y - me.y)
    this.shotBy = teamOf(this.game, this.me)
    this.send({ t: "kick", b: this.ball })
    this.on.onSound("kick")
  }

  /** Un chut fuerte rebota en quien se ponga delante, si es del otro equipo. */
  private shotBy: 0 | 1 | null = null
  private block() {
    const g = this.game, b = this.ball
    if (g.kind !== "futbol" || g.phase !== "music" || this.shotBy === null || Math.hypot(b.vx, b.vy) < 5) return
    const wall = alive(g).some((s) => { const p = this.people.get(s.id); return p && teamOf(g, s.id) !== this.shotBy && Math.hypot(p.x + 0.5 - b.x, p.y + 0.5 - b.y) < 0.62 })
    if (!wall) return
    this.shotBy = null
    this.ball = { x: b.x, y: b.y, vx: -b.vx * 0.45, vy: b.vy * 0.45 + (Math.random() - 0.5) * 4 }
    this.send({ t: "kick", b: this.ball }); this.on.onSound("kick")
  }

  private race(now: number) {
    const me = this.game.seats.find((p) => p.id === this.me)
    if (me?.alive && me.chair === null && !this.self.path.length) {
      const c = chairAt(this.self.x, this.self.y)
      if (c >= 0 && c !== this.sent && freeChairs(this.game).includes(c)) {
        this.sent = c
        if (this.isHost) this.change(claimChair(this.game, this.me, c)); else this.send({ t: "sit", c })
      }
    }
    if (!this.isHost) return
    for (const s of this.game.seats) {
      if (this.game.phase !== "stop") return
      if (!s.bot || !s.alive || s.chair !== null) continue
      const p = this.people.get(s.id)
      if (!p) continue
      let plan = this.bots.get(s.id)
      // si la anfitriona anterior se fue, este relevo decide de nuevo
      if (!plan) this.bots.set(s.id, plan = { at: now + 500, chair: null })
      if (now < plan.at) continue
      const free = freeChairs(this.game)
      if (plan.chair === null || !free.includes(plan.chair)) {
        const best = free.map((c) => ({ c, d: Math.hypot(CHAIR_TILES[c]!.x - p.x, CHAIR_TILES[c]!.y - p.y) + Math.random() })).sort((a, b) => a.d - b.d)[0]
        if (!best) continue
        plan.chair = best.c
        this.route(p, CHAIR_TILES[best.c]!)
        this.send({ t: "bot", id: s.id, ...CHAIR_TILES[best.c]! })
      } else if (!p.path.length && chairAt(p.x, p.y) === plan.chair) this.change(claimChair(this.game, s.id, plan.chair))
    }
  }

  // ---------- dibujo ----------
  private poseOf(p: Person, now: number): { dir: Dir; pose: Pose; frame: number; hop: number } {
    if (p.trip) return { dir: p.dir, pose: p.trip.way === "tubo" || p.trip.way === "agua" ? "sit" : ["barra", "trampilla"].includes(p.trip.way) ? "stand" : "walk", frame: Math.floor(p.step), hop: 0 }
    if (p.kart) return { dir: p.dir, pose: "sit", frame: 0, hop: 3 }
    if (p.ride) { const at = rideAt(RIDES[p.ride.r]!, p.ride.t); return { dir: at.dir, pose: at.pose, frame: Math.floor(p.step), hop: at.z } }
    if (!p.moving && this.scene.jump(Math.round(p.x), Math.round(p.y))) { const k = this.reducedMotion ? 0 : Math.abs(Math.sin(now / 330 + p.x)); return { dir: (["se", "sw", "nw", "ne"] as const)[Math.floor(now / 1037) % 4]!, pose: k > 0.5 ? "work" : "stand", frame: 1, hop: k * 30 } }
    if (p.gol > now) { const k = this.reducedMotion ? 0 : Math.abs(Math.sin(now / 150 + p.x)); return { dir: "sw", pose: "up", frame: k > 0.5 ? 1 : 0, hop: k * 11 } }
    if (now - p.pie < 300) return { dir: p.dir, pose: "patada", frame: now - p.pie < 90 ? 0 : 1, hop: 0 }
    if (p.busy) return { dir: "ne", pose: "work", frame: Math.floor(now / 260), hop: 0 }
    if (p.moving) return { dir: p.dir, pose: "walk", frame: Math.floor(p.step), hop: 0 }
    if (p.corre > now) return { dir: p.dir, pose: "walk", frame: this.reducedMotion ? 0 : Math.floor(now / 70), hop: 0 }
    if (p.dance && !this.muted.has(p.id)) {
      const beat = this.reducedMotion ? 0 : Math.floor(this.latido() ?? now / this.compas)
      return pasoDe(p.baile, beat, this.reducedMotion)
    }
    const x = Math.round(p.x), y = Math.round(p.y)
    const seat = this.scene.seatDir(x, y)
    const c = chairAt(x, y)
    if (seat && !(c >= 0 && this.hiddenChair(c))) return { dir: seat, pose: "sit", frame: 0, hop: 0 }
    const h = p.house ? HOUSE.find((q) => q.id === p.id) : null
    if (h && h.x === x && h.y === y) return { dir: h.dir, pose: h.pose, frame: Math.floor(now / 260), hop: 0 }
    return { dir: p.dir, pose: "stand", frame: 0, hop: 0 }
  }

  /** En los karts la cámara mira tres baldosas por delante del morro: así se ve venir la curva. */
  private delante() { const k = this.self.kart, q = k ? kartAt(k.p + 2, 3.5) : null, n = 3 * Math.min(1, (k?.v ?? 0) / 6 + 0.35); return worldPt(this.self.x + 0.5 + (q?.tx ?? 0) * n, this.self.y + 0.5 + (q?.ty ?? 0) * n, 10) }
  private hiddenChair(c: number) { return this.game.kind === "silla" && running(this.game) && !this.game.chairs.includes(c) }

  render(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number, now: number, dt: number) {
    if (this.paused) return
    this.ratio = dpr
    const { kind } = this.game
    const watching = running(this.game) && this.playing(this.me)
    const frameW = kind === "silla" ? 250 : kind === "colores" ? 258 : kind === "pato" ? 380 : kind === "karts" ? 235 : kind === "pintura" ? 350 : kind === "bomba" ? 320 : kind === "futbol" ? 372 : kind === "bolos" ? 440 : 280
    if (watching !== (this.freeK > 0)) {
      // jugando se ve la zona entera; al acabar vuelve el zoom que tenías
      const next = watching ? Math.max(Math.floor(dpr), Math.min(this.cam.k, Math.floor(Math.min((w * dpr) / frameW, (h * dpr) / (frameW * 1.15)) * (kind === "colores" ? 2 : 1)) / (kind === "colores" ? 2 : 1))) : this.freeK
      this.freeK = watching ? this.cam.k : 0
      const f = next / this.cam.k
      this.cam.x = w / 2 - (w / 2 - this.cam.x) * f; this.cam.y = h / 2 - (h / 2 - this.cam.y) * f
      this.cam.k = next; this.cam.follow = true
    }
    const k = this.cam.k, scale = k / dpr
    if (this.cam.follow) {
      const f = watching ? { silla: worldPt(12.5, 10.3), colores: worldPt(23, 12), tiburon: worldPt(21, 27), pato: worldPt(6, 26.5), bomba: worldPt(64.5, 7.5), pintura: worldPt(52, 8), futbol: worldPt(37, 11.5), bolos: worldPt(29, 101), karts: this.delante() }[kind] : this.room === "cine" && this.scene.seatDir(Math.round(this.self.x), Math.round(this.self.y)) && !this.self.moving ? worldPt(8, 61, 18) : worldPt(this.self.x + 0.5, this.self.y + 0.5, 22 + (this.self.ride ? rideAt(RIDES[this.self.ride.r]!, this.self.ride.t).z : 0))
      const gx = w / 2 - f.x * scale, gy = h * 0.45 - f.y * scale
      const e = this.cam.set ? Math.min(1, dt * (watching && kind === "karts" ? 10 : this.self.ride ? 8 : 5)) : 1
      this.cam.x += (gx - this.cam.x) * e; this.cam.y += (gy - this.cam.y) * e
      this.cam.set = true
    }
    const area = (this.painted_ ??= paintRoom(this.scene))
    // la cámara no se sale de la sala; si cabe entera, se queda centrada. Arriba y abajo se deja sitio a los botones
    const hold = (v: number, from: number, size: number, view: number, a: number, b: number, slack = 1) => { const hi = a - from * scale, lo = view - b - (from + size) * scale; return lo > hi || size * scale <= view * slack ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)) }
    const cx = hold(this.cam.x, area.x, area.w, w, w * 0.1, w * 0.1, 1.15), cy = hold(this.cam.y, area.y, area.h, h, 112, this.editing ? 300 : 130, 0)
    this.cam.x = cx; this.cam.y = cy
    const ox = Math.round(cx * dpr) / dpr, oy = Math.round(cy * dpr) / dpr
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    const cw = ctx.canvas.width, ch = ctx.canvas.height, key = `${cw}x${ch}`
    if (this.fondo?.key !== key) { const c = document.createElement("canvas"); c.width = Math.ceil(cw / 3); c.height = Math.ceil(ch / 3); this.fondo = { key, at: -1e9, c } }
    // el cielo se mueve tan despacio que basta con repintarlo de vez en cuando
    if (now - this.fondo.at > 250) { this.fondo.at = now; drawBackdrop(this.fondo.c.getContext("2d")!, this.fondo.c.width, this.fondo.c.height, now / 3, this.scene.def.sky, 0) }
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(this.fondo.c, 0, 0, cw, ch)
    ctx.imageSmoothingEnabled = false
    ctx.setTransform(k, 0, 0, k, ox * dpr, oy * dpr)

    this.ctx = ctx
    const list: Drawn[] = [], yo = this.self, pies = worldPt(yo.x + 0.5, yo.y + 0.5), hondo = yo.x + yo.y + 0.55
    /** Muebles que te tapan casi entero: entonces se marca tu silueta. */
    let tapado = false
    const frame = this.reducedMotion ? 0 : Math.floor(now / 480)
    // solo se pinta lo que cabe en la pantalla
    const vx0 = -ox / scale, vy0 = -oy / scale, vx1 = vx0 + w / scale, vy1 = vy0 + h / scale
    const seen = (x: number, y: number, sw: number, sh: number) => x < vx1 && y < vy1 && x + sw > vx0 && y + sh > vy0
    const put = (s: Sprite, gx: number, gy: number, depth: number, alpha = 1) => {
      const at = worldPt(gx, gy), sw = s.canvas.width / RES, sh = s.canvas.height / RES
      if (seen(at.x - s.ox, at.y - s.oy, sw, sh)) list.push({ depth, draw: () => { ctx.globalAlpha = alpha; ctx.drawImage(s.canvas, at.x - s.ox, at.y - s.oy, sw, sh); ctx.globalAlpha = 1 } })
    }
    const put0 = (s: Sprite, gx: number, gy: number) => { const at = worldPt(gx, gy); ctx.drawImage(s.canvas, at.x - s.ox, at.y - s.oy, s.canvas.width / RES, s.canvas.height / RES) }
    ctx.drawImage(area.canvas, area.x, area.y, area.w, area.h)
    // solo da la espalda mientras cuenta
    const watchful = !(kind === "pato" && ["ready", "music"].includes(this.game.phase))
    for (const [i, t] of this.things.entries()) if (t.deco) { const s = thingSprite(t, i, this.stateOf(i), this.reducedMotion ? 0 : now, 0), mov = this.moveOf(i, s, now); if (mov) list.push({ depth: -960, draw: () => mov(ctx, () => put0(s, t.x, t.y)) }); else put(s, t.x, t.y, -960) }
    for (const it of this.scene.items) {
      const iw = it.w ?? 1, id = it.d ?? 1, i = this.index.get(it) ?? -1
      if (it.kind === "chair" && this.hiddenChair(chairAt(it.x, it.y))) continue
      const tint = it.kind === "pato" && watchful ? "mira" : it.tint
      const s = i < 0 ? itemSprite(it, frame, tint) : thingSprite(this.things[i]!, i, this.stateOf(i), this.reducedMotion ? 0 : now, frame, tint), at = worldPt(it.x, it.y)
      const sw = s.canvas.width / RES, sh = s.canvas.height / RES, mov = i < 0 ? null : this.moveOf(i, s, now)
      if (!mov && !seen(at.x - s.ox, at.y - s.oy, sw, sh)) continue
      if (!tapado && yo.placed && !yo.ride && !yo.trip && !it.flat && it.x + it.y + Math.max(iw, id) - 1 > hondo && Math.abs(at.x - pies.x) < 90) {
        const m = maskOf(s), tapa = (z: number) => m.on(pies.x - at.x + s.ox, pies.y - z - at.y + s.oy)
        tapado = [8, 18, 28, 36].filter(tapa).length >= 3
      }
      const lay = (depth: number, draw: () => void) => list.push({ depth, draw: mov ? () => mov(ctx, draw) : draw }), whole = (depth: number) => lay(depth, () => put0(s, it.x, it.y))
      if (it.flat) { whole(-1000 + it.x + it.y); continue }
      const n = Math.max(iw, id)
      if (it.solid) { whole(it.x + it.y + (it.kind === "cama" ? -0.4 : iw - 0.5)); continue }
      if (it.kind === "butaca") put(itemSprite({ ...it, kind: "respaldo", flip: false }, 0), it.x, it.y, it.x + it.y + 0.8)
      if (n === 1) { whole(it.x + it.y); continue }
      // los muebles largos se cortan en tiras de una baldosa para que la gente pase por delante y por detrás
      for (let k = 0; k < n; k++) {
        const along = iw > 1
        const from = along ? (k === 0 ? -s.ox : k * 16) : (k === n - 1 ? -s.ox : -(k + 1) * 16)
        const to = along ? (k === n - 1 ? sw - s.ox : (k + 1) * 16) : (k === 0 ? sw - s.ox : -k * 16)
        const sx = (from + s.ox) * RES, wd = (to - from) * RES
        lay(it.x + it.y + k, () => ctx.drawImage(s.canvas, sx, 0, wd, s.canvas.height, at.x + from, at.y - s.oy, to - from, sh))
      }
    }
    if (this.bauOut) this.peek(ctx, list, now)
    // jugando a Colores, los toboganes se aclaran para no tapar el suelo
    const faded = watching && kind === "colores"
    for (const r of RIDES) if (this.inRoom(r.ladder.x, r.ladder.y)) r.cells.forEach((c, i) => put(slideSprite(r, i), c.x, c.y, c.x + c.y + 0.1, faded ? 0.3 : 1))
    if (this.room === "bolera") this.lanes(now, list)
    if (this.room === "calle") list.push({ depth: -970, draw: () => paintTren(ctx, worldPt(this.scene.def.rect.x, this.scene.def.rect.y), this.reducedMotion ? TREN.dura * 0.6 : Date.now()) })
    if (this.room === "feria") this.park(ctx, put, seen, list, false)
    if (this.room === "playa") this.beach(ctx, now, list)
    list.push({ depth: -950, draw: () => { if (this.room === "azotea" || this.room === "playa") this.water(ctx, now); this.floorGame(ctx, now); if (this.room === "estadio") { this.screen(ctx, now); this.publico(ctx, now) } if (this.room === "cine") this.cinema(ctx); this.marks(ctx, now) } })
    for (const q of this.litter) list.push({ depth: q.x + q.y + 0.2, draw: () => this.trash(ctx, q, now) })
    if (this.room === "estadio") {
    const ball = worldPt(this.ball.x, this.ball.y)
    list.push({ depth: this.ball.x + this.ball.y - 0.3, draw: () => {
      ctx.fillStyle = "#0006"; ctx.fillRect(ball.x - 4, ball.y - 1, 8, 3)
      const hop = Math.min(3, Math.hypot(this.ball.vx, this.ball.vy) / 2)
      ctx.fillStyle = "#17131c"; ctx.beginPath(); ctx.arc(ball.x, ball.y - 5 - hop, 5, 0, 7); ctx.fill()
      ctx.fillStyle = "#fffdf5"; ctx.beginPath(); ctx.arc(ball.x, ball.y - 5 - hop, 4, 0, 7); ctx.fill()
      const a = (this.ball.x + this.ball.y) * 3
      ctx.fillStyle = "#17131c"; for (const o of [0, 2.1, 4.2]) ctx.fillRect(ball.x + Math.cos(a + o) * 2.4 - 0.75, ball.y - 5 - hop + Math.sin(a + o) * 2.4 - 0.75, 1.5, 1.5)
    } })
    }
    for (const p of this.people.values()) if (p.placed) list.push({ depth: p.x + p.y + (p.ride ? 1.2 : p.trip && !["puerta", "senal", "ascensor", "metro"].includes(p.trip.way) ? 0.9 : 0.55), draw: () => this.drawPerson(ctx, p, now) })
    for (const p of this.people.values()) if (p.kart) { const at = kartAt(p.kart.p, Math.max(0, this.game.seats.findIndex((s) => s.id === p.id))); put(kartSprite(Math.atan2(at.ty, at.tx) + (p.kart.spin > 0 ? p.kart.spin * 9.7 : 0), SEAT_COLORS[Math.max(0, this.game.seats.findIndex((s) => s.id === p.id))]!), p.x - 0.5, p.y - 0.5, p.x + p.y + 0.5) }
    if (this.marker && now - this.marker.born < 900) {
      const m = worldPt(this.marker.x + 0.5, this.marker.y + 0.5)
      list.push({ depth: -900, draw: () => { ctx.globalAlpha = 0.8; ctx.fillStyle = "#d9ff6b"; for (const [a, b, c] of [[-10, 0, 20], [-6, -2, 12], [-6, 2, 12], [-2, -4, 4], [-2, 4, 4]] as const) ctx.fillRect(Math.round(m.x + a), Math.round(m.y + b), c, 1); ctx.globalAlpha = 1 } })
    }
    list.sort((a, b) => a.depth - b.depth)
    for (const d of list) d.draw()
    if (tapado) { const { dir, pose, frame } = this.poseOf(yo, now), c = silueta(avatarSprite(yo.spec, dir, pose, frame, false)); ctx.globalAlpha = 0.5; ctx.drawImage(c, this.fino(pies.x - FOOT_X), this.fino(pies.y - FOOT_Y), AVATAR_W, AVATAR_H); ctx.globalAlpha = 1 }
    this.lights(ctx, now)
    for (const q of this.sparks) { const old = (now - q.born) / 1600; ctx.globalAlpha = Math.max(0, 1 - old * old); ctx.fillStyle = q.color; ctx.fillRect(Math.round(q.x) - 1, Math.round(q.y) - 1, 3, 3) }
    for (const m of this.motas) pintaMota(ctx, m, now)
    this.glint(ctx, now, seen)
    ctx.globalAlpha = 1

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (this.borde?.key !== key) { const c = document.createElement("canvas"); c.width = Math.ceil(w / 4); c.height = Math.ceil(h / 4); vignette(c.getContext("2d")!, c.width, c.height); this.borde = { key, c } }
    ctx.imageSmoothingEnabled = true; ctx.drawImage(this.borde.c, 0, 0, w, h); ctx.imageSmoothingEnabled = false
    this.overlay(ctx, w, scale, ox, oy, now)
  }

  /** A píxel de pantalla, no de dibujo: así no tiembla al andar. */
  private fino(v: number) { return Math.round(v * this.cam.k) / this.cam.k }
  /** El movimiento de un objeto recién tocado, alrededor de su base; null si está quieto. */
  private moveOf(i: number, s: Sprite, now: number): ((ctx: CanvasRenderingContext2D, draw: () => void) => void) | null {
    const t = this.things[i]!, v = this.objs.get(i), acto = GRACIAS[t.kind]?.acto ?? "nada", k = v ? (now - v.born) / DURA[acto] : 1
    if (!(k >= 0 && k < 1) || this.reducedMotion) return null
    const g = gesto(acto, k), m = maskOf(s), at = worldPt(t.x, t.y), px = at.x - s.ox + (m.x0 + m.x1) / 2, py = at.y - s.oy + (t.deco ? (m.y0 + m.y1) / 2 : m.y1)
    return (ctx, draw) => { ctx.save(); ctx.translate(px + g.dx, py + g.dy); ctx.rotate(g.giro); ctx.scale(g.sx, g.sy); ctx.translate(-px, -py); draw(); ctx.restore() }
  }
  /** Bau se asoma por detrás del objeto en el que hoy se esconde. */
  private peek(ctx: CanvasRenderingContext2D, list: Drawn[], now: number) {
    const b = this.bauOut!, k = (now - b.born) / 2600, t = this.things[b.i]!
    if (k > 1) { this.bauOut = null; return }
    const up = Math.min(1, k * 5, (1 - k) * 5), top = this.topOf(b.i), s = avatarSprite(specForName("Bau"), "sw", "stand", 0, false), h = 24
    list.push({ depth: t.depth - 0.05, draw: () => ctx.drawImage(s, 0, 0, s.width, (s.height * h) / AVATAR_H, Math.round(top.x - AVATAR_W / 2), Math.round(top.y - h * up + 3), AVATAR_W, h) })
  }
  /** Un destello de vez en cuando en lo que aún no has probado. */
  private glint(ctx: CanvasRenderingContext2D, now: number, seen: (x: number, y: number, w: number, h: number) => boolean) {
    if (this.editing || running(this.game)) return
    const turn = Math.floor(now / 1500), k = (now % 1500) / 1500, fresh = this.things.map((t, i) => ({ t, i })).filter(({ t }) => !t.item?.flat && !this.known.has(t.kind) && seen(worldPt(t.x, t.y).x - 8, worldPt(t.x, t.y).y - 40, 16, 40))
    if (!fresh.length) return
    for (let j = 0; j < Math.min(2, fresh.length); j++) {
      const p = this.topOf(fresh[(turn * 7 + j * 5) % fresh.length]!.i), r = (this.reducedMotion ? 0.7 : Math.sin(k * Math.PI)) * 5
      ctx.globalAlpha = 0.95; ctx.fillStyle = "#fffdf5"; ctx.beginPath()
      for (let a = 0; a < 8; a++) { const q = a % 2 ? r * 0.28 : r, u = (a / 8) * Math.PI * 2; ctx.lineTo(p.x + 5 + Math.cos(u) * q, p.y + 6 + Math.sin(u) * q) }
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  /** Los bolos y las bolas de las ocho pistas, a su tamaño en la sala. */
  private lanes(now: number, list: Drawn[]) {
    this.pistas.forEach((q, l) => {
      const x0 = carril(l) + PISTA.ancho / 2, r = q.rueda, ms = r ? now - r.born : 0, golpe = ms - RODAR
      // fuera de partida, la máquina los vuelve a poner sola
      if (!running(this.game) && q.en !== TODOS && now - q.desde > 3_500) { q.en = TODOS; q.rueda = null }
      const foto = r && golpe >= 0 ? r.fotos[Math.min(r.fotos.length - 1, Math.floor((golpe / CAER) * r.fotos.length))]! : null
      const bolos = foto?.bolos ?? DE_PIE(r && golpe < 0 ? r.antes : q.en, SITIOS)
      for (const b of bolos) if (b && !(b.cae && golpe > CAER + 500)) { const y = PISTA.bolos - b.y, at = worldPt(x0 + b.x, y); list.push({ depth: x0 + y, draw: () => bolito(this.ctx!, at, b.cae ? (b.cae.x >= 0 ? 1 : -1) : 0) }) }
      if (r && golpe < 450) { const k = Math.min(1, ms / RODAR), y = golpe < 0 ? PISTA.foul + (PISTA.bolos + 0.36 - PISTA.foul) * k : PISTA.bolos - (foto?.bola.y ?? 0), x = golpe < 0 ? ancho(r.t, k) : foto?.bola.x ?? 0; if (y > PISTA.y) { const at = worldPt(x0 + x, y); list.push({ depth: x0 + y + 0.01, draw: () => { const c = this.ctx!; c.fillStyle = "#0006"; c.fillRect(at.x - 4, at.y - 1, 8, 2); c.fillStyle = "#17131c"; c.beginPath(); c.arc(at.x, at.y - 4, 4.6, 0, 7); c.fill(); c.fillStyle = SEAT_COLORS[l]!; c.beginPath(); c.arc(at.x, at.y - 4, 3.7, 0, 7); c.fill(); c.fillStyle = "#ffffffaa"; c.fillRect(at.x - 2, at.y - 6, 1.5, 1.5) } }) } }
    })
  }
  private ctx: CanvasRenderingContext2D | null = null
  /** Lo que se está decorando y dónde cabría. */
  private marks(ctx: CanvasRenderingContext2D, now: number) {
    const m = this.edit, { rect } = this.scene.def
    if (!m) return
    ctx.globalAlpha = this.reducedMotion ? 0.55 : 0.5 + Math.sin(now / 200) * 0.15
    const c = m.ok ? "#d9ff6b" : "#ff5470"
    if (m.x === -1) diamond(ctx, ORIGIN, rect.x, rect.y + m.y, 0.35, 1.6, c); else if (m.y === -1) diamond(ctx, ORIGIN, rect.x + m.x, rect.y, 1.6, 0.35, c)
    else diamond(ctx, ORIGIN, rect.x + m.x + 0.03, rect.y + m.y + 0.03, m.w - 0.06, m.d - 0.06, c)
    ctx.globalAlpha = 1
  }
  private trash(ctx: CanvasRenderingContext2D, q: XY, now: number) {
    const p = worldPt(q.x + 0.5, q.y + 0.5), k = (q.x * 7 + q.y * 3) % 3, bob = this.reducedMotion ? 0 : Math.abs(Math.sin(now / 260 + q.x)) * 3
    ctx.fillStyle = "#0005"; ctx.fillRect(p.x - 6, p.y - 1, 12, 3)
    if (k === 0) { ctx.fillStyle = "#17131c"; ctx.fillRect(p.x - 4, p.y - 9, 8, 9); ctx.fillStyle = "#e3123d"; ctx.fillRect(p.x - 3, p.y - 8, 6, 7); ctx.fillStyle = "#fffdf5"; ctx.fillRect(p.x - 3, p.y - 6, 6, 2) }
    else if (k === 1) { ctx.fillStyle = "#17131c"; ctx.fillRect(p.x - 6, p.y - 5, 12, 6); ctx.fillStyle = "#ffd23f"; ctx.fillRect(p.x - 5, p.y - 4, 10, 4); ctx.fillStyle = "#7a4a28"; ctx.fillRect(p.x - 5, p.y - 4, 2, 2) }
    else { ctx.fillStyle = "#17131c"; ctx.beginPath(); ctx.arc(p.x, p.y - 4, 5.5, 0, 7); ctx.fill(); ctx.fillStyle = "#fffdf5"; ctx.beginPath(); ctx.arc(p.x, p.y - 4, 4.5, 0, 7); ctx.fill(); ctx.fillStyle = "#cbbfe0"; ctx.fillRect(p.x - 2, p.y - 5, 4, 1); ctx.fillRect(p.x, p.y - 3, 3, 1) }
    ctx.fillStyle = "#17131c"; ctx.beginPath(); ctx.moveTo(p.x - 6, p.y - 22 + bob); ctx.lineTo(p.x + 6, p.y - 22 + bob); ctx.lineTo(p.x, p.y - 13 + bob); ctx.fill()
    ctx.fillStyle = "#d9ff6b"; ctx.beginPath(); ctx.moveTo(p.x - 4, p.y - 21 + bob); ctx.lineTo(p.x + 4, p.y - 21 + bob); ctx.lineTo(p.x, p.y - 15 + bob); ctx.fill()
  }
  /** La pantalla grande: el corto de ahora, con sus subtítulos, o la cartelera del descanso. */
  private cinema(ctx: CanvasRenderingContext2D) {
    const ms = Date.now(), { film, t } = showing(ms), tick = Math.floor(ms / (this.reducedMotion ? 1000 : 66))
    if (tick !== this.filmAt) { this.filmAt = tick; paintFilm(this.film.getContext("2d")!, ms) }
    const r = this.scene.def.rect, o = worldPt(r.x + FILM.along, r.y, FILM.z + FILM.h), w = FILM.len * 16, h = FILM.h
    ctx.save()
    ctx.transform(1, 0.5, 0, 1, o.x, o.y)
    ctx.drawImage(this.film, 0, 0, w, h)
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round"
    const put = (text: string, y: number, font: string, color: string) => { ctx.font = font; ctx.lineWidth = 2.5; ctx.strokeStyle = "#0a0508"; ctx.strokeText(text, w / 2, y, w - 10); ctx.fillStyle = color; ctx.fillText(text, w / 2, y, w - 10) }
    if (t < 0) { put(film.by, h * 0.24, "600 9px system-ui, sans-serif", "#ff9acb"); put(film.title, h * 0.5, "16px Bungee, system-ui, sans-serif", "#ffe066"); put(`Empieza en ${Math.ceil(-t)}`, h * 0.78, "700 10px system-ui, sans-serif", "#fffdf5") }
    else { const line = subtitle(ms); if (line) put(line, h - 9, "700 9px system-ui, sans-serif", "#fffdf5") }
    ctx.restore()
  }

  /** Noria, tiovivo y montaña rusa. */
  private park(ctx: CanvasRenderingContext2D, put: (s: Sprite, x: number, y: number, depth: number, alpha?: number) => void, seen: (x: number, y: number, w: number, h: number) => boolean, list: Drawn[], faded: boolean) {
    const t = this.reducedMotion ? 3 : (Date.now() % 960_000) / 1000, riders = [...this.people.values()].filter((p) => p.ride && RIDES[p.ride.r]!.kind)
    const near = (x: number, y: number, z: number, r: number) => { const q = worldPt(x, y, z); return seen(q.x - r, q.y - r, r * 2, r * 2) }
    if (near(NORIA.x + 0.5, NORIA.y + 0.5, 70, 110)) {
      const base = NORIA.x + NORIA.y, alpha = faded ? 0.25 : 1, a = RIDE_ANGLE.noria(t)
      put(wheelLegs(), NORIA.x - 4, NORIA.y - 1, base - 1, alpha)
      put(wheelSprite(a), NORIA.x - 4, NORIA.y, base - 0.5, alpha)
      const cabins = Array.from({ length: CABINS }, (_, i) => ({ at: noriaAt(a + (i / CABINS) * Math.PI * 2), color: SEAT_COLORS[i % 4]! }))
      const mine = riders.filter((p) => RIDES[p.ride!.r]!.kind === "noria" && p.ride!.t > 0.5).map((p) => ({ at: rideAt(RIDES[p.ride!.r]!, p.ride!.t), color: "#d9ff6b" })).filter((q) => q.at.pose === "sit")
      const cab = (s: Sprite, q: { x: number; y: number; z: number }, depth: number) => { const o = worldPt(q.x, q.y, q.z); list.push({ depth, draw: () => { ctx.globalAlpha = alpha; ctx.drawImage(s.canvas, o.x - s.ox, o.y - s.oy, s.canvas.width / RES, s.canvas.height / RES); ctx.globalAlpha = 1 } }) }
      for (const c of cabins) if (!mine.some((m) => Math.hypot((m.at.x - c.at.x) * 18, m.at.z - c.at.z) < 26)) { cab(cabinSprite(c.color, false), c.at, base - 0.3); cab(cabinSprite(c.color, true), c.at, base - 0.2) }
      for (const m of mine) { cab(cabinSprite(m.color, false), m.at, m.at.x + m.at.y + 1.1); cab(cabinSprite(m.color, true), m.at, m.at.x + m.at.y + 1.3) }
    }
    if (near(TIOVIVO.x + 0.5, TIOVIVO.y + 0.5, 40, 100)) {
      const base = TIOVIVO.x + TIOVIVO.y, a = RIDE_ANGLE.tiovivo(t)
      put(carouselBase(), TIOVIVO.x - 2, TIOVIVO.y - 2, base - 3)
      put(carouselRoof(a), TIOVIVO.x - 2, TIOVIVO.y - 2, base + 3.4)
      const mine = riders.filter((p) => RIDES[p.ride!.r]!.kind === "tiovivo").map((p) => rideAt(RIDES[p.ride!.r]!, p.ride!.t)).filter((q) => q.pose === "sit")
      const horse = (q: { x: number; y: number; z: number }, color: string) => { const s = horseSprite(Math.atan2(q.x - TIOVIVO.x, -(q.y - TIOVIVO.y)), color), o = worldPt(q.x - 0.5, q.y - 0.5, q.z); list.push({ depth: q.x + q.y + 1, draw: () => ctx.drawImage(s.canvas, o.x - s.ox, o.y - s.oy, s.canvas.width / RES, s.canvas.height / RES) }) }
      for (let i = 0; i < 8; i++) { const q = tiovivoAt(a + (i / 8) * Math.PI * 2); if (!mine.some((m) => Math.hypot(m.x - q.x, m.y - q.y) < 1.1)) horse(q, i % 2 ? "#fffdf5" : SEAT_COLORS[(i / 2) % 4]!) }
      for (const m of mine) horse(m, "#d9ff6b")
    }
    for (let i = 0; i < COASTER.length; i += CHUNK_LEN) { const c = COASTER[i]!; if (near(c.x, c.y, c.z / 2, 90)) { const s = trackSprite(i), m = COASTER[(i + 2) % COASTER.length]!; put(s.s, s.x, s.y, m.x + m.y + 0.6) } }
    // un tren de tres vagones que no para, y uno por cada persona subida
    const train = (time: number, color: string, k: number) => { const q = coasterAt((((time - k * 0.14) % COASTER_TIME) + COASTER_TIME) % COASTER_TIME), s = carSprite(Math.atan2(q.dy, q.dx), color), o = worldPt(q.x - 0.5, q.y - 0.5, q.z); if (near(q.x, q.y, q.z, 40)) list.push({ depth: q.x + q.y + 1.1, draw: () => ctx.drawImage(s.canvas, o.x - s.ox, o.y - s.oy, s.canvas.width / RES, s.canvas.height / RES) }) }
    for (let k = 0; k < 3; k++) train(t, k ? "#6ad7ff" : "#ffd23f", k)
    for (const p of riders) if (RIDES[p.ride!.r]!.kind === "rusa" && p.ride!.t > 0.8 && p.ride!.t < 0.8 + COASTER_TIME) train(p.ride!.t - 0.8, "#d9ff6b", 0)
  }

  /** El cable de la tirolina y la hoguera. */
  private beach(ctx: CanvasRenderingContext2D, now: number, list: Drawn[]) {
    const riders = [...this.people.values()].filter((p) => p.ride)
    const c0 = worldPt(CABLE.from.x + 0.5, CABLE.from.y + 0.5, CABLE.from.z), c1 = worldPt(CABLE.to.x + 0.5, CABLE.to.y + 0.5, CABLE.to.z), zip = riders.find((p) => RIDES[p.ride!.r]!.kind === "tirolina" && p.ride!.t > 1.7 && p.ride!.t < 4.3)
    list.push({ depth: 109, draw: () => {
      ctx.strokeStyle = "#17131c"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(c0.x, c0.y)
      const h = zip && worldPt(zip.x + 0.5, zip.y + 0.5, rideAt(RIDES[zip.ride!.r]!, zip.ride!.t).z + 48)
      if (h) ctx.lineTo(h.x, h.y)
      ctx.lineTo(c1.x, c1.y); ctx.stroke(); ctx.strokeStyle = "#fffdf5"; ctx.lineWidth = 0.8; ctx.stroke()
    } })
    { const q = worldPt(FIRE.x + 0.5, FIRE.y + 0.5, 6); list.push({ depth: FIRE.x + FIRE.y + 0.2, draw: () => {
      const f = this.reducedMotion ? 0 : now / 110
      for (const [w, h, col] of [[8, 24, "#ff5a2c"], [6, 17, "#ffa62b"], [3.4, 10, "#fff2a8"]] as const) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(q.x - w, q.y); ctx.quadraticCurveTo(q.x - w, q.y - h * 0.5, q.x + Math.sin(f + w) * 2.5, q.y - h - Math.sin(f * 1.7 + w) * 3); ctx.quadraticCurveTo(q.x + w, q.y - h * 0.5, q.x + w, q.y); ctx.fill() }
    } }) }
  }

  private water(ctx: CanvasRenderingContext2D, now: number) {
    // brillos que se mueven y ondas donde alguien cae
    const t = this.reducedMotion ? 0 : now / 700
    ctx.fillStyle = "#c9f3ff"
    if (this.room === "azotea") for (let i = 0; i < 90; i++) {
      const x = POOL.x + 0.6 + ((i * 7.31) % (POOL.w - 1.2)), y = POOL.y + 0.8 + ((i * 3.77) % (POOL.d - 1.4)), k = Math.sin(t + i * 1.7)
      if (k < 0.2) continue
      const q = worldPt(x, y, -5)
      ctx.globalAlpha = k * 0.5; ctx.fillRect(Math.round(q.x + k * 3), Math.round(q.y), 5, 1)
    }
    // las olas del mar llegan en filas
    if (this.room === "playa") for (let i = 0; i < 70; i++) {
      const y = SEA.y + (((i % 7) * 1.4 + t * 0.5) % (SEA.d - 0.3)), x = SEA.x + 0.4 + ((i * 5.7) % (SEA.w - 1.6)), q = worldPt(x, y, -5), e = worldPt(x + 0.8, y, -5)
      ctx.globalAlpha = 0.45 * (1 - (y - SEA.y) / SEA.d) + 0.15; ctx.strokeStyle = "#e6faff"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(e.x, e.y); ctx.stroke()
    }
    ctx.globalAlpha = 1
  }

  /** Lo que se ilumina en el suelo según la partida. */
  private floorGame(ctx: CanvasRenderingContext2D, now: number) {
    const g = this.game, live = running(g) && g.phase !== "win"
    if (g.kind === "colores" && live) {
      const b = boardOf(g), a = ARENA.colores, gone = g.phase === "out"
      ctx.font = "700 9px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"
      b.tiles.forEach((c, i) => {
        const x = a.x + (i % a.w), y = a.y + Math.floor(i / a.w), off = c < 0 || (gone && c !== b.target)
        diamond(ctx, ORIGIN, x + 0.03, y + 0.03, 0.94, 0.94, off ? "#120b20" : COLORS[c]!.hex)
        if (off) return
        const q = worldPt(x + 0.5, y + 0.5); ctx.fillStyle = "#17131c99"; ctx.fillText(COLORS[c]!.mark, q.x, q.y + 0.5)
      })
    } else if (this.room === "recreativos") {
      // sin partida, el suelo luce solo
      const a = ARENA.colores, beat = this.reducedMotion ? 0 : Math.floor(now / 900)
      ctx.globalAlpha = 0.55
      for (let i = 0; i < 64; i++) diamond(ctx, ORIGIN, a.x + (i % 8) + 0.04, a.y + Math.floor(i / 8) + 0.04, 0.92, 0.92, COLORS[((i % 8) + Math.floor(i / 8) + beat) % 5]!.hex)
      ctx.globalAlpha = 1
    }
    if (g.kind === "pintura" && running(g)) {
      const a = ARENA.pintura
      this.paint.forEach((v, i) => { if (v >= 0) { const x = a.x + (i % a.w), y = a.y + Math.floor(i / a.w), c = SEAT_COLORS[v]!; diamond(ctx, ORIGIN, x + 0.03, y + 0.03, 0.94, 0.94, c); ctx.globalAlpha = 0.35; diamond(ctx, ORIGIN, x + 0.12, y + 0.12, 0.3, 0.2, "#ffffff"); ctx.globalAlpha = 1 } })
    }
    if (g.kind === "bomba" && g.phase === "music") {
      const h = holderOf(g), p = h && this.people.get(h.id)
      if (p) { const q = worldPt(p.x + 0.5, p.y + 0.5), k = this.reducedMotion ? 0.5 : (now / 700) % 1; ctx.strokeStyle = "#e3123d"; ctx.lineWidth = 2; for (const e of [k, (k + 0.5) % 1]) { ctx.globalAlpha = 1 - e; ctx.beginPath(); ctx.ellipse(q.x, q.y, 8 + e * 22, 4 + e * 11, 0, 0, 7); ctx.stroke() } ctx.globalAlpha = 1 }
    }
    if (g.kind === "pato" && g.phase === "stop") { ctx.globalAlpha = 0.28; diamond(ctx, ORIGIN, ARENA.pato.x, PATO.finish, ARENA.pato.w, PATO_LEN + 1, "#e3123d"); ctx.globalAlpha = 1 }
    if (g.kind === "tiburon" && live && (g.phase === "stop" || g.phase === "out")) {
      const b = boardOf(g), a = ARENA.tiburon, out = g.phase === "out"
      if (!out) {
        ctx.globalAlpha = this.reducedMotion ? 0.5 : 0.38 + Math.sin(now / 90) * 0.16
        for (const y of b.rows) diamond(ctx, ORIGIN, a.x, a.y + y + 0.04, a.w, 0.92, "#e3123d", -5)
        for (const x of b.cols) diamond(ctx, ORIGIN, a.x + x + 0.04, a.y, 0.92, a.d, "#e3123d", -5)
        ctx.globalAlpha = 1
      }
      // asoman en el borde y cruzan cuando se acaba el tiempo
      const run = out ? Math.min(1, g.t / 900) * (a.w + 1.4) : 0
      if (!out || g.t < 900) { for (const y of b.rows) this.fin(ctx, a.x - 0.7 + run, a.y + y + 0.5, 1); for (const x of b.cols) this.fin(ctx, a.x + x + 0.5, a.y - 0.7 + run, -1) }
    }
    for (const k of this.splashes) {
      const q = worldPt(k.x + 0.5, k.y + 0.5, -4), e = (now - k.born) / 700
      ctx.globalAlpha = 1 - e; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.ellipse(q.x, q.y, 6 + e * 20, 3 + e * 10, 0, 0, 7); ctx.stroke()
      ctx.fillStyle = "#e6faff"; for (let i = 0; i < 9; i++) { const u = (i / 9) * 6.28; ctx.fillRect(Math.round(q.x + Math.cos(u) * (4 + e * 16)), Math.round(q.y - Math.sin(e * 3.1) * (14 + (i % 3) * 5) + Math.sin(u) * 5), 2, 2) }
      ctx.globalAlpha = 1
    }
  }

  private fin(ctx: CanvasRenderingContext2D, x: number, y: number, way: 1 | -1) {
    const q = worldPt(x, y, -5)
    ctx.fillStyle = "#e6faff"; ctx.fillRect(q.x - 9, q.y + 1, 18, 1); ctx.fillRect(q.x - 6, q.y + 3, 12, 1)
    for (const [d, c] of [[1.5, "#17131c"], [0, "#7d8fa6"]] as const) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(q.x - way * (8 + d), q.y + 1 + d); ctx.quadraticCurveTo(q.x - way * 2, q.y - 6, q.x - way * (5 + d), q.y - 15 - d); ctx.quadraticCurveTo(q.x + way * 6, q.y - 11, q.x + way * (7 + d), q.y + 1 + d); ctx.fill() }
  }

  /** La pantalla del escenario: lo último que se dijo subido ahí, o el marcador. */
  private screen(ctx: CanvasRenderingContext2D, now: number) {
    const o = worldPt(SCREEN.along, SCREEN.y, SCREEN.z + SCREEN.h)
    ctx.save()
    ctx.transform(1, 0.5, 0, 1, o.x, o.y)
    const w = SCREEN.len * 16, h = SCREEN.h
    ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip()
    ctx.textBaseline = "middle"
    const goal = this.shot && now - this.shot.born < 3000 ? this.shot.text : null
    const text = goal ?? this.said?.text ?? "HOTEL DANZ"
    ctx.font = "17px Bungee, system-ui, sans-serif"; ctx.textAlign = "left"
    const tw = ctx.measureText(text).width
    ctx.fillStyle = goal ? "#ffd23f" : "#d9ff6b"
    const x = tw <= w - 10 ? (w - tw) / 2 : w - ((this.reducedMotion ? w * 1000 : now) / 26) % (w + tw)
    ctx.fillText(text, x, h * 0.42)
    ctx.font = "700 9px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#ff9acb"
    ctx.fillText(this.said && !goal ? this.said.who : `${TEAM_NAMES[0].toUpperCase()} ${this.points()[0]} - ${this.points()[1]} ${TEAM_NAMES[1].toUpperCase()}`, w / 2, h * 0.82, w - 8)
    // rejilla de leds
    ctx.fillStyle = "#24103f55"; for (let y = 0; y < h; y += 2) ctx.fillRect(0, y, w, 0.7)
    ctx.restore()
  }

  /** La grada se anima: se sienta, se levanta alguno y con el gol salta todo el mundo. */
  private publico(ctx: CanvasRenderingContext2D, now: number) {
    const gol = this.shot !== null && now - this.shot.born < 3000
    for (const q of (this.grada ??= PUBLICO(this.scene.def.rect).map((p) => ({ ...p, spec: specForName(`grada ${p.n}`) })))) {
      const t = this.reducedMotion ? 0 : now / 170 + q.n * 1.7, solo = !this.reducedMotion && Math.floor(now / 1900 + q.n * 0.37) % 9 === 0
      const k = gol || solo ? Math.abs(Math.sin(t)) : 0, at = worldPt(q.x, q.y, q.z), s = avatarSprite(q.spec, q.lado, gol || solo ? "up" : "stand", k > 0.5 ? 1 : 0)
      ctx.drawImage(s, this.fino(at.x - FOOT_X), this.fino(at.y - FOOT_Y - k * (gol ? 9 : 3)), AVATAR_W, AVATAR_H)
    }
  }
  private grada: Array<ReturnType<typeof PUBLICO>[number] & { spec: AvatarSpec }> | null = null

  private points(): Score { return this.game.kind === "futbol" && running(this.game) ? [this.game.chairs[0] ?? 0, this.game.chairs[1] ?? 0] : this.score }

  private drawPerson(ctx: CanvasRenderingContext2D, p: Person, now: number) {
    const { dir, pose, frame, hop } = this.poseOf(p, now)
    const blink = pose !== "walk" && (now + p.id.length * 977 + p.x * 613) % 4200 < 140
    const oscuro = (this.room === "club" || this.room === "nave") && !(this.game.kind === "silla" && this.game.phase === "stop") && !(this.room === "club" && inside(DANCE, Math.round(p.x), Math.round(p.y)))
    // a quien has bloqueado se le ve pasar, pero como una sombra: sin cara, ropa ni nada en las manos
    const nadie = this.muted.has(p.id)
    const base = avatarSprite(p.spec, dir, pose, frame, blink), sprite = nadie ? silueta(base, SOMBRA) : oscuro ? iluminada(base) : base
    const at = worldPt(p.x + 0.5, p.y + 0.5)
    if (p.fall) {
      // se lo traga el suelo (o el tiburón)
      const k = Math.min(1, (now - p.fall.born) / 700)
      if (k >= 1) return
      ctx.globalAlpha = 1 - k * 0.6
      const show = AVATAR_H * (1 - k)
      ctx.drawImage(sprite, 0, 0, sprite.width, sprite.height * (1 - k), Math.round(at.x - FOOT_X), Math.round(at.y - show), AVATAR_W, show)
      ctx.globalAlpha = 1
      return
    }
    if (p.trip) { this.drawTrip(ctx, p, p.trip, sprite, at); return }
    if (!p.ride && !p.kart && isWater(p.x, p.y)) { this.drawSwimmer(ctx, p, sprite, now); return }
    const lift = p.ride ? 0 : this.floorZ(Math.round(p.x), Math.round(p.y)) + (pose === "sit" ? this.scene.seatLift(Math.round(p.x), Math.round(p.y)) : 0)
    const seat = running(this.game) && (this.game.kind === "pintura" || this.game.kind === "karts" || this.game.kind === "futbol") ? this.game.seats.findIndex((s) => s.id === p.id && s.alive) : -1
    if (seat >= 0 && !p.kart) { ctx.fillStyle = "#17131c"; ctx.beginPath(); ctx.ellipse(at.x, at.y, 12, 6, 0, 0, 7); ctx.fill(); ctx.fillStyle = this.game.kind === "futbol" ? TEAM[seat % 2]! : SEAT_COLORS[seat]!; ctx.beginPath(); ctx.ellipse(at.x, at.y, 10, 5, 0, 0, 7); ctx.fill() }
    if (p.id === this.me && seat < 0 && !p.kart) {
      // aro de color bajo los pies: aquí estás tú
      ctx.fillStyle = "#d9ff6b"; ctx.globalAlpha = 0.55
      ctx.beginPath(); ctx.ellipse(at.x, at.y, 10, 5, 0, 0, Math.PI * 2); ctx.fill()
    }
    ctx.fillStyle = "#000"; ctx.globalAlpha = p.kart || (p.ride && hop > 60) ? 0 : 0.28
    ctx.beginPath(); ctx.ellipse(at.x, at.y + 0.5, 7, 3.2, 0, 0, Math.PI * 2); ctx.fill()
    ctx.globalAlpha = 1
    const x = this.fino(at.x - FOOT_X), y = this.fino(at.y - FOOT_Y - lift - hop)
    // lo que le hayan hecho los objetos: tamaño, vuelo y voltereta
    const size = p.talla ? tallaDe(p.talla.k, p.talla.born, p.talla.until, now) : 1, fk = p.flota ? (now - p.flota.born) / 5200 : 1, fly = fk < 1 ? Math.sin(Math.min(1, fk * 1.25) * Math.PI * 0.5) * (fk > 0.8 ? (1 - fk) / 0.2 : 1) * 46 : 0, vk = (now - p.volt) / 720, roll = p.volt && vk < 1 && !this.reducedMotion
    if (p.flota && fk >= 1) p.flota = null
    if (p.talla && now > p.talla.until + 400) p.talla = null
    const foot = at.y - lift - hop
    ctx.save()
    ctx.translate(at.x, foot - fly - (roll ? Math.sin(vk * Math.PI) * 26 : 0)); ctx.scale(size, size)
    if (roll) { ctx.translate(0, -20); ctx.rotate(vk * Math.PI * 2 * (dir === "sw" || dir === "nw" ? -1 : 1)); ctx.translate(0, 20) } else if (fly > 1 && !this.reducedMotion) ctx.rotate(Math.sin(now / 400) * 0.08)
    ctx.translate(-at.x, -foot)
    if (p.flota?.globo) { ctx.strokeStyle = "#fffdf5"; ctx.lineWidth = 0.8; for (const [a, c] of [[-7, "#ff5fa8"], [0, "#ffd23f"], [7, "#6ad7ff"]] as const) { ctx.beginPath(); ctx.moveTo(x + 12, y + 18); ctx.lineTo(x + 12 + a, y - 14); ctx.stroke(); ctx.fillStyle = "#17131c"; ctx.beginPath(); ctx.ellipse(x + 12 + a, y - 21, 6, 7.4, 0, 0, 7); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x + 12 + a, y - 21, 5, 6.4, 0, 0, 7); ctx.fill() } }
    // respira: de cintura para arriba sube y baja medio píxel
    const aire = pose === "stand" && !p.moving && !this.reducedMotion && !p.spec.dog && (now + p.id.length * 613 + p.x * 377) % 2600 < 1300 ? 0.5 : 0, corte = 26
    if (aire) { const hd = sprite.height / AVATAR_H; ctx.drawImage(sprite, 0, corte * hd, sprite.width, sprite.height - corte * hd, x, y + corte, AVATAR_W, AVATAR_H - corte); ctx.drawImage(sprite, 0, 0, sprite.width, corte * hd, x, y + aire, AVATAR_W, corte) } else ctx.drawImage(sprite, x, y, AVATAR_W, AVATAR_H)
    if (nadie) { ctx.restore(); return }
    if (p.gorro && now < p.gorro.until) gorro(ctx, p.gorro.k, x + 12, y + (pose === "sit" ? 9 : 3))
    if (p.moja > now) { ctx.fillStyle = "#8fe3ff"; for (let i = 0; i < 5; i++) { const q = this.reducedMotion ? 0.4 : (now / 700 + i * 0.37) % 1; ctx.globalAlpha = 1 - q; ctx.fillRect(x + 4 + ((i * 7) % 17), y + 8 + q * 26, 1.6, 3.4) } ctx.globalAlpha = 1 }
    if (p.id === this.me && this.job === "botones") {
      // la maleta, a la cabeza
      const b = p.moving && !this.reducedMotion ? Math.round(Math.sin(p.step) * 1) : 0, my = y - 9 + b
      ctx.fillStyle = "#17131c"; ctx.fillRect(x + 1, my - 1, 22, 14); ctx.fillRect(x + 8, my - 4, 8, 4)
      ctx.fillStyle = "#e3123d"; ctx.fillRect(x + 2, my, 20, 12); ctx.fillStyle = "#ffd23f"; ctx.fillRect(x + 5, my, 2, 12); ctx.fillRect(x + 17, my, 2, 12)
    }
    if (p.id.startsWith("bot:")) { ctx.fillStyle = "#17131c"; ctx.fillRect(x + 11, y - 5, 2, 7); ctx.fillStyle = Math.floor(now / 500) % 2 ? "#6ad7ff" : "#ff5470"; ctx.fillRect(x + 10, y - 8, 4, 4) }
    if (p.drink === 5) {
      const hx = x + (dir === "se" || dir === "ne" ? 16 : 1), hy = y + (pose === "sit" ? 26 : 19)
      ctx.fillStyle = "#17131c"; ctx.fillRect(hx - 1, hy - 4, 9, 13); ctx.fillStyle = "#fffdf5"; ctx.fillRect(hx, hy + 1, 7, 7); ctx.fillStyle = "#e3123d"; ctx.fillRect(hx + 1, hy + 1, 1, 7); ctx.fillRect(hx + 5, hy + 1, 1, 7); ctx.fillStyle = "#ffe066"; ctx.fillRect(hx, hy - 3, 7, 4)
    } else if (p.drink > 5) comida(ctx, p.drink, x + (dir === "se" || dir === "ne" ? 17 : 1), y + (pose === "sit" ? 27 : 21))
    else if (p.drink) {
      const right = dir === "se" || dir === "ne"
      vaso(ctx, p.drink - 1, x + (right ? 18 : 1) + 1.5, y + (pose === "sit" ? 32 : 26), 0.5)
    }
    if (p.corona) {
      this.crown(ctx, x, y - 6 + (pose === "sit" ? 6 : 0) + (this.reducedMotion ? 0 : Math.round(Math.sin(now / 300))))
    }
    ctx.restore()
  }

  /** Cruzando: se asoma por la puerta, se cuela por el agujero o cae de la planta de arriba. */
  private drawTrip(ctx: CanvasRenderingContext2D, p: Person, trip: NonNullable<Person["trip"]>, sprite: HTMLCanvasElement, at: XY) {
    const k = Math.min(1, trip.t / TRIP[trip.way][trip.out ? 0 : 1]), out = trip.out ? k : 1 - k
    let dx = trip.d.x, dy = trip.d.y, z = 0, alpha = 1, show = 1
    if (["puerta", "senal", "ascensor", "tubo", "metro"].includes(trip.way)) { dx *= out * 0.8; dy *= out * 0.8; alpha = Math.min(1, (1 - out) * 1.8); if (trip.way === "tubo") z = out * 18 }
    else if (trip.out) { const step = Math.min(1, k * 2.6), sink = Math.max(0, (k - 0.4) / 0.6); dx *= step; dy *= step; show = 1 - sink }
    else { dx = trip.way === "agua" ? -out * 3 : 0; dy = trip.way === "agua" ? -out * 3 : 0; z = trip.way === "agua" ? out * 110 + Math.sin(k * Math.PI) * 50 : trip.way === "barra" ? out * 120 : out * out * 170 }
    const q = worldPt(p.x + 0.5 + dx, p.y + 0.5 + dy)
    ctx.globalAlpha = 0.25; ctx.fillStyle = "#000"; if (show === 1) { ctx.beginPath(); ctx.ellipse(at.x, at.y + 0.5, 7, 3.2, 0, 0, 7); ctx.fill() }
    ctx.globalAlpha = alpha
    ctx.drawImage(sprite, 0, 0, sprite.width, sprite.height * show, Math.round(q.x - FOOT_X), Math.round(q.y - FOOT_Y * show - z), AVATAR_W, AVATAR_H * show)
    ctx.globalAlpha = 1
  }

  private drawSwimmer(ctx: CanvasRenderingContext2D, p: Person, sprite: HTMLCanvasElement, now: number) {
    const bob = this.reducedMotion ? 0 : Math.sin(now / 420 + p.x) * 1.2, show = 24, at = worldPt(p.x + 0.5, p.y + 0.5, -5)
    ctx.fillStyle = "#17699566"; ctx.beginPath(); ctx.ellipse(at.x, at.y + 3, 9, 4, 0, 0, 7); ctx.fill()
    const y = Math.round(at.y - show + bob) + 2
    ctx.drawImage(sprite, 0, 0, sprite.width, (sprite.height * show) / AVATAR_H, Math.round(at.x - FOOT_X), y, AVATAR_W, show)
    ctx.strokeStyle = p.id === this.me ? "#d9ff6b" : "#ffffff"; ctx.lineWidth = 1.4
    ctx.beginPath(); ctx.ellipse(at.x, at.y + 2, 10 + (p.moving ? Math.sin(now / 120) : 0), 4.4, 0, 0, Math.PI); ctx.stroke()
    ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.ellipse(at.x, at.y + 3, 14, 6, 0, 0.3, Math.PI - 0.3); ctx.stroke(); ctx.globalAlpha = 1
    if (p.corona) this.crown(ctx, Math.round(at.x - FOOT_X), y - 6)
  }
  private crown(ctx: CanvasRenderingContext2D, x: number, cy: number) {
    ctx.fillStyle = "#1b1522"; ctx.fillRect(x + 6, cy - 1, 11, 7)
    ctx.fillStyle = "#f2c14e"; ctx.fillRect(x + 7, cy + 2, 9, 3)
    for (const dx of [7, 11, 15]) ctx.fillRect(x + dx, cy, 1, 3)
    ctx.fillStyle = "#e94f6b"; ctx.fillRect(x + 11, cy + 3, 1, 1)
  }

  private lights(ctx: CanvasRenderingContext2D, now: number) {
    if (now < this.posa) return
    const quiet = this.game.kind === "silla" && this.game.phase === "stop"
    const t = this.reducedMotion ? 0 : now
    ctx.save()
    if (quiet) {
      // se para la música: la sala se apaga y solo queda la silla
      ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 0.45; ctx.fillStyle = "#4a3f86"
      ctx.fillRect(-WORLD_W, -WORLD_H, WORLD_W * 3, WORLD_H * 3)
      ctx.globalAlpha = 1
    }
    const off = this.things.some((q, i) => q.kind === "interruptor" && this.stateOf(i) === 1)
    if (off) {
      // alguien ha apagado la luz: quedan las lámparas
      ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = "#4d4478"
      ctx.fillRect(-WORLD_W, -WORLD_H, WORLD_W * 3, WORLD_H * 3)
    }
    if (this.show) {
      // se hace de noche mientras dura la traca
      const e = (now - this.show.born) / 1000
      ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 0.6 * Math.max(0, Math.min(1, e * 2, 7.2 - e)); ctx.fillStyle = "#3b3478"
      ctx.fillRect(-WORLD_W, -WORLD_H, WORLD_W * 3, WORLD_H * 3)
      ctx.globalAlpha = 1
    }
    if ((this.room === "club" || this.room === "nave") && !quiet) this.noche(ctx, t)
    if (this.room === "cine") {
      // a oscuras: solo alumbra la pantalla
      ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = "#8a78ad"
      const { x, y, w, d } = this.scene.def.rect, H = this.scene.def.wallH
      ctx.beginPath(); for (const q of [worldPt(x, y + d, H), worldPt(x, y, H), worldPt(x, y), worldPt(x + w, y), worldPt(x + w, y + d, -20), worldPt(x, y + d, -20)]) ctx.lineTo(q.x, q.y); ctx.fill()
    }
    ctx.globalCompositeOperation = "lighter"
    const glow = (x: number, y: number, z: number, r: number, c: string, a: number) => { const q = worldPt(x, y, z); pool(ctx, q.x, q.y, r, c, a) }
    for (const [i, q] of this.things.entries()) {
      const l = LUZ[q.kind], n = this.stateOf(i)
      if (!l || !encendida(q.kind, n)) continue
      const right = q.deco?.side === "right", mid = q.deco ? 0.7 : 0.5
      glow(q.x + (q.deco ? (right ? mid : 0.1) : q.at.w / 2), q.y + (q.deco ? (right ? 0.1 : mid) : q.at.d / 2), l[0], l[1], colorDe(q, n), off ? 0.6 : 0.34)
    }
    switch (this.room) {
      case "club":
        if (!quiet) {
          glow(DANCE.x + DANCE.w / 2, DANCE.y + DANCE.d / 2, 0, 92, PARTY[Math.floor(t / 492) % PARTY.length]!, 0.24)
          for (let i = 0; i < 9; i++) { const a = t / 1500 + (i / 9) * Math.PI * 2; glow(DANCE.x + DANCE.w / 2 + Math.cos(a) * 2.1, DANCE.y + DANCE.d / 2 + Math.sin(a) * 2, 0, 6, PARTY[i % PARTY.length]!, 1) }
        }
        glow(14, 3.4, 0, 76, "#ff7ab8", 0.3); glow(3, 10, 0, 64, "#ffd27a", 0.3); glow(12.5, 10, 0, 104, quiet ? "#fff2c2" : "#b18cff", quiet ? 0.4 : 0.24)
        break
      case "recreativos": for (const m of MACHINES) if (this.inRoom(m.x, m.y)) glow(m.x + 0.5, 1.4, 0, 22, m.tint, 0.5); break
      case "estadio": for (const [x, y] of [[33, 9], [41, 9], [37, 13]] as const) glow(x, y, 0, 100, "#fff2c2", 0.16); break
      case "gallinero": { const mira = !(this.game.kind === "pato" && ["ready", "music"].includes(this.game.phase)); glow(DUCK.x + 1, DUCK.y + 1, 0, 58, mira ? "#ff4a4a" : "#ffe27a", 0.5); break }
      case "feria": glow(TIOVIVO.x + 0.5, TIOVIVO.y + 0.5, 30, 80, "#ffd27a", 0.28); break
      case "playa": glow(FIRE.x + 0.5, FIRE.y + 0.5, 6, 80 + (t ? Math.sin(t / 130) * 5 : 0), "#ff9a3c", 0.45); break
      case "discos": glow(64, 80, 0, 110, "#ffd27a", 0.2); break
      case "bolera": glow(31, 95, 10, 150, "#ff9ad0", 0.26); glow(35, 106, 0, 110, "#b18cff", 0.18); break
      case "nave": for (let i = 0; i < 4; i++) glow(5 + i * 3, 100 + (t ? Math.sin(t / 700 + i * 1.7) * 2.6 : 0), 0, 46, PARTY[(i + Math.floor(t / 984)) % PARTY.length]!, 0.42); break
      case "vestibulo": glow(27.5, 66.5, 0, 90, "#ffd27a", 0.24); break
      case "cafeteria": glow(48, 62, 0, 90, "#ffd27a", 0.22); break
      case "tienda": glow(66, 61, 0, 70, "#ff9acb", 0.25); break
      case "cine": glow(8, 60.5, 0, 150, showing(Date.now()).t < 0 ? "#ff9acb" : "#a9c8ff", 0.2 + (t ? Math.sin(t / 170) * 0.03 : 0)); break
    }
    ctx.restore()
  }

  /** De noche: la sala baja a azul y violeta y los focos barren la pista despacio, sin destellos. */
  private noche(ctx: CanvasRenderingContext2D, t: number) {
    const { x, y, w, d } = this.scene.def.rect, H = this.scene.def.wallH, club = this.room === "club"
    ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = club ? "#8d7fd0" : "#7f8bc4"
    ctx.beginPath(); for (const q of [worldPt(x, y + d, H), worldPt(x, y, H), worldPt(x + w, y, H), worldPt(x + w, y), worldPt(x + w, y + d, -20), worldPt(x, y + d, -20)]) ctx.lineTo(q.x, q.y); ctx.fill()
    ctx.globalCompositeOperation = "lighter"
    paintNeon(ctx, worldPt(x, y), this.scene.def, 0.55)
    const pista = club ? DANCE : { x: 4, y: 96, w: 11, d: 8 }, tonos = club ? ["#ff5fa8", "#6ad7ff", "#d9ff6b"] : ["#6ad7ff", "#b18cff", "#6ad7ff", "#ff5fa8"]
    tonos.forEach((c, i) => {
      // cada foco cuelga de la pared del fondo y mira a un punto de la pista que se mueve muy despacio
      const n = tonos.length, a = worldPt(pista.x + (pista.w * (i + 0.5)) / n, y + 0.3, H - 8)
      const b = worldPt(pista.x + pista.w * (0.5 + 0.42 * Math.sin(t / 2300 + i * 2.1)), pista.y + pista.d * (0.55 + 0.4 * Math.cos(t / 3100 + i * 1.7)))
      const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y); g.addColorStop(0, `${c}58`); g.addColorStop(1, `${c}0c`)
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(a.x - 2, a.y); ctx.lineTo(a.x + 2, a.y); ctx.lineTo(b.x + 24, b.y); ctx.ellipse(b.x, b.y, 24, 12, 0, 0, Math.PI); ctx.closePath(); ctx.fill()
      ctx.fillStyle = `${c}22`; ctx.beginPath(); ctx.ellipse(b.x, b.y, 24, 12, 0, 0, 7); ctx.fill()
      ctx.fillStyle = "#ffffffcc"; ctx.beginPath(); ctx.arc(a.x, a.y, 2.4, 0, 7); ctx.fill()
    })
  }

  private overlay(ctx: CanvasRenderingContext2D, w: number, scale: number, ox: number, oy: number, now: number) {
    if (now < this.posa) return
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round"
    const screen = (x: number, y: number, z: number) => { const q = worldPt(x, y, z); return { x: ox + q.x * scale, y: oy + q.y * scale } }
    if (this.game.kind === "silla" && this.game.phase === "stop" && (this.game.seats.find((s) => s.id === this.me)?.chair ?? null) === null) {
      const bob = this.reducedMotion ? 0 : Math.sin(now / 90) * 3
      for (const c of freeChairs(this.game)) {
        const p = screen(CHAIR_TILES[c]!.x + 0.5, CHAIR_TILES[c]!.y + 0.5, 28)
        ctx.fillStyle = "#101011"; ctx.beginPath(); ctx.moveTo(p.x - 11, p.y - 12 + bob); ctx.lineTo(p.x + 11, p.y - 12 + bob); ctx.lineTo(p.x, p.y + 3 + bob); ctx.fill()
        ctx.fillStyle = "#d9ff6b"; ctx.beginPath(); ctx.moveTo(p.x - 8, p.y - 10 + bob); ctx.lineTo(p.x + 8, p.y - 10 + bob); ctx.lineTo(p.x, p.y + bob); ctx.fill()
      }
    }
    // a dónde lleva cada conexión
    const alto = this.room === "calle" ? 30 : 63
    if (!watchingNow(this)) for (const q of this.scene.portals) {
      const c = this.scene.def.rect, a = q.wall?.along ?? 0
      const p = q.wall ? (q.wall.side === "right" ? screen(c.x + a + 0.5, c.y, alto) : screen(c.x, c.y + a + 0.5, alto)) : screen(q.item!.x + 0.5, q.item!.y + 0.5, { senal: 54, metro: 74, barra: 84, tubo: 62, trampilla: 36, puerta: 62, ascensor: 62 }[q.way])
      ctx.font = "800 11px system-ui, sans-serif"
      const tw = ctx.measureText(q.name).width + 12
      ctx.fillStyle = "#17131c"; ctx.beginPath(); ctx.roundRect(p.x - tw / 2, p.y - 9, tw, 18, 6); ctx.fill()
      ctx.fillStyle = q.way === "metro" ? "#ff8a8a" : q.way === "ascensor" ? "#d9ff6b" : ["barra", "tubo", "trampilla"].includes(q.way) ? "#ffb35c" : "#fffdf5"; ctx.fillText(q.name, p.x, p.y + 0.5)
    }
    // qué pide cada mesa y cuánto aguanta
    for (const c of this.clients) {
      const q = CLIENT_SEATS[c.seat]!, p = screen(q.x + 0.5, q.y + 0.5, 62), k = c.wait / PATIENCE
      ctx.fillStyle = "#17131c"; ctx.beginPath(); ctx.roundRect(p.x - 16, p.y - 19, 32, 36, 8); ctx.fill()
      ctx.fillStyle = "#fffdf5"; ctx.beginPath(); ctx.roundRect(p.x - 14, p.y - 17, 28, 32, 6); ctx.fill()
      vaso(ctx, c.want, p.x, p.y + 6, 1.35)
      ctx.fillStyle = "#cbbfe0"; ctx.fillRect(p.x - 11, p.y + 8, 22, 4); ctx.fillStyle = k > 0.35 ? "#36b37e" : "#e3123d"; ctx.fillRect(p.x - 11, p.y + 8, 22 * Math.max(0, k), 4)
    }
    const held = holderOf(this.game), hp = held && this.people.get(held.id)
    if (hp) { const q = screen(hp.x + 0.5, hp.y + 0.5, 64), beat = this.reducedMotion ? 0 : Math.abs(Math.sin(now / 160)) * 7; bomba(ctx, q.x, q.y, 1 + beat / 30, this.reducedMotion ? 0 : now) }
    const bubbles: Array<{ p: Person; text: string; age: number; x: number; y: number }> = []
    const list = [...this.people.values()].filter((p) => p.placed).sort((a, b) => b.x + b.y - a.x - a.y)
    const apretada = running(this.game) && this.game.phase !== "win" && watchingNow(this)
    for (const p of list) {
      const sit = !p.moving && !p.dance && this.scene.seatDir(Math.round(p.x), Math.round(p.y))
      if (p.fall || p.trip) continue
      const z = p.kart ? 0 : p.ride ? rideAt(RIDES[p.ride.r]!, p.ride.t).z : isWater(p.x, p.y) ? -22 : this.floorZ(Math.round(p.x), Math.round(p.y))
      const top = screen(p.x + 0.5, p.y + 0.5, z + (p.spec.dog ? 28 : sit ? 44 : 46) * (p.talla ? tallaDe(p.talla.k, p.talla.born, p.talla.until, now) : 1) + (p.flota ? 40 * Math.sin(Math.min(1, (now - p.flota.born) / 5200) * Math.PI) : 0))
      const foot = screen(p.x + 0.5, p.y + 0.5, z < 0 ? -6 : z)
      ctx.font = `${p.house ? 600 : 800} 11px system-ui, sans-serif`
      ctx.lineWidth = 3; ctx.strokeStyle = "#101011cc"
      ctx.fillStyle = p.id === this.me ? "#d9ff6b" : p.id.startsWith("bot:") ? "#6ad7ff" : p.house ? "#cbbfe0" : "#ffffff"
      // en el pelotón de karts solo se rotula el tuyo
      const vuelve = this.vuelven.has(p.id), nadie = this.muted.has(p.id), nombre = nadie ? "" : vuelve ? `${p.name}, volviendo…` : p.name
      if (vuelve || p.id === this.me || held?.id === p.id || (!p.kart && !apretada)) { ctx.strokeText(nombre, foot.x, foot.y + 11); ctx.fillText(nombre, foot.x, foot.y + 11) }
      // jugando pegados, los nombres se montan: a los demás se les reconoce por su punto de color
      else if (!p.kart && this.playing(p.id)) { const s = this.game.seats.findIndex((q) => q.id === p.id); ctx.beginPath(); ctx.arc(foot.x, foot.y + 8, 4, 0, 7); ctx.fillStyle = "#101011"; ctx.fill(); ctx.beginPath(); ctx.arc(foot.x, foot.y + 8, 2.6, 0, 7); ctx.fillStyle = this.game.kind === "futbol" ? TEAM[s % 2]! : SEAT_COLORS[s]!; ctx.fill() }
      if (nadie) continue
      if (p.busy) { mando(ctx, top.x, top.y - 12) }
      if (p.emote) {
        const age = now - p.emote.born
        if (age > 2600) p.emote = null
        else { ctx.globalAlpha = Math.min(1, (2600 - age) / 500); ctx.font = "26px system-ui, sans-serif"; ctx.fillStyle = "#fff"; ctx.fillText(p.emote.text, top.x, top.y - 14 - Math.min(1, age / 260) * 12); ctx.globalAlpha = 1 }
      }
      p.says = p.says.filter((s) => now - s.born < SAY_MS)
      for (const s of [...p.says].reverse()) bubbles.push({ p, text: s.text, age: now - s.born, x: top.x, y: top.y - (p.corona ? 14 : 4) })
    }
    // los bocadillos se apilan hacia arriba, como en un chat de hotel, y no se pisan
    const used: Array<{ x: number; y: number; w: number; h: number }> = []
    this.dichos = this.dichos.filter((d) => now - d.born < 4200)
    for (const d of [...this.dichos].reverse()) {
      // lo que dicen los objetos: etiqueta oscura, para no confundirla con la gente
      const at = this.topOf(d.i), px = ox + at.x * scale, py = oy + at.y * scale, age = now - d.born
      if (px < -80 || px > w + 80) continue
      ctx.font = "700 12px system-ui, sans-serif"
      const lines = wrap(ctx, d.text, 190, 0), bw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 20, bh = lines.length * 15 + 9
      const bx = Math.round(Math.max(6, Math.min(w - bw - 6, px - bw / 2)))
      let by = Math.round(py - bh - 10 - (this.reducedMotion ? 0 : Math.max(0, 1 - age / 200) * -8))
      for (let i = 0; i < 8; i++) { const hit = used.find((u) => bx < u.x + u.w && bx + bw > u.x && by < u.y + u.h && by + bh > u.y); if (!hit) break; by = hit.y - bh - 4 }
      by = Math.max(66, by)
      used.push({ x: bx, y: by, w: bw, h: bh })
      ctx.globalAlpha = Math.min(1, (4200 - age) / 400)
      const tip = Math.max(bx + 12, Math.min(bx + bw - 12, px))
      ctx.fillStyle = "#d9ff6b"; ctx.beginPath(); ctx.roundRect(bx - 2, by - 2, bw + 4, bh + 4, 9); ctx.fill(); ctx.beginPath(); ctx.moveTo(tip - 7, by + bh + 1); ctx.lineTo(tip, by + bh + 9); ctx.lineTo(tip + 7, by + bh + 1); ctx.fill()
      ctx.fillStyle = "#1d1630"; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(tip - 5, by + bh - 1); ctx.lineTo(tip, by + bh + 5); ctx.lineTo(tip + 5, by + bh - 1); ctx.fill()
      ctx.fillStyle = "#fffdf5"; lines.forEach((l, i) => ctx.fillText(l, bx + bw / 2, by + 12 + i * 15))
      ctx.globalAlpha = 1
    }
    for (const b of bubbles.sort((a, c) => a.age - c.age)) {
      ctx.font = "800 12px system-ui, sans-serif"
      const nameW = ctx.measureText(`${b.p.name}: `).width
      ctx.font = "500 12px system-ui, sans-serif"
      const lines = wrap(ctx, b.text, 188, nameW)
      const bw = Math.max(...lines.map((l, i) => ctx.measureText(l).width + (i ? 0 : nameW))) + 18, bh = lines.length * 15 + 9
      if (b.x < -60 || b.x > w + 60) continue
      const bx = Math.round(Math.max(6, Math.min(w - bw - 6, b.x - bw / 2)))
      let by = Math.round(b.y - bh - 7)
      for (let i = 0; i < 12; i++) { const hit = used.find((u) => bx < u.x + u.w && bx + bw > u.x && by < u.y + u.h && by + bh > u.y); if (!hit) break; by = hit.y - bh - 4 }
      used.push({ x: bx, y: by, w: bw, h: bh })
      ctx.globalAlpha = Math.min(1, (SAY_MS - b.age) / 500)
      ctx.fillStyle = "#101011"; ctx.beginPath(); ctx.roundRect(bx - 2, by - 2, bw + 4, bh + 4, 9); ctx.fill()
      ctx.fillStyle = b.p.id === this.me ? "#f1ffc4" : "#fffdf5"
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 7); ctx.fill()
      const tip = Math.max(bx + 12, Math.min(bx + bw - 12, b.x))
      ctx.beginPath(); ctx.moveTo(tip - 5, by + bh); ctx.lineTo(tip, by + bh + 6); ctx.lineTo(tip + 5, by + bh); ctx.fill()
      ctx.textAlign = "left"; ctx.fillStyle = "#17131c"
      ctx.font = "800 12px system-ui, sans-serif"; ctx.fillText(`${b.p.name}:`, bx + 9, by + 12)
      ctx.font = "500 12px system-ui, sans-serif"; lines.forEach((l, i) => ctx.fillText(l, bx + 9 + (i ? 0 : nameW), by + 12 + i * 15))
      ctx.textAlign = "center"; ctx.globalAlpha = 1
    }
  }

}

/** Tu contorno relleno de lima, para verte detrás de un mueble. */
const encendidos = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>()
/** La gente del Club: más clara, porque la noche se pinta encima, y con el filo rosa y azul de los focos. */
function iluminada(s: HTMLCanvasElement): HTMLCanvasElement {
  const hit = encendidos.get(s)
  if (hit) return hit
  const c = document.createElement("canvas"); c.width = s.width; c.height = s.height
  const x = c.getContext("2d")!, filo = (color: string, dx: number) => {
    const f = document.createElement("canvas"); f.width = s.width; f.height = s.height
    const y = f.getContext("2d")!; y.drawImage(s, 0, 0); y.globalCompositeOperation = "source-in"; y.fillStyle = color; y.fillRect(0, 0, f.width, f.height); x.drawImage(f, dx, 0)
  }
  filo("#ff9ed0", -1); filo("#9be8ff", 1); x.drawImage(s, 0, 0)
  // se suma a sí misma para aclarar sin cambiarle el color
  x.globalCompositeOperation = "source-atop"; x.globalAlpha = 0.24; x.fillStyle = "#ffc08a"; x.fillRect(0, 0, c.width, c.height)
  x.globalCompositeOperation = "lighter"; x.globalAlpha = 0.42; x.drawImage(s, 0, 0)
  encendidos.set(s, c)
  return c
}
const aros = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>()
const SOMBRA = "#6d6880"
const sombras = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>()
function silueta(s: HTMLCanvasElement, color = "#d9ff6b"): HTMLCanvasElement {
  const siluetas = color === SOMBRA ? sombras : aros, hit = siluetas.get(s)
  if (hit) return hit
  const c = document.createElement("canvas"); c.width = s.width; c.height = s.height
  const x = c.getContext("2d")!; x.drawImage(s, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height)
  siluetas.set(s, c)
  return c
}
/** La bomba que se pasa: redonda, con mecha encendida. */
function bomba(c: CanvasRenderingContext2D, x: number, y: number, k: number, now: number) {
  c.save(); c.translate(x, y); c.scale(k, k)
  c.strokeStyle = "#17131c"; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.moveTo(6, -9); c.quadraticCurveTo(10, -18, 17, -15); c.stroke(); c.strokeStyle = "#d8b98a"; c.lineWidth = 2; c.stroke()
  c.fillStyle = "#fffdf5"; c.beginPath(); c.arc(0, 2, 14.5, 0, 7); c.fill(); c.fillStyle = "#2a2433"; c.beginPath(); c.arc(0, 2, 12.5, 0, 7); c.fill(); c.fillRect(2, -13, 8, 6)
  c.fillStyle = "#6d6480"; c.beginPath(); c.arc(-5, -3, 3.4, 0, 7); c.fill()
  const f = Math.floor(now / 90) % 2; c.fillStyle = "#ff8a3c"; c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + f * 0.4, q = i % 2 ? 3 : 7; c.lineTo(17 + Math.cos(a) * q, -15 + Math.sin(a) * q) } c.fill(); c.fillStyle = "#ffe066"; c.beginPath(); c.arc(17, -15, 2.4, 0, 7); c.fill()
  c.restore()
}
/** Cada bebida con su forma, para no depender del color: limonada, cola, agua y zumo. x es el centro y y la base. */
function vaso(c: CanvasRenderingContext2D, n: number, x: number, y: number, k: number) {
  const r = (a: number, b: number, w: number, h: number, t: string) => { c.fillStyle = t; c.fillRect(a, b, w, h) }, tinta = "#17131c", color = DRINKS[n]!.color
  c.save(); c.translate(x, y); c.scale(k, k)
  if (n === 0) { r(-5, -11, 10, 11, tinta); r(-4, -9, 8, 8, color); r(3, -15, 6, 6, tinta); r(4, -14, 4, 4, "#ffd23f"); r(5, -13, 2, 2, "#fff8d0") }
  else if (n === 1) { r(-5, -15, 10, 15, tinta); r(-4, -12, 8, 11, color); r(-3, -11, 3, 3, "#e8f6ff"); r(1, -8, 3, 3, "#e8f6ff"); r(1, -19, 2, 7, "#e3123d") }
  else if (n === 2) { r(-2, -18, 4, 5, tinta); r(-1, -17, 2, 3, "#3b8fd1"); r(-4, -14, 8, 14, tinta); r(-3, -12, 6, 11, color); r(-3, -8, 6, 4, "#ffffff") }
  else { r(-7, -15, 14, 8, tinta); r(-6, -13, 12, 5, color); r(-1, -8, 2, 7, tinta); r(-4, -2, 8, 2, tinta); r(2, -20, 5, 3, "#ff5fa8"); r(4, -18, 1, 5, tinta) }
  c.restore()
}
/** Está jugando a una máquina. */
function mando(c: CanvasRenderingContext2D, x: number, y: number) {
  c.fillStyle = "#17131c"; c.beginPath(); c.roundRect(x - 13, y - 7, 26, 16, 7); c.fill(); c.fillStyle = "#d9ff6b"; c.beginPath(); c.roundRect(x - 11, y - 5, 22, 12, 5); c.fill()
  c.fillStyle = "#17131c"; c.fillRect(x - 8, y, 7, 2); c.fillRect(x - 5.5, y - 2.5, 2, 7); c.beginPath(); c.arc(x + 4, y + 2.5, 1.7, 0, 7); c.arc(x + 7.5, y - 0.5, 1.7, 0, 7); c.fill()
}
/** Un bolo a tamaño de sala: de pie, o tumbado hacia un lado. */
function bolito(c: CanvasRenderingContext2D, p: XY, cae: number) {
  c.save(); c.translate(p.x, p.y); if (cae) c.rotate(cae * 1.4)
  c.fillStyle = "#17131c"; c.beginPath(); c.ellipse(0, -4, 3.1, 4.8, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(0, -10.4, 2.2, 2.6, 0, 0, 7); c.fill()
  c.fillStyle = "#fffdf5"; c.beginPath(); c.ellipse(0, -4, 2.3, 4, 0, 0, 7); c.fill(); c.fillRect(-1, -9, 2, 4); c.beginPath(); c.ellipse(0, -10.4, 1.5, 1.9, 0, 0, 7); c.fill(); c.fillStyle = "#e3123d"; c.fillRect(-1.3, -8.2, 2.6, 1.3); c.restore()
}
const watchingNow = (w: HotelWorld) => running(w.game) && w.game.seats.some((s) => s.id === w.self.id)
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number, first: number): string[] {
  const out: string[] = []
  let cur = ""
  const fits = (s: string) => ctx.measureText(s).width + (out.length ? 0 : first) <= max
  for (const word of text.split(" ").flatMap((t) => t.match(/.{1,22}/gu) ?? [])) {
    const next = cur ? `${cur} ${word}` : word
    if (fits(next) || !cur) cur = next
    else { out.push(cur); cur = word }
  }
  return [...out, cur].slice(0, 4)
}

/** Qué píxeles del dibujo están pintados, a tamaño de juego. Se calcula una vez por dibujo. */
type Mask = { x0: number; y0: number; x1: number; y1: number; on: (x: number, y: number) => boolean }
const masks = new WeakMap<HTMLCanvasElement, Mask>()
function maskOf(s: Sprite): Mask {
  const hit = masks.get(s.canvas)
  if (hit) return hit
  const { width, height } = s.canvas, w = Math.ceil(width / RES), h = Math.ceil(height / RES), data = s.canvas.getContext("2d")!.getImageData(0, 0, width, height).data, a = new Uint8Array(w * h)
  let x0 = w, y0 = h, x1 = 0, y1 = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(Math.min(height - 1, Math.floor((y + 0.5) * RES)) * width + Math.min(width - 1, Math.floor((x + 0.5) * RES))) * 4 + 3]! > 90) { a[y * w + x] = 1; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  const out: Mask = { x0, y0, x1: x1 + 1, y1: y1 + 1, on: (x, y) => { const i = Math.floor(x), j = Math.floor(y); return i >= 0 && j >= 0 && i < w && j < h && a[j * w + i] === 1 } }
  masks.set(s.canvas, out)
  return out
}
