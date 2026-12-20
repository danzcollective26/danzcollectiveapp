/**
 * Estado vivo de la nave: personaje, equipo, rata, cámara y efectos.
 * La economía la lleva idle-engine; aquí solo se mueve y se pinta.
 */
import { DOG_LINES } from "../crew.ts"
import { AVATAR_W, AVATAR_H, avatarSprite, DOG_NAMES, FOOT_X, FOOT_Y, ratSprite, specForName, type AvatarSpec, type Dir, type Pose } from "./avatar.ts"
import { furniSprite } from "./furni.ts"
import { RES, silhouette } from "./pixel.ts"
import { blockDeco, decoItem, decoSpots } from "./deco.ts"
import { buildGrid, COLS, DOOR_TILE, dirFromDelta, findPath, isWalk, ROWS, seatAt, SPAWN_TILE, visibleFurni, workTile, zoneAt, zoneById, ZONES, type Spot } from "./layout.ts"
import { HALF_H, HALF_W } from "./pixel.ts"
import { drawBackdrop, drawLights, furniFx, Particles, vignette, type Scene } from "./fx.ts"
import { ORIGIN, paintRoom, worldPt, WORLD_H, WORLD_W } from "./room.ts"

const COURIER: AvatarSpec = { ...specForName("Repartidor"), shirt: "#f2c230", pants: "#2b2f45" }

export type CrewDraw = { name: string; zoneId: string; spot: Spot; spec: AvatarSpec; progress: number | null; tag?: string }
export type Floater = { text: string; x: number; y: number; born: number; color: string; lift?: number }
export type Bubble = { name: string; text: string; born: number; who: string }

type Mover = { x: number; y: number; path: Array<{ x: number; y: number }>; dir: Dir; moving: boolean; step: number }

export type Callbacks = {
  onSelect?: (zoneId: string) => void
  onZoneChange?: (from: string | null, to: string | null) => void
  onRatTap?: () => void
  onRatArrive?: (zoneId: string) => void
  onCrewTap?: (name: string, zoneId: string) => void
}

/** Alguien que cruza la nave: repartidor o visita. */
/** Perro que pasea: sale de su sitio, va a ver a alguien y vuelve. */
type Pet = Mover & { name: string; zoneId: string; home: Spot; until: number; home_: boolean; met: string | null }
type Walker = Mover & { spec: AvatarSpec; kind: "courier" | "visitor"; carry: boolean; wait: number; leaving: boolean; until: number }
type Parcel = { fx: number; fy: number; tx: number; ty: number; born: number; ms: number; color: string }
export type RoomTheme = { wallR: string; wallL: string; stripe: string }

export class StudioController {
  levels: Record<string, number> = {}
  grid: Uint8Array = new Uint8Array(COLS * ROWS)
  room: HTMLCanvasElement | null = null
  goods = 0
  player: Mover = { x: SPAWN_TILE.x, y: SPAWN_TILE.y, path: [], dir: "se", moving: false, step: 0 }
  playerSpec: AvatarSpec | null = null
  playerName = "Tú"
  /** Espacio en cuyo puesto de trabajo está el personaje, quieto. */
  posted: string | null = null
  currentZone: string | null = "envios"
  playerProgress: number | null = null
  crew: CrewDraw[] = []
  smashed: string[] = []
  /** Espacios donde alguien está trabajando ahora mismo. */
  working = new Set<string>()
  particles = new Particles()
  floaters: Floater[] = []
  bubbles: Bubble[] = []
  rat: (Mover & { target: string; start: number; ms: number; from: { x: number; y: number }; to: { x: number; y: number } }) | null = null
  cam = { x: 0, y: 0, k: 0, follow: true, auto: true }
  /** Sala donde el jugador tocó el zoom a mano: ahí se respeta su zoom. */
  manualZone: string | null = null
  private lastRender = 0
  reducedMotion = typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  viewW = 390
  /** Alto (CSS) que tapa el panel de arriba: los bocadillos van por debajo. */
  topSafe = 60
  /** Rectángulos de la interfaz (hojas, ficha, avisos) en px CSS del lienzo: ahí no se pintan etiquetas del mundo. */
  covers: Array<{ x: number; y: number; w: number; h: number }> = []
  /** Velo sobre las salas vecinas (0–1) y la sala que queda despejada. */
  private veil = 0
  private veilZone: string | null = null
  viewH = 844
  selected: string | null = null
  /** Espacio del objetivo actual: ahí se dibuja la flecha. */
  goalZone: string | null = null
  /** El siguiente espacio que se abre y con qué. */
  door: { zoneId: string; text: string } | null = null
  marker: { x: number; y: number; born: number } | null = null
  walkers: Walker[] = []
  pets = new Map<string, Pet>()
  parcels: Parcel[] = []
  /** 0 de día, 1 de noche. */
  night = 0
  sky: readonly [string, string] = ["#191325", "#0d0b12"]
  scene: Scene = "estudio"
  theme: RoomTheme = { wallR: "#ebe6dc", wallL: "#d9d3c7", stripe: "#d9ff6b" }
  /** Puestos que se pueden mejorar ya (para el mapa). */
  canUpgrade = new Set<string>()
  lastScale = 1
  cb: Callbacks = {}
  /** Lo pone StudioView: acerca (+1) o aleja (-1). */
  zoomBy: (delta: number) => void = () => undefined

  private themeKey = ""
  /** Adornos puestos: rincón → objeto. */
  deco: Record<string, string> = {}

  setDeco(placed: Record<string, string>) {
    const same = JSON.stringify(placed) === JSON.stringify(this.deco)
    if (same) return
    this.deco = { ...placed }
    this.grid = buildGrid(this.levels)
    blockDeco(this.grid, this.deco)
  }

  setLevels(levels: Record<string, number>, goods: number) {
    const same = ZONES.every((z) => (this.levels[z.id] ?? 0) === (levels[z.id] ?? 0))
    const goodsBucket = Math.min(30, goods)
    const themeKey = `${this.theme.wallR}${this.theme.stripe}`
    if (same && this.room && goodsBucket === this.goods && themeKey === this.themeKey) return
    this.goods = goodsBucket
    if (!same || !this.room || themeKey !== this.themeKey) {
      this.themeKey = themeKey
      this.levels = { ...levels }
      this.grid = buildGrid(this.levels)
      blockDeco(this.grid, this.deco)
      this.room = typeof document === "undefined" ? null : paintRoom(this.levels, this.theme)
      const p = this.player
      if (!isWalk(this.grid, Math.round(p.x), Math.round(p.y))) {
        p.x = SPAWN_TILE.x
        p.y = SPAWN_TILE.y
        p.path = []
      }
    }
  }

  /** Pone al personaje de pie junto a un puesto, sin caminar (al abrir el juego). */
  standNear(zoneId: string) {
    const spot = workTile(zoneId)
    if (!spot || !this.grid) return
    const p = this.player
    for (const [dx, dy] of [[0, 2], [1, 2], [-1, 2], [2, 0], [2, 1], [0, 1], [1, 1]] as const) {
      const x = spot.x + dx
      const y = spot.y + dy
      if (!isWalk(this.grid, x, y)) continue
      p.x = x
      p.y = y
      p.path = []
      p.dir = "nw"
      this.cam.follow = true
      return
    }
  }

  /** Lleva al personaje al puesto de un espacio. */
  goWork(zoneId: string) {
    const spot = workTile(zoneId)
    if (!spot || (this.levels[zoneId] ?? 0) <= 0) return false
    this.walkTo(spot.x, spot.y)
    return true
  }

  walkTo(x: number, y: number) {
    const p = this.player
    const from = { x: Math.round(p.x), y: Math.round(p.y) }
    const path = findPath(this.grid, from, { x, y })
    // si ya está a medio camino, que no salte
    p.path = path
    this.posted = null
    this.cam.follow = true
    this.marker = { x, y, born: performance.now() }
  }

  say(who: string, name: string, text: string) {
    this.bubbles = [...this.bubbles.filter((b) => b.who !== who), { who, name, text, born: performance.now() }].slice(-3)
  }

  /** Los muebles de un puesto se estiran un momento al mejorarlo. */
  private bumps = new Map<string, number>()
  bump(zoneId: string) {
    if (!this.reducedMotion) this.bumps.set(zoneId, performance.now())
  }

  float(text: string, zoneId: string | null, color = "#d9ff6b") {
    const spot = zoneId ? workTile(zoneId) : null
    const x = spot ? spot.x : this.player.x
    const y = spot ? spot.y : this.player.y
    const now = performance.now()
    // si ya sube otro texto en el mismo sitio, este sale un poco más arriba (no se pisan)
    // el mismo texto en el mismo sitio no se repite
    if (this.floaters.some((f) => f.text === text && f.x === x && f.y === y && now - f.born < 700)) return
    const near = this.floaters.filter((f) => f.x === x && f.y === y && now - f.born < 900).length
    this.floaters.push({ text, x, y, born: now, color, lift: Math.min(1, near) * 16 })
    // como mucho tres a la vez: si no, se pisan con el panel y entre ellos
    if (this.floaters.length > 3) this.floaters.shift()
  }

  startRat(target: string, ms: number) {
    const spot = workTile(target)
    if (!spot) return
    this.rat = {
      x: DOOR_TILE.x,
      y: DOOR_TILE.y,
      path: [],
      dir: "se",
      moving: true,
      step: 0,
      target,
      start: performance.now(),
      ms,
      from: { ...DOOR_TILE },
      to: { x: spot.x + 0.6, y: spot.y + 0.6 },
    }
  }

  /** Una pieza viaja de su puesto al estante de Envíos. */
  sendParcel(fromZone: string, color = "#c8955a") {
    const a = workTile(fromZone)
    const b = workTile("envios")
    if (!a || !b || fromZone === "envios") return
    const ms = 900 + Math.hypot(a.x - b.x, a.y - b.y) * 90
    this.parcels.push({ fx: a.x, fy: a.y, tx: b.x - 1, ty: b.y - 1, born: performance.now(), ms, color })
    if (this.parcels.length > 8) this.parcels.shift()
  }

  /** El repartidor se lleva la caja por la puerta. */
  sendCourier() {
    const from = workTile("envios")
    if (!from || this.walkers.filter((w) => w.kind === "courier").length >= 2) return
    const path = findPath(this.grid, { x: from.x + 1, y: from.y }, DOOR_TILE)
    if (!path.length) return
    this.walkers.push({ x: from.x + 1, y: from.y, path, dir: "sw", moving: true, step: 0, spec: COURIER, kind: "courier", carry: true, wait: 0, leaving: true, until: 0 })
  }

  /** Una visita entra, se queda un rato y se va. */
  sendVisitor(name: string, target: { x: number; y: number }, stayMs: number) {
    if (this.walkers.filter((w) => w.kind === "visitor").length >= 3) return
    const path = findPath(this.grid, DOOR_TILE, target)
    if (!path.length) return
    this.walkers.push({ x: DOOR_TILE.x, y: DOOR_TILE.y, path, dir: "se", moving: true, step: 0, spec: specForName(name), kind: "visitor", carry: false, wait: stayMs, leaving: false, until: 0 })
  }

  /** Posición en pantalla (CSS) del puesto de un espacio. */
  zoneScreen(zoneId: string) {
    const s = workTile(zoneId)
    if (!s) return null
    return this.toScreen(s.x + 0.5, s.y + 0.5, 30, this.lastScale)
  }

  private stepMover(m: Mover, dt: number, speed: number) {
    if (!m.path.length) {
      m.moving = false
      return
    }
    const next = m.path[0]!
    const dx = next.x - m.x
    const dy = next.y - m.y
    const dist = Math.hypot(dx, dy)
    m.dir = dirFromDelta(dx, dy, m.dir)
    if (dist <= speed * dt) {
      m.x = next.x
      m.y = next.y
      m.path.shift()
    } else {
      m.x += (dx / dist) * speed * dt
      m.y += (dy / dist) * speed * dt
    }
    m.moving = true
    m.step += dt * 8
  }

  /** Dónde está ahora alguien del equipo (los perros se mueven). */
  crewPos(c: CrewDraw): { x: number; y: number } | null {
    const pet = this.pets.get(c.name)
    if (pet) return { x: pet.x, y: pet.y }
    const zone = zoneById(c.zoneId)
    return zone ? { x: zone.x + c.spot.x, y: zone.y + c.spot.y } : null
  }

  private updatePets(dt: number, now: number) {
    const dogs = this.crew.filter((c) => c.spec.dog)
    for (const name of [...this.pets.keys()]) if (!dogs.some((c) => c.name === name)) this.pets.delete(name)
    for (const c of dogs) {
      let pet = this.pets.get(c.name)
      const zone = zoneById(c.zoneId)
      if (!zone) continue
      if (!pet) {
        pet = { name: c.name, zoneId: c.zoneId, home: c.spot, x: zone.x + c.spot.x, y: zone.y + c.spot.y, path: [], dir: c.spot.dir, moving: false, step: 0, until: now + 4000 + Math.random() * 6000, home_: true, met: null }
        this.pets.set(c.name, pet)
      }
      const was = pet.moving
      this.stepMover(pet, dt, 1.7)
      if (pet.moving) continue
      if (was) this.petArrive(pet, now)
      if (now < pet.until || this.reducedMotion) continue
      this.petPlan(pet, zone.x, zone.y)
      pet.until = now + 6000 + Math.random() * 7000
    }
  }

  /** Elige a dónde va el perro: a ver al jugador, al otro perro, a dar una vuelta o a su sitio. */
  private petPlan(pet: Pet, zx: number, zy: number) {
    const from = { x: Math.round(pet.x), y: Math.round(pet.y) }
    const other = [...this.pets.values()].find((p) => p !== pet)
    const roll = Math.random()
    let to: { x: number; y: number } | null = null
    pet.met = null
    if (!pet.home_ && roll < 0.3) to = { x: zx + pet.home.x, y: zy + pet.home.y }
    else if (roll < 0.6 && this.currentZone) {
      to = { x: Math.round(this.player.x), y: Math.round(this.player.y) }
      pet.met = "you"
    } else if (roll < 0.75 && other) {
      to = { x: Math.round(other.x), y: Math.round(other.y) }
      pet.met = other.name
    } else {
      const zone = zoneById(pet.zoneId)!
      for (let i = 0; i < 8 && !to; i++) {
        const tx = zone.x + Math.floor(Math.random() * zone.w)
        const ty = zone.y + Math.floor(Math.random() * zone.d)
        if (isWalk(this.grid, tx, ty)) to = { x: tx, y: ty }
      }
    }
    if (!to || (to.x === from.x && to.y === from.y)) return
    const path = findPath(this.grid, from, to)
    // a quien va a ver no lo pisa: se para al lado
    if (pet.met && path.length) path.pop()
    if (path.length > 22) return
    pet.path = path
  }

  private petArrive(pet: Pet, now: number) {
    const zone = zoneById(pet.zoneId)
    pet.home_ = Boolean(zone && Math.round(pet.x) === zone.x + pet.home.x && Math.round(pet.y) === zone.y + pet.home.y)
    if (pet.home_) pet.dir = pet.home.dir
    const lines = DOG_LINES[pet.name]
    if (!lines) return
    if (pet.met === "you" && Math.hypot(this.player.x - pet.x, this.player.y - pet.y) < 2) {
      this.say(pet.name, pet.name, lines.player[Math.floor(Math.random() * lines.player.length)]!)
      this.float("♥", this.currentZone, "#ff7ab8")
    } else if (pet.met && this.pets.get(pet.met)) {
      const other = this.pets.get(pet.met)!
      if (Math.hypot(other.x - pet.x, other.y - pet.y) < 2) this.say(pet.name, pet.name, lines.dog[Math.floor(Math.random() * lines.dog.length)]!)
    } else if (!pet.home_) {
      // si pasa al lado de alguien del equipo, le saluda
      const mate = this.crew.find((c) => !c.spec.dog && (() => {
        const at = this.crewPos(c)
        return at ? Math.hypot(at.x - pet.x, at.y - pet.y) < 2.2 : false
      })())
      if (mate && now - (this.bubbles.at(-1)?.born ?? 0) > 3000) this.say(mate.name, mate.name, `¡Hola, ${pet.name}!`)
    }
    pet.met = null
  }

  /** Vuelve a centrar en el personaje. */
  recenter() {
    this.cam.follow = true
    this.cam.auto = true
  }

  /** Zoom que pide la cámara sola: cerca dentro de una sala, más lejos al cruzar. */
  /** Espacio al que va el personaje (o en el que está si no camina). */
  destZone() {
    const p = this.player
    const dest = p.path.length ? p.path[p.path.length - 1]! : null
    return dest ? zoneAt(dest.x + 0.0001, dest.y + 0.0001)?.id ?? null : this.currentZone
  }

  /** Va de camino a otro espacio. */
  traveling() {
    return this.player.path.length > 0 && this.destZone() !== this.currentZone
  }

  /** Centro vertical de la zona libre: entre el panel de meta y la barra de pestañas. */
  midY(cssH: number) {
    const top = Math.min(this.topSafe, cssH * 0.4)
    // un poco por encima del centro: las paredes suben y el suelo baja
    return Math.round((top + cssH - 76) / 2 - 36)
  }

  autoK(cssW: number, dpr: number, base: number, cssH = Infinity) {
    const traveling = this.traveling()
    const zone = traveling || !this.currentZone ? null : zoneById(this.currentZone)
    if (!zone) return snapK(Math.max(2, base - Math.max(1, Math.round(dpr / 2))))
    // con aire alrededor: la sala entera, sus paredes y un poco de las vecinas (veladas)
    const fit = Math.min((cssW * 0.72) / ((zone.w + zone.d) * 16), (cssH * 0.6) / ((zone.w + zone.d) * 8 + 72))
    return snapK(Math.max(base, Math.min(Math.round(2.2 * dpr), Math.round(fit * dpr))))
  }

  /** Mira un espacio sin mover al personaje. */
  lookAt(zoneId: string, cssW: number, cssH: number) {
    const zone = zoneById(zoneId)
    if (!zone) return
    const scale = this.cam.k / (typeof window === "undefined" ? 1 : Math.min(3, window.devicePixelRatio || 1))
    const c = worldPt(zone.x + zone.w / 2, zone.y + zone.d / 2, 10)
    this.cam.follow = false
    this.cam.x = cssW / 2 - c.x * scale
    this.cam.y = this.midY(cssH) - c.y * scale
    this.selected = zoneId
  }

  update(dt: number, now: number) {
    const p = this.player
    if (p.path.length) {
      const next = p.path[0]!
      const dx = next.x - p.x
      const dy = next.y - p.y
      const dist = Math.hypot(dx, dy)
      const speed = 3.6
      p.dir = dirFromDelta(dx, dy, p.dir)
      if (dist <= speed * dt) {
        p.x = next.x
        p.y = next.y
        p.path.shift()
      } else {
        p.x += (dx / dist) * speed * dt
        p.y += (dy / dist) * speed * dt
      }
      p.moving = true
      p.step += dt * 8
    } else {
      p.moving = false
    }
    // en qué espacio está
    const zone = zoneAt(p.x + 0.0001, p.y + 0.0001)
    const zid = zone?.id ?? null
    if (zid !== this.currentZone) {
      const from = this.currentZone
      this.currentZone = zid
      this.cb.onZoneChange?.(from, zid)
    }
    // ¿en su puesto?
    if (!p.moving && !this.cam.auto && this.currentZone && this.currentZone !== this.manualZone) this.cam.auto = true
    if (!p.moving) {
      const here = zone ? workTile(zone.id) : null
      if (here && Math.round(p.x) === here.x && Math.round(p.y) === here.y && (this.levels[zone!.id] ?? 0) > 0) {
        this.posted = zone!.id
        p.dir = here.dir
      } else this.posted = null
    }
    // rata
    const r = this.rat
    if (r) {
      const t = Math.min(1, (now - r.start) / r.ms)
      const nx = r.from.x + (r.to.x - r.from.x) * t
      const ny = r.from.y + (r.to.y - r.from.y) * t
      r.dir = dirFromDelta(nx - r.x, ny - r.y, r.dir)
      r.x = nx
      r.y = ny
      r.step += dt * 10
      if (t >= 1) {
        const target = r.target
        this.rat = null
        this.cb.onRatArrive?.(target)
      }
    }
    this.updatePets(dt, now)
    for (const w of this.walkers) {
      this.stepMover(w, dt, w.kind === "courier" ? 3 : 2.4)
      if (w.moving) continue
      if (w.leaving) {
        w.until = -1
        continue
      }
      if (!w.until) w.until = now + w.wait
      if (now >= w.until) {
        w.path = findPath(this.grid, { x: Math.round(w.x), y: Math.round(w.y) }, DOOR_TILE)
        w.leaving = true
        if (!w.path.length) w.until = -1
      }
    }
    this.walkers = this.walkers.filter((w) => w.until !== -1)
    this.parcels = this.parcels.filter((p) => now - p.born < p.ms)
    for (const id of this.working) this.particles.emitWork(id, dt)
    this.particles.update(dt)
    this.floaters = this.floaters.filter((f) => now - f.born < 1800)
    this.bubbles = this.bubbles.filter((b) => now - b.born < 6500)
  }

  playerPose(): Pose {
    if (this.player.moving) return "walk"
    if (this.posted) {
      const spot = workTile(this.posted)
      if (spot?.pose === "sit") return "sit"
      return this.playerProgress !== null ? "work" : "stand"
    }
    return "stand"
  }

  /** Coordenadas de pantalla (CSS) de un punto del mundo. */
  toScreen(x: number, y: number, z: number, scale: number) {
    const w = worldPt(x, y, z)
    return { x: w.x * scale + this.cam.x, y: w.y * scale + this.cam.y }
  }

  toTile(sx: number, sy: number, scale: number) {
    const wx = (sx - this.cam.x) / scale - ORIGIN.x
    const wy = (sy - this.cam.y) / scale - ORIGIN.y
    const tx = (wx / HALF_W + wy / HALF_H) / 2
    const ty = (wy / HALF_H - wx / HALF_W) / 2
    return { x: tx, y: ty }
  }

  tap(sx: number, sy: number, scale: number) {
    const r = this.rat
    if (r) {
      const s = this.toScreen(r.x + 0.5, r.y + 0.5, 4, scale)
      if (Math.hypot(s.x - sx, s.y - sy) < 34) {
        this.rat = null
        this.cb.onRatTap?.()
        return
      }
    }
    for (const c of this.crew) {
      const at = this.crewPos(c)
      if (!at) continue
      const s = this.toScreen(at.x + 0.5, at.y + 0.5, c.spec.dog ? 12 : 22, scale)
      if (Math.abs(s.x - sx) < 9 * scale && Math.abs(s.y - sy) < 20 * scale) {
        this.cb.onCrewTap?.(c.name, c.zoneId)
        return
      }
    }
    const t = this.toTile(sx, sy, scale)
    const tx = Math.floor(t.x)
    const ty = Math.floor(t.y)
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return
    const zone = zoneAt(tx, ty)
    if (!zone) return
    this.selected = zone.id
    this.cb.onSelect?.(zone.id)
    if ((this.levels[zone.id] ?? 0) <= 0) return
    const level = this.levels[zone.id] ?? 0
    const onFurni = visibleFurni(zone, level).some((f) => f.kind !== "rug" && f.kind !== "greenfloor" && tx >= zone.x + f.x && tx < zone.x + f.x + (f.w ?? 1) && ty >= zone.y + f.y && ty < zone.y + f.y + (f.d ?? 1))
    const spot = workTile(zone.id)!
    if (onFurni || (tx === spot.x && ty === spot.y)) this.goWork(zone.id)
    else this.walkTo(tx, ty)
  }

  render(ctx: CanvasRenderingContext2D, cssW: number, cssH: number, dpr: number, now: number) {
    this.viewW = cssW
    this.viewH = cssH
    // en horizontal manda la altura: si no, el móvil tumbado se ve demasiado cerca
    const short = Math.min(cssW, cssH * 1.2)
    const base = snapK(Math.max(2, Math.round((short < 520 ? 1.4 : 2) * dpr)))
    if (!this.cam.k) this.cam.k = base
    const dt = this.lastRender ? Math.min(0.1, (now - this.lastRender) / 1000) : 0
    this.lastRender = now
    if (this.cam.auto) {
      const want = this.autoK(cssW, dpr, base, cssH)
      const diff = want - this.cam.k
      if (diff !== 0) {
        const next = Math.abs(diff) < 0.04 || this.reducedMotion ? want : this.cam.k + diff * Math.min(1, dt * 3.2)
        const before = this.cam.k / dpr
        const after = next / dpr
        const anchor = this.cam.follow ? this.toScreen(this.player.x + 0.5, this.player.y + 0.5, 20, before) : { x: cssW / 2, y: this.midY(cssH) }
        this.cam.x = anchor.x - ((anchor.x - this.cam.x) / before) * after
        this.cam.y = anchor.y - ((anchor.y - this.cam.y) / before) * after
        this.cam.k = next
      }
    }
    const k = this.cam.k
    const scale = k / dpr
    // cámara
    if (this.cam.follow) {
      const target = worldPt(this.player.x + 0.5, this.player.y + 0.5, 20)
      const tx = cssW / 2 - target.x * scale
      const ty = this.midY(cssH) + 20 - target.y * scale
      this.cam.x += (tx - this.cam.x) * 0.12
      this.cam.y += (ty - this.cam.y) * 0.12
    }
    this.clampCam(cssW, cssH, scale)
    const camX = Math.round(this.cam.x * dpr) / dpr
    const camY = Math.round(this.cam.y * dpr) / dpr
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    this.lastScale = scale
    drawBackdrop(ctx, ctx.canvas.width, ctx.canvas.height, now, this.sky, 1 - this.night, this.scene)
    ctx.imageSmoothingEnabled = false
    ctx.setTransform(k, 0, 0, k, camX * dpr, camY * dpr)
    if (this.room) ctx.drawImage(this.room, 0, 0, this.room.width / RES, this.room.height / RES)
    ctx.imageSmoothingEnabled = false
    // marca de destino
    if (this.marker && now - this.marker.born < 900 && this.player.path.length) {
      const m = worldPt(this.marker.x + 0.5, this.marker.y + 0.5)
      ctx.globalAlpha = 0.6
      ctx.fillStyle = "#d9ff6b"
      ctx.fillRect(m.x - 6, m.y, 12, 1)
      ctx.fillRect(m.x - 3, m.y - 2, 6, 1)
      ctx.fillRect(m.x - 3, m.y + 2, 6, 1)
      ctx.globalAlpha = 1
    }
    type D = { depth: number; draw: () => void }
    const list: D[] = []
    const frame = Math.floor(now / 400)
    for (const zone of ZONES) {
      const level = this.levels[zone.id] ?? 0
      if (level <= 0) {
        // siluetas de lo que trae el espacio al abrirse
        for (const item of visibleFurni(zone, 1)) {
          if (item.kind === "rug" || item.kind === "greenfloor") continue
          const s = furniSprite(item.kind, item.w ?? 1, item.d ?? 1, item.tint, 0)
          const at = worldPt(zone.x + item.x, zone.y + item.y)
          const sil = silhouette(s.canvas)
          list.push({ depth: -500, draw: () => { ctx.globalAlpha = 0.9; ctx.drawImage(sil, at.x - s.ox, at.y - s.oy, s.canvas.width / RES, s.canvas.height / RES); ctx.globalAlpha = 1 } })
        }
        continue
      }
      const busy = this.working.has(zone.id)
      for (const item of visibleFurni(zone, level)) {
        const w = item.w ?? 1
        const d = item.d ?? 1
        const anim = item.kind === "dancefloor" || item.kind === "discoball" ? frame % 5 : item.kind === "shelf" ? this.goods : 0
        const gx = zone.x + item.x
        const gy = zone.y + item.y
        const flat = item.kind === "rug" || item.kind === "greenfloor" || item.kind === "dancefloor"
        const depth = flat ? -1000 + gx + gy : item.kind === "discoball" ? 1000 : gx + gy + (w - 1) + (d - 1)
        list.push({
          depth,
          draw: () => {
            const s = furniSprite(item.kind, w, d, item.tint, anim)
            const at = worldPt(gx, gy)
            const t = (now - (this.bumps.get(zone.id) ?? -1e9)) / 160
            if (!flat && t >= 0 && t < 1) {
              const k = 1 + 0.12 * Math.sin(Math.PI * t)
              ctx.save()
              ctx.translate(at.x, at.y)
              ctx.scale(2 - k, k)
              ctx.drawImage(s.canvas, -s.ox, -s.oy, s.canvas.width / RES, s.canvas.height / RES)
              ctx.restore()
            } else ctx.drawImage(s.canvas, at.x - s.ox, at.y - s.oy, s.canvas.width / RES, s.canvas.height / RES)
            furniFx(ctx, item.kind, gx, gy, w, d, now, busy)
          },
        })
      }
    }
    for (const spot of decoSpots()) {
      const item = decoItem(this.deco[spot.id])
      if (!item || (this.levels[spot.zoneId] ?? 0) <= 0) continue
      list.push({
        depth: spot.x + spot.y,
        draw: () => {
          const s = furniSprite(item.kind, 1, 1, item.tint, item.extra ?? 0)
          const at = worldPt(spot.x, spot.y)
          ctx.drawImage(s.canvas, at.x - s.ox, at.y - s.oy, s.canvas.width / RES, s.canvas.height / RES)
        },
      })
    }
    const drawAvatar = (spec: AvatarSpec, x: number, y: number, dir: Dir, pose: Pose, step: number) => {
      const blink = pose !== "walk" && (now + x * 977 + y * 613) % 4200 < 140
      const sprite = avatarSprite(spec, dir, pose, pose === "walk" ? Math.floor(step) : pose === "work" ? Math.floor(now / 260) : 0, blink)
      const at = worldPt(x + 0.5, y + 0.5)
      const lift = pose === "sit" && (!spec.dog || seatAt(x, y)) ? 7 : 0
      ctx.fillStyle = "#000"
      for (const [rx, ry, a] of [[8, 3.6, 0.1], [6.5, 2.9, 0.12], [4.8, 2.1, 0.14]] as const) {
        ctx.globalAlpha = a
        ctx.beginPath()
        ctx.ellipse(at.x, at.y + 0.5, rx, ry, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      ctx.drawImage(sprite, Math.round(at.x - FOOT_X), Math.round(at.y - FOOT_Y - lift), AVATAR_W, AVATAR_H)
    }
    for (const c of this.crew) {
      const zone = zoneById(c.zoneId)
      if (!zone) continue
      if (this.posted === c.zoneId) {
        const spot = zone.work
        if (spot.x === c.spot.x && spot.y === c.spot.y) continue
      }
      const pet = this.pets.get(c.name)
      if (pet) {
        const pose: Pose = pet.moving ? "walk" : pet.home_ ? c.spot.pose : "sit"
        const px_ = pet.x
        const py_ = pet.y
        list.push({ depth: px_ + py_ + 0.5, draw: () => drawAvatar(c.spec, px_, py_, pet.dir, pose, pet.step) })
        continue
      }
      const x = zone.x + c.spot.x
      const y = zone.y + c.spot.y
      const pose: Pose = c.spot.pose === "work" ? (c.progress !== null ? "work" : "stand") : c.spot.pose
      list.push({ depth: x + y + 0.5, draw: () => drawAvatar(c.spec, x, y, c.spot.dir, pose, 0) })
    }
    if (this.playerSpec) {
      const p = this.player
      const spec = this.playerSpec
      list.push({ depth: p.x + p.y + 0.55, draw: () => drawAvatar(spec, p.x, p.y, p.dir, this.playerPose(), p.step) })
    }
    const r = this.rat
    if (r) {
      list.push({
        depth: r.x + r.y + 0.6,
        draw: () => {
          const s = ratSprite(Math.floor(r.step), r.dir === "sw" || r.dir === "nw")
          const at = worldPt(r.x + 0.5, r.y + 0.5)
          ctx.drawImage(s, Math.round(at.x - 9), Math.round(at.y - 9), 18, 10)
        },
      })
    }
    for (const w of this.walkers) {
      list.push({
        depth: w.x + w.y + 0.5,
        draw: () => {
          drawAvatar(w.spec, w.x, w.y, w.dir, w.moving ? "walk" : "stand", w.step)
          if (w.carry) {
            const at = worldPt(w.x + 0.5, w.y + 0.5)
            ctx.fillStyle = "#c8955a"
            ctx.fillRect(Math.round(at.x - 5), Math.round(at.y - 26), 10, 7)
            ctx.fillStyle = "#a87842"
            ctx.fillRect(Math.round(at.x - 5), Math.round(at.y - 21), 10, 2)
            ctx.fillStyle = "#e9d2a8"
            ctx.fillRect(Math.round(at.x - 1), Math.round(at.y - 26), 2, 7)
          }
        },
      })
    }
    for (const p of this.parcels) {
      const t = Math.min(1, (now - p.born) / p.ms)
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
      const x = p.fx + (p.tx - p.fx) * e
      const y = p.fy + (p.ty - p.fy) * e
      list.push({
        depth: 2000,
        draw: () => {
          const at = worldPt(x + 0.5, y + 0.5, 24 + Math.sin(t * Math.PI) * 26)
          ctx.globalAlpha = 0.25
          ctx.fillStyle = "#000"
          const g = worldPt(x + 0.5, y + 0.5)
          ctx.fillRect(Math.round(g.x - 3), Math.round(g.y - 1), 6, 2)
          ctx.globalAlpha = 1
          ctx.fillStyle = p.color
          ctx.fillRect(Math.round(at.x - 3), Math.round(at.y - 3), 6, 5)
          ctx.fillStyle = "#ffffff55"
          ctx.fillRect(Math.round(at.x - 3), Math.round(at.y - 3), 6, 1)
        },
      })
    }
    list.sort((a, b) => a.depth - b.depth)
    for (const item of list) item.draw()
    // noche: la nave se oscurece y las luces cuentan más
    if (this.night > 0) {
      ctx.save()
      ctx.globalCompositeOperation = "multiply"
      ctx.globalAlpha = 0.55 * this.night
      ctx.fillStyle = "#3d4a86"
      ctx.fillRect(-WORLD_W, -WORLD_H, WORLD_W * 3, WORLD_H * 3)
      ctx.restore()
    }
    drawLights(ctx, this.levels, this.working, now, this.night)
    // dentro de una sala, las vecinas se velan para que no compitan
    const inside = !this.traveling() && this.currentZone && scale > 1.05 ? zoneById(this.currentZone) : null
    this.veil += ((inside ? 1 : 0) - this.veil) * Math.min(1, dt * 4)
    if (inside) this.veilZone = inside.id
    const vz = this.veilZone ? zoneById(this.veilZone) : null
    if (vz && this.veil > 0.02) {
      const H = 110
      const pts = [worldPt(vz.x, vz.y, H), worldPt(vz.x + vz.w, vz.y, H), worldPt(vz.x + vz.w, vz.y, 0), worldPt(vz.x + vz.w, vz.y + vz.d, 0), worldPt(vz.x, vz.y + vz.d, 0), worldPt(vz.x, vz.y + vz.d, H)]
      ctx.save()
      ctx.beginPath()
      ctx.rect(-WORLD_W, -WORLD_H, WORLD_W * 3, WORLD_H * 3)
      ctx.moveTo(pts[0]!.x, pts[0]!.y)
      for (const q of pts.slice(1)) ctx.lineTo(q.x, q.y)
      ctx.closePath()
      ctx.globalAlpha = 0.45 * this.veil
      ctx.fillStyle = "#0b0812"
      ctx.fill("evenodd")
      ctx.restore()
    }
    ctx.imageSmoothingEnabled = false
    this.particles.draw(ctx)

    // capa de interfaz en píxeles de pantalla
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.imageSmoothingEnabled = true
    vignette(ctx, cssW, cssH)
    // etiquetas y bocadillos solo en la franja libre entre el objetivo y la hoja de abajo
    ctx.save()
    const clipTop = Math.max(0, Math.min(this.topSafe, cssH * 0.4) - 4)
    ctx.beginPath()
    ctx.rect(0, clipTop, cssW, cssH - clipTop)
    for (const r of this.covers) ctx.rect(r.x, r.y, r.w, r.h)
    ctx.clip("evenodd")
    this.drawOverlay(ctx, scale, now)
    ctx.restore()
  }

  private clampCam(cssW: number, cssH: number, scale: number) {
    const w = WORLD_W * scale
    const h = WORLD_H * scale
    const minX = Math.min(0, cssW - w) - cssW * 0.25
    const maxX = Math.max(0, cssW - w) + cssW * 0.25
    const minY = Math.min(0, cssH - h) - cssH * 0.2
    const maxY = Math.max(0, cssH - h) + cssH * 0.2
    this.cam.x = Math.max(minX, Math.min(maxX, this.cam.x))
    this.cam.y = Math.max(minY, Math.min(maxY, this.cam.y))
  }

  private drawOverlay(ctx: CanvasRenderingContext2D, scale: number, now: number) {
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.lineJoin = "round"
    const overview = scale <= 1.05
    // vista general: estado de cada puesto
    if (overview) {
      for (const zone of ZONES) {
        if ((this.levels[zone.id] ?? 0) <= 0) continue
        const icon = this.smashed.includes(zone.id) ? "⚠" : this.canUpgrade.has(zone.id) ? "⬆" : null
        if (!icon) continue
        const c = this.toScreen(zone.x + zone.w / 2, zone.y + zone.d / 2, 40, scale)
        const bg = icon === "⚠" ? "#e94f4f" : icon === "⬆" ? "#d9ff6b" : "#6ad7ff"
        ctx.fillStyle = "#101011"
        ctx.beginPath()
        ctx.arc(c.x, c.y, 11, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = bg
        ctx.beginPath()
        ctx.arc(c.x, c.y, 9, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = "#101011"
        ctx.font = "900 11px system-ui, sans-serif"
        ctx.fillText(icon, c.x, c.y + 0.5)
      }
    }
    // etiquetas de los espacios cerrados y del seleccionado
    for (const zone of ZONES) {
      const level = this.levels[zone.id] ?? 0
      const c = this.toScreen(zone.x + zone.w / 2, zone.y + zone.d / 2, 0, scale)
      if (level <= 0) {
        if (this.door?.zoneId === zone.id) {
          // si la etiqueta cae bajo un panel, mejor no pintarla a medias
          if (this.covers.some((r) => c.x > r.x - 60 && c.x < r.x + r.w + 60 && c.y + 24 > r.y && c.y - 16 < r.y + r.h)) continue
          pill(ctx, c.x, c.y - 8, zone.name.toUpperCase(), "#1b1b1f", "#f2c230", 11, true)
          pill(ctx, c.x, c.y + 14, `con ${this.door.text}`, "#101011e6", "#e9e4d8", 10)
        } else {
          ctx.globalAlpha = 0.55
          ctx.font = "900 10px system-ui, sans-serif"
          ctx.fillStyle = "#bdb7c6"
          const label = zone.name.toUpperCase()
          const lw = ctx.measureText(label).width
          lockIcon(ctx, c.x - lw / 2 - 6, c.y, "#bdb7c6")
          ctx.fillStyle = "#bdb7c6"
          ctx.fillText(label, c.x + 4, c.y)
          ctx.globalAlpha = 1
        }
      } else if (overview || (zone.id === this.selected && zone.id !== this.currentZone)) {
        const n = this.toScreen(zone.x + zone.w / 2, zone.y + zone.d - 0.35, 0, scale)
        ctx.globalAlpha = zone.id === this.currentZone ? 0.8 : 0.45
        ctx.font = "800 9px system-ui, sans-serif"
        ctx.lineWidth = 3
        ctx.strokeStyle = "#101011"
        ctx.strokeText(zone.name.toUpperCase(), n.x, n.y)
        ctx.fillStyle = "#f3f0e8"
        ctx.fillText(zone.name.toUpperCase(), n.x, n.y)
        ctx.globalAlpha = 1
      }
      if (level <= 0) continue
      if (this.smashed.includes(zone.id)) {
        const s = workTile(zone.id)!
        const p = this.toScreen(s.x + 0.5, s.y + 0.5, 60, scale)
        pill(ctx, p.x, p.y, "ROTO · ARREGLAR", "#e94f4f", "#fff", 10)
      } else if (zone.id === this.selected && zone.id !== this.posted) {
        const s = workTile(zone.id)!
        const p = this.toScreen(s.x + 0.5, s.y + 0.5, 0, scale)
        ctx.globalAlpha = 0.5 + Math.sin(now / 200) * 0.3
        ctx.strokeStyle = "#d9ff6b"
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.ellipse(p.x, p.y, 12 * scale, 6 * scale, 0, 0, Math.PI * 2)
        ctx.stroke()
        ctx.globalAlpha = 1
      }
    }
    // flecha del objetivo
    if (this.goalZone && this.goalZone !== this.posted && !this.rat) {
      const s = workTile(this.goalZone)
      if (s && (this.levels[this.goalZone] ?? 0) > 0) {
        const bob = Math.sin(now / 220) * 4
        const p = this.toScreen(s.x + 0.5, s.y + 0.5, 46, scale)
        const y = p.y + bob
        ctx.fillStyle = "#101011"
        ctx.beginPath()
        ctx.moveTo(p.x - 11, y - 12); ctx.lineTo(p.x + 11, y - 12); ctx.lineTo(p.x, y + 3); ctx.closePath()
        ctx.fill()
        ctx.fillStyle = "#d9ff6b"
        ctx.beginPath()
        ctx.moveTo(p.x - 8, y - 10); ctx.lineTo(p.x + 8, y - 10); ctx.lineTo(p.x, y); ctx.closePath()
        ctx.fill()
        const f = this.toScreen(s.x + 0.5, s.y + 0.5, 0, scale)
        ctx.globalAlpha = 0.35 + Math.sin(now / 220) * 0.2
        ctx.strokeStyle = "#d9ff6b"
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.ellipse(f.x, f.y, 13 * scale, 6.5 * scale, 0, 0, Math.PI * 2)
        ctx.stroke()
        ctx.globalAlpha = 1
      }
    }
    // barras de progreso
    const bar = (x: number, y: number, value: number, color: string) => {
      const w = 34
      ctx.fillStyle = "#101011"
      roundRect(ctx, x - w / 2 - 2, y - 4, w + 4, 8, 4)
      ctx.fill()
      ctx.fillStyle = color
      roundRect(ctx, x - w / 2, y - 2, Math.max(3, w * value), 4, 2)
      ctx.fill()
    }
    for (const c of this.crew) {
      const zone = zoneById(c.zoneId)
      if (!zone) continue
      const at = this.crewPos(c)!
      const s = this.toScreen(at.x + 0.5, at.y + 0.5, c.spec.dog ? 30 : 48, scale)
      if (this.posted === c.zoneId && zone.work.x === c.spot.x && zone.work.y === c.spot.y) continue
      if (c.progress !== null) bar(s.x, s.y - 6, c.progress, "#6ad7ff")
      if (c.tag && !overview && (c.zoneId === this.currentZone || c.zoneId === this.selected)) {
        ctx.font = "700 10px system-ui, sans-serif"
        ctx.fillStyle = "#f3f0e8"
        ctx.strokeStyle = "#101011"
        ctx.lineWidth = 3
        ctx.strokeText(c.tag, s.x, s.y + 6)
        ctx.fillText(c.tag, s.x, s.y + 6)
      }
    }
    if (this.playerProgress !== null && this.posted) {
      const p = this.toScreen(this.player.x + 0.5, this.player.y + 0.5, 50, scale)
      bar(p.x, p.y - 6, this.playerProgress, "#d9ff6b")
    }
    // textos que suben
    for (const f of this.floaters) {
      const t = (now - f.born) / 1800
      const p = this.toScreen(f.x + 0.5, f.y + 0.5, 44 + t * 22, scale)
      p.y -= f.lift ?? 0
      if (p.y < this.topSafe + 14) continue
      ctx.globalAlpha = 1 - t * t
      ctx.font = overview ? "900 10px system-ui, sans-serif" : "900 12px system-ui, sans-serif"
      ctx.lineWidth = 4
      ctx.strokeStyle = "#101011"
      ctx.strokeText(f.text, p.x, p.y)
      ctx.fillStyle = f.color
      ctx.fillText(f.text, p.x, p.y)
      ctx.globalAlpha = 1
    }
    // bocadillos
    // un solo bocadillo a la vez: el más reciente
    for (const b of this.bubbles.slice(-1)) {
      const pos = this.whoPos(b.who)
      if (!pos) continue
      const s = this.toScreen(pos.x + 0.5, pos.y + 0.5, DOG_NAMES[b.name] ? 38 : 56, scale)
      if (s.x < 0 || s.x > this.viewW || s.y < this.topSafe + 20 || s.y > this.viewH) continue
      const age = now - b.born
      ctx.globalAlpha = age > 5800 ? Math.max(0, 1 - (age - 5800) / 700) : 1
      bubble(ctx, s.x, s.y - 12, b.name, b.text, this.viewW, this.topSafe + 6)
      ctx.globalAlpha = 1
    }
    if (this.rat) {
      const s = this.toScreen(this.rat.x + 0.5, this.rat.y + 0.5, 20, scale)
      ctx.strokeStyle = "#e94f4f"
      ctx.lineWidth = 2
      ctx.globalAlpha = 0.6 + Math.sin(now / 90) * 0.4
      ctx.beginPath()
      ctx.arc(s.x, s.y + 6, 20, 0, Math.PI * 2)
      ctx.stroke()
      ctx.globalAlpha = 1
      pill(ctx, s.x, s.y - 18, "¡TÓCALA!", "#e94f4f", "#fff", 10)
    }
  }

  private whoPos(who: string) {
    if (who === "you") return { x: this.player.x, y: this.player.y }
    const c = this.crew.find((m) => m.name === who)
    return c ? this.crewPos(c) : null
  }
}

/**
 * Zoom con píxeles enteros: los sprites están a ×2 (RES), así que con un zoom par
 * cada píxel del dibujo ocupa los mismos píxeles de pantalla y no «tiembla».
 * Solo se ajusta si el cambio es pequeño (≤25 %).
 */
export function snapK(k: number): number {
  const even = Math.max(RES, Math.round(k / RES) * RES)
  return Math.abs(even - k) / k <= 0.25 ? even : Math.round(k)
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Candado pixel de 7×8, centrado en (x, y). */
function lockIcon(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  const l = Math.round(x - 3.5)
  const t = Math.round(y - 4)
  ctx.fillStyle = color
  ctx.fillRect(l + 1, t, 5, 1)
  ctx.fillRect(l + 1, t, 1, 4)
  ctx.fillRect(l + 5, t, 1, 4)
  ctx.fillRect(l, t + 3, 7, 5)
  ctx.fillStyle = "#101011"
  ctx.fillRect(l + 3, t + 5, 1, 2)
}

/** Píldora de texto; no se sale de la pantalla aunque el espacio quede en el borde. */
function pill(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, bg: string, fg: string, size: number, lock = false) {
  ctx.font = `900 ${size}px system-ui, sans-serif`
  const extra = lock ? 12 : 0
  const w = ctx.measureText(text).width + 14 + extra
  const vw = ctx.canvas.clientWidth || Infinity
  x = Math.max(w / 2 + 6, Math.min(vw - w / 2 - 6, x))
  ctx.fillStyle = bg
  roundRect(ctx, x - w / 2, y - size * 0.9, w, size * 1.8, size * 0.9)
  ctx.fill()
  ctx.strokeStyle = fg
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.fillStyle = fg
  if (lock) lockIcon(ctx, x - w / 2 + 12, y, fg)
  ctx.fillStyle = fg
  ctx.fillText(text, x + extra / 2, y + 0.5)
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const words = text.split(" ")
  const lines: string[] = []
  let cur = ""
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word
    if (ctx.measureText(next).width > max && cur) {
      lines.push(cur)
      cur = word
    } else cur = next
  }
  if (cur) lines.push(cur)
  return lines.slice(0, 3)
}

/** Bocadillo blanco con nombre en negrita, como en un chat de hotel. */
function bubble(ctx: CanvasRenderingContext2D, x: number, y: number, name: string, text: string, viewW = Infinity, minY = 0) {
  ctx.font = "600 12px system-ui, sans-serif"
  const lines = wrap(ctx, `${name}: ${text}`, 170)
  const w = Math.min(190, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 18)
  const h = lines.length * 15 + 10
  const bx = Math.round(Math.max(8, Math.min(viewW - w - 8, x - w / 2)))
  const by = Math.round(Math.max(minY, y - h))
  ctx.fillStyle = "#101011"
  roundRect(ctx, bx - 2, by - 2, w + 4, h + 4, 9)
  ctx.fill()
  ctx.fillStyle = "#fffdf5"
  roundRect(ctx, bx, by, w, h, 8)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(x - 5, by + h)
  ctx.lineTo(x, by + h + 7)
  ctx.lineTo(x + 5, by + h)
  ctx.fill()
  ctx.textAlign = "left"
  lines.forEach((line, i) => {
    const ly = by + 12 + i * 15
    if (i === 0 && line.startsWith(`${name}:`)) {
      ctx.font = "800 12px system-ui, sans-serif"
      ctx.fillStyle = "#101011"
      ctx.fillText(`${name}:`, bx + 9, ly)
      const nw = ctx.measureText(`${name}: `).width
      ctx.font = "500 12px system-ui, sans-serif"
      ctx.fillStyle = "#2a2630"
      ctx.fillText(line.slice(name.length + 2), bx + 9 + nw, ly)
    } else {
      ctx.font = "500 12px system-ui, sans-serif"
      ctx.fillStyle = "#2a2630"
      ctx.fillText(line, bx + 9, ly)
    }
  })
  ctx.textAlign = "center"
}
