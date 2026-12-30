import Phaser from 'phaser'
import type { Material } from './audio'
import type { HitKind } from './scoring'
import { INLANE_GUIDES, LANE_STUBS, MOVER, RETURN_GUIDES, dropSpots, inFront, rampGeometry, rampsOf, sideLanes, topLaneGuides, type TableDef } from './tables'
import { levelInfo } from './scoring'
import { CHEERS, WAVE_GAP, WAVE_SPEED, type CheerKind } from './cues'
import { drawLights, drawPop, shotOn, type TableView } from './art'
import { paintPlayfield } from './paint'
import { createTable3D } from './table3d'

/**
 * ARCADANZ PINBALL cabinet. Phaser + Matter in a 360×640 world, rendered at 2× so the art stays sharp on phones.
 * The cabinet (frame, flippers, slings, outlanes, plunger, loop and ramp lanes) is shared; the toys come from the TableDef.
 * Physics runs in fixed sub-steps (240 Hz) so a fast ball does not pass through the flippers or thin walls.
 * Points come from scoring.ts through onHit/onDrain.
 */
export const TABLE = { w: 360, h: 640 } as const
export type TableControls = { left: boolean; right: boolean; plunger: number; tilted: boolean; /** Presses so far on each button: a tap shorter than a frame still moves the flipper. */ taps?: { left: number; right: number } }
export type TableHooks = {
  def: TableDef
  controls: () => TableControls
  onHit: (kind: HitKind, index: number) => void
  onDrain: () => void
  onLaunchReady: () => void
  /** The ball is resting in the plunger lane during play (a weak launch fell back). */
  onLaneRest: () => void
  /** One of several balls drained while others are still in play (multiball). */
  onExtraDrain: () => void
  /** The table is on screen. */
  onReady?: () => void
  /** Beats of the music, or null without music: the lights then keep their own time. */
  beats?: () => number | null
  /** Save battery: simpler light and 30 frames a second. */
  saver?: boolean
  /** The phone took the graphics away (another app, memory) and gave them back. */
  onContextLost?: () => void
  onContextBack?: () => void
  /** Game time, in milliseconds: it stops while the table is paused, so every timed rule reads this clock. */
  onTick: (ms: number) => void
  /** A touch worth hearing: material, speed of the ball against it (0 to 26) and its place across the table. */
  onContact?: (material: Material, force: number, x: number) => void
  /** Fastest ball on the playfield and on a ramp, once per frame, for the rolling sound. */
  onRoll?: (floor: number, ramp: number, x: number) => void
  onSaucerKick?: () => void
  /** The player has held the ball for so long that the table is about to push it. */
  onHeldLong?: () => void
  view: () => TableView
  reduced: boolean
  /** The 3D cabinet could not be built (no WebGL): the game opens the table again in 2D. */
  on3dFail?: () => void
  /** Draw the cabinet in 3D with three.js (the 2D canvas becomes the playfield texture). Falls back to 2D without WebGL. */
  use3d?: boolean
}

const CREAM = 0xf3f0e8, SUB_MS = 1000 / 240, MAX_SPEED = 28, BALL_R = 9
/** Bounce of each material against the steel ball. Matter keeps the livelier of the two bodies, so the ball itself is dead. */
const BOUNCE: Record<string, number> = { wall: 0.45, 'inlane-wall': 0.45, return: 0.4, post: 0.6, drop: 0.3, jko: 0.35, sling: 0.35, boss: 0.5, mover: 0.5, pop: 0.3 }
/** A flipper speeds up like a coil pulling a bat: radians per sub-step gained each sub-step, and the top speed of a full-length bat. */
const BAT = { pull: 0.02, top: 0.13, drop: 0.07, r: 6, bounce: 0.45, strike: 0.1 }
/** Speed (pixels per 1/60 s) a ball needs at the mouth of a raised ramp to get over the top. */
const RAMP_NEED = 10

type Flipper = { body: MatterJS.BodyType; pivot: { x: number; y: number }; rest: number; up: number; side: 1 | -1; len: number; button: 'left' | 'right'; angle: number; /** Radians turned in the last sub-step, and the speed it is building up. */ turn: number; pull: number }

export function createPinballTable(parent: HTMLElement, hooks: TableHooks) {
  let disposed = false
  const def = hooks.def, L = def.layout, P = def.palette
  const RAMPS = rampsOf(L).map(r => {
    // Where the ramp is over the top, and how hard its slope holds the ball back (so RAMP_NEED just makes it).
    const g = rampGeometry(r); let over = 0; for (let d = 0; d <= g.total; d += 2) if (g.at(d).y < g.at(over).y) over = d
    return { ...r, ...g, top: r.height, over, slope: (RAMP_NEED * 0.06) ** 2 / (g.at(0).y - g.at(over).y) }
  }), DROPS = dropSpots(L), LETTERS = L.letters.at
  /** The table reaches up to y = -E; launches and the speed cap grow with the height the ball has to climb. */
  const E = L.extra ?? 0, H = TABLE.h + E, CLIMB = Math.sqrt((600 + E) / 600), TOP_SPEED = MAX_SPEED * Math.min(1.3, CLIMB)
  const PLUNGER = L.plunger ?? [22, 3]
  const SL = sideLanes(L), TL = topLaneGuides(L)
  class TableScene extends Phaser.Scene {
    ball!: MatterJS.BodyType
    /** Multiball: balls in play besides the main one. */
    extras: MatterJS.BodyType[] = []
    flippers: Flipper[] = []
    drops: MatterJS.BodyType[] = []
    art!: Phaser.GameObjects.Graphics
    glow!: Phaser.GameObjects.Graphics
    dyn!: Phaser.GameObjects.Graphics
    cooldown = new Map<string, number>()
    flash = new Map<string, number>()
    acc = 0
    guides: MatterJS.BodyType[] = []
    mover!: MatterJS.BodyType
    boss: MatterJS.BodyType | null = null
    bossT = 0
    moverT = 0
    level = 1
    /** Milliseconds of play; it does not move while the table is paused. */
    clock = 0
    /** Targets down on the playfield. They come up some time after the bank is completed, never under a ball. */
    down: boolean[] = DROPS.map(() => false)
    downSince: number[] = DROPS.map(() => 0)
    seenTaps = { left: 0, right: 0 }
    holdUp = { left: 0, right: 0 }
    held: { until: number; ball: MatterJS.BodyType } | null = null
    laneRestAt = 0
    slingRun = 0
    slingAt = -1e9
    still = new Map<MatterJS.BodyType, { x: number; y: number; since: number; told: boolean; cradled: boolean }>()
    phase = 0
    beat = 0
    constructor() { super('TableScene') }
    create() {
      const m = this.matter
      m.world.setGravity(0, L.gravity)
      if (three) this.cameras.main.setZoom(ZOOM).centerOn(TABLE.w / 2, TABLE.h / 2 - E / 2); else this.cameras.main.setZoom(2).centerOn(TABLE.w / 2, TABLE.h / 2)
      const wall = (x1: number, y1: number, x2: number, y2: number, label = 'wall', t = 8) => m.add.rectangle((x1 + x2) / 2, (y1 + y2) / 2, Math.hypot(x2 - x1, y2 - y1), t, { isStatic: true, angle: Math.atan2(y2 - y1, x2 - x1), label, friction: 0, restitution: 0.45 })
      // Outer frame and the rounded top.
      wall(6, 120 - E, 6, 640); wall(354, 120 - E, 354, 640)
      for (let i = 0; i < 14; i++) {
        const a1 = Math.PI + (i / 14) * Math.PI, a2 = Math.PI + ((i + 1) / 14) * Math.PI
        wall(180 + Math.cos(a1) * 174, 124 - E + Math.sin(a1) * 116, 180 + Math.cos(a2) * 174, 124 - E + Math.sin(a2) * 116)
      }
      // Plunger lane wall and its floor: the ball rests here until it is launched.
      wall(320, 200 - E, 320, 640); wall(320, 626, 354, 626)
      // Inlane guides feed the flippers; outside the inlane walls the outlanes drop straight to the drain.
      // (The prototype's guides started at the outer wall and closed the outlanes into a pocket where the ball got stuck.)
      for (const [x1, y1, x2, y2] of INLANE_GUIDES) wall(x1, y1, x2, y2)
      wall(40, 456, 40, 516, 'inlane-wall', 4); wall(286, 456, 286, 516, 'inlane-wall', 4)
      // Rounded ends: on a flat one the ball could stand still.
      const tip = (x: number, y: number) => m.add.circle(x, y, 3, { isStatic: true, label: 'wall', friction: 0 })
      tip(40, 456); tip(286, 456); for (const l of [SL.left, SL.right]) if (l) tip(l.x, l.top)
      // Level 1 closes both outlanes with return guides; higher levels open them (see LEVELS in scoring.ts).
      if (L.boss) this.boss = m.add.circle(L.boss.x, 2000, L.boss.r, { isStatic: true, label: 'boss', restitution: 0.6 })
      for (const [x1, y1, x2, y2] of LANE_STUBS) wall(x1, y1, x2, y2)
      this.guides = RETURN_GUIDES.map(([x1, y1, x2, y2]) => wall(x1, y1, x2, y2, 'return'))
      this.mover = m.add.circle(MOVER.x, 2000, MOVER.r, { isStatic: true, isSensor: true, label: 'mover', restitution: 0.6 })
      for (const [x1, y1, x2, y2] of L.guides) wall(x1, y1, x2, y2, 'wall', 5)
      // Slingshots (convex triangles, placed by centroid: they span y 453–505, leaving the inlanes open below them).
      m.add.fromVertices(78, 488, [{ x: 0, y: 0 }, { x: 26, y: 52 }, { x: 0, y: 52 }], { isStatic: true, label: 'sling-0', restitution: 0.2 })
      m.add.fromVertices(250, 488, [{ x: 26, y: 0 }, { x: 26, y: 52 }, { x: 0, y: 52 }], { isStatic: true, label: 'sling-1', restitution: 0.2 })
      L.pops.forEach((p, i) => m.add.circle(p.x, p.y, p.r, { isStatic: true, label: `pop-${i}`, restitution: 0.4 }))
      L.posts.forEach(p => m.add.circle(p.x, p.y, p.r, { isStatic: true, label: 'post', restitution: 0.6 }))
      const RAD = Math.PI / 180
      this.drops = DROPS.map((d, i) => m.add.rectangle(d.x, d.y, 20, 8, { isStatic: true, angle: d.a * RAD, label: `drop-${i}` }))
      // Letter targets: those in a row have a peaked top so a ball can never come to rest on them; wall targets are flat.
      LETTERS.forEach((t, i) => {
        if (Math.abs(t.a) > 45) m.add.rectangle(t.x, t.y, 22, 7, { isStatic: true, angle: t.a * RAD, label: `jko-${i}` })
        else m.add.fromVertices(t.x, t.y - 1, [{ x: -11, y: 3.5 }, { x: 11, y: 3.5 }, { x: 0, y: -8 }], { isStatic: true, angle: t.a * RAD, label: `jko-${i}` })
      })
      if (L.saucer) m.add.circle(L.saucer.x, L.saucer.y, 9, { isStatic: true, isSensor: true, label: 'saucer' })
      // Side lanes (per table): the orbit on the left with the loop and spinner, the ramp lane on the right.
      // Sensors count upward passes.
      if (SL.left) {
        const l = SL.left; wall(l.x, l.top, l.x, l.bottom, 'wall', 5)
        m.add.rectangle(l.cx, l.top + 50, l.x - 22, 10, { isStatic: true, isSensor: true, label: 'loop' })
        m.add.rectangle(l.cx, l.top + 100, l.x - 22, 10, { isStatic: true, isSensor: true, label: 'spinner' })
      }
      if (SL.right) { const r = SL.right; wall(r.x, r.top, r.x, r.bottom, 'wall', 5); m.add.rectangle(r.cx, r.top + 50, 298 - r.x, 10, { isStatic: true, isSensor: true, label: 'ramp' }) }
      // Top rollover lanes: short guides with rounded ends, a sensor in each lane.
      for (const [x, y1, , y2] of TL) m.add.rectangle(x, (y1 + y2) / 2, 4, y2 - y1, { isStatic: true, label: 'wall', chamfer: { radius: 2 }, friction: 0, restitution: 0.45 })
      L.topLanes?.xs.forEach((x, i) => m.add.rectangle(x, L.topLanes!.y, 14, 8, { isStatic: true, isSensor: true, label: `toplane-${i}` }))
      RAMPS.forEach((r, i) => m.add.rectangle(r.path[0][0], r.path[0][1], 30, 10, { isStatic: true, isSensor: true, label: `skyramp-${i}` }))
      m.add.rectangle(24, 600, 26, 10, { isStatic: true, isSensor: true, label: 'outlane-0' })
      m.add.rectangle(302, 600, 26, 10, { isStatic: true, isSensor: true, label: 'outlane-1' })
      m.add.rectangle(54, 470, 24, 10, { isStatic: true, isSensor: true, label: 'inlane' })
      m.add.rectangle(272, 470, 22, 10, { isStatic: true, isSensor: true, label: 'inlane' })
      // Flippers: static bodies placed exactly on their pivot at every sub-step (see driveFlippers).
      const flipper = (px: number, py: number, side: 1 | -1, len: number, button: 'left' | 'right') => {
        const body = m.add.rectangle(px + side * len / 2, py, len, 12, { isStatic: true, label: 'flipper', friction: 0, restitution: 0.1, chamfer: { radius: 6 } })
        this.flippers.push({ body, pivot: { x: px, y: py }, rest: side * 0.5, up: -side * 0.42, side, len, button, angle: side * 0.5, turn: 0, pull: 0 })
        // The ball meets the bat in strike(), as a circle against a rounded bar; Matter only keeps its place.
        body.collisionFilter.mask = 0
        // Twice, so the second placement leaves the body without speed.
        this.placeFlipper(this.flippers[this.flippers.length - 1]); this.placeFlipper(this.flippers[this.flippers.length - 1])
      }
      const FL = L.flipperLen ?? 56
      flipper(102, 566, 1, FL, 'left'); flipper(224, 566, -1, FL, 'right')
      for (const f of L.upperFlippers ?? []) flipper(f.x, f.y, f.side, f.len, f.button)
      if (L.miniFlipper) flipper(L.miniFlipper.x, L.miniFlipper.y, L.miniFlipper.side, L.miniFlipper.len, L.miniFlipper.side === 1 ? 'left' : 'right')
      this.ball = this.newBall(337, 608)
      // Matter sets the bounce of every body it makes static to zero, so each one gets its own afterwards.
      for (const body of (m.world.localWorld as unknown as { bodies: MatterJS.BodyType[] }).bodies) if (body.isStatic && !body.isSensor) body.restitution = BOUNCE[body.label.replace(/-\d+$/, '')] ?? 0
      this.setLevel(hooks.view().level)
      m.world.on('collisionstart', (event: { pairs: { bodyA: MatterJS.BodyType; bodyB: MatterJS.BodyType; restitution: number }[] }) => {
        for (const pair of event.pairs) {
          const a = pair.bodyA.label === 'ball', b = pair.bodyB.label === 'ball'
          if (a && b) { pair.restitution = 0.9; const u = this.vel(pair.bodyA), w = this.vel(pair.bodyB); hooks.onContact?.('ball', Math.hypot(u.x - w.x, u.y - w.y), pair.bodyA.position.x) }
          else if (a && !b) this.touch(pair.bodyB, pair.bodyA)
          else if (b && !a) this.touch(pair.bodyA, pair.bodyB)
        }
      })
      // Painted playfield (Canvas 2D, 2× resolution): gradients, soft shadows, inserts and grain.
      // In 3D this canvas carries only the moving lights over black: three.js adds them to its own sharper print.
      if (!three) {
        const key = `playfield-${def.id}`
        if (this.textures.exists(key)) this.textures.remove(key)
        this.textures.addCanvas(key, paintPlayfield(def))
        this.add.image(0, -E, key).setOrigin(0).setDisplaySize(TABLE.w, H)
      }
      this.art = this.add.graphics(); this.glow = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD); this.dyn = this.add.graphics()
      if (!three) { this.drawFrame(); hooks.onReady?.() }
      // A soft vignette frames the cabinet. WebGL only. (Full-screen bloom was tried: it darkened the table and halved the frame rate.)
      if (!three && this.game.renderer.type === Phaser.WEBGL && !hooks.reduced) {
        try {
          this.cameras.main.filters.external.addVignette(0.5, 0.5, 1.05, 0.22)
        } catch { /* Effects are optional. */ }
      }
    }
    /** Matter's own circle is a ten-sided coin that turns: the same shot came off up to 26° apart. Forty sides that never turn act as a ball. */
    newBall(x: number, y: number) {
      const b = this.matter.add.polygon(x, y, 40, BALL_R, { label: 'ball', restitution: 0, friction: 0, frictionStatic: 0, frictionAir: 0.0006, density: 0.004 })
      this.matter.body.setInertia(b, Infinity); return b
    }
    get allBalls() { return [this.ball, ...this.extras] }
    vel(b = this.ball) { return this.matter.body.getVelocity(b) }
    touch(body: MatterJS.BodyType, b: MatterJS.BodyType) {
      const [name, idx] = body.label.split('-'), index = Number(idx ?? 0), now = this.clock, v = this.vel(b)
      if (!body.isSensor) {
        const material: Material = name === 'flipper' ? 'flipper' : name === 'post' ? 'post' : name === 'sling' ? 'rubber' : name === 'jko' || name === 'drop' ? 'target' : 'wall'
        // Speed across the surface: the ball rolling along a rail is nearly silent.
        const n = this.normal(body, b); hooks.onContact?.(material, Math.abs(v.x * n.x + v.y * n.y), b.position.x)
      }
      const once = (key: string, ms: number) => { if ((this.cooldown.get(key) ?? 0) > now) return false; this.cooldown.set(key, now + ms); return true }
      if (name === 'pop') {
        // The bumper pushes away from its centre and keeps most of the ball's sideways speed, so the entry angle matters.
        const n = this.normal(body, b), into = Math.max(0, -(v.x * n.x + v.y * n.y)), along = (v.x * -n.y + v.y * n.x) * 0.8, out = Math.min(15, Math.max(9, into * 0.6))
        this.matter.body.setVelocity(b, { x: n.x * out - n.y * along, y: n.y * out + n.x * along }); this.flash.set(body.label, now + 120); hooks.onHit('pop', index)
      } else if (name === 'sling' && this.onSlingFace(index, b)) {
        // Rubber face: a kick straight out of the band plus the ball's own run along it. A soft touch does not fire it.
        const nx = index === 0 ? 0.894 : -0.894, ny = -0.447, into = -(v.x * nx + v.y * ny), along = (v.x * -ny + v.y * nx) * 0.8
        if (into > 1.5 && once(body.label, 120)) {
          // From band to band each kick is weaker: at full strength a gentle table can keep the ball crossing for ever, out of reach of the flippers.
          this.slingRun = now - this.slingAt < 900 ? this.slingRun + 1 : 0; this.slingAt = now
          const kick = Math.max(3, 8 - this.slingRun * 1.1)
          this.matter.body.setVelocity(b, { x: nx * kick - ny * along, y: ny * kick + nx * along }); this.flash.set(body.label, now + 120); hooks.onHit('sling', index)
        }
      } else if (name === 'drop' && !this.down[index]) {
        this.down[index] = true; this.downSince[index] = now; hooks.onHit('drop', index); this.flash.set(body.label, now + 160)
      } else if (name === 'jko' && once(body.label, 300)) { hooks.onHit('jko', index); this.flash.set(body.label, now + 200) }
      else if ((name === 'loop' || name === 'ramp') && v.y < -2 && once(name, 700)) { hooks.onHit(name, 0); this.flash.set(name, now + 400) }
      else if (name === 'toplane' && v.y > 0 && once(body.label, 500)) { hooks.onHit('toplane', index); this.flash.set(body.label, now + 300) }
      else if (name === 'spinner' && Math.abs(v.y) > 2 && once('spinner', 90)) { hooks.onHit('spinner', 0); this.flash.set('spinner', now + 150) }
      else if (name === 'inlane' && once(body.label + body.position.x, 600)) { hooks.onHit('inlane', 0); const side = body.position.x < 180 ? 0 : 1; if (this.guides[side]?.isSensor && now - this.kickAt[side] > 6000) this.kick[side] = true }
      else if (name === 'outlane' && this.kick[index] && v.y > 0) {
        this.kick[index] = false; this.kickAt[index] = now; this.flash.set(`kick-${index}`, now + 700)
        this.matter.body.setVelocity(b, { x: index === 0 ? 1.2 : -1.2, y: -17 * Math.sqrt(L.gravity / 1.5) }); hooks.onHit('kickback', index)
        if (!hooks.reduced) this.cameras.main.shake(140, 0.005)
      }
      else if (name === 'skyramp' && v.y < -2.5 && !this.riders.some(r => r.ball === b)) {
        // It climbs with the speed it brings; a weak shot rolls back out of the mouth. It counts once it is over the top.
        this.riders.push({ ball: b, d: 0, ramp: index, speed: Math.min(1, 0.06 * Math.hypot(v.x, v.y)), made: false }); b.collisionFilter.mask = 0
      }
      else if (name === 'mover' && !body.isSensor && once('mover', 250)) {
        const dx = b.position.x - body.position.x, dy = b.position.y - body.position.y, dd = Math.hypot(dx, dy) || 1
        this.matter.body.setVelocity(b, { x: dx / dd * 8, y: dy / dd * 8 }); this.flash.set('mover', now + 200); hooks.onHit('mover', 0)
      }
      else if (name === 'boss' && once('boss', 350)) {
        const dx = b.position.x - body.position.x, dy = b.position.y - body.position.y, dd = Math.hypot(dx, dy) || 1
        this.matter.body.setVelocity(b, { x: dx / dd * 9, y: dy / dd * 9 }); this.flash.set('boss', now + 260); hooks.onHit('boss', 0)
        if (!hooks.reduced) this.cameras.main.shake(160, 0.006)
      }
      else if (name === 'saucer' && !this.held && once('saucer', 1800)) { this.held = { until: now + 1100, ball: b }; this.flash.set('saucer', now + 1100); hooks.onHit('saucer', 0) }
    }
    /** Direction from a body to the ball: from the centre of a round one, across the face of a straight one. */
    normal(body: MatterJS.BodyType, b: MatterJS.BodyType) {
      const dx = b.position.x - body.position.x, dy = b.position.y - body.position.y
      if (body.circleRadius) { const d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d } }
      const x = -Math.sin(body.angle), y = Math.cos(body.angle), s = dx * x + dy * y < 0 ? -1 : 1
      return { x: x * s, y: y * s }
    }
    /** Opens the side lanes and brings out the moving target as the level goes up; a new game (level 1) closes them again. */
    setLevel(level: number) {
      const up = level > this.level, lv = levelInfo(level, def.tier)
      this.level = level
      this.guides[0].isSensor = lv.leftOpen; this.guides[1].isSensor = lv.rightOpen
      this.mover.isSensor = !lv.mover
      if (!lv.mover) this.matter.body.setPosition(this.mover, { x: MOVER.x, y: 2000 })
      this.kick = [lv.leftOpen, lv.rightOpen]
      if (up) { this.levelAt = this.clock }
    }
    levelAt = -1e9
    /** The celebration running: what, since when on this clock, and where the ball was. */
    cheer: { kind: CheerKind; at: number; x: number; y: number } | null = null
    cheerSeen: unknown = null
    cheering() {
      const c = hooks.view().cheer ?? null
      if (c !== this.cheerSeen) {
        this.cheerSeen = c
        const at = c?.kind === 'boss' && this.boss ? this.boss.position : this.ball.position
        this.cheer = c ? { kind: c.kind, at: this.clock, x: Math.min(300, at.x), y: at.y } : null
      }
      return this.cheer && this.clock - this.cheer.at < CHEERS[this.cheer.kind].ms ? this.cheer : null
    }
    /** Balls riding the raised ramp: they do not collide while up there. */
    riders: { ball: MatterJS.BodyType; d: number; ramp: number; speed: number; made: boolean }[] = []
    heightOf(b: MatterJS.BodyType) { const r = this.riders.find(x => x.ball === b); return r ? RAMPS[r.ramp].height(r.d) : 0 }
    /** Kickbacks in the open side lanes: lit on each level-up and by the inlane on that side, one kick each. */
    kick = [false, false]
    /** A kick that comes straight back does not light itself again: that loop could go on for ever. */
    kickAt = [-1e9, -1e9]
    /** Slings only kick from their rubber face (the hypotenuse); from behind they are plain walls. */
    onSlingFace(index: number, b: MatterJS.BodyType) {
      const { x, y } = b.position
      const [ax, ay, bx, by] = index === 0 ? [69, 453, 95, 505] : [258, 453, 232, 505]
      const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax)
      return index === 0 ? cross < 0 : cross > 0
    }
    placeFlipper(f: Flipper) {
      const { body } = f, M = this.matter.body as unknown as { setPosition(b: MatterJS.BodyType, p: { x: number; y: number }, u: boolean): void; setAngle(b: MatterJS.BodyType, a: number, u: boolean): void }
      M.setPosition(body, { x: f.pivot.x + Math.cos(f.angle) * f.side * f.len / 2, y: f.pivot.y + Math.sin(f.angle) * f.side * f.len / 2 }, true)
      M.setAngle(body, f.angle, true)
    }
    /**
     * Each flipper follows the same swing per sub-step around its pivot, whatever the frame rate, so the same press at the
     * same moment always gives the same shot. A tap shorter than a frame keeps it up for 25 ms.
     */
    driveFlippers(c: TableControls, at: number) {
      for (const side of ['left', 'right'] as const) { const n = c.taps?.[side] ?? 0; if (n !== this.seenTaps[side]) { this.seenTaps[side] = n; this.holdUp[side] = at + 25 } }
      for (const f of this.flippers) {
        const pressed = !c.tilted && (c[f.button] || at < this.holdUp[f.button]), target = pressed ? f.up : f.rest, was = f.angle
        // A short bat turns faster, so its tip still has a real shot in it.
        f.pull = pressed ? Math.min(BAT.top * Math.min(1.3, 56 / f.len), f.pull + BAT.pull) : 0
        const speed = pressed ? f.pull : BAT.drop
        f.angle += Math.max(-speed, Math.min(speed, target - f.angle)); f.turn = f.angle - was; if (!f.turn) f.pull = 0
        this.placeFlipper(f)
      }
    }
    /**
     * Ball against bat: a circle and a rounded bar that is turning. While the bat swings it carries the ball, so where the
     * ball sits on it decides the angle: near the pivot it goes almost straight up, near the tip it crosses the table.
     */
    strike(b: MatterJS.BodyType) {
      if (!b.collisionFilter.mask) return
      const M = this.matter.body as unknown as { setPosition(b: MatterJS.BodyType, p: { x: number; y: number }): void }
      for (const f of this.flippers) {
        const ux = Math.cos(f.angle) * f.side, uy = Math.sin(f.angle) * f.side, dx = b.position.x - f.pivot.x, dy = b.position.y - f.pivot.y
        if (Math.abs(dx) > f.len + 20 || Math.abs(dy) > f.len + 20) continue
        const t = Math.max(0, Math.min(f.len - BAT.r, dx * ux + dy * uy)), px = ux * t, py = uy * t, ox = dx - px, oy = dy - py, d = Math.hypot(ox, oy), reach = BALL_R + BAT.r
        if (d >= reach || d < 0.01) continue
        const nx = ox / d, ny = oy / d, v = this.vel(b), w = f.turn * 4
        M.setPosition(b, { x: f.pivot.x + px + nx * reach, y: f.pivot.y + py + ny * reach })
        const into = -((v.x + w * py) * nx + (v.y - w * px) * ny)
        if (into <= 0) continue
        const e = into < 1.2 ? 0 : f.turn && f.turn * f.side < 0 ? BAT.strike : BAT.bounce
        this.matter.body.setVelocity(b, { x: v.x + (1 + e) * into * nx, y: v.y + (1 + e) * into * ny })
        if (into > 1.2) hooks.onContact?.('flipper', Math.min(26, into), b.position.x)
      }
    }
    /** A target that is down lets the ball through. It comes back 600 ms after its bank is done, once no ball is near. */
    driveDrops(now: number) {
      const rules = hooks.view().drops
      this.drops.forEach((d, i) => {
        if (rules[i]) { this.down[i] = true; this.downSince[i] = now }
        else if (this.down[i] && now - this.downSince[i] > 600 && !this.allBalls.some(b => Math.hypot(b.position.x - d.position.x, b.position.y - d.position.y) < 22)) this.down[i] = false
        d.isSensor = this.down[i]
      })
    }
    update(_: number, delta: number) {
      const ms = Math.min(delta, 50); this.clock += ms; hooks.onTick(ms)
      const c = hooks.controls(), now = this.clock
      const lv = levelInfo(hooks.view().level, def.tier)
      if (hooks.view().level !== this.level) this.setLevel(hooks.view().level)
      this.driveDrops(now)
      this.acc = Math.min(this.acc + ms * lv.speed, SUB_MS * 14)
      while (this.acc >= SUB_MS) {
        this.acc -= SUB_MS
        this.driveFlippers(c, now)
        if (lv.mover) { this.moverT += SUB_MS / 1000 * lv.mover; (this.matter.body.setPosition as (b: MatterJS.BodyType, p: { x: number; y: number }, u?: boolean) => void)(this.mover, { x: MOVER.x + Math.sin(this.moverT * 1.6) * MOVER.amp, y: MOVER.y }, true) }
        if (this.boss && L.boss) {
          // The boss roams its zone, a little faster on each level; while it is away it waits outside the table.
          const B = L.boss, here = (hooks.view().boss ?? 0) > 0
          if (here) this.bossT += SUB_MS / 1000 * B.speed * (1 + 0.15 * (this.level - 1))
          const dx = Math.sin(this.bossT) * B.amp
          ;(this.matter.body.setPosition as (b: MatterJS.BodyType, p: { x: number; y: number }, u?: boolean) => void)(this.boss, here ? { x: B.x + dx, y: B.y + dx * B.slope + Math.sin(this.bossT * 2.3) * B.bob } : { x: B.x, y: 2000 }, here && this.boss.position.y < 1000)
        }
        if (this.held && L.saucer) {
          const hb = this.held.ball
          if (now < this.held.until) { this.matter.body.setPosition(hb, { x: L.saucer.x, y: L.saucer.y }); this.matter.body.setVelocity(hb, { x: 0, y: 0 }) }
          else { this.matter.body.setVelocity(hb, L.saucer.kick); this.held = null; hooks.onSaucerKick?.() }
        }
        this.matter.world.step(SUB_MS)
        for (const ball of this.allBalls) if (this.held?.ball !== ball) this.strike(ball)
        for (const r of [...this.riders]) {
          const R = RAMPS[r.ramp], here = R.at(r.d).y
          r.speed = Math.max(-0.7, Math.min(1, r.speed + (R.at(r.d + 2).y - here) / 2 * R.slope / 2 * SUB_MS))
          r.d += r.speed * SUB_MS
          if (!r.made && r.d >= R.over) { r.made = true; if (this.allBalls.includes(r.ball)) { hooks.onHit('skyramp', r.ramp); this.flash.set('skyramp', now + 400); this.flash.set(`skyramp-${r.ramp}`, now + 400) } }
          if (r.d <= 0) {
            // Not enough speed: back out of the mouth.
            this.riders = this.riders.filter(x => x !== r); r.ball.collisionFilter.mask = 0xffffffff
            this.matter.body.setPosition(r.ball, R.at(0)); this.matter.body.setVelocity(r.ball, { x: 0, y: Math.max(2, -r.speed / 0.06) })
          } else if (r.d >= R.total || !this.allBalls.includes(r.ball)) {
            this.riders = this.riders.filter(x => x !== r); r.ball.collisionFilter.mask = 0xffffffff
            if (this.allBalls.includes(r.ball)) { const e = R.path[R.path.length - 1]; this.matter.body.setPosition(r.ball, { x: e[0], y: e[1] }); this.matter.body.setVelocity(r.ball, R.exit); this.flash.set('skyramp-out', this.clock + 500) }
          } else { this.matter.body.setPosition(r.ball, R.at(r.d)); this.matter.body.setVelocity(r.ball, { x: 0, y: 0 }) }
        }
        // Speed cap avoids tunnelling through thin walls.
        for (const ball of this.allBalls) {
          const v = this.vel(ball), s = Math.hypot(v.x, v.y)
          if (s > TOP_SPEED) this.matter.body.setVelocity(ball, { x: v.x / s * TOP_SPEED, y: v.y / s * TOP_SPEED })
          // One-way gate at the top of the shooter lane: once a ball has left it, it bounces back into play.
          const q = ball.position
          if (q.x > 322 && q.y > 560) this.gone.delete(ball); else if (q.y < 184 - E) this.gone.add(ball)
          if (this.gone.has(ball) && q.x > 312 && q.y > 188 - E && q.y < 240 - E && ball.velocity.y > 0) { this.matter.body.setPosition(ball, { x: q.x, y: 188 - E }); this.matter.body.setVelocity(ball, { x: -3, y: -Math.max(1.5, Math.abs(v.y) * 0.3) }) }
        }
      }
      this.multiball(hooks.view().extraBalls)
      const b = this.ball, v = this.vel(), inLane = b.position.x > 322 && b.position.y > 560 && Math.hypot(v.x, v.y) < 1.2
      // The full plunger always clears the arch: the launch speed scales with the table's slope.
      if (inLane && this.extras.length) { this.autoLaunch(b) } else if (inLane && c.plunger > 0) { this.matter.body.setVelocity(b, { x: 0, y: -(PLUNGER[0] + c.plunger * PLUNGER[1]) * Math.sqrt(L.gravity / 1.5) * CLIMB }); this.laneRestAt = 0 }
      // A ball that falls back into the lane can be launched again.
      if (inLane && c.plunger === 0) { if (!this.laneRestAt) this.laneRestAt = now; else if (now - this.laneRestAt > 700) { this.laneRestAt = 0; hooks.onLaneRest() } } else if (!inLane) this.laneRestAt = 0
      this.unstick(c, now)
      if (b.position.y > TABLE.h + 30) {
        if (this.held?.ball === b) this.held = null
        if (this.extras.length) { this.matter.world.remove(b); this.ball = this.extras.shift()!; hooks.onExtraDrain() }
        else { this.held = null; hooks.onDrain(); this.placeInLane() }
      }
      // 2D view of a tall table: the camera follows the lowest ball, never past the flippers.
      if (E && !three) { const low = Math.max(...this.allBalls.filter(q => q.position.x < 322 || q === this.ball).map(q => q.position.y)), want = Math.max(-E, Math.min(0, low - 330)); this.camY += (want - this.camY) * 0.12; this.cameras.main.centerOn(TABLE.w / 2, TABLE.h / 2 + this.camY) }
      this.roll()
      this.drawDynamic()
    }
    /**
     * Safety net: a ball that sits still for 3 s gets a small push. Not while the player holds it on a raised flipper
     * (to aim): then it waits 15 s and warns first.
     */
    unstick(c: TableControls, now: number) {
      for (const ball of this.allBalls) {
        const { x, y } = ball.position, was = this.still.get(ball)
        const cradled = this.flippers.some(f => !c.tilted && c[f.button] && Math.hypot(x - f.pivot.x, y - f.pivot.y) < 70)
        // Letting go of a held ball starts the count again: otherwise the table pushed it just as the player was going to aim.
        if ((x > 322 && y > 560) || this.held?.ball === ball || this.riders.some(r => r.ball === ball) || !was || was.cradled !== cradled || Math.hypot(x - was.x, y - was.y) > 1.5) { this.still.set(ball, { x, y, since: now, told: false, cradled }); continue }
        const quiet = now - was.since
        if (cradled && quiet > 12_000 && !was.told) { was.told = true; hooks.onHeldLong?.() }
        if (quiet > (cradled ? 15_000 : 3000)) {
          // Never the same push twice in a place that gives the ball back; the third time it returns to the plunger lane.
          const last = this.pushed, again = last && Math.hypot(x - last.x, y - last.y) < 15 && now - last.at < 20_000 ? last.n + 1 : 1
          this.pushed = { x, y, at: now, n: again }; this.still.delete(ball)
          if (again > 2) { this.pushed = null; this.matter.body.setPosition(ball, { x: 337, y: 608 }); this.matter.body.setVelocity(ball, { x: 0, y: 0 }) }
          else this.matter.body.setVelocity(ball, { x: (x < 180 ? 1 : -1) * (again > 1 ? -3.5 : 2.5), y: -4 })
        }
      }
    }
    /** The last automatic push. */
    pushed: { x: number; y: number; at: number; n: number } | null = null
    /** Where to draw a ball: between its last two physics steps, so it moves evenly at any frame rate. */
    drawn(b: MatterJS.BodyType) {
      const k = 1 - this.acc / SUB_MS, q = (b as unknown as { positionPrev: { x: number; y: number } }).positionPrev, dx = b.position.x - q.x, dy = b.position.y - q.y
      return Math.hypot(dx, dy) > 12 ? { x: b.position.x, y: b.position.y } : { x: b.position.x - dx * k, y: b.position.y - dy * k }
    }
    roll() {
      if (!hooks.onRoll) return
      let floor = 0, ramp = 0, x = this.ball.position.x
      for (const b of this.allBalls) { const r = this.riders.find(q => q.ball === b), v = this.vel(b), s = Math.hypot(v.x, v.y); if (r) ramp = Math.max(ramp, Math.min(0.75, Math.abs(r.speed))); else if (s > floor && this.held?.ball !== b) { floor = s; x = b.position.x } }
      hooks.onRoll(floor, ramp, x)
    }
    /** A new session on the same cabinet: every ball, target, toy and light back to its place. */
    reset() {
      for (const e of this.extras) this.matter.world.remove(e)
      this.extras = []; this.held = null; this.riders = []; this.ball.collisionFilter.mask = 0xffffffff
      this.down.fill(false); this.cooldown.clear(); this.flash.clear(); this.still.clear(); this.pushed = null; this.gone.clear(); this.laneRestAt = 0; this.levelAt = -1e9; this.cheer = null; this.cheerSeen = hooks.view().cheer ?? null; this.moverT = this.bossT = 0
      this.kickAt = [-1e9, -1e9]; this.setLevel(hooks.view().level); this.levelAt = -1e9; this.placeInLane()
    }
    camY = 0
    /** Balls that have already left the shooter lane. */
    gone = new Set<MatterJS.BodyType>()
    /** Spawns balls from the top of the shooter lane until the rules' count is met; drains extras that fell out. */
    multiball(wanted: number) {
      while (this.extras.length < wanted) {
        const ball = this.newBall(312, 74 - E + this.extras.length * 4)
        this.matter.body.setVelocity(ball, { x: -7 - this.extras.length * 1.5, y: -2 })
        this.extras.push(ball)
      }
      for (const ball of [...this.extras]) {
        const v = this.vel(ball)
        if (ball.position.x > 322 && ball.position.y > 560 && Math.hypot(v.x, v.y) < 1.2) this.autoLaunch(ball)
        if (ball.position.y > TABLE.h + 30) {
          if (this.held?.ball === ball) this.held = null
          this.matter.world.remove(ball); this.extras = this.extras.filter(e => e !== ball); hooks.onExtraDrain()
        }
      }
    }
    autoLaunch(ball: MatterJS.BodyType) { this.matter.body.setVelocity(ball, { x: 0, y: -24 * Math.sqrt(L.gravity / 1.5) * CLIMB }) }
    placeInLane() { this.matter.body.setPosition(this.ball, { x: 337, y: 608 }); this.matter.body.setVelocity(this.ball, { x: 0, y: 0 }); hooks.onLaunchReady() }
    nudge(dx: number) {
      for (const b of this.allBalls) { if (this.held?.ball === b || this.riders.some(r => r.ball === b) || (b.position.x > 322 && b.position.y > 210 - E)) continue; const v = this.vel(b); this.matter.body.setVelocity(b, { x: v.x + dx, y: v.y - 1.5 }) }
      if (!hooks.reduced) this.cameras.main.shake(120, 0.006) }
    drawFrame() {
      const g = this.art
      g.fillStyle(P.base).fillRect(0, 124 - E, 6, 516 + E)
      g.lineStyle(3, P.rail).beginPath(); for (let i = 0; i <= 28; i++) { const t = Math.PI + (i / 28) * Math.PI, x = 180 + Math.cos(t) * 174, y = 124 - E + Math.sin(t) * 116; if (i) g.lineTo(x, y); else g.moveTo(x, y) } g.strokePath()
      // Chrome wire rails: dark edge, steel body and a thin highlight.
      const chrome = (segs: number[][], w: number) => {
        g.lineStyle(w + 2, 0x09090b, 0.9); segs.forEach(([a, b, c2, d]) => g.lineBetween(a + 1, b + 1.5, c2 + 1, d + 1.5))
        g.lineStyle(w, 0x8d8f9c); segs.forEach(([a, b, c2, d]) => g.lineBetween(a, b, c2, d))
        g.lineStyle(Math.max(1, w * 0.3), 0xf2f3f8, 0.9); segs.forEach(([a, b, c2, d]) => g.lineBetween(a - 0.8, b - 0.8, c2 - 0.8, d - 0.8))
      }
      const lanes = [SL.left, SL.right].flatMap(l => l ? [[l.x, l.top, l.x, l.bottom]] : [])
      chrome([[6, 120 - E, 6, 640], [354, 120 - E, 354, 640], [320, 200 - E, 320, 640], ...INLANE_GUIDES, ...LANE_STUBS, ...lanes], 5)
      chrome(TL, 3)
      chrome(L.guides, 4)
      chrome([[40, 456, 40, 516], [286, 456, 286, 516]], 3)
      // Plunger lane.
      g.fillStyle(0x000000, 0.35).fillRect(323, 200 - E, 28, 426 + E)
      for (const p of L.posts) { g.fillStyle(0x111111).fillCircle(p.x, p.y, p.r + 1); g.fillStyle(P.accent3).fillCircle(p.x, p.y, p.r - 1.5) }
    }
    /** Loop and ramp gates light on a pass; top lane inserts light while lit by the rules. */
    laneMarks(g: Phaser.GameObjects.Graphics, lit: (k: string) => boolean) {
      if (SL.left) g.fillStyle(lit('loop') ? P.accent2 : P.rail, 0.8).fillRect(SL.left.cx - (SL.left.x - 22) / 2, SL.left.top + 46, SL.left.x - 22, 8)
      if (SL.right) g.fillStyle(lit('ramp') ? P.accent3 : P.rail, 0.8).fillRect(SL.right.cx - (298 - SL.right.x) / 2, SL.right.top + 46, 298 - SL.right.x, 8)
      const tops = hooks.view().topLanes
      L.topLanes?.xs.forEach((x, i) => { const on = tops?.[i], f = lit(`toplane-${i}`); if (on || f) g.fillStyle(f ? 0xffffff : P.accent3, 0.9).fillCircle(x, L.topLanes!.y + 2, 5) })
    }
    drawDynamic() {
      const g = this.dyn, now = this.clock, lit = (k: string) => (this.flash.get(k) ?? 0) > now, view = hooks.view()
      const beat = drawLights(this.glow, def, now, view, hooks.reduced, hooks.beats?.() ?? now / 60000 * def.bpm)
      this.beat = beat
      g.clear()
      // Kickback inserts at the foot of each open side lane.
      this.kick.forEach((on, i) => { const x = i ? 302 : 24, f = lit(`kick-${i}`); if (on || f) { g.fillStyle(f ? 0xffffff : P.accent3, on ? 0.6 + beat * 0.4 : 0.9).fillTriangle(x - 6, 590, x + 6, 590, x, 578); g.fillStyle(P.accent3, 0.25).fillCircle(x, 586, 11) } })
      if (three) {
        // In 3D only painted inserts stay on the playfield; the toys, flippers and balls are meshes.
        LETTERS.forEach((t, i) => { if (view.letters[i]) { const q = inFront(t, 18); g.fillStyle(P.accent3, 0.9).fillCircle(q.x, q.y, 4) } })
        this.laneMarks(g, lit)
        return
      }
      const cheer = this.cheering()
      if (cheer && !hooks.reduced) for (let i = 0; i < CHEERS[cheer.kind].waves; i++) { const r = (now - cheer.at - i * WAVE_GAP) * WAVE_SPEED; if (r > 0 && r < 560) g.lineStyle(9, CHEERS[cheer.kind].color, 0.5 * (1 - r / 560)).strokeCircle(cheer.x, cheer.y, r) }
      // Return guides (only while closed) and the moving target.
      RETURN_GUIDES.forEach(([a, b2, c2, d2], i) => { if (!this.guides[i]?.isSensor) { g.lineStyle(7, 0x09090b, 0.9).lineBetween(a + 1, b2 + 1.5, c2 + 1, d2 + 1.5); g.lineStyle(5, 0x8d8f9c).lineBetween(a, b2, c2, d2); g.lineStyle(1.5, 0xf2f3f8, 0.9).lineBetween(a - 0.8, b2 - 0.8, c2 - 0.8, d2 - 0.8) } })
      if (this.boss && L.boss && !three && (hooks.view().boss ?? 0) > 0) {
        const q = this.boss.position, R = L.boss.r, left = hooks.view().boss ?? 0
        g.fillStyle(0x000000, 0.45).fillCircle(q.x + 3, q.y + 4, R + 1); g.fillStyle(lit('boss') ? 0xffffff : P.accent).fillCircle(q.x, q.y, R); g.fillStyle(P.accent3).fillCircle(q.x - 5, q.y - 3, 3).fillCircle(q.x + 5, q.y - 3, 3)
        for (let i = 0; i < left; i++) g.fillStyle(P.accent3).fillCircle(q.x + (i - (left - 1) / 2) * 8, q.y - R - 7, 2.5)
      }
      if (!this.mover.isSensor) { const mp = this.mover.position; g.fillStyle(0x000000, 0.4).fillCircle(mp.x + 2, mp.y + 3, MOVER.r + 1); g.fillStyle(lit('mover') ? 0xffffff : P.accent2).fillCircle(mp.x, mp.y, MOVER.r + 1); g.fillStyle(P.accent3).fillCircle(mp.x, mp.y, MOVER.r - 3) }
      // Slingshots.
      g.fillStyle(lit('sling-0') ? 0xffffff : P.accent, 0.9).fillTriangle(69, 453, 95, 505, 69, 505)
      g.fillStyle(lit('sling-1') ? 0xffffff : P.accent, 0.9).fillTriangle(258, 453, 258, 505, 232, 505)
      L.pops.forEach((p, i) => drawPop(g, def, p.x, p.y, p.r, lit(`pop-${i}`), beat))
      const slab = (t: { x: number; y: number; a: number }, w: number, h: number, color: number, alpha = 1) => { const r = t.a * Math.PI / 180, c = Math.cos(r) * w / 2, s = Math.sin(r) * w / 2; g.lineStyle(h, color, alpha).lineBetween(t.x - c, t.y - s, t.x + c, t.y + s) }
      view.drops.forEach((down, i) => {
        slab(DROPS[i], 20, 8, down ? 0x222228 : lit(`drop-${i}`) ? 0xffffff : P.accent3, down ? 0.5 : 1)
      })
      LETTERS.forEach((t, i) => slab(t, 22, 7, lit(`jko-${i}`) ? 0xffffff : view.letters[i] ? P.accent3 : P.accent2))
      this.laneMarks(g, lit)
      if (L.saucer) { g.lineStyle(2, lit('saucer') ? 0xffffff : P.accent2, 0.9).strokeCircle(L.saucer.x, L.saucer.y, 11) }
      for (const f of this.flippers) {
        const { x, y } = f.body.position, a = f.body.angle, hx = Math.cos(a) * f.len / 2, hy = Math.sin(a) * f.len / 2
        g.lineStyle(14, 0x000000, 0.4).lineBetween(x - hx + 2, y - hy + 4, x + hx + 2, y + hy + 4)
        g.lineStyle(13, 0x15151a, 1).lineBetween(x - hx, y - hy, x + hx, y + hy)
        g.lineStyle(11, CREAM, 1).lineBetween(x - hx, y - hy, x + hx, y + hy)
        g.lineStyle(5, P.accent, 1).lineBetween(x - hx * 0.82, y - hy * 0.82, x + hx * 0.82, y + hy * 0.82)
        g.lineStyle(2, 0xffffff, 0.7).lineBetween(x - hx * 0.85, y - hy * 0.85 - 3, x + hx * 0.85, y + hy * 0.85 - 3)
        g.fillStyle(0x15151a).fillCircle(f.pivot.x, f.pivot.y, 6.5); g.fillStyle(0xb8bac6).fillCircle(f.pivot.x, f.pivot.y, 5); g.fillStyle(0xffffff, 0.8).fillCircle(f.pivot.x - 1.5, f.pivot.y - 1.5, 1.8)
      }
      // Raised ramp (2D view): a translucent wire band; a riding ball is drawn lifted above its shadow.
      for (const r of RAMPS) {
        const pts = Array.from({ length: 61 }, (_, i) => { const p = r.at(r.total * i / 60), q = r.at(Math.min(r.total, r.total * i / 60 + 2)), o = r.at(Math.max(0, r.total * i / 60 - 2)), l = Math.hypot(q.x - o.x, q.y - o.y) || 1; return { x: p.x, y: p.y - 6, nx: -(q.y - o.y) / l, ny: (q.x - o.x) / l } })
        const line = (off: number) => { g.beginPath(); pts.forEach((p, i) => { const x = p.x + p.nx * off, y = p.y + p.ny * off; if (i) g.lineTo(x, y); else g.moveTo(x, y) }); g.strokePath() }
        g.lineStyle(18, 0xffffff, 0.08); line(0)
        for (const off of [-9, 9]) { g.lineStyle(1.6, 0xd8dbe6, 0.85); line(off) }
      }
      for (const ball of this.allBalls) {
        const h = this.heightOf(ball), p = { x: ball.position.x, y: ball.position.y - h * 0.4 }
        // Chrome ball: shadow, dark rim, steel body, reflected table colour and a hard specular point.
        g.fillStyle(0x000000, 0.4).fillEllipse(ball.position.x + 3 + h * 0.15, ball.position.y + 5, 19, 15)
        g.fillStyle(0x3c3d46).fillCircle(p.x, p.y, 9)
        g.fillStyle(0x9fa1ae).fillCircle(p.x - 0.6, p.y - 0.6, 8)
        g.fillStyle(0xd9dbe6).fillCircle(p.x - 1.6, p.y - 1.8, 6)
        g.fillStyle(P.accent, 0.35).fillEllipse(p.x + 1.5, p.y + 4.5, 11, 4)
        g.fillStyle(0xffffff, 0.95).fillCircle(p.x - 3.2, p.y - 3.4, 2.4)
        g.fillStyle(0xffffff, 0.5).fillCircle(p.x + 3.5, p.y + 1, 1)
      }
    }
  }
  // 3D: Phaser runs the physics and draws the moving lights into a hidden 2D canvas that three.js adds to the playfield.
  let three = Boolean(hooks.use3d) && webglAvailable()
  let phaserParent = parent
  if (three) { phaserParent = document.createElement('div'); phaserParent.style.cssText = 'position:absolute;left:0;top:0;width:2px;height:2px;overflow:hidden;opacity:0;pointer-events:none'; parent.appendChild(phaserParent) }
  // The light layer of a tall table is drawn a little smaller so it costs the same to send to the GPU.
  const ZOOM = three && E ? 1.5 : 2
  const game = new Phaser.Game({
    type: three ? Phaser.CANVAS : Phaser.AUTO, parent: phaserParent, width: TABLE.w * ZOOM, height: (three ? H : TABLE.h) * ZOOM, backgroundColor: '#000000', banner: false, audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    physics: { default: 'matter', matter: { gravity: { x: 0, y: def.layout.gravity }, positionIterations: 10, velocityIterations: 8, enableSleeping: false, autoUpdate: false, restingThresh: 1 } },
    scale: three ? { mode: Phaser.Scale.NONE } : { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: TableScene,
    render: { antialias: true },
  })
  const scene = () => (game.scene.getScene('TableScene') as TableScene | null) ?? null
  let t3d: ReturnType<typeof createTable3D> | null = null, wantPause = false, losses = 0, lostTimer = 0
  const build = () => {
    try {
      t3d = createTable3D(parent, def, game.canvas, hooks.reduced, {
        saver: Boolean(hooks.saver), onReady: () => hooks.onReady?.(),
        onLost: () => {
          losses++; hooks.onContextLost?.()
          // The second time the 3D cabinet gives up and the table goes on in 2D; the first, it is built again if the phone does not bring it back.
          if (losses > 1) { setTimeout(() => { if (!disposed) { hooks.onContextBack?.(); hooks.on3dFail?.() } }); return }
          lostTimer = window.setTimeout(() => { if (disposed) return; t3d?.destroy(); t3d = null; build(); hooks.onContextBack?.() }, 3000)
        },
        onBack: () => { window.clearTimeout(lostTimer); hooks.onContextBack?.() },
      })
    } catch { setTimeout(() => { if (!disposed) hooks.on3dFail?.() }) }
  }
  game.events.once(Phaser.Core.Events.READY, () => { if (wantPause) setTimeout(() => { if (wantPause && !disposed) game.loop.sleep() }, 60) })
  if (three) {
    game.events.once(Phaser.Core.Events.READY, () => {
      build()
      game.events.on(Phaser.Core.Events.POST_RENDER, () => {
        const sc = scene(); if (!t3d || !sc || !sc.ball) return
        const now = sc.clock, view = hooks.view(), cheer = sc.cheering()
        t3d.frame({
          balls: sc.allBalls.map(b => ({ ...sc.drawn(b), h: sc.heightOf(b) })),
          flippers: sc.flippers.map(f => ({ px: f.pivot.x, py: f.pivot.y, cx: f.body.position.x, cy: f.body.position.y, len: f.len })),
          dropsDown: sc.down, letters: view.letters, flash: k => (sc.flash.get(k) ?? 0) > now, mode: view.mode, beat: sc.beat, multiplier: view.multiplier, shots: view.shots, blink: hooks.reduced || shotOn(now),
          guidesUp: sc.guides.map(g => !g.isSensor), mover: sc.mover.isSensor ? null : { x: sc.mover.position.x, y: sc.mover.position.y }, boss: sc.boss && view.boss ? { x: sc.boss.position.x, y: sc.boss.position.y, left: view.boss } : null, levelAge: (now - sc.levelAt) / 1000, cheer: cheer ? { kind: cheer.kind, age: now - cheer.at, x: cheer.x, y: cheer.y } : null, multiball: view.extraBalls > 0,
        })
      })
    })
  }
  if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) Object.assign(window, { __pinball: scene, __pinballHooks: hooks })
  return {
    pause(paused: boolean) { wantPause = paused; if (disposed || !game.isBooted) return; if (paused) game.loop.sleep(); else game.loop.wake() },
    nudge(dx: number) { scene()?.nudge(dx) },
    reset() { scene()?.reset() },
    destroy() { disposed = true; window.clearTimeout(lostTimer); t3d?.destroy(); t3d = null; game.destroy(true); if (phaserParent !== parent) phaserParent.remove(); if (game.isBooted && !game.loop.running) game.loop.wake() },
  }
}

function webglAvailable() {
  try { const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return false; gl.getExtension('WEBGL_lose_context')?.loseContext(); return true } catch { return false }
}
