import { useEffect, useRef } from 'react'
import { useOptionalAuth } from '../../auth/AuthProvider'
import { useBackStep } from '../backStep'
import { forgetInvite, invitedRoom, shareInvite, type InviteResult } from '../invite'
import { listHeads } from '../kart/head/store'
import { directo } from '../directo'
import { turnCode, turnText } from '../turno'
import type { OpenLiveRoom } from '../letra/liveRoom'
import './merendola.css'

type Extras = { cabezas: { name: string; png: string }[]; enlace: string; turno: ((size: number, on: (code: number) => void) => () => void) | null; aviso: typeof turnText; codigo?: string; reto?: string; invita: (code: string) => Promise<InviteResult> }
type GameWindow = Window & { merendola?: { conecta: (open: OpenLiveRoom | null, exit: () => void, extras: Extras) => void; para: () => void; atras: () => boolean } }

/**
 * MERENDOLA BLINDADA · tanques de juguete en 3D. El juego vive entero en /arcade/merendola y se abre dentro
 * de un marco del mismo origen: aquí se le presta la conexión en directo, los cabezones de DANZPORTER guardados en
 * este móvil, el botón de volver y el atrás del teléfono.
 * Guarda su progreso en este navegador y no da DANZPOINTS.
 */
export default function MerendolaGame({ onBack }: { onBack: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const client = useOptionalAuth()?.client ?? null
  const back = useRef(onBack)
  back.current = onBack
  const game = () => (frame.current?.contentWindow as GameWindow | null | undefined)?.merendola
  // The invitation link carries the room code. It is used once: leaving the room must not open it again.
  const invited = useRef(invitedRoom())
  // A friend's mark in today's challenge comes in the link too. The game checks it before showing it.
  const dare = useRef((new URLSearchParams(window.location.search).get('reto') ?? '').slice(0, 80))
  const connect = async () => {
    const invita = (code: string) => shareInvite('merendola', code), codigo = invited.current, reto = dare.current
    const live = client ? directo(client) : null, ask = live?.ask ?? null, turno: Extras['turno'] = ask && ((size, on) => ask('merendola', size, t => on(turnCode(t)))), aviso = turnText
    invited.current = dare.current = ''
    const link = `${window.location.origin}/merendola`, open = live?.open ?? null, exit = () => back.current()
    game()?.conecta(open, exit, { cabezas: [], enlace: link, codigo, reto, invita, turno, aviso })
    frame.current?.contentWindow?.focus()
    // Once it has opened, the app keeps the game's files so that it also works with no connection. A moment later: first, the cover and the heads.
    window.setTimeout(() => navigator.serviceWorker?.controller?.postMessage({ type: 'DANZ_KEEP_GAME', game: 'merendola' }), 6000)
    try {
      const heads = await listHeads()
      if (heads.length) game()?.conecta(open, exit, { cabezas: heads.map(({ name, png }) => ({ name, png })), enlace: link, invita, turno, aviso })
    } catch { /* Sin acceso a los cabezones se juega igual, con los personajes del juego. */ }
  }
  useBackStep(true, () => { if (!game()?.atras()) back.current() })
  useEffect(() => {
    forgetInvite()
    const url = new URL(window.location.href)
    if (url.searchParams.has('reto')) { url.searchParams.delete('reto'); window.history.replaceState(window.history.state, '', url) }
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow }
  }, [])
  return <div className="merendola-game">
    <iframe ref={frame} src="/arcade/merendola/index.html" title="Merendola Blindada" allow="fullscreen; clipboard-write; web-share; autoplay; microphone" onLoad={() => void connect()} />
  </div>
}
