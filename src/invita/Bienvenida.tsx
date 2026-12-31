import { useEffect } from 'react'
import { DESTINOS, type Destino, type Invitacion } from '../invitacion'
import Tarjeta from './Tarjeta'
import './invita.css'

/** What somebody sees when they open an invitation: who it comes from, what is inside and one way in. */
export default function Bienvenida({ invitacion, onEnter }: { invitacion: Invitacion; onEnter: (to: Destino) => void }) {
  const personal = invitacion.kind === 'personal', to = personal ? invitacion.a : 'inicio'
  useEffect(() => { window.scrollTo(0, 0) }, [])
  return <main className={`inv-welcome${personal ? ' inv-personal' : ''}`}>
    <img className="inv-photo" src="/artists/chicharro-es.jpg" alt="" width="640" height="640"/>
    <img className="inv-wordmark" src="/brand/danz-collective-wordmark.png" alt="DANZ Collective" width="225" height="32"/>
    <div className="inv-body">
      {personal ? <Tarjeta para={invitacion.para} de={invitacion.de} title="h1"/> : <h1>Esta invitación es para ti.</h1>}
      <p className="inv-lead">Las noches del colectivo, la música de sus DJs y un arcade hecho en casa.</p>
      <button type="button" className="home-action inv-enter" onClick={() => onEnter(to)}>{DESTINOS.find(d => d.id === to)!.enter}</button>
      {to !== 'arcade' && <button type="button" className="inv-second" onClick={() => onEnter('arcade')}>Ir directo a los juegos</button>}
      <p className="inv-note">Entras sin registrarte. La cuenta es para tus sellos, tus fotos y tus puntos.</p>
    </div>
  </main>
}
