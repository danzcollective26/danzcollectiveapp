/**
 * Capa de «meta-juego» del estudio: ganar fuera, hitos ×2, tareas del día,
 * colección, giras (prestigio) y color de pared. Se guarda aparte de la
 * partida para no tocar el formato ya probado de idle-storage.
 */
import { IDLE_CONFIG, type IdleConfig } from "../idle-config.ts"
import { jobDuration, levelCost, type IdleState } from "../idle-engine.ts"
import { PRODUCERS, productName, productTier, productValue, unlockedOperators, type Good } from "../products.ts"
import { hashString } from "./pixel.ts"

export const META_KEY = "danz-idle-meta-v1"
export const MILESTONE_LEVELS = [10, 25, 50] as const
export const TOUR_LEVEL = 60

export type TaskKind = "make" | "pack" | "rat" | "upgrade"
export type DailyTask = { id: string; kind: TaskKind; target: number; done: number; reward: number; claimed: boolean; label: string }

export type Meta = {
  v: 1
  /** Última vez que se vio el estudio (reloj del sistema, ms). */
  lastSeen: number
  /** Giras hechas: cada una multiplica lo que se cobra. */
  tours: number
  /** Piezas fabricadas alguna vez. */
  collection: string[]
  /** Color de pared elegido. */
  wall: number
  daily: { day: string; tasks: DailyTask[] }
  /** Hitos ya celebrados: id del puesto → nivel. */
  celebrated: Record<string, number>
  ratsStopped: number
  sound: boolean
  /** Ya hizo (o saltó) la primera partida guiada. */
  guided: boolean
}

export function createMeta(now: number): Meta {
  return { v: 1, lastSeen: now, tours: 0, collection: [], wall: 0, daily: { day: "", tasks: [] }, celebrated: {}, ratsStopped: 0, sound: true, guided: false }
}

type Store = Pick<Storage, "getItem" | "setItem">

const isNum = (v: unknown, max = 1e15): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max

export function parseMeta(raw: unknown, now: number): Meta {
  const base = createMeta(now)
  if (!raw || typeof raw !== "object") return base
  const r = raw as Record<string, unknown>
  const tasks = Array.isArray((r.daily as Record<string, unknown> | undefined)?.tasks)
    ? ((r.daily as { tasks: unknown[] }).tasks.filter((t) => t && typeof t === "object") as DailyTask[])
        .filter((t) => typeof t.id === "string" && isNum(t.target, 1e6) && isNum(t.done, 1e6) && isNum(t.reward, 1e9) && typeof t.label === "string")
        .slice(0, 3)
    : []
  const celebrated: Record<string, number> = {}
  if (r.celebrated && typeof r.celebrated === "object") {
    for (const [k, v] of Object.entries(r.celebrated as Record<string, unknown>)) if (isNum(v, 100)) celebrated[k.slice(0, 24)] = v
  }
  return {
    v: 1,
    lastSeen: isNum(r.lastSeen) ? r.lastSeen : now,
    tours: isNum(r.tours, 99) ? Math.floor(r.tours) : 0,
    collection: Array.isArray(r.collection) ? r.collection.filter((x): x is string => typeof x === "string").slice(0, 200) : [],
    wall: isNum(r.wall, 20) ? Math.floor(r.wall) : 0,
    daily: { day: typeof (r.daily as Record<string, unknown> | undefined)?.day === "string" ? String((r.daily as { day: string }).day).slice(0, 12) : "", tasks },
    celebrated,
    ratsStopped: isNum(r.ratsStopped, 1e6) ? Math.floor(r.ratsStopped) : 0,
    sound: r.sound === false ? false : true,
    guided: r.guided === true,
  }
}

export function loadMeta(storage: Store, now: number): Meta {
  try {
    const raw = storage.getItem(META_KEY)
    return parseMeta(raw ? JSON.parse(raw) : null, now)
  } catch {
    return createMeta(now)
  }
}

export function saveMeta(storage: Store, meta: Meta) {
  try {
    storage.setItem(META_KEY, JSON.stringify(meta))
  } catch {
    /* sin guardado */
  }
}

// ---------- multiplicadores ----------

/** ×2 por cada hito (10, 25, 50) que el puesto ya ha pasado. */
export function stationMultiplier(level: number): number {
  return MILESTONE_LEVELS.reduce((m, at) => (level >= at ? m * 2 : m), 1)
}

export function tourMultiplier(tours: number): number {
  return 1 + tours * 0.5
}

/** Siguiente hito ×2 de un puesto, o null si ya los tiene todos. */
export function nextMilestone(level: number): number | null {
  return MILESTONE_LEVELS.find((at) => level < at) ?? null
}

/** Loops extra al vender en Envíos: el ×2 del puesto de cada pieza y la gira. */
export function packBonus(packed: Good[], state: IdleState, meta: Meta): number {
  const tour = tourMultiplier(meta.tours)
  let extra = 0
  for (const good of packed) {
    const level = state.stations[good.stationId]?.level ?? 1
    const value = productValue(good.tier)
    extra += value * stationMultiplier(level) * tour - value
  }
  return Math.round(extra)
}

// ---------- ganar fuera ----------

/** Horas máximas que cuenta el estudio mientras no estás. Envíos las amplía. */
export function offlineCapHours(state: IdleState): number {
  const envios = state.stations.envios?.level ?? 1
  return Math.min(8, 2 + Math.floor(envios / 15))
}

/** Loops por minuto que hace el estudio solo (fuera de la app). */
export function offlineRate(state: IdleState, meta: Meta, config: IdleConfig = IDLE_CONFIG): number {
  const crewed = new Set(unlockedOperators(state.stations).map((op) => op.stationId))
  // fuera solo trabaja de verdad quien lleva el puesto; tu mesa favorita avanza poco
  let best = 0
  let rate = 0
  for (const id of PRODUCERS) {
    const p = state.stations[id]
    if (!p?.unlocked || p.level < 1) continue
    if ((state.smashed ?? []).includes(id)) continue
    const perJob = productValue(productTier(p.level)) * stationMultiplier(p.level)
    const full = perJob * (60_000 / Math.max(500, jobDuration(config, id, p.level)))
    if (crewed.has(id)) rate += full * 0.06
    best = Math.max(best, full)
  }
  rate += best * 0.015
  return rate * tourMultiplier(meta.tours)
}

export function offlineEarnings(state: IdleState, meta: Meta, now: number, config: IdleConfig = IDLE_CONFIG): { minutes: number; loops: number; capped: boolean } {
  const away = Math.max(0, now - meta.lastSeen)
  if (away < 90_000) return { minutes: 0, loops: 0, capped: false }
  const capMs = offlineCapHours(state) * 3_600_000
  const counted = Math.min(away, capMs)
  const minutes = Math.floor(counted / 60_000)
  return { minutes, loops: Math.floor(offlineRate(state, meta, config) * minutes), capped: away > capMs }
}

// ---------- tareas del día ----------

export function dayKey(now: number): string {
  const d = new Date(now)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

const POOL: Array<{ kind: TaskKind; label: (n: number) => string; base: number }> = [
  { kind: "make", label: (n) => `Fabrica ${n} piezas`, base: 12 },
  { kind: "pack", label: (n) => `Cobra ${n} cajas en Envíos`, base: 4 },
  { kind: "rat", label: (n) => (n === 1 ? "Echa a la rata 1 vez" : `Echa a la rata ${n} veces`), base: 2 },
  { kind: "upgrade", label: (n) => `Mejora puestos ${n} veces`, base: 3 },
]

export function dailyTasks(day: string, state: IdleState, config: IdleConfig = IDLE_CONFIG): DailyTask[] {
  const music = config.stations.find((s) => s.id === "music")
  const level = state.stations.music?.level ?? 1
  const reward = music ? Math.max(20, Math.round(levelCost(music, level) * 0.9)) : 20
  const seed = hashString(day)
  const order = [...POOL].sort((a, b) => ((hashString(a.kind + seed) % 97) - (hashString(b.kind + seed) % 97)))
  return order.slice(0, 3).map((item, i) => {
    const target = item.base + (seed % 3) * (item.kind === "rat" ? 0 : 1) + Math.floor(level / 20)
    return { id: `${day}:${item.kind}`, kind: item.kind, target, done: 0, reward: reward + i * 5, claimed: false, label: item.label(target) }
  })
}

/** Renueva las tareas si ha cambiado el día. */
export function freshDaily(meta: Meta, state: IdleState, now: number): Meta {
  const day = dayKey(now)
  if (meta.daily.day === day && meta.daily.tasks.length) return meta
  return { ...meta, daily: { day, tasks: dailyTasks(day, state) } }
}

export function progressDaily(meta: Meta, kind: TaskKind, amount = 1): Meta {
  let changed = false
  const tasks = meta.daily.tasks.map((t) => {
    if (t.kind !== kind || t.done >= t.target) return t
    changed = true
    return { ...t, done: Math.min(t.target, t.done + amount) }
  })
  return changed ? { ...meta, daily: { ...meta.daily, tasks } } : meta
}

export function claimTask(meta: Meta, id: string): { meta: Meta; reward: number } {
  const task = meta.daily.tasks.find((t) => t.id === id)
  if (!task || task.claimed || task.done < task.target) return { meta, reward: 0 }
  const tasks = meta.daily.tasks.map((t) => (t.id === id ? { ...t, claimed: true } : t))
  return { meta: { ...meta, daily: { ...meta.daily, tasks } }, reward: task.reward }
}

// ---------- colección ----------

export type CollectionItem = { stationId: string; name: string; tier: 1 | 2 | 3 }

/** Todas las piezas que se pueden fabricar, por puesto. */
export function allPieces(): CollectionItem[] {
  const out: CollectionItem[] = []
  for (const id of PRODUCERS) {
    const seen = new Set<string>()
    for (let level = 1; level <= 60; level++) {
      const name = productName(id, level)
      if (seen.has(name)) continue
      seen.add(name)
      out.push({ stationId: id, name, tier: productTier(level) })
    }
  }
  return out
}

export function collect(meta: Meta, name: string | null): Meta {
  if (!name || meta.collection.includes(name)) return meta
  return { ...meta, collection: [...meta.collection, name] }
}

// ---------- giras ----------

export const VENUES = [
  { name: "Estudio", stripe: "#d9ff6b", sky: ["#191325", "#0d0b12"] },
  { name: "Ibiza", stripe: "#6ad7ff", sky: ["#1b1f3a", "#0b1020"] },
  { name: "Sótano", stripe: "#ff6bb5", sky: ["#1f0f18", "#0c070a"] },
  { name: "Azotea", stripe: "#f2c230", sky: ["#152033", "#0a0f19"] },
] as const

export function venueFor(tours: number) {
  return VENUES[tours % VENUES.length]!
}

export function canTour(state: IdleState): boolean {
  return (state.stations.music?.level ?? 0) >= TOUR_LEVEL
}

// ---------- pared ----------

export const WALLS = [
  { name: "Crema", right: "#ebe6dc", left: "#d9d3c7" },
  { name: "Lila", right: "#d8cfe8", left: "#c6bcda" },
  { name: "Menta", right: "#d3e8dc", left: "#bfd8ca" },
  { name: "Rosa", right: "#f0d6df", left: "#e2c2ce" },
  { name: "Noche", right: "#4a4658", left: "#3d394a" },
] as const

// ---------- rata ----------

/** Espera hasta la siguiente rata: más tranquila al principio. */
export function raidDelay(state: IdleState, roll: number): number {
  const level = state.stations.music?.level ?? 1
  if (level < 5) return 150_000 + roll * 60_000
  if (level < 15) return 100_000 + roll * 40_000
  return 60_000 + roll * 30_000
}

/** Premio por echar a la rata a tiempo. */
export function ratReward(state: IdleState): number {
  return 5 + Math.floor((state.stations.music?.level ?? 1) / 2)
}

// ---------- primera partida guiada ----------

export type GuideStep = { step: 1 | 2 | 3; target: "work" | "goal" | "buy"; text: string }

/**
 * Tres pasos para quien empieza: grabar, cobrar en Envíos y mejorar.
 * Devuelve null en cuanto el jugador ya ha mejorado algo (o lo saltó).
 */
export function guideStep(state: IdleState, meta: Meta, selected: string): GuideStep | null {
  if (meta.guided) return null
  const upgraded = Object.values(state.stations).some((p) => p.unlocked && p.level > 1)
  if (upgraded) return null
  const goods = state.goods?.length ?? 0
  const packed = (state.stations.envios?.jobsCompleted ?? 0) > 0
  if (!packed && state.currency === 0) {
    if (goods === 0) return { step: 1, target: "work", text: "Pulsa aquí: tu personaje va a la mesa y graba" }
    if (goods < 4) return { step: 1, target: "work", text: `Graba ${4 - goods} más: cada 4 hacen una caja` }
    if (selected !== "envios") return { step: 2, target: "goal", text: "Ya tienes una caja. Toca aquí para ir a Envíos" }
    return { step: 2, target: "work", text: "Empaqueta y cobra tus primeros Loops" }
  }
  return { step: 3, target: "buy", text: "Mejora: trabaja más rápido y gana más" }
}
