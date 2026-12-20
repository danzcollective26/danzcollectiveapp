/**
 * Simulación del ritmo de Idle Studio: un jugador «razonable» que graba, cobra y mejora.
 * Uso: node scripts/sim-idle-studio.ts [minutos]
 * No toca la partida de nadie; solo usa el motor y la capa meta.
 */
import { IDLE_CONFIG, stationById } from "../src/arcade/idle/idle-config.ts"
import { createInitialState, levelCost, recomputeUnlocks, levelUp, settle, startJob, type IdleState } from "../src/arcade/idle/idle-engine.ts"
import { PACK_SIZE, PRODUCERS, OPERATOR_ROSTER, productTier, productValue } from "../src/arcade/idle/products.ts"
import { zoneById } from "../src/arcade/idle/studio/layout.ts"
import { createMeta, packBonus, saleMultiplier, TOUR_LEVEL, tourStartLevel } from "../src/arcade/idle/studio/meta.ts"

export type SimResult = { marks: Record<string, number>; state: IdleState; minutes: number; longestGap: number; gapAt: number }

/** Niveles en los que pasa algo que se ve: hito ×2, fichaje o mueble nuevo. */
function momentLevels(stationId: string): Set<number> {
  const out = new Set<number>([10, 25, 50])
  for (const op of OPERATOR_ROSTER) if (op.stationId === stationId) out.add(op.at)
  for (const f of zoneById(stationId)?.furni ?? []) out.add(f.lv)
  return out
}

const WALK_MS = 3000
const STEP_MS = 100

function bestProducer(state: IdleState): string | null {
  let best: string | null = null
  let score = -1
  for (const st of IDLE_CONFIG.stations) {
    if (!PRODUCERS.has(st.id)) continue
    const p = state.stations[st.id]
    if (!p?.unlocked) continue
    if (state.duty?.includes(st.id)) continue
    const lv = p.level
    const dur = Math.max(IDLE_CONFIG.minimumJobMs, st.durationMs - (lv - 1) * st.durationCutMs)
    const value = productValue(productTier(lv)) * saleMultiplier(lv)
    const s = value / dur
    if (s > score) {
      score = s
      best = st.id
    }
  }
  return best
}

function nextDoorHost(state: IdleState): string | null {
  for (const st of IDLE_CONFIG.stations) {
    if (!st.playable || st.startsUnlocked || state.stations[st.id]?.unlocked) continue
    const rule = st.unlock[0]
    if (rule && state.stations[rule.stationId]?.unlocked) return rule.stationId
  }
  return null
}

function shop(state: IdleState): IdleState {
  for (let guard = 0; guard < 200; guard++) {
    const door = nextDoorHost(state)
    const options = IDLE_CONFIG.stations.filter((st) => {
      const p = state.stations[st.id]
      return p?.unlocked && p.level < st.maxLevel && (PRODUCERS.has(st.id) || st.id === "envios" || st.id === "cocina" || st.id === door)
    })
    if (!options.length) return state
    const pick = options
      .map((st) => ({ st, cost: levelCost(st, state.stations[st.id]!.level) * (st.id === door ? 0.6 : 1) }))
      .sort((a, b) => a.cost - b.cost)[0]!
    const real = levelCost(pick.st, state.stations[pick.st.id]!.level)
    if (state.currency < real) return state
    const r = levelUp(state, IDLE_CONFIG, pick.st.id)
    if (r.error) return state
    state = r.state
    // al 30 el equipo se queda trabajando aunque el jugador se vaya
    const crew = OPERATOR_ROSTER.find((op) => op.stationId === pick.st.id && op.post === "main" && op.at <= state.stations[pick.st.id]!.level)
    if (crew && !state.duty?.includes(pick.st.id)) state = { ...state, duty: [...(state.duty ?? []), pick.st.id] }
  }
  return state
}

export type SimOptions = { tours?: number; onMinute?: (state: IdleState, minute: number) => void }

export function simulate(maxMinutes = 240, options: SimOptions = {}): SimResult {
  const meta = { ...createMeta(Date.now()), tours: options.tours ?? 0 }
  const base = createInitialState()
  let state = recomputeUnlocks({ ...base, stations: { ...base.stations, music: { ...base.stations.music!, level: tourStartLevel(meta.tours) } } })
  const marks: Record<string, number> = {}
  let now = 0
  let where = "envios"
  let busyUntil = 0
  let lastMoment = 0
  let longestGap = 0
  let gapAt = 0
  const moment = () => {
    const gap = now - lastMoment
    if (gap > longestGap) {
      longestGap = gap
      gapAt = lastMoment
    }
    lastMoment = now
  }
  const seenLevel: Record<string, number> = {}
  const mark = (key: string) => {
    if (marks[key] === undefined) marks[key] = Math.round((now / 60000) * 10) / 10
  }
  while (now < maxMinutes * 60000) {
    now += STEP_MS
    if (options.onMinute && now % 60000 === 0) options.onMinute(state, now / 60000)
    const before = state
    const r = settle(state, IDLE_CONFIG, now)
    if (!r.error && r.state !== state) {
      state = r.state
      if (r.shipped?.length) state = { ...state, currency: state.currency + packBonus(r.shipped, before, meta) }
    }
    for (const st of IDLE_CONFIG.stations) {
      const lv = state.stations[st.id]?.level ?? 0
      const was = seenLevel[st.id] ?? 0
      if (lv !== was) {
        if (was === 0 && lv > 0) moment()
        else if (PRODUCERS.has(st.id) || st.id === "envios") {
          const at = momentLevels(st.id)
          for (let l = was + 1; l <= lv; l++) if (at.has(l)) { moment(); break }
        }
        seenLevel[st.id] = lv
      }
      if (state.stations[st.id]?.unlocked) mark(`abre ${st.name}`)
      for (const at of [10, 25, 30, 50, 60]) if (lv >= at && st.maxLevel >= 60) mark(`${st.name} Nv ${at}`)
    }
    if ((state.stations.music?.level ?? 0) >= TOUR_LEVEL) {
      mark("GIRA")
      break
    }
    if (state.activeJob || now < busyUntil) continue
    state = shop(state)
    const goods = state.goods?.length ?? 0
    // si el Repartidor ya está empaquetando, el jugador sigue fabricando
    const packerBusy = (state.operatorJobs ?? []).some((job) => job.stationId === "envios")
    const target = goods >= PACK_SIZE && !packerBusy ? "envios" : bestProducer(state)
    if (!target) continue
    if (target !== where) {
      where = target
      busyUntil = now + WALK_MS
      continue
    }
    const s = startJob(state, IDLE_CONFIG, target, now)
    if (!s.error) state = s.state
  }
  moment()
  return { marks, state, minutes: Math.round(now / 6000) / 10, longestGap: Math.round(longestGap / 6000) / 10, gapAt: Math.round(gapAt / 6000) / 10 }
}

const isMain = typeof process !== "undefined" && process.argv[1]?.endsWith("sim-idle-studio.ts")
if (isMain) {
  const out = simulate(Number(process.argv[2] ?? 240))
  console.log(`Minutos jugados: ${out.minutes} · hueco más largo sin nada nuevo: ${out.longestGap} min (desde el min ${out.gapAt})`)
  for (const [k, v] of Object.entries(out.marks).sort((a, b) => a[1] - b[1])) console.log(`${String(v).padStart(6)} min  ${k}`)
  console.log("Niveles:", Object.entries(out.state.stations).map(([id, p]) => `${stationById(IDLE_CONFIG, id)?.name} ${p.level}`).join(", "))
}
