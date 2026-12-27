/**
 * LA SILLA: las sillas musicales de la sala común. Reglas puras, sin red ni dibujo.
 * Solo la persona anfitriona avanza el reloj; el resto recibe la foto del estado.
 */
export type Phase = "idle" | "lobby" | "ready" | "music" | "stop" | "out" | "win"
export type Seat = { id: string; name: string; bot: boolean; alive: boolean; chair: number | null }
export type Silla = { phase: Phase; t: number; round: number; chairs: number[]; seats: Seat[]; champ: string | null; ends: number }
type Rnd = () => number

export const MAX_SEATS = 8
export const MIN_SEATS = 4
/** Orden en que se ponen las sillas: repartidas, para que ningún lado salga ganando. */
export const CHAIR_ORDER = [1, 6, 3, 4, 0, 7, 2, 5]
export const CHAIRS = CHAIR_ORDER.length

/** Sillas en dos filas y el camino de baldosas que las rodea. */
export const CHAIR_TILES = Array.from({ length: CHAIRS }, (_, i) => ({ x: i < 4 ? 11 : 13, y: 8 + (i % 4) }))
export const RING: Array<{ x: number; y: number }> = [
  ...Array.from({ length: 4 }, (_, i) => ({ x: 10 + i, y: 7 })),
  ...Array.from({ length: 5 }, (_, i) => ({ x: 14, y: 7 + i })),
  ...Array.from({ length: 4 }, (_, i) => ({ x: 14 - i, y: 12 })),
  ...Array.from({ length: 5 }, (_, i) => ({ x: 10, y: 12 - i })),
]
export const RING_SPEED = 2.7
export const TIMES = { lobby: 12_000, ready: 2_600, stop: 6_000, out: 2_800, win: 5_000 }

export const createSilla = (): Silla => ({ phase: "idle", t: 0, round: 0, chairs: [], seats: [], champ: null, ends: 0 })

const go = (s: Silla, phase: Phase, ends: number, more: Partial<Silla> = {}): Silla => ({ ...s, phase, t: 0, ends, ...more })
export const alive = (s: Silla) => s.seats.filter((p) => p.alive)

export function openSilla(s: Silla): Silla {
  return s.phase === "idle" ? go(s, "lobby", TIMES.lobby, { round: 0, chairs: [], seats: [] }) : s
}

export function joinSilla(s: Silla, id: string, name: string, bot = false): Silla {
  if (s.phase !== "lobby" || s.seats.length >= MAX_SEATS || s.seats.some((p) => p.id === id)) return s
  return { ...s, seats: [...s.seats, { id, name, bot, alive: true, chair: null }] }
}

/** Alguien se va (o se le corta): deja de contar y suelta la silla. */
export function leaveSilla(s: Silla, id: string): Silla {
  if (s.phase === "idle" || !s.seats.some((p) => p.id === id)) return s
  if (s.phase === "lobby") return { ...s, seats: s.seats.filter((p) => p.id !== id) }
  return { ...s, seats: s.seats.map((p) => (p.id === id ? { ...p, alive: false, chair: null } : p)) }
}

/** Cierra la lista: completa con gente de la casa y coloca la primera ronda. */
export function startSilla(s: Silla, house: Array<{ id: string; name: string }>): Silla {
  if (s.phase !== "lobby") return s
  if (!s.seats.some((p) => !p.bot)) return { ...createSilla(), champ: s.champ }
  let next = s
  for (const bot of house) if (next.seats.length < MIN_SEATS) next = joinSilla(next, bot.id, bot.name, true)
  return nextRound(next)
}

function nextRound(s: Silla): Silla {
  const n = alive(s).length
  return go(s, "ready", TIMES.ready, {
    round: s.round + 1,
    chairs: CHAIR_ORDER.slice(0, n - 1).sort((a, b) => a - b),
    seats: s.seats.map((p) => ({ ...p, chair: null })),
  })
}

export function freeChairs(s: Silla): number[] {
  return s.chairs.filter((c) => !s.seats.some((p) => p.chair === c))
}

/** Quien llega primero se la queda. Solo vale con la música parada. */
export function claimChair(s: Silla, id: string, chair: number): Silla {
  const me = s.seats.find((p) => p.id === id)
  if (s.phase !== "stop" || !me?.alive || me.chair !== null || !freeChairs(s).includes(chair)) return s
  const next = { ...s, seats: s.seats.map((p) => (p.id === id ? { ...p, chair } : p)) }
  return freeChairs(next).length ? next : closeRound(next)
}

function closeRound(s: Silla): Silla {
  // si nadie se ha sentado, la ronda se repite sin echar a nadie
  if (!s.seats.some((p) => p.alive && p.chair !== null)) return go(s, "out", TIMES.out)
  return go(s, "out", TIMES.out, { seats: s.seats.map((p) => ({ ...p, alive: p.alive && p.chair !== null })) })
}

export function tickSilla(s: Silla, dt: number, rnd: Rnd, house: Array<{ id: string; name: string }> = []): Silla {
  if (s.phase === "idle") return s
  const now = { ...s, t: s.t + dt }
  if (s.phase !== "lobby" && s.phase !== "win") {
    const left = alive(s)
    if (left.length === 0) return { ...createSilla(), champ: s.champ }
    if (left.length === 1 && s.phase !== "out") return go(s, "win", TIMES.win, { champ: left[0]!.id })
    // si solo queda la casa, no se hace esperar a nadie: se corona a quien siga
    if (!left.some((p) => !p.bot) && (s.phase !== "out" || now.t >= s.ends)) return go(s, "win", TIMES.win, { champ: left[Math.floor(rnd() * left.length)]!.id })
  }
  if (now.t < s.ends) return now
  switch (s.phase) {
    case "lobby": return startSilla(s, house)
    case "ready": return go(s, "music", 3_500 + Math.floor(rnd() * 6_000))
    case "music": return go(s, "stop", TIMES.stop)
    case "stop": return closeRound(s)
    case "out": return alive(s).length === 1 ? go(s, "win", TIMES.win, { champ: alive(s)[0]!.id }) : nextRound(s)
    default: return { ...createSilla(), champ: s.champ }
  }
}

/** Punto del camino para quien juega, según lo que lleva sonando la música. */
export function ringAt(s: Silla, id: string, t: number): { x: number; y: number; dx: number; dy: number } | null {
  const list = alive(s)
  const i = list.findIndex((p) => p.id === id)
  if (i < 0) return null
  const at = ((i * RING.length) / list.length + (t / 1000) * RING_SPEED) % RING.length
  const a = RING[Math.floor(at)]!
  const b = RING[(Math.floor(at) + 1) % RING.length]!
  const k = at % 1
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: b.x - a.x, dy: b.y - a.y }
}
