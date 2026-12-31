/** Una sala: el lienzo, la conexión con quien está dentro y los botones. Al cambiar de sala se monta otra. */
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { createPortal } from "react-dom"
import { useAuth } from "../../auth/AuthProvider"
import { useBackStep } from "../backStep.ts"
import { shareInvite } from "../invite"
import { nightDay, nightPlace, type Night } from "../../events/nights"
import { medioTiempo, type HotelSound } from "./sonido.ts"
import { AlbumPanel, RetoHoy } from "./album.tsx"
import { resumen } from "./retos.ts"
import { silabas } from "./voces.ts"
import { KART } from "./parque.ts"
import { GUIA, pasoGuia, sinGuia, buy, buyStyle, countOf, CURIOSO, grow, put, quiero, store as stow, type Bolsillo, type Event } from "./bolsillo.ts"
import type { Bloqueado } from "./bloqueo.ts"
import type { Portal } from "./cuenta.ts"
import { CATALOG, fits, objAt, shapeOf, type Placed } from "./casa.ts"
import { GRACIAS } from "./gracias.ts"
import { RASTROS } from "./llave.ts"
import { BolosPanel, FaenaPanel, comparte, DIRECCION, FotoPanel, InstrumentoPanel, NochePanel, polaroid, postal, PruebaPanel } from "./manos.tsx"
import { nota, suena, type Ruido } from "./ruidos.ts"
import { MACHINE_GAMES } from "./machines.tsx"
import { Banner, GAMES } from "./Marcador.tsx"
import { HotelNet, ROOM_MAX, type HotelDesk, type NetStatus } from "./net.ts"
import { DecorPanel, JobsPanel, LiftPanel, MapPanel, MetroPanel, PlayPanel, PocketPanel, RidePanel, ShopPanel, type Decor } from "./paneles.tsx"
import { HECHO, MAX_SEATS, MIN_PEOPLE, type Kind } from "./partida.ts"
import { Doll, LookEditor } from "./personaje.tsx"
import { floorName, PORTALS, roomDef, roomOfKind, type RoomId } from "./salas.ts"
import { BAGS, JOBS, LITTER, type Job, type Shift } from "./trabajos.ts"
import { BAILES, CHAT_MAX, cleanChat, EMOTES, PHRASES, type Censo, type Look } from "./wire.ts"
import { Ayuda } from "./ayuda.tsx"
import { incomoda, porque, type Mio, type Porque } from "./cuidado.ts"
import { horaDanz } from "./hora.ts"
import { MetroViaje } from "./viaje.tsx"
import { HotelWorld, type Arrival, type Hud } from "./world.ts"

const PASOS = "danz-hotel-pasos-v1"
export type Saved = { name: string; look: Look; wins: number; sound: boolean; musica: boolean; vibra: boolean; open: boolean; home: boolean; /** De qué cuenta son el mote, la cara y las coronas; sin él, de nadie en concreto. */ de?: string }
export type HotelApi = {
  id: string; desk: HotelDesk | null; why: Portal["why"]; mod: boolean; saved: Saved; store: (s: Saved) => void
  pocket: Bolsillo; setPocket: (b: Bolsillo) => void; event: (e: Event) => void
  sound: { current: HotelSound | null }; /** Calla el hotel mientras hay otra cosa sonando. */ calla: (on: boolean) => void
  /** Se guarda en la cuenta, no solo en el dispositivo. */ cuenta: boolean
  censo: Censo; /** Las próximas noches de la agenda. */ noches: Night[]; setSeeking: (k: Kind | null) => void
  /** Se puede escribir; si no, frases y gestos. */ chat: boolean
  muted: ReadonlySet<string>; bloqueados: Bloqueado[]; bloquear: (p: Bloqueado, on: boolean) => void
  /** Llevas la corona: va contigo de sala en sala. */ corona: { current: boolean }
  /** Con quién has coincidido hace poco: se le puede bloquear o denunciar desde otra sala. */ idos: { current: Array<{ id: string; name: string; at: number }> }
  /** Lo tuyo con la moderación: por qué te han callado o echado. */ mio: () => Promise<Mio | null>
  shift: Shift | null; startShift: (j: Job, at: RoomId) => void; served: (at: RoomId, paga?: number) => void; endShift: () => void
  travel: (a: Arrival) => void; /** La sala ya se ve: se abre el telón. */ lista: () => void; onExit: () => void; onAccount: () => void
}
/** Lo que suena al ir pasando discos en la jukebox: el primero es el de la sala. */
const DISCOS = ["", "sala", "fashion", "video", "cocina", "seguridad"]
type Hands = { i: number; kind: string; what: "notas" | "pulso" } | { what: "foto"; src: string; blob: Blob } | { what: "bolos"; pista: number; partida: boolean; ronda: number } | { what: "faena"; job: Job } | { what: "noche" }
const MOTIVOS = [["insultos", "Insulta"], ["acoso", "Me molesta o me acosa"], ["datos", "Pide o cuenta datos personales"], ["nombre", "Su mote ofende"], ["otro", "Otra cosa"]] as const
const hora = (t: number) => new Date(t).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })
const cuando = (t: number) => (t - Date.now() < 12 * 36e5 ? `las ${hora(t)}` : `el ${new Date(t).toLocaleDateString("es-ES", { day: "numeric", month: "long" })}`)
type Sheet = "album" | "phrases" | "look" | "people" | "map" | "games" | "lift" | "metro" | "shop" | "jobs" | "pocket" | "play" | "rides" | "ayuda"

const EMPTY: Hud = { kind: "silla", target: -1, stat: "", held: false, phase: "idle", round: 0, left: 0, seats: [], mine: false, alive: false, corte: false, seated: false, free: 0, champ: null, iWon: false, bots: false, humans: 0, team: null, score: [0, 0], tanteo: [], turno: null, next: [], otra: false }

export function Sala({ arrival, hotel }: { arrival: Arrival; hotel: HotelApi }) {
  const { id, desk, why, mod, saved, store, pocket, setPocket, shift, censo, muted } = hotel
  const auth = useAuth()
  const guest = why === "cuenta"
  const here = arrival.room, def = roomDef(here), owner = here === "casa" ? arrival.owner ?? id : null, mineHome = owner === id
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const savedRef = useRef(saved); savedRef.current = saved
  const hotelRef = useRef(hotel); hotelRef.current = hotel
  const soundRef = hotel.sound
  const worldRef = useRef<HotelWorld | null>(null)
  const netRef = useRef<HotelNet | null>(null)
  // la habitación propia solo se conecta con la puerta abierta
  const reachable = desk !== null && (!mineHome || saved.open)
  const [hud, setHud] = useState<Hud>(EMPTY)
  const [status, setStatus] = useState<NetStatus>(reachable ? "connecting" : "offline")
  const [people, setPeople] = useState<Array<{ id: string; name: string }>>([])
  /** Quien se ha ido hace poco: aún se le puede bloquear o denunciar. */
  const [idos, setIdos] = useState<Array<{ id: string; name: string; at: number }>>(hotel.idos.current)
  const idosRef = useRef(idos); idosRef.current = idos
  const antes = useRef<Array<{ id: string; name: string }>>([])
  useEffect(() => {
    const now = Date.now(), fuera = antes.current.filter((p) => p.id !== id && !people.some((q) => q.id === p.id))
    antes.current = people
    setIdos((v) => (v.length || fuera.length ? [...v.filter((p) => now - p.at < 30 * 60_000 && !fuera.some((q) => q.id === p.id) && !people.some((q) => q.id === p.id)), ...fuera.map((p) => ({ ...p, at: now }))].slice(-12) : v))
  }, [people, id])
  // al cambiar de sala, la gente que se queda en esta sigue en la lista
  useEffect(() => () => {
    const now = Date.now(), aqui = antes.current.filter((p) => p.id !== id)
    hotelRef.current.idos.current = [...idosRef.current.filter((p) => now - p.at < 30 * 60_000 && !aqui.some((q) => q.id === p.id)), ...aqui.map((p) => ({ ...p, at: now }))].slice(-12)
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  const [copy, setCopy] = useState(1)
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [person, setPersonState] = useState<string | null>(null)
  const [denuncia, setDenuncia] = useState(false)
  const setPerson = useCallback((p: string | null) => { setPersonState(p); setDenuncia(false) }, [])
  const [until, setUntil] = useState(0)
  const [pena, setPena] = useState<Porque>(null)
  useEffect(() => { if (status !== "banned") return; let on = true; void hotelRef.current.mio().then((m) => { if (on) setPena(m?.banned?.why ?? null) }); return () => { on = false } }, [status])
  /** Alguien ha pedido datos, fotos o verse a solas: se ofrece ayuda una vez por persona. */
  const [ojo, setOjo] = useState<{ id: string; name: string } | null>(null), avisados = useRef(new Set<string>())
  const [note, setNote] = useState("")
  const [text, setText] = useState("")
  const [look, setLook] = useState(saved.look)
  const [dance, setDance] = useState(false)
  const [machine, setMachine] = useState<string | null>(null)
  const [decor, setDecor] = useState<Decor | null>(null)
  const decorRef = useRef(decor); decorRef.current = decor
  const [hands, setHands] = useState<Hands | null>(null)
  const [flash, setFlash] = useState(0)
  /** Cómo te ha ido en la partida que acaba de terminar. */
  const [marca, setMarca] = useState("")
  const [viaje, setViaje] = useState<Arrival | null>(null)
  // lo que acabas de ganar sale volando del monedero
  const [sube, setSube] = useState({ key: 0, n: 0 }), tenia = useRef(pocket.coins)
  useEffect(() => { const n = pocket.coins - tenia.current; tenia.current = pocket.coins; if (n > 0) setSube((s) => ({ key: s.key + 1, n })) }, [pocket.coins])
  const [dicho, setDicho] = useState<Array<{ key: number; text: string }>>([])
  /** Hasta el primer paso, una frase explica cómo se anda. */
  const [novato, setNovato] = useState(() => { try { return localStorage.getItem(PASOS) !== "1" } catch { return false } })
  const tapada = useRef(false); tapada.current = sheet !== null || viaje !== null || (hands !== null && hands.what !== "bolos")
  const nextStop = useRef<Arrival | null>(null)
  const liftRef = useRef<number | null>(null)

  const vibra = (ms: number) => { if (savedRef.current.vibra) navigator.vibrate?.(ms) }
  if (!worldRef.current) {
    worldRef.current = new HotelWorld({ id, name: saved.name, look: saved.look }, {
      onHud: (h) => { if (worldRef.current) hotelRef.current.corona.current = worldRef.current.self.corona; setHud(h) },
      onNoche: () => { setSheet(null); setPerson(null); setHands({ what: "noche" }) },
      onPerson: setPerson,
      onNote: setNote,
      onSay: (name, text) => setDicho((d) => [...d.slice(-5), { key: (d.at(-1)?.key ?? 0) + 1, text: `${name}: ${text}` }]),
      onEvent: (e) => { if (e.e === "game") setMarca(resumen(e, hotelRef.current.pocket.mejores[e.kind])); hotelRef.current.event(e) },
      onLift: (i) => { liftRef.current = i; setSheet(PORTALS[i]?.way === "metro" ? "metro" : "lift") },
      onGone: (i) => {
        const to = PORTALS[i]?.out, drink = worldRef.current!.self.drink
        if (nextStop.current && PORTALS[i]?.way === "metro") { setViaje({ ...nextStop.current, drink }); return }
        hotelRef.current.travel(nextStop.current ? { ...nextStop.current, drink } : { room: to?.room ?? "vestibulo", via: to ? i : null, drink })
      },
      onPanel: (what) => setSheet(what === "desk" ? "map" : what),
      onTile: (x, y) => editTile(x, y),
      onJob: (what) => { if (what !== "miss") { hotelRef.current.event({ e: what }); hotelRef.current.served(here) } else setNote("Se ha cansado de esperar") },
      onOpen: (i, kind, what) => { setSheet(null); setPerson(null); if (what === "notas" || what === "pulso") setHands({ i, kind, what }); else if (what === "foto") snap(); else if (what === "bolos") setHands({ what: "bolos", pista: Math.max(0, Math.min(7, Math.round((worldRef.current!.self.x - 23.5) / 2))), partida: false, ronda: 0 }) },
      onFind: (kind) => {
        const { pocket: p } = hotelRef.current
        if (p.vistos.includes(kind)) { hotelRef.current.event({ e: "find", id: kind }); return }
        const w = worldRef.current!, kinds = new Set(w.things.map((t) => t.kind)), left = [...kinds].filter((k) => k !== kind && !p.vistos.includes(k)).length
        hotelRef.current.event({ e: "find", id: kind })
        w.known = new Set([...p.vistos, kind])
        setNote(`Nuevo: ${GRACIAS[kind]!.name}, +${CURIOSO} fichas. ${left ? `Aquí te ${left === 1 ? "queda" : "quedan"} ${left}` : "¡Sala completa!"}`)
      },
      onRuido: (r) => { if (soundRef.current) suena(soundRef.current, r) },
      onNota: (kind, semis, n) => { if (soundRef.current) nota(soundRef.current, kind, semis, n) },
      onZone: (n) => { const s = soundRef.current, g = worldRef.current!.game; if (g.kind === "silla" && !["idle", "lobby"].includes(g.phase)) { setNote("En La Silla manda la música de la sala"); return } if (s) { const disco = DISCOS[n] ?? "", suya = def.music || "music"; s.zone = disco === suya ? "calle" : disco || suya; s.setMusic(true) } },
      onMachine: (game) => { if (MACHINE_GAMES[game]?.load) setMachine(game); else setNote("Esta máquina llega pronto") },
      onVoz: (who, text, lejos) => {
        const s = soundRef.current, cerca = 1 - lejos / 11
        if (!s || cerca <= 0) return
        // Taro es un perro: ladra, y dormido no dice nada
        if (who === "casa:Taro") { if (text.includes("Guau")) suena(s, "guau") } else s.habla(silabas(who, text), cerca)
      },
      onAviso: (a) => soundRef.current?.aviso(a),
      onNivel: (n) => { if (soundRef.current) soundRef.current.nivel = n },
      onPaso: (donde) => soundRef.current?.paso(donde),
      onSound: (kind) => {
        const s = soundRef.current
        if (!s) return
        if (kind === "gota") s.gota()
        if (kind === "vuelta") s.campana()
        if (kind === "ascensor") s.ascensor()
        if (kind === "sit") s.blip(330, 0.12, "triangle", 0.14)
        if (kind === "drink") { s.blip(1200, 0.06, "sine", 0.08); window.setTimeout(() => s.blip(1500, 0.08, "sine", 0.08), 80) }
        if (kind === "alert") { s.blip(880, 0.1, "square", 0.07); window.setTimeout(() => s.blip(880, 0.1, "square", 0.07), 140); vibra(40) }
        if (kind === "splash") { s.blip(420, 0.18, "sine", 0.16); window.setTimeout(() => s.blip(190, 0.22, "sine", 0.14), 60) }
        if (kind === "slide") [300, 380, 470, 580].forEach((f, i) => window.setTimeout(() => s.blip(f, 0.12, "triangle", 0.08), i * 330))
        if (kind === "kick") s.blip(140, 0.09, "sine", 0.22)
        if (kind === "goal") s.fanfare()
        if (kind === "boom") { s.blip(90, 0.4, "sawtooth", 0.2); window.setTimeout(() => s.blip(50, 0.5, "triangle", 0.25), 60); vibra(120) }
        if (kind === "fire") { s.blip(620, 0.08, "square", 0.03); window.setTimeout(() => s.blip(110, 0.2, "triangle", 0.1), 70) }
        if (kind === "crash") { s.blip(260, 0.35, "sawtooth", 0.09); vibra(60) }
        if (kind === "stop") { s.setMusic(false); s.blip(180, 0.25, "sawtooth", 0.12); vibra(60) }
        if (kind === "music" || kind === "win") s.setMusic(true)
        if (kind === "out") { s.blip(220, 0.2, "triangle", 0.12); window.setTimeout(() => s.blip(165, 0.35, "triangle", 0.12), 160) }
        if (kind === "win") { s.fanfare(); vibra(40) }
        // ha ganado otra persona: dos notas amables
        if (kind === "fin") { s.setMusic(true); s.blip(523, 0.14, "triangle", 0.08); window.setTimeout(() => s.blip(440, 0.24, "triangle", 0.08), 130) }
      },
    }, { ...arrival, owner: owner ?? undefined, casa: mineHome ? pocket.casa : null })
    worldRef.current.self.corona = hotel.corona.current
  }
  const world = worldRef.current
  world.compas = medioTiempo(def.music)
  world.rival = (k) => hotelRef.current.pocket.rivales[k]?.[0] ?? 0
  world.latido = () => soundRef.current?.latido() ?? null
  // solo en desarrollo: las pruebas miran dónde está cada persona
  if ((import.meta as ImportMeta & { env: Record<string, unknown> }).env.DEV) (window as unknown as { __hotel?: HotelWorld }).__hotel = world
  useEffect(() => { world.muted = new Set(muted) }, [world, muted])
  useEffect(() => { world.known = new Set(pocket.vistos) }, [world, pocket.vistos])
  useEffect(() => { world.pista = pocket.done.includes("llave") ? -1 : countOf(pocket.ever.llave) }, [world, pocket.done, pocket.ever.llave])
  useEffect(() => { world.luismi = pocket.done.includes("luismi") ? [] : RASTROS.filter((k) => !((pocket.ever.luismi as string[] | undefined) ?? []).includes(k)) }, [world, pocket.done, pocket.ever.luismi])
  useEffect(() => { world.noches = hotel.noches.map((n) => `${n.title}: ${nightDay(n)}${nightPlace(n) ? `, en ${nightPlace(n)}` : ""}`) }, [world, hotel.noches])

  // cada sala suena distinta; el cine, en silencio
  useEffect(() => {
    const s = soundRef.current
    if (!s) return
    s.zone = def.music
    s.setMusic(def.music !== "")
    s.nivel = "libre"
    s.ambienta(here)
    return () => s.motor(null)
  }, [def.music, here, soundRef])
  useEffect(() => { if (viaje) return soundRef.current?.metro() }, [viaje, soundRef])
  // con una recreativa abierta la sala calla, pero la conexión sigue
  useEffect(() => {
    if (!machine) return
    world.paused = true
    world.setBusy(true)
    const { calla } = hotelRef.current
    calla(true)
    return () => { world.paused = false; world.setBusy(false); calla(false) }
  }, [machine, world])
  // la música vuelve en cuanto acaba la ronda
  useEffect(() => { if (hud.phase !== "stop" || hud.kind !== "silla") soundRef.current?.setMusic(def.music !== "") }, [hud.phase, hud.kind, def.music, soundRef])
  useEffect(() => { if (hud.phase === "win" && hud.iWon) store({ ...savedRef.current, wins: savedRef.current.wins + 1 }) }, [hud.phase, hud.iWon, store])
  useEffect(() => { if (!note) return; const t = window.setTimeout(() => setNote(""), Math.max(2600, note.length * 65)); return () => window.clearTimeout(t) }, [note])
  // en el resto del hotel se ve que aquí se busca gente
  // también mientras se entretiene con bots, si los ha puesto porque no venía nadie
  const [busca, setBusca] = useState(false)
  const seeking = hud.mine && ((hud.phase === "lobby" && !hud.bots) || (hud.bots && busca && hud.humans < MIN_PEOPLE)) ? hud.kind : null
  useEffect(() => { if (!busca || hud.phase !== "idle") return; const t = window.setTimeout(() => setBusca(false), 600); return () => window.clearTimeout(t) }, [busca, hud.phase])
  // ha venido alguien: quien buscaba repite con esa persona sin tener que tocar nada
  useEffect(() => { if (busca && hud.mine && hud.bots && hud.next.length && !hud.otra) { world.again(true); setNote(`${hud.next[0]} juega contigo la siguiente`) } }, [busca, hud.mine, hud.bots, hud.next, hud.otra, world])
  useEffect(() => { hotelRef.current.setSeeking(seeking); return () => hotelRef.current.setSeeking(null) }, [seeking])
  // el trabajo de esta sala
  const job = shift && shift.job !== "botones" && JOBS[shift.job].where.includes(here) ? shift.job : shift?.job === "botones" ? "botones" : null
  useEffect(() => { world.setJob(job) }, [world, job])

  // quien esté en la sala de La Hora DANZ la ve presentar, a los pocos segundos de empezar
  useEffect(() => {
    const h = horaDanz(), espera = h.empieza - Date.now()
    if (h.room !== here || espera > 6 * 36e5 || espera < -60_000) return
    const dice = ["¡Esto es La Hora DANZ!", `Hoy toca ${GAMES[h.kind].name}. ${GAMES[h.kind].line}.`, "Media hora, y quien llegue tarde se apunta a la siguiente.", null]
    const ts = dice.map((d, i) => window.setTimeout(() => world.presenta(d), Math.max(1_500, espera) + i * 5_500))
    return () => ts.forEach((t) => window.clearTimeout(t))
  }, [here, world])

  // conexión: se corta al minuto de tener la pestaña oculta y vuelve al mirarla
  const client = auth.client
  const place = owner ? `casa-${owner}` : here
  useEffect(() => {
    // en casa con la puerta cerrada solo se avisa en portería: no hace falta conexión
    if (!client || !desk || !reachable) { setStatus("offline"); if (desk) void desk.go(place); return }
    let timer = 0, guests = 0
    const open = () => {
      const net = new HotelNet(client, desk, place, { id, name: savedRef.current.name, look: savedRef.current.look }, {
        onStatus: (s, n, end) => {
          setStatus(s); setCopy(n); setUntil(end ?? 0)
          if (s !== "connecting" && s !== "online") { world.goSolo(); setPeople([]) }
        },
        onMembers: (members, host, echados) => {
          const first = !world.linked
          world.setMembers(members, host, echados)
          setPeople(members.map(({ id, name }) => ({ id, name })))
          if (mineHome && members.length - 1 > guests) hotelRef.current.event({ e: "guest" })
          guests = members.length - 1
          if (!mineHome && owner && members.some((m) => m.id === owner) && first) hotelRef.current.event({ e: "visit" })
          if (first) window.setTimeout(() => world.announce(), 350)
        },
        onWire: (from, msg) => world.receive(from, msg),
        onSay: (from, said) => {
          world.hear(from, said)
          if (hotelRef.current.muted.has(from) || avisados.current.has(from) || !incomoda(said)) return
          avisados.current.add(from)
          setOjo({ id: from, name: antes.current.find((p) => p.id === from)?.name ?? "alguien" })
        },
      })
      netRef.current = net
      world.send = (msg) => net.send(msg)
      net.connect()
    }
    const close = () => { world.despide(); netRef.current?.close(); netRef.current = null; world.send = () => {}; world.goSolo() }
    const visibility = () => {
      if (document.hidden) {
        netRef.current?.setAway(true)
        timer = window.setTimeout(() => { close(); desk.sleep(); setPeople([]) }, 60_000)
      } else {
        window.clearTimeout(timer)
        if (netRef.current) { netRef.current.setAway(false); netRef.current.send({ t: "hola" }) } else open()
      }
    }
    open()
    document.addEventListener("visibilitychange", visibility)
    return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", visibility); close(); setPeople([]) }
  }, [client, desk, reachable, id, world, place, owner, mineHome])

  const enPartida = !["idle", "lobby"].includes(hud.phase)
  useEffect(() => { if (netRef.current) netRef.current.prisa = enPartida }, [enPartida])
  // cerrar la app a media partida no hace esperar a los demás
  useEffect(() => { const adios = () => world.despide(); window.addEventListener("pagehide", adios); return () => window.removeEventListener("pagehide", adios) }, [world])

  // de visita: si quien vive aquí se va, se vuelve al vestíbulo
  const alone = owner !== null && !mineHome && (["offline", "full", "shut", "banned", "moved"].includes(status) || (status === "online" && !people.some((p) => p.id === owner)))
  useEffect(() => {
    if (!alone) return
    let t = window.setTimeout(() => { setNote(status === "shut" ? "La puerta está cerrada. Volvemos al vestíbulo" : "Aquí ya no hay nadie. Volvemos al vestíbulo"); t = window.setTimeout(() => hotelRef.current.travel({ room: "vestibulo", via: null }), 1200) }, 4000)
    return () => window.clearTimeout(t)
  }, [alone]) // eslint-disable-line react-hooks/exhaustive-deps

  // lienzo, cámara y toques
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d", { alpha: false })
    if (!canvas || !ctx) return
    world.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const pointers = new Map<number, { x: number; y: number }>()
    let raf = 0, last = performance.now(), w = 0, h = 0, dpr = 1
    const resize = () => {
      const r = canvas.getBoundingClientRect()
      dpr = Math.min(2, window.devicePixelRatio || 1); w = r.width; h = r.height
      canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr))
      if (!world.cam.k) world.cam.k = world.encaja(w, h, dpr)
      world.cam.set = false
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    let shown = 0, first = true
    const loop = (now: number) => {
      const dt = Math.min(0.25, (now - last) / 1000)
      last = now
      world.update(dt, now)
      const kart = world.self.kart
      soundRef.current?.motor(kart && world.game.phase === "music" ? Math.min(1, kart.v / KART.top) : null)
      // el reloj no para, pero con un panel delante o sin nada que se mueva no hace falta pintar tan seguido
      const cada = pointers.size ? 0 : tapada.current ? 80 : world.tranquila(now) ? 32 : 0
      if (now - shown >= cada - 4) { world.render(ctx, w, h, dpr, now, Math.min(0.25, (now - (shown || now)) / 1000) || dt); shown = now; if (first) { first = false; hotelRef.current.lista() } }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    let start: { x: number; y: number; cx: number; cy: number } | null = null, dragged = false, steered = false, pinch: { d: number; k: number } | null = null
    const local = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
    const zoom = (k: number, x: number, y: number) => {
      const next = Math.max(Math.ceil(dpr), Math.min(Math.round(4 * dpr), Math.round(k)))
      const f = next / world.cam.k
      if (f === 1) return
      world.cam.x = x - (x - world.cam.x) * f; world.cam.y = y - (y - world.cam.y) * f; world.cam.k = next
    }
    const down = (e: PointerEvent) => {
      ;(document.activeElement as HTMLElement | null)?.blur()
      canvas.setPointerCapture(e.pointerId)
      const p = local(e)
      pointers.set(e.pointerId, p)
      if (pointers.size === 1) { start = { ...p, cx: world.cam.x, cy: world.cam.y }; dragged = false; steered = false }
      else { const [a, b] = [...pointers.values()]; pinch = { d: Math.max(1, Math.hypot(a!.x - b!.x, a!.y - b!.y)), k: world.cam.k }; dragged = true }
    }
    const move = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return
      const p = local(e)
      pointers.set(e.pointerId, p)
      if (pinch && pointers.size > 1) { const [a, b] = [...pointers.values()]; zoom(pinch.k * (Math.hypot(a!.x - b!.x, a!.y - b!.y) / pinch.d), (a!.x + b!.x) / 2, (a!.y + b!.y) / 2); return }
      if (!start) return
      // jugando, arrastrar dirige a la persona en vez de mover la cámara
      if (world.steer(p.x, p.y, world.cam.k / dpr)) { steered = true; return }
      if (!dragged && Math.hypot(p.x - start.x, p.y - start.y) > 9) { dragged = true; start.cx = world.cam.x - (p.x - start.x); start.cy = world.cam.y - (p.y - start.y) }
      if (dragged) { world.cam.follow = false; world.cam.x = start.cx + p.x - start.x; world.cam.y = start.cy + p.y - start.y }
    }
    const up = (e: PointerEvent) => {
      const p = local(e)
      pointers.delete(e.pointerId)
      if (pointers.size < 2) pinch = null
      if (!pointers.size) {
        if (start && !dragged && !steered && e.type === "pointerup") { setNovato((n) => { if (n) try { localStorage.setItem(PASOS, "1") } catch { /* se verá otra vez */ } return false }); world.tap(p.x, p.y, world.cam.k / dpr); setDance(world.self.dance); if (!world.editing) setSheet(null); setHands(null) }
        start = null
      }
    }
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoom(world.cam.k + (e.deltaY < 0 ? 1 : -1), e.offsetX, e.offsetY) }
    canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move)
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up)
    canvas.addEventListener("wheel", wheel, { passive: false })
    return () => {
      cancelAnimationFrame(raf); observer.disconnect()
      canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move)
      canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointercancel", up); canvas.removeEventListener("wheel", wheel)
    }
  }, [world])

  // ---------- decorar ----------
  useEffect(() => { if (mineHome) world.setCasa(pocket.casa, true) }, [mineHome, world, pocket.casa])
  useEffect(() => {
    world.editing = decor !== null
    const p = decor?.sel != null ? pocket.casa.items[decor.sel] : undefined
    if (p) { const s = shapeOf(p); world.edit = { x: p.x, y: p.y, w: s.w, d: s.d, ok: true } } else world.edit = null
  }, [world, decor, pocket.casa])
  const editTile = (x: number, y: number) => {
    const d = decorRef.current, b = hotelRef.current.pocket
    if (!d) return
    if (d.hold !== null) {
      const p: Placed = { o: d.hold, x, y, r: d.r }
      if (!fits(b.casa, p)) { setNote(CATALOG[d.hold]!.wall ? "Toca un hueco libre de la pared" : "Ahí no cabe"); return }
      const next = put(b, p)
      if (!next) return
      hotelRef.current.setPocket(next); hotelRef.current.event({ e: "place", id: CATALOG[d.hold]!.id }); soundRef.current?.blip(330, 0.12, "triangle", 0.14)
      setDecor(next.inv[CATALOG[d.hold]!.id] ? d : { hold: null, r: 0, sel: next.casa.items.length - 1 })
      return
    }
    if (d.sel !== null) {
      const moved = { ...b.casa.items[d.sel]!, x, y }
      if (fits(b.casa, moved, d.sel)) { hotelRef.current.setPocket({ ...b, casa: { ...b.casa, items: b.casa.items.map((p, i) => (i === d.sel ? moved : p)) } }); return }
    }
    const hit = objAt(b.casa, x, y)
    if (hit >= 0) setDecor({ hold: null, r: 0, sel: hit }); else if (d.sel !== null) setNote("Ahí no cabe")
  }
  const turn = () => {
    if (!decor) return
    if (decor.sel === null) { setDecor({ ...decor, r: decor.r ? 0 : 1 }); return }
    const p = pocket.casa.items[decor.sel]!, turned: Placed = { ...p, r: p.r ? 0 : 1 }
    if (fits(pocket.casa, turned, decor.sel)) setPocket({ ...pocket, casa: { ...pocket.casa, items: pocket.casa.items.map((q, i) => (i === decor.sel ? turned : q)) } }); else setNote("Girado no cabe ahí")
  }
  const pay = (next: Bolsillo | null, done: string) => { if (!next) { setNote("No te llegan las fichas"); return } setPocket(next); soundRef.current?.coin(); if (done) setNote(done) }

  const say = (e: FormEvent) => { e.preventDefault(); const m = cleanChat(text); setText("")
    if (!m) return
    world.chat(m)
    if (people.length > 1) void netRef.current?.say(m).then((r) => {
      if (r.state === "muted") void hotel.mio().then((m) => setNote(`Tienes el chat en pausa hasta ${cuando(r.until)}${m?.muted ? `, ${porque(m.muted.why)}` : ""}. Si es un error, escríbenos en «Normas y ayuda»`))
      if (r.state === "slow") setNote("Vas muy deprisa: esa última no se ha enviado")
      if (r.state === "closed") setNote("Ahora mismo solo hay frases y gestos")
      if (r.state === "out") setNote("No se ha enviado. Prueba otra vez")
    })
  }
  const nombre = (who: string) => [...people, ...idos].find((p) => p.id === who)?.name ?? "Alguien"
  const rpc = async (fn: "danz_hotel_report" | "danz_hotel_kick", args: { p_who: string; p_reason: string } | { p_who: string }) => {
    try { const { data, error } = await auth.client!.rpc(fn, args as never); return error ? "error" : String((data as { state?: unknown } | null)?.state) } catch { return "error" }
  }
  const denunciar = (who: string, reason: string) => {
    setPerson(null)
    // se deja de oír ya, sin esperar a que nadie lo revise
    hotel.bloquear({ id: who, name: nombre(who) }, true)
    void rpc("danz_hotel_report", { p_who: who, p_reason: reason }).then((r) => setNote(r === "sent" ? "Denuncia enviada. Ya no verás lo que escriba" : r === "slow" ? "Has enviado muchas denuncias hoy. Ya no verás lo que escriba" : r === "gone" ? "Ya se ha ido de la sala" : "No se ha enviado la denuncia. Prueba otra vez"))
  }
  const expulsar = (who: string) => { setPerson(null); void rpc("danz_hotel_kick", { p_who: who }).then((r) => setNote(r === "done" ? (mod ? "Fuera del hotel durante una hora" : "Fuera de tu habitación durante una hora") : "No se ha podido expulsar")) }
  const toggleSound = () => { const on = !saved.sound; store({ ...saved, sound: on }); soundRef.current?.unlock(); soundRef.current?.setOn(on) }
  /** Se comparte o se descarga. */
  const share = (blob: Blob) => {
    const file = new File([blob], "hotel-danz.png", { type: "image/png" })
    const download = () => { const url = URL.createObjectURL(blob), a = document.createElement("a"); a.href = url; a.download = file.name; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 5_000) }
    if (comparte()) navigator.share({ files: [file], text: `Esto es HOTEL DANZ. Entra: https://${DIRECCION}` }).catch((e: unknown) => { if ((e as Error).name !== "AbortError") download() })
    else download()
  }
  /** Foto de la sala tal como se ve. */
  const photo = () => { setSheet(null); const c = canvasRef.current; if (c) postal(c, title).toBlob((blob) => { if (blob) share(blob); else setNote("No ha salido la foto") }, "image/png") }
  /** Fotomatón: destello, recorte alrededor de tu personaje y marco blanco. */
  const snap = () => {
    setFlash((v) => v + 1)
    window.setTimeout(() => {
      const c = canvasRef.current, w = worldRef.current
      if (!c || !w) return
      const at = w.onScreen(), dpr = c.width / Math.max(1, c.clientWidth), out = polaroid(c, at.x * dpr, at.y * dpr, Math.min(c.width, 74 * w.cam.k), savedRef.current.name)
      out.toBlob((blob) => { if (blob) setHands({ what: "foto", src: out.toDataURL("image/png"), blob }) }, "image/png")
    }, 420)
  }
  /** Un enlace a donde estás. En tu habitación, además, se abre la puerta. */
  const invitar = () => {
    if (!desk) { setSheet("people"); return }
    if (mineHome && !saved.open) store({ ...saved, open: true })
    void shareInvite("hotel", mineHome ? `casa-${id}` : here, mineHome ? "Te espero en mi habitación de HOTEL DANZ. Toca el enlace y entra." : `Te espero en HOTEL DANZ: ${def.name}. Toca el enlace y entra.`).then((r) => {
      if (r === "copied") setNote(mineHome ? "Puerta abierta y enlace copiado. No te vayas: sin ti se cierra" : "Enlace copiado: quien lo abra aparece en esta sala")
      else if (r === "failed") setNote(`Diles que estás en ${title}`)
      else if (r === "shared" && mineHome) setNote("Puerta abierta. No te vayas: sin ti se cierra")
    })
  }
  const applyLook = () => { store({ ...saved, look }); world.setSelf(saved.name, look); netRef.current?.update({ id, name: saved.name, look }); setSheet(null) }
  const mute = (who: string) => { const on = !muted.has(who); hotel.bloquear({ id: who, name: nombre(who) }, on); setPerson(null); setNote(on ? "Bloqueado: ahora es una sombra sin voz, y no entra en tu habitación" : "Vuelves a verle como siempre") }
  const others = Math.max(0, people.length - 1)
  const playing = hud.mine && hud.alive && !["idle", "lobby"].includes(hud.phase)
  const chosen = [...people, ...idos].find((p) => p.id === person), aqui = people.some((p) => p.id === person)
  const where = status === "online" ? (others ? `${others + 1} de ${ROOM_MAX} en la sala` : "Nadie más por aquí") : status === "connecting" ? "Conectando…" : status === "full" ? "Aforo completo" : status === "banned" ? `Fuera hasta ${until > Date.now() + 366 * 864e5 ? "nuevo aviso" : cuando(until)}` : status === "moved" ? "Has entrado desde otro sitio" : status === "shut" ? "Puerta cerrada" : guest ? "Sin cuenta: vas por libre" : why === "cerrado" ? "Directo aún sin abrir" : mineHome && !saved.open ? "Puerta cerrada" : "Sin conexión"
  const title = owner && !mineHome ? `Casa de ${censo.list.find((p) => p.id === owner)?.name ?? people.find((p) => p.id === owner)?.name ?? "alguien"}` : def.name
  const hint = owner && !mineHome ? "De visita: aquí decora quien vive en ella" : def.hint

  const go = useCallback((room: RoomId, who?: string) => {
    const lift = liftRef.current, to: Arrival = { room, owner: who, via: null }
    setSheet(null)
    const via = lift === null ? -1 : PORTALS.findIndex((p) => p.way === PORTALS[lift]!.way && p.room === room)
    if (lift === null || via < 0) { liftRef.current = null; hotelRef.current.travel({ ...to, drink: world.self.drink }); return }
    // en ascensor o en metro: se sale por la misma puerta del otro sitio
    liftRef.current = null
    nextStop.current = { ...to, via }
    world.depart(lift)
  }, [world])
  // quien mira dónde hay gente la ve al día
  const asks = ["map", "lift", "metro", "people", "play"].includes(sheet ?? "")
  useEffect(() => { if (asks && desk) void desk.go(place) }, [asks, desk, place])
  // cerrar el panel del ascensor o del metro es no cogerlo
  useEffect(() => { if (sheet !== "lift" && sheet !== "metro") liftRef.current = null }, [sheet])
  const openMap = () => { liftRef.current = null; setSheet(sheet === "map" ? null : "map") }

  const game = GAMES[hud.kind], llena = hud.phase === "lobby" && !hud.mine && hud.seats.length >= MAX_SEATS
  /** Hay partida y no la juegas: miras, o ya te han echado. */
  const fuera = !["idle", "lobby", "win"].includes(hud.phase) && !(hud.mine && hud.alive) || (hud.phase === "win" && !hud.mine)
  const cabinet = machine ? MACHINE_GAMES[machine] : null
  const run = playing && ((hud.kind === "pato" && ["music", "stop"].includes(hud.phase)) || (hud.kind === "karts" && hud.phase === "music"))
  const match = playing && hud.kind === "futbol" && hud.phase === "music"
  /** Las teclas del juego no le quitan el espacio al botón o al campo en el que estás. */
  const suelto = () => { const a = document.activeElement; return !a || a === document.body || a.matches(".hd-canvas,.hd-run") }
  useEffect(() => {
    if (!match) return
    const key = (e: KeyboardEvent) => { if (e.code === "Space" && !e.repeat && suelto()) { e.preventDefault(); world.shoot() } }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [match, world])
  useEffect(() => {
    if (!run) { world.setRun(false); return }
    const key = (e: KeyboardEvent) => { if ((e.code !== "Space" && e.code !== "ArrowUp") || (e.type === "keydown" && !suelto())) return; e.preventDefault(); if (!e.repeat) world.setRun(e.type === "keydown") }
    const stop = () => world.setRun(false)
    window.addEventListener("keydown", key); window.addEventListener("keyup", key); window.addEventListener("blur", stop)
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("keyup", key); window.removeEventListener("blur", stop); stop() }
  }, [run, world])

  // ---------- con teclado y lector de pantalla ----------
  const [voz, setVoz] = useState("")
  const pasos = useRef<(e: KeyboardEvent) => void>(() => {}); pasos.current = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !suelto() || sheet || person || hands || decor || machine || viaje || run) return
    const d = ({ ArrowUp: [-1, -1], ArrowDown: [1, 1], ArrowLeft: [-1, 1], ArrowRight: [1, -1] } as Record<string, [number, number]>)[e.key]
    if (d) { e.preventDefault(); world.paso(d[0], d[1]); setNovato(false); const c = world.cerca(); setVoz(c ? `Cerca: ${c.name}. Intro para usarlo.` : "") }
    if (e.key === "Enter" && !e.repeat) { const c = world.cerca(); if (c) { e.preventDefault(); c.usa() } }
  }
  useEffect(() => {
    const k = (e: KeyboardEvent) => pasos.current(e)
    window.addEventListener("keydown", k)
    if (suelto()) canvasRef.current?.focus({ preventScroll: true })
    return () => { window.removeEventListener("keydown", k) }
  }, [])
  // en casa ajena, el nombre puede llegar un poco después que tú
  useEffect(() => {
    const t = window.setTimeout(() => setVoz(`Estás en ${title}. ${hint}. Muévete con las flechas y usa lo que tengas cerca con Intro.`), 500)
    return () => window.clearTimeout(t)
  }, [title, hint])
  // el foco entra en el panel que se abre y vuelve a la sala al cerrarlo
  const abierto = sheet ?? (person ? `p${person}` : null), teniaPanel = useRef(false)
  useEffect(() => {
    if (abierto) { teniaPanel.current = true; const s = document.querySelector<HTMLElement>(".hd-room .hd-sheet"); if (s) { s.tabIndex = -1; s.focus({ preventScroll: true }) } }
    else if (teniaPanel.current) { teniaPanel.current = false; if (suelto()) canvasRef.current?.focus({ preventScroll: true }) }
  }, [abierto])

  // ---------- bolos: en tu turno se abre tu pista ----------
  const mia = hud.seats.findIndex((s) => s.id === id), miTurno = playing && hud.kind === "bolos" && hud.phase === "music" && hud.turno !== HECHO
  const aMiPista = () => { setSheet(null); setPerson(null); setHands({ what: "bolos", pista: mia, partida: true, ronda: hud.round }) }
  useEffect(() => {
    if (hud.kind !== "bolos" || !hud.mine) return
    if (hud.phase === "music") aMiPista()
    // al cerrar el turno se deja ver la última bola antes de volver a la sala
    if (hud.phase === "out") { const t = window.setTimeout(() => setHands((h) => (h?.what === "bolos" ? null : h)), 2_100); return () => window.clearTimeout(t) }
    if (hud.phase === "win" || hud.phase === "idle" || hud.phase === "ready") setHands((h) => (h?.what === "bolos" && (h.partida || hud.phase === "ready") ? null : h))
    // solo al cambiar de fase o de turno
  }, [hud.phase, hud.round, hud.kind, hud.mine]) // eslint-disable-line react-hooks/exhaustive-deps
  // ---------- trabajos con las manos ----------
  const faena = shift && JOBS[shift.job].mano ? shift.job : null
  useEffect(() => { setHands((h) => (faena ? { what: "faena", job: faena } : h?.what === "faena" ? null : h)) }, [faena])
  const enFaena = hands?.what === "faena"
  useEffect(() => { if (!enFaena) return; world.setBusy(true); return () => world.setBusy(false) }, [enFaena, world])
  const suelta = () => { if (hands?.what === "faena") hotelRef.current.endShift(); setHands(null) }
  const ruido = (r: Ruido) => { if (soundRef.current) suena(soundRef.current, r) }

  // el atrás del móvil: deja la partida o cierra lo que esté abierto antes de salir del hotel
  useBackStep(hud.mine && !["idle", "win"].includes(hud.phase), () => world.quit())
  useBackStep(shift !== null, () => hotelRef.current.endShift())
  useBackStep(viaje !== null, () => { if (viaje) hotelRef.current.travel(viaje) })
  useBackStep(decor !== null, () => setDecor(null))
  useBackStep(sheet !== null || person !== null, () => { setSheet(null); setPerson(null) })
  useBackStep(hands !== null, suelta)
  useBackStep(machine !== null, () => setMachine(null))
  // con teclado, Escape cierra lo que esté abierto
  const escape = useRef(() => {}); escape.current = () => { if (machine || viaje) return; if (sheet || person) { setSheet(null); setPerson(null) } else if (hands) suelta(); else if (decor) setDecor(null) }
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") escape.current() }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k) }, [])
  const ocupado = shift !== null || (hud.mine && hud.phase !== "idle")
  const alJuego = (k: Kind) => { const r = roomOfKind(k).id; if (r === here) setSheet("games"); else go(r) }
  const start = (k: Kind, bots: boolean) => { world.play(k, bots); setSheet(null) }
  const withBots = () => { const k = hud.kind; setBusca(true); world.quit(); window.setTimeout(() => world.play(k, true), 60) }
  const jobsHere = useMemo(() => (Object.keys(JOBS) as Job[]).filter((j) => JOBS[j].where.includes(here)), [here])
  const cta = shift || hud.phase !== "idle" || sheet || chosen || decor || hands ? null
    : def.kinds.length ? { label: def.kinds.length > 1 ? "Jugar" : `Jugar a ${GAMES[def.kinds[0]!].name}`, line: jobsHere.length ? "Con gente, con bots o trabajando aquí" : "Con gente o prueba con bots", act: () => setSheet("games") }
    : mineHome ? { label: "Decorar", line: "Coloca lo que tienes guardado", act: () => { setPerson(null); setDecor({ hold: null, r: 0, sel: null }) } }
    : here === "tienda" ? { label: "Comprar muebles", line: "Hoy hay algo a mitad de precio", act: () => setSheet("shop") }
    : here === "vestibulo" ? { label: "Jugar", line: "Elige un juego y te llevo", act: () => setSheet("play") }
    : here === "feria" || here === "playa" ? { label: "Subirse a algo", line: here === "feria" ? "Noria, tiovivo y montaña rusa" : "Tirolina y cañón", act: () => setSheet("rides") }
    : here === "cine" ? { label: "Sentarse", line: "La butaca libre más cercana", act: () => world.sentarse() }
    : here === "calle" ? { label: "Coger el metro", line: "Discos, bolera, nave y mercadillo", act: () => world.metro() }
    : jobsHere.length ? { label: "Trabajar aquí", line: JOBS[jobsHere[0]!].line, act: () => setSheet("jobs") } : null

  // el primer día propone una cosa cada vez, en cuanto se sabe andar
  const paso = pasoGuia(pocket), guia = paso < 0 || novato || shift || hud.phase !== "idle" || sheet || chosen || decor || hands || viaje ? null : {
    ...GUIA[paso]!, act: () => { const { id } = GUIA[paso]!; if (id === "juega") setSheet("play"); else if (id === "trabaja") setSheet("jobs"); else if (id === "compra") setSheet("shop"); else if (mineHome) setDecor({ hold: null, r: 0, sel: null }); else { liftRef.current = null; go("casa") } },
  }

  /** Ni cartel ni panel delante: hay sitio para los accesos de la esquina. */
  const despejado = ["idle", "lobby"].includes(hud.phase) && !hud.corte && !sheet && !chosen && !shift && !decor
  return <div className="hd-room" data-phase={hud.phase} data-game={hud.kind} data-status={status} data-room={here} data-bots={hud.bots} data-cerca={hands !== null}>
    <canvas ref={canvasRef} className="hd-canvas" tabIndex={0} role="application" aria-label={`${title}, en vista isométrica. Toca el suelo o usa las flechas para andar. Intro usa lo que tengas más cerca.`} />
    <p className="hd-oculto" role="status">{voz}</p>
    <div className="hd-top">
      <button type="button" className="hd-icon hd-dance" onClick={hotel.onExit}>← Salir</button>
      <button type="button" className="hd-place" onClick={() => setSheet(sheet === "people" ? null : "people")} aria-expanded={sheet === "people"}><strong>{title}{copy > 1 ? ` ${copy}` : ""}</strong><small className={`is-${status}`}>{where}</small></button>
      <button type="button" className="hd-icon hd-dance" onClick={openMap} aria-expanded={sheet === "map"}>Mapa</button>
      <button type="button" className="hd-icon hd-purse" onClick={() => setSheet(sheet === "pocket" ? null : "pocket")} aria-expanded={sheet === "pocket"} aria-label={`${pocket.coins} fichas. Ver desafíos`}><span className="hd-coins"><i aria-hidden="true" />{pocket.coins}</span>{sube.n > 0 && <em key={sube.key} className="hd-sube" aria-hidden="true">+{sube.n}</em>}</button>
    </div>

    {!mineHome && despejado && <button type="button" className="hd-home" onClick={() => { liftRef.current = null; go("casa") }}><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M8 1 1 7h2v8h4v-5h2v5h4V7h2z" /></svg>Mi habitación</button>}
    {(mineHome ? desk !== null : here !== "casa" && (desk !== null || guest)) && despejado && <button type="button" className="hd-home hd-invite" onClick={invitar}>{mineHome && !saved.open ? "Abrir e invitar" : "Invitar"}</button>}
    <Banner hud={hud} />
    {shift && !playing && <div className="hd-shift" role="status"><div><b>{shift.job === "botones" ? `Maleta para: ${roomDef(shift.to!).name}` : JOBS[shift.job].name}</b><span>{shift.job === "botones" ? `${floorName(roomDef(shift.to!).floor)} · ${shift.done + 1} de ${BAGS}` : shift.job === "limpieza" ? `${shift.done} de ${LITTER}` : `${shift.done} servidos`}</span></div><strong data-late={shift.left < 10}>{Math.ceil(shift.left)}</strong><button type="button" className="hd-chip" onClick={hotel.endShift}>Dejarlo</button></div>}
    {note && <p className="hd-note" role="status">{note}</p>}

    <div className="hd-oculto" role="log" aria-label="Lo que se dice en la sala">{dicho.map((d) => <p key={d.key}>{d.text}</p>)}</div>

    <div className="hd-bottom">
      {guia && <div className="hd-paso"><button type="button" onClick={guia.act}><small>Tu primer día · {GUIA.filter((_, i) => pocket.guia & (1 << i)).length + 1} de {GUIA.length}</small><b>{guia.name}</b><span>{guia.line}</span></button><button type="button" className="hd-icon" aria-label="Saltar el primer día" onClick={() => setPocket(sinGuia(pocket))}>✕</button></div>}
      {novato && !shift && !sheet && !chosen && !decor && !hands && hud.phase === "idle" && <p className="hd-guia">Toca el suelo para andar. Toca cualquier cosa para usarla.</p>}
      {sheet && sheet !== "shop" && (sheet !== "games" || hud.phase === "idle") && <button type="button" className="hd-cerrar" onClick={() => { setSheet(null); setPerson(null) }}>Cerrar ✕</button>}
      {sheet === "people" && <section className="hd-sheet" aria-label="Gente en la sala">
        <h2>{title}</h2><p>{floorName(def.floor)}. {hint}.</p>
        {others ? <ul>{people.filter((p) => p.id !== id).map((p) => <li key={p.id}><b>{p.name}</b><button type="button" className="hd-chip" aria-label={`Opciones de ${p.name}`} onClick={() => { setSheet(null); setPerson(p.id) }}>{muted.has(p.id) ? "Bloqueado" : "Opciones"}</button></li>)}</ul> : <p>{guest ? "Para ver a la gente y hablar hace falta cuenta: así sabemos quién entra y podemos expulsar a quien moleste." : status === "banned" ? `Estás fuera del hotel ${until > Date.now() + 366 * 864e5 ? "" : `hasta ${cuando(until)}, `}${porque(pena)}. Puedes seguir jugando y decorando a solas. Si crees que es un error, escríbenos en «Normas y ayuda».` : status === "full" ? "El hotel está lleno. En cuanto se vaya alguien, entras sin hacer nada." : status === "moved" ? "Tu cuenta está dentro desde otro dispositivo. Sal y vuelve a entrar para seguir aquí." : censo.total > 1 ? `Hay ${censo.total} personas en el hotel. Mira en el mapa dónde están.` : "Ahora mismo no hay nadie más en el hotel. En cuanto entre alguien, lo verás en el mapa."}</p>}
        {guest && <button type="button" className="hd-main" onClick={hotel.onAccount}>Entrar en mi cuenta</button>}
        {idos.length > 0 && <><h3>Has coincidido con</h3><ul>{idos.map((p) => <li key={p.id}><b>{p.name}</b><button type="button" className="hd-chip" aria-label={`Opciones de ${p.name}`} onClick={() => { setSheet(null); setPerson(p.id) }}>Opciones</button></li>)}</ul></>}
        {hotel.bloqueados.length > 0 && <><h3>Personas bloqueadas</h3><div className="hd-phrases">{hotel.bloqueados.map((p) => <button key={p.id} type="button" className="hd-chip" aria-label={`Desbloquear a ${p.name}`} onClick={() => hotel.bloquear(p, false)}>{p.name} ✕</button>)}</div></>}
        {saved.wins > 0 && <p className="hd-wins">Has ganado {saved.wins} {saved.wins === 1 ? "corona" : "coronas"}.</p>}
        <div className="hd-phrases"><button type="button" className="hd-chip" aria-pressed={saved.sound} onClick={toggleSound}>{saved.sound ? "Quitar sonido" : "Poner sonido"}</button>{saved.sound && <button type="button" className="hd-chip" aria-pressed={saved.musica} onClick={() => { const on = !saved.musica; store({ ...saved, musica: on }); soundRef.current?.setMusica(on) }}>{saved.musica ? "Quitar música" : "Poner música"}</button>}<button type="button" className="hd-chip" onClick={() => { world.cam.follow = true; setSheet(null) }}>Centrar en mi personaje</button><button type="button" className="hd-chip" onClick={() => setSheet("ayuda")}>Normas y ayuda</button></div>
      </section>}
      {sheet === "ayuda" && <section className="hd-sheet hd-ayuda" aria-label="Normas y ayuda"><h2>Normas y ayuda</h2><Ayuda /></section>}
      {ojo && !sheet && !person && <section className="hd-ojo" role="alertdialog" aria-label="¿Va todo bien?"><p><b>¿Te incomoda lo que dice {ojo.name}?</b> No tienes que contestar ni dar ningún dato.</p><div className="hd-phrases"><button type="button" className="hd-chip" onClick={() => { setPerson(ojo.id); setDenuncia(true); setOjo(null) }}>Denunciar</button><button type="button" className="hd-chip" onClick={() => { mute(ojo.id); setOjo(null) }}>Bloquear</button><button type="button" className="hd-chip" onClick={() => setOjo(null)}>No pasa nada</button></div></section>}
      {sheet === "map" && <MapPanel here={here} censo={censo} id={id} busy={playing} carrying={shift?.job === "botones"} onRoom={go} onPlace={(x, y) => { world.walk(x, y); setSheet(null) }} />}
      {sheet === "lift" && <LiftPanel here={here} censo={censo} id={id} onRoom={go} />}
      {sheet === "metro" && <MetroPanel here={here} censo={censo} onRoom={go} />}
      {sheet === "shop" && <ShopPanel pocket={pocket} onMeta={(o) => hotel.setPocket(quiero(pocket, CATALOG[o]!.id))} deal={here === "tienda"} onBuy={(o, deal) => { const next = buy(pocket, o, deal); pay(next, `${CATALOG[o]!.name}: está en tu armario`); if (next) hotel.event({ e: "buy" }) }} onClose={() => setSheet(null)} />}
      {sheet === "jobs" && <JobsPanel pocket={pocket} jobs={jobsHere.length && here !== "vestibulo" ? jobsHere : (Object.keys(JOBS) as Job[])} here={here} onStart={(j) => { hotel.startShift(j, here); setSheet(null) }} onGo={go} />}
      {sheet === "pocket" && <PocketPanel pocket={pocket} cuenta={hotel.cuenta} busy={ocupado} onJobs={() => setSheet("jobs")} onAlbum={() => setSheet("album")} reto={<RetoHoy pocket={pocket} here={here} busy={ocupado} onKind={alJuego} />} />}
      {sheet === "album" && <AlbumPanel pocket={pocket} here={here} busy={ocupado} onKind={alJuego} onRoom={go} />}
      {sheet === "games" && hud.phase === "idle" && <section className="hd-sheet" aria-label="Juegos de la sala">{def.kinds.map((k) => <div key={k} className="hd-game" data-kind={k}><h2>{GAMES[k].name}</h2><p>{GAMES[k].how}</p><div>{guest ? <button type="button" className="hd-ghost" onClick={hotel.onAccount}>Con gente: entra en tu cuenta</button> : <button type="button" className="hd-main" onClick={() => start(k, false)}>Jugar con gente</button>}<button type="button" className={guest ? "hd-main" : "hd-ghost"} onClick={() => start(k, true)}>Probar con bots</button></div></div>)}{jobsHere.map((j) => <div key={j} className="hd-job"><div><b>{JOBS[j].name}</b><small>{JOBS[j].how}</small></div><button type="button" className="hd-ghost" onClick={() => { hotel.startShift(j, here); setSheet(null) }}>Trabajar</button></div>)}<p>Con gente hacen falta {MIN_PEOPLE} personas y se avisa a todo el hotel. Los bots llevan «Bot» en el nombre y antena, y pagan menos fichas.</p></section>}
      {sheet === "play" && <PlayPanel here={here} censo={censo} id={id} busy={shift !== null} onRoom={go} onHere={() => setSheet("games")} onJobs={() => setSheet("jobs")} />}
      {sheet === "rides" && <RidePanel here={here} jobs={shift ? [] : jobsHere} onRide={(i) => { setSheet(null); world.subir(i) }} onJob={(j) => { hotel.startShift(j, here); setSheet(null) }} />}
      {sheet === "look" && <section className="hd-sheet" aria-label="Tu personaje"><header className="hd-probador"><Doll look={look} /><button type="button" className="hd-main" onClick={applyLook}>Ponérmelo</button></header><LookEditor look={look} onChange={setLook} /></section>}
      {sheet === "phrases" && <section className="hd-sheet is-short" aria-label="Frases y gestos">
        <div className="hd-emotes">{EMOTES.map((e, i) => <button key={e} type="button" aria-label={`Gesto ${e}`} onClick={() => { world.emote(i); setSheet(null) }}>{e}</button>)}</div>
        <div className="hd-phrases">{PHRASES.map((p, i) => <button key={p} type="button" className="hd-chip" onClick={() => { world.phrase(i); setSheet(null) }}>{p}</button>)}</div>
        <div className="hd-phrases" role="group" aria-label="Bailes">{BAILES.map((b, i) => <button key={b} type="button" className="hd-chip" aria-pressed={dance && world.self.baile === i} onClick={() => { world.baila(i); setDance(true); setSheet(null) }}>{b}</button>)}</div>
        <button type="button" className="hd-ghost" onClick={photo}>Hacer una foto de la sala</button>
        {guest && <button type="button" className="hd-link" onClick={hotel.onAccount}>Entra en tu cuenta para ver gente y escribir lo que quieras</button>}
      </section>}
      {chosen && !sheet && !decor && <section className="hd-sheet is-short" aria-label={chosen.name}><h2>{denuncia ? `Denunciar a ${chosen.name}` : chosen.name}</h2>{denuncia ? <><p>Enviamos sus últimos mensajes en esta sala. No sabrá quién ha sido.</p><div className="hd-phrases">{MOTIVOS.map(([k, t]) => <button key={k} type="button" className="hd-chip" onClick={() => denunciar(chosen.id, k)}>{t}</button>)}<button type="button" className="hd-chip" onClick={() => setDenuncia(false)}>Volver</button></div></> : <div className="hd-phrases">{aqui && <button type="button" className="hd-chip" onClick={() => { world.emote(0); setPerson(null) }}>Saludar</button>}<button type="button" className="hd-chip" onClick={() => mute(chosen.id)}>{muted.has(chosen.id) ? "Desbloquear" : "Bloquear"}</button><button type="button" className="hd-chip" onClick={() => setDenuncia(true)}>Denunciar</button>{(mod || (mineHome && aqui)) && <button type="button" className="hd-chip" onClick={() => expulsar(chosen.id)}>{mod ? "Expulsar del hotel" : "Expulsar de mi casa"}</button>}<button type="button" className="hd-chip" onClick={() => setPerson(null)}>Cerrar</button></div>}</section>}

      {decor && sheet !== "shop" && <DecorPanel pocket={pocket} decor={decor} setDecor={setDecor} onTurn={turn} onStore={() => { if (decor.sel !== null) { setPocket(stow(pocket, decor.sel)); setDecor({ hold: null, r: 0, sel: null }) } }} onStyle={(what, i) => pay(buyStyle(pocket, what, i), "")} onGrow={() => pay(grow(pocket), "Habitación ampliada")} onShop={() => setSheet("shop")} onDone={() => setDecor(null)} open={saved.open} onOpen={(open) => store({ ...saved, open })} />}

      {cta && <button type="button" className="hd-play" onClick={cta.act}><b>{cta.label}</b><small>{cta.line}</small></button>}
      {hud.phase === "lobby" && !sheet && <div className="hd-lobby is-regla"><p><b>{game.name}{hud.bots ? " con bots" : ""} {hud.bots || hud.humans >= MIN_PEOPLE ? `empieza en ${hud.left}` : `espera gente · ${hud.left}`}</b><span>{!hud.mine ? (llena ? `Lista completa: ${MAX_SEATS} personas. Entras en la siguiente` : `Van ${hud.seats.map((s) => s.name).join(", ")}. ${game.how}`) : hud.bots && busca ? "Seguimos avisando al hotel: quien venga juega contigo la siguiente." : hud.bots || hud.humans >= MIN_PEOPLE ? game.how : `Hotel avisado. Falta alguien más. ${game.how}`}</span></p>{!hud.mine ? (llena ? <button type="button" className={hud.otra ? "hd-ghost" : "hd-main"} onClick={() => world.again(!hud.otra)}>{hud.otra ? "Me borro" : "A la siguiente"}</button> : <button type="button" className="hd-main" onClick={() => world.play(hud.kind)}>Me apunto</button>) : <><button type="button" className="hd-ghost" onClick={() => world.quit()}>Salir</button>{hud.bots || hud.humans >= MIN_PEOPLE ? <button type="button" className="hd-main" onClick={() => world.startNow()}>Empezar ya</button> : <button type="button" className="hd-main" onClick={withBots}>Con bots</button>}</>}</div>}
      {hud.phase === "win" && hud.mine && !sheet && <div className="hd-lobby hd-otra"><p><b>{hud.otra ? "Repites" : "¿Otra?"}</b><span>{hud.next.length ? `Juegan la siguiente: ${hud.next.join(", ")}` : marca || `${game.name} otra vez, con quien se apunte`}</span></p><button type="button" className="hd-ghost" onClick={() => { if (hud.otra) world.again(false); else setSheet("play") }}>{hud.otra ? "Me borro" : "Otro juego"}</button>{!hud.otra && <button type="button" className="hd-main" onClick={() => world.again(true)}>Otra</button>}</div>}
      {fuera && !sheet && !chosen && <div className="hd-lobby"><p><b>Siguiente partida</b><span>{hud.next.length ? hud.next.join(", ") : `Apúntate y entras en cuanto acabe esta`}</span></p><button type="button" className={hud.otra ? "hd-ghost" : "hd-main"} onClick={() => world.again(!hud.otra)}>{hud.otra ? "Me borro" : "Me apunto"}</button></div>}
      {run && <button type="button" className="hd-run" data-stop={hud.phase === "stop"} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); world.setRun(true) }} onPointerUp={() => world.setRun(false)} onPointerCancel={() => world.setRun(false)} onContextMenu={(e) => e.preventDefault()}>{hud.phase === "stop" ? "¡Quieto!" : hud.kind === "karts" ? "Acelerar" : "Mantén para andar"}</button>}
      {match && <button type="button" className="hd-run" onPointerDown={() => world.shoot()} onContextMenu={(e) => e.preventDefault()}>Chutar</button>}
      {miTurno && !hands && <button type="button" className="hd-main" onClick={aMiPista}>Volver a tu pista</button>}
      {playing && hud.phase !== "win" && <button type="button" className="hd-ghost hd-quit" onClick={() => world.quit()}>Dejar la partida</button>}

      {!playing && !decor && <div className="hd-bar">
        <button type="button" className="hd-icon" aria-label="Frases y gestos" aria-expanded={sheet === "phrases"} onClick={() => setSheet(sheet === "phrases" ? null : "phrases")}>☺</button>
        {guest || !hotel.chat
          ? <button type="button" className="hd-fake" onClick={() => setSheet(sheet === "phrases" ? null : "phrases")}>{guest ? "Di algo…" : "Frases y gestos"}</button>
          : <form onSubmit={say}><input value={text} onChange={(e) => setText(e.target.value)} maxLength={CHAT_MAX} placeholder="Di algo…" aria-label="Mensaje" autoComplete="off" enterKeyHint="send" /></form>}
        <button type="button" className="hd-icon hd-dance" aria-pressed={dance} onClick={() => { world.toggleDance(); setDance(world.self.dance) }}>{dance ? "Parar" : "Bailar"}</button>
        <button type="button" className="hd-icon" aria-label="Cambiar de ropa" aria-expanded={sheet === "look"} onClick={() => setSheet(sheet === "look" ? null : "look")}><svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M5 2h1v1h4V2h1l4 2v4h-3v6H4V8H1V4z" /></svg></button>
      </div>}
    </div>
    {hands && !sheet && !decor && (hands.what === "noche" ? <NochePanel noches={hotel.noches} onClose={() => setHands(null)} /> : hands.what === "foto" ? <FotoPanel src={hands.src} onSave={() => share(hands.blob)} onClose={() => setHands(null)} />
      : hands.what === "notas" ? <InstrumentoPanel kind={hands.kind} onNote={(n) => world.touch(hands.i, n)} onClose={() => setHands(null)} />
      : hands.what === "bolos" ? <BolosPanel key={`${hands.pista}-${hands.ronda}`} ronda={hands.ronda} pista={hands.pista} inicio={hands.partida ? { en: world.pistas[hands.pista]!.en, bolas: hud.turno === null ? 0 : 1 } : null} tanteo={hands.partida ? hud.tanteo.map((p) => ({ name: p.name, puntos: p.puntos, yo: p.id === id, hecho: p.hecho })) : null} onTira={(t, en) => world.bola(hands.pista, t, en)} onRuido={ruido} onFin={() => setHands(null)} onClose={suelta} />
      : hands.what === "faena" ? (shift ? <FaenaPanel key={hands.job} job={hands.job} name={JOBS[hands.job].name} left={shift.left} done={shift.done} onDone={(paga) => hotelRef.current.served(here, paga)} onRuido={ruido} onClose={suelta} /> : null)
      : <PruebaPanel kind={hands.kind} onScore={(n) => world.touch(hands.i, n)} onClose={() => setHands(null)} />)}
    {viaje && <MetroViaje look={saved.look} to={roomDef(viaje.room).name} onEnd={() => hotelRef.current.travel(viaje)} />}
    {flash > 0 && <div key={flash} className="hd-flash" />}
    {cabinet?.load && createPortal(<div className="hd-machine" role="dialog" aria-label={cabinet.name}><Suspense fallback={<p role="status">Encendiendo {cabinet.name}…</p>}><cabinet.load onBack={() => setMachine(null)} /></Suspense></div>, document.body)}
  </div>
}

