import { useCallback, useEffect, useState } from 'react'
import { dayKey, readDaily } from './arena/collectaSession'
import { cleanAlias, formatSeconds, normalizeCode, validAlias, type BoardRow, type Crew, type CrewError } from './arena/crews'

const client = () => import('../auth/client').then(m => m.supabase)
const api = () => import('./arena/crews')
const NOTES: Record<CrewError, string> = {
  signin: 'Inicia sesión con tu cuenta DANZ para entrar en una crew.',
  unavailable: 'La clasificación entre amigos aún no está activada en el servidor.',
  invalid: 'El alias necesita de 2 a 12 letras o números.',
  full: 'Esa crew está llena (20) o ya estás en 5 crews.',
  missing: 'Ese código no existe.',
  failed: 'No se pudo conectar. Prueba de nuevo.',
}
const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n)

/** RETO DIARIO · CREWS: a board of today's challenge among friends who share a code. */
export default function CollectaCrews() {
  const [crews, setCrews] = useState<Crew[] | null>(null), [active, setActive] = useState('')
  const [board, setBoard] = useState<BoardRow[] | null>(null), [code, setCode] = useState(''), [alias, setAlias] = useState('')
  const [agree, setAgree] = useState(false), [busy, setBusy] = useState(false), [note, setNote] = useState('')
  const today = dayKey()

  const refresh = useCallback(async (focus?: string) => {
    const [c, m] = await Promise.all([client(), api()]); if (!c) { setNote(NOTES.unavailable); setCrews([]); return }
    const list = await m.myCrews(c)
    if (typeof list === 'string') { setCrews([]); if (list !== 'signin') setNote(NOTES[list]); return }
    await m.sendDaily(c, readDaily())
    setCrews(list); const pick = focus ?? (list.some(x => x.code === active) ? active : list[0]?.code ?? ''); setActive(pick)
    if (pick) { const rows = await m.crewBoard(c, pick, today); setBoard(typeof rows === 'string' ? [] : rows) } else setBoard(null)
  }, [active, today])

  useEffect(() => { let live = true; void refresh().catch(() => { if (live) setCrews([]) }); return () => { live = false } }, [])

  const run = async (job: () => Promise<void>) => { setBusy(true); setNote(''); try { await job() } catch { setNote(NOTES.failed) } finally { setBusy(false) } }
  const create = () => run(async () => {
    const [c, m] = await Promise.all([client(), api()]); if (!c) { setNote(NOTES.unavailable); return }
    const got = await m.createCrew(c, alias)
    if (got === 'signin' || got === 'unavailable' || got === 'invalid' || got === 'full' || got === 'missing' || got === 'failed') { setNote(NOTES[got]); return }
    setAgree(false); await refresh(got); setNote(`Crew creada. Pasa el código ${got} a tus amigos.`)
  })
  const join = () => run(async () => {
    const [c, m] = await Promise.all([client(), api()]); if (!c) { setNote(NOTES.unavailable); return }
    const clean = normalizeCode(code), got = await m.joinCrew(c, clean, alias)
    if (got !== true) { setNote(NOTES[got]); return }
    setCode(''); setAgree(false); await refresh(clean); setNote('Ya estás dentro.')
  })
  const leave = () => run(async () => {
    const [c, m] = await Promise.all([client(), api()]); if (!c) return
    if (await m.leaveCrew(c, active)) { await refresh(''); setNote('Has salido de la crew.') } else setNote(NOTES.failed)
  })
  const show = (pick: string) => run(async () => { setActive(pick); const [c, m] = await Promise.all([client(), api()]); if (!c) return; const rows = await m.crewBoard(c, pick, today); setBoard(typeof rows === 'string' ? [] : rows) })

  const current = crews?.find(c => c.code === active)
  return <section className="collecta-crews" aria-label="Clasificación entre amigos">
    <h3>CREWS · CLASIFICACIÓN DE HOY</h3>
    {crews === null ? <p className="collecta-crews-small">Cargando…</p> : <>
      {crews.length > 0 && <div className="collecta-crews-tabs" role="tablist">{crews.map(c => <button key={c.code} type="button" role="tab" aria-selected={c.code === active} className={c.code === active ? 'is-on' : ''} disabled={busy} onClick={() => void show(c.code)}>{c.code} · {c.members}</button>)}</div>}
      {current && <>
        {board && board.length > 0 ? <ol className="collecta-crews-board">{board.map((r, i) => <li key={`${r.alias}-${i}`} className={r.me ? 'is-me' : ''}><span>{i + 1}.</span><b>{r.alias}</b><em>{formatSeconds(r.seconds)}</em><i aria-label={`${r.stars} estrellas`}>{stars(r.stars)}</i><small>{r.tries} int.</small></li>)}</ol>
          : <p className="collecta-crews-small">Nadie de la crew ha superado el reto de hoy todavía.</p>}
        <p className="collecta-crews-small">Código: <b className="collecta-crews-code">{current.code}</b> · tú eres <b>{current.alias}</b>. Solo los miembros ven esta tabla. Se sube tu mejor reto ganado de cada día.</p>
        <div className="collecta-crews-row"><button type="button" disabled={busy} onClick={() => void refresh(active)}>ACTUALIZAR</button><button type="button" disabled={busy} onClick={() => void leave()}>SALIR DE LA CREW</button></div>
      </>}
      <div className="collecta-crews-join">
        <input aria-label="Tu alias en la crew" placeholder="TU ALIAS" maxLength={12} value={alias} onChange={e => setAlias(cleanAlias(e.target.value))}/>
        <div className="collecta-crews-row">
          <input aria-label="Código de la crew" placeholder="CÓDIGO" autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={6} value={code} onChange={e => setCode(normalizeCode(e.target.value))}/>
          <button type="button" disabled={busy || !agree || code.length !== 6 || !validAlias(alias)} onClick={() => void join()}>ENTRAR</button>
          <button type="button" disabled={busy || !agree || !validAlias(alias)} onClick={() => void create()}>CREAR CREW</button>
        </div>
        <label className="collecta-crews-consent"><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)}/> Compartir con mi crew este alias y mi mejor reto diario ganado (tiempo, estrellas e intentos). Nada más de mi cuenta. Se borra a los 8 días y puedo salir cuando quiera.</label>
      </div>
    </>}
    {note && <p className="collecta-crews-small" role="status">{note}</p>}
  </section>
}
