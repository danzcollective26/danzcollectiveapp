import { useEffect, useRef } from 'react'
import { useBackStep } from '../backStep'
import { forgetInvite, invitedRoom, inviteLink, shareInvite, type InviteResult } from '../invite'
import './futbolin.css'

/** `cita`: la mesa de la invitación con la que se ha entrado, o vacío. `enlace` e `invita` llevan a una mesa ya abierta. */
type Bridge = { cita: string; enlace: (table: string) => string; invita: (table: string) => Promise<InviteResult> }
type Game = { conecta: (bridge: Bridge, leave: () => void) => void; atras: () => boolean }
type GameWindow = Window & { futbolin?: Game }
type HostWindow = Window & { futbolinListo?: (game: Game) => void }

/**
 * FUTBOLÍN BACKSTAGE · futbolín en 3D por parejas. El juego vive entero en /arcade/futbolin-backstage y se abre dentro
 * de un marco del mismo origen: aquí se le prestan las invitaciones, la salida y el «atrás» del teléfono. El online va
 * de móvil a móvil (WebRTC), sin tocar Supabase. Guarda su progreso en este navegador y no da DANZPOINTS.
 */
export default function Futbolin({ onBack }: { onBack: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null), exit = useRef(onBack)
  useEffect(() => { exit.current = onBack })
  const invited = useRef(invitedRoom())
  const game = () => frame.current?.contentWindow as GameWindow | null | undefined
  // The game calls as soon as its table is built, without waiting for the frame's own load event.
  useEffect(() => {
    const host = window as HostWindow
    const bridge: Bridge = { cita: invited.current, enlace: table => inviteLink('futbolin-backstage', table), invita: table => shareInvite('futbolin-backstage', table) }
    host.futbolinListo = g => g.conecta(bridge, () => exit.current())
    return () => { delete host.futbolinListo }
  }, [])
  useBackStep(true, () => { if (!game()?.futbolin?.atras()) onBack() })
  useEffect(() => {
    forgetInvite()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow }
  }, [])
  return <div className="futbolin-game">
    <iframe ref={frame} src="/arcade/futbolin-backstage/index.html" title="Futbolín Backstage" allow="fullscreen; clipboard-write; web-share; autoplay" onLoad={() => frame.current?.contentWindow?.focus()} />
  </div>
}
