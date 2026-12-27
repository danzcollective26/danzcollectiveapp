/** Lo que se hace con las manos en una sala: tocar un instrumento, probar puntería o fuerza, y la foto del fotomatón. */
import { useCallback, useEffect, useRef, useState } from "react"
import { GRACIAS, NOTAS, punteria, veredicto } from "./gracias.ts"

const TECLAS = ["#ff5fa8", "#ff8a3c", "#ffd23f", "#d9ff6b", "#5fe07a", "#6ad7ff", "#7b9cff", "#b18cff"]
const TAMBOR = ["Bombo", "Aro", "Chas", "Chis", "Caja", "Tom", "Timbal", "Plato"], NOMBRE = ["Do", "Re", "Mi", "Sol", "La", "Do", "Re", "Mi"]
const atajo = "asdfghjk"

/** Ocho teclas en pentatónica: si tocan varios a la vez, encaja. */
export function NotasPanel({ kind, onNote, onClose }: { kind: string; onNote: (n: number) => void; onClose: () => void }) {
  const [last, setLast] = useState(-1), drum = kind === "bateria" || kind === "bombo"
  const hit = useCallback((n: number) => { onNote(n); setLast(n); window.setTimeout(() => setLast((v) => (v === n ? -1 : v)), 140) }, [onNote])
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.repeat || (e.target as HTMLElement).tagName === "INPUT") return; const n = atajo.indexOf(e.key.toLowerCase()); if (n >= 0) hit(n) }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [hit])
  return <section className="hd-sheet is-short" aria-label={GRACIAS[kind]!.name}>
    <header><h2>{GRACIAS[kind]!.name}</h2><button type="button" className="hd-main" onClick={onClose}>LISTO</button></header>
    <div className="hd-keys">{Array.from({ length: NOTAS }, (_, n) => <button key={n} type="button" data-on={last === n} style={{ background: TECLAS[n] }} aria-label={drum ? TAMBOR[n] : `${NOMBRE[n]}${n > 4 ? " agudo" : ""}`} onPointerDown={(e) => { e.preventDefault(); hit(n) }} onClick={(e) => { if (e.detail === 0) hit(n) }}><span>{drum ? TAMBOR[n] : NOMBRE[n]}</span></button>)}</div>
    <p>La sala entera te oye. Si alguien toca otro instrumento, suena bien junto.</p>
  </section>
}

const GRITO: Record<string, string> = { martillo: "¡Dale!", canasta: "Lanzar", diana: "Lanzar el dardo", saco: "¡Pega!", patitos: "Lanzar la pelota" }
/** Una aguja que va y viene: hay que pararla en el centro. Cada intento va un poco más deprisa. */
export function PulsoPanel({ kind, onScore, onClose }: { kind: string; onScore: (n: number) => void; onClose: () => void }) {
  const needle = useRef<HTMLElement>(null), k = useRef(0), [result, setResult] = useState<number | null>(null), [tries, setTries] = useState(0), [best, setBest] = useState(0)
  useEffect(() => {
    if (result !== null) return
    let raf = 0
    const from = performance.now() - Math.random() * 900, turn = Math.max(620, 1150 - tries * 70)
    const loop = (now: number) => { const u = ((now - from) % (turn * 2)) / turn; k.current = u < 1 ? u : 2 - u; if (needle.current) needle.current.style.left = `${k.current * 100}%`; raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [result, tries])
  const act = useCallback(() => {
    if (result !== null) { setResult(null); return }
    const n = punteria(k.current)
    setResult(n); setTries((t) => t + 1); setBest((b) => Math.max(b, n)); onScore(n)
  }, [result, onScore])
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.code === "Space" && !e.repeat) { e.preventDefault(); act() } }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key) }, [act])
  return <section className="hd-sheet is-short" aria-label={GRACIAS[kind]!.name}>
    <header><h2>{GRACIAS[kind]!.name}</h2>{best > 0 && <b>Mejor: {best}</b>}<button type="button" className="hd-main" onClick={onClose}>LISTO</button></header>
    <div className="hd-pulso" aria-hidden="true"><i ref={needle} /></div>
    <p role="status">{result === null ? "Para la aguja en el centro." : veredicto(kind, result)}</p>
    <button type="button" className="hd-main hd-dale" onPointerDown={(e) => { e.preventDefault(); act() }} onClick={(e) => { if (e.detail === 0) act() }}>{result === null ? GRITO[kind] ?? "¡Ya!" : "Otra vez"}</button>
  </section>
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
  return <section className="hd-sheet is-short hd-foto" aria-label="Tu foto"><img src={src} alt="Tu personaje en la sala, en una foto con marco blanco" /><div><button type="button" className="hd-main" onClick={onSave}>Guardar la foto</button><button type="button" className="hd-ghost" onClick={onClose}>Cerrar</button></div></section>
}
