import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { markGuideSeen, shouldShowGuide, type GuideStep } from './arcadeProgress'
import './firstPlayGuide.css'

/** First-run card deck (1–3 steps). Skippable, remembered per game, keyboard friendly. */
export default function FirstPlayGuide({ id, title, steps, onDone }: { id: string; title: string; steps: GuideStep[]; onDone: () => void }) {
  const [index, setIndex] = useState(0)
  const next = useRef<HTMLButtonElement>(null)
  const step = steps[index]
  const last = index === steps.length - 1
  const finish = () => { markGuideSeen(id); onDone() }
  useEffect(() => { next.current?.focus({ preventScroll: true }) }, [index])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.stopPropagation(); finish() } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })
  return (
    <div className="first-guide" role="dialog" aria-modal="true" aria-label={`Cómo se juega ${title}`}>
      <div className="first-guide-card">
        <p className="first-guide-kicker">{title} · {index + 1}/{steps.length}</p>
        <p className="first-guide-icon" aria-hidden="true">{step.icon}</p>
        <h2>{step.title}</h2>
        <p className="first-guide-text">{step.text}</p>
        <div className="first-guide-dots" aria-hidden="true">{steps.map((_, i) => <i key={i} className={i === index ? 'is-on' : ''} />)}</div>
        <button ref={next} type="button" className="first-guide-next" onClick={() => (last ? finish() : setIndex(index + 1))}>{last ? '¡A JUGAR!' : 'SIGUIENTE →'}</button>
        {!last && <button type="button" className="first-guide-skip" onClick={finish}>SALTAR</button>}
      </div>
    </div>
  )
}

/**
 * Gate a game's first "play" behind its guide. `gate(start)` runs `start` at once
 * when the guide was already seen, or after the player finishes or skips it.
 */
export function useFirstGuide(id: string, title: string, steps: GuideStep[]) {
  const [pending, setPending] = useState<null | (() => void)>(null)
  const gate = (start: () => void) => { if (shouldShowGuide(id)) setPending(() => start); else start() }
  // Portal out of the game panel: console menus mark their siblings inert while open.
  const host = typeof document === 'undefined' ? null : (document.fullscreenElement ?? document.body)
  const element = pending && host ? createPortal(<FirstPlayGuide id={id} title={title} steps={steps} onDone={() => { const run = pending; setPending(null); run() }} />, host) : null
  return { gate, element, open: pending !== null }
}
