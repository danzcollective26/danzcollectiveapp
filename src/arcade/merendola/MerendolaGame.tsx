import { useEffect, useRef } from 'react'
import { useOptionalAuth } from '../../auth/AuthProvider'
import { liveRooms, type OpenLiveRoom } from './liveRoom'
import './merendola.css'

type GameWindow = Window & { merendola?: { conecta: (open: OpenLiveRoom | null, exit: () => void) => void; para: () => void } }

/**
 * MERENDOLA BLINDADA · tanques de juguete en 3D. El juego vive entero en /arcade/merendola y se abre dentro
 * de un marco del mismo origen: aquí solo se le presta la conexión en directo y el botón de volver.
 * Guarda su progreso en este navegador y no da DANZPOINTS.
 */
export default function MerendolaGame({ onBack }: { onBack: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const client = useOptionalAuth()?.client ?? null
  const back = useRef(onBack)
  back.current = onBack
  const connect = () => {
    const view = frame.current?.contentWindow as GameWindow | null | undefined
    view?.merendola?.conecta(client ? liveRooms(client) : null, () => back.current())
    view?.focus()
  }
  useEffect(() => {
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow }
  }, [])
  return <div className="merendola-game">
    <iframe ref={frame} src="/arcade/merendola/index.html" title="Merendola Blindada" allow="fullscreen; clipboard-write; web-share; autoplay" onLoad={connect} />
  </div>
}
