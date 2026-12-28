import { useEffect, useRef } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { useOptionalAuth } from '../../auth/AuthProvider'
import { useBackStep } from '../backStep'
import { forgetInvite, invitedRoom, keepInvite, shareInvite, type InviteResult } from '../invite'
import { apoyo } from '../apoyo'
import { directo } from '../directo'
import { turnCode, turnText } from '../turno'
import type { OpenLiveRoom } from '../letra/liveRoom'
import './cano.css'

type LeagueCall = (name: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { code?: string; message: string } | null }>
/** `yo`: la cuenta con la que se ha entrado en la app, o vacío. La liga solo se juega con cuenta; `cuenta` lleva a esa pantalla. */
type Bridge = { rpc: LeagueCall; abre: OpenLiveRoom; yo: string; cuenta: () => void; invita: (match: string) => Promise<InviteResult>; cita: string; turno: (on: (code: number) => void) => () => void; aviso: typeof turnText; apoyo: () => string }
type GameWindow = Window & { cano?: { conecta: (bridge: Bridge | null, leave: () => void) => void; atras: () => boolean }; canoListo?: () => void }

/**
 * REY DEL CAÑO · fútbol callejero en 3D. El juego vive entero en /arcade/rey-del-cano y se abre dentro de un marco
 * del mismo origen: aquí se le presta la conexión de la liga (funciones cano_*), las salas en directo y el «atrás»
 * del teléfono. Guarda su progreso en este navegador y no da DANZPOINTS.
 */
export default function ReyDelCano({ onBack, onAccount }: { onBack: () => void; onAccount: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const auth = useOptionalAuth(), client = auth?.client ?? null, me = auth?.user?.id ?? ''
  const exit = useRef(onBack), account = useRef(onAccount)
  useEffect(() => { exit.current = onBack; account.current = onAccount })
  // The rival's invitation names the match: with the session open it goes straight to its dressing room.
  const invited = useRef(invitedRoom())
  const game = () => frame.current?.contentWindow as GameWindow | null | undefined
  const connect = () => {
    const view = game(); if (!view) return
    const live = client ? directo(client) : null
    const bridge: Bridge | null = client && live ? {
      rpc: async (name, args) => { const { data, error } = await (client as SupabaseClient).rpc(name, args); return { data, error } },
      abre: live.open, yo: me, cuenta: () => { if (invited.current) keepInvite('rey-del-cano', invited.current); account.current() },
      invita: match => shareInvite('rey-del-cano', match), cita: invited.current,
      turno: on => live.ask('rey-del-cano', 2, t => on(turnCode(t))), aviso: turnText, apoyo,
    } : null
    // The game starts after its fonts load, later than the frame itself.
    const leave = () => exit.current()
    if (view.cano) view.cano.conecta(bridge, leave); else view.canoListo = () => view.cano?.conecta(bridge, leave)
  }
  const loaded = useRef(false)
  useEffect(() => { if (loaded.current) connect() }, [client, me]) // the session can arrive later than the game
  useBackStep(true, () => { if (!game()?.cano?.atras()) onBack() })
  useEffect(() => {
    forgetInvite()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow }
  }, [])
  return <div className="cano-game">
    <iframe ref={frame} src="/arcade/rey-del-cano/index.html" title="Rey del Caño" allow="fullscreen; clipboard-write; web-share; autoplay" onLoad={() => { loaded.current = true; connect(); frame.current?.contentWindow?.focus() }} />
  </div>
}
