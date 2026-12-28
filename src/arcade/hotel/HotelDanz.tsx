import "@fontsource/bungee/latin-400.css"
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { createPortal } from "react-dom"
import { useAuth } from "../../auth/AuthProvider"
import { loadLook as loadIdleLook } from "../idle/doll-look.ts"
import { useBackStep } from "../backStep.ts"
import { StudioSound } from "../idle/studio/sound.ts"
import { happen, loadBolsillo, newDay, openCaja, saveBolsillo, SIN_CUENTA, type Bolsillo, type Event } from "./bolsillo.ts"
import { abre, elige, Guardado, loadCopia, saveCopia, vacia, type Ficha, type Portal } from "./cuenta.ts"
import { GAMES } from "./Marcador.tsx"
import { horaDanz } from "./hora.ts"
import { HotelDesk } from "./net.ts"
import type { Kind } from "./partida.ts"
import { Doll, LookEditor } from "./personaje.tsx"
import { Sala, type HotelApi, type Saved } from "./Sala.tsx"
import { roomDef, type RoomId } from "./salas.ts"
import { serveOne, startShift, type Job, type Shift } from "./trabajos.ts"
import { cleanName, DEFAULT_LOOK, NADIE, NAME_MAX, parseLook, randomLook, type Censo } from "./wire.ts"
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

/** Con qué se entra: quién eres para los demás, tu bolsillo y dónde se guarda. */
type Llave = { key: number; id: string; portal: Portal; pocket: Bolsillo; caja: Guardado | null; otra: Ficha | null; ilegible: boolean }

/** La cuenta se consulta mientras se elige el personaje, para no esperar en la puerta. */
function useLlave(saved: { current: Saved }, intento: number, onFicha: (f: Ficha) => void) {
  const { client, user, loading } = useAuth()
  // al volver a la pestaña la sesión se comprueba otra vez: mientras tanto sigues siendo quien eras
  const [who, setWho] = useState<string | null | undefined>(undefined)
  const uid = user?.id ?? null
  useEffect(() => { if (!loading) setWho(uid) }, [loading, uid])
  const [llave, setLlave] = useState<Llave | null>(null)
  const fichaRef = useRef(onFicha); fichaRef.current = onFicha
  useEffect(() => {
    if (who === undefined) return
    let on = true, caja: Guardado | null = null
    setLlave(null)
    const suelto = (portal: Portal, ilegible = false) => setLlave({ key: Math.random(), id: portal.me ?? crypto.randomUUID(), portal, pocket: loadBolsillo(localStorage), caja: null, otra: null, ilegible })
    if (!who || !client) { suelto({ me: null, why: who ? "red" : "cuenta" }); return }
    void abre(client).then(({ portal, rev, ficha, ok, ilegible }) => {
      if (!on) return
      if (ilegible) { suelto(portal, true); return }
      const copia = loadCopia(localStorage, who), { name, look, wins } = saved.current
      if (!ok && !copia) { suelto(portal); return }
      const e = ok ? elige({ rev, ficha }, copia, { b: loadBolsillo(localStorage), name, look, wins }) : { copia: copia!, otra: null, gasta: false }
      saveCopia(localStorage, who, e.copia)
      if (e.gasta) vacia(localStorage)
      caja = new Guardado(client, who, e.copia)
      fichaRef.current(e.copia)
      setLlave({ key: Math.random(), id: portal.me ?? crypto.randomUUID(), portal, pocket: e.copia.b, caja, otra: e.otra, ilegible: false })
    })
    return () => { on = false; caja?.close() }
  }, [who, client, saved, intento])
  return [llave, setLlave] as const
}

export default function HotelDanz({ onBack, onAccount }: { onBack: () => void; onAccount: () => void }) {
  const [saved, setSaved] = useState(load)
  const [inside, setInside] = useState(false)
  const [ficha, setFicha] = useState<Ficha | null>(null)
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
  useBackStep(inside, () => { setFicha(null); setInside(false) })
  const savedRef = useRef(saved); savedRef.current = saved
  const [intento, setIntento] = useState(0)
  const [llave, setLlave] = useLlave(savedRef, intento, (f) => {
    const s = savedRef.current
    if (f.wins > s.wins) store({ ...s, wins: f.wins })
    setFicha(f)
  })
  // lo ganado sigue aquí al salir a la entrada y volver a entrar
  const lleva = useCallback((key: number, b: Bolsillo, otra: Ficha | null) => setLlave((k) => (k?.key === key ? { ...k, pocket: b, otra } : k)), [setLlave])
  return createPortal(<div className="hd-root" style={height ? { height } : undefined}>
    {!inside ? <Entrance saved={saved} ficha={ficha} store={store} portal={llave?.portal ?? null} onBack={onBack} onAccount={onAccount} onEnter={() => setInside(true)} />
      : llave ? <Hotel key={llave.key} llave={llave} lleva={lleva} saved={saved} store={store} onExit={() => { setFicha(null); setInside(false); if (llave.portal.why === "red") setIntento((n) => n + 1) }} onAccount={onAccount} />
      : <p className="hd-opening" role="status">Abriendo la puerta…</p>}
  </div>, document.body)
}

function Entrance({ saved, ficha, store, portal, onBack, onAccount, onEnter }: { saved: Saved; ficha: Ficha | null; store: (s: Saved) => void; portal: Portal | null; onBack: () => void; onAccount: () => void; onEnter: () => void }) {
  const [name, setName] = useState(saved.name)
  const [look, setLook] = useState(saved.look)
  const [settings, setSettings] = useState(false)
  useBackStep(settings, () => setSettings(false))
  // el mote y el personaje de la cuenta llegan un poco después: solo se ponen si aún no has tocado los tuyos
  const start = useRef({ name, look }), now = useRef({ name, look })
  now.current = { name, look }
  useEffect(() => {
    if (!ficha || now.current.name !== start.current.name || now.current.look !== start.current.look) return
    if (ficha.name) setName(ficha.name)
    if (ficha.look) setLook(ficha.look)
  }, [ficha])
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
    <footer><button type="submit" className="hd-main" disabled={!ok}>{ok ? "ENTRAR AL HOTEL" : "Pon un mote para entrar"}</button>{portal?.why === "cuenta"
      ? <small>Sin cuenta puedes jugar, trabajar y decorar, pero no verás a nadie. <button type="button" className="hd-link" onClick={onAccount}>Entrar en mi cuenta</button></small>
      : portal?.why === "cerrado" ? <small>El hotel en directo todavía no está abierto. De momento entras tú solo.</small>
      : <small>Quien esté en tu sala verá tu mote, tu personaje y lo que escribas. Los mensajes se borran a los tres días.</small>}</footer>
  </form>
}

const CALLADOS = "danz-hotel-callados-v1"
/** A quién has silenciado: dura aunque recargues. */
const loadMuted = (): ReadonlySet<string> => { try { const v = JSON.parse(localStorage.getItem(CALLADOS) ?? "[]") as unknown; return new Set(Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : []) } catch { return new Set() } }
type Toast = { key: number; text: string; go?: RoomId }
/** El hotel entero: en qué sala estás, tu bolsillo, tu turno y quién hay en las demás. */
function Hotel({ llave, lleva, saved, store, onExit: leave, onAccount }: { llave: Llave; lleva: (key: number, b: Bolsillo, otra: Ficha | null) => void; saved: Saved; store: (s: Saved) => void; onExit: () => void; onAccount: () => void }) {
  const auth = useAuth()
  const { id, portal, caja } = llave
  const [stop, setStop] = useState<{ key: number; at: Arrival }>(() => ({ key: 0, at: { room: saved.home ? "casa" : "vestibulo", via: null, greet: true } }))
  const [dark, setDark] = useState(false)
  const [pocket, setPocketState] = useState<Bolsillo>(() => caja?.ficha.b ?? llave.pocket)
  const pocketRef = useRef(pocket)
  const savedRef = useRef(saved); savedRef.current = saved
  const [censo, setCenso] = useState<Censo>(NADIE)
  const list = censo.list
  const [mod, setMod] = useState(false)
  const [otra, setOtra] = useState(llave.otra)
  const [seeking, setSeeking] = useState<Kind | null>(null)
  const [muted, setMutedState] = useState<ReadonlySet<string>>(loadMuted)
  const setMuted = useCallback((m: ReadonlySet<string>) => { setMutedState(m); try { localStorage.setItem(CALLADOS, JSON.stringify([...m].slice(-300))) } catch { /* dura lo que la visita */ } }, [])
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
  // con cuenta, cada cambio de fichas, cuarto o personaje se sube solo
  const { name, look, wins } = saved
  const guardada = useRef(JSON.stringify([pocket, name, look, wins]))
  const setPocket = useCallback((b: Bolsillo) => {
    pocketRef.current = b; setPocketState(b)
    if (!caja) { saveBolsillo(localStorage, b); return }
    // se apunta ya: al salir del hotel no hay otra ocasión
    const { name, look, wins } = savedRef.current
    guardada.current = JSON.stringify([b, name, look, wins])
    caja.put({ b, name, look, wins })
  }, [caja])
  const otraRef = useRef(otra); otraRef.current = otra
  useEffect(() => () => lleva(llave.key, pocketRef.current, otraRef.current), [lleva, llave.key])
  // sin cuenta, dos pestañas comparten bolsillo: manda la última que lo cambió
  useEffect(() => {
    if (caja) return
    const changed = (e: StorageEvent) => { if (e.key === SIN_CUENTA && e.newValue) { pocketRef.current = loadBolsillo(localStorage); setPocketState(pocketRef.current) } }
    window.addEventListener("storage", changed)
    return () => window.removeEventListener("storage", changed)
  }, [caja])
  useEffect(() => {
    const now = JSON.stringify([pocket, name, look, wins])
    if (!caja || now === guardada.current) return
    guardada.current = now
    caja.put({ b: pocket, name, look, wins })
  }, [caja, pocket, name, look, wins])
  useEffect(() => {
    if (!caja) return
    caja.onOld = (f) => {
      const s = savedRef.current, next = { ...s, name: f.name || s.name, look: f.look ?? s.look, wins: f.wins }
      guardada.current = JSON.stringify([f.b, next.name, next.look, next.wins])
      pocketRef.current = f.b; setPocketState(f.b); store(next); toast("Has jugado en otro sitio: aquí tienes lo último de tu cuenta")
    }
    const hide = () => { if (document.hidden) void caja.flush() }
    document.addEventListener("visibilitychange", hide)
    return () => { caja.onOld = null; document.removeEventListener("visibilitychange", hide) }
  }, [caja, store, toast])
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
  useEffect(() => { if (llave.ilegible) toast("Tu partida guardada es de una versión más nueva. Cierra y abre la app para recuperarla: está a salvo") }, [llave.ilegible, toast])

  // ---------- turno de trabajo ----------
  const put = useCallback((s: Shift | null) => { shiftRef.current = s; setShift(s) }, [])
  const closeShift = useCallback((dejado: boolean) => {
    const s = shiftRef.current
    if (!s) return
    put(null)
    if (s.pay) event({ e: "job", pay: s.pay, job: s.job })
    toast(s.pay ? "Turno terminado" : dejado ? "Turno dejado" : "Se acabó el tiempo: esta vez, sin fichas")
  }, [event, put, toast])
  const endShift = useCallback(() => closeShift(true), [closeShift])
  // salir del hotel o cerrar la app a medio turno paga lo hecho
  const onExit = useCallback(() => { endShift(); leave() }, [endShift, leave])
  useEffect(() => { window.addEventListener("pagehide", endShift); return () => window.removeEventListener("pagehide", endShift) }, [endShift])
  const working = shift !== null
  useEffect(() => {
    if (!working) return
    let last = performance.now()
    const t = window.setInterval(() => {
      const now = performance.now(), s = shiftRef.current
      if (!s) return
      const left = s.left - (now - last) / 1000; last = now
      if (left <= 0) closeShift(false); else put({ ...s, left })
    }, 250)
    return () => window.clearInterval(t)
  }, [working, closeShift, put])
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
  const callado = useRef(false)
  /** Con una recreativa abierta el hotel no suena, se toque lo que se toque. */
  const calla = useCallback((on: boolean) => { callado.current = on; if (on) sound.current?.suspend(); else sound.current?.resume() }, [])
  useEffect(() => {
    const s = new StudioSound()
    s.on = saved.sound
    s.zone = roomDef(here).music
    sound.current = s
    const unlock = () => { if (!callado.current) s.unlock() }, hide = () => { if (document.hidden) s.suspend(); else if (!callado.current) s.resume() }
    window.addEventListener("pointerdown", unlock); document.addEventListener("visibilitychange", hide)
    unlock()
    return () => { window.removeEventListener("pointerdown", unlock); document.removeEventListener("visibilitychange", hide); s.dispose(); sound.current = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const desk = useRef<HotelDesk | null>(null)
  const mine = useMemo(() => ({ name: saved.name, room: here, open: here === "casa" && !stop.at.owner && saved.open, kind: seeking }), [saved.name, saved.open, here, stop.at.owner, seeking])
  const mineRef = useRef(mine); mineRef.current = mine
  const client = auth.client, live = portal.me !== null
  const [deskNow, setDesk] = useState<HotelDesk | null>(null)
  useEffect(() => {
    if (!client || !live) return
    const { name, open, kind } = mineRef.current, d = desk.current = new HotelDesk(client, { place: "vestibulo", name, open, kind }, { onCenso: setCenso, onMod: setMod })
    setDesk(d)
    return () => { d.close(); desk.current = null; setDesk(null); setCenso(NADIE) }
  }, [client, live])
  useEffect(() => { desk.current?.update(mine) }, [mine])
  // La Hora DANZ se avisa una vez, al empezar o al llegar con ella empezada
  const cita = useRef(0)
  useEffect(() => {
    const mira = () => { const h = horaDanz(); if (!h.ya || cita.current === h.empieza) return; cita.current = h.empieza; toast(`La Hora DANZ: ${GAMES[h.kind].name} en ${roomDef(h.room).name}`, h.room) }
    const first = window.setTimeout(mira, 1_500), t = window.setInterval(mira, 20_000)
    return () => { window.clearTimeout(first); window.clearInterval(t) }
  }, [toast])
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

  const api: HotelApi = { id, desk: deskNow, why: portal.why, mod, saved, store, pocket, setPocket, event, sound, calla, cuenta: caja !== null, censo, setSeeking, muted, setMuted, shift, startShift: (j: Job, at: RoomId) => { put(startShift(j, at)); sound.current?.blip(660, 0.12, "square", 0.06) }, served, endShift, travel, onExit, onAccount }
  return <>
    <Sala key={stop.key} arrival={stop.at} hotel={api} />
    {otra && <div className="hd-ask" role="dialog" aria-modal="true" aria-label="Dos partidas"><section><h2>Tienes dos partidas</h2><p>En este dispositivo habías jugado sin cuenta. ¿Con cuál sigues? La otra se pierde.</p>
      {([["De tu cuenta", pocket, () => setOtra(null)], ["De este dispositivo", otra.b, () => { setPocket(openCaja(otra.b).b); vacia(localStorage); setOtra(null) }]] as const).map(([what, b, pick]) => <button key={what} type="button" className="hd-main" onClick={pick}><b>{what}</b><small>{b.coins} fichas · {b.casa.items.length + Object.values(b.inv).reduce((n, v) => n + v, 0)} objetos · {b.done.length} desafíos</small></button>)}
    </section></div>}
    <div className="hd-toasts" aria-live="polite">{toasts.map((t) => <p key={t.key}>{t.text}{t.go && t.go !== here && !working && <button type="button" onClick={() => { setToasts((v) => v.filter((q) => q.key !== t.key)); travel({ room: t.go!, via: null }) }}>Ir</button>}</p>)}</div>
    <div className="hd-dark" data-on={dark} aria-hidden="true" />
  </>
}
