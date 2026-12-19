import Phaser from 'phaser'
import { bakeClubFloor, bakeClubPeople } from '../clubArtwork'
import { ARENA_COLS, ARENA_ROWS, FUSE_MS, BLAST_MS, PICKUP_NAMES, CURSE_NAMES, beltDirection, doorClosed, lightWarnings, CLOSING_TIMES, type Arena, type PickupKind, type StageId, type ArenaEvent, type Direction } from './engine'
import { bakeCollectaCrew, skinTexture, DEFAULT_LOOK, type CollectaLook } from './crew'

const S = 72
const hex = (color: number) => '#' + color.toString(16).padStart(6, '0')
/** Collecta 2.0: every stage has its own light. Solo keeps its red alarm rim (approved C1 world). */
export const STAGE_PALETTES: Record<StageId, { floorA: number; floorB: number; rim: number; label: string }> = {
  club: { floorA: 0x123430, floorB: 0x173f39, rim: 0x1fe0c1, label: 'PISTA PRINCIPAL' },
  almacen: { floorA: 0x2a2418, floorB: 0x342c1d, rim: 0xffb347, label: 'ALMACÉN' },
  cabina: { floorA: 0x1d1430, floorB: 0x26193d, rim: 0xb98cff, label: 'CABINA DJ' },
  barra: { floorA: 0x10263a, floorB: 0x153049, rim: 0x6fd3ff, label: 'BARRA MOJADA' },
  taquillas: { floorA: 0x232a20, floorB: 0x2c3528, rim: 0x9be36b, label: 'TAQUILLAS' },
  backstage: { floorA: 0x2a1a14, floorB: 0x34211a, rim: 0xff7a4a, label: 'BACKSTAGE' },
  escenario: { floorA: 0x2a1222, floorB: 0x35182b, rim: 0xff5fa8, label: 'ESCENARIO' },
  custom: { floorA: 0x1a1f28, floorB: 0x202733, rim: 0xe8e8e8, label: 'PISTA PROPIA' },
}
const PICKUP_COLORS: Record<PickupKind, number> = { range: 0x92e6db, stock: 0xffdc8c, speed: 0xff9ec7, kick: 0xffb347, glove: 0xf2f2f2, remote: 0xb98cff, curse: 0x7fdc6a }
const EVENT_TEXT: Partial<Record<ArenaEvent['kind'], string>> = { tele: '¡TAQUILLA!', kick: '¡PATADA!', throw: '¡AL AIRE!', ghost: 'A LA GRADA', revive: '¡VUELVE A PISTA!', detonate: '¡CLIC!', closing: 'LIMPIEZA CIERRA LA PISTA', light: '¡FOCO!' }
const vec: Record<Direction, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }

/** Original procedural club artwork. No image requests, shaders or per-frame React renders. */
export function createArenaRenderer(parent: HTMLElement, read: () => Arena, advance: (delta: number) => void, ready: () => void, solo = false, look: CollectaLook = DEFAULT_LOOK) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const COLORS = look.colors
  let disposed = false, lastTick = performance.now(), finaleUntil = 0
  class ArenaScene extends Phaser.Scene {
    private floor!: Phaser.GameObjects.Graphics
    private moving!: Phaser.GameObjects.Graphics
    private people!: Phaser.GameObjects.Image[]
    private labels!: Phaser.GameObjects.Text[]
    private stageLabel!: Phaser.GameObjects.Text
    private previousTiles: Arena['tiles'] | null = null
    private previousState: Arena | null = null
    private lastEvent = 0
    private display = [{ x: 1, y: 1 }, { x: 9, y: 7 }]
    create() {
      bakeClubFloor(this, 'arena-material', ARENA_COLS * S, ARENA_ROWS * S)
      bakeClubPeople(this, '#edbf86')
      bakeCollectaCrew(this)
      this.floor = this.add.graphics()
      this.moving = this.add.graphics()
      this.people = [0, 1].map(id => this.add.image(0, 0, skinTexture(look.skins[id], 0)).setDisplaySize(65, 76))
      this.labels = [0, 1].map(id => this.add.text(0, 0, id === 1 && solo ? 'CREW / AUTO' : `P${id + 1} / ${id === 0 ? 'CONTROL' : 'CREW'}`, { fontFamily: 'Arial, sans-serif', fontStyle: 'bold', fontSize: 16, color: hex(COLORS[id]), backgroundColor: '#0c121bcc', padding: { x: 5, y: 2 } }).setOrigin(.5, 1))
      this.stageLabel = this.add.text(S * 5.5, 10, '', { fontFamily: 'Arial, sans-serif', fontSize: 13, fontStyle: 'bold', color: '#b7c5ca', letterSpacing: 4 }).setOrigin(.5, 0)
      if (!disposed) ready()
    }
    /** Floating words for pickups, lockers, throws and revenge; pooled by Phaser's tween cleanup. */
    private popup(text: string, cell: number, color: number, big = false) {
      const x = big ? S * 5.5 : (cell % ARENA_COLS + .5) * S, y = big ? S * 4.5 : (Math.floor(cell / ARENA_COLS) + .1) * S
      const label = this.add.text(x, y, text, { fontFamily: 'Impact, Arial Narrow, sans-serif', fontSize: big ? 44 : 20, color: hex(color), stroke: '#0b1016', strokeThickness: big ? 8 : 5 }).setOrigin(.5).setDepth(20)
      if (reduced) { this.time.delayedCall(big ? 1300 : 900, () => label.destroy()); return }
      this.tweens.add({ targets: label, y: y - (big ? 18 : 34), alpha: { from: 1, to: 0 }, scale: { from: big ? .7 : .9, to: big ? 1.05 : 1.1 }, duration: big ? 1400 : 900, ease: 'Cubic.easeOut', onComplete: () => label.destroy() })
    }
    private handleEvents(state: Arena) {
      for (const e of state.events ?? []) {
        if (e.id <= this.lastEvent) continue
        this.lastEvent = e.id
        const who = e.player === undefined ? 0xfff1c4 : COLORS[e.player]
        if (e.kind === 'pickup') this.popup(e.detail && e.detail in CURSE_NAMES ? `RESACA: ${CURSE_NAMES[e.detail as keyof typeof CURSE_NAMES]}` : PICKUP_NAMES[(e.detail ?? 'range') as PickupKind], e.cell, e.detail && e.detail in CURSE_NAMES ? 0x7fdc6a : who)
        else if (e.kind === 'curse') this.popup('¡TE PASO LA RESACA!', e.cell, 0x7fdc6a)
        else if (e.kind === 'closing') this.popup(EVENT_TEXT.closing!, e.cell, 0xffd166, true)
        else if (e.kind === 'death') { if (!reduced) this.cameras.main.shake(220, .012) }
        else if (EVENT_TEXT[e.kind]) this.popup(EVENT_TEXT[e.kind]!, e.cell, who, e.kind === 'ghost' || e.kind === 'revive')
      }
    }
    update(time: number, delta: number) {
      if (disposed || !this.floor) return
      // Phaser smooths/clamps its delta. Use real foreground time so a slow
      // renderer cannot lengthen the fuse or the round; the engine substeps it.
      const now = performance.now()
      advance(Math.min(1000, Math.max(0, now - lastTick)))
      lastTick = now
      const state = read(), g = this.moving
      const finale = now < finaleUntil
      if (state.phase !== 'playing' && state === this.previousState && !finale) return
      if (this.previousState?.phase === 'playing' && (state.phase === 'round-over' || state.phase === 'match-over')) {
        // The decisive moment breathes: a short zoom on the winner before the menu.
        finaleUntil = now + (reduced ? 0 : 1100)
        const w = typeof state.winner === 'number' ? state.players[state.winner] : null
        if (w && !reduced) { this.cameras.main.zoomTo(1.35, 450, 'Cubic.easeOut'); this.cameras.main.pan((w.x + .5) * S, (w.y + .5) * S, 450, 'Cubic.easeOut') }
      }
      if (state.phase === 'playing' && this.previousState?.phase !== 'playing') { this.cameras.main.setZoom(1); this.cameras.main.centerOn(ARENA_COLS * S / 2, ARENA_ROWS * S / 2) }
      this.previousState = state
      const stage = state.stage?.id ?? 'club', palette = STAGE_PALETTES[stage]
      const rim = solo ? 0xff5a4a : palette.rim
      this.handleEvents(state)
      if (this.previousTiles !== state.tiles) {
        this.previousTiles = state.tiles
        this.stageLabel.setText(`COLLECTA / ${state.stage?.name ?? palette.label}`)
        const bg = this.floor
        bg.clear()
        state.tiles.forEach((tile, cell) => {
          const x = cell % ARENA_COLS * S, y = Math.floor(cell / ARENA_COLS) * S
          const feature = state.features?.[cell]
          bg.fillStyle((cell + Math.floor(cell / ARENA_COLS)) % 2 ? palette.floorA : palette.floorB, .34).fillRect(x, y, S, S)
          bg.lineStyle(1, 0x7894a0, .12).strokeRect(x + 2, y + 2, S - 4, S - 4)
          if (feature?.kind === 'ice' && tile !== 3) {
            bg.fillStyle(0x8fd8ff, .2).fillRect(x + 1, y + 1, S - 2, S - 2)
            bg.lineStyle(2, 0xd9f4ff, .28).lineBetween(x + 12, y + 50, x + 30, y + 30).lineBetween(x + 40, y + 60, x + 58, y + 40)
          } else if (feature?.kind === 'belt') {
            bg.fillStyle(0x0c0f12, .75).fillRect(x + 2, y + 10, S - 4, S - 20)
            bg.lineStyle(2, feature.ring ? 0xb98cff : 0xffb347, .5).strokeRect(x + 2, y + 10, S - 4, S - 20)
          } else if (feature?.kind === 'tele') {
            const pair = Math.min(cell, feature.to)
            bg.fillStyle(0x0d1418).fillRoundedRect(x + 10, y + 4, 52, 64, 5)
            bg.fillStyle(0x51636b).fillRoundedRect(x + 13, y + 7, 46, 58, 4)
            for (let n = 0; n < 4; n++) bg.fillStyle(0x24323a).fillRect(x + 22, y + 14 + n * 6, 28, 3)
            bg.fillStyle(pair % 2 ? 0x9be36b : 0xffd166).fillCircle(x + 36, y + 50, 7)
          } else if (feature?.kind === 'door') {
            bg.fillStyle(0x0b0f12).fillRect(x + 2, y + 2, 8, S - 4).fillRect(x + S - 10, y + 2, 8, S - 4)
            bg.fillStyle(feature.group ? 0x6fd3ff : 0xff7a4a, .8).fillRect(x + 4, y + 6, 4, 8).fillRect(x + S - 8, y + 6, 4, 8)
          }
          if (tile === 1 && stage === 'cabina' && x === 5 * S && y === 4 * S) {
            // The DJ booth at the heart of the ring.
            bg.fillStyle(0x090e16, .8).fillRoundedRect(x + 4, y + 14, 64, 54, 8)
            bg.fillStyle(0x2b2140).fillRoundedRect(x + 3, y + 6, 66, 52, 7)
            for (const dx of [20, 52]) { bg.fillStyle(0x0b0b10).fillCircle(x + dx, y + 30, 13); bg.lineStyle(1, 0x8a7aa8).strokeCircle(x + dx, y + 30, 9); bg.fillStyle(0xb98cff).fillCircle(x + dx, y + 30, 3) }
            bg.fillStyle(0xdfff78).fillRect(x + 32, y + 46, 8, 4)
          } else if (tile === 1) {
            bg.fillStyle(0x090e16, .8).fillRoundedRect(x + 7, y + 16, 60, 53, 8)
            bg.fillStyle(0x354d59).fillRoundedRect(x + 6, y + 5, 60, 55, 7)
            bg.lineStyle(2, 0x58737b).strokeRoundedRect(x + 7, y + 6, 58, 53, 7)
            bg.fillStyle(0x0c1721).fillCircle(x + 36, y + 32, 20)
            bg.lineStyle(2, 0x718088, .5).strokeCircle(x + 36, y + 32, 15)
            bg.fillStyle(0x283f4c).fillCircle(x + 36, y + 32, 8)
            bg.fillStyle(0xdfff78, .65).fillRoundedRect(x + 14, y + 8, 14, 3, 1)
          } else if (tile === 3) {
            // Sudden death: the cleaning crew's yellow barriers.
            bg.fillStyle(0x050b11, .7).fillRoundedRect(x + 4, y + 12, 64, 56, 5)
            bg.fillStyle(0xf2c94c).fillRoundedRect(x + 4, y + 6, 64, 56, 5)
            for (let n = -1; n < 5; n++) bg.fillStyle(0x16181b).fillTriangle(x + 4 + n * 16, y + 62, x + 14 + n * 16, y + 62, x + 30 + n * 16, y + 6).fillTriangle(x + 4 + n * 16, y + 62, x + 20 + n * 16, y + 6, x + 30 + n * 16, y + 6)
            bg.fillStyle(0xf2c94c).fillRect(x + 10, y + 26, 52, 16)
            bg.fillStyle(0x16181b).fillRect(x + 14, y + 32, 44, 4)
          } else if (tile === 2) {
            // Arena v2: three flightcase looks (DANZ, lights, vinyl) chosen by cell; same hitbox and rules.
            const variant = (cell * 7 + Math.floor(cell / ARENA_COLS) * 3) % 3
            const [body, lid, band] = variant === 0 ? [0x8d6249, 0xb18159, 0x453a33] : variant === 1 ? [0x4d6a78, 0x7194a3, 0x22333c] : [0x6a4d7c, 0x9474a8, 0x33243f]
            bg.fillStyle(0x050b11, .6).fillRoundedRect(x + 5, y + 14, 62, 54, 5)
            bg.fillStyle(body).fillRoundedRect(x + 5, y + 5, 62, 54, 5)
            bg.fillStyle(lid).fillRoundedRect(x + 8, y + 7, 56, 16, 3)
            bg.lineStyle(3, band).lineBetween(x + 9, y + 28, x + 63, y + 28).lineBetween(x + 9, y + 48, x + 63, y + 48)
            bg.fillStyle(0x252e33).fillRect(x + 7, y + 5, 6, 54).fillRect(x + 59, y + 5, 6, 54)
            if (variant === 0) {
              bg.fillStyle(0xe9d7ac).fillRect(x + 24, y + 26, 24, 23)
              bg.lineStyle(2, 0x705539).lineBetween(x + 28, y + 31, x + 43, y + 31).lineBetween(x + 28, y + 36, x + 39, y + 36)
              bg.lineStyle(2, 0xa87148).strokeRect(x + 28, y + 41, 15, 5)
            } else if (variant === 1) {
              for (const [dx, c] of [[22, 0xd9ff6b], [36, 0x8dd8c8], [50, 0xff789f]] as const) { bg.fillStyle(0x0d151b).fillCircle(x + dx, y + 38, 6); bg.fillStyle(c, .9).fillCircle(x + dx, y + 38, 3.5) }
            } else {
              bg.fillStyle(0x0b0c10).fillCircle(x + 36, y + 38, 13); bg.lineStyle(1, 0x5b5f66, .8).strokeCircle(x + 36, y + 38, 9)
              bg.fillStyle(0xff789f).fillCircle(x + 36, y + 38, 4)
            }
          }
        })
        bg.lineStyle(3, rim, .75).strokeRoundedRect(3, 3, ARENA_COLS * S - 6, ARENA_ROWS * S - 6, 10)
      }
      g.clear()
      // Moving stage parts: belt chevrons, door panels, light warnings and the closing spiral's next cells.
      state.features?.forEach((feature, cell) => {
        if (!feature || state.tiles[cell] === 3) return
        const x = cell % ARENA_COLS * S, y = Math.floor(cell / ARENA_COLS) * S
        if (feature.kind === 'belt') {
          const dir = beltDirection(state, cell)
          if (!dir) return
          const [dx, dy] = vec[dir], shift = reduced ? 0 : (state.elapsed / 500 % 1) * 24
          g.lineStyle(3, feature.ring ? 0xb98cff : 0xffb347, .75)
          for (let n = -1; n < 2; n++) {
            const cx = x + 36 + dx * (n * 24 + shift), cy = y + 36 + dy * (n * 24 + shift)
            if (cx < x + 6 || cx > x + S - 6 || cy < y + 6 || cy > y + S - 6) continue
            g.beginPath(); g.moveTo(cx - dx * 6 - dy * 8, cy - dy * 6 - dx * 8); g.lineTo(cx + dx * 4, cy + dy * 4); g.lineTo(cx - dx * 6 + dy * 8, cy - dy * 6 + dx * 8); g.strokePath()
          }
        } else if (feature.kind === 'door') {
          const closed = doorClosed(state, cell)
          if (closed) { g.fillStyle(0x3b2a22).fillRect(x + 10, y + 4, S - 20, S - 8); g.lineStyle(2, feature.group ? 0x6fd3ff : 0xff7a4a).strokeRect(x + 10, y + 4, S - 20, S - 8); g.fillStyle(0xd9c7a0).fillCircle(x + S - 18, y + 38, 3) }
          else { g.fillStyle(0x3b2a22, .55).fillRect(x + 10, y + 4, 6, S - 8).fillRect(x + S - 16, y + 4, 6, S - 8) }
        }
      })
      for (const warning of lightWarnings(state)) {
        const left = Math.max(0, warning.strikeAt - state.elapsed), pulse = reduced ? .5 : .35 + .3 * Math.sin(state.elapsed / 60)
        for (const cell of warning.cells) {
          const x = (cell % ARENA_COLS + .5) * S, y = (Math.floor(cell / ARENA_COLS) + .5) * S
          g.fillStyle(0xff5fa8, pulse * .5).fillCircle(x, y, 30)
          g.lineStyle(3, 0xffd1e6, .85).strokeCircle(x, y, 14 + 16 * (left / 1500))
        }
      }
      for (const { cells, at } of CLOSING_TIMES(state)) {
        if (at <= state.elapsed || at - state.elapsed > 1200) continue
        for (const cell of cells) {
          if (state.tiles[cell] !== 0 && state.tiles[cell] !== 2) continue
          const x = cell % ARENA_COLS * S, y = Math.floor(cell / ARENA_COLS) * S
          g.lineStyle(4, 0xf2c94c, reduced ? .8 : .5 + .4 * Math.sin(state.elapsed / 50)).strokeRect(x + 5, y + 5, S - 10, S - 10)
        }
      }
      for (const pickup of state.pickups) {
        if (pickup.readyAt > state.elapsed) continue
        const x = (pickup.cell % ARENA_COLS + .5) * S, y = (Math.floor(pickup.cell / ARENA_COLS) + .5) * S + (reduced ? 0 : Math.sin(time / 260 + pickup.cell) * 2)
        g.fillStyle(PICKUP_COLORS[pickup.kind]).fillRoundedRect(x - 15, y - 15, 30, 30, 7)
        g.lineStyle(4, 0x17222c)
        if (pickup.kind === 'range') g.lineBetween(x - 8, y, x + 8, y).lineBetween(x, y - 8, x, y + 8)
        else if (pickup.kind === 'stock') g.lineBetween(x - 8, y, x + 8, y).strokeCircle(x, y, 8)
        else if (pickup.kind === 'speed') g.fillStyle(0x17222c).fillTriangle(x + 3, y - 10, x - 7, y + 2, x + 1, y + 2).fillTriangle(x - 1, y - 2, x + 7, y - 2, x - 3, y + 10)
        else if (pickup.kind === 'kick') { g.fillStyle(0x17222c).fillRoundedRect(x - 9, y - 9, 8, 13, 2).fillRoundedRect(x - 9, y + 1, 14, 6, 2); g.lineStyle(2, 0x17222c).strokeCircle(x + 7, y - 4, 4) }
        else if (pickup.kind === 'glove') { g.fillStyle(0x17222c).fillCircle(x, y + 3, 7); for (const dx of [-5, -1, 3]) g.fillRoundedRect(x + dx, y - 9, 3, 9, 1); g.fillRoundedRect(x + 6, y - 2, 6, 3, 1) }
        else if (pickup.kind === 'remote') { g.fillStyle(0x17222c).fillRoundedRect(x - 6, y - 4, 12, 14, 2); g.lineStyle(2, 0x17222c).lineBetween(x, y - 4, x + 5, y - 11); g.fillStyle(0xff5a4a).fillCircle(x, y + 2, 2.5) }
        else { g.fillStyle(0x17222c).fillRoundedRect(x - 5, y - 4, 10, 14, 3).fillRect(x - 2, y - 10, 4, 6); g.lineStyle(2, 0x7fdc6a).lineBetween(x - 3, y + 1, x + 3, y + 7).lineBetween(x + 3, y + 1, x - 3, y + 7) }
      }
      for (const b of state.bombs) {
        let bx = b.x, by = b.y, lift = 0
        if (b.flight && state.elapsed - b.flight.at < 320 && !reduced) {
          const t = (state.elapsed - b.flight.at) / 320
          bx = b.flight.fromX + (b.x - b.flight.fromX) * t; by = b.flight.fromY + (b.y - b.flight.fromY) * t; lift = Math.sin(t * Math.PI) * 46
        }
        const x = (bx + .5) * S, y = (by + .5) * S - lift, fuse = Math.max(0, Math.min(1, (b.due - state.elapsed) / (b.remote ? 8000 : FUSE_MS)))
        const r = reduced ? 24 : 23 + Math.sin(time / (80 + fuse * 140)) * 1.5
        g.fillStyle(0x000000, .4).fillEllipse((bx + .5) * S + 2, (by + .5) * S + 8, 54, 35)
        g.fillStyle(0x080c15).fillCircle(x, y, r)
        g.lineStyle(1, 0x708082, .7)
        for (const ring of [13, 18, 22]) g.strokeCircle(x, y, ring)
        g.fillStyle(COLORS[b.owner]).fillCircle(x, y, 9)
        g.fillStyle(0x0b1720).fillCircle(x, y, 3)
        if (b.remote) { g.lineStyle(2, 0xb98cff).lineBetween(x, y - 20, x + 8, y - 32); g.fillStyle(0xff5a4a).fillCircle(x + 8, y - 32, 3 + (reduced ? 0 : Math.sin(time / 120))) }
        g.lineStyle(3, fuse < .3 ? 0xffad7b : COLORS[b.owner]).beginPath().arc(x, y, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fuse).strokePath()
      }
      for (const blast of state.blasts) {
        const x = (blast.cell % ARENA_COLS + .5) * S, y = (Math.floor(blast.cell / ARENA_COLS) + .5) * S
        const alpha = reduced ? 1 : Math.min(1, (blast.until - state.elapsed) / BLAST_MS + .3)
        g.fillStyle(0xffae68, alpha * .35).fillRoundedRect(x - 33, y - 33, 66, 66, 16)
        g.fillStyle(0xffcc85, alpha).fillRoundedRect(x - 28, y - 9, 56, 18, 8).fillRoundedRect(x - 9, y - 28, 18, 56, 8)
        g.fillStyle(0xfff9d3, alpha).fillCircle(x, y, 12)
        // Arena v2 shockwave: a ring grows from each blast cell (static ring with reduced motion).
        const grow = reduced ? .5 : 1 - Math.max(0, Math.min(1, (blast.until - state.elapsed) / BLAST_MS))
        g.lineStyle(7 * (1 - grow) + 2, 0xfff1c4, .95 * (1 - grow) + .1).strokeCircle(x, y, 16 + grow * 40); g.lineStyle(2, 0xffae68, .7 * (1 - grow)).strokeCircle(x, y, 10 + grow * 52)
      }
      state.players.forEach((p, id) => {
        const display = this.display[id]
        const jump = Math.abs(display.x - p.x) + Math.abs(display.y - p.y) > 2.5 || p.ghost
        const factor = reduced || state.phase !== 'playing' || jump ? 1 : Math.min(1, delta / 55)
        display.x += (p.x - display.x) * factor; display.y += (p.y - display.y) * factor
        const x = (display.x + .5) * S, y = (display.y + .5) * S
        const visible = p.alive || Boolean(p.ghost)
        this.labels[id].setPosition(x, y - 33).setVisible(visible).setText(p.ghost ? `P${id + 1} / GRADA ${Math.max(0, Math.ceil(((p.ghostUntil ?? 0) - state.elapsed) / 1000))}` : id === 1 && solo ? 'CREW / AUTO' : `P${id + 1} / ${id === 0 ? 'CONTROL' : 'CREW'}`)
        this.people[id].setVisible(visible)
        if (!visible) return
        const over = state.phase === 'round-over' || state.phase === 'match-over'
        const winner = over && state.winner === id
        const walking = state.phase === 'playing' && Math.abs(display.x - p.x) + Math.abs(display.y - p.y) > .01
        const frame = !reduced && (walking || winner) ? Math.floor(time / 110) % 2 : 0
        const bob = !reduced && walking ? Math.sin(time / 90) * 1.2 : 0
        // Victory dance chosen in the look page.
        const dance = winner && !reduced ? look.dance[id] : -1
        const hop = dance === 0 ? Math.abs(Math.sin(time / 140)) * 14 : dance === 2 ? Math.abs(Math.sin(time / 200)) * 6 : 0
        const spin = dance === 1 ? Math.cos(time / 160) : 1
        // Arena v2: a coloured ground ring makes each player readable from either end of the phone.
        if (!p.ghost) { g.fillStyle(COLORS[id], .22).fillEllipse(x, y + 24, 50, 18); g.lineStyle(3, COLORS[id], .9).strokeEllipse(x, y + 24, 50, 18) }
        if (p.curse && !p.ghost) { g.lineStyle(3, 0x7fdc6a, reduced ? .7 : .45 + .35 * Math.sin(time / 90)).strokeCircle(x, y - 6, 34) }
        if (p.speed && !p.ghost && walking && !reduced) { g.lineStyle(2, COLORS[id], .5).lineBetween(x - 30, y + 10, x - 18, y + 10).lineBetween(x - 34, y + 2, x - 22, y + 2) }
        const image = this.people[id].setPosition(x, y - 9 - bob - hop).setTexture(skinTexture(look.skins[id], frame)).setAlpha(p.ghost ? .55 + (reduced ? 0 : .2 * Math.sin(time / 150)) : 1)
        image.setDisplaySize(65 * (dance === 2 ? 1.06 : 1) * spin, 76)
        if (p.ghost) image.setDisplaySize(52, 61)
      })
    }
  }
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, width: ARENA_COLS * S, height: ARENA_ROWS * S,
    backgroundColor: '#12212b', banner: false, audio: { noAudio: true },
    input: { activePointers: 4, keyboard: false, mouse: false, touch: false },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    fps: { target: 60 }, scene: ArenaScene,
    render: { antialias: true, roundPixels: true },
  })
  const wake = (resetClock = false) => {
    if (disposed || !game.isBooted) return
    if (resetClock || !game.loop.running) lastTick = performance.now()
    if (!game.loop.running) game.loop.wake()
  }
  // Render the final frame, then stop RAF entirely while menus/pauses are open.
  // DOM controls wake it on changes; resizing requests a single fresh frame.
  const idle = () => { if (read().phase !== 'playing' && performance.now() >= finaleUntil) game.loop.sleep() }
  game.events.on(Phaser.Core.Events.POST_RENDER, idle)
  const resize = new ResizeObserver(() => { if (!disposed && game.isBooted) { game.scale.refresh(); wake() } })
  resize.observe(parent)
  return { wake, destroy() {
    disposed = true; resize.disconnect(); game.events.off(Phaser.Core.Events.POST_RENDER, idle)
    game.destroy(true)
    // Phaser performs destruction on its next step, including from sleep.
    if (game.isBooted && !game.loop.running) game.loop.wake()
  } }
}
