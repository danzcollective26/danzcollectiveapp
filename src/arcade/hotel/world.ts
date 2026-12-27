/** La sala viva: quién está, por dónde anda, qué dice y cómo se pinta. */
import { AVATAR_H, AVATAR_W, avatarSprite, FOOT_X, FOOT_Y, specForName, type AvatarSpec, type Dir, type Pose } from "../idle/studio/avatar.ts"
import { drawBackdrop, pool, vignette } from "../idle/studio/fx.ts"
import { dirFromDelta } from "../idle/studio/layout.ts"
import { diamond, RES } from "../idle/studio/pixel.ts"
import { CABINS, cabinSprite, carouselBase, carouselRoof, carSprite, CHUNK_LEN, horseSprite, kartSprite, SEAT_COLORS, trackSprite, wheelLegs, wheelSprite } from "./atracciones.ts"
import { centre, GOALS_TO_WIN, kickFrom, PITCH, rollBall, type Ball } from "./balon.ts"
import { alive, ARENA, boardOf, CHAIR_TILES, claimChair, COLORS, createPartida, freeChairs, holderOf, joinPartida, leavePartida, openPartida, passBomb, PATO, PATO_LEN, raceWin, ringAt, running, safeTiles, spotOf, startPartida, tickPartida, type Kind, type Partida } from "./partida.ts"
import { COASTER, COASTER_TIME, coasterAt, driveKart, houseFoot, KART, KART_GOAL, kartAt, NORIA, noriaAt, PRIZE, tiovivoAt, TIOVIVO, type Kart } from "./parque.ts"
import { COLS, findPath, inside, isWalk, ORIGIN, ROWS, WORLD_H, WORLD_W, worldPt, type XY } from "./plano.ts"
import { BARS, chairAt, DANCE, FIRE, GRID, groundZ, HOUSE, isWater, itemSprite, ITEMS, linesOf, MACHINES, onTrampoline, paintClub, PIECE, PIECES, PLACES, POOL, ROCKETS, SCREEN, SEA, seatDir, seatLift, slideSprite, SPAWNS, STAGE, WALKERS, type Sprite } from "./room.ts"
import { CABLE, face2, RIDE_ANGLE, rideAt, RIDES } from "./toboganes.ts"
import { DRINKS, EMOTES, PHRASES, specOf, type Look, type Member, type Score, type Spot, type Wire } from "./wire.ts"

export type Person = XY & {
  id: string; name: string; spec: AvatarSpec; house: boolean; path: XY[]; dir: Dir; moving: boolean; step: number
  dance: boolean; drink: number; emote: { text: string; born: number } | null; says: Array<{ text: string; born: number }>
  placed: boolean; fast: number; ring: number; busy: boolean
  /** Recorrido de tobogán: cuál y desde cuándo (segundos). */
  ride: { r: number; t: number } | null
  /** Se cae de la partida: cuándo empezó y dónde aparece después. */
  fall: { born: number; to: XY } | null
  /** Avance en El Pato y si está andando. */
  prog: number; run: boolean; still: number
  /** Su kart mientras dura la carrera, y hasta qué segundo está calculado. */
  kart: (Kart & { t: number }) | null
}
export type Hud = {
  kind: Kind; phase: Partida["phase"]; round: number; left: number; seats: Array<{ id: string; name: string; alive: boolean }>
  mine: boolean; alive: boolean; seated: boolean; free: number; champ: string | null; iWon: boolean; target: number; stat: string; held: boolean
}
export type WorldEvents = { onHud: (hud: Hud) => void; onPerson: (id: string) => void; onNote: (text: string) => void; onMachine: (game: string) => void; onSound: (kind: "say" | "stop" | "alert" | "music" | "win" | "out" | "sit" | "drink" | "splash" | "slide" | "kick" | "goal" | "tick" | "boom" | "fire" | "crash") => void }
type Drawn = { depth: number; draw: () => void }
type Spark = XY & { vx: number; vy: number; color: string; born: number }

const SPEED = 3.6
const SWIM = 0.8
/** Los paseos largos se hacen corriendo. */
const gait = (steps: number) => (steps > 30 ? 2.6 : steps > 12 ? 1.75 : 1)
const SAY_MS = 6_500
const PARTY = ["#d9ff6b", "#ff7ab8", "#6ad7ff", "#f2b533", "#b18cff"]
const seed = () => Math.floor(Math.random() * 1e9)
const HOUSE_PLAYERS = HOUSE.filter((h) => h.plays).map(({ id, name }) => ({ id, name }))
const row = (n: number, at: (i: number) => XY) => Array.from({ length: n }, (_, i) => at(i))
/** Desde dónde miran quienes ya han caído. */
const OUT_SPOTS: Record<Kind, XY[]> = {
  silla: [{ x: 16, y: 13 }, { x: 16, y: 7 }, { x: 8, y: 12 }, { x: 8, y: 10 }, { x: 16, y: 11 }, { x: 16, y: 9 }, { x: 9, y: 14 }, { x: 11, y: 14 }],
  colores: row(8, (i) => ({ x: 28, y: 8 + i })), tiburon: row(8, (i) => ({ x: 14, y: 23 + i })), pato: row(8, (i) => ({ x: 11, y: 21 + i })),
  karts: row(8, (i) => ({ x: 46, y: 19 + i })), bomba: row(8, (i) => ({ x: 59, y: 3 + i })), pintura: row(8, (i) => ({ x: 58, y: 4 + i })),
}
type Wish = { at: XY; do: "drink" | "ride" | "machine" | "fx" | "prize"; n: number }
/** Adónde pasea la casa: sitios del mapa y atracciones. Sale de la hora, así todas las pantallas coinciden. */
const STROLL_MS = 26_000
const STOPS: XY[] = [...PLACES, ...RIDES.map((r) => r.ladder), { x: 54, y: 40 }, { x: 56, y: 42 }, { x: 46, y: 22 }, { x: 63, y: 42 }, { x: 4, y: 10 }].map(({ x, y }) => ({ x, y })).filter((q) => !Object.values(ARENA).some((a) => inside(a, q.x, q.y)))
const strollTo = (i: number, slot: number) => STOPS[(Math.imul(slot * 31 + i * 977 + 7, 2654435761) >>> 9) % STOPS.length]!
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!
const tileOf = (p: XY) => ({ x: Math.round(p.x), y: Math.round(p.y) })

export class HotelWorld {
  people = new Map<string, Person>()
  game: Partida = createPartida()
  ball: Ball = centre()
  score: Score = [0, 0]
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
  private pieces = new Map<number, HTMLCanvasElement>()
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
  private greetAt = 0
  private hudKey = ""
  private wish: Wish | null = null
  private kickAt = 0
  private shot: { text: string; born: number } | null = null
  private said: { text: string; who: string } | null = null
  private splashes: Array<XY & { born: number }> = []
  private freeK = 0

  constructor(me: { id: string; name: string; look: Look }, on: WorldEvents) {
    this.me = me.id
    this.hostId = me.id
    this.on = on
    for (const h of HOUSE) this.people.set(h.id, { ...this.blank(h.id, h.name, specForName(h.name, h.id === "casa:Luitzmi" ? { acc: ["headphones"] } : h.id === "casa:Mono" ? { acc: ["vest"] } : {})), house: true, x: h.x, y: h.y, dir: h.dir, placed: true })
    WALKERS.forEach((h, i) => {
      const slot = this.slot(i), at = strollTo(i, slot)
      this.stroll.set(h.id, slot)
      this.people.set(h.id, { ...this.blank(h.id, h.name, specForName(h.name)), house: true, ...at, placed: true })
    })
    this.people.set(me.id, { ...this.blank(me.id, me.name, specOf(me.look)), ...pick(SPAWNS), placed: true })
  }

  private slot(i: number) { return Math.floor(Date.now() / STROLL_MS + i / WALKERS.length) }
  private blank(id: string, name: string, spec: AvatarSpec): Person {
    return { id, name, spec, house: false, x: 2, y: 14, path: [], dir: "se", moving: false, step: 0, dance: false, drink: 0, busy: false, ride: null, fall: null, prog: 0, run: false, still: 0, kart: null, emote: null, says: [], placed: false, fast: 1, ring: 0 }
  }

  get self() { return this.people.get(this.me)! }
  private get isHost() { return !this.online || this.hostId === this.me }

  // ---------- gente ----------
  setMembers(members: Member[], host: string | null) {
    this.online = true
    const was = this.isHost
    this.hostId = host ?? this.me
    let fresh = false
    for (const m of members) {
      const p = this.people.get(m.id)
      if (p) { p.name = m.name; p.spec = specOf(m.look) } else { this.people.set(m.id, this.blank(m.id, m.name, specOf(m.look))); fresh = true }
    }
    for (const id of [...this.people.keys()]) {
      const p = this.people.get(id)!
      if (p.house || id === this.me || members.some((m) => m.id === id)) continue
      this.people.delete(id)
      if (this.isHost) this.change(leavePartida(this.game, id))
    }
    if (this.isHost && (fresh || !was)) window.setTimeout(() => { if (this.isHost) this.sendAll() }, 350)
  }

  /** Sin conexión: la sala sigue con la gente de la casa. */
  goSolo() {
    this.online = false
    this.hostId = this.me
    for (const [id, p] of this.people) if (!p.house && id !== this.me) { this.people.delete(id); this.change(leavePartida(this.game, id)) }
  }

  setSelf(name: string, look: Look) { const p = this.self; p.name = name; p.spec = specOf(look) }
  announce() { const p = this.self, end = p.path.at(-1) ?? tileOf(p); this.send({ t: "mv", fx: p.x, fy: p.y, ...end }); if (p.dance || p.drink || p.busy) this.sendState() }
  private sendState() { this.send({ t: "st", dance: this.self.dance, drink: this.self.drink, busy: this.self.busy }) }
  private sendAll() {
    const spots: Spot[] = [...this.people.values()].filter((p) => !p.house && p.placed).map((p) => ({ id: p.id, ...(p.ride ? RIDES[p.ride.r]!.exit : p.path.at(-1) ?? tileOf(p)), dance: p.dance, drink: p.drink, busy: p.busy }))
    this.send({ t: "w", p: spots, s: this.game, b: this.ball, sc: this.score })
  }

  receive(from: string, msg: Wire) {
    const p = this.people.get(from)
    if (!p || p.house) return
    const host = from === this.hostId
    switch (msg.t) {
      case "hola": if (this.isHost) this.sendAll(); break
      case "mv":
        if (this.steered(from)) break
        p.ride = null
        if (!p.placed || Math.hypot(p.x - msg.fx, p.y - msg.fy) > 2.5) { p.x = msg.fx; p.y = msg.fy; p.placed = true }
        p.dance = false
        this.route(p, msg)
        break
      case "st": p.dance = msg.dance; p.drink = msg.drink; p.busy = msg.busy; break
      case "say": this.say(p, msg.m); break
      case "ph": this.say(p, PHRASES[msg.i]!); break
      case "em": p.emote = { text: EMOTES[msg.i]!, born: performance.now() }; break
      case "in": if (this.isHost) this.change(joinPartida(openPartida(this.game, msg.k, seed()), from, p.name)); break
      case "off": if (this.isHost) this.change(leavePartida(this.game, from)); break
      case "go": if (this.isHost && this.playing(from)) this.change(startPartida(this.game, HOUSE_PLAYERS)); break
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
      case "kick": if (Math.hypot(p.x + 0.5 - msg.b.x, p.y + 0.5 - msg.b.y) < 3) { this.ball = msg.b; this.on.onSound("kick") } break
      case "gol": if (host) this.goal(msg.w, msg.s); break
      case "bot": { const b = this.people.get(msg.id); if (host && b?.house && this.playing(msg.id)) this.route(b, msg); break }
      case "g": if (host && !this.isHost) this.apply(msg.s); break
      case "w":
        if (!host || this.isHost) break
        for (const s of msg.p) {
          const q = this.people.get(s.id)
          if (!q || q.house || s.id === this.me) continue
          q.dance = s.dance; q.drink = s.drink; q.busy = s.busy
          if (!q.placed || (!q.path.length && !q.ride && !q.fall && !this.steered(s.id) && Math.hypot(q.x - s.x, q.y - s.y) > 1)) { q.x = s.x; q.y = s.y; q.path = []; q.placed = true }
        }
        this.ball = msg.b; this.score = msg.sc
        this.apply(msg.s)
    }
  }

  // ---------- lo que hace quien juega ----------
  chat(text: string) { this.say(this.self, text); this.send({ t: "say", m: text }) }
  phrase(i: number) { this.say(this.self, PHRASES[i]!); this.send({ t: "ph", i }) }
  emote(i: number) { this.self.emote = { text: EMOTES[i]!, born: performance.now() }; this.send({ t: "em", i }) }
  toggleDance() {
    const p = this.self
    if ((running(this.game) && this.playing(this.me)) || p.ride) return
    p.dance = !p.dance
    if (p.dance) p.path = []
    this.announce()
    this.sendState()
  }
  play(kind: Kind) { if (this.isHost) this.change(joinPartida(openPartida(this.game, kind, seed()), this.me, this.self.name)); else this.send({ t: "in", k: kind }) }
  quit() { if (this.isHost) this.change(leavePartida(this.game, this.me)); else this.send({ t: "off" }) }
  startNow() { if (this.isHost) this.change(startPartida(this.game, HOUSE_PLAYERS)); else this.send({ t: "go" }) }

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
  /** Mientras juega en una recreativa, la sala lo sabe. */
  setBusy(on: boolean) { this.self.busy = on; this.sendState() }

  private say(p: Person, text: string) {
    if (this.muted.has(p.id)) return
    if (inside(STAGE, Math.round(p.x), Math.round(p.y))) this.said = { text, who: p.name }
    const now = performance.now()
    p.says = [...p.says.filter((s) => now - s.born < SAY_MS), { text, born: now }].slice(-2)
    this.lastSay = now
    if (!p.house) this.on.onSound("say")
  }

  private route(p: Person, to: XY) { p.path = findPath(GRID, tileOf(p), to); p.fast = gait(p.path.length) }
  /** Llega a tiempo aunque venga de la otra punta. */
  private hurry(p: Person, to: XY, seconds: number) { p.ride = null; p.fall = null; this.route(p, to); p.fast = Math.max(p.fast, p.path.length / (SPEED * seconds)) }
  private board(p: Person, r: number) { const at = RIDES[r]!.ladder; p.x = at.x; p.y = at.y; p.path = []; p.dance = false; p.ride = { r, t: 0 }; p.placed = true; if (p.id === this.me) this.on.onSound("slide") }
  /** La partida lleva a esta persona: sus paseos no cuentan. */
  private steered(id: string) { const g = this.game; return this.playing(id) && ((g.kind === "silla" && g.phase === "music") || (g.kind === "pato" && ["music", "stop"].includes(g.phase)) || (g.kind === "karts" && ["music", "win"].includes(g.phase))) }
  private playing(id: string) { return this.game.phase !== "idle" && this.game.seats.some((s) => s.id === id && s.alive) }
  private taken(x: number, y: number) {
    return [...this.people.values()].some((p) => { if (p.id === this.me) return false; const e = p.path.at(-1) ?? tileOf(p); return e.x === x && e.y === y })
  }

  walk(x: number, y: number) {
    const p = this.self
    if (p.ride || p.fall) return
    p.dance = false
    this.wish = null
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
    if (this.self.ride || this.self.fall) return
    const inGame = this.playing(this.me) && !["lobby", "win"].includes(this.game.phase)
    if (inGame) {
      if (this.game.kind === "silla") this.tapChair(tx, ty)
      else if (this.game.kind !== "pato" && this.game.kind !== "karts" && this.game.phase !== "out") {
        // dentro de la zona se va a la baldosa tocada, aunque ya haya alguien
        const a = ARENA[this.game.kind]
        this.walk(Math.max(a.x, Math.min(a.x + a.w - 1, tx)), Math.max(a.y, Math.min(a.y + a.d - 1, ty)))
      }
      return
    }
    // la persona de delante gana el toque
    const hit = [...this.people.values()].filter((p) => p.id !== this.me && p.placed).sort((a, b) => b.x + b.y - a.x - a.y).find((p) => {
      const at = worldPt(p.x + 0.5, p.y + 0.5, p.moving ? 0 : seatLift(Math.round(p.x), Math.round(p.y)))
      return Math.abs(lx - at.x) <= 9 && ly <= at.y + 2 && ly >= at.y - (p.spec.dog ? 24 : 40)
    })
    if (hit?.house && !BARS.some((b) => b.who === hit.id)) { this.say(hit, pick(linesOf(hit.id))); return }
    if (hit && !hit.house) { this.on.onPerson(hit.id); return }
    const bar = BARS.findIndex((b) => b.who === hit?.id || inside(b.area, tx, ty))
    if (bar >= 0) { const { front } = BARS[bar]!; return this.go(front.find((q) => !this.taken(q.x, q.y)) ?? front[0]!, "drink", bar) }
    const near = (x: number, y: number, z: number, r: number) => { const q = worldPt(x + 0.5, y + 0.5, z); return Math.hypot(lx - q.x, ly - q.y) < r }
    const ride = RIDES.findIndex((r) => (tx === r.ladder.x && ty === r.ladder.y) || (r.spot && near(r.spot.x, r.spot.y, r.spot.z, r.spot.r)) || r.cells.some((c) => near(c.x, c.y, (c.z0 + c.z1) / 2, 15) || (c === r.cells[0] && Math.abs(lx - worldPt(c.x + 0.5, c.y + 0.5).x) < 16 && ly < worldPt(c.x + 0.5, c.y + 1).y && ly > worldPt(c.x, c.y, r.top + 40).y)))
    if (ride >= 0) return this.go(RIDES[ride]!.ladder, "ride", ride)
    const machine = MACHINES.findIndex((m) => (tx === m.x && ty <= 1) || near(m.x, m.y, 28, 26))
    if (machine >= 0) return this.go({ x: MACHINES[machine]!.x, y: 1 }, "machine", machine)
    if ((tx === ROCKETS.x && ty === ROCKETS.y) || near(ROCKETS.x, ROCKETS.y, 14, 15)) return this.go({ x: ROCKETS.x, y: ROCKETS.y + 1 }, "fx", 0)
    if ((tx === PRIZE.x && ty === PRIZE.y) || near(PRIZE.x, PRIZE.y, 14, 10)) return this.go(PRIZE, "prize", 0)
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return
    if (running(this.game) && inside(ARENA[this.game.kind], tx, ty)) { this.on.onNote("Hay partida: mira desde fuera"); return }
    let goal = { x: tx, y: ty }
    if (!isWalk(GRID, tx, ty) || this.taken(tx, ty)) {
      // el sitio libre más cercano al toque
      let best = Infinity
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const c = { x: tx + dx, y: ty + dy }, d = Math.hypot(dx, dy)
        if (d < best && isWalk(GRID, c.x, c.y) && !this.taken(c.x, c.y)) { best = d; goal = c }
      }
    }
    this.walk(goal.x, goal.y)
  }

  /** Va hasta un sitio y, al llegar, hace lo que tocaba. */
  private go(at: XY, what: Wish["do"], n: number) {
    this.walk(at.x, at.y)
    this.wish = { at, do: what, n }
    if (!this.self.path.length) this.arrive()
  }
  private arrive() {
    const w = this.wish
    this.wish = null
    if (!w || this.self.x !== w.at.x || this.self.y !== w.at.y) return
    if (w.do === "drink") this.serve(w.n)
    if (w.do === "ride") { this.board(this.self, w.n); this.send({ t: "ride", r: w.n }) }
    if (w.do === "fx") { if (this.show) this.on.onNote("Espera a que acaben estos"); else { this.launch(); this.send({ t: "fx" }) } }
    if (w.do === "prize") { this.burst(this.self); this.on.onSound("win"); this.on.onNote("¡Has llegado al centro del laberinto!"); this.emote(EMOTES.indexOf("👑")) }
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
    p.drink = 1 + Math.floor(Math.random() * DRINKS.length)
    p.dir = BARS[bar]!.dir
    this.say(this.people.get(BARS[bar]!.who)!, `Una ${DRINKS[p.drink - 1]!.name}. Invita la casa.`.replace("Una agua", "Un agua").replace("Una zumo", "Un zumo"))
    this.on.onSound("drink")
    this.sendState()
  }

  // ---------- la partida ----------
  /** Solo la anfitriona decide; los demás reciben la foto. */
  private change(next: Partida) {
    if (next === this.game) return
    this.apply(next)
    this.send({ t: "g", s: next })
  }

  private apply(next: Partida) {
    const prev = this.game
    this.game = next
    if (prev.phase !== next.phase || prev.round !== next.round) this.enter(prev, next)
    // quien se apunta va ya hacia la zona
    if (next.phase === "lobby") for (const s of next.seats) if (prev.phase !== "lobby" || !prev.seats.some((q) => q.id === s.id)) { const p = this.people.get(s.id); if (p && !p.ride) { p.dance = false; this.route(p, spotOf(next, s.id)!); if (s.id === this.me) { this.wish = null; this.cam.follow = true } } }
    // la silla a la que iba ya no está libre
    const me = next.seats.find((s) => s.id === this.me)
    if (next.phase === "stop" && me?.alive && me.chair === null) {
      const goal = this.self.path.at(-1) ?? tileOf(this.self)
      const c = chairAt(goal.x, goal.y)
      if (c >= 0 && !freeChairs(next).includes(c)) { this.self.path = []; this.sent = -1; this.on.onNote("¡Ocupada! Busca otra") }
    }
    for (const s of next.seats) {
      if (s.chair === null || s.id === this.me) continue
      const p = this.people.get(s.id), t = CHAIR_TILES[s.chair]!
      const end = p && (p.path.at(-1) ?? tileOf(p))
      if (p && end && (end.x !== t.x || end.y !== t.y)) this.route(p, t)
    }
    const had = holderOf(prev)?.id, has = holderOf(next)?.id
    if (has && has !== had) { this.passedAt = performance.now(); if (has === this.me) this.on.onSound("alert") }
    if (me && me.chair !== null && prev.seats.find((s) => s.id === this.me)?.chair === null) this.on.onSound("sit")
    this.hud()
  }

  private enter(prev: Partida, next: Partida) {
    const now = performance.now()
    this.sent = -1
    this.bots.clear()
    const { kind } = next
    if (next.phase === "music" && kind === "silla") this.on.onSound("music")
    if (next.phase === "ready") this.paint.fill(-1)
    if (next.phase === "out" && kind === "bomba") this.on.onSound("boom")
    if (next.phase === "stop") this.on.onSound(kind === "silla" ? "stop" : "alert")
    for (const s of next.seats) {
      const p = this.people.get(s.id)
      if (!p) continue
      if (next.phase === "ready" && s.alive) { p.dance = false; p.run = false; p.prog = 0; this.hurry(p, spotOf(next, s.id)!, 2.4) }
      if (next.phase === "music" && kind === "silla") { p.ring = 0; p.path = [] }
      if (next.phase === "music" && kind === "pato" && prev.phase === "ready") { p.ring = 0; p.path = [] }
      if (next.phase === "music" && kind === "karts" && prev.phase === "ready") { p.path = []; p.ring = 0; p.kart = { p: 0, v: 0, on: false, spin: 0, t: 0 }; if (s.id === this.me) this.on.onSound("alert") }
      if (next.phase === "stop" && s.alive) { if (kind === "silla") p.path = []; if (s.bot) this.bots.set(s.id, { at: now + (kind === "pato" ? 120 + Math.random() * 520 : 300 + Math.random() * 1000), chair: null }) }
      if (next.phase === "music" && s.bot) this.bots.set(s.id, { at: now + 200 + Math.random() * 700, chair: null })
      if (next.phase === "out" && !s.alive && prev.seats.find((q) => q.id === s.id)?.alive) {
        p.emote = { text: kind === "tiburon" ? "🦈" : kind === "bomba" ? "💥" : "😭", born: now }
        if (kind !== "silla") { p.path = []; p.fall = { born: now, to: OUT_SPOTS[kind][next.seats.indexOf(s)]! }; if (kind === "tiburon") this.splash(p); if (kind === "bomba") this.burst(p) }
        if (s.bot) this.say(p, pick(kind === "silla" ? ["Esa silla era mía.", "Tongo.", "Me he despistado con el temazo."] : kind === "colores" ? ["Eso era rosa. Creo.", "Estaba pisando la raya."] : kind === "bomba" ? ["¿Eso olía a quemado?", "Me la han colado."] : ["Me ha mirado mal.", "Glub."]))
        if (s.id === this.me) this.on.onSound("out")
      }
      if (next.phase === "ready" && !s.alive && inside(ARENA[kind], p.x, p.y)) this.route(p, OUT_SPOTS[kind][next.seats.indexOf(s)]!)
    }
    // quien no juega deja libre la zona
    if (next.phase === "ready") for (const p of this.people.values()) if (!next.seats.some((s) => s.id === p.id) && inside(ARENA[kind], Math.round(p.x), Math.round(p.y))) this.route(p, OUT_SPOTS[kind][p.id.length % 8]!)
    if (next.phase === "win") {
      const p = this.people.get(next.champ ?? "")
      if (p) { p.dance = true; p.run = false; p.path = []; this.burst(p); if (p.house) this.say(p, "¡La corona es mía!") }
      this.on.onSound("win")
    }
    if (next.phase === "idle" && prev.phase !== "idle") {
      for (const p of this.people.values()) { p.run = false; p.prog = 0; if (p.kart) { p.kart = null; if (!p.house) { p.x = Math.round(p.x); p.y = Math.round(p.y) } } }
      for (const h of HOUSE) if (h.plays) { const p = this.people.get(h.id)!; p.dance = false; this.route(p, h) }
      const c = this.people.get(next.champ ?? "")
      if (c && c.id !== this.me) c.dance = false
    }
  }

  private splash(at: XY) { this.splashes.push({ x: at.x, y: at.y, born: performance.now() }) }
  /** El Pato ha visto a alguien: vuelta a la salida. */
  private caught(p: Person) {
    p.prog = 0; p.run = false; p.emote = { text: "😱", born: performance.now() }
    if (p.id === this.me) { this.on.onSound("out"); this.on.onNote("¡Te ha visto! A la salida") }
  }
  private goal(who: 0 | 1, score: Score) {
    this.score = score
    this.shot = { text: score[who] >= GOALS_TO_WIN ? "¡CAMPEONES!" : "¡GOL!", born: performance.now() }
    this.ball = centre()
    this.on.onSound("goal")
    this.burst({ x: who === 0 ? PITCH.x + PITCH.w : PITCH.x, y: PITCH.y + 4 })
  }

  private burst(p: XY) {
    if (this.reducedMotion) return
    const at = worldPt(p.x + 0.5, p.y + 0.5, 40), born = performance.now()
    for (let i = 0; i < 60; i++) this.sparks.push({ x: at.x, y: at.y, vx: (Math.random() - 0.5) * 130, vy: -40 - Math.random() * 90, color: pick(PARTY), born })
  }

  private stat(): string {
    const s = this.game, i = s.seats.findIndex((p) => p.id === this.me)
    if (i < 0 || !["music", "win"].includes(s.phase)) return ""
    const rank = (v: (id: string) => number) => 1 + s.seats.filter((q) => q.id !== this.me && q.alive && v(q.id) > v(this.me)).length
    if (s.kind === "karts") return `${rank((id) => this.people.get(id)?.prog ?? 0)}º · Vuelta ${Math.min(KART.laps, 1 + Math.floor(this.self.prog / KART.lap))} de ${KART.laps}`
    if (s.kind === "pintura") return `${rank((id) => this.painted(id))}º · ${this.painted(this.me)} baldosas · ${Math.max(0, Math.ceil((s.ends - s.t) / 1000))} s`
    return ""
  }
  private painted(id: string) { const i = this.game.seats.findIndex((p) => p.id === id); return i < 0 ? 0 : this.paint.reduce((n, v) => n + (v === i ? 1 : 0), 0) }
  private lively(p: Person) {
    const g = this.game
    if (g.phase !== "music" || (g.kind !== "bomba" && g.kind !== "pintura") || !this.playing(p.id)) return 1
    return g.kind === "bomba" && holderOf(g)?.id === p.id ? 1.75 : 1.5
  }

  hud() {
    const s = this.game
    const me = s.seats.find((p) => p.id === this.me)
    const left = Math.max(0, Math.ceil((s.ends - s.t) / 1000))
    const hud: Hud = {
      kind: s.kind, phase: s.phase, round: s.round, left: s.phase === "lobby" ? left : 0, seats: s.seats.map(({ id, name, alive }) => ({ id, name, alive })),
      stat: this.stat(), held: holderOf(s)?.id === this.me,
      mine: Boolean(me), alive: Boolean(me?.alive), seated: me?.chair != null, free: s.phase === "stop" ? freeChairs(s).length : s.chairs.length,
      target: s.kind === "colores" && ["stop", "out"].includes(s.phase) ? boardOf(s).target : -1,
      champ: s.champ ? this.people.get(s.champ)?.name ?? null : null, iWon: s.champ === this.me,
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
    this.kickabout(dt, now)
    const s = this.game
    if (s.phase !== "idle") {
      if (this.isHost) {
        const next = tickPartida(s, dt * 1000, { rnd: Math.random, house: HOUSE_PLAYERS, tile: (id) => { const p = this.people.get(id); return p ? tileOf(p) : null }, progress: (id) => (s.kind === "pintura" ? this.painted(id) : this.people.get(id)?.prog ?? 0) })
        if (next.phase !== s.phase) this.change(next); else this.game = next
      } else this.game = { ...s, t: s.t + dt * 1000 }
      this.hud()
    }
    const g = this.game
    this.wander()
    for (const p of this.people.values()) {
      if (p.fall) { if (now - p.fall.born > 1000) { p.x = p.fall.to.x; p.y = p.fall.to.y; p.dir = "sw"; p.fall = null } continue }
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
      if (arrived && p.house && !this.playing(p.id)) { const r = RIDES.findIndex((q) => q.ladder.x === p.x && q.ladder.y === p.y); if (r >= 0 && this.stroll.has(p.id)) { this.board(p, r); continue } }
      if (arrived && p.house && g.phase === "idle") { const h = HOUSE.find((q) => q.id === p.id); if (h && h.x === p.x && h.y === p.y) p.dir = h.dir }
    }
    if (g.kind === "silla" && g.phase === "stop") this.race(now)
    if (this.isHost && running(g) && g.kind !== "silla") this.think(now)
    if (this.isHost && g.kind === "bomba") this.contact(now)
    this.fireworks(now)
    this.splashes = this.splashes.filter((k) => now - k.born < 700)
    if (this.greetAt === 0) this.greetAt = now + 1200
    if (this.greetAt > 0 && now > this.greetAt) { this.greetAt = -1; this.say(this.people.get("casa:Mono")!, `Pasa, ${this.self.name}. Estás en la lista.`); this.nextLine = now + 14_000 }
    if (this.nextLine && now > this.nextLine) {
      if (now - this.lastSay > 7_000 && g.phase === "idle") { const h = pick([...HOUSE, ...WALKERS]); this.say(this.people.get(h.id)!, pick(h.lines)) }
      this.nextLine = now + 11_000 + Math.random() * 10_000
    }
    this.sparks = this.sparks.filter((k) => now - k.born < 1600)
    for (const k of this.sparks) { k.x += k.vx * dt; k.y += k.vy * dt; k.vy += 170 * dt }
  }

  private wander() {
    WALKERS.forEach((h, i) => {
      const slot = this.slot(i), p = this.people.get(h.id)!
      if (this.stroll.get(h.id) === slot || p.ride || p.fall) return
      this.stroll.set(h.id, slot)
      this.route(p, strollTo(i, slot))
    })
  }
  private mark(p: Person) {
    const a = ARENA.pintura, t = tileOf(p), i = this.game.seats.findIndex((s) => s.id === p.id && s.alive)
    if (i >= 0 && inside(a, t.x, t.y)) this.paint[(t.y - a.y) * a.w + t.x - a.x] = i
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
      const skill = 0.55 + (((g.seed >>> (lane * 3)) & 7) / 7) * 0.45 - (lane % 3) * 0.4
      for (let left = bot ? g.t / 1000 - k.t : dt; left > 1 / 120; left -= 1 / 60) {
        const step = bot ? 1 / 60 : Math.min(left, 1 / 60)
        if (bot) { k.on = houseFoot(k, skill); k.t += step }
        if (driveKart(k, step) && p.id === this.me) this.on.onSound("crash")
      }
      p.prog = Math.min(KART_GOAL, k.p)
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
    if (Math.hypot(this.self.x - ROCKETS.x, this.self.y - ROCKETS.y) < 26) this.on.onSound("fire")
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
      if (g.kind === "bomba" || g.kind === "pintura") {
        if (g.phase !== "music") continue
        plan.at = now + 700 + Math.random() * 400
        const a = ARENA[g.kind], me = tileOf(p), any = () => ({ x: a.x + Math.floor(Math.random() * a.w), y: a.y + Math.floor(Math.random() * a.d) })
        let to = any()
        if (g.kind === "pintura") {
          // va a lo que aún no es suyo y queda cerca
          const mine = g.seats.indexOf(s), score = (q: XY) => (this.paint[(q.y - a.y) * a.w + q.x - a.x] === mine ? 9 : 0) + Math.abs(Math.hypot(q.x - me.x, q.y - me.y) - 4)
          to = Array.from({ length: 5 }, any).sort((x, y) => score(x) - score(y))[0]!
        } else {
          const h = holderOf(g), hp = h && this.people.get(h.id)
          if (h?.id === s.id) { const prey = alive(g).filter((q) => q.id !== s.id).map((q) => this.people.get(q.id)!).filter(Boolean).sort((x, y) => Math.hypot(x.x - p.x, x.y - p.y) - Math.hypot(y.x - p.x, y.y - p.y))[0]; if (prey && Math.random() > 0.15) { const t = tileOf(prey); to = { x: Math.max(a.x, Math.min(a.x + a.w - 1, t.x)), y: Math.max(a.y, Math.min(a.y + a.d - 1, t.y)) } } }
          else if (hp && Math.random() > 0.25) to = Array.from({ length: 6 }, any).sort((x, y) => Math.hypot(y.x - hp.x, y.y - hp.y) - Math.hypot(x.x - hp.x, x.y - hp.y))[0]!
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
      const good = safeTiles(g), slip = Math.random() < 0.08 + g.round * 0.045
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
        const base: Score = Math.max(...this.score) >= GOALS_TO_WIN ? [0, 0] : [...this.score]
        base[side]++
        this.goal(side, base)
        this.send({ t: "gol", s: base, w: side })
      } else { this.ball.vx = this.ball.vy = 0 }
    }
    if (!me.moving || now - this.kickAt < 260 || Math.hypot(me.x + 0.5 - this.ball.x, me.y + 0.5 - this.ball.y) > 0.75) return
    const to = me.path[0] ?? me
    this.kickAt = now
    this.ball = kickFrom(this.ball, me.x + 0.5, me.y + 0.5, to.x - me.x, to.y - me.y)
    this.send({ t: "kick", b: this.ball })
    this.on.onSound("kick")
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
    if (p.kart) return { dir: p.dir, pose: "sit", frame: 0, hop: 3 }
    if (p.ride) { const at = rideAt(RIDES[p.ride.r]!, p.ride.t); return { dir: at.dir, pose: at.pose, frame: Math.floor(p.step), hop: at.z } }
    if (!p.moving && onTrampoline(Math.round(p.x), Math.round(p.y))) { const k = this.reducedMotion ? 0 : Math.abs(Math.sin(now / 330 + p.x)); return { dir: (["se", "sw", "nw", "ne"] as const)[Math.floor(now / 1037) % 4]!, pose: k > 0.5 ? "work" : "stand", frame: 1, hop: k * 30 } }
    if (p.busy) return { dir: "ne", pose: "work", frame: Math.floor(now / 260), hop: 0 }
    if (p.moving) return { dir: p.dir, pose: "walk", frame: Math.floor(p.step), hop: 0 }
    if (p.dance) {
      const beat = this.reducedMotion ? 0 : Math.floor(now / 246)
      return { dir: (["se", "sw", "se", "sw", "se", "ne", "nw", "sw"] as const)[Math.floor(beat / 2) % 8]!, pose: beat % 4 === 3 ? "work" : "walk", frame: beat % 4, hop: beat % 2 ? 2 : 0 }
    }
    const x = Math.round(p.x), y = Math.round(p.y)
    const seat = seatDir(x, y)
    const c = chairAt(x, y)
    if (seat && !(c >= 0 && this.hiddenChair(c))) return { dir: seat, pose: "sit", frame: 0, hop: 0 }
    const h = p.house ? HOUSE.find((q) => q.id === p.id) : null
    if (h && h.x === x && h.y === y) return { dir: h.dir, pose: h.pose, frame: Math.floor(now / 260), hop: 0 }
    return { dir: p.dir, pose: "stand", frame: 0, hop: 0 }
  }

  private hiddenChair(c: number) { return this.game.kind === "silla" && running(this.game) && !this.game.chairs.includes(c) }

  render(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number, now: number, dt: number) {
    if (this.paused) return
    const { kind } = this.game
    const watching = running(this.game) && this.playing(this.me)
    const frameW = kind === "silla" ? 250 : kind === "pato" ? 380 : kind === "karts" ? 235 : kind === "pintura" ? 350 : kind === "bomba" ? 320 : 280
    if (watching !== (this.freeK > 0)) {
      // jugando se ve la zona entera; al acabar vuelve el zoom que tenías
      const next = watching ? Math.max(Math.floor(dpr), Math.min(this.cam.k, Math.floor(Math.min((w * dpr) / frameW, (h * dpr) / (frameW * 1.15))))) : this.freeK
      this.freeK = watching ? this.cam.k : 0
      const f = next / this.cam.k
      this.cam.x = w / 2 - (w / 2 - this.cam.x) * f; this.cam.y = h / 2 - (h / 2 - this.cam.y) * f
      this.cam.k = next; this.cam.follow = true
    }
    const k = this.cam.k, scale = k / dpr
    if (this.cam.follow) {
      const f = watching ? { silla: worldPt(12.5, 10.3), colores: worldPt(23, 12), tiburon: worldPt(21, 27), pato: worldPt(6, 26.5), bomba: worldPt(64.5, 7.5), pintura: worldPt(52, 8), karts: worldPt(this.self.x + 0.5, this.self.y + 0.5, 10) }[kind] : worldPt(this.self.x + 0.5, this.self.y + 0.5, 22 + (this.self.ride ? rideAt(RIDES[this.self.ride.r]!, this.self.ride.t).z : 0))
      const gx = w / 2 - f.x * scale, gy = h * 0.45 - f.y * scale
      const e = this.cam.set ? Math.min(1, dt * (watching && kind === "karts" ? 10 : this.self.ride ? 8 : 5)) : 1
      this.cam.x += (gx - this.cam.x) * e; this.cam.y += (gy - this.cam.y) * e
      this.cam.set = true
    }
    const mx = w * 0.3, my = h * 0.3
    const cx = Math.max(Math.min(0, w - WORLD_W * scale) - mx, Math.min(Math.max(0, w - WORLD_W * scale) + mx, this.cam.x))
    const cy = Math.max(Math.min(0, h - WORLD_H * scale) - my, Math.min(Math.max(0, h - WORLD_H * scale) + my, this.cam.y))
    this.cam.x = cx; this.cam.y = cy
    const ox = Math.round(cx * dpr) / dpr, oy = Math.round(cy * dpr) / dpr
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    drawBackdrop(ctx, ctx.canvas.width, ctx.canvas.height, now, ["#241640", "#0f0a1c"], 0)
    ctx.imageSmoothingEnabled = false
    ctx.setTransform(k, 0, 0, k, ox * dpr, oy * dpr)

    const list: Drawn[] = []
    const frame = this.reducedMotion ? 0 : Math.floor(now / 480)
    // solo se pinta lo que cabe en la pantalla
    const vx0 = -ox / scale, vy0 = -oy / scale, vx1 = vx0 + w / scale, vy1 = vy0 + h / scale
    const seen = (x: number, y: number, sw: number, sh: number) => x < vx1 && y < vy1 && x + sw > vx0 && y + sh > vy0
    const put = (s: Sprite, gx: number, gy: number, depth: number, alpha = 1) => {
      const at = worldPt(gx, gy), sw = s.canvas.width / RES, sh = s.canvas.height / RES
      if (seen(at.x - s.ox, at.y - s.oy, sw, sh)) list.push({ depth, draw: () => { ctx.globalAlpha = alpha; ctx.drawImage(s.canvas, at.x - s.ox, at.y - s.oy, sw, sh); ctx.globalAlpha = 1 } })
    }
    this.ground(ctx, vx0, vy0, vx1, vy1)
    // solo da la espalda mientras cuenta
    const watchful = !(kind === "pato" && ["ready", "music"].includes(this.game.phase))
    for (const it of ITEMS) {
      const iw = it.w ?? 1, id = it.d ?? 1
      if (it.kind === "chair" && this.hiddenChair(chairAt(it.x, it.y))) continue
      const s = itemSprite(it, frame, it.kind === "pato" && watchful ? "mira" : it.tint), at = worldPt(it.x, it.y)
      const sw = s.canvas.width / RES, sh = s.canvas.height / RES
      if (!seen(at.x - s.ox, at.y - s.oy, sw, sh)) continue
      if (it.flat) { put(s, it.x, it.y, -1000 + it.x + it.y); continue }
      const n = Math.max(iw, id)
      if (it.solid) { put(s, it.x, it.y, it.x + it.y + (it.kind === "cama" ? -0.4 : iw - 0.5)); continue }
      if (n === 1) { put(s, it.x, it.y, it.x + it.y); continue }
      // los muebles largos se cortan en tiras de una baldosa para que la gente pase por delante y por detrás
      for (let i = 0; i < n; i++) {
        const along = iw > 1
        const from = along ? (i === 0 ? -s.ox : i * 16) : (i === n - 1 ? -s.ox : -(i + 1) * 16)
        const to = along ? (i === n - 1 ? sw - s.ox : (i + 1) * 16) : (i === 0 ? sw - s.ox : -i * 16)
        const sx = (from + s.ox) * RES, wd = (to - from) * RES
        list.push({ depth: it.x + it.y + i, draw: () => ctx.drawImage(s.canvas, sx, 0, wd, s.canvas.height, at.x + from, at.y - s.oy, to - from, sh) })
      }
    }
    // jugando a Colores, los toboganes se aclaran para no tapar el suelo
    const faded = watching && kind === "colores"
    for (const r of RIDES) r.cells.forEach((c, i) => put(slideSprite(r, i), c.x, c.y, c.x + c.y + 0.1, faded ? 0.3 : 1))
    this.park(ctx, now, put, seen, list, watching && kind === "tiburon")
    list.push({ depth: -950, draw: () => { this.water(ctx, now); this.floorGame(ctx, now); this.screen(ctx, now) } })
    const ball = worldPt(this.ball.x, this.ball.y)
    list.push({ depth: this.ball.x + this.ball.y - 0.3, draw: () => {
      ctx.fillStyle = "#0006"; ctx.fillRect(ball.x - 4, ball.y - 1, 8, 3)
      const hop = Math.min(3, Math.hypot(this.ball.vx, this.ball.vy) / 2)
      ctx.fillStyle = "#17131c"; ctx.beginPath(); ctx.arc(ball.x, ball.y - 5 - hop, 5, 0, 7); ctx.fill()
      ctx.fillStyle = "#fffdf5"; ctx.beginPath(); ctx.arc(ball.x, ball.y - 5 - hop, 4, 0, 7); ctx.fill()
      const a = (this.ball.x + this.ball.y) * 3
      ctx.fillStyle = "#17131c"; for (const o of [0, 2.1, 4.2]) ctx.fillRect(ball.x + Math.cos(a + o) * 2.4 - 0.75, ball.y - 5 - hop + Math.sin(a + o) * 2.4 - 0.75, 1.5, 1.5)
    } })
    for (const p of this.people.values()) if (p.placed) list.push({ depth: p.x + p.y + (p.ride ? 1.2 : 0.55), draw: () => this.drawPerson(ctx, p, now) })
    for (const p of this.people.values()) if (p.kart) { const at = kartAt(p.kart.p, Math.max(0, this.game.seats.findIndex((s) => s.id === p.id))); put(kartSprite(Math.atan2(at.ty, at.tx) + (p.kart.spin > 0 ? p.kart.spin * 9.7 : 0), SEAT_COLORS[Math.max(0, this.game.seats.findIndex((s) => s.id === p.id))]!), p.x - 0.5, p.y - 0.5, p.x + p.y + 0.5) }
    if (this.marker && now - this.marker.born < 900) {
      const m = worldPt(this.marker.x + 0.5, this.marker.y + 0.5)
      list.push({ depth: -900, draw: () => { ctx.globalAlpha = 0.8; ctx.fillStyle = "#d9ff6b"; for (const [a, b, c] of [[-10, 0, 20], [-6, -2, 12], [-6, 2, 12], [-2, -4, 4], [-2, 4, 4]] as const) ctx.fillRect(Math.round(m.x + a), Math.round(m.y + b), c, 1); ctx.globalAlpha = 1 } })
    }
    list.sort((a, b) => a.depth - b.depth)
    for (const d of list) d.draw()
    this.lights(ctx, now)
    for (const q of this.sparks) { const old = (now - q.born) / 1600; ctx.globalAlpha = Math.max(0, 1 - old * old); ctx.fillStyle = q.color; ctx.fillRect(Math.round(q.x) - 1, Math.round(q.y) - 1, 3, 3) }
    ctx.globalAlpha = 1

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    vignette(ctx, w, h)
    this.overlay(ctx, w, scale, ox, oy, now)
  }

  /** Suelo y paredes: los trozos a la vista ya; los demás, de uno en uno. */
  private ground(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
    const piece = (c: number, r: number) => { const id = r * PIECES.cols + c; let p = this.pieces.get(id); if (!p) this.pieces.set(id, p = paintClub(c, r)); return p }
    const { cols, rows } = PIECES, before = this.pieces.size
    for (let r = Math.max(0, Math.floor(y0 / PIECE.h)); r < rows && r * PIECE.h < y1; r++) for (let c = Math.max(0, Math.floor(x0 / PIECE.w)); c < cols && c * PIECE.w < x1; c++) ctx.drawImage(piece(c, r), c * PIECE.w, r * PIECE.h, PIECE.w, PIECE.h)
    if (this.pieces.size === before && before < cols * rows && ++this.idle % 20 === 0) for (let i = 0; i < cols * rows; i++) if (!this.pieces.has(i)) { piece(i % cols, Math.floor(i / cols)); break }
  }
  private idle = 0

  /** Noria, tiovivo, montaña rusa, cable y hoguera. */
  private park(ctx: CanvasRenderingContext2D, now: number, put: (s: Sprite, x: number, y: number, depth: number, alpha?: number) => void, seen: (x: number, y: number, w: number, h: number) => boolean, list: Drawn[], faded: boolean) {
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
    const c0 = worldPt(CABLE.from.x + 0.5, CABLE.from.y + 0.5, CABLE.from.z), c1 = worldPt(CABLE.to.x + 0.5, CABLE.to.y + 0.5, CABLE.to.z), zip = riders.find((p) => RIDES[p.ride!.r]!.kind === "tirolina" && p.ride!.t > 1.7 && p.ride!.t < 4.3)
    list.push({ depth: 109, draw: () => {
      ctx.strokeStyle = "#17131c"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(c0.x, c0.y)
      const h = zip && worldPt(zip.x + 0.5, zip.y + 0.5, rideAt(RIDES[zip.ride!.r]!, zip.ride!.t).z + 48)
      if (h) ctx.lineTo(h.x, h.y)
      ctx.lineTo(c1.x, c1.y); ctx.stroke(); ctx.strokeStyle = "#fffdf5"; ctx.lineWidth = 0.8; ctx.stroke()
    } })
    if (near(FIRE.x, FIRE.y, 10, 30)) { const q = worldPt(FIRE.x + 0.5, FIRE.y + 0.5, 6); list.push({ depth: FIRE.x + FIRE.y + 0.2, draw: () => {
      const f = this.reducedMotion ? 0 : now / 110
      for (const [w, h, col] of [[8, 24, "#ff5a2c"], [6, 17, "#ffa62b"], [3.4, 10, "#fff2a8"]] as const) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(q.x - w, q.y); ctx.quadraticCurveTo(q.x - w, q.y - h * 0.5, q.x + Math.sin(f + w) * 2.5, q.y - h - Math.sin(f * 1.7 + w) * 3); ctx.quadraticCurveTo(q.x + w, q.y - h * 0.5, q.x + w, q.y); ctx.fill() }
    } }) }
  }

  private water(ctx: CanvasRenderingContext2D, now: number) {
    // brillos que se mueven y ondas donde alguien cae
    const t = this.reducedMotion ? 0 : now / 700
    ctx.fillStyle = "#c9f3ff"
    for (let i = 0; i < 90; i++) {
      const x = POOL.x + 0.6 + ((i * 7.31) % (POOL.w - 1.2)), y = POOL.y + 0.8 + ((i * 3.77) % (POOL.d - 1.4)), k = Math.sin(t + i * 1.7)
      if (k < 0.2) continue
      const q = worldPt(x, y, -5)
      ctx.globalAlpha = k * 0.5; ctx.fillRect(Math.round(q.x + k * 3), Math.round(q.y), 5, 1)
    }
    // las olas del mar llegan en filas
    for (let i = 0; i < 70; i++) {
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
    } else if (g.kind !== "colores" || !live) {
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
    const o = worldPt(SCREEN.along, 0, SCREEN.z + SCREEN.h)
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
    ctx.fillText(this.said && !goal ? this.said.who : `FÚTBOL ${this.score[0]} - ${this.score[1]}`, w / 2, h * 0.82, w - 8)
    // rejilla de leds
    ctx.fillStyle = "#24103f55"; for (let y = 0; y < h; y += 2) ctx.fillRect(0, y, w, 0.7)
    ctx.restore()
  }

  private drawPerson(ctx: CanvasRenderingContext2D, p: Person, now: number) {
    const { dir, pose, frame, hop } = this.poseOf(p, now)
    const blink = pose !== "walk" && (now + p.id.length * 977 + p.x * 613) % 4200 < 140
    const sprite = avatarSprite(p.spec, dir, pose, frame, blink)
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
    if (!p.ride && !p.kart && isWater(p.x, p.y)) { this.drawSwimmer(ctx, p, sprite, now); return }
    const lift = p.ride ? 0 : groundZ(Math.round(p.x), Math.round(p.y)) + (pose === "sit" ? seatLift(Math.round(p.x), Math.round(p.y)) : 0)
    const seat = running(this.game) && (this.game.kind === "pintura" || this.game.kind === "karts") ? this.game.seats.findIndex((s) => s.id === p.id && s.alive) : -1
    if (seat >= 0 && !p.kart) { ctx.fillStyle = "#17131c"; ctx.beginPath(); ctx.ellipse(at.x, at.y, 12, 6, 0, 0, 7); ctx.fill(); ctx.fillStyle = SEAT_COLORS[seat]!; ctx.beginPath(); ctx.ellipse(at.x, at.y, 10, 5, 0, 0, 7); ctx.fill() }
    if (p.id === this.me && seat < 0 && !p.kart) {
      // aro de color bajo los pies: aquí estás tú
      ctx.fillStyle = "#d9ff6b"; ctx.globalAlpha = 0.55
      ctx.beginPath(); ctx.ellipse(at.x, at.y, 10, 5, 0, 0, Math.PI * 2); ctx.fill()
    }
    ctx.fillStyle = "#000"; ctx.globalAlpha = p.kart || (p.ride && hop > 60) ? 0 : 0.28
    ctx.beginPath(); ctx.ellipse(at.x, at.y + 0.5, 7, 3.2, 0, 0, Math.PI * 2); ctx.fill()
    ctx.globalAlpha = 1
    const x = Math.round(at.x - FOOT_X), y = Math.round(at.y - FOOT_Y - lift - hop)
    ctx.drawImage(sprite, x, y, AVATAR_W, AVATAR_H)
    if (p.drink) {
      const right = dir === "se" || dir === "ne"
      const hx = x + (right ? 18 : 1), hy = y + (pose === "sit" ? 26 : 20)
      ctx.fillStyle = "#1b1522"; ctx.fillRect(hx - 1, hy - 1, 5, 7)
      ctx.fillStyle = DRINKS[p.drink - 1]!.color; ctx.fillRect(hx, hy + 1, 3, 4)
      ctx.fillStyle = "#ffffff"; ctx.fillRect(hx, hy, 3, 1)
    }
    if (this.game.champ === p.id) {
      this.crown(ctx, x, y - 6 + (pose === "sit" ? 6 : 0) + (this.reducedMotion ? 0 : Math.round(Math.sin(now / 300))))
    }
  }

  private drawSwimmer(ctx: CanvasRenderingContext2D, p: Person, sprite: HTMLCanvasElement, now: number) {
    const bob = this.reducedMotion ? 0 : Math.sin(now / 420 + p.x) * 1.2, show = 24, at = worldPt(p.x + 0.5, p.y + 0.5, -5)
    ctx.fillStyle = "#17699566"; ctx.beginPath(); ctx.ellipse(at.x, at.y + 3, 9, 4, 0, 0, 7); ctx.fill()
    const y = Math.round(at.y - show + bob) + 2
    ctx.drawImage(sprite, 0, 0, sprite.width, (sprite.height * show) / AVATAR_H, Math.round(at.x - FOOT_X), y, AVATAR_W, show)
    ctx.strokeStyle = p.id === this.me ? "#d9ff6b" : "#ffffff"; ctx.lineWidth = 1.4
    ctx.beginPath(); ctx.ellipse(at.x, at.y + 2, 10 + (p.moving ? Math.sin(now / 120) : 0), 4.4, 0, 0, Math.PI); ctx.stroke()
    ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.ellipse(at.x, at.y + 3, 14, 6, 0, 0.3, Math.PI - 0.3); ctx.stroke(); ctx.globalAlpha = 1
    if (this.game.champ === p.id) this.crown(ctx, Math.round(at.x - FOOT_X), y - 6)
  }
  private crown(ctx: CanvasRenderingContext2D, x: number, cy: number) {
    ctx.fillStyle = "#1b1522"; ctx.fillRect(x + 6, cy - 1, 11, 7)
    ctx.fillStyle = "#f2c14e"; ctx.fillRect(x + 7, cy + 2, 9, 3)
    for (const dx of [7, 11, 15]) ctx.fillRect(x + dx, cy, 1, 3)
    ctx.fillStyle = "#e94f6b"; ctx.fillRect(x + 11, cy + 3, 1, 1)
  }

  private lights(ctx: CanvasRenderingContext2D, now: number) {
    const quiet = this.game.kind === "silla" && this.game.phase === "stop"
    const t = this.reducedMotion ? 0 : now
    ctx.save()
    if (quiet) {
      // se para la música: la sala se apaga y solo queda la silla
      ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 0.45; ctx.fillStyle = "#4a3f86"
      ctx.fillRect(-WORLD_W, -WORLD_H, WORLD_W * 3, WORLD_H * 3)
      ctx.globalAlpha = 1
    }
    if (this.show) {
      // se hace de noche mientras dura la traca
      const e = (now - this.show.born) / 1000
      ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 0.6 * Math.max(0, Math.min(1, e * 2, 7.2 - e)); ctx.fillStyle = "#3b3478"
      ctx.fillRect(-WORLD_W, -WORLD_H, WORLD_W * 3, WORLD_H * 3)
      ctx.globalAlpha = 1
    }
    ctx.globalCompositeOperation = "lighter"
    if (!quiet) {
      const c = worldPt(DANCE.x + DANCE.w / 2, DANCE.y + DANCE.d / 2)
      pool(ctx, c.x, c.y, 92, PARTY[Math.floor(t / 492) % PARTY.length]!, 0.34)
      for (let i = 0; i < 9; i++) {
        const a = t / 1500 + (i / 9) * Math.PI * 2
        const q = worldPt(DANCE.x + DANCE.w / 2 + Math.cos(a) * 2.1, DANCE.y + DANCE.d / 2 + Math.sin(a) * 2)
        pool(ctx, q.x, q.y, 6, PARTY[i % PARTY.length]!, 1)
      }
    }
    const bar = worldPt(14, 3.4); pool(ctx, bar.x, bar.y, 76, "#ff7ab8", 0.3)
    const sofa = worldPt(3, 10); pool(ctx, sofa.x, sofa.y, 64, "#ffd27a", 0.3)
    const fire = worldPt(FIRE.x + 0.5, FIRE.y + 0.5, 6); pool(ctx, fire.x, fire.y, 80 + (t ? Math.sin(t / 130) * 5 : 0), "#ff9a3c", 0.45)
    const tio = worldPt(TIOVIVO.x + 0.5, TIOVIVO.y + 0.5, 30); pool(ctx, tio.x, tio.y, 80, "#ffd27a", 0.28)
    const st = worldPt(12.5, 10); pool(ctx, st.x, st.y, 104, quiet ? "#fff2c2" : "#b18cff", quiet ? 0.4 : 0.24)
    for (const m of MACHINES) { const q = worldPt(m.x + 0.5, 1.4); pool(ctx, q.x, q.y, 22, m.tint, 0.5) }
    const stage = worldPt(36, 2); pool(ctx, stage.x, stage.y, 90, "#ff7ab8", 0.3)
    ctx.restore()
  }

  private overlay(ctx: CanvasRenderingContext2D, w: number, scale: number, ox: number, oy: number, now: number) {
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
    const held = holderOf(this.game), hp = held && this.people.get(held.id)
    if (hp) { const q = screen(hp.x + 0.5, hp.y + 0.5, 64), beat = this.reducedMotion ? 0 : Math.abs(Math.sin(now / 160)) * 7; ctx.font = `${30 + beat}px system-ui, sans-serif`; ctx.fillStyle = "#fff"; ctx.fillText("💣", q.x, q.y) }
    const bubbles: Array<{ p: Person; text: string; age: number; x: number; y: number }> = []
    const list = [...this.people.values()].filter((p) => p.placed).sort((a, b) => b.x + b.y - a.x - a.y)
    for (const p of list) {
      const sit = !p.moving && !p.dance && seatDir(Math.round(p.x), Math.round(p.y))
      if (p.fall) continue
      const z = p.kart ? 0 : p.ride ? rideAt(RIDES[p.ride.r]!, p.ride.t).z : isWater(p.x, p.y) ? -22 : groundZ(Math.round(p.x), Math.round(p.y))
      const top = screen(p.x + 0.5, p.y + 0.5, z + (p.spec.dog ? 28 : sit ? 44 : 46))
      const foot = screen(p.x + 0.5, p.y + 0.5, z < 0 ? -6 : z)
      ctx.font = `${p.house ? 600 : 800} 11px system-ui, sans-serif`
      ctx.lineWidth = 3; ctx.strokeStyle = "#101011cc"
      ctx.fillStyle = p.id === this.me ? "#d9ff6b" : p.house ? "#cbbfe0" : "#ffffff"
      // en el pelotón de karts solo se rotula el tuyo
      if (!p.kart || p.id === this.me) { ctx.strokeText(p.name, foot.x, foot.y + 11); ctx.fillText(p.name, foot.x, foot.y + 11) }
      if (p.busy) { ctx.font = "20px system-ui, sans-serif"; ctx.fillStyle = "#fff"; ctx.fillText("🕹️", top.x, top.y - 12) }
      if (p.emote) {
        const age = now - p.emote.born
        if (age > 2600) p.emote = null
        else { ctx.globalAlpha = Math.min(1, (2600 - age) / 500); ctx.font = "26px system-ui, sans-serif"; ctx.fillStyle = "#fff"; ctx.fillText(p.emote.text, top.x, top.y - 14 - Math.min(1, age / 260) * 12); ctx.globalAlpha = 1 }
      }
      p.says = p.says.filter((s) => now - s.born < SAY_MS)
      for (const s of [...p.says].reverse()) bubbles.push({ p, text: s.text, age: now - s.born, x: top.x, y: top.y - (this.game.champ === p.id ? 14 : 4) })
    }
    // los bocadillos se apilan hacia arriba, como en un chat de hotel, y no se pisan
    const used: Array<{ x: number; y: number; w: number; h: number }> = []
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
