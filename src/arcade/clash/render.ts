/**
 * TEKNO K.O. (antes DANZ CLASH) — Phaser renderer. Draws the cel-shaded fighter art as a
 * cut-out rig (legs, torso, head and fist pivoting at their joints) from the engine state, with the
 * old stick puppet as a fallback if an image cannot load; it never changes the simulation. The fixed 60 Hz step runs here so the
 * game loop and the drawing share one requestAnimationFrame.
 */
import Phaser from 'phaser'
import { fighterMotion, MOTION_TILE, motionFrames } from './motion'
import { BEAT_FRAMES, BODY, STAGE, defOf, moveOf, type ClashEvent, type ClashState, type Fighter } from './engine'
import { fighterArt, rigOf, type FighterRig } from './fighters'

export type ClashStageName = 'pista' | 'estudio'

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
const hex = (color: string) => Number.parseInt(color.slice(1), 16)
const ease = (t: number) => 1 - (1 - t) * (1 - t)
/** World height of a standing fighter sprite (feet to top of the head). */
const ART_H = 300
const DEG = Math.PI / 180

interface Spark { x: number; y: number; life: number; color: number; big: boolean }
interface Dust { x: number; y: number; life: number; dir: number }

/**
 * The portrait cut into pieces that share one texture: back leg, front leg, torso with arms,
 * head and the front fist. Each piece pivots at its joint (hip, waist, neck), so the fighter
 * breathes, steps, crouches, kicks and falls instead of only leaning as one card.
 */
interface Rig {
  back: Phaser.GameObjects.Image; front: Phaser.GameObjects.Image; torso: Phaser.GameObjects.Image
  head: Phaser.GameObjects.Image; fist: Phaser.GameObjects.Image | null; ghost: Phaser.GameObjects.Image
  w: number; h: number; data: FighterRig
  /** Recent screen positions for the afterimage, and the landing squash timer. */
  trail: { x: number; y: number }[]; land: number
  /** Recent screen positions of the front foot, for the kick swoosh. */
  feet: Pt[]
}
/** Joint angles in degrees: positive leans the piece forward (towards the rival). */
interface RigPose { body: number; torso: number; head: number; back: number; front: number; legSy: number; bob: number; du: number; sx: number; sy: number; fist: number; fistReach: number; fistRise: number; ghost: boolean }
const OVERLAP = 0.03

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
    rigs: (Rig | null)[] = [null, null]
    motionSprites: (Phaser.GameObjects.Image | null)[] = []
    dust: Dust[] = []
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
        const sheet = 'motion-' + f.def
        if (!this.textures.exists(sheet)) this.load.image(sheet, '/arcade/tekno-ko/motion/' + f.def + '.webp')
      }
    }
    create() {
      this.rigs = hooks.read().fighters.map(f => this.buildRig(f))
      this.motionSprites = hooks.read().fighters.map(f => {
        const key = 'motion-' + f.def
        if (!this.textures.exists(key)) return null
        const texture = this.textures.get(key)
        const { width, height, anchorX, baseline } = MOTION_TILE
        motionFrames.forEach((name, i) => {
          if (!texture.has(name)) texture.add(name, 0, (i % 3) * width, Math.floor(i / 3) * height, width, height)
        })
        return this.add.image(0, 0, key, 'guard').setOrigin(anchorX / width, baseline / height).setVisible(false)
      })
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
    /** World units: x along the stage, y downwards from the floor line (negative is up). */
    paintSet(g: Phaser.GameObjects.Graphics) {
      if (hooks.stage === 'estudio') this.paintStudio(g); else this.paintClub(g)
      g.fillStyle(0x000000, 0.35).fillRect(-1600, -1400, 1600 + STAGE.left - 30, 1800)
      g.fillRect(STAGE.right + 30, -1400, 1700, 1800)
    }
    /** DANZ night: DJ booth, speaker stacks, truss and a crowd behind the barrier. */
    paintClub(g: Phaser.GameObjects.Graphics) {
      g.fillStyle(0x120e1b, 1).fillRect(-1600, -1400, 4600, 1400)
      // Back wall panels with acoustic foam
      for (let x = -200; x < 1700; x += 120) { g.fillStyle(0x1a1526, 1).fillRect(x, -560, 112, 440); g.fillStyle(0x221b31, 1); for (let y = -540; y < -140; y += 40) g.fillTriangle(x + 8, y + 30, x + 56, y, x + 104, y + 30) }
      // Truss with lamps
      g.fillStyle(0x3b3448, 1).fillRect(-200, -575, 1900, 14).fillRect(-200, -540, 1900, 6)
      g.lineStyle(3, 0x3b3448, 1); for (let x = -200; x < 1700; x += 40) g.lineBetween(x, -561, x + 20, -540).lineBetween(x + 20, -540, x + 40, -561)
      // Speaker stacks
      for (const x of [150, 1130]) {
        for (let k = 0; k < 3; k++) { const y = -130 - k * 120; g.fillStyle(0x0d0b12, 1).fillRect(x, y - 110, 120, 110); g.fillStyle(0x2a2436, 1).fillCircle(x + 60, y - 62, 40); g.fillStyle(0x0d0b12, 1).fillCircle(x + 60, y - 62, 18); g.fillStyle(0x2a2436, 1).fillCircle(x + 60, y - 98, 8) }
      }
      // DJ booth with two decks and the DANZ sign
      g.fillStyle(0x0d0b12, 1).fillRect(520, -250, 360, 130)
      g.fillStyle(0xff2f6d, 1).fillRect(520, -255, 360, 8)
      g.fillStyle(0x2a2436, 1).fillRect(540, -280, 320, 30)
      g.fillStyle(0x15111d, 1).fillCircle(610, -268, 24).fillCircle(790, -268, 24)
      g.fillStyle(0x3fd0ff, 1).fillRect(680, -276, 40, 16)
      g.lineStyle(6, 0xff2f6d, 1).strokeRoundedRect(560, -470, 280, 100, 18)
      g.lineStyle(3, 0xffd23f, 1).strokeRoundedRect(572, -458, 256, 76, 12)
      g.fillStyle(0xffffff, 1)
      // D A N Z in blocky strokes
      const L = (x: number, y: number, w: number, h: number) => g.fillRect(x, y, w, h)
      L(598, -446, 10, 52); L(598, -446, 30, 10); L(598, -404, 30, 10); L(626, -438, 10, 36)
      L(652, -446, 10, 52); L(684, -446, 10, 52); L(652, -446, 42, 10); L(652, -422, 42, 8)
      L(712, -446, 10, 52); L(742, -446, 10, 52); g.fillTriangle(712, -446, 724, -446, 752, -394); g.fillTriangle(712, -446, 742, -394, 752, -394)
      L(768, -446, 38, 10); L(768, -404, 38, 10); g.fillTriangle(796, -436, 806, -436, 778, -404); g.fillTriangle(796, -436, 768, -404, 778, -404)
      // Barrier and dance floor
      g.fillStyle(0x0b0910, 1).fillRect(-1600, -120, 4600, 22)
      g.fillStyle(0x2a2338, 1).fillRect(-1600, -100, 4600, 100)
      g.fillStyle(0x1d1828, 1).fillRect(-1600, 0, 4600, 400)
      for (let i = -2; i <= 16; i++) { g.lineStyle(2, i % 2 ? 0x3a2f50 : 0x2d2440, 1).lineBetween(i * 100, 0, 700 + (i * 100 - 700) * 1.6, 70) }
    }
    /** DANZ studio: music desk, fashion corner with mannequin, 3D printer shelf. */
    paintStudio(g: Phaser.GameObjects.Graphics) {
      g.fillStyle(0x2b2230, 1).fillRect(-1600, -1400, 4600, 1400)
      g.fillStyle(0x342a3a, 1); for (let x = -200; x < 1700; x += 90) g.fillRect(x, -600, 4, 600)
      // Window with city lights
      g.fillStyle(0x0f1630, 1).fillRect(560, -520, 280, 200); g.lineStyle(10, 0x1a1420, 1).strokeRect(560, -520, 280, 200).lineBetween(700, -520, 700, -320)
      g.fillStyle(0xffd23f, 0.8); for (let i = 0; i < 18; i++) g.fillRect(575 + ((i * 53) % 250), -350 - ((i * 37) % 120), 6, 8)
      // Posters
      for (const [x, c] of [[120, 0xff2f6d], [260, 0x3fd0ff], [1040, 0xc8ff3f], [1180, 0xffd23f]] as const) { g.fillStyle(c, 1).fillRect(x, -500, 100, 140); g.fillStyle(0x0b0b0f, 0.7).fillRect(x + 12, -470, 76, 50).fillRect(x + 12, -400, 50, 10) }
      // Music desk with monitors
      g.fillStyle(0x15101b, 1).fillRect(80, -230, 330, 22).fillRect(100, -208, 16, 208).fillRect(374, -208, 16, 208)
      g.fillStyle(0x0b0b0f, 1).fillRect(110, -330, 120, 90).fillRect(260, -330, 120, 90)
      g.fillStyle(0x3fd0ff, 0.6).fillRect(118, -322, 104, 74); g.fillStyle(0xff2f6d, 0.6).fillRect(268, -322, 104, 74)
      g.fillStyle(0x2a2436, 1).fillRect(140, -252, 210, 20)
      // Fashion corner: mannequin and rail
      g.fillStyle(0xd9c7b0, 1).fillEllipse(1020, -300, 70, 120).fillRect(1014, -240, 12, 150).fillRect(985, -92, 70, 10)
      g.lineStyle(8, 0x8f8f9f, 1).lineBetween(1100, -360, 1300, -360).lineBetween(1110, -360, 1110, 0).lineBetween(1290, -360, 1290, 0)
      for (const [x, c] of [[1140, 0x1f7bff], [1190, 0x0b0b0f], [1240, 0xe8213a]] as const) g.fillStyle(c, 1).fillRect(x, -350, 40, 130)
      // 3D printer on a shelf
      g.fillStyle(0x15101b, 1).fillRect(470, -200, 140, 12)
      g.lineStyle(6, 0x8f8f9f, 1).strokeRect(490, -300, 100, 100); g.fillStyle(0xff8a1f, 1).fillRect(520, -230, 40, 28)
      // Floor: wooden boards
      g.fillStyle(0x4a3426, 1).fillRect(-1600, 0, 4600, 400)
      for (let i = -2; i <= 16; i++) g.lineStyle(2, 0x3a281d, 1).lineBetween(i * 100, 0, 700 + (i * 100 - 700) * 1.6, 70)
      g.fillStyle(0x1e1622, 1).fillRect(-1600, -14, 4600, 14)
    }
    /** Moving parts of the set, drawn every frame behind the fighters. */
    backdrop(state: ClashState, sx: (x: number) => number, sy: (y: number) => number, zoom: number, time: number, reduced: boolean, pulse: number) {
      const g = this.g
      const beatIndex = Math.floor(state.frame / BEAT_FRAMES)
      if (hooks.stage === 'estudio') {
        // Hanging bulbs swaying a little, glowing on the beat.
        for (let i = 0; i < 6; i++) {
          const x = 150 + i * 220, sway = reduced ? 0 : Math.sin(time / 900 + i) * 10
          g.lineStyle(2 * zoom, 0x0b0b0f, 1).lineBetween(sx(x), sy(620), sx(x + sway), sy(540))
          g.fillStyle(0xffd23f, 0.15 + pulse * 0.25).fillCircle(sx(x + sway), sy(530), 34 * zoom)
          g.fillStyle(0xfff2a8, 1).fillCircle(sx(x + sway), sy(530), 10 * zoom)
        }
        return
      }
      // Truss lamps flash in a chase pattern on the beat
      for (let i = 0; i < 14; i++) {
        const lit = (i + beatIndex) % 3 === 0
        g.fillStyle(lit ? (i % 2 ? 0xff2f6d : 0x3fd0ff) : 0x2a2340, lit ? 0.5 + pulse * 0.5 : 1).fillCircle(sx(i * 100 + 50), sy(545), 9 * zoom)
      }
      // Sweeping light beams
      if (!reduced) for (let i = 0; i < 4; i++) {
        const ox = 200 + i * 340, ang = Math.sin(time / 1300 + i * 1.7) * 0.5
        const len = 620, spread = 70
        const tx = ox + Math.sin(ang) * len, ty = 545 - Math.cos(ang) * len
        g.fillStyle(i % 2 ? 0xff2f6d : 0x3fd0ff, 0.07 + pulse * 0.05).fillTriangle(sx(ox), sy(545), sx(tx - spread), sy(ty), sx(tx + spread), sy(ty))
      }
      // Crowd behind the barrier bouncing on the beat
      for (let i = 0; i < 26; i++) {
        const x = -40 + i * 58 + (i % 3) * 9
        const jump = reduced ? 0 : Math.max(0, pulse - (i % 4) * 0.15) * 16
        const y = 118 + (i % 2) * 12 + jump
        const tone = i % 3 === 0 ? 0x0c0a12 : i % 3 === 1 ? 0x100d18 : 0x0a080f
        g.fillStyle(tone, 1).fillEllipse(sx(x), sy(y - 34), 46 * zoom, 64 * zoom).fillCircle(sx(x), sy(y + 16), 18 * zoom)
        if (i % 5 === 2 && !reduced) g.lineStyle(9 * zoom, tone, 1).lineBetween(sx(x + 14), sy(y - 8), sx(x + 24 + jump), sy(y + 46 + jump))
      }
      g.fillStyle(0x0b0910, 1).fillRect(sx(-1600), sy(120), 4600 * zoom, 22 * zoom)
    }
    drawShot(p: ClashState['projectiles'][number], owner: ReturnType<typeof defOf>, sx: (x: number) => number, sy: (y: number) => number, zoom: number, time: number, reduced: boolean) {
      const o = this.over, dir = Math.sign(p.vx) || 1, x = sx(p.x), y = sy(p.y), z = zoom
      const look = owner.moves.special.projectile?.look ?? 'tag'
      const wob = reduced ? 0 : Math.sin(time / 50)
      if (look === 'pins') {
        for (const dy of [-12, 0, 12]) {
          const tail = x - dir * 40 * z, head = x + dir * 18 * z, yy = y + dy * z + wob * dy * 0.1 * z
          o.lineStyle(3 * z, 0xd8dde8, 1).lineBetween(tail, yy - dy * 0.3 * z, head, yy)
          o.fillStyle(0x5fd4ff, 1).fillCircle(tail, yy - dy * 0.3 * z, 5 * z)
        }
      } else if (look === 'match') {
        o.lineStyle(6 * z, 0xe9c98f, 1).lineBetween(x - dir * 24 * z, y, x + dir * 14 * z, y)
        o.fillStyle(0xe8213a, 1).fillCircle(x + dir * 16 * z, y, 6 * z)
        o.fillStyle(0xffb020, 0.9).fillCircle(x + dir * 22 * z, y - (3 + wob * 2) * z, (8 + wob * 2) * z)
        o.fillStyle(0xfff2a8, 1).fillCircle(x + dir * 21 * z, y - 2 * z, 4 * z)
      } else if (look === 'bills') {
        for (let i = 0; i < 3; i++) {
          const bx = x - dir * i * 18 * z, by = y + (i - 1) * 12 * z + (reduced ? 0 : Math.sin(time / 80 + i * 2) * 6 * z)
          o.fillStyle(0x2f9e57, 1).fillRect(bx - 18 * z, by - 9 * z, 36 * z, 18 * z)
          o.lineStyle(2 * z, 0x0b3b20, 1).strokeRect(bx - 18 * z, by - 9 * z, 36 * z, 18 * z)
          o.fillStyle(0xc8ffd8, 1).fillCircle(bx, by, 5 * z)
        }
      } else if (look === 'missile') {
        o.fillStyle(0xff4fa8, 0.5).fillTriangle(x - dir * 22 * z, y - 8 * z, x - dir * 22 * z, y + 8 * z, x - dir * (52 + wob * 8) * z, y)
        o.fillStyle(0xd8dde8, 1).fillRect(dir > 0 ? x - 22 * z : x - 10 * z, y - 8 * z, 32 * z, 16 * z)
        o.fillStyle(0xe8213a, 1).fillTriangle(x + dir * 10 * z, y - 8 * z, x + dir * 10 * z, y + 8 * z, x + dir * 26 * z, y)
        o.fillStyle(0x3a3a40, 1).fillTriangle(x - dir * 22 * z, y - 8 * z, x - dir * 14 * z, y - 8 * z, x - dir * 26 * z, y - 18 * z).fillTriangle(x - dir * 22 * z, y + 8 * z, x - dir * 14 * z, y + 8 * z, x - dir * 26 * z, y + 18 * z)
      } else if (look === 'axe') {
        // Spinning toy axe: wooden handle and a grey blade.
        const a = reduced ? 0 : time / 40 * dir
        const hx = Math.cos(a) * 26 * z, hy = Math.sin(a) * 26 * z
        o.lineStyle(7 * z, 0xa8743a, 1).lineBetween(x - hx, y - hy, x + hx, y + hy)
        o.fillStyle(0xc9ced8, 1).fillTriangle(x + hx, y + hy, x + hx * 0.4 - hy * 0.9, y + hy * 0.4 + hx * 0.9, x + hx * 0.4 + hy * 0.2, y + hy * 0.4 - hx * 0.2)
        o.lineStyle(2 * z, 0x0b0b0f, 1).strokeTriangle(x + hx, y + hy, x + hx * 0.4 - hy * 0.9, y + hy * 0.4 + hx * 0.9, x + hx * 0.4 + hy * 0.2, y + hy * 0.4 - hx * 0.2)
      } else if (look === 'pixel') {
        // A dead pixel crawling on the floor, flickering through RGB before it pops.
        const c = [0xff2f6d, 0x3fff8f, 0x3fd0ff][Math.floor(time / 90) % 3]
        const k = reduced ? 1 : 1 + Math.sin(time / 60) * 0.12
        o.fillStyle(0x0b0b0f, 1).fillRect(x - 20 * z * k, y - 20 * z * k, 40 * z * k, 40 * z * k)
        o.fillStyle(c, 1).fillRect(x - 15 * z * k, y - 15 * z * k, 30 * z * k, 30 * z * k)
        o.fillStyle(0xffffff, 0.8).fillRect(x - 15 * z * k, y - 15 * z * k, 10 * z * k, 10 * z * k)
      } else {
        o.fillStyle(hex(owner.accent), 1).fillRect(x - (p.w / 2) * z, sy(p.y + p.h / 2), p.w * z, p.h * z)
        o.lineStyle(2 * z, hex(owner.color), 1).lineBetween(sx(p.x - p.vx * 3), y, sx(p.x - p.vx * 7), y)
      }
    }
    /** Per-fighter DROP show, drawn over everything while the super is active. */
    superFx(f: Fighter, d: Fighter, sx: (x: number) => number, sy: (y: number) => number, zoom: number, time: number, reduced: boolean) {
      const move = moveOf(f); if (!move) return
      const t = Math.min(1, f.frame / (move.startup + move.active)), z = zoom
      const fx = this.fx, dx = sx(d.x), dy = sy(d.y)
      const wob = reduced ? 0 : Math.sin(time / 45)
      switch (f.def) {
        case 'juanfranela': {
          // The blue-eyed dog takes the measurements, then a giant ball of yarn.
          const ang = reduced ? 0 : time / 120
          const hx = dx + Math.cos(ang) * 70 * z, hy = dy - (150 + Math.sin(ang) * 50) * z
          fx.fillStyle(0x8f8f9f, 1).fillEllipse(hx, hy, 70 * z, 58 * z)
          fx.fillStyle(0xf4f0e6, 1).fillEllipse(hx, hy + 10 * z, 44 * z, 34 * z)
          fx.fillStyle(0x8f8f9f, 1).fillTriangle(hx - 30 * z, hy - 14 * z, hx - 18 * z, hy - 44 * z, hx - 6 * z, hy - 20 * z).fillTriangle(hx + 30 * z, hy - 14 * z, hx + 18 * z, hy - 44 * z, hx + 6 * z, hy - 20 * z)
          fx.fillStyle(0x5fd4ff, 1).fillCircle(hx - 12 * z, hy - 4 * z, 6 * z).fillCircle(hx + 12 * z, hy - 4 * z, 6 * z)
          fx.fillStyle(0x0b0b0f, 1).fillCircle(hx, hy + 8 * z, 6 * z)
          fx.lineStyle(4 * z, 0xffd23f, 0.9).lineBetween(sx(f.x), sy(f.y + 160), hx, hy)
          if (t > 0.75) { fx.fillStyle(0x5fd4ff, 1).fillCircle(dx, dy - 300 * z * (1 - (t - 0.75) * 4), 60 * z); fx.lineStyle(4 * z, 0x1f6fa8, 1).strokeCircle(dx, dy - 300 * z * (1 - (t - 0.75) * 4), 60 * z) }
          break
        }
        case 'chicharro':
          for (let i = 0; i < 4; i++) {
            const r = ((t * 4 + i / 4) % 1) * 420 * z
            fx.lineStyle(10 * z, i % 2 ? 0xe8213a : 0xf4f0e6, 0.8 * (1 - r / (420 * z))).strokeCircle(sx(f.x), sy(f.y + 140), r)
          }
          break
        case 'jokannon': {
          const y = dy - (700 - 560 * Math.min(1, t * 1.3)) * z
          fx.fillStyle(0xff8a1f, 1).fillRoundedRect(dx - 90 * z, y - 140 * z, 180 * z, 140 * z, 30 * z)
          fx.lineStyle(6 * z, 0x0b0b0f, 1).strokeRoundedRect(dx - 90 * z, y - 140 * z, 180 * z, 140 * z, 30 * z)
          for (let i = 1; i < 4; i++) fx.lineBetween(dx - 90 * z + i * 45 * z, y - 140 * z, dx - 90 * z + i * 45 * z, y - 60 * z)
          for (let i = 0; i < 5; i++) fx.lineStyle(2 * z, 0xffb060, 0.6).lineBetween(dx - 80 * z, y - (20 + i * 25) * z, dx + 80 * z, y - (20 + i * 25) * z)
          break
        }
        case 'luismisil': {
          if (t < 0.6) {
            const k = t / 0.6, mx = dx + (1 - k) * 200 * z, my = dy - (900 * (1 - k) + 120) * z
            fx.fillStyle(0xff4fa8, 0.6).fillTriangle(mx - 14 * z, my - 30 * z, mx + 14 * z, my - 30 * z, mx + 60 * z, my - 160 * z)
            fx.fillStyle(0xd8dde8, 1).fillRect(mx - 14 * z, my - 50 * z, 28 * z, 60 * z)
            fx.fillStyle(0xe8213a, 1).fillTriangle(mx - 14 * z, my + 10 * z, mx + 14 * z, my + 10 * z, mx, my + 34 * z)
          } else {
            const k = (t - 0.6) / 0.4
            fx.fillStyle(0xffd23f, 0.8 * (1 - k)).fillCircle(dx, dy - 120 * z, (80 + 220 * k) * z)
            fx.fillStyle(0xff4fa8, 0.7 * (1 - k)).fillCircle(dx, dy - 120 * z, (40 + 140 * k) * z)
          }
          break
        }
        case 'roncero': {
          fx.fillStyle(0xfff2a8, 0.18).fillTriangle(sx(f.x), sy(620), sx(f.x) - 120 * z, sy(f.y), sx(f.x) + 120 * z, sy(f.y))
          for (let i = 0; i < 30; i++) {
            const px = dx + Math.sin(i * 12.9) * 220 * z, py = dy - ((i * 37 + t * 900) % 520) * z
            fx.fillStyle([0xff2f6d, 0x3fd0ff, 0xffd23f, 0xc8ff3f][i % 4], 1).fillRect(px, py, 10 * z, (6 + wob * 3) * z)
          }
          break
        }
        case 'monolito': {
          const cy = dy - 150 * z, r = (90 - 30 * Math.min(1, t * 2)) * z
          fx.lineStyle(6 * z, 0xff2f2f, 0.95).strokeCircle(dx, cy, r).lineBetween(dx - r * 1.4, cy, dx - r * 0.5, cy).lineBetween(dx + r * 0.5, cy, dx + r * 1.4, cy).lineBetween(dx, cy - r * 1.4, dx, cy - r * 0.5).lineBetween(dx, cy + r * 0.5, dx, cy + r * 1.4)
          fx.fillStyle(0xffd400, 0.12).fillRect(0, 0, this.scale.width, this.scale.height)
          break
        }
        case 'cosanostra': {
          // AfterMovie: film frames replay the night around the rival, then the clapperboard snaps.
          for (let i = 0; i < 5; i++) {
            const a = (reduced ? 0 : time / 500) + i * 1.257, fx0 = dx + Math.cos(a) * 170 * z, fy0 = dy - (160 + Math.sin(a) * 90) * z
            fx.fillStyle(0x0b0b0f, 0.9).fillRect(fx0 - 46 * z, fy0 - 32 * z, 92 * z, 64 * z)
            fx.fillStyle(0xc9a227, 0.8).fillRect(fx0 - 38 * z, fy0 - 22 * z, 76 * z, 44 * z)
            for (let k = 0; k < 4; k++) fx.fillStyle(0xf4f0e6, 1).fillRect(fx0 - 42 * z + k * 24 * z, fy0 - 30 * z, 8 * z, 5 * z).fillRect(fx0 - 42 * z + k * 24 * z, fy0 + 25 * z, 8 * z, 5 * z)
          }
          if (t > 0.8) { fx.fillStyle(0x0b0b0f, 1).fillRect(dx - 70 * z, dy - 420 * z, 140 * z, 80 * z); fx.fillStyle(0xf4f0e6, 1); for (let k = 0; k < 4; k++) fx.fillTriangle(dx - 70 * z + k * 35 * z, dy - 420 * z, dx - 52 * z + k * 35 * z, dy - 420 * z, dx - 70 * z + k * 35 * z, dy - 400 * z) }
          break
        }
        case 'leonidas': {
          // A giant gold record drops onto the rival.
          const y = dy - (620 - 470 * Math.min(1, t * 1.4)) * z, r = 110 * z
          fx.fillStyle(0xffc93f, 1).fillCircle(dx, y - r, r); fx.lineStyle(4 * z, 0x8a5a10, 1).strokeCircle(dx, y - r, r).strokeCircle(dx, y - r, r * 0.66)
          fx.fillStyle(0xd8202c, 1).fillCircle(dx, y - r, r * 0.3); fx.fillStyle(0x0b0b0f, 1).fillCircle(dx, y - r, 6 * z)
          fx.fillStyle(0xffffff, 0.5).fillTriangle(dx - r * 0.5, y - r * 1.6, dx - r * 0.2, y - r * 1.75, dx - r * 0.75, y - r * 1.2)
          break
        }
        case 'bauldozer':
          // The stage comes down: truss bars and boxes falling.
          for (let i = 0; i < 6; i++) {
            const fy = dy - (700 - ((t * 900 + i * 110) % 700)) * z, fxx = dx + (i - 2.5) * 50 * z
            if (i % 2) fx.fillStyle(0x3b3448, 1).fillRect(fxx - 50 * z, fy - 8 * z, 100 * z, 16 * z)
            else fx.fillStyle(0x1b1526, 1).fillRect(fxx - 26 * z, fy - 26 * z, 52 * z, 52 * z)
            fx.lineStyle(3 * z, 0xffd21f, 1).strokeRect(fxx - 26 * z, fy - (i % 2 ? 8 : 26) * z, 52 * z, (i % 2 ? 16 : 52) * z)
          }
          break
        case 'tomyhawk':
          for (let i = 0; i < 10; i++) {
            const ax = dx + Math.sin(i * 5.1) * 180 * z, ay = dy - (640 - ((t * 1000 + i * 70) % 640)) * z, a = (reduced ? 0 : time / 60) + i
            fx.lineStyle(6 * z, 0xa8743a, 1).lineBetween(ax - Math.cos(a) * 22 * z, ay - Math.sin(a) * 22 * z, ax + Math.cos(a) * 22 * z, ay + Math.sin(a) * 22 * z)
            fx.fillStyle(0xc9ced8, 1).fillCircle(ax + Math.cos(a) * 22 * z, ay + Math.sin(a) * 22 * z, 12 * z)
          }
          break
        case 'alpixel': {
          // Export progress bar; at 100 % the screen glitches.
          const bw = 300 * z, bx = dx - bw / 2, by = dy - 340 * z
          fx.fillStyle(0x0b0b0f, 0.9).fillRect(bx - 6 * z, by - 6 * z, bw + 12 * z, 40 * z)
          fx.fillStyle(0x30e6ff, 1).fillRect(bx, by, bw * Math.min(1, t * 1.2), 28 * z)
          if (t > 0.8 && !reduced) for (let i = 0; i < 8; i++) fx.fillStyle([0xff2fd6, 0x30e6ff, 0x3fff8f][i % 3], 0.35).fillRect(0, ((i * 97 + time / 3) % this.scale.height), this.scale.width, 10 * z)
          break
        }
        case 'mesm':
          for (let i = 0; i < 24; i++) {
            const px = dx + Math.sin(i * 7.3) * 200 * z, py = dy - (560 - ((i * 53 + t * 1100) % 560)) * z
            fx.fillStyle(0x2f9e57, 1).fillRect(px, py, 34 * z, 16 * z)
          }
          break
      }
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
        else if (e.type === 'land') {
          const rig = this.rigs[e.player]; if (rig) rig.land = 9
          if (!reduced) this.dust.push({ x: e.x, y: 0, life: 18, dir: 1 }, { x: e.x, y: 0, life: 18, dir: -1 })
        }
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
      this.backdrop(state, sx, sy, zoom, time, reduced, pulse)
      g.lineStyle(Math.max(1, 3 * zoom), 0xff2f6d, 0.25 + pulse * 0.5).lineBetween(0, ground, W, ground)
      if (this.superDim > 0) { g.fillStyle(0x000000, Math.min(0.55, this.superDim / 50)).fillRect(0, 0, W, H); this.superDim -= 1 }
      // Projectiles: each fighter throws something of their own
      for (const p of state.projectiles) this.drawShot(p, defOf(state.fighters[p.owner]), sx, sy, zoom, time, reduced)
      // Fighters (the one attacking is drawn on top)
      const order = a.state === 'attack' ? [1, 0] : [0, 1]
      order.forEach((index, n) => { this.depthRig(this.rigs[index], 1 + n * 0.1); this.drawFighter(state.fighters[index], index, sx, sy, zoom, time, reduced, state) })
      // Landing dust
      this.dust = this.dust.filter(d => d.life > 0)
      for (const d of this.dust) {
        const k = 1 - d.life / 18
        for (let i = 0; i < 3; i++) this.over.fillStyle(0xd8d0e4, 0.35 * (1 - k)).fillCircle(sx(d.x + d.dir * (20 + i * 26) * (0.4 + k)), sy(d.y + 10 + i * 4 + k * 18), (10 + i * 4 + k * 14) * zoom)
        d.life -= 1
      }
      // Sparks
      const fx = this.fx
      fx.clear()
      state.fighters.forEach((f, i) => { if (f.state === 'attack' && f.move === 'super') this.superFx(f, state.fighters[i === 0 ? 1 : 0], sx, sy, zoom, time, reduced) })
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
      const rig = this.rigs[index]
      const sprite = this.motionSprites[index]
      const useSheet = sprite && !p.lying && f.state !== 'win'
      if (useSheet) {
        if (rig) for (const part of [rig.back, rig.front, rig.torso, rig.head, rig.fist, rig.ghost]) part?.setVisible(false)
        this.tags[index].setVisible(false)
        const motion = fighterMotion(f)
        const gait = f.state === 'walk' && !reduced ? Math.sin(f.frame / 4) : 0
        const breathe = f.state === 'idle' && !reduced ? Math.sin(f.frame / 18) * 1.4 : 0
        const hit = f.state === 'hitstun' ? Math.max(.25, 1 - f.frame / Math.max(1, f.stun + f.frame)) : 0
        const scale = ART_H * zoom / MOTION_TILE.standing
        sprite.setVisible(true).setFrame(motion.frame)
          .setDepth(rig ? rig.torso.depth : (f.state === 'attack' ? 1.15 : 1))
          .setPosition(sx(f.x + f.facing * (motion.advance - hit * 9 + gait * 2)), sy(f.y + motion.lift + breathe + Math.abs(gait) * 4))
          .setScale(scale * f.facing, scale)
          .setAngle(f.facing * (motion.angle + gait * 2.5 - hit * 12))
        if (f.state === 'hitstun' && f.frame < 4) sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL)
        else if (f.state === 'blockstun') sprite.clearTint().setTint(0xb1ddff)
        else sprite.clearTint()
        const marker = sy(f.y + (motion.frame === 'crouch' || motion.frame === 'sweep' ? 230 : 326))
        g.fillStyle(index === 0 ? 0xff2f6d : 0x3fd0ff, 1).fillTriangle(sx(f.x) - 8 * zoom, marker - 10 * zoom, sx(f.x) + 8 * zoom, marker - 10 * zoom, sx(f.x), marker)
        this.trainingBoxes(f, state, sx, sy, zoom)
        return
      }
      sprite?.setVisible(false)
      if (rig) {
        this.tags[index].setVisible(false)
        this.drawArt(f, rig, p, X, Y, sx, sy, zoom, time, reduced, body)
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
    /** Cuts the portrait texture into the rig pieces (frames of one texture, so no extra downloads). */
    buildRig(f: Fighter): Rig | null {
      const key = `tk-${f.def}`
      if (!this.textures.exists(key)) return null
      const tex = this.textures.get(key)
      const src = tex.getSourceImage() as { width: number; height: number }
      const W = src.width, H = src.height
      const data = rigOf(defOf(f))
      const px = (v: number, max: number) => Math.max(0, Math.min(max, Math.round(v * max)))
      const frame = (name: string, x0: number, y0: number, x1: number, y1: number) => {
        if (!tex.has(name)) tex.add(name, 0, x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0))
        return name
      }
      const neckY = px(data.neck, H), hipY = px(data.hip, H), cxX = px(data.cx, W)
      const headF = frame('head', 0, 0, W, px(data.neck + OVERLAP, H))
      const torsoTop = px(data.neck - OVERLAP, H), torsoBot = px(data.hip + OVERLAP * 2, H)
      const torsoF = frame('torso', 0, torsoTop, W, torsoBot)
      const legTop = px(data.hip - OVERLAP, H)
      const backF = frame('back', 0, legTop, cxX, H)
      const frontF = frame('front', cxX, legTop, W, H)
      const joint = 0.12 * W
      const img = (name: string, ox: number, oy: number) => this.add.image(0, 0, key, name).setOrigin(ox, oy)
      const fist = data.fist ? img(frame('fist', px(data.fist[0], W), px(data.fist[1], H), px(data.fist[0] + data.fist[2], W), px(data.fist[1] + data.fist[3], H)), 0.5, 0.5).setVisible(false) : null
      return {
        back: img(backF, (cxX - joint) / Math.max(1, cxX), (hipY - legTop) / (H - legTop)),
        front: img(frontF, joint / Math.max(1, W - cxX), (hipY - legTop) / (H - legTop)),
        torso: img(torsoF, data.cx, (hipY - torsoTop) / (torsoBot - torsoTop)),
        head: img(headF, data.cx, neckY / px(data.neck + OVERLAP, H)),
        fist,
        ghost: this.add.image(0, 0, key).setOrigin(data.cx, 1).setVisible(false),
        w: W, h: H, data, trail: [], land: 0, feet: [],
      }
    }
    depthRig(rig: Rig | null, d: number) {
      if (!rig) return
      rig.ghost.setDepth(d - 0.05); rig.back.setDepth(d); rig.front.setDepth(d + 0.01); rig.torso.setDepth(d + 0.02); rig.head.setDepth(d + 0.03); rig.fist?.setDepth(d + 0.04)
    }
    /** Joint angles for the engine state. Pure function of the state and the clock: it never feeds back into the simulation. */
    rigPose(f: Fighter, time: number, reduced: boolean): RigPose {
      const r: RigPose = { body: 0, torso: 0, head: 0, back: 0, front: 0, legSy: 1, bob: 0, du: 0, sx: 1, sy: 1, fist: 0, fistReach: 0, fistRise: 0, ghost: false }
      const k = reach(f)
      const crouchLegs = () => { r.back = 22; r.front = -22; r.legSy = 0.8; r.torso = 8; r.head = -4 }
      const breathe = reduced ? 0 : Math.sin(time / 420 + (f.facing > 0 ? 0 : 1.3))
      switch (f.state) {
        case 'idle':
          r.torso = breathe * 1.6; r.head = -breathe * 1.4; r.sy = 1 + breathe * 0.008
          break
        case 'walk': {
          const s = reduced ? 0 : Math.sin(f.frame / 4)
          const dir = Math.sign(f.vx * f.facing) || 1
          r.back = s * 15; r.front = -s * 15; r.bob = reduced ? 0 : Math.abs(s) * 5; r.torso = dir * 4 + s * 1.2; r.head = -dir * 2
          break
        }
        case 'crouch': crouchLegs(); r.torso += breathe; break
        case 'jump':
          if (f.vy > 0) { r.back = 32; r.front = -48; r.legSy = 0.82; r.torso = 6; r.head = -4 }
          else { r.back = 14; r.front = -22; r.legSy = 0.9; r.torso = 3 }
          break
        case 'blockstun':
          if (f.crouchBlock) crouchLegs()
          r.torso -= 7; r.head -= 6; r.du = -6
          break
        case 'hitstun': {
          const snap = Math.max(0, 1 - f.frame / Math.max(6, f.stun + f.frame))
          r.torso = -10 - 12 * snap; r.head = -8 - 14 * snap; r.body = -3; r.du = -14 * (0.5 + snap); r.back = -6; r.front = 10
          break
        }
        case 'knockdown': case 'ko': {
          const fall = reduced ? 1 : ease(Math.min(1, f.frame / 10))
          const rise = f.state === 'knockdown' ? Math.max(0, Math.min(1, (f.frame - 36) / 12)) : 0
          const down = fall * (1 - rise)
          r.body = -88 * down; r.head = -14 * down; r.front = -26 * down; r.back = 12 * down
          // A small bounce when the body hits the floor.
          if (!reduced && f.frame > 9 && f.frame < 18) r.bob = Math.sin(((f.frame - 9) / 9) * Math.PI) * 10 * (1 - rise)
          break
        }
        case 'win': {
          const hop = reduced ? 0 : Math.abs(Math.sin(time / 160))
          r.bob = hop * 26; r.torso = -6; r.head = reduced ? 0 : Math.sin(time / 240) * 8; r.back = -6 * hop; r.front = 8 * hop
          r.fistReach = 1; r.fist = -80
          break
        }
        case 'attack': {
          const move = moveOf(f)
          const alt = reduced ? 1 : Math.floor(f.frame / 3) % 2
          if (move?.advance) r.ghost = k > 0.3
          switch (f.move) {
            case 'jab': r.torso = 8 * k; r.head = 2 * k; r.du = 10 * k; r.fistReach = k; break
            case 'heavy': r.torso = 16 * k; r.head = 4 * k; r.du = 22 * k; r.front = -8 * k; r.back = 8 * k; r.sx = 1 + 0.04 * k; r.fistReach = k; r.ghost = k > 0.5; break
            case 'low': crouchLegs(); r.front = -22 - 62 * k; r.torso = 4 - 12 * k; break
            case 'air': r.back = 30; r.legSy = 0.85; r.front = -40 - 45 * k; r.torso = -8 * k; break
            case 'throw': r.torso = 18 * k; r.du = 16 * k; r.fistReach = k; break
            case 'antiair': r.torso = -12 * k; r.head = -10 * k; r.front = -12 * k; r.fistReach = k; r.fist = -60 * k; r.ghost = true; break
            case 'special':
              if ((move?.hits ?? 1) > 1) { r.torso = 10 + alt * 7; r.head = alt * 3; r.du = 10; r.fistReach = k; r.ghost = true }
              else if (move?.level === 'throw') { r.torso = 18 * k; r.du = 16 * k; r.fistReach = k }
              else if (move?.level === 'high') { r.front = -70 * k; r.back = 20 * k; r.torso = -10 * k; r.ghost = true }
              else { r.torso = 12 * k; r.head = 3 * k; r.fistReach = k }
              break
            case 'special2':
              if (move?.level === 'low') { r.front = -62 * k; r.back = 24; r.legSy = 0.8; r.torso = -12 * k; r.ghost = true }
              else { r.torso = 18 * k; r.du = 24 * k; r.head = 4 * k; r.fistReach = k }
              break
            case 'super': r.torso = 12 + alt * 8; r.head = 4; r.du = 12; r.fistReach = k; r.ghost = true; break
          }
          break
        }
      }
      if (reduced) r.ghost = false
      return r
    }
    /** Draws the rig: hips on the floor, torso on the hips, head on the neck, legs from the hip joints. */
    drawArt(f: Fighter, rig: Rig, p: Pose, X: (pt: Pt) => number, Y: (pt: Pt) => number, sx: (x: number) => number, sy: (y: number) => number, zoom: number, time: number, reduced: boolean, body: number) {
      const r = this.rigPose(f, time, reduced)
      const facing = f.facing
      const s = (ART_H * zoom) / rig.h
      let bx = r.sx, by = r.sy
      if (rig.land > 0) { const q = rig.land / 9; by *= 1 - 0.09 * q; bx *= 1 + 0.05 * q; rig.land -= 1 }
      const rot = (u: number, v: number, a: number): Pt => { const c = Math.cos(a * DEG), n = Math.sin(a * DEG); return [u * c + v * n, -u * n + v * c] }
      const rootX = sx(f.x + facing * r.du), rootY = sy(f.y + r.bob)
      const toScreen = (pt: Pt): Pt => [rootX + facing * pt[0] * zoom, rootY - pt[1] * zoom]
      // World units (1 = one world pixel) from here; s/zoom converts texels to world units.
      const t = s / zoom
      const legLen = (1 - rig.data.hip) * rig.h * t * by
      const spread = (Math.abs(r.back) + Math.abs(r.front)) / 2
      const airborne = f.y > 0 || f.state === 'jump'
      const lying = f.state === 'knockdown' || f.state === 'ko'
      const hipV = airborne || lying ? legLen : legLen * r.legSy * Math.cos(Math.min(70, spread) * DEG)
      const waist = rot(0, hipV, r.body)
      const torsoA = r.body + r.torso
      const neck = ((rig.data.hip - rig.data.neck) * rig.h * t * by)
      const neckPt = rot(0, neck, torsoA)
      const headAt: Pt = [waist[0] + neckPt[0], waist[1] + neckPt[1]]
      const joint = 0.12 * rig.w * t * bx
      const place = (img: Phaser.GameObjects.Image, at: Pt, angle: number, scaleY = 1) => {
        const [x, y] = toScreen(at)
        img.setVisible(true).setPosition(x, y).setScale(facing * s * bx, s * by * scaleY).setRotation(facing * angle * DEG)
      }
      const bj = rot(-joint, 0, r.body), fj = rot(joint, 0, r.body)
      place(rig.back, [waist[0] + bj[0], waist[1] + bj[1]], r.body + r.back, r.legSy)
      place(rig.front, [waist[0] + fj[0], waist[1] + fj[1]], r.body + r.front, r.legSy)
      const toe = rot(0, -legLen * r.legSy * 0.92, r.body + r.front)
      rig.feet.push(toScreen([waist[0] + fj[0] + toe[0], waist[1] + fj[1] + toe[1]])); if (rig.feet.length > 5) rig.feet.shift()
      place(rig.torso, waist, torsoA)
      place(rig.head, headAt, torsoA + r.head)
      // Afterimage of the whole portrait a few frames behind fast moves.
      rig.trail.push({ x: rootX, y: rootY }); if (rig.trail.length > 6) rig.trail.shift()
      if (r.ghost && rig.trail.length > 4) {
        const old = rig.trail[0]
        rig.ghost.setVisible(true).setPosition(old.x, old.y).setScale(facing * s * bx, s * by).setRotation(facing * torsoA * 0.5 * DEG).setAlpha(0.32).setTint(body).setTintMode(Phaser.TintModes.FILL)
      } else rig.ghost.setVisible(false)
      // Phaser 4: tint colour and tint mode are separate; clearTint() restores MULTIPLY.
      const parts = [rig.back, rig.front, rig.torso, rig.head, rig.fist].filter((x): x is Phaser.GameObjects.Image => !!x)
      for (const part of parts) {
        if (f.state === 'hitstun' && f.frame < 5) part.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL)
        else if (f.state === 'blockstun') part.clearTint().setTint(0xa8d8ff)
        else if (f.state === 'attack' && f.move === 'super' && !reduced && Math.floor(time / 60) % 2) part.clearTint().setTint(0xfff2a8)
        else part.clearTint()
      }
      const o = this.over
      const k = reach(f)
      // Strike: a speed trail and the fist (or foot) flying out to where the hit lands.
      const strike = f.state === 'attack' && k > 0.35
      const foot = f.move === 'low' || f.move === 'air' || (f.move === 'special2' && p.hip[1] < 70) || (f.move === 'special' && moveOf(f)?.level === 'high')
      if (strike && foot && !reduced) {
        // Swoosh along the path the real foot just travelled.
        for (let i = 1; i < rig.feet.length; i++) {
          const [ax, ay] = rig.feet[i - 1], [bx2, by2] = rig.feet[i]
          o.lineStyle((6 + i * 4) * zoom, 0xffffff, 0.12 + 0.1 * i * k).lineBetween(ax, ay, bx2, by2)
        }
      }
      if (strike && !foot) {
        const tip = p.fHand
        const from: Pt = foot ? [10, tip[1] + 10] : [20, Math.min(tip[1], ART_H * 0.62)]
        const tx = X(tip), ty = Y(tip)
        o.lineStyle(16 * zoom, 0xffffff, 0.35 * k).lineBetween(X(from), Y(from), tx, ty)
        o.lineStyle(7 * zoom, body, 0.9 * k).lineBetween(X(from), Y(from), tx, ty)
        if (!rig.fist) {
          o.fillStyle(0x0b0b0f, 1).fillCircle(tx, ty, 17 * zoom)
          o.fillStyle(body, 1).fillCircle(tx, ty, 13 * zoom)
          o.fillStyle(0xffffff, 0.85).fillCircle(tx - 4 * zoom * facing, ty - 4 * zoom, 4 * zoom)
        }
      }
      if (rig.fist) {
        const show = !foot && r.fistReach > 0.35 && (strike || f.state === 'win')
        if (show) {
          const tip = p.fHand
          rig.fist.setVisible(true).setPosition(X(tip), Y(tip)).setScale(facing * s * 1.2 * (0.85 + 0.15 * r.fistReach), s * 1.2 * (0.85 + 0.15 * r.fistReach)).setRotation(facing * r.fist * DEG)
        } else rig.fist.setVisible(false)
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
