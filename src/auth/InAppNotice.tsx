import { useState } from 'react'
import { copia } from '../invitacion'
import { androidBrowserLink } from './inApp'

/** Takes the place of the Google button inside Instagram, where it would only end in an error. */
export default function InAppNotice({ app, address }: { app: string; address: string }) {
  const [copied, setCopied] = useState<'' | 'copied' | 'failed'>('')
  const open = androidBrowserLink(navigator.userAgent, address)
  return <div className="account-browser-login account-in-app" role="note">
    <h3>Estás dentro de {app}</h3>
    <p>Google no deja entrar desde aquí. Abre DANZ en tu navegador y sigue allí.</p>
    {open && <a className="primary-btn external-btn" href={open}>ABRIR EN MI NAVEGADOR</a>}
    <button type="button" className={open ? 'outline-btn' : 'primary-btn'} onClick={() => { void copia(address).then(done => setCopied(done === 'copied' ? 'copied' : 'failed')) }}>{copied === 'copied' ? 'ENLACE COPIADO' : 'COPIAR EL ENLACE'}</button>
    <p className="account-note" role="status">{copied === 'copied' ? 'Pégalo en Safari o Chrome.' : copied === 'failed' ? `Escribe esta dirección en tu navegador: ${new URL(address).host}` : open ? 'Si no se abre, copia el enlace y pégalo en Chrome.' : 'También puedes tocar los tres puntos de arriba y elegir abrir en el navegador.'}</p>
  </div>
}
