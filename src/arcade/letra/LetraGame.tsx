import { useEffect, useRef } from 'react'
import { useOptionalAuth } from '../../auth/AuthProvider'
import { useBackStep } from '../backStep'
import { forgetInvite, invitedRoom, shareInvite, type InviteResult } from '../invite'
import { directo } from '../directo'
import { turnCode, turnText } from '../turno'
import type { OpenLiveRoom } from './liveRoom'
import './letra.css'

type GameWindow = Window & { letra?: { conecta: (open: OpenLiveRoom | null, exit: () => void, invite: (code: string) => Promise<InviteResult>, room: string, turno: ((size: number, on: (code: number) => void) => () => void) | null, aviso: typeof turnText) => void; atras: () => boolean } }

/**
 * LETRA PEQUEÑA · shops, lies and cheating in 3D. The whole game lives in /arcade/letra-pequena and opens inside
 * a same-origin frame: this lends it the live rooms, the way out and the phone's Back button.
 * Progress stays in this browser and it gives no DANZPOINTS.
 */
export default function LetraGame({ onBack }: { onBack: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const client = useOptionalAuth()?.client ?? null
  const back = useRef(onBack)
  back.current = onBack
  // The invitation link carries the room code. It is read once: leaving the room must not open it again.
  const invited = useRef(invitedRoom())
  const game = () => (frame.current?.contentWindow as GameWindow | null | undefined)?.letra
  // The frame can finish loading before its scripts have set the town up, so this waits for the game to be there.
  const waiting = useRef(0)
  const connect = () => {
    window.clearTimeout(waiting.current)
    const letra = game()
    if (!letra) { waiting.current = window.setTimeout(connect, 150); return }
    const live = client ? directo(client) : null, ask = live?.ask ?? null
    letra.conecta(live?.open ?? null, () => back.current(), code => shareInvite('letra-pequena', code), invited.current, ask && ((size, on) => ask('letra-pequena', size, t => on(turnCode(t)))), turnText)
    invited.current = ''
    frame.current?.contentWindow?.focus()
    // Once it has opened, the app keeps the game's files so that it also works with no connection.
    navigator.serviceWorker?.controller?.postMessage({ type: 'DANZ_KEEP_GAME', game: 'letra-pequena' })
  }
  useBackStep(true, () => { if (!game()?.atras()) back.current() })
  useEffect(() => {
    forgetInvite()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow; window.clearTimeout(waiting.current) }
  }, [])
  return <div className="letra-game">
    <iframe ref={frame} src="/arcade/letra-pequena/index.html" title="Letra pequeña" allow="fullscreen; clipboard-write; web-share; autoplay" onLoad={connect} />
  </div>
}
