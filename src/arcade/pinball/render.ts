import { flipperTip, type Flipper, type World } from './engine.ts'
import { current, MISSIONS, type PinballGame } from './rules.ts'
import { arcPoint, H, W, type AntroLayout } from './tables.ts'

/**
 * DANZ PINBALL · EL ANTRO artwork, painted with Canvas 2D. The playfield art is painted once into an
 * offscreen canvas at the device resolution; each frame only adds lamps, moving parts and balls.
 * Original artwork: a generic dive club (sticky floor, neon, bar, toilet queue, DJ booth, MONOLITO at the door).
 */
const INK = '#0b0910', LIME = '#d9ff6b', PINK = '#ff5fa2', CYAN = '#2fe6f0', AMBER = '#ffb347', CREAM = '#f3efe4', VIOLET = '#9b6bff'

type Spark = { x: number; y: number; vx: number; vy: number; life: number; color: string }

export function createRenderer(canvas: HTMLCanvasElement, layout: AntroLayout, reduced: boolean) {
  const ctx = canvas.getContext('2d', { alpha: false })!
  const art = document.createElement('canvas')
  let scale = 1, dpr = 1
  const sparks: Spark[] = []
  const flashes = new Map<string, number>()

  function resize(boxW: number, boxH: number) {
    const cssW = Math.max(120, Math.min(boxW, boxH * W / H)), cssH = cssW * H / W
    dpr = Math.min(2.5, window.devicePixelRatio || 1)
    canvas.style.width = `${cssW}px`; canvas.style.height = `${cssH}px`
    canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr)
    scale = canvas.width / W
    art.width = canvas.width; art.height = canvas.height
    paintArt(art.getContext('2d')!, scale)
  }

  function flash(id: string, now: number, x?: number, y?: number, color = CREAM) {
    flashes.set(id, now + 160)
    if (reduced || x === undefined || y === undefined || sparks.length > 60) return
    for (let i = 0; i < 6; i++) { const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 140; sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.35, color }) }
  }
  const lit = (id: string, now: number) => (flashes.get(id) ?? 0) > now

  function draw(world: World, game: PinballGame, now: number, dt: number) {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(art, 0, 0)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    const p = current(game), beat = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(now / 1000 * Math.PI * 2 * (124 / 60))
    const blink = reduced ? true : Math.floor(now / 260) % 2 === 0

    // Top lanes D-A-N-Z.
    layout.lanes.forEach((l, i) => lamp(ctx, l.x, 108, 7, p.lanes[i] ? LIME : '#2b3317', p.lanes[i], l.letter))
    // Orbit arrows: blink when a mission or the jackpot wants that shot.
    const wantLoop = Boolean(game.multiball) || !p.done.includes('bano'), wantRamp = Boolean(game.multiball) || !p.done.includes('cabina')
    arrow(ctx, 32, 352, game.multiball ? AMBER : CYAN, wantLoop && blink)
    arrow(ctx, 302, 384, game.multiball ? AMBER : LIME, wantRamp && blink)
    // Spotlight standups and their lamps.
    layout.standups.forEach((s, i) => {
      const on = p.focus[i]
      ctx.fillStyle = lit(s.id, now) ? CREAM : on ? AMBER : '#5a4120'
      roundRect(ctx, s.ax - 5, s.ay, 6, s.by - s.ay, 2); ctx.fill()
      lamp(ctx, s.ax - 16, (s.ay + s.by) / 2, 4, on ? AMBER : '#3a2a14', on)
    })
    // The bar: four glasses, standing or knocked down.
    layout.drops.forEach((d, i) => {
      const down = p.drops[i], mx = (d.ax + d.bx) / 2, my = (d.ay + d.by) / 2
      ctx.save(); ctx.translate(mx, my); ctx.rotate(Math.atan2(d.by - d.ay, d.bx - d.ax))
      if (down) { ctx.fillStyle = '#1d2a2e'; roundRect(ctx, -11, -2, 22, 4, 2); ctx.fill() }
      else {
        ctx.fillStyle = lit(d.id, now) ? CREAM : 'rgba(47,230,240,.85)'
        ctx.beginPath(); ctx.moveTo(-10, -3); ctx.lineTo(10, -3); ctx.lineTo(8, 4); ctx.lineTo(-8, 4); ctx.closePath(); ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-7, -2, 3, 5)
      }
      ctx.restore()
    })
    // Speaker pop bumpers, pulsing on the beat.
    layout.pops.forEach(b => {
      const hot = lit(b.id, now)
      ctx.fillStyle = '#111018'; circle(ctx, b.x, b.y, b.r + 3); ctx.fill()
      ctx.strokeStyle = hot ? CREAM : PINK; ctx.lineWidth = 3; circle(ctx, b.x, b.y, b.r); ctx.stroke()
      ctx.fillStyle = '#26202e'; circle(ctx, b.x, b.y, b.r - 4); ctx.fill()
      ctx.fillStyle = hot ? CREAM : `rgba(255,95,162,${0.35 + beat * 0.5})`; circle(ctx, b.x, b.y, 5 + beat * 2.5); ctx.fill()
    })
    // Slingshots.
    layout.slings.forEach(s => { ctx.strokeStyle = lit(s.id, now) ? LIME : CREAM; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(s.ax, s.ay); ctx.lineTo(s.bx, s.by); ctx.stroke() })
    // Cloakroom scoop, MONOLITO's kickback and the mission row.
    const sc = layout.scoop
    lamp(ctx, sc.x, sc.y + 20, 5, p.multiballLit ? AMBER : '#3d2c12', p.multiballLit && blink)
    lamp(ctx, 24, 462, 6, p.kickback ? PINK : '#3a1c2a', p.kickback)
    MISSIONS.forEach((m, i) => lamp(ctx, 127 + i * 20, 446, 6, p.done.includes(m.id) ? LIME : '#2b3317', p.done.includes(m.id), String(i + 1)))
    for (let i = 0; i < 5; i++) lamp(ctx, 135 + i * 16, 470, 4, i < p.bonusX ? VIOLET : '#2a1f40', i < p.bonusX)

    for (const f of world.flippers) drawFlipper(ctx, f, game.phase === 'tilt')
    // Balls (the one held in the scoop sinks a little).
    for (const b of world.balls) {
      ctx.fillStyle = 'rgba(0,0,0,.45)'; circle(ctx, b.x + 2.5, b.y + 3.5, b.r); ctx.fill()
      const g = ctx.createRadialGradient(b.x - b.r * 0.4, b.y - b.r * 0.45, b.r * 0.15, b.x, b.y, b.r)
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#d7d9e0'); g.addColorStop(0.8, '#7b7f8c'); g.addColorStop(1, '#3b3e48')
      ctx.fillStyle = g; circle(ctx, b.x, b.y, b.held ? b.r * 0.85 : b.r); ctx.fill()
      ctx.fillStyle = 'rgba(255,95,162,.35)'; ctx.fillRect(b.x - b.r * 0.5, b.y + b.r * 0.35, b.r, 1.5)
    }
    // Sparks.
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.life -= dt; if (s.life <= 0) { sparks.splice(i, 1); continue }
      s.x += s.vx * dt; s.y += s.vy * dt
      ctx.globalAlpha = Math.min(1, s.life * 3); ctx.fillStyle = s.color; ctx.fillRect(s.x - 1, s.y - 1, 2.5, 2.5)
    }
    ctx.globalAlpha = 1
    if (game.phase === 'tilt') { ctx.fillStyle = 'rgba(255,40,80,.18)'; ctx.fillRect(0, 0, W, H) }
  }

  return { resize, draw, flash }
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2) }
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r) }

function lamp(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, on: boolean, label?: string) {
  if (on) { ctx.fillStyle = color; ctx.globalAlpha = 0.28; circle(ctx, x, y, r * 2); ctx.fill(); ctx.globalAlpha = 1 }
  ctx.fillStyle = color; circle(ctx, x, y, r); ctx.fill()
  if (on) { ctx.fillStyle = 'rgba(255,255,255,.55)'; circle(ctx, x - r * 0.3, y - r * 0.35, r * 0.35); ctx.fill() }
  if (label) { ctx.fillStyle = on ? INK : 'rgba(243,239,228,.55)'; ctx.font = `900 ${Math.round(r * 1.25)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, x, y + 0.5) }
}

function arrow(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, on: boolean) {
  ctx.fillStyle = on ? color : 'rgba(255,255,255,.08)'
  ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x + 10, y + 4); ctx.lineTo(x + 4, y + 4); ctx.lineTo(x + 4, y + 14); ctx.lineTo(x - 4, y + 14); ctx.lineTo(x - 4, y + 4); ctx.lineTo(x - 10, y + 4); ctx.closePath(); ctx.fill()
  if (on) { ctx.globalAlpha = 0.25; ctx.fill(); ctx.globalAlpha = 1 }
}

function drawFlipper(ctx: CanvasRenderingContext2D, f: Flipper, dead: boolean) {
  const tip = flipperTip(f), a = f.angle
  ctx.save()
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.translate(2, 3); capsulePath(ctx, f.px, f.py, tip.x, tip.y, f.r0, f.r1, a); ctx.fill(); ctx.restore()
  const g = ctx.createLinearGradient(f.px, f.py - f.r0, f.px, f.py + f.r0)
  g.addColorStop(0, dead ? '#6a6670' : '#fffaf0'); g.addColorStop(1, dead ? '#3d3a42' : '#cfc8b6')
  ctx.fillStyle = g; capsulePath(ctx, f.px, f.py, tip.x, tip.y, f.r0, f.r1, a); ctx.fill()
  ctx.strokeStyle = dead ? '#55505c' : PINK; ctx.lineWidth = 2; ctx.stroke()
  ctx.fillStyle = dead ? '#3d3a42' : LIME; circle(ctx, f.px, f.py, 3.5); ctx.fill()
}
function capsulePath(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, r0: number, r1: number, a: number) {
  ctx.beginPath(); ctx.arc(ax, ay, r0, a + Math.PI / 2, a - Math.PI / 2); ctx.arc(bx, by, r1, a - Math.PI / 2, a + Math.PI / 2); ctx.closePath()
}

function neon(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, rotate = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rotate)
  ctx.font = `900 ${size}px "Arial Black", Impact, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.shadowColor = color; ctx.shadowBlur = size * 0.9; ctx.fillStyle = color; ctx.fillText(text, 0, 0)
  ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillText(text, 0, 0)
  ctx.restore()
}

/** The static playfield: painted once per resize. */
function paintArt(ctx: CanvasRenderingContext2D, s: number) {
  ctx.setTransform(s, 0, 0, s, 0, 0)
  // Cabinet wood around the playfield and the playfield floor.
  ctx.fillStyle = '#07060a'; ctx.fillRect(0, 0, W, H)
  ctx.save(); ctx.beginPath(); ctx.moveTo(12, H); ctx.lineTo(12, 150)
  for (let i = 0; i <= 40; i++) { const [x, y] = arcPoint(i / 40); ctx.lineTo(x, y) }
  ctx.lineTo(348, H); ctx.closePath(); ctx.clip()
  const floor = ctx.createLinearGradient(0, 0, 0, H)
  floor.addColorStop(0, '#1b1026'); floor.addColorStop(0.45, '#140d1c'); floor.addColorStop(1, '#0c0911')
  ctx.fillStyle = floor; ctx.fillRect(0, 0, W, H)
  // Brick wall behind the DJ booth.
  ctx.strokeStyle = 'rgba(255,255,255,.045)'; ctx.lineWidth = 1
  for (let y = 22; y < 120; y += 10) for (let x = (y / 10) % 2 ? 0 : 12; x < W; x += 24) ctx.strokeRect(x, y, 24, 10)
  // Dance floor tiles under the speakers.
  for (let y = 120; y < 236; y += 18) for (let x = 104; x < 248; x += 18) {
    const k = ((x - 104) / 18 + (y - 120) / 18) % 2
    ctx.fillStyle = k ? 'rgba(155,107,255,.10)' : 'rgba(47,230,240,.06)'; ctx.fillRect(x, y, 18, 18)
  }
  // Light beams from the booth.
  ctx.globalCompositeOperation = 'lighter'
  for (const [x, c] of [[120, 'rgba(255,95,162,.07)'], [180, 'rgba(47,230,240,.06)'], [240, 'rgba(217,255,107,.05)']] as [number, string][]) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(180, 40); ctx.lineTo(x - 40, 420); ctx.lineTo(x + 40, 420); ctx.closePath(); ctx.fill()
  }
  ctx.globalCompositeOperation = 'source-over'
  // Sticky floor: faint stains and specks.
  ctx.fillStyle = 'rgba(255,179,71,.035)'
  for (const [x, y, r] of [[90, 520, 28], [250, 470, 22], [160, 610, 30], [70, 300, 18], [230, 340, 20]]) { circle(ctx, x, y, r); ctx.fill() }
  ctx.fillStyle = 'rgba(255,255,255,.05)'
  for (let i = 0; i < 260; i++) { const x = (i * 97) % 336 + 12, y = (i * 211) % 600 + 30; ctx.fillRect(x, y, 1, 1) }
  // DJ booth at the top.
  ctx.fillStyle = '#0d0b12'; ctx.strokeStyle = 'rgba(217,255,107,.6)'; ctx.lineWidth = 1.5
  ctx.beginPath(); ctx.roundRect(128, 32, 104, 26, 5); ctx.fill(); ctx.stroke()
  for (const x of [150, 210]) { ctx.fillStyle = '#1e1b26'; circle(ctx, x, 45, 9); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.stroke(); ctx.fillStyle = PINK; circle(ctx, x, 45, 2); ctx.fill() }
  ctx.fillStyle = 'rgba(217,255,107,.8)'; for (let i = 0; i < 6; i++) ctx.fillRect(170 + i * 4, 40 + (i % 3) * 3, 2, 8 - (i % 3) * 3)
  // Orbit lanes: the toilet queue on the left, the booth ramp on the right (translucent ramp plastic).
  ctx.fillStyle = 'rgba(47,230,240,.07)'; ctx.fillRect(14, 160, 37, 190)
  ctx.fillStyle = 'rgba(217,255,107,.06)'; ctx.fillRect(284, 200, 37, 170)
  ctx.strokeStyle = 'rgba(217,255,107,.18)'; ctx.lineWidth = 1
  for (let y = 210; y < 370; y += 12) { ctx.beginPath(); ctx.moveTo(286, y); ctx.lineTo(320, y - 6); ctx.stroke() }
  neon(ctx, 'WC', 32, 205, 12, CYAN, -Math.PI / 2)
  neon(ctx, 'BAÑO', 32, 300, 7, CYAN, -Math.PI / 2)
  neon(ctx, 'CABINA', 302, 300, 7, LIME, -Math.PI / 2)
  // Bar counter behind the glasses.
  ctx.fillStyle = '#2a1a12'; ctx.save(); ctx.translate(166, 300); ctx.rotate(Math.atan(0.25)); ctx.fillRect(-56, 6, 112, 9); ctx.fillStyle = 'rgba(255,179,71,.35)'; ctx.fillRect(-56, 6, 112, 2); ctx.restore()
  neon(ctx, 'BAR', 212, 270, 10, AMBER)
  // Cloakroom.
  ctx.fillStyle = '#100c15'; ctx.strokeStyle = 'rgba(255,179,71,.55)'; ctx.lineWidth = 1.5
  circle(ctx, 88, 232, 13); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#000'; circle(ctx, 88, 232, 8); ctx.fill()
  neon(ctx, 'GUARDARROPA', 88, 212, 5.5, AMBER)
  // Centre: the club name in neon and the mission ladder.
  neon(ctx, 'DANZ', 167, 395, 30, PINK)
  ctx.fillStyle = 'rgba(243,239,228,.55)'; ctx.font = '800 6px system-ui, sans-serif'; ctx.textAlign = 'center'
  ctx.fillText('MISIONES · DE PÚBLICO A HEADLINER', 167, 432)
  ctx.fillText('BONUS ×', 167, 484)
  // MONOLITO at the door (left outlane): a silhouette in shades.
  ctx.fillStyle = '#05040a'; ctx.beginPath(); ctx.roundRect(14, 478, 20, 30, 4); ctx.fill()
  circle(ctx, 24, 474, 6); ctx.fill()
  ctx.fillStyle = PINK; ctx.fillRect(19, 472, 10, 2)
  ctx.save(); ctx.translate(24, 548); ctx.rotate(-Math.PI / 2); ctx.fillStyle = 'rgba(243,239,228,.6)'; ctx.font = '800 6px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('MONOLITO', 0, 0); ctx.restore()
  // Inlane / outlane lane guides painted lines and the apron.
  ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1
  for (const [x1, y1, x2, y2] of [[24, 420, 24, 500], [310, 420, 310, 500], [49, 420, 49, 480], [285, 420, 285, 480]]) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke() }
  const apron = ctx.createLinearGradient(0, 590, 0, H)
  apron.addColorStop(0, 'rgba(0,0,0,0)'); apron.addColorStop(1, 'rgba(0,0,0,.65)')
  ctx.fillStyle = apron; ctx.fillRect(0, 590, W, 50)
  ctx.restore()
  // Walls: metal rails with a neon edge.
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  const rail = (pts: [number, number][], color = '#4a4458', width = 6) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke() }
  const arc: [number, number][] = []; for (let i = 0; i <= 40; i++) arc.push(arcPoint(i / 40))
  rail([[12, H], [12, 150], ...arc, [348, 150], [348, H]], '#2c2836', 8)
  rail([[12, H], [12, 150], ...arc, [348, 150], [348, H]], 'rgba(155,107,255,.55)', 1.5)
  rail([[322, H], [322, 214]]); rail([[52, 170], [52, 330]]); rail([[282, 204], [282, 360]])
  rail([[12, 368], [46, 404]]); rail([[322, 368], [288, 404]])
  rail([[36, 430], [36, 500], [96, 556]]); rail([[298, 430], [298, 500], [238, 556]])
  rail([[322, 626], [348, 626]])
  for (const x of [110, 145, 180, 215, 250]) rail([[x, 64], [x, 96]], '#6b6478', 6)
  ctx.strokeStyle = 'rgba(217,255,107,.7)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(348, 186); ctx.lineTo(322, 208); ctx.stroke()
  // Sling plastics.
  for (const m of [1, -1]) {
    const x = (v: number) => m === 1 ? v : 334 - v
    ctx.fillStyle = 'rgba(255,95,162,.85)'; ctx.beginPath(); ctx.moveTo(x(62), 425); ctx.lineTo(x(62), 485); ctx.lineTo(x(94), 507); ctx.closePath(); ctx.fill()
    ctx.strokeStyle = '#2c2836'; ctx.lineWidth = 6; ctx.stroke()
  }
  // Plunger lane: spring and label.
  ctx.fillStyle = '#16131c'; ctx.fillRect(325, 214, 20, 412)
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; for (let y = 628; y < 640; y += 3) { ctx.beginPath(); ctx.moveTo(327, y); ctx.lineTo(343, y); ctx.stroke() }
  neon(ctx, 'LANZA', 335, 560, 6, LIME, -Math.PI / 2)
}
