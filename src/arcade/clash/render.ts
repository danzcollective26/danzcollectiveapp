/**
 * TEKNO K.O. (antes DANZ CLASH) — Phaser renderer. The fighters are drawn poses on a deformable
 * mesh (see motion.ts) over painted scenery layers (see scenery.ts); it never changes the
 * simulation. The fixed 60 Hz step runs here so the game loop and the drawing share one
 * requestAnimationFrame.
 */
import Phaser from 'phaser'
import { BEAT_FRAMES, BODY, STAGE, defOf, moveOf, type ClashEvent, type ClashState, type Fighter, type PlayerId } from './engine'
import { fighterArt } from './fighters'
import { crescent, drawShot, moveFx, star, superFx } from './fx'
import { POSES, TILE, bend, fighterMotion, motionArt, strikePoses, type Motion } from './motion'
import { HORIZON, LAYERS, paintDancer, type ClashStageName, type Layer } from './scenery'

export type { ClashStageName } from './scenery'

export interface ClashStageHooks {
  /** Advance one engine frame and return its events. */
  tick(): ClashEvent[]
  read(): ClashState
  paused(): boolean
  reducedMotion: boolean
  /** Backdrop: the club floor or the DANZ studio. */
  stage?: ClashStageName
}

const STEP = 1000 / 60
const VIEW_H = 600
/** World height of a standing fighter (feet to top of the head). */
const ART_H = 300
const UNIT = ART_H / TILE.standing
const COLS = 18, ROWS = 14
const RIM = [0xff5c8d, 0x55d6ff] as const
/** Phaser 4.2 meshes have tint fields that its typings do not list yet. */
const paintOver = (mesh: Phaser.GameObjects.Mesh2D, mode: number, color: number) => { Object.assign(mesh, { tintMode: mode, tint: color }) }
const hex = (color: string) => Number.parseInt(color.slice(1), 16)

interface Puppet {
  body: Phaser.GameObjects.Mesh2D; mirror: Phaser.GameObjects.Mesh2D; ghosts: Phaser.GameObjects.Mesh2D[]
  /** Last few drawn bodies, for the afterimages of fast moves. */
  trail: { vertices: number[]; x: number }[]
  land: number
}
interface Burst { x: number; y: number; age: number; life: number; size: number; color: number; kind: 'hit' | 'block' | 'cut' | 'ring'; dir: number; turn: number }
interface Shard { x: number; y: number; vx: number; vy: number; age: number; life: number; color: number; size: number }
interface Label { text: Phaser.GameObjects.Text; age: number; x: number; y: number }
type LabelName = 'beat' | 'armor' | 'cut' | 'counter' | 'break' | 'tech' | 'stale'
const LABELS: Record<LabelName, [string, string, number]> = {
  beat: ['AL BEAT!', '#ffd23f', 30], armor: ['AGUANTA', '#ff9a5f', 24], cut: ['¡CORTE!', '#7dffda', 38], counter: ['¡A LA CONTRA!', '#ff6f4f', 30],
  break: ['¡GUARDIA ROTA!', '#ffffff', 36], tech: ['SE SUELTA', '#d9ff6b', 26], stale: ['MUY VISTO', '#a99fba', 22],
}

export function createClashStage(parent: HTMLElement, hooks: ClashStageHooks) {
  let disposed = false
  // Real pixels, so the drawings stay sharp on a phone; it drops to 1 if the device cannot keep up.
  let ratio = Math.min(2, Math.max(1, window.devicePixelRatio || 1))
  const size = () => [Math.max(1, Math.round((parent.clientWidth || 960) * ratio)), Math.max(1, Math.round((parent.clientHeight || 540) * ratio))] as const
  const stageName = hooks.stage ?? 'pista'

  class ClashScene extends Phaser.Scene {
    layers: { image: Phaser.GameObjects.Image; layer: Layer }[] = []
    beams: Phaser.GameObjects.Image[] = []
    crowd: { image: Phaser.GameObjects.Image; x: number; row: number; phase: number }[] = []
    glow!: Phaser.GameObjects.Graphics
    under!: Phaser.GameObjects.Graphics
    over!: Phaser.GameObjects.Graphics
    fx!: Phaser.GameObjects.Graphics
    vignette!: Phaser.GameObjects.Image
    puppets: (Puppet | null)[] = [null, null]
    stills: (Phaser.GameObjects.Image | null)[] = [null, null]
    bursts: Burst[] = []
    shards: Shard[] = []
    pool = new Map<LabelName, Phaser.GameObjects.Text[]>()
    labels: Label[] = []
    acc = 0
    camX = STAGE.width / 2
    zoom = 1
    punch = 0
    shake = 0
    flash = 0
    superDim = 0
    slow = 0
    slowTime = 0
    lastFrame = 0
    seen = 0
    constructor() { super('clash') }

    preload() {
      for (const f of hooks.read().fighters) {
        if (!this.textures.exists(`art-${f.def}`)) this.load.image(`art-${f.def}`, motionArt(f.def))
        if (!this.textures.exists(`tk-${f.def}`)) this.load.image(`tk-${f.def}`, fighterArt(f.def))
      }
    }

    create() {
      LAYERS[stageName].forEach((layer, i) => {
        const key = `set-${stageName}-${layer.key}`
        const canvas = this.textures.createCanvas(key, Math.round(layer.width * layer.scale), Math.round(layer.height * layer.scale))
        if (canvas) { canvas.context.scale(layer.scale, layer.scale); layer.paint(canvas.context); canvas.refresh() }
        this.layers.push({ layer, image: this.add.image(0, 0, key).setOrigin(0, 1).setDepth(layer.key === 'rail' ? -4 : -20 + i) })
      })
      this.glow = this.add.graphics().setDepth(-8)
      if (stageName === 'pista') this.buildNight()
      this.under = this.add.graphics().setDepth(-1)
      this.over = this.add.graphics().setDepth(3)
      this.fx = this.add.graphics().setDepth(5)
      this.paintVignette()
      this.puppets = hooks.read().fighters.map((f, i) => this.buildPuppet(f, i as PlayerId))
      this.stills = hooks.read().fighters.map((f, i) => !this.puppets[i] && this.textures.exists(`tk-${f.def}`) ? this.add.image(0, 0, `tk-${f.def}`).setOrigin(0.5, 1).setDepth(1) : null)
      // Labels are rendered once: changing text mid-fight would re-upload textures.
      for (const [name, [text, color, fontSize]] of Object.entries(LABELS) as [LabelName, (typeof LABELS)[LabelName]][]) {
        this.pool.set(name, [0, 1].map(() => this.add.text(0, 0, text, { fontFamily: 'Impact, Arial Black, Arial', fontSize: fontSize * 2, color, stroke: '#0b0b0f', strokeThickness: 11, padding: { x: 8, y: 6 } }).setOrigin(0.5).setDepth(6).setVisible(false)))
      }
    }

    buildNight() {
      const beam = this.textures.createCanvas('beam', 128, 256)
      if (beam) {
        const c = beam.context, along = c.createLinearGradient(0, 0, 0, 256)
        along.addColorStop(0, 'rgba(255,255,255,.95)'); along.addColorStop(0.35, 'rgba(255,255,255,.36)'); along.addColorStop(1, 'rgba(255,255,255,0)')
        c.filter = 'blur(5px)'; c.fillStyle = along; c.beginPath(); c.moveTo(60, 4); c.lineTo(68, 4); c.lineTo(112, 256); c.lineTo(16, 256); c.fill(); beam.refresh()
      }
      for (let i = 0; i < 8; i++) this.beams.push(this.add.image(0, 0, 'beam').setOrigin(0.5, 0).setDepth(-9).setBlendMode(Phaser.BlendModes.ADD))
      const rims = ['#7b3d8f', '#a34563']
      for (let k = 0; k < 6; k++) {
        const key = `dancer-${k}`, texture = this.textures.createCanvas(key, 150, 220)
        if (texture) { paintDancer(texture.context, 150, 220, (k % 3) as 0 | 1 | 2, rims[k > 2 ? 1 : 0]); texture.refresh() }
      }
      // Two rows: the back one is smaller, higher and dimmer.
      for (let i = 0; i < 44; i++) {
        const row = i % 2
        this.crowd.push({ image: this.add.image(0, 0, `dancer-${(i * 5 + (i >> 2)) % 3 + row * 3}`).setOrigin(0.5, 1).setDepth(row ? -6 : -7).setTint(row ? 0xffffff : 0x9a8fb5), x: -180 + i * 40 + ((i * 37) % 23), row, phase: (i * 0.37) % 1 })
      }
    }

    paintVignette() {
      const texture = this.textures.createCanvas('vignette', 256, 128)
      if (texture) {
        const c = texture.context, g = c.createRadialGradient(128, 66, 40, 128, 66, 150)
        g.addColorStop(0, 'rgba(6,3,10,0)'); g.addColorStop(1, 'rgba(6,3,10,.62)'); c.fillStyle = g; c.fillRect(0, 0, 256, 128)
        const top = c.createLinearGradient(0, 0, 0, 40); top.addColorStop(0, 'rgba(6,3,10,.6)'); top.addColorStop(1, 'rgba(6,3,10,0)'); c.fillStyle = top; c.fillRect(0, 0, 256, 40)
        texture.refresh()
      }
      this.vignette = this.add.image(0, 0, 'vignette').setOrigin(0).setDepth(2.5)
    }

    /** Adds the player's rim light around the drawn poses, once, and wraps the sheet on a grid. */
    buildPuppet(f: Fighter, player: PlayerId): Puppet | null {
      const source = `art-${f.def}`
      if (!this.textures.exists(source) || this.renderer.type !== Phaser.WEBGL) return null
      const image = this.textures.get(source).getSourceImage() as HTMLImageElement
      const key = `puppet-${player}-${f.def}`, W = image.width, H = image.height
      const texture = this.textures.createCanvas(key, W, H)
      if (!texture) return null
      const c = texture.context
      for (const [r, n] of [[3.4, 12], [1.8, 8]]) for (let i = 0; i < n; i++) c.drawImage(image, Math.cos(i / n * 6.2832) * r, Math.sin(i / n * 6.2832) * r)
      c.globalCompositeOperation = 'source-in'; c.fillStyle = `#${RIM[player].toString(16).padStart(6, '0')}`; c.fillRect(0, 0, W, H)
      c.globalCompositeOperation = 'source-over'; c.drawImage(image, 0, 0); texture.refresh()
      const indices: number[] = []
      for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) { const a = r * (COLS + 1) + q, b = a + 1, d = a + COLS + 1, e = d + 1; indices.push(a, b, d, 0, b, e, d, 0) }
      const mesh = (depth: number) => this.add.mesh2d(0, 0, key, new Array<number>((COLS + 1) * (ROWS + 1) * 4).fill(0), indices).setRenderAsTriangles(true).setDepth(depth)
      return { body: mesh(1), mirror: mesh(-2).setAlpha(0.16), ghosts: [mesh(0.4), mesh(0.5)].map(g => { paintOver(g, Phaser.TintModes.FILL, hex(defOf(f).color)); return g.setVisible(false) }), trail: [], land: 0 }
    }

    /** Grid vertices in screen pixels around the fighter's feet. */
    shape(motion: Motion, facing: number, zoom: number, into: number[], flip = 1) {
      const cell = POSES.indexOf(motion.pose), cx = (cell % TILE.columns) * TILE.width, cy = Math.floor(cell / TILE.columns) * TILE.height
      const W = TILE.width * TILE.columns, H = TILE.height * 2, s = UNIT * zoom
      let i = 0
      for (let r = 0; r <= ROWS; r++) for (let q = 0; q <= COLS; q++) {
        // WebGL reads the sheet bottom-up. One texel of margin keeps the neighbouring pose out of the edge samples.
        const px = 1 + (q / COLS) * (TILE.width - 2), py = 1 + (r / ROWS) * (TILE.height - 2)
        const [x, y] = bend(px - TILE.anchorX, TILE.baseline - py, motion)
        into[i++] = x * s * facing; into[i++] = -y * s * flip; into[i++] = (cx + px) / W; into[i++] = 1 - (cy + py) / H
      }
      return into
    }

    say(name: LabelName, x: number, y: number) {
      const list = this.pool.get(name)!, text = list.find(t => !t.visible) ?? list[0]
      this.labels = this.labels.filter(l => l.text !== text)
      text.setVisible(true)
      this.labels.push({ text, age: 0, x, y: y + this.labels.filter(l => l.age < 18 && Math.abs(l.x - x) < 130).length * 34 })
    }

    burst(kind: Burst['kind'], x: number, y: number, power: number, color: number, dir: number) {
      this.bursts.push({ kind, x, y, age: 0, life: kind === 'ring' ? 18 : 13, size: power, color, dir, turn: (this.seen++ * 1.7) % 6.28 })
      if (hooks.reducedMotion || kind === 'ring') return
      const n = Math.round(5 + power / 9)
      for (let i = 0; i < n; i++) {
        const a = (i / n - 0.5) * 2.5 + Math.sin(this.seen + i * 5) * 0.3, v = 5 + ((i * 7 + this.seen * 3) % 9)
        this.shards.push({ x, y, vx: Math.cos(a) * v * dir, vy: Math.sin(a) * v + 3, age: 0, life: 18 + (i % 4) * 5, color: i % 3 ? color : 0xffffff, size: 3 + (i % 3) * 2 })
      }
    }

    effects(events: ClashEvent[]) {
      const reduced = hooks.reducedMotion, state = hooks.read()
      const jolt = (amount: number) => { if (!reduced) this.shake = Math.max(this.shake, amount) }
      for (const e of events) {
        const by = state.fighters[e.player], dir = by.facing
        // The impact goes where the drawn fist or foot is, not at a fixed height.
        const strike = by.state === 'attack' && !moveOf(by)?.projectile ? strikePoses(by)[0] : null
        const at = strike ? by.y + { jab: 232, cross: 192, upper: 236, sweep: by.y > 0 ? 120 : 44, guard: 170, crouch: 90 }[strike] : e.y
        switch (e.type) {
          case 'hit': case 'throw': {
            const value = e.value ?? 0
            this.burst('hit', e.x, at, 27 + value * 0.3, e.onBeat ? 0xffd23f : hex(defOf(state.fighters[e.player]).color), dir)
            jolt(Math.min(15, 2 + value / 11)); if (value >= 90 && !reduced) this.punch = Math.max(this.punch, 0.05)
            if (e.counter) { this.say('counter', e.x, e.y + 100); jolt(10) } else if (e.stale) this.say('stale', e.x, e.y + 100)
            else if (e.onBeat) this.say('beat', e.x, e.y + 100)
            break
          }
          case 'block': this.burst('block', e.x, at, 34, 0x9fe4ff, dir); break
          case 'cut': this.burst('cut', e.x, e.y, 66, 0x7dffda, dir); this.burst('ring', e.x, e.y, 120, 0x7dffda, dir); this.say('cut', e.x, e.y + 80); jolt(5); break
          case 'break': this.burst('ring', e.x, e.y - 40, 190, 0xffffff, dir); this.burst('hit', e.x, e.y - 40, 90, 0x55d6ff, dir); this.say('break', e.x, e.y + 60); jolt(14); break
          case 'tech': this.burst('ring', e.x, e.y, 90, 0xd9ff6b, dir); this.say('tech', e.x, e.y + 80); break
          case 'armor': this.burst('ring', e.x, e.y, 110, 0xff9a3f, dir); this.say('armor', e.x, e.y + 90); break
          case 'clash': this.burst('hit', e.x, e.y, 70, 0xc8ff3f, dir); break
          case 'super': this.superDim = 46; if (!reduced) { this.flash = 8; this.punch = 0.12 } break
          case 'ko': this.slow = reduced ? 0 : 46; if (!reduced) { this.flash = 12; this.punch = 0.16 } jolt(18); break
          case 'land': case 'dash': {
            const p = this.puppets[e.player]; if (p && e.type === 'land') p.land = 9
            if (!reduced) for (let i = 0; i < 6; i++) this.shards.push({ x: e.x, y: 3, vx: (i - 2.5) * 1.5 - (e.type === 'dash' ? (e.value ?? 0) * 4 : 0), vy: 1 + (i % 3) * 0.7, age: 0, life: 20, color: 0xd8c4dc, size: 9 })
            break
          }
        }
      }
    }

    update() {
      if (disposed) return
      const delta = this.clock()
      this.watchPace(delta)
      if (hooks.paused()) this.acc = 0
      else {
        this.acc += Math.min(delta, 100)
        let steps = 0
        while (this.acc >= STEP && steps < 6) {
          this.acc -= STEP; steps += 1
          // A K.O. plays at half speed: the engine takes the same steps, only further apart.
          if (this.slow > 0) { this.slow -= 1; if (this.slow % 2) continue }
          this.effects(hooks.tick())
        }
        if (steps === 6) this.acc = 0
      }
      this.draw(hooks.read(), hooks.paused() ? 0 : Math.min(3, delta / STEP))
    }

    /**
     * Real milliseconds since the last frame. Phaser clamps its own delta to 16 ms for the first
     * 120 frames, which would play a slow start in slow motion and hide it from the check below.
     */
    clock() {
      const now = performance.now(), took = this.lastFrame ? now - this.lastFrame : STEP
      this.lastFrame = now
      return took
    }

    /** Slow frames lower the resolution step by step; very slow ones do it sooner. */
    watchPace(took: number) {
      if (ratio <= 0.6 || hooks.paused() || took > 1000) return
      // Going under the screen's own pixels blurs the picture, so only a really slow device gets there.
      const slow = ratio > 1 ? 25 : 40
      this.slowTime = took > slow ? this.slowTime + took * (took > 60 ? 3 : 1) : Math.max(0, this.slowTime - took / 2)
      if (this.slowTime > 1500) { this.slowTime = 0; ratio = ratio > 1.4 ? 1.4 : ratio > 1 ? 1 : 0.6; fit() }
    }

    draw(state: ClashState, k: number) {
      const reduced = hooks.reducedMotion, [a, b] = state.fighters
      const W = this.scale.width, H = this.scale.height
      const time = state.frame / 60 * 1000
      // Closer when they are close, wider when they part; both always fit, also in portrait.
      const gap = Math.abs(a.x - b.x)
      const near = 1.1 - 0.1 * Math.min(1, Math.max(0, (gap - 220) / 420))
      const target = Math.min(H / VIEW_H * near, W / (gap + 330))
      if (this.seen === 0) { this.seen = 1; this.zoom = target / H }
      this.zoom += (target / H - this.zoom) * (reduced ? 1 : Math.min(1, 0.09 * k))
      this.punch = Math.max(0, this.punch - 0.006 * k)
      const zoom = this.zoom * H * (1 + this.punch)
      const half = W / zoom / 2, middle = (a.x + b.x) / 2
      const goal = half * 2 >= STAGE.width ? STAGE.width / 2 : Math.max(half - 40, Math.min(STAGE.width - half + 40, middle))
      this.camX += (goal - this.camX) * (reduced ? 1 : Math.min(1, 0.16 * k))
      this.shake = Math.max(0, this.shake - 0.9 * k)
      const shakeX = Math.sin(this.game.loop.frame * 2.1) * this.shake * zoom * 0.7, shakeY = Math.cos(this.game.loop.frame * 2.7) * this.shake * zoom * 0.4
      const ground = H - 78 * (H / VIEW_H) + shakeY
      const sx = (x: number) => (x - this.camX) * zoom + W / 2 + shakeX
      const sy = (y: number) => ground - y * zoom
      const pulse = reduced ? 0.4 : Math.max(0, 1 - (state.frame % BEAT_FRAMES) / BEAT_FRAMES * 2.4)
      this.backdrop(state, W, ground, zoom, shakeX, pulse, reduced)
      this.vignette.setDisplaySize(W, H)

      this.over.clear(); this.fx.clear(); this.under.clear()
      if (this.superDim > 0) { this.under.fillStyle(0x07040c, Math.min(0.66, this.superDim / 34)).fillRect(0, 0, W, H); this.superDim -= k }
      const order = a.state === 'attack' || (b.state !== 'attack' && a.state === 'win') ? [1, 0] : [0, 1]
      order.forEach((index, n) => this.drawFighter(state, index as PlayerId, 1 + n * 0.5, sx, sy, zoom, k, reduced))
      for (const p of state.projectiles) drawShot(this.over, p, defOf(state.fighters[p.owner]), sx, sy, zoom, time, reduced)
      state.fighters.forEach((f, i) => { if (f.state === 'attack' && f.move === 'super') superFx(this.fx, { width: W, height: H }, f, state.fighters[i ? 0 : 1], sx, sy, zoom, time, reduced) })
      this.particles(sx, sy, zoom, k)
      if (this.flash > 0) { this.fx.fillStyle(0xfff4e0, this.flash / 26).fillRect(0, 0, W, H); this.flash -= k }
    }

    backdrop(state: ClashState, W: number, ground: number, zoom: number, shakeX: number, pulse: number, reduced: boolean) {
      const off = this.camX - STAGE.width / 2
      const lx = (x: number, depth: number) => (x - STAGE.width / 2 - off * depth) * zoom + W / 2 + shakeX * depth
      for (const { image, layer } of this.layers) image.setPosition(lx(layer.left, layer.depth), ground - layer.bottom * zoom).setScale(zoom / layer.scale)
      const g = this.glow.clear(), beat = Math.floor(state.frame / BEAT_FRAMES), t = state.frame / 60
      if (stageName === 'estudio') {
        // Hanging bulbs breathing with the beat.
        for (let i = 0; i < 6; i++) {
          const x = lx(60 + i * 256 + (reduced ? 0 : Math.sin(t * 1.1 + i) * 7), 0.75), y = ground - 452 * zoom
          g.lineStyle(2 * zoom, 0x1a1012, 1).lineBetween(lx(60 + i * 256, 0.75), 0, x, y)
          for (const [r, alpha] of [[58, 0.07], [34, 0.12], [20, 0.2]]) g.fillStyle(0xffc46a, alpha + pulse * 0.07).fillCircle(x, y, r * zoom)
          g.fillStyle(0xfff0c8, 1).fillCircle(x, y, 9 * zoom)
        }
        return
      }
      // Equaliser running along the LED wall.
      for (let i = 0; i < 26; i++) {
        const level = reduced ? 0.4 : 0.25 + 0.75 * Math.abs(Math.sin(t * (2.1 + (i % 5) * 0.6) + i * 1.3)) * (0.45 + pulse * 0.55), h = 74 * level
        g.fillStyle(i % 2 ? 0xffb35c : 0xff5f8f, 0.5).fillRect(lx(322 + i * 29.4, 0.3), ground - (196 + h) * zoom, 21 * zoom, h * zoom)
      }
      const colors = [0xff4f7f, 0xffa24f, 0x5fa8ff]
      this.beams.forEach((beam, i) => {
        const lit = reduced || (i + beat) % 4 !== 0
        beam.setPosition(lx(-20 + i * 205, 0.55), ground - 522 * zoom).setScale(zoom * 1.5, zoom * 2.1)
          .setRotation(reduced ? (i - 3.5) * 0.08 : Math.sin(t * 0.9 + i * 1.1) * 0.5).setTint(colors[(i + (beat >> 2)) % 3]).setAlpha(lit ? 0.2 + pulse * 0.2 : 0.05)
      })
      for (const d of this.crowd) {
        const hop = reduced ? 0 : Math.max(0, Math.sin(((state.frame / BEAT_FRAMES + d.phase * 0.3) % 1) * Math.PI)) * (d.row ? 13 : 9)
        d.image.setPosition(lx(d.x, d.row ? 0.82 : 0.72), ground - ((d.row ? HORIZON - 14 : HORIZON + 8) + hop) * zoom).setScale(zoom * (d.row ? 0.6 : 0.5))
      }
    }

    drawFighter(state: ClashState, index: PlayerId, depth: number, sx: (x: number) => number, sy: (y: number) => number, zoom: number, k: number, reduced: boolean) {
      const f = state.fighters[index], puppet = this.puppets[index], g = this.under, x = sx(f.x), y = sy(f.y)
      const motion = fighterMotion(f, state.frame, reduced)
      const lying = f.y <= 0 && (f.state === 'ko' || (f.state === 'knockdown' && f.frame < 34))
      const wide = (lying ? 250 : 170) - Math.min(90, f.y / 3)
      const shadowX = x - (lying ? f.facing * 60 * zoom : 0)
      g.fillStyle(0x05030a, 0.3).fillEllipse(shadowX, sy(0) + 3 * zoom, wide * zoom, 26 * zoom)
      g.fillStyle(0x05030a, 0.45).fillEllipse(shadowX, sy(0) + 3 * zoom, wide * 0.72 * zoom, 16 * zoom)
      if (f.state === 'attack' && f.move === 'super') for (const [r, alpha] of [[190, 0.1], [140, 0.14], [96, 0.18]]) g.fillStyle(hex(defOf(f).color), alpha).fillCircle(x, y - 150 * zoom, r * zoom)
      // The hit fighter rattles during the freeze frame; the attacker holds the pose.
      const rattle = !reduced && state.hitstop > 0 && (f.state === 'hitstun' || f.state === 'dizzy') ? Math.sin(state.frame * 2.6) * 6 * zoom : 0
      if (puppet) {
        if (puppet.land > 0) { motion.stretch *= 1 - 0.1 * puppet.land / 9; puppet.land -= k }
        this.shape(motion, f.facing, zoom, puppet.body.vertices)
        puppet.body.setPosition(x + rattle, y).setDepth(depth)
        this.shape(motion, f.facing, zoom, puppet.mirror.vertices, -0.42)
        puppet.mirror.setPosition(x + rattle, sy(0) + (f.y * 0.42 + 4) * zoom)
        this.tint(puppet.body, f, state)
        const fast = !reduced && (f.state === 'dash' || f.state === 'backdash' || (f.state === 'attack' && (f.move === 'super' || Boolean(moveOf(f)?.advance && moveOf(f)!.advance! >= 5) || f.move === 'antiair')))
        if (state.hitstop === 0) { puppet.trail.push({ vertices: puppet.body.vertices.slice(), x: f.x }); if (puppet.trail.length > 7) puppet.trail.shift() }
        puppet.ghosts.forEach((ghost, i) => {
          const old = puppet.trail[i * 3]
          ghost.setVisible(Boolean(fast && old && puppet.trail.length > 6))
          if (fast && old) { ghost.vertices = old.vertices; ghost.setPosition(sx(old.x), y).setAlpha(0.14 + i * 0.12).setDepth(depth - 0.1) }
        })
      } else {
        const still = this.stills[index]
        if (still) { const s = ART_H * zoom / still.height; still.setPosition(x + rattle, y).setScale(s * f.facing, s).setAngle(f.facing * (motion.rot + motion.lean)).setDepth(depth) }
        else g.fillStyle(hex(defOf(f).color), 1).fillRoundedRect(x - 40 * zoom, y - 260 * zoom, 80 * zoom, 260 * zoom, 30 * zoom)
      }
      this.swing(f, x, y, zoom, reduced)
      moveFx(this.over, f, sx, sy, zoom, reduced)
      if (f.state === 'blockstun') crescent(this.over, x + f.facing * 6 * zoom, y - (f.crouchBlock ? 86 : 158) * zoom, 98 * zoom, -52, 52, f.facing, 0x9fe4ff, 0.25 + 0.4 * Math.min(1, f.stun / 10), 0.12)
      if (f.state === 'dizzy') for (let i = 0; i < 4; i++) { const a = state.frame / 9 + i * 1.571; star(this.over, x + Math.cos(a) * 50 * zoom, y - (296 + Math.sin(a) * 12) * zoom, 12 * zoom, 5, a, 0xffd23f) }
      if (state.training) this.trainingBoxes(f, sx, sy, zoom)
    }

    tint(body: Phaser.GameObjects.Mesh2D, f: Fighter, state: ClashState) {
      if (f.state === 'hitstun' && state.hitstop > 0) paintOver(body, Phaser.TintModes.ADD, 0x28110a)
      else if (f.state === 'attack' && f.move === 'super') paintOver(body, Phaser.TintModes.ADD, 0x2a1c08)
      else paintOver(body, Phaser.TintModes.MULTIPLY, 0xffffff)
    }

    /** The air a fast limb moves: a tapered crescent that lives only while the strike does. */
    swing(f: Fighter, x: number, y: number, zoom: number, reduced: boolean) {
      const move = moveOf(f)
      if (reduced || f.state !== 'attack' || !move || move.projectile || move.level === 'throw' || f.move === 'super') return
      const t = (f.frame - move.startup + 1) / (move.active + 4)
      if (t < 0 || t > 1) return
      const alpha = 0.62 * (1 - t), color = f.moveOnBeat ? 0xffe08a : 0xffffff, d = f.facing
      const fist = motionReach(move.box[0] + move.box[2])
      if (f.move === 'low' || move.level === 'low') crescent(this.over, x, y - 26 * zoom, (fist + 26) * zoom, -100, 8, d, color, alpha, 0.3, 0.26)
      else if (f.move === 'air' || move.level === 'high') crescent(this.over, x, y - 120 * zoom, 190 * zoom, 60, -38, d, color, alpha, 0.3)
      else if (f.move === 'antiair') crescent(this.over, x - d * 20 * zoom, y - 150 * zoom, 178 * zoom, -45, 68, d, color, alpha, 0.36)
      else if ((move.hits ?? 1) === 1 && f.move !== 'jab') crescent(this.over, x - d * 40 * zoom, y - 150 * zoom, (fist + 44) * zoom, 74, 4, d, color, alpha, 0.2, 0.62)
    }

    particles(sx: (x: number) => number, sy: (y: number) => number, zoom: number, k: number) {
      const g = this.fx
      for (const s of this.shards) {
        s.age += k; s.x += s.vx * k; s.y += s.vy * k
        const left = Math.max(0, 1 - s.age / s.life)
        if (s.size > 8) { s.vx *= 1 - 0.07 * k; g.fillStyle(s.color, 0.28 * left).fillCircle(sx(s.x), sy(s.y), (s.size + s.age) * zoom) }
        else { s.vy -= 0.55 * k; g.lineStyle(s.size * left * zoom, s.color, 1).lineBetween(sx(s.x), sy(s.y), sx(s.x - s.vx * 2.4), sy(s.y - s.vy * 2.4)) }
      }
      this.shards = this.shards.filter(s => s.age < s.life)
      for (const b of this.bursts) {
        const t = b.age / b.life, x = sx(b.x), y = sy(b.y), r = b.size * zoom
        b.age += k
        if (b.kind === 'ring') g.lineStyle(12 * (1 - t) * zoom, b.color, 1 - t).strokeCircle(x, y, r * (0.3 + 0.7 * (1 - (1 - t) ** 3)))
        else if (b.kind === 'block') { crescent(g, x - b.dir * 26 * zoom, y, r * (1.1 + t), -60, 60, b.dir, b.color, 0.8 * (1 - t), 0.2); star(g, x, y, r * 0.6 * (1 - t), 6, b.turn, 0xffffff) }
        else {
          const grow = 0.55 + 0.6 * Math.min(1, t * 4), fade = t < 0.45 ? 1 : 1 - (t - 0.45) / 0.55
          star(g, x, y, r * grow * 1.28, 9, b.turn, 0x15101c, fade * 0.9); star(g, x, y, r * grow * 1.08, 9, b.turn, b.color, fade); star(g, x, y, r * grow * 0.66, 8, b.turn + 0.3, 0xfff8e8, fade)
        }
      }
      this.bursts = this.bursts.filter(b => b.age < b.life)
      for (const l of this.labels) {
        l.age += k
        const pop = l.age < 6 ? 1.5 - l.age / 12 : 1
        l.text.setPosition(sx(l.x), sy(Math.min(352, l.y) + l.age * 0.7)).setScale(Math.max(0.5 * ratio * 0.5, zoom * 0.5) * pop).setAlpha(Math.min(1, (48 - l.age) / 14)).setAngle(-4)
        if (l.age >= 48) l.text.setVisible(false)
      }
      this.labels = this.labels.filter(l => l.age < 48)
    }

    /** Training: the active hitbox and the body box, so players can learn ranges. */
    trainingBoxes(f: Fighter, sx: (x: number) => number, sy: (y: number) => number, zoom: number) {
      const g = this.over, move = f.state === 'attack' ? moveOf(f) : null
      if (move && f.frame > move.startup && f.frame <= move.startup + move.active && !move.projectile) {
        const [ahead, bottom, w, h] = move.box, x0 = f.facing > 0 ? f.x + ahead : f.x - ahead - w
        g.fillStyle(0xff3b3b, 0.16).fillRect(sx(x0), sy(f.y + bottom + h), w * zoom, h * zoom).lineStyle(2 * ratio, 0xff3b3b, 0.9).strokeRect(sx(x0), sy(f.y + bottom + h), w * zoom, h * zoom)
      }
      const h = f.state === 'crouch' ? BODY.crouch : BODY.stand
      g.lineStyle(ratio, 0x3fff8f, 0.4).strokeRect(sx(f.x - BODY.half), sy(f.y + h), BODY.half * 2 * zoom, h * zoom)
    }
  }
  const motionReach = (box: number) => Math.min(190, box + 30)

  const [width, height] = size()
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, backgroundColor: '#0d0914', banner: false, audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    scale: { mode: Phaser.Scale.NONE, width, height },
    fps: { target: 60 }, scene: ClashScene,
    render: { antialias: true },
  })
  function fit() {
    if (disposed || !game.isBooted) return
    const [w, h] = size()
    game.scale.resize(w, h)
    game.canvas.style.width = '100%'; game.canvas.style.height = '100%'
  }
  game.events.once(Phaser.Core.Events.READY, fit)
  const resize = new ResizeObserver(fit)
  resize.observe(parent)
  return {
    destroy() {
      disposed = true; resize.disconnect(); game.destroy(true)
      if (game.isBooted && !game.loop.running) game.loop.wake()
    },
  }
}
