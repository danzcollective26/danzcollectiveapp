/**
 * TEKNO K.O. (antes DANZ CLASH) — Phaser renderer. Draws the cel-shaded fighter art as
 * cut-out sprites (squash, lean and strike trails per state) from the engine state, with the
 * old stick puppet as a fallback if an image cannot load; it never changes the simulation. The fixed 60 Hz step runs here so the
 * game loop and the drawing share one requestAnimationFrame.
 */
import Phaser from 'phaser'
import { BEAT_FRAMES, BODY, STAGE, defOf, moveOf, type ClashEvent, type ClashState, type Fighter } from './engine'
import { fighterArt } from './fighters'

export interface ClashStageHooks {
  /** Advance one engine frame and return its events. */
  tick(): ClashEvent[]
  read(): ClashState
  paused(): boolean
  reducedMotion: boolean
}

const STEP = 1000 / 60
const VIEW_H = 600
const hex = (color: string) => Number.parseInt(color.slice(1), 16)
const ease = (t: number) => 1 - (1 - t) * (1 - t)
/** World height of a standing fighter sprite (feet to top of the head). */
const ART_H = 300
const DEG = Math.PI / 180

interface Spark { x: number; y: number; life: number; color: number; big: boolean }
interface Float { text: Phaser.GameObjects.Text; life: number; vy: number }

type Pt = [number, number]
interface Pose { hip: Pt; neck: Pt; head: Pt; fHand: Pt; bHand: Pt; fElbow: Pt; bElbow: Pt; fFoot: Pt; bFoot: Pt; fKnee: Pt; bKnee: Pt; lying?: boolean }

/** Attack extension: 0 → 1 over startup, held while active, back to 0 in recovery. */
function reach(f: Fighter) {
  const move = moveOf(f)
  if (!move) return 0
  if (f.frame <= move.startup) return ease(f.frame / move.startup)
  if (f.frame <= move.startup + move.active) return 1
  return Math.max(0, 1 - (f.frame - move.startup - move.active) / Math.max(1, move.recovery))
}

function pose(f: Fighter, time: number, reduced: boolean): Pose {
  const bob = reduced ? 0 : Math.sin(time / 170 + (f.def === 'roncero' ? 1.4 : 0)) * 4
  let hipY = 120 + bob, lean = 0
  let fHand: Pt = [48, 205], bHand: Pt = [22, 190], fFoot: Pt = [32, 0], bFoot: Pt = [-30, 0]
  const k = reach(f)
  switch (f.state) {
    case 'walk': {
      const s = reduced ? 0 : Math.sin(f.frame / 4) * 22
      fFoot = [26 + s, 0]; bFoot = [-26 - s, 0]; break
    }
    case 'crouch': hipY = 62; fHand = [44, 140]; bHand = [20, 128]; fFoot = [44, 0]; bFoot = [-40, 0]; break
    case 'jump': hipY = 120; fFoot = [30, 50]; bFoot = [-20, 40]; fHand = [40, 230]; bHand = [-10, 220]; break
    case 'blockstun': hipY = 112; lean = -6; fHand = [30, 220]; bHand = [34, 196]; if (f.crouchBlock) { hipY = 62; fHand = [30, 150]; bHand = [34, 130] } break
    case 'hitstun': hipY = 116; lean = -26; fHand = [-10, 215]; bHand = [-40, 190]; fFoot = [24, 0]; bFoot = [-36, 0]; break
    case 'knockdown': case 'ko': return lying(f)
    case 'win': fHand = [30, 330]; bHand = [-20, 320]; break
    case 'attack': {
      switch (f.move) {
        case 'jab': fHand = [48 + 70 * k, 205]; break
        case 'heavy': lean = 10 * k; fHand = [48 + 95 * k, 175]; bHand = [10, 190]; fFoot = [32 + 14 * k, 0]; break
        case 'low': hipY = 62; fFoot = [40 + 85 * k, 6]; bFoot = [-44, 0]; fHand = [30, 130]; bHand = [-10, 110]; break
        case 'air': fFoot = [40 + 50 * k, 20 - 50 * k]; bFoot = [-16, 40]; fHand = [30, 220]; break
        case 'throw': fHand = [70 + 30 * k, 200]; bHand = [62 + 30 * k, 175]; lean = 8; break
        case 'antiair': fHand = [40 + 10 * k, 205 + 140 * k]; bHand = [10, 190]; fFoot = [30, 20 * k]; break
        case 'special': {
          const alt = reduced ? 1 : Math.floor(f.frame / 3) % 2
          const move = moveOf(f)!
          if ((move.hits ?? 1) > 1) { lean = 14; fHand = [50 + (alt ? 90 : 40) * k, 200]; bHand = [40 + (alt ? 40 : 90) * k, 180] }
          else if (move.level === 'throw') { fHand = [70 + 30 * k, 200]; bHand = [62 + 30 * k, 175]; lean = 8 }
          else if (move.level === 'high') { lean = 18 * k; fFoot = [40 + 80 * k, 60]; bFoot = [-20, 40]; fHand = [30, 210] }
          else { fHand = [40 + 80 * k, 200 + 30 * (1 - k)]; bHand = [-20, 190] }
          break
        }
        case 'special2':
          if (moveOf(f)!.level !== 'low') {
            const m = moveOf(f)!, alt = reduced ? 1 : Math.floor(f.frame / 3) % 2
            const far = m.box[0] + m.box[2] - 20
            lean = 20 * k; fHand = [50 + ((m.hits ?? 1) > 1 ? (alt ? far - 30 : far - 80) : far - 30) * k, 175]; bHand = [60, 150]
          }
          else { hipY = 50; lean = -10; fFoot = [60 + 70 * k, 6]; bFoot = [-40, 10]; fHand = [-20, 90]; bHand = [-50, 80] }
          break
        case 'super': {
          const alt = reduced ? 1 : Math.floor(f.frame / 3) % 2
          lean = 12; fHand = [60 + (alt ? 100 : 40) * k, 210 - (alt ? 30 : 0)]; bHand = [50 + (alt ? 40 : 100) * k, 160]
          fFoot = [40, 0]; bFoot = [-36, 0]; break
        }
      }
    }
  }
  const hip: Pt = [lean * 0.4, hipY]
  const neck: Pt = [hip[0] + lean, hipY + (f.state === 'crouch' || hipY < 70 ? 86 : 104)]
  const head: Pt = [neck[0] + lean * 0.3, neck[1] + 36]
  const shoulder: Pt = [neck[0], neck[1] - 8]
  const mid = (a: Pt, b: Pt, bend: number): Pt => [(a[0] + b[0]) / 2 + bend, (a[1] + b[1]) / 2 + Math.abs(bend) * 0.4]
  return {
    hip, neck, head, fHand, bHand,
    fElbow: mid(shoulder, fHand, -12), bElbow: mid(shoulder, bHand, -16),
    fFoot, bFoot, fKnee: mid(hip, fFoot, 14), bKnee: mid(hip, bFoot, 10),
  }
}

function lying(f: Fighter): Pose {
  const rise = f.state === 'knockdown' ? Math.max(0, (f.frame - 36) / 12) : 0
  const y = 18 + rise * 40
  return { hip: [0, y], neck: [-90, y + 6], head: [-130, y + 14], fHand: [-60, y + 30], bHand: [-110, 6], fElbow: [-70, y + 18], bElbow: [-100, 14], fFoot: [90, 8], bFoot: [80, 20], fKnee: [46, y], bKnee: [40, y + 14], lying: true }
}

export function createClashStage(parent: HTMLElement, hooks: ClashStageHooks) {
  let disposed = false
  class ClashScene extends Phaser.Scene {
    g!: Phaser.GameObjects.Graphics
    fx!: Phaser.GameObjects.Graphics
    tags: Phaser.GameObjects.Text[] = []
    sprites: (Phaser.GameObjects.Image | null)[] = [null, null]
    over!: Phaser.GameObjects.Graphics
    floats: Float[] = []
    sparks: Spark[] = []
    acc = 0
    camX = 700
    shake = 0
    flash = 0
    superDim = 0
    constructor() { super('clash') }
    bg!: Phaser.GameObjects.Graphics
    pool: Phaser.GameObjects.Text[] = []
    shades = new Map<number, number>()
    preload() {
      for (const f of hooks.read().fighters) {
        const key = `tk-${f.def}`
        if (!this.textures.exists(key)) this.load.image(key, fighterArt(f.def))
      }
    }
    create() {
      this.sprites = hooks.read().fighters.map(f => this.textures.exists(`tk-${f.def}`) ? this.add.image(0, 0, `tk-${f.def}`).setOrigin(0.5, 1).setDepth(1) : null)
      this.over = this.add.graphics().setDepth(2)
      // The studio set is drawn once in world units and only moved/scaled per frame.
      this.bg = this.add.graphics().setDepth(-1)
      this.paintSet(this.bg)
      this.g = this.add.graphics()
      this.fx = this.add.graphics().setDepth(5)
      this.tags = [0, 1].map(() => this.add.text(0, 0, '', { fontFamily: 'Impact, Arial Black, Arial', fontSize: 22, color: '#0b0b0f' }).setOrigin(0.5).setDepth(3))
      // Floating labels are rendered once: changing text or colour mid-fight would re-upload textures.
      for (const [label, color, size] of [['AL BEAT!', '#ffd23f', 30], ['AGUANTA', '#ff9a5f', 24]] as const) {
        for (let i = 0; i < 2; i++) this.pool.push(this.add.text(0, 0, label, { fontFamily: 'Impact, Arial Black, Arial', fontSize: size, color, stroke: '#0b0b0f', strokeThickness: 5 }).setOrigin(0.5).setDepth(6).setVisible(false))
      }
    }
    /** World units: x along the stage, y downwards from the floor line. */
    paintSet(g: Phaser.GameObjects.Graphics) {
      g.fillStyle(0x16121f, 1).fillRect(-1600, -1400, 4600, 1280)
      for (let i = 0; i < 9; i++) {
        const x = i * 175 + 40
        g.fillStyle(0x1f1a2c, 1).fillRect(x, -520, 70, 400)
        g.fillStyle(0x2a2340, 1).fillCircle(x + 35, -420, 24).fillCircle(x + 35, -250, 33)
        g.fillStyle(0x0d0b14, 1).fillCircle(x + 35, -420, 9).fillCircle(x + 35, -250, 12)
      }
      g.fillStyle(0x221c2e, 1).fillRect(-1600, 0, 4600, 400)
      g.lineStyle(2, 0x3a3050, 1)
      for (let i = -2; i <= 16; i++) g.lineBetween(i * 100, 0, 700 + (i * 100 - 700) * 1.6, 70)
      g.fillStyle(0x000000, 0.35).fillRect(-1600, -1400, 1600 + STAGE.left - 30, 1800)
      g.fillRect(STAGE.right + 30, -1400, 1700, 1800)
    }
    shade(color: number) {
      let v = this.shades.get(color)
      if (v === undefined) { v = Phaser.Display.Color.IntegerToColor(color).darken(30).color; this.shades.set(color, v) }
      return v
    }
    effects(events: ClashEvent[]) {
      const reduced = hooks.reducedMotion
      for (const e of events) {
        if (e.type === 'hit' || e.type === 'throw') {
          const color = e.onBeat ? 0xffd23f : 0xffffff
          this.sparks.push({ x: e.x, y: e.y, life: 14, color, big: (e.value ?? 0) >= 90 })
          if (!reduced) this.shake = Math.min(14, 4 + (e.value ?? 0) / 14)
          if (e.onBeat) this.floatText('AL BEAT!', e.x, e.y + 70)
        } else if (e.type === 'block') this.sparks.push({ x: e.x, y: e.y, life: 9, color: 0x6fd8ff, big: false })
        else if (e.type === 'armor') { this.sparks.push({ x: e.x, y: e.y, life: 12, color: 0xff7a2f, big: true }); this.floatText('AGUANTA', e.x, e.y + 80) }
        else if (e.type === 'clash') this.sparks.push({ x: e.x, y: e.y, life: 14, color: 0xc8ff3f, big: true })
        else if (e.type === 'super') { this.superDim = 40; if (!reduced) this.flash = 10 }
        else if (e.type === 'ko' && !reduced) { this.flash = 14; this.shake = 16 }
      }
    }
    floatText(text: string, x: number, y: number) {
      const t = this.pool.find(item => !item.visible && item.text === text) ?? this.floats.find(f => f.text.text === text)?.text
      if (!t) return
      t.setData('wx', x).setData('wy', y).setVisible(true)
      this.floats = this.floats.filter(f => f.text !== t)
      this.floats.push({ text: t, life: 40, vy: 1.6 })
    }
    update(_time: number, delta: number) {
      if (disposed) return
      if (hooks.paused()) this.acc = 0
      else {
        this.acc += Math.min(delta, 100)
        let steps = 0
        while (this.acc >= STEP && steps < 4) { this.effects(hooks.tick()); this.acc -= STEP; steps += 1 }
        if (steps === 4) this.acc = 0
      }
      this.draw(hooks.read(), performance.now())
    }
    draw(state: ClashState, time: number) {
      const reduced = hooks.reducedMotion
      const W = this.scale.width, H = this.scale.height
      const zoom = H / VIEW_H
      const visible = W / zoom
      const [a, b] = state.fighters
      const target = (a.x + b.x) / 2
      const half = visible / 2
      const clampX = visible >= STAGE.width ? STAGE.width / 2 : Math.max(half, Math.min(STAGE.width - half, target))
      this.camX += (clampX - this.camX) * (reduced ? 1 : 0.2)
      const shakeX = this.shake > 0 ? (Math.sin(time * 0.09) * this.shake) : 0
      if (this.shake > 0) this.shake = Math.max(0, this.shake - 1)
      const ground = H - 70 * zoom
      const sx = (x: number) => (x - this.camX) * zoom + W / 2 + shakeX
      const sy = (y: number) => ground - y * zoom
      const beat = (state.frame % BEAT_FRAMES) / BEAT_FRAMES
      const pulse = reduced ? 0.4 : Math.max(0, 1 - beat * 3)
      const g = this.g
      g.clear()
      this.over.clear()
      this.bg.setPosition(W / 2 - this.camX * zoom + shakeX, ground).setScale(zoom)
      // Beat lights across the back wall
      for (let i = 0; i < 14; i++) {
        const lit = (i + Math.floor(state.frame / BEAT_FRAMES)) % 3 === 0
        g.fillStyle(lit ? (i % 2 ? 0xff2f6d : 0x3fd0ff) : 0x2a2340, lit ? 0.5 + pulse * 0.5 : 1).fillCircle(sx(i * 100 + 50), ground - 545 * zoom, 7 * zoom)
      }
      g.lineStyle(Math.max(1, 3 * zoom), 0xff2f6d, 0.25 + pulse * 0.5).lineBetween(0, ground, W, ground)
      if (this.superDim > 0) { g.fillStyle(0x000000, Math.min(0.55, this.superDim / 50)).fillRect(0, 0, W, H); this.superDim -= 1 }
      // Projectiles
      for (const p of state.projectiles) {
        const owner = defOf(state.fighters[p.owner])
        const spin = reduced ? 0 : time / 60
        g.fillStyle(hex(owner.accent), 1).fillRect(sx(p.x) - (p.w / 2) * zoom, sy(p.y + p.h / 2), p.w * zoom, p.h * zoom)
        g.fillStyle(0x0b0b0f, 1).fillCircle(sx(p.x) + Math.cos(spin) * 8 * zoom, sy(p.y), 5 * zoom)
        g.lineStyle(2 * zoom, hex(owner.color), 1).lineBetween(sx(p.x - p.vx * 3), sy(p.y), sx(p.x - p.vx * 7), sy(p.y))
      }
      // Fighters (the one attacking is drawn on top)
      const order = a.state === 'attack' ? [1, 0] : [0, 1]
      order.forEach((index, n) => { this.sprites[index]?.setDepth(1 + n * 0.1); this.drawFighter(state.fighters[index], index, sx, sy, zoom, time, reduced, state) })
      // Sparks
      const fx = this.fx
      fx.clear()
      this.sparks = this.sparks.filter(s => s.life > 0)
      for (const s of this.sparks) {
        const r = (s.big ? 46 : 30) * zoom * (1 - s.life / 16 + 0.4)
        fx.lineStyle(4 * zoom, s.color, s.life / 14)
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2 + s.life * 0.1
          fx.lineBetween(sx(s.x) + Math.cos(ang) * r * 0.4, sy(s.y) + Math.sin(ang) * r * 0.4, sx(s.x) + Math.cos(ang) * r, sy(s.y) + Math.sin(ang) * r)
        }
        s.life -= 1
      }
      for (const f of this.floats) {
        f.life -= 1
        f.text.setData('wy', f.text.getData('wy') + f.vy)
        f.text.setPosition(sx(f.text.getData('wx')), sy(f.text.getData('wy'))).setScale(zoom).setAlpha(Math.min(1, f.life / 15))
      }
      this.floats = this.floats.filter(f => { if (f.life > 0) return true; f.text.setVisible(false); return false })
      if (this.flash > 0) { fx.fillStyle(0xffffff, this.flash / 30).fillRect(0, 0, W, H); this.flash -= 1 }
    }
    drawFighter(f: Fighter, index: number, sx: (x: number) => number, sy: (y: number) => number, zoom: number, time: number, reduced: boolean, state: ClashState) {
      const def = defOf(f)
      const g = this.g
      const p = pose(f, time, reduced)
      const X = (pt: Pt) => sx(f.x + f.facing * pt[0])
      const Y = (pt: Pt) => sy(f.y + pt[1])
      const body = hex(def.color), accent = hex(def.accent), dark = 0x0b0b0f
      // Shadow
      g.fillStyle(0x000000, 0.4).fillEllipse(sx(f.x), sy(0) + 6 * zoom, (110 - Math.min(60, f.y / 4)) * zoom, 18 * zoom)
      const superGlow = f.state === 'attack' && f.move === 'super'
      if (superGlow && !reduced) g.fillStyle(accent, 0.25 + 0.15 * Math.sin(time / 40)).fillCircle(X(p.hip), Y([0, p.hip[1] + 40]), 150 * zoom)
      const sprite = this.sprites[index]
      if (sprite) {
        this.tags[index].setVisible(false)
        this.drawArt(f, sprite, p, X, Y, sx, sy, zoom, time, reduced, body)
        if (!p.lying) {
          const top = sy(f.y + ART_H + 24)
          g.fillStyle(index === 0 ? 0xff2f6d : 0x3fd0ff, 1).fillTriangle(sx(f.x) - 10 * zoom, top - 14 * zoom, sx(f.x) + 10 * zoom, top - 14 * zoom, sx(f.x), top)
        }
        this.trainingBoxes(f, state, sx, sy, zoom)
        return
      }
      const limb = (from: Pt, joint: Pt, to: Pt, width: number, color: number) => {
        g.lineStyle(width * zoom + 6 * zoom, dark, 1).lineBetween(X(from), Y(from), X(joint), Y(joint)).lineBetween(X(joint), Y(joint), X(to), Y(to))
        g.lineStyle(width * zoom, color, 1).lineBetween(X(from), Y(from), X(joint), Y(joint)).lineBetween(X(joint), Y(joint), X(to), Y(to))
        g.fillStyle(color, 1).fillCircle(X(joint), Y(joint), width * zoom * 0.5)
      }
      const shoulder: Pt = [p.neck[0], p.neck[1] - 8]
      const backTone = this.shade(body)
      limb(p.hip, p.bKnee, p.bFoot, 22, backTone)
      limb(shoulder, p.bElbow, p.bHand, 17, backTone)
      // Torso
      g.lineStyle(60 * zoom, dark, 1).lineBetween(X(p.hip), Y(p.hip), X(p.neck), Y(p.neck))
      g.lineStyle(52 * zoom, body, 1).lineBetween(X(p.hip), Y(p.hip), X(p.neck), Y(p.neck))
      g.fillStyle(body, 1).fillCircle(X(p.hip), Y(p.hip), 26 * zoom).fillCircle(X(p.neck), Y(p.neck), 26 * zoom)
      limb(p.hip, p.fKnee, p.fFoot, 24, body)
      g.fillStyle(accent, 1).fillCircle(X(p.fFoot), Y(p.fFoot), 14 * zoom).fillCircle(X(p.bFoot), Y(p.bFoot), 12 * zoom)
      limb(shoulder, p.fElbow, p.fHand, 18, body)
      g.fillStyle(accent, 1).fillCircle(X(p.fHand), Y(p.fHand), 15 * zoom).fillCircle(X(p.bHand), Y(p.bHand), 13 * zoom)
      // Head with initials (placeholder until F1 artwork)
      g.fillStyle(dark, 1).fillCircle(X(p.head), Y(p.head), 37 * zoom)
      g.fillStyle(accent, 1).fillCircle(X(p.head), Y(p.head), 33 * zoom)
      const tag = this.tags[index]
      tag.setText(def.initials).setPosition(X(p.head), Y(p.head)).setScale(zoom).setAngle(p.lying ? -90 * f.facing : 0)
      // Player marker
      if (!p.lying) {
        const top = Y([0, p.head[1] + 60])
        g.fillStyle(index === 0 ? 0xff2f6d : 0x3fd0ff, 1).fillTriangle(sx(f.x) - 10 * zoom, top - 14 * zoom, sx(f.x) + 10 * zoom, top - 14 * zoom, sx(f.x), top)
      }
      this.trainingBoxes(f, state, sx, sy, zoom)
    }
    trainingBoxes(f: Fighter, state: ClashState, sx: (x: number) => number, sy: (y: number) => number, zoom: number) {
      const g = this.g
      // Training: show the active hitbox so players can learn ranges.
      if (state.training && f.state === 'attack') {
        const move = moveOf(f)!
        if (f.frame > move.startup && f.frame <= move.startup + move.active && !move.projectile) {
          const [fw, bottom, w, h] = move.box
          const x0 = f.facing > 0 ? f.x + fw : f.x - fw - w
          g.lineStyle(2, 0xff3b3b, 0.9).strokeRect(sx(x0), sy(f.y + bottom + h), w * zoom, h * zoom)
        }
      }
      if (state.training) {
        const h = f.state === 'crouch' ? BODY.crouch : BODY.stand
        g.lineStyle(1, 0x3fff8f, 0.5).strokeRect(sx(f.x - BODY.half), sy(f.y + h), BODY.half * 2 * zoom, h * zoom)
      }
    }
    /** Cut-out sprite: the art never animates per limb, so posture reads through squash, lean and strike trails. */
    drawArt(f: Fighter, sprite: Phaser.GameObjects.Image, p: Pose, X: (pt: Pt) => number, Y: (pt: Pt) => number, sx: (x: number) => number, sy: (y: number) => number, zoom: number, time: number, reduced: boolean, body: number) {
      const base = (ART_H * zoom) / sprite.height
      let scaleX = 1, scaleY = 1, rot = 0, dx = 0, dy = 0
      const k = reach(f)
      const low = f.state === 'crouch' || (f.state === 'blockstun' && f.crouchBlock) || (f.state === 'attack' && p.hip[1] < 70)
      if (!reduced && (f.state === 'idle' || f.state === 'walk')) scaleY = 1 + Math.sin(time / 170 + f.x) * 0.012
      if (f.state === 'walk' && !reduced) { rot = Math.sin(f.frame / 4) * 3; dy = Math.abs(Math.sin(f.frame / 4)) * 5 }
      if (low) { scaleY = 0.64; scaleX = 1.1 }
      if (f.state === 'jump') { scaleY = 0.93; rot = 6 }
      if (f.state === 'attack') {
        rot += (f.move === 'antiair' ? -4 : 7) * k + (f.move === 'air' ? 10 : 0)
        dx = 20 * k
        if (f.move === 'antiair' || f.move === 'super') { scaleY *= 1 + 0.06 * k; scaleX *= 1 - 0.04 * k }
        if (f.move === 'heavy' || f.move === 'special2') scaleX *= 1 + 0.06 * k
      }
      if (f.state === 'hitstun') { rot = -12; dx = -14 }
      if (f.state === 'blockstun') { rot = -4; dx = -6 }
      if (f.state === 'win' && !reduced) { dy = Math.abs(Math.sin(time / 160)) * 26; scaleY = 1 + Math.abs(Math.sin(time / 160)) * 0.03 }
      if (p.lying) {
        const rise = f.state === 'knockdown' ? Math.max(0, Math.min(1, (f.frame - 36) / 12)) : 0
        rot = -88 * (1 - rise); scaleY = 1; scaleX = 1
      }
      const facing = f.facing
      sprite.setFlipX(facing < 0)
      sprite.setScale(base * scaleX, base * scaleY)
      sprite.setRotation(rot * facing * DEG)
      sprite.setPosition(sx(f.x + facing * dx), sy(f.y + dy))
      // Phaser 4: tint colour and tint mode are separate; clearTint() restores MULTIPLY.
      if (f.state === 'hitstun' && f.frame < 5) sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL)
      else if (f.state === 'blockstun') sprite.clearTint().setTint(0xa8d8ff)
      else if (f.state === 'attack' && f.move === 'super' && !reduced && Math.floor(time / 60) % 2) sprite.clearTint().setTint(0xfff2a8)
      else sprite.clearTint()
      const o = this.over
      // Strike trail: where the hit lands, so the attack reads even though the art is static.
      if (f.state === 'attack' && k > 0.35) {
        const foot = f.move === 'low' || f.move === 'air' || (f.move === 'special2' && p.hip[1] < 70)
        const tip = foot ? p.fFoot : p.fHand
        const from: Pt = foot ? [10, tip[1] + 10] : [20, Math.min(tip[1], ART_H * 0.62)]
        const tx = X(tip), ty = Y(tip)
        o.lineStyle(16 * zoom, 0xffffff, 0.35 * k).lineBetween(X(from), Y(from), tx, ty)
        o.lineStyle(7 * zoom, body, 0.9 * k).lineBetween(X(from), Y(from), tx, ty)
        o.fillStyle(0x0b0b0f, 1).fillCircle(tx, ty, 17 * zoom)
        o.fillStyle(body, 1).fillCircle(tx, ty, 13 * zoom)
        o.fillStyle(0xffffff, 0.85).fillCircle(tx - 4 * zoom * facing, ty - 4 * zoom, 4 * zoom)
      }
      if (f.state === 'blockstun') {
        const cy = Y([0, f.crouchBlock ? 90 : 170])
        const mid = facing > 0 ? 0 : Math.PI
        o.lineStyle(6 * zoom, 0x6fd8ff, 0.8).beginPath().arc(sx(f.x + facing * 50), cy, 70 * zoom, mid - 1.1, mid + 1.1, false).strokePath()
      }
    }
  }
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, backgroundColor: '#0d0b14', banner: false, audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    scale: { mode: Phaser.Scale.RESIZE, width: parent.clientWidth || 960, height: parent.clientHeight || 540 },
    fps: { target: 60 }, scene: ClashScene,
    render: { antialias: true },
  })
  const resize = new ResizeObserver(() => { if (!disposed && game.isBooted) game.scale.refresh() })
  resize.observe(parent)
  return {
    destroy() {
      disposed = true; resize.disconnect(); game.destroy(true)
      if (game.isBooted && !game.loop.running) game.loop.wake()
    },
  }
}
