import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { DEFAULT_STORAGE_KEY, progressReport, type DanzIdleStudioProps } from "./contract.ts"
import { CUTS, DEFAULT_LOOK, HAIRS, loadLook, saveLook, SKINS, type DollLook } from "./doll-look.ts"
import { IDLE_CONFIG, stationById } from "./idle-config.ts"
import { DANZFLOR, euros, florByTitle, refreshDanzFlor, type FlorPiece } from "./danzflor.ts"
import { hostLine, quipFor } from "./crew.ts"
import { currentOrder } from "./orders.ts"
import { PACK_SIZE, PRODUCERS, SHELF_LIMIT, OPERATOR_ROSTER, productName, productValue, shelfValue, unlockedOperators } from "./products.ts"
import { CAST_KEY, TEES } from "./tees.ts"
import {
  applyRaid,
  buyGear,
  gearCost,
  createInitialState,
  recomputeUnlocks,
  jobDuration,
  jobProgress,
  leaveRoom,
  levelCost,
  levelUp,
  pauseJob,
  raidPlan,
  repairStation,
  resumeJob,
  settle,
  startJob,
  takeControls,
  unlockHint,
  type EngineResult,
  type IdleState,
} from "./idle-engine.ts"
import { SECURITY_GEAR } from "./security-gear.ts"
import { drawPostcard, sharePostcard } from "./studio/postcard.ts"
import { loadIdle, saveIdle } from "./idle-storage.ts"
import { loadFurni, speedFactor, stationHome } from "./habbo-room.ts"
import { avatarSprite, DOG_NAMES, specForName, specFromLook, TEE_COLORS, type Dir } from "./studio/avatar.ts"
import { StudioController, type CrewDraw } from "./studio/controller.ts"
import { nextFurni, zoneById, ZONES } from "./studio/layout.ts"
import { StudioView } from "./studio/StudioView.tsx"
import { nextDoor, studioGoal, type StudioGoal } from "./studio/goal.ts"
import {
  allPieces,
  canTour,
  claimTask,
  collect,
  acceptAsk,
  allSouvenirs,
  ASK_MINUTES,
  claimAsk,
  earnSouvenir,
  freshAsk,
  freshDaily,
  progressAsk,
  loadMeta,
  nextMilestone,
  offlineCapHours,
  offlineRate,
  offlineEarnings,
  packBonus,
  guideStep,
  claimLogro,
  LOGROS,
  logroViews,
  kitchenBoost,
  ratWarnMs,
  salaTip,
  findeBoost,
  findeExtra,
  markVisit,
  streakDays,
  isFinde,
  progressDaily,
  raidDelay,
  ratReward,
  saveMeta,
  stationMultiplier,
  stationRate,
  SOUVENIR_LEVELS,
  TOUR_LEVEL,
  tourMultiplier,
  tourStartLevel,
  venueFor,
  VENUES,
  WALLS,
  GOLD_WALL,
  tourRoute,
  type Meta,
} from "./studio/meta.ts"
import { StudioSound } from "./studio/sound.ts"
import { ReportBug } from "./studio/ReportBug.tsx"
import { Guide } from "./studio/Guide.tsx"
import { fmt, noteFrom, PixelIcon, secs, type IconName, type Note } from "./studio/ui.tsx"
import { nightAmount } from "./studio/fx.ts"
import { isWalk } from "./studio/layout.ts"
import { DECO_ITEMS, decoItem, decoSpots, type DecoItem } from "./studio/deco.ts"
import { furniSprite } from "./studio/furni.ts"
import { requestArcadeFullscreen, releaseArcadeFullscreen } from "../arcadeFullscreen.ts"
import "./studio/studio.css"

const SOUND = new StudioSound()
const PIECE_ICON: Record<string, IconName> = { music: "disc", fashion: "tee", video: "clap", print: "trophy", sello: "stamp" }
/** Icono propio de cada espacio en la lista de Puestos. */
const STATION_ICON: Record<string, IconName> = { ...PIECE_ICON, sala: "sofa", seguridad: "shield", envios: "box", cocina: "gift" }
const TASK_ICON: Record<string, IconName> = { make: "box", pack: "gift", rat: "rat", upgrade: "up" }
const thumbs = new Map<string, string>()
/** Miniatura del adorno a partir de su sprite. */
function decoThumb(item: DecoItem): string {
  const hit = thumbs.get(item.id)
  if (hit) return hit
  if (typeof document === "undefined") return ""
  const src = furniSprite(item.kind, 1, 1, item.tint, item.extra ?? 0).canvas
  let url = src.toDataURL()
  try {
    // Recorta el aire transparente para que el adorno llene la miniatura.
    const ctx = src.getContext("2d", { willReadFrequently: true })
    if (ctx) {
      const { data, width, height } = ctx.getImageData(0, 0, src.width, src.height)
      let x0 = width, y0 = height, x1 = -1, y1 = -1
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
      }
      if (x1 >= x0 && y1 >= y0) {
        // en el merch se enseña la prenda (arriba), no el soporte
        const w = x1 - x0 + 1, h = Math.round((y1 - y0 + 1) * (item.merch ? 0.55 : 1)), side = Math.max(w, h) + 4
        const out = document.createElement("canvas")
        out.width = side; out.height = side
        const o = out.getContext("2d")
        if (o) {
          o.imageSmoothingEnabled = false
          o.drawImage(src, x0, y0, w, h, Math.floor((side - w) / 2), Math.floor((side - h) / 2), w, h)
          url = out.toDataURL()
        }
      }
    }
  } catch { /* miniatura sin recortar */ }
  thumbs.set(item.id, url)
  return url
}

/** Qué aporta cada espacio nuevo, en una línea. */
const OPEN_TIP: Record<string, string> = {
  video: "Otra mesa fabricando: graba clips",
  print: "Otra mesa fabricando: merch para el estante",
  sello: "Otra mesa fabricando: saca singles",
  cocina: "Ventas +4 % por cada nivel",
  sala: "Cada visita deja propina",
  seguridad: "Mono vigila y la rata tarda más",
}

const GOAL_ICON: Record<StudioGoal["kind"], IconName> = { fix: "wrench", shelf: "box", first: "star", upgrade: "up", cash: "coin", make: "bolt", grow: "up", tour: "trophy", done: "star" }


/** El juego ocupa toda la pantalla por encima de la app (y de Yeppo). */
function Fullscreen({ children }: { children: ReactNode }) {
  if (typeof document === "undefined") return <div className="hs-root">{children}</div>
  return createPortal(<div className="hs-root">{children}</div>, document.body)
}

function blip(enabled: boolean, frequency: number, length = 0.12) {
  if (enabled) SOUND.blip(frequency, length)
}

function buzz(ms = 12) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(ms)
  } catch {
    /* sin vibración */
  }
}

type BuyMode = 1 | 10 | "max"
type Coin = { id: number; x: number; y: number }
let coinSeq = 0

const RAID_WALK_MS = 9_000
// Cocina, Sala y Seguridad dan su efecto solas: en ellas no se «trabaja»
const NEEDS_SEAT = new Set(["music", "fashion", "video", "print", "sello", "envios"])

function levelsOf(state: IdleState) {
  const levels: Record<string, number> = {}
  for (const zone of ZONES) {
    const progress = state.stations[zone.id]
    levels[zone.id] = progress?.unlocked ? Math.max(1, progress.level) : 0
  }
  return levels
}

/** Quién se ve en cada espacio según el nivel. */
function crewFor(state: IdleState, now: number): CrewDraw[] {
  const out: CrewDraw[] = []
  const ops = unlockedOperators(state.stations)
  for (const op of ops) {
    const zone = zoneById(op.stationId)
    const spot = op.post === "main" ? zone?.crew?.main : zone?.crew?.side
    if (!zone || !spot) continue
    const job = (state.operatorJobs ?? []).find((j) => j.stationId === op.stationId && (op.post === "side" ? j.who === op.name : (j.slot ?? "main") === "main"))
    const progress = job ? (job.paused ? 1 - job.remainingMs / Math.max(1, job.totalMs) : Math.min(1, (now - job.startedAt) / Math.max(1, job.durationMs))) : null
    out.push({ name: op.name, zoneId: op.stationId, spot, spec: specForName(op.name), progress, tag: op.name })
  }
  for (const zone of ZONES) {
    if (!state.stations[zone.id]?.unlocked) continue
    for (const host of zone.hosts ?? []) {
      if (host.name === "Amanda" && (state.stations.sala?.level ?? 0) < 6) continue
      const extra = host.name === "Mono" ? { acc: (state.gear ?? []).includes("vest") ? ["vest" as const, "cap" as const] : ["cap" as const], shirt: "#1f1f22", skin: SKINS[2]! } : {}
      out.push({ name: host.name, zoneId: zone.id, spot: host.spot, spec: specForName(host.name, extra), progress: null, tag: host.name })
    }
  }
  return out
}

/** Vista previa del personaje en su pantalla de creación. */
function AvatarPreview({ look, scale = 5 }: { look: DollLook; scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const spec = specFromLook(look)
    const dirs: Dir[] = ["se", "sw", "nw", "ne"]
    let raf = 0
    const draw = (now: number) => {
      const dir = dirs[Math.floor(now / 1400) % 4]!
      const walking = Math.floor(now / 2800) % 2 === 1
      const sprite = avatarSprite(spec, dir, walking ? "walk" : "stand", Math.floor(now / 130))
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.imageSmoothingEnabled = false
      ctx.fillStyle = "rgba(0,0,0,0.3)"
      ctx.beginPath()
      ctx.ellipse(canvas.width / 2, canvas.height - 14, 9 * scale, 3 * scale, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.drawImage(sprite, canvas.width / 2 - 11 * scale, canvas.height - 14 - 40 * scale, 22 * scale, 42 * scale)
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [look, scale])
  return <canvas ref={ref} width={22 * scale + 40} height={42 * scale + 24} className="hs-preview" aria-label="Tu personaje" />
}

function CastScreen({ look, onChange, flor, onDone, onExit, editing }: { look: DollLook; onChange: (look: DollLook) => void; flor: FlorPiece[]; onDone: () => void; onExit: () => void; editing: boolean }) {
  const tee = TEES[look.tee] ?? TEES[0]
  const piece = florByTitle(flor, `${tee.name} Tee`)
  return (
    <div className="hs-cast" role="dialog" aria-label="Crea tu personaje">
      <header className="hs-cast-top">
        <button type="button" className="hs-icon" onClick={onExit} aria-label="Salir">←</button>
        <div>
          <span className="hs-kicker">ARCADANZ · IDLE STUDIO</span>
          <h1>{editing ? "Tu aspecto" : "Crea tu personaje"}</h1>
        </div>
      </header>
      <div className="hs-cast-stage">
        <div className="hs-cast-floor" />
        <AvatarPreview look={look} />
      </div>
      <div className="hs-cast-options">
        <div className="hs-row" role="group" aria-label="Cuerpo">
          {["Él", "Ella"].map((label, i) => (
            <button key={label} type="button" className={look.gender === i ? "is-on" : ""} onClick={() => onChange({ ...look, gender: i })}>{label}</button>
          ))}
        </div>
        <div className="hs-row" role="group" aria-label="Piel">
          <span>Piel</span>
          {SKINS.map((color, i) => (
            <button key={color} type="button" className={`hs-swatch ${look.skin === i ? "is-on" : ""}`} style={{ background: color }} aria-label={`Piel ${i + 1}`} onClick={() => onChange({ ...look, skin: i })} />
          ))}
        </div>
        <div className="hs-row" role="group" aria-label="Pelo">
          <span>Pelo</span>
          {HAIRS.map((color, i) => (
            <button key={color} type="button" className={`hs-swatch ${look.hair === i ? "is-on" : ""}`} style={{ background: color }} aria-label={`Pelo ${i + 1}`} onClick={() => onChange({ ...look, hair: i })} />
          ))}
        </div>
        <div className="hs-row" role="group" aria-label="Corte">
          <span>Corte</span>
          {CUTS.map((label, i) => (
            <button key={label} type="button" className={look.cut === i ? "is-on" : ""} onClick={() => onChange({ ...look, cut: i })}>{label}</button>
          ))}
        </div>
        <p className="hs-note">Camiseta de danzcollective.com</p>
        <div className="hs-tees" role="group" aria-label="Camiseta">
          {TEES.map((item, i) => (
            <button key={item.id} type="button" className={look.tee === i ? "is-on" : ""} onClick={() => onChange({ ...look, tee: i })}>
              <span className="hs-tee-ic" aria-hidden="true"><i style={{ background: TEE_COLORS[i]!.shirt }}><b style={{ background: TEE_COLORS[i]!.mark[0] }} /></i></span>
              <span>{item.name}</span>
            </button>
          ))}
        </div>
        <a className="hs-shop" href={tee.href} target="_blank" rel="noreferrer">
          Ver {tee.name} en la tienda{piece ? ` · ${euros(piece.priceCents)}` : ""} ↗
        </a>
      </div>
      <button type="button" className="hs-go" onClick={onDone}>{editing ? "Guardar" : "Entrar al estudio"}</button>
    </div>
  )
}

type Sheet = null | "puestos" | "mono" | "tareas" | "estudio"

export default function DanzIdleStudio({ onExit, storageKey = DEFAULT_STORAGE_KEY, onProgress, player = null }: DanzIdleStudioProps) {
  const [state, setState] = useState<IdleState>(() => createInitialState())
  const [loaded, setLoaded] = useState(false)
  const [look, setLook] = useState<DollLook>(DEFAULT_LOOK)
  const [cast, setCast] = useState<"new" | "edit" | null>(null)
  const [flor, setFlor] = useState<FlorPiece[]>(DANZFLOR)
  const [selected, setSelected] = useState("music")
  const [notice, setNotice] = useState<Note | null>(null)
  const [sheet, setSheet] = useState<Sheet>(null)
  const [soundOn, setSoundOn] = useState(true)
  const [card, setCard] = useState(() => typeof window === "undefined" || window.innerWidth >= 900)
  const [meta, setMeta] = useState<Meta>(() => loadMeta(typeof localStorage === "undefined" ? { getItem: () => null, setItem: () => undefined } : localStorage, Date.now()))
  const [welcome, setWelcome] = useState<{ minutes: number; loops: number; capped: boolean } | null>(null)
  const [coins, setCoins] = useState<Coin[]>([])
  const [shown, setShown] = useState(0)
  const [buyMode, setBuyMode] = useState<BuyMode>(1)
  const [report, setReport] = useState(false)
  const [decoZone, setDecoZone] = useState("music")
  const [decoSpotId, setDecoSpotId] = useState<string | null>(null)
  const openingRef = useRef<((id: string, name: string, sub: string) => void) | null>(null)
  const [party, setParty] = useState<{ big: string; title: string; sub: string } | null>(null)
  const [flash, setFlash] = useState(0)
  const held = useRef(false)
  const holdTimer = useRef(0)
  const buyRef = useRef<(count?: number, pitch?: number) => number>(() => 0)
  // ventas seguidas: cada moneda suena un semitono más alta (hasta 7)
  const coinRun = useRef({ at: 0, n: 0 })
  const coinSound = () => {
    const now = performance.now()
    coinRun.current = now - coinRun.current.at < 2000 ? { at: now, n: Math.min(7, coinRun.current.n + 1) } : { at: now, n: 0 }
    if (soundRef.current) SOUND.coin(coinRun.current.n)
  }
  const [tourAsk, setTourAsk] = useState(false)
  const calm = useRef(false)
  const [, setPulse] = useState(0)
  const [warning, setWarning] = useState<string | null>(null)

  const ctl = useMemo(() => new StudioController(), [])
  const metaRef = useRef(meta)
  metaRef.current = meta
  const earned = useRef<Array<{ t: number; n: number }>>([])
  const nextVisit = useRef(0)
  // si al mejorar se abre un espacio, ese aviso gana al de «Nv X»
  const openedAt = useRef(0)
  // fan VIP: aparece a ratos; si lo tocas, todo vende ×2 un minuto
  const nextVip = useRef(0)
  const vipUntil = useRef(0)
  const [vipOffer, setVipOffer] = useState<number | null>(null)
  const [vipLeft, setVipLeft] = useState(0)
  const [finde, setFinde] = useState(() => isFinde(new Date()))
  const coinRef = useRef<HTMLElement | null>(null)

  const updateMeta = (fn: (m: Meta) => Meta) => {
    const next = fn(metaRef.current)
    if (next === metaRef.current) return
    metaRef.current = next
    setMeta(next)
    try {
      saveMeta(localStorage, next)
    } catch {
      /* sin guardado */
    }
  }

  const flyCoins = (zoneId: string, count: number) => {
    const from = ctl.zoneScreen(zoneId)
    if (!from) return
    const n = Math.max(1, Math.min(6, count))
    const fresh = Array.from({ length: n }, (_, i) => ({ id: ++coinSeq, x: from.x + (i - n / 2) * 6, y: from.y - i * 3 }))
    setCoins((list) => [...list, ...fresh].slice(-18))
    window.setTimeout(() => setCoins((list) => list.filter((c) => !fresh.includes(c))), 900)
  }

  const addLoops = (amount: number, zoneId: string | null, track = false) => {
    if (amount <= 0) return
    const next = { ...stateRef.current, currency: stateRef.current.currency + amount }
    stateRef.current = next
    setState(next)
    if (track) earned.current.push({ t: performance.now(), n: amount })
    if (zoneId) flyCoins(zoneId, Math.ceil(amount / 10))
    coinSound()
    save(next, performance.now())
  }
  const stateRef = useRef(state)
  const soundRef = useRef(soundOn)
  const saveRef = useRef(true)
  const keyRef = useRef(storageKey)
  const progressRef = useRef(onProgress)
  const playerRef = useRef(player)
  const raidAt = useRef(0)
  const lastQuip = useRef(0)
  const noteRef = useRef<string | null>(null)
  const noteKind = useRef<string | null>(null)
  const lastErr = useRef<{ text: string; at: number } | null>(null)
  stateRef.current = state
  soundRef.current = soundOn
  keyRef.current = storageKey
  progressRef.current = onProgress
  playerRef.current = player

  const say = (text: string | Note | null) => {
    const note = text === null ? null : typeof text === "string" ? noteFrom(text) : text
    noteRef.current = text === null ? null : typeof text === "string" ? text : note!.title
    noteKind.current = note?.kind ?? null
    setNotice(note)
    if (note?.title === "Estante vacío") ctl.float("¡Vacío!", "envios", "#ff8a6b")
  }

  const save = (next: IdleState, now: number) => {
    if (!saveRef.current) return
    const saved = saveIdle(localStorage, keyRef.current, pauseJob(next, now))
    if (!saved.ok) {
      saveRef.current = false
      setWarning(saved.message)
    }
  }

  const apply = (result: EngineResult, now: number) => {
    if (result.error) {
      say(result.error)
      return false
    }
    if (result.state === stateRef.current && result.newMilestones.length === 0 && !result.completedJob) return false
    const before = stateRef.current
    let extra = 0
    if (result.shipped?.length) {
      extra = packBonus(result.shipped, before, metaRef.current)
      const base = result.shipped.reduce((sum, g) => sum + productValue(g.tier), 0)
      // Finde DANZ: +50 % (más la racha semanal) sobre lo que se cobra en Envíos
      extra += findeExtra(base + extra, new Date(), metaRef.current)
      if (performance.now() < vipUntil.current) extra += base + extra
      if (extra > 0) result = { ...result, state: { ...result.state, currency: result.state.currency + extra } }
    }
    stateRef.current = result.state
    setState(result.state)
    if (result.shipped?.length) {
      const boxes = Math.max(1, Math.ceil(result.shipped.length / PACK_SIZE))
      const shipped = result.shipped
      updateMeta((m) => {
        const after = progressAsk(progressDaily(m, "pack", boxes), shipped, Date.now())
        if (after.ask?.state === "done" && m.ask?.state === "active") {
          say({ kind: "good", icon: "check", title: `Pedido de ${after.ask.who} listo`, sub: "Cóbralo en Tareas" })
        }
        return after
      })
    }
    for (const milestone of result.newMilestones) progressRef.current?.(progressReport(milestone, playerRef.current))
    if (result.completedJob) {
      const job = result.completedJob
      if (job.made) ctl.float(`+1 ${job.made.split(" · ")[0]}`, job.stationId, "#f3f0e8")
      const total = job.payout + extra
      if (total > 0) {
        ctl.float(`+${total} Loops`, job.stationId, "#d9ff6b")
        earned.current.push({ t: performance.now(), n: total })
        flyCoins(job.stationId, Math.ceil(total / 10))
        coinSound()
        buzz(10)
      } else blip(soundRef.current, 640)
      if (job.stationId === "envios") ctl.sendCourier()
      if (job.made) {
        ctl.sendParcel(job.stationId)
        updateMeta((m) => progressDaily(collect(m, job.made!.split(" · ")[0]!), "make"))
      }
      for (const id of result.filledOrders ?? []) {
        const story = !id.startsWith("ronda-")
        // a la app solo se avisan los encargos de historia, no las rondas que se repiten
        if (story) progressRef.current?.(progressReport("order-filled", playerRef.current, { stationId: id, loops: result.state.currency }))
        const done = currentOrder(before.stations, before.ordersDone, before.orderRound ?? 0)
        say({ kind: "good", icon: "gift", title: `Encargo entregado${done ? `: ${done.title}` : ""}`, sub: done ? `+${fmt(done.reward)} Loops` : undefined })
        ctl.particles.confetti("envios")
      }
      if ((result.state.goods?.length ?? 0) >= SHELF_LIMIT) progressRef.current?.(progressReport("shelf-full", playerRef.current, { loops: result.state.currency }))
    }
    if (result.newMilestones.includes("fashion-unlocked")) {
      openingRef.current?.("fashion", "Moda", "Roncero ya ha opinado del burro")
      openedAt.current = performance.now()
    }
    for (const st of IDLE_CONFIG.stations) {
      if (st.id === "fashion" || before.stations[st.id]?.unlocked || !result.state.stations[st.id]?.unlocked) continue
      openingRef.current?.(st.id, st.name, OPEN_TIP[st.id] ?? "")
      openedAt.current = performance.now()
    }
    save(result.state, now)
    return true
  }

  // carga
  useEffect(() => {
    const result = loadIdle(localStorage, storageKey)
    let next = result.state
    if (next.activeJob?.paused || next.operatorJobs?.some((job) => job.paused)) next = resumeJob(next, performance.now())
    stateRef.current = next
    setState(next)
    saveRef.current = result.saveAvailable
    setWarning(result.warning)
    setLook(loadLook(localStorage))
    let castDone = false
    try {
      const played = next.currency > 0 || (next.stations.music?.level ?? 1) > 1 || (next.goods?.length ?? 0) > 0
      castDone = localStorage.getItem(CAST_KEY) === "1" || played
    } catch {
      castDone = false
    }
    setCast(castDone ? null : "new")
    const nowMs = Date.now()
    let m = freshAsk(freshDaily(loadMeta(localStorage, nowMs), next, nowMs), next, nowMs)
    const away = offlineEarnings(next, m, nowMs)
    if (castDone && away.loops > 0) setWelcome(away)
    m = markVisit({ ...m, lastSeen: nowMs }, new Date(nowMs))
    metaRef.current = m
    setMeta(m)
    saveMeta(localStorage, m)
    setSoundOn(m.sound)
    setLoaded(true)
  }, [storageKey])

  useEffect(() => {
    let alive = true
    refreshDanzFlor().then((next) => { if (alive && next) setFlor(next) }).catch(() => undefined)
    return () => { alive = false }
  }, [])

  // el aspecto del personaje y el plano
  useEffect(() => {
    ctl.playerSpec = specFromLook(look)
  }, [ctl, look])
  useEffect(() => {
    const venue = venueFor(meta.tours)
    const wall = WALLS[meta.wall % WALLS.length]!
    ctl.theme = { wallR: wall.right, wallL: wall.left, stripe: venue.stripe }
    ctl.sky = venue.sky
    ctl.scene = venue.scene
    ctl.setLevels(levelsOf(stateRef.current), stateRef.current.goods?.length ?? 0)
  }, [ctl, meta.tours, meta.wall])
  useEffect(() => {
    ctl.setDeco(meta.deco)
  }, [ctl, meta.deco])
  const findeSaid = useRef(false)
  useEffect(() => {
    if (!finde || welcome || !meta.guided || findeSaid.current) return
    findeSaid.current = true
    say({ kind: "good", icon: "disc", title: "Es Finde DANZ", sub: `Hasta el domingo por la noche todo vende un ${Math.round(findeBoost(metaRef.current, new Date()) * 100)} % más` })
  }, [finde, welcome, meta.guided])
  useEffect(() => {
    // Al abrir, empiezas junto a la mesa de Música (no en la puerta de Envíos).
    ctl.setLevels(levelsOf(stateRef.current), stateRef.current.goods?.length ?? 0)
    ctl.standNear("music")
  }, [ctl])
  useEffect(() => {
    SOUND.setOn(soundOn)
    if (metaRef.current.sound !== soundOn) updateMeta((m) => ({ ...m, sound: soundOn }))
  }, [soundOn])
  // el sonido arranca con el primer toque
  useEffect(() => {
    const unlock = () => SOUND.unlock()
    window.addEventListener("pointerdown", unlock)
    window.addEventListener("keydown", unlock)
    return () => {
      window.removeEventListener("pointerdown", unlock)
      window.removeEventListener("keydown", unlock)
    }
  }, [])
  useEffect(() => () => SOUND.suspend(), [])
  // el contador de Loops rueda hasta su valor
  useEffect(() => {
    let raf = 0
    let tick = 0
    const step = () => {
      // los bocadillos no se meten bajo el panel de «Siguiente paso»
      if (tick++ % 4 === 0) {
        const canvas = document.querySelector<HTMLCanvasElement>(".hs-canvas")
        const goal = document.querySelector<HTMLElement>(".hs-goal")
        ctl.topSafe = canvas && goal ? Math.max(0, goal.getBoundingClientRect().bottom - canvas.getBoundingClientRect().top) : 60
        // y las etiquetas del mundo no se transparentan por la hoja o la ficha
        const box = canvas?.getBoundingClientRect()
        ctl.covers = box
          ? [...document.querySelectorAll<HTMLElement>(document.querySelector(".hs-sheet") ? ".hs-sheet" : ".hs-card, .hs-toast")].map((el) => {
              const r = el.getBoundingClientRect()
              return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height }
            }).filter((r) => r.w > 0 && r.h > 0)
          : []
      }
      setShown((v) => {
        const target = stateRef.current.currency
        if (v === target) return v
        const diff = target - v
        const move = Math.sign(diff) * Math.max(1, Math.ceil(Math.abs(diff) * 0.18))
        return Math.abs(diff) <= Math.abs(move) ? target : v + move
      })
      raf = window.requestAnimationFrame(step)
    }
    raf = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(raf)
  }, [])
  useEffect(() => {
    ctl.setLevels(levelsOf(state), state.goods?.length ?? 0)
    ctl.crew = crewFor(state, performance.now())
    ctl.smashed = state.smashed ?? []
    const target = studioGoal(state)
    ctl.goalZone = target.zoneId
    const door = nextDoor(state)
    ctl.door = door ? { zoneId: door.station.id, text: `${door.host.name} Nv ${door.level}` } : null
  }, [ctl, state])

  // callbacks del lienzo
  useEffect(() => {
    ctl.cb = {
      onSelect: (zoneId) => {
        setSelected(zoneId)
        setCard(true)
        const station = stationById(IDLE_CONFIG, zoneId)
        if (station && !stateRef.current.stations[zoneId]?.unlocked) say(unlockHint(IDLE_CONFIG, station))
        else say(null)
      },
      onZoneChange: (from, to) => {
        const now = performance.now()
        const job = stateRef.current.activeJob
        if (job && from === job.stationId && to !== job.stationId) {
          const home = stationHome(job.stationId) ?? job.stationId
          const pass = leaveRoom(stateRef.current, IDLE_CONFIG, home, now)
          if (pass.state !== stateRef.current) {
            stateRef.current = pass.state
            setState(pass.state)
            save(pass.state, now)
          }
          if (pass.notice) say(pass.notice)
        }
        if (to) {
          if (!ctl.traveling()) setSelected(to)
          const mates = crewFor(stateRef.current, now).filter((c) => c.zoneId === to)
          const mate = mates[Math.floor(Math.random() * mates.length)]
          const line = mate ? quipFor(to, mate.name) ?? hostLine(to) : null
          if (line && now - lastQuip.current > 4000) {
            lastQuip.current = now
            ctl.say(line.name, line.name, line.text)
          }
        }
      },
      onRatTap: () => {
        blip(soundRef.current, 1200, 0.2)
        buzz(25)
        const prize = ratReward(stateRef.current, metaRef.current.tours)
        ctl.float(`¡Fuera! +${prize}`, null, "#ff7ab8")
        ctl.say("you", "Tú", "¡Fuera de aquí, rata!")
        addLoops(prize, ctl.posted ?? "envios")
        updateMeta((m) => ({ ...progressDaily(m, "rat"), ratsStopped: m.ratsStopped + 1 }))
        say({ kind: "good", icon: "rat", title: "¡Rata fuera!", sub: `+${fmt(prize)} Loops de premio` })
        progressRef.current?.(progressReport("raid-stopped", playerRef.current, { loops: stateRef.current.currency }))
      },
      onCrewTap: (name, zoneId) => {
        if (DOG_NAMES[name]) {
          blip(soundRef.current, 520, 0.12)
          buzz(15)
          ctl.float("♥", zoneId, "#ff7ab8")
          updateMeta((m) => ({ ...m, stats: { ...m.stats, pet: m.stats.pet + 1 } }))
        }
        const line = quipFor(zoneId, name) ?? hostLine(zoneId)
        ctl.say(name, name, line?.text ?? "¡Ey! Aquí currando.")
        const role = OPERATOR_ROSTER.find((op) => op.name === name)
        const where = stationById(IDLE_CONFIG, zoneId)?.name ?? ""
        say({ kind: "info", icon: "person", title: name, sub: role ? `${where} · desde Nv ${role.at}` : where })
      },
      onRatArrive: (target) => {
        const now = performance.now()
        const current = stateRef.current
        const hired = Boolean(current.stations.seguridad?.unlocked)
        const plan = raidPlan(hired, (current.gear ?? []).length, current.currency, Math.random())
        if (!plan) return
        if (plan.stop) {
          ctl.say("Mono", "Mono", "Fuera. Y no vuelvas.")
          updateMeta((m) => ({ ...progressDaily(m, "rat"), ratsStopped: m.ratsStopped + 1 }))
          say({ kind: "good", icon: "shield", title: "Mono echa a la rata" })
          progressRef.current?.(progressReport("raid-stopped", playerRef.current, { stationId: target, loops: current.currency }))
          return
        }
        const result = applyRaid(current, target, plan.take, false)
        const stolen = current.currency - result.state.currency
        apply(result, now)
        blip(soundRef.current, 160, 0.3)
        ctl.float(`-${stolen} Loops`, target, "#ff6b6b")
        say({ kind: "bad", icon: "rat", title: `Rata en ${stationById(IDLE_CONFIG, target)?.name ?? "un puesto"}`, sub: `−${fmt(stolen)} Loops · arreglar cuesta 20` })
      },
    }
  })

  // reloj del juego
  useEffect(() => {
    if (!loaded || cast) return
    // la primera rata de tu vida llega a los 3 minutos justos
    const firstRat = metaRef.current.ratsStopped === 0 && metaRef.current.stats.rat === 0
    raidAt.current = performance.now() + (firstRat ? 180_000 : raidDelay(stateRef.current, Math.random(), metaRef.current.tours))
    let lastWrite = 0
    const timer = window.setInterval(() => {
      const now = performance.now()
      let current = stateRef.current
      const factor = speedFactor(loadFurni(localStorage))
      const settled = settle(current, IDLE_CONFIG, now, factor)
      if (settled.state !== current) {
        apply(settled, now)
        current = stateRef.current
      }
      // en el puesto: trabajar sin parar
      const posted = ctl.posted
      if (posted && NEEDS_SEAT.has(posted) && current.stations[posted]?.unlocked) {
        const blocking = current.operatorJobs?.some((job) => job.stationId === posted && (job.slot ?? "main") !== "side")
        if (blocking) {
          const taken = takeControls(current, posted)
          if (taken !== current) {
            stateRef.current = taken
            setState(taken)
            say({ kind: "info", icon: "person", title: "Te pones tú a los mandos" })
          }
        } else if (!current.activeJob) {
          const started = startJob(current, IDLE_CONFIG, posted, now)
          if (!started.error && started.state.activeJob) {
            const job = started.state.activeJob
            const durationMs = Math.max(900, Math.round(job.durationMs * factor))
            started.state = { ...started.state, activeJob: { ...job, durationMs, totalMs: durationMs, remainingMs: durationMs } }
            blip(soundRef.current, 330, 0.06)
            apply(started, now)
            if (noteKind.current === "bad") say(null)
            lastErr.current = null
          } else if (started.error && lastErr.current?.text !== started.error && !started.error.startsWith("No hay producto")) {
            lastErr.current = { text: started.error, at: now }
            say(started.error)
          }
        }
      }
      const job = stateRef.current.activeJob
      ctl.playerProgress = job && posted === job.stationId ? jobProgress(stateRef.current, now) : null
      ctl.crew = crewFor(stateRef.current, now)
      const busy = new Set<string>()
      if (job && !job.paused && posted === job.stationId) busy.add(job.stationId)
      for (const op of stateRef.current.operatorJobs ?? []) if (!op.paused) busy.add(op.stationId)
      ctl.working = busy
      // noche, sonido del espacio y mapa
      ctl.night = nightAmount(new Date())
      SOUND.zone = ctl.currentZone
      const up = new Set<string>()
      for (const st of IDLE_CONFIG.stations) {
        const pr = stateRef.current.stations[st.id]
        if (pr?.unlocked && pr.level < st.maxLevel && stateRef.current.currency >= levelCost(st, pr.level)) up.add(st.id)
      }
      ctl.canUpgrade = up
      // visitas: fans, clientes y mensajería
      if (now >= nextVisit.current) {
        nextVisit.current = now + 18_000 + Math.random() * 16_000
        const open = ZONES.filter((z) => stateRef.current.stations[z.id]?.unlocked && z.id !== "seguridad")
        const zone = open[Math.floor(Math.random() * open.length)]
        if (zone) {
          const tiles: Array<{ x: number; y: number }> = []
          for (let y = zone.y; y < zone.y + zone.d; y++) for (let x = zone.x; x < zone.x + zone.w; x++) if (isWalk(ctl.grid, x, y)) tiles.push({ x, y })
          const tile = tiles[Math.floor(Math.random() * tiles.length)]
          const names = ["Fan", "Clienta", "Vecino", "DJ invitada", "Mensajera", "Prima"]
          if (tile) {
            ctl.sendVisitor(`${names[Math.floor(Math.random() * names.length)]}${Math.floor(Math.random() * 99)}`, tile, 5000 + Math.random() * 6000)
            const plainTip = salaTip(stateRef.current, metaRef.current)
            const tip = (plainTip + findeExtra(plainTip, new Date(), metaRef.current)) * (now < vipUntil.current ? 2 : 1)
            if (tip > 0) {
              addLoops(tip, zone.id, true)
              updateMeta((m) => ({ ...m, stats: { ...m.stats, tips: m.stats.tips + 1 } }))
              ctl.float(`+${fmt(tip)} propina`, zone.id, "#ffd36b")
            }
          }
        }
      }
      earned.current = earned.current.filter((e) => now - e.t < 180_000)
      if (calm.current) {
        raidAt.current = Math.max(raidAt.current, now + 15_000)
        if (nextVip.current) nextVip.current = Math.max(nextVip.current, now + 30_000)
      }
      // fan VIP
      if (!nextVip.current) nextVip.current = now + 100_000 + Math.random() * 60_000
      if (now >= nextVip.current && now >= vipUntil.current) {
        nextVip.current = now + 150_000 + Math.random() * 120_000
        if (stateRef.current.stations.fashion?.unlocked) {
          setVipOffer(now + 12_000)
          blip(soundRef.current, 880, 0.12)
        }
      }
      setVipOffer((offer) => (offer && now > offer ? null : offer))
      setVipLeft(now < vipUntil.current ? Math.ceil((vipUntil.current - now) / 1000) : 0)
      setFinde(isFinde(new Date()))
      // la rata
      if (now >= raidAt.current && !ctl.rat) {
        raidAt.current = now + raidDelay(stateRef.current, Math.random(), metaRef.current.tours)
        const targets = [...PRODUCERS].filter((id) => stateRef.current.stations[id]?.unlocked && !(stateRef.current.smashed ?? []).includes(id))
        if (stateRef.current.currency > 0 && targets.length) {
          const target = targets[Math.floor(Math.random() * targets.length)]!
          ctl.startRat(target, ratWarnMs(stateRef.current, RAID_WALK_MS))
          blip(soundRef.current, 200, 0.25)
          say({ kind: "rat", icon: "rat", title: "¡Rata!", sub: `Va a ${stationById(IDLE_CONFIG, target)?.name} · tócala` })
        }
      }
      // charla de la gente
      if (now - lastQuip.current > 14000 && ctl.currentZone) {
        const mates = ctl.crew.filter((c) => c.zoneId === ctl.currentZone)
        const mate = mates[Math.floor(Math.random() * mates.length)]
        const line = mate ? quipFor(mate.zoneId, mate.name) : null
        if (line) {
          lastQuip.current = now
          ctl.say(line.name, line.name, line.text)
        }
      }
      if (now - lastWrite > 2000) {
        lastWrite = now
        save(stateRef.current, now)
        const prevMeta = metaRef.current
        const fresh = markVisit(freshAsk(freshDaily({ ...prevMeta, lastSeen: Date.now() }, stateRef.current, Date.now()), stateRef.current, Date.now()), new Date())
        metaRef.current = fresh
        try {
          saveMeta(localStorage, fresh)
        } catch {
          /* sin guardado */
        }
        if (fresh.daily !== prevMeta.daily || fresh.week !== prevMeta.week || fresh.ask !== prevMeta.ask) setMeta(fresh)
      }
      setPulse((value) => (value + 1) % 1000)
    }, 250)
    const onVisibility = () => {
      const now = performance.now()
      if (document.hidden) {
        SOUND.suspend()
        saveMeta(localStorage, { ...metaRef.current, lastSeen: Date.now() })
        const settled = settle(stateRef.current, IDLE_CONFIG, now, speedFactor(loadFurni(localStorage)))
        const paused = pauseJob(settled.state, now)
        stateRef.current = paused
        setState(paused)
        if (saveRef.current) saveIdle(localStorage, keyRef.current, paused)
        return
      }
      SOUND.resume()
      const nowMs = Date.now()
      const away = offlineEarnings(stateRef.current, metaRef.current, nowMs)
      if (away.loops > 0) setWelcome(away)
      updateMeta((m) => ({ ...m, lastSeen: nowMs }))
      if (stateRef.current.activeJob?.paused || stateRef.current.operatorJobs?.some((j) => j.paused)) {
        const resumed = resumeJob(stateRef.current, now)
        stateRef.current = resumed
        setState(resumed)
      }
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisibility)
      const now = performance.now()
      const settled = settle(stateRef.current, IDLE_CONFIG, now, speedFactor(loadFurni(localStorage)))
      if (saveRef.current) saveIdle(localStorage, keyRef.current, pauseJob(settled.state, now))
    }
  }, [loaded, cast, ctl])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => say(null), notice.kind === "bad" || notice.kind === "rat" ? 5000 : 3200)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
      releaseArcadeFullscreen()
    }
  }, [])

  const exit = () => {
    releaseArcadeFullscreen()
    onExit()
  }

  const finishCast = () => {
    try {
      saveLook(localStorage, look)
      localStorage.setItem(CAST_KEY, "1")
    } catch {
      /* sin guardado, se juega igual */
    }
    requestArcadeFullscreen()
    setCast(null)
  }

  // el panel de «Siguiente paso» se pliega a lo justo si el objetivo no cambia en un rato
  const goalTitle = studioGoal(state).title
  const [goalCompact, setGoalCompact] = useState(false)
  useEffect(() => {
    setGoalCompact(false)
    // El primer objetivo se queda entero hasta que se cumple; los demás dan tiempo a leerlos
    if (goal.kind === "first") return
    const timer = window.setTimeout(() => setGoalCompact(true), 9000)
    return () => window.clearTimeout(timer)
  }, [goalTitle])
  if (!loaded) return <Fullscreen><p role="status" className="hs-loading">Abriendo el estudio…</p></Fullscreen>

  if (cast) {
    return (
      <Fullscreen>
        <CastScreen look={look} onChange={setLook} flor={flor} editing={cast === "edit"} onDone={finishCast} onExit={cast === "edit" ? () => setCast(null) : exit} />
      </Fullscreen>
    )
  }

  const now = performance.now()
  const station = stationById(IDLE_CONFIG, selected) ?? IDLE_CONFIG.stations[0]!
  const progress = state.stations[station.id]
  const open = Boolean(progress?.unlocked)
  const level = progress?.level ?? 0
  const maxed = open && level >= station.maxLevel
  const cost = open ? levelCost(station, level) : 0
  const smashed = (state.smashed ?? []).includes(station.id)
  const working = state.activeJob?.stationId === station.id
  const here = ctl.posted === station.id
  const pct = working ? Math.round(jobProgress(state, now) * 100) : 0
  const upcoming = nextFurni(zoneById(station.id), level)
  const goods = state.goods?.length ?? 0
  const order = currentOrder(state.stations, state.ordersDone, state.orderRound ?? 0)
  const orderHave = order ? Math.min(order.count, state.orderHave ?? 0) : 0
  const goal = studioGoal(state)
  const crewHere = OPERATOR_ROSTER.filter((op) => op.stationId === station.id)
  const product: ReactNode = station.id === "envios"
    ? <><PixelIcon name="box" size={14} /><b>{goods}/{SHELF_LIMIT}</b> en el estante · vale <PixelIcon name="coin" size={14} /><b>{fmt(shelfValue(state.goods ?? []))}</b></>
    : PRODUCERS.has(station.id) && open
      ? <><PixelIcon name="box" size={14} />Hace <b>{productName(station.id, level)}</b> · va al estante de Envíos</>
      : open && station.id === "cocina"
        ? <><PixelIcon name="coin" size={14} />Equipo bien comido: ventas <b>+{Math.round(kitchenBoost(level) * 100)} %</b></>
        : open && station.id === "sala"
          ? <><PixelIcon name="person" size={14} />Cada visita deja <PixelIcon name="coin" size={14} /><b>{fmt(salaTip(state, meta))}</b> de propina</>
          : open && station.id === "seguridad"
            ? <><PixelIcon name="rat" size={14} />La rata tarda <b>{secs(ratWarnMs(state, RAID_WALK_MS))}</b> en llegar: tiempo para tocarla</>
            : open ? station.kicker : ""

  const plan = (() => {
    if (!open || maxed || smashed) return null
    const room = station.maxLevel - level
    const want = buyMode === "max" ? room : Math.min(buyMode, room)
    let n = 0
    let total = 0
    while (n < want) {
      const c = levelCost(station, level + n)
      if (buyMode === "max" && state.currency < total + c) break
      total += c
      n++
    }
    if (n === 0) {
      n = 1
      total = cost
    }
    const to = level + n
    type Gain = { icon: IconName; label: string; from?: string; to: string }
    const gains: Gain[] = []
    const d0 = jobDuration(IDLE_CONFIG, station.id, level)
    const d1 = jobDuration(IDLE_CONFIG, station.id, to)
    const support = !PRODUCERS.has(station.id) && station.id !== "envios"
    const r0 = PRODUCERS.has(station.id) ? stationRate(state, meta, station.id, level) : 0
    const r1 = PRODUCERS.has(station.id) ? stationRate(state, meta, station.id, to) : 0
    if (r1 > r0) gains.push({ icon: "coin", label: "A tope/min", from: fmt(r0), to: fmt(r1) })
    // en los que fabrican, el ritmo ya incluye el tiempo; si no sube, lo que cuenta es el siguiente hito
    else if (!PRODUCERS.has(station.id) && d1 < d0 && !support) gains.push({ icon: "bolt", label: "Tiempo", from: secs(d0), to: secs(d1) })
    if (PRODUCERS.has(station.id) && stationMultiplier(to) > stationMultiplier(level)) gains.push({ icon: "coin", label: "Ventas", from: `×${stationMultiplier(level)}`, to: `×${stationMultiplier(to)}` })
    if (PRODUCERS.has(station.id) && productName(station.id, level) !== productName(station.id, to)) gains.push({ icon: "box", label: "Hace", from: productName(station.id, level), to: productName(station.id, to) })
    const furni = zoneById(station.id)?.furni.filter((f) => f.lv > level && f.lv <= to).pop()
    if (station.id === "cocina") gains.push({ icon: "coin", label: "Ventas", from: `+${Math.round(kitchenBoost(level) * 100)} %`, to: `+${Math.round(kitchenBoost(to) * 100)} %` })
    if (station.id === "sala") {
      const next = { ...state, stations: { ...state.stations, sala: { ...state.stations.sala!, level: to } } }
      gains.push({ icon: "person", label: "Propina", from: fmt(salaTip(state, meta)), to: fmt(salaTip(next, meta)) })
    }
    if (station.id === "seguridad") {
      const next = { ...state, stations: { ...state.stations, seguridad: { ...state.stations.seguridad!, level: to } } }
      gains.push({ icon: "clock", label: "Aviso rata", from: secs(ratWarnMs(state, RAID_WALK_MS)), to: secs(ratWarnMs(next, RAID_WALK_MS)) })
    }
    if (furni) gains.push({ icon: "sofa", label: "Nuevo:", to: furni.label })
    return { n, total, to, gains }
  })()
  // los ×2 solo cuentan en los puestos que fabrican
  const milestone = open && PRODUCERS.has(station.id) ? nextMilestone(level) : null
  // media de los últimos 3 minutos: así el «+X/min» no da saltos
  const rateSpan = Math.min(3, Math.max(1, (performance.now() - (earned.current[0]?.t ?? performance.now())) / 60_000))
  const rate = Math.round(earned.current.reduce((sum, e) => sum + e.n, 0) / rateSpan)
  const logros = logroViews(meta, state)
  const claimable = (meta.ask?.state === "done" ? 1 : 0) + meta.daily.tasks.filter((t) => !t.claimed && t.done >= t.target).length + logros.filter((l) => l.done && !l.claimed).length
  const pieces = allPieces()
  const guide = guideStep(state, meta, selected)
  // con un aviso a pantalla completa (o la guía) abierto no llegan ratas ni fans VIP
  const firstSteps = !!guide && guide.step < 4
  calm.current = !!welcome || tourAsk || firstSteps

  const sharePhoto = async () => {
    const view = document.querySelector<HTMLCanvasElement>(".hs-canvas")
    if (!view) return
    const opened = IDLE_CONFIG.stations.filter((st) => state.stations[st.id]?.unlocked).length
    const card = drawPostcard(view, {
      title: meta.tours ? `De gira · ${venueFor(meta.tours).name}` : "Mi estudio DANZ",
      lines: [
        [`Nv ${state.stations.music?.level ?? 0}`, "Música"],
        [`${opened}`, "Espacios"],
        [`${meta.collection.length}/${pieces.length}`, "Piezas"],
      ],
    })
    const done = await sharePostcard(card)
    if (done === "saved") say({ kind: "good", icon: "star", title: "Foto guardada", sub: "Súbela a stories o mándala a quien quieras" })
  }

  // mantener pulsado Mejorar compra nivel a nivel: arranca a los 400 ms y acelera de 120 a 60 ms
  const stopHold = () => {
    window.clearTimeout(holdTimer.current)
    holdTimer.current = 0
  }
  const startHold = () => {
    stopHold()
    held.current = false
    let step = 0
    const tick = (wait: number) => {
      holdTimer.current = window.setTimeout(() => {
        held.current = true
        if (!buyRef.current(1, step++)) return stopHold()
        tick(Math.max(60, wait - 12))
      }, wait)
    }
    tick(400)
  }
  // Abrir un espacio es lo más grande que pasa en el juego: cartel, la cámara va allí y confeti en tres tandas
  openingRef.current = (id, name, sub) => {
    const canvas = document.querySelector<HTMLCanvasElement>(".hs-canvas")
    if (canvas) ctl.lookAt(id, canvas.clientWidth, canvas.clientHeight)
    setParty({ big: name.toUpperCase(), title: "Espacio nuevo abierto", sub })
    for (let i = 0; i < (ctl.reducedMotion ? 1 : 3); i++) window.setTimeout(() => ctl.particles.confetti(id), i * 420)
    if (!ctl.reducedMotion) setFlash((v) => v + 1)
    if (soundRef.current) SOUND.fanfare()
    buzz(60)
    window.setTimeout(() => setParty(null), 3600)
  }
  const buy = (count = plan?.n ?? 0, pitch = 0) => {
    if (!plan || count <= 0) return 0
    const from = stateRef.current.stations[station.id]?.level ?? level
    let current = stateRef.current
    let bought = 0
    for (let i = 0; i < count; i++) {
      const result = levelUp(current, IDLE_CONFIG, station.id)
      if (result.error) {
        if (bought === 0) say(result.error)
        break
      }
      current = result.state
      bought++
      if (!apply(result, performance.now())) break
    }
    if (!bought) return 0
    const reached = from + bought
    blip(soundRef.current, 990 * Math.pow(2, Math.min(pitch, 12) / 12), 0.16)
    ctl.bump(station.id)
    buzz(20)
    ctl.float(`Nv ${reached}`, station.id, "#6ad7ff")
    ctl.particles.confetti(station.id)
    updateMeta((m) => progressDaily(m, "upgrade", bought))
    const hired = OPERATOR_ROSTER.find((op) => op.stationId === station.id && op.at > from && op.at <= reached)
    if (PRODUCERS.has(station.id) && stationMultiplier(reached) > stationMultiplier(from)) {
      const hit = [10, 25, 50].filter((at) => at > from && at <= reached).pop()
      if (!ctl.reducedMotion) setFlash((v) => v + 1)
      setParty({ big: "×2", title: `${station.name} · Nv ${hit}`, sub: "Todo lo que hace vende el doble" })
      if (soundRef.current) SOUND.fanfare()
      buzz(60)
      window.setTimeout(() => setParty(null), 3200)
      updateMeta((m) => ({ ...m, celebrated: { ...m.celebrated, [station.id]: hit ?? reached } }))
      if (hit) {
        const won = earnSouvenir(metaRef.current, hit)
        if (won.souvenir) {
          updateMeta(() => won.meta)
          const souvenir = won.souvenir
          window.setTimeout(() => say({ kind: "good", icon: souvenir.icon, title: `Recuerdo de ${souvenir.venue}: ${souvenir.name}`, sub: "Lo tienes en Estudio · Recuerdos de gira" }), 3400)
        }
      }
    } else if (hired) {
      setParty({
        big: hired.name,
        title: hired.role === "pack" ? "Llega a Envíos" : `Se une a ${station.name}`,
        sub: hired.role === "pack" ? "Empaqueta y cobra solo cuando hay género" : "Sigue trabajando cuando tú te vas",
      })
      if (soundRef.current) SOUND.fanfare()
      buzz(40)
      window.setTimeout(() => setParty(null), 3200)
    }
    const arrived = zoneById(station.id)?.furni.filter((f) => f.lv > from && f.lv <= reached).pop()
    if (performance.now() - openedAt.current > 1500) say({ kind: "good", icon: "up", title: `${station.name} Nv ${reached}`, sub: arrived ? `Nuevo: ${arrived.label}` : undefined })
    return bought
  }
  buyRef.current = buy


  const claim = (id: string) => {
    const { meta: next, reward } = claimTask(metaRef.current, id)
    if (!reward) return
    updateMeta(() => next)
    addLoops(reward, "envios")
    say({ kind: "good", icon: "check", title: "Tarea cumplida", sub: `+${fmt(reward)} Loops` })
  }

  const claimA = () => {
    const { meta: next, reward } = claimAsk(metaRef.current)
    if (!reward) return
    updateMeta(() => next)
    addLoops(reward, "envios")
    if (soundRef.current) SOUND.fanfare()
    say({ kind: "good", icon: "gift", title: `Pedido de ${next.ask?.who ?? "el equipo"} cumplido`, sub: `+${fmt(reward)} Loops` })
  }

  const claimL = (id: string) => {
    const { meta: next, reward } = claimLogro(metaRef.current, stateRef.current, id)
    if (!reward) return
    updateMeta(() => next)
    addLoops(reward, "envios")
    if (soundRef.current) SOUND.fanfare()
    const logro = LOGROS.find((l) => l.id === id)
    say({ kind: "good", icon: "trophy", title: `Logro: ${logro?.label ?? ""}`, sub: `+${fmt(reward)} Loops` })
  }

  const takeVip = () => {
    vipUntil.current = performance.now() + 60_000
    setVipOffer(null)
    setVipLeft(60)
    if (soundRef.current) SOUND.fanfare()
    buzz(30)
    updateMeta((m) => ({ ...m, stats: { ...m.stats, vip: m.stats.vip + 1 } }))
    say({ kind: "good", icon: "star", title: "¡Fan VIP!", sub: "Todo vende ×2 durante 1 minuto" })
  }

  const placeDeco = (spotId: string, itemId: string | null) => {
    const item = itemId ? decoItem(itemId) : null
    if (item && stateRef.current.currency < item.cost) return
    if (item) {
      const paid = { ...stateRef.current, currency: stateRef.current.currency - item.cost }
      stateRef.current = paid
      setState(paid)
      save(paid, performance.now())
    }
    updateMeta((m) => {
      const deco = { ...m.deco }
      if (item) deco[spotId] = item.id
      else delete deco[spotId]
      return { ...m, deco }
    })
    setDecoSpotId(null)
    const spot = decoSpots().find((sp) => sp.id === spotId)
    if (item && spot) {
      setSheet(null)
      setSelected(spot.zoneId)
      const canvas = document.querySelector<HTMLCanvasElement>(".hs-canvas")
      if (canvas) ctl.lookAt(spot.zoneId, canvas.clientWidth, canvas.clientHeight)
      ctl.particles.confetti(spot.zoneId)
      blip(soundRef.current, 760, 0.12)
      say({ kind: "good", icon: "sofa", title: `Adorno puesto: ${item.name}`, sub: stationById(IDLE_CONFIG, spot.zoneId)?.name })
    }
  }

  const goTour = () => {
    const base = createInitialState()
    const fresh = recomputeUnlocks({ ...base, stations: { ...base.stations, music: { ...base.stations.music!, level: tourStartLevel(metaRef.current.tours + 1) } } })
    earned.current = []
    stateRef.current = fresh
    setState(fresh)
    save(fresh, performance.now())
    updateMeta((m) => ({ ...m, tours: m.tours + 1 }))
    setTourAsk(false)
    setSheet(null)
    setSelected("music")
    if (soundRef.current) SOUND.fanfare()
    const venue = venueFor(metaRef.current.tours)
    setParty({ big: `×${String(tourMultiplier(metaRef.current.tours)).replace(".", ",")}`, title: `De gira: ${venue.name}`, sub: venue.rule })
    window.setTimeout(() => setParty(null), 3600)
  }

  return (
    <Fullscreen>
      <div className="hs-game">
        <StudioView ctl={ctl} />
        {flash ? <i key={flash} className="hs-flash" aria-hidden="true" /> : null}

        <header className="hs-hud">
          <button type="button" className="hs-icon" onClick={exit} aria-label="Salir del estudio">←</button>
          <div className="hs-brand">
            <img src="/idle/danz-flower.svg" alt="" width="22" height="22" />
            <span>IDLE STUDIO</span>
          </div>
          <div
            className="hs-stat hs-stat-tap"
            role="button"
            tabIndex={0}
            aria-label={`${state.currency} Loops. Toca para ver cuánto ganas`}
            onClick={() => {
              const top = [...PRODUCERS].reduce((sum, id) => sum + (state.stations[id]?.unlocked ? stationRate(state, meta, id, state.stations[id]!.level) : 0), 0)
              say({ kind: "good", icon: "coin", title: `Ahora: +${fmt(rate)}/min (media de 3 min)`, sub: `A tope, con todos los puestos trabajando: ${fmt(top)}/min. Fuera: ${fmt(offlineRate(state, meta) * 60)}/h` })
            }}
          >
            {finde && (
              <span className="hs-finde-chip" role="status" aria-label={`Finde DANZ: todo vende un ${Math.round(findeBoost(meta, new Date()) * 100)} % más hasta el domingo por la noche`}>
                FINDE ×{(1 + findeBoost(meta, new Date())).toFixed(1).replace(".", ",")}
              </span>
            )}
            <i className="hs-coin" aria-hidden="true" />
            <span className="hs-stat-text"><strong ref={(el) => { coinRef.current = el }}>{fmt(shown)}</strong><span className={`hs-stat-label ${rate > 0 ? "is-rate" : ""}`}>{rate > 0 ? `+${fmt(rate)}/min` : "LOOPS"}</span></span>
          </div>
          <div className={`hs-stat ${goods >= SHELF_LIMIT ? "is-full" : ""}`} aria-label={`Estante ${goods} de ${SHELF_LIMIT}`}>
            <i className="hs-box" aria-hidden="true" />
            <span className="hs-stat-text"><strong>{goods}<small>/{SHELF_LIMIT}</small></strong><span className="hs-stat-label">ESTANTE</span></span>
            {meta.tours % VENUES.length ? <span className="hs-finde-chip hs-venue-chip" style={{ background: venueFor(meta.tours).stripe }} role="status" aria-label={`${venueFor(meta.tours).name}: ${venueFor(meta.tours).rule}`}>{venueFor(meta.tours).name.toUpperCase()}</span> : null}
          </div>
          <button type="button" className="hs-icon" onClick={() => setSoundOn((v) => !v)} aria-pressed={soundOn} aria-label={soundOn ? "Quitar sonido" : "Poner sonido"}>{soundOn ? "♪" : "×"}</button>
        </header>

        <button
          type="button"
          className={`hs-goal ${goalCompact && !guide ? "is-compact" : ""} ${sheet ? "is-hidden" : ""}`}
          aria-label={`Objetivo: ${goal.title}. ${goal.detail}`}
          onClick={() => {
            if (goalCompact && !guide) {
              setGoalCompact(false)
              return
            }
            if (goal.kind === "tour") {
              setTourAsk(true)
              return
            }
            setSelected(goal.zoneId)
            setCard(true)
            const canvas = document.querySelector<HTMLCanvasElement>(".hs-canvas")
            if (canvas) ctl.lookAt(goal.zoneId, canvas.clientWidth, canvas.clientHeight)
          }}
        >
          <span className={`hs-goal-ic is-${goal.kind}`}><PixelIcon name={GOAL_ICON[goal.kind]} size={24} /></span>
          <span className="hs-goal-main">
            <span className="hs-goal-kicker">SIGUIENTE PASO</span>
            <strong>{goal.title}</strong>
            <em>{goal.detail}</em>
            {goal.need ? (
              <span className="hs-goal-prog">
                <i className="hs-goal-bar"><b style={{ width: `${Math.min(100, Math.round(((goal.have ?? 0) / goal.need) * 100))}%` }} /></i>
                <span>{goal.unit === "nv" ? `Nv ${goal.have ?? 0}/${goal.need}` : `${fmt(goal.have ?? 0)}/${fmt(goal.need)}`}</span>
              </span>
            ) : null}
          </span>
          {order && (
            <span className={`hs-goal-order ${orderHave >= order.count ? "is-ready" : ""}`}>
              <PixelIcon name="gift" size={16} />
              <span className="hs-goal-order-t">Encargo</span>
              <span className="hs-goal-order-n">{orderHave}/{order.count} {order.product}</span>
              <span className="hs-goal-order-r"><PixelIcon name="coin" size={12} />{fmt(order.reward)}</span>
            </span>
          )}
        </button>

        {sheet || welcome || tourAsk ? null : vipLeft > 0 ? (
          <div className="hs-vip is-on" role="status" aria-label={`Ventas por dos, quedan ${vipLeft} segundos`}>
            <PixelIcon name="star" size={22} /><b>×2</b><small>{vipLeft} s</small>
          </div>
        ) : vipOffer ? (
          <button type="button" className="hs-vip" onClick={takeVip} aria-label="Fan VIP: tócalo y todo vende por dos un minuto">
            <PixelIcon name="star" size={26} /><b>VIP</b><small>tócame</small>
          </button>
        ) : null}
        <div className="hs-zoom">
          <button type="button" onClick={() => ctl.zoomBy(1)} aria-label="Acercar">+</button>
          <button type="button" onClick={() => ctl.zoomBy(-1)} aria-label="Alejar">−</button>
          <button type="button" onClick={() => ctl.recenter()} aria-label="Centrar en mi personaje">◎</button>
        </div>

        <div className="hs-bottom">
        {(() => {
          const n = notice ?? (warning ? noteFrom(warning) : null)
          if (!n || (party && !sheet && n.kind === "good") || (firstSteps && !sheet && n.kind !== "rat")) return null
          return (
            <p key={n.title + (n.sub ?? "")} className={`hs-toast is-${n.kind}`} role="status" aria-live="polite">
              <span className="hs-toast-ic"><PixelIcon name={n.icon} size={22} /></span>
              <span className="hs-toast-tx"><strong>{n.title}</strong>{n.sub ? <small>{n.sub}</small> : null}</span>
            </p>
          )
        })()}
        <section className={`hs-card ${card ? "" : "is-folded"}`} aria-label={`Puesto ${station.name}`}>
          <button type="button" className="hs-card-grip" onClick={() => setCard((v) => !v)} aria-label={card ? "Plegar" : "Desplegar"}>
            <span />
          </button>
          <div className="hs-card-head">
            <div>
              <span className="hs-kicker">{station.kicker}</span>
              <h2>{station.name}{open && <small> Nv {level}{maxed ? " · MÁX" : `/${station.maxLevel}`}</small>}</h2>
            </div>
            {!card && plan && (
              <button type="button" className="hs-minibuy" disabled={state.currency < plan.total} onClick={() => buy()} aria-label={`Mejorar a Nv ${plan.to} por ${plan.total} Loops`}>
                <PixelIcon name="up" size={14} /><PixelIcon name="coin" size={14} />{fmt(plan.total)}
              </button>
            )}
            {open && !smashed && (
              <button type="button" className={`hs-work ${here ? "is-here" : ""}`} onClick={() => ctl.goWork(station.id)}>
                {!NEEDS_SEAT.has(station.id)
                  ? (here ? "Estás aquí" : `Ir a ${station.name}`)
                  : here ? (working ? `${station.job.verb}… ${pct}%` : "En tu puesto") : `Ir a ${station.job.verb.toLowerCase()}`}
              </button>
            )}
          </div>
          {card && (
            <div className="hs-card-body">
              {!open && <p className="hs-lock"><PixelIcon name="lock" size={16} />{noteFrom(unlockHint(IDLE_CONFIG, station)).sub ?? unlockHint(IDLE_CONFIG, station)}</p>}
              {open && (
                <>
                  <p className="hs-summary hs-product">{product}</p>
                  {working && <div className="hs-bar"><i style={{ width: `${pct}%` }} /></div>}
                  {smashed ? (
                    <button type="button" className="hs-buy is-repair" disabled={state.currency < 20} onClick={() => { if (apply(repairStation(stateRef.current, station.id), performance.now())) say({ kind: "good", icon: "wrench", title: `${station.name} arreglado` }) }}>
                      <PixelIcon name="wrench" size={18} /> Arreglar · <PixelIcon name="coin" size={16} /> 20
                    </button>
                  ) : plan ? (
                    <>
                      <button
                        type="button"
                        className="hs-buy"
                        disabled={state.currency < plan.total}
                        onClick={() => {
                          // si acabas de mantener pulsado, ese toque ya compró
                          if (held.current) held.current = false
                          else buy()
                        }}
                        onPointerDown={startHold}
                        onPointerUp={stopHold}
                        onPointerLeave={stopHold}
                        onPointerCancel={stopHold}
                        onContextMenu={(e) => e.preventDefault()}
                      >
                        <span className="hs-buy-l"><small>MEJORAR</small>Nv {level} → {plan.to}</span>
                        <strong><PixelIcon name="coin" size={18} />{fmt(plan.total)}{state.currency < plan.total ? <small>faltan {fmt(plan.total - state.currency)}</small> : null}</strong>
                      </button>
                      {plan.gains.length ? (
                        <ul className="hs-gains" aria-label="Qué ganas">
                          {plan.gains.map((g) => (
                            <li key={g.icon + g.to}><PixelIcon name={g.icon} size={14} /><span>{g.label}</span>{g.from ? <><s>{g.from}</s><span aria-hidden="true">→</span></> : null}<b>{g.to}</b></li>
                          ))}
                        </ul>
                      ) : null}
                      <div className="hs-buymode" role="group" aria-label="Cuántos niveles">
                        {([1, 10, "max"] as BuyMode[]).map((mode) => (
                          <button key={String(mode)} type="button" className={buyMode === mode ? "is-on" : ""} onClick={() => setBuyMode(mode)}>
                            {mode === "max" ? "Máx" : `×${mode}`}
                          </button>
                        ))}
                        {milestone ? (() => {
                          const prev = [0, 10, 25, 50].filter((at) => at < milestone).pop() ?? 0
                          const fill = Math.round(((level - prev) / (milestone - prev)) * 100)
                          return (
                            <span className="hs-mile" title={`Ventas ×${stationMultiplier(milestone)} al Nv ${milestone}`}>
                              <i><b style={{ width: `${fill}%` }} /></i>
                              <em>×{stationMultiplier(milestone)}</em><small>faltan {milestone - level}</small>
                            </span>
                          )
                        })() : PRODUCERS.has(station.id) ? <span className="hs-mile is-max"><em>×{stationMultiplier(level)}</em><small>ventas</small></span> : null}
                      </div>
                    </>
                  ) : null}
                  {(() => {
                    const op = crewHere.find((item) => level < item.at)
                    const chips: { icon: IconName; lv: number; text: string }[] = []
                    if (upcoming && upcoming.lv > (plan?.to ?? level) ) chips.push({ icon: "sofa", lv: upcoming.lv, text: upcoming.label })
                    if (op) chips.push({ icon: "person", lv: op.at, text: `entra ${op.name}` })
                    chips.sort((x, y) => x.lv - y.lv).splice(1)
                    return chips.length ? (
                      <ul className="hs-next" aria-label="Próximamente">
                        {chips.map((c) => <li key={c.icon}><PixelIcon name={c.icon} size={14} /><b>Nv {c.lv}</b>{c.text}</li>)}
                      </ul>
                    ) : null
                  })()}
                </>
              )}
            </div>
          )}
        </section>
        </div>

        <nav className="hs-tabs" aria-label="Menú del estudio">
          <button type="button" className={sheet === "puestos" ? "is-on" : ""} onClick={() => setSheet(sheet === "puestos" ? null : "puestos")}><PixelIcon name="up" size={14} />Puestos</button>
          <button type="button" className={sheet === "tareas" ? "is-on" : ""} onClick={() => setSheet(sheet === "tareas" ? null : "tareas")}>
            <PixelIcon name="check" size={14} />Tareas{claimable ? <b className="hs-badge">{claimable}</b> : null}
          </button>
          <button type="button" className={sheet === "mono" ? "is-on" : ""} onClick={() => setSheet(sheet === "mono" ? null : "mono")}><PixelIcon name="shield" size={14} />Seguridad</button>
          <button type="button" className={sheet === "estudio" ? "is-on" : ""} onClick={() => setSheet(sheet === "estudio" ? null : "estudio")}><PixelIcon name="star" size={14} />Estudio</button>
          <button type="button" onClick={() => setCast("edit")}><PixelIcon name="person" size={14} />Tú</button>
        </nav>

        {sheet === "puestos" && (
          <div className="hs-sheet" role="dialog" aria-label="Puestos del estudio">
            <header><h3><PixelIcon name="up" size={20} />Puestos</h3><button type="button" className="hs-icon" onClick={() => setSheet(null)} aria-label="Cerrar">×</button></header>
            <ul className="hs-list">
              {IDLE_CONFIG.stations.map((item) => {
                const p = state.stations[item.id]
                const isOpen = Boolean(p?.unlocked)
                const busy = state.activeJob?.stationId === item.id || state.operatorJobs?.some((j) => j.stationId === item.id)
                const broken = (state.smashed ?? []).includes(item.id)
                const lv = p?.level ?? 0
                const top = lv >= item.maxLevel
                const price = isOpen && !top ? levelCost(item, lv) : 0
                const ready = isOpen && !top && !broken && state.currency >= price
                const icon: IconName = !isOpen ? "lock" : STATION_ICON[item.id] ?? "star"
                const badge: IconName | null = !isOpen ? null : broken ? "wrench" : ready ? "up" : busy ? "bolt" : null
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`${isOpen ? "" : "is-locked"} ${selected === item.id ? "is-on" : ""} ${goal.zoneId === item.id ? "is-goal" : ""}`}
                      onClick={() => {
                        setSelected(item.id)
                        setCard(true)
                        setSheet(null)
                        const canvas = document.querySelector<HTMLCanvasElement>(".hs-canvas")
                        if (canvas) ctl.lookAt(item.id, canvas.clientWidth, canvas.clientHeight)
                      }}
                    >
                      <span className={`hs-row-ic ${badge ? `is-${badge}` : ""}`}><PixelIcon name={icon} size={20} />{badge ? <i className="hs-row-badge"><PixelIcon name={badge} size={11} /></i> : null}</span>
                      <span className="hs-row-main">
                        <strong>{item.name}{isOpen ? <small> Nv {lv}/{item.maxLevel}</small> : null}</strong>
                        {isOpen ? (
                          <i className="hs-goal-bar"><b style={{ width: `${Math.round((lv / item.maxLevel) * 100)}%` }} /></i>
                        ) : (
                          <span>{noteFrom(unlockHint(IDLE_CONFIG, item)).sub ?? unlockHint(IDLE_CONFIG, item)}</span>
                        )}
                        {broken ? <span className="is-bad">Roto · arreglar 20</span> : busy ? <span className="is-busy">Trabajando</span> : isOpen && PRODUCERS.has(item.id) ? <span className="hs-row-rate"><PixelIcon name="coin" size={11} />{fmt(stationRate(state, meta, item.id, lv))}/min a tope{(() => { const at = nextMilestone(lv); return at && at - lv <= 3 ? <em className="hs-row-mile">×2 en {at - lv} {at - lv === 1 ? "nivel" : "niveles"}</em> : null })()}</span> : null}
                      </span>
                      {isOpen ? <span className={`hs-row-cost ${ready ? "is-ready" : ""}`}>{top ? "MÁX" : <><PixelIcon name="coin" size={13} />{fmt(price)}</>}</span> : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {sheet === "mono" && (
          <div className="hs-sheet" role="dialog" aria-label="Seguridad">
            <header><h3><PixelIcon name="shield" size={20} />Seguridad</h3><button type="button" className="hs-icon" onClick={() => setSheet(null)} aria-label="Cerrar">×</button></header>
            {!state.stations.seguridad?.unlocked ? (
              <p className="hs-summary hs-product"><PixelIcon name="rat" size={16} />Toca la rata antes de que llegue a un puesto · <PixelIcon name="shield" size={16} />Mono llega con Música Nv 12</p>
            ) : (
              <>
                <p className="hs-summary hs-product"><PixelIcon name="shield" size={16} />Mono es el vigilante. Cada pieza le da +8 % de echar a la rata él solo (ahora {Math.round(Math.min(0.9, 0.35 + (state.gear ?? []).length * 0.08) * 100)} %) · ratas echadas: <b>{meta.ratsStopped}</b></p>
                <ul className="hs-gear">
                  {[...SECURITY_GEAR].sort((a, b) => a.cost - b.cost).map((item) => {
                    const owned = (state.gear ?? []).includes(item.id)
                    const cost = gearCost(state, item)
                    return (
                      <li key={item.id} className={owned ? "is-owned" : state.currency < cost ? "is-far" : ""}>
                        <img src={item.src} alt="" width="32" height="32" />
                        <span>{item.name}{owned ? <small>La lleva Mono</small> : state.currency < cost ? <small>faltan {fmt(cost - state.currency)}</small> : null}</span>
                        <button type="button" disabled={owned || state.currency < cost} onClick={() => { if (apply(buyGear(stateRef.current, item.id), performance.now())) say({ kind: "good", icon: "shield", title: `Mono estrena ${item.name.toLowerCase()}` }) }}>
                          {owned ? <PixelIcon name="check" size={16} /> : <><PixelIcon name="coin" size={14} />{fmt(cost)}</>}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
          </div>
        )}
        {sheet === "tareas" && (
          <div className="hs-sheet" role="dialog" aria-label="Tareas del día">
            <header><h3><PixelIcon name="check" size={20} />Tareas del día</h3><button type="button" className="hs-icon" onClick={() => setSheet(null)} aria-label="Cerrar">×</button></header>
            <p className="hs-summary hs-product"><PixelIcon name="clock" size={14} />Nuevas cada día a medianoche</p>
            <p className="hs-summary hs-product hs-away"><PixelIcon name="moon" size={14} />Fuera, el estudio junta <PixelIcon name="coin" size={13} /><b>{fmt(offlineRate(state, meta) * 60)}</b>/h · máx {offlineCapHours(state)} h</p>
            {(() => {
              const days = streakDays(meta, new Date())
              // lunes = 0 … viernes = 4, según las fechas guardadas de esta semana
              const visited = new Set(days ? meta.week.days.map((d) => (new Date(`${d}T12:00:00`).getDay() + 6) % 7) : [])
              return (
                <p className="hs-streak" aria-label={`Racha de la semana: ${days} de 5 días. El Finde venderá un ${Math.round(findeBoost(meta, new Date()) * 100)} % más`}>
                  <span className="hs-streak-dots" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <i key={i} className={`${visited.has(i) ? "is-on" : ""} ${(new Date().getDay() + 6) % 7 === i ? "is-today" : ""}`}>{"LMXJV"[i]}</i>)}</span>
                  <small>+10 % al Finde por cada día de lunes a viernes que entres. Ahora: <b>+{Math.round(findeBoost(meta, new Date()) * 100)} %</b></small>
                </p>
              )
            })()}
            {meta.ask && (() => {
              const ask = meta.ask
              const where = stationById(IDLE_CONFIG, ask.stationId)?.name ?? ask.stationId
              const left = Math.max(0, ask.until - Date.now())
              const mm = Math.floor(left / 60000)
              const ss = Math.floor((left % 60000) / 1000)
              return (
                <div className={`hs-ask is-${ask.state}`} role="group" aria-label={`Pedido de ${ask.who}`}>
                  <span className="hs-row-ic"><PixelIcon name="gift" size={20} /></span>
                  <div>
                    <small className="hs-ask-kicker">Pedido de {ask.who}</small>
                    <strong>{ask.target} piezas de {where}</strong>
                    {ask.state === "offer" && <small>Tienes {ASK_MINUTES} min desde que aceptas. Cuentan las que cobras en Envíos.</small>}
                    {ask.state === "active" && <><i className="hs-goal-bar"><b style={{ width: `${Math.round((ask.done / ask.target) * 100)}%` }} /></i><small>{ask.done}/{ask.target} · quedan {mm}:{String(ss).padStart(2, "0")}</small></>}
                    {ask.state === "failed" && <small>Se acabó el plazo. Mañana hay otro.</small>}
                    {ask.state === "claimed" && <small>Hecho. Mañana hay otro.</small>}
                    {ask.state === "done" && <small>¡Listo! Cóbralo.</small>}
                  </div>
                  {ask.state === "offer" && <button type="button" onClick={() => updateMeta((m) => acceptAsk(m, Date.now()))}>Aceptar</button>}
                  {(ask.state === "active" || ask.state === "done") && (
                    <button type="button" disabled={ask.state !== "done"} onClick={claimA}><PixelIcon name="coin" size={14} />{fmt(ask.reward)}</button>
                  )}
                  {(ask.state === "claimed" || ask.state === "failed") && <span className="hs-ask-end"><PixelIcon name={ask.state === "claimed" ? "check" : "clock"} size={16} /></span>}
                </div>
              )
            })()}
            <ul className="hs-tasks">
              {meta.daily.tasks.map((t) => (
                <li key={t.id} className={t.claimed ? "is-done" : ""}>
                  <span className="hs-row-ic"><PixelIcon name={TASK_ICON[t.kind]} size={18} /></span>
                  <div>
                    <strong>{t.label}</strong>
                    <i className="hs-goal-bar"><b style={{ width: `${Math.round((t.done / t.target) * 100)}%` }} /></i>
                    <small>{t.done}/{t.target}</small>
                  </div>
                  <button type="button" disabled={t.claimed || t.done < t.target} onClick={() => claim(t.id)}>
                    {t.claimed ? <PixelIcon name="check" size={16} /> : <><PixelIcon name="coin" size={14} />{fmt(t.reward)}</>}
                  </button>
                </li>
              ))}
            </ul>
            <h4 className="hs-sub">Logros · {logros.filter((l) => l.claimed).length}/{logros.length}</h4>
            <ul className="hs-tasks hs-logros">
              {[...logros]
                .sort((a, b) => Number(a.claimed) - Number(b.claimed) || Number(b.done) - Number(a.done))
                .map((l) => (
                  <li key={l.logro.id} className={l.claimed ? "is-done" : l.done ? "is-ready" : ""}>
                    <span className="hs-row-ic"><PixelIcon name={l.logro.icon} size={18} /></span>
                    <div>
                      <strong>{l.logro.label}</strong>
                      <i className="hs-goal-bar"><b style={{ width: `${Math.round((l.have / Math.max(1, l.target)) * 100)}%` }} /></i>
                      <small>{fmt(l.have)}/{fmt(l.target)}</small>
                    </div>
                    <button type="button" disabled={l.claimed || !l.done} onClick={() => claimL(l.logro.id)}>
                      {l.claimed ? <PixelIcon name="trophy" size={16} /> : <><PixelIcon name="coin" size={14} />{fmt(l.reward)}</>}
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        )}

        {sheet === "estudio" && (
          <div className="hs-sheet" role="dialog" aria-label="Tu estudio">
            <header><h3><PixelIcon name="star" size={20} />{meta.tours ? `De gira · ${venueFor(meta.tours).name}` : "Tu estudio"}</h3><button type="button" className="hs-icon" onClick={() => setSheet(null)} aria-label="Cerrar">×</button></header>
            {meta.tours ? <p className="hs-tour-rule" style={{ borderColor: venueFor(meta.tours).stripe }}><b>Regla del local</b>{venueFor(meta.tours).rule}</p> : null}
            <h4 className="hs-sub">Color de pared</h4>
            <div className="hs-walls" role="group" aria-label="Color de pared">
              {WALLS.map((w, i) => {
                const locked = i === GOLD_WALL && !tourRoute(meta).done
                return (
                  <button key={w.name} type="button" disabled={locked} className={`${meta.wall === i ? "is-on" : ""} ${locked ? "is-locked" : ""}`} style={{ background: `linear-gradient(90deg, ${w.left} 50%, ${w.right} 50%)` }} onClick={() => updateMeta((m) => ({ ...m, wall: i }))} aria-label={locked ? `${w.name}: completa la ruta de giras` : w.name} title={locked ? "Completa la ruta de giras" : w.name}>{locked ? <PixelIcon name="lock" size={14} /> : null}</button>
                )
              })}
            </div>
            <h4 className="hs-sub">Decorar · {Object.keys(meta.deco).length}/{decoSpots().length} rincones</h4>
            <div className="hs-deco-zones" role="group" aria-label="Espacio a decorar">
              {IDLE_CONFIG.stations.map((st) => ZONES.find((z) => z.id === st.id)).filter((z): z is (typeof ZONES)[number] => !!z && !!state.stations[z.id]?.unlocked).map((z) => (
                <button key={z.id} type="button" className={decoZone === z.id ? "is-on" : ""} onClick={() => { setDecoZone(z.id); setDecoSpotId(null) }}>{z.name}</button>
              ))}
            </div>
            <div className="hs-deco-spots">
              {decoSpots().filter((sp) => sp.zoneId === decoZone).map((sp, i) => {
                const item = decoItem(meta.deco[sp.id])
                return (
                  <button key={sp.id} type="button" className={`hs-deco-spot ${decoSpotId === sp.id ? "is-on" : ""}`} onClick={() => {
                    const next = decoSpotId === sp.id ? null : sp.id
                    setDecoSpotId(next)
                    const canvas = document.querySelector<HTMLCanvasElement>(".hs-canvas")
                    if (next && canvas) ctl.lookAt(sp.zoneId, canvas.clientWidth, canvas.clientHeight)
                  }}>
                    {item ? <img src={decoThumb(item)} alt="" /> : <span className="hs-deco-empty">+</span>}
                    <span><small>Rincón {i + 1}</small>{item ? item.name : "Vacío"}</span>
                  </button>
                )
              })}
            </div>
            {decoSpotId && (
              <ul className="hs-deco-shop" aria-label="Adornos">
                {DECO_ITEMS.map((item) => {
                  const here = meta.deco[decoSpotId] === item.id
                  return (
                    <li key={item.id}>
                      <img src={decoThumb(item)} alt="" />
                      <span>{item.name}</span>
                      {item.merch && <em className="hs-deco-merch">Merch real</em>}
                      <button type="button" disabled={here || state.currency < item.cost} onClick={() => placeDeco(decoSpotId, item.id)}>
                        {here ? <PixelIcon name="check" size={14} /> : <><PixelIcon name="coin" size={12} />{fmt(item.cost)}</>}
                      </button>
                    </li>
                  )
                })}
                {meta.deco[decoSpotId] ? (
                  <li className="hs-deco-clear"><button type="button" className="hs-ghost" onClick={() => placeDeco(decoSpotId, null)}>Quitar el adorno</button></li>
                ) : null}
              </ul>
            )}
            <h4 className="hs-sub">Colección · {meta.collection.length}/{pieces.length}</h4>
            <ul className="hs-collection">
              {pieces.map((piece) => {
                const got = meta.collection.includes(piece.name)
                return (
                  <li key={piece.stationId + piece.name} className={got ? "is-got" : ""} data-tier={piece.tier}>
                    <PixelIcon name={PIECE_ICON[piece.stationId] ?? "star"} size={26} className={`hs-px ${got ? "" : "is-ghost"}`} />
                    <span>{got ? piece.name : `Nv ${piece.level}`}</span>
                    <small>{stationById(IDLE_CONFIG, piece.stationId)?.name}</small>
                  </li>
                )
              })}
            </ul>
            {(() => {
              const route = tourRoute(meta)
              return (
                <>
                  <h4 className="hs-sub">{route.done ? "Gira completa" : "Ruta de giras"} · {route.stops.filter((x) => x.stamped).length}/{route.stops.length} locales</h4>
                  <ol className="hs-route" aria-label="Ruta de giras">
                    {route.stops.map((stop) => (
                      <li key={stop.name} className={stop.stamped ? "is-on" : ""} style={{ borderColor: stop.stamped ? stop.stripe : undefined }}>
                        <b style={{ color: stop.stamped ? stop.stripe : undefined }}>{stop.name}</b>
                        <span aria-label={`${stop.souvenirs} de 3 recuerdos`}>{[0, 1, 2].map((k) => <i key={k} className={k < stop.souvenirs ? "is-on" : ""} style={{ background: k < stop.souvenirs ? stop.stripe : undefined }} />)}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="hs-summary">{route.done ? "Pared de oro desbloqueada. Eres leyenda del circuito." : "Sella los 4 locales con sus 3 recuerdos y ganas la pared de oro."}</p>
                </>
              )
            })()}
            <h4 className="hs-sub">Recuerdos de gira · {meta.souvenirs.length}/{allSouvenirs().length}</h4>
            <p className="hs-summary">Uno por local al llegar a Nv 10, 25 y 50 en cualquier puesto. Sal de gira para cambiar de local.</p>
            <ul className="hs-collection">
              {allSouvenirs().map((item) => {
                const got = meta.souvenirs.includes(item.id)
                return (
                  <li key={item.id} className={got ? "is-got" : ""}>
                    <PixelIcon name={item.icon} size={26} className={`hs-px ${got ? "" : "is-ghost"}`} />
                    <span>{got ? item.name : `Nv ${SOUVENIR_LEVELS[Number(item.id.split(":")[1])] ?? "?"}`}</span>
                    <small>{item.venue}</small>
                  </li>
                )
              })}
            </ul>
            <button type="button" className="hs-share" onClick={sharePhoto}><PixelIcon name="star" size={16} />Compartir foto de tu estudio</button>
            <h4 className="hs-sub">Tu historial</h4>
            <ul className="hs-statgrid">
              {([
                ["box", "Piezas", meta.stats.make],
                ["coin", "Cajas", meta.stats.pack],
                ["up", "Mejoras", meta.stats.upgrade],
                ["rat", "Ratas fuera", meta.ratsStopped],
                ["person", "Propinas", meta.stats.tips],
                ["star", "Fans VIP", meta.stats.vip],
                ["trophy", "Giras", meta.tours],
                ["stamp", "Logros", meta.logros.length],
              ] as Array<[IconName, string, number]>).map(([icon, label, n]) => (
                <li key={label}><PixelIcon name={icon} size={16} /><b>{fmt(n)}</b><small>{label}</small></li>
              ))}
            </ul>
            <h4 className="hs-sub">Gira</h4>
            {canTour(state) ? (
              <button type="button" className="hs-buy" onClick={() => setTourAsk(true)}><span>Irse de gira a {venueFor(meta.tours + 1).name}<small>Empiezas de nuevo con ventas ×{String(tourMultiplier(meta.tours + 1)).replace(".", ",")}</small></span></button>
            ) : (
              <div className="hs-tour-prog">
                <p className="hs-summary hs-product"><PixelIcon name="trophy" size={14} />Con Música Nv {TOUR_LEVEL} te vas de gira: otro local y todo vende más · giras: <b>{meta.tours}</b></p>
                <i className="hs-goal-bar"><b style={{ width: `${Math.round(((state.stations.music?.level ?? 0) / TOUR_LEVEL) * 100)}%` }} /></i>
                <small>Música Nv {state.stations.music?.level ?? 0}/{TOUR_LEVEL}</small>
              </div>
            )}
            <h4 className="hs-sub">¿Algo falla?</h4>
            {report ? (
              <ReportBug
                context={`${venueFor(meta.tours).name} · ${fmt(state.currency)} Loops · ${IDLE_CONFIG.stations.filter((st) => state.stations[st.id]?.unlocked).map((st) => `${st.name} ${state.stations[st.id]?.level}`).join(", ")} · pantalla ${typeof window === "undefined" ? "" : `${window.innerWidth}×${window.innerHeight}`}`}
                onClose={() => setReport(false)}
              />
            ) : (
              <button type="button" className="hs-ghost hs-report-open" onClick={() => setReport(true)}><PixelIcon name="alert" size={16} /> Avisar de un fallo o mandar una idea</button>
            )}
          </div>
        )}

        {welcome && (() => {
          const cap = offlineCapHours(state)
          const envLv = state.stations.envios?.level ?? 1
          const nextCapLv = cap < 8 ? (Math.floor(envLv / 15) + 1) * 15 : null
          const h = Math.floor(welcome.minutes / 60)
          const away = h > 0 ? `${h} h ${welcome.minutes % 60} min` : `${welcome.minutes} min`
          const fill = Math.min(100, Math.round((welcome.minutes / (cap * 60)) * 100))
          return (
            <div className="hs-welcome" role="dialog" aria-label="Mientras no estabas">
              <div>
                <PixelIcon name="moon" size={40} className="hs-welcome-ic" />
                <span className="hs-kicker">HAS VUELTO</span>
                <h3>El estudio siguió currando</h3>
                <div className="hs-welcome-loot"><PixelIcon name="coin" size={34} /><strong>+{fmt(welcome.loops)}</strong></div>
                <div className="hs-welcome-time">
                  <span><PixelIcon name="clock" size={14} /> {away}</span>
                  <i><b style={{ width: `${fill}%` }} /></i>
                  <span>máx {cap} h</span>
                </div>
                {welcome.capped && nextCapLv ? (
                  <p className="hs-welcome-tip"><PixelIcon name="up" size={14} /> Envíos Nv {nextCapLv} → cuenta {cap + 1} h</p>
                ) : null}
                <button type="button" className="hs-go" onClick={() => { addLoops(welcome.loops, "envios"); setWelcome(null) }}>
                  Cobrar <PixelIcon name="coin" size={18} /> {fmt(welcome.loops)}
                </button>
              </div>
            </div>
          )
        })()}

        {tourAsk && canTour(state) && (() => {
          const next = venueFor(meta.tours + 1)
          const mult = String(tourMultiplier(meta.tours + 1)).replace(".", ",")
          return (
            <div className="hs-welcome hs-tourmodal" role="dialog" aria-label="Irse de gira">
              <div style={{ borderColor: next.stripe }}>
                <PixelIcon name="trophy" size={40} className="hs-welcome-ic" />
                <span className="hs-kicker">GIRA {meta.tours + 1}</span>
                <h3>Os vais a {next.name}</h3>
                <div className="hs-welcome-loot"><strong style={{ color: next.stripe }}>×{mult}</strong></div>
                <p>Ventas ×{String(tourMultiplier(meta.tours)).replace(".", ",")} → <b>×{mult}</b> para siempre: llegar otra vez a Música Nv 60 irá más rápido.</p>
                <p className="hs-tour-rule" style={{ borderColor: next.stripe }}><b>Regla del local</b>{next.rule}</p>
                <div className="hs-tour-lists">
                  <div>
                    <b><PixelIcon name="check" size={14} /> Te quedas</b>
                    <span>Colección · {meta.collection.length}</span>
                    <span>Logros · {meta.logros.length}</span>
                    <span>Tu look, la pared y la decoración</span>
                    <span>Música arranca en Nv {tourStartLevel(meta.tours + 1)} (Cocina abierta)</span>
                  </div>
                  <div>
                    <b><PixelIcon name="clock" size={14} /> Empieza de cero</b>
                    <span>Loops · {fmt(state.currency)}</span>
                    <span>Niveles de los puestos</span>
                    <span>Estante y encargos</span>
                  </div>
                </div>
                <button type="button" className="hs-go" onClick={goTour}>Nos vamos de gira</button>
                <button type="button" className="hs-ghost" onClick={() => setTourAsk(false)}>Todavía no</button>
              </div>
            </div>
          )
        })()}

        {guide && !sheet && !welcome && !party && <Guide guide={guide} onSkip={() => updateMeta((m) => ({ ...m, guided: true }))} />}

        {party && !sheet && (
          <div className="hs-party" role="status">
            <b>{party.big}</b>
            <strong>{party.title}</strong>
            <small>{party.sub}</small>
          </div>
        )}

        <div className="hs-coins" aria-hidden="true">
          {coins.map((c) => {
            const box = coinRef.current?.getBoundingClientRect()
            const tx = box ? box.left - 14 : 0
            const ty = box ? box.top + 6 : 0
            return <i key={c.id} className="hs-flycoin" style={{ left: c.x, top: c.y, ["--tx" as string]: `${tx - c.x}px`, ["--ty" as string]: `${ty - c.y}px` }} />
          })}
        </div>

        <p className="hs-disclaimer">{IDLE_CONFIG.currency.disclaimer}</p>
      </div>
    </Fullscreen>
  )
}
