import { useState } from 'react'
import { useOptionalAuth } from '../auth/AuthProvider'
import { dropInvite, inviteLink, keptInvite } from './invite'

const NAME = { 'tekno-ko': 'TEKNO K.O.', seis: 'SEIS', merendola: 'Merendola Blindada', 'letra-pequena': 'Letra pequeña', 'rey-del-cano': 'Rey del Caño', 'futbolin-backstage': 'Futbolín Backstage', hotel: 'HOTEL DANZ' }

/** In the account page, once signed in: the way back to the game a friend invited you to. */
export default function InviteWaiting() {
  const user = useOptionalAuth()?.user
  const [invite, setInvite] = useState(() => keptInvite())
  if (!user || !invite) return null
  return <div className="invite-waiting" role="status">
    <p>Te esperan en <b>{NAME[invite.game]}</b>.</p>
    <button type="button" onClick={() => { dropInvite(); window.location.assign(inviteLink(invite.game, invite.room)) }}>ENTRAR AHORA</button>
    <button type="button" aria-label="Descartar la invitación" onClick={() => { dropInvite(); setInvite(null) }}>✕</button>
  </div>
}
