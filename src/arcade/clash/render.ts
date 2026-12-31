/**
 * TEKNO K.O. (antes DANZ CLASH) — Phaser renderer. The fighters are drawn poses on a deformable
 * mesh (see motion.ts) over painted scenery layers (see scenery.ts); it never changes the
 * simulation. The fixed 60 Hz step runs here so the game loop and the drawing share one
 * requestAnimationFrame.
 */
import Phaser from 'phaser'
import { BEAT_FRAMES, STAGE, defOf, risen, type ClashState, type Fighter, type PlayerId } from './engine'
import { fighterArt } from './fighters'
import { drawShot, moveFx, superFx } from './fx'
import { POSES, TILE, bend, fighterMotion, motionArt, type Motion } from './motion'
import { HORIZON, LAYERS, paintDancer, type Layer } from './scenery'
import { ART_H, LABELS, RIM, STEP, Show, hex, labelPop, labelY, type ClashStage, type ClashStageHooks, type LabelName } from './show'

const UNIT = ART_H / TILE.standing
const COLS = 18, ROWS = 14
/** Lines of the RETRO picture; the page scales them up without smoothing. */
const RETRO_LINES = 270
/** Phaser 4.2 meshes have tint fields that its typings do not list yet. */
const paintOver = (mesh: Phaser.GameObjects.Mesh2D, mode: number, color: number) => { Object.assign(mesh, { tintMode: mode, tint: color }) }

interface Puppet {
  body: Phaser.GameObjects.Mesh2D; mirror: Phaser.GameObjects.Mesh2D; ghosts: Phaser.GameObjects.Mesh2D[]
  /** Last few drawn bodies, for the afterimages of fast moves. */
  trail: { vertices: number[]; x: number }[]
}

export function createClashStage(parent: HTMLElement, hooks: ClashStageHooks, retro = true): ClashStage {
  let disposed = false
  // Real pixels, so the drawings stay sharp on a phone; it drops to 1 if the device cannot keep up.
  let ratio = Math.min(2, Math.max(1, window.devicePixelRatio || 1))
  const show = new Show(hooks)
  const size = () => {
    if (retro) ratio = RETRO_LINES / (parent.clientHeight || 540)
    return [Math.max(1, Math.round((parent.clientWidth || 960) * ratio)), Math.max(1, Math.round((parent.clientHeight || 540) * ratio))] as const
  }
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
    pool = new Map<LabelName, Phaser.GameObjects.Text[]>()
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
        this.pool.set(name, [0, 1].map(() => this.add.text(0, 0, text, { fontFamily: '"Clash Anton", Impact, Arial Black, Arial', fontSize: fontSize * 2, color, stroke: '#0b0b0f', strokeThickness: 11, padding: { x: 8, y: 6 } }).setOrigin(0.5).setDepth(6).setVisible(false)))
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
      return { body: mesh(1), mirror: mesh(-2).setAlpha(0.16), ghosts: [mesh(0.4), mesh(0.5)].map(g => { paintOver(g, Phaser.TintModes.FILL, hex(defOf(f).color)); return g.setVisible(false) }), trail: [] }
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

    update() {
      if (disposed) return
      const took = show.advance(this.game.loop.now)
      // Going under the screen's own pixels blurs the picture, so only a really slow device gets there.
      if (!retro && ratio > 0.6 && show.struggling(took, ratio > 1 ? 18.5 : 40)) { ratio = ratio > 1.4 ? 1.4 : ratio > 1 ? 1 : 0.6; fit() }
      this.draw(show.picture(hooks.read()), hooks.paused() ? 0 : Math.min(3, took / STEP))
    }

    draw(state: ClashState, k: number) {
      const reduced = hooks.reducedMotion, [a, b] = state.fighters
      const W = this.scale.width, H = this.scale.height
      const time = state.frame / 60 * 1000
      const { zoom, ground, pulse, shakeX, sx, sy } = show.view(state, W, H, k)
      this.backdrop(state, W, ground, zoom, shakeX, pulse, reduced || Boolean(hooks.calm?.()))
      this.vignette.setDisplaySize(W, H)

      this.over.clear(); this.fx.clear(); this.under.clear()
      if (show.superDim > 0) { this.under.fillStyle(0x07040c, Math.min(0.66, show.superDim / 34)).fillRect(0, 0, W, H); show.superDim -= k }
      const order = a.state === 'attack' || (b.state !== 'attack' && a.state === 'win') ? [1, 0] : [0, 1]
      order.forEach((index, n) => this.drawFighter(state, index as PlayerId, 1 + n * 0.5, sx, sy, zoom, k, reduced))
      for (const p of state.projectiles) drawShot(this.over, p, defOf(state.fighters[p.owner]), sx, sy, zoom, time, reduced)
      state.fighters.forEach((f, i) => { if (f.state === 'attack' && f.move === 'super') superFx(this.fx, { width: W, height: H }, f, state.fighters[i ? 0 : 1], sx, sy, zoom, time, reduced) })
      show.particles(this.fx, sx, sy, zoom, k)
      this.words(sx, sy, zoom)
      if (show.flash > 0) { this.fx.fillStyle(0xfff4e0, show.flash / 26).fillRect(0, 0, W, H); show.flash -= k }
    }

    backdrop(state: ClashState, W: number, ground: number, zoom: number, shakeX: number, pulse: number, reduced: boolean) {
      const off = show.camX - STAGE.width / 2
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
      if (stageName === 'puerta') {
        // Rain, slanted, brighter near the lamps.
        for (let i = 0; i < 90; i++) {
          const fall = reduced ? 0 : t * (640 + i % 5 * 90), x = lx((i * 173.3) % 1700 - 150, 0.8), y = (((i * 97.7 + fall) % 620) - 20) * zoom
          g.lineStyle(Math.max(1, 1.6 * zoom), 0xbcd4ff, i % 3 ? 0.16 : 0.32).lineBetween(x, y, x - 7 * zoom, y + 30 * zoom)
        }
        g.fillStyle(0xff4f8f, 0.04 + pulse * 0.05).fillCircle(lx(700, 0.65), ground - 500 * zoom, 260 * zoom)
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
      const lying = f.y <= 0 && (f.state === 'ko' || (f.state === 'knockdown' && risen(f) < 34))
      const wide = (lying ? 250 : 170) - Math.min(90, f.y / 3)
      const shadowX = x - (lying ? f.facing * 60 * zoom : 0)
      g.fillStyle(0x05030a, 0.3).fillEllipse(shadowX, sy(0) + 3 * zoom, wide * zoom, 26 * zoom)
      g.fillStyle(0x05030a, 0.45).fillEllipse(shadowX, sy(0) + 3 * zoom, wide * 0.72 * zoom, 16 * zoom)
      if (f.state === 'attack' && f.move === 'super') for (const [r, alpha] of [[190, 0.1], [140, 0.14], [96, 0.18]]) g.fillStyle(hex(defOf(f).color), alpha).fillCircle(x, y - 150 * zoom, r * zoom)
      const rattle = show.rattle(f, state, zoom)
      if (puppet) {
        if (show.land[index] > 0) { motion.stretch *= 1 - 0.1 * show.land[index] / 9; show.land[index] -= k }
        this.shape(motion, f.facing, zoom, puppet.body.vertices)
        puppet.body.setPosition(x + rattle, y).setDepth(depth)
        this.shape(motion, f.facing, zoom, puppet.mirror.vertices, -0.42)
        puppet.mirror.setPosition(x + rattle, sy(0) + (f.y * 0.42 + 4) * zoom)
        this.tint(puppet.body, f, state, show.white[index]); if (show.white[index] > 0) show.white[index] -= k
        const fast = show.fast(f)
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
      if (!reduced) show.swing(this.over, f, x, y, zoom, reduced)
      moveFx(this.over, f, sx, sy, zoom, reduced)
      show.status(this.over, f, state, x, y, zoom)
      if (hooks.boxes) show.trainingBoxes(this.over, f, sx, sy, zoom, retro ? 1 : ratio)
    }

    tint(body: Phaser.GameObjects.Mesh2D, f: Fighter, state: ClashState, white: number) {
      if (white > 0) { paintOver(body, Phaser.TintModes.FILL, 0xfff6e8); return }
      if (f.state === 'hitstun' && state.hitstop > 0) paintOver(body, Phaser.TintModes.ADD, 0x28110a)
      else if (f.state === 'attack' && f.move === 'super') paintOver(body, Phaser.TintModes.ADD, 0x2a1c08)
      else paintOver(body, Phaser.TintModes.MULTIPLY, 0xffffff)
    }

    words(sx: (x: number) => number, sy: (y: number) => number, zoom: number) {
      for (const list of this.pool.values()) for (const text of list) text.setVisible(false)
      for (const l of show.labels) {
        const text = this.pool.get(l.name)!.find(t => !t.visible)
        text?.setVisible(true).setPosition(sx(l.x), sy(labelY(l))).setScale(Math.max(0.25 * ratio, zoom * 0.5) * labelPop(l)).setAlpha(Math.min(1, (48 - l.age) / 14)).setAngle(-4)
      }
    }
  }

  const [width, height] = size()
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, backgroundColor: '#0d0914', banner: false, audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    scale: { mode: Phaser.Scale.NONE, width, height },
    fps: { target: 60 }, scene: ClashScene,
    render: { antialias: !retro },
  })
  function fit() {
    if (disposed || !game.isBooted) return
    const [w, h] = size()
    game.scale.resize(w, h)
    Object.assign(game.canvas.style, { width: '100%', height: '100%', imageRendering: retro ? 'pixelated' : '' })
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
