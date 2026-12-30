import { useCallback, useEffect, useId, useRef, useState, type SyntheticEvent } from 'react'
import { createPortal } from 'react-dom'
import { useBackStep } from '../backStep'
import { keepTabInside } from '../menuSurface'
import { BOARDS, formatMark, type BoardId } from './boards'
import { cleanAlias, dropClaim, join, keepClaim, leave, me, readClaim, save, table, validAlias, type Client, type Problem, type Scope, type Table } from './ranking'
import './ranking.css'

const connect = (): Promise<Client | null> => import('../../auth/client').then(m => m.supabase)
const NOTES: Record<Problem, string> = {
  signin: 'Las clasificaciones se ven con tu cuenta DANZ.',
  unavailable: 'Las clasificaciones aún no están activadas.',
  invalid: 'El alias necesita de 2 a 12 letras o números.',
  taken: 'Ese alias ya lo lleva alguien. Prueba con otro.',
  busy: 'Demasiadas partidas seguidas. Se guardará dentro de unos minutos.',
  failed: 'No hay conexión. Prueba otra vez.',
}
const Cup = () => <svg className="rank-cup" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5H4v1a4 4 0 0 0 3 4M17 5h3v1a4 4 0 0 1-3 4M12 14v4M8 20h8"/></svg>
const when = (board: BoardId, scope: Scope) => BOARDS[board].daily ? 'hoy' : scope === 'week' ? 'esta semana' : 'de siempre'
const stop = (e: SyntheticEvent) => e.stopPropagation()

/** The tables themselves, over whatever is behind: a lobby, the end of a game or the library. */
export function RankingSheet({ boards, start, mark: played, onJoined, onClose }: { boards: readonly BoardId[]; start?: BoardId; /** The run just played, sent once the person joins. */ mark?: { board: BoardId; score: number; day?: number }; onJoined?: () => void; onClose: () => void }) {
  const [board, setBoard] = useState<BoardId>(start ?? boards[0]!), [scope, setScope] = useState<Scope>('week')
  const [alias, setAlias] = useState<string | null | undefined>(undefined), [data, setData] = useState<Table | null>(null), [problem, setProblem] = useState<Problem | null>(null)
  const [draft, setDraft] = useState(''), [agree, setAgree] = useState(false), [form, setForm] = useState<'none' | 'join' | 'leave'>('none'), [busy, setBusy] = useState(false), [note, setNote] = useState('')
  const [turn, setTurn] = useState(0), sheet = useRef<HTMLDivElement>(null), title = useId(), b = BOARDS[board]
  // The run played just before going to sign in waits here until the person is on the tables.
  const [waiting, setWaiting] = useState(readClaim), mark = played ?? waiting ?? undefined
  useBackStep(true, onClose)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    sheet.current?.querySelector<HTMLElement>('.rank-close')?.focus({ preventScroll: true })
    return () => before?.focus?.({ preventScroll: true })
  }, [])
  useEffect(() => {
    let live = true
    setData(null); setProblem(null)
    void (async () => {
      const client = await connect(); if (!client) return 'unavailable' as const
      const claim = readClaim()
      if (claim) { const known = await me(client); if (typeof known !== 'string' && known.alias) { dropClaim(); await save(client, claim.board, claim.score, claim.day) } }
      const [who, rows] = await Promise.all([me(client), table(client, board, scope)])
      return typeof who === 'string' ? who : typeof rows === 'string' ? rows : { who, rows }
    })().catch(() => 'failed' as const).then(got => {
      if (!live) return
      if (typeof got === 'string') { setProblem(got); return }
      setAlias(got.who.alias); setData(got.rows)
    })
    return () => { live = false }
  }, [board, scope, turn])

  const act = async (job: (client: Client) => Promise<Problem | null>) => {
    setBusy(true); setNote('')
    try { const client = await connect(), wrong = client ? await job(client) : 'unavailable' as const; if (wrong) setNote(NOTES[wrong]); else { setForm('none'); setAgree(false); setTurn(n => n + 1) } }
    catch { setNote(NOTES.failed) } finally { setBusy(false) }
  }
  // The button just used may have gone: keep the keyboard inside the sheet, not on the game behind.
  useEffect(() => { if (document.activeElement === document.body) sheet.current?.focus({ preventScroll: true }) }, [form, alias, busy])
  const enter = () => act(async client => {
    const fresh = !alias, got = await join(client, draft); if (typeof got === 'string') return got
    setAlias(got.alias); if (fresh && mark) await save(client, mark.board, mark.score, mark.day)
    dropClaim(); setWaiting(null)
    onJoined?.(); return null
  })
  const out = () => act(async client => { const got = await leave(client); if (got !== true) return got; setAlias(null); setNote('Hecho. Ya no sales en ninguna tabla.'); return null })

  const beyond = data?.mine && !data.rows.some(r => r.me)
  return createPortal(<div className="rank-veil" onClick={e => { e.stopPropagation(); if (e.target === e.currentTarget) onClose() }} onPointerDown={stop} onPointerMove={stop} onPointerUp={stop} onPointerCancel={stop}
    onKeyDown={e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); onClose() } else keepTabInside(e, sheet.current) }}>
    <div ref={sheet} className="rank-sheet" tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={title}>
      <header><h2 id={title}>CLASIFICACIÓN</h2><button type="button" className="rank-close" aria-label="Cerrar" onClick={onClose}>✕</button></header>
      {boards.length > 4 ? <label className="rank-pick"><span>Juego</span><select value={board} onChange={e => setBoard(e.target.value as BoardId)}>{[...new Set(boards.map(id => BOARDS[id].game))].map(game => <optgroup key={game} label={game}>{boards.filter(id => BOARDS[id].game === game).map(id => <option key={id} value={id}>{BOARDS[id].name}</option>)}</optgroup>)}</select></label>
        : boards.length > 1 ? <div className="rank-tabs" role="group" aria-label="Tabla">{boards.map(id => <button key={id} type="button" aria-pressed={id === board} onClick={() => setBoard(id)}>{BOARDS[id].name}</button>)}</div> : null}
      <div className="rank-head"><strong>{b.game}<small>{b.name}</small></strong>
        {b.daily ? <em>Solo hoy</em> : <div className="rank-scope" role="group" aria-label="Periodo">{(['week', 'all'] as const).map(s => <button key={s} type="button" aria-pressed={scope === s} onClick={() => setScope(s)}>{s === 'week' ? 'Semana' : 'Siempre'}</button>)}</div>}</div>
      <div className="rank-body" aria-live="polite" aria-busy={!data && !problem}>
        {problem ? <div className="rank-empty"><p>{NOTES[problem]}</p>{problem === 'signin' ? <a className="rank-main" href="/?seccion=cuenta" onClick={() => { if (mark) keepClaim(mark) }}>ENTRAR EN MI CUENTA</a> : problem === 'failed' && <button type="button" onClick={() => setTurn(n => n + 1)}>REINTENTAR</button>}</div>
          : !data ? <p className="rank-empty">Cargando…</p>
          : !data.rows.length ? <p className="rank-empty">Nadie ha puntuado {when(board, scope)} todavía. El primer puesto está libre.</p>
          : <ol>{data.rows.map(r => <li key={r.place} data-me={r.me || undefined} data-place={r.place}><i>{r.place}</i><b>{r.alias}</b>{r.me && <small>TÚ</small>}<span>{formatMark(board, r.score)}</span></li>)}
            {beyond && data.mine && <li className="rank-far" data-me><i>{data.mine.place}</i><b>{alias}</b><small>TÚ</small><span>{formatMark(board, data.mine.score)}</span></li>}</ol>}
      </div>
      {!problem && data && <footer>
        {form === 'leave' ? <><p>Se borran tu alias y todas tus marcas, en todos los juegos.</p><div className="rank-row"><button type="button" disabled={busy} onClick={() => void out()}>SÍ, BORRARME</button><button type="button" onClick={() => setForm('none')}>NO</button></div></>
          : form === 'join' || !alias ? <form onSubmit={e => { e.preventDefault(); if (!busy && validAlias(draft) && (alias || agree)) void enter() }}>
            <label className="rank-alias"><span>{alias ? 'Tu nuevo alias' : 'Tu alias en las tablas'}</span><input value={draft} maxLength={12} autoComplete="off" autoCapitalize="words" spellCheck={false} placeholder="2 a 12 letras" onChange={e => setDraft(cleanAlias(e.target.value))}/></label>
            {!alias && <label className="rank-agree"><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)}/><span>Quiero que las demás cuentas DANZ vean este alias y mis mejores marcas. Nada más de mi cuenta. Puedo borrarlo cuando quiera.</span></label>}
            <button type="submit" className="rank-main" disabled={busy || !validAlias(draft) || (!alias && !agree)}>{alias ? 'CAMBIAR ALIAS' : mark ? 'ENTRAR CON ESTA MARCA' : 'ENTRAR EN LAS TABLAS'}</button>
          </form>
          : <div className="rank-row"><p>Sales como <b>{alias}</b>. Sin DANZPOINTS.</p><button type="button" onClick={() => { setDraft(alias); setNote(''); setForm('join') }}>CAMBIAR</button><button type="button" onClick={() => { setNote(''); setForm('leave') }}>BORRARME</button></div>}
        {note && <p role="status">{note}</p>}
      </footer>}
    </div>
  </div>, document.body)
}

/** Opens the tables from a lobby or the library. */
export function RankingButton({ boards, start, label = 'CLASIFICACIÓN', className = '' }: { boards: readonly BoardId[]; start?: BoardId; label?: string; className?: string }) {
  const [open, setOpen] = useState(false), close = useCallback(() => setOpen(false), [])
  return <><button type="button" className={`rank-open ${className}`} aria-haspopup="dialog" onClick={() => setOpen(true)}><Cup/>{label}</button>{open && <RankingSheet boards={boards} start={start} onClose={close}/>}</>
}

/** End of a game: saves the mark if the person is on the tables, and says where it leaves them. */
export function ScoreRank({ board, score, day, boards = [board] }: { board: BoardId; score: number; /** AAAAMMDD of a daily run, when it may have ended after midnight. */ day?: number; boards?: readonly BoardId[] }) {
  const [text, setText] = useState('VER CLASIFICACIÓN'), [open, setOpen] = useState(false), [turn, setTurn] = useState(0), close = useCallback(() => setOpen(false), [])
  useEffect(() => {
    if (!(score > 0)) return
    let live = true
    void (async () => {
      const client = await connect(); if (!client) return null
      const who = await me(client)
      if (typeof who === 'string') return who === 'signin' ? 'ENTRAR EN LA CLASIFICACIÓN' : null
      if (!who.alias) return 'ENTRAR EN LA CLASIFICACIÓN'
      const saved = await save(client, board, score, day)
      if (saved === 'failed' || saved === 'busy') return 'SE GUARDARÁ MÁS TARDE'
      const now = await table(client, board, 'week')
      return typeof now === 'string' || !now.mine ? null : `${now.mine.place}.º DE ${now.total} ${when(board, 'week').toUpperCase()}`
    })().catch(() => null).then(got => { if (live && got) setText(got) })
    return () => { live = false }
  }, [board, score, day, turn])
  return <><button type="button" className="rank-open rank-result" aria-haspopup="dialog" onClick={() => setOpen(true)}><Cup/><span aria-live="polite">{text}</span></button>
    {open && <RankingSheet boards={boards} start={board} mark={score > 0 ? { board, score, day } : undefined} onJoined={() => setTurn(n => n + 1)} onClose={close}/>}</>
}
