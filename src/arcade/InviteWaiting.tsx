import { useEffect, useState } from 'react'
import { useOptionalAuth } from '../auth/AuthProvider'
import { dropInvite, inviteLink, keptInvite } from './invite'

const NAME = { 'tekno-ko': 'TEKNO K.O.', seis: 'SEIS', merendola: 'Merendola Blindada', 'letra-pequena': 'Letra pequeña', 'rey-del-cano': 'Rey del Caño', 'futbolin-backstage': 'Futbolín Backstage', hotel: 'HOTEL DANZ' }

/** In the account page, once signed in: the way back to the game a friend invited you to. */
export default function InviteWaiting() {
  const user = useOptionalAuth()?.user
  const [invite, setInvite] = useState(() => keptInvite())
  const enter = () => { if (!invite) return; dropInvite(); window.location.assign(inviteLink(invite.game, invite.room)) }
  // The hotel asks for the account at the door, with your friend already inside: straight back to them.
  const back = Boolean(user) && invite?.game === 'hotel'
  useEffect(() => { if (back) enter() }, [back]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!user || !invite) return null
  return <div className="invite-waiting" role="status">
    <p>Te esperan en <b>{NAME[invite.game]}</b>.</p>
    <button type="button" onClick={enter}>ENTRAR AHORA</button>
    <button type="button" aria-label="Descartar la invitación" onClick={() => { dropInvite(); setInvite(null) }}>✕</button>
  </div>
}
