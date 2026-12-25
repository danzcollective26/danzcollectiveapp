import { useEffect, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'
import { loadNights, nightBadge, nightCalendar, nightDay, nightHours, nightPlace, readGoing, saveGoing, type Night, type NightsResult } from './nights'
import './nights.css'

/** Shared loader: Inicio and Noches read the same agenda. */
export function useNights(client: SupabaseClient<Database> | null) {
  const [result, setResult] = useState<NightsResult | null>(null)
  useEffect(() => {
    const abort = new AbortController()
    void loadNights(client, abort.signal).then(next => { if (!abort.signal.aborted) setResult(next) })
    return () => abort.abort()
  }, [client])
  return result
}

const nightUrl = (slug: string) => { const url = new URL(window.location.href); url.search = ''; url.hash = ''; url.searchParams.set('seccion', 'danzers'); url.searchParams.set('noche', slug); return url.href }
function selectedFromUrl() { try { return new URLSearchParams(window.location.search).get('noche') } catch { return null } }
function setNightInUrl(slug: string | null) {
  const url = new URL(window.location.href)
  if (slug) url.searchParams.set('noche', slug); else url.searchParams.delete('noche')
  window.history.replaceState(window.history.state, '', url)
}

function DateBadge({ night, muted }: { night: Night; muted?: boolean }) {
  const { month, day } = nightBadge(night)
  return <span className={`night-badge${muted ? ' is-muted' : ''}`} aria-hidden="true"><small>{month}</small><b>{day}</b></span>
}

/** Home card: the next announced night, or nothing when there is none. */
/** Next night on the home screen. It never claims there is no date while the agenda is loading or unreachable. */
export function HomeNextNight({ result, onOpen, onAgenda }: { result: NightsResult | null; onOpen: (slug: string) => void; onAgenda: () => void }) {
  const next = result?.status === 'ready' ? result.upcoming.find(n => !n.cancelled) : undefined
  if (next) return <button type="button" className="home-night" onClick={() => onOpen(next.slug)}>
    <span className="home-night-copy"><small>La próxima noche</small><strong>{next.title}</strong><small>{[nightDay(next), nightPlace(next), nightHours(next)].filter(Boolean).join(' · ')}</small></span>
    <span className="home-action">Ver noche</span>
  </button>
  return <div className="home-night">
    <span className="home-night-copy"><strong>Próxima noche</strong><small>{result?.status === 'ready' ? 'Pronto anunciamos fecha' : 'Consulta la agenda'}</small></span>
    <button type="button" className="home-action" onClick={onAgenda}>Ver noches</button>
  </div>
}

export default function NightsAgenda({ result, onPass, onPhotos }: { result: NightsResult | null; onPass: () => void; onPhotos: () => void }) {
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming')
  const [selected, setSelected] = useState<string | null>(selectedFromUrl)
  const [going, setGoing] = useState<string[]>(readGoing)
  const [note, setNote] = useState('')
  const open = (slug: string | null) => { setSelected(slug); setNightInUrl(slug); setNote(''); window.scrollTo({ top: 0 }) }
  const all = result?.status === 'ready' ? [...result.upcoming, ...result.past] : []
  const night = selected ? all.find(n => n.slug === selected) : undefined

  if (night) {
    const isGoing = going.includes(night.slug)
    const toggleGoing = () => { const next = isGoing ? going.filter(s => s !== night.slug) : [...going, night.slug]; setGoing(next); saveGoing(next) }
    const share = async () => {
      const url = nightUrl(night.slug)
      try { if (navigator.share) { await navigator.share({ title: `DANZ · ${night.title}`, url }); return } } catch { return }
      try { await navigator.clipboard.writeText(url); setNote('Enlace copiado.') } catch { setNote(url) }
    }
    const calendar = () => {
      const blob = new Blob([nightCalendar(night, nightUrl(night.slug))], { type: 'text/calendar' })
      const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `danz-${night.slug}.ics`; link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 4000)
    }
    return <article className="night-detail" aria-label={`Noche ${night.title}`}>
      <div className="night-poster">
        {night.posterUrl ? <img src={night.posterUrl} alt={`Cartel de ${night.title}`} width="800" height="1000" decoding="async"/> : <span className="night-poster-empty" aria-hidden="true">DANZ</span>}
        <button type="button" className="night-back" onClick={() => open(null)} aria-label="Volver a Noches">←</button>
        {night.cancelled ? <span className="night-flag is-cancelled">CANCELADA</span> : night.ticketUrl ? <span className="night-flag">ENTRADAS A LA VENTA</span> : null}
      </div>
      <div className="night-detail-body">
        <h2>{night.title}</h2>
        <p className="night-meta">{nightDay(night)} · {nightHours(night)}</p>
        {(night.venue || night.address) && <p className="night-meta">{[night.venue, night.address, night.city].filter(Boolean).join(', ')}</p>}
        {night.lineup.length > 0 && <section aria-label="Line-up"><span className="night-kicker">LINE-UP</span><ul className="night-lineup">{night.lineup.map(item => <li key={item.name}><strong>{item.name}</strong>{item.time && <small>{item.time}</small>}</li>)}</ul></section>}
        <div className="night-actions">
          {night.ticketUrl && !night.cancelled && <a className="night-primary" href={night.ticketUrl} target="_blank" rel="noopener noreferrer">COMPRAR ENTRADAS ↗</a>}
          <div className="night-pair">
            <button type="button" aria-pressed={isGoing} onClick={toggleGoing} disabled={night.cancelled}>{isGoing ? 'VOY ✓' : 'ME APUNTO'}</button>
            <button type="button" onClick={onPass}>MI PASE</button>
          </div>
          <div className="night-pair is-quiet">
            <button type="button" onClick={calendar}>AÑADIR AL CALENDARIO</button>
            <button type="button" onClick={() => { void share() }}>COMPARTIR</button>
          </div>
          {note && <small role="status" className="night-note">{note}</small>}
        </div>
      </div>
    </article>
  }

  const list = result?.status === 'ready' ? (tab === 'upcoming' ? result.upcoming : result.past) : []
  return <section className="nights" aria-label="Agenda de noches">
    <div className="night-tabs" role="tablist" aria-label="Noches">
      <button type="button" role="tab" aria-selected={tab === 'upcoming'} onClick={() => setTab('upcoming')}>PRÓXIMAS</button>
      <button type="button" role="tab" aria-selected={tab === 'past'} onClick={() => setTab('past')}>PASADAS</button>
    </div>
    {result === null && <p className="night-empty" role="status">Cargando la agenda…</p>}
    {result !== null && list.length === 0 && <div className="night-empty">
      <strong>{tab === 'upcoming' ? 'Pronto anunciamos la próxima noche.' : 'Aquí quedarán las noches pasadas.'}</strong>
      <span>{tab === 'upcoming' ? 'Mientras tanto, tu pasaporte y tus fotos siguen aquí.' : 'Cada noche lleva a sus fotos.'}</span>
      <button type="button" onClick={tab === 'upcoming' ? onPass : onPhotos}>{tab === 'upcoming' ? 'MI PASAPORTE' : 'VER FOTOS'}</button>
    </div>}
    <div className="night-list">{list.map(n => <button type="button" key={n.slug} className="night-card" onClick={() => open(n.slug)}>
      <DateBadge night={n} muted={tab === 'past' || n.cancelled}/>
      <span className="night-card-copy">
        <strong>{n.title}</strong>
        <small>{[nightPlace(n), nightHours(n)].filter(Boolean).join(' · ')}</small>
        {n.lineup.length > 0 && <span className="night-chips">{n.lineup.slice(0, 2).map(item => <i key={item.name}>{item.name}</i>)}{n.lineup.length > 2 && <i>+{n.lineup.length - 2}</i>}</span>}
        <em>{n.cancelled ? 'CANCELADA' : tab === 'past' ? 'VER LA NOCHE ↗' : n.ticketUrl ? 'ENTRADAS A LA VENTA ↗' : 'PRONTO · ME APUNTO'}</em>
      </span>
    </button>)}</div>
    {tab === 'upcoming' && <p className="night-footnote">Con el pase validado en la puerta, la noche se sella en tu pasaporte y suma DANZPOINTS.</p>}
  </section>
}
