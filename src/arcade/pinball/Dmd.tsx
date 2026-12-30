import { useEffect, useRef, type RefObject } from 'react'
import { dmdText, dmdWidth } from './dmdFont'
import { PRIORITY, displayLines, type Call, type PinballState } from './scoring'

/**
 * Dot-matrix display (128 × 32 dots) drawn in a canvas, like the DMD of a real machine: ball and state on top, the
 * score at double size and one fixed line that always says what to shoot. Call-outs take the whole display for a
 * moment, one after another: a word at double size and a line under it. Nothing scrolls, so it reads at a glance.
 */
const COLS = 128, ROWS = 32
export const CALL_MS = 1500
export default function Dmd({ state, clock, calls }: { state: RefObject<PinballState>; clock: RefObject<number>; /** Call-outs waiting to be shown; this display takes them out. */ calls: RefObject<Call[]> }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current; if (!cv) return
    const S = 4; cv.width = COLS * S; cv.height = ROWS * S
    const g = cv.getContext('2d')!, grid = new Uint8Array(COLS * ROWS), shown = new Uint8Array(COLS * ROWS).fill(2)
    let raf = 0, last = 0, call: Call | null = null, at = 0
    const put = (s: string, y: number, scale = 1) => dmdText(grid, COLS, ROWS, s, (COLS - dmdWidth(s, scale)) / 2, y, scale)
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw)
      if (now - last < 66) return
      last = now
      const queue = calls.current
      // With more waiting, each one gets a little less time; only the three that matter most wait, in their order.
      while (queue.length > 3) { let low = 0; queue.forEach((c, i) => { if (PRIORITY.indexOf(c.event) >= PRIORITY.indexOf(queue[low].event)) low = i }); queue.splice(low, 1) }
      if (call && now - at > (queue.length ? CALL_MS * 0.8 : CALL_MS)) call = null
      if (!call && queue.length) { call = queue.shift()!; at = now }
      grid.fill(0)
      if (call) { put(call.big, 3, 2); put(call.line, 23) }
      else {
        const s = state.current, { top, bottom } = displayLines(s, clock.current), points = s.score.toLocaleString('es-ES')
        put(top, 0); put(points, 9, dmdWidth(points, 2) <= COLS ? 2 : 1); put(bottom, 25)
      }
      // Only the dots that changed are painted again.
      for (let i = 0; i < grid.length; i++) if (grid[i] !== shown[i]) { const x = i % COLS * S, y = Math.floor(i / COLS) * S; g.fillStyle = '#140800'; g.fillRect(x, y, S, S); g.fillStyle = grid[i] ? '#ffa526' : '#2a1404'; g.fillRect(x + 0.5, y + 0.5, S - 1, S - 1); shown[i] = grid[i] }
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [state, clock, calls])
  return <canvas ref={ref} className="pinball-dmd-canvas" aria-hidden="true"/>
}
