import { memo } from 'react'
import type { Game } from '../snake'
import { snakeExpression, snakeFace, type Collective } from '../content/collective'
import SnakeArtwork from '../content/SnakeArtwork'

/**
 * J1 marquee: fills the empty band above the board in tall portrait screens.
 * Purely informative — it reads the game state and never changes rules or input.
 */
export default memo(function SnakeMarquee({ game, artwork, level, label, goals }: {
  game: Game; artwork: Collective['snake']; level: number; label: string; goals: number
}) {
  const onBoard = game.foods.map(food => food.face)
  const upcoming = Array.from({ length: 3 }, (_, i) => game.nextFace + i)
  const faces = [...onBoard.map(face => ({ face, live: true })), ...upcoming.map(face => ({ face, live: false }))].slice(0, 6)
  return <div className="snake-marquee" aria-hidden="true">
    <div className="snake-marquee-row">
      <span className="snake-marquee-level">NIVEL {level} · {label}</span>
      <span className="snake-marquee-length">CABLE {game.snake.length} TRAMOS</span>
    </div>
    <span className="snake-marquee-progress"><i style={{ width: `${Math.max(0, Math.min(5, goals)) * 20}%` }}/></span>
    <div className="snake-marquee-row">
      <span className="snake-marquee-caption">EN PISTA · PRÓXIMAS</span>
      <span className="snake-marquee-faces">{faces.map(({ face, live }, i) => {
        const art = snakeFace(artwork.faces, face * 10)
        return <span key={`${face}-${i}`} className={`snake-marquee-face${live ? ' is-live' : ''}`}>
          {art?.image ? <SnakeArtwork src={art.image} frames={art.frames} frame={snakeExpression(art, face, artwork.faces.length)}/> : <span className="snake-art-fallback">✿</span>}
        </span>
      })}</span>
    </div>
  </div>
})
