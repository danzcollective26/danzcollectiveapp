import Phaser from 'phaser'
import type { HitKind } from './scoring'
import { LANE_STUBS, MOVER, RETURN_GUIDES, dropSpots, inFront, rampGeometry, rampsOf, sideLanes, topLaneGuides, type TableDef } from './tables'
import { levelInfo } from './scoring'
import { drawLights, drawPop, type TableView } from './art'
import { paintPlayfield } from './paint'
import { createTable3D } from './table3d'

/**
 * ARCADANZ PINBALL cabinet. Phaser + Matter in a 360×640 world, rendered at 2× so the art stays sharp on phones.
 * The cabinet (frame, flippers, slings, outlanes, plunger, loop and ramp lanes) is shared; the toys come from the TableDef.
 * Physics runs in fixed sub-steps (240 Hz) so a fast ball does not pass through the flippers or thin walls.
 * Points come from scoring.ts through onHit/onDrain.
 */
export const TABLE = { w: 360, h: 640 } as const
export type TableControls = { left: boolean; right: boolean; plunger: number; tilted: boolean }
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
  view: () => TableView
  reduced: boolean
  /** The 3D cabinet could not be built (no WebGL): the game opens the table again in 2D. */
  on3dFail?: () => void
  /** Draw the cabinet in 3D with three.js (the 2D canvas becomes the playfield texture). Falls back to 2D without WebGL. */
  use3d?: boolean
}

const CREAM = 0xf3f0e8, SUB_MS = 1000 / 240, BASE_MS = 1000 / 60, MAX_SPEED = 26

type Flipper = { body: MatterJS.BodyType; pivot: { x: number; y: number }; rest: number; up: number; side: 1 | -1; len: number; button: 'left' | 'right' }

export function createPinballTable(parent: HTMLElement, hooks: TableHooks) {
  let disposed = false
  const def = hooks.def, L = def.layout, P = def.palette
  const RAMPS = rampsOf(L).map(r => ({ ...r, ...rampGeometry(r), top: r.height })), DROPS = dropSpots(L), LETTERS = L.letters.at
  /** The table reaches up to y = -E; launches and the speed cap grow with the height the ball has to climb. */
  const E = L.extra ?? 0, H = TABLE.h + E, CLIMB = Math.sqrt((600 + E) / 600), TOP_SPEED = MAX_SPEED * Math.min(1.3, CLIMB)
  const RAMP_SPEED = E ? 0.55 : 0.45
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
    held: { until: number; ball: MatterJS.BodyType } | null = null
    laneRestAt = 0
    still = { x: 0, y: 0, since: 0 }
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
      wall(40, 520, 92, 560); wall(286, 520, 234, 560)
      wall(40, 456, 40, 520, 'inlane-wall', 4); wall(286, 456, 286, 520, 'inlane-wall', 4)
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
      // Flippers: dynamic bodies pinned at the pivot; their angle is driven every sub-step.
      const flipper = (px: number, py: number, side: 1 | -1, len: number, button: 'left' | 'right') => {
        const body = m.add.rectangle(px + side * len / 2, py, len, 12, { label: 'flipper', density: 0.2, friction: 0, restitution: 0.1, chamfer: { radius: 6 } })
        m.add.worldConstraint(body, 0, 1, { pointA: { x: px, y: py }, pointB: { x: -side * len / 2, y: 0 } })
        body.collisionFilter.group = -1
        this.flippers.push({ body, pivot: { x: px, y: py }, rest: side * 0.5, up: -side * 0.42, side, len, button })
      }
      const FL = L.flipperLen ?? 56
      flipper(102, 566, 1, FL, 'left'); flipper(224, 566, -1, FL, 'right')
      for (const f of L.upperFlippers ?? []) flipper(f.x, f.y, f.side, f.len, f.button)
      if (L.miniFlipper) flipper(L.miniFlipper.x, L.miniFlipper.y, L.miniFlipper.side, L.miniFlipper.len, L.miniFlipper.side === 1 ? 'left' : 'right')
      this.ball = this.newBall(337, 608)
      this.setLevel(hooks.view().level)
      m.world.on('collisionstart', (event: { pairs: { bodyA: MatterJS.BodyType; bodyB: MatterJS.BodyType }[] }) => {
        for (const pair of event.pairs) {
          const a = pair.bodyA.label === 'ball', b = pair.bodyB.label === 'ball'
          if (a && !b) this.touch(pair.bodyB, pair.bodyA)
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
      if (!three) this.drawFrame()
      // A soft vignette frames the cabinet. WebGL only. (Full-screen bloom was tried: it darkened the table and halved the frame rate.)
      if (!three && this.game.renderer.type === Phaser.WEBGL && !hooks.reduced) {
        try {
          this.cameras.main.filters.external.addVignette(0.5, 0.5, 1.05, 0.22)
        } catch { /* Effects are optional. */ }
      }
    }
    newBall(x: number, y: number) { return this.matter.add.circle(x, y, 9, { label: 'ball', restitution: 0.32, friction: 0.002, frictionAir: 0.0006, density: 0.004 }) }
    get allBalls() { return [this.ball, ...this.extras] }
    vel(b = this.ball) { return this.matter.body.getVelocity(b) }
    touch(body: MatterJS.BodyType, b: MatterJS.BodyType) {
      const [name, idx] = body.label.split('-'), index = Number(idx ?? 0), now = this.time.now, v = this.vel(b)
      const once = (key: string, ms: number) => { if ((this.cooldown.get(key) ?? 0) > now) return false; this.cooldown.set(key, now + ms); return true }
      if (name === 'pop') {
        const dx = b.position.x - body.position.x, dy = b.position.y - body.position.y, dd = Math.hypot(dx, dy) || 1
        this.matter.body.setVelocity(b, { x: dx / dd * 9, y: dy / dd * 9 }); this.flash.set(body.label, now + 120); hooks.onHit('pop', index)
      } else if (name === 'sling' && this.onSlingFace(index, b) && once(body.label, 120)) {
        this.matter.body.setVelocity(b, { x: index === 0 ? 7 : -7, y: -6 }); this.flash.set(body.label, now + 120); hooks.onHit('sling', index)
      } else if (name === 'drop' && !hooks.view().drops[index]) {
        hooks.onHit('drop', index); this.flash.set(body.label, now + 160)
      } else if (name === 'jko' && once(body.label, 300)) { hooks.onHit('jko', index); this.flash.set(body.label, now + 200) }
      else if ((name === 'loop' || name === 'ramp') && v.y < -2 && once(name, 700)) { hooks.onHit(name, 0); this.flash.set(name, now + 400) }
      else if (name === 'toplane' && v.y > 0 && once(body.label, 500)) { hooks.onHit('toplane', index); this.flash.set(body.label, now + 300) }
      else if (name === 'spinner' && Math.abs(v.y) > 2 && once('spinner', 90)) { hooks.onHit('spinner', 0); this.flash.set('spinner', now + 150) }
      else if (name === 'inlane' && once(body.label + body.position.x, 600)) { hooks.onHit('inlane', 0); const side = body.position.x < 180 ? 0 : 1; if (this.guides[side]?.isSensor) this.kick[side] = true }
      else if (name === 'outlane' && this.kick[index] && v.y > 0) {
        this.kick[index] = false; this.flash.set(`kick-${index}`, now + 700)
        this.matter.body.setVelocity(b, { x: index === 0 ? 1.2 : -1.2, y: -17 * Math.sqrt(L.gravity / 1.5) }); hooks.onHit('kickback', index)
        if (!hooks.reduced) this.cameras.main.shake(140, 0.005)
      }
      else if (name === 'skyramp' && v.y < -2.5 && !this.riders.some(r => r.ball === b)) {
        this.riders.push({ ball: b, d: 0, ramp: index }); b.collisionFilter.mask = 0; this.flash.set('skyramp', now + 400); this.flash.set(`skyramp-${index}`, now + 400)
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
    /** Opens the side lanes and brings out the moving target as the level goes up; a new game (level 1) closes them again. */
    setLevel(level: number) {
      const up = level > this.level, lv = levelInfo(level, def.tier)
      this.level = level
      this.guides[0].isSensor = lv.leftOpen; this.guides[1].isSensor = lv.rightOpen
      this.mover.isSensor = !lv.mover
      if (!lv.mover) this.matter.body.setPosition(this.mover, { x: MOVER.x, y: 2000 })
      this.kick = [lv.leftOpen, lv.rightOpen]
      if (up) { this.levelAt = this.time.now; if (!hooks.reduced) this.cameras.main.flash(380, 255, 255, 255) }
    }
    levelAt = -1e9
    /** Balls riding the raised ramp: they do not collide while up there. */
    riders: { ball: MatterJS.BodyType; d: number; ramp: number }[] = []
    heightOf(b: MatterJS.BodyType) { const r = this.riders.find(x => x.ball === b); return r ? RAMPS[r.ramp].height(r.d) : 0 }
    /** Kickbacks in the open side lanes: lit on each level-up and by the inlane on that side, one kick each. */
    kick = [false, false]
    /** Slings only kick from their rubber face (the hypotenuse); from behind they are plain walls. */
    onSlingFace(index: number, b: MatterJS.BodyType) {
      const { x, y } = b.position
      const [ax, ay, bx, by] = index === 0 ? [69, 453, 95, 505] : [258, 453, 232, 505]
      const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax)
      return index === 0 ? cross < 0 : cross > 0
    }
    driveFlippers(c: TableControls, stepMs: number) {
      const k = stepMs / BASE_MS
      for (const f of this.flippers) {
        const pressed = !c.tilted && c[f.button]
        const target = pressed ? f.up : f.rest, angle = f.body.angle
        const speed = (pressed ? 0.42 : 0.2) * k
        const next = angle + Math.max(-speed, Math.min(speed, target - angle))
        ;(this.matter.body.setAngle as (b: MatterJS.BodyType, a: number, updateVelocity?: boolean) => void)(f.body, next, true)
      }
    }
    update(_: number, delta: number) {
      const c = hooks.controls(), b = this.ball, now = this.time.now
      const lv = levelInfo(hooks.view().level, def.tier)
      if (hooks.view().level !== this.level) this.setLevel(hooks.view().level)
      this.acc = Math.min(this.acc + Math.min(delta, 50) * lv.speed, SUB_MS * 14)
      while (this.acc >= SUB_MS) {
        this.acc -= SUB_MS
        this.driveFlippers(c, SUB_MS / lv.speed)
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
          else { this.matter.body.setVelocity(hb, L.saucer.kick); this.held = null }
        }
        this.matter.world.step(SUB_MS)
        for (const r of [...this.riders]) {
          const R = RAMPS[r.ramp]
          r.d += RAMP_SPEED * SUB_MS
          if (r.d >= R.total || !this.allBalls.includes(r.ball)) {
            this.riders = this.riders.filter(x => x !== r); r.ball.collisionFilter.mask = 0xffffffff
            if (this.allBalls.includes(r.ball)) { const e = R.path[R.path.length - 1]; this.matter.body.setPosition(r.ball, { x: e[0], y: e[1] }); this.matter.body.setVelocity(r.ball, R.exit); this.flash.set('skyramp-out', this.time.now + 500); hooks.onHit('skyramp', r.ramp) }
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
      const v = this.vel(), inLane = b.position.x > 322 && b.position.y > 560 && Math.hypot(v.x, v.y) < 1.2
      // The full plunger always clears the arch: the launch speed scales with the table's slope.
      if (inLane && this.extras.length) { this.autoLaunch(b) } else if (inLane && c.plunger > 0) { this.matter.body.setVelocity(b, { x: 0, y: -(22 + c.plunger * 3) * Math.sqrt(L.gravity / 1.5) * CLIMB }); this.laneRestAt = 0 }
      // A ball that falls back into the lane can be launched again.
      if (inLane && c.plunger === 0) { if (!this.laneRestAt) this.laneRestAt = now; else if (now - this.laneRestAt > 700) { this.laneRestAt = 0; hooks.onLaneRest() } } else if (!inLane) this.laneRestAt = 0
      // Safety net: a ball that sits still on the playfield for 3 s gets a small nudge.
      if (!inLane && !this.held) {
        if (Math.hypot(b.position.x - this.still.x, b.position.y - this.still.y) > 1.5) this.still = { x: b.position.x, y: b.position.y, since: now }
        else if (now - this.still.since > 3000) { this.matter.body.setVelocity(b, { x: (b.position.x < 180 ? 2.5 : -2.5), y: -4 }); this.still.since = now }
      }
      if (b.position.y > TABLE.h + 30) {
        if (this.held?.ball === b) this.held = null
        if (this.extras.length) { this.matter.world.remove(b); this.ball = this.extras.shift()!; hooks.onExtraDrain() }
        else { this.held = null; hooks.onDrain(); this.placeInLane() }
      }
      // 2D view of a tall table: the camera follows the ball, never past the flippers.
      if (E && !three) { const want = Math.max(-E, Math.min(0, b.position.y - 330)); this.camY += (want - this.camY) * 0.12; this.cameras.main.centerOn(TABLE.w / 2, TABLE.h / 2 + this.camY) }
      this.drawDynamic()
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
    nudge(dx: number) { const v = this.vel(); this.matter.body.setVelocity(this.ball, { x: v.x + dx, y: v.y - 2.5 }); if (!hooks.reduced) this.cameras.main.shake(120, 0.006) }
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
      chrome([[6, 120 - E, 6, 640], [354, 120 - E, 354, 640], [320, 200 - E, 320, 640], [40, 520, 92, 560], [286, 520, 234, 560], ...LANE_STUBS, ...lanes], 5)
      chrome(TL, 3)
      chrome(L.guides, 4)
      chrome([[40, 456, 40, 520], [286, 456, 286, 520]], 3)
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
      const g = this.dyn, now = this.time.now, lit = (k: string) => (this.flash.get(k) ?? 0) > now, view = hooks.view()
      const beat = drawLights(this.glow, def, now, view, hooks.reduced)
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
    physics: { default: 'matter', matter: { gravity: { x: 0, y: def.layout.gravity }, positionIterations: 10, velocityIterations: 8, enableSleeping: false, autoUpdate: false } },
    scale: three ? { mode: Phaser.Scale.NONE } : { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: TableScene,
    render: { antialias: true },
  })
  const scene = () => (game.scene.getScene('TableScene') as TableScene | null) ?? null
  let t3d: ReturnType<typeof createTable3D> | null = null
  if (three) {
    game.events.once(Phaser.Core.Events.READY, () => {
      try { t3d = createTable3D(parent, def, game.canvas, hooks.reduced) } catch { setTimeout(() => { if (!disposed) hooks.on3dFail?.() }) }
      game.events.on(Phaser.Core.Events.POST_RENDER, () => {
        const sc = scene(); if (!t3d || !sc || !sc.ball) return
        const now = sc.time.now, view = hooks.view()
        t3d.frame({
          balls: sc.allBalls.map(b => ({ x: b.position.x, y: b.position.y, h: sc.heightOf(b) })),
          flippers: sc.flippers.map(f => ({ px: f.pivot.x, py: f.pivot.y, cx: f.body.position.x, cy: f.body.position.y, len: f.len })),
          dropsDown: view.drops, letters: view.letters, flash: k => (sc.flash.get(k) ?? 0) > now, mode: view.mode, beat: sc.beat,
          guidesUp: sc.guides.map(g => !g.isSensor), mover: sc.mover.isSensor ? null : { x: sc.mover.position.x, y: sc.mover.position.y }, boss: sc.boss && view.boss ? { x: sc.boss.position.x, y: sc.boss.position.y, left: view.boss } : null, levelAge: (now - sc.levelAt) / 1000, multiball: view.extraBalls > 0,
        })
      })
    })
  }
  if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) Object.assign(window, { __pinball: scene, __pinballHooks: hooks })
  return {
    pause(paused: boolean) { if (disposed || !game.isBooted) return; if (paused) game.loop.sleep(); else game.loop.wake() },
    nudge(dx: number) { scene()?.nudge(dx) },
    destroy() { disposed = true; t3d?.destroy(); t3d = null; game.destroy(true); if (phaserParent !== parent) phaserParent.remove(); if (game.isBooted && !game.loop.running) game.loop.wake() },
  }
}

function webglAvailable() {
  try { const c = document.createElement('canvas'); return Boolean(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false }
}
