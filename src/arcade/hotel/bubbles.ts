/** What people need, drawn over the place: who is waiting, for what and how much patience is left. */
import { LEON } from './more.ts'
import { cashRoom, goalOf, isTired, type Client, type Local } from './engine.ts'
import { cashOf, CENTER, FIRST, PLACES, ROW } from './local.ts'
import { CREW } from './parts.ts'
import type { Scene } from './scene.ts'

const FONT = "'Edificio Anton', Impact, sans-serif", INK = '#121214', PAPER = '#f3f0e8'
const P = (d: string) => new Path2D(d)
/** Drawn on a 24×24 square. */
const ICONS: Record<string, Path2D> = {
  box: P('M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9M7.5 5.2l9 4.6v3'),
  key: P('M3 8h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 8.5v2M14 12v2M14 15.5v2'),
  tienda: P('M4 9h16l-1.5 12h-13zM8.5 9V7a3.5 3.5 0 0 1 7 0v2'),
  radio: P('M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8 21h8'),
  arcade: P('M7 8h10a5 5 0 0 1 4 8c-1 2-3 1-4-1H7c-1 2-3 3-4 1a5 5 0 0 1 4-8zM8 10.5v3M6.5 12h3M15.5 11v.01M17.5 13v.01'),
  sala: P('M4 4l5 16M20 4l-5 16M4 9h16M8 9l2 5h4l2-5'),
  bolt: P('M13 2 5 13h6l-1 9 8-12h-6z'),
  musica: P('M9 18V5l11-2v13M9 18a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0zM20 16a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0z'),
  moda: P('M8 3 3 6.5l2 4.5 2-1V21h10V10l2 1 2-4.5L16 3c-1 2.6-7 2.6-8 0z'),
  video: P('M3 7h12v10H3zM15 11l6-4v10l-6-4z'),
  primos: P('M5 20h14M7 16h10M8.5 12h7M10 8h4M12 3v2'),
  sello: P('M4 20c3-1 4-3 5-5l9-11 3 3-10 9c-2 1.5-4 2.5-7 4zM13 20h8'),
  azotea: P('M5 4h14l-7 8zM12 12v8M8 20h8'),
  rata: P('M4 15c0-5 4-8 9-8 4 0 7 3 7 6 0 2-1 3-3 3H7M20 12c2 0 2 4-1 5M8 8.5A2.5 2.5 0 1 1 11 6M8 12v.01M9 16v2.5M15 16v2.5'),
  baul: P('M6 4h12l-1.5 16h-9zM6.8 11h10.4M10 14h4v3.5h-4z'),
  paquete: P('M4 9h16v11H4zM3 5.5h18V9H3zM12 5.5V20M12 5.5C9 5.5 7 4 8 2.5s4 0 4 3c0-3 3-4.5 4-3s-1 3-4 3'),
  leon: P('M12 9v5M12 17v.01M12 3l9.5 17h-19z'),
  alpi: P('M3 12l4-5 4 1 2-1 4 1 4 4-3 3-5 4-3-1-5-4zM11 8l-2 4c2 1 3 0 4-1l5 4'),
  vecino: P('M5 14h3l5 4V6l-5 4H5zM16 9l5 6M21 9l-5 6'),
  star: P('M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9z'),
}
export type Note = { x: number; z: number; y: number; t: number; text: string; color: string; size: number }

export function drawBubbles(c: CanvasRenderingContext2D, w: number, h: number, g: Local, scene: Scene, notes: Note[], clock: number, calm = false) {
  c.clearRect(0, 0, w, h); c.lineJoin = c.lineCap = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle'
  const icon = (name: string, x: number, y: number, size: number, color: string, fill = false) => { c.save(); c.translate(x - size / 2, y - size / 2); c.scale(size / 24, size / 24); c.strokeStyle = c.fillStyle = color; c.lineWidth = 2.4; if (fill) c.fill(ICONS[name]); c.stroke(ICONS[name]); c.restore() }
  const text = (t: string, x: number, y: number, size: number, color: string) => { c.font = `400 ${size}px ${FONT}`; c.lineWidth = size / 5; c.strokeStyle = INK; c.strokeText(t, x, y); c.fillStyle = color; c.fillText(t, x, y) }
  /** A paper sticker stuck a little crooked; the bar below is the patience, or how much is done. */
  const bubble = (x: number, y: number, name: string, back: string, ink: string, left: number, tone: string, r = 17, fill = false) => {
    c.save(); c.translate(x, y); c.rotate(Math.sin(x * 0.02 + name.length) * 0.05 - 0.05)
    c.fillStyle = INK; c.beginPath(); c.moveTo(-6, r + 6); c.lineTo(0, r + 16); c.lineTo(6, r + 6); c.fill(); c.fillRect(-r - 4, -r - 4, r * 2 + 8, r * 2 + 13)
    c.fillStyle = back; c.fillRect(-r - 1, -r - 1, r * 2 + 2, r * 2 + 1); c.fillStyle = '#4a4a50'; c.fillRect(-r - 1, r + 2, r * 2 + 2, 5); c.fillStyle = tone; c.fillRect(-r - 1, r + 2, (r * 2 + 2) * Math.max(0.03, Math.min(1, left)), 5); icon(name, 0, -0.5, r * 1.5, ink, fill); c.restore()
  }
  const mood = (p: number) => p > 0.5 ? '#d9ff6b' : p > 0.25 ? '#ffd24a' : '#ff4a5e'
  const draw = (k: Client, head: { x: number; y: number }) => {
    const r = g.rooms[k.place], shake = k.patience < 0.25 && !k.paid ? Math.sin(clock * 30) * 2 : 0, x = head.x + shake, y = head.y
    if (g.act?.client === k.id && g.act.play.on) return
    if (k.paid) bubble(x, y, PLACES[k.place].id, INK, '#ffffff', k.progress, '#d9ff6b', 19)
    else if (!r.stock) bubble(x, y, 'box', '#ffb347', INK, k.patience, mood(k.patience))
    else if (k.vip) bubble(x, y, 'star', '#ffd24a', INK, k.patience, mood(k.patience), 21, true)
    else bubble(x, y, PLACES[k.place].id, PAPER, INK, k.patience, mood(k.patience))
  }
  const queue = g.clients.filter(k => k.state === 'queue')
  for (const k of g.clients) {
    if (k.state === 'leave' || k.walking && k.state === 'queue') { if (k.state === 'leave' && k.mood === 'angry') { const p = scene.spot(k.x, 1.75, k.z); text('¡Puf!', p.x, p.y, 20, '#ff6b7a') } continue }
    const p = scene.spot(k.x, k.vip ? 2.1 : 1.85, k.z)
    if (k.state === 'queue') { if (k === queue[0]) bubble(p.x, p.y, 'key', g.desk > 0 ? INK : '#d9ff6b', g.desk > 0 ? '#fff' : INK, g.desk > 0 ? g.desk : k.patience, g.desk > 0 ? '#d9ff6b' : mood(k.patience)); else if (k.patience < 0.5) bubble(p.x, p.y, 'key', '#fff', INK, k.patience, mood(k.patience), 12); continue }
    if (k.state === 'go') { if (k.vip) bubble(p.x, p.y, 'star', '#ffd24a', INK, 1, '#ffd24a', 17, true); continue }
    // Somebody about to leave out of sight: a sign at the edge says where.
    const out = p.x < 26 || p.x > w - 26 || p.y < 130 || p.y > h - 40
    if (out && (k.vip || k.patience < 0.45)) draw(k, { x: Math.max(30, Math.min(w - 30, p.x)), y: Math.max(150, Math.min(h - 130, p.y)) }); else if (!out) draw(k, p)
  }
  g.rooms.forEach((r, i) => {
    if (!r.level) return
    if (isTired(g, i)) { const s = i === 1 ? { x: g.courier.x, z: g.courier.z } : { x: PLACES[i].side * (CREW[PLACES[i].id][0].x - CENTER), z: CREW[PLACES[i].id][0].z - PLACES[i].row * ROW }, p = scene.spot(s.x, 1.7, s.z); for (let k = 0; k < 3; k++) { const t = (clock * 0.6 + k / 3) % 1; c.globalAlpha = Math.sin(t * Math.PI); text('Z', p.x + 12 + t * 16, p.y - t * 26, 15 + t * 9, '#bfe3ff') } c.globalAlpha = 1 }
    if (i >= FIRST && r.cash >= cashRoom(g, i)) { const at = cashOf(i), p = scene.spot(at.x, 0.7, at.z); text('LLENO', p.x, p.y, 19 + Math.sin(clock * 7) * 1.5, '#ffd24a') }
  })
  // The crowd in front while the DROP lasts: heads and hands against the light, still when less motion is asked for.
  if (g.drop > 0) {
    const pulse = calm ? 0.5 : (1 - clock * 124 / 60 % 1) ** 2, tint = ['255,63,142', '79,208,255', '164,107,255', '255,184,63'][calm ? 0 : Math.floor(clock * 124 / 240) % 4], glow = c.createLinearGradient(0, h, 0, h - 170)
    c.save(); c.globalAlpha = Math.min(1, g.drop * 1.5); glow.addColorStop(0, `rgba(${tint},${0.75 + pulse * 0.2})`); glow.addColorStop(1, `rgba(${tint},0)`); c.fillStyle = glow; c.fillRect(0, h - 170, w, 170)
    for (const row of [1, 0]) {
      c.fillStyle = c.strokeStyle = row ? '#3a2350' : INK
      for (let i = 0; i * 46 <= w + 46; i++) {
        const x = i * 46 + Math.sin(i * 7.3 + row) * 7 - row * 23, beat = calm ? 0.4 : Math.abs(Math.sin(clock * Math.PI * 124 / 60 + (i % 3) * 0.4 + row)), y = h - 26 - row * 26 - Math.abs(Math.sin(i * 3.1 + row)) * 8 - beat * 12, r = 13
        c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.beginPath(); c.ellipse(x, y + 40, 24, 28, 0, 0, 7); c.fill()
        // Both hands up, one, or none.
        const up = (i * 5 + row) % 3; c.lineWidth = 9; for (const k of up === 0 ? [-1, 1] : up === 1 ? [1] : []) { c.beginPath(); c.moveTo(x + k * 17, y + 26); c.lineTo(x + k * 23, y + 2); c.lineTo(x + k * 18, y - 24 - beat * 6); c.stroke() }
      }
    }
    c.restore()
  }
  // Who is waiting with something to say.
  const e = g.event
  if (e && e.kind !== 'cola') {
    const tall = e.kind === 'vecino' || e.kind === 'baul' || e.kind === 'leon' || e.kind === 'alpi', p = scene.spot(e.x, tall ? 2.0 : e.kind === 'apagon' ? 1.2 : 1, e.z), x = Math.max(34, Math.min(w - 34, p.x)), y = Math.max(192, Math.min(h - 140, p.y)), left = e.kind === 'apagon' ? e.hold / 1.3 : e.kind === 'leon' && e.started ? (g.done.mine - e.n) / LEON.clients : e.kind === 'vecino' ? 1 - (g.night?.noise ?? 0) / 100 : e.left / 40
    bubble(x, y, e.kind === 'apagon' ? 'bolt' : e.kind, e.kind === 'leon' && e.started ? INK : '#d9ff6b', e.kind === 'leon' && e.started ? '#d9ff6b' : INK, left, e.left < 10 || (e.kind === 'vecino' && (g.night?.noise ?? 0) > 70) ? '#ff4a5e' : '#d9ff6b', 21, e.kind === 'apagon')
    if (e.kind === 'leon' && e.started) text(`${g.done.mine - e.n}/${LEON.clients} · ${Math.ceil(e.left)} s`, x, y - 38, 18, '#d9ff6b')
  }
  // Where to go next: an arrow that bounces on the spot.
  const goal = goalOf(g)?.at(g)
  if (goal && Math.hypot(goal.x - g.me.x, goal.z - g.me.z) > 0.7) { const p = scene.spot(goal.x, 0.35, goal.z), y = p.y - Math.abs(Math.sin(clock * 4)) * 16; c.beginPath(); c.moveTo(p.x, y); c.lineTo(p.x - 22, y - 24); c.lineTo(p.x - 9, y - 24); c.lineTo(p.x - 9, y - 48); c.lineTo(p.x + 9, y - 48); c.lineTo(p.x + 9, y - 24); c.lineTo(p.x + 22, y - 24); c.closePath(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#d9ff6b'; c.fill() }
  for (const n of notes) { const p = scene.spot(n.x, n.y, n.z), t = n.t; c.globalAlpha = t < 0.12 ? t / 0.12 : Math.min(1, (1 - t) * 3); text(n.text, p.x, p.y - t * 46, n.size * (t < 0.15 ? 0.7 + t * 2.6 : 1.05), n.color) }
  c.globalAlpha = 1
}
