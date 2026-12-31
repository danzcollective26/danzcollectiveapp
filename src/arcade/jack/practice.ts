import { GRID, gameLevel, gameTickMs, type Direction, type Game, type Point } from '../../snake.ts'

/**
 * Practice of Classic and Maze only: things on the floor and a blackout now and then. It sits beside
 * src/snake.ts and never changes a Game, so ranked runs and their replay on the server stay as they are.
 */
export type ExtraKind = 'cinta' | 'birra'
export type Extras = { item: (Point & { kind: ExtraKind; until: number }) | null; next: number; slow: number; shield: boolean; dark: number; nextDark: number; /** Last thing that happened, for the sign and the sound. */ said: { n: number; kind: ExtraKind | 'apagon' | 'salvado' } | null }
export const noExtras = (): Extras => ({ item: null, next: 40, slow: 0, shield: false, dark: 0, nextDark: 150, said: null })
export const EXTRA_NAME = { cinta: 'CINTA: AGUANTAS UN GOLPE', birra: 'CÁMARA LENTA', apagon: '¡APAGÓN!', salvado: 'TE SALVA LA CINTA: ¡GIRA!' } as const
const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y
const STEP: Record<Direction, Point> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }

/** After each cell of the cable. `steps` starts over with the run. */
export function stepExtras(x: Extras, game: Game, random: number): Extras {
  if (!game.steps) return x.said || x.next !== 40 || x.item ? noExtras() : x
  const say = (kind: ExtraKind | 'apagon') => ({ n: (x.said?.n ?? 0) + 1, kind }), next = { ...x, slow: Math.max(0, x.slow - 1), dark: Math.max(0, x.dark - 1) }
  if (next.item && same(next.item, game.snake[0])) { if (next.item.kind === 'cinta') next.shield = true; else next.slow = 36; next.said = say(next.item.kind); next.item = null }
  else if (next.item && game.steps >= next.item.until) next.item = null
  if (game.steps >= next.next) {
    next.next = game.steps + 70
    if (!next.item) {
      const spot = Math.floor(random * GRID * GRID), taken = [...game.snake, ...game.walls, ...game.foods]
      for (let i = 0; i < GRID * GRID; i++) { const k = (spot + i) % (GRID * GRID), p = { x: k % GRID, y: Math.floor(k / GRID) }; if (!taken.some(t => same(t, p))) { next.item = { ...p, kind: random * 97 % 1 < .5 ? 'cinta' : 'birra', until: game.steps + 45 }; break } }
    }
  }
  if (game.steps >= next.nextDark) { next.nextDark = game.steps + 190; next.dark = 26; next.said = say('apagon') }
  return next
}
export function wouldCrash(game: Game, direction: Direction = game.queuedDirection ?? game.direction): boolean {
  const p = { x: game.snake[0].x + STEP[direction].x, y: game.snake[0].y + STEP[direction].y }, eats = game.foods.some(f => same(f, p))
  return p.x < 0 || p.y < 0 || p.x >= GRID || p.y >= GRID || game.walls.some(w => same(w, p)) || game.snake.slice(0, eats ? undefined : -1).some(s => same(s, p))
}
/** The tape holds the cable where it is for a moment, once. */
export const spendShield = (x: Extras): Extras => ({ ...x, shield: false, said: { n: (x.said?.n ?? 0) + 1, kind: 'salvado' } })
/** Practice runs at the pace of the competition; the calm mode keeps the old one. */
export const paceMs = (game: Game, calm: boolean) => game.seed === undefined && calm ? gameTickMs(game.score) : 150 - (gameLevel(game.score) - 1) * 8
