/** El álbum: los sellos del reto de hoy, lo que falta por probar en cada sala y tus marcas. */
import { useEffect, useMemo, useRef, useState } from "react"
import { retoHecho, type Bolsillo } from "./bolsillo.ts"
import { CATALOG, objIndex } from "./casa.ts"
import { GRACIAS } from "./gracias.ts"
import { GAMES } from "./Marcador.tsx"
import { Picture, pinta } from "./paneles.tsx"
import { KINDS, type Kind } from "./partida.ts"
import { dice, PREMIOS, RETO_FICHAS, retoDe } from "./retos.ts"
import { sceneOf } from "./room.ts"
import { PUBLIC_ROOMS, roomDef, roomOfKind, type RoomId } from "./salas.ts"
import { thingsOf, thingSprite, type Thing } from "./tocar.ts"

/** Un objeto de cada tipo por sala, en el orden en que están. */
const porSala = new Map<RoomId, Thing[]>()
export function objetosDe(room: RoomId): Thing[] {
  let list = porSala.get(room)
  if (!list) {
    const { items, def } = sceneOf(room), vistos = new Set<string>()
    list = thingsOf(items, def.deco, def.rect).filter((t) => GRACIAS[t.kind] && !vistos.has(t.kind) && Boolean(vistos.add(t.kind)))
    porSala.set(room, list)
  }
  return list
}
function Cosa({ t, visto }: { t: Thing; visto: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { if (ref.current) pinta(ref.current, thingSprite(t, 0, 0, 0, 0).canvas) }, [t])
  return <li data-visto={visto}><canvas ref={ref} width={112} height={92} aria-hidden="true" /><small>{visto ? GRACIAS[t.kind]!.name : "¿?"}</small></li>
}
const POR_HOJA = 30, TABS = ["Sellos", "Objetos", "Marcas"] as const

export function RetoHoy({ pocket, here, busy, onKind }: { pocket: Bolsillo; here: RoomId; busy: boolean; onKind: (k: Kind) => void }) {
  const r = retoDe(pocket.day), hecho = retoHecho(pocket), sala = roomOfKind(r.kind)
  return <div className="hd-reto" data-hecho={hecho}><i aria-hidden="true">{hecho ? "★" : "☆"}</i><div><small>El reto de hoy, igual para todo el mundo</small><b>{GAMES[r.kind].name}: {r.text}</b><small>{hecho ? "Hecho. Mañana, otro." : `Con gente o con bots, las veces que quieras. Un sello y ${RETO_FICHAS} fichas`}</small></div>{!hecho && <button type="button" className="hd-main" disabled={busy} onClick={() => onKind(r.kind)}>{sala.id === here ? "Jugar" : "Ir"}</button>}</div>
}

export function AlbumPanel({ pocket, here, busy, onKind, onRoom }: { pocket: Bolsillo; here: RoomId; busy: boolean; onKind: (k: Kind) => void; onRoom: (r: RoomId) => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Sellos"), [room, setRoom] = useState<RoomId>(here === "casa" ? "vestibulo" : here)
  const n = pocket.sellos.length, hoja = Math.floor(Math.max(0, n - 1) / POR_HOJA), visto = useMemo(() => new Set(pocket.vistos), [pocket.vistos])
  const van = (r: RoomId) => { const l = objetosDe(r); return [l.filter((t) => visto.has(t.kind)).length, l.length] as const }
  const [tengo, hay] = van(room), salas = useRef<HTMLDivElement>(null)
  // la sala elegida, a la vista aunque esté al final de la fila
  useEffect(() => { const f = salas.current, b = f?.querySelector<HTMLElement>("[aria-pressed=true]"); if (f && b) f.scrollLeft = b.offsetLeft - f.offsetLeft - 12 }, [tab])
  return <section className="hd-sheet hd-album" aria-label="Álbum"><h2>Tu álbum</h2>
    <div className="hd-tabs" role="group" aria-label="Páginas">{TABS.map((t) => <button key={t} type="button" className="hd-chip" aria-pressed={t === tab} onClick={() => setTab(t)}>{t}</button>)}</div>
    {tab === "Sellos" && <>
      <RetoHoy pocket={pocket} here={here} busy={busy} onKind={onKind} />
      <p>{n ? `Tienes ${n} ${n === 1 ? "sello" : "sellos"}.` : "Aún no tienes sellos."} No caducan y no hay que venir todos los días.</p>
      <ol className="hd-sellos" aria-label={`Hoja ${hoja + 1}: ${n - hoja * POR_HOJA} de ${POR_HOJA} sellos`}>{Array.from({ length: POR_HOJA }, (_, i) => { const at = hoja * POR_HOJA + i, dia = pocket.sellos[at], premio = PREMIOS.find((p) => p.sellos === at + 1); return <li key={at} data-puesto={dia !== undefined} data-premio={Boolean(premio)} aria-hidden="true">{dia !== undefined ? <><b>★</b><small>{new Date(dia * 864e5).toLocaleDateString("es-ES", { day: "numeric", month: "numeric", timeZone: "UTC" })}</small></> : at + 1}</li> })}</ol>
      <ul>{PREMIOS.map((p) => <li key={p.id} className="hd-goal" data-done={n >= p.sellos}><Picture o={objIndex(p.id)} /><div><b>{CATALOG[objIndex(p.id)]!.name}</b><progress max={p.sellos} value={Math.min(n, p.sellos)} aria-label={`Sellos para ${CATALOG[objIndex(p.id)]!.name}`} /></div><small>{n >= p.sellos ? "Es tuyo" : `${n} de ${p.sellos}`}</small></li>)}</ul>
    </>}
    {tab === "Objetos" && <>
      <p>Llevas {pocket.vistos.length} {pocket.vistos.length === 1 ? "objeto probado" : "objetos probados"}. Las sombras son lo que te falta: tócalo en la sala y aparecerá aquí.</p>
      <div className="hd-tabs" ref={salas} role="group" aria-label="Salas">{PUBLIC_ROOMS.map((r) => { const [a, b] = van(r.id); return <button key={r.id} type="button" className="hd-chip" aria-pressed={r.id === room} onClick={() => setRoom(r.id)}>{r.name} {a === b ? "✓" : `${a}/${b}`}</button> })}</div>
      <ul className="hd-cosas" aria-label={`${roomDef(room).name}: ${tengo} de ${hay}`}>{objetosDe(room).map((t) => <Cosa key={`${room}${t.kind}`} t={t} visto={visto.has(t.kind)} />)}</ul>
      {room !== here && <button type="button" className="hd-ghost" disabled={busy} onClick={() => onRoom(room)}>Ir a {roomDef(room).name}</button>}
    </>}
    {tab === "Marcas" && <ul>{KINDS.map((k) => <li key={k} className="hd-goal"><div><b>{GAMES[k].name}</b></div><small className="hd-marca">{pocket.mejores[k] ? dice(k, pocket.mejores[k]) : "Sin marca"}</small><button type="button" className="hd-chip" disabled={busy} aria-label={`Jugar a ${GAMES[k].name}`} onClick={() => onKind(k)}>Jugar</button></li>)}</ul>}
  </section>
}
