import { H, W, difficulty, surfaceY, type Game, type GameEvent, type Girder, type Hazard, type Ladder } from './engine'

/**
 * MONTAJE · Canvas 2D renderer, art direction A («escenario de noche»): a stage half built, silver
 * truss as platforms, warm work lights, an empty venue that fills with people as you climb.
 * Faces come from the approved TEKNO K.O. art; bodies, props and set are drawn here.
 */
const INK = '#0b0910', CREAM = '#f3efe4', LIME = '#d9ff6b', PINK = '#ff5fa2', CYAN = '#2fd3e0', AMBER = '#ffb627'
const TRUSS = '#c7cdd6', TRUSS_DARK = '#6f7886'
type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number }
type Popup = { x: number; y: number; text: string; born: number; color: string }

function image(src: string) { const img = new Image(); img.decoding = 'async'; img.src = src; return img }

export function createRenderer(canvas: HTMLCanvasElement, reduced: boolean) {
  const ctx = canvas.getContext('2d')!
  const face = image('/arcade/tekno-ko/luismisil-cara.webp')
  const boss = image('/arcade/tekno-ko/bauldozer.webp')
  let scale = 1, dpr = 1
  let backdrop: HTMLCanvasElement | null = null, backdropLevel = ''
  const particles: Particle[] = []
  const popups: Popup[] = []
  let shake = 0, flash = 0, lastBeat = 0, beatPulse = 0
  // Crowd: fixed seats, revealed as the player climbs (the venue fills while you build).
  const crowd = Array.from({ length: 70 }, (_, i) => ({ x: (i * 37.3) % W, row: i % 3, hue: [PINK, CYAN, LIME, AMBER, '#b28cff'][i % 5], phase: i * 0.7 }))

  function resize(boxW: number, boxH: number) {
    dpr = Math.min(2, window.devicePixelRatio || 1)
    scale = Math.min(boxW / W, boxH / H)
    canvas.style.width = `${Math.floor(W * scale)}px`; canvas.style.height = `${Math.floor(H * scale)}px`
    canvas.width = Math.floor(W * scale * dpr); canvas.height = Math.floor(H * scale * dpr)
    backdrop = null
  }

  function buildBackdrop(g: Game) {
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height
    const b = c.getContext('2d')!
    b.scale(scale * dpr, scale * dpr)
    const sky = b.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, '#120a1d'); sky.addColorStop(0.55, '#1d1030'); sky.addColorStop(1, '#2a1430')
    b.fillStyle = sky; b.fillRect(0, 0, W, H)
    // Back wall: an unlit LED screen and the venue's ceiling rig.
    b.fillStyle = '#0d0a14'; b.fillRect(28, 96, 184, 120)
    b.strokeStyle = '#2b2236'; b.lineWidth = 1
    for (let x = 30; x < 212; x += 6) { b.beginPath(); b.moveTo(x, 97); b.lineTo(x, 215); b.stroke() }
    for (let y = 98; y < 216; y += 6) { b.beginPath(); b.moveTo(29, y); b.lineTo(211, y); b.stroke() }
    b.font = '400 44px Impact, "Arial Black", sans-serif'; b.textAlign = 'center'; b.fillStyle = 'rgba(255,95,162,.07)'; b.fillText('DANZ', W / 2, 172)
    // Speaker stacks on both sides of the floor.
    for (const sx of [4, W - 30]) {
      for (let i = 0; i < 3; i++) {
        const y = H - 26 - i * 30
        b.fillStyle = '#121016'; b.fillRect(sx, y - 26, 26, 28); b.strokeStyle = '#2e2836'; b.strokeRect(sx + .5, y - 25.5, 25, 27)
        b.fillStyle = '#060508'; b.beginPath(); b.arc(sx + 13, y - 11, 8, 0, Math.PI * 2); b.fill()
        b.strokeStyle = '#3a3344'; b.beginPath(); b.arc(sx + 13, y - 11, 4, 0, Math.PI * 2); b.stroke()
      }
    }
    // Girders and ladders never move: bake them.
    for (const l of g.level.ladders) drawLadder(b, g, l)
    for (const gd of g.level.girders) drawGirder(b, gd, gd.id === g.level.booth && g.level.goal >= 0)
    drawBooth(b, g)
    drawBox(b, g)
    backdrop = c; backdropLevel = g.level.id
  }

  function drawGirder(b: CanvasRenderingContext2D, gd: Girder, booth: boolean) {
    const depth = booth ? 5 : 7
    const at = (x: number) => surfaceY(gd, x)
    b.save()
    b.lineCap = 'round'
    // Shadow under the truss.
    b.fillStyle = 'rgba(0,0,0,.35)'
    b.beginPath(); b.moveTo(gd.x0, at(gd.x0) + depth + 1); b.lineTo(gd.x1, at(gd.x1) + depth + 1); b.lineTo(gd.x1, at(gd.x1) + depth + 4); b.lineTo(gd.x0, at(gd.x0) + depth + 4); b.fill()
    // Lattice.
    b.strokeStyle = TRUSS_DARK; b.lineWidth = 1
    b.beginPath()
    let up = true
    for (let x = gd.x0; x <= gd.x1 - 6; x += 6) { const nx = x + 6; b.moveTo(x, at(x) + (up ? 0.8 : depth)); b.lineTo(nx, at(nx) + (up ? depth : 0.8)); up = !up }
    b.stroke()
    // Rails.
    b.strokeStyle = TRUSS; b.lineWidth = 1.8
    b.beginPath(); b.moveTo(gd.x0, at(gd.x0) + 0.6); b.lineTo(gd.x1, at(gd.x1) + 0.6); b.stroke()
    b.strokeStyle = '#9aa3b0'; b.lineWidth = 1.4
    b.beginPath(); b.moveTo(gd.x0, at(gd.x0) + depth); b.lineTo(gd.x1, at(gd.x1) + depth); b.stroke()
    // End plates and couplers every 48 px.
    b.fillStyle = '#8a93a0'
    for (let x = gd.x0; x <= gd.x1; x += 48) b.fillRect(x - 1, at(x) - 0.5, 2, depth + 1.5)
    b.fillRect(gd.x1 - 2, at(gd.x1) - 0.5, 2, depth + 1.5)
    // Highlight on the walking edge.
    b.strokeStyle = 'rgba(255,255,255,.55)'; b.lineWidth = 0.6
    b.beginPath(); b.moveTo(gd.x0, at(gd.x0)); b.lineTo(gd.x1, at(gd.x1)); b.stroke()
    // A warm work light hanging under each long truss.
    if (!booth && gd.x1 - gd.x0 > 150) {
      const lx = (gd.x0 + gd.x1) / 2 + (gd.id % 2 ? 30 : -30), ly = at(lx) + depth
      b.strokeStyle = '#555'; b.lineWidth = 0.6; b.beginPath(); b.moveTo(lx, ly); b.lineTo(lx, ly + 4); b.stroke()
      b.fillStyle = '#2a2a2e'; b.fillRect(lx - 3, ly + 4, 6, 3)
      const glow = b.createRadialGradient(lx, ly + 8, 0, lx, ly + 8, 26)
      glow.addColorStop(0, 'rgba(255,190,110,.32)'); glow.addColorStop(1, 'rgba(255,190,110,0)')
      b.fillStyle = glow; b.beginPath(); b.moveTo(lx - 3, ly + 7); b.lineTo(lx + 3, ly + 7); b.lineTo(lx + 22, ly + 40); b.lineTo(lx - 22, ly + 40); b.fill()
    }
    b.restore()
  }

  function drawLadder(b: CanvasRenderingContext2D, g: Game, l: Ladder) {
    const low = g.level.girders[l.lower], up = g.level.girders[l.upper]
    const bottom = surfaceY(low, l.x), top = surfaceY(up, l.x) + 3
    const gapA = bottom - (bottom - top) * 0.42, gapB = top + (bottom - top) * 0.25
    b.save()
    b.strokeStyle = l.broken ? '#b9a98a' : '#e7d36a'; b.lineWidth = 1.3
    for (const dx of [-4, 4]) {
      b.beginPath()
      if (l.broken) { b.moveTo(l.x + dx, bottom); b.lineTo(l.x + dx, gapA); b.moveTo(l.x + dx, gapB); b.lineTo(l.x + dx, top) }
      else { b.moveTo(l.x + dx, bottom); b.lineTo(l.x + dx, top) }
      b.stroke()
    }
    b.strokeStyle = l.broken ? '#8f826c' : '#c9b552'; b.lineWidth = 1
    for (let y = bottom - 4; y > top; y -= 5) {
      if (l.broken && y < gapA && y > gapB) continue
      b.beginPath(); b.moveTo(l.x - 4, y); b.lineTo(l.x + 4, y); b.stroke()
    }
    if (l.broken) { b.fillStyle = '#ff5f5f'; b.font = '700 5px system-ui, sans-serif'; b.textAlign = 'center'; b.fillText('✕', l.x, (gapA + gapB) / 2 + 2) }
    b.restore()
  }

  /** The DJ booth: the goal on climbing screens; on LA CABINA it sits beside BAULDOZER, switched off. */
  function boothX(g: Game) { return g.level.goal >= 0 ? 120 : 148 }
  function drawBooth(b: CanvasRenderingContext2D, g: Game) {
    const gd = g.level.girders[g.level.booth], cx = boothX(g), y = surfaceY(gd, cx), w = 44
    b.save()
    b.fillStyle = '#17121f'; b.fillRect(cx - w / 2, y - 14, w, 14)
    b.strokeStyle = g.level.goal >= 0 ? PINK : '#4a3a52'; b.lineWidth = 0.8; b.strokeRect(cx - w / 2 + 0.5, y - 13.5, w - 1, 13)
    for (const dx of [-12, 12]) { b.fillStyle = '#0a0a0d'; b.beginPath(); b.arc(cx + dx, y - 15, 5, 0, Math.PI * 2); b.fill(); b.strokeStyle = '#555'; b.stroke() }
    b.fillStyle = '#2a2433'; b.fillRect(cx - 3, y - 18, 6, 4)
    if (g.level.goal >= 0) { b.font = '400 11px Impact, "Arial Black", sans-serif'; b.textAlign = 'center'; b.shadowColor = PINK; b.shadowBlur = 8; b.fillStyle = PINK; b.fillText('DANZ', cx, y - 22); b.shadowBlur = 0 }
    b.restore()
  }

  /** LA CABINA: one letter of the rig's sign lights up per plugged socket; the fifth switches it all on. */
  function drawSign(g: Game) {
    if (g.level.goal >= 0) return
    const done = g.sockets.filter(Boolean).length, all = done === g.sockets.length
    const y = surfaceY(g.level.girders[g.level.booth], 120) - 46
    ctx.save(); ctx.font = '400 30px Impact, "Arial Black", sans-serif'; ctx.textAlign = 'center'
    const letters = ['D', 'A', 'N', 'Z']
    letters.forEach((ch, i) => {
      const x = 120 + (i - 1.5) * 24, on = done > i
      ctx.shadowColor = PINK; ctx.shadowBlur = on ? (all && !reduced ? 10 + beatPulse * 10 : 8) : 0
      ctx.fillStyle = on ? PINK : '#2a1f30'; ctx.fillText(ch, x, y)
      ctx.shadowBlur = 0; ctx.strokeStyle = on ? '#ffd1e6' : '#3d3045'; ctx.lineWidth = 0.6; ctx.strokeText(ch, x, y)
    })
    ctx.restore()
  }

  function drawSockets(g: Game, t: number) {
    g.level.sockets.forEach((sock, i) => {
      const gd = g.level.girders[sock.girder], y = surfaceY(gd, sock.x), on = g.sockets[i]
      ctx.save(); ctx.translate(sock.x, y)
      ctx.fillStyle = '#2b2f38'; ctx.fillRect(-4, -9, 8, 9); ctx.strokeStyle = on ? LIME : AMBER; ctx.lineWidth = 0.8; ctx.strokeRect(-3.6, -8.6, 7.2, 8.2)
      ctx.fillStyle = INK; ctx.fillRect(-2, -6, 1.2, 2); ctx.fillRect(0.8, -6, 1.2, 2)
      if (on) { ctx.fillStyle = '#111'; ctx.fillRect(-2.6, -7, 5.2, 4); ctx.strokeStyle = '#111'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -3); ctx.quadraticCurveTo(6, 4, 10, -1); ctx.stroke(); ctx.fillStyle = LIME; ctx.beginPath(); ctx.arc(0, -10.5, 1.2, 0, Math.PI * 2); ctx.fill() }
      else {
        // A loose cable lies next to it, plug up, bobbing so it reads as "pick me".
        const bob = reduced ? 0 : Math.sin(t * 4 + i) * 1
        ctx.strokeStyle = '#111'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(10, 0); ctx.quadraticCurveTo(8, -6, 6, -9 + bob); ctx.stroke()
        ctx.fillStyle = AMBER; ctx.fillRect(4.6, -12 + bob, 3, 3)
      }
      ctx.restore()
    })
  }

  function drawLight(g: Game, h: Hazard, t: number) {
    const floor = g.level.girders[h.land ?? 0], fy = surfaceY(floor, h.x)
    if (h.hop > 0) {
      // Shadow on the floor below, growing as the fall gets close.
      const k = 1 - Math.min(1, h.hop / 0.9)
      ctx.fillStyle = `rgba(0,0,0,${0.25 + 0.45 * k})`; ctx.beginPath(); ctx.ellipse(h.x, fy - 0.5, 5 + 4 * k, 1.8, 0, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = `rgba(255,95,95,${0.4 + 0.5 * k})`; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.ellipse(h.x, fy - 0.5, 8, 2.6, 0, 0, Math.PI * 2); ctx.stroke()
    }
    ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(reduced ? 0 : h.spin)
    ctx.fillStyle = '#2a2a2e'; ctx.fillRect(-4, -3, 8, 5)
    ctx.fillStyle = h.hop > 0 && Math.floor(t * 14) % 2 ? '#fff2c2' : '#ffbe6e'; ctx.fillRect(-3, 2, 6, 1.6)
    ctx.restore()
  }

  function drawBox(b: CanvasRenderingContext2D, g: Game) {
    const gd = g.level.girders[0], x0 = g.level.box.x0 + 1, y = surfaceY(gd, 9)
    b.save()
    b.fillStyle = '#3b3f48'; b.fillRect(x0, y - 22, 16, 22)
    b.strokeStyle = '#596071'; b.strokeRect(x0 + .5, y - 21.5, 15, 21)
    b.fillStyle = AMBER; b.beginPath(); b.moveTo(x0 + 8, y - 18); b.lineTo(x0 + 13, y - 10); b.lineTo(x0 + 3, y - 10); b.closePath(); b.fill()
    b.fillStyle = INK; b.font = '700 6px system-ui, sans-serif'; b.textAlign = 'center'; b.fillText('⚡', x0 + 8, y - 11)
    b.restore()
  }

  function drawCrowd(g: Game, t: number) {
    const reveal = Math.min(1, g.best.girder / 5 + g.loop * 0.2)
    const count = Math.floor(crowd.length * (0.15 + 0.85 * reveal))
    for (let i = 0; i < count; i++) {
      const c = crowd[i], bounce = reduced ? 0 : Math.max(0, Math.sin(t * 6 + c.phase)) * 1.6 * beatPulse
      const y = H - 3 - c.row * 4 - bounce
      ctx.fillStyle = '#07060a'; ctx.beginPath(); ctx.arc(c.x, y, 3.3, 0, Math.PI * 2); ctx.fill()
      ctx.fillRect(c.x - 4, y + 2, 8, 6)
      if (i % 4 === 0) { ctx.fillStyle = c.hue; ctx.globalAlpha = 0.5; ctx.fillRect(c.x - 0.5, y - 7 - bounce, 1, 3); ctx.globalAlpha = 1 }
    }
  }

  function drawBeams(t: number, g: Game) {
    const strength = reduced ? 0.05 : 0.04 + beatPulse * 0.08
    const colors = [PINK, CYAN, LIME]
    for (let i = 0; i < 3; i++) {
      const x = 40 + i * 80, sway = reduced ? 0 : Math.sin(t * 0.6 + i * 2) * 40
      const grad = ctx.createLinearGradient(x, 0, x + sway, H)
      grad.addColorStop(0, colors[(i + g.loop) % 3]); grad.addColorStop(1, 'transparent')
      ctx.globalAlpha = strength; ctx.fillStyle = grad
      ctx.beginPath(); ctx.moveTo(x - 2, 0); ctx.lineTo(x + 2, 0); ctx.lineTo(x + sway + 30, H); ctx.lineTo(x + sway - 30, H); ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  function drawBoss(g: Game, t: number) {
    const gd = g.level.girders[g.level.boss.girder], x = g.level.boss.x, y = surfaceY(gd, x)
    // His stack of flight cases.
    if (g.level.boss.mode === 'throw') for (const [cx, cy] of [[-15, -5], [-15, -15], [-15, -25]]) drawCaseShape(x + cx, y + cy, 0, 5, false)
    const stomp = g.level.boss.mode === 'stomp'
    const lean = stomp ? 0 : g.windup ? -0.16 : g.bossPose > 0 ? 0.2 : 0
    const bob = reduced ? 0 : beatPulse * 1.2
    const lift = stomp && !reduced ? (g.windup ? -4 : g.bossPose > 0 ? 2 : 0) : 0
    ctx.save(); ctx.translate(x, y + lift); ctx.rotate(lean)
    if (boss.complete && boss.naturalWidth) { const h = 44, w = h * boss.naturalWidth / boss.naturalHeight; ctx.drawImage(boss, -w / 2, -h - bob, w, h + bob) }
    else { ctx.fillStyle = '#e8e23b'; ctx.fillRect(-7, -40, 14, 36) }
    ctx.restore()
    if (g.windup) { ctx.fillStyle = AMBER; ctx.font = '400 8px Impact, "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(stomp ? '¡PUM!' : '¡VA!', x + 10, y - 48 - (reduced ? 0 : Math.sin(t * 20))) }
  }

  function drawCaseShape(x: number, y: number, spin: number, r: number, glow: boolean) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(spin)
    if (glow) { ctx.shadowColor = LIME; ctx.shadowBlur = 8 }
    const s = r * 2 - 0.4
    ctx.fillStyle = '#26252c'; roundRect(-s / 2, -s / 2, s, s, 1.6); ctx.fill()
    ctx.shadowBlur = 0
    ctx.strokeStyle = glow ? LIME : '#aeb6c2'; ctx.lineWidth = glow ? 1.4 : 0.9; roundRect(-s / 2 + 0.4, -s / 2 + 0.4, s - 0.8, s - 0.8, 1.4); ctx.stroke()
    ctx.fillStyle = '#d8dde4'
    for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) ctx.fillRect(cx * s / 2 - (cx > 0 ? 2.2 : 0), cy * s / 2 - (cy > 0 ? 2.2 : 0), 2.2, 2.2)
    ctx.fillStyle = '#8b92a0'; ctx.fillRect(-2, -0.5, 4, 1)
    ctx.restore()
  }

  function roundRect(x: number, y: number, w: number, h: number, r: number) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h) }

  function drawSpool(h: Hazard) {
    ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.spin)
    ctx.fillStyle = '#9a6633'; ctx.beginPath(); ctx.arc(0, 0, h.r, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#ff7a2f'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, 0, h.r - 1.9, 0, Math.PI * 2); ctx.stroke()
    ctx.strokeStyle = '#5b3a1a'; ctx.lineWidth = 0.8
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (h.r - 3), Math.sin(a) * (h.r - 3)); ctx.stroke() }
    ctx.fillStyle = '#2b1b0c'; ctx.beginPath(); ctx.arc(0, 0, 1.2, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }

  function drawSpark(h: Hazard, t: number) {
    const j = reduced ? 0 : 1
    ctx.save(); ctx.translate(h.x, h.y)
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 10); glow.addColorStop(0, 'rgba(47,211,224,.65)'); glow.addColorStop(1, 'rgba(47,211,224,0)')
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#fffbd0'; ctx.lineWidth = 1.1; ctx.beginPath()
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 7 * j, r = 4 + Math.sin(t * 31 + i) * 1.5 * j; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) }
    ctx.closePath(); ctx.stroke()
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, Math.PI * 2); ctx.fill()
    // Two eyes, so it reads as a little critter and not a bullet.
    ctx.fillStyle = INK; ctx.fillRect(-1.8, -1, 1, 1.2); ctx.fillRect(0.8, -1, 1, 1.2)
    ctx.restore()
  }

  function drawWrenchIcon(x: number, y: number, rot: number, glow: boolean) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot)
    if (glow) { ctx.shadowColor = AMBER; ctx.shadowBlur = 6 }
    ctx.fillStyle = '#e4e8ee'; ctx.fillRect(-1, -6, 2, 9)
    ctx.beginPath(); ctx.arc(0, -6.5, 2.8, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#1a1520'; ctx.fillRect(-0.9, -9.6, 1.8, 2.4)
    ctx.fillStyle = PINK; ctx.fillRect(-1.3, 0.5, 2.6, 3.5)
    ctx.restore()
  }

  function drawPlayer(g: Game, t: number, dying: number) {
    const p = g.player, f = p.facing
    ctx.save(); ctx.translate(p.x, p.y)
    if (dying >= 0) { ctx.rotate(reduced ? 0 : Math.min(1, dying * 2) * Math.PI * 0.5 * -f); ctx.globalAlpha = Math.floor(dying * 10) % 2 ? 0.5 : 1 }
    const stride = p.girder !== null && p.vx ? Math.sin(p.walk * 18) : 0
    const air = p.girder === null && p.ladder === null
    // Squash and stretch on jumps and landings (off with reduced motion).
    const sy = reduced || !air ? 1 : p.vy < 0 ? 1.08 : 0.96
    ctx.scale(1, sy)
    const climbing = p.ladder !== null
    // Legs: black trousers, white trainers with pink.
    ctx.fillStyle = '#0d0d10'
    const legA = climbing ? Math.sin(p.walk * 14) * 2 : stride * 2.4, legB = -legA
    ctx.fillRect(-2.6 + (climbing ? 0 : legA * 0.5), -6, 2.2, 6 + (air ? -1 : 0))
    ctx.fillRect(0.4 + (climbing ? 0 : legB * 0.5), -6, 2.2, 6 + (air ? 1 : 0))
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-3.2 + (climbing ? 0 : legA * 0.5), -1.2, 3, 1.4); ctx.fillRect(0.2 + (climbing ? 0 : legB * 0.5), -1.2, 3, 1.4)
    ctx.fillStyle = PINK; ctx.fillRect(-2.4 + (climbing ? 0 : legA * 0.5), -1.2, 1, 0.8); ctx.fillRect(1 + (climbing ? 0 : legB * 0.5), -1.2, 1, 0.8)
    // Trainers with boosters: pink fire under him while airborne.
    if (air && !reduced) { ctx.fillStyle = PINK; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.moveTo(-2.5, 0.4); ctx.lineTo(-1, 3 + Math.sin(t * 40)); ctx.lineTo(0.5, 0.4); ctx.moveTo(0.5, 0.4); ctx.lineTo(2, 3 + Math.cos(t * 40)); ctx.lineTo(3.5, 0.4); ctx.fill(); ctx.globalAlpha = dying >= 0 ? 0.5 : 1 }
    // Torso: black jumper with the white diamond, white collar.
    ctx.fillStyle = '#121216'; roundRect(-3.6, -12.6, 7.2, 7, 1.2); ctx.fill()
    ctx.fillStyle = '#f5f5f5'; ctx.beginPath(); ctx.moveTo(0, -11.6); ctx.lineTo(2, -9.2); ctx.lineTo(0, -6.8); ctx.lineTo(-2, -9.2); ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#e9e9ef'; ctx.fillRect(-3.6, -6.3, 7.2, 0.9)
    // Arms.
    ctx.fillStyle = '#121216'
    const armSwing = climbing ? Math.sin(p.walk * 14) * 3 : stride * 1.6
    ctx.fillRect(-4.8, -12 + (climbing ? armSwing - 2 : 0), 1.6, 5); ctx.fillRect(3.2, -12 - (climbing ? armSwing + 2 : 0), 1.6, 5)
    ctx.fillStyle = '#d8a27c'; ctx.fillRect(-4.8, -7.4 + (climbing ? armSwing - 2 : 0), 1.6, 1.4); ctx.fillRect(3.2, -7.4 - (climbing ? armSwing + 2 : 0), 1.6, 1.4)
    // Wrench up and down.
    if (p.wrench > 0) {
      const blink = p.wrench < 2 && Math.floor(t * 8) % 2
      if (!blink) drawWrenchIcon(f * 6, -10, f * (Math.sin(t * 16) > 0 ? 0.2 : 1.4), true)
    }
    // Head: the approved face, cropped round.
    const hx = 0, hy = -16.4, hr = 4.6
    ctx.save(); ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.clip()
    if (face.complete && face.naturalWidth) {
      const s = hr * 2.5
      ctx.translate(hx, hy); if (f < 0) ctx.scale(-1, 1)
      ctx.drawImage(face, -s / 2, -s / 2 + 0.6, s, s)
    } else { ctx.fillStyle = '#d8a27c'; ctx.fillRect(hx - hr, hy - hr, hr * 2, hr * 2) }
    ctx.restore()
    ctx.strokeStyle = INK; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.stroke()
    ctx.restore()
  }

  function drawGhost(samples: number[] | null, t: number) {
    if (!samples || samples.length < 2) return
    const i = Math.min(samples.length / 2 - 1, Math.floor(t * 10))
    const x = samples[i * 2], y = samples[i * 2 + 1]
    ctx.save(); ctx.globalAlpha = 0.28; ctx.fillStyle = CYAN
    roundRect(x - 3.5, y - 13, 7, 13, 2); ctx.fill(); ctx.beginPath(); ctx.arc(x, y - 16.4, 4, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }

  function burst(x: number, y: number, colors: string[], n: number, speed: number) {
    if (reduced) n = Math.ceil(n / 3)
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.4 + Math.random() * 0.8)
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * 0.3, life: 0, max: 0.5 + Math.random() * 0.5, color: colors[i % colors.length], size: 1 + Math.random() * 1.4 })
    }
  }

  function event(e: GameEvent, g: Game, now: number) {
    const p = g.player
    switch (e.type) {
      case 'beat': lastBeat = now; break
      case 'land': burst(p.x, p.y, ['#8a8494', '#5c5866'], 4, 22); break
      case 'score': popups.push({ x: e.x, y: e.y, text: e.label, born: now, color: e.label.startsWith('PUERTAS') ? LIME : CREAM }); break
      case 'near': popups.push({ x: e.x, y: e.y - 26, text: '¡ROZANDO!', born: now, color: PINK }); break
      case 'zap': burst(e.x, e.y, [CYAN, '#fffbd0', AMBER], 14, 50); flash = Math.max(flash, 0.25); break
      case 'smash': burst(e.x, e.y, ['#d8dde4', AMBER, '#26252c'], 12, 60); if (!reduced) shake = Math.max(shake, 0.12); break
      case 'die': burst(p.x, p.y - 8, [PINK, CREAM], 18, 60); if (!reduced) shake = 0.35; flash = 0.45; break
      case 'clear': for (let i = 0; i < 4; i++) burst(80 + i * 30, 30, [PINK, CYAN, LIME, AMBER], 18, 70); break
      case 'drop': burst(p.x, p.y, [PINK, LIME], 40, 120); if (!reduced) shake = 0.3; flash = 0.35; popups.push({ x: p.x, y: p.y - 30, text: '¡PICADO!', born: now, color: LIME }); break
      case 'stomp': if (!reduced) shake = Math.max(shake, 0.12); { const gd = g.level.girders[g.level.boss.girder]; burst(g.level.boss.x, surfaceY(gd, g.level.boss.x), ['#8a8494', '#5c5866'], 8, 30) } break
      case 'crash': burst(e.x, e.y - 2, ['#fff2c2', AMBER, '#2a2a2e'], 14, 55); break
      case 'plug': popups.push({ x: p.x, y: p.y - 30, text: e.done === e.total ? '¡LUZ!' : `TOMA ${e.done}/${e.total}`, born: now, color: LIME }); burst(p.x, p.y - 6, [LIME, CYAN], 10, 40); if (e.done === e.total) flash = 0.5; break
      case 'pickup': popups.push({ x: p.x, y: p.y - 26, text: 'LLAVE DE CARRACA', born: now, color: AMBER }); break
      case 'life': popups.push({ x: p.x, y: p.y - 34, text: '+1 VIDA', born: now, color: LIME }); break
      default: break
    }
  }

  function draw(g: Game, now: number, dt: number, ghost: number[] | null) {
    const t = now / 1000
    if (!backdrop || backdrop.width !== canvas.width || backdropLevel !== g.level.id) buildBackdrop(g)
    const beatLen = 60 / difficulty(g.loop).bpm
    beatPulse = Math.max(0, 1 - (now - lastBeat) / 1000 / (beatLen * 0.8))
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    let sx = 0, sy = 0
    if (shake > 0) { shake = Math.max(0, shake - dt); sx = (Math.random() - 0.5) * 6 * shake; sy = (Math.random() - 0.5) * 6 * shake }
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, sx * scale * dpr, sy * scale * dpr)
    ctx.drawImage(backdrop!, 0, 0, W, H)
    drawBeams(t, g)
    drawCrowd(g, t)
    // The DANZ sign on the booth pulses on the beat.
    if (!reduced && beatPulse > 0 && g.level.goal >= 0) { const by = surfaceY(g.level.girders[g.level.goal], 120); ctx.globalAlpha = beatPulse * 0.4; ctx.fillStyle = PINK; ctx.beginPath(); ctx.ellipse(120, by - 26, 26, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1 }
    drawSign(g)
    drawSockets(g, t)
    for (const w of g.wrenches) if (!w.taken) { const gd = g.level.girders[w.girder]; drawWrenchIcon(w.x, surfaceY(gd, w.x) - w.lift + (reduced ? 0 : Math.sin(t * 3) * 1.5), 0.5, true) }
    drawBoss(g, t)
    if (ghost && g.phase === 'play' && g.loop === 0 && g.stage === 0) drawGhost(ghost, g.time)
    for (const h of g.hazards) {
      if (h.kind === 'case') drawCaseShape(h.x, h.y, h.spin, h.r, h.pending !== null && (reduced || Math.floor(t * 12) % 2 === 0))
      else if (h.kind === 'spool') drawSpool(h)
      else if (h.kind === 'light') drawLight(g, h, t)
      else drawSpark(h, t)
    }
    drawPlayer(g, t, g.phase === 'dying' ? g.time - g.phaseAt : -1)
    // Particles and popups.
    for (let i = particles.length - 1; i >= 0; i--) {
      const q = particles[i]; q.life += dt
      if (q.life >= q.max) { particles.splice(i, 1); continue }
      q.vy += 160 * dt; q.x += q.vx * dt; q.y += q.vy * dt
      ctx.globalAlpha = 1 - q.life / q.max; ctx.fillStyle = q.color; ctx.fillRect(q.x, q.y, q.size, q.size)
    }
    ctx.globalAlpha = 1
    ctx.textAlign = 'center'
    for (let i = popups.length - 1; i >= 0; i--) {
      const u = popups[i], age = (now - u.born) / 1000
      if (age > 1.1) { popups.splice(i, 1); continue }
      ctx.globalAlpha = 1 - Math.max(0, age - 0.6) / 0.5
      ctx.font = '400 8px Impact, "Arial Black", sans-serif'
      ctx.lineWidth = 2.4; ctx.strokeStyle = INK; ctx.strokeText(u.text, Math.min(W - 30, Math.max(30, u.x)), u.y - age * 14)
      ctx.fillStyle = u.color; ctx.fillText(u.text, Math.min(W - 30, Math.max(30, u.x)), u.y - age * 14)
    }
    ctx.globalAlpha = 1
    if (flash > 0) { flash = Math.max(0, flash - dt); ctx.fillStyle = `rgba(255,255,255,${(reduced ? 0.3 : 0.6) * flash})`; ctx.fillRect(0, 0, W, H) }
  }

  return { resize, draw, event }
}
