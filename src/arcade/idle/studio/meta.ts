/**
 * Capa de «meta-juego» del estudio: ganar fuera, hitos ×2, tareas del día,
 * colección, giras (prestigio) y color de pared. Se guarda aparte de la
 * partida para no tocar el formato ya probado de idle-storage.
 */
import { IDLE_CONFIG, type IdleConfig } from "../idle-config.ts"
import { jobDuration, levelCost, type IdleState } from "../idle-engine.ts"
import { PRODUCERS, productName, productTier, productValue, unlockedOperators, type Good } from "../products.ts"
import { DECO_ITEMS } from "./deco.ts"
import { hashString } from "./pixel.ts"

const MERCH_IDS = new Set(DECO_ITEMS.filter((item) => item.merch).map((item) => item.id))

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
  /** Contadores de toda la vida (no se borran con la gira). */
  stats: Stats
  /** Logros ya cobrados. */
  logros: string[]
  /** Adornos puestos en los rincones: id del rincón → id del objeto. */
  deco: Record<string, string>
  /** Racha de la semana: lunes de la semana y días laborables en que se abrió el estudio. */
  week: { id: string; days: string[] }
  /** Pedido del día de alguien del equipo, con plazo. */
  ask: CrewAsk | null
  /** Recuerdos de gira conseguidos: «escena:índice». */
  souvenirs: string[]
}

export type AskState = "offer" | "active" | "done" | "failed" | "claimed"
export type CrewAsk = { day: string; who: string; stationId: string; target: number; done: number; until: number; reward: number; state: AskState }

export type Stats = { make: number; pack: number; rat: number; upgrade: number; tips: number; vip: number; pet: number }
const STAT_KEYS = ["make", "pack", "rat", "upgrade", "tips", "vip", "pet"] as const

export function createMeta(now: number): Meta {
  return { v: 1, lastSeen: now, tours: 0, collection: [], wall: 0, daily: { day: "", tasks: [] }, celebrated: {}, ratsStopped: 0, sound: true, guided: false, stats: { make: 0, pack: 0, rat: 0, upgrade: 0, tips: 0, vip: 0, pet: 0 }, logros: [], deco: {}, week: { id: "", days: [] }, ask: null, souvenirs: [] }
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
    stats: parseStats(r.stats),
    logros: Array.isArray(r.logros) ? r.logros.filter((x): x is string => typeof x === "string").slice(0, 60) : [],
    deco: parseDeco(r.deco),
    week: parseWeek(r.week),
    ask: parseAsk(r.ask),
    souvenirs: Array.isArray(r.souvenirs) ? [...new Set(r.souvenirs.filter((x): x is string => typeof x === "string" && /^[a-z]+:\d$/.test(x)))].slice(0, 40) : [],
  }
}

const ASK_STATES: AskState[] = ["offer", "active", "done", "failed", "claimed"]

function parseAsk(raw: unknown): CrewAsk | null {
  if (!raw || typeof raw !== "object") return null
  const r = raw as Record<string, unknown>
  if (typeof r.day !== "string" || typeof r.who !== "string" || typeof r.stationId !== "string") return null
  if (!isNum(r.target, 1e4) || !isNum(r.done, 1e4) || !isNum(r.until) || !isNum(r.reward, 1e15)) return null
  if (!ASK_STATES.includes(r.state as AskState)) return null
  return { day: r.day.slice(0, 12), who: r.who.slice(0, 24), stationId: r.stationId.slice(0, 24), target: r.target, done: r.done, until: r.until, reward: r.reward, state: r.state as AskState }
}

function parseWeek(raw: unknown): { id: string; days: string[] } {
  if (!raw || typeof raw !== "object") return { id: "", days: [] }
  const r = raw as Record<string, unknown>
  const id = typeof r.id === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.id) ? r.id : ""
  const days = Array.isArray(r.days) ? [...new Set(r.days.filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)))].slice(0, 5) : []
  return { id, days: id ? days : [] }
}

function parseDeco(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {}
  if (!raw || typeof raw !== "object") return out
  for (const [k, v] of Object.entries(raw as Record<string, unknown>).slice(0, 40)) {
    if (typeof v === "string" && /^[a-z]+:\d$/.test(k) && v.length <= 24) out[k] = v
  }
  return out
}

function parseStats(raw: unknown): Stats {
  const out: Stats = { make: 0, pack: 0, rat: 0, upgrade: 0, tips: 0, vip: 0, pet: 0 }
  if (!raw || typeof raw !== "object") return out
  const r = raw as Record<string, unknown>
  for (const k of STAT_KEYS) {
    const v = r[k]
    if (isNum(v, 1e9)) out[k] = Math.floor(v)
  }
  return out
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

/** Lo que vende cada pieza de un puesto: los ×2 de hito y un +2 % por cada nivel, para que toda mejora se note. */
export function saleMultiplier(level: number): number {
  return stationMultiplier(level) * (1 + 0.02 * Math.max(0, level - 1))
}

export function tourMultiplier(tours: number): number {
  return 1 + tours * 0.25
}

/** Siguiente hito ×2 de un puesto, o null si ya los tiene todos. */
export function nextMilestone(level: number): number | null {
  return MILESTONE_LEVELS.find((at) => level < at) ?? null
}

// ---------- puestos de apoyo: Cocina, Sala y Seguridad ----------

function supportLevel(state: IdleState, id: string): number {
  const p = state.stations[id]
  return p?.unlocked ? Math.max(0, p.level) : 0
}

/** Cocina: el equipo come bien y vende más. +4 % por nivel (Nv 8 → +32 %). */
export function kitchenBoost(level: number): number {
  return Math.max(0, level) * 0.04
}

/** Sala: cada visita deja propina. Crece con el nivel de la Sala y con tu mejor producto. */
export function salaTip(state: IdleState, meta: Meta): number {
  const sala = supportLevel(state, "sala")
  if (sala <= 0) return 0
  let best = 1
  for (const id of PRODUCERS) {
    const p = state.stations[id]
    if (p?.unlocked) best = Math.max(best, productTier(p.level))
  }
  return Math.round(sala * productValue(best as 1 | 2 | 3) * 0.6 * tourMultiplier(meta.tours) * venueRule(meta.tours).tip)
}

/** Seguridad: cámaras y timbre. La rata tarda más en llegar: +1,5 s por nivel. */
export function ratWarnMs(state: IdleState, base = 9_000): number {
  return base + supportLevel(state, "seguridad") * 1_500
}

/** Lo que multiplica todas las ventas: la gira, la Cocina y la regla del local. */
export function saleBoost(state: IdleState, meta: Meta): number {
  const rule = venueRule(meta.tours)
  const kitchen = rule.kitchen ? 1 + kitchenBoost(supportLevel(state, "cocina")) : 1
  return tourMultiplier(meta.tours) * kitchen * rule.pack
}

/** Loops extra al vender en Envíos: el ×2 del puesto de cada pieza, la Cocina y la gira. */
export function packBonus(packed: Good[], state: IdleState, meta: Meta): number {
  const boost = saleBoost(state, meta)
  let extra = 0
  for (const good of packed) {
    const level = state.stations[good.stationId]?.level ?? 1
    const value = productValue(good.tier)
    extra += value * saleMultiplier(level) * boost - value
  }
  return Math.round(extra)
}

// ---------- ganar fuera ----------

/** Horas máximas que cuenta el estudio mientras no estás. Envíos las amplía. */
export function offlineCapHours(state: IdleState): number {
  const envios = state.stations.envios?.level ?? 1
  return Math.min(8, 4 + Math.floor(envios / 15))
}

/** Loops por minuto que da un puesto trabajando sin parar a ese nivel (gira y Cocina incluidas). */
export function stationRate(state: IdleState, meta: Meta, stationId: string, level: number, config: IdleConfig = IDLE_CONFIG): number {
  if (!PRODUCERS.has(stationId) || level < 1) return 0
  const perJob = productValue(productTier(level)) * saleMultiplier(level)
  const perMin = perJob * (60_000 / Math.max(500, jobDuration(config, stationId, level)))
  return perMin * saleBoost(state, meta)
}

/** Loops por minuto que hace el estudio solo (fuera de la app). */
export function offlineRate(state: IdleState, meta: Meta, config: IdleConfig = IDLE_CONFIG): number {
  const crewed = new Set(unlockedOperators(state.stations).map((op) => op.stationId))
  // fuera, tu mesa favorita y cada puesto con equipo trabajan al 11 %: con el tope de 4 h, volver vale unos 25 min de juego
  let best = 0
  let rate = 0
  for (const id of PRODUCERS) {
    const p = state.stations[id]
    if (!p?.unlocked || p.level < 1) continue
    if ((state.smashed ?? []).includes(id)) continue
    const perJob = productValue(productTier(p.level)) * saleMultiplier(p.level)
    const full = perJob * (60_000 / Math.max(500, jobDuration(config, id, p.level)))
    if (crewed.has(id)) rate += full * 0.11
    best = Math.max(best, full)
  }
  rate += best * 0.11
  return rate * saleBoost(state, meta)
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
  const level = state.stations.music?.level ?? 1
  const reward = config === IDLE_CONFIG ? dailyBase(state) : (() => {
    const music = config.stations.find((s) => s.id === "music")
    return music ? Math.max(20, Math.round(levelCost(music, level) * 0.9)) : 20
  })()
  const seed = hashString(day)
  const order = [...POOL].sort((a, b) => ((hashString(a.kind + seed) % 97) - (hashString(b.kind + seed) % 97)))
  return order.slice(0, 3).map((item, i) => {
    const target = item.base + (seed % 3) * (item.kind === "rat" ? 0 : 1) + Math.floor(level / 20)
    // la tercera paga el doble que la primera: así cada premio se nota distinto
    return { id: `${day}:${item.kind}`, kind: item.kind, target, done: 0, reward: niceRound(reward * (1 + i * 0.5)), claimed: false, label: item.label(target) }
  })
}

/** Redondea a una cifra limpia (dos dígitos significativos): 523 → 520, 1.046 → 1.000. */
export function niceRound(n: number): number {
  if (n < 100) return Math.max(1, Math.round(n / 5) * 5)
  const step = Math.pow(10, Math.floor(Math.log10(n)) - 1)
  return Math.round(n / step) * step
}

/** Renueva las tareas si ha cambiado el día. */
export function freshDaily(meta: Meta, state: IdleState, now: number): Meta {
  const day = dayKey(now)
  if (meta.daily.day === day && meta.daily.tasks.length) return meta
  return { ...meta, daily: { day, tasks: dailyTasks(day, state) } }
}

export function progressDaily(meta: Meta, kind: TaskKind, amount = 1): Meta {
  meta = { ...meta, stats: { ...meta.stats, [kind]: meta.stats[kind] + amount } }
  let changed = false
  const tasks = meta.daily.tasks.map((t) => {
    if (t.kind !== kind || t.done >= t.target) return t
    changed = true
    return { ...t, done: Math.min(t.target, t.done + amount) }
  })
  return changed ? { ...meta, daily: { ...meta.daily, tasks } } : meta
}

// ---------- logros ----------

export type LogroIcon = "box" | "coin" | "up" | "rat" | "person" | "star" | "trophy" | "stamp" | "disc" | "sofa"
export type Logro = { id: string; icon: LogroIcon; label: string; target: number; reward: number; value: (meta: Meta, state: IdleState) => number }

const opened = (state: IdleState) => IDLE_CONFIG.stations.filter((st) => state.stations[st.id]?.unlocked).length
const maxProducer = (state: IdleState) => Math.max(0, ...[...PRODUCERS].map((id) => state.stations[id]?.level ?? 0))

/** Logros para siempre: cada uno se cobra una vez. Premios en Loops del juego, nunca DANZPOINTS. */
export const LOGROS: Logro[] = [
  { id: "make-10", icon: "box", label: "Fabrica 10 piezas", target: 10, reward: 60, value: (m) => m.stats.make },
  { id: "pack-10", icon: "coin", label: "Cobra 10 cajas en Envíos", target: 10, reward: 120, value: (m) => m.stats.pack },
  { id: "open-4", icon: "star", label: "Abre 4 espacios", target: 4, reward: 200, value: (_m, s) => opened(s) },
  { id: "rat-5", icon: "rat", label: "Echa 5 ratas", target: 5, reward: 300, value: (m) => m.ratsStopped },
  { id: "up-50", icon: "up", label: "Compra 50 mejoras", target: 50, reward: 500, value: (m) => m.stats.upgrade },
  { id: "make-150", icon: "box", label: "Fabrica 150 piezas", target: 150, reward: 900, value: (m) => m.stats.make },
  { id: "tips-20", icon: "person", label: "Cobra 20 propinas en la Sala", target: 20, reward: 1_200, value: (m) => m.stats.tips },
  { id: "pet-10", icon: "person", label: "Mima 10 veces a Taro", target: 10, reward: 1_000, value: (m) => m.stats.pet },
  { id: "open-all", icon: "stamp", label: "Abre todo el estudio", target: IDLE_CONFIG.stations.filter((st) => st.playable).length, reward: 2_500, value: (_m, s) => opened(s) },
  { id: "vip-5", icon: "star", label: "Atiende a 5 fans VIP", target: 5, reward: 1_500, value: (m) => m.stats.vip },
  { id: "deco-6", icon: "sofa", label: "Decora 6 rincones", target: 6, reward: 5_000, value: (m) => Object.keys(m.deco).length },
  { id: "merch-3", icon: "sofa", label: "Pon 3 piezas de merch real", target: 3, reward: 6_000, value: (m) => Object.values(m.deco).filter((id) => MERCH_IDS.has(id)).length },
  { id: "crew-1", icon: "person", label: "Ficha a alguien (un puesto a Nv 15)", target: 15, reward: 4_000, value: (_m, s) => maxProducer(s) },
  { id: "pack-200", icon: "coin", label: "Cobra 200 cajas", target: 200, reward: 8_000, value: (m) => m.stats.pack },
  { id: "rat-30", icon: "rat", label: "Echa 30 ratas", target: 30, reward: 10_000, value: (m) => m.ratsStopped },
  { id: "pieces-all", icon: "disc", label: "Completa la colección", target: 0, reward: 20_000, value: (m) => m.collection.length },
  { id: "tour-1", icon: "trophy", label: "Sal de gira", target: 1, reward: 25_000, value: (m) => m.tours },
  { id: "souv-4", icon: "trophy", label: "Consigue 4 recuerdos de gira", target: 4, reward: 30_000, value: (m) => m.souvenirs.length },
]

export type LogroView = { logro: Logro; have: number; target: number; done: boolean; claimed: boolean; reward: number }

/** Lo que vale una tarea del día ahora mismo (sigue el precio de mejorar Música). */
function dailyBase(state: IdleState): number {
  const music = IDLE_CONFIG.stations.find((s) => s.id === "music")
  const level = state.stations.music?.level ?? 1
  return music ? Math.max(20, Math.round(levelCost(music, level) * 0.9)) : 20
}

/** El premio de un logro nunca se queda corto: como mínimo, lo que dan unas tareas del día. */
export function logroReward(logro: Logro, state: IdleState): number {
  const rank = Math.max(0, LOGROS.indexOf(logro))
  return Math.max(logro.reward, niceRound(dailyBase(state) * (1 + rank * 0.25)))
}

export function logroViews(meta: Meta, state: IdleState): LogroView[] {
  const pieces = allPieces().length
  return LOGROS.map((logro) => {
    const target = logro.id === "pieces-all" ? pieces : logro.target
    const have = Math.min(target, logro.value(meta, state))
    const claimed = meta.logros.includes(logro.id)
    return { logro, have, target, done: have >= target, claimed, reward: logroReward(logro, state) }
  })
}

export function claimLogro(meta: Meta, state: IdleState, id: string): { meta: Meta; reward: number } {
  const view = logroViews(meta, state).find((v) => v.logro.id === id)
  if (!view || view.claimed || !view.done) return { meta, reward: 0 }
  return { meta: { ...meta, logros: [...meta.logros, id] }, reward: view.reward }
}

export function claimTask(meta: Meta, id: string): { meta: Meta; reward: number } {
  const task = meta.daily.tasks.find((t) => t.id === id)
  if (!task || task.claimed || task.done < task.target) return { meta, reward: 0 }
  const tasks = meta.daily.tasks.map((t) => (t.id === id ? { ...t, claimed: true } : t))
  return { meta: { ...meta, daily: { ...meta.daily, tasks } }, reward: task.reward }
}

// ---------- colección ----------

export type CollectionItem = { stationId: string; name: string; tier: 1 | 2 | 3; level: number }

/** Todas las piezas que se pueden fabricar, por puesto. */
export function allPieces(): CollectionItem[] {
  const out: CollectionItem[] = []
  for (const id of PRODUCERS) {
    const seen = new Set<string>()
    for (let level = 1; level <= 60; level++) {
      const name = productName(id, level)
      if (seen.has(name)) continue
      seen.add(name)
      out.push({ stationId: id, name, tier: productTier(level), level })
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
  { name: "Estudio", scene: "estudio", stripe: "#d9ff6b", sky: ["#191325", "#0d0b12"], rule: "En casa: sin reglas raras" },
  { name: "Ibiza", scene: "ibiza", stripe: "#6ad7ff", sky: ["#3a1f4a", "#1a1030"], rule: "Envíos cobra ×1,5, pero la Cocina no da extra" },
  { name: "Sótano", scene: "sotano", stripe: "#ff6bb5", sky: ["#1f0f18", "#0c070a"], rule: "La rata viene el doble, pero echarla paga ×5" },
  { name: "Azotea", scene: "azotea", stripe: "#f2c230", sky: ["#152033", "#0a0f19"], rule: "Las propinas de la Sala valen ×3" },
] as const

/** Cómo cambia el juego en el local de esta gira. */
export function venueRule(tours: number): { pack: number; kitchen: boolean; ratDelay: number; ratPay: number; tip: number } {
  const scene = venueFor(tours).scene
  return {
    pack: scene === "ibiza" ? 1.5 : 1,
    kitchen: scene !== "ibiza",
    ratDelay: scene === "sotano" ? 0.5 : 1,
    ratPay: scene === "sotano" ? 5 : 1,
    tip: scene === "azotea" ? 3 : 1,
  }
}

/** Nivel con el que arranca Música al llegar a un local nuevo (desde la gira 1: Nv 6, con la Cocina ya abierta). */
export function tourStartLevel(tours: number): number {
  return tours > 0 ? 6 : 1
}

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
  { name: "Oro", right: "#ecd58a", left: "#d6bb66" },
] as const

/** La pared de oro es el premio de completar la ruta de giras. */
export const GOLD_WALL = WALLS.length - 1

/** Ruta de giras: los 4 locales sellados y sus 12 recuerdos. */
export function tourRoute(meta: Meta): { stops: Array<{ name: string; stripe: string; stamped: boolean; souvenirs: number }>; done: boolean } {
  const stops = VENUES.map((v, i) => ({
    name: v.name,
    stripe: v.stripe,
    stamped: meta.tours >= i,
    souvenirs: meta.souvenirs.filter((id) => id.startsWith(`${v.scene}:`)).length,
  }))
  return { stops, done: stops.every((s) => s.stamped && s.souvenirs >= 3) }
}

// ---------- rata ----------

/** Espera hasta la siguiente rata: más tranquila al principio. */
export function raidDelay(state: IdleState, roll: number, tours = 0): number {
  const level = state.stations.music?.level ?? 1
  const k = venueRule(tours).ratDelay
  if (level < 5) return (150_000 + roll * 60_000) * k
  if (level < 15) return (100_000 + roll * 40_000) * k
  return (60_000 + roll * 30_000) * k
}

/** Premio por echar a la rata a tiempo. */
export function ratReward(state: IdleState, tours = 0): number {
  return (5 + Math.floor((state.stations.music?.level ?? 1) / 2)) * venueRule(tours).ratPay
}

// ---------- primera partida guiada ----------

export type GuideStep = { step: 1 | 2 | 3 | 4; target: "work" | "goal" | "buy"; text: string }

/**
 * Tres pasos para quien empieza: grabar, cobrar en Envíos y mejorar.
 * Devuelve null en cuanto el jugador ya ha mejorado algo (o lo saltó).
 */
export function guideStep(state: IdleState, meta: Meta, selected: string): GuideStep | null {
  if (meta.guided) return null
  const upgraded = Object.values(state.stations).some((p) => p.unlocked && p.level > 1)
  if (upgraded) {
    // último paso, sin tapar nada: la primera puerta
    if (!state.stations.fashion?.unlocked && (state.stations.music?.level ?? 0) < 6) return { step: 4, target: "goal", text: "Sube Música a Nv 6: se abre Moda" }
    return null
  }
  const goods = state.goods?.length ?? 0
  const packed = (state.stations.envios?.jobsCompleted ?? 0) > 0
  if (!packed && state.currency === 0) {
    if (goods === 0) return { step: 1, target: "work", text: "Pulsa aquí: tu personaje va a la mesa y graba" }
    if (goods < 4) return { step: 1, target: "work", text: `Graba ${4 - goods} más: cada 4 hacen una caja` }
    if (selected !== "envios") return { step: 2, target: "goal", text: "Ya tienes una caja. Toca aquí para ir a Envíos" }
    return { step: 2, target: "work", text: "Empaqueta y cobra tus primeros Loops" }
  }
  // la mejora que pide el objetivo es la de Música: primero se vuelve allí
  if (selected !== "music") return { step: 3, target: "goal", text: "Con tus Loops, vuelve a Música: toca aquí" }
  return { step: 3, target: "buy", text: "Mejora Música: trabaja más rápido y gana más" }
}

// ---------- Finde DANZ ----------

/** Del viernes a las 18:00 al domingo a medianoche (hora del móvil) todo vende un 50 % más. */
export const FINDE_BOOST = 0.5

export function isFinde(date: Date): boolean {
  const day = date.getDay()
  return day === 6 || day === 0 || (day === 5 && date.getHours() >= 18)
}

/** Cada día laborable (lunes a viernes) que abres el estudio suma esto al Finde. */
export const STREAK_STEP = 0.1

/** Lunes de la semana de esa fecha (hora del móvil), como AAAA-MM-DD. */
export function weekId(date: Date): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return dayKey(d.getTime())
}

/** Apunta la visita de hoy en la racha si es de lunes a viernes. Devuelve la misma meta si no cambia. */
export function markVisit(meta: Meta, date: Date): Meta {
  const id = weekId(date)
  const days = meta.week.id === id ? meta.week.days : []
  const wd = date.getDay()
  const today = dayKey(date.getTime())
  if (wd === 0 || wd === 6 || days.includes(today)) return meta.week.id === id ? meta : { ...meta, week: { id, days } }
  return { ...meta, week: { id, days: [...days, today].slice(0, 5) } }
}

/** Días laborables de esta semana con visita (0–5). */
export function streakDays(meta: Meta, date: Date): number {
  return meta.week.id === weekId(date) ? Math.min(5, meta.week.days.length) : 0
}

/** Extra del Finde con la racha: 50 % de base y +10 % por día laborable (máximo +100 %). */
export function findeBoost(meta: Meta | null, date: Date): number {
  return FINDE_BOOST + (meta ? streakDays(meta, date) * STREAK_STEP : 0)
}

/** Lo que suma el Finde a una venta (0 entre semana). */
export function findeExtra(base: number, date: Date, meta: Meta | null = null): number {
  return isFinde(date) ? Math.round(base * findeBoost(meta, date)) : 0
}

// ---------- pedido del día ----------

/** Minutos que da el equipo para cumplir el pedido una vez aceptado. */
export const ASK_MINUTES = 20

/** Quién pide en cada puesto (el primero del equipo de ese espacio). */
const ASKERS: Record<string, string> = { music: "Luitzmi", fashion: "Roncero", video: "Cosa", print: "Mike", sello: "León" }

/** Un pedido nuevo cada día: alguien del equipo quiere piezas de su puesto, con plazo. */
export function dailyAsk(day: string, state: IdleState): CrewAsk | null {
  const open = [...PRODUCERS].filter((id) => state.stations[id]?.unlocked)
  if (!open.length) return null
  const seed = hashString(`ask:${day}`)
  const stationId = open[seed % open.length]!
  const level = state.stations[stationId]?.level ?? 1
  const target = 6 + (seed % 3) * 2 + Math.min(6, Math.floor(level / 15))
  return { day, who: ASKERS[stationId] ?? "El equipo", stationId, target, done: 0, until: 0, reward: niceRound(dailyBase(state) * 3), state: "offer" }
}

/** Renueva el pedido al cambiar de día y da por perdido el que se pasa de plazo. */
export function freshAsk(meta: Meta, state: IdleState, now: number): Meta {
  const day = dayKey(now)
  const ask = meta.ask
  if (!ask || ask.day !== day) {
    const next = dailyAsk(day, state)
    return next || ask ? { ...meta, ask: next } : meta
  }
  if (ask.state === "active" && now > ask.until) return { ...meta, ask: { ...ask, state: "failed" } }
  return meta
}

export function acceptAsk(meta: Meta, now: number): Meta {
  if (meta.ask?.state !== "offer") return meta
  return { ...meta, ask: { ...meta.ask, state: "active", until: now + ASK_MINUTES * 60_000 } }
}

/** Cuenta las piezas de ese puesto que salen por Envíos mientras el pedido está activo. */
export function progressAsk(meta: Meta, shipped: readonly Good[], now: number): Meta {
  const ask = meta.ask
  if (!ask || ask.state !== "active") return meta
  if (now > ask.until) return { ...meta, ask: { ...ask, state: "failed" } }
  const n = shipped.filter((g) => g.stationId === ask.stationId).length
  if (!n) return meta
  const done = Math.min(ask.target, ask.done + n)
  return { ...meta, ask: { ...ask, done, state: done >= ask.target ? "done" : "active" } }
}

export function claimAsk(meta: Meta): { meta: Meta; reward: number } {
  if (meta.ask?.state !== "done") return { meta, reward: 0 }
  return { meta: { ...meta, ask: { ...meta.ask, state: "claimed" } }, reward: meta.ask.reward }
}

// ---------- recuerdos de gira ----------

export type Souvenir = { id: string; venue: string; name: string; icon: "disc" | "star" | "trophy" | "stamp" | "tee" | "gift" | "moon" | "bolt" | "clap" | "sofa" | "coin" | "box" }

/** Tres recuerdos por local: se ganan al llegar a Nv 10, 25 y 50 en cualquier puesto durante esa gira. */
export const SOUVENIRS: Record<string, Array<Pick<Souvenir, "name" | "icon">>> = {
  estudio: [{ name: "Púa de plata", icon: "star" }, { name: "Primera maqueta", icon: "disc" }, { name: "Llave del local", icon: "box" }],
  ibiza: [{ name: "Toalla lima", icon: "tee" }, { name: "Pulsera de terraza", icon: "gift" }, { name: "Atardecer en vinilo", icon: "disc" }],
  sotano: [{ name: "Entrada arrugada", icon: "stamp" }, { name: "Sello en la muñeca", icon: "clap" }, { name: "Bombilla roja", icon: "bolt" }],
  azotea: [{ name: "Antena doblada", icon: "bolt" }, { name: "Gafas de noche", icon: "moon" }, { name: "Foto del amanecer", icon: "trophy" }],
}

export const SOUVENIR_LEVELS = [10, 25, 50] as const

export function allSouvenirs(): Souvenir[] {
  return VENUES.flatMap((v) => (SOUVENIRS[v.scene] ?? []).map((item, i) => ({ id: `${v.scene}:${i}`, venue: v.name, ...item })))
}

/** Apunta el recuerdo del local actual al cruzar un hito. Devuelve el nuevo (o null). */
export function earnSouvenir(meta: Meta, level: number): { meta: Meta; souvenir: Souvenir | null } {
  const i = SOUVENIR_LEVELS.indexOf(level as (typeof SOUVENIR_LEVELS)[number])
  if (i < 0) return { meta, souvenir: null }
  const venue = venueFor(meta.tours)
  const id = `${venue.scene}:${i}`
  if (meta.souvenirs.includes(id)) return { meta, souvenir: null }
  const souvenir = allSouvenirs().find((x) => x.id === id) ?? null
  return souvenir ? { meta: { ...meta, souvenirs: [...meta.souvenirs, id] }, souvenir } : { meta, souvenir: null }
}
