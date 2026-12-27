/** Lo que se hace con las manos en una sala: tocar un instrumento, probar puntería o fuerza, y la foto del fotomatón. */
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react"
import { GRACIAS, NOTAS, punteria, veredicto } from "./gracias.ts"
import { ALTO, ANCHO, baquetas, DURACION, INSTRUMENTOS, PRUEBAS, vuelan, type Vuelo } from "./primerplano.ts"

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
  out.width = S + 60; out.height = S + 130
  c.fillStyle = "#fffdf5"; c.fillRect(0, 0, out.width, out.height)
  c.fillStyle = "#150d26"; c.fillRect(30, 30, S, S); c.imageSmoothingEnabled = false
  c.drawImage(from, x - side / 2, y - side / 2, side, side, 30, 30, S, S)
  c.fillStyle = "#17131c"; c.textAlign = "center"; c.font = "34px Bungee, system-ui, sans-serif"; c.fillText(name, out.width / 2, S + 78, S)
  c.fillStyle = "#6d6478"; c.font = "600 20px system-ui, sans-serif"; c.fillText(`HOTEL DANZ · ${new Date().toLocaleDateString("es-ES")}`, out.width / 2, S + 110)
  return out
}
export function FotoPanel({ src, onSave, onClose }: { src: string; onSave: () => void; onClose: () => void }) {
  return <Cerca name="Tu foto" onClose={onClose}><img className="hd-foto" src={src} alt="Tu personaje en la sala, en una foto con marco blanco" /><button type="button" className="hd-main" onClick={onSave}>Guardar la foto</button></Cerca>
}
