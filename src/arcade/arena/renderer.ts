import Phaser from 'phaser'
import { bakeClubFloor, bakeClubPeople } from '../clubArtwork'
import { ARENA_COLS, ARENA_ROWS, FUSE_MS, BLAST_MS, PICKUP_NAMES, CURSE_NAMES, beltDirection, doorClosed, lightWarnings, CLOSING_TIMES, layoutOf, onRing, hash, type Arena, type LayoutId, type PickupKind, type StageId, type ArenaEvent, type Direction } from './engine'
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

type G = Phaser.GameObjects.Graphics
/** Collecta 2.1: each floor plan has its own floor, walls and fixed pieces (same hitboxes). */
function drawFloor(bg: G, style: LayoutId, cell: number, x: number, y: number, palette: { floorA: number; floorB: number }) {
  const cx = cell % ARENA_COLS, cy = Math.floor(cell / ARENA_COLS), r = hash(77, cell)
  if (style === 'club') {
    bg.fillStyle((cell + cy) % 2 ? palette.floorA : palette.floorB, .34).fillRect(x, y, S, S)
    bg.lineStyle(1, 0x7894a0, .12).strokeRect(x + 2, y + 2, S - 4, S - 4)
  } else if (style === 'almacen') {
    // Polished concrete with slab seams, stains and painted forklift lanes.
    bg.fillStyle(palette.floorA, .55).fillRect(x, y, S, S)
    bg.lineStyle(1, 0x000000, .25).strokeRect(x, y, S, S)
    for (let n = 0; n < 3; n++) bg.fillStyle(0x0d0b07, .18).fillCircle(x + 8 + (r >> (n * 4) & 63), y + 8 + (r >> (n * 4 + 8) & 55), 2 + (r >> n & 3))
    if (cy === 1 || cy === 7) bg.fillStyle(0xffb347, .28).fillRect(x, y + (cy === 1 ? S - 8 : 4), S, 4)
    if (cx === 1 || cx === 9) bg.fillStyle(0xffb347, .28).fillRect(x + (cx === 1 ? S - 8 : 4), y, 4, S)
  } else if (style === 'cabina') {
    // LED dance floor: each panel glows in its own colour.
    const glow = [0xb98cff, 0xff5fa8, 0x4fd8ff, 0x7a5cff][r % 4]
    bg.fillStyle(0x0d0818).fillRect(x, y, S, S)
    bg.fillStyle(glow, .16 + (r >> 3 & 3) * .05).fillRoundedRect(x + 4, y + 4, S - 8, S - 8, 6)
    bg.lineStyle(1, glow, .35).strokeRoundedRect(x + 4, y + 4, S - 8, S - 8, 6)
  } else if (style === 'barra') {
    // Small wet bathroom-blue tiles.
    bg.fillStyle(palette.floorA, .6).fillRect(x, y, S, S)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) bg.fillStyle((i + j + cx + cy) % 2 ? 0x1b4a6a : 0x163d58, .55).fillRect(x + i * 18 + 1, y + j * 18 + 1, 16, 16)
    if (r % 5 === 0) bg.fillStyle(0xbfe9ff, .12).fillEllipse(x + 36, y + 40, 44, 18)
  } else if (style === 'taquillas') {
    // Gym rubber floor with court lines.
    bg.fillStyle(0x1e2a1c, .7).fillRect(x, y, S, S)
    for (let n = 0; n < 6; n++) bg.fillStyle(0x27361f, .6).fillRect(x, y + n * 12 + 2, S, 5)
    if (cy === 4) bg.fillStyle(0xe8f5d0, .25).fillRect(x, y + 34, S, 4)
    if (cx === 5) bg.fillStyle(0xe8f5d0, .25).fillRect(x + 34, y, 4, S)
  } else if (style === 'backstage') {
    // Worn wooden planks, staggered.
    bg.fillStyle(0x2e1d14).fillRect(x, y, S, S)
    for (let n = 0; n < 4; n++) {
      const off = ((cx * 3 + n * 2) % 4) * 18
      bg.fillStyle(n % 2 ? 0x3b261a : 0x432b1d).fillRect(x, y + n * 18 + 1, S, 16)
      bg.lineStyle(1, 0x1a0f0a, .8).lineBetween(x + off, y + n * 18 + 1, x + off, y + n * 18 + 17)
    }
  } else {
    // Black stage boards with gaffer tape marks and cable runs.
    bg.fillStyle(0x140a12).fillRect(x, y, S, S)
    for (let n = 0; n < 3; n++) bg.lineStyle(1, 0x2c1a28, 1).lineBetween(x + n * 24 + 12, y, x + n * 24 + 12, y + S)
    if (r % 4 === 0) { bg.lineStyle(3, 0xff5fa8, .5).lineBetween(x + 26, y + 26, x + 46, y + 46).lineBetween(x + 46, y + 26, x + 26, y + 46) }
    if (r % 7 === 1) bg.lineStyle(2, 0x05030a, .9).strokeEllipse(x + 36, y + 36, 50, 20)
  }
}
function drawWall(bg: G, style: LayoutId, x: number, y: number, cell: number) {
  const r = hash(5, cell)
  if (style === 'almacen') {
    bg.fillStyle(0x4a4438).fillRect(x, y, S, S)
    for (let n = 0; n < 6; n++) bg.fillStyle(n % 2 ? 0x5d5647 : 0x3b362c).fillRect(x + n * 12, y, 12, S)
    if (r % 6 === 0) { bg.fillStyle(0x15130e).fillRect(x + 16, y + 24, 40, 24); for (let n = 0; n < 4; n++) bg.fillStyle(n % 2 ? 0x15130e : 0xffb347).fillRect(x + 18 + n * 9, y + 27, 9, 4) }
  } else if (style === 'cabina') {
    bg.fillStyle(0x120a22).fillRect(x, y, S, S)
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) bg.fillStyle([0xb98cff, 0xff5fa8, 0x4fd8ff][(i + j + r) % 3], .35 + ((r >> (i + j)) & 1) * .4).fillCircle(x + 8 + i * 14, y + 8 + j * 14, 3)
  } else if (style === 'barra') {
    bg.fillStyle(0x0e2233).fillRect(x, y, S, S)
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) bg.lineStyle(1, 0x2f6385, .6).strokeRect(x + i * 24 + 1, y + j * 24 + 1, 22, 22)
    bg.fillStyle(0x6fd3ff, .45).fillRect(x, y + 32, S, 3)
  } else if (style === 'taquillas') {
    bg.fillStyle(0x0f160d).fillRect(x, y, S, S)
    for (const dx of [3, 37]) { bg.fillStyle(0x3d5a35).fillRect(x + dx, y + 3, 32, S - 6); for (let n = 0; n < 3; n++) bg.fillStyle(0x223320).fillRect(x + dx + 6, y + 10 + n * 5, 20, 2); bg.fillStyle(0xc9d6c0).fillRect(x + dx + 25, y + 36, 3, 8) }
  } else if (style === 'backstage') {
    bg.fillStyle(0x3a1a12).fillRect(x, y, S, S)
    for (let row = 0; row < 6; row++) for (let col = -1; col < 3; col++) bg.fillStyle(((row + col + r) % 3) ? 0x8a3b26 : 0x74301f).fillRect(x + col * 30 + (row % 2) * 15 + 1, y + row * 12 + 1, 28, 10)
  } else {
    bg.fillStyle(0x1a0614).fillRect(x, y, S, S)
    for (let n = 0; n < 6; n++) bg.fillStyle(n % 2 ? 0x3a0f2c : 0x2a0a20).fillRect(x + n * 12, y, 12, S)
    bg.fillStyle(0xff5fa8, .25).fillRect(x, y + S - 6, S, 6)
  }
}
/** Breakables that belong to the venue; returns false to fall back to the club flightcases. */
function drawCrate(bg: G, style: LayoutId, x: number, y: number, cell: number): boolean {
  const r = hash(13, cell)
  if (style === 'almacen') {
    bg.fillStyle(0x050302, .6).fillRect(x + 8, y + 16, 58, 52)
    bg.fillStyle(r % 2 ? 0xb88a55 : 0xc89a62).fillRect(x + 8, y + 8, 56, 54)
    bg.fillStyle(0xd9b886).fillRect(x + 32, y + 8, 8, 54)
    bg.lineStyle(2, 0x7a5530).strokeRect(x + 8, y + 8, 56, 54)
    bg.lineStyle(2, 0x3a2a18, .8).lineBetween(x + 14, y + 46, x + 26, y + 46).lineBetween(x + 14, y + 52, x + 22, y + 52)
    bg.lineStyle(2, 0xff3b3b, .8).strokeRect(x + 46, y + 42, 12, 12)
    return true
  }
  if (style === 'barra') {
    // Plastic beer crate seen from above, bottles inside.
    const c = r % 2 ? 0xd8423a : 0x2f8f4e
    bg.fillStyle(0x03070b, .6).fillRoundedRect(x + 7, y + 14, 60, 54, 6)
    bg.fillStyle(c).fillRoundedRect(x + 6, y + 6, 60, 56, 6)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { bg.fillStyle(0x0d0d0d, .5).fillRect(x + 11 + i * 13, y + 12 + j * 16, 11, 14); bg.fillStyle(0x6b3f12).fillCircle(x + 16.5 + i * 13, y + 19 + j * 16, 4); bg.fillStyle(0xe8d7a0).fillCircle(x + 16.5 + i * 13, y + 19 + j * 16, 1.6) }
    return true
  }
  if (style === 'taquillas') {
    // Gym bags.
    const c = [0x2f6fd1, 0xe0452f, 0x1a1a1a][r % 3]
    bg.fillStyle(0x050805, .6).fillEllipse(x + 37, y + 50, 64, 22)
    bg.fillStyle(c).fillRoundedRect(x + 6, y + 18, 60, 38, 16)
    bg.lineStyle(3, 0xd9d9d9, .8).lineBetween(x + 12, y + 37, x + 60, y + 37)
    bg.lineStyle(4, 0x111111).beginPath(); bg.arc(x + 36, y + 20, 14, Math.PI, 0); bg.strokePath()
    bg.fillStyle(0xffffff, .85).fillRect(x + 28, y + 42, 16, 5)
    return true
  }
  if (style === 'escenario') {
    // Guitar amps.
    bg.fillStyle(0x05030a, .6).fillRect(x + 9, y + 15, 58, 54)
    bg.fillStyle(0x1b1b1f).fillRoundedRect(x + 7, y + 6, 58, 56, 4)
    bg.fillStyle(0xe8dcc0).fillRect(x + 10, y + 9, 52, 10)
    for (let n = 0; n < 4; n++) bg.fillStyle(0x222222).fillCircle(x + 16 + n * 13, y + 14, 2.5)
    bg.fillStyle(0x2a2a30).fillRect(x + 11, y + 23, 50, 35)
    for (let n = 0; n < 6; n++) bg.lineStyle(1, 0x45454d).lineBetween(x + 11, y + 26 + n * 6, x + 61, y + 26 + n * 6)
    bg.fillStyle(0xff5fa8).fillRect(x + 31, y + 52, 10, 3)
    return true
  }
  return false
}
function drawSpeaker(bg: G, x: number, y: number) {
  bg.fillStyle(0x090e16, .8).fillRoundedRect(x + 7, y + 16, 60, 53, 8)
  bg.fillStyle(0x354d59).fillRoundedRect(x + 6, y + 5, 60, 55, 7)
  bg.lineStyle(2, 0x58737b).strokeRoundedRect(x + 7, y + 6, 58, 53, 7)
  bg.fillStyle(0x0c1721).fillCircle(x + 36, y + 32, 20)
  bg.lineStyle(2, 0x718088, .5).strokeCircle(x + 36, y + 32, 15)
  bg.fillStyle(0x283f4c).fillCircle(x + 36, y + 32, 8)
  bg.fillStyle(0xdfff78, .65).fillRoundedRect(x + 14, y + 8, 14, 3, 1)
}
function drawPiece(bg: G, style: LayoutId, x: number, y: number, cell: number, solid: (dx: number, dy: number) => boolean, ring: boolean) {
  const L = solid(-1, 0), R = solid(1, 0), r = hash(9, cell)
  const left = L ? 0 : 5, right = R ? S : S - 5
  if (style === 'almacen') {
    // Pallet racking: orange uprights only at the ends, boxes on two shelves.
    bg.fillStyle(0x090e16, .7).fillRect(x + left, y + 14, right - left, 56)
    bg.fillStyle(0x2a2a2a).fillRect(x + left, y + 6, right - left, 58)
    if (!L) bg.fillStyle(0xff8c1a).fillRect(x + 5, y + 4, 6, 62)
    if (!R) bg.fillStyle(0xff8c1a).fillRect(x + S - 11, y + 4, 6, 62)
    bg.fillStyle(0x3d8fd1).fillRect(x + left, y + 32, right - left, 4).fillRect(x + left, y + 58, right - left, 4)
    for (const [sy, h] of [[12, 20], [38, 20]] as const) for (let n = 0; n < 3; n++) {
      if ((r >> (n + sy)) % 4 === 0) continue
      bg.fillStyle(n % 2 ? 0xb08350 : 0xc49660).fillRect(x + 12 + n * 17, y + sy, 15, h)
      bg.fillStyle(0x8a6238).fillRect(x + 12 + n * 17, y + sy + 8, 15, 2)
    }
  } else if (style === 'cabina') {
    if (ring || (solid(0, 0) && (L || R) && y === 4 * S)) {
      // The long DJ desk: decks in the middle, racks either side.
      bg.fillStyle(0x090e16, .8).fillRect(x + left, y + 16, right - left, 52)
      bg.fillStyle(0x2b2140).fillRect(x + left, y + 8, right - left, 52)
      bg.lineStyle(2, 0xb98cff, .8).lineBetween(x + left, y + 9, x + right, y + 9)
      if (x === 5 * S) { for (const dx of [20, 52]) { bg.fillStyle(0x0b0b10).fillCircle(x + dx, y + 32, 13); bg.lineStyle(1, 0x8a7aa8).strokeCircle(x + dx, y + 32, 9); bg.fillStyle(0xb98cff).fillCircle(x + dx, y + 32, 3) } bg.fillStyle(0xdfff78).fillRect(x + 32, y + 46, 8, 4) }
      else for (let n = 0; n < 4; n++) bg.fillStyle([0xff5fa8, 0x4fd8ff, 0xdfff78, 0xb98cff][(n + r) % 4], .85).fillRect(x + 14 + n * 12, y + 24, 8, 22 - (r >> n & 7) * 2)
    } else {
      // Tall speaker stack with two cones.
      bg.fillStyle(0x090e16, .8).fillRoundedRect(x + 10, y + 12, 54, 58, 6)
      bg.fillStyle(0x1f1733).fillRoundedRect(x + 9, y + 2, 54, 62, 6)
      for (const cy of [18, 46]) { bg.fillStyle(0x0b0812).fillCircle(x + 36, y + cy, 12); bg.lineStyle(2, 0xb98cff, .7).strokeCircle(x + 36, y + cy, 9) }
    }
  } else if (style === 'barra') {
    if (L || R) {
      // The bar counter: wooden top, bottles, neon strip on the front.
      bg.fillStyle(0x060d14, .8).fillRect(x + left, y + 18, right - left, 52)
      bg.fillStyle(0x5a3520).fillRect(x + left, y + 30, right - left, 36)
      bg.fillStyle(0x8a5a35).fillRect(x + left, y + 18, right - left, 14)
      bg.fillStyle(0x6fd3ff, .7).fillRect(x + left, y + 58, right - left, 3)
      for (let n = 0; n < 3; n++) if ((r >> n) & 1) { const bx = x + 14 + n * 20, c = [0x7fdc6a, 0xffd166, 0xff789f][(r + n) % 3]; bg.fillStyle(c, .85).fillRect(bx, y + 2, 7, 17); bg.fillStyle(c).fillRect(bx + 2, y - 3, 3, 6) }
    } else {
      // A high table with two glasses.
      bg.fillStyle(0x060d14, .7).fillEllipse(x + 36, y + 58, 44, 14)
      bg.fillStyle(0x4b5d6b).fillRect(x + 33, y + 30, 6, 30)
      bg.fillStyle(0x8a5a35).fillCircle(x + 36, y + 28, 24)
      bg.lineStyle(2, 0x6fd3ff, .7).strokeCircle(x + 36, y + 28, 24)
      bg.fillStyle(0xbfe9ff, .8).fillRect(x + 26, y + 18, 6, 10).fillRect(x + 40, y + 22, 6, 10)
    }
  } else if (style === 'taquillas') {
    // Locker bank: two doors per cell, vents and a number plate.
    const U = solid(0, -1), D = solid(0, 1), top = U ? 0 : 4, bottom = D ? S : S - 2
    bg.fillStyle(0x070b06, .7).fillRect(x + 8, y + top + 8, 60, bottom - top - 4)
    bg.fillStyle(0x4f7a43).fillRect(x + 4, y + top, 64, bottom - top - 4)
    for (const dx of [4, 36]) {
      bg.lineStyle(2, 0x2f4a28).strokeRect(x + dx + 1, y + top + 1, 30, bottom - top - 6)
      for (let n = 0; n < 3; n++) bg.fillStyle(0x2f4a28).fillRect(x + dx + 7, y + top + 8 + n * 5, 18, 2)
      bg.fillStyle(0xd9e6cf).fillRect(x + dx + 24, y + top + 30, 3, 9)
    }
    bg.fillStyle(0xe8f5d0).fillRect(x + 12, y + top + 40, 12, 7)
  } else if (style === 'backstage') {
    // Stacked road cases with aluminium edges and stencils.
    bg.fillStyle(0x050302, .7).fillRect(x + 8, y + 14, 60, 56)
    for (const [cy, h, w] of [[34, 30, 60], [8, 26, 46]] as const) {
      const cx = x + (S - w) / 2 + (cy === 8 ? (r % 2 ? -4 : 4) : 0)
      bg.fillStyle(0x18181a).fillRect(cx, y + cy, w, h)
      bg.lineStyle(2, 0xa8adb3).strokeRect(cx, y + cy, w, h)
      bg.fillStyle(0xa8adb3).fillRect(cx, y + cy, 6, 6).fillRect(cx + w - 6, y + cy, 6, 6)
    }
    bg.fillStyle(0xff7a4a).fillRect(x + 22, y + 44, 28, 4)
  } else if (style === 'escenario') {
    // Truss tower seen from above: square lattice with a moving head on top.
    bg.fillStyle(0x05030a, .7).fillRect(x + 12, y + 16, 54, 54)
    bg.lineStyle(3, 0xc8ccd2).strokeRect(x + 10, y + 8, 52, 52)
    bg.lineStyle(2, 0x8a8f96).lineBetween(x + 10, y + 8, x + 62, y + 60).lineBetween(x + 62, y + 8, x + 10, y + 60)
    bg.fillStyle(0x1a1a1f).fillCircle(x + 36, y + 34, 13)
    bg.fillStyle(0xff5fa8, .9).fillCircle(x + 36, y + 34, 6)
  } else drawSpeaker(bg, x, y)
}

/** Original procedural club artwork. No image requests, shaders or per-frame React renders. */
export function createArenaRenderer(parent: HTMLElement, read: () => Arena, advance: (delta: number) => void, ready: () => void, solo = false, look: CollectaLook = DEFAULT_LOOK) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // Seats 3 and 4 (crowd mode) are always crew, in their own colours and outfits.
  const COLORS: number[] = [...look.colors, 0x6ff0ff, 0xffb347]
  const SKIN = [...look.skins, 'camarera', 'dj'] as const, DANCE = [...look.dance, 2, 0]
  let disposed = false, lastTick = performance.now(), finaleUntil = 0
  class ArenaScene extends Phaser.Scene {
    private floor!: Phaser.GameObjects.Graphics
    private moving!: Phaser.GameObjects.Graphics
    private people!: Phaser.GameObjects.Image[]
    private labels!: Phaser.GameObjects.Text[]
    private stageLabel!: Phaser.GameObjects.Text
    private previousTiles: Arena['tiles'] | null = null
    private baseKey = ''
    private base!: Phaser.GameObjects.Graphics
    private previousState: Arena | null = null
    private lastEvent = 0
    private display = [{ x: 1, y: 1 }, { x: 9, y: 7 }, { x: 9, y: 1 }, { x: 1, y: 7 }]
    create() {
      bakeClubFloor(this, 'arena-material', ARENA_COLS * S, ARENA_ROWS * S)
      bakeClubPeople(this, '#edbf86')
      bakeCollectaCrew(this)
      this.base = this.add.graphics()
      this.floor = this.add.graphics()
      this.moving = this.add.graphics()
      this.people = [0, 1, 2, 3].map(id => this.add.image(0, 0, skinTexture(SKIN[id], 0)).setDisplaySize(65, 76).setVisible(id < 2))
      this.labels = [0, 1, 2, 3].map(id => this.add.text(0, 0, id >= 2 ? `CREW ${id + 1}` : id === 1 && solo ? 'CREW / AUTO' : `P${id + 1} / ${id === 0 ? 'CONTROL' : 'CREW'}`, { fontFamily: 'Arial, sans-serif', fontStyle: 'bold', fontSize: 16, color: hex(COLORS[id]), backgroundColor: '#0c121bcc', padding: { x: 5, y: 2 } }).setOrigin(.5, 1))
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
        // Performance: floor, walls, fixed pieces and mechanic bases are drawn once per round;
        // only breakables and the cleaning barriers are redrawn when a tile changes.
        const style = layoutOf(state.stage), key = `${state.seed}:${state.round}:${stage}:${style}:${solo}`
        const fresh = key !== this.baseKey, dyn = this.floor
        if (fresh) { this.baseKey = key; this.base.clear() }
        dyn.clear()
        state.tiles.forEach((tile, cell) => {
          const x = cell % ARENA_COLS * S, y = Math.floor(cell / ARENA_COLS) * S
          const feature = state.features?.[cell]
          if (!fresh && tile !== 2 && tile !== 3) return
          const cx = cell % ARENA_COLS, cy = Math.floor(cell / ARENA_COLS)
          let bg = this.base
          if (fresh) {
          if (!(tile === 1 && onRing(cx, cy) && style !== 'club')) drawFloor(bg, style, cell, x, y, palette)
          if (feature?.kind === 'ice') {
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
          if (tile === 1 && onRing(cx, cy) && style !== 'club') drawWall(bg, style, x, y, cell)
          else if (tile === 1) drawPiece(bg, style, x, y, cell, (dx, dy) => { const nx = cx + dx, ny = cy + dy; return nx > 0 && ny > 0 && nx < ARENA_COLS - 1 && ny < ARENA_ROWS - 1 && state.tiles[ny * ARENA_COLS + nx] === 1 }, !!state.stage?.mechanics.includes('ring') && cx === 5 && cy === 4)
          }
          bg = dyn
          if (tile === 3) {
            // Sudden death: the cleaning crew's yellow barriers.
            bg.fillStyle(0x050b11, .7).fillRoundedRect(x + 4, y + 12, 64, 56, 5)
            bg.fillStyle(0xf2c94c).fillRoundedRect(x + 4, y + 6, 64, 56, 5)
            for (let n = -1; n < 5; n++) bg.fillStyle(0x16181b).fillTriangle(x + 4 + n * 16, y + 62, x + 14 + n * 16, y + 62, x + 30 + n * 16, y + 6).fillTriangle(x + 4 + n * 16, y + 62, x + 20 + n * 16, y + 6, x + 30 + n * 16, y + 6)
            bg.fillStyle(0xf2c94c).fillRect(x + 10, y + 26, 52, 16)
            bg.fillStyle(0x16181b).fillRect(x + 14, y + 32, 44, 4)
          } else if (tile === 2 && style !== 'club' && drawCrate(bg, style, x, y, cell)) {
            // Venue-specific breakables (same hitbox and rules).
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
        if (fresh) this.base.lineStyle(3, rim, .75).strokeRoundedRect(3, 3, ARENA_COLS * S - 6, ARENA_ROWS * S - 6, 10)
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
      // Readability: in its last 700 ms a disc paints the cells its blast will reach.
      for (const b of state.bombs) {
        if (b.remote || b.slide || b.due - state.elapsed > 700) continue
        const strength = reduced ? .22 : .14 + .14 * (1 - (b.due - state.elapsed) / 700)
        const paint = (cx: number, cy: number) => g.fillStyle(COLORS[b.owner], strength).fillRect(cx * S + 6, cy * S + 6, S - 12, S - 12)
        paint(b.x, b.y)
        for (const [dx, dy] of Object.values(vec)) for (let d = 1; d <= b.range; d++) {
          const cx = b.x + dx * d, cy = b.y + dy * d, tile = state.tiles[cy * ARENA_COLS + cx]
          if (cx < 0 || cy < 0 || cx >= ARENA_COLS || cy >= ARENA_ROWS || tile === 1 || tile === 3 || doorClosed(state, cy * ARENA_COLS + cx)) break
          paint(cx, cy)
          if (tile === 2) break
        }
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
        this.labels[id].setPosition(x, y - 33).setVisible(visible).setText(p.ghost ? `P${id + 1} / GRADA ${Math.max(0, Math.ceil(((p.ghostUntil ?? 0) - state.elapsed) / 1000))}` : id >= 2 ? `CREW ${id + 1}` : id === 1 && solo ? 'CREW / AUTO' : `P${id + 1} / ${id === 0 ? 'CONTROL' : 'CREW'}`)
        this.people[id].setVisible(visible)
        if (!visible) return
        const over = state.phase === 'round-over' || state.phase === 'match-over'
        const winner = over && state.winner === id
        const walking = state.phase === 'playing' && Math.abs(display.x - p.x) + Math.abs(display.y - p.y) > .01
        const frame = !reduced && (walking || winner) ? Math.floor(time / 110) % 2 : 0
        const bob = !reduced && walking ? Math.sin(time / 90) * 1.2 : 0
        // Victory dance chosen in the look page.
        const dance = winner && !reduced ? DANCE[id] : -1
        const hop = dance === 0 ? Math.abs(Math.sin(time / 140)) * 14 : dance === 2 ? Math.abs(Math.sin(time / 200)) * 6 : dance === 3 ? Math.abs(Math.sin(time / 90)) * 4 : 0
        const spin = dance === 1 ? Math.cos(time / 160) : 1
        const glide = dance === 4 ? Math.sin(time / 380) * 14 : 0
        // Arena v2: a coloured ground ring makes each player readable from either end of the phone.
        if (!p.ghost) { g.fillStyle(COLORS[id], .22).fillEllipse(x, y + 24, 50, 18); g.lineStyle(3, COLORS[id], .9).strokeEllipse(x, y + 24, 50, 18) }
        if (p.curse && !p.ghost) { g.lineStyle(3, 0x7fdc6a, reduced ? .7 : .45 + .35 * Math.sin(time / 90)).strokeCircle(x, y - 6, 34) }
        if (p.speed && !p.ghost && walking && !reduced) { g.lineStyle(2, COLORS[id], .5).lineBetween(x - 30, y + 10, x - 18, y + 10).lineBetween(x - 34, y + 2, x - 22, y + 2) }
        const image = this.people[id].setPosition(x + glide, y - 9 - bob - hop).setTexture(skinTexture(SKIN[id], frame)).setAlpha(p.ghost ? .55 + (reduced ? 0 : .2 * Math.sin(time / 150)) : 1)
        image.setDisplaySize(65 * (dance === 2 ? 1.06 : dance === 3 ? 1 + .05 * Math.sin(time / 90) : 1) * spin * (dance === 4 && Math.cos(time / 380) < 0 ? -1 : 1), 76)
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
