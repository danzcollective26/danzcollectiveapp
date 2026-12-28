import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { requestArcadeFullscreen } from './arcadeFullscreen'
import { useBackStep } from './backStep'
import { menuIndex } from './menuNavigation'
import { keepTabInside, useOnlySurface } from './menuSurface'
import ModeIcon, { type ModeIconName } from './ModeIcon'
import { ReelLayout } from './SelectionReel'
import { RankingButton } from './ranking/Ranking'
import type { BoardId } from './ranking/boards'
import './arcadeMenu.css'
import './arcadeLobby.css'

export type LobbyMode = { id: string; name: string
  /** One plain sentence, always in sight: what you do here and how it differs from the others. */
  note?: string
  /** Ways of playing carry a drawing; places (levels, cities, tables) carry a picture of the place. */
  icon?: ModeIconName; image?: string
  badge?: string; stat?: string; /** Shown but not playable yet: says what opens it. */ locked?: string }
/** More options than this are a wardrobe (weapons), not modes: small tiles, and only the chosen one explains itself. */
const EXPLAINED = 5
/** Games already played from their lobby: until then, the first mode says where to start. */
const PLAYED = 'danz-lobby-played-v1'
const readPlayed = (): string[] => { try { const list: unknown = JSON.parse(localStorage.getItem(PLAYED) ?? '[]'); return Array.isArray(list) ? list.filter(id => typeof id === 'string') : [] } catch { return [] } }

/**
 * Pre-game lobby shared by ARCADANZ games, always read from top to bottom:
 * "← Juegos" leaves, every mode is in sight with a drawing and a sentence that says
 * what it is, one tap picks it, and one button plays. Settings live apart, in their own panel.
 */
export default function ArcadeLobby({ title, art, artLayers, accent = '#d9fa69', modesLabel = 'Modo', modes = [], mode = '', modeName, image, onMode, summary, settings, help, notice, event, onBack, backLabel = 'Volver a la biblioteca ARCADANZ', backText = 'Juegos', action, initialSheet = null, artTitle = false, ranking, onFriend, startWith }: {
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
  /** The mode a newcomer should open first; marked until they play this game once. */
  startWith?: string
}) {
  const [sheet, setSheet] = useState<null | 'setup' | 'help'>(initialSheet)
  const menu = useRef<HTMLElement>(null), opener = useRef<HTMLElement | null>(null), panel = useRef<HTMLDivElement>(null), drag = useRef<number | null>(null)
  const hint = useId(), panelTitle = useId()
  // A locked mode can be looked at, never chosen: its note says what opens it.
  const [peek, setPeek] = useState<string | null>(null)
  const peeked = modes.find(m => m.id === peek && m.locked)
  const choose = (m: LobbyMode) => { setPeek(m.locked ? m.id : null); if (!m.locked) onMode?.(m.id) }
  const current: LobbyMode = modes.find(m => m.id === mode) ?? modes[0] ?? { id: 'setup', name: modeName ?? 'PARTIDA', image }
  // Same contract as ArcadeMenu: the lobby is the only interactive surface.
  useOnlySurface(menu, '.lobby-play')
  useEffect(() => {
    if (!sheet) return
    const frame = requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>('[aria-pressed=true],button')?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(frame)
  }, [sheet])
  const open = (kind: 'setup' | 'help') => { opener.current = document.activeElement as HTMLElement; setSheet(kind) }
  const close = () => { setSheet(null); requestAnimationFrame(() => opener.current?.focus({ preventScroll: true })) }
  useBackStep(sheet !== null, close)
  const shown = peeked ?? current, explained = modes.length > 1 && modes.length <= EXPLAINED
  const [newcomer] = useState(() => startWith !== undefined && !readPlayed().includes(title))
  const begin = () => { if (newcomer) try { localStorage.setItem(PLAYED, JSON.stringify([...readPlayed(), title])) } catch { /* Optional hint. */ } action.onClick() }
  const play = <button type="button" className="arcade-menu-start lobby-play" disabled={action.disabled} onClick={begin} aria-describedby={action.hint ? hint : undefined}>
    <span>{action.label}</span><b aria-hidden="true">→</b>
  </button>
  return <section ref={menu} role="dialog" aria-modal="true" className={`arcade-console-menu arcade-lobby${sheet ? ' is-sheet-open' : ''}`} style={{ '--menu-art': `url("${art}")`, '--menu-accent': accent } as CSSProperties} aria-label={`Menú de ${title}`} data-menu-page={sheet ?? 'play'}
    onKeyDown={e => {
      e.stopPropagation()
      keepTabInside(e, sheet ? panel.current : e.currentTarget)
      if (e.key === 'Escape') { e.preventDefault(); if (sheet) close(); else onBack() }
    }}>
    <div className="lobby-art" aria-hidden="true">{artLayers}</div>
    <header className="arcade-menu-header lobby-header">
      <button type="button" className="arcade-menu-back" aria-label={backLabel} onClick={onBack}><i aria-hidden="true">←</i>{backText}</button>
      <div><h1 className={artTitle ? 'lobby-title-sr' : undefined}>{title}</h1></div>
      {help && <button type="button" className="lobby-icon" aria-label="Cómo jugar" onClick={() => open('help')}>?</button>}
      <button type="button" className="arcade-menu-fullscreen" aria-label="Pantalla completa" onClick={requestArcadeFullscreen}>⛶</button>
    </header>
    {event && <div className="lobby-event">{event}</div>}
    <div className="lobby-dock">
      {notice}
      {modes.length > 1 && <div className="lobby-modes" role="group" aria-label={modesLabel} data-count={modes.length} data-explained={explained || undefined} onKeyDown={e => {
        const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
        if (!step) return
        e.preventDefault(); const i = modes.findIndex(m => m.id === (peeked?.id ?? mode)), next = modes[menuIndex(Math.max(0, i), step, modes.length)]
        choose(next); requestAnimationFrame(() => menu.current?.querySelector<HTMLButtonElement>(`[data-mode="${next.id}"]`)?.focus())
      }}>
        {modes.map(m => <button key={m.id} type="button" data-mode={m.id} data-locked={m.locked ? '' : undefined} data-peek={peeked?.id === m.id ? '' : undefined} aria-pressed={m.id === current.id} aria-disabled={m.locked ? true : undefined} onClick={() => choose(m)}>
          <span className={`lobby-thumb${m.icon ? ' is-icon' : ''}`} style={m.image && !m.icon ? { backgroundImage: `url("${m.image}")` } : undefined} aria-hidden="true">{m.icon && <ModeIcon name={m.icon}/>}</span>
          {explained ? <span className="lobby-mode-say"><b>{m.name}</b>{newcomer && m.id === startWith && <small>Empieza aquí</small>}<em>{m.locked ?? m.note}</em></span> : <b>{m.name}</b>}{m.locked && <i aria-hidden="true">🔒</i>}
        </button>)}
      </div>}
      <div className={`lobby-pick${peeked ? ' is-locked' : ''}`}>
        <div className="lobby-mode" aria-live="polite">
          <span className="lobby-mode-text">{(shown.stat ?? shown.badge) && <small>{shown.stat ?? shown.badge}</small>}<b>{shown.name}</b><em>{peeked ? peeked.locked : explained ? summary : shown.note ?? summary}</em></span>
        </div>
        {settings && <button type="button" className="lobby-settings-open" onClick={() => open('setup')} aria-haspopup="dialog" aria-label="Ajustes"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg><span>Ajustes</span></button>}
        {settings && summary && !peeked && shown.note && !explained && <p className="lobby-summary">{summary}</p>}
      </div>
      {play}
      {onFriend && <button type="button" className="lobby-friend" onClick={onFriend}>JUGAR CON UN AMIGO</button>}
      {ranking && <RankingButton boards={ranking.boards} start={ranking.start}/>}
      {action.hint && <small className="lobby-hint" id={hint}>{action.hint}</small>}
    </div>
    <div className="lobby-veil" aria-hidden="true" onClick={close} />
    {sheet && <div ref={panel} className="lobby-sheet" role="dialog" aria-modal="true" aria-labelledby={panelTitle} data-sheet={sheet}>
      <div className="lobby-grab" aria-hidden="true" onPointerDown={e => { drag.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerUp={e => { if (drag.current !== null && e.clientY - drag.current > 60) close(); drag.current = null }} onPointerCancel={() => { drag.current = null }} />
      <button type="button" className="lobby-close" aria-label="Cerrar" onClick={close}>✕</button>
      {sheet === 'setup' ? <>
        <h2 id={panelTitle} className="lobby-sheet-title">Ajustes</h2>
        <div className="lobby-settings"><ReelLayout.Provider value="list">{settings}</ReelLayout.Provider></div>
      </> : <>
        <h2 id={panelTitle} className="lobby-sheet-title">Cómo jugar</h2>
        <div className="menu-help lobby-help">{help}</div>
      </>}
      <div className="lobby-sheet-foot"><button type="button" className="lobby-done" onClick={close}>LISTO</button></div>
    </div>}
  </section>
}
