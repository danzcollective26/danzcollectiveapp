import { ARENA_COLS, ARENA_ROWS, FUSE_MS, cellAt, hash, suddenStart, type Arena, type ArenaEventKind, type Bomb } from './engine.ts'

/**
 * Turno de noche bosses. Each one has a trick of their own on a timetable: the floor is marked
 * first, always for TRICK_WARN ms, and the marked cells never move, so every trick can be dodged.
 */
export type BossId = 'paco' | 'carretillera' | 'barman' | 'road' | 'promotor'
export type TrickKind = 'cuerda' | 'carga' | 'copas' | 'monitores'
export type Trick = { kind: TrickKind; cells: number[]; from: number; strikeAt: number; until: number; struck: boolean }
export type BossState = { id: BossId; next: number; count: number; trick: Trick | null }
export const TRICK_WARN = 1300
export const TRICK_FIRST = 6000
const HOLD: Record<TrickKind, number> = { cuerda: 3500, carga: 550, copas: 4500, monitores: 400 }
const DRUNK_MS = 2500
export const BOSSES: Record<BossId, { name: string; short: string; tricks: TrickKind[]; every: number; note: string }> = {
  paco: { name: 'PACO EL DE LA PUERTA', short: 'PACO', tricks: ['cuerda'], every: 9000, note: 'Te corta el paso con la catenaria.' },
  carretillera: { name: 'LA CARRETILLERA', short: 'CARRETILLERA', tricks: ['carga'], every: 9000, note: 'Cruza tu fila entera. Cambia de pasillo.' },
  barman: { name: 'EL BARMAN', short: 'BARMAN', tricks: ['copas'], every: 9000, note: 'Derrama copas: si las pisas, mandos al revés.' },
  road: { name: 'LA ROAD MANAGER', short: 'ROAD MANAGER', tricks: ['monitores'], every: 9500, note: 'Hace caer dos discos a tu lado.' },
  promotor: { name: 'EL PROMOTOR', short: 'PROMOTOR', tricks: ['cuerda', 'monitores', 'copas', 'carga'], every: 8500, note: 'Se sabe los trucos de todos.' },
}
export const TRICK_SHOUT: Record<TrickKind, string> = { cuerda: '¡TÚ NO PASAS!', carga: '¡PASO!', copas: '¡INVITA LA CASA!', monitores: '¡MONITORES!' }
export const TRICK_COLORS: Record<TrickKind, number> = { cuerda: 0xff4a5e, carga: 0xffb01f, copas: 0x7fdc6a, monitores: 0xb98cff }

export const createBoss = (id: BossId): BossState => ({ id, next: TRICK_FIRST, count: 0, trick: null })
export const withBoss = (state: Arena, id: BossId): Arena => ({ ...state, boss: createBoss(id) })
/** The rope is up: the cell is shut unless somebody or a disc was already on it. */
export function roped(state: Arena, cell: number, time: number): boolean {
  const t = state.boss?.trick
  return t?.kind === 'cuerda' && time >= t.strikeAt && time < t.until && t.cells.includes(cell) && state.tiles[cell] === 0
    && !state.players.some(p => p.alive && cellAt(p.x, p.y) === cell) && !state.bombs.some(b => cellAt(b.x, b.y) === cell)
}

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
/** Where a trick would land right now, or null if it does not fit this spot. */
export function aimTrick(state: Arena, kind: TrickKind, count: number): number[] | null {
  const { x, y } = state.players[0], open = (cx: number, cy: number) => cx > 0 && cy > 0 && cx < ARENA_COLS - 1 && cy < ARENA_ROWS - 1 && state.tiles[cellAt(cx, cy)] === 0
  if (kind === 'carga') {
    const rows = [y, y - 1, y + 1].filter(row => row > 0 && row < ARENA_ROWS - 1 && !Array.from({ length: ARENA_COLS - 2 }, (_, i) => state.tiles[cellAt(i + 1, row)]).some(t => t === 1 || t === 3))
    // A row with room to step aside: a charge nobody can leave would not be a fair one.
    const row = rows.find(r => r !== y || open(x, y - 1) || open(x, y + 1)) ?? rows.find(r => r === y)
    return row === undefined ? null : Array.from({ length: ARENA_COLS - 2 }, (_, i) => cellAt(i + 1, row)).filter(c => state.tiles[c] !== 1)
  }
  if (kind === 'cuerda') {
    // Two steps away, and always one way out left open.
    const ways = SIDES.filter(([dx, dy]) => open(x + dx, y + dy)), cells = ways.filter(([dx, dy]) => open(x + dx * 2, y + dy * 2)).map(([dx, dy]) => cellAt(x + dx * 2, y + dy * 2))
    const skip = ways.length > 0 && cells.length >= ways.length ? hash(state.seed + state.round, count) % cells.length : -1, out = cells.filter((_, i) => i !== skip)
    return out.length ? out : null
  }
  const near: number[] = []
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const d = Math.abs(dx) + Math.abs(dy); if (d > 0 && d <= 2 && open(x + dx, y + dy)) near.push(cellAt(x + dx, y + dy)) }
  const pick = (n: number) => near.map((cell, i) => ({ cell, k: hash(state.seed * 7 + state.round * 131 + count, i) })).sort((a, b) => a.k - b.k).slice(0, n).map(o => o.cell)
  if (kind === 'copas') return [cellAt(x, y), ...pick(3)]
  return near.length ? pick(2) : null
}

export type BossStep = { boss: BossState; lethal: number[]; bombs: Bomb[]; drunk: number[]; events: { kind: ArenaEventKind; cell: number; detail: string }[] }
/** One step of the timetable. Pure: the engine applies what comes out with its own rules. */
export function stepBoss(state: Arena, elapsed: number): BossStep {
  let boss = state.boss!
  const out: Omit<BossStep, 'boss'> = { lethal: [], bombs: [], drunk: [], events: [] }, [target, chief] = state.players
  let trick = boss.trick
  // Out of the floor, out of tricks: what was only announced is called off.
  if (trick && (elapsed >= trick.until || (!trick.struck && !chief.alive))) trick = null
  if (trick && !trick.struck && elapsed >= trick.strikeAt) {
    trick = { ...trick, struck: true }
    out.events.push({ kind: 'strike', cell: trick.cells[0], detail: trick.kind })
    if (trick.kind === 'carga') out.lethal = trick.cells.filter(c => state.tiles[c] === 0)
    if (trick.kind === 'monitores') out.bombs = trick.cells.filter(c => state.tiles[c] === 0 && !state.bombs.some(b => cellAt(b.x, b.y) === c))
      .map((c, i) => ({ id: state.nextBomb + i, x: c % ARENA_COLS, y: Math.floor(c / ARENA_COLS), owner: 1 as const, range: 2, due: elapsed + FUSE_MS, thrown: true, flight: { fromX: chief.x, fromY: chief.y, at: elapsed } }))
  }
  if (trick?.kind === 'copas' && trick.struck && target.alive && !target.curse && trick.cells.includes(cellAt(target.x, target.y))) out.drunk = [0]
  if (!trick && elapsed >= boss.next && chief.alive && target.alive && elapsed + TRICK_WARN < suddenStart(state)) {
    const { tricks, every } = BOSSES[boss.id]
    for (let i = 0; i < tricks.length && !trick; i++) {
      const kind = tricks[(boss.count + i) % tricks.length], cells = aimTrick(state, kind, boss.count)
      if (cells) { trick = { kind, cells, from: elapsed, strikeAt: elapsed + TRICK_WARN, until: elapsed + TRICK_WARN + HOLD[kind], struck: false }; out.events.push({ kind: 'trick', cell: cells[0], detail: kind }) }
    }
    boss = { ...boss, count: boss.count + 1, next: elapsed + (trick ? every : 600) }
  }
  return { ...out, boss: trick === boss.trick ? boss : { ...boss, trick } }
}
export const drunkCurse = (elapsed: number) => ({ kind: 'invert' as const, until: elapsed + DRUNK_MS, passAt: elapsed + 900 })
