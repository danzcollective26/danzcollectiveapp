import { TUNING, bouncerY, difficulty, keysLeft, moverAt, surface, type Game, type GameEvent, type Hazard } from './engine'
import { H, W } from './levels'
import { INK, dot, drawHero, line, type Pose } from './hero'
import { bottle, box, cat, fountain, gasMan, item, neighbour, pigeon, pot, rolling, slipper } from './cast'
import { DISPLAY, leaf, paint } from './scenery'

/** BUTANO · Canvas 2D renderer. The set is baked once; only what moves is drawn each frame. */
type Bit = { x: number; y: number; vx: number; vy: number; g: number; life: number; max: number; size: number; color: string; kind: 'dot' | 'shard' | 'ring' | 'drop' }
type Popup = { x: number; y: number; text: string; born: number; color: string; big: boolean }
type Bubble = { who: 'boss' | 'hero'; text: string; until: number }
const LIME = '#d9ff6b', AMBER = '#ffcf3f', PINK = '#ff5d9a', CREAM = '#fff7e8', SKY = '#7fe3ff'
const SHOUTS = { butanero: ['¡BUTANOOO!', '¡VA!', '¡AGUA VA!'], vecina: ['¡QUE SON LAS SIETE!', '¡SINVERGÜENZA!', '¡TOMA!'] }

export function createRenderer(canvas: HTMLCanvasElement, reduced: boolean) {
  const ctx = canvas.getContext('2d')!
  let scale = 1, set: HTMLCanvasElement | null = null, setFor = ''
  let shake = 0, flash = 0, flashColor = '#fff', beatAt = 0, heroLag = 0, shouts = 0, squash = 0
  const bits: Bit[] = [], popups: Popup[] = []
  let bubble: Bubble | null = null
  const leaves = Array.from({ length: reduced ? 0 : 9 }, (_, i) => ({ x: (i * 83) % W, y: (i * 131) % H, v: 13 + (i % 4) * 5, s: i * 1.3, c: ['#e79a3c', '#c9682f', '#f0be55'][i % 3] }))

  function resize(w: number, h: number) {
    // Two device pixels per CSS pixel are plenty here and keep modest phones smooth.
    const dpr = Math.min(2, window.devicePixelRatio || 1), fit = Math.min(w / W, h / H)
    canvas.style.width = `${Math.floor(W * fit)}px`; canvas.style.height = `${Math.floor(H * fit)}px`
    canvas.width = Math.max(1, Math.floor(W * fit * dpr)); canvas.height = Math.max(1, Math.floor(H * fit * dpr)); scale = canvas.width / W; set = null; stamps.clear()
  }
  function bake(g: Game) {
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height
    const b = c.getContext('2d')!; b.scale(scale, scale); paint(b, g.level); set = c; setFor = g.level.id
  }
  // Props that never change shape are drawn once and stamped: far cheaper than re-inking them.
  const stamps = new Map<string, HTMLCanvasElement>()
  const stamp = (key: string, half: number, x: number, y: number, rot: number, paintIt: (c: CanvasRenderingContext2D) => void) => {
    let c = stamps.get(key)
    if (!c) { c = document.createElement('canvas'); c.width = c.height = Math.ceil(half * 2 * scale); const k = c.getContext('2d')!; k.scale(scale, scale); k.translate(half, half); paintIt(k); stamps.set(key, c) }
    if (rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(c, -half, -half, half * 2, half * 2); ctx.restore() } else ctx.drawImage(c, x - half, y - half, half * 2, half * 2)
  }
  const burst = (x: number, y: number, n: number, colors: string[], speed: number, kind: Bit['kind'] = 'dot', g = 420) => {
    const many = reduced ? Math.ceil(n / 3) : n
    for (let i = 0; i < many; i++) { const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.8); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.45, g, life: 0, max: 0.4 + Math.random() * 0.45, size: 1.4 + Math.random() * 2.2, color: colors[i % colors.length], kind }) }
  }
  const ring = (x: number, y: number, size: number, color: string, max = 0.45) => bits.push({ x, y, vx: 0, vy: 0, g: 0, life: 0, max, size, color, kind: 'ring' })
  const say = (who: Bubble['who'], text: string, now: number, time = 1100) => { bubble = { who, text, until: now + time } }

  function event(e: GameEvent, g: Game, now: number) {
    const p = g.player
    switch (e.type) {
      case 'beat': beatAt = now; break
      case 'windup': { const lines = SHOUTS[g.level.boss.kind]; if (shouts % 3 === 0) say('boss', lines[(shouts / 3) % lines.length], now); shouts++; break }
      case 'jump': squash = -1; burst(p.x, p.y, 4, ['#fff6', '#fff9'], 30, 'dot', 60); break
      case 'land': squash = e.hard ? 2 : 1; burst(p.x, p.y, e.hard ? 12 : 5, ['#fff9', '#fff5'], e.hard ? 80 : 40, 'dot', 60); if (e.hard) { if (!reduced) shake = 0.25; say('hero', '¡AY!', now, 800) } break
      case 'bounce': ring(e.x, e.y, 26, CREAM); squash = -2; if (e.torn) popups.push({ x: e.x, y: e.y - 14, text: '¡RASH!', born: now, color: AMBER, big: false }); break
      case 'score': popups.push({ x: e.x, y: e.y, text: e.label, born: now, color: e.points >= 300 ? LIME : CREAM, big: e.points >= 300 }); break
      case 'hit': burst(p.x, p.y - 22, 16, [PINK, AMBER, CREAM], 130, 'shard'); if (!reduced) shake = 0.35; flash = 0.3; flashColor = '#ff3b5c'; if (e.by !== 'sueño') say('hero', ['¡TÍO!', '¡OYE!', '¡BUAH!'][g.hits % 3], now, 900); break
      case 'yawn': say('hero', 'ZZZ…', now, 1200); break
      case 'item': burst(e.x, e.y, 14, [AMBER, LIME, CREAM], 90); ring(e.x, e.y, 24, AMBER); break
      case 'unlock': flash = 0.25; flashColor = LIME; say('hero', '¡LAS TENGO TODAS!', now, 1600); break
      case 'water': burst(e.x, e.y - 34, 26, [SKY, '#eafcff'], 120, 'drop'); ring(p.x, p.y - 20, 46, SKY, 0.6); say('hero', '¡QUÉ FRESQUITA!', now, 1300); break
      case 'horns': ring(e.x, e.y, TUNING.hornsRadius, LIME, 0.55); ring(e.x, e.y, TUNING.hornsRadius * 0.7, PINK, 0.45); if (!reduced) shake = 0.35; flash = 0.22; flashColor = LIME; say('hero', '¡JAJAJAJA!', now, 1200); break
      case 'smash': burst(e.x, e.y, 11, e.kind === 'zapatilla' ? [PINK, CREAM] : e.kind === 'paloma' ? ['#93a0bd', CREAM] : ['#ff7f1f', '#ffb36b', '#e8ecf4'], 110, 'shard'); break
      case 'stomp': burst(e.x, e.y - 8, 9, ['#93a0bd', '#e6ebf6'], 80, 'shard', 160); squash = -1; break
      case 'clank': burst(e.x, e.y + 8, 5, ['#ffe9a8', '#fff'], 60); break
      case 'pot': if (e.state === 'rota') burst(e.x, e.y - 4, 12, ['#d96a46', '#5a3a2c', '#4da167'], 100, 'shard'); break
      case 'clear': for (let i = 0; i < 5; i++) burst(60 + i * 60, 120 + (i % 2) * 60, 14, [PINK, AMBER, LIME, SKY], 170, 'shard', 260); break
      default: break
    }
  }

  function bouncers(g: Game, t: number) {
    g.level.bouncers.forEach((b, i) => {
      const s = g.bouncers[i], y = bouncerY(g.level, i) + (s.squash > 0 ? Math.sin(s.squash * 9) * s.squash * 5 : 0), x0 = b.x - b.w / 2, out = s.uses <= 0
      ctx.save(); ctx.lineJoin = 'round'
      if (g.level.id === 'azotea') {
        // An old mattress someone left on the roof.
        const my = surface(g.level.floors[b.floor], b.x)
        box(ctx, x0, y + (out ? 7 : 0), b.w, my - y - (out ? 7 : 0), 4, '#e9eefb', 2); ctx.fillStyle = '#7f9fe0'; for (let x = x0 + 5; x < x0 + b.w - 4; x += 9) ctx.fillRect(x, y + (out ? 9 : 2), 3, my - y - (out ? 11 : 4))
        if (out) { line(ctx, [[b.x - 6, y + 6], [b.x - 2, y - 2], [b.x + 2, y + 6]], 2, '#8b93a8') } else for (const dx of [-14, 0, 14]) line(ctx, [[b.x + dx - 3, y - 5 - Math.sin(t * 5 + dx) * 1.5], [b.x + dx, y - 8 - Math.sin(t * 5 + dx) * 1.5], [b.x + dx + 3, y - 5 - Math.sin(t * 5 + dx) * 1.5]], 1.6, AMBER)
      } else {
        const drop = out ? 22 : 15, n = 6, w = b.w / n
        for (let k = 0; k < n; k++) { ctx.beginPath(); const a = x0 + k * w, bx = a + w; const tilt = out ? (k > 2 ? 10 : 0) : 0; ctx.moveTo(a, y + tilt); ctx.lineTo(bx, y + tilt); ctx.lineTo(bx, y + drop + tilt); ctx.quadraticCurveTo(a + w / 2, y + drop + 6 + tilt, a, y + drop + tilt); ctx.closePath(); ctx.fillStyle = k % 2 ? '#fff3df' : '#2fa39a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke() }
        line(ctx, [[x0 - 2, y], [x0 + b.w + 2, y]], 4.4, INK); line(ctx, [[x0 - 2, y], [x0 + b.w + 2, y]], 2, out ? '#9aa' : '#ffe9a8')
        if (!out) for (const dx of [-14, 0, 14]) { const j = reduced ? 0 : Math.sin(t * 5 + dx) * 1.5; line(ctx, [[b.x + dx - 3, y - 5 - j], [b.x + dx, y - 8 - j], [b.x + dx + 3, y - 5 - j]], 1.7, AMBER) }
      }
      ctx.restore()
    })
  }
  function movers(g: Game, t: number) {
    const cloth = ['#ff8fb8', '#ffe27a', '#8fd4ff', '#fff6ea', '#b9f07a']
    for (const m of g.level.movers) {
      const at = moverAt(g.level, m.id, g.levelTime), x0 = at.x - at.w / 2, sway = reduced ? 0 : Math.sin(t * 2.6 + m.id) * 2.4
      if (m.ay) { for (const dx of [-at.w / 2 + 5, at.w / 2 - 5]) { line(ctx, [[at.x + dx, m.y - m.ay - 42], [at.x + dx, at.y]], 1.8, '#1d3040') } } else { line(ctx, [[g.level.id === 'azotea' ? 138 : 108, at.y - 1], [g.level.id === 'azotea' ? 222 : 252, at.y - 1]], 1.8, '#e9f4f2') }
      for (let i = 0; i * 14 < at.w - 12; i++) { const cx = x0 + 6 + i * 14, h = 15 + ((i * 5 + m.id * 3) % 9); ctx.beginPath(); ctx.moveTo(cx, at.y + 5); ctx.lineTo(cx + 11, at.y + 5); ctx.lineTo(cx + 11 + sway, at.y + 5 + h); ctx.lineTo(cx + sway, at.y + 5 + h); ctx.closePath(); ctx.fillStyle = cloth[(i + m.id * 2) % 5]; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke() }
      box(ctx, x0, at.y, at.w, 7, 2.4, '#ffe9a8', 2); ctx.fillStyle = '#c99a5a'; ctx.fillRect(x0 + 2, at.y + 4, at.w - 4, 2); for (let x = x0 + 8; x < x0 + at.w - 4; x += 14) box(ctx, x, at.y + 3, 3, 6, 1, '#ff7f5a', 0.9)
    }
  }
  function goal(g: Game, t: number) {
    const go = g.level.goal, y = surface(g.level.floors[go.floor], go.x), locked = go.needsKeys && keysLeft(g) > 0, done = g.phase === 'clear'
    if (g.level.id === 'fachada') { const s = reduced ? 0 : Math.sin(t * 2) * 3; for (const f of [-1, 1]) { ctx.beginPath(); ctx.moveTo(go.x + f * 19, y - 60); ctx.quadraticCurveTo(go.x + f * (7 + s * 0.4), y - 36, go.x + f * (15 + s), y - 8); ctx.lineTo(go.x + f * 19, y - 8); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke() } }
    if (g.level.id === 'azotea') {
      const open = !locked; box(ctx, go.x - 17, y - 54, 34, 54, 1, open ? '#ffe29a' : '#2f6b58', 2); if (open) { box(ctx, go.x + 13, y - 54, 10, 54, 1, '#2f6b58', 1.6) } else { for (let i = 0; i < 4; i++) { const has = g.level.items.filter(it => it.kind === 'llave').length - keysLeft(g) > i; dot(ctx, go.x - 9 + i * 6, y - 60, 2.5, INK); dot(ctx, go.x - 9 + i * 6, y - 60, 1.6, has ? LIME : '#7a4b58') } ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.arc(go.x, y - 30, 5, Math.PI, 0); ctx.stroke(); ctx.strokeStyle = '#dfe5f2'; ctx.lineWidth = 1.6; ctx.stroke(); box(ctx, go.x - 7, y - 30, 14, 11, 2, AMBER, 1.7); dot(ctx, go.x, y - 25, 1.6, INK) }
    }
    if (!locked && !done) { const b = reduced ? 0 : Math.abs(Math.sin(t * 4)) * 6, ay = y - 82 - b; ctx.beginPath(); ctx.moveTo(go.x - 9, ay); ctx.lineTo(go.x + 9, ay); ctx.lineTo(go.x, ay + 11); ctx.closePath(); ctx.fillStyle = LIME; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke() }
  }
  function hazard(h: Hazard, t: number) {
    if (h.kind === 'bombona') {
      if (h.mode === 'ladder') { stamp('bottle', 15, h.x, h.y, Math.PI / 2 + Math.sin(t * 18) * 0.12, c => bottle(c, 0, 0, 0.96)) } else if (h.pending !== null) rolling(ctx, h.x, h.y, h.r, h.spin, true, t)
      else stamp('roll', 12, h.x, h.y, h.spin, c => rolling(c, 0, 0, h.r, 0, false, 0))
    } else if (h.kind === 'loca') stamp('bottle', 15, h.x, h.y - 1, h.spin, c => bottle(c, 0, 0, 0.96))
    else if (h.kind === 'zapatilla') {
      const u = Math.min(1, h.spin), tx = h.x0, ty = h.x1
      ctx.strokeStyle = `rgba(255,255,255,${0.35 + u * 0.5})`; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.ellipse(tx, ty - 1, 17 - u * 6, 5.4 - u * 1.6, 0, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = PINK; ctx.lineWidth = 1.8; ctx.stroke()
      const k = u < 0.74 ? 1.5 - u * 0.5 : 1.08; ctx.globalAlpha = u < 0.74 ? 0.75 : 1; ctx.save(); ctx.translate(h.x, h.y); ctx.scale(k, k); stamp('slipper', 14, 0, 0, u * 15, c => slipper(c, 0, 0, 0)); ctx.restore(); ctx.globalAlpha = 1
    } else {
      const away = h.mode === 'away', dir = away ? Math.sign(h.vx) || 1 : h.dir, f = Math.floor((away ? t * 24 : h.spin * 16) % 8)
      if (h.kind === 'paloma') stamp(`pal${away}${dir}${f}`, 24, h.x, h.y - 10, 0, c => pigeon(c, 0, 10, dir, f / 8 * 0.3927, away, f / 8 * 0.157))
      else stamp(`gato${dir}${f}`, 32, h.x, h.y - 14, 0, c => cat(c, 0, 14, dir, f / 8 * 0.4833, f * 0.2))
    }
  }

  function hero(g: Game, t: number, dt: number) {
    const p = g.player
    heroLag += (p.vx / TUNING.run - heroLag) * Math.min(1, dt * 8); squash *= Math.exp(-dt * 11)
    if (p.invuln > 0 && p.horns <= 0 && g.phase === 'play' && Math.floor(t * 16) % 2) return
    const air = p.floor === null && p.mover === null
    const pose: Pose = g.phase === 'clear' ? 'win' : g.phase === 'over' ? 'stun' : p.horns > 0 ? 'horns' : p.stun > 0 ? 'stun' : p.knock > 0 ? 'hurt' : p.ladder !== null ? 'climb' : air ? (p.vy < 40 ? 'jump' : 'fall') : Math.abs(p.vx) > 14 ? 'run' : g.sleep < 0.25 && p.still > 0.8 ? 'sleepy' : p.still > 5 ? 'horns' : 'idle'
    if (p.water > 0) { const end = p.water < 1.6 && Math.floor(t * 10) % 2; if (!end) { const gr = ctx.createRadialGradient(p.x, p.y - 20, 6, p.x, p.y - 20, 34); gr.addColorStop(0, 'rgba(127,227,255,.6)'); gr.addColorStop(1, 'rgba(127,227,255,0)'); ctx.fillStyle = gr; ctx.fillRect(p.x - 36, p.y - 56, 72, 72) } if (!reduced && Math.random() < 0.5) bits.push({ x: p.x + (Math.random() - 0.5) * 16, y: p.y - Math.random() * 38, vx: -p.vx * 0.3, vy: -20, g: 260, life: 0, max: 0.5, size: 1.7, color: SKY, kind: 'drop' }) }
    const s = reduced ? 0 : squash * 0.07
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1 + s, 1 - s)
    // His poses are quantised to a few frames and stamped, like a sprite sheet drawn on demand.
    const cycle = 2 / 5.2, n = pose === 'run' || pose === 'climb' ? 14 : pose === 'win' || pose === 'horns' ? 12 : pose === 'fall' ? 4 : pose === 'idle' ? 8 : 1
    const f = pose === 'run' ? Math.floor((p.stride % cycle) / cycle * n) : pose === 'climb' ? Math.floor((p.stride % (cycle / 0.9)) / (cycle / 0.9) * n) : Math.floor((t / (pose === 'fall' ? 0.2856 : pose === 'idle' ? 2.0944 : 1.3963)) % 1 * n)
    const lift = pose === 'jump' || pose === 'fall' ? Math.round(Math.max(-1, Math.min(1, -p.vy / 260)) * 3) / 3 : 0, lag = Math.round(Math.abs(heroLag) * 2) / 2, blinking = pose === 'idle' && t % 3.7 < 0.13
    stamp(`h${pose}${f}|${p.facing}|${lift}|${lag}|${blinking}`, 40, 0, -26, 0, c => drawHero(c, 0, 26, 0.5, {
      pose, facing: p.facing, lag, lift, blink: blinking, stride: pose === 'climb' ? f / n * cycle / 0.9 : f / n * cycle,
      t: f / n * (pose === 'fall' ? 0.2856 : pose === 'idle' ? 2.0944 : 1.3963),
    }))
    ctx.restore()
    if (p.stun > 0) for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; dot(ctx, p.x + Math.cos(a) * 13, p.y - 52 + Math.sin(a) * 4, 2.2, AMBER) }
  }

  function speech(g: Game, now: number) {
    if (!bubble || now > bubble.until) { bubble = null; return }
    const p = g.player, boss = g.level.boss, by = surface(g.level.floors[boss.floor], boss.x)
    const [x, y] = bubble.who === 'hero' ? [p.x, p.y - 58] : boss.kind === 'vecina' ? [g.bossX, 20] : [boss.x, by - 74]
    ctx.font = `11px ${DISPLAY}`; const w = ctx.measureText(bubble.text).width + 14, bx = Math.max(4, Math.min(W - w - 4, x - w / 2)), top = Math.max(3, y - 19)
    box(ctx, bx, top, w, 17, 6, '#fff', 1.8); const tip = Math.max(bx + 8, Math.min(bx + w - 8, x)); ctx.beginPath(); ctx.moveTo(tip - 4, top + 16); ctx.lineTo(tip, top + 23); ctx.lineTo(tip + 4, top + 16); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(tip - 4, top + 17); ctx.lineTo(tip, top + 23); ctx.lineTo(tip + 4, top + 17); ctx.stroke()
    ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(bubble.text, bx + w / 2, top + 9); ctx.textBaseline = 'alphabetic'
  }

  function draw(g: Game, now: number, dt: number) {
    const t = now / 1000, level = g.level
    if (!set || setFor !== level.id) bake(g)
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1
    shake = Math.max(0, shake - dt)
    const sx = shake ? (Math.random() - 0.5) * 14 * shake : 0, sy = shake ? (Math.random() - 0.5) * 14 * shake : 0
    if (shake) { ctx.fillStyle = INK; ctx.fillRect(0, 0, canvas.width, canvas.height) }
    ctx.drawImage(set!, Math.round(sx * scale), Math.round(sy * scale)); ctx.setTransform(scale, 0, 0, scale, sx * scale, sy * scale)
    const beat = reduced ? 0 : Math.max(0, 1 - (now - beatAt) / 1000 / (60 / difficulty(g.loop).bpm))
    goal(g, t)
    const f = level.fountain; fountain(ctx, f.x, surface(level.floors[f.floor], f.x), g.fountain, t, f.x > W / 2 ? 1 : -1)
    movers(g, t); bouncers(g, t)
    level.pots.forEach((q, i) => { const s = g.pots[i], ground = surface(level.floors[q.floor], q.x); box(ctx, q.x - 11, ground - q.lift + 5, 22, 3.6, 1, '#f1dcc0', 1.4); if (s.state !== 'rota') stamp('pot', 26, q.x, s.y, s.state === 'tiembla' ? Math.sin(t * 46) * 0.2 : 0, c => pot(c, 0, 0, 0)); if (s.state === 'tiembla' || s.state === 'cae') { ctx.fillStyle = 'rgba(20,8,24,.45)'; ctx.beginPath(); ctx.ellipse(q.x, ground, 11, 3, 0, 0, Math.PI * 2); ctx.fill() } })
    level.items.forEach((it, i) => { if (g.items[i]) return; const y = surface(level.floors[it.floor], it.x) - it.lift + (reduced ? 0 : Math.sin(t * 3 + i) * 2); stamp(it.kind, 20, it.x, y, 0, c => { const gl = c.createRadialGradient(0, 0, 2, 0, 0, 19); gl.addColorStop(0, 'rgba(255,240,160,.75)'); gl.addColorStop(1, 'rgba(255,240,160,0)'); c.fillStyle = gl; c.fillRect(-20, -20, 40, 40); item(c, it.kind, 0, 0, 1.05) }) })
    const b = level.boss, by = surface(level.floors[b.floor], b.x)
    if (b.kind === 'butanero') { for (const [dx, dy] of level.id === 'azotea' ? [[-18, -11]] : [[-24, -11], [-11, -11], [-18, -31]]) stamp('bottle', 15, b.x + dx, by + dy, 0, c => bottle(c, 0, 0, 0.96)); const f = g.windup ? Math.floor(t * 16) % 4 : Math.round(beat * 4), pose = g.windup ? 'w' : g.pose > 0 ? 't' : 'i'; stamp(`gas${pose}${f}`, 56, b.x + (level.id === 'azotea' ? 0 : 6), by - 44, 0, c => gasMan(c, 0, 44, { windup: g.windup, throwing: g.pose > 0, dir: 1, t: f * 0.06, pulse: f / 4 })) }
    else { ctx.save(); ctx.beginPath(); ctx.rect(69, 6, 222, 60); ctx.clip(); const f = g.windup ? Math.floor(t * 16) % 4 : 0, look = Math.round(Math.max(-1, Math.min(1, (g.player.x - g.bossX) / 80)) * 2) / 2, pose = g.windup ? 'w' : g.pose > 0 ? 't' : 'i'; stamp(`vec${pose}${f}|${look}`, 42, g.bossX, 41, 0, c => neighbour(c, 0, 24, { windup: g.windup, throwing: g.pose > 0, t: f * 0.055, look })); ctx.restore(); line(ctx, [[68, 66], [292, 66]], 4, '#e4efe9') }
    for (const h of g.hazards) if (h.kind !== 'zapatilla') hazard(h, t)
    // Which ladder a hissing cylinder is about to take.
    for (const h of g.hazards) if (h.pending !== null && (reduced || Math.floor(t * 10) % 2)) { const l = level.ladders[h.pending], y = surface(level.floors[l.upper], l.x) + 20; ctx.beginPath(); ctx.moveTo(l.x - 7, y); ctx.lineTo(l.x + 7, y); ctx.lineTo(l.x, y + 9); ctx.closePath(); ctx.fillStyle = '#ff3b5c'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke() }
    hero(g, t, dt)
    for (const h of g.hazards) if (h.kind === 'zapatilla') hazard(h, t)
    for (let i = bits.length - 1; i >= 0; i--) {
      const q = bits[i]; q.life += dt; if (q.life >= q.max) { bits.splice(i, 1); continue }
      const u = q.life / q.max; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; ctx.globalAlpha = 1 - u
      if (q.kind === 'ring') { ctx.strokeStyle = q.color; ctx.lineWidth = 6 * (1 - u) + 1; ctx.beginPath(); ctx.arc(q.x, q.y, q.size * (0.25 + 0.75 * Math.sqrt(u)), 0, Math.PI * 2); ctx.stroke() }
      else if (q.kind === 'shard') { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.life * 12 + q.size * 5); ctx.fillStyle = INK; ctx.fillRect(-q.size - 0.8, -q.size * 0.6 - 0.8, q.size * 2 + 1.6, q.size * 1.2 + 1.6); ctx.fillStyle = q.color; ctx.fillRect(-q.size, -q.size * 0.6, q.size * 2, q.size * 1.2); ctx.restore() }
      else dot(ctx, q.x, q.y, q.size * (q.kind === 'drop' ? 0.9 : 1 - u * 0.5), q.color)
    }
    ctx.globalAlpha = 1
    if (level.id !== 'patio') for (const l of leaves) { l.y += l.v * dt; l.x += Math.sin(t * 0.9 + l.s) * 11 * dt - 5 * dt; if (l.y > H + 8) { l.y = -8; l.x = Math.random() * W } if (l.x < -8) l.x = W + 6; ctx.globalAlpha = 0.72; stamp(l.c, 8, l.x, l.y, Math.sin(t * 1.4 + l.s) * 1.6, c => leaf(c, 0, 0, 0, l.c, 0.8)) } ctx.globalAlpha = 1
    ctx.textAlign = 'center'; ctx.lineJoin = 'round'
    for (let i = popups.length - 1; i >= 0; i--) {
      const u = popups[i], age = (now - u.born) / 1000; if (age > 1) { popups.splice(i, 1); continue }
      ctx.globalAlpha = age > 0.7 ? (1 - age) / 0.3 : 1; ctx.font = `${u.big ? 17 : 13}px ${DISPLAY}`; const x = Math.max(34, Math.min(W - 34, u.x)), y = Math.max(16, u.y - 20 * (1 - (1 - age) ** 3)); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(u.text, x, y); ctx.fillStyle = u.color; ctx.fillText(u.text, x, y)
    }
    ctx.globalAlpha = 1
    speech(g, now)
    if (flash > 0) { flash = Math.max(0, flash - dt); ctx.globalAlpha = flash * (reduced ? 0.5 : 1.1); ctx.fillStyle = flashColor; ctx.fillRect(-10, -10, W + 20, H + 20); ctx.globalAlpha = 1 }
    // Falling asleep: the edges close in.
    if (g.sleep < 0.28 && g.phase === 'play') { const k = (0.28 - g.sleep) / 0.28; const v = ctx.createRadialGradient(g.player.x, g.player.y - 20, 70, g.player.x, g.player.y - 20, 330); v.addColorStop(0, 'rgba(12,8,32,0)'); v.addColorStop(1, `rgba(12,8,32,${0.75 * k})`); ctx.fillStyle = v; ctx.fillRect(-10, -10, W + 20, H + 20) }
  }
  return { resize, draw, event }
}
