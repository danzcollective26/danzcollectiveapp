/** Paneles del hotel: mapa, ascensor, tienda, decoración, trabajos y desafíos. */
import { useEffect, useRef, useState, type ReactNode } from "react"
import { BOT_PAID, TURNOS, countOf, dealOf, FOREVER, priceOf, todays, type Bolsillo, type Challenge } from "./bolsillo.ts"
import { CATALOG, FLOORS, MAX_ITEMS, objIndex, PAPERS, SIZE_PRICE, SIZES, type Group } from "./casa.ts"
import { calendarioHora, horaDanz } from "./hora.ts"
import { GAMES } from "./Marcador.tsx"
import { ultimaNota } from "./llave.ts"
import { KINDS, type Kind } from "./partida.ts"
import { objPicture, PLACES } from "./room.ts"
import { BARRIO, floorName, LIFT_STOPS, METRO_STOPS, placesIn, PUBLIC_ROOMS, roomDef, roomOfKind, type RoomId } from "./salas.ts"
import { RIDES } from "./toboganes.ts"
import { JOBS, type Job } from "./trabajos.ts"
import type { Abroad, Censo } from "./wire.ts"

export function Coins({ n }: { n: number }) { return <span className="hd-coins"><i aria-hidden="true" />{n}</span> }

/** Pinta un dibujo recortando el aire de alrededor, para que se vea grande. */
export function pinta(c: HTMLCanvasElement, src: HTMLCanvasElement) {
  const ctx = c.getContext("2d")
  if (!ctx) return
  const data = src.getContext("2d")!.getImageData(0, 0, src.width, src.height).data
  let x0 = src.width, y0 = src.height, x1 = 0, y1 = 0
  for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) if (data[(y * src.width + x) * 4 + 3]! > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, k = Math.min(1.6, c.width / w, c.height / h)
  ctx.clearRect(0, 0, c.width, c.height); ctx.imageSmoothingEnabled = k <= 1
  ctx.drawImage(src, x0, y0, w, h, (c.width - w * k) / 2, (c.height - h * k) / 2, w * k, h * k)
}
export function Picture({ o }: { o: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { if (ref.current) pinta(ref.current, objPicture(o)) }, [o])
  return <canvas ref={ref} width={128} height={104} aria-hidden="true" />
}

type Go = (room: RoomId, owner?: string) => void
const Count = ({ n }: { n: number }) => (n ? <em>{n === 1 ? "1 persona" : `${n} personas`}</em> : null)
const homes = (list: Abroad[], id: string) => list.filter((p) => p.room === "casa" && p.open && p.id !== id)

/** Lo primero al buscar sitio: quién espera gente y dónde hay alguien ahora mismo. */
function Ahora({ here, censo, id, busy, onRoom }: { here: RoomId; censo: Censo; id: string; busy: boolean; onRoom: Go }) {
  const buscan = censo.list.filter((p) => p.kind && p.id !== id && p.room !== here), llenas = PUBLIC_ROOMS.filter((r) => r.id !== here && (censo.rooms[r.id] ?? 0) > 0).sort((a, b) => censo.rooms[b.id]! - censo.rooms[a.id]!)
  if (!buscan.length && !llenas.length) return null
  return <div className="hd-floor hd-ahora">
    {buscan.length > 0 && <><h3>Buscan gente</h3><div className="hd-list">{buscan.map((p) => <button key={p.id} type="button" disabled={busy} onClick={() => onRoom(p.room)}><b>{GAMES[p.kind!].name}</b><small>{p.name} espera en {roomDef(p.room).name}</small></button>)}</div></>}
    {llenas.length > 0 && <><h3>Con gente ahora</h3><div className="hd-list">{llenas.slice(0, 6).map((r) => <button key={r.id} type="button" disabled={busy} onClick={() => onRoom(r.id)}><b>{r.name}</b><Count n={censo.rooms[r.id]!} /></button>)}</div></>}
  </div>
}

const cuandoHora = new Intl.DateTimeFormat("es-ES", { weekday: "long", hour: "2-digit", minute: "2-digit" })
/** La cita de la semana: ahora mismo, hoy o el próximo jueves. */
export function HoraDanz({ here, busy, onRoom }: { here: RoomId; busy: boolean; onRoom: Go }) {
  const h = horaDanz(), juego = GAMES[h.kind].name, sala = roomDef(h.room).name
  const apunta = () => {
    const url = URL.createObjectURL(new Blob([calendarioHora(h, juego, sala, `${window.location.origin}/?seccion=arcade&juego=hotel`)], { type: "text/calendar" })), a = document.createElement("a")
    a.href = url; a.download = "la-hora-danz.ics"; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 5_000)
  }
  return <div className="hd-hora" data-ya={h.ya}><div><b>La Hora DANZ</b><small>{h.ya ? `Ahora mismo: ${juego} en ${sala}` : `${h.hoy ? `Hoy a las ${cuandoHora.formatToParts(h.empieza).filter((p) => ["hour", "minute"].includes(p.type)).map((p) => p.value).join(":")}` : cuandoHora.format(h.empieza)}: ${juego} en ${sala}`}</small></div>
    {h.ya ? here !== h.room && <button type="button" className="hd-main" disabled={busy} onClick={() => onRoom(h.room)}>Ir</button> : <button type="button" className="hd-ghost" onClick={apunta}>Al calendario</button>}</div>
}

/** Todos los juegos del hotel, para elegir sin saberse las salas. */
export function PlayPanel({ here, censo, id, busy, onRoom, onHere, onJobs }: { here: RoomId; censo: Censo; id: string; busy: boolean; onRoom: Go; /** El juego está en esta misma sala. */ onHere: (k: Kind) => void; onJobs: () => void }) {
  return <section className="hd-sheet" aria-label="Juegos del hotel"><h2>¿A qué jugamos?</h2>
    <Ahora here={here} censo={censo} id={id} busy={busy} onRoom={onRoom} />
    <HoraDanz here={here} busy={busy} onRoom={onRoom} />
    <div className="hd-list">{KINDS.map((k) => { const r = roomOfKind(k); return <button key={k} type="button" data-juego={k} disabled={busy} onClick={() => (r.id === here ? onHere(k) : onRoom(r.id))}><b>{GAMES[k].name}</b><small>{GAMES[k].line}. {r.id === here ? "Aquí mismo" : r.name}</small><Count n={r.id === here ? 0 : censo.rooms[r.id] ?? 0} /></button> })}</div>
    <button type="button" className="hd-ghost" disabled={busy} onClick={onJobs}>Mejor trabajo un rato</button>
  </section>
}

/** Atracciones y toboganes de la sala. */
export function RidePanel({ here, jobs, onRide, onJob }: { here: RoomId; jobs: Job[]; onRide: (i: number) => void; onJob: (j: Job) => void }) {
  const mine = placesIn(here, RIDES.map((r, i) => ({ ...r.ladder, i }))) as Array<{ x: number; y: number; i: number }>
  return <section className="hd-sheet" aria-label="Atracciones"><h2>¿Dónde te subes?</h2>
    <div className="hd-list">{mine.map(({ i }) => <button key={i} type="button" onClick={() => onRide(i)}><b>{RIDES[i]!.name}</b></button>)}</div>
    {jobs.map((j) => <div key={j} className="hd-job"><div><b>{JOBS[j].name}</b><small>{JOBS[j].how}</small></div><button type="button" className="hd-ghost" onClick={() => onJob(j)}>Trabajar</button></div>)}
  </section>
}

export function MapPanel({ here, censo, id, busy, carrying, onRoom, onPlace }: { here: RoomId; censo: Censo; id: string; busy: boolean; carrying: boolean; onRoom: Go; onPlace: (x: number, y: number) => void }) {
  const near = placesIn(here, PLACES) as typeof PLACES, floors = [3, 2, 1, 0, BARRIO, -1, null], open = homes(censo.list, id)
  return <section className="hd-sheet" aria-label="Mapa del hotel">
    <h2>Mapa del hotel</h2>
    {carrying && <p>Con la maleta no hay atajos: busca el camino por puertas, ascensor y tubos.</p>}
    <Ahora here={here} censo={censo} id={id} busy={busy || carrying} onRoom={onRoom} />
    {near.length > 1 && <div className="hd-floor"><h3>En esta sala</h3><div className="hd-phrases">{near.map((p) => <button key={p.name} type="button" className="hd-chip" disabled={busy} onClick={() => onPlace(p.x, p.y)}>{p.name}</button>)}</div></div>}
    {floors.map((f) => <div key={String(f)} className="hd-floor"><h3>{floorName(f)}</h3><div className="hd-list">
      {PUBLIC_ROOMS.filter((r) => r.floor === f).map((r) => <button key={r.id} type="button" data-room={r.id} aria-current={r.id === here} disabled={busy || carrying || r.id === here} onClick={() => onRoom(r.id)}><b>{r.name}</b><small>{r.id === here ? "Estás aquí" : r.hint}</small><Count n={censo.rooms[r.id] ?? 0} /></button>)}
      {f === 2 && <button type="button" data-room="casa" disabled={busy || carrying || here === "casa"} onClick={() => onRoom("casa")}><b>Mi habitación</b><small>Tuya: ponla como quieras</small></button>}
    </div></div>)}
    {open.length > 0 && <div className="hd-floor"><h3>Habitaciones abiertas</h3><div className="hd-list">{open.map((p) => <button key={p.id} type="button" disabled={busy || carrying} onClick={() => onRoom("casa", p.id)}><b>{p.name}</b><small>Llama y pasa</small></button>)}</div></div>}
  </section>
}

export function LiftPanel({ here, censo, id, onRoom }: { here: RoomId; censo: Censo; id: string; onRoom: Go }) {
  const stops = [...LIFT_STOPS].sort((a, b) => (roomDef(b.room).floor ?? 0) - (roomDef(a.room).floor ?? 0)), open = homes(censo.list, id)
  return <section className="hd-sheet hd-lift" aria-label="Ascensor"><h2>¿A qué planta?</h2>
    {stops.map((p) => { const r = roomDef(p.room); return <button key={p.room} type="button" data-room={p.room} disabled={p.room === here} onClick={() => onRoom(p.room)}><i>{p.room === "casa" ? "★" : r.floor}</i><b>{r.name}</b><small>{p.room === here ? "Estás aquí" : r.hint}</small><Count n={p.room === "casa" ? 0 : censo.rooms[p.room] ?? 0} /></button> })}
    {open.map((p) => <button key={p.id} type="button" onClick={() => onRoom("casa", p.id)}><i>★</i><b>Habitación de {p.name}</b><small>Abierta a visitas</small></button>)}
  </section>
}

/** El plano de la línea: cinco paradas, y el tren esperando en la tuya. */
export function MetroPanel({ here, censo, onRoom }: { here: RoomId; censo: Censo; onRoom: Go }) {
  return <section className="hd-sheet hd-metro" aria-label="Metro"><h2>Línea 1</h2><ol>{METRO_STOPS.map((p) => { const r = roomDef(p.room), aqui = p.room === here; return <li key={p.room} data-aqui={aqui}><button type="button" data-room={p.room} disabled={aqui} onClick={() => onRoom(p.room)}><i aria-hidden="true">{aqui && <svg viewBox="0 0 28 28"><rect x="4" y="2" width="20" height="20" rx="5" fill="#fffdf5" stroke="#17131c" strokeWidth="2" /><rect x="7" y="6" width="14" height="8" rx="2" fill="#6ad7ff" stroke="#17131c" strokeWidth="1.6" /><path d="M4 16h20" stroke="#e3123d" strokeWidth="3" /><circle cx="9" cy="19" r="1.6" fill="#ffd23f" /><circle cx="19" cy="19" r="1.6" fill="#ffd23f" /><path d="M8 22l-3 4M20 22l3 4" stroke="#17131c" strokeWidth="2" /></svg>}</i><b>{r.name}</b><small>{aqui ? "Estás aquí" : r.hint}</small><Count n={censo.rooms[p.room] ?? 0} /></button></li> })}</ol></section>
}

const GROUPS: Group[] = ["Sentarse", "Muebles", "Fiesta", "Plantas y luz", "Rarezas", "Pared", "Caprichos"]
export function ShopPanel({ pocket, deal, onBuy, onMeta, onClose }: { pocket: Bolsillo; deal: boolean; /** Ahorrar para este objeto, o dejarlo. */ onMeta: (o: number) => void; onBuy: (o: number, deal: boolean) => void; onClose: () => void }) {
  const [group, setGroup] = useState<Group>("Sentarse"), today = dealOf(pocket.day)
  const item = (i: number, cut: boolean) => {
    const o = CATALOG[i]!, price = priceOf(pocket, i, cut), have = (pocket.inv[o.id] ?? 0) + pocket.casa.items.filter((p) => p.o === i).length
    return <li key={`${i}${cut}`}><Picture o={i} /><b>{o.name}</b><small>{have ? `Tienes ${have}` : o.won ?? " "}</small>{o.won ? <em>Desafío</em> : price > pocket.coins ? <button type="button" className="hd-buy is-lejos" aria-pressed={pocket.meta === o.id} aria-label={`${o.name}, ${price} fichas: ${pocket.meta === o.id ? "dejar de ahorrar" : "ahorrar para esto"}`} onClick={() => onMeta(i)}><Coins n={price} /><span>{pocket.meta === o.id ? "★ Ahorrando" : `${price - pocket.coins === 1 ? "Falta" : "Faltan"} ${price - pocket.coins}`}</span></button> : <button type="button" className="hd-buy" aria-label={`Comprar ${o.name} por ${price} fichas`} onClick={() => onBuy(i, cut)}><Coins n={price} />{cut && <s>{o.price}</s>}</button>}</li>
  }
  return <section className="hd-sheet hd-shop" aria-label="Tienda de Alpi">
    <header><h2>Tienda de Alpi</h2><Coins n={pocket.coins} /><button type="button" className="hd-main" onClick={onClose}>LISTO</button></header>
    {deal && <div className="hd-deal"><h3>Oferta de hoy, solo aquí</h3><ul>{item(today, true)}</ul></div>}
    <div className="hd-tabs" role="group" aria-label="Secciones">{GROUPS.map((g) => <button key={g} type="button" className="hd-chip" aria-pressed={g === group} onClick={() => setGroup(g)}>{g}</button>)}</div>
    <ul>{CATALOG.map((o, i) => (o.group === group ? item(i, false) : null))}</ul>
  </section>
}

export type Decor = { hold: number | null; r: 0 | 1; sel: number | null }
export function DecorPanel({ pocket, decor, setDecor, onTurn, onStore, onStyle, onGrow, onShop, onDone, open, onOpen }: { pocket: Bolsillo; decor: Decor; setDecor: (d: Decor) => void; onTurn: () => void; onStore: () => void; onStyle: (what: "floors" | "papers", i: number) => void; onGrow: () => void; onShop: () => void; onDone: () => void; open: boolean; onOpen: (v: boolean) => void }) {
  const [tab, setTab] = useState<"Objetos" | "Suelo" | "Pared" | "Sala">("Objetos")
  const held = decor.hold !== null ? CATALOG[decor.hold]! : null, chosen = decor.sel !== null ? pocket.casa.items[decor.sel] : undefined, big = SIZE_PRICE[SIZES.indexOf(pocket.casa.size as 8) + 1]
  const mine = Object.entries(pocket.inv).map(([k, n]) => ({ i: objIndex(k), n })).filter((v) => v.i >= 0).sort((a, b) => a.i - b.i)
  return <section className="hd-sheet hd-decor" aria-label="Decorar">
    <header><h2>{held ? held.name : chosen ? CATALOG[chosen.o]!.name : "Decorar"}</h2><Coins n={pocket.coins} /><button type="button" className="hd-main" onClick={onDone}>LISTO</button></header>
    {held || chosen ? <>
      <p>{held ? (held.wall ? "Toca la pared donde quieras colgarlo." : "Toca el suelo donde quieras ponerlo.") : "Toca otro sitio para moverlo."}</p>
      <div className="hd-phrases">{!(held ?? CATALOG[chosen!.o]!).wall && <button type="button" className="hd-chip" onClick={onTurn}>Girar</button>}{chosen && <button type="button" className="hd-chip" onClick={onStore}>Guardar en el armario</button>}<button type="button" className="hd-chip" onClick={() => setDecor({ hold: null, r: 0, sel: null })}>Soltar</button></div>
    </> : <>
      <div className="hd-tabs" role="group" aria-label="Qué cambiar">{(["Objetos", "Suelo", "Pared", "Sala"] as const).map((t) => <button key={t} type="button" className="hd-chip" aria-pressed={t === tab} onClick={() => setTab(t)}>{t}</button>)}</div>
      {tab === "Objetos" && <>{mine.length ? <ul className="hd-strip">{mine.map(({ i, n }) => <li key={i}><button type="button" disabled={pocket.casa.items.length >= MAX_ITEMS} onClick={() => setDecor({ hold: i, r: 0, sel: null })}><Picture o={i} /><b>{CATALOG[i]!.name}</b><small>×{n}</small></button></li>)}</ul> : <p>No te queda nada guardado. Toca algo de la habitación para moverlo.</p>}<button type="button" className="hd-ghost" onClick={onShop}>Comprar más cosas</button></>}
      {(tab === "Suelo" || tab === "Pared") && <div className="hd-phrases">{(tab === "Suelo" ? FLOORS : PAPERS).map(([v, name, price], i) => { const what = tab === "Suelo" ? "floors" : "papers", own = pocket[what].includes(i); return <button key={v} type="button" className="hd-chip" aria-pressed={(tab === "Suelo" ? pocket.casa.floor : pocket.casa.wall) === i} disabled={!own && price > pocket.coins} onClick={() => onStyle(what, i)}>{tab === "Pared" && <i className="hd-dot" style={{ background: v }} />}{name}{!own && <Coins n={price} />}</button> })}</div>}
      {tab === "Sala" && <><p>Mide {pocket.casa.size} × {pocket.casa.size} baldosas.</p>{big ? <button type="button" className="hd-ghost" disabled={big > pocket.coins} onClick={onGrow}>Ampliar a {pocket.casa.size + 2} × {pocket.casa.size + 2} <Coins n={big} /></button> : <p>Más grande ya no cabe en el hotel.</p>}<button type="button" className="hd-chip" aria-pressed={open} onClick={() => onOpen(!open)}>{open ? "Abierta a visitas" : "Abrir a visitas"}</button><p>Con la puerta abierta, cualquiera del hotel puede entrar mientras estés dentro.</p></>}
    </>}
  </section>
}

export function JobsPanel({ jobs, pocket, here, onStart, onGo }: { jobs: Job[]; pocket: Bolsillo; here: RoomId; onStart: (j: Job) => void; onGo: Go }) {
  return <section className="hd-sheet" aria-label="Trabajos"><h2>Trabajos</h2><p>{pocket.turnos < TURNOS ? `Hoy cobras enteros ${TURNOS - pocket.turnos === 1 ? "un turno más" : `${TURNOS - pocket.turnos} turnos más`}. Después, la mitad.` : "Hoy ya has hecho cinco turnos: los demás se cobran a la mitad."}</p>{jobs.map((j) => { const q = JOBS[j], at = q.where.includes(here); return <div key={j} className="hd-job"><div><b>{q.name}</b><small>{q.how}</small><em>Unas {pocket.turnos < TURNOS ? q.suele : Math.ceil(q.suele / 2)} fichas{q.time ? ` en ${q.time} segundos` : ""}{pocket.marcas[j] ? `. Tu mejor turno: ${pocket.marcas[j]}` : ""}</em></div>{at ? <button type="button" className="hd-main" onClick={() => onStart(j)}>Empezar</button> : <button type="button" className="hd-ghost" onClick={() => onGo(q.where[0]!)}>Ir</button>}</div> })}</section>
}

export function PocketPanel({ pocket, cuenta, busy, reto, onJobs, onAlbum }: { pocket: Bolsillo; /** El reto de hoy, ya montado. */ reto: ReactNode; onAlbum: () => void; cuenta: boolean; /** En un turno o una partida no se cambia de trabajo. */ busy: boolean; onJobs: () => void }) {
  const line = (c: Challenge, n: number, done: boolean) => <li key={c.id} className="hd-goal" data-done={done}><div><b>{c.name}</b><progress max={c.goal} value={done ? c.goal : n} aria-label={c.name} />{c.id === "llave" && !done && ultimaNota(n) && <q>{ultimaNota(n)}</q>}</div><small>{done ? "Hecho" : `${Math.min(n, c.goal)} de ${c.goal}`}</small><span>{c.prize && <Picture o={objIndex(c.prize)} />}<Coins n={c.coins} /></span></li>
  // las tres que más cerca están; el resto, a un toque
  const [todas, setTodas] = useState(false), falta = (c: Challenge) => (pocket.done.includes(c.id) ? 2 : 1 - countOf(pocket.ever[c.id]) / c.goal)
  const largas = todas ? FOREVER : [...FOREVER].sort((a, b) => falta(a) - falta(b)).slice(0, 3)
  const meta = pocket.meta ? CATALOG[objIndex(pocket.meta)] : undefined
  return <section className="hd-sheet" aria-label="Fichas y desafíos">
    <h2>Tienes {pocket.coins} {pocket.coins === 1 ? "ficha" : "fichas"}</h2>
    {meta && <p className="hd-meta"><Picture o={objIndex(meta.id)} /><span><b>{meta.name}</b><progress max={meta.price} value={Math.min(meta.price, pocket.coins)} aria-label={`Ahorro para ${meta.name}`} /><small>{pocket.coins >= meta.price ? "Ya te llega: está en la tienda" : meta.price - pocket.coins === 1 ? "Te falta 1 ficha" : `Te faltan ${meta.price - pocket.coins} fichas`}</small></span></p>}
    {reto}
    <button type="button" className="hd-ghost" onClick={onAlbum}>Abrir el álbum</button>
    <p>Lo que mejor paga es jugar con gente: 30 por partida y 45 si ganas. Con bots, 4 y 8, hasta {BOT_PAID} partidas al día. Cada día que entras, 40 de regalo.</p>
    <button type="button" className="hd-ghost" disabled={busy} onClick={onJobs}>Buscar trabajo</button>
    <h3>Para hoy</h3><ul>{todays(pocket.day).map((c) => line(c, countOf(pocket.daily[c.id]), countOf(pocket.daily[c.id]) >= c.goal))}</ul>
    <h3>Sin prisa</h3><ul>{largas.map((c) => line(c, countOf(pocket.ever[c.id]), pocket.done.includes(c.id)))}</ul>
    {!todas && <button type="button" className="hd-ghost" onClick={() => setTodas(true)}>Ver las {FOREVER.length}, {pocket.done.length} hechas</button>}
    <p><small>{cuenta ? "Tus fichas y tus cosas van con tu cuenta: las tendrás en cualquier móvil." : "Tus fichas y tus cosas se guardan solo en este móvil. Con cuenta, van contigo."} No son DANZPOINTS ni se compran con dinero.</small></p>
  </section>
}
