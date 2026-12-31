import "@fontsource/bungee/latin-400.css"
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { createPortal } from "react-dom"
import { useAuth } from "../../auth/AuthProvider"
import { loadNights, type Night } from "../../events/nights"
import { loadLook as loadIdleLook } from "../idle/doll-look.ts"
import { useBackStep } from "../backStep.ts"
import { happen, loadBolsillo, newDay, openCaja, saveBolsillo, SIN_CUENTA, type Bolsillo, type Event } from "./bolsillo.ts"
import { abre, elige, Guardado, loadCopia, loadPendiente, saveCopia, savePendiente, vacia, type Ficha, type Portal } from "./cuenta.ts"
import { GAMES } from "./Marcador.tsx"
import { Ayuda } from "./ayuda.tsx"
import { DESCANSO, lomio } from "./cuidado.ts"
import { horaDanz } from "./hora.ts"
import { bloquea, junta, loadBloqueo, saveBloqueo, type Bloqueado } from "./bloqueo.ts"
import { HUESPED, moteMalo, NORMAS } from "./modales.ts"
import { HotelDesk, type Aviso } from "./net.ts"
import type { Kind } from "./partida.ts"
import { Doll, LookEditor } from "./personaje.tsx"
import { Sala, type HotelApi, type Saved } from "./Sala.tsx"
import { forgetInvite, invitedRoom, keepInvite } from "../invite"
import { roomDef, ROOMS, type RoomId } from "./salas.ts"
import { HotelSound } from "./sonido.ts"
import { serveOne, startShift, type Job, type Shift } from "./trabajos.ts"
import { cleanName, DEFAULT_LOOK, NADIE, NAME_MAX, parseLook, randomLook, type Censo } from "./wire.ts"
import type { Arrival } from "./world.ts"
import "./hotel.css"

const KEY = "danz-hotel-v1"

function load(): Saved {
  const fresh = { wins: 0, sound: true, musica: true, vibra: true, open: false, home: false }
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Saved> | null
    if (raw) return { name: cleanName(raw.name), look: parseLook(raw.look) ?? DEFAULT_LOOK, wins: Number.isInteger(raw.wins) && raw.wins! >= 0 ? raw.wins! : 0, sound: raw.sound !== false, musica: raw.musica !== false, vibra: raw.vibra !== false, open: raw.open === true, home: raw.home === true, ...(typeof raw.de === "string" ? { de: raw.de } : {}) }
    // quien ya jugaba al Idle Studio entra con su misma cara; los demás, cada uno distinto
    if (!localStorage.getItem("danz-idle-look-v1")) return { name: "", look: randomLook(), ...fresh }
    const d = loadIdleLook(localStorage)
    return { name: "", look: parseLook([d.skin, d.hair, d.cut, d.tee, d.gender, 0, 0]) ?? DEFAULT_LOOK, ...fresh }
  } catch { return { name: "", look: DEFAULT_LOOK, ...fresh } }
}
const save = (s: Saved) => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* sigue sin guardar */ } }

/** Con qué se entra: quién eres para los demás, tu bolsillo y dónde se guarda. */
type Llave = { key: number; id: string; portal: Portal; pocket: Bolsillo; caja: Guardado | null; otra: Ficha | null; /** La otra partida viene de esta misma cuenta, jugada aquí sin conexión. */ propia: boolean; ilegible: boolean }

/** La cuenta se consulta mientras se elige el personaje, para no esperar en la puerta. */
function useLlave(saved: { current: Saved }, intento: number, onFicha: (f: Ficha | null, de: string | null) => void) {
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
    const suelto = (portal: Portal, ilegible = false) => setLlave({ key: Math.random(), id: portal.me ?? crypto.randomUUID(), portal, pocket: loadBolsillo(localStorage), caja: null, otra: null, propia: false, ilegible })
    if (!who) fichaRef.current(null, null)
    if (!who || !client) { suelto({ me: null, why: who ? "red" : "cuenta" }); return }
    void abre(client).then(({ portal, rev, ficha, ok, ilegible }) => {
      if (!on) return
      if (ilegible) { suelto(portal, true); return }
      const copia = loadCopia(localStorage, who), s = saved.current
      // el mote, la cara y las coronas de otra cuenta no pasan a esta
      const { name, look, wins } = s.de && s.de !== who ? { name: "", look: DEFAULT_LOOK, wins: 0 } : s
      if (!ok && !copia) { suelto(portal); return }
      const e = ok ? elige({ rev, ficha }, copia, { b: loadBolsillo(localStorage), name, look, wins }) : { copia: copia!, otra: null, gasta: false }
      if (e.otra && copia) savePendiente(localStorage, who, e.otra)
      const pendiente = e.otra ? null : loadPendiente(localStorage, who), propia = Boolean((e.otra && copia) || pendiente)
      saveCopia(localStorage, who, e.copia)
      if (e.gasta) vacia(localStorage)
      caja = new Guardado(client, who, e.copia)
      fichaRef.current(e.copia, who)
      setLlave({ key: Math.random(), id: portal.me ?? crypto.randomUUID(), portal, pocket: e.copia.b, caja, otra: e.otra ?? pendiente, propia, ilegible: false })
    })
    return () => { on = false; caja?.close() }
  }, [who, client, saved, intento])
  return [llave, setLlave] as const
}

/** Dónde te esperan: una sala, o la habitación de alguien. */
type Cita = { room: RoomId; owner?: string; /** Tal como venía en el enlace. */ sala: string }
const citada = (): Cita | null => {
  const sala = invitedRoom(), casa = /^casa-([0-9a-f]{12})$/.exec(sala)
  if (casa) return { room: "casa", owner: casa[1], sala }
  const room = ROOMS.find((r) => r.id === sala && r.id !== "casa")?.id
  return room ? { room, sala } : null
}

export default function HotelDanz({ onBack, onAccount: toAccount }: { onBack: () => void; onAccount: () => void }) {
  const [asked] = useState(citada)
  useEffect(forgetInvite, [])
  const onAccount = () => { if (asked) keepInvite("hotel", asked.sala); toAccount() }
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
  const [llave, setLlave] = useLlave(savedRef, intento, (f, de) => {
    const s = savedRef.current
    // al salir de una cuenta, sus coronas se quedan en ella
    if (!f || !de) { if (s.de && s.wins) store({ ...s, wins: 0 }); return }
    if (f.wins !== s.wins || s.de !== de) store({ ...s, wins: f.wins, de })
    setFicha(f)
  })
  // lo ganado sigue aquí al salir a la entrada y volver a entrar
  const lleva = useCallback((key: number, b: Bolsillo, otra: Ficha | null) => setLlave((k) => (k?.key === key ? { ...k, pocket: b, otra } : k)), [setLlave])
  return createPortal(<div className="hd-root" style={height ? { height } : undefined}>
    {!inside ? <Entrance cita={asked} saved={saved} ficha={ficha} store={store} portal={llave?.portal ?? null} onBack={onBack} onAccount={onAccount} onEnter={() => setInside(true)} />
      : llave ? <Hotel key={llave.key} asked={asked} llave={llave} lleva={lleva} saved={saved} store={store} onExit={() => { setFicha(null); setInside(false); if (llave.portal.why === "red") setIntento((n) => n + 1) }} onAccount={onAccount} />
      : <p className="hd-opening" role="status">Abriendo la puerta…</p>}
  </div>, document.body)
}

function Entrance({ cita, saved, ficha, store, portal, onBack, onAccount, onEnter }: { cita: Cita | null; saved: Saved; ficha: Ficha | null; store: (s: Saved) => void; portal: Portal | null; onBack: () => void; onAccount: () => void; onEnter: () => void }) {
  const [name, setName] = useState(saved.name)
  const [look, setLook] = useState(saved.look)
  const [settings, setSettings] = useState(false)
  const [ayuda, setAyuda] = useState(false)
  // la primera vez, lo justo: tu mote y entrar
  const [corta, setCorta] = useState(!saved.name)
  useBackStep(settings, () => setSettings(false))
  useBackStep(ayuda, () => setAyuda(false))
  // el mote y el personaje de la cuenta llegan un poco después: solo se ponen si aún no has tocado los tuyos
  // se mira al aplicarlo, no antes: lo que estés escribiendo en ese instante manda
  const start = useRef({ name, look })
  useEffect(() => {
    if (!ficha) return
    setName((v) => (v === start.current.name ? ficha.name : v))
    if (ficha.look) setLook((v) => (v === start.current.look ? ficha.look! : v))
  }, [ficha])
  const ok = cleanName(name), malo = ok ? moteMalo(ok) : null
  const enter = (e: FormEvent) => { e.preventDefault(); if (!ok || malo) return; store({ ...saved, name: ok, look }); onEnter() }
  if (ayuda) return <div className="hd-entrance"><header><h1>Normas y ayuda</h1></header><div className="hd-card hd-ayuda"><Ayuda /></div><footer><button type="button" className="hd-main" onClick={() => setAyuda(false)}>LISTO</button></footer></div>
  if (settings) return <div className="hd-entrance"><header><h1>Ajustes</h1></header><div className="hd-card hd-settings">
    <button type="button" className="hd-chip" aria-pressed={saved.sound} onClick={() => store({ ...saved, sound: !saved.sound })}>{saved.sound ? "Sonido: sí" : "Sonido: no"}</button>
    <button type="button" className="hd-chip" aria-pressed={saved.musica} disabled={!saved.sound} onClick={() => store({ ...saved, musica: !saved.musica })}>{saved.musica ? "Música: sí" : "Música: no, solo efectos"}</button>
    <button type="button" className="hd-chip" aria-pressed={saved.vibra} onClick={() => store({ ...saved, vibra: !saved.vibra })}>{saved.vibra ? "Vibración: sí" : "Vibración: no"}</button>
    <button type="button" className="hd-chip" aria-pressed={saved.open} onClick={() => store({ ...saved, open: !saved.open })}>{saved.open ? "Mi habitación: abierta a visitas" : "Mi habitación: cerrada"}</button>
    <button type="button" className="hd-chip" onClick={() => setAyuda(true)}>Normas y ayuda</button>
  </div><footer><button type="button" className="hd-main" onClick={() => setSettings(false)}>LISTO</button></footer></div>
  return <form className="hd-entrance" onSubmit={enter}>
    <nav><button type="button" className="hd-ghost" onClick={onBack}>← Juegos</button><button type="button" className="hd-ghost" onClick={() => setSettings(true)}>Ajustes</button></nav>
    <header><h1>HOTEL DANZ</h1></header>
    {cita && <p className="hd-cita" role="status">Te esperan en <b>{cita.owner ? "su habitación" : roomDef(cita.room).name}</b></p>}
    <div className={corta ? "hd-card is-corta" : "hd-card"}>
      <Doll look={look} />
      <label className="hd-name"><span>¿Cómo te llamas aquí?</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} placeholder="Tu mote" autoComplete="off" enterKeyHint="go" /></label>
      <button type="button" className="hd-ghost" onClick={() => setLook(randomLook())}>Al azar</button>
      {corta ? <button type="button" className="hd-ghost" onClick={() => setCorta(false)}>Elegir la ropa</button> : <>
        <div className="hd-row hd-look" role="group" aria-label="Empezar en"><span>Empezar en</span><div><button type="button" className="hd-chip" aria-pressed={!saved.home} onClick={() => store({ ...saved, home: false })}>Vestíbulo</button><button type="button" className="hd-chip" aria-pressed={saved.home} onClick={() => store({ ...saved, home: true })}>Mi habitación</button></div></div>
        <LookEditor look={look} onChange={setLook} />
      </>}
    </div>
    <footer>{cita && portal?.why === "cuenta"
      ? <><button type="button" className="hd-main" onClick={onAccount}>ENTRAR CON MI CUENTA</button><button type="submit" className="hd-ghost" disabled={!ok || malo !== null}>{malo ?? (ok ? "Mirar a solas" : "Pon un mote para mirar a solas")}</button></>
      : <button type="submit" className="hd-main" disabled={!ok || malo !== null}>{malo ?? (ok ? "ENTRAR AL HOTEL" : "Pon un mote para entrar")}</button>}{cita && portal?.why === "cuenta" ? <small>Para veros y hablar hace falta cuenta. Al entrar te llevamos con quien te ha invitado.</small> : portal?.why === "cuenta"
      ? <small>Sin cuenta puedes jugar, trabajar y decorar, pero no verás a nadie. <button type="button" className="hd-link" onClick={onAccount}>Entrar en mi cuenta</button></small>
      : portal?.why === "cerrado" ? <small>El hotel en directo todavía no está abierto. De momento entras a solas.</small>
      : <small>Quien esté en tu sala verá tu mote, tu personaje y lo que escribas. Los mensajes se borran a los tres días, salvo los que acompañen a una denuncia.</small>}</footer>
  </form>
}

/** Los tres últimos minutos antes de La Hora DANZ se cuentan en pantalla. */
function CuentaAtras({ here, onIr }: { here: RoomId; onIr: (r: RoomId) => void }) {
  const [now, setNow] = useState(() => Date.now())
  const h = horaDanz(now), falta = Math.ceil((h.empieza - now) / 1000), ya = falta > 0 && falta <= 180
  useEffect(() => { const t = window.setTimeout(() => setNow(Date.now()), ya ? 1000 - (Date.now() % 1000) : 10_000); return () => window.clearTimeout(t) }, [now, ya])
  if (!ya) return null
  return <p className="hd-cuenta"><span aria-hidden="true">La Hora DANZ en <b>{Math.floor(falta / 60)}:{String(falta % 60).padStart(2, "0")}</b></span><span className="hd-oculto">La Hora DANZ está a punto de empezar</span>{here !== h.room && <button type="button" onClick={() => onIr(h.room)}>Ir</button>}</p>
}

const LEIDAS = "danz-hotel-normas-v1"
const leidas = () => { try { return localStorage.getItem(LEIDAS) === "1" } catch { return true } }
type Toast = { key: number; text: string; go?: RoomId }
/** El hotel entero: en qué sala estás, tu bolsillo, tu turno y quién hay en las demás. */
function Hotel({ asked: invita, llave, lleva, saved, store, onExit: leave, onAccount }: { asked: Cita | null; llave: Llave; lleva: (key: number, b: Bolsillo, otra: Ficha | null) => void; saved: Saved; store: (s: Saved) => void; onExit: () => void; onAccount: () => void }) {
  const auth = useAuth()
  const { id, portal, caja } = llave
  // sin directo no se puede visitar a nadie: se empieza donde siempre
  const asked = invita?.owner && !portal.me ? null : invita
  const [stop, setStop] = useState<{ key: number; at: Arrival }>(() => ({ key: 0, at: asked ? { room: asked.room, owner: asked.owner, via: null, greet: true } : { room: saved.home ? "casa" : "vestibulo", via: null, greet: true } }))
  const [dark, setDark] = useState(false)
  const [pocket, setPocketState] = useState<Bolsillo>(() => caja?.ficha.b ?? llave.pocket)
  const pocketRef = useRef(pocket)
  const savedRef = useRef(saved); savedRef.current = saved
  const [censo, setCenso] = useState<Censo>(NADIE)
  const list = censo.list
  const [aviso, setAviso] = useState<Aviso>({ mod: false, chat: true, renamed: false, pending: 0 })
  const { mod } = aviso
  const [otra, setOtra] = useState(llave.otra)
  const [seeking, setSeeking] = useState<Kind | null>(null)
  const [bloqueo, setBloqueo] = useState(() => loadBloqueo(localStorage))
  const bloqueoRef = useRef(bloqueo)
  const guardaBloqueo = useCallback((v: typeof bloqueo) => { bloqueoRef.current = v; setBloqueo(v); saveBloqueo(localStorage, v) }, [])
  const muted = useMemo<ReadonlySet<string>>(() => new Set(bloqueo.list.map((p) => p.id)), [bloqueo])
  const [shift, setShift] = useState<Shift | null>(null)
  const shiftRef = useRef<Shift | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const sound = useRef<HotelSound | null>(null)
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
    if (s.pay) event({ e: "job", pay: s.pay, job: s.job, n: s.done })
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
  const served = useCallback((at: RoomId, paga?: number) => { const s = shiftRef.current; if (!s) return; const next = serveOne(s, at, Math.random, paga); put(next); if (next.left <= 0) endShift() }, [endShift, put])

  // ---------- cambiar de sala ----------
  const moving = useRef(false), telon = useRef(0)
  /** La sala ya ha pintado su primer fotograma entero. */
  const lista = useCallback(() => { window.clearTimeout(telon.current); setDark(false); moving.current = false }, [])
  const travel = useCallback((at: Arrival) => {
    if (moving.current) return
    moving.current = true
    setDark(true)
    window.setTimeout(() => {
      setStop((s) => ({ key: s.key + 1, at }))
      // la sala nueva se pinta con el telón echado; si algo fallara, se abre igual
      telon.current = window.setTimeout(() => lista(), 3_000)
    }, 220)
  }, [lista])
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
    const s = new HotelSound()
    s.on = saved.sound; s.musica = saved.musica
    s.zone = roomDef(here).music
    sound.current = s
    const unlock = () => { if (!callado.current) s.unlock() }, hide = () => { if (document.hidden) s.suspend(); else if (!callado.current) s.resume() }
    window.addEventListener("pointerdown", unlock); window.addEventListener("pointerup", unlock); document.addEventListener("visibilitychange", hide)
    unlock()
    return () => { window.removeEventListener("pointerdown", unlock); window.removeEventListener("pointerup", unlock); document.removeEventListener("visibilitychange", hide); s.dispose(); sound.current = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const desk = useRef<HotelDesk | null>(null)
  const mine = useMemo(() => ({ name: saved.name, room: here, open: here === "casa" && !stop.at.owner && saved.open, kind: seeking }), [saved.name, saved.open, here, stop.at.owner, seeking])
  const mineRef = useRef(mine); mineRef.current = mine
  const client = auth.client, live = portal.me !== null
  const [noches, setNoches] = useState<Night[]>([])
  useEffect(() => {
    const abort = new AbortController()
    void loadNights(client, abort.signal).then((r) => { if (r.status === "ready" && !abort.signal.aborted) setNoches(r.upcoming.filter((n) => !n.cancelled).slice(0, 4)) })
    return () => abort.abort()
  }, [client])
  const [deskNow, setDesk] = useState<HotelDesk | null>(null)
  useEffect(() => {
    if (!client || !live) return
    const { name, open, kind } = mineRef.current, d = desk.current = new HotelDesk(client, { place: "vestibulo", name, open, kind }, { onCenso: setCenso, onAviso: (a) => setAviso((v) => (JSON.stringify(v) === JSON.stringify(a) ? v : a)) })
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
      if (p.id === id || p.room === here || muted.has(p.id) || told.current.has(k)) continue
      told.current.add(k)
      toast(`${p.name} busca gente para ${GAMES[p.kind].name}`, p.room)
    }
  }, [list, id, here, muted, toast])

  // ---------- convivencia ----------
  const bloquear = useCallback((p: Bloqueado, on: boolean) => {
    const v = bloqueoRef.current
    // se deja de oír ya; la cuenta se entera después
    guardaBloqueo({ ...v, list: [...v.list.filter((q) => q.id !== p.id), ...(on ? [p] : [])] })
    void bloquea(live ? client : null, v, p, on).then((n) => guardaBloqueo({ list: bloqueoRef.current.list, alDia: n.alDia }))
  }, [client, live, guardaBloqueo])
  useEffect(() => { if (client && live) void junta(client, bloqueoRef.current).then(guardaBloqueo) }, [client, live, guardaBloqueo])
  // un mote que no vale, o que alguien del hotel ha retirado
  useEffect(() => { if (!aviso.renamed) return; store({ ...savedRef.current, name: HUESPED }); toast("Ese mote no vale aquí. Ahora te llamas Huésped: elige otro en la entrada") }, [aviso.renamed, store, toast])
  useEffect(() => { if (aviso.pending) toast(aviso.pending === 1 ? "Hay una denuncia por revisar en Administración" : `Hay denuncias de ${aviso.pending} personas por revisar en Administración`) }, [aviso.pending, toast])
  const mio = useCallback(async () => {
    const m = live && client ? await lomio(client) : null
    if (m?.reviewed) toast(m.reviewed === 1 ? "Hemos revisado tu denuncia. Gracias por avisar" : "Hemos revisado tus denuncias. Gracias por avisar")
    return m
  }, [client, live, toast])
  useEffect(() => { void mio() }, [mio])
  // una hora seguida: se propone parar una vez, y nada más
  useEffect(() => { const t = window.setTimeout(() => toast("Sol dice: «Llevas una hora por aquí. ¿Estiramos?»"), DESCANSO); return () => window.clearTimeout(t) }, [toast])
  const [normas, setNormas] = useState(() => live && !leidas())
  const aceptar = () => { try { localStorage.setItem(LEIDAS, "1") } catch { /* volverán a salir */ } setNormas(false) }

  const corona = useRef(false), idos = useRef<HotelApi["idos"]["current"]>([])
  /** Con cuál de las dos partidas se sigue. */
  const elegida = (local: boolean) => {
    if (local && otra) {
      if (llave.propia) { const s = savedRef.current; savedRef.current = { ...s, name: otra.name || s.name, look: otra.look ?? s.look, wins: otra.wins }; store(savedRef.current) }
      setPocket(openCaja(otra.b).b)
      if (!llave.propia) vacia(localStorage)
    }
    if (llave.propia && auth.user) savePendiente(localStorage, auth.user.id, null)
    setOtra(null)
  }
  const api: HotelApi = { id, corona, idos, desk: deskNow, why: portal.why, mod, saved, store, pocket, setPocket, event, sound, calla, cuenta: caja !== null, censo, noches, setSeeking, chat: aviso.chat || mod, mio, muted, bloqueados: bloqueo.list, bloquear, shift, startShift: (j: Job, at: RoomId) => { put(startShift(j, at)); sound.current?.blip(660, 0.12, "square", 0.06) }, served, endShift, travel, lista, onExit, onAccount }
  return <>
    <Sala key={stop.key} arrival={stop.at} hotel={api} />
    {normas && !otra && <div className="hd-ask" role="dialog" aria-modal="true" aria-label="Normas del hotel"><section><h2>Antes de pasar</h2><ol className="hd-normas">{NORMAS.map((n) => <li key={n}>{n}</li>)}</ol><button type="button" className="hd-main" onClick={aceptar}>De acuerdo</button></section></div>}
    {otra && <div className="hd-ask" role="dialog" aria-modal="true" aria-label="Dos partidas"><section><h2>Tienes dos partidas</h2><p>{llave.propia ? "Aquí jugaste sin conexión y luego seguiste en otro móvil." : "En este dispositivo habías jugado sin cuenta."} ¿Con cuál sigues? La otra se pierde.</p>
      {([["De tu cuenta", pocket, () => elegida(false)], ["De este dispositivo", otra.b, () => elegida(true)]] as const).map(([what, b, pick]) => <button key={what} type="button" className="hd-main" onClick={pick}><b>{what}</b><small>{b.coins} fichas · {b.casa.items.length + Object.values(b.inv).reduce((n, v) => n + v, 0)} objetos · {b.done.length} desafíos</small></button>)}
    </section></div>}
    <div className="hd-toasts" aria-live="polite">{!working && <CuentaAtras here={here} onIr={(r) => travel({ room: r, via: null })} />}{toasts.map((t) => <p key={t.key}>{t.text}{t.go && t.go !== here && !working && <button type="button" onClick={() => { setToasts((v) => v.filter((q) => q.key !== t.key)); travel({ room: t.go!, via: null }) }}>Ir</button>}</p>)}</div>
    <div className="hd-dark" data-on={dark} aria-hidden="true" />
  </>
}
