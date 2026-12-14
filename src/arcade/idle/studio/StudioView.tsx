import { useEffect, useRef } from "react"
import type { StudioController } from "./controller.ts"

type Props = {
  ctl: StudioController
  onFrame?: (now: number) => void
}

/** Lienzo de la nave: dibujo, cámara, arrastre, pellizco y toques. */
export function StudioView({ ctl, onFrame }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef(onFrame)
  frameRef.current = onFrame

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d", { alpha: false })
    if (!ctx) return
    let raf = 0
    let last = performance.now()
    let cssW = 0
    let cssH = 0
    let dpr = 1
    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      dpr = Math.min(3, window.devicePixelRatio || 1)
      cssW = rect.width
      cssH = rect.height
      canvas.width = Math.max(1, Math.round(cssW * dpr))
      canvas.height = Math.max(1, Math.round(cssH * dpr))
      if (!ctl.cam.k) ctl.cam.k = Math.max(2, Math.round((cssW < 520 ? 1.4 : 2) * dpr))
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ctl.update(dt, now)
      frameRef.current?.(now)
      ctl.render(ctx, cssW, cssH, dpr, now)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    // entrada
    const pointers = new Map<number, { x: number; y: number }>()
    let start: { x: number; y: number; camX: number; camY: number; t: number } | null = null
    let dragged = false
    let pinch: { dist: number; k: number } | null = null
    const local = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return { x: e.clientX - rect.left, y: e.clientY - rect.top }
    }
    const down = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId)
      const p = local(e)
      pointers.set(e.pointerId, p)
      if (pointers.size === 1) {
        start = { ...p, camX: ctl.cam.x, camY: ctl.cam.y, t: performance.now() }
        dragged = false
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        pinch = { dist: Math.hypot(a!.x - b!.x, a!.y - b!.y), k: ctl.cam.k }
        dragged = true
      }
    }
    const move = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return
      const p = local(e)
      pointers.set(e.pointerId, p)
      if (pinch && pointers.size >= 2) {
        const [a, b] = [...pointers.values()]
        const dist = Math.hypot(a!.x - b!.x, a!.y - b!.y)
        zoomTo(Math.round(pinch.k * (dist / pinch.dist)), (a!.x + b!.x) / 2, (a!.y + b!.y) / 2)
        return
      }
      if (!start) return
      const dx = p.x - start.x
      const dy = p.y - start.y
      if (!dragged && Math.hypot(dx, dy) > 8) dragged = true
      if (dragged) {
        ctl.cam.follow = false
        ctl.cam.x = start.camX + dx
        ctl.cam.y = start.camY + dy
      }
    }
    const up = (e: PointerEvent) => {
      const p = local(e)
      pointers.delete(e.pointerId)
      if (pointers.size < 2) pinch = null
      if (pointers.size === 0) {
        if (start && !dragged) ctl.tap(p.x, p.y, ctl.cam.k / dpr)
        start = null
      }
    }
    const zoomTo = (k: number, cx: number, cy: number) => {
      const min = Math.max(1, Math.round(1 * dpr))
      const max = Math.round(4 * dpr)
      const next = Math.max(min, Math.min(max, k))
      ctl.cam.auto = false
      ctl.manualZone = ctl.currentZone
      if (next === ctl.cam.k) return
      const before = ctl.cam.k / dpr
      const after = next / dpr
      ctl.cam.x = cx - ((cx - ctl.cam.x) / before) * after
      ctl.cam.y = cy - ((cy - ctl.cam.y) / before) * after
      ctl.cam.k = next
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const p = { x: e.offsetX, y: e.offsetY }
      zoomTo(Math.round(ctl.cam.k) + (e.deltaY < 0 ? 1 : -1), p.x, p.y)
    }
    ctl.zoomBy = (d: number) => zoomTo(Math.round(ctl.cam.k) + d * Math.max(1, Math.round(dpr / 2)), cssW / 2, cssH / 2)
    canvas.addEventListener("pointerdown", down)
    canvas.addEventListener("pointermove", move)
    canvas.addEventListener("pointerup", up)
    canvas.addEventListener("pointercancel", up)
    canvas.addEventListener("wheel", wheel, { passive: false })
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      canvas.removeEventListener("pointerdown", down)
      canvas.removeEventListener("pointermove", move)
      canvas.removeEventListener("pointerup", up)
      canvas.removeEventListener("pointercancel", up)
      canvas.removeEventListener("wheel", wheel)
    }
  }, [ctl])

  return <canvas ref={canvasRef} className="hs-canvas" aria-label="Estudio de DANZ en vista isométrica. Toca un puesto para ir a trabajar." />
}
