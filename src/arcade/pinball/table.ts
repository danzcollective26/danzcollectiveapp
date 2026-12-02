import Phaser from 'phaser'
import type { HitKind } from './scoring'

/**
 * TWO HANDS JOKANO · one dense table (prototype). Phaser + Matter physics in a 360×640 world.
 * Layout from the design doc, simplified for a first playable: flippers, slings, inlanes/outlanes,
 * three pop bumpers, a bank of four drop targets, J-K-O targets, left loop with spinner and right ramp lane.
 * The physics is presentation and feel; points come from scoring.ts through onHit/onDrain.
 */
export const TABLE = { w: 360, h: 640 } as const
export type TableControls = { left: boolean; right: boolean; plunger: number; tilted: boolean }
export type TableHooks = {
  controls: () => TableControls
  onHit: (kind: HitKind, index: number) => void
  onDrain: () => void
  onLaunchReady: () => void
  dropsUp: () => boolean[]
  ballInLane: () => boolean
  reduced: boolean
}

const LIME = 0xd9ff6b, PINK = 0xff789f, CYAN = 0x2fd3e0, CREAM = 0xf3f0e8, DIM = 0x3a3a40

export function createPinballTable(parent: HTMLElement, hooks: TableHooks) {
  let disposed = false
  class TableScene extends Phaser.Scene {
    ball!: MatterJS.BodyType
    flippers: { body: MatterJS.BodyType; pivot: { x: number; y: number }; rest: number; up: number; side: 1 | -1 }[] = []
    drops: MatterJS.BodyType[] = []
    art!: Phaser.GameObjects.Graphics
    dyn!: Phaser.GameObjects.Graphics
    cooldown = new Map<string, number>()
    flash = new Map<string, number>()
    laneWaiting = true
    create() {
      const m = this.matter
      m.world.setGravity(0, 1.55)
      const wall = (x1: number, y1: number, x2: number, y2: number, label = 'wall', t = 8) => m.add.rectangle((x1 + x2) / 2, (y1 + y2) / 2, Math.hypot(x2 - x1, y2 - y1), t, { isStatic: true, angle: Math.atan2(y2 - y1, x2 - x1), label, friction: 0, restitution: 0.45 })
      // Outer frame and the rounded top.
      wall(6, 120, 6, 640); wall(354, 120, 354, 640)
      for (let i = 0; i < 14; i++) {
        const a1 = Math.PI + (i / 14) * Math.PI, a2 = Math.PI + ((i + 1) / 14) * Math.PI
        wall(180 + Math.cos(a1) * 174, 124 + Math.sin(a1) * 116, 180 + Math.cos(a2) * 174, 124 + Math.sin(a2) * 116)
      }
      // Plunger lane wall and the outlane/inlane guides.
      wall(320, 200, 320, 640)
      // Floor of the plunger lane: the ball rests here until it is launched.
      wall(320, 626, 354, 626)
      wall(10, 470, 92, 560); wall(316, 470, 234, 560)
      wall(40, 440, 40, 520, 'inlane-wall', 4); wall(286, 440, 286, 520, 'inlane-wall', 4)
      // Slingshots (convex triangles).
      m.add.fromVertices(78, 498, [{ x: 0, y: 0 }, { x: 26, y: 52 }, { x: 0, y: 52 }], { isStatic: true, label: 'sling-0', restitution: 0.2 })
      m.add.fromVertices(250, 498, [{ x: 26, y: 0 }, { x: 26, y: 52 }, { x: 0, y: 52 }], { isStatic: true, label: 'sling-1', restitution: 0.2 })
      // Pop bumpers.
      ;[[132, 250], [196, 250], [164, 300]].forEach(([x, y], i) => m.add.circle(x, y, 17, { isStatic: true, label: `pop-${i}`, restitution: 0.4 }))
      // Drop targets on the left.
      this.drops = [0, 1, 2, 3].map(i => m.add.rectangle(48, 320 + i * 26, 8, 20, { isStatic: true, label: `drop-${i}` }))
      // J-K-O targets at the top centre.
      ;[118, 164, 210].forEach((x, i) => m.add.rectangle(x, 150, 22, 7, { isStatic: true, label: `jko-${i}` }))
      // Lane separators: left loop lane and right ramp lane, with sensors that count upward passes.
      wall(62, 170, 62, 300, 'wall', 5); wall(262, 170, 262, 300, 'wall', 5)
      m.add.rectangle(34, 220, 40, 10, { isStatic: true, isSensor: true, label: 'loop' })
      m.add.rectangle(34, 270, 40, 10, { isStatic: true, isSensor: true, label: 'spinner' })
      m.add.rectangle(291, 220, 40, 10, { isStatic: true, isSensor: true, label: 'ramp' })
      m.add.rectangle(24, 470, 26, 10, { isStatic: true, isSensor: true, label: 'inlane' })
      m.add.rectangle(302, 470, 26, 10, { isStatic: true, isSensor: true, label: 'inlane' })
      // Flippers: dynamic bodies pinned at the pivot; their angle is driven every step.
      const flipper = (px: number, py: number, side: 1 | -1) => {
        const len = 64
        const body = m.add.rectangle(px + side * len / 2, py, len, 12, { label: 'flipper', density: 0.2, friction: 0, restitution: 0.1, chamfer: { radius: 6 } })
        m.add.worldConstraint(body, 0, 1, { pointA: { x: px, y: py }, pointB: { x: -side * len / 2, y: 0 } })
        body.collisionFilter.group = -1
        this.flippers.push({ body, pivot: { x: px, y: py }, rest: side * 0.48, up: -side * 0.42, side })
      }
      flipper(102, 566, 1); flipper(224, 566, -1)
      this.ball = m.add.circle(337, 608, 9, { label: 'ball', restitution: 0.32, friction: 0.002, frictionAir: 0.0006, density: 0.004 })
      m.world.on('collisionstart', (event: { pairs: { bodyA: MatterJS.BodyType; bodyB: MatterJS.BodyType }[] }) => {
        for (const pair of event.pairs) {
          const other = pair.bodyA === this.ball ? pair.bodyB : pair.bodyB === this.ball ? pair.bodyA : null
          if (other) this.touch(other)
        }
      })
      this.art = this.add.graphics(); this.dyn = this.add.graphics()
      this.drawStatic()
    }
    touch(body: MatterJS.BodyType) {
      const [name, idx] = body.label.split('-'), index = Number(idx ?? 0), now = this.time.now, b = this.ball
      const once = (key: string, ms: number) => { if ((this.cooldown.get(key) ?? 0) > now) return false; this.cooldown.set(key, now + ms); return true }
      if (name === 'pop') {
        const dx = b.position.x - body.position.x, dy = b.position.y - body.position.y, d = Math.hypot(dx, dy) || 1
        this.matter.body.setVelocity(b, { x: dx / d * 9, y: dy / d * 9 }); this.flash.set(body.label, now + 120); hooks.onHit('pop', index)
      } else if (name === 'sling' && once(body.label, 120)) {
        this.matter.body.setVelocity(b, { x: index === 0 ? 7 : -7, y: -6 }); this.flash.set(body.label, now + 120); hooks.onHit('sling', index)
      } else if (name === 'drop' && hooks.dropsUp()[index]) {
        hooks.onHit('drop', index); this.flash.set(body.label, now + 160)
      } else if (name === 'jko' && once(body.label, 300)) { hooks.onHit('jko', index); this.flash.set(body.label, now + 200) }
      else if ((name === 'loop' || name === 'ramp') && b.velocity.y < -2 && once(name, 700)) { hooks.onHit(name, 0); this.flash.set(name, now + 400) }
      else if (name === 'spinner' && Math.abs(b.velocity.y) > 2 && once('spinner', 90)) hooks.onHit('spinner', 0)
      else if (name === 'inlane' && once(body.label + body.position.x, 600)) hooks.onHit('inlane', 0)
    }
    update(_: number, delta: number) {
      const c = hooks.controls(), dt = Math.min(delta, 33) / 16.67
      for (const f of this.flippers) {
        const pressed = !c.tilted && (f.side === 1 ? c.left : c.right)
        const target = pressed ? f.up : f.rest, angle = f.body.angle
        const speed = pressed ? 0.42 : 0.2
        const next = angle + Math.max(-speed, Math.min(speed, target - angle)) * dt
        this.matter.body.setAngularVelocity(f.body, next - angle)
        this.matter.body.setAngle(f.body, next)
      }
      // Drop targets follow the rules: knocked-down ones stop colliding.
      const up = hooks.dropsUp()
      this.drops.forEach((d, i) => { d.isSensor = !up[i] })
      const b = this.ball
      // Speed cap avoids tunnelling through thin walls.
      const v = Math.hypot(b.velocity.x, b.velocity.y)
      if (v > 22) this.matter.body.setVelocity(b, { x: b.velocity.x / v * 22, y: b.velocity.y / v * 22 })
      const inLane = b.position.x > 322 && b.position.y > 560 && v < 1.2
      
      if (inLane && c.plunger > 0) { this.matter.body.setVelocity(b, { x: 0, y: -(10 + c.plunger * 12) }); this.laneWaiting = false }
      if (b.position.y > TABLE.h + 30) { hooks.onDrain(); this.laneWaiting = true; this.placeInLane() }
      this.drawDynamic(up)
    }
    placeInLane() { this.matter.body.setPosition(this.ball, { x: 337, y: 608 }); this.matter.body.setVelocity(this.ball, { x: 0, y: 0 }); hooks.onLaunchReady() }
    nudge(dx: number) { this.matter.body.setVelocity(this.ball, { x: this.ball.velocity.x + dx, y: this.ball.velocity.y - 2.5 }); if (!hooks.reduced) this.cameras.main.shake(120, 0.006) }
    drawStatic() {
      const g = this.art
      g.fillStyle(0x0d0d10).fillRect(0, 0, TABLE.w, TABLE.h)
      g.fillStyle(0x16161b).fillEllipse(180, 124, 340, 232).fillRect(10, 124, 340, 516).fillStyle(0x0d0d10).fillRect(0, 124, 6, 516)
      g.lineStyle(3, DIM).beginPath(); for (let i = 0; i <= 28; i++) { const t = Math.PI + (i / 28) * Math.PI, x = 180 + Math.cos(t) * 174, y = 124 + Math.sin(t) * 116; if (i) g.lineTo(x, y); else g.moveTo(x, y) } g.strokePath()
      g.lineStyle(2, 0x2a2a30)
      for (let y = 140; y < 640; y += 40) g.lineBetween(70, y, 256, y)
      g.lineStyle(6, DIM)
      ;[[6, 120, 6, 640], [354, 120, 354, 640], [320, 200, 320, 640], [10, 470, 92, 560], [316, 470, 234, 560], [62, 170, 62, 300], [262, 170, 262, 300]].forEach(([a, b, c2, d]) => g.lineBetween(a, b, c2, d))
      g.lineStyle(3, 0x2a2a30); g.lineBetween(40, 440, 40, 520); g.lineBetween(286, 440, 286, 520)
      g.fillStyle(PINK, 0.85).fillTriangle(78 - 9, 498 - 26, 78 + 17, 498 + 26, 78 - 9, 498 + 26).fillTriangle(250 + 9, 498 - 26, 250 + 9, 498 + 26, 250 - 17, 498 + 26)
      this.add.text(34, 196, 'LOOP', { fontFamily: 'Arial', fontSize: '9px', color: '#2fd3e0', fontStyle: 'bold' }).setOrigin(0.5)
      this.add.text(291, 196, 'RAMPA', { fontFamily: 'Arial', fontSize: '9px', color: '#d9ff6b', fontStyle: 'bold' }).setOrigin(0.5)
      ;['J', 'K', 'O'].forEach((l, i) => this.add.text([118, 164, 210][i], 134, l, { fontFamily: 'Impact, Arial Black, Arial', fontSize: '14px', color: '#f3f0e8' }).setOrigin(0.5))
      this.add.text(164, 420, 'TWO HANDS\nJOKANO', { fontFamily: 'Impact, Arial Black, Arial', fontSize: '22px', color: '#26262c', align: 'center' }).setOrigin(0.5)
    }
    drawDynamic(up: boolean[]) {
      const g = this.dyn, now = this.time.now, lit = (k: string) => (this.flash.get(k) ?? 0) > now
      g.clear()
      ;[[132, 250], [196, 250], [164, 300]].forEach(([x, y], i) => { g.fillStyle(lit(`pop-${i}`) ? CREAM : PINK, 1).fillCircle(x, y, 17); g.fillStyle(0x101011).fillCircle(x, y, 7) })
      up.forEach((on, i) => { g.fillStyle(on ? LIME : 0x26262c, on ? 1 : 0.6).fillRect(44, 310 + i * 26, 8, 20) })
      ;[118, 164, 210].forEach((x, i) => g.fillStyle(lit(`jko-${i}`) ? CREAM : CYAN, 1).fillRect(x - 11, 147, 22, 7))
      g.fillStyle(lit('loop') ? CYAN : 0x1f3a3e, 0.8).fillRect(14, 216, 40, 8)
      g.fillStyle(lit('ramp') ? LIME : 0x2d3a1c, 0.8).fillRect(271, 216, 40, 8)
      for (const f of this.flippers) {
        const { x, y } = f.body.position, a = f.body.angle, hx = Math.cos(a) * 32, hy = Math.sin(a) * 32
        g.lineStyle(12, CREAM, 1).lineBetween(x - hx, y - hy, x + hx, y + hy)
        g.fillStyle(LIME).fillCircle(f.pivot.x, f.pivot.y, 5)
      }
      const p = this.ball.position
      g.fillStyle(0x000000, 0.35).fillCircle(p.x + 2, p.y + 3, 9)
      g.fillStyle(0xd9d9de).fillCircle(p.x, p.y, 9); g.fillStyle(0xffffff, 0.8).fillCircle(p.x - 3, p.y - 3, 3)
      g.fillStyle(0x101011).fillCircle(p.x + 1, p.y + 1, 2)
    }
  }
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, width: TABLE.w, height: TABLE.h, backgroundColor: '#0d0d10', banner: false, audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    physics: { default: 'matter', matter: { gravity: { x: 0, y: 1.55 }, positionIterations: 10, velocityIterations: 8, enableSleeping: false } },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, fps: { target: 120 }, scene: TableScene,
    render: { antialias: true },
  })
  const scene = () => game.scene.getScene('TableScene') as TableScene | null ?? (game.scene.scenes[0] as TableScene | undefined) ?? null
  return {
    pause(paused: boolean) { if (disposed || !game.isBooted) return; if (paused) game.loop.sleep(); else game.loop.wake() },
    nudge(dx: number) { scene()?.nudge(dx) },
    destroy() { disposed = true; game.destroy(true); if (game.isBooted && !game.loop.running) game.loop.wake() },
  }
}
