import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { DEFAULT_STORAGE_KEY, progressReport, type DanzIdleStudioProps } from "./contract.ts"
import { CUTS, DEFAULT_LOOK, HAIRS, loadLook, saveLook, SKINS, type DollLook } from "./doll-look.ts"
import { IDLE_CONFIG, stationById } from "./idle-config.ts"
import { DANZFLOR, euros, florByTitle, refreshDanzFlor, type FlorPiece } from "./danzflor.ts"
import { hostLine, quipFor } from "./crew.ts"
<<<<<<< HEAD
import { currentOrder } from "./orders.ts"
import { PACK_SIZE, PRODUCERS, SHELF_LIMIT, OPERATOR_ROSTER, productName, productValue, shelfValue, unlockedOperators } from "./products.ts"
=======
import CollectionBook from "./CollectionBook.tsx"
import { fashionSheet } from "./fashion-look.ts"
import { musicSeen, musicSheet, musicSoon } from "./music-look.ts"
import { cocinaSheet } from "./cocina-look.ts"
import { printSheet } from "./print-look.ts"
import { selloSheet } from "./sello-look.ts"
import { salaSheet } from "./sala-look.ts"
import { videoSheet } from "./video-look.ts"
import { fashionProduct, printProduct, PRODUCERS, productName, productTier, shelfValue, unlockedOperators } from "./products.ts"
>>>>>>> origin/feature/arcade-arte-movimiento
import { CAST_KEY, TEES } from "./tees.ts"
import {
  applyRaid,
  buyGear,
  createInitialState,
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
import { loadIdle, saveIdle } from "./idle-storage.ts"
<<<<<<< HEAD
import { loadFurni, speedFactor, stationHome } from "./habbo-room.ts"
import { avatarSprite, specForName, specFromLook, TEE_COLORS, type Dir } from "./studio/avatar.ts"
import { StudioController, type CrewDraw } from "./studio/controller.ts"
import { nextFurni, zoneById, ZONES } from "./studio/layout.ts"
import { StudioView } from "./studio/StudioView.tsx"
import { nextDoor, studioGoal, type StudioGoal } from "./studio/goal.ts"
import {
  allPieces,
  canTour,
  claimTask,
  collect,
  freshDaily,
  loadMeta,
  nextMilestone,
  offlineCapHours,
  offlineEarnings,
  packBonus,
  guideStep,
  claimLogro,
  LOGROS,
  logroViews,
  kitchenBoost,
  ratWarnMs,
  salaTip,
  progressDaily,
  raidDelay,
  ratReward,
  saveMeta,
  stationMultiplier,
  TOUR_LEVEL,
  tourMultiplier,
  venueFor,
  WALLS,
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
const TASK_ICON: Record<string, IconName> = { make: "box", pack: "gift", rat: "rat", upgrade: "up" }
const thumbs = new Map<string, string>()
/** Miniatura del adorno a partir de su sprite. */
function decoThumb(item: DecoItem): string {
  const hit = thumbs.get(item.id)
  if (hit) return hit
  if (typeof document === "undefined") return ""
  const src = furniSprite(item.kind, 1, 1, item.tint, 0).canvas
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
        const w = x1 - x0 + 1, h = y1 - y0 + 1, side = Math.max(w, h) + 4
        const out = document.createElement("canvas")
        out.width = side; out.height = side
        const o = out.getContext("2d")
        if (o) {
          o.imageSmoothingEnabled = false
          o.drawImage(src, x0, y0, w, h, Math.floor((side - w) / 2), Math.floor((side - h) / 2), w, h)
          url = out.toDataURL()
        }
      }
=======
import { SPAWN, SEATS, StudioMap, canWalk } from "./studio-map.tsx"
import { TH, CATALOG, DEFAULT_LOADOUT, FLOOR_COLORS, FLOOR_NAMES, WALL_COLORS, WALL_NAMES, anchorOf, defaultRoomStyle, findPath, frontOf, loadFurni, loadRoomStyle, postAt, roomAt, saveFurni, saveRoomStyle, setClosedRooms, speedFactor, stationHome, tileAt, walkable, type Loadout, type RoomId, type RoomStyle, type Tile } from "./habbo-room.ts"
import "./danz-idle.css"

let sharedAudio: AudioContext | null = null

function blip(enabled: boolean, frequency: number) {
  if (!enabled || typeof window === "undefined") return
  const Ctx =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return
  const audio = sharedAudio ?? new Ctx()
  sharedAudio = audio
  if (audio.state === "suspended") void audio.resume()
  const oscillator = audio.createOscillator()
  const gain = audio.createGain()
  oscillator.type = "square"
  oscillator.frequency.value = frequency
  gain.gain.value = 0.035
  oscillator.connect(gain)
  gain.connect(audio.destination)
  oscillator.start()
  const end = audio.currentTime + 0.12
  gain.gain.exponentialRampToValueAtTime(0.0001, end)
  oscillator.stop(end)
}

function commitSideEffects(
  result: EngineResult,
  now: number,
  storageKey: string,
  canSave: boolean,
  onProgress?: (event: IdleProgressEvent) => void,
  player?: IdlePlayer | null,
) {
  for (const milestone of result.newMilestones) {
    onProgress?.(progressReport(milestone, player))
  }
  if (!canSave) return { ok: true as const }
  return saveIdle(localStorage, storageKey, pauseJob(result.state, now))
}

export default function DanzIdleStudio({
  onExit,
  storageKey = DEFAULT_STORAGE_KEY,
  onProgress,
  player = null,
}: DanzIdleStudioProps) {
  const [ready, setReady] = useState(true)
  const [state, setState] = useState<IdleState>(() => createInitialState())
  const [selectedId, setSelectedId] = useState("music")
  const [notice, setNotice] = useState<string | null>(null)
  const [quip, setQuip] = useState<{ stationId: string; name: string; text: string } | null>(null)
  const [warning, setWarning] = useState<string | null>(null)
  const [soundOn, setSoundOn] = useState(false)
  const [percent, setPercent] = useState(0)
  const [gain, setGain] = useState<string | null>(null)
  const [worker, setWorker] = useState({ ...SPAWN, moving: false, face: 1 })
  const [stick] = useState<{ x: number; y: number; kx: number; ky: number } | null>(null)
  const [look, setLook] = useState<DollLook>(DEFAULT_LOOK)
  const [loadout, setLoadout] = useState<Loadout>(DEFAULT_LOADOUT)
  const [shopOpen, setShopOpen] = useState(false)
  const [hintOpen] = useState(true)
  const [flor, setFlor] = useState<FlorPiece[]>(DANZFLOR)
  const [cast, setCast] = useState(false)
  const [lookOpen, setLookOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetRoom, setSheetRoom] = useState<"music" | "fashion" | "video" | "print" | "cocina" | "sala" | "sello" | "seguridad">("video")
  const [mug, setMug] = useState(0)
  const [rooms, setRooms] = useState<Record<RoomId, RoomStyle>>(defaultRoomStyle)
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem("danz-mugs"))
      if (saved === 1 || saved === 2) setMug(saved)
      setRooms(loadRoomStyle(localStorage))
    } catch {
      /* el office sigue con las tazas de siempre */
>>>>>>> origin/feature/arcade-arte-movimiento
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
      if (host.name === "Lux" && (state.stations.sala?.level ?? 0) < 6) continue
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
  const [party, setParty] = useState<{ big: string; title: string; sub: string } | null>(null)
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
    if (soundRef.current) SOUND.coin()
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

<<<<<<< HEAD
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
=======
  const apply = (result: EngineResult, now: number) => {
    if (result.error) {
      setNotice(result.error)
      return
    }
    if (result.state === stateRef.current && result.newMilestones.length === 0 && !result.completedJob) return
    stateRef.current = result.state
    setState(result.state)
    setNotice(null)
    if (result.completedJob) {
      if (result.completedJob?.made) setGain(`${result.completedJob.made} al estante`)
      else if (result.completedJob && result.completedJob.payout > 0) setGain(`+${result.completedJob.payout}`)
      blip(soundRef.current, 640)
      for (const id of result.filledOrders ?? []) {
        progressRef.current?.(progressReport("order-filled", playerRef.current, { stationId: id, loops: result.state.currency }))
      }
      if ((result.filledOrders?.length ?? 0) > 0) setNotice("Encargo entregado. Ya tienes el extra en tu saldo de Loops.")
      if ((result.state.goods?.length ?? 0) >= 30) {
        progressRef.current?.(progressReport("shelf-full", playerRef.current, { loops: result.state.currency }))
      }
    }
    if (result.newMilestones.includes("fashion-unlocked")) {
      setSelectedId("fashion")
      blip(soundRef.current, 420)
    }
    const saved = commitSideEffects(result, now, keyRef.current, saveRef.current, progressRef.current, playerRef.current)
>>>>>>> origin/feature/arcade-arte-movimiento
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
      if (performance.now() < vipUntil.current) {
        const base = result.shipped.reduce((sum, g) => sum + productValue(g.tier), 0)
        extra += base + extra
      }
      if (extra > 0) result = { ...result, state: { ...result.state, currency: result.state.currency + extra } }
    }
    stateRef.current = result.state
    setState(result.state)
    if (result.shipped?.length) {
      const boxes = Math.max(1, Math.ceil(result.shipped.length / PACK_SIZE))
      updateMeta((m) => progressDaily(m, "pack", boxes))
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
        if (soundRef.current) SOUND.coin()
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
      say({ kind: "good", icon: "lock", title: "¡Moda abierta!", sub: "Roncero ya ha opinado del burro" })
      openedAt.current = performance.now()
    }
    for (const st of IDLE_CONFIG.stations) {
      if (st.id === "fashion" || before.stations[st.id]?.unlocked || !result.state.stations[st.id]?.unlocked) continue
      say({ kind: "good", icon: "lock", title: `¡${st.name} abierto!`, sub: OPEN_TIP[st.id] })
      openedAt.current = performance.now()
      ctl.particles.confetti(st.id)
      if (soundRef.current) SOUND.fanfare()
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
    let m = freshDaily(loadMeta(localStorage, nowMs), next, nowMs)
    const away = offlineEarnings(next, m, nowMs)
    if (castDone && away.loops > 0) setWelcome(away)
    m = { ...m, lastSeen: nowMs }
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
    const step = () => {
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
        const prize = ratReward(stateRef.current)
        ctl.float(`¡Fuera! +${prize}`, null, "#ff7ab8")
        ctl.say("you", "Tú", "¡Fuera de aquí, rata!")
        addLoops(prize, ctl.posted ?? "envios")
        updateMeta((m) => ({ ...progressDaily(m, "rat"), ratsStopped: m.ratsStopped + 1 }))
        say({ kind: "good", icon: "rat", title: "¡Rata fuera!", sub: `+${fmt(prize)} Loops de premio` })
        progressRef.current?.(progressReport("raid-stopped", playerRef.current, { loops: stateRef.current.currency }))
      },
      onCrewTap: (name, zoneId) => {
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
    raidAt.current = performance.now() + raidDelay(stateRef.current, Math.random())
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
            const tip = salaTip(stateRef.current, metaRef.current) * (now < vipUntil.current ? 2 : 1)
            if (tip > 0) {
              addLoops(tip, zone.id, true)
              updateMeta((m) => ({ ...m, stats: { ...m.stats, tips: m.stats.tips + 1 } }))
              ctl.float(`+${fmt(tip)} propina`, zone.id, "#ffd36b")
            }
          }
        }
      }
      earned.current = earned.current.filter((e) => now - e.t < 60_000)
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
      // la rata
      if (now >= raidAt.current && !ctl.rat) {
        raidAt.current = now + raidDelay(stateRef.current, Math.random())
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
        const fresh = freshDaily({ ...prevMeta, lastSeen: Date.now() }, stateRef.current, Date.now())
        metaRef.current = fresh
        try {
          saveMeta(localStorage, fresh)
        } catch {
          /* sin guardado */
        }
        if (fresh.daily !== prevMeta.daily) setMeta(fresh)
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
<<<<<<< HEAD
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
=======
    if (!ready || !cast) return
    const timer = window.setInterval(() => {
      const near = nearRef.current
      if (!near) return
      const people = unlockedOperators(stateRef.current.stations).filter((operator) => operator.stationId === near)
      const person = people[Math.floor(Math.random() * people.length)]
      if (person) setQuip(quipFor(near, person.name))
      else if (near === "cocina" || near === "sala" || near === "seguridad") {
        const line = hostLine(near)
        if (line) setQuip(line)
      }
    }, 12000)
    return () => window.clearInterval(timer)
  }, [ready, cast])

  useEffect(() => {
    if (gain === null) return
    const timer = window.setTimeout(() => setGain(null), 1400)
    return () => window.clearTimeout(timer)
  }, [gain])

  useEffect(() => {
    const onKey = (event: KeyboardEvent, down: boolean) => {
      if (event.target instanceof HTMLSelectElement || event.target instanceof HTMLInputElement) return
      const value = down ? 1 : 0
      if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") keysRef.current.x = down ? -1 : keysRef.current.x === -1 ? 0 : keysRef.current.x
      if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") keysRef.current.x = down ? 1 : keysRef.current.x === 1 ? 0 : keysRef.current.x
      if (event.key === "ArrowUp" || event.key === "w" || event.key === "W") keysRef.current.y = down ? -1 : keysRef.current.y === -1 ? 0 : keysRef.current.y
      if (event.key === "ArrowDown" || event.key === "s" || event.key === "S") keysRef.current.y = down ? value : keysRef.current.y === 1 ? 0 : keysRef.current.y
      if (event.key.startsWith("Arrow")) event.preventDefault()
    }
    const down = (event: KeyboardEvent) => onKey(event, true)
    const up = (event: KeyboardEvent) => onKey(event, false)
    window.addEventListener("keydown", down)
    window.addEventListener("keyup", up)
>>>>>>> origin/feature/arcade-arte-movimiento
    return () => {
      document.body.style.overflow = previous
      releaseArcadeFullscreen()
    }
  }, [])

<<<<<<< HEAD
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
=======
  useEffect(() => {
    let frame = 0
    let last = performance.now()
    let alive = true
    let path: Tile[] = []
    let cameraPlaced = false
    const tick = (now: number) => {
      if (!alive || !cast) return
      setClosedRooms(IDLE_CONFIG.stations.filter((station) => !stateRef.current.stations[station.id]?.unlocked).map((station) => station.id))
      if (!canWalk(spot.current.x, spot.current.y)) spot.current = { ...SPAWN }
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (destRef.current) {
        const goal = destRef.current
        destRef.current = null
        const here = tileAt(spot.current.x, spot.current.y - TH / 2)
        path = findPath(here, goal).slice(1)
      }
      let nodeAway: string | null = null
      if (path.length) {
        const next = path[0]!
        const goal = frontOf(next.tx, next.ty)
        const ddx = goal.x - spot.current.x
        const ddy = goal.y - spot.current.y
        const dist = Math.hypot(ddx, ddy)
        if (dist < 2) {
          spot.current = canWalk(goal.x, goal.y) ? goal : spot.current
          path.shift()
        } else {
          const step = Math.min(dist, 220 * dt)
          const nextX = spot.current.x + (ddx / dist) * step
          const nextY = spot.current.y + (ddy / dist) * step
          const xOnly = { x: nextX, y: spot.current.y }
          const yOnly = { x: spot.current.x, y: nextY }
          if (canWalk(nextX, nextY)) {
            spot.current = { x: nextX, y: nextY }
          } else if (canWalk(xOnly.x, xOnly.y)) {
            spot.current = xOnly
          } else if (canWalk(yOnly.x, yOnly.y)) {
            spot.current = yOnly
          } else if (dist < 8 && canWalk(goal.x, goal.y)) {
            spot.current = goal
          } else {
            path.shift()
          }
          faceRef.current = Math.abs(ddx) > Math.abs(ddy) ? (ddx >= 0 ? 1 : -1) : faceRef.current
          nodeAway = ddy < -0.5 ? "1" : "0"
        }
        if (!movingRef.current) {
          movingRef.current = true
          setWorker({ x: spot.current.x, y: spot.current.y, moving: true, face: faceRef.current })
        }
      } else if (movingRef.current) {
        movingRef.current = false
        setWorker({ x: spot.current.x, y: spot.current.y, moving: false, face: faceRef.current })
      }
      const postedId = !movingRef.current ? postAt(spot.current.x, spot.current.y) : null
      const posted = postedId ? stationById(IDLE_CONFIG, postedId) : undefined
      const seat = posted ? SEATS[posted.id] : undefined
      const drawX = seat?.drawX ?? seat?.x ?? spot.current.x
      const drawY = seat?.drawY ?? seat?.y ?? spot.current.y
      const node = document.querySelector<HTMLElement>("[data-who='you']")
      if (node) {
        node.style.left = `${drawX}px`
        node.style.top = `${drawY}px`
        node.style.zIndex = String(Math.round(drawY) + (seat ? 36 : 0))
        node.style.setProperty("--face", String(seat?.face ?? faceRef.current))
        const seated = seat?.pose === "sit"
        node.dataset.pose = !seat ? "stand" : seated ? "sit" : seat.pose
        node.dataset.moving = seated || !movingRef.current ? "false" : "true"
        node.dataset.step = String(Math.floor(now / 180) % 2)
        if (seat?.pose === "sit") node.dataset.away = "0"
        else if (typeof nodeAway === "string") node.dataset.away = nodeAway
      }
      const view = viewRef.current
      if (view) {
        const scale = 0.96
        const x = Math.round(view.clientWidth / 2 - drawX * scale)
        const y = Math.round(view.clientHeight * 0.62 - drawY * scale)
        const camNode = view.querySelector<HTMLElement>(".studio-cam")
        if (camNode) {
          const cam = camRef.current
          cam.x = cameraPlaced ? cam.x + (x - cam.x) * 0.35 : x
          cam.y = cameraPlaced ? cam.y + (y - cam.y) * 0.35 : y
          cameraPlaced = true
          cam.scale = scale
          camNode.style.transform = `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.scale})`
        }
      }
      let nearId: string | null = null
      let nearDist = 90
      for (const station of IDLE_CONFIG.stations) {
        const anchor = anchorOf(station.id)
        const dist = Math.hypot(anchor.x - spot.current.x, anchor.y - spot.current.y)
        if (dist < nearDist) {
          nearId = station.id
          nearDist = dist
        }
      }
      if (nearId !== nearRef.current) {
        nearRef.current = nearId
        if (nearId) {
          setSelectedId(nearId)
          const station = stationById(IDLE_CONFIG, nearId)
          const open = Boolean(stateRef.current.stations[nearId]?.unlocked)
          setNotice(open || !station ? null : unlockHint(IDLE_CONFIG, station))
          const present = unlockedOperators(stateRef.current.stations).find((operator) => operator.stationId === nearId)
          if (open && present) setQuip(quipFor(nearId, present.name))
          else if (open && (nearId === "cocina" || nearId === "sala" || nearId === "seguridad")) {
            const line = hostLine(nearId)
            if (line) setQuip(line)
          }
        } else {
          setNotice(null)
        }
      }
      const foot = tileAt(spot.current.x, spot.current.y - TH / 2)
      const room = roomAt(foot)
      const guard = Boolean(stateRef.current.stations.seguridad?.unlocked)
      const lux = (stateRef.current.stations.sala?.level ?? 0) >= 6 && Boolean(stateRef.current.stations.sala?.unlocked)
      if (!(guard && room === null) && room !== roomRef.current) {
        const left = roomRef.current
        roomRef.current = room
        const job = stateRef.current.activeJob
        if (left && job && stationHome(job.stationId) === left) {
          const pass = leaveRoom(stateRef.current, IDLE_CONFIG, left, now)
          stateRef.current = pass.state
          setState(pass.state)
          if (pass.notice) setNotice(pass.notice)
        }
      }
      if (!movingRef.current && posted && stateRef.current.stations[posted.id]?.unlocked) {
        const blocking = stateRef.current.operatorJobs?.some((job) => job.stationId === posted.id && (job.slot ?? "main") !== "side")
        if (blocking) {
          const taken = takeControls(stateRef.current, posted.id)
          if (taken !== stateRef.current) {
            stateRef.current = taken
            setState(taken)
            setNotice("Te pones tú a los mandos.")
          }
        } else if (!stateRef.current.activeJob) {
        const started = startJob(stateRef.current, IDLE_CONFIG, posted.id, now)
        if (!started.error && started.state.activeJob) {
          const factor = speedFactor(loadFurni(localStorage))
          const job = started.state.activeJob
          const durationMs = Math.max(900, Math.round(job.durationMs * factor))
          started.state = {
            ...started.state,
            activeJob: { ...job, durationMs, totalMs: durationMs, remainingMs: durationMs },
          }
        }
        if (!started.error) {
          shelfNote.current = ""
          blip(soundRef.current, 220)
          apply(started, now)
        } else if (shelfNote.current !== started.error) {
          shelfNote.current = started.error
          setNotice(started.error)
        }
        }
      }
      const round = [[5, 4], [5, 3], [3, 4], [8, 3], [13, 3], [18, 3], [13, 8], [8, 10], [2, 7], [5, 5]]
      const nico = document.querySelector<HTMLElement>("[data-who='nico']")
      const thief = document.querySelector<HTMLElement>("[data-who='thief']")
      const tool = document.querySelector<HTMLImageElement>("[data-who='mono-tool']")
      const vest = document.querySelector<HTMLImageElement>("[data-who='mono-vest']")
      const gear = stateRef.current.gear ?? []
      const weapon = ["taser", "confetti", "baton", "spray", "torch"].find((id) => gear.includes(id))
      if (tool) {
        const piece = SECURITY_GEAR.find((item) => item.id === weapon)
        tool.src = piece?.src ?? ""
        tool.style.display = piece ? "" : "none"
      }
      if (vest) {
        vest.src = gear.includes("vest") ? "/idle/habbo/sec-vest.png" : ""
        vest.style.display = gear.includes("vest") ? "" : "none"
      }
      if (raidRef.current === 0) raidRef.current = now + 45000
      if (!intruderRef.current && now >= raidRef.current && stateRef.current.currency > 0) {
        const goals = [
          { id: "music", tx: 3, ty: 4 },
          { id: "fashion", tx: 8, ty: 3 },
          { id: "video", tx: 13, ty: 3 },
          { id: "print", tx: 18, ty: 3 },
          { id: "sello", tx: 8, ty: 10 },
        ].filter((entry) => stateRef.current.stations[entry.id]?.unlocked)
        if (!goals.length) {
          raidRef.current = now + 45000
        } else {
        const goal = goals[Math.floor(Math.random() * goals.length)]!
        const hired = Boolean(stateRef.current.stations.seguridad?.unlocked)
        const plan = raidPlan(hired, gear.length, stateRef.current.currency, Math.random())
        const path = findPath({ tx: 4, ty: 2 }, { tx: goal.tx, ty: goal.ty })
        const route = path.length ? path : [{ tx: 4, ty: 2 }, { tx: goal.tx, ty: goal.ty }]
        const cut = route[Math.max(0, Math.floor(route.length * 0.45))]!
        const chase = findPath({ tx: 5, ty: 5 }, cut)
        intruderRef.current = {
          start: now,
          ms: Math.max(2800, route.length * 280),
          path: route,
          monoPath: chase.length ? chase : [{ tx: 5, ty: 5 }, cut],
          stationId: goal.id,
          stop: plan?.stop ?? false,
          take: plan?.take ?? 1,
        }
        raidRef.current = now + 45000
        setNotice("Alguien se cuela por la puerta.")
        }
      }
      const sneak = intruderRef.current
      if (nico) {
        if (!guard && !sneak) nico.style.display = "none"
        else if (!sneak) {
          const span = 1600
          const t = (now / span) % round.length
          const index = Math.floor(t)
          const hop = t - index
          const from = frontOf(round[index]![0]!, round[index]![1]!)
          const next = round[(index + 1) % round.length]!
          const to = frontOf(next[0]!, next[1]!)
          const x = from.x + (to.x - from.x) * hop
          const y = from.y + (to.y - from.y) * hop
          nico.style.display = ""
          nico.style.left = `${x}px`
          nico.style.top = `${y}px`
          nico.style.zIndex = String(Math.round(y))
          nico.dataset.step = hop > 0.5 ? "1" : "0"
          nico.style.setProperty("--face", to.x >= from.x ? "1" : "-1")
        }
      }
      if (thief && sneak) {
        const p = Math.min(1, (now - sneak.start) / sneak.ms)
        const span = Math.max(1, sneak.path.length - 1)
        const slot = Math.min(span - 1, Math.floor(p * span))
        const hop = p * span - slot
        const from = frontOf(sneak.path[slot]!.tx, sneak.path[slot]!.ty)
        const nextTile = sneak.path[Math.min(sneak.path.length - 1, slot + 1)]!
        const to = frontOf(nextTile.tx, nextTile.ty)
        const x = from.x + (to.x - from.x) * (slot >= span - 1 ? 1 : hop)
        const y = from.y + (to.y - from.y) * (slot >= span - 1 ? 1 : hop)
        thief.style.display = ""
        thief.style.left = `${x}px`
        thief.style.top = `${y}px`
        thief.style.zIndex = String(Math.round(y) + 2)
        thief.dataset.step = p > 0.5 ? "1" : "0"
        thief.style.setProperty("--face", to.x >= from.x ? "1" : "-1")
        thief.classList.toggle("is-pop", sneak.stop && gear.includes("confetti") && p > 0.7)
        if (nico && guard) {
          const chaseSpan = Math.max(1, sneak.monoPath.length - 1)
          const chaseP = Math.min(1, p * 1.15)
          const chaseSlot = Math.min(chaseSpan - 1, Math.floor(chaseP * chaseSpan))
          const chaseHop = chaseP * chaseSpan - chaseSlot
          const chaseFrom = frontOf(sneak.monoPath[chaseSlot]!.tx, sneak.monoPath[chaseSlot]!.ty)
          const chaseNext = sneak.monoPath[Math.min(sneak.monoPath.length - 1, chaseSlot + 1)]!
          const chaseTo = frontOf(chaseNext.tx, chaseNext.ty)
          const arrived = chaseSlot >= chaseSpan - 1
          const mx = chaseFrom.x + (chaseTo.x - chaseFrom.x) * (arrived ? 1 : chaseHop)
          const my = chaseFrom.y + (chaseTo.y - chaseFrom.y) * (arrived ? 1 : chaseHop)
          nico.style.display = ""
          nico.style.left = `${mx}px`
          nico.style.top = `${my}px`
          nico.style.zIndex = String(Math.round(my) + 3)
          nico.dataset.step = arrived ? "0" : "1"
          nico.style.setProperty("--face", chaseTo.x >= chaseFrom.x ? "1" : "-1")
        }
        if (p >= 1) {
          if (sneak.stop) {
            setNotice("Mono los echa. El puesto sigue entero.")
            progressRef.current?.(progressReport("raid-stopped", playerRef.current, { stationId: sneak.stationId, loops: stateRef.current.currency }))
          } else {
            const before = stateRef.current.currency
            const result = applyRaid(stateRef.current, sneak.stationId, sneak.take, false)
            apply(result, now)
            const name = stationById(IDLE_CONFIG, sneak.stationId)?.name ?? "el puesto"
            setNotice(`La rata rompe ${name} y se lleva ${before - result.state.currency} Loops.`)
          }
          thief.style.display = "none"
          intruderRef.current = null
        }
      } else if (thief && !sneak) thief.style.display = "none"
      const luxNode = document.querySelector<HTMLElement>("[data-who='lux']")
      if (luxNode) {
        const cover = stateRef.current.operatorJobs?.find((job) => job.slot === "cover")
        if (!lux) luxNode.style.display = "none"
        else {
          const home = cover ? anchorOf(cover.stationId) : frontOf(13, 9)
          luxNode.style.display = ""
          luxNode.style.left = `${home.x}px`
          luxNode.style.top = `${home.y}px`
          luxNode.style.zIndex = String(Math.round(home.y))
        }
      }
      frame = window.setTimeout(() => tick(performance.now()), path.length ? 32 : 400)
    }
    tick(performance.now())
    return () => {
      alive = false
      window.clearTimeout(frame)
    }
  }, [cast])

  const holdMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    const view = viewRef.current
    if (!view) return
    const aim = (clientX: number, clientY: number) => {
      const cam = camRef.current
      const rect = view.getBoundingClientRect()
      const worldX = (clientX - rect.left - cam.x) / cam.scale
      const worldY = (clientY - rect.top - cam.y) / cam.scale
      const tile = tileAt(worldX, worldY)
      if (!walkable(tile)) return
      destRef.current = tile
    }
    aim(event.clientX, event.clientY)
    const move = (ev: PointerEvent) => aim(ev.clientX, ev.clientY)
    const up = () => {
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", up)
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", up)
>>>>>>> origin/feature/arcade-arte-movimiento
  }

  if (!loaded) return <Fullscreen><p role="status" className="hs-loading">Abriendo el estudio…</p></Fullscreen>

<<<<<<< HEAD
  if (cast) {
    return (
      <Fullscreen>
        <CastScreen look={look} onChange={setLook} flor={flor} editing={cast === "edit"} onDone={finishCast} onExit={cast === "edit" ? () => setCast(null) : exit} />
      </Fullscreen>
=======
  const selected = stationById(IDLE_CONFIG, selectedId) ?? IDLE_CONFIG.stations[0]!
  const selectedProgress = state.stations[selected.id]
  const livePercent = state.activeJob?.stationId === selected.id ? Math.round(jobProgress(state, performance.now()) * 100) : percent
  const unlocked = Boolean(selectedProgress?.unlocked)
  const level = selectedProgress?.level ?? 0
  const nextCost = unlocked && level < selected.maxLevel ? levelCost(selected, level) : null
  const payoutNow = unlocked ? jobPayout(IDLE_CONFIG, selected.id, level) : 0
  const stage = stageIndex(level)

  const send = (stationId: string) => {
    setSelectedId(stationId)
    const seat = SEATS[stationId]
    if (!seat) return
    destRef.current = tileAt(seat.x, seat.y - TH / 2)
  }

  const buyFurni = (id: string) => {
    const item = CATALOG.find((entry) => entry.id === id)
    if (!item) return
    setLoadout((current) => {
      const owned = current.owned.includes(item.id) ? current : null
      if (!owned && stateRef.current.currency < item.cost) {
        setNotice(`Te faltan Loops para ${item.name}.`)
        return current
      }
      if (!owned) {
        const nextState = { ...stateRef.current, currency: stateRef.current.currency - item.cost }
        stateRef.current = nextState
        setState(nextState)
        saveIdle(localStorage, storageKey, nextState)
      }
      const next = {
        ...current,
        owned: current.owned.includes(item.id) ? current.owned : [...current.owned, item.id],
        [item.slot]: item.id,
      }
      saveFurni(localStorage, next)
      setNotice(item.blurb)
      return next
    })
  }

  const raise = () => {
    const now = performance.now()
    const result = levelUp(stateRef.current, IDLE_CONFIG, selected.id)
    if (!result.error) {
      blip(soundRef.current, 880)
      setBloomId(selected.id)
      window.setTimeout(() => setBloomId(null), 700)
      const reached = result.state.stations[selected.id]?.level ?? 0
      if (reached >= selected.maxLevel) {
        progressRef.current?.(progressReport("station-maxed", playerRef.current, { stationId: selected.id, loops: result.state.currency }))
      }
    }
    apply(result, now)
  }

  const fix = () => {
    const now = performance.now()
    const result = repairStation(stateRef.current, selected.id)
    if (!result.error) blip(soundRef.current, 520)
    apply(result, now)
  }

  const arm = (id: string) => {
    const now = performance.now()
    const result = buyGear(stateRef.current, id)
    if (!result.error) blip(soundRef.current, 660)
    apply(result, now)
  }

  if (!cast) {
    const preview = look.gender === 1 ? "/idle/f-idle.png" : "/idle/doll-idle.png"
    return (
      <div className="cast-screen">
        <div className="cast-screen-card">
          <div className="cast-heading"><p className="cast-kicker">DANZ · IDLE STUDIO</p><button type="button" className="danz-idle-ghost" onClick={onExit}>Salir</button></div>
          <h1>Crea tu personaje</h1>
          <div className="cast-hero">
            <img className="cast-avatar" src={preview} alt="Vista previa del personaje"/>
            <img className="cast-tee" src={TEES[look.tee]?.image ?? TEES[0].image} alt={TEES[look.tee]?.name ?? TEES[0].name}/>
          </div>
          <div className="gender-row">
            <button type="button" className={look.gender === 0 ? "is-on" : ""} onClick={() => paint({ gender: 0 })}>
              Él
            </button>
            <button type="button" className={look.gender === 1 ? "is-on" : ""} onClick={() => paint({ gender: 1 })}>
              Ella
            </button>
          </div>
          <div className="look-row">
            <span>Piel</span>
            {SKINS.map((color, index) => (
              <button key={color} type="button" className={look.skin === index ? "swatch is-on" : "swatch"} style={{ background: color }} aria-label={`Piel ${index + 1}`} onClick={() => paint({ skin: index })} />
            ))}
          </div>
          <div className="look-row">
            <span>Pelo</span>
            {HAIRS.map((color, index) => (
              <button key={color} type="button" className={look.hair === index ? "swatch is-on" : "swatch"} style={{ background: color }} aria-label={`Pelo ${index + 1}`} onClick={() => paint({ hair: index })} />
            ))}
          </div>
          <div className="look-row">
            <span>Corte</span>
            {CUTS.map((name, index) => (
              <button key={name} type="button" className={look.cut === index ? "cut is-on" : "cut"} onClick={() => paint({ cut: index })}>
                {name}
              </button>
            ))}
          </div>
          <p className="cast-note">Camiseta del colectivo</p>
          <div className="tee-pick">
            {TEES.map((tee, index) => (
              <button key={tee.id} type="button" className={look.tee === index ? "tee-card is-on" : "tee-card"} aria-pressed={look.tee === index} onClick={() => paint({ tee: index })}>
                <img src={tee.image} alt="" />
                <span>{tee.name}</span>
              </button>
            ))}
          </div>
          <a className="cast-link" href={TEES[look.tee]?.href ?? TEES[0].href} target="_blank" rel="noreferrer">
            Ver esta camiseta en la tienda
          </a>
          <button
            type="button"
            className="danz-idle-go"
            onClick={() => {
              try { saveLook(localStorage, look); localStorage.setItem(CAST_KEY, "1") } catch { /* Continue the session when storage is unavailable. */ }
              setCast(true)
            }}
          >
            Entrar al estudio
          </button>
        </div>
      </div>
>>>>>>> origin/feature/arcade-arte-movimiento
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
    if (d1 < d0 && !support) gains.push({ icon: "bolt", label: "Tiempo", from: secs(d0), to: secs(d1) })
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
  const rate = earned.current.reduce((sum, e) => sum + e.n, 0)
  const logros = logroViews(meta, state)
  const claimable = meta.daily.tasks.filter((t) => !t.claimed && t.done >= t.target).length + logros.filter((l) => l.done && !l.claimed).length
  const pieces = allPieces()
  const guide = guideStep(state, meta, selected)
  // con un aviso a pantalla completa (o la guía) abierto no llegan ratas ni fans VIP
  calm.current = !!welcome || tourAsk || !!guide

  const buy = () => {
    if (!plan) return
    let current = stateRef.current
    let bought = 0
    for (let i = 0; i < plan.n; i++) {
      const result = levelUp(current, IDLE_CONFIG, station.id)
      if (result.error) {
        if (bought === 0) say(result.error)
        break
      }
      current = result.state
      bought++
      if (!apply(result, performance.now())) break
    }
    if (!bought) return
    const reached = level + bought
    blip(soundRef.current, 990, 0.16)
    buzz(20)
    ctl.float(`Nv ${reached}`, station.id, "#6ad7ff")
    ctl.particles.confetti(station.id)
    updateMeta((m) => progressDaily(m, "upgrade", bought))
    const hired = OPERATOR_ROSTER.find((op) => op.stationId === station.id && op.at > level && op.at <= reached)
    if (PRODUCERS.has(station.id) && stationMultiplier(reached) > stationMultiplier(level)) {
      const hit = [10, 25, 50].filter((at) => at > level && at <= reached).pop()
      setParty({ big: "×2", title: `${station.name} · Nv ${hit}`, sub: "Todo lo que hace vende el doble" })
      if (soundRef.current) SOUND.fanfare()
      buzz(60)
      window.setTimeout(() => setParty(null), 3200)
      updateMeta((m) => ({ ...m, celebrated: { ...m.celebrated, [station.id]: hit ?? reached } }))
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
    const arrived = zoneById(station.id)?.furni.filter((f) => f.lv > level && f.lv <= reached).pop()
    if (performance.now() - openedAt.current > 1500) say({ kind: "good", icon: "up", title: `${station.name} Nv ${reached}`, sub: arrived ? `Nuevo: ${arrived.label}` : undefined })
  }

  const claim = (id: string) => {
    const { meta: next, reward } = claimTask(metaRef.current, id)
    if (!reward) return
    updateMeta(() => next)
    addLoops(reward, "envios")
    say({ kind: "good", icon: "check", title: "Tarea cumplida", sub: `+${fmt(reward)} Loops` })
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
    const fresh = createInitialState()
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
    setParty({ big: `×${String(tourMultiplier(metaRef.current.tours)).replace(".", ",")}`, title: `De gira: ${venue.name}`, sub: "Todo vende más, para siempre" })
    window.setTimeout(() => setParty(null), 3600)
  }

  return (
    <Fullscreen>
      <div className="hs-game">
        <StudioView ctl={ctl} />

        <header className="hs-hud">
          <button type="button" className="hs-icon" onClick={exit} aria-label="Salir del estudio">←</button>
          <div className="hs-brand">
            <img src="/idle/danz-flower.svg" alt="" width="22" height="22" />
            <span>IDLE STUDIO</span>
          </div>
          <div className="hs-stat" aria-label={`${state.currency} Loops`}>
            <i className="hs-coin" aria-hidden="true" />
            <span className="hs-stat-text"><strong ref={(el) => { coinRef.current = el }}>{fmt(shown)}</strong><span className={`hs-stat-label ${rate > 0 ? "is-rate" : ""}`}>{rate > 0 ? `+${fmt(rate)}/min` : "LOOPS"}</span></span>
          </div>
          <div className={`hs-stat ${goods >= SHELF_LIMIT ? "is-full" : ""}`} aria-label={`Estante ${goods} de ${SHELF_LIMIT}`}>
            <i className="hs-box" aria-hidden="true" />
            <span className="hs-stat-text"><strong>{goods}<small>/{SHELF_LIMIT}</small></strong><span className="hs-stat-label">ESTANTE</span></span>
          </div>
          <button type="button" className="hs-icon" onClick={() => setSoundOn((v) => !v)} aria-pressed={soundOn} aria-label={soundOn ? "Quitar sonido" : "Poner sonido"}>{soundOn ? "♪" : "×"}</button>
        </header>

        <button
          type="button"
          className="hs-goal"
          aria-label={`Objetivo: ${goal.title}. ${goal.detail}`}
          onClick={() => {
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
<<<<<<< HEAD

        <div className="hs-bottom">
        {(() => {
          const n = notice ?? (warning ? noteFrom(warning) : null)
          if (!n || (party && !sheet && n.kind === "good") || (guide && !sheet && n.kind !== "rat")) return null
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
=======
        <em className="danz-idle-chip">{state.goods?.length ?? 0} en estante{shelfValue(state.goods ?? []) > 0 ? ` · ${shelfValue(state.goods ?? [])} Loops` : ""}</em>
        <CollectionBook state={state} />
        {(state.smashed?.length ?? 0) > 0 && <em className="danz-idle-chip">{state.smashed.length} rotos</em>}
        <button type="button" className="danz-idle-ghost" onClick={() => setSheetOpen(true)}>
          Catálogo
        </button>
        <button type="button" className="danz-idle-ghost" aria-pressed={soundOn} onClick={() => setSoundOn((value) => !value)}>
          {soundOn ? "Sonido" : "Silencio"}
        </button>
        <button type="button" className="danz-idle-ghost" onClick={onExit}>
          Salir
        </button>
      </header>

      <div className="studio-view" ref={viewRef} onPointerDown={holdMove} aria-label="Toca el suelo para caminar.">
        <div className="studio-cam">
          <StudioMap
            progress={state.stations}
            selectedId={selected.id}
            activeId={state.activeJob?.stationId ?? null}
            percent={livePercent}
            worker={worker}
            footX={spot.current.x}
            footY={spot.current.y}
            quip={quip}
            working={Boolean(state.activeJob)}
            gain={gain}
            jobLabel={state.activeJob ? (stationById(IDLE_CONFIG, state.activeJob.stationId)?.job.verb ?? null) : null}
            bloomId={bloomId}
            busyIds={[
              state.activeJob?.stationId,
              ...(state.operatorJobs ?? []).filter((job) => !job.paused).map((job) => job.stationId),
            ].filter((id): id is string => Boolean(id))}
            look={look}
            loadout={loadout}
            mug={mug}
            rooms={rooms}
            idea={hintOpen ? (nextGoal(state) ?? notice ?? (ready ? coachLine(state) : null)) : null}
            onStation={send}
            sideIds={(state.operatorJobs ?? []).filter((job) => job.slot === "side").map((job) => job.who ?? "")}
            mains={(state.operatorJobs ?? []).filter((job) => (job.slot ?? "main") === "main").map((job) => job.stationId)}
            smashed={state.smashed ?? []}
            goods={(state.goods ?? []).map((item) => item.name)}
          />
        </div>
        {stick && (
          <div className="studio-stick" style={{ left: stick.x, top: stick.y }} aria-hidden="true">
            <b style={{ left: stick.kx - stick.x, top: stick.ky - stick.y }} />
          </div>
        )}
      </div>

      {sheetOpen && (
        <div className="piece-sheet">
          {/* Provisional: al cerrar el juego, esta pestaña sale. Las piezas pasan al gestor de salas y a la tienda de mobiliario. */}
          <header>
            <b>{sheetRoom === "music" ? "Piezas de Música" : sheetRoom === "fashion" ? "Piezas de Moda" : sheetRoom === "video" ? "Piezas de Vídeo" : sheetRoom === "print" ? "Piezas de Impresión" : sheetRoom === "cocina" ? "Piezas de Cocina" : sheetRoom === "sello" ? "Piezas del Sello" : sheetRoom === "seguridad" ? "Seguridad" : "Piezas de Sala"}</b>
            <div className="piece-tabs">
              <button type="button" className={sheetRoom === "music" ? "is-on" : ""} onClick={() => setSheetRoom("music")}>Música</button>
              <button type="button" className={sheetRoom === "fashion" ? "is-on" : ""} onClick={() => setSheetRoom("fashion")}>Moda</button>
              <button type="button" className={sheetRoom === "video" ? "is-on" : ""} onClick={() => setSheetRoom("video")}>Vídeo</button>
              <button type="button" className={sheetRoom === "print" ? "is-on" : ""} onClick={() => setSheetRoom("print")}>Impresión</button>
              <button type="button" className={sheetRoom === "cocina" ? "is-on" : ""} onClick={() => setSheetRoom("cocina")}>Cocina</button>
              <button type="button" className={sheetRoom === "sala" ? "is-on" : ""} onClick={() => setSheetRoom("sala")}>Sala</button>
              <button type="button" className={sheetRoom === "sello" ? "is-on" : ""} onClick={() => setSheetRoom("sello")}>Sello</button>
              <button type="button" className={sheetRoom === "seguridad" ? "is-on" : ""} onClick={() => setSheetRoom("seguridad")}>Seguridad</button>
              <button type="button" onClick={() => setSheetOpen(false)}>Cerrar</button>
            </div>
          </header>
          <div className="piece-grid">
            {sheetRoom === "seguridad" ? (
              <>
                <article className="piece-note">
                  <strong>Plan</strong>
                  <span>La rata entra desde el principio. Mono se contrata al 12 de Música, en la puerta, y recorre el estudio. El equipo se compra y ya vale.</span>
                </article>
                {SECURITY_GEAR.map((item) => (
                  <article key={item.id}>
                    <strong>{item.cost}</strong>
                    <span>{item.name}</span>
                    <div>
                      <img src={item.src} alt="" />
                    </div>
                  </article>
                ))}
              </>
            ) : Array.from({ length: sheetRoom === "cocina" ? 8 : sheetRoom === "sala" ? 10 : 60 }, (_, index) => {
              const level = index + 1
              const piece = sheetRoom === "music" ? musicSheet(level) : sheetRoom === "fashion" ? fashionSheet(level) : sheetRoom === "video" ? videoSheet(level) : sheetRoom === "print" ? printSheet(level) : sheetRoom === "cocina" ? cocinaSheet(level) : sheetRoom === "sello" ? selloSheet(level) : salaSheet(level)
              return (
                <article key={level}>
                  <strong>{level}</strong>
                  <span>{piece?.name ?? "Sin pieza nueva"}</span>
                  <div>
                    {piece?.srcs.map((src, srcIndex) => (
                      <img key={`${level}-${srcIndex}`} src={src} alt="" />
                    ))}
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      )}

      <section className="danz-idle-bench" aria-label={lookOpen ? "Aspecto del muñeco" : selected.name}>
        {warning && <p role="status" className="danz-idle-summary">{warning}</p>}
        <div className="studio-travel">
          <select aria-label="Puesto de trabajo" value={selected.id} onChange={event => setSelectedId(event.target.value)}>
            {IDLE_CONFIG.stations.map(st => <option key={st.id} value={st.id}>{st.name}{state.stations[st.id]?.unlocked ? '' : ' · cerrado'}</option>)}
          </select>
          <button type="button" className="danz-idle-go" disabled={!ready || !unlocked} onClick={() => send(selected.id)}>{selected.job.verb}</button>
        </div>
        <div className="danz-idle-balance">
          <span>Saldo</span>
          <strong>
            {state.currency}
            <small> {IDLE_CONFIG.currency.name}</small>
          </strong>
          <span>{state.goods?.length ?? 0} en estante · {unlockedOperators(state.stations).length} operadores</span>
          <button type="button" className="danz-idle-ghost look-open" onClick={() => setShopOpen((value) => !value)}>
            Tienda
>>>>>>> origin/feature/arcade-arte-movimiento
          </button>
          <div className="hs-card-head">
            <div>
              <span className="hs-kicker">{station.kicker}</span>
              <h2>{station.name}{open && <small> Nv {level}{maxed ? " · MÁX" : `/${station.maxLevel}`}</small>}</h2>
            </div>
            {!card && plan && (
              <button type="button" className="hs-minibuy" disabled={state.currency < plan.total} onClick={buy} aria-label={`Mejorar a Nv ${plan.to} por ${plan.total} Loops`}>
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
                      <button type="button" className="hs-buy" disabled={state.currency < plan.total} onClick={buy}>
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
                              <em>×{stationMultiplier(milestone)}</em><small>Nv {milestone}</small>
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
          <button type="button" className={sheet === "puestos" ? "is-on" : ""} onClick={() => setSheet(sheet === "puestos" ? null : "puestos")}>Puestos</button>
          <button type="button" className={sheet === "tareas" ? "is-on" : ""} onClick={() => setSheet(sheet === "tareas" ? null : "tareas")}>
            Tareas{claimable ? <b className="hs-badge">{claimable}</b> : null}
          </button>
          <button type="button" className={sheet === "mono" ? "is-on" : ""} onClick={() => setSheet(sheet === "mono" ? null : "mono")}>Seguridad</button>
          <button type="button" className={sheet === "estudio" ? "is-on" : ""} onClick={() => setSheet(sheet === "estudio" ? null : "estudio")}>Estudio</button>
          <button type="button" onClick={() => setCast("edit")}>Tú</button>
        </nav>

        {sheet === "puestos" && (
          <div className="hs-sheet" role="dialog" aria-label="Puestos del estudio">
            <header><h3>Puestos</h3><button type="button" className="hs-icon" onClick={() => setSheet(null)} aria-label="Cerrar">×</button></header>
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
                const icon: IconName = !isOpen ? "lock" : broken ? "wrench" : ready ? "up" : busy ? "bolt" : "star"
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`${isOpen ? "" : "is-locked"} ${selected === item.id ? "is-on" : ""}`}
                      onClick={() => {
                        setSelected(item.id)
                        setCard(true)
                        setSheet(null)
                        const canvas = document.querySelector<HTMLCanvasElement>(".hs-canvas")
                        if (canvas) ctl.lookAt(item.id, canvas.clientWidth, canvas.clientHeight)
                      }}
                    >
                      <span className={`hs-row-ic is-${icon}`}><PixelIcon name={icon} size={18} /></span>
                      <span className="hs-row-main">
                        <strong>{item.name}{isOpen ? <small> Nv {lv}/{item.maxLevel}</small> : null}</strong>
                        {isOpen ? (
                          <i className="hs-goal-bar"><b style={{ width: `${Math.round((lv / item.maxLevel) * 100)}%` }} /></i>
                        ) : (
                          <span>{noteFrom(unlockHint(IDLE_CONFIG, item)).sub ?? unlockHint(IDLE_CONFIG, item)}</span>
                        )}
                        {broken ? <span className="is-bad">Roto · arreglar 20</span> : busy ? <span className="is-busy">Trabajando</span> : null}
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
            <header><h3>Seguridad</h3><button type="button" className="hs-icon" onClick={() => setSheet(null)} aria-label="Cerrar">×</button></header>
            {!state.stations.seguridad?.unlocked ? (
              <p className="hs-summary hs-product"><PixelIcon name="rat" size={16} />Toca la rata antes de que llegue a un puesto · <PixelIcon name="shield" size={16} />Mono llega con Música Nv 12</p>
            ) : (
              <>
                <p className="hs-summary hs-product"><PixelIcon name="shield" size={16} />Cada pieza: Mono echa más ratas solo · ratas echadas: <b>{meta.ratsStopped}</b></p>
                <ul className="hs-gear">
                  {[...SECURITY_GEAR].sort((a, b) => a.cost - b.cost).map((item) => {
                    const owned = (state.gear ?? []).includes(item.id)
                    return (
                      <li key={item.id}>
                        <img src={item.src} alt="" width="32" height="32" />
                        <span>{item.name}</span>
                        <button type="button" disabled={owned || state.currency < item.cost} onClick={() => { if (apply(buyGear(stateRef.current, item.id), performance.now())) say({ kind: "good", icon: "shield", title: `Mono estrena ${item.name.toLowerCase()}` }) }}>
                          {owned ? <PixelIcon name="check" size={16} /> : <><PixelIcon name="coin" size={14} />{fmt(item.cost)}</>}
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
            <header><h3>Tareas del día</h3><button type="button" className="hs-icon" onClick={() => setSheet(null)} aria-label="Cerrar">×</button></header>
            <p className="hs-summary hs-product"><PixelIcon name="clock" size={14} />Nuevas cada día a medianoche</p>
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
            <header><h3>{meta.tours ? `De gira · ${venueFor(meta.tours).name}` : "Tu estudio"}</h3><button type="button" className="hs-icon" onClick={() => setSheet(null)} aria-label="Cerrar">×</button></header>
            <h4 className="hs-sub">Color de pared</h4>
            <div className="hs-walls" role="group" aria-label="Color de pared">
              {WALLS.map((w, i) => (
                <button key={w.name} type="button" className={meta.wall === i ? "is-on" : ""} style={{ background: `linear-gradient(90deg, ${w.left} 50%, ${w.right} 50%)` }} onClick={() => updateMeta((m) => ({ ...m, wall: i }))} aria-label={w.name} title={w.name} />
              ))}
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
                  <button key={sp.id} type="button" className={`hs-deco-spot ${decoSpotId === sp.id ? "is-on" : ""}`} onClick={() => setDecoSpotId(decoSpotId === sp.id ? null : sp.id)}>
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
                    <span>{got ? piece.name : "?"}</span>
                    <small>{stationById(IDLE_CONFIG, piece.stationId)?.name}</small>
                  </li>
                )
              })}
            </ul>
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
                <p>Todo lo que vendáis valdrá ×{mult}, para siempre.</p>
                <div className="hs-tour-lists">
                  <div>
                    <b><PixelIcon name="check" size={14} /> Te quedas</b>
                    <span>Colección · {meta.collection.length}</span>
                    <span>Logros · {meta.logros.length}</span>
                    <span>Tu look, la pared y la decoración</span>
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
