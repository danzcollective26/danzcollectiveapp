import { MAP, type Obstacle } from './cities.ts'
import { orbiters, seeded, type Enemy, type Game, type GameEvent, type Shot } from './engine.ts'
import { billSprite, coinSprite, groundTile, guardSprite, mikeSprite, printerSprite, waterSprite, withScale, zombiSprite, type Sprite } from './sprites.ts'

/**
 * MIKE&MONEY · Canvas 2D renderer, cartoon by night.
 * Characters are baked sprites (see sprites.ts); the city is lit by a half-resolution light map:
 * a night layer with holes cut out by street lights, Mike's glow and the money, plus additive glows.
 * Only what the camera sees is drawn and every effect list is capped, so it holds 60 fps on a mid phone.
 */
type Fx = { kind: 'text' | 'ring' | 'flash'; x: number; y: number; t: number; life: number; text?: string; color: string; r: number; big?: boolean }
type Particle = { kind: 'smoke' | 'spark' | 'coin' | 'confetti'; x: number; y: number; vx: number; vy: number; t: number; life: number; size: number; color: string; rot: number; spin: number }
type Light = { x: number; y: number; r: number; color: string; glow: number }
type Decal = { x: number; y: number; kind: string; rot: number; s: number }

const NIGHT = 'rgba(14,10,38,0.5)'
const MAX_PARTICLES = 240, MAX_LIGHTS = 40
const CONFETTI = ['#ffd23f', '#ff5fa2', '#6bd5ff', '#9be564', '#ffffff']

export function createRenderer(canvas: HTMLCanvasElement, reduced: boolean) {
  // Four stacked canvases so the browser compositor, not the main thread, blends the big full-screen layers:
  // floor (baked, moved with a CSS transform) · characters · night light map (half resolution) · speech and HUD effects.
  const layer = (z: number) => { const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); c.style.cssText = `position:absolute;left:0;top:0;pointer-events:none;z-index:${z}`; return c }
  const groundCanvas = document.createElement('canvas'), lightCanvas = layer(2), uiCanvas = layer(3)
  lightCanvas.style.width = '100%'; lightCanvas.style.height = '100%'
  canvas.style.zIndex = '1'
  canvas.after(lightCanvas, uiCanvas)
  const main = canvas.getContext('2d')!, ui = uiCanvas.getContext('2d')!
  let ctx = main
  const lx = lightCanvas.getContext('2d')!, gx = groundCanvas.getContext('2d')!
  // The floor is only redrawn when the camera nears the edge of what is baked.
  let gx0 = 0, gy0 = 0, gw = 0, gh = 0, groundDirty = true
  const GROUND_PAD = 220
  let cssW = 1, cssH = 1, dpr = 1, zoom = 1, shake = 0
  let vignette: CanvasGradient | null = null, hurtGlow: CanvasGradient | null = null
  const fx: Fx[] = [], parts: Particle[] = [], lights: Light[] = []
  let banner: { text: string; t: number } | null = null, uiUsed = true
  // Adaptive quality: if a phone cannot keep up, drop to 1× pixels and fewer effects, once.
  let lowQuality = false, frameEma = 1 / 60, lastNow = 0, sampled = 0

  // Sprite caches.
  const face = new Image(); face.decoding = 'async'; face.src = '/arcade/tekno-ko/mesm-cara.webp'
  face.onload = () => { blits.clear() }
  const zombis = new Map<string, Sprite>()
  const zombi = (kind: Enemy['kind'], variant: number, frame: number) => {
    const k = kind === 'boss' ? 'pesado' : kind, key = `${k}|${variant % 3}|${frame}`
    let s = zombis.get(key); if (!s) { s = zombiSprite(k, variant % 3, frame); zombis.set(key, s) }
    return s
  }
  // Characters are baked at the exact screen density with their shadow, then copied 1:1: the cheapest draw there is.
  type Blit = { canvas: HTMLCanvasElement; ax: number; ay: number }
  const blits = new Map<string, Blit>()
  let camX = 0, camY = 0, shX = 0, shY = 0
  function blitFor(key: string, k: number, flip: boolean, shadowR: number, build: () => Sprite): Blit {
    const full = `${key}|${flip ? 1 : 0}`
    let b = blits.get(full)
    if (b) return b
    const dz = dpr * zoom, px = dz * k, s = withScale(px, build)
    const rx = shadowR * dz * 1.15, ry = shadowR * dz * 0.5, pad = Math.ceil(Math.max(0, rx - s.canvas.width / 2) + 2)
    const canvas = document.createElement('canvas'); canvas.width = s.canvas.width + pad * 2; canvas.height = Math.ceil(Math.max(s.canvas.height, s.ay * px + ry) + 2)
    const c = canvas.getContext('2d')!, ax = pad + s.ax * px, ay = s.ay * px
    if (shadowR > 0) { c.globalAlpha = 0.5; c.drawImage(soft('#000000', 0.7), ax - rx, ay - ry, rx * 2, ry * 2); c.globalAlpha = 1 }
    c.save(); c.translate(ax, 0); if (flip) c.scale(-1, 1); c.drawImage(s.canvas, -s.ax * px, 0); c.restore()
    b = { canvas, ax, ay }; blits.set(full, b)
    return b
  }
  function worldTransform() { const k = dpr * zoom; ctx.setTransform(k, 0, 0, k, dpr * (-camX * zoom + shX), dpr * (-camY * zoom + shY)) }
  function blit(b: Blit, x: number, y: number) {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(b.canvas, Math.round(((x - camX) * zoom + shX) * dpr - b.ax), Math.round(((y - camY) * zoom + shY) * dpr - b.ay))
    worldTransform()
  }
  const bill = billSprite(), goldBill = billSprite(true), coin = coinSprite(), water = waterSprite(), printer = printerSprite()

  // Per-city ground pattern and decals, made once when the city changes.
  let cityKey = '', groundPattern: CanvasPattern | null = null, decals: Decal[] = []
  function setupCity(g: Game) {
    cityKey = g.city.id; groundDirty = true; obstacleCache.clear()
    const rnd = seeded(g.city.id === 'madrid' ? 1983 : 2008)
    groundPattern = ctx.createPattern(groundTile(g.city.id, rnd), 'repeat')
    const kinds = g.city.id === 'madrid' ? ['alcantarilla', 'charco', 'hojas', 'hojas', 'charco', 'paso'] : ['charco', 'loto', 'hojas', 'hojas', 'charco']
    decals = []
    for (let i = 0; i < 150; i++) {
      const x = 60 + rnd() * (MAP - 120), y = 60 + rnd() * (MAP - 120)
      if (Math.hypot(x - MAP / 2, y - MAP / 2) < 250) continue
      const kind = kinds[Math.floor(rnd() * kinds.length)]; decals.push({ x, y, kind, rot: kind === 'paso' ? (rnd() < 0.5 ? 0 : Math.PI / 2) : rnd() * Math.PI, s: kind === 'paso' ? 1 : 0.7 + rnd() * 0.6 })
    }
  }

  function resize(w: number, h: number) {
    cssW = Math.max(1, w); cssH = Math.max(1, h); dpr = lowQuality ? 1 : Math.min(1.5, window.devicePixelRatio || 1)
    canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr)
    canvas.style.width = `${cssW}px`; canvas.style.height = `${cssH}px`
    uiCanvas.width = canvas.width; uiCanvas.height = canvas.height; uiCanvas.style.width = `${cssW}px`; uiCanvas.style.height = `${cssH}px`
    lightCanvas.width = Math.max(1, Math.round(cssW / 3)); lightCanvas.height = Math.max(1, Math.round(cssH / 3))
    zoom = Math.sqrt((cssW * cssH) / 400000); groundDirty = true; blits.clear()
    const r = Math.hypot(cssW, cssH) / 2
    vignette = lx.createRadialGradient(cssW / 6, cssH / 6, r * 0.15, cssW / 6, cssH / 6, r / 3)
    vignette.addColorStop(0, 'rgba(5,3,12,0)'); vignette.addColorStop(1, 'rgba(5,3,12,0.55)')
    hurtGlow = ctx.createRadialGradient(cssW / 2, cssH / 2, r * 0.5, cssW / 2, cssH / 2, r)
    hurtGlow.addColorStop(0, 'rgba(255,40,60,0)'); hurtGlow.addColorStop(1, 'rgba(255,40,60,0.55)')
    return { w: cssW / zoom, h: cssH / zoom }
  }

  /* ───── effects ───── */
  function particle(kind: Particle['kind'], x: number, y: number, speed: number, life: number, size: number, color: string, angle = Math.random() * Math.PI * 2) {
    if (parts.length >= (lowQuality ? MAX_PARTICLES / 2 : MAX_PARTICLES)) return
    const v = speed * (0.5 + Math.random() * 0.7)
    parts.push({ kind, x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, t: 0, life: life * (0.7 + Math.random() * 0.6), size, color, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 12 })
  }

  function consume(events: GameEvent[]) {
    for (const e of events) {
      if (e.type === 'quip' || e.type === 'level' || e.type === 'win' || e.type === 'lose' || e.type === 'drop') {
        if (e.type === 'quip' && fx.filter(f => f.kind === 'text' && !f.big).length > 4) continue
        fx.push({ kind: 'text', x: e.x, y: e.y, t: 0, life: e.type === 'quip' ? 1.8 : 2.2, text: e.text, color: e.color ?? '#ffd23f', r: 0, big: e.type !== 'quip' })
      }
      if (e.type === 'kill') {
        const big = (e.r ?? 12) > 30
        for (let i = 0; i < (big ? 14 : 4); i++) particle('smoke', e.x, e.y, 40, 0.6, (e.r ?? 12) * 0.5, 'rgba(190,220,170,0.7)')
        if (!reduced) for (let i = 0; i < (big ? 30 : 3); i++) particle('confetti', e.x, e.y, big ? 260 : 120, 0.9, 3, CONFETTI[i % CONFETTI.length])
      }
      if (e.type === 'hit' && !reduced) for (let i = 0; i < 2; i++) particle('spark', e.x, e.y, 220, 0.22, 2, '#fff3b0')
      if (e.type === 'pickup') particle('coin', e.x, e.y - 6, 30, 0.45, 5, '#ffd23f', -Math.PI / 2)
      if (e.type === 'boom') {
        fx.push({ kind: 'ring', x: e.x, y: e.y, t: 0, life: 0.4, color: e.color ?? '#ffd23f', r: e.r ?? 60 })
        if (!reduced) for (let i = 0; i < 10; i++) particle('spark', e.x, e.y, 320, 0.3, 2.5, e.color ?? '#ffd23f')
      }
      if (e.type === 'hurt' && !reduced) shake = 0.18
      if (e.type === 'drop') {
        fx.push({ kind: 'flash', x: 0, y: 0, t: 0, life: reduced ? 0.25 : 0.6, color: '#ffd23f', r: 0 })
        if (!reduced) for (let i = 0; i < 60; i++) particle('confetti', e.x, e.y, 420, 1.2, 3.5, CONFETTI[i % CONFETTI.length])
      }
      if (e.type === 'boss') { banner = { text: e.text ?? 'JEFE', t: 0 }; if (!reduced) shake = 0.35 }
    }
  }

  /* ───── frame ───── */
  function draw(g: Game, dt: number, now: number) {
    if (cityKey !== g.city.id) setupCity(g)
    if (lastNow && dt > 0) {
      frameEma = frameEma * 0.95 + Math.min(0.1, (now - lastNow) / 1000) * 0.05
      if (++sampled > 180 && !lowQuality && frameEma > 1 / 48) { lowQuality = true; canvas.dataset.quality = 'low'; resize(cssW, cssH) }
    }
    lastNow = now
    const m = g.mike, anim = reduced ? 0 : now
    ctx = main
    shake = Math.max(0, shake - dt)
    const sx = shake ? (Math.random() - 0.5) * 9 : 0, sy = shake ? (Math.random() - 0.5) * 9 : 0
    const vw = cssW / zoom, vh = cssH / zoom, cx = m.x - vw / 2, cy = m.y - vh / 2
    camX = cx; camY = cy; shX = sx; shY = sy
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * (-cx * zoom + sx), dpr * (-cy * zoom + sy))
    const inView = (x: number, y: number, r: number) => x + r > cx && x - r < cx + vw && y + r > cy && y - r < cy + vh
    lights.length = 0
    const light = (x: number, y: number, r: number, color: string, glow = 0.35) => { if (lights.length < MAX_LIGHTS && inView(x, y, r)) lights.push({ x, y, r, color, glow }) }

    if (groundDirty || cx < gx0 || cy < gy0 || cx + vw > gx0 + gw || cy + vh > gy0 + gh) bakeGround(g, cx, cy, vw, vh)
    {
      // Copy the visible part of the baked floor pixel for pixel.
      const ox = Math.round(((cx - gx0) * zoom - sx) * dpr), oy = Math.round(((cy - gy0) * zoom - sy) * dpr)
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(groundCanvas, ox, oy, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height); ctx.restore()
    }

    // Danger zones on the floor.
    for (const w of g.warnings) if (inView(w.x, w.y, w.r)) {
      const k = w.t / w.total
      ctx.fillStyle = `rgba(255,74,61,${0.14 + k * 0.26})`; circle(w.x, w.y, w.r); ctx.fill()
      ctx.setLineDash([10, 8]); ctx.strokeStyle = '#ff4a3d'; ctx.lineWidth = 3; circle(w.x, w.y, w.r); ctx.stroke(); ctx.setLineDash([])
      ctx.lineWidth = 2; circle(w.x, w.y, w.r * k); ctx.stroke()
      light(w.x, w.y, w.r * 1.3, '#ff4a3d', 0.25)
    }

    // Pickups bob and shine.
    for (const p of g.pickups) if (inView(p.x, p.y, 14)) {
      const bob = Math.sin(anim / 220 + p.id) * 2.5
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 6, 8, 3, 0, 0, Math.PI * 2); ctx.fill()
      if (p.kind === 'agua') { sprite(water, p.x, p.y + 4 + bob, 1); light(p.x, p.y, 40, '#6bd5ff', 0.3) }
      else { sprite(p.value > 3 ? goldBill : bill, p.x, p.y - 2 + bob, 1, false, Math.sin(anim / 400 + p.id) * 0.25); if (p.value > 3 || p.id % 3 === 0) light(p.x, p.y, 34, p.value > 3 ? '#ffd23f' : '#7ee08f', 0.22) }
    }

    // Everything that stands up is drawn back to front.
    type D = { y: number; draw: () => void }
    const ds: D[] = []
    for (const o of g.obstacles) {
      const ox = o.kind === 'circle' ? o.x : o.x + o.w / 2, oy = o.kind === 'circle' ? o.y : o.y + o.h / 2, r = o.kind === 'circle' ? o.r + 90 : Math.max(o.w, o.h) + 60
      if (inView(ox, oy, r)) { obstacleLight(o, light); ds.push({ y: o.kind === 'circle' ? o.y : o.y + o.h, draw: () => bakedObstacle(o, g, anim) }) }
    }
    for (const t of g.turrets) if (inView(t.x, t.y, 30)) ds.push({ y: t.y, draw: () => { shadow(t.x, t.y + 4, 18); sprite(printer, t.x, t.y + 8, 1.1); light(t.x, t.y, 60, '#7ee08f', 0.25) } })
    for (const e of g.enemies) {
      if (!inView(e.x, e.y, e.r + 60)) continue
      ds.push({ y: e.state === 'segment' ? -1e9 + e.y : e.y, draw: () => enemy(e, g, anim, light) })
    }
    for (const o of orbiters(g)) {
      if (o.kind === 'guarda') ds.push({ y: o.y, draw: () => { const f = reduced ? 0 : Math.floor(now / 130) % 4; blit(blitFor(`g|${f}`, 0.62, o.x < m.x, 14, () => guardSprite(f)), o.x, o.y + 14) } })
    }
    ds.push({ y: m.y, draw: () => mike(g, anim, now, light) })
    ds.sort((a, b) => a.y - b.y)
    for (const d of ds) d.draw()

    // The gold chain orbits over everything.
    for (const o of orbiters(g)) if (o.kind === 'cadena') {
      ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(anim / 120)
      ctx.strokeStyle = '#7a5a10'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2); ctx.stroke()
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3.5; ctx.stroke()
      ctx.strokeStyle = '#7a5a10'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(9, 0, 6, 9, 0, 0, Math.PI * 2); ctx.stroke()
      ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3; ctx.stroke()
      ctx.restore(); light(o.x, o.y, 46, '#ffd23f', 0.35)
    }

    for (const s of g.shots) if (inView(s.x, s.y, 30)) shot(s, anim, light)

    // Particles.
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt
      if (p.t >= p.life) { parts.splice(i, 1); continue }
      const drag = p.kind === 'smoke' ? 0.9 : 0.94
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= drag; p.vy *= drag; p.rot += p.spin * dt
      if (p.kind === 'coin') p.vy -= 60 * dt
      if (!inView(p.x, p.y, 20)) continue
      const k = p.t / p.life
      if (p.kind === 'smoke') { ctx.globalAlpha = 0.7 * (1 - k); ctx.fillStyle = p.color; circle(p.x, p.y - k * 14, p.size * (0.6 + k)); ctx.fill() }
      else if (p.kind === 'spark') { ctx.globalAlpha = 1 - k; ctx.strokeStyle = p.color; ctx.lineWidth = p.size; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); ctx.stroke() }
      else if (p.kind === 'coin') { ctx.globalAlpha = 1 - k; sprite(coin, p.x, p.y, 0.8 + k * 0.4) }
      else { ctx.globalAlpha = Math.min(1, (1 - k) * 2); ctx.fillStyle = p.color; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size); ctx.restore() }
    }
    ctx.globalAlpha = 1

    for (const f of fx) if (f.kind === 'ring') {
      const k = f.t / f.life
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = f.color; ctx.lineWidth = 6 * (1 - k) + 1; circle(f.x, f.y, f.r * (0.4 + k * 0.7)); ctx.stroke(); ctx.globalAlpha = 1
      light(f.x, f.y, f.r * 1.4, f.color, 0.4 * (1 - k))
    }

    lightMap(cx, cy)

    // Speech bubbles and big text sit above the night so they always read.
    // The top layer is only touched when something is on it.
    const bossOff = g.enemies.some(b => b.kind === 'boss' && b.state !== 'segment' && !inView(b.x, b.y, 0))
    const needUi = fx.length > 0 || !!banner || bossOff || (m.hp / m.maxHp < 0.3 && g.phase === 'playing')
    ctx = ui
    if (uiUsed || needUi) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, uiCanvas.width, uiCanvas.height) }
    uiUsed = needUi
    if (!needUi) { ctx = main; return }
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * (-cx * zoom + sx), dpr * (-cy * zoom + sy))
    for (const f of fx) { f.t += dt; if (f.kind === 'text') bubble(f, f.t / f.life) }

    // Screen space.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (hurtGlow && m.hp / m.maxHp < 0.3 && g.phase === 'playing') { ctx.globalAlpha = reduced ? 0.6 : 0.45 + Math.sin(now / 180) * 0.35; ctx.fillStyle = hurtGlow; ctx.fillRect(0, 0, cssW, cssH); ctx.globalAlpha = 1 }
    for (const b of g.enemies) {
      if (b.kind !== 'boss' || b.state === 'segment' || inView(b.x, b.y, 0)) continue
      const a = Math.atan2(b.y - m.y, b.x - m.x), ex = clamp(cssW / 2 + Math.cos(a) * cssW, 28, cssW - 28), ey = clamp(cssH / 2 + Math.sin(a) * cssH, 90, cssH - 120)
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.scale(1 + Math.sin(anim / 140) * 0.12, 1 + Math.sin(anim / 140) * 0.12)
      ctx.fillStyle = '#ff4a3d'; ctx.strokeStyle = '#0b0910'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -13); ctx.lineTo(-4, 0); ctx.lineTo(-10, 13); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore()
    }
    if (banner) bossBanner(dt)
    for (const f of fx) if (f.kind === 'flash') { ctx.globalAlpha = Math.max(0, 0.6 * (1 - f.t / f.life)); ctx.fillStyle = f.color; ctx.fillRect(0, 0, cssW, cssH); ctx.globalAlpha = 1 }
    for (let i = fx.length - 1; i >= 0; i--) if (fx[i].t >= fx[i].life) fx.splice(i, 1)
    ctx = main
  }

  function destroy() { lightCanvas.remove(); uiCanvas.remove() }

  /* ───── helpers ───── */
  function circle(x: number, y: number, r: number) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2) }
  function shadow(x: number, y: number, r: number) { ctx.globalAlpha = 0.5; ctx.drawImage(soft('#000000', 0.7), x - r * 1.15, y - r * 0.5, r * 2.3, r); ctx.globalAlpha = 1 }
  function clamp(v: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, v)) }
  function sprite(s: Sprite, x: number, y: number, scale: number, flip = false, rot = 0) {
    if (!flip && !rot) { ctx.drawImage(s.canvas, x - s.ax * scale, y - s.ay * scale, s.w * scale, s.h * scale); return }
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1)
    ctx.drawImage(s.canvas, -s.ax * scale, -s.ay * scale, s.w * scale, s.h * scale); ctx.restore()
  }
  function rect(x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient, line = 2) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); if (line) { ctx.strokeStyle = '#1a1220'; ctx.lineWidth = line; ctx.stroke() }
  }
  function vgrad(y0: number, y1: number, a: string, b: string) { const gr = ctx.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr }

  /* ───── the city ───── */
  function bakeGround(g: Game, cx: number, cy: number, vw: number, vh: number) {
    groundDirty = false
    gx0 = cx - GROUND_PAD; gy0 = cy - GROUND_PAD; gw = vw + GROUND_PAD * 2; gh = vh + GROUND_PAD * 2
    const px = dpr * zoom
    groundCanvas.width = Math.ceil(gw * px); groundCanvas.height = Math.ceil(gh * px)
    gx.setTransform(1, 0, 0, 1, 0, 0); gx.fillStyle = '#07050c'; gx.fillRect(0, 0, groundCanvas.width, groundCanvas.height)
    gx.setTransform(px, 0, 0, px, -gx0 * px, -gy0 * px)
    const prev = ctx; ctx = gx
    const inside = (x: number, y: number, r: number) => x + r > gx0 && x - r < gx0 + gw && y + r > gy0 && y - r < gy0 + gh
    try { ground(g, gx0, gy0, gw, gh, 0, inside) } finally { ctx = prev }
  }

  function ground(g: Game, cx: number, cy: number, vw: number, vh: number, anim: number, inView: (x: number, y: number, r: number) => boolean) {
    const x0 = Math.max(0, cx), y0 = Math.max(0, cy), x1 = Math.min(MAP, cx + vw), y1 = Math.min(MAP, cy + vh)
    if (groundPattern && x1 > x0 && y1 > y0) { ctx.fillStyle = groundPattern; ctx.fillRect(x0, y0, x1 - x0, y1 - y0) }
    // Kerb around the map.
    ctx.strokeStyle = '#4b4052'; ctx.lineWidth = 14; ctx.strokeRect(-7, -7, MAP + 14, MAP + 14)
    const c = MAP / 2, madrid = g.city.id === 'madrid'
    // Central plaza.
    if (inView(c, c, 260)) {
      const pg = ctx.createRadialGradient(c, c, 40, c, c, 240)
      pg.addColorStop(0, madrid ? '#7a6656' : '#5e4e5a'); pg.addColorStop(1, madrid ? '#54443a' : '#3e3442')
      ctx.fillStyle = pg; circle(c, c, 236); ctx.fill()
      ctx.strokeStyle = madrid ? '#7a6656' : '#8a3a30'; ctx.lineWidth = 8; circle(c, c, 236); ctx.stroke()
      ctx.lineWidth = 2; circle(c, c, 200); ctx.stroke()
      if (madrid) {
        rect(c - 46, c - 30, 92, 60, 8, '#c8b8a0', 3)
        ctx.fillStyle = '#5a4a3e'; ctx.font = '900 26px Impact, "Arial Black", Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('KM 0', c, c + 1)
        for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; ctx.fillStyle = '#6e5c4e'; circle(c + Math.cos(a) * 218, c + Math.sin(a) * 218, 5); ctx.fill() }
      } else {
        for (let r = 60; r < 200; r += 46) { ctx.strokeStyle = 'rgba(255,210,63,.25)'; ctx.lineWidth = 3; circle(c, c, r); ctx.stroke() }
        ctx.fillStyle = '#c8352b'; circle(c, c, 26); ctx.fill(); ctx.fillStyle = '#ffd23f'; ctx.font = '900 26px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('福', c, c + 1)
      }
    }
    for (const d of decals) if (inView(d.x, d.y, 60)) decal(d, anim)
  }

  function decal(d: Decal, anim: number) {
    ctx.save(); ctx.translate(d.x, d.y); ctx.scale(d.s, d.s)
    if (d.kind === 'alcantarilla') { ctx.fillStyle = '#1d1a20'; circle(0, 0, 16); ctx.fill(); ctx.strokeStyle = '#4b4552'; ctx.lineWidth = 2; for (let i = -10; i <= 10; i += 5) { ctx.beginPath(); ctx.moveTo(i, -12); ctx.lineTo(i, 12); ctx.stroke() } }
    else if (d.kind === 'charco') { ctx.fillStyle = 'rgba(80,110,170,.35)'; ctx.beginPath(); ctx.ellipse(0, 0, 34, 14, d.rot * 0.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(200,220,255,.18)'; ctx.beginPath(); ctx.ellipse(-8 + Math.sin(anim / 900 + d.x) * 3, -3, 12, 3, 0, 0, Math.PI * 2); ctx.fill() }
    else if (d.kind === 'paso') { ctx.rotate(d.rot); ctx.fillStyle = 'rgba(235,230,220,.5)'; for (let i = 0; i < 5; i++) ctx.fillRect(-50 + i * 22, -26, 12, 52) }
    else if (d.kind === 'hojas') { ctx.rotate(d.rot); for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#8a5a24' : '#b8782a'; ctx.beginPath(); ctx.ellipse(i * 7 - 14, (i % 3) * 5 - 5, 5, 2.5, i, 0, Math.PI * 2); ctx.fill() } }
    else if (d.kind === 'loto') { ctx.fillStyle = 'rgba(200,53,43,.35)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(Math.cos(i) * 10, Math.sin(i) * 10, 10, 5, i, 0, Math.PI * 2); ctx.fill() } }
    ctx.restore()
  }

  // Street furniture is drawn once into a sprite: drawing a picture is far cheaper than redrawing every path.
  const obstacleCache = new Map<string, { canvas: HTMLCanvasElement; ox: number; oy: number; w: number; h: number }>()
  const OB_SCALE = 1.5, noLight = () => {}
  function bakedObstacle(o: Obstacle, g: Game, anim: number) {
    const key = o.kind === 'circle' ? `${g.city.id}|${o.look}|${o.r}` : `${g.city.id}|${o.look}|${o.w}|${o.h}`
    let b = obstacleCache.get(key)
    if (!b) {
      const left = o.kind === 'circle' ? o.r + 70 : 40, top = o.kind === 'circle' ? o.r + 170 : 90
      const w = o.kind === 'circle' ? (o.r + 70) * 2 : o.w + 80, h = o.kind === 'circle' ? top + o.r + 40 : o.h + 140
      const canvas = document.createElement('canvas'); canvas.width = Math.ceil(w * OB_SCALE); canvas.height = Math.ceil(h * OB_SCALE)
      const c = canvas.getContext('2d')!; c.scale(OB_SCALE, OB_SCALE); c.lineJoin = 'round'; c.lineCap = 'round'
      const local: Obstacle = o.kind === 'circle' ? { ...o, x: left, y: top } : { ...o, x: left, y: top }
      const prev = ctx; ctx = c
      try { obstacle(local, g, 0, noLight) } finally { ctx = prev }
      b = { canvas, ox: left, oy: top, w, h }; obstacleCache.set(key, b)
    }
    ctx.drawImage(b.canvas, o.x - b.ox, o.y - b.oy, b.w, b.h)
    if (o.look === 'fuente' && o.kind === 'circle' && !reduced) for (let i = 0; i < 2; i++) {
      const k = ((anim / 1400 + i / 2) % 1), rr = 12 + k * (o.r - 24)
      ctx.strokeStyle = `rgba(214,241,255,${(0.6 * (1 - k)).toFixed(2)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(o.x, o.y, rr, rr * 0.7, 0, 0, Math.PI * 2); ctx.stroke()
    }
  }
  function obstacleLight(o: Obstacle, light: (x: number, y: number, r: number, color: string, glow?: number) => void) {
    if (o.kind === 'circle') {
      const { x, y, r } = o
      if (o.look === 'farola') light(x, y - 40, 150, '#ffcf7a', 0.32)
      else if (o.look === 'farolillo') light(x, y - 40, 120, '#ff5a3a', 0.4)
      else if (o.look === 'fuente') light(x, y - 10, r * 1.8, '#6bd5ff', 0.25)
      else if (o.look === 'estatua') light(x, y - 30, 120, '#ffe7a8', 0.2)
      else if (o.look === 'pagoda') light(x, y - 60, 200, '#ffb04a', 0.3)
      return
    }
    const { x, y, w, h } = o
    if (o.look === 'terraza') light(x + w / 2, y + h / 2, 90, '#ffcf7a', 0.2)
    else if (o.look === 'kiosco') light(x + w / 2, y + 20, 110, '#ffe7a8', 0.3)
    else if (o.look === 'metro') light(x + w / 2, y, 110, '#ff6a5a', 0.3)
    else if (o.look === 'puerta') light(x + w / 2, y - 20, 120, '#ff6a3a', 0.3)
  }

  function obstacle(o: Obstacle, g: Game, anim: number, light: (x: number, y: number, r: number, color: string, glow?: number) => void) {
    const accent = g.city.palette.accent
    if (o.kind === 'circle') {
      const { x, y, r } = o
      if (o.look === 'farola') {
        shadow(x, y + 2, 14)
        rect(x - 3, y - 74, 6, 76, 2, '#2b2733', 1.5); rect(x - 8, y - 6, 16, 8, 3, '#2b2733', 1.5)
        rect(x - 10, y - 92, 20, 20, 5, '#1d1a22', 2); ctx.fillStyle = '#ffe7a8'; ctx.fillRect(x - 6, y - 88, 12, 12)
        light(x, y - 40, 150, '#ffcf7a', 0.32)
      } else if (o.look === 'farolillo') {
        const sway = Math.sin(anim / 600 + x) * 0.12
        shadow(x, y + 2, 12)
        rect(x - 2, y - 64, 4, 66, 2, '#4a2a20', 1.5)
        ctx.save(); ctx.translate(x, y - 64); ctx.rotate(sway)
        ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 6); ctx.stroke()
        ctx.fillStyle = vgrad(6, 32, '#ff6a4a', '#b81f17'); ctx.beginPath(); ctx.ellipse(0, 19, 13, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
        ctx.fillStyle = '#ffd23f'; ctx.fillRect(-7, 5, 14, 3); ctx.fillRect(-7, 31, 14, 3); ctx.fillRect(-1, 34, 2, 8)
        ctx.restore()
        light(x, y - 40, 120, '#ff5a3a', 0.4)
      } else if (o.look === 'arbol') {
        const sway = Math.sin(anim / 900 + y) * 2
        shadow(x + 6, y + 4, 34)
        rect(x - 5, y - 30, 10, 34, 3, '#5a3a22', 1.5)
        for (const [dx, dy, rr, col] of [[-14, -40, 22, '#2a5a32'], [14, -42, 22, '#2a5a32'], [0, -58, 26, '#3a7444'], [-6, -50, 16, '#4f9055']] as const) { ctx.fillStyle = col; ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2; circle(x + dx + sway, y + dy, rr); ctx.fill() }
        ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2; circle(x + sway, y - 58, 26); ctx.stroke()
      } else if (o.look === 'fuente') {
        shadow(x, y + 10, r + 6)
        ctx.fillStyle = vgrad(y - r, y + r, '#a8acb6', '#6d717a'); ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.72, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 3; ctx.stroke()
        ctx.fillStyle = '#2f7fb8'; ctx.beginPath(); ctx.ellipse(x, y, r - 10, r * 0.72 - 9, 0, 0, Math.PI * 2); ctx.fill()
        rect(x - 7, y - 40, 14, 40, 4, '#8a8f99', 2)
        ctx.fillStyle = '#d6f1ff'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.ellipse(x + i * 10, y - 44 + Math.abs(i) * 8, 5, 9, i * 0.5, 0, Math.PI * 2); ctx.fill() }
        light(x, y - 10, r * 1.8, '#6bd5ff', 0.25)
      } else if (o.look === 'estatua') {
        shadow(x, y + 8, r + 8)
        rect(x - r, y - 26, r * 2, 34, 6, vgrad(y - 26, y + 8, '#a49c8c', '#6d6758'), 3)
        ctx.fillStyle = '#3c6a52'; ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2.5
        ctx.beginPath(); ctx.ellipse(x, y - 52, 30, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
        for (const lx2 of [-20, -8, 10, 22]) { ctx.fillRect(lx2 + x - 3, y - 44, 6, 18); ctx.strokeRect(lx2 + x - 3, y - 44, 6, 18) }
        ctx.beginPath(); ctx.ellipse(x + 30, y - 70, 9, 16, 0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
        circle(x - 2, y - 80, 9); ctx.fill(); ctx.stroke(); ctx.fillRect(x - 6, y - 72, 10, 16)
        light(x, y - 30, 120, '#ffe7a8', 0.2)
      } else if (o.look === 'pagoda') {
        shadow(x, y + 10, r + 10)
        for (let i = 0; i < 4; i++) {
          const w = r * (1.05 - i * 0.2), ty = y - 18 - i * 30
          rect(x - w * 0.7, ty - 4, w * 1.4, 26, 3, i % 2 ? '#c8352b' : '#a82a22', 2)
          ctx.fillStyle = '#2f6b4f'; ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2
          ctx.beginPath(); ctx.moveTo(x - w - 8, ty + 2); ctx.quadraticCurveTo(x, ty - 22, x + w + 8, ty + 2); ctx.lineTo(x + w * 0.7, ty - 6); ctx.lineTo(x - w * 0.7, ty - 6); ctx.closePath(); ctx.fill(); ctx.stroke()
          ctx.fillStyle = '#ffe7a8'; ctx.fillRect(x - 4, ty + 6, 8, 10)
        }
        ctx.fillStyle = '#ffd23f'; circle(x, y - 140, 6); ctx.fill()
        light(x, y - 60, 200, '#ffb04a', 0.3)
      } else { shadow(x, y, r); ctx.fillStyle = '#55505d'; circle(x, y, r); ctx.fill() }
      return
    }
    const { x, y, w, h } = o
    if (o.look !== 'puerta' && o.look !== 'bicis') { ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.fillRect(x + 8, y + 10, w, h) }
    else { ctx.globalAlpha = 0.5; ctx.drawImage(soft('#000000', 0.7), x - 10, y + h * 0.2, w + 20, h * 0.9); ctx.globalAlpha = 1 }
    if (o.look === 'terraza') {
      for (let i = 0; i < 3; i++) { const tx = x + 16 + i * 29, ty = y + h - 14; shadow(tx, ty + 6, 12); rect(tx - 10, ty - 8, 20, 10, 4, '#f3efe4', 1.5); rect(tx - 2, ty, 4, 8, 1, '#2b2733', 1) }
      ctx.fillStyle = '#1a1220'; ctx.fillRect(x + w / 2 - 2, y - 30, 4, h + 10)
      const stripes = 6
      for (let i = 0; i < stripes; i++) { ctx.fillStyle = i % 2 ? '#f3efe4' : '#a8303f'; ctx.beginPath(); ctx.moveTo(x + w / 2, y - 40); ctx.lineTo(x - 6 + (w + 12) * i / stripes, y + 6); ctx.lineTo(x - 6 + (w + 12) * (i + 1) / stripes, y + 6); ctx.closePath(); ctx.fill() }
      ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + w / 2, y - 40); ctx.lineTo(x - 6, y + 6); ctx.lineTo(x + w + 6, y + 6); ctx.closePath(); ctx.stroke()
      light(x + w / 2, y + h / 2, 90, '#ffcf7a', 0.2)
    } else if (o.look === 'kiosco') {
      rect(x, y + 4, w, h - 4, 6, vgrad(y, y + h, '#3f8a64', '#245a40'), 2.5)
      rect(x - 6, y - 14, w + 12, 20, 6, '#2f6b4f', 2.5)
      ctx.fillStyle = '#ffe7a8'; ctx.fillRect(x + 8, y + 12, w - 16, 18)
      for (let i = 0; i < 4; i++) { ctx.fillStyle = CONFETTI[i]; ctx.fillRect(x + 12 + i * 18, y + 15, 12, 12) }
      ctx.fillStyle = '#ffd23f'; ctx.font = '900 11px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PRENSA', x + w / 2, y - 4)
      light(x + w / 2, y + 20, 110, '#ffe7a8', 0.3)
    } else if (o.look === 'metro') {
      rect(x, y + 10, w, h - 10, 4, '#3a3540', 2.5)
      ctx.fillStyle = '#16131a'; ctx.fillRect(x + 12, y + 18, w - 24, h - 26)
      for (let i = 0; i < 5; i++) { ctx.fillStyle = `rgba(200,190,170,${0.5 - i * 0.08})`; ctx.fillRect(x + 14, y + 22 + i * 8, w - 28, 4) }
      rect(x + w / 2 - 44, y - 22, 88, 30, 6, '#c8352b', 2.5)
      rect(x + w / 2 - 36, y - 17, 72, 20, 4, '#1b2a6b', 1.5)
      ctx.fillStyle = '#fff'; ctx.font = '900 14px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('METRO', x + w / 2, y - 6)
      light(x + w / 2, y, 110, '#ff6a5a', 0.3)
    } else if (o.look === 'muralla') {
      rect(x, y - 16, w, h + 16, 2, vgrad(y - 16, y + h, '#a28f74', '#6e5f4b'), 2.5)
      ctx.fillStyle = '#7d6c56'; for (let i = 8; i < w - 8; i += 28) ctx.fillRect(x + i, y - 30, 16, 16)
      ctx.strokeStyle = 'rgba(40,30,20,.35)'; ctx.lineWidth = 1.5
      for (let row = 0; row < 3; row++) for (let i = (row % 2) * 20; i < w; i += 40) ctx.strokeRect(x + i, y - 14 + row * 18, 40, 18)
    } else if (o.look === 'puerta') {
      rect(x + 6, y - 50, 10, h + 50, 2, '#c8352b', 2); rect(x + w - 16, y - 50, 10, h + 50, 2, '#c8352b', 2)
      ctx.fillStyle = '#2f6b4f'; ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2.5
      ctx.beginPath(); ctx.moveTo(x - 16, y - 46); ctx.quadraticCurveTo(x + w / 2, y - 72, x + w + 16, y - 46); ctx.lineTo(x + w + 4, y - 36); ctx.lineTo(x - 4, y - 36); ctx.closePath(); ctx.fill(); ctx.stroke()
      rect(x + 2, y - 36, w - 4, 10, 2, '#ffd23f', 1.5)
      light(x + w / 2, y - 20, 120, '#ff6a3a', 0.3)
    } else if (o.look === 'bicis') {
      rect(x, y + h / 2 + 4, w, 5, 2, '#55505d', 1.5)
      const cols = [accent, '#ffd23f', '#6bd5ff', '#ff5fa2']
      for (let i = 0; i < 4; i++) {
        const bx = x + 14 + i * 24, by = y + h / 2
        ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2.5; circle(bx - 7, by + 4, 7); ctx.stroke(); circle(bx + 7, by + 4, 7); ctx.stroke()
        ctx.strokeStyle = cols[i]; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(bx - 7, by + 4); ctx.lineTo(bx, by - 6); ctx.lineTo(bx + 7, by + 4); ctx.moveTo(bx, by - 6); ctx.lineTo(bx + 5, by - 10); ctx.stroke()
      }
    } else rect(x, y, w, h, 4, '#55505d')
  }

  /* ───── characters ───── */
  function enemy(e: Enemy, g: Game, anim: number, light: (x: number, y: number, r: number, color: string, glow?: number) => void) {
    if (e.kind === 'boss') { boss(e, g, anim, light); return }
    const vehicle = e.kind === 'patinete' || e.kind === 'timbre'
    const flip = vehicle ? e.vx < 0 : e.x > g.mike.x
    const frame = reduced ? 0 : Math.floor(anim / 120 + e.id) % 4
    const kind = e.kind, variant = e.id % 3, scale = (e.r / 14) * 0.72
    const b = blitFor(`z|${kind}|${variant}|${frame}|${e.r}`, scale, flip, e.r * 0.95, () => zombiSprite(kind, variant, frame))
    blit(b, e.x, e.y + e.r * 0.7)
    if (e.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55; blit(b, e.x, e.y + e.r * 0.7); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1 }
    const top = e.y + e.r * 0.7 - b.ay / (dpr * zoom)
    if (e.kind === 'selfi' && e.state === 'aim') { ctx.fillStyle = '#ffffff'; circle(e.x + (flip ? -1 : 1) * e.r * 1.3, top + 4, 6 + Math.sin(anim / 50) * 2); ctx.fill(); light(e.x, top, 50, '#ffffff', 0.5) }
    if (e.kind === 'prestame') { ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 3; ctx.font = '900 16px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const t = e.state === 'flee' ? '€' : '?'; ctx.strokeText(t, e.x, top - 8); ctx.fillText(t, e.x, top - 8) }
    if (e.kind === 'timbre' || e.kind === 'patinete') light(e.x + Math.sign(e.vx || 1) * e.r, e.y, 70, '#fff3b0', 0.2)
    if (e.maxHp > 40 && e.hp < e.maxHp) hpBar(e.x, top - 6, 34, e.hp / e.maxHp, '#ff5fa2')
  }

  function hpBar(x: number, y: number, w: number, k: number, color: string) {
    rect(x - w / 2 - 1, y - 1, w + 2, 7, 3, '#0b0910', 0)
    ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - w / 2, y, w * Math.max(0, k), 5, 2.5); ctx.fill()
  }

  function boss(e: Enemy, g: Game, anim: number, light: (x: number, y: number, r: number, color: string, glow?: number) => void) {
    const hit = e.flash > 0
    if (e.state === 'segment') {
      const step = reduced ? 0 : Math.sin(anim / 90 + (e.segment ?? 0)) * 4
      shadow(e.x, e.y + e.r * 0.7, e.r)
      ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(e.x - 6, e.y + e.r * 0.4); ctx.lineTo(e.x - 6 + step, e.y + e.r * 0.9); ctx.moveTo(e.x + 6, e.y + e.r * 0.4); ctx.lineTo(e.x + 6 - step, e.y + e.r * 0.9); ctx.stroke()
      ctx.strokeStyle = '#86c06c'; ctx.lineWidth = 3; ctx.stroke()
      const odd = (e.segment ?? 0) % 2
      ctx.fillStyle = hit ? '#fff' : vgrad(e.y - e.r, e.y + e.r, odd ? '#ff6a4a' : '#ffe27a', odd ? '#b81f17' : '#d9a521')
      ctx.beginPath(); ctx.ellipse(e.x, e.y - 4, e.r, e.r * 0.85, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2.5; ctx.stroke()
      ctx.strokeStyle = odd ? '#ffd23f' : '#c8352b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, e.y - 4, e.r * 0.6, e.r * 0.5, 0, 0, Math.PI * 2); ctx.stroke()
      return
    }
    if (e.boss === 'dragon') {
      const a = Math.atan2(e.vy, e.vx), r = e.r
      shadow(e.x, e.y + r * 0.6, r * 1.3)
      ctx.save(); ctx.translate(e.x, e.y - 6); ctx.rotate(a); if (Math.cos(a) < 0) ctx.scale(1, -1)
      const jaw = reduced ? 0.2 : 0.2 + Math.abs(Math.sin(anim / 160)) * 0.25
      // Horns and whiskers behind.
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 0.6); ctx.quadraticCurveTo(-r * 0.9, -r * 1.4, -r * 1.3, -r * 1.2); ctx.moveTo(-r * 0.1, -r * 0.7); ctx.quadraticCurveTo(-r * 0.4, -r * 1.5, -r * 0.8, -r * 1.6); ctx.stroke()
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r * 1.1, r * 0.1); ctx.quadraticCurveTo(r * 1.8 + Math.sin(anim / 200) * 6, r * 0.6, r * 1.4, r * 1.1); ctx.moveTo(r * 1.1, -r * 0.1); ctx.quadraticCurveTo(r * 1.8 + Math.cos(anim / 200) * 6, -r * 0.6, r * 1.4, -r * 1.1); ctx.stroke()
      // Lower jaw.
      ctx.save(); ctx.rotate(jaw)
      ctx.fillStyle = hit ? '#fff' : '#b81f17'; ctx.beginPath(); ctx.ellipse(r * 0.6, r * 0.25, r * 0.8, r * 0.35, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 3; ctx.stroke()
      ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(r * (0.2 + i * 0.28), r * 0.05); ctx.lineTo(r * (0.32 + i * 0.28), r * 0.05); ctx.lineTo(r * (0.26 + i * 0.28), -r * 0.12); ctx.fill() }
      ctx.restore()
      // Head.
      const hg = ctx.createRadialGradient(-r * 0.2, -r * 0.4, 4, 0, 0, r * 1.4); hg.addColorStop(0, hit ? '#fff' : '#ff6a4a'); hg.addColorStop(1, hit ? '#fff' : '#a81f17')
      ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(0, -r * 0.1, r * 1.15, r * 0.85, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 3.5; ctx.stroke()
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.ellipse(r * 0.75, -r * 0.05, r * 0.5, r * 0.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#1a1220'; circle(r * 1.05, -r * 0.2, 3); ctx.fill(); circle(r * 1.05, r * 0.1, 3); ctx.fill()
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(-r * 1.1, -r * 0.3); for (let i = 0; i < 5; i++) ctx.lineTo(-r * 1.1 + i * r * 0.35, -r * (i % 2 ? 0.95 : 0.75)); ctx.lineTo(r * 0.3, -r * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke()
      // Eye: big, droopy and a bit silly.
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(r * 0.25, -r * 0.45, r * 0.3, r * 0.26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#1a1220'; circle(r * 0.32, -r * 0.4, r * 0.12); ctx.fill()
      ctx.fillStyle = '#a81f17'; ctx.fillRect(r * 0.0, -r * 0.72, r * 0.55, r * 0.14)
      ctx.restore()
      light(e.x, e.y, 220, '#ff6a3a', 0.28)
    } else if (e.boss === 'tapon') {
      const r = e.r, charging = e.state === 'charge', aiming = e.state === 'aim'
      if (aiming && e.aimX !== undefined && e.aimY !== undefined) {
        const a = Math.atan2(e.aimY - e.y, e.aimX - e.x)
        ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a)
        ctx.fillStyle = 'rgba(255,74,61,.22)'; ctx.fillRect(0, -r * 0.8, 560, r * 1.6)
        ctx.setLineDash([16, 12]); ctx.lineDashOffset = -anim / 20; ctx.strokeStyle = '#ff4a3d'; ctx.lineWidth = 3; ctx.strokeRect(0, -r * 0.8, 560, r * 1.6); ctx.setLineDash([])
        ctx.restore()
      }
      const face = e.vx < 0 || (aiming && (e.aimX ?? 0) < e.x)
      shadow(e.x, e.y + r * 0.7, r * 1.4)
      ctx.save(); ctx.translate(e.x, e.y); if (face) ctx.scale(-1, 1)
      const bounce = charging && !reduced ? Math.sin(anim / 40) * 2 : 0
      ctx.translate(0, bounce)
      // Body, roof, windows.
      rect(-r * 1.35, -r * 0.35, r * 2.7, r * 0.95, 12, hit ? '#fff' : vgrad(-r * 0.4, r * 0.6, charging ? '#ff7a5a' : '#f2c230', charging ? '#c03a20' : '#b8860b'), 3)
      rect(-r * 0.75, -r * 0.95, r * 1.45, r * 0.7, 14, hit ? '#fff' : charging ? '#e0553a' : '#e0b030', 3)
      ctx.fillStyle = '#9fd6ff'; ctx.beginPath(); ctx.roundRect(-r * 0.62, -r * 0.85, r * 0.55, r * 0.5, 6); ctx.roundRect(r * 0.02, -r * 0.85, r * 0.55, r * 0.5, 6); ctx.fill()
      ctx.fillStyle = '#86c06c'; circle(-r * 0.32, -r * 0.6, r * 0.2); ctx.fill()
      ctx.fillStyle = '#fff'; circle(-r * 0.27, -r * 0.65, 4); ctx.fill(); ctx.fillStyle = '#1a1220'; circle(-r * 0.25, -r * 0.64, 2); ctx.fill()
      // Wheels, plate, headlight.
      for (const wx of [-r * 0.85, r * 0.85]) { ctx.fillStyle = '#1a1220'; circle(wx, r * 0.6, r * 0.28); ctx.fill(); ctx.fillStyle = '#8a8496'; circle(wx, r * 0.6, r * 0.12); ctx.fill() }
      rect(-r * 0.3, r * 0.15, r * 0.6, r * 0.25, 2, '#f3efe4', 1.5)
      ctx.fillStyle = '#1b2a6b'; ctx.font = `900 ${Math.round(r * 0.2)}px Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('M-30', 0, r * 0.28)
      ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.ellipse(r * 1.28, -r * 0.08, 6, 9, 0, 0, Math.PI * 2); ctx.fill()
      ctx.restore()
      light(e.x + (face ? -1 : 1) * r * 1.6, e.y, 160, '#fff3b0', 0.4)
      if (!reduced && Math.sin(anim / 90) > 0.5) { ctx.font = '400 20px Impact, "Arial Black", Arial'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = '#0b0910'; ctx.strokeText('¡PIIII!', e.x, e.y - r * 1.2); ctx.fillStyle = '#ffd23f'; ctx.fillText('¡PIIII!', e.x, e.y - r * 1.2) }
    } else {
      // Mid bosses: a giant zombi with a prop.
      const s = zombi(e.boss === 'banderin' ? 'guia' : 'foto', e.id, reduced ? 0 : Math.floor(anim / 140) % 4), scale = (e.r / 14) * 0.8, flip = e.x > g.mike.x
      shadow(e.x, e.y + e.r * 0.6, e.r * 1.1)
      sprite(s, e.x, e.y + e.r * 0.7, scale, flip)
      if (hit) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; sprite(s, e.x, e.y + e.r * 0.7, scale, flip); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1 }
      if (e.boss === 'turista') {
        const mx = e.x + (flip ? -1 : 1) * e.r * 0.2, my = e.y - e.r * 0.2
        rect(mx - 22, my - 14, 44, 30, 3, '#efe6cf', 2); ctx.strokeStyle = '#ff5fa2'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx - 16, my - 6); ctx.quadraticCurveTo(mx, my + 10, mx + 16, my - 2); ctx.stroke()
        ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(mx - 7, my - 14); ctx.lineTo(mx - 7, my + 16); ctx.moveTo(mx + 7, my - 14); ctx.lineTo(mx + 7, my + 16); ctx.stroke()
      }
      light(e.x, e.y, 150, e.boss === 'banderin' ? '#ff4a3d' : '#ffd23f', 0.3)
    }
    if (e.state !== 'segment') hpBar(e.x, e.y - e.r * 2.3, 90, e.hp / e.maxHp, '#ffd23f')
  }

  function mike(g: Game, anim: number, now: number, light: (x: number, y: number, r: number, color: string, glow?: number) => void) {
    const m = g.mike, moving = Math.hypot(g.input.x, g.input.y) > 0.1 && g.phase === 'playing' && m.rooted <= 0
    const frame = moving && !reduced ? Math.floor(now / 110) % 4 : 0
    // Money aura on the floor.
    const pulse = reduced ? 1 : 1 + Math.sin(anim / 300) * 0.08
    ctx.globalAlpha = 0.45; ctx.drawImage(soft('#ffd23f', 0.3), m.x - 40 * pulse, m.y + 10 - 18 * pulse, 80 * pulse, 36 * pulse); ctx.globalAlpha = 1
    const blink = m.invuln > 0 && !reduced && Math.floor(now / 70) % 2 === 0
    if (blink) ctx.globalAlpha = 0.45
    const ready = face.complete && face.naturalWidth > 0
    blit(blitFor(`m|${frame}|${ready ? 1 : 0}`, 0.8, m.face < 0, 16, () => mikeSprite(frame, ready ? face : null)), m.x, m.y + 14)
    ctx.globalAlpha = 1
    light(m.x, m.y, 330, '#ffe7a8', 0.18)
    if (m.rooted > 0) { ctx.font = '400 16px Impact, "Arial Black", Arial'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#0b0910'; ctx.strokeText('✦ POSANDO ✦', m.x, m.y - 56); ctx.fillStyle = '#ffffff'; ctx.fillText('✦ POSANDO ✦', m.x, m.y - 56) }
  }

  function shot(s: Shot, anim: number, light: (x: number, y: number, r: number, color: string, glow?: number) => void) {
    const { kind, x, y, vx, vy } = s
    if (kind === 'billete') {
      const sp = Math.hypot(vx, vy) || 1, ux = vx / sp, uy = vy / sp
      for (let i = 2; i >= 1; i--) { ctx.globalAlpha = 0.18 * (3 - i); sprite(bill, x - ux * i * 11, y - uy * i * 11, 0.9, false, Math.atan2(vy, vx)) }
      ctx.globalAlpha = 1; sprite(bill, x, y, 1.05, false, Math.atan2(vy, vx) + Math.sin(anim / 60 + s.id) * 0.3)
      return
    }
    if (kind === 'moneda') { ctx.save(); ctx.translate(x, y); ctx.scale(Math.abs(Math.cos(anim / 70 + s.id)) * 0.8 + 0.2, 1); ctx.drawImage(coin.canvas, -9, -9, 18, 18); ctx.restore(); light(x, y, 30, '#ffd23f', 0.3); return }
    if (kind === 'maletin') {
      const arc = s.t && s.total ? s.t / s.total : 0, h = Math.sin(arc * Math.PI) * 60
      shadow(x, y + 4, 10 * (1 - h / 120))
      ctx.save(); ctx.translate(x, y - h); ctx.rotate(reduced ? 0 : arc * 6)
      rect(-13, -9, 26, 18, 3, vgrad(-9, 9, '#8a5a2a', '#5a3515'), 2); rect(-5, -13, 10, 5, 2, '#ffd23f', 1.5); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-2, -2, 4, 4)
      ctx.restore(); return
    }
    if (s.from !== 'zombi') return
    if (kind === 'flash') { ctx.fillStyle = '#ffffff'; circle(x, y, 8); ctx.fill(); ctx.fillStyle = '#6bd5ff'; circle(x, y, 4); ctx.fill(); light(x, y, 50, '#ffffff', 0.5) }
    else if (kind === 'mapa') { ctx.save(); ctx.translate(x, y); ctx.rotate(anim / 150); rect(-8, -7, 16, 14, 2, '#efe6cf', 1.5); ctx.fillStyle = '#ff5fa2'; ctx.fillRect(-1, -7, 2, 14); ctx.restore() }
    else if (kind === 'claxon') { ctx.lineWidth = 3; ctx.strokeStyle = '#ffd23f'; for (let i = 0; i < 3; i++) { ctx.globalAlpha = 1 - i * 0.3; ctx.beginPath(); ctx.arc(x, y, 5 + i * 5, -0.8, 0.8); ctx.stroke() } ctx.globalAlpha = 1; light(x, y, 40, '#ffd23f', 0.3) }
    else if (kind === 'banderin') { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(vy, vx)); ctx.fillStyle = '#ff4a3d'; ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(10, 0); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); light(x, y, 36, '#ff4a3d', 0.35) }
    else { const fl = reduced ? 1 : 1 + Math.sin(anim / 40 + s.id) * 0.2; ctx.fillStyle = '#ff8a1f'; circle(x, y, 8 * fl); ctx.fill(); ctx.fillStyle = '#ffe27a'; circle(x, y, 4 * fl); ctx.fill(); light(x, y, 60, '#ff8a1f', 0.5) }
  }

  /* ───── light ───── */
  function lightMap(cx: number, cy: number) {
    // One low-resolution layer holds the night, the light holes, the coloured glows and the vignette,
    // so the full screen is only blended once per frame.
    const lw = lightCanvas.width, lh = lightCanvas.height, k = (zoom * lw) / cssW
    lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'source-over'
    lx.clearRect(0, 0, lw, lh); lx.fillStyle = NIGHT; lx.fillRect(0, 0, lw, lh)
    lx.globalCompositeOperation = 'destination-out'
    for (const l of lights) {
      const x = (l.x - cx) * k, y = (l.y - cy) * k, r = l.r * k
      lx.drawImage(soft('#000000'), x - r, y - r, r * 2, r * 2)
    }
    lx.globalCompositeOperation = 'source-over'
    for (const l of lights) {
      if (l.glow <= 0.19 || lowQuality) continue
      const x = (l.x - cx) * k, y = (l.y - cy) * k, r = l.r * k * 0.6
      lx.globalAlpha = Math.min(1, l.glow * 0.75); lx.drawImage(soft(l.color, 0.35), x - r, y - r, r * 2, r * 2)
    }
    lx.globalAlpha = 1
    if (vignette) { lx.fillStyle = vignette; lx.fillRect(0, 0, lw, lh) }
  }
  // Soft round gradients are baked once and stretched, instead of building gradients every frame.
  const softCache = new Map<string, HTMLCanvasElement>()
  function soft(color: string, mid = 0.5) {
    const key = `${color}|${mid}`
    let c = softCache.get(key)
    if (!c) {
      c = document.createElement('canvas'); c.width = c.height = 64
      const x = c.getContext('2d')!, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32)
      gr.addColorStop(0, hexA(color, 1)); gr.addColorStop(mid, hexA(color, 0.6)); gr.addColorStop(1, hexA(color, 0))
      x.fillStyle = gr; x.fillRect(0, 0, 64, 64); softCache.set(key, c)
    }
    return c
  }
  function hexA(hex: string, a: number) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a.toFixed(3)})` }

  /* ───── text ───── */
  function bubble(f: Fx, k: number) {
    const pop = reduced ? 1 : Math.min(1, f.t / 0.12) * (k < 0.1 ? 1.1 : 1)
    const y = f.y - (reduced ? 0 : k * 16)
    ctx.globalAlpha = k > 0.78 ? (1 - k) * 4.5 : 1
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    if (f.big) {
      ctx.save(); ctx.translate(f.x, y); ctx.scale(pop, pop)
      ctx.font = '400 30px Impact, "Arial Black", Arial'; ctx.lineWidth = 7; ctx.strokeStyle = '#0b0910'; ctx.strokeText(f.text ?? '', 0, 0)
      ctx.fillStyle = f.color; ctx.fillText(f.text ?? '', 0, 0); ctx.restore()
    } else {
      ctx.font = '800 13px Arial'
      const w = ctx.measureText(f.text ?? '').width + 18
      ctx.save(); ctx.translate(f.x, y); ctx.scale(pop, pop)
      ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 2.5
      ctx.beginPath(); ctx.roundRect(-w / 2, -13, w, 26, 12); ctx.moveTo(-6, 12); ctx.lineTo(-2, 22); ctx.lineTo(6, 12); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#fffaf0'; ctx.fillRect(-5, 10, 10, 4)
      ctx.fillStyle = '#1a1220'; ctx.fillText(f.text ?? '', 0, 1)
      ctx.restore()
    }
    ctx.globalAlpha = 1
  }

  function bossBanner(dt: number) {
    if (!banner) return
    banner.t += dt
    const T = 2.8, t = banner.t
    if (t > T) { banner = null; return }
    const inK = Math.min(1, t / 0.3), outK = t > T - 0.35 ? (T - t) / 0.35 : 1
    const ease = 1 - Math.pow(1 - inK, 3), y = cssH * 0.3, h = 84
    const x = reduced ? 0 : (1 - ease) * -cssW
    ctx.globalAlpha = outK
    ctx.fillStyle = 'rgba(11,9,16,.88)'; ctx.fillRect(x, y - h / 2, cssW, h)
    ctx.fillStyle = '#ff4a3d'; ctx.fillRect(x, y - h / 2, cssW, 5); ctx.fillRect(x, y + h / 2 - 5, cssW, 5)
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.font = '800 13px Arial'; ctx.fillStyle = '#ff4a3d'; ctx.fillText('⚠ JEFE ⚠', x + cssW / 2, y - 20)
    const size = Math.min(34, (cssW - 30) / Math.max(8, banner.text.length) * 1.7)
    ctx.font = `400 ${Math.round(size)}px Impact, "Arial Black", Arial`; ctx.lineWidth = 6; ctx.strokeStyle = '#0b0910'; ctx.strokeText(banner.text, x + cssW / 2, y + 10)
    ctx.fillStyle = '#ffd23f'; ctx.fillText(banner.text, x + cssW / 2, y + 10)
    ctx.globalAlpha = 1
  }

  return { resize, consume, draw, destroy }
}
