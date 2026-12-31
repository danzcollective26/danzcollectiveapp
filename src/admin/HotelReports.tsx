import { useEffect, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

type Report = { id: string; pub: string; name: string; name_now: string; reason: string; place: string; lines: { t: string; m: string }[]; created_at: string; open_reports: number; history?: { what: string; at: string }[] }
type Sanction = { pub: string; name: string; muted_until: string | null; banned_until: string | null }
const reasons: Record<string, string> = { insultos: 'Insulta', acoso: 'Molesta o acosa', datos: 'Pide o cuenta datos personales', nombre: 'Su mote ofende', otro: 'Otra cosa' }
const outcomes = [['nada', 'Sin problema'], ['silencio', 'Silenciar 1 día'], ['dia', 'Expulsar 1 día'], ['siempre', 'Expulsar para siempre'], ['mote', 'Quitarle el mote']] as const
const hours = [['siempre', 'Siempre'], ['tardes', 'De 17:00 a 22:00'], ['hora', 'Solo en La Hora DANZ']] as const
const decided: Record<string, string> = { nada: 'sin problema', silencio: 'un día en silencio', dia: 'un día fuera', siempre: 'expulsión', mote: 'mote retirado', hora: 'una hora fuera', perdon: 'sanción levantada' }
const when = (v: string) => new Date(v).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const until = (v: string) => (Date.parse(v) > Date.now() + 366 * 864e5 ? 'para siempre' : `hasta ${when(v)}`)

/** Denuncias del hotel. Quien denuncia no aparece; de quien recibe la denuncia, solo su mote y lo que escribió. */
export default function HotelReports({ client }: { client: SupabaseClient<Database> }) {
  const [data, setData] = useState<{ reports: Report[]; sanctions: Sanction[]; chat?: boolean; switch?: boolean; hours?: string; waited?: boolean } | null>(null)
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    const abort = new AbortController()
    let active = true
    void client.rpc('danz_hotel_desk').abortSignal(abort.signal).then(({ data, error }) => {
      if (!active) return
      setProblem(error ? 'No se han podido cargar las denuncias.' : '')
      setData(error ? null : data as unknown as { reports: Report[]; sanctions: Sanction[]; chat?: boolean; switch?: boolean; hours?: string; waited?: boolean })
    })
    return () => { active = false; abort.abort() }
  }, [client, refresh])
  const act = async (run: () => PromiseLike<{ error: unknown }>) => {
    setBusy(true)
    const { error } = await run()
    setBusy(false)
    if (error) setProblem('No se ha podido guardar. Actualiza y prueba otra vez.')
    else setRefresh(n => n + 1)
  }
  return <section className="account-card yeppo-inbox" aria-label="Denuncias del hotel">
    <div className="admin-heading"><h2>Denuncias de HOTEL DANZ</h2><button type="button" className="outline-btn" disabled={busy} onClick={() => setRefresh(n => n + 1)}>ACTUALIZAR</button></div>
    <p>Con tres denuncias de personas distintas en un día, el chat de esa persona se pausa una hora hasta que decidas. Tu decisión cierra todas las que tenga.</p>
    {data?.chat !== undefined && <div className="admin-actions"><p role="status"><strong>{data.chat ? 'El chat está abierto.' : 'El chat está cerrado: solo frases y gestos.'}</strong> Ciérralo cuando no haya nadie pendiente; quien administra puede seguir escribiendo.</p><button type="button" className="outline-btn" disabled={busy} onClick={() => void act(() => client.rpc('danz_hotel_chat', { p_on: !(data.switch ?? data.chat) }))}>{data.switch ?? data.chat ? 'Cerrar el chat' : 'Abrir el chat'}</button></div>}
    {data?.waited && <p role="status">El chat se había cerrado solo: una denuncia de acoso o de datos llevaba más de una hora sin que nadie la mirase. Al abrir esta lista vuelve a su horario.</p>}
    {data?.hours !== undefined && <div className="admin-actions" role="group" aria-label="Horario del chat"><span>Horario del chat:</span>{hours.map(([k, text]) => <button key={k} type="button" className="outline-btn" aria-pressed={data.hours === k} disabled={busy || data.hours === k} onClick={() => void act(() => client.rpc('danz_hotel_hours', { p_hours: k }))}>{data.hours === k ? `${text} ✓` : text}</button>)}</div>}
    {problem && <p role="alert" className="account-error">{problem}</p>}
    {!data && !problem && <p role="status">Cargando denuncias…</p>}
    {data && !data.reports.length && <p>No hay denuncias pendientes.</p>}
    <ul className="yeppo-inbox-list">{data?.reports.map(r => <li key={r.id}>
      <div><strong>{r.name}</strong>{r.name_now !== r.name && ` (ahora ${r.name_now})`} · {reasons[r.reason] ?? r.reason} · {r.place} · {when(r.created_at)}</div>
      {r.lines.length ? r.lines.map(l => <p key={l.t}>{l.m}</p>) : <p>No había escrito nada en la última hora.</p>}
      {r.history && r.history.length > 0 && <small>Antes: {r.history.map(h => `${decided[h.what] ?? h.what} (${when(h.at)})`).join(', ')}. </small>}
      {r.open_reports > 1 && <small>{r.open_reports} denuncias pendientes de esta persona</small>}
      <div className="admin-actions">{outcomes.filter(([k]) => k !== 'mote' || data.chat !== undefined).map(([k, text]) => <button key={k} type="button" className="outline-btn" disabled={busy} onClick={() => void act(() => client.rpc('danz_hotel_judge', { p_report: r.id, p_outcome: k }))}>{text}</button>)}</div>
    </li>)}</ul>
    {data && data.sanctions.length > 0 && <><h3>Con sanción</h3><ul className="yeppo-inbox-list">{data.sanctions.map(s => <li key={s.pub}>
      <div><strong>{s.name}</strong>{s.muted_until && ` · en silencio ${until(s.muted_until)}`}{s.banned_until && ` · fuera ${until(s.banned_until)}`}</div>
      <div className="admin-actions"><button type="button" className="outline-btn" disabled={busy} onClick={() => void act(() => client.rpc('danz_hotel_pardon', { p_who: s.pub }))}>Levantar sanción</button></div>
    </li>)}</ul></>}
  </section>
}
