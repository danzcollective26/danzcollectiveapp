import { useEffect, useRef, useState } from 'react'
import './modeStinger.css'

/**
 * C1 · short entrance card (1.4 s) for each Collecta world. Shown when a round starts
 * (ready/round-over → playing), never when resuming from pause. Purely visual and click-through.
 */
const COPY = {
  arena: { title: 'CIERRE DE PISTA', sub: 'ÚLTIMA RONDA DE LA NOCHE · PRIMERO EN GANAR 3' },
  cpu: { title: 'ÚLTIMO TURNO', sub: 'LA CREW AUTOMÁTICA ENTRA' },
  chase: { title: 'MARRÓN ASIGNADO', sub: 'PILLA · PASA LA FACTURA · ESCAQUÉATE' },
} as const

export default function ModeStinger({ mode, phase, round, title, sub, low = false }: { mode: keyof typeof COPY; phase: string; round: number; title?: string; sub?: string; /** Leaves the middle free, e.g. for a boss walking in. */ low?: boolean }) {
  const previous = useRef(phase)
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (phase === 'playing' && previous.current !== 'playing' && previous.current !== 'paused') setShown(Date.now())
    previous.current = phase
  }, [phase, round])
  useEffect(() => {
    if (!shown) return
    const timer = window.setTimeout(() => setShown(0), 1450)
    return () => window.clearTimeout(timer)
  }, [shown])
  if (!shown) return null
  const copy = COPY[mode]
  return <div key={shown} className={`mode-stinger mode-stinger-${mode}${low ? ' mode-stinger-low' : ''}`} aria-hidden="true">
    <strong>{title ?? copy.title}</strong><small>{sub ?? copy.sub}</small>
  </div>
}
