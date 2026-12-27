import "@fontsource/bungee/latin-400.css"
import { Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from "react"
import { createPortal } from "react-dom"
import { useAuth } from "../../auth/AuthProvider"
import { CUTS, HAIRS, loadLook as loadIdleLook, SKINS } from "../idle/doll-look.ts"
import { AVATAR_H, AVATAR_W, avatarSprite, TEE_COLORS, type Dir } from "../idle/studio/avatar.ts"
import { StudioSound } from "../idle/studio/sound.ts"
import { MACHINE_GAMES } from "./machines.tsx"
import { COLORS, dangerTime, type Kind } from "./partida.ts"
import { HotelNet, ROOM_MAX, type NetStatus } from "./net.ts"
import { PLACES } from "./room.ts"
import { ACCESSORIES, CHAT_MAX, cleanChat, cleanName, DEFAULT_LOOK, EMOTES, NAME_MAX, PANTS, parseLook, PHRASES, PLAIN_SHIRTS, randomLook, specOf, type Look } from "./wire.ts"
import { HotelWorld, type Hud } from "./world.ts"
import "./hotel.css"

const KEY = "danz-hotel-v1"
type Saved = { name: string; look: Look; wins: number; sound: boolean }

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Saved> | null
    if (raw) return { name: cleanName(raw.name), look: parseLook(raw.look) ?? DEFAULT_LOOK, wins: Number.isInteger(raw.wins) && raw.wins! >= 0 ? raw.wins! : 0, sound: raw.sound !== false }
    // quien ya jugaba al Idle Studio entra con su misma cara
    const d = loadIdleLook(localStorage)
    return { name: "", look: parseLook([d.skin, d.hair, d.cut, d.tee, d.gender, 0, 0]) ?? DEFAULT_LOOK, wins: 0, sound: true }
  } catch { return { name: "", look: DEFAULT_LOOK, wins: 0, sound: true } }
}
const save = (s: Saved) => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* sigue sin guardar */ } }

const ROWS_LOOK: Array<{ label: string; at: number; colors?: string[]; names?: string[] }> = [
  { label: "Cuerpo", at: 4, names: ["Él", "Ella"] },
  { label: "Piel", at: 0, colors: SKINS },
  { label: "Corte", at: 2, names: CUTS },
  { label: "Pelo", at: 1, colors: HAIRS },
  { label: "Camiseta", at: 3, colors: [...TEE_COLORS.map((t) => t.shirt), ...PLAIN_SHIRTS] },
  { label: "Pantalón", at: 5, colors: PANTS },
  { label: "Extra", at: 6, names: ACCESSORIES.map((a) => a.name) },
]

function Doll({ look }: { look: Look }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    const ctx = ref.current?.getContext("2d")
    if (!ctx) return
    ctx.clearRect(0, 0, AVATAR_W * 2, AVATAR_H * 2)
    ctx.drawImage(avatarSprite(specOf(look), (["se", "sw", "nw", "ne"] as Dir[])[turn]!, "stand", 0), 0, 0)
  }, [look, turn])
  return <button type="button" className="hd-doll" onClick={() => setTurn((turn + 1) % 4)} aria-label="Girar el personaje"><canvas ref={ref} width={AVATAR_W * 2} height={AVATAR_H * 2} /><small>Toca para girar</small></button>
}

function LookEditor({ look, onChange }: { look: Look; onChange: (look: Look) => void }) {
  const set = (at: number, v: number) => { const next = look.slice() as Look; next[at] = v; onChange(next) }
  return <div className="hd-look">
    {ROWS_LOOK.map((row) => <div key={row.label} className="hd-row" role="group" aria-label={row.label}><span>{row.label}</span><div>
      {(row.colors ?? row.names)!.map((v, i) => row.colors
        ? <button key={v} type="button" className="hd-swatch" style={{ background: v }} aria-label={`${row.label} ${i + 1}`} aria-pressed={look[row.at] === i} onClick={() => set(row.at, i)} />
        : <button key={v} type="button" className="hd-chip" aria-pressed={look[row.at] === i} onClick={() => set(row.at, i)}>{v}</button>)}
    </div></div>)}
  </div>
}

export default function HotelDanz({ onBack, onAccount }: { onBack: () => void; onAccount: () => void }) {
  const [saved, setSaved] = useState(load)
  const [inside, setInside] = useState(false)
  const [height, setHeight] = useState<number | null>(null)
  // con el teclado abierto, la sala se encoge en vez de quedar tapada
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const fit = () => setHeight(vv.scale > 1.05 ? null : Math.round(vv.height))
    fit()
    vv.addEventListener("resize", fit)
    return () => vv.removeEventListener("resize", fit)
  }, [])
  const store = useCallback((s: Saved) => { setSaved(s); save(s) }, [])
  return createPortal(<div className="hd-root" style={height ? { height } : undefined}>
    {inside ? <Room saved={saved} store={store} onBack={onBack} onAccount={onAccount} /> : <Entrance saved={saved} store={store} onBack={onBack} onEnter={() => setInside(true)} />}
  </div>, document.body)
}

function Entrance({ saved, store, onBack, onEnter }: { saved: Saved; store: (s: Saved) => void; onBack: () => void; onEnter: () => void }) {
  const [name, setName] = useState(saved.name)
  const [look, setLook] = useState(saved.look)
  const ok = cleanName(name)
  const enter = (e: FormEvent) => { e.preventDefault(); if (!ok) return; store({ ...saved, name: ok, look }); onEnter() }
  return <form className="hd-entrance" onSubmit={enter}>
    <header><button type="button" className="hd-icon" onClick={onBack} aria-label="Volver a ARCADANZ">←</button><div><span className="hd-kicker">Sala común en directo</span><h1>HOTEL DANZ</h1></div></header>
    <div className="hd-card">
      <Doll look={look} />
      <label className="hd-name"><span>¿Cómo te llamas aquí?</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} placeholder="Tu mote" autoComplete="off" enterKeyHint="go" /></label>
      <button type="button" className="hd-ghost" onClick={() => setLook(randomLook())}>Al azar</button>
      <LookEditor look={look} onChange={setLook} />
    </div>
    <footer><button type="submit" className="hd-main" disabled={!ok}>{ok ? "Entrar al club" : "Pon un mote para entrar"}</button><small>Quien esté en la sala verá tu mote, tu personaje y lo que escribas. No se guarda nada.</small></footer>
  </form>
}

const GAMES: Record<Kind, { name: string; line: string; how: string }> = {
  silla: { name: "La Silla", line: "Cuando pare la música, siéntate", how: "Da vueltas con la música. Al parar, toca una silla libre." },
  colores: { name: "Colores", line: "Corre al color que se cante", how: "Toca una baldosa del color que salga antes de que se apague el resto." },
  tiburon: { name: "Tiburones", line: "Nada lejos de las franjas rojas", how: "Las franjas rojas son su camino. Toca agua azul para apartarte." },
  karts: { name: "Karts", line: "Tres vueltas al circuito", how: "Mantén pulsado para acelerar y suelta antes de cada curva. Si entras pasado, trompo." },
  bomba: { name: "La Bomba", line: "Pásala antes de que explote", how: "Toca el suelo para correr. Si la llevas, choca con alguien; si no, aléjate." },
  pintura: { name: "Pintura", line: "Pisa más baldosas que nadie", how: "Todo lo que pisas se queda de tu color. A los 30 segundos se cuenta." },
  pato: { name: "El Pato", line: "Avanza cuando no te mire", how: "Mantén pulsado para andar. Suelta en cuanto el pato se gire." },
}

const EMPTY: Hud = { kind: "silla", target: -1, stat: "", held: false, phase: "idle", round: 0, left: 0, seats: [], mine: false, alive: false, seated: false, free: 0, champ: null, iWon: false }

function Room({ saved, store, onBack, onAccount }: { saved: Saved; store: (s: Saved) => void; onBack: () => void; onAccount: () => void }) {
  const auth = useAuth()
  const guest = !auth.user
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const savedRef = useRef(saved)
  savedRef.current = saved
  const soundRef = useRef<StudioSound | null>(null)
  const worldRef = useRef<HotelWorld | null>(null)
  const netRef = useRef<HotelNet | null>(null)
  const [id] = useState(() => crypto.randomUUID())
  const [hud, setHud] = useState<Hud>(EMPTY)
  const [status, setStatus] = useState<NetStatus>(auth.client ? "connecting" : "offline")
  const [people, setPeople] = useState<Array<{ id: string; name: string }>>([])
  const [room, setRoom] = useState(1)
  const [sheet, setSheet] = useState<"phrases" | "look" | "people" | "map" | "games" | null>(null)
  const [person, setPerson] = useState<string | null>(null)
  const [muted, setMuted] = useState<ReadonlySet<string>>(new Set())
  const [note, setNote] = useState("")
  const [text, setText] = useState("")
  const [look, setLook] = useState(saved.look)
  const [dance, setDance] = useState(false)
  const [machine, setMachine] = useState<string | null>(null)

  if (!worldRef.current) {
    worldRef.current = new HotelWorld({ id, name: saved.name, look: saved.look }, {
      onHud: setHud,
      onPerson: setPerson,
      onNote: setNote,
      onMachine: (game) => { if (MACHINE_GAMES[game]?.load) setMachine(game); else setNote("Esta máquina llega pronto") },
      onSound: (kind) => {
        const s = soundRef.current
        if (!s) return
        if (kind === "say") s.blip(740, 0.05, "square", 0.03)
        if (kind === "sit") s.blip(330, 0.12, "triangle", 0.14)
        if (kind === "drink") { s.blip(1200, 0.06, "sine", 0.08); window.setTimeout(() => s.blip(1500, 0.08, "sine", 0.08), 80) }
        if (kind === "alert") { s.blip(880, 0.1, "square", 0.07); window.setTimeout(() => s.blip(880, 0.1, "square", 0.07), 140); navigator.vibrate?.(40) }
        if (kind === "splash") { s.blip(420, 0.18, "sine", 0.16); window.setTimeout(() => s.blip(190, 0.22, "sine", 0.14), 60) }
        if (kind === "slide") [300, 380, 470, 580].forEach((f, i) => window.setTimeout(() => s.blip(f, 0.12, "triangle", 0.08), i * 330))
        if (kind === "kick") s.blip(140, 0.09, "sine", 0.22)
        if (kind === "goal") s.fanfare()
        if (kind === "boom") { s.blip(90, 0.4, "sawtooth", 0.2); window.setTimeout(() => s.blip(50, 0.5, "triangle", 0.25), 60); navigator.vibrate?.(120) }
        if (kind === "fire") { s.blip(620, 0.08, "square", 0.03); window.setTimeout(() => s.blip(110, 0.2, "triangle", 0.1), 70) }
        if (kind === "crash") { s.blip(260, 0.35, "sawtooth", 0.09); navigator.vibrate?.(60) }
        if (kind === "stop") { s.setMusic(false); s.blip(180, 0.25, "sawtooth", 0.12); navigator.vibrate?.(60) }
        if (kind === "music" || kind === "win") s.setMusic(true)
        if (kind === "out") { s.blip(220, 0.2, "triangle", 0.12); window.setTimeout(() => s.blip(165, 0.35, "triangle", 0.12), 160) }
        if (kind === "win") s.fanfare()
      },
    })
  }
  const world = worldRef.current
  // solo en desarrollo: las pruebas miran dónde está cada persona
  if ((import.meta as ImportMeta & { env: Record<string, unknown> }).env.DEV) (window as unknown as { __hotel?: HotelWorld }).__hotel = world

  // con una recreativa abierta la sala calla, pero la conexión sigue
  useEffect(() => {
    if (!machine) return
    world.paused = true
    world.setBusy(true)
    soundRef.current?.suspend()
    return () => { world.paused = false; world.setBusy(false); soundRef.current?.resume() }
  }, [machine, world])
  // la música vuelve en cuanto acaba la ronda
  useEffect(() => { if (hud.phase !== "stop" || hud.kind !== "silla") soundRef.current?.setMusic(true) }, [hud.phase, hud.kind])
  useEffect(() => { if (hud.phase === "win" && hud.iWon) store({ ...savedRef.current, wins: savedRef.current.wins + 1 }) }, [hud.phase, hud.iWon, store])
  useEffect(() => { if (!note) return; const t = window.setTimeout(() => setNote(""), 2200); return () => window.clearTimeout(t) }, [note])

  useEffect(() => {
    const sound = new StudioSound()
    sound.zone = "music"
    sound.on = savedRef.current.sound
    soundRef.current = sound
    const unlock = () => { if (!worldRef.current?.paused) sound.unlock() }
    window.addEventListener("pointerdown", unlock)
    unlock()
    return () => { window.removeEventListener("pointerdown", unlock); sound.dispose(); soundRef.current = null }
  }, [])

  // conexión: se corta al minuto de tener la pestaña oculta y vuelve al mirarla
  const client = auth.client
  useEffect(() => {
    if (!client || auth.loading) return
    let timer = 0
    const open = () => {
      const net = new HotelNet(client, { id, name: savedRef.current.name, look: savedRef.current.look, guest }, {
        onStatus: (s, n) => {
          setStatus(s); setRoom(n)
          if (s === "offline" || s === "full") { world.goSolo(); setPeople([]) }
        },
        onMembers: (members, host) => {
          const first = !world.linked
          world.setMembers(members, host)
          setPeople(members.map(({ id, name }) => ({ id, name })))
          if (first) window.setTimeout(() => world.announce(), 500)
        },
        onWire: (from, msg) => world.receive(from, msg),
      })
      netRef.current = net
      world.send = (msg) => net.send(msg)
      net.connect()
    }
    const close = () => { netRef.current?.close(); netRef.current = null; world.send = () => {}; world.goSolo() }
    const visibility = () => {
      if (document.hidden) {
        soundRef.current?.suspend()
        netRef.current?.setAway(true)
        timer = window.setTimeout(() => { close(); setPeople([]) }, 60_000)
      } else {
        window.clearTimeout(timer)
        if (!world.paused) soundRef.current?.resume()
        if (netRef.current) { netRef.current.setAway(false); netRef.current.send({ t: "hola" }) } else open()
      }
    }
    open()
    document.addEventListener("visibilitychange", visibility)
    return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", visibility); close() }
  }, [client, auth.loading, guest, id, world])

  // lienzo, cámara y toques
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d", { alpha: false })
    if (!canvas || !ctx) return
    world.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let raf = 0, last = performance.now(), w = 0, h = 0, dpr = 1
    const resize = () => {
      const r = canvas.getBoundingClientRect()
      dpr = Math.min(3, window.devicePixelRatio || 1); w = r.width; h = r.height
      canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr))
      if (!world.cam.k) world.cam.k = Math.max(1, w < 700 ? Math.floor(1.55 * dpr) : Math.round(2 * dpr))
      world.cam.set = false
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    const loop = (now: number) => {
      const dt = Math.min(0.25, (now - last) / 1000)
      last = now
      world.update(dt, now)
      world.render(ctx, w, h, dpr, now, dt)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    const pointers = new Map<number, { x: number; y: number }>()
    let start: { x: number; y: number; cx: number; cy: number } | null = null, dragged = false, pinch: { d: number; k: number } | null = null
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
      if (pointers.size === 1) { start = { ...p, cx: world.cam.x, cy: world.cam.y }; dragged = false }
      else { const [a, b] = [...pointers.values()]; pinch = { d: Math.max(1, Math.hypot(a!.x - b!.x, a!.y - b!.y)), k: world.cam.k }; dragged = true }
    }
    const move = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return
      const p = local(e)
      pointers.set(e.pointerId, p)
      if (pinch && pointers.size > 1) { const [a, b] = [...pointers.values()]; zoom(pinch.k * (Math.hypot(a!.x - b!.x, a!.y - b!.y) / pinch.d), (a!.x + b!.x) / 2, (a!.y + b!.y) / 2); return }
      if (!start) return
      if (!dragged && Math.hypot(p.x - start.x, p.y - start.y) > 9) { dragged = true; start.cx = world.cam.x - (p.x - start.x); start.cy = world.cam.y - (p.y - start.y) }
      if (dragged) { world.cam.follow = false; world.cam.x = start.cx + p.x - start.x; world.cam.y = start.cy + p.y - start.y }
    }
    const up = (e: PointerEvent) => {
      const p = local(e)
      pointers.delete(e.pointerId)
      if (pointers.size < 2) pinch = null
      if (!pointers.size) {
        if (start && !dragged && e.type === "pointerup") { world.tap(p.x, p.y, world.cam.k / dpr); setDance(world.self.dance); setSheet(null) }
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

  const say = (e: FormEvent) => { e.preventDefault(); const m = cleanChat(text); if (m) world.chat(m); setText("") }
  const toggleSound = () => { const on = !saved.sound; store({ ...saved, sound: on }); soundRef.current?.unlock(); soundRef.current?.setOn(on) }
  /** Foto de la sala tal como se ve: se comparte o se descarga. */
  const photo = () => {
    setSheet(null)
    canvasRef.current?.toBlob((blob) => {
      if (!blob) { setNote("No ha salido la foto"); return }
      const file = new File([blob], "hotel-danz.png", { type: "image/png" })
      const download = () => { const url = URL.createObjectURL(blob), a = document.createElement("a"); a.href = url; a.download = file.name; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 5_000) }
      if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) navigator.share({ files: [file] }).catch((e: unknown) => { if ((e as Error).name !== "AbortError") download() })
      else download()
    }, "image/png")
  }
  const applyLook = () => { store({ ...saved, look }); world.setSelf(saved.name, look); netRef.current?.update({ id, name: saved.name, look, guest }); setSheet(null) }
  const mute = (who: string) => { const next = new Set(muted); if (next.has(who)) next.delete(who); else next.add(who); world.muted = next; setMuted(next); setPerson(null) }
  const others = Math.max(0, people.length - 1)
  const playing = hud.mine && hud.alive && !["idle", "lobby"].includes(hud.phase)
  const chosen = people.find((p) => p.id === person)
  const where = status === "online" ? (others ? `${others + 1} de ${ROOM_MAX} en la sala` : "Solo la casa y tú") : status === "connecting" ? "Conectando…" : status === "full" ? "Todo lleno" : "Sin conexión"

  const game = GAMES[hud.kind]
  const cabinet = machine ? MACHINE_GAMES[machine] : null
  const run = playing && ((hud.kind === "pato" && ["music", "stop"].includes(hud.phase)) || (hud.kind === "karts" && hud.phase === "music"))
  useEffect(() => {
    if (!run) { world.setRun(false); return }
    const key = (e: KeyboardEvent) => { if (e.code !== "Space" && e.code !== "ArrowUp") return; e.preventDefault(); if (!e.repeat) world.setRun(e.type === "keydown") }
    const stop = () => world.setRun(false)
    window.addEventListener("keydown", key); window.addEventListener("keyup", key); window.addEventListener("blur", stop)
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("keyup", key); window.removeEventListener("blur", stop); stop() }
  }, [run, world])

  return <div className="hd-room" data-phase={hud.phase} data-game={hud.kind} data-status={status}>
    <canvas ref={canvasRef} className="hd-canvas" aria-label="La sala del hotel en vista isométrica. Toca el suelo para andar." />
    <div className="hd-top">
      <button type="button" className="hd-icon" onClick={onBack} aria-label="Salir del hotel">←</button>
      <button type="button" className="hd-place" onClick={() => setSheet(sheet === "people" ? null : "people")} aria-expanded={sheet === "people"}><strong>Hotel DANZ{room > 1 ? ` ${room}` : ""}</strong><small className={`is-${status}`}>{where}</small></button>
      <button type="button" className="hd-icon hd-dance" onClick={() => setSheet(sheet === "map" ? null : "map")} aria-expanded={sheet === "map"}>Ir a…</button>
      <button type="button" className="hd-icon" onClick={() => { world.cam.follow = true }} aria-label="Centrar en mi personaje">◎</button>
      <button type="button" className="hd-icon" onClick={toggleSound} aria-pressed={saved.sound} aria-label={saved.sound ? "Quitar sonido" : "Poner sonido"}>♪</button>
    </div>

    <Banner hud={hud} />
    {note && <p className="hd-note" role="status">{note}</p>}

    <div className="hd-bottom">
      {sheet === "people" && <section className="hd-sheet" aria-label="Gente en la sala">
        <h2>Gente en la sala</h2>
        {others ? <ul>{people.filter((p) => p.id !== id).map((p) => <li key={p.id}><b>{p.name}</b><button type="button" className="hd-chip" aria-pressed={muted.has(p.id)} onClick={() => mute(p.id)}>{muted.has(p.id) ? "Oír otra vez" : "Silenciar"}</button></li>)}</ul> : <p>Ahora mismo estás con la gente de la casa. Avisa a alguien: en cuanto entre, os veis aquí.</p>}
        {saved.wins > 0 && <p className="hd-wins">Has ganado {saved.wins} {saved.wins === 1 ? "corona" : "coronas"}.</p>}
      </section>}
      {sheet === "map" && <section className="hd-sheet" aria-label="Ir a"><h2>¿A dónde vas?</h2><div className="hd-list">{PLACES.map((p) => <button key={p.name} type="button" disabled={playing} onClick={() => { world.walk(p.x, p.y); setSheet(null) }}><b>{p.name}</b><small>{p.hint}</small></button>)}</div></section>}
      {sheet === "games" && hud.phase === "idle" && <section className="hd-sheet" aria-label="Juegos de la sala"><h2>¿A qué jugamos?</h2><div className="hd-list">{(Object.keys(GAMES) as Kind[]).map((k) => <button key={k} type="button" data-kind={k} onClick={() => { world.play(k); setSheet(null) }}><b>{GAMES[k].name}</b><small>{GAMES[k].line}</small></button>)}</div><p>Avisa a toda la sala. Si sois menos de cuatro, juega también la casa.</p></section>}
      {sheet === "look" && <section className="hd-sheet" aria-label="Tu personaje"><Doll look={look} /><LookEditor look={look} onChange={setLook} /><button type="button" className="hd-main" onClick={applyLook}>Ponérmelo</button></section>}
      {sheet === "phrases" && <section className="hd-sheet is-short" aria-label="Frases y gestos">
        <div className="hd-emotes">{EMOTES.map((e, i) => <button key={e} type="button" aria-label={`Gesto ${e}`} onClick={() => { world.emote(i); setSheet(null) }}>{e}</button>)}</div>
        <div className="hd-phrases">{PHRASES.map((p, i) => <button key={p} type="button" className="hd-chip" onClick={() => { world.phrase(i); setSheet(null) }}>{p}</button>)}</div>
        <button type="button" className="hd-ghost" onClick={photo}>Hacer una foto de la sala</button>
        {guest && <button type="button" className="hd-link" onClick={onAccount}>Entra en tu cuenta para escribir lo que quieras</button>}
      </section>}
      {chosen && !sheet && <section className="hd-sheet is-short" aria-label={chosen.name}><h2>{chosen.name}</h2><div className="hd-phrases"><button type="button" className="hd-chip" onClick={() => { world.emote(0); setPerson(null) }}>Saludar</button><button type="button" className="hd-chip" onClick={() => mute(chosen.id)}>{muted.has(chosen.id) ? "Oír otra vez" : "Silenciar"}</button><button type="button" className="hd-chip" onClick={() => setPerson(null)}>Cerrar</button></div></section>}

      {hud.phase === "idle" && !sheet && !chosen && <button type="button" className="hd-play" onClick={() => setSheet("games")}><b>Jugar en grupo</b><small>{hud.champ ? `La corona es de ${hud.champ}` : "Siete juegos: karts, bomba, pintura…"}</small></button>}
      {hud.phase === "lobby" && <div className="hd-lobby"><p><b>{game.name} empieza en {hud.left}</b><span>{hud.mine ? game.how : `${hud.seats.map((s) => s.name).join(", ")}${hud.seats.length < 4 ? " + la casa" : ""}`}</span></p>{hud.mine ? <><button type="button" className="hd-ghost" onClick={() => world.quit()}>Salir</button><button type="button" className="hd-main" onClick={() => world.startNow()}>Empezar ya</button></> : <button type="button" className="hd-main" onClick={() => world.play(hud.kind)}>Me apunto</button>}</div>}
      {run && <button type="button" className="hd-run" data-stop={hud.phase === "stop"} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); world.setRun(true) }} onPointerUp={() => world.setRun(false)} onPointerCancel={() => world.setRun(false)} onContextMenu={(e) => e.preventDefault()}>{hud.phase === "stop" ? "¡Quieto!" : hud.kind === "karts" ? "Acelerar" : "Mantén para andar"}</button>}
      {playing && hud.phase !== "win" && <button type="button" className="hd-ghost hd-quit" onClick={() => world.quit()}>Dejar la partida</button>}

      {!playing && <div className="hd-bar">
        <button type="button" className="hd-icon" aria-label="Frases y gestos" aria-expanded={sheet === "phrases"} onClick={() => setSheet(sheet === "phrases" ? null : "phrases")}>☺</button>
        {guest
          ? <button type="button" className="hd-fake" onClick={() => setSheet(sheet === "phrases" ? null : "phrases")}>Di algo…</button>
          : <form onSubmit={say}><input value={text} onChange={(e) => setText(e.target.value)} maxLength={CHAT_MAX} placeholder="Di algo…" aria-label="Mensaje" autoComplete="off" enterKeyHint="send" /></form>}
        <button type="button" className="hd-icon hd-dance" aria-pressed={dance} onClick={() => { world.toggleDance(); setDance(world.self.dance) }}>{dance ? "Parar" : "Bailar"}</button>
        <button type="button" className="hd-icon" aria-label="Cambiar de ropa" aria-expanded={sheet === "look"} onClick={() => setSheet(sheet === "look" ? null : "look")}><svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M5 2h1v1h4V2h1l4 2v4h-3v6H4V8H1V4z" /></svg></button>
      </div>}
    </div>
    {cabinet?.load && createPortal(<div className="hd-machine" role="dialog" aria-label={cabinet.name}><Suspense fallback={<p role="status">Encendiendo {cabinet.name}…</p>}><cabinet.load onBack={() => setMachine(null)} /></Suspense></div>, document.body)}
  </div>
}

function Banner({ hud }: { hud: Hud }) {
  const out = hud.mine && !hud.alive
  const left = hud.seats.filter((s) => s.alive).length
  const color = COLORS[hud.target], act = hud.mine && hud.alive
  const still = hud.kind === "silla" ? `${hud.free} ${hud.free === 1 ? "silla" : "sillas"}` : GAMES[hud.kind].line
  const titles: Partial<Record<Hud["phase"], [string, string]>> = hud.kind === "silla" ? {
    music: ["Dando vueltas", act ? "Cuando pare, toca una silla" : `Quedan ${left}`],
    stop: act && !hud.seated ? ["¡SIÉNTATE!", "Toca una silla libre"] : [hud.seated ? "¡Tienes silla!" : "¡Se paró!", `Quedan ${hud.free} libres`],
    out: [out ? "Sin silla" : hud.mine ? "¡Sigues dentro!" : "Uno menos", out ? "A la grada a mirar" : `Quedan ${left}`],
  } : hud.kind === "colores" ? {
    music: ["Atención…", act ? "Mira dónde está cada color" : `Quedan ${left}`],
    stop: [`${color?.mark ?? ""} ${color?.name.toUpperCase() ?? ""}`, act ? "¡Corre a ese color!" : `Quedan ${left}`],
    out: [out ? "¡Al vacío!" : act ? "¡Sigues dentro!" : "Se apaga", `Quedan ${left}`],
  } : hud.kind === "tiburon" ? {
    music: ["Agua tranquila", act ? "De momento" : `Quedan ${left}`],
    stop: ["¡TIBURÓN!", act ? "Sal de las franjas rojas" : `Quedan ${left}`],
    out: [out ? "¡Ñam!" : act ? "¡Sigues nadando!" : "Pasan…", `Quedan ${left}`],
  } : hud.kind === "karts" ? {
    music: [act ? hud.stat : "¡Carrera!", act ? "Suelta antes de la curva" : "Tres vueltas"],
  } : hud.kind === "bomba" ? {
    music: [hud.held ? "¡LA LLEVAS TÚ!" : "¡Corre!", hud.held ? "Choca con alguien" : act ? "Lejos de la bomba" : `Quedan ${left}`],
    out: [out ? "¡BUM!" : act ? "¡Sigues dentro!" : "¡Bum!", `Quedan ${left}`],
  } : hud.kind === "pintura" ? {
    music: [act ? hud.stat : "¡A pintar!", act ? "Toca el suelo y pisa" : "Gana quien más pise"],
  } : {
    music: ["Un, dos, tres…", act ? "¡Anda!" : "El pato no mira"],
    stop: ["¡PATO!", act ? "Ni un paso" : "Está mirando"],
  }
  const [title, line] =
    hud.phase === "ready" ? [hud.kind === "silla" ? `Ronda ${hud.round}` : GAMES[hud.kind].name, `${left} personas. ${still}`]
    : hud.phase === "win" ? [hud.iWon ? "¡LA CORONA ES TUYA!" : `Gana ${hud.champ ?? "la casa"}`, hud.iWon ? "La llevas hasta que te la quiten" : "Se lleva la corona"]
    : titles[hud.phase] ?? ["", ""]
  const paint = hud.phase === "stop" && color ? { background: color.hex, color: "#17131c" } : undefined
  const timed = hud.phase === "stop" && (hud.kind === "colores" || hud.kind === "tiburon")
  return title ? <div className={`hd-banner is-${hud.phase === "music" && hud.held ? "stop" : hud.phase}`} style={paint} role="status"><strong>{title}</strong><span>{line}</span>{timed && <i key={hud.round} style={{ animationDuration: `${dangerTime(hud.round)}ms` }} />}</div> : null
}
