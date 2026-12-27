/** El viaje en metro: unos segundos dentro del vagón, con tu personaje agarrado a la barra. Un toque y ya has llegado. */
import { useEffect, useRef } from "react"
import { AVATAR_H, AVATAR_W, avatarSprite } from "../idle/studio/avatar.ts"
import { box, disc } from "./primerplano.ts"
import { specOf, type Look } from "./wire.ts"

const W = 240, H = 150, DURA = 2600, LLEGA = 1700, INK = "#17131c"
export function MetroViaje({ look, to, onEnd }: { look: Look; to: string; onEnd: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null), end = useRef(onEnd), done = useRef(false)
  useEffect(() => { end.current = onEnd })
  const llega = () => { if (!done.current) { done.current = true; end.current() } }
  useEffect(() => {
    const c = ref.current!.getContext("2d")!, from = performance.now(), sin = document.createElement("canvas")
    sin.width = AVATAR_W * 2; sin.height = AVATAR_H * 2
    sin.getContext("2d")!.drawImage(avatarSprite(specOf(look), "se", "stand", 0), 0, 0)
    let raf = 0
    const loop = (now: number) => {
      const t = now - from
      if (t > DURA) { llega(); return }
      // el tren frena al llegar a la estación
      const u = Math.min(1, t / LLEGA), run = 900 * (u - (u * u) / 2.2), cerca = Math.max(0, (t - 900) / (LLEGA - 900)), anden = 260 * Math.pow(1 - Math.min(1, cerca), 1.6), bote = u < 1 ? Math.sin(now / 55) * 0.8 * (1 - u * 0.6) : 0
      c.setTransform(2, 0, 0, 2, 0, 0); c.fillStyle = "#e4dfd2"; c.fillRect(0, 0, W, H); c.save(); c.translate(0, bote)
      box(c, -4, 0, W + 8, 20, 0, "#c9c2b2"); c.fillStyle = "#fffbe6"; c.fillRect(0, 13, W, 4)
      // el plano de la línea encima de las ventanas
      c.fillStyle = "#e3123d"; c.fillRect(66, 6, 108, 2.6); for (let i = 0; i < 5; i++) disc(c, 66 + i * 27, 7.2, 3, 3, "#fffdf5", 1.4)
      for (const [x, w] of [[8, 62], [170, 62], [86, 68]] as const) {
        box(c, x - 3, 25, w + 6, x === 86 ? 104 : 52, 5, x === 86 ? "#e3123d" : "#a39c8c"); c.save(); c.beginPath(); c.roundRect(x, 28, w, 46, 3); c.clip()
        c.fillStyle = "#15101f"; c.fillRect(x, 28, w, 46); for (let i = 0; i < 6; i++) { const q = ((i * 90 - run * 2.2) % 540 + 540) % 540 - 60; c.fillStyle = "#ffe9a8"; c.fillRect(q, 40, 26 * (1.1 - u) + 4, 3); c.fillStyle = "#2c2440"; c.fillRect(q + 40, 28, 5, 46) }
        c.fillStyle = "#33294a"; c.fillRect(x, 62, w, 2); c.fillRect(x, 67, w, 1.4)
        if (t > 900) { c.save(); c.translate(anden, 0); c.fillStyle = "#f4ead0"; c.fillRect(-10, 28, W + 40, 46); c.fillStyle = "#e6d8b4"; for (let i = 0; i < 34; i++) c.fillRect(-10 + i * 9, 28, 1, 46); for (let i = 0; i < 6; i++) c.fillRect(-10, 28 + i * 9, W + 40, 1); c.fillStyle = "#e3123d"; c.fillRect(-10, 40, W + 40, 15); c.fillStyle = "#fffdf5"; c.font = "800 11px system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; for (const k of [38, 120, 202]) c.fillText(to, k, 48, 66); c.restore() }
        c.fillStyle = "#ffffff22"; c.beginPath(); c.moveTo(x + 8, 28); c.lineTo(x + 20, 28); c.lineTo(x + 4, 74); c.lineTo(x - 8, 74); c.fill(); c.restore()
      }
      c.fillStyle = INK; c.fillRect(119, 25, 2, 104); box(c, 92, 84, 22, 36, 3, "#c21034"); box(c, 126, 84, 22, 36, 3, "#c21034")
      for (const x of [2, 168]) { box(c, x, 82, 70, 18, 5, "#3b6fb5"); box(c, x, 98, 70, 13, 4, "#4f86d0"); for (let i = 1; i < 3; i++) { c.fillStyle = "#2b558f"; c.fillRect(x + i * 23, 84, 1.4, 26) } box(c, x + 6, 111, 58, 12, 2, "#8a8374") }
      c.fillStyle = "#8d8675"; c.fillRect(-4, 129, W + 8, 30); c.fillStyle = "#7c7566"; for (let i = 0; i < 30; i++) c.fillRect((i * 37) % W, 133 + ((i * 7) % 15), 2, 1); c.fillStyle = "#ffd23f"; c.fillRect(82, 129, 76, 3)
      // agarraderas y barra
      box(c, 77, 20, 3, 112, 1, "#c9ced8", 1); const cae = Math.sin(now / 240) * 0.12 + (u < 1 ? 0.14 * u : 0); for (const x of [24, 48, 188, 212]) { c.save(); c.translate(x, 19); c.rotate(cae); c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 11); c.stroke(); c.strokeStyle = "#fffdf5"; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 15, 4, 0, 7); c.stroke(); c.restore() }
      c.imageSmoothingEnabled = false; c.fillStyle = "#17131c44"; c.beginPath(); c.ellipse(66, 138, 15, 4, 0, 0, 7); c.fill(); c.save(); c.translate(66, 139); c.rotate(cae * 0.4); c.drawImage(sin, -AVATAR_W, -AVATAR_H * 2 + 4, AVATAR_W * 2, AVATAR_H * 2); c.restore(); c.restore()
      raf = requestAnimationFrame(loop)
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { llega(); return }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <button type="button" className="hd-viaje" aria-label={`En metro a ${to}. Toca para llegar ya`} onClick={llega}><canvas ref={ref} width={W * 2} height={H * 2} /><b>Próxima parada: {to}</b></button>
}
