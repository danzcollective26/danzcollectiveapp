import { useState } from 'react'
import { copia, DESTINOS, enlaceGeneral, enlacePersonal, envia, nombre, NOMBRE_MAX, type Destino, type Enviado } from '../invitacion'
import Tarjeta from './Tarjeta'
import './invita.css'

const KEY = 'danz-invita-de-v1'
const SAID: Record<Enviado, string> = { shared: '', cancelled: '', copied: 'Enlace copiado. Pégalo donde quieras.', failed: 'No se ha podido copiar. Mantén pulsado el enlace para copiarlo.' }

/** Anyone can invite, with or without an account: nothing is stored outside this phone. */
export default function Invitar({ onBack }: { onBack: () => void }) {
  const [para, setPara] = useState(''), [a, setA] = useState<Destino>('inicio')
  const [de, setDe] = useState(() => { try { return nombre(localStorage.getItem(KEY)) } catch { return '' } })
  const [said, setSaid] = useState<{ where: 'personal' | 'general'; text: string } | null>(null)
  const origin = window.location.origin, general = enlaceGeneral(origin), ready = Boolean(para.trim() && de.trim())
  const send = async () => {
    try { localStorage.setItem(KEY, de.trim()) } catch { /* It is written again next time. */ }
    setSaid({ where: 'personal', text: SAID[await envia(`${para.trim()}, esta invitación a DANZ es para ti.`, enlacePersonal(origin, { para, de, a }))] })
  }
  return <section className="content inner-page inv-make">
    <button className="back" onClick={onBack}>← VOLVER A TÚ</button>
    <h1 className="page-title">Invitar a DANZ</h1>

    <section aria-labelledby="inv-one">
      <h2 id="inv-one">Para alguien en concreto</h2>
      <p>Una invitación con su nombre y el tuyo.</p>
      <Tarjeta para={para.trim()} de={de.trim()}/>
      <form className="inv-form" onSubmit={event => { event.preventDefault(); if (ready) void send() }}>
        <label>Para quién<input value={para} onChange={e => { setPara(nombre(e.target.value)); setSaid(null) }} maxLength={NOMBRE_MAX} autoComplete="off" placeholder="Su nombre"/></label>
        <label>De parte de<input value={de} onChange={e => { setDe(nombre(e.target.value)); setSaid(null) }} maxLength={NOMBRE_MAX} autoComplete="nickname" placeholder="Tu nombre"/></label>
        <fieldset><legend>Lo primero que verá</legend><div>{DESTINOS.map(d => <button type="button" key={d.id} aria-pressed={a === d.id} onClick={() => setA(d.id)}>{d.name}</button>)}</div></fieldset>
        <button type="submit" className="home-action" disabled={!ready}>Enviar invitación</button>
        <p className="inv-said" role="status">{said?.where === 'personal' ? said.text : ''}</p>
      </form>
    </section>

    <section aria-labelledby="inv-all">
      <h2 id="inv-all">Para todo el mundo</h2>
      <p>El mismo enlace para cualquiera. Es el que va en Instagram.</p>
      <p className="inv-link">{general.replace(/^https?:\/\//, '')}</p>
      <div className="inv-actions">
        <button type="button" className="inv-plain" onClick={() => { void envia('Entra en DANZ: noches, música y juegos.', general).then(r => setSaid({ where: 'general', text: SAID[r] })) }}>Compartir</button>
        <button type="button" className="inv-plain" onClick={() => { void copia(general).then(r => setSaid({ where: 'general', text: SAID[r] })) }}>Copiar enlace</button>
      </div>
      <p className="inv-said" role="status">{said?.where === 'general' ? said.text : ''}</p>
    </section>
  </section>
}
