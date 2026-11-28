import { useEffect, useRef } from 'react'
import type { DoorState, Guest, Zone } from './logic/door.ts'
import { SECURITY_MS } from './logic/door.ts'
import { hashDraw } from './logic/people.ts'

/**
 * Isometric club (10×8 tiles). Static layers (floor, walls, furniture, posters)
 * are baked once per size into an offscreen canvas; each frame only draws
 * lights, haze, people, the queue outside and incident effects.
 */
const COLS = 10, ROWS = 8
type Rect = { x0: number; y0: number; x1: number; y1: number }
const ZONE_RECT: Record<Zone, Rect> = {
  pista: { x0: 2.7, y0: 1.7, x1: 6.3, y1: 5.3 },
  barra: { x0: 7.0, y0: 1.5, x1: 7.4, y1: 4.6 },
  cabina: { x0: 3.5, y0: 1.15, x1: 5.5, y1: 1.45 },
  chill: { x0: 1.2, y0: 4.8, x1: 2.2, y1: 7.2 },
  banos: { x0: 0.5, y0: 0.9, x1: 1.6, y1: 2.2 },
}
const DOOR = { x: 9.3, y: 7.3 }
const TYPE_COLOR: Record<string, string> = { normal: '#8dd8c8', crew: '#efc267', escondite: '#ba9efa', vvip: '#f3f0e8', influencer: '#ff789f', hater: '#ff5d5d', cameo: '#d9ff6b' }
const OUTFITS = ['#ff789f', '#8dd8c8', '#ba9efa', '#d9ff6b', '#f3f0e8', '#ff9f43', '#5ec8ff', '#2b2b33']
const HAIR = ['#1b1410', '#4a2c1a', '#c9a15a', '#e8e0d0', '#9b2f4a', '#2f2a6b']
const SKIN = ['#f1d2b5', '#d9a982', '#b07a52', '#7a4e33']

type Geo = { tw: number; th: number; ox: number; oy: number; wallH: number }
const iso = (g: Geo, x: number, y: number, z = 0) => ({ x: g.ox + (x - y) * g.tw / 2, y: g.oy + (x + y) * g.th / 2 - z })

function poly(ctx: CanvasRenderingContext2D, pts: { x: number; y: number }[], fill: string | CanvasGradient) {
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y); ctx.closePath(); ctx.fillStyle = fill; ctx.fill()
}
function block(ctx: CanvasRenderingContext2D, g: Geo, r: Rect, h: number, top: string, left: string, right: string) {
  poly(ctx, [iso(g, r.x1, r.y0, h), iso(g, r.x1, r.y0), iso(g, r.x1, r.y1), iso(g, r.x1, r.y1, h)], right)
  poly(ctx, [iso(g, r.x0, r.y1, h), iso(g, r.x0, r.y1), iso(g, r.x1, r.y1), iso(g, r.x1, r.y1, h)], left)
  poly(ctx, [iso(g, r.x0, r.y0, h), iso(g, r.x1, r.y0, h), iso(g, r.x1, r.y1, h), iso(g, r.x0, r.y1, h)], top)
}

/** Static scene: walls with posters, floor, bar with bottles, booth, speakers, sofas, toilets door, entrance. */
function bake(w: number, h: number, dpr: number, g: Geo): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr)
  const ctx = c.getContext('2d')!; ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const { tw, th, wallH } = g
  const wa = iso(g, 0, 0), wb = iso(g, COLS, 0), wc = iso(g, 0, ROWS)
  const back = ctx.createLinearGradient(0, wa.y - wallH, 0, wa.y); back.addColorStop(0, '#1a1420'); back.addColorStop(1, '#2b2119')
  poly(ctx, [wa, wb, { x: wb.x, y: wb.y - wallH }, { x: wa.x, y: wa.y - wallH }], back)
  const side = ctx.createLinearGradient(0, wa.y - wallH, 0, wc.y); side.addColorStop(0, '#140f17'); side.addColorStop(1, '#221a13')
  poly(ctx, [wa, wc, { x: wc.x, y: wc.y - wallH }, { x: wa.x, y: wa.y - wallH }], side)
  // Brick hint on walls.
  ctx.strokeStyle = '#ffffff08'; ctx.lineWidth = 1
  for (let k = 1; k < 6; k++) { const a = iso(g, 0, 0, wallH * k / 6), b = iso(g, COLS, 0, wallH * k / 6), d = iso(g, 0, ROWS, wallH * k / 6); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.moveTo(a.x, a.y); ctx.lineTo(d.x, d.y); ctx.stroke() }
  // Posters on the back wall (skewed to the wall plane).
  const poster = (x: number, color: string, accent: string) => {
    const p0 = iso(g, x, 0, wallH * 0.82), p1 = iso(g, x + 0.9, 0, wallH * 0.82), p2 = iso(g, x + 0.9, 0, wallH * 0.32), p3 = iso(g, x, 0, wallH * 0.32)
    poly(ctx, [p0, p1, p2, p3], color)
    poly(ctx, [iso(g, x + 0.12, 0, wallH * 0.7), iso(g, x + 0.78, 0, wallH * 0.7), iso(g, x + 0.78, 0, wallH * 0.62), iso(g, x + 0.12, 0, wallH * 0.62)], accent)
    const m = iso(g, x + 0.45, 0, wallH * 0.48); ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(m.x, m.y, tw * 0.12, 0, Math.PI * 2); ctx.fill()
  }
  poster(1.2, '#2d1630', '#ff789f'); poster(2.3, '#13262b', '#8dd8c8'); poster(8.4, '#2b2412', '#efc267')
  // Floor tiles.
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const pista = x >= 3 && x <= 5 && y >= 2 && y <= 4
    const pts = [iso(g, x, y), iso(g, x + 1, y), iso(g, x + 1, y + 1), iso(g, x, y + 1)]
    poly(ctx, pts, pista ? ((x + y) % 2 ? '#2a1830' : '#1e1a34') : ((x + y) % 2 ? '#1a1612' : '#1f1a15'))
    ctx.strokeStyle = pista ? '#ffffff14' : '#00000040'; ctx.stroke()
  }
  // Bar: counter, back shelf with bottles.
  block(ctx, g, { x0: 8.3, y0: 1.0, x1: 8.6, y1: 5.0 }, wallH * 0.55, '#3a2c1d', '#24190f', '#2e2114')
  for (let i = 0; i < 9; i++) { const p = iso(g, 8.45, 1.3 + i * 0.4, wallH * 0.38 + (i % 2) * 4); ctx.fillStyle = ['#d9ff6b', '#ff789f', '#8dd8c8', '#efc267'][i % 4]; ctx.globalAlpha = 0.85; ctx.fillRect(p.x - 1.5, p.y - 7, 3, 7); ctx.globalAlpha = 1 }
  block(ctx, g, { x0: 7.5, y0: 1.2, x1: 8.1, y1: 4.8 }, th * 1.15, '#a8743f', '#5d3a1d', '#7a4c27')
  const glow = iso(g, 7.8, 3, th * 1.15); const bg = ctx.createRadialGradient(glow.x, glow.y, 2, glow.x, glow.y, tw * 1.6); bg.addColorStop(0, '#efc26733'); bg.addColorStop(1, '#efc26700'); ctx.fillStyle = bg; ctx.fillRect(glow.x - tw * 2, glow.y - tw * 2, tw * 4, tw * 4)
  // Booth + speakers.
  block(ctx, g, { x0: 3.3, y0: 0.15, x1: 5.7, y1: 1.0 }, th * 1.0, '#3a4150', '#202530', '#2a303c')
  for (const sx of [2.5, 6.0]) block(ctx, g, { x0: sx, y0: 0.15, x1: sx + 0.6, y1: 0.75 }, wallH * 0.75, '#1a1b20', '#0e0f12', '#15161a')
  // Chill: sofas + plant.
  block(ctx, g, { x0: 0.3, y0: 4.6, x1: 0.9, y1: 7.5 }, th * 0.7, '#7d5fb0', '#4a3670', '#5b4387')
  block(ctx, g, { x0: 0.3, y0: 4.6, x1: 2.2, y1: 4.95 }, th * 0.7, '#7d5fb0', '#4a3670', '#5b4387')
  const plant = iso(g, 0.6, 3.9); ctx.fillStyle = '#2f6b3d'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(plant.x + Math.cos(i) * 5, plant.y - 16 - Math.sin(i * 2) * 4, 4, 9, i, 0, Math.PI * 2); ctx.fill() }
  // Toilets door.
  block(ctx, g, { x0: 0.2, y0: 0.5, x1: 1.5, y1: 0.7 }, wallH * 0.6, '#2d6b62', '#1f4d47', '#255a53')
  const wc0 = iso(g, 0.85, 0.6, wallH * 0.5); ctx.fillStyle = '#8dd8c8'; ctx.font = `800 ${Math.max(8, tw * 0.2)}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('WC', wc0.x, wc0.y)
  // Entrance frame and rope posts.
  const d0 = iso(g, 9.6, 6.6), d1 = iso(g, 10, 6.6)
  ctx.fillStyle = '#efc267'; for (const [x, y] of [[8.6, 8], [10, 6.9]] as const) { const p = iso(g, x, y); ctx.fillRect(p.x - 1.5, p.y - 16, 3, 16); ctx.beginPath(); ctx.arc(p.x, p.y - 17, 3, 0, Math.PI * 2); ctx.fill() }
  void d0; void d1
  const labels: [string, number, number, string][] = [['PISTA', 4.5, 5.95, '#ffffff4d'], ['BARRA', 8.1, 5.6, '#efc26799'], ['CHILL', 1.2, 8.2, '#ba9efa99'], ['BAÑOS', 1.4, 2.7, '#8dd8c899'], ['PUERTA', 9.5, 8.55, '#efc267cc']]
  for (const [text, x, y, color] of labels) { const p = iso(g, x, y); ctx.font = `800 ${Math.max(8, tw * 0.21)}px system-ui, sans-serif`; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(text, p.x, p.y) }
  return c
}

function figure(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, opts: { outfit: string; hair: string; skin: string; bob: number; arms: number; ring?: string; shake?: number }) {
  const sx = x + (opts.shake ?? 0), top = y - opts.bob
  ctx.fillStyle = '#00000070'; ctx.beginPath(); ctx.ellipse(x, y, 7 * s, 3.2 * s, 0, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#17141a'; ctx.lineWidth = 2.4 * s; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(sx - 2 * s, top - 8 * s); ctx.lineTo(sx - 2.6 * s, top - 0.5 * s); ctx.moveTo(sx + 2 * s, top - 8 * s); ctx.lineTo(sx + 2.6 * s, top - 0.5 * s); ctx.stroke()
  ctx.fillStyle = opts.outfit; ctx.beginPath(); ctx.roundRect(sx - 4.6 * s, top - 19 * s, 9.2 * s, 12 * s, 3.5 * s); ctx.fill()
  ctx.strokeStyle = opts.outfit; ctx.lineWidth = 2.2 * s
  const a = opts.arms
  ctx.beginPath(); ctx.moveTo(sx - 4 * s, top - 16 * s); ctx.lineTo(sx - (6 + a * 1.5) * s, top - (11 + a * 12) * s); ctx.moveTo(sx + 4 * s, top - 16 * s); ctx.lineTo(sx + (6 + a * 1.5) * s, top - (11 + a * 11) * s); ctx.stroke()
  ctx.fillStyle = opts.skin; ctx.beginPath(); ctx.arc(sx, top - 23 * s, 4.3 * s, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = opts.hair; ctx.beginPath(); ctx.arc(sx, top - 24.4 * s, 4.4 * s, Math.PI, 0); ctx.fill()
  if (opts.ring) { ctx.strokeStyle = opts.ring; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(sx, top - 23 * s, 6.2 * s, 0, Math.PI * 2); ctx.stroke() }
}

export default function DoorMap({ state, onSecurity }: { state: DoorState; onSecurity: (guestId: string) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const latest = useRef(state)
  latest.current = state
  const hit = useRef<{ id: string; x: number; y: number }[]>([])

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    let frame = 0
    let baked: { key: string; canvas: HTMLCanvasElement } | null = null
    const draw = (t: number) => {
      const s = latest.current
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = el.clientWidth, h = el.clientHeight
      if (!w || !h) { frame = requestAnimationFrame(draw); return }
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr) }
      const tw = Math.min(w / (COLS + ROWS) * 2, (h - 30) / (COLS + ROWS) * 4)
      const g: Geo = { tw, th: tw / 2, ox: w / 2 - (COLS - ROWS) * tw / 4, oy: tw * 1.55 + 6, wallH: tw * 1.55 }
      const key = `${w}x${h}@${dpr}`
      if (!baked || baked.key !== key) baked = { key, canvas: bake(w, h, dpr, g) }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, el.width, el.height); ctx.drawImage(baked.canvas, 0, 0)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const calm = s.reducedMotion
      const beat = calm ? 0.5 : (Math.sin(t / 230) + 1) / 2
      const add = (fn: () => void) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; fn(); ctx.restore() }
      // Dance-floor lights.
      for (let y = 2; y <= 4; y++) for (let x = 3; x <= 5; x++) {
        const lit = calm ? (x + y) % 2 === 0 : ((x * 3 + y * 5 + Math.floor(t / 380)) % 4 === 0)
        if (!lit) continue
        const col = ['217,255,107', '255,120,159', '186,158,250', '141,216,200'][(x + y + Math.floor(t / 1500)) % 4]
        poly(ctx, [iso(g, x, y), iso(g, x + 1, y), iso(g, x + 1, y + 1), iso(g, x, y + 1)], `rgba(${col},${0.25 + beat * 0.3})`)
      }
      // Sweeping beams from the booth and lasers.
      const booth = iso(g, 4.5, 0.6, g.th * 1.0)
      add(() => {
        for (let i = 0; i < 3; i++) {
          const ang = calm ? 0.3 + i * 0.5 : Math.sin(t / 1300 + i * 2.1) * 0.7 + Math.PI / 2
          const len = tw * 6, spread = 0.13
          const grad = ctx.createLinearGradient(booth.x, booth.y, booth.x + Math.cos(ang) * len, booth.y + Math.sin(ang) * len)
          const col = ['217,255,107', '255,120,159', '141,216,200'][i]
          grad.addColorStop(0, `rgba(${col},0.32)`); grad.addColorStop(1, `rgba(${col},0)`)
          ctx.fillStyle = grad; ctx.beginPath(); ctx.moveTo(booth.x, booth.y)
          ctx.lineTo(booth.x + Math.cos(ang - spread) * len, booth.y + Math.sin(ang - spread) * len)
          ctx.lineTo(booth.x + Math.cos(ang + spread) * len, booth.y + Math.sin(ang + spread) * len); ctx.closePath(); ctx.fill()
        }
        if (!calm && Math.floor(t / 2400) % 2 === 0) {
          ctx.strokeStyle = 'rgba(217,255,107,0.55)'; ctx.lineWidth = 1
          for (let i = 0; i < 5; i++) { const a = t / 900 + i * 1.256; ctx.beginPath(); ctx.moveTo(booth.x, booth.y); ctx.lineTo(booth.x + Math.cos(a) * w, booth.y + Math.abs(Math.sin(a)) * h); ctx.stroke() }
        }
      })
      // Speaker cones pulse.
      for (const sx of [2.8, 6.3]) { const p = iso(g, sx, 0.75, g.wallH * 0.45); ctx.fillStyle = '#0b0b0d'; ctx.beginPath(); ctx.arc(p.x, p.y, tw * (0.16 + beat * 0.04), 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#3a3d48'; ctx.lineWidth = 1.5; ctx.stroke() }
      // Neon sign.
      const sign = iso(g, 6.6, 0, g.wallH * 0.66)
      ctx.save(); ctx.font = `900 ${Math.max(11, tw * 0.48)}px Impact, 'Arial Narrow', sans-serif`; ctx.textAlign = 'center'
      ctx.shadowColor = '#ff789f'; ctx.shadowBlur = calm ? 8 : 10 + beat * 14; ctx.fillStyle = '#ffc2d2'
      ctx.translate(sign.x, sign.y); ctx.transform(1, 0.5, 0, 1, 0, 0); ctx.fillText('DANZ', 0, 0); ctx.restore()
      const deck = iso(g, 4.5, 0.55, g.th * 1.0 + 2); ctx.fillStyle = `rgba(217,255,107,${0.55 + beat * 0.45})`; ctx.beginPath(); ctx.arc(deck.x - 6, deck.y, 2.2, 0, Math.PI * 2); ctx.arc(deck.x + 6, deck.y, 2.2, 0, Math.PI * 2); ctx.fill()

      // People inside, the queue outside and the security guard, depth-sorted.
      const now = s.elapsedMs, sc = tw / 46
      type Draw = { depth: number; fn: () => void }
      const draws: Draw[] = []
      const nextHit: typeof hit.current = []
      for (const gst of s.guests) {
        const r = ZONE_RECT[gst.zone]
        const hx = hashDraw(gst.slot + 17, gst.zone.length, 3) / 4294967296, hy = hashDraw(gst.slot + 31, gst.zone.length, 5) / 4294967296
        let x = r.x0 + (r.x1 - r.x0) * hx, y = r.y0 + (r.y1 - r.y0) * hy
        const walk = Math.min(1, Math.max(0, (now - gst.enteredAtMs) / 1600))
        if (walk < 1) { x = DOOR.x + (x - DOOR.x) * walk; y = DOOR.y + (y - DOOR.y) * walk }
        const p = iso(g, x, y)
        const troubled = Boolean(gst.trouble && gst.troubleAtMs !== null && now >= gst.troubleAtMs && gst.securityUntilMs === null)
        const dancing = gst.zone === 'pista' && walk >= 1 && !calm
        const k = gst.slot
        const outfit = gst.person ? TYPE_COLOR[gst.person.archetypeId] ?? OUTFITS[k % OUTFITS.length] : OUTFITS[(k * 3) % OUTFITS.length]
        draws.push({ depth: x + y, fn: () => {
          figure(ctx, p.x, p.y, sc, {
            outfit, hair: HAIR[(k * 5) % HAIR.length], skin: SKIN[(k * 7) % SKIN.length],
            bob: dancing ? Math.abs(Math.sin(t / 170 + k)) * g.th * 0.35 : walk < 1 && !calm ? Math.abs(Math.sin(t / 90)) * 2 : 0,
            arms: dancing ? (Math.sin(t / 170 + k) + 1) / 2 : gst.zone === 'barra' ? 0.15 : 0,
            ring: troubled ? '#ff3b5c' : undefined, shake: troubled && !calm ? Math.sin(t / 28) * 2.2 : 0,
          })
          if (troubled) {
            const pulse = calm ? 1 : 0.7 + Math.abs(Math.sin(t / 150)) * 0.5
            ctx.strokeStyle = '#ff3b5c'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(p.x, p.y, 15 * sc * pulse + 4, 7 * sc * pulse + 2, 0, 0, Math.PI * 2); ctx.stroke()
            const fx = p.x, fy = p.y - 30 * sc
            switch (gst.trouble) {
              case 'pelea': for (let i = 0; i < 5; i++) { const a = t / 200 + i; ctx.fillStyle = '#c9b8a066'; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * 10 * sc, p.y - 10 * sc + Math.sin(a) * 5 * sc, 5 * sc, 0, Math.PI * 2); ctx.fill() } ctx.font = `${Math.max(12, 15 * sc)}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('💥', fx, fy); break
              case 'botella': ctx.fillStyle = '#bff3ff'; for (let i = 0; i < 6; i++) { const a = i * 1.05 + t / 500; ctx.fillRect(p.x + Math.cos(a) * 9 * sc, p.y - 4 * sc + Math.sin(a) * 4 * sc, 2, 2) } ctx.font = `${Math.max(12, 15 * sc)}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('🍾', fx, fy); break
              case 'directo': if (!calm && Math.floor(t / 260) % 3 === 0) add(() => { const fl = ctx.createRadialGradient(p.x, p.y - 26 * sc, 1, p.x, p.y - 26 * sc, 28 * sc); fl.addColorStop(0, 'rgba(255,255,255,.9)'); fl.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = fl; ctx.fillRect(p.x - 30 * sc, p.y - 56 * sc, 60 * sc, 60 * sc) }); ctx.font = `${Math.max(12, 15 * sc)}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('📱', fx, fy); break
              default: { const icon = gst.trouble === 'drama' ? '🎭' : gst.trouble === 'hater' ? '👎' : '🚫'; ctx.fillStyle = '#ffffffee'; ctx.beginPath(); ctx.roundRect(fx - 12 * sc, fy - 15 * sc, 24 * sc, 18 * sc, 6 * sc); ctx.fill(); ctx.font = `${Math.max(11, 13 * sc)}px system-ui`; ctx.textAlign = 'center'; ctx.fillText(icon, fx, fy) }
            }
            nextHit.push({ id: gst.id, x: p.x, y: p.y - 14 * sc })
          }
        } })
        if (gst.securityUntilMs !== null) {
          const k2 = 1 - Math.max(0, (gst.securityUntilMs - now) / SECURITY_MS)
          const m = Math.min(1, k2 * 1.6)
          const gx = DOOR.x + (x + 0.35 - DOOR.x) * m, gy = DOOR.y + (y - DOOR.y) * m
          const q = iso(g, gx, gy)
          draws.push({ depth: gx + gy + 0.01, fn: () => { figure(ctx, q.x, q.y, sc * 1.08, { outfit: '#15161a', hair: '#0e0b09', skin: '#c99a78', bob: m < 1 && !calm ? Math.abs(Math.sin(t / 80)) * 2 : 0, arms: m >= 1 ? 0.6 : 0 }); ctx.fillStyle = '#ff789f'; ctx.beginPath(); ctx.arc(q.x, q.y - 14 * sc, 1.8 * sc, 0, Math.PI * 2); ctx.fill() } })
        }
      }
      // Queue waiting outside along the rope (just past the door).
      s.queue.forEach((wt, i) => {
        const qx = 9.4 + (i % 2) * 0.35, qy = 8.2 + i * 0.42
        const p = iso(g, qx, qy)
        const left = Math.max(0, 1 - (now - wt.arrivedAtMs) / wt.patienceMs)
        draws.push({ depth: qx + qy, fn: () => figure(ctx, p.x, p.y, sc * 0.92, { outfit: TYPE_COLOR[wt.person.archetypeId] ?? '#aaa', hair: HAIR[(i * 3) % HAIR.length], skin: SKIN[(i * 5) % SKIN.length], bob: left < 0.3 && !calm ? Math.abs(Math.sin(t / 60)) * 1.5 : 0, arms: left < 0.3 ? 0.35 : 0, ring: left < 0.3 ? '#ff3b5c' : undefined }) })
      })
      if (s.current) { const p = iso(g, DOOR.x - 0.1, DOOR.y + 0.55); draws.push({ depth: 99, fn: () => figure(ctx, p.x, p.y, sc, { outfit: TYPE_COLOR[s.current!.person.archetypeId] ?? '#aaa', hair: HAIR[1], skin: SKIN[1], bob: 0, arms: 0, ring: '#efc267' }) }) }
      draws.sort((a, b) => a.depth - b.depth).forEach(d => d.fn())
      hit.current = nextHit
      // Haze on top.
      if (!calm) add(() => {
        for (let i = 0; i < 3; i++) {
          const hxp = w * (0.25 + 0.25 * i) + Math.sin(t / 4000 + i * 2) * w * 0.12, hyp = h * (0.45 + 0.1 * Math.sin(t / 5000 + i))
          const hz = ctx.createRadialGradient(hxp, hyp, 0, hxp, hyp, w * 0.35); hz.addColorStop(0, 'rgba(186,158,250,0.07)'); hz.addColorStop(1, 'rgba(186,158,250,0)'); ctx.fillStyle = hz; ctx.fillRect(0, 0, w, h)
        }
      })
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
      const target = hit.current.find(hp => Math.hypot(hp.x - x, hp.y - y) < 30)
      if (target) onSecurity(target.id)
    }}
  />
}

export type { Guest }
