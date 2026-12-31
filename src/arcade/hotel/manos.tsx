/** Lo que se hace con las manos en una sala: tocar un instrumento, probar puntería o fuerza, y la foto del fotomatón. */
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react"
import { nightDay, nightHours, nightPlace, type Night } from "../../events/nights"
import { GRACIAS, NOTAS, punteria, veredicto } from "./gracias.ts"
import { CAER, enPie, gritoBolos, RODAR, SITIOS, tirar, TODOS, type Tiro } from "./bolos.ts"
import { BOLOS } from "./partida.ts"
import { FAENAS, type Juego } from "./faenas.ts"
import { DE_PIE, pintaPista } from "./pista.ts"
import type { Ruido } from "./ruidos.ts"
import type { Job } from "./trabajos.ts"
import { ALTO, ANCHO, baquetas, COLORES, DURACION, INSTRUMENTOS, PRUEBAS, vuelan, type Vuelo } from "./primerplano.ts"

const TAMBOR = ["Bombo", "Aro", "Chas", "Chis", "Caja", "Tom", "Timbal", "Plato"], NOMBRE = ["Do", "Re", "Mi", "Sol", "La", "Do agudo", "Re agudo", "Mi agudo"]
const atajo = "asdfghjk", MARGEN = 12, GRANO = ANCHO * 2

/** El objeto de cerca, sobre la sala: sin caja ni panel, solo el objeto y la salida. */
function Cerca({ name, onClose, children }: { name: string; onClose: () => void; children: ReactNode }) {
  return <section className="hd-cerca" aria-label={name}>{children}<button type="button" className="hd-equis" aria-label="Dejarlo" onClick={onClose}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg></button></section>
}
/** Un lienzo que se repinta en cada fotograma, con el mismo grano de píxel que la sala. */
function useLienzo(pinta: (c: CanvasRenderingContext2D, now: number) => void) {
  const ref = useRef<HTMLCanvasElement>(null), last = useRef(pinta)
  useEffect(() => { last.current = pinta })
  useEffect(() => {
    const el = ref.current!, c = el.getContext("2d")!
    let raf = 0
    const loop = (now: number) => {
      const w = GRANO, h = Math.round((w * (ALTO + MARGEN)) / ANCHO)
      if (el.width !== w || el.height !== h) { el.width = w; el.height = h }
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(w / ANCHO, 0, 0, w / ANCHO, 0, (MARGEN * w) / ANCHO); last.current(c, now); raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  return ref
}
const donde = (e: ReactPointerEvent<HTMLCanvasElement>) => { const r = e.currentTarget.getBoundingClientRect(), k = ANCHO / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k - MARGEN] as const }

/** Un instrumento de cerca: se toca el dibujo, con varios dedos a la vez. En pentatónica: si tocan varios, encaja. */
export function InstrumentoPanel({ kind, onNote, onClose }: { kind: string; onNote: (n: number) => void; onClose: () => void }) {
  const it = INSTRUMENTOS[kind]!, drum = kind === "bateria" || kind === "bombo"
  const golpes = useRef<number[]>(Array(NOTAS).fill(-1e9)), manos = useRef([{ x: 0, y: 0, at: -1e9 }, { x: 0, y: 0, at: -1e9 }]), vuelo = useRef<Vuelo[]>([]), dedos = useRef(new Map<number, number>())
  const suena = useCallback((n: number, x = it.at[n]![0], y = it.at[n]![1]) => {
    const now = performance.now()
    golpes.current[n] = now; manos.current[x < ANCHO / 2 ? 0 : 1] = { x, y, at: now }; vuelo.current = [...vuelo.current.filter((v) => now - v.born < 900), { x, y, n, born: now }].slice(-24); onNote(n)
  }, [it, onNote])
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.repeat || (e.target as HTMLElement).tagName === "INPUT") return; const n = atajo.indexOf(e.key.toLowerCase()); if (n >= 0) suena(n) }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [suena])
  const ref = useLienzo((c, now) => {
    it.pinta(c, now, (n) => Math.max(0, 1 - (now - golpes.current[n]!) / 260))
    if (it.baquetas) baquetas(c, it.baquetas, manos.current.map((m) => ({ x: m.x, y: m.y, k: Math.max(0, 1 - Math.max(0, now - m.at - 60) / 240) })))
    vuelan(c, vuelo.current, now)
  })
  const suelta = (e: ReactPointerEvent) => { dedos.current.delete(e.pointerId) }
  return <Cerca name={GRACIAS[kind]!.name} onClose={onClose}>
    <canvas ref={ref} data-kind={kind} onPointerDown={(e) => { e.preventDefault(); const [x, y] = donde(e), n = it.hit(x, y); dedos.current.set(e.pointerId, n); if (n >= 0) suena(n, x, y) }}
      onPointerMove={(e) => { const old = dedos.current.get(e.pointerId); if (!it.roza || old === undefined) return; const [x, y] = donde(e), n = it.hit(x, y); if (n !== old) { dedos.current.set(e.pointerId, n); if (n >= 0) suena(n, x, y) } }}
      onPointerUp={suelta} onPointerCancel={suelta} onPointerLeave={suelta} />
    <div className="hd-oculto">{Array.from({ length: NOTAS }, (_, n) => <button key={n} type="button" onClick={() => suena(n)}>{drum ? TAMBOR[n] : NOMBRE[n]}</button>)}</div>
  </Cerca>
}

/** Una prueba de cerca: algo va y viene y hay que tocar en el momento bueno. Cada intento va un poco más deprisa. */
export function PruebaPanel({ kind, onScore, onClose }: { kind: string; onScore: (n: number) => void; onClose: () => void }) {
  const it = PRUEBAS[kind]!, [cara, setCara] = useState<number | null>(null), [best, setBest] = useState(0)
  const s = useRef({ from: performance.now() - Math.random() * 900, tries: 0, k: 0, n: null as number | null, at: 0, dado: false }), score = useRef(onScore)
  useEffect(() => { score.current = onScore })
  const ref = useLienzo((c, now) => {
    const q = s.current
    if (q.n === null) { const turn = Math.max(620, 1150 - q.tries * 70), u = ((now - q.from) % (turn * 2)) / turn; q.k = u < 1 ? u : 2 - u }
    else {
      if (!q.dado && now - q.at >= it.golpe) { q.dado = true; const n = q.n; score.current(n); setBest((b) => Math.max(b, n)); setCara(n) }
      if (now - q.at > DURACION) { q.n = null; q.from = now; q.tries++; setCara(null) }
    }
    it.pinta(c, { k: q.k, n: q.n, t: now - q.at, now })
  })
  const tira = useCallback(() => { const q = s.current; if (q.n !== null) return; q.n = punteria(q.k); q.at = performance.now(); q.dado = false }, [])
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.code === "Space" && !e.repeat && !/INPUT|BUTTON/.test((e.target as HTMLElement).tagName)) { e.preventDefault(); tira() } }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key) }, [tira])
  return <Cerca name={GRACIAS[kind]!.name} onClose={onClose}>
    <p className="hd-grito" role="status" data-bien={cara !== null && cara >= 7} key={cara === null ? "va" : "sale"}>{cara !== null ? veredicto(kind, cara) : best ? "" : it.pista}</p>
    {best > 0 && <b className="hd-mejor">Mejor {best}</b>}
    <canvas ref={ref} data-kind={kind} onPointerDown={(e) => { e.preventDefault(); tira() }} />
    <div className="hd-oculto"><button type="button" onClick={tira}>{it.boton}</button></div>
  </Cerca>
}

/** La foto del fotomatón: se recorta de la propia sala, contigo en medio. */
export function polaroid(from: HTMLCanvasElement, x: number, y: number, side: number, name: string): HTMLCanvasElement {
  const out = document.createElement("canvas"), c = out.getContext("2d")!, S = 420
  out.width = S + 60; out.height = S + 158
  c.fillStyle = "#fffdf5"; c.fillRect(0, 0, out.width, out.height)
  c.fillStyle = "#150d26"; c.fillRect(30, 30, S, S); c.imageSmoothingEnabled = false
  c.drawImage(from, x - side / 2, y - side / 2, side, side, 30, 30, S, S)
  c.fillStyle = "#17131c"; c.textAlign = "center"; c.font = "34px Bungee, system-ui, sans-serif"; c.fillText(name, out.width / 2, S + 78, S)
  c.fillStyle = "#6d6478"; c.font = "600 20px system-ui, sans-serif"; c.fillText(`HOTEL DANZ · ${new Date().toLocaleDateString("es-ES")}`, out.width / 2, S + 108)
  c.fillStyle = "#6d6478"; c.font = "600 17px system-ui, sans-serif"; c.fillText(DIRECCION, out.width / 2, S + 136)
  return out
}
/** Lo que se lee en las fotos: por ahí se entra. */
export const DIRECCION = "danzcollectiveapp.vercel.app/hotel"
/** La sala tal como se ve, con el nombre del hotel y por dónde se entra debajo. */
export function postal(from: HTMLCanvasElement, sala: string): HTMLCanvasElement {
  const out = document.createElement("canvas"), c = out.getContext("2d")!, w = from.width, k = Math.min(w, 1100) / 390, alto = Math.round(74 * k)
  out.width = w; out.height = from.height + alto
  c.drawImage(from, 0, 0)
  c.fillStyle = "#1b1230"; c.fillRect(0, from.height, w, alto); c.fillStyle = "#d9ff6b"; c.fillRect(0, from.height, w, Math.max(2, 3 * k))
  c.textAlign = "center"; c.textBaseline = "alphabetic"
  c.font = `${Math.round(22 * k)}px Bungee, system-ui, sans-serif`; c.fillText("HOTEL DANZ", w / 2, from.height + 34 * k, w * 0.94)
  c.fillStyle = "#fff"; c.font = `600 ${Math.round(13 * k)}px system-ui, sans-serif`; c.fillText(`${sala} · ${DIRECCION}`, w / 2, from.height + 57 * k, w * 0.94)
  return out
}
/** Si este aparato abre el menú de compartir con una imagen dentro. */
export const comparte = () => { try { return window.matchMedia("(pointer: coarse)").matches && Boolean(navigator.canShare?.({ files: [new File([""], "a.png", { type: "image/png" })] })) } catch { return false } }
export function FotoPanel({ src, onSave, onClose }: { src: string; onSave: () => void; onClose: () => void }) {
  return <Cerca name="Tu foto" onClose={onClose}><img className="hd-foto" src={src} alt="Tu personaje en la sala, en una foto con marco blanco" /><button type="button" className="hd-main" onClick={onSave}>{comparte() ? "Compartir la foto" : "Guardar la foto"}</button></Cerca>
}

/** El cartel de verdad: las próximas noches del colectivo, con su sitio y sus entradas. */
export function NochePanel({ noches, onClose }: { noches: Night[]; onClose: () => void }) {
  const [i, setI] = useState(0), n = noches[i % Math.max(1, noches.length)]
  if (!n) return null
  return <Cerca name="Próximas noches" onClose={onClose}><article className="hd-noche" key={n.slug}>
    {n.posterUrl ? <img src={n.posterUrl} alt={`Cartel de ${n.title}`} decoding="async" /> : null}
    <h2>{n.title}</h2><p>{nightDay(n)}. {nightHours(n)}{nightPlace(n) && <><br />{nightPlace(n)}</>}</p>
  </article>
  <div className="hd-noche-pie">{n.ticketUrl && <a className="hd-main" href={n.ticketUrl} target="_blank" rel="noopener noreferrer">Entradas</a>}
    <a className={n.ticketUrl ? "hd-ghost" : "hd-main"} href={`/?seccion=danzers&noche=${n.slug}`}>Ver la noche</a>
    {noches.length > 1 && <button type="button" className="hd-ghost" onClick={() => setI(i + 1)}>Otra noche</button>}</div></Cerca>
}

/** Un trabajo de cerca: el turno entero se hace tocando el dibujo. */
export function FaenaPanel({ job, name, left, done, onDone, onRuido, onClose }: { job: Job; name: string; left: number; done: number; onDone: (paga?: number) => void; onRuido: (r: Ruido) => void; onClose: () => void }) {
  const juego = useRef<Juego | null>(null), [, repinta] = useState(0), visto = useRef("")
  juego.current ??= FAENAS[job]!()
  const g = juego.current, cobra = useRef(onDone), ruido = useRef(onRuido)
  useEffect(() => { cobra.current = onDone; ruido.current = onRuido })
  const ref = useLienzo((c, now) => {
    g.pinta(c, now)
    for (let i = g.cobra(); i > 0; i--) cobra.current(g.vale)
    // los botones ocultos y el rótulo siguen al dibujo sin repintar React a cada fotograma
    const k = `${g.grito}|${g.botones().map((b) => b.name).join()}`
    if (k !== visto.current) { visto.current = k; repinta((v) => v + 1); if (g.bien && /PLENO|nave/.test(g.grito)) ruido.current(job === "bolera" ? "bolas" : "palmas") }
  })
  const toca = (x: number, y: number) => { const r = g.toca(x, y, performance.now()); if (r) ruido.current(r === "bien" ? "moneda" : r === "mal" ? "pedo" : job === "luces" ? "clic" : "madera") }
  return <Cerca name={name} onClose={onClose}>
    <b className="hd-mejor">{done} {done === 1 ? "hecho" : "hechos"}</b><b className="hd-reloj" data-late={left < 10}>{Math.ceil(left)}</b>
    <p className="hd-grito" role="status" data-bien={g.bien} key={g.grito}>{g.grito}</p>
    <canvas ref={ref} data-kind={job} onPointerDown={(e) => { e.preventDefault(); toca(...donde(e)) }} />
    <div className="hd-oculto">{g.botones().map((b) => <button key={b.name} type="button" onClick={() => toca(b.x, b.y)}>{b.name}</button>)}</div>
  </Cerca>
}

export type Tanteo = { name: string; puntos: number; yo: boolean; hecho: boolean }
/** Tu pista de bolos: arrastra la bola de lado para colocarte y lánzala hacia arriba. Un toque la tira por donde va la guía. */
export function BolosPanel({ pista, inicio, ronda, tanteo, onTira, onRuido, onFin, onClose }: { pista: number; /** En partida: cómo está tu pista si vuelves a mitad de turno. */ inicio: { en: number; bolas: number } | null; ronda: number; tanteo: Tanteo[] | null; onTira: (t: Tiro, en: number) => void; onRuido: (r: Ruido) => void; onFin: () => void; onClose: () => void }) {
  const [grito, setGrito] = useState<{ t: string; bien: boolean } | null>(null), [salio, setSalio] = useState(false)
  const s = useRef({ x: 0, a: 0, en: inicio?.bolas ? inicio.en : TODOS, bolas: inicio?.bolas ?? 0, rueda: null as null | { at: number; r: ReturnType<typeof tirar>; t: Tiro; dado: boolean }, dedo: null as null | { id: number; x: number; y: number; x0: number; lado: boolean; sube: number; a: number } })
  const call = useRef({ onTira, onRuido, onFin }); useEffect(() => { call.current = { onTira, onRuido, onFin } })
  const tira = useCallback((a: number) => {
    const q = s.current
    if (q.rueda || q.bolas > 1) return
    const t = { x: Math.round(q.x * 1000) / 1000, a: Math.round(Math.max(-1, Math.min(1, a)) * 1000) / 1000 }
    q.rueda = { at: performance.now(), r: tirar(t, q.en), t, dado: false }; setGrito(null); setSalio(true); call.current.onTira(t, q.en); call.current.onRuido("ruedas")
  }, [])
  const ref = useLienzo((c, now) => {
    const q = s.current, d = q.dedo
    if (!q.rueda) q.a = d && d.sube > 0 ? d.a : Math.sin(now / 430) * 0.6
    const ms = q.rueda ? now - q.rueda.at : 0
    if (q.rueda && !q.rueda.dado && ms > RODAR) { q.rueda.dado = true; call.current.onRuido(q.rueda.r.caen ? "bolas" : "golpe") }
    if (q.rueda && ms > RODAR + CAER + 250) {
      const antes = enPie(q.en), { queda, caen } = q.rueda.r
      q.rueda = null; q.en = queda; q.bolas++
      setGrito({ t: gritoBolos(caen, antes), bien: caen === antes }); if (caen === antes) call.current.onRuido("fanfarria")
      if (caen === antes) q.bolas = 2
      if (q.bolas > 1) window.setTimeout(() => { if (tanteo) call.current.onFin(); else { q.en = TODOS; q.bolas = 0; setGrito(null) } }, 1100)
    }
    pintaPista(c, { t: q.rueda?.t ?? { x: q.x, a: q.a }, rueda: q.rueda ? { ms, fotos: q.rueda.r.fotos } : null, en: DE_PIE(q.en, SITIOS), tinta: COLORES[pista % COLORES.length]!, now, apunta: q.bolas < 2 })
  })
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (/INPUT|BUTTON/.test((e.target as HTMLElement).tagName)) return; const q = s.current; if (e.code === "Space" && !e.repeat) { e.preventDefault(); tira(q.a) } if (e.key === "ArrowLeft") q.x = Math.max(-1, q.x - 0.08); if (e.key === "ArrowRight") q.x = Math.min(1, q.x + 0.08) }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [tira])
  const mueve = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const q = s.current, d = q.dedo
    if (!d || d.id !== e.pointerId || q.rueda) return
    const [x, y] = donde(e), dx = x - d.x, dy = d.y - y
    // primero de lado se coloca; en cuanto sube, ya es lanzamiento
    if (d.sube === 0 && Math.abs(dx) > 5 && Math.abs(dx) > dy * 1.2) d.lado = true
    if (d.lado && dy < 16) { q.x = Math.max(-1, Math.min(1, d.x0 + dx / 48)); d.y = Math.max(d.y, y) }
    if (dy > 12) { if (d.lado) { d.x = x; d.lado = false } d.sube = dy; d.a = Math.max(-1, Math.min(1, ((x - d.x) / dy) * 1.7)) } else d.sube = 0
  }
  const suelta = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const d = s.current.dedo
    s.current.dedo = null
    if (!d || d.id !== e.pointerId) return
    if (d.sube > 0) tira(d.a); else if (!d.lado) tira(s.current.a)
  }
  return <Cerca name="Tu pista" onClose={onClose}>
    <b className="hd-mejor">{tanteo ? (ronda > BOLOS.rondas ? "Desempate" : `Turno ${ronda} de ${BOLOS.rondas}`) : "A tu aire"}</b>
    {tanteo && <ol className="hd-tanteo">{tanteo.map((p) => <li key={p.name} data-yo={p.yo} data-hecho={p.hecho}><span>{p.yo ? "Tú" : p.name}</span><b>{p.puntos}</b></li>)}</ol>}
    <p className="hd-grito" role="status" data-bien={grito?.bien ?? false} key={grito?.t ?? "va"}>{grito?.t ?? (salio ? "" : "Lanza la bola hacia arriba")}</p>
    <canvas ref={ref} data-kind="bolos" onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); const [x, y] = donde(e); s.current.dedo = { id: e.pointerId, x, y, x0: s.current.x, lado: false, sube: 0, a: 0 } }} onPointerMove={mueve} onPointerUp={suelta} onPointerCancel={() => { s.current.dedo = null }} />
    <div className="hd-oculto"><button type="button" onClick={() => tira(s.current.a)}>Lanzar la bola</button></div>
  </Cerca>
}
