/** What people need, drawn over the place: who is waiting, for what and how much patience is left. */
import { cashRoom, goalOf, isTired, type Client, type Local } from './engine.ts'
import { cashOf, CENTER, FIRST, PLACES, ROW } from './local.ts'
import { CREW } from './parts.ts'
import type { Scene } from './scene.ts'

const FONT = "'Edificio Anton', Impact, sans-serif", INK = '#161129'
const P = (d: string) => new Path2D(d)
/** Drawn on a 24×24 square. */
const ICONS: Record<string, Path2D> = {
  box: P('M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9M7.5 5.2l9 4.6v3'),
  key: P('M8 4a4.5 4.5 0 1 0 .01 0zM11.5 11.5 20 20M16.5 16.5l3-3M8 8.5v.01'),
  musica: P('M9 18V5l11-2v13M9 18a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0zM20 16a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0z'),
  moda: P('M8 3 3 6.5l2 4.5 2-1V21h10V10l2 1 2-4.5L16 3c-1 2.6-7 2.6-8 0z'),
  video: P('M3 7h12v10H3zM15 11l6-4v10l-6-4z'),
  primos: P('M5 20h14M7 16h10M8.5 12h7M10 8h4M12 3v2'),
  sello: P('M4 20c3-1 4-3 5-5l9-11 3 3-10 9c-2 1.5-4 2.5-7 4zM13 20h8'),
  azotea: P('M5 4h14l-7 8zM12 12v8M8 20h8'),
  star: P('M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9z'),
}
export type Note = { x: number; z: number; y: number; t: number; text: string; color: string; size: number }

export function drawBubbles(c: CanvasRenderingContext2D, w: number, h: number, g: Local, scene: Scene, notes: Note[], clock: number) {
  c.clearRect(0, 0, w, h); c.lineJoin = c.lineCap = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle'
  const icon = (name: string, x: number, y: number, size: number, color: string, fill = false) => { c.save(); c.translate(x - size / 2, y - size / 2); c.scale(size / 24, size / 24); c.strokeStyle = c.fillStyle = color; c.lineWidth = 2.4; if (fill) c.fill(ICONS[name]); c.stroke(ICONS[name]); c.restore() }
  const text = (t: string, x: number, y: number, size: number, color: string) => { c.font = `400 ${size}px ${FONT}`; c.lineWidth = size / 5; c.strokeStyle = INK; c.strokeText(t, x, y); c.fillStyle = color; c.fillText(t, x, y) }
  const bubble = (x: number, y: number, name: string, back: string, ink: string, ring: number, tone: string, r = 17, fill = false) => {
    c.fillStyle = INK; c.beginPath(); c.arc(x, y, r + 4.5, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 6, y + r); c.lineTo(x, y + r + 11); c.lineTo(x + 6, y + r); c.fill()
    c.fillStyle = back; c.beginPath(); c.arc(x, y, r - 1, 0, 7); c.fill(); c.strokeStyle = tone; c.lineWidth = 4.5; c.beginPath(); c.arc(x, y, r + 1.2, -Math.PI / 2, -Math.PI / 2 + Math.max(0.02, Math.min(1, ring)) * Math.PI * 2); c.stroke(); icon(name, x, y, r * 1.2, ink, fill)
  }
  const mood = (p: number) => p > 0.5 ? '#8ff0a0' : p > 0.25 ? '#ffd24a' : '#ff4a5e'
  const draw = (k: Client, head: { x: number; y: number }) => {
    const r = g.rooms[k.place], shake = k.patience < 0.25 && !k.paid ? Math.sin(clock * 30) * 2 : 0, x = head.x + shake, y = head.y
    if (k.paid) bubble(x, y, PLACES[k.place].id, INK, '#ffffff', k.progress, '#d9ff6b', 19)
    else if (!r.stock) bubble(x, y, 'box', '#ffb347', INK, k.patience, mood(k.patience))
    else if (k.vip) bubble(x, y, 'star', '#ffd24a', INK, k.patience, mood(k.patience), 21, true)
    else bubble(x, y, PLACES[k.place].id, PLACES[k.place].color, INK, k.patience, mood(k.patience))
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
  // Where to go next: an arrow that bounces on the spot.
  const goal = goalOf(g)?.at(g)
  if (goal && Math.hypot(goal.x - g.me.x, goal.z - g.me.z) > 0.7) { const p = scene.spot(goal.x, 0.35, goal.z), y = p.y - Math.abs(Math.sin(clock * 4)) * 16; c.beginPath(); c.moveTo(p.x, y); c.lineTo(p.x - 22, y - 24); c.lineTo(p.x - 9, y - 24); c.lineTo(p.x - 9, y - 48); c.lineTo(p.x + 9, y - 48); c.lineTo(p.x + 9, y - 24); c.lineTo(p.x + 22, y - 24); c.closePath(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#d9ff6b'; c.fill() }
  for (const n of notes) { const p = scene.spot(n.x, n.y, n.z), t = n.t; c.globalAlpha = t < 0.12 ? t / 0.12 : Math.min(1, (1 - t) * 3); text(n.text, p.x, p.y - t * 46, n.size * (t < 0.15 ? 0.7 + t * 2.6 : 1.05), n.color) }
  c.globalAlpha = 1
}
