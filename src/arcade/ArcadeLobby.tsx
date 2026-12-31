import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { requestArcadeFullscreen } from './arcadeFullscreen'
import { useBackStep } from './backStep'
import { menuIndex } from './menuNavigation'
import { keepTabInside, useOnlySurface } from './menuSurface'
import { ReelLayout } from './SelectionReel'
import { RankingButton } from './ranking/Ranking'
import type { BoardId } from './ranking/boards'
import './arcadeMenu.css'
import './arcadeLobby.css'

export type LobbyMode = { id: string; name: string
  /** Two to four words under the name. The picture does the explaining. */
  note?: string
  /** A scene of this very mode, never the cover, and the part of it that has to stay in sight. */
  image?: string; at?: string
  /** Same calendar in every game: this one changes every night. */
  today?: boolean
  badge?: string; stat?: string; /** Shown but not playable yet: says what opens it. */ locked?: string
  /** It needs answers before starting (who plays, which track): its settings, or its own screen, come first. */
  setup?: true | (() => void) }

/**
 * Pre-game menu shared by ARCADANZ games, in two screens. The cover, whole, with the mode you
 * played last and one big button. And "CAMBIAR": every mode as a poster with a scene of the
 * real game; touching one starts it. Settings, help and full screen live behind the gear.
 */
export default function ArcadeLobby({ title, art, artLayers, accent = '#d9fa69', modesLabel = 'Modo', modes = [], mode = '', modeName, image, onMode, summary, settings, help, notice, event, onBack, backLabel = 'Volver a la biblioteca ARCADANZ', backText = 'Juegos', action, initialSheet = null, artTitle = false, ranking, onFriend, shortcuts }: {
  title: string; art: string; accent?: string
  /** Moving pieces of the cover, drawn over `art`. */
  artLayers?: ReactNode
  modesLabel?: string; modes?: readonly LobbyMode[]; mode?: string; onMode?: (id: string) => void; modeName?: string; image?: string
  summary?: string; settings?: ReactNode; help?: ReactNode; notice?: ReactNode; event?: ReactNode
  onBack: () => void; backLabel?: string
  /** Where the back button goes, in a word. */
  backText?: string
  action: { label: string; hint?: string; onClick: () => void; disabled?: boolean }
  /** Opens straight on the panel, e.g. from an in-game settings button. */
  initialSheet?: null | 'setup' | 'help'
  /** The cover art already shows the game's logo: keep the title for screen readers only. */
  artTitle?: boolean
  /** Shared tables of this game; `start` is the one that opens first. */
  ranking?: { boards: readonly BoardId[]; start?: BoardId }
  /** Online games: the way to play with a friend, always in sight instead of being one more mode. */
  onFriend?: () => void
  /** Optional row above the play button, for what a game needs at hand (its circuit, its garage, restarting).
   * `sheet` opens the settings panel after `onClick`, so a shortcut can pick the section it shows. */
  shortcuts?: { id: string; label: string; value?: string; onClick: () => void; sheet?: boolean }[]
}) {
  const [sheet, setSheet] = useState<null | 'setup' | 'help'>(initialSheet)
  const menu = useRef<HTMLElement>(null), opener = useRef<HTMLElement | null>(null), panel = useRef<HTMLDivElement>(null), drag = useRef<number | null>(null)
  const hint = useId(), panelTitle = useId()
  const [page, setPage] = useState<'cover' | 'modes'>('cover'), [refused, setRefused] = useState<string | null>(null), [starting, setStarting] = useState<string | null>(null)
  // Reached the settings by choosing a mode that needs them: they end in playing, not in going back.
  const [asked, setAsked] = useState(false)
  const current: LobbyMode = modes.find(m => m.id === mode) ?? modes[0] ?? { id: 'setup', name: modeName ?? 'PARTIDA', image }
  // Same contract as ArcadeMenu: the lobby is the only interactive surface.
  useOnlySurface(menu, '.lobby-play')
  useEffect(() => {
    if (!sheet) return
    // The help is reached from the end of the settings: it opens on its first line, not where those were.
    if (panel.current) panel.current.scrollTop = 0
    const frame = requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>('[aria-pressed=true],button')?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(frame)
  }, [sheet])
  const open = (kind: 'setup' | 'help') => { opener.current = document.activeElement as HTMLElement; setSheet(kind) }
  const close = () => { setSheet(null); setAsked(false); requestAnimationFrame(() => opener.current?.focus({ preventScroll: true })) }
  const focusOn = (selector: string) => requestAnimationFrame(() => menu.current?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true }))
  const toCover = () => { setPage('cover'); focusOn('.lobby-change') }
  useBackStep(page === 'modes', toCover)
  useBackStep(sheet !== null, close)
  const choose = (m: LobbyMode) => {
    if (m.locked) { setRefused(null); requestAnimationFrame(() => setRefused(m.id)); return }
    setRefused(null); onMode?.(m.id)
    if (typeof m.setup === 'function') m.setup()
    else if (m.setup) { setPage('cover'); setAsked(true); open('setup') } else setStarting(m.id)
  }
  // The game reads the chosen mode from its own state, so it starts once that state has arrived.
  useEffect(() => {
    if (starting === null || current.id !== starting) return
    setStarting(null); setPage('cover')
    if (!action.disabled) action.onClick()
  }, [starting, current.id, action])
  return <section ref={menu} role="dialog" aria-modal="true" className={`arcade-console-menu arcade-lobby${sheet ? ' is-sheet-open' : ''}`} style={{ '--menu-art': `url("${art}")`, '--menu-accent': accent } as CSSProperties} aria-label={`Menú de ${title}`} data-menu-page={sheet ?? 'play'} data-page={page}
    onKeyDown={e => {
      e.stopPropagation()
      keepTabInside(e, sheet ? panel.current : e.currentTarget)
      if (e.key === 'Escape') { e.preventDefault(); if (sheet) close(); else if (page === 'modes') toCover(); else onBack() }
    }}>
    <div className="lobby-blur" aria-hidden="true"/>
    <header className="arcade-menu-header lobby-header">
      {page === 'modes' ? <button type="button" className="arcade-menu-back" aria-label="Volver a la portada" onClick={toCover}><i aria-hidden="true">←</i>Volver</button>
        : <button type="button" className="arcade-menu-back" aria-label={backLabel} onClick={onBack}><i aria-hidden="true">←</i>{backText}</button>}
      <div data-long={title.split(' ').some(word => word.length > 10) || undefined}><h1 className={artTitle && page === 'cover' ? 'lobby-title-sr' : undefined}>{title}</h1></div>
      {ranking && <RankingButton boards={ranking.boards} start={ranking.start}/>}
      <button type="button" className="lobby-icon" aria-label="Ajustes" aria-haspopup="dialog" onClick={() => open('setup')}><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg></button>
    </header>
    {page === 'cover' ? <>
      {event && <div className="lobby-event">{event}</div>}
      <div className="lobby-art" aria-hidden="true">{artLayers ?? <img src={art} alt="" draggable={false}/>}</div>
      <div className="lobby-dock">
        {notice}
        {shortcuts && shortcuts.length > 0 && <div className="lobby-shortcuts">{shortcuts.map(q => <button key={q.id} type="button" data-shortcut={q.id} onClick={() => { q.onClick(); if (q.sheet) open('setup') }}>{q.label}{q.value && <b>{q.value}</b>}<i aria-hidden="true">›</i></button>)}</div>}
        <div className="lobby-now" aria-live="polite">
          <i className="lobby-now-scene" aria-hidden="true" style={{ backgroundImage: current.image ? `url("${current.image}")` : undefined, backgroundPosition: current.at }}/>
          <span><b>{current.name}</b><em>{summary ?? current.stat ?? current.note}</em></span>
          {modes.length > 1 && <button type="button" className="lobby-change" aria-label={`Cambiar: ${modesLabel}`} onClick={() => { setPage('modes'); focusOn('.lobby-posters [aria-pressed=true]') }}>CAMBIAR</button>}
        </div>
        <div className="lobby-go">
          <button type="button" className="arcade-menu-start lobby-play" disabled={action.disabled} onClick={action.onClick} aria-describedby={action.hint ? hint : undefined}>{action.label}</button>
          {onFriend && <button type="button" className="lobby-friend" aria-label="JUGAR CON UN AMIGO" onClick={onFriend}>CON AMIGO</button>}
        </div>
        {action.hint && <small className="lobby-title-sr" id={hint}>{action.hint}</small>}
      </div>
    </> : <div className="lobby-posters" role="group" aria-label={modesLabel} data-count={Math.min(modes.length, 7)} onKeyDown={e => {
      // Arrows only choose; Enter or a touch starts.
      const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
      if (!step) return
      e.preventDefault(); const from = modes.findIndex(m => m.id === (document.activeElement as HTMLElement | null)?.dataset.mode), next = modes[menuIndex(Math.max(0, from), step, modes.length)]
      if (!next.locked) onMode?.(next.id)
      menu.current?.querySelector<HTMLButtonElement>(`[data-mode="${next.id}"]`)?.focus()
    }}>
      {modes.map(m => <button key={m.id} type="button" className="lobby-poster" data-mode={m.id} data-locked={m.locked ? '' : undefined} data-refused={refused === m.id ? '' : undefined} aria-pressed={m.id === current.id} aria-disabled={m.locked ? true : undefined} onClick={() => choose(m)} style={{ '--letters': Math.max(...m.name.split(' ').map(word => word.length)) } as CSSProperties}>
        <span className="lobby-scene" aria-hidden="true" style={{ backgroundImage: m.image ? `url("${m.image}")` : undefined, backgroundPosition: m.at }}/>
        {m.today ? <i className="lobby-today" aria-hidden="true">{new Date().getDate()}</i> : m.badge && !m.locked && <i className="lobby-badge">{m.badge}</i>}
        <span className="lobby-poster-text"><b>{m.name}</b><em>{m.locked ?? m.note}</em></span>
        {m.locked && <i className="lobby-lock" aria-hidden="true">🔒</i>}
      </button>)}
    </div>}
    <div className="lobby-veil" aria-hidden="true" onClick={close} />
    {sheet && <div ref={panel} className="lobby-sheet" role="dialog" aria-modal="true" aria-labelledby={panelTitle} data-sheet={sheet}>
      <div className="lobby-grab" aria-hidden="true" onPointerDown={e => { drag.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerUp={e => { if (drag.current !== null && e.clientY - drag.current > 60) close(); drag.current = null }} onPointerCancel={() => { drag.current = null }} />
      <button type="button" className="lobby-close" aria-label="Cerrar" onClick={close}>✕</button>
      {sheet === 'setup' ? <>
        <h2 id={panelTitle} className="lobby-sheet-title">Ajustes</h2>
        <div className="lobby-settings"><ReelLayout.Provider value="list">{settings}</ReelLayout.Provider></div>
        <div className="lobby-more">
          {help && <button type="button" onClick={() => setSheet('help')}>Cómo jugar</button>}
          <button type="button" onClick={requestArcadeFullscreen}>Pantalla completa</button>
        </div>
      </> : <>
        <h2 id={panelTitle} className="lobby-sheet-title">Cómo jugar</h2>
        <div className="menu-help lobby-help">{help}</div>
      </>}
      <div className="lobby-sheet-foot">{asked && sheet === 'setup' ? <button type="button" className="lobby-done" disabled={action.disabled} onClick={action.onClick}>JUGAR AHORA</button> : <button type="button" className="lobby-done" onClick={close}>LISTO</button>}</div>
    </div>}
  </section>
}
