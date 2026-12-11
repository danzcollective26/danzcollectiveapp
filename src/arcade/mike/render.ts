import { MAP, type Obstacle } from './cities.ts'
import { orbiters, type Enemy, type Game, type GameEvent } from './engine.ts'

/** MIKE&MONEY · Canvas 2D renderer. Draws only what the camera sees; effects are capped. */
type Fx = { kind: 'text' | 'poof' | 'ring' | 'flash'; x: number; y: number; t: number; life: number; text?: string; color: string; r: number; big?: boolean }

const ZOMBI = ['#86c06c', '#9ccf72', '#79b48a', '#a3c46a']

export function createRenderer(canvas: HTMLCanvasElement, reduced: boolean) {
  const ctx = canvas.getContext('2d')!
  let cssW = 1, cssH = 1, dpr = 1, zoom = 1, shake = 0
  const fx: Fx[] = []
  const face = new Image(); face.decoding = 'async'; face.src = '/arcade/tekno-ko/mesm-cara.webp'

  function resize(w: number, h: number) {
    cssW = Math.max(1, w); cssH = Math.max(1, h); dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr)
    canvas.style.width = `${cssW}px`; canvas.style.height = `${cssH}px`
    zoom = Math.sqrt((cssW * cssH) / 400000)
    return { w: cssW / zoom, h: cssH / zoom }
  }

  function consume(events: GameEvent[]) {
    for (const e of events) {
      if (e.type === 'quip' || e.type === 'level' || e.type === 'boss' || e.type === 'win' || e.type === 'lose' || e.type === 'drop') {
        if (fx.filter(f => f.kind === 'text' && !f.big).length > 4 && e.type === 'quip') continue
        fx.push({ kind: 'text', x: e.x, y: e.y, t: 0, life: e.type === 'quip' ? 1.7 : 2.2, text: e.text, color: e.color ?? '#ffd23f', r: 0, big: e.type !== 'quip' })
      }
      if (e.type === 'kill' && fx.length < 120) fx.push({ kind: 'poof', x: e.x, y: e.y, t: 0, life: 0.35, color: e.color ?? '#9be564', r: e.r ?? 12 })
      if (e.type === 'boom') fx.push({ kind: 'ring', x: e.x, y: e.y, t: 0, life: 0.35, color: e.color ?? '#ffd23f', r: e.r ?? 60 })
      if (e.type === 'hurt' && !reduced) shake = 0.18
      if (e.type === 'drop') fx.push({ kind: 'flash', x: 0, y: 0, t: 0, life: reduced ? 0.25 : 0.6, color: '#ffd23f', r: 0 })
      if (e.type === 'boss' && !reduced) shake = 0.3
    }
  }

  function draw(g: Game, dt: number, now: number) {
    const m = g.mike
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = g.city.palette.sky; ctx.fillRect(0, 0, cssW, cssH)
    shake = Math.max(0, shake - dt)
    const sx = shake ? (Math.random() - 0.5) * 8 : 0, sy = shake ? (Math.random() - 0.5) * 8 : 0
    const vw = cssW / zoom, vh = cssH / zoom, cx = m.x - vw / 2, cy = m.y - vh / 2
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * (-cx * zoom + sx), dpr * (-cy * zoom + sy))
    const inView = (x: number, y: number, r: number) => x + r > cx && x - r < cx + vw && y + r > cy && y - r < cy + vh

    ground(g, cx, cy, vw, vh)
    for (const o of g.obstacles) { const r = o.kind === 'circle' ? o.r : Math.max(o.w, o.h); const ox = o.kind === 'circle' ? o.x : o.x + o.w / 2, oy = o.kind === 'circle' ? o.y : o.y + o.h / 2; if (inView(ox, oy, r)) obstacle(o, g.city.palette.accent) }

    for (const w of g.warnings) if (inView(w.x, w.y, w.r)) {
      const k = w.t / w.total
      ctx.fillStyle = `rgba(255,74,61,${0.12 + k * 0.25})`; circle(w.x, w.y, w.r); ctx.fill()
      ctx.strokeStyle = '#ff4a3d'; ctx.lineWidth = 2; circle(w.x, w.y, w.r * k); ctx.stroke()
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(w.x - 3, w.y - 9, 6, 14)
    }
    for (const p of g.pickups) if (inView(p.x, p.y, 10)) {
      if (p.kind === 'agua') { ctx.fillStyle = '#6bd5ff'; ctx.fillRect(p.x - 5, p.y - 9, 10, 16); ctx.fillStyle = '#e8f8ff'; ctx.fillRect(p.x - 3, p.y - 12, 6, 4) }
      else { ctx.fillStyle = p.value > 3 ? '#ffd23f' : '#4fc26a'; ctx.fillRect(p.x - 7, p.y - 4, 14, 8); ctx.fillStyle = '#1d5a2c'; ctx.fillRect(p.x - 2, p.y - 2, 4, 4) }
    }
    for (const t of g.turrets) {
      ctx.fillStyle = '#d8d4cc'; ctx.fillRect(t.x - 14, t.y - 10, 28, 20); ctx.fillStyle = '#4fc26a'; ctx.fillRect(t.x - 9, t.y - 15, 18, 6)
      ctx.fillStyle = '#2b2733'; ctx.fillRect(t.x - 10, t.y - 2, 20, 3)
    }

    // Enemies: dragon body first so the head sits on top.
    const list = g.enemies.slice().sort((a, b) => (a.state === 'segment' ? 0 : 1) - (b.state === 'segment' ? 0 : 1) || a.y - b.y)
    for (const e of list) if (inView(e.x, e.y, e.r + 30)) enemy(e, g, now)

    for (const o of orbiters(g)) {
      if (o.kind === 'cadena') { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; circle(o.x, o.y, 8); ctx.stroke(); ctx.lineWidth = 3; circle(o.x + 6, o.y, 6); ctx.stroke() }
      else { shadow(o.x, o.y, 16); ctx.fillStyle = '#16141a'; circle(o.x, o.y, 15); ctx.fill(); ctx.fillStyle = '#d9b48f'; circle(o.x, o.y - 10, 9); ctx.fill(); ctx.fillStyle = '#000'; ctx.fillRect(o.x - 8, o.y - 13, 16, 4) }
    }
    mike(g, now)
    for (const s of g.shots) if (inView(s.x, s.y, 20)) shot(s.kind, s.x, s.y, s.vx, s.vy, s.from, s.t && s.total ? s.t / s.total : 0)

    // Effects.
    for (const f of fx) {
      f.t += dt
      const k = f.t / f.life
      if (f.kind === 'poof') { ctx.globalAlpha = 1 - k; ctx.fillStyle = f.color; for (let i = 0; i < 5; i++) { const a = i * 1.26; circle(f.x + Math.cos(a) * f.r * (0.6 + k), f.y + Math.sin(a) * f.r * (0.6 + k), 3 * (1 - k) + 1); ctx.fill() } ctx.globalAlpha = 1 }
      if (f.kind === 'ring') { ctx.globalAlpha = 1 - k; ctx.strokeStyle = f.color; ctx.lineWidth = 4; circle(f.x, f.y, f.r * (0.5 + k * 0.6)); ctx.stroke(); ctx.globalAlpha = 1 }
      if (f.kind === 'text') bubble(f, k)
    }
    // Off-screen boss arrows.
    for (const b of g.enemies) {
      if (b.kind !== 'boss' || b.state === 'segment' || inView(b.x, b.y, 0)) continue
      const a = Math.atan2(b.y - m.y, b.x - m.x), ex = clamp(m.x + Math.cos(a) * vw, cx + 24, cx + vw - 24), ey = clamp(m.y + Math.sin(a) * vh, cy + 24, cy + vh - 24)
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.fillStyle = '#ff4a3d'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -10); ctx.lineTo(-8, 10); ctx.fill(); ctx.restore()
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    for (const f of fx) if (f.kind === 'flash') { ctx.globalAlpha = Math.max(0, 0.55 * (1 - f.t / f.life)); ctx.fillStyle = f.color; ctx.fillRect(0, 0, cssW, cssH); ctx.globalAlpha = 1 }
    for (let i = fx.length - 1; i >= 0; i--) if (fx[i].t >= fx[i].life) fx.splice(i, 1)
  }

  /* ───── pieces ───── */
  function circle(x: number, y: number, r: number) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2) }
  function shadow(x: number, y: number, r: number) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.7, r, r * 0.45, 0, 0, Math.PI * 2); ctx.fill() }
  function clamp(v: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, v)) }

  function ground(g: Game, cx: number, cy: number, vw: number, vh: number) {
    const p = g.city.palette, T = 80
    ctx.fillStyle = '#0d0a10'; ctx.fillRect(cx - 10, cy - 10, vw + 20, vh + 20)
    const x0 = Math.max(0, Math.floor(cx / T)), y0 = Math.max(0, Math.floor(cy / T)), x1 = Math.min(MAP / T, Math.ceil((cx + vw) / T)), y1 = Math.min(MAP / T, Math.ceil((cy + vh) / T))
    for (let i = x0; i < x1; i++) for (let j = y0; j < y1; j++) {
      ctx.fillStyle = (i + j) % 2 ? p.ground : p.groundAlt; ctx.fillRect(i * T, j * T, T, T)
      if (g.city.id === 'madrid') { ctx.fillStyle = p.line; ctx.fillRect(i * T, j * T + 39, T, 2); ctx.fillRect(i * T + (j % 2 ? 20 : 60), j * T, 2, 39); ctx.fillRect(i * T + (j % 2 ? 60 : 20), j * T + 41, 2, 39) }
      else { ctx.strokeStyle = p.line; ctx.lineWidth = 2; ctx.strokeRect(i * T + 1, j * T + 1, T - 2, T - 2) }
    }
    // Central plaza.
    ctx.strokeStyle = p.line; ctx.lineWidth = 10; circle(MAP / 2, MAP / 2, 220); ctx.stroke()
  }

  function obstacle(o: Obstacle, accent: string) {
    if (o.kind === 'circle') {
      shadow(o.x, o.y, o.r)
      if (o.look === 'fuente') { ctx.fillStyle = '#8a8f99'; circle(o.x, o.y, o.r); ctx.fill(); ctx.fillStyle = '#4aa8d8'; circle(o.x, o.y, o.r - 10); ctx.fill(); ctx.fillStyle = '#d6f1ff'; circle(o.x, o.y, 12); ctx.fill() }
      else if (o.look === 'estatua') { ctx.fillStyle = '#6d6a63'; circle(o.x, o.y, o.r); ctx.fill(); ctx.fillStyle = '#3c5a46'; ctx.beginPath(); ctx.ellipse(o.x, o.y, o.r * 0.6, o.r * 0.3, 0.4, 0, Math.PI * 2); ctx.fill(); circle(o.x + 10, o.y - 10, 9); ctx.fill() }
      else if (o.look === 'pagoda') { for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#c8352b' : '#2f6b4f'; circle(o.x, o.y, o.r - i * 13); ctx.fill() } ctx.fillStyle = '#ffd23f'; circle(o.x, o.y, 8); ctx.fill() }
      else if (o.look === 'arbol') { ctx.fillStyle = '#2f5a35'; circle(o.x, o.y, o.r + 8); ctx.fill(); ctx.fillStyle = '#3f7444'; circle(o.x - 4, o.y - 4, o.r); ctx.fill() }
      else if (o.look === 'farolillo') { ctx.fillStyle = '#e8362b'; circle(o.x, o.y, o.r); ctx.fill(); ctx.fillStyle = 'rgba(255,200,80,.25)'; circle(o.x, o.y, o.r + 14); ctx.fill() }
      else { ctx.fillStyle = '#2b2733'; circle(o.x, o.y, o.r * 0.6); ctx.fill(); ctx.fillStyle = 'rgba(255,220,140,.22)'; circle(o.x, o.y, o.r + 16); ctx.fill(); ctx.fillStyle = '#ffe7a8'; circle(o.x, o.y, 4); ctx.fill() }
      return
    }
    const { x, y, w, h } = o
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(x + 6, y + 8, w, h)
    if (o.look === 'terraza') { ctx.fillStyle = '#7a2d3b'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#f3efe4'; for (let i = 0; i < 3; i++) { circle(x + 18 + i * 27, y + h / 2, 9); ctx.fill() } }
    else if (o.look === 'kiosco') { ctx.fillStyle = '#2f6b4f'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 6, y + 6, w - 12, 10) }
    else if (o.look === 'metro') { ctx.fillStyle = '#c8352b'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#1b2a6b'; ctx.fillRect(x + 8, y + 10, w - 16, h - 20); ctx.fillStyle = '#fff'; ctx.font = '900 20px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('METRO', x + w / 2, y + h / 2) }
    else if (o.look === 'muralla') { ctx.fillStyle = '#8c7a62'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#6e5f4b'; for (let i = 0; i < w; i += 28) ctx.fillRect(x + i, y - 8, 16, 10); ctx.fillStyle = '#a28f74'; ctx.fillRect(x, y + h / 2 - 2, w, 4) }
    else if (o.look === 'puerta') { ctx.fillStyle = '#c8352b'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 10, y + 10, w - 20, h - 20) }
    else if (o.look === 'bicis') { ctx.fillStyle = '#55505d'; ctx.fillRect(x, y + h / 2 - 2, w, 4); ctx.strokeStyle = accent; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { circle(x + 14 + i * 24, y + h / 2, 9); ctx.stroke() } }
    else { ctx.fillStyle = '#55505d'; ctx.fillRect(x, y, w, h) }
  }

  function zombiBody(e: Enemy, color: string, now: number) {
    const bob = reduced ? 0 : Math.sin(now / 160 + e.id) * 1.5
    shadow(e.x, e.y, e.r)
    ctx.fillStyle = e.flash > 0 ? '#ffffff' : color
    circle(e.x, e.y + bob, e.r); ctx.fill()
    // Arms forward, the classic zombi pose.
    ctx.strokeStyle = e.flash > 0 ? '#ffffff' : color; ctx.lineWidth = 4
    const a = Math.hypot(e.vx, e.vy) > 1 ? Math.atan2(e.vy, e.vx) : Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), arm = e.r * 1.45
    for (const side of [-1, 1]) { const bx = e.x - sa * side * e.r * 0.75, by = e.y + bob + ca * side * e.r * 0.75; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + ca * arm, by + sa * arm); ctx.stroke() }
    ctx.fillStyle = '#fff'; circle(e.x - e.r * 0.35, e.y + bob - e.r * 0.25, e.r * 0.28); ctx.fill(); circle(e.x + e.r * 0.35, e.y + bob - e.r * 0.25, e.r * 0.22); ctx.fill()
    ctx.fillStyle = '#111'; circle(e.x - e.r * 0.3, e.y + bob - e.r * 0.2, e.r * 0.11); ctx.fill(); circle(e.x + e.r * 0.38, e.y + bob - e.r * 0.2, e.r * 0.09); ctx.fill()
    ctx.strokeStyle = '#2d3b22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y + bob + e.r * 0.25, e.r * 0.3, 0.2, Math.PI - 0.2); ctx.stroke()
    return bob
  }

  function enemy(e: Enemy, g: Game, now: number) {
    const color = ZOMBI[e.id % ZOMBI.length]
    if (e.kind === 'boss') return boss(e, now)
    if (e.kind === 'patinete') { ctx.fillStyle = '#2b2733'; const a = Math.atan2(e.vy, e.vx); ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a); ctx.fillRect(-18, 8, 36, 5); ctx.fillStyle = '#ff5fa2'; ctx.fillRect(12, -10, 4, 20); ctx.restore() }
    if (e.kind === 'timbre') { ctx.strokeStyle = '#2b2733'; ctx.lineWidth = 3; const a = Math.atan2(e.vy, e.vx); circle(e.x + Math.cos(a) * 14, e.y + Math.sin(a) * 14 + 8, 8); ctx.stroke(); circle(e.x - Math.cos(a) * 14, e.y - Math.sin(a) * 14 + 8, 8); ctx.stroke() }
    if (e.kind === 'mochila') { ctx.fillStyle = '#c86b2b'; ctx.fillRect(e.x - e.r * 0.8, e.y - e.r * 1.25, e.r * 1.6, e.r * 0.9) }
    const bob = zombiBody(e, e.kind === 'taichi' ? '#cfe8c2' : color, now)
    const y = e.y + bob
    if (e.kind === 'selfi') { ctx.strokeStyle = '#d6d0dc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x + e.r, y); ctx.lineTo(e.x + e.r + 14, y - 18); ctx.stroke(); ctx.fillStyle = e.state === 'aim' ? '#ffffff' : '#2b2733'; ctx.fillRect(e.x + e.r + 10, y - 26, 9, 12) }
    if (e.kind === 'foto') { ctx.fillStyle = '#2b2733'; ctx.fillRect(e.x - 9, y + e.r * 0.4, 18, 11); ctx.fillStyle = '#6bd5ff'; circle(e.x, y + e.r * 0.4 + 5, 3.5); ctx.fill() }
    if (e.kind === 'prestame') { ctx.fillStyle = '#ffd23f'; ctx.font = '900 13px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e.state === 'flee' ? '€' : '?', e.x, y - e.r - 9) }
    if (e.kind === 'guia') { ctx.strokeStyle = '#d6d0dc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x + e.r, y); ctx.lineTo(e.x + e.r, y - 30); ctx.stroke(); ctx.fillStyle = g.city.palette.accent; ctx.beginPath(); ctx.moveTo(e.x + e.r, y - 30); ctx.lineTo(e.x + e.r + 16, y - 25); ctx.lineTo(e.x + e.r, y - 20); ctx.fill() }
    if (e.kind === 'excursion') { ctx.fillStyle = '#ffd23f'; ctx.fillRect(e.x - e.r * 0.8, y - e.r * 1.05, e.r * 1.6, e.r * 0.45) }
    if (e.kind === 'taichi') { ctx.fillStyle = '#2b2733'; ctx.fillRect(e.x - e.r * 0.8, y + e.r * 0.5, e.r * 1.6, 3) }
    if (e.kind === 'mochila' || e.hp < e.maxHp) if (e.maxHp > 40) { ctx.fillStyle = '#000'; ctx.fillRect(e.x - 16, y - e.r - 10, 32, 4); ctx.fillStyle = '#ff5fa2'; ctx.fillRect(e.x - 16, y - e.r - 10, 32 * Math.max(0, e.hp / e.maxHp), 4) }
  }

  function boss(e: Enemy, now: number) {
    if (e.state === 'segment') {
      shadow(e.x, e.y, e.r)
      ctx.fillStyle = e.flash > 0 ? '#fff' : (e.segment ?? 0) % 2 ? '#e8362b' : '#ffd23f'; circle(e.x, e.y, e.r); ctx.fill()
      ctx.fillStyle = '#7fbf5a'; circle(e.x, e.y + e.r * 0.8, 5); ctx.fill() // zombi legs under the paper
      return
    }
    if (e.boss === 'dragon') {
      shadow(e.x, e.y, e.r)
      const a = Math.atan2(e.vy, e.vx)
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a)
      ctx.fillStyle = e.flash > 0 ? '#fff' : '#e8362b'; ctx.beginPath(); ctx.ellipse(0, 0, e.r * 1.3, e.r, 0, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(e.r * 0.2, -e.r * 0.9, e.r * 0.5, e.r * 1.8)
      ctx.fillStyle = '#fff'; circle(e.r * 0.7, -e.r * 0.45, 8); ctx.fill(); circle(e.r * 0.7, e.r * 0.45, 8); ctx.fill()
      ctx.fillStyle = '#111'; circle(e.r * 0.8, -e.r * 0.45, 4); ctx.fill(); circle(e.r * 0.8, e.r * 0.45, 4); ctx.fill()
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e.r * 1.2, -6); ctx.quadraticCurveTo(e.r * 1.9, -e.r, e.r * 1.5, -e.r * 1.5); ctx.moveTo(e.r * 1.2, 6); ctx.quadraticCurveTo(e.r * 1.9, e.r, e.r * 1.5, e.r * 1.5); ctx.stroke()
      ctx.restore()
    } else if (e.boss === 'tapon') {
      shadow(e.x, e.y, e.r)
      const charging = e.state === 'charge', aiming = e.state === 'aim'
      if (aiming && e.aimX !== undefined && e.aimY !== undefined) { ctx.strokeStyle = 'rgba(255,74,61,.6)'; ctx.lineWidth = e.r * 1.4; ctx.beginPath(); ctx.moveTo(e.x, e.y); const a = Math.atan2(e.aimY - e.y, e.aimX - e.x); ctx.lineTo(e.x + Math.cos(a) * 520, e.y + Math.sin(a) * 520); ctx.stroke() }
      ctx.fillStyle = e.flash > 0 ? '#fff' : charging ? '#ff5f4a' : '#e0b030'; ctx.fillRect(e.x - e.r * 1.2, e.y - e.r * 0.7, e.r * 2.4, e.r * 1.4)
      ctx.fillStyle = '#9fd6ff'; ctx.fillRect(e.x - e.r * 0.5, e.y - e.r * 0.55, e.r, e.r * 1.1)
      ctx.fillStyle = '#86c06c'; circle(e.x, e.y, e.r * 0.36); ctx.fill()
      ctx.fillStyle = '#111'; for (const [dx, dy] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) ctx.fillRect(e.x + dx * e.r - 7, e.y + dy * e.r - 4, 14, 8)
      if (!reduced && Math.sin(now / 90) > 0.6) { ctx.fillStyle = '#ffd23f'; ctx.font = '900 16px Arial'; ctx.textAlign = 'center'; ctx.fillText('PIII!', e.x, e.y - e.r - 12) }
    } else {
      const bob = zombiBody(e, '#79b48a', now)
      if (e.boss === 'turista') { ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.ellipse(e.x, e.y + bob - e.r * 0.85, e.r * 1.1, e.r * 0.35, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#efe6cf'; ctx.fillRect(e.x - e.r * 0.9, e.y + bob + e.r * 0.3, e.r * 1.8, e.r * 0.8) }
      else { ctx.strokeStyle = '#d6d0dc'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e.x + e.r, e.y + bob); ctx.lineTo(e.x + e.r, e.y + bob - 56); ctx.stroke(); ctx.fillStyle = '#ff4a3d'; ctx.beginPath(); ctx.moveTo(e.x + e.r, e.y + bob - 56); ctx.lineTo(e.x + e.r + 30, e.y + bob - 46); ctx.lineTo(e.x + e.r, e.y + bob - 36); ctx.fill() }
    }
    // Health bar over the boss.
    ctx.fillStyle = '#000'; ctx.fillRect(e.x - 40, e.y - e.r - 24, 80, 7); ctx.fillStyle = '#ffd23f'; ctx.fillRect(e.x - 40, e.y - e.r - 24, 80 * Math.max(0, e.hp / e.maxHp), 7)
  }

  function mike(g: Game, now: number) {
    const m = g.mike, blink = m.invuln > 0 && !reduced && Math.floor(now / 70) % 2 === 0
    shadow(m.x, m.y, m.r + 2)
    if (blink) ctx.globalAlpha = 0.45
    ctx.fillStyle = '#f4f0e6'; circle(m.x, m.y + 6, m.r); ctx.fill()
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(m.x, m.y + 2, 9, 0.3, Math.PI - 0.3); ctx.stroke()
    const hr = 17, hx = m.x, hy = m.y - 14
    ctx.save(); circle(hx, hy, hr); ctx.clip()
    if (face.complete && face.naturalWidth) { ctx.save(); if (m.face < 0) { ctx.translate(hx * 2, 0); ctx.scale(-1, 1) } ctx.drawImage(face, hx - hr * 1.25, hy - hr * 1.2, hr * 2.5, hr * 2.5); ctx.restore() }
    else { ctx.fillStyle = '#d9a782'; ctx.fillRect(hx - hr, hy - hr, hr * 2, hr * 2); ctx.fillStyle = '#2b1d16'; ctx.fillRect(hx - hr, hy - hr, hr * 2, hr * 0.7) }
    ctx.restore()
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; circle(hx, hy, hr); ctx.stroke()
    ctx.globalAlpha = 1
    if (m.rooted > 0) { ctx.fillStyle = '#ffffff'; ctx.font = '900 14px Arial'; ctx.textAlign = 'center'; ctx.fillText('✦ POSANDO ✦', m.x, m.y - 40) }
  }

  function shot(kind: string, x: number, y: number, vx: number, vy: number, from: string, arc: number) {
    if (kind === 'billete') { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(vy, vx)); ctx.fillStyle = '#4fc26a'; ctx.fillRect(-9, -5, 18, 10); ctx.fillStyle = '#1d5a2c'; ctx.fillRect(-3, -3, 6, 6); ctx.restore(); return }
    if (kind === 'moneda') { ctx.fillStyle = '#ffd23f'; circle(x, y, 6); ctx.fill(); ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke(); return }
    if (kind === 'maletin') { const h = Math.sin(arc * Math.PI) * 50; shadow(x, y, 8); ctx.fillStyle = '#6b3f1f'; ctx.fillRect(x - 11, y - 8 - h, 22, 15); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 4, y - 11 - h, 8, 3); return }
    if (from === 'zombi') {
      if (kind === 'flash') { ctx.fillStyle = '#ffffff'; circle(x, y, 9); ctx.fill(); ctx.fillStyle = '#6bd5ff'; circle(x, y, 4); ctx.fill() }
      else if (kind === 'mapa') { ctx.fillStyle = '#efe6cf'; ctx.fillRect(x - 7, y - 6, 14, 12); ctx.fillStyle = '#ff5fa2'; ctx.fillRect(x - 1, y - 6, 2, 12) }
      else if (kind === 'claxon') { ctx.fillStyle = '#ffd23f'; circle(x, y, 7); ctx.fill(); ctx.fillRect(x + 4, y - 14, 3, 14) }
      else if (kind === 'banderin') { ctx.fillStyle = '#ff4a3d'; ctx.beginPath(); ctx.moveTo(x - 7, y - 7); ctx.lineTo(x + 9, y); ctx.lineTo(x - 7, y + 7); ctx.fill() }
      else { ctx.fillStyle = '#ff8a1f'; circle(x, y, 7); ctx.fill(); ctx.fillStyle = '#ffd23f'; circle(x, y, 3); ctx.fill() }
    }
  }

  function bubble(f: Fx, k: number) {
    const y = f.y - (reduced ? 0 : k * 18)
    ctx.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1
    ctx.font = f.big ? '400 26px Impact, "Arial Black", Arial' : '800 13px Arial'
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    const w = ctx.measureText(f.text ?? '').width + 14
    if (!f.big) { ctx.fillStyle = 'rgba(12,10,16,.82)'; ctx.fillRect(f.x - w / 2, y - 11, w, 22) }
    else { ctx.lineWidth = 5; ctx.strokeStyle = '#0b0910'; ctx.strokeText(f.text ?? '', f.x, y) }
    ctx.fillStyle = f.color; ctx.fillText(f.text ?? '', f.x, y)
    ctx.globalAlpha = 1
  }

  return { resize, consume, draw }
}
