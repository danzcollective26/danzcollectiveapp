import "@fontsource/bungee/latin-400.css"
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { createPortal } from "react-dom"
import { useAuth } from "../../auth/AuthProvider"
import { loadLook as loadIdleLook } from "../idle/doll-look.ts"
import { useBackStep } from "../backStep.ts"
import { StudioSound } from "../idle/studio/sound.ts"
import { happen, loadBolsillo, newDay, openCaja, saveBolsillo, type Bolsillo, type Event } from "./bolsillo.ts"
import { GAMES } from "./Marcador.tsx"
import { HotelDesk } from "./net.ts"
import type { Kind } from "./partida.ts"
import { Doll, LookEditor } from "./personaje.tsx"
import { Sala, type HotelApi, type Saved } from "./Sala.tsx"
import { roomDef, type RoomId } from "./salas.ts"
import { serveOne, startShift, type Job, type Shift } from "./trabajos.ts"
import { cleanName, DEFAULT_LOOK, NAME_MAX, parseLook, randomLook, type Abroad } from "./wire.ts"
import type { Arrival } from "./world.ts"
import "./hotel.css"

const KEY = "danz-hotel-v1"

function load(): Saved {
  const fresh = { wins: 0, sound: true, open: false, home: false }
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Saved> | null
    if (raw) return { name: cleanName(raw.name), look: parseLook(raw.look) ?? DEFAULT_LOOK, wins: Number.isInteger(raw.wins) && raw.wins! >= 0 ? raw.wins! : 0, sound: raw.sound !== false, open: raw.open === true, home: raw.home === true }
    // quien ya jugaba al Idle Studio entra con su misma cara
    const d = loadIdleLook(localStorage)
    return { name: "", look: parseLook([d.skin, d.hair, d.cut, d.tee, d.gender, 0, 0]) ?? DEFAULT_LOOK, ...fresh }
  } catch { return { name: "", look: DEFAULT_LOOK, ...fresh } }
}
const save = (s: Saved) => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* sigue sin guardar */ } }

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
  useBackStep(inside, () => setInside(false))
  return createPortal(<div className="hd-root" style={height ? { height } : undefined}>
    {inside ? <Hotel saved={saved} store={store} onExit={() => setInside(false)} onAccount={onAccount} /> : <Entrance saved={saved} store={store} onBack={onBack} onEnter={() => setInside(true)} />}
  </div>, document.body)
}

function Entrance({ saved, store, onBack, onEnter }: { saved: Saved; store: (s: Saved) => void; onBack: () => void; onEnter: () => void }) {
  const [name, setName] = useState(saved.name)
  const [look, setLook] = useState(saved.look)
  const [settings, setSettings] = useState(false)
  useBackStep(settings, () => setSettings(false))
  const ok = cleanName(name)
  const enter = (e: FormEvent) => { e.preventDefault(); if (!ok) return; store({ ...saved, name: ok, look }); onEnter() }
  if (settings) return <div className="hd-entrance"><header><h1>Ajustes</h1></header><div className="hd-card hd-settings">
    <button type="button" className="hd-chip" aria-pressed={saved.sound} onClick={() => store({ ...saved, sound: !saved.sound })}>{saved.sound ? "Sonido: sí" : "Sonido: no"}</button>
    <button type="button" className="hd-chip" aria-pressed={saved.open} onClick={() => store({ ...saved, open: !saved.open })}>{saved.open ? "Mi habitación: abierta a visitas" : "Mi habitación: cerrada"}</button>
  </div><footer><button type="button" className="hd-main" onClick={() => setSettings(false)}>LISTO</button></footer></div>
  return <form className="hd-entrance" onSubmit={enter}>
    <nav><button type="button" className="hd-ghost" onClick={onBack}>← Juegos</button><button type="button" className="hd-ghost" onClick={() => setSettings(true)}>Ajustes</button></nav>
    <header><h1>HOTEL DANZ</h1></header>
    <div className="hd-card">
      <Doll look={look} />
      <label className="hd-name"><span>¿Cómo te llamas aquí?</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} placeholder="Tu mote" autoComplete="off" enterKeyHint="go" /></label>
      <button type="button" className="hd-ghost" onClick={() => setLook(randomLook())}>Al azar</button>
      <div className="hd-row hd-look" role="group" aria-label="Empezar en"><span>Empezar en</span><div><button type="button" className="hd-chip" aria-pressed={!saved.home} onClick={() => store({ ...saved, home: false })}>Vestíbulo</button><button type="button" className="hd-chip" aria-pressed={saved.home} onClick={() => store({ ...saved, home: true })}>Mi habitación</button></div></div>
      <LookEditor look={look} onChange={setLook} />
    </div>
    <footer><button type="submit" className="hd-main" disabled={!ok}>{ok ? "ENTRAR AL HOTEL" : "Pon un mote para entrar"}</button><small>Quien esté en tu sala verá tu mote, tu personaje y lo que escribas. Los mensajes no se guardan.</small></footer>
  </form>
}

type Toast = { key: number; text: string; go?: RoomId }
/** El hotel entero: en qué sala estás, tu bolsillo, tu turno y quién hay en las demás. */
function Hotel({ saved, store, onExit, onAccount }: { saved: Saved; store: (s: Saved) => void; onExit: () => void; onAccount: () => void }) {
  const auth = useAuth()
  const [id] = useState(() => crypto.randomUUID())
  const [stop, setStop] = useState<{ key: number; at: Arrival }>(() => ({ key: 0, at: { room: saved.home ? "casa" : "vestibulo", via: null, greet: true } }))
  const [dark, setDark] = useState(false)
  const [pocket, setPocketState] = useState<Bolsillo>(() => loadBolsillo(localStorage))
  const pocketRef = useRef(pocket)
  const [list, setList] = useState<Abroad[]>([])
  const [seeking, setSeeking] = useState<Kind | null>(null)
  const [muted, setMuted] = useState<ReadonlySet<string>>(new Set())
  const [shift, setShift] = useState<Shift | null>(null)
  const shiftRef = useRef<Shift | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const sound = useRef<StudioSound | null>(null)
  const here = stop.at.room

  const toast = useCallback((text: string, go?: RoomId) => {
    const key = Math.random()
    setToasts((t) => [...t, { key, text, go }].slice(-3))
    window.setTimeout(() => setToasts((t) => t.filter((v) => v.key !== key)), go ? 9000 : 3800)
  }, [])
  const setPocket = useCallback((b: Bolsillo) => { pocketRef.current = b; setPocketState(b); saveBolsillo(localStorage, b) }, [])
  const event = useCallback((e: Event) => {
    const day = newDay(pocketRef.current)
    const { b, news } = happen(day.b, e)
    if (b !== pocketRef.current) setPocket(b)
    if (day.gift) toast(`Regalo de hoy: +${day.gift} fichas`)
    news.forEach((n) => toast(n))
    if (news.length) sound.current?.coin()
  }, [setPocket, toast])

  // quien ya tenía cuarto recibe los objetos nuevos de una vez
  useEffect(() => { const { b, news } = openCaja(pocketRef.current); if (news) { setPocket(b); toast(news) } }, [setPocket, toast])

  // ---------- turno de trabajo ----------
  const put = useCallback((s: Shift | null) => { shiftRef.current = s; setShift(s) }, [])
  const endShift = useCallback(() => {
    const s = shiftRef.current
    if (!s) return
    put(null)
    if (s.pay) event({ e: "job", pay: s.pay, job: s.job })
    toast(s.pay ? "Turno terminado" : "Turno sin paga: no has llegado a tiempo")
  }, [event, put, toast])
  const working = shift !== null
  useEffect(() => {
    if (!working) return
    let last = performance.now()
    const t = window.setInterval(() => {
      const now = performance.now(), s = shiftRef.current
      if (!s) return
      const left = s.left - (now - last) / 1000; last = now
      if (left <= 0) endShift(); else put({ ...s, left })
    }, 250)
    return () => window.clearInterval(t)
  }, [working, endShift, put])
  const served = useCallback((at: RoomId) => { const s = shiftRef.current; if (!s) return; const next = serveOne(s, at); put(next); if (next.left <= 0) endShift() }, [endShift, put])

  // ---------- cambiar de sala ----------
  const moving = useRef(false)
  const travel = useCallback((at: Arrival) => {
    if (moving.current) return
    moving.current = true
    setDark(true)
    window.setTimeout(() => {
      setStop((s) => ({ key: s.key + 1, at }))
      // la sala nueva se pinta con el telón echado
      window.setTimeout(() => { setDark(false); moving.current = false }, 160)
    }, 220)
  }, [])
  useEffect(() => {
    event({ e: "room", id: here })
    const s = shiftRef.current
    if (s?.job === "botones") { if (s.to === here) { event({ e: "bag" }); toast("Maleta entregada"); served(here) } } else if (s) endShift()
    // solo al llegar
  }, [stop.key]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- sonido y recepción ----------
  useEffect(() => {
    const s = new StudioSound()
    s.on = saved.sound
    s.zone = roomDef(here).music
    sound.current = s
    const unlock = () => s.unlock(), hide = () => (document.hidden ? s.suspend() : s.resume())
    window.addEventListener("pointerdown", unlock); document.addEventListener("visibilitychange", hide)
    unlock()
    return () => { window.removeEventListener("pointerdown", unlock); document.removeEventListener("visibilitychange", hide); s.dispose(); sound.current = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const desk = useRef<HotelDesk | null>(null)
  const mine = useMemo(() => ({ name: saved.name, room: here, open: here === "casa" && !stop.at.owner && saved.open, kind: seeking }), [saved.name, saved.open, here, stop.at.owner, seeking])
  const mineRef = useRef(mine); mineRef.current = mine
  const client = auth.client
  useEffect(() => {
    if (!client || auth.loading) return
    const d = desk.current = new HotelDesk(client, id, mineRef.current, setList)
    return () => { d.close(); desk.current = null; setList([]) }
  }, [client, auth.loading, id])
  useEffect(() => { desk.current?.update(mine) }, [mine])
  // alguien busca gente en otra sala
  const told = useRef(new Set<string>())
  useEffect(() => {
    for (const p of list) {
      const k = `${p.id}:${p.kind}`
      if (!p.kind) { for (const t of [...told.current]) if (t.startsWith(`${p.id}:`)) told.current.delete(t); continue }
      if (p.id === id || p.room === here || told.current.has(k)) continue
      told.current.add(k)
      toast(`${p.name} busca gente para ${GAMES[p.kind].name}`, p.room)
    }
  }, [list, id, here, toast])

  const api: HotelApi = { id, saved, store, pocket, setPocket, event, sound, list, setSeeking, muted, setMuted, shift, startShift: (j: Job, at: RoomId) => { put(startShift(j, at)); sound.current?.blip(660, 0.12, "square", 0.06) }, served, endShift, travel, onExit, onAccount }
  return <>
    <Sala key={stop.key} arrival={stop.at} hotel={api} />
    <div className="hd-toasts" aria-live="polite">{toasts.map((t) => <p key={t.key}>{t.text}{t.go && t.go !== here && !working && <button type="button" onClick={() => { setToasts((v) => v.filter((q) => q.key !== t.key)); travel({ room: t.go!, via: null }) }}>Ir</button>}</p>)}</div>
    <div className="hd-dark" data-on={dark} aria-hidden="true" />
  </>
}
