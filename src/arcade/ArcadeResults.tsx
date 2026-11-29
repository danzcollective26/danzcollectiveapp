import { useEffect, useRef, useState } from 'react'
import { burst, buzz } from './feel/juice'
import { prefersReducedMotion } from '../feel/motion'
import { isNewRecord, starsFor, type ResultStat } from './arcadeProgress'
import './arcadeResults.css'

type Props = {
  title: string
  score: number
  previousBest: number
  thresholds: readonly [number, number, number]
  stats?: ResultStat[]
  line?: string
  againLabel?: string
  onAgain: () => void
  onClose?: () => void
  closeLabel?: string
}

/**
 * Shared end-of-run card for ARCADANZ: score count-up, record seal, stars,
 * a Yeppo line and a one-tap rematch. Reduced motion shows the final state.
 */
export default function ArcadeResults({ title, score, previousBest, thresholds, stats = [], line, againLabel = 'OTRA', onAgain, onClose, closeLabel = 'VER LA PARTIDA' }: Props) {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? score : 0))
  const record = isNewRecord(score, previousBest)
  const stars = starsFor(score, thresholds)
  const seal = useRef<HTMLSpanElement>(null)
  const again = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    again.current?.focus({ preventScroll: true })
    if (prefersReducedMotion() || score <= 0) { setShown(score); return }
    let frame = 0
    const start = performance.now(), duration = Math.min(1100, 400 + score * 4)
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      setShown(Math.round(score * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(tick)
      else if (record) { burst(seal.current, { count: 18, spread: 60 }); buzz('level') }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [score, record])

  return (
    <div className="arcade-results" role="dialog" aria-modal="true" aria-label={`${title}: ${score} puntos`}>
      <div className="arcade-results-card">
        <p className="arcade-results-title">{title}</p>
        <p className="arcade-results-score" aria-hidden="true">{shown}</p>
        <p className="arcade-results-sub">{record ? <span ref={seal} className="arcade-results-seal">¡NUEVO RÉCORD!</span> : <>Récord <b>{Math.max(previousBest, score)}</b></>}</p>
        <div className="arcade-results-stars" aria-label={`${stars} de 3 estrellas`}>
          {[0, 1, 2].map(index => <span key={index} className={index < stars ? 'is-on' : ''} style={{ ['--i' as string]: index }}>★</span>)}
        </div>
        {stats.length > 0 && <dl className="arcade-results-stats">{stats.map(stat => <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}</dl>}
        {line && <p className="arcade-results-line"><span aria-hidden="true">🌸</span> {line}</p>}
        <button ref={again} type="button" className="arcade-results-again" onClick={onAgain}>{againLabel} →</button>
        {onClose && <button type="button" className="arcade-results-close" onClick={onClose}>{closeLabel}</button>}
      </div>
    </div>
  )
}
