/**
 * Estado vivo de la nave: personaje, equipo, rata, cámara y efectos.
 * La economía la lleva idle-engine; aquí solo se mueve y se pinta.
 */
import { AVATAR_W, AVATAR_H, avatarSprite, FOOT_X, FOOT_Y, ratSprite, type AvatarSpec, type Dir, type Pose } from "./avatar.ts"
import { furniSprite } from "./furni.ts"
import { RES } from "./pixel.ts"
import { buildGrid, COLS, DOOR_TILE, dirFromDelta, findPath, isWalk, ROWS, SPAWN_TILE, visibleFurni, workTile, zoneAt, zoneById, ZONES, type Spot } from "./layout.ts"
import { HALF_H, HALF_W } from "./pixel.ts"
import { drawBackdrop, drawLights, furniFx, Particles, vignette } from "./fx.ts"
import { ORIGIN, paintRoom, worldPt, WORLD_H, WORLD_W } from "./room.ts"

export type CrewDraw = { name: string; zoneId: string; spot: Spot; spec: AvatarSpec; progress: number | null; tag?: string }
export type Floater = { text: string; x: number; y: number; born: number; color: string }
export type Bubble = { name: string; text: string; born: number; who: string }

type Mover = { x: number; y: number; path: Array<{ x: number; y: number }>; dir: Dir; moving: boolean; step: number }

export type Callbacks = {
  onSelect?: (zoneId: string) => void
  onZoneChange?: (from: string | null, to: string | null) => void
  onRatTap?: () => void
  onRatArrive?: (zoneId: string) => void
}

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
  cam = { x: 0, y: 0, k: 0, follow: true }
  selected: string | null = null
  /** Espacio del objetivo actual: ahí se dibuja la flecha. */
  goalZone: string | null = null
  /** El siguiente espacio que se abre y con qué. */
  door: { zoneId: string; text: string } | null = null
  marker: { x: number; y: number; born: number } | null = null
  cb: Callbacks = {}
  /** Lo pone StudioView: acerca (+1) o aleja (-1). */
  zoomBy: (delta: number) => void = () => undefined

  setLevels(levels: Record<string, number>, goods: number) {
    const same = ZONES.every((z) => (this.levels[z.id] ?? 0) === (levels[z.id] ?? 0))
    const goodsBucket = Math.min(30, goods)
    if (same && this.room && goodsBucket === this.goods) return
    this.goods = goodsBucket
    if (!same || !this.room) {
      this.levels = { ...levels }
      this.grid = buildGrid(this.levels)
      this.room = typeof document === "undefined" ? null : paintRoom(this.levels)
      const p = this.player
      if (!isWalk(this.grid, Math.round(p.x), Math.round(p.y))) {
        p.x = SPAWN_TILE.x
        p.y = SPAWN_TILE.y
        p.path = []
      }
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

  float(text: string, zoneId: string | null, color = "#d9ff6b") {
    const spot = zoneId ? workTile(zoneId) : null
    const x = spot ? spot.x : this.player.x
    const y = spot ? spot.y : this.player.y
    this.floaters.push({ text, x, y, born: performance.now(), color })
    if (this.floaters.length > 6) this.floaters.shift()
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

  /** Vuelve a centrar en el personaje. */
  recenter() {
    this.cam.follow = true
  }

  /** Mira un espacio sin mover al personaje. */
  lookAt(zoneId: string, cssW: number, cssH: number) {
    const zone = zoneById(zoneId)
    if (!zone) return
    const scale = this.cam.k / (typeof window === "undefined" ? 1 : Math.min(3, window.devicePixelRatio || 1))
    const c = worldPt(zone.x + zone.w / 2, zone.y + zone.d / 2, 10)
    this.cam.follow = false
    this.cam.x = cssW / 2 - c.x * scale
    this.cam.y = cssH / 2 - c.y * scale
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
    const k = this.cam.k || Math.max(2, Math.round(1.4 * dpr))
    this.cam.k = k
    const scale = k / dpr
    // cámara
    if (this.cam.follow) {
      const target = worldPt(this.player.x + 0.5, this.player.y + 0.5, 20)
      const tx = cssW / 2 - target.x * scale
      const ty = cssH * 0.4 - target.y * scale
      this.cam.x += (tx - this.cam.x) * 0.12
      this.cam.y += (ty - this.cam.y) * 0.12
    }
    this.clampCam(cssW, cssH, scale)
    const camX = Math.round(this.cam.x * dpr) / dpr
    const camY = Math.round(this.cam.y * dpr) / dpr
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    drawBackdrop(ctx, ctx.canvas.width, ctx.canvas.height, now)
    ctx.imageSmoothingEnabled = false
    ctx.setTransform(k, 0, 0, k, camX * dpr, camY * dpr)
    if (this.room) ctx.drawImage(this.room, 0, 0, this.room.width / RES, this.room.height / RES)
    drawLights(ctx, this.levels, this.working, now)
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
          list.push({ depth: -500, draw: () => { ctx.globalAlpha = 0.16; ctx.drawImage(s.canvas, at.x - s.ox, at.y - s.oy, s.canvas.width / RES, s.canvas.height / RES); ctx.globalAlpha = 1 } })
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
            ctx.drawImage(s.canvas, at.x - s.ox, at.y - s.oy, s.canvas.width / RES, s.canvas.height / RES)
            furniFx(ctx, item.kind, gx, gy, w, d, now, busy)
          },
        })
      }
    }
    const drawAvatar = (spec: AvatarSpec, x: number, y: number, dir: Dir, pose: Pose, step: number) => {
      const blink = pose !== "walk" && (now + x * 977 + y * 613) % 4200 < 140
      const sprite = avatarSprite(spec, dir, pose, pose === "walk" ? Math.floor(step) : pose === "work" ? Math.floor(now / 260) : 0, blink)
      const at = worldPt(x + 0.5, y + 0.5)
      const lift = pose === "sit" ? 7 : 0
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
    list.sort((a, b) => a.depth - b.depth)
    for (const item of list) item.draw()
    this.particles.draw(ctx)

    // capa de interfaz en píxeles de pantalla
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.imageSmoothingEnabled = true
    vignette(ctx, cssW, cssH)
    this.drawOverlay(ctx, scale, now)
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
    // etiquetas de los espacios cerrados y del seleccionado
    for (const zone of ZONES) {
      const level = this.levels[zone.id] ?? 0
      const c = this.toScreen(zone.x + zone.w / 2, zone.y + zone.d / 2, 0, scale)
      if (level <= 0) {
        if (this.door?.zoneId === zone.id) {
          pill(ctx, c.x, c.y - 8, `🔒 ${zone.name.toUpperCase()}`, "#1b1b1f", "#f2c230", 11)
          ctx.font = "700 10px system-ui, sans-serif"
          ctx.lineWidth = 3
          ctx.strokeStyle = "#101011"
          ctx.strokeText(`se abre con ${this.door.text}`, c.x, c.y + 12)
          ctx.fillStyle = "#e9e4d8"
          ctx.fillText(`se abre con ${this.door.text}`, c.x, c.y + 12)
        } else {
          ctx.globalAlpha = 0.55
          ctx.font = "900 10px system-ui, sans-serif"
          ctx.fillStyle = "#bdb7c6"
          ctx.fillText(`🔒 ${zone.name.toUpperCase()}`, c.x, c.y)
          ctx.globalAlpha = 1
        }
      } else {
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
      const s = this.toScreen(zone.x + c.spot.x + 0.5, zone.y + c.spot.y + 0.5, 48, scale)
      if (this.posted === c.zoneId && zone.work.x === c.spot.x && zone.work.y === c.spot.y) continue
      if (c.progress !== null) bar(s.x, s.y - 6, c.progress, "#6ad7ff")
      if (c.tag && (c.zoneId === this.currentZone || c.zoneId === this.selected)) {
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
      ctx.globalAlpha = 1 - t * t
      ctx.font = "900 12px system-ui, sans-serif"
      ctx.lineWidth = 4
      ctx.strokeStyle = "#101011"
      ctx.strokeText(f.text, p.x, p.y)
      ctx.fillStyle = f.color
      ctx.fillText(f.text, p.x, p.y)
      ctx.globalAlpha = 1
    }
    // bocadillos
    for (const b of this.bubbles) {
      const pos = this.whoPos(b.who)
      if (!pos) continue
      const s = this.toScreen(pos.x + 0.5, pos.y + 0.5, 56, scale)
      const age = now - b.born
      ctx.globalAlpha = age > 5800 ? Math.max(0, 1 - (age - 5800) / 700) : 1
      bubble(ctx, s.x, s.y - 12, b.name, b.text)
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
    const zone = c ? zoneById(c.zoneId) : null
    if (c && zone) return { x: zone.x + c.spot.x, y: zone.y + c.spot.y }
    return null
  }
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

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, bg: string, fg: string, size: number) {
  ctx.font = `900 ${size}px system-ui, sans-serif`
  const w = ctx.measureText(text).width + 14
  ctx.fillStyle = bg
  roundRect(ctx, x - w / 2, y - size * 0.9, w, size * 1.8, size * 0.9)
  ctx.fill()
  ctx.strokeStyle = fg
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.fillStyle = fg
  ctx.fillText(text, x, y + 0.5)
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
function bubble(ctx: CanvasRenderingContext2D, x: number, y: number, name: string, text: string) {
  ctx.font = "600 12px system-ui, sans-serif"
  const lines = wrap(ctx, `${name}: ${text}`, 170)
  const w = Math.min(190, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 18)
  const h = lines.length * 15 + 10
  const bx = Math.round(x - w / 2)
  const by = Math.round(y - h)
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
