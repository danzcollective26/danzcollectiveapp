import { useEffect, useState } from 'react'
import { formatRaceTime } from './engine'
import { readGhost } from './ghost'
import { cleanAlias, friendGhostFor, normalizeCode, validAlias, type FriendGhost, type SharedGhost } from './ghostShare'

const client = () => import('../../auth/client').then(m => m.supabase)
const api = () => import('./ghostShare')
const NOT_READY = 'Los fantasmas de amigos aún no están activados en el servidor.'

/** CONTRARRELOJ: race a friend's ghost by code, or share yours (opt-in, with a clear notice). */
export default function KartGhostShare({ course, onFriend }: { course: string; onFriend: (friend: FriendGhost | null) => void }) {
  const [code, setCode] = useState(''), [alias, setAlias] = useState(''), [agree, setAgree] = useState(false)
  const [busy, setBusy] = useState(false), [note, setNote] = useState(''), [mine, setMine] = useState<SharedGhost | null>(null)
  const own = readGhost(course), friend = friendGhostFor(course)
  useEffect(() => {
    let live = true; setMine(null)
    void Promise.all([client(), api()]).then(async ([c, m]) => { if (!c) return; const all = await m.myShares(c); if (live) setMine(all.find(s => s.course === course) ?? null) }).catch(() => {})
    return () => { live = false }
  }, [course])
  const load = async () => {
    setBusy(true); setNote('')
    try {
      const [c, m] = await Promise.all([client(), api()]); if (!c) { setNote(NOT_READY); return }
      const got = await m.fetchFriendGhost(c, code)
      if (got === 'unavailable') setNote(NOT_READY)
      else if (got === 'missing') setNote('Ese código no existe o ha caducado.')
      else if (got === 'failed') setNote('No se pudo cargar. Prueba de nuevo.')
      else { onFriend(got); setCode(''); setNote(`Fantasma de ${got.ghost.label} cargado: ${formatRaceTime(got.ghost.ms)}.`) }
    } finally { setBusy(false) }
  }
  const share = async (name = alias) => {
    if (!own) return
    setBusy(true); setNote('')
    try {
      const [c, m] = await Promise.all([client(), api()]); if (!c) { setNote(NOT_READY); return }
      const done = await m.shareGhost(c, course, own, name)
      if (done === 'signin') setNote('Inicia sesión con tu cuenta DANZ para compartir.')
      else if (done === 'unavailable') setNote(NOT_READY)
      else if (done === 'invalid') setNote('El alias necesita de 2 a 12 letras o números.')
      else if (done === 'failed') setNote('No se pudo compartir. Prueba de nuevo.')
      else { setMine(done); setAgree(false); setNote('') }
    } finally { setBusy(false) }
  }
  const remove = async () => {
    if (!mine) return
    setBusy(true)
    try { const [c, m] = await Promise.all([client(), api()]); if (c && await m.unshareGhost(c, mine.code)) { setMine(null); setNote('Fantasma borrado. El código ya no funciona.') } else setNote('No se pudo borrar. Prueba de nuevo.') } finally { setBusy(false) }
  }
  return <section className="kart-ghost-share" aria-label="Fantasmas de amigos">
    <h3>FANTASMAS DE AMIGOS</h3>
    {friend && <p className="kart-ghost-now">Persigues a <b>{friend.label}</b> · {formatRaceTime(friend.ms)} <button type="button" onClick={() => { onFriend(null); setNote('') }}>QUITAR</button></p>}
    <div className="kart-ghost-row">
      <input aria-label="Código del fantasma" placeholder="CÓDIGO" inputMode="text" autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={6} value={code} onChange={e => setCode(normalizeCode(e.target.value))}/>
      <button type="button" disabled={busy || code.length !== 6} onClick={() => void load()}>CARGAR</button>
    </div>
    {mine ? <div className="kart-ghost-mine">
      <p>Tu código para este circuito: <b className="kart-ghost-code">{mine.code}</b> · {formatRaceTime(mine.ms)} · caduca el {new Date(mine.expiresAt).toLocaleDateString('es-ES')}</p>
      <p className="kart-ghost-small">Si mejoras tu tiempo, vuelve a compartir y el código seguirá siendo el mismo.</p>
      <div className="kart-ghost-row">
        {own && own.ms < mine.ms && <button type="button" disabled={busy || !validAlias(mine.alias ?? alias)} onClick={() => void share(mine.alias ?? alias)}>ACTUALIZAR</button>}
        <button type="button" disabled={busy} onClick={() => void remove()}>BORRAR</button>
      </div>
    </div> : own ? <div className="kart-ghost-mine">
      <input aria-label="Alias para tu fantasma" placeholder="TU ALIAS" maxLength={12} value={alias} onChange={e => setAlias(cleanAlias(e.target.value))}/>
      <label className="kart-ghost-consent"><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)}/> Compartir mi vuelta ({formatRaceTime(own.ms)}) y este alias con quien tenga el código. Nada más de mi cuenta. Caduca en 30 días y puedo borrarlo cuando quiera.</label>
      <button type="button" disabled={busy || !agree || !validAlias(alias)} onClick={() => void share()}>COMPARTIR MI FANTASMA</button>
    </div> : <p className="kart-ghost-small">Marca un tiempo en este circuito para poder compartir tu fantasma.</p>}
    {note && <p className="kart-ghost-small" role="status">{note}</p>}
  </section>
}
