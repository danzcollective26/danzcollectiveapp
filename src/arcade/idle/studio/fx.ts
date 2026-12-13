/** Luces, fondo, partículas y detalles animados de la nave. */
import { visibleFurni, workTile, ZONES, type FurniKind } from "./layout.ts"
import { worldPt, WORLD_H, WORLD_W } from "./room.ts"

/** Color de la luz ambiente de cada espacio. */
const ZONE_LIGHT: Record<string, string> = {
  music: "#8b5cf6",
  envios: "#f2c230",
  fashion: "#ffb36b",
  video: "#6ad7ff",
  print: "#d9ff6b",
  sello: "#ff5577",
  seguridad: "#36e07a",
  cocina: "#fff2c2",
  sala: "#ff7ab8",
}

/** Muebles que dan luz: color, radio en píxeles nativos y altura. */
const LAMPS: Partial<Record<FurniKind, { color: string; r: number; z: number; flicker?: boolean; party?: boolean }>> = {
  lamp: { color: "#ffd27a", r: 42, z: 30 },
  softbox: { color: "#fff6d8", r: 54, z: 34 },
  onair: { color: "#ff3b3b", r: 30, z: 26, flicker: true },
  discoball: { color: "#ffffff", r: 70, z: 0, party: true },
  dancefloor: { color: "#e94f9b", r: 46, z: 0, party: true },
  monitors: { color: "#6ad7ff", r: 30, z: 20 },
  editdesk: { color: "#6ad7ff", r: 26, z: 18 },
  secdesk: { color: "#36e07a", r: 24, z: 18 },
  console: { color: "#b18cff", r: 24, z: 16 },
  djbooth: { color: "#d9ff6b", r: 30, z: 14 },
  fridge: { color: "#e8f4ff", r: 20, z: 10 },
  printer: { color: "#d9ff6b", r: 22, z: 18 },
}

const PARTY = ["#e94f9b", "#6ad7ff", "#d9ff6b", "#f2b533", "#7b4bc4"]

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, hexA(color, alpha))
  g.addColorStop(1, hexA(color, 0))
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}

function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const ch = (shift: number) => Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t)
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`
}

/** 0 de día, 1 de noche cerrada, según la hora local. */
export function nightAmount(date: Date): number {
  const h = date.getHours() + date.getMinutes() / 60
  if (h >= 21 || h < 6) return 1
  if (h >= 19) return (h - 19) / 2
  if (h < 8) return 1 - (h - 6) / 2
  return 0
}

function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a.toFixed(3)})`
}

/** Fondo de la pantalla: degradado nocturno con luces de ciudad desenfocadas. */
export function drawBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, now: number, sky: readonly [string, string] = ["#191325", "#0d0b12"], day = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, day > 0 ? mix(sky[0], "#3a4a78", day * 0.6) : sky[0])
  g.addColorStop(0.55, mix(sky[0], sky[1], 0.6))
  g.addColorStop(1, sky[1])
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  // bokeh lento
  for (let i = 0; i < 26; i++) {
    const seed = i * 97.13
    const x = ((Math.sin(seed) * 0.5 + 0.5) * w + now * 0.004 * ((i % 3) + 1)) % (w + 80) - 40
    const y = (Math.cos(seed * 1.7) * 0.5 + 0.5) * h
    const r = (6 + (i % 5) * 5) * (w / 400)
    glow(ctx, x, y, r, PARTY[i % PARTY.length]!, 0.06 + (i % 4) * 0.015)
  }
}

/** Charco de luz de cada espacio y de sus lámparas. Se pinta sobre el suelo. */
export function drawLights(ctx: CanvasRenderingContext2D, levels: Record<string, number>, working: Set<string>, now: number, night = 0) {
  ctx.save()
  const boost = 0.75 + night * 0.6
  ctx.globalCompositeOperation = "lighter"
  for (const zone of ZONES) {
    const level = levels[zone.id] ?? 0
    if (level <= 0) continue
    const c = worldPt(zone.x + zone.w / 2, zone.y + zone.d / 2)
    const busy = working.has(zone.id)
    const pulse = busy ? 0.04 * Math.sin(now / 300) : 0
    glow(ctx, c.x, c.y, 78, ZONE_LIGHT[zone.id] ?? "#ffffff", (0.1 + pulse + (busy ? 0.05 : 0)) * boost)
    for (const item of visibleFurni(zone, level)) {
      const lamp = LAMPS[item.kind]
      if (!lamp) continue
      const w = item.w ?? 1
      const d = item.d ?? 1
      const p = worldPt(zone.x + item.x + w / 2, zone.y + item.y + d / 2)
      let alpha = 0.22
      let color = lamp.color
      if (lamp.flicker) alpha = Math.sin(now / 90) > -0.85 ? 0.26 : 0.06
      if (lamp.party) {
        color = PARTY[Math.floor(now / 500 + item.x) % PARTY.length]!
        alpha = 0.2 + 0.08 * Math.sin(now / 160)
      }
      glow(ctx, p.x, p.y, lamp.r, color, alpha * boost)
      // focos de la bola: puntos de color que giran por la sala
      if (item.kind === "discoball") {
        for (let i = 0; i < 9; i++) {
          const a = now / 1400 + (i / 9) * Math.PI * 2
          const q = worldPt(zone.x + item.x + 0.5 + Math.cos(a) * 1.8, zone.y + item.y + 0.5 + Math.sin(a) * 1.6)
          glow(ctx, q.x, q.y, 6, PARTY[i % PARTY.length]!, 0.55)
        }
      }
    }
  }
  // luz de la ventana de la Sala
  if ((levels.sala ?? 0) > 0) {
    ctx.globalCompositeOperation = "lighter"
    const a = worldPt(1, 0)
    const b = worldPt(2.6, 0)
    const c2 = worldPt(3.4, 2.6)
    const d2 = worldPt(1.8, 2.6)
    const g = ctx.createLinearGradient(a.x, a.y, d2.x, d2.y)
    g.addColorStop(0, night > 0.5 ? "rgba(120,140,255,0.08)" : "rgba(255,236,190,0.22)")
    g.addColorStop(1, "rgba(160,210,255,0)")
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.lineTo(c2.x, c2.y)
    ctx.lineTo(d2.x, d2.y)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}

/** Detalles que se mueven encima de los muebles (LEDs, pantallas). */
export function furniFx(ctx: CanvasRenderingContext2D, kind: FurniKind, gx: number, gy: number, _w: number, d: number, now: number, busy: boolean) {
  const t = Math.floor(now / 220)
  const P = (x: number, y: number, z: number) => worldPt(gx + x, gy + y, z)
  const dot = (p: { x: number; y: number }, c: string, sw = 1, sh = 1) => {
    ctx.fillStyle = c
    ctx.fillRect(Math.round(p.x), Math.round(p.y), sw, sh)
  }
  switch (kind) {
    case "console":
    case "djbooth": {
      // vúmetro
      for (let i = 0; i < 5; i++) {
        const on = busy ? (t + i * 3) % 7 < 4 + (i % 3) : i === 0
        dot(P(0.32, 0.45 + i * 0.14, 16), on ? (i > 3 ? "#ff5577" : i > 2 ? "#f2b533" : "#d9ff6b") : "#2a2630")
      }
      break
    }
    case "editdesk":
    case "secdesk":
    case "monitors": {
      const cols = ["#6ad7ff", "#e94f9b", "#d9ff6b", "#f2b533"]
      dot(P(0.7, d / 2, 24), cols[t % cols.length]!, 2, 1)
      if (kind === "secdesk") dot(P(0.72, 0.6, 30), t % 4 ? "#36e07a" : "#103a20")
      break
    }
    case "printer": {
      if (busy) {
        const hx = 0.3 + ((now / 400) % 1) * 0.4
        dot(P(hx, 0.95, 31), "#ffffff", 2, 1)
        dot(P(0.5, 1.0, 13 + ((now / 300) % 6)), "#ff9a3c")
      }
      break
    }
    case "speaker": {
      if (busy && t % 2) dot(P(0.5, 0.78, 9), "#d9ff6b", 2, 1)
      break
    }
    case "kitchen": {
      dot(P(0.8, 0.5, 21), t % 6 ? "#36e07a" : "#0b3a1c", 2, 1)
      break
    }
    case "packtable":
    case "lockers":
      break
    default:
      break
  }
}

type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; kind: "note" | "spark" | "steam" | "confetti" | "thread" | "flash" | "dust" }

/** Partículas en píxeles nativos del mundo. */
export class Particles {
  list: Particle[] = []
  private acc = new Map<string, number>()

  emitWork(zoneId: string, dt: number) {
    const spot = workTile(zoneId)
    if (!spot) return
    const rate: Record<string, number> = { music: 1.6, sello: 1.2, print: 6, cocina: 2.2, fashion: 2, video: 0.8, sala: 2.4, envios: 0.6, seguridad: 0.5 }
    const per = rate[zoneId] ?? 0
    const acc = (this.acc.get(zoneId) ?? 0) + per * dt
    let n = Math.floor(acc)
    this.acc.set(zoneId, acc - n)
    const base = worldPt(spot.x + 1.2, spot.y + 0.6, 24)
    while (n-- > 0) {
      const j = () => (Math.random() - 0.5)
      if (zoneId === "music" || zoneId === "sello" || zoneId === "sala") {
        this.list.push({ x: base.x + j() * 10, y: base.y, vx: j() * 6, vy: -14 - Math.random() * 6, life: 0, max: 1.8, color: PARTY[Math.floor(Math.random() * PARTY.length)]!, kind: "note" })
      } else if (zoneId === "print") {
        this.list.push({ x: base.x, y: base.y + 2, vx: j() * 30, vy: -18 - Math.random() * 14, life: 0, max: 0.5, color: Math.random() > 0.5 ? "#ffd27a" : "#ffffff", kind: "spark" })
      } else if (zoneId === "cocina") {
        this.list.push({ x: base.x + j() * 6, y: base.y - 2, vx: j() * 3, vy: -9, life: 0, max: 1.6, color: "#f3f0e8", kind: "steam" })
      } else if (zoneId === "fashion") {
        this.list.push({ x: base.x + j() * 10, y: base.y + 4, vx: j() * 8, vy: -6, life: 0, max: 1.1, color: Math.random() > 0.5 ? "#e94f9b" : "#f3f0e8", kind: "thread" })
      } else if (zoneId === "video") {
        this.list.push({ x: base.x - 10, y: base.y - 4, vx: 0, vy: 0, life: 0, max: 0.18, color: "#ffffff", kind: "flash" })
      } else {
        this.list.push({ x: base.x + j() * 8, y: base.y + 8, vx: j() * 4, vy: -4, life: 0, max: 1, color: "#c79a5b", kind: "dust" })
      }
    }
  }

  confetti(zoneId: string) {
    const spot = workTile(zoneId)
    if (!spot) return
    const base = worldPt(spot.x + 0.5, spot.y + 0.5, 36)
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * Math.PI * 2
      const v = 20 + Math.random() * 40
      this.list.push({ x: base.x, y: base.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0, max: 1.4 + Math.random() * 0.6, color: PARTY[i % PARTY.length]!, kind: "confetti" })
    }
  }

  update(dt: number) {
    for (const p of this.list) {
      p.life += dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.kind === "confetti" || p.kind === "spark") p.vy += 60 * dt
      if (p.kind === "note") p.x += Math.sin(p.life * 6) * 0.3
    }
    this.list = this.list.filter((p) => p.life < p.max)
    if (this.list.length > 400) this.list.splice(0, this.list.length - 400)
  }

  draw(ctx: CanvasRenderingContext2D) {
    for (const p of this.list) {
      const fade = 1 - p.life / p.max
      ctx.globalAlpha = Math.max(0, Math.min(1, fade * 1.4))
      ctx.fillStyle = p.color
      const x = Math.round(p.x)
      const y = Math.round(p.y)
      if (p.kind === "note") {
        // corchea de 3×5
        ctx.fillRect(x + 2, y - 4, 1, 4)
        ctx.fillRect(x, y - 1, 3, 2)
        ctx.fillRect(x + 3, y - 4, 1, 1)
      } else if (p.kind === "steam") {
        ctx.globalAlpha *= 0.5
        const s = 2 + Math.floor(p.life * 3)
        ctx.fillRect(x - s / 2, y - s / 2, s, s)
      } else if (p.kind === "confetti") {
        ctx.fillRect(x, y, (Math.floor(p.life * 10) % 2) + 1, 2 - (Math.floor(p.life * 10) % 2))
      } else if (p.kind === "flash") {
        ctx.globalAlpha *= 0.7
        ctx.fillRect(x - 3, y - 3, 7, 7)
      } else {
        ctx.fillRect(x, y, 1, 1)
      }
    }
    ctx.globalAlpha = 1
  }
}

/** Oscurece los bordes de la pantalla para centrar la mirada. */
export function vignette(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createRadialGradient(w / 2, h * 0.42, Math.min(w, h) * 0.35, w / 2, h * 0.42, Math.max(w, h) * 0.78)
  g.addColorStop(0, "rgba(0,0,0,0)")
  g.addColorStop(1, "rgba(5,3,10,0.55)")
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

export const WORLD_SIZE = { w: WORLD_W, h: WORLD_H }
