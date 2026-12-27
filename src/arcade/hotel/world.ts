/** La sala viva: quién está, por dónde anda, qué dice y cómo se pinta. */
import { AVATAR_H, AVATAR_W, avatarSprite, FOOT_X, FOOT_Y, specForName, type AvatarSpec, type Dir, type Pose } from "../idle/studio/avatar.ts"
import { drawBackdrop, pool, vignette } from "../idle/studio/fx.ts"
import { dirFromDelta, findPath, isWalk } from "../idle/studio/layout.ts"
import { RES } from "../idle/studio/pixel.ts"
import { BAR_FRONT, chairAt, DANCE, GRID, HOUSE, itemSprite, ITEMS, paintClub, seatDir, seatLift, SPAWNS, STAGE, WORLD_H, WORLD_W, worldPt } from "./room.ts"
import { CHAIR_TILES, claimChair, createSilla, freeChairs, joinSilla, leaveSilla, openSilla, ringAt, startSilla, tickSilla, type Silla } from "./silla.ts"
import { DRINKS, EMOTES, PHRASES, specOf, type Look, type Member, type Spot, type Wire } from "./wire.ts"

type XY = { x: number; y: number }
export type Person = XY & {
  id: string; name: string; spec: AvatarSpec; house: boolean; path: XY[]; dir: Dir; moving: boolean; step: number
  dance: boolean; drink: number; emote: { text: string; born: number } | null; says: Array<{ text: string; born: number }>
  placed: boolean; fast: number; ring: number
}
export type Hud = {
  phase: Silla["phase"]; round: number; left: number; seats: Array<{ id: string; name: string; alive: boolean }>
  mine: boolean; alive: boolean; seated: boolean; free: number; champ: string | null; iWon: boolean
}
export type WorldEvents = { onHud: (hud: Hud) => void; onPerson: (id: string) => void; onNote: (text: string) => void; onSound: (kind: "say" | "stop" | "music" | "win" | "out" | "sit" | "drink") => void }
type Drawn = { depth: number; draw: () => void }
type Spark = XY & { vx: number; vy: number; color: string; born: number }

const SPEED = 3.6
const SAY_MS = 6_500
const PARTY = ["#d9ff6b", "#ff7ab8", "#6ad7ff", "#f2b533", "#b18cff"]
const HOUSE_PLAYERS = HOUSE.filter((h) => h.plays).map(({ id, name }) => ({ id, name }))
const OUT_SPOTS = [{ x: 16, y: 13 }, { x: 16, y: 7 }, { x: 8, y: 12 }, { x: 8, y: 10 }, { x: 16, y: 11 }, { x: 16, y: 9 }, { x: 9, y: 14 }, { x: 11, y: 14 }]
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!
const tileOf = (p: XY) => ({ x: Math.round(p.x), y: Math.round(p.y) })

export class HotelWorld {
  people = new Map<string, Person>()
  silla: Silla = createSilla()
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
  private club: HTMLCanvasElement | null = null
  private sparks: Spark[] = []
  private bots = new Map<string, { at: number; chair: number | null }>()
  private sent = -1
  private nextLine = 0
  private lastSay = 0
  private lastTap = 0
  private greetAt = 0
  private hudKey = ""
  private wantsDrink = false
  private freeK = 0

  constructor(me: { id: string; name: string; look: Look }, on: WorldEvents) {
    this.me = me.id
    this.hostId = me.id
    this.on = on
    for (const h of HOUSE) this.people.set(h.id, { ...this.blank(h.id, h.name, specForName(h.name, h.id === "casa:Luitzmi" ? { acc: ["headphones"] } : h.id === "casa:Mono" ? { acc: ["vest"] } : {})), house: true, x: h.x, y: h.y, dir: h.dir, placed: true })
    this.people.set(me.id, { ...this.blank(me.id, me.name, specOf(me.look)), ...pick(SPAWNS), placed: true })
  }

  private blank(id: string, name: string, spec: AvatarSpec): Person {
    return { id, name, spec, house: false, x: 2, y: 14, path: [], dir: "se", moving: false, step: 0, dance: false, drink: 0, emote: null, says: [], placed: false, fast: 1, ring: 0 }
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
      if (this.isHost) this.change(leaveSilla(this.silla, id))
    }
    if (this.isHost && (fresh || !was)) window.setTimeout(() => { if (this.isHost) this.sendAll() }, 350)
  }

  /** Sin conexión: la sala sigue con la gente de la casa. */
  goSolo() {
    this.online = false
    this.hostId = this.me
    for (const [id, p] of this.people) if (!p.house && id !== this.me) { this.people.delete(id); this.change(leaveSilla(this.silla, id)) }
  }

  setSelf(name: string, look: Look) { const p = this.self; p.name = name; p.spec = specOf(look) }
  announce() { const p = this.self, end = p.path.at(-1) ?? tileOf(p); this.send({ t: "mv", fx: p.x, fy: p.y, ...end }); if (p.dance || p.drink) this.sendState() }
  private sendState() { this.send({ t: "st", dance: this.self.dance, drink: this.self.drink }) }
  private sendAll() {
    const spots: Spot[] = [...this.people.values()].filter((p) => !p.house && p.placed).map((p) => ({ id: p.id, ...(p.path.at(-1) ?? tileOf(p)), dance: p.dance, drink: p.drink }))
    this.send({ t: "w", p: spots, s: this.silla })
  }

  receive(from: string, msg: Wire) {
    const p = this.people.get(from)
    if (!p || p.house) return
    const host = from === this.hostId
    switch (msg.t) {
      case "hola": if (this.isHost) this.sendAll(); break
      case "mv":
        if (this.silla.phase === "music" && this.playing(from)) break
        if (!p.placed || Math.hypot(p.x - msg.fx, p.y - msg.fy) > 2.5) { p.x = msg.fx; p.y = msg.fy; p.placed = true }
        p.dance = false
        this.route(p, msg)
        break
      case "st": p.dance = msg.dance; p.drink = msg.drink; break
      case "say": this.say(p, msg.m); break
      case "ph": this.say(p, PHRASES[msg.i]!); break
      case "em": p.emote = { text: EMOTES[msg.i]!, born: performance.now() }; break
      case "in": if (this.isHost) this.change(joinSilla(openSilla(this.silla), from, p.name)); break
      case "off": if (this.isHost) this.change(leaveSilla(this.silla, from)); break
      case "go": if (this.isHost && this.playing(from)) this.change(startSilla(this.silla, HOUSE_PLAYERS)); break
      case "sit": if (this.isHost) this.change(claimChair(this.silla, from, msg.c)); break
      case "bot": { const b = this.people.get(msg.id); if (host && b?.house && this.playing(msg.id)) this.route(b, msg); break }
      case "g": if (host && !this.isHost) this.apply(msg.s); break
      case "w":
        if (!host || this.isHost) break
        for (const s of msg.p) {
          const q = this.people.get(s.id)
          if (!q || q.house || s.id === this.me) continue
          q.dance = s.dance; q.drink = s.drink
          if (!q.placed || (!q.path.length && Math.hypot(q.x - s.x, q.y - s.y) > 1)) { q.x = s.x; q.y = s.y; q.path = []; q.placed = true }
        }
        this.apply(msg.s)
    }
  }

  // ---------- lo que hace quien juega ----------
  chat(text: string) { this.say(this.self, text); this.send({ t: "say", m: text }) }
  phrase(i: number) { this.say(this.self, PHRASES[i]!); this.send({ t: "ph", i }) }
  emote(i: number) { this.self.emote = { text: EMOTES[i]!, born: performance.now() }; this.send({ t: "em", i }) }
  toggleDance() {
    const p = this.self
    if (this.silla.phase !== "idle" && this.silla.phase !== "lobby" && this.playing(this.me)) return
    p.dance = !p.dance
    if (p.dance) p.path = []
    this.announce()
    this.sendState()
  }
  playSilla() { if (this.isHost) this.change(joinSilla(openSilla(this.silla), this.me, this.self.name)); else this.send({ t: "in" }) }
  quitSilla() { if (this.isHost) this.change(leaveSilla(this.silla, this.me)); else this.send({ t: "off" }) }
  startNow() { if (this.isHost) this.change(startSilla(this.silla, HOUSE_PLAYERS)); else this.send({ t: "go" }) }

  private say(p: Person, text: string) {
    if (this.muted.has(p.id)) return
    const now = performance.now()
    p.says = [...p.says.filter((s) => now - s.born < SAY_MS), { text, born: now }].slice(-2)
    this.lastSay = now
    if (!p.house) this.on.onSound("say")
  }

  private route(p: Person, to: XY) { p.path = findPath(GRID, tileOf(p), to); p.fast = 1 }
  private playing(id: string) { return this.silla.phase !== "idle" && this.silla.seats.some((s) => s.id === id && s.alive) }
  private taken(x: number, y: number) {
    return [...this.people.values()].some((p) => { if (p.id === this.me) return false; const e = p.path.at(-1) ?? tileOf(p); return e.x === x && e.y === y })
  }

  walk(x: number, y: number) {
    const p = this.self
    p.dance = false
    this.wantsDrink = false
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
    const o = worldPt(0, 0)
    const tx = Math.floor(((lx - o.x) / 16 + (ly - o.y) / 8) / 2), ty = Math.floor(((ly - o.y) / 8 - (lx - o.x) / 16) / 2)
    const inGame = this.playing(this.me) && !["lobby", "win"].includes(this.silla.phase)
    if (inGame) { this.tapChair(tx, ty); return }
    // la persona de delante gana el toque
    const hit = [...this.people.values()].filter((p) => p.id !== this.me && p.placed).sort((a, b) => b.x + b.y - a.x - a.y).find((p) => {
      const at = worldPt(p.x + 0.5, p.y + 0.5, p.moving ? 0 : seatLift(Math.round(p.x), Math.round(p.y)))
      return Math.abs(lx - at.x) <= 9 && ly <= at.y + 2 && ly >= at.y - (p.spec.dog ? 24 : 40)
    })
    if (hit?.house && hit.id !== "casa:Amanda") { this.say(hit, pick(HOUSE.find((h) => h.id === hit.id)!.lines)); return }
    if (hit && !hit.house) { this.on.onPerson(hit.id); return }
    const bar = hit?.id === "casa:Amanda" || (tx >= 11 && tx <= 16 && ty >= 0 && ty <= 2)
    if (bar) {
      const spot = BAR_FRONT.find((s) => !this.taken(s.x, s.y)) ?? BAR_FRONT[0]!
      this.walk(spot.x, spot.y)
      this.wantsDrink = true
      if (!this.self.path.length) this.serve()
      return
    }
    if (tx < 0 || ty < 0 || tx > 17 || ty > 15) return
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

  private tapChair(tx: number, ty: number) {
    if (this.silla.phase !== "stop" || this.silla.seats.some((s) => s.id === this.me && s.chair !== null)) return
    const near = freeChairs(this.silla).map((c) => ({ c, d: Math.hypot(CHAIR_TILES[c]!.x - tx, CHAIR_TILES[c]!.y - ty) })).sort((a, b) => a.d - b.d)[0]
    if (near && near.d <= 2.3) this.walk(CHAIR_TILES[near.c]!.x, CHAIR_TILES[near.c]!.y)
  }

  private serve() {
    this.wantsDrink = false
    const p = this.self
    p.drink = 1 + Math.floor(Math.random() * DRINKS.length)
    p.dir = "ne"
    this.say(this.people.get("casa:Amanda")!, `Una ${DRINKS[p.drink - 1]!.name}. Invita la casa.`.replace("Una agua", "Un agua").replace("Una zumo", "Un zumo"))
    this.on.onSound("drink")
    this.sendState()
  }

  // ---------- la silla ----------
  /** Solo la anfitriona decide; los demás reciben la foto. */
  private change(next: Silla) {
    if (next === this.silla) return
    this.apply(next)
    this.send({ t: "g", s: next })
  }

  private apply(next: Silla) {
    const prev = this.silla
    this.silla = next
    if (prev.phase !== next.phase || prev.round !== next.round) this.enter(prev, next)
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
    if (me && me.chair !== null && prev.seats.find((s) => s.id === this.me)?.chair === null) this.on.onSound("sit")
    this.hud()
  }

  private enter(prev: Silla, next: Silla) {
    const now = performance.now()
    this.sent = -1
    this.bots.clear()
    if (next.phase === "music") this.on.onSound("music")
    if (next.phase === "stop") this.on.onSound("stop")
    for (const s of next.seats) {
      const p = this.people.get(s.id)
      if (!p) continue
      if (next.phase === "ready" && s.alive) {
        p.dance = false
        const at = ringAt(next, s.id, 0)!
        this.route(p, at)
        // que llegue a tiempo aunque venga de la otra punta
        p.fast = Math.max(1, p.path.length / (SPEED * 2.1))
      }
      if (next.phase === "music") { p.ring = 0; p.path = [] }
      if (next.phase === "stop" && s.alive) { p.path = []; if (s.bot) this.bots.set(s.id, { at: now + 450 + Math.random() * 1000, chair: null }) }
      if (next.phase === "out" && !s.alive && prev.seats.find((q) => q.id === s.id)?.alive) {
        p.emote = { text: "😭", born: now }
        if (s.bot) this.say(p, pick(["Esa silla era mía.", "Tongo.", "Me he despistado con el temazo."]))
        if (s.id === this.me) this.on.onSound("out")
      }
      if (next.phase === "ready" && !s.alive && p.x >= STAGE.x && p.x < STAGE.x + STAGE.w && p.y >= STAGE.y) this.route(p, OUT_SPOTS[next.seats.indexOf(s) % OUT_SPOTS.length]!)
    }
    if (next.phase === "win") {
      const p = this.people.get(next.champ ?? "")
      if (p) { p.dance = true; p.path = []; this.burst(p); if (p.house) this.say(p, "¡La silla es mía!") }
      this.on.onSound("win")
    }
    if (next.phase === "idle" && prev.phase !== "idle") {
      for (const h of HOUSE) if (h.plays) { const p = this.people.get(h.id)!; p.dance = false; this.route(p, h) }
      const c = this.people.get(next.champ ?? "")
      if (c && c.id !== this.me) c.dance = false
    }
  }

  private burst(p: Person) {
    if (this.reducedMotion) return
    const at = worldPt(p.x + 0.5, p.y + 0.5, 40), born = performance.now()
    for (let i = 0; i < 60; i++) this.sparks.push({ x: at.x, y: at.y, vx: (Math.random() - 0.5) * 130, vy: -40 - Math.random() * 90, color: pick(PARTY), born })
  }

  hud() {
    const s = this.silla
    const me = s.seats.find((p) => p.id === this.me)
    const left = Math.max(0, Math.ceil((s.ends - s.t) / 1000))
    const hud: Hud = {
      phase: s.phase, round: s.round, left: s.phase === "lobby" ? left : 0, seats: s.seats.map(({ id, name, alive }) => ({ id, name, alive })),
      mine: Boolean(me), alive: Boolean(me?.alive), seated: me?.chair != null, free: s.phase === "stop" ? freeChairs(s).length : s.chairs.length,
      champ: s.champ ? this.people.get(s.champ)?.name ?? null : null, iWon: s.champ === this.me,
    }
    const key = JSON.stringify(hud)
    if (key !== this.hudKey) { this.hudKey = key; this.on.onHud(hud) }
  }

  // ---------- reloj ----------
  private advance(p: Person, dt: number) {
    let left = SPEED * p.fast * dt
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
    const s = this.silla
    if (s.phase !== "idle") {
      if (this.isHost) {
        const next = tickSilla(s, dt * 1000, Math.random, HOUSE_PLAYERS)
        if (next.phase !== s.phase) this.change(next); else this.silla = next
      } else this.silla = { ...s, t: s.t + dt * 1000 }
      this.hud()
    }
    const g = this.silla
    for (const p of this.people.values()) {
      const ring = g.phase === "music" ? ringAt(g, p.id, g.t) : null
      if (ring) {
        // se funde con el corro en vez de saltar a él
        p.ring = Math.min(1, p.ring + dt * 2.5)
        p.x += (ring.x - p.x) * p.ring; p.y += (ring.y - p.y) * p.ring
        p.dir = dirFromDelta(ring.dx, ring.dy, p.dir)
        p.moving = true; p.step += dt * 8
        continue
      }
      const arrived = this.advance(p, dt)
      if (arrived && p.id === this.me && this.wantsDrink) this.serve()
      if (arrived && p.house && g.phase === "idle") { const h = HOUSE.find((q) => q.id === p.id)!; if (h.x === p.x && h.y === p.y) p.dir = h.dir }
    }
    if (g.phase === "stop") this.race(now)
    if (this.greetAt === 0) this.greetAt = now + 1200
    if (this.greetAt > 0 && now > this.greetAt) { this.greetAt = -1; this.say(this.people.get("casa:Mono")!, `Pasa, ${this.self.name}. Estás en la lista.`); this.nextLine = now + 14_000 }
    if (this.nextLine && now > this.nextLine) {
      if (now - this.lastSay > 7_000 && g.phase === "idle") { const h = pick(HOUSE); this.say(this.people.get(h.id)!, pick(h.lines)) }
      this.nextLine = now + 11_000 + Math.random() * 10_000
    }
    this.sparks = this.sparks.filter((k) => now - k.born < 1600)
    for (const k of this.sparks) { k.x += k.vx * dt; k.y += k.vy * dt; k.vy += 170 * dt }
  }

  private race(now: number) {
    const me = this.silla.seats.find((p) => p.id === this.me)
    if (me?.alive && me.chair === null && !this.self.path.length) {
      const c = chairAt(this.self.x, this.self.y)
      if (c >= 0 && c !== this.sent && freeChairs(this.silla).includes(c)) {
        this.sent = c
        if (this.isHost) this.change(claimChair(this.silla, this.me, c)); else this.send({ t: "sit", c })
      }
    }
    if (!this.isHost) return
    for (const s of this.silla.seats) {
      if (this.silla.phase !== "stop") return
      if (!s.bot || !s.alive || s.chair !== null) continue
      const p = this.people.get(s.id)
      if (!p) continue
      let plan = this.bots.get(s.id)
      // si la anfitriona anterior se fue, este relevo decide de nuevo
      if (!plan) this.bots.set(s.id, plan = { at: now + 500, chair: null })
      if (now < plan.at) continue
      const free = freeChairs(this.silla)
      if (plan.chair === null || !free.includes(plan.chair)) {
        const best = free.map((c) => ({ c, d: Math.hypot(CHAIR_TILES[c]!.x - p.x, CHAIR_TILES[c]!.y - p.y) + Math.random() })).sort((a, b) => a.d - b.d)[0]
        if (!best) continue
        plan.chair = best.c
        this.route(p, CHAIR_TILES[best.c]!)
        this.send({ t: "bot", id: s.id, ...CHAIR_TILES[best.c]! })
      } else if (!p.path.length && chairAt(p.x, p.y) === plan.chair) this.change(claimChair(this.silla, s.id, plan.chair))
    }
  }

  // ---------- dibujo ----------
  private poseOf(p: Person, now: number): { dir: Dir; pose: Pose; frame: number; hop: number } {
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

  private hiddenChair(c: number) { return !["idle", "lobby"].includes(this.silla.phase) && !this.silla.chairs.includes(c) }

  render(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number, now: number, dt: number) {
    if (!this.club) this.club = paintClub()
    const watching = !["idle", "lobby"].includes(this.silla.phase) && this.playing(this.me)
    if (watching !== (this.freeK > 0)) {
      // jugando se ve la zona entera; al acabar vuelve el zoom que tenías
      const next = watching ? Math.max(1, Math.min(this.cam.k, Math.floor((w * dpr) / 250))) : this.freeK
      this.freeK = watching ? this.cam.k : 0
      const f = next / this.cam.k
      this.cam.x = w / 2 - (w / 2 - this.cam.x) * f; this.cam.y = h / 2 - (h / 2 - this.cam.y) * f
      this.cam.k = next; this.cam.follow = true
    }
    const k = this.cam.k, scale = k / dpr
    if (this.cam.follow) {
      const f = watching ? worldPt(12.5, 10.3) : worldPt(this.self.x + 0.5, this.self.y + 0.5, 22)
      const gx = w / 2 - f.x * scale, gy = h * 0.45 - f.y * scale
      const e = this.cam.set ? Math.min(1, dt * 5) : 1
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
    ctx.drawImage(this.club, 0, 0, WORLD_W, WORLD_H)

    const list: Drawn[] = []
    const frame = this.reducedMotion ? 0 : Math.floor(now / 480)
    for (const it of ITEMS) {
      const iw = it.w ?? 1, id = it.d ?? 1
      if (it.kind === "chair" && this.hiddenChair(chairAt(it.x, it.y))) continue
      const s = itemSprite(it, frame), at = worldPt(it.x, it.y)
      const sw = s.canvas.width / RES, sh = s.canvas.height / RES
      if (it.flat) { list.push({ depth: -1000 + it.x + it.y, draw: () => ctx.drawImage(s.canvas, at.x - s.ox, at.y - s.oy, sw, sh) }); continue }
      const n = Math.max(iw, id)
      if (n === 1) { list.push({ depth: it.x + it.y, draw: () => ctx.drawImage(s.canvas, at.x - s.ox, at.y - s.oy, sw, sh) }); continue }
      // los muebles largos se cortan en tiras de una baldosa para que la gente pase por delante y por detrás
      for (let i = 0; i < n; i++) {
        const along = iw > 1
        const from = along ? (i === 0 ? -s.ox : i * 16) : (i === n - 1 ? -s.ox : -(i + 1) * 16)
        const to = along ? (i === n - 1 ? sw - s.ox : (i + 1) * 16) : (i === 0 ? sw - s.ox : -i * 16)
        const sx = (from + s.ox) * RES, wd = (to - from) * RES
        list.push({ depth: it.x + it.y + i, draw: () => ctx.drawImage(s.canvas, sx, 0, wd, s.canvas.height, at.x + from, at.y - s.oy, to - from, sh) })
      }
    }
    for (const p of this.people.values()) if (p.placed) list.push({ depth: p.x + p.y + 0.55, draw: () => this.drawPerson(ctx, p, now) })
    if (this.marker && now - this.marker.born < 900) {
      const m = worldPt(this.marker.x + 0.5, this.marker.y + 0.5)
      list.push({ depth: -900, draw: () => { ctx.globalAlpha = 0.8; ctx.fillStyle = "#d9ff6b"; for (const [a, b, c] of [[-10, 0, 20], [-6, -2, 12], [-6, 2, 12], [-2, -4, 4], [-2, 4, 4]] as const) ctx.fillRect(Math.round(m.x + a), Math.round(m.y + b), c, 1); ctx.globalAlpha = 1 } })
    }
    list.sort((a, b) => a.depth - b.depth)
    for (const d of list) d.draw()
    this.lights(ctx, now)
    for (const q of this.sparks) { ctx.fillStyle = q.color; ctx.fillRect(Math.round(q.x), Math.round(q.y), 2, 2) }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    vignette(ctx, w, h)
    this.overlay(ctx, w, scale, ox, oy, now)
  }

  private drawPerson(ctx: CanvasRenderingContext2D, p: Person, now: number) {
    const { dir, pose, frame, hop } = this.poseOf(p, now)
    const blink = pose !== "walk" && (now + p.id.length * 977 + p.x * 613) % 4200 < 140
    const sprite = avatarSprite(p.spec, dir, pose, frame, blink)
    const at = worldPt(p.x + 0.5, p.y + 0.5)
    const lift = pose === "sit" ? seatLift(Math.round(p.x), Math.round(p.y)) : 0
    if (p.id === this.me) {
      // aro de color bajo los pies: aquí estás tú
      ctx.fillStyle = "#d9ff6b"; ctx.globalAlpha = 0.55
      ctx.beginPath(); ctx.ellipse(at.x, at.y, 10, 5, 0, 0, Math.PI * 2); ctx.fill()
    }
    ctx.fillStyle = "#000"; ctx.globalAlpha = 0.28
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
    if (this.silla.champ === p.id) {
      const cy = y - 6 + (pose === "sit" ? 6 : 0) + (this.reducedMotion ? 0 : Math.round(Math.sin(now / 300)))
      ctx.fillStyle = "#1b1522"; ctx.fillRect(x + 6, cy - 1, 11, 7)
      ctx.fillStyle = "#f2c14e"; ctx.fillRect(x + 7, cy + 2, 9, 3)
      for (const dx of [7, 11, 15]) ctx.fillRect(x + dx, cy, 1, 3)
      ctx.fillStyle = "#e94f6b"; ctx.fillRect(x + 11, cy + 3, 1, 1)
    }
  }

  private lights(ctx: CanvasRenderingContext2D, now: number) {
    const quiet = this.silla.phase === "stop"
    const t = this.reducedMotion ? 0 : now
    ctx.save()
    if (quiet) {
      // se para la música: la sala se apaga y solo queda la silla
      ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 0.45; ctx.fillStyle = "#4a3f86"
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
    const st = worldPt(12.5, 10); pool(ctx, st.x, st.y, 104, quiet ? "#fff2c2" : "#b18cff", quiet ? 0.4 : 0.24)
    ctx.restore()
  }

  private overlay(ctx: CanvasRenderingContext2D, w: number, scale: number, ox: number, oy: number, now: number) {
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round"
    const screen = (x: number, y: number, z: number) => { const q = worldPt(x, y, z); return { x: ox + q.x * scale, y: oy + q.y * scale } }
    if (this.silla.phase === "stop" && (this.silla.seats.find((s) => s.id === this.me)?.chair ?? null) === null) {
      const bob = this.reducedMotion ? 0 : Math.sin(now / 90) * 3
      for (const c of freeChairs(this.silla)) {
        const p = screen(CHAIR_TILES[c]!.x + 0.5, CHAIR_TILES[c]!.y + 0.5, 28)
        ctx.fillStyle = "#101011"; ctx.beginPath(); ctx.moveTo(p.x - 11, p.y - 12 + bob); ctx.lineTo(p.x + 11, p.y - 12 + bob); ctx.lineTo(p.x, p.y + 3 + bob); ctx.fill()
        ctx.fillStyle = "#d9ff6b"; ctx.beginPath(); ctx.moveTo(p.x - 8, p.y - 10 + bob); ctx.lineTo(p.x + 8, p.y - 10 + bob); ctx.lineTo(p.x, p.y + bob); ctx.fill()
      }
    }
    const bubbles: Array<{ p: Person; text: string; age: number; x: number; y: number }> = []
    const list = [...this.people.values()].filter((p) => p.placed).sort((a, b) => b.x + b.y - a.x - a.y)
    for (const p of list) {
      const sit = !p.moving && !p.dance && seatDir(Math.round(p.x), Math.round(p.y))
      const top = screen(p.x + 0.5, p.y + 0.5, p.spec.dog ? 28 : sit ? 44 : 46)
      const foot = screen(p.x + 0.5, p.y + 0.5, 0)
      ctx.font = `${p.house ? 600 : 800} 11px system-ui, sans-serif`
      ctx.lineWidth = 3; ctx.strokeStyle = "#101011cc"
      ctx.fillStyle = p.id === this.me ? "#d9ff6b" : p.house ? "#cbbfe0" : "#ffffff"
      ctx.strokeText(p.name, foot.x, foot.y + 11); ctx.fillText(p.name, foot.x, foot.y + 11)
      if (p.emote) {
        const age = now - p.emote.born
        if (age > 2600) p.emote = null
        else { ctx.globalAlpha = Math.min(1, (2600 - age) / 500); ctx.font = "26px system-ui, sans-serif"; ctx.fillStyle = "#fff"; ctx.fillText(p.emote.text, top.x, top.y - 14 - Math.min(1, age / 260) * 12); ctx.globalAlpha = 1 }
      }
      p.says = p.says.filter((s) => now - s.born < SAY_MS)
      for (const s of [...p.says].reverse()) bubbles.push({ p, text: s.text, age: now - s.born, x: top.x, y: top.y - (this.silla.champ === p.id ? 14 : 4) })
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
