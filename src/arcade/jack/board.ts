import type { Game } from '../../snake.ts'
import type { Fx } from './engine.ts'
import { ROOMS } from './rooms.ts'
import type { View } from './stage3d.ts'

/** From the 19 × 19 rules of src/snake.ts to the picture of stage3d.ts. Reads the game, never changes it. */
export const MAX_LEVEL = 10

/** The next picture: same cells as the game, plus what the eye needs to see it move. */
export function follow(view: View, game: Game, before: Game | null, level: number, stepMs: number) {
  const board = view.board!, old = before?.snake[0]
  // A frame can miss several moves: find where the head was.
  const moved = before && before !== game && before.mode === game.mode && before.stage === game.stage && game.steps >= before.steps && old
    ? game.snake.slice(0, 4).findIndex(p => p.x === old.x && p.y === old.y) : before === game ? 0 : -1
  if (moved < 0) { board.lag = 0; board.trail = [] }
  else if (moved > 0) {
    const left = before!.snake.length + moved - game.snake.length
    if (left > 0) board.trail = [...before!.snake.slice(-left), ...board.trail].slice(0, 3)
    board.lag = Math.min(2.5, board.lag + moved)
  }
  board.stepMs = stepMs; board.energy = Math.min(1, level / MAX_LEVEL)
  board.key = `${game.mode}:${game.stage}:${game.walls.length}`
  view.room = (level - 1) % ROOMS.length
  view.snake = game.snake; view.walls = game.walls; view.dir = game.direction
  view.foods = game.foods.map(f => ({ ...f, id: f.face })); view.crew = game.eatenFaces.map(face => ({ id: face, face }))
  view.phase = game.won ? 'clear' : game.over ? 'crash' : 'play'
}
/** What just happened between two states, for sparks and sound. */
export function events(game: Game, before: Game, level: number, levelBefore: number): Fx[] {
  const at = game.snake[0], list: Fx[] = []
  if (game.score > before.score) list.push({ type: 'pick', at: game.levelUp ? before.snake[0] : at, points: game.score - before.score, count: 1 + (game.score / 10 - 1) % 5 })
  if (game.won && !before.won) list.push({ type: 'clear', bonus: 0, room: 0, points: 0 })
  else if (level > levelBefore && game.score > before.score) list.push({ type: 'tied', at, points: 0 })
  if (game.over && !game.won && !before.over) list.push({ type: 'crash', at, cause: 'muro' })
  return list
}
