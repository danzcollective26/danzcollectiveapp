import { useEffect, useRef } from 'react'
import { dmdText, dmdWidth } from './dmdFont'

/**
 * Dot-matrix display (128 × 32 dots) drawn in a canvas, like the DMD of a real machine: score, ball and level,
 * a scrolling message line and short full-screen call-outs for the big events (jackpot, multiball, modes…).
 * Lettering uses a 5×7 dot font drawn in code (dmdFont.ts), double size for the score and the call-outs.
 */
export type DmdProps = { score: number; ball: number; balls: number; level: number; mult: string; message: string; name: string; skill: string | null }
const COLS = 128, ROWS = 32, BIG = /JACKPOT|MULTIBALL|COMPLETADO|SKILL SHOT|BLOQUEADA|LOCK|BOLA EXTRA|SHOOT AGAIN|TILT|NIVEL|BANCO|MISIÓN|¡/

export default function Dmd(p: DmdProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const props = useRef(p); props.current = p
  const callout = useRef<{ text: string; at: number } | null>(null)
  const lastMsg = useRef(p.message)
  if (p.message !== lastMsg.current) { lastMsg.current = p.message; if (BIG.test(p.message)) callout.current = { text: p.message.replace(/^¡|!$/g, ''), at: performance.now() } }

  useEffect(() => {
    const cv = ref.current; if (!cv) return
    const S = 4; cv.width = COLS * S; cv.height = ROWS * S
    const g = cv.getContext('2d')!
    const grid = new Uint8Array(COLS * ROWS)
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let raf = 0, last = 0
    const put = (s: string, x: number, y: number, scale = 1, align: 'left' | 'center' | 'right' = 'left') => {
      const w = dmdWidth(s, scale); dmdText(grid, COLS, ROWS, s, align === 'center' ? (COLS - w) / 2 + x : align === 'right' ? x - w : x, y, scale)
    }
    const marquee = (s: string, y: number, now: number, speed = 24) => {
      const w = dmdWidth(s); if (w <= COLS - 2) { put(s, 0, y, 1, 'center'); return }
      const span = w + 30, x = COLS - ((now / speed) % span); dmdText(grid, COLS, ROWS, s, x, y); dmdText(grid, COLS, ROWS, s, x + span, y)
    }
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw)
      if (now - last < 50) return
      last = now
      const q = props.current
      grid.fill(0)
      const c = callout.current, age = c ? now - c.at : 1e9
      if (c && age < 2000) {
        // Call-out: big double-size text, flashing in, scrolling if it is too long.
        const w = dmdWidth(c.text, 2)
        const x = w <= COLS ? (COLS - w) / 2 : COLS - (age / 2000) * (w + COLS)
        if (reduced || age > 240 || Math.floor(age / 60) % 2 === 0) dmdText(grid, COLS, ROWS, c.text, x, 9, 2)
        if (age < 300 && !reduced) { for (let i = 0; i < grid.length; i++) grid[i] ^= Math.floor(age / 75) % 2 }
      } else {
        put(`BOLA ${q.ball}/${q.balls}`, 1, 0); put(`N${q.level} ${q.mult}`, COLS - 1, 0, 1, 'right')
        const sc = q.score.toLocaleString('es-ES'); put(sc, 0, 9, dmdWidth(sc, 2) <= COLS ? 2 : 1, 'center')
        marquee(q.skill ? `SKILL SHOT → ${q.skill} · MANTÉN Y SUELTA` : q.message, 25, now)
      }
      g.fillStyle = '#140800'; g.fillRect(0, 0, cv.width, cv.height)
      g.fillStyle = '#2a1404'; for (let i = 0; i < grid.length; i++) if (!grid[i]) g.fillRect((i % COLS) * S + 0.5, Math.floor(i / COLS) * S + 0.5, S - 1, S - 1)
      g.fillStyle = '#ffa526'; for (let i = 0; i < grid.length; i++) if (grid[i]) g.fillRect((i % COLS) * S + 0.5, Math.floor(i / COLS) * S + 0.5, S - 1, S - 1)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} className="pinball-dmd-canvas" aria-hidden="true"/>
}
