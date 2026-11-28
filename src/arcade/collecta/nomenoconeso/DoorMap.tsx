import { useEffect, useRef } from 'react'
import type { DoorState, Guest, Zone } from './logic/door.ts'
import { SECURITY_MS } from './logic/door.ts'
import { hashDraw } from './logic/people.ts'

/** Isometric room (10×8 tiles): pista, barra, cabina, chill, baños and the door. Canvas 2D, one rAF loop. */
const COLS = 10, ROWS = 8
type Rect = { x0: number; y0: number; x1: number; y1: number }
const ZONE_RECT: Record<Zone, Rect> = {
  pista: { x0: 2.6, y0: 1.6, x1: 6.4, y1: 5.4 },
  barra: { x0: 7.4, y0: 1.4, x1: 8.6, y1: 4.6 },
  cabina: { x0: 3.4, y0: 0.4, x1: 5.6, y1: 1.2 },
  chill: { x0: 0.4, y0: 4.6, x1: 1.8, y1: 7.4 },
  banos: { x0: 0.4, y0: 0.4, x1: 1.6, y1: 2.2 },
}
const DOOR = { x: 9.2, y: 7.2 }
const TYPE_COLOR: Record<string, string> = { normal: '#8dd8c8', crew: '#efc267', escondite: '#ba9efa', vvip: '#f3f0e8', influencer: '#ff789f', hater: '#ff5d5d', cameo: '#d9ff6b' }
const TROUBLE_ICON: Record<string, string> = { pelea: '💥', botella: '🍾', directo: '📱', drama: '🎭', hater: '👎', menor: '🚫' }

export default function DoorMap({ state, onSecurity }: { state: DoorState; onSecurity: (guestId: string) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const latest = useRef(state)
  latest.current = state
  const hit = useRef<{ id: string; x: number; y: number }[]>([])

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const ctx = el.getContext('2d')
    if (!ctx) return
    let frame = 0
    const draw = (t: number) => {
      const s = latest.current
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = el.clientWidth, h = el.clientHeight
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr) }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const tw = Math.min(w / (COLS + ROWS) * 2, (h - 26) / (COLS + ROWS) * 4)
      const th = tw / 2
      const ox = w / 2 - (COLS - ROWS) * tw / 4
      const oy = 22
      const iso = (x: number, y: number, z = 0) => ({ x: ox + (x - y) * tw / 2, y: oy + (x + y) * th / 2 - z })
      const calm = s.reducedMotion
      const beat = calm ? 0 : (Math.sin(t / 230) + 1) / 2
      const tile = (x: number, y: number, fill: string, stroke = '#00000055') => {
        const a = iso(x, y), b = iso(x + 1, y), c = iso(x + 1, y + 1), d = iso(x, y + 1)
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath()
        ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke()
      }
      const block = (r: Rect, height: number, top: string, left: string, right: string) => {
        const p = [iso(r.x0, r.y0, height), iso(r.x1, r.y0, height), iso(r.x1, r.y1, height), iso(r.x0, r.y1, height)]
        const q = [iso(r.x1, r.y0), iso(r.x1, r.y1), iso(r.x0, r.y1)]
        ctx.fillStyle = right; ctx.beginPath(); ctx.moveTo(p[1].x, p[1].y); ctx.lineTo(q[0].x, q[0].y); ctx.lineTo(q[1].x, q[1].y); ctx.lineTo(p[2].x, p[2].y); ctx.closePath(); ctx.fill()
        ctx.fillStyle = left; ctx.beginPath(); ctx.moveTo(p[3].x, p[3].y); ctx.lineTo(q[2].x, q[2].y); ctx.lineTo(q[1].x, q[1].y); ctx.lineTo(p[2].x, p[2].y); ctx.closePath(); ctx.fill()
        ctx.fillStyle = top; ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y); ctx.lineTo(p[1].x, p[1].y); ctx.lineTo(p[2].x, p[2].y); ctx.lineTo(p[3].x, p[3].y); ctx.closePath(); ctx.fill()
      }
      // Back walls.
      const wallH = th * 3.2
      const wa = iso(0, 0), wb = iso(COLS, 0), wc = iso(0, ROWS)
      ctx.fillStyle = '#231d17'; ctx.beginPath(); ctx.moveTo(wa.x, wa.y); ctx.lineTo(wb.x, wb.y); ctx.lineTo(wb.x, wb.y - wallH); ctx.lineTo(wa.x, wa.y - wallH); ctx.closePath(); ctx.fill()
      ctx.fillStyle = '#1b1612'; ctx.beginPath(); ctx.moveTo(wa.x, wa.y); ctx.lineTo(wc.x, wc.y); ctx.lineTo(wc.x, wc.y - wallH); ctx.lineTo(wa.x, wa.y - wallH); ctx.closePath(); ctx.fill()
      // Neon sign on the back wall.
      const sign = iso(6.4, 0, wallH * 0.62)
      ctx.save(); ctx.font = `900 ${Math.max(10, tw * 0.42)}px Impact, 'Arial Narrow', sans-serif`; ctx.textAlign = 'center'
      ctx.shadowColor = '#ff789f'; ctx.shadowBlur = calm ? 6 : 8 + beat * 10; ctx.fillStyle = '#ffb3c8'
      ctx.translate(sign.x, sign.y); ctx.transform(1, 0.5, 0, 1, 0, 0); ctx.fillText('DANZ', 0, 0); ctx.restore()
      // Floor.
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const onPista = x >= 3 && x <= 5 && y >= 2 && y <= 4
        if (onPista) {
          const lit = ((x + y + Math.floor(t / 420)) % 3 === 0) && !calm
          tile(x, y, lit ? `rgba(217,255,107,${0.35 + beat * 0.35})` : ((x + y) % 2 ? '#3a1f33' : '#2a2140'), '#ffffff18')
        } else tile(x, y, (x + y) % 2 ? '#1d1914' : '#211c16')
      }
      // Furniture.
      block({ x0: 7.6, y0: 1.2, x1: 8.4, y1: 4.8 }, th * 1.1, '#9b6a3a', '#5d3a1d', '#734a26') // barra
      block({ x0: 3.4, y0: 0.2, x1: 5.6, y1: 1.0 }, th * 0.9, '#3a4150', '#232833', '#2b313d') // cabina
      const deck = iso(4.5, 0.6, th * 0.9 + 3); ctx.fillStyle = calm ? '#d9ff6b' : `rgba(217,255,107,${0.5 + beat * 0.5})`; ctx.beginPath(); ctx.arc(deck.x, deck.y, Math.max(2, tw * 0.08), 0, Math.PI * 2); ctx.fill()
      block({ x0: 0.3, y0: 5.0, x1: 1.0, y1: 7.4 }, th * 0.6, '#7d5fb0', '#4a3670', '#5b4387') // sofá chill
      block({ x0: 0.2, y0: 0.4, x1: 1.4, y1: 0.6 }, wallH * 0.55, '#2d6b62', '#1f4d47', '#255a53') // puerta baños
      // Entrance: rope and door frame.
      const e1 = iso(8.4, 8), e2 = iso(10, 6.4)
      ctx.strokeStyle = '#efc267'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(e1.x, e1.y - 6); ctx.quadraticCurveTo((e1.x + e2.x) / 2, (e1.y + e2.y) / 2 + 4, e2.x, e2.y - 6); ctx.stroke(); ctx.setLineDash([])
      const label = (text: string, x: number, y: number, color: string) => { const p = iso(x, y); ctx.font = `800 ${Math.max(8, tw * 0.22)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = color; ctx.fillText(text, p.x, p.y) }
      label('PISTA', 4.5, 5.9, '#ffffff55'); label('BARRA', 8.5, 5.3, '#efc26799'); label('CHILL', 1.1, 8.1, '#ba9efa99'); label('BAÑOS', 1.4, 2.8, '#8dd8c899'); label('PUERTA', 9.4, 8.4, '#efc267')

      // People.
      const now = s.elapsedMs
      const people: { g: Guest; x: number; y: number }[] = s.guests.map(g => {
        const r = ZONE_RECT[g.zone]
        const hx = hashDraw(g.slot + 17, g.zone.length, 3) / 4294967296, hy = hashDraw(g.slot + 31, g.zone.length, 5) / 4294967296
        let x = r.x0 + (r.x1 - r.x0) * hx, y = r.y0 + (r.y1 - r.y0) * hy
        const walk = Math.min(1, Math.max(0, (now - g.enteredAtMs) / 1600))
        if (walk < 1) { x = DOOR.x + (x - DOOR.x) * walk; y = DOOR.y + (y - DOOR.y) * walk }
        return { g, x, y }
      }).sort((a, b) => a.x + a.y - (b.x + b.y))
      const nextHit: typeof hit.current = []
      for (const { g, x, y } of people) {
        const dancing = g.zone === 'pista' && !calm
        const bob = dancing ? Math.abs(Math.sin(t / 180 + g.slot)) * th * 0.35 : 0
        const troubled = Boolean(g.trouble && g.troubleAtMs !== null && now >= g.troubleAtMs && g.securityUntilMs === null)
        const shake = troubled && !calm ? Math.sin(t / 30) * 2 : 0
        const p = iso(x, y)
        const scale = tw / 48
        ctx.fillStyle = '#00000066'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 7 * scale, 3.5 * scale, 0, 0, Math.PI * 2); ctx.fill()
        const color = g.person ? TYPE_COLOR[g.person.archetypeId] ?? '#bbb' : '#6c665c'
        ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(p.x - 4.5 * scale + shake, p.y - 18 * scale - bob, 9 * scale, 14 * scale, 4 * scale); ctx.fill()
        ctx.fillStyle = g.person ? '#f1d2b5' : '#8a8378'; ctx.beginPath(); ctx.arc(p.x + shake, p.y - 22 * scale - bob, 4.2 * scale, 0, Math.PI * 2); ctx.fill()
        if (troubled) {
          const pulse = calm ? 1 : 0.6 + Math.abs(Math.sin(t / 160)) * 0.6
          ctx.strokeStyle = '#ff3b5c'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(p.x, p.y, 13 * scale * pulse + 4, 6.5 * scale * pulse + 2, 0, 0, Math.PI * 2); ctx.stroke()
          ctx.font = `${Math.max(12, 16 * scale)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(TROUBLE_ICON[g.trouble!] ?? '⚠', p.x, p.y - 32 * scale - bob)
          nextHit.push({ id: g.id, x: p.x, y: p.y - 14 * scale })
        }
        if (g.securityUntilMs !== null) {
          const k = 1 - Math.max(0, (g.securityUntilMs - now) / SECURITY_MS)
          const s0 = iso(DOOR.x, DOOR.y)
          const sx = s0.x + (p.x + 10 * scale - s0.x) * Math.min(1, k * 1.6), sy = s0.y + (p.y - s0.y) * Math.min(1, k * 1.6)
          ctx.fillStyle = '#15161a'; ctx.beginPath(); ctx.roundRect(sx - 5 * scale, sy - 19 * scale, 10 * scale, 15 * scale, 3 * scale); ctx.fill()
          ctx.fillStyle = '#ff789f'; ctx.beginPath(); ctx.arc(sx, sy - 13 * scale, 1.8 * scale, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = '#e8c9a8'; ctx.beginPath(); ctx.arc(sx, sy - 23 * scale, 4.4 * scale, 0, Math.PI * 2); ctx.fill()
        }
      }
      hit.current = nextHit
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [])

  return <canvas
    ref={canvas}
    className="nnc-map"
    role="img"
    aria-label={`Plano de la sala: ${state.guests.length} personas dentro`}
    onPointerDown={event => {
      const box = event.currentTarget.getBoundingClientRect()
      const x = event.clientX - box.left, y = event.clientY - box.top
      const target = hit.current.find(h => Math.hypot(h.x - x, h.y - y) < 28)
      if (target) onSecurity(target.id)
    }}
  />
}
