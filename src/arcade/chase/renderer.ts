import Phaser from 'phaser'
import { bakeClubFloor, bakeClubPeople } from '../clubArtwork'
import { CHASE_WIDTH as W, CHASE_HEIGHT as H, CHASE_RADIUS, CONE_SIZE, ITEM_NAMES, chaseMapOf, doorShut, type Chase, type Obstacle } from './engine'
import { bakeCollectaCrew, skinTexture, type CollectaLook } from '../arena/crew'

const DEFAULT_COLORS = [0xffd36e, 0x86e4dc]
const color = (n: number) => '#' + n.toString(16).padStart(6, '0')
/** Collecta 2.1: every chase map has its own floor, light and corner signs. */
const MAP_LOOKS: Record<string, { tint: number; tintAlpha: number; rim: number; beam: number; zone: number; zoneLine: number; zoneText: string }> = {
  club: { tint: 0x6a4418, tintAlpha: .3, rim: 0xf3c86b, beam: 0xf3c86b, zone: 0x3d2340, zoneLine: 0xd7a9e0, zoneText: 'VIP' },
  ropero: { tint: 0x2a0710, tintAlpha: .6, rim: 0xd9a84a, beam: 0xffd98a, zone: 0x1a0509, zoneLine: 0xd9a84a, zoneText: 'TICKETS' },
  cocina: { tint: 0x1d2326, tintAlpha: .6, rim: 0xff6a4a, beam: 0xdff6ff, zone: 0x5a1a14, zoneLine: 0xff9a7a, zoneText: 'OFFICE' },
  parking: { tint: 0x101215, tintAlpha: .7, rim: 0xf2c94c, beam: 0x9fd8ff, zone: 0x1d3a5a, zoneLine: 0x9fd8ff, zoneText: 'P · CARGA' },
}
/** Static floor, cached head sprites and two moving graphics layers. */
export function createChaseRenderer(parent: HTMLElement, read: () => Chase, advance: (dt: number) => void, ready: () => void, look?: CollectaLook) {
  let disposed = false, lastTick = performance.now()
  const COLORS = look ? look.colors : DEFAULT_COLORS
  const texture = (id: number, frame: number) => look ? skinTexture(look.skins[id], frame) : `club-${id === 0 ? 'security' : 'yeppo'}-${frame}`
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  class ChaseScene extends Phaser.Scene {
    private moving!: Phaser.GameObjects.Graphics
    private heads!: Phaser.GameObjects.Image[]
    private labels!: Phaser.GameObjects.Text[]
    private stamp!: Phaser.GameObjects.Text
    private previous: Chase | null = null
    private trails: { tx: number; ty: number; at: number }[][] = [[], []]
    private itemLabels = new Map<number, Phaser.GameObjects.Text>()
    private fuse!: Phaser.GameObjects.Text

    create() {
      bakeClubFloor(this,'chase-material',W,H)
      bakeClubPeople(this,'#e5c488')
      bakeCollectaCrew(this)
      const map = chaseMapOf(read())
      const g = this.add.graphics()
      const look = MAP_LOOKS[map.id] ?? MAP_LOOKS.club
      g.fillStyle(look.tint, look.tintAlpha).fillRoundedRect(0, 0, W, H, 20)
      // Each map has its own floor on the shared 60 px grid (the trail tiles light the same grid).
      for (let x = 20; x < W; x += 60) for (let y = 20; y < H; y += 60) {
        const odd = ((x + y) / 60) % 2 === 1
        if (map.id === 'ropero') {
          g.fillStyle(odd ? 0x4a1622 : 0x531a27, .8).fillRect(x - 1, y - 1, 61, 61)
          g.lineStyle(1, 0xd9a84a, .18).lineBetween(x + 30, y + 6, x + 54, y + 30).lineBetween(x + 54, y + 30, x + 30, y + 54).lineBetween(x + 30, y + 54, x + 6, y + 30).lineBetween(x + 6, y + 30, x + 30, y + 6)
        } else if (map.id === 'cocina') {
          g.fillStyle(odd ? 0x50585c : 0x3c4346, .85).fillRect(x, y, 30, 30).fillRect(x + 30, y + 30, 30, 30)
          g.fillStyle(odd ? 0x3c4346 : 0x50585c, .85).fillRect(x + 30, y, 30, 30).fillRect(x, y + 30, 30, 30)
        } else if (map.id === 'parking') {
          g.fillStyle(odd ? 0x26292d : 0x2a2d31, .9).fillRect(x - 1, y - 1, 61, 61)
          if (((x * 7 + y * 13) / 60) % 5 === 0) g.fillStyle(0x0a0b0d, .5).fillEllipse(x + 30, y + 34, 34, 18)
        } else {
          g.fillStyle(odd ? 0x45301b : 0x3a2716, .34).fillRoundedRect(x, y, 57, 57, 4)
          g.lineStyle(1, 0x8caa9e, .08).lineBetween(x + 3, y + 2, x + 54, y + 2)
        }
      }
      if (map.id === 'parking') {
        // Painted bays, lane arrows and the exit ramp markings.
        g.lineStyle(3, 0xf2c94c, .55)
        for (let x = 200; x <= W - 200; x += 80) { g.lineBetween(x, 20, x, 120); g.lineBetween(x, H - 120, x, H - 20) }
        for (const [ax, dir] of [[300, 1], [W - 300, -1]] as const) { g.fillStyle(0xe8e8e8, .35).fillTriangle(ax + dir * 26, 300, ax - dir * 10, 284, ax - dir * 10, 316).fillRect(ax - dir * 40 - (dir < 0 ? 30 : 0), 295, 30, 10) }
      } else if (map.id === 'cocina') {
        for (const [dx, dy] of [[W / 2, 150], [W / 2, H - 150]] as const) { g.fillStyle(0x1b1f21).fillCircle(dx, dy, 14); for (let n = -2; n <= 2; n++) g.lineStyle(2, 0x6b7478).lineBetween(dx - 10, dy + n * 4, dx + 10, dy + n * 4) }
        g.lineStyle(2, 0xff3b3b, .35).strokeRect(24, 24, W - 48, H - 48)
      } else if (map.id === 'ropero') {
        g.fillStyle(0xd9a84a, .12).fillRect(20, H / 2 - 40, W - 40, 80)
        g.lineStyle(2, 0xd9a84a, .4).lineBetween(20, H / 2 - 40, W - 20, H / 2 - 40).lineBetween(20, H / 2 + 40, W - 20, H / 2 + 40)
      }
      // Corner zones dress the venue: no collision, nothing that reads as furniture.
      for (const [vx, vy, vw, vh] of [[34, 34, 118, 74], [W - 152, H - 108, 118, 74]] as const) {
        g.fillStyle(look.zone, .32).fillRoundedRect(vx, vy, vw, vh, 18)
        g.lineStyle(2, look.zoneLine, .28).strokeRoundedRect(vx + 4, vy + 4, vw - 8, vh - 8, 15)
      }
      g.fillStyle(look.beam, .045).fillTriangle(250, 10, 330, 10, 440, H - 10).fillTriangle(W - 250, 10, W - 330, 10, 440, H - 10)
      g.lineStyle(3, look.rim, .75).strokeRoundedRect(10, 10, W - 20, H - 20, 17)
      for (let id = 0; id < 2; id++) {
        const x = id ? W - 36 : 26
        g.fillStyle(COLORS[id], .7).fillRoundedRect(x, H / 2 - 62, 10, 124, 4)
        g.fillStyle(COLORS[id], .07).fillCircle(id ? W - 110 : 110, 300, 62)
      }
      for (const r of map.obstacles) {
        if (r.kind !== 'booth' && r.kind !== 'speaker') { if (r.kind !== 'door') drawPiece(g, r); continue }
        g.fillStyle(0x000000, .45).fillRoundedRect(r.x + 6, r.y + 10, r.w, r.h, 10)
        g.fillStyle(r.kind === 'booth' ? 0x896245 : 0x34454b).fillRoundedRect(r.x, r.y, r.w, r.h, 8)
        g.lineStyle(2, r.kind === 'booth' ? 0xc69c6c : 0x6a898b).strokeRoundedRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8)
        if (r.kind === 'booth') {
          g.fillStyle(0x1b2529).fillRoundedRect(r.x + 12, r.y + 12, r.w - 24, r.h - 28, 5)
          for (const x of [r.x + 44, r.x + r.w - 44]) { g.fillStyle(0x0b141b).fillCircle(x, r.y + 60, 25); g.lineStyle(2, 0x66817e).strokeCircle(x, r.y + 60, 18); g.fillStyle(0xffd36e).fillCircle(x, r.y + 60, 7) }
          g.fillStyle(0x86e4dc, .65).fillRoundedRect(r.x + 22, r.y + r.h - 15, r.w - 44, 4, 2)
        } else {
          for (const x of [r.x + 34, r.x + r.w - 34]) { g.fillStyle(0x101c24).fillCircle(x, r.y + 31, 23); g.lineStyle(2, 0x6c8589).strokeCircle(x, r.y + 31, 16); g.fillStyle(0x263c45).fillCircle(x, r.y + 31, 7) }
        }
      }
      for (const [vx, vy] of [[93, 71], [W - 93, H - 71]] as const) this.add.text(vx, vy, look.zoneText, { fontFamily: 'Arial', fontSize: 14, fontStyle: 'bold', color: '#' + look.zoneLine.toString(16).padStart(6, '0'), letterSpacing: 4 }).setOrigin(.5).setAlpha(.55)
      if (map.tunnel) for (const tx of [0, W - 16]) { g.fillStyle(0x05070a).fillRoundedRect(tx, 255, 16, 90, 4); g.lineStyle(2, 0xf2c94c, .8).strokeRoundedRect(tx + 1, 255, 14, 90, 4) }
      this.add.text(W / 2, 40, `COLLECTA / ${read().config?.mode === 'hot' ? 'MARRÓN CALIENTE' : 'PASA EL MARRÓN'} · ${map.name}`, { fontFamily: 'Arial', fontSize: 16, fontStyle: 'bold', color: '#d9c5a0', letterSpacing: 4 }).setOrigin(.5)
      this.add.text(W / 2, H - 35, 'PILLA · PASA LA FACTURA · ESCAQUÉATE', { fontFamily: 'Arial', fontSize: 13, color: '#92a7a5', letterSpacing: 5 }).setOrigin(.5)
      this.moving = this.add.graphics()
      this.heads = [0, 1].map(id => this.add.image(0, 0, texture(id, 0)).setDisplaySize(76,89))
      this.labels = [0, 1].map(id => this.add.text(0, 0, `P${id + 1}`, { fontFamily: 'Arial', fontSize: 18, fontStyle: 'bold', color: color(COLORS[id]), backgroundColor: '#0d1822', padding: { x: 7, y: 3 } }).setOrigin(.5, 1))
      this.stamp = this.add.text(W/2,H/2+94,'TRÁMITE CERRADO', {fontFamily:'Arial',fontSize:18,fontStyle:'bold',color:'#22443c',backgroundColor:'#f2dba8',padding:{x:16,y:8}}).setOrigin(.5).setVisible(false)
      this.fuse = this.add.text(0, 0, '', { fontFamily: 'Impact, Arial Narrow, sans-serif', fontSize: 18, color: '#ffd36e', stroke: '#0b1016', strokeThickness: 4 }).setOrigin(.5, 0).setVisible(false)
      if (!disposed) ready()
    }
    update(time: number) {
      if (disposed || !this.moving) return
      const now = performance.now(); advance(Math.min(1000, Math.max(0, now - lastTick))); lastTick = now
      const s = read()
      if (s.phase !== 'playing' && s === this.previous) return
      this.previous = s
      const g = this.moving; g.clear()
      // Dance-floor tiles light up under each player (60 px grid shared with the floor); short trail unless reduced motion.
      if (s.elapsed < (this.trails[0].at(-1)?.at ?? 0)) this.trails = [[], []]
      s.players.forEach((p, id) => {
        const tx = Math.floor((p.x - 20) / 60), ty = Math.floor((p.y - 20) / 60), trail = this.trails[id], last = trail.at(-1)
        if (!last || last.tx !== tx || last.ty !== ty) trail.push({ tx, ty, at: s.elapsed })
        while (trail.length > (media.matches ? 1 : 6)) trail.shift()
        trail.forEach((t, i) => {
          const fade = i === trail.length - 1 ? 1 : Math.max(0, 1 - (s.elapsed - t.at) / 700)
          if (fade > 0 && t.tx >= 0 && t.ty >= 0) g.fillStyle(COLORS[id], .24 * fade).fillRoundedRect(20 + t.tx * 60, 20 + t.ty * 60, 57, 57, 4)
        })
      })
      this.stamp.setVisible(s.phase === 'playing' && s.elapsed-s.lastTagAt < 650)
      // Chase v2: security spotlight on whoever is escaping (a beam from the ceiling and a pool of light).
      if (s.phase === 'playing' || s.phase === 'paused') {
        const runner = s.players[s.hunter === 0 ? 1 : 0]
        g.fillStyle(0xfff3c4, .08).fillTriangle(runner.x - 26, 0, runner.x + 26, 0, runner.x + 70, runner.y + 20).fillTriangle(runner.x - 26, 0, runner.x - 70, runner.y + 20, runner.x + 70, runner.y + 20)
        for (const [r, a] of [[92, .07], [66, .08], [42, .1]] as const) g.fillStyle(0xfff3c4, a).fillEllipse(runner.x, runner.y + 18, r * 1.6, r * .7)
      }
      // Paper burst right after a tag: invoices fly out of the catch point (skipped with reduced motion).
      if (!media.matches && s.elapsed - s.lastTagAt < 650 && s.lastCatcher !== null) {
        const t = (s.elapsed - s.lastTagAt) / 650, at = s.players[s.hunter]
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * Math.PI * 2 + i * .37, d = 26 + t * (70 + (i % 3) * 28)
          const px = at.x + Math.cos(a) * d, py = at.y - 6 + Math.sin(a) * d + t * t * 40
          g.fillStyle(i % 3 ? 0xf3dfb5 : 0xffd36e, 1 - t).fillRect(px - 5, py - 6, 10, 12)
        }
      }
      if (s.elapsed - s.lastTagAt < 500) {
        const p = s.players[s.lastCatcher ?? 0]
        g.lineStyle(3, 0xfff0bc, media.matches ? .6 : 1 - (s.elapsed - s.lastTagAt) / 500).strokeCircle(p.x, p.y, 32 + (media.matches ? 0 : (s.elapsed - s.lastTagAt) * .07))
      }
      // Collecta 2.0 moving scenery: swinging doors, cones and items.
      for (const r of chaseMapOf(s).obstacles) if (r.kind === 'door') {
        const shut = doorShut(r, s.elapsed)
        if (shut) { g.fillStyle(0x6b4a2f).fillRoundedRect(r.x, r.y, r.w, r.h, 4); g.lineStyle(2, 0xffb347).strokeRoundedRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2, 4) }
        else { g.lineStyle(2, 0xffb347, .35).strokeRoundedRect(r.x, r.y, r.w, r.h, 4) }
      }
      for (const c of s.cones ?? []) if (c.until > s.elapsed) {
        g.fillStyle(0x000000, .35).fillEllipse(c.x + 3, c.y + 14, CONE_SIZE, 12)
        g.fillStyle(0xff7a2f).fillTriangle(c.x - 14, c.y + 14, c.x + 14, c.y + 14, c.x, c.y - 18)
        g.fillStyle(0xf2f2f2).fillRect(c.x - 7, c.y - 2, 14, 5)
      }
      for (const item of s.items ?? []) {
        const bob = media.matches ? 0 : Math.sin(time / 200 + item.id) * 3
        g.fillStyle(item.kind === 'cono' ? 0xff7a2f : item.kind === 'vip' ? 0xc69bd0 : 0xfff3c4).fillRoundedRect(item.x - 16, item.y - 16 + bob, 32, 32, 8)
        g.lineStyle(2, 0x19252c).strokeRoundedRect(item.x - 16, item.y - 16 + bob, 32, 32, 8)
        if (!this.itemLabels.has(item.id)) this.itemLabels.set(item.id, this.add.text(item.x, item.y - 26, ITEM_NAMES[item.kind], { fontFamily: 'Arial', fontSize: 11, fontStyle: 'bold', color: '#f3dfb5', backgroundColor: '#0d1822', padding: { x: 4, y: 2 } }).setOrigin(.5, 1))
      }
      for (const [id, label] of this.itemLabels) if (!(s.items ?? []).some(i => i.id === id)) { label.destroy(); this.itemLabels.delete(id) }
      if (s.config?.mode === 'hot' && s.hotUntil !== undefined && (s.phase === 'playing' || s.phase === 'paused')) {
        const holder = s.players[s.hunter], left = Math.max(0, s.hotUntil - s.elapsed), urgent = left < 3000
        g.lineStyle(5, urgent ? 0xff5a4a : 0xffd36e, urgent && !media.matches ? .5 + .5 * Math.sin(time / 60) : .9).beginPath().arc(holder.x, holder.y + 4, CHASE_RADIUS + 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, left / 18000)).strokePath()
        this.fuse.setVisible(true).setPosition(holder.x, holder.y + 46).setText(`${(left / 1000).toFixed(1)} s`).setColor(urgent ? '#ff8a7a' : '#ffd36e')
      } else this.fuse.setVisible(false)
      if (s.lastBoomAt !== undefined && s.elapsed - s.lastBoomAt < 700 && !media.matches) {
        const t = (s.elapsed - s.lastBoomAt) / 700
        g.fillStyle(0xffae68, .5 * (1 - t)).fillCircle(W / 2, H / 2, 60 + t * 420)
      }
      s.players.forEach(p => { if ((p.slowUntil ?? 0) > s.elapsed) g.lineStyle(3, 0xfff3c4, .8).strokeEllipse(p.x, p.y + 24, 70, 22) })
      s.players.forEach((p, id) => {
        const running = s.phase === 'playing' && (p.moving || p.dashUntil > s.elapsed)
        const step = !media.matches && running ? Math.sin(time / 75 + id * Math.PI) * 6 : 0
        const bob = !media.matches && running ? Math.abs(step) * .3 : 0
        g.fillStyle(0x000000, .4).fillEllipse(p.x, p.y + 25, 56, 20)
        g.lineStyle(id === s.hunter ? 4 : 2, COLORS[id], id === s.hunter ? 1 : .5).strokeCircle(p.x, p.y + 4, CHASE_RADIUS + 7)
        // Make the active hunter recognizable without relying on color or animation.
        if (id === s.hunter) {
          g.fillStyle(0xf3dfb5, .98).fillTriangle(p.x - 10, p.y - 55, p.x + 10, p.y - 55, p.x, p.y - 44)
          g.lineStyle(2, 0x19252c, .9).strokeTriangle(p.x - 10, p.y - 55, p.x + 10, p.y - 55, p.x, p.y - 44)
        }
        // Sprint feedback is purely cosmetic: gameplay speed and collisions are untouched.
        if (running && p.dashUntil > s.elapsed) {
          g.lineStyle(3, COLORS[id], .75).strokeCircle(p.x, p.y + 4, CHASE_RADIUS + 14)
          if (!media.matches) {
            g.lineStyle(2, COLORS[id], .5)
            g.lineBetween(p.x - 23, p.y + 19, p.x - 38, p.y + 19)
            g.lineBetween(p.x - 19, p.y + 27, p.x - 31, p.y + 27)
          }
        }
        if (s.elapsed < s.protectedUntil && id !== s.hunter) g.lineStyle(2, 0xffffff, .65).strokeCircle(p.x, p.y + 4, CHASE_RADIUS + 12)
        const frame = !media.matches && running ? Math.floor(time/110)%2 : 0
        this.heads[id].setPosition(p.x,p.y-10-bob).setTexture(texture(id, frame)).setAlpha((p.hiddenUntil ?? 0) > s.elapsed ? (id === s.hunter ? .55 : .18) : 1)
        if (id === s.hunter) {
          // P1: the invoice is bigger and, right after a tag, flies from the catcher to the new holder.
          const flying = !media.matches && s.lastCatcher !== null && s.elapsed - s.lastTagAt < 450
          const t = flying ? (s.elapsed - s.lastTagAt) / 450 : 1, from = s.players[s.lastCatcher ?? id]
          const hx = Math.min(W-30,p.x+36), hy = Math.max(22,p.y-14)
          const fx = Math.min(W-30,from.x+36), fy = Math.max(22,from.y-14)
          const rx = fx + (hx - fx) * t, ry = fy + (hy - fy) * t + (Math.min(fy, hy) < 120 ? 1 : -1) * Math.sin(t * Math.PI) * 70
          g.fillStyle(0x000000,.3).fillRoundedRect(rx-11,ry-14,28,37,3)
          g.fillStyle(0xf3dfb5).fillRoundedRect(rx-14,ry-18,28,37,3)
          g.lineStyle(2,0x75654b).lineBetween(rx-9,ry-10,rx+9,ry-10).lineBetween(rx-9,ry-4,rx+5,ry-4).lineBetween(rx-9,ry+2,rx+7,ry+2)
          g.lineStyle(2,0xa86a42).strokeRect(rx-9,ry+8,18,6)
        }
        const label = `${id === 1 && s.config?.cpu ? 'CREW' : `P${id+1}`} · ${s.config?.mode === 'hot' ? (id === s.hunter ? 'LLEVA EL MARRÓN' : 'HUYE') : id === s.hunter ? 'COBRA' : 'SE ESCAQUEA'}`
        if (this.labels[id].text !== label) this.labels[id].setText(label)
        this.labels[id].setPosition(Math.min(W-80,Math.max(80,p.x)), Math.max(32,p.y-48-bob))
      })
    }
  }
  const game = new Phaser.Game({ type: Phaser.AUTO, parent, width: W, height: H, backgroundColor: '#101c24', banner: false, audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false }, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, fps: { target: 60 }, render: { antialias: true, roundPixels: true }, scene: ChaseScene })
  const wake = (reset = false) => { if (disposed || !game.isBooted) return; if (reset || !game.loop.running) lastTick = performance.now(); if (!game.loop.running) game.loop.wake() }
  const idle = () => { if (read().phase !== 'playing') game.loop.sleep() }
  game.events.on(Phaser.Core.Events.POST_RENDER, idle)
  const resize = new ResizeObserver(() => { if (!disposed && game.isBooted) { game.scale.refresh(); wake() } }); resize.observe(parent)
  return { wake, destroy() { disposed = true; resize.disconnect(); game.events.off(Phaser.Core.Events.POST_RENDER, idle); game.destroy(true); if (game.isBooted && !game.loop.running) game.loop.wake() } }
}

/** Static pieces for the new maps: coat racks, steel counters, columns and parked cars. */
function drawPiece(g: Phaser.GameObjects.Graphics, r: Obstacle) {
  g.fillStyle(0x000000, .45).fillRoundedRect(r.x + 5, r.y + 8, r.w, r.h, 6)
  if (r.kind === 'rack') {
    g.fillStyle(0x2a2a30).fillRoundedRect(r.x, r.y, r.w, r.h, 6)
    const vertical = r.h > r.w
    for (let n = 6; n < (vertical ? r.h : r.w) - 6; n += 14) { const c = [0x7b3b4e, 0x34506a, 0x5e6b3a, 0x8a6a3a][Math.floor(n / 14) % 4]; if (vertical) g.fillStyle(c).fillRoundedRect(r.x - 6, r.y + n, r.w + 12, 11, 3); else g.fillStyle(c).fillRoundedRect(r.x + n, r.y - 6, 11, r.h + 12, 3) }
  } else if (r.kind === 'counter') {
    g.fillStyle(0x8e9aa3).fillRoundedRect(r.x, r.y, r.w, r.h, 6); g.fillStyle(0xc9d3d9).fillRoundedRect(r.x + 4, r.y + 4, r.w - 8, Math.min(14, r.h - 8), 4)
    g.lineStyle(1, 0x5c666d).strokeRoundedRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2, 6)
  } else if (r.kind === 'column') {
    g.fillStyle(0x6f757a).fillRect(r.x, r.y, r.w, r.h); g.fillStyle(0xf2c94c).fillRect(r.x, r.y + r.h - 10, r.w, 5); g.fillStyle(0x16181b).fillRect(r.x + 6, r.y + r.h - 10, 6, 5).fillRect(r.x + 20, r.y + r.h - 10, 6, 5)
  } else if (r.kind === 'car') {
    g.fillStyle(0x3a4f6a).fillRoundedRect(r.x, r.y, r.w, r.h, 12); g.fillStyle(0x9cc6e0, .7).fillRoundedRect(r.x + r.w * .18, r.y + r.h * .18, r.w * .64, r.h * .64, 8)
    g.fillStyle(0xfff3c4).fillCircle(r.x + 8, r.y + 8, 4).fillCircle(r.x + r.w - 8, r.y + 8, 4)
  }
}
