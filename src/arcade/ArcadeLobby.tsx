import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { requestArcadeFullscreen } from './arcadeFullscreen'
import { menuIndex } from './menuNavigation'
import { ReelLayout } from './SelectionReel'
import './arcadeMenu.css'
import './arcadeLobby.css'

export type LobbyMode = { id: string; name: string; note?: string; badge?: string; image?: string; stat?: string }

/**
 * Pre-game lobby shared by ARCADANZ games: the game art fills the screen, one
 * big start button replays the last setup, and "Cambiar" opens a single panel
 * where every mode and setting is visible at once (no one-at-a-time reels).
 */
export default function ArcadeLobby({ title, eyebrow = 'ARCADANZ', art, accent = '#d9fa69', modesLabel = 'Modo', modes = [], mode = '', modeName, image, onMode, summary, settings, help, notice, event, onBack, backLabel = 'Volver a la biblioteca ARCADANZ', action, initialSheet = null, artTitle = false }: {
  title: string; eyebrow?: string; art: string; accent?: string
  modesLabel?: string; modes?: readonly LobbyMode[]; mode?: string; onMode?: (id: string) => void; modeName?: string; image?: string
  summary?: string; settings?: ReactNode; help?: ReactNode; notice?: ReactNode; event?: ReactNode
  onBack: () => void; backLabel?: string
  action: { label: string; hint?: string; onClick: () => void; disabled?: boolean }
  /** Opens straight on the panel, e.g. from an in-game settings button. */
  initialSheet?: null | 'setup' | 'help'
  /** The cover art already shows the game's logo: keep the title for screen readers only. */
  artTitle?: boolean
}) {
  const [sheet, setSheet] = useState<null | 'setup' | 'help'>(initialSheet)
  const menu = useRef<HTMLElement>(null), opener = useRef<HTMLElement | null>(null), panel = useRef<HTMLDivElement>(null), drag = useRef<number | null>(null)
  const hint = useId(), panelTitle = useId()
  const current: LobbyMode = modes.find(m => m.id === mode) ?? modes[0] ?? { id: 'setup', name: modeName ?? 'PARTIDA', image }
  useEffect(() => {
    // Same contract as ArcadeMenu: the lobby is the only interactive surface.
    const saved: [HTMLElement, boolean][] = []
    let node: HTMLElement | null = menu.current
    while (node && node !== document.body) {
      const parent: HTMLElement | null = node.parentElement
      if (!parent) break
      for (const sibling of parent.children) if (sibling !== node && sibling instanceof HTMLElement) { saved.push([sibling, sibling.inert]); sibling.inert = true }
      node = parent
    }
    const frame = requestAnimationFrame(() => { if (menu.current && !menu.current.contains(document.activeElement)) menu.current.querySelector<HTMLButtonElement>('.lobby-play')?.focus({ preventScroll: true, focusVisible: false } as FocusOptions) })
    return () => { cancelAnimationFrame(frame); for (const [element, inert] of saved) element.inert = inert }
  }, [])
  useEffect(() => {
    if (!sheet) return
    const frame = requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>('[aria-pressed=true],button')?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(frame)
  }, [sheet])
  const open = (kind: 'setup' | 'help') => { opener.current = document.activeElement as HTMLElement; setSheet(kind) }
  const close = () => { setSheet(null); requestAnimationFrame(() => opener.current?.focus({ preventScroll: true })) }
  // A single start button: on the dock, or at the end of the open panel.
  const play = <button type="button" className="arcade-menu-start lobby-play" disabled={action.disabled} onClick={action.onClick} aria-describedby={action.hint && !sheet ? hint : undefined}>
    <span>{action.label}</span><b aria-hidden="true">→</b>
  </button>
  return <section ref={menu} role="dialog" aria-modal="true" className={`arcade-console-menu arcade-lobby${sheet ? ' is-sheet-open' : ''}`} style={{ '--menu-art': `url("${art}")`, '--menu-accent': accent } as CSSProperties} aria-label={`Menú de ${title}`} data-menu-page={sheet ?? 'play'}
    onKeyDown={e => {
      e.stopPropagation()
      if (e.key === 'Tab') { const root = sheet ? panel.current : e.currentTarget; const nodes = Array.from(root?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),summary,[tabindex="0"]') ?? []).filter(el => el.getClientRects().length); const first = nodes[0], last = nodes.at(-1); if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus() } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() } }
      if (e.key === 'Escape') { e.preventDefault(); if (sheet) close(); else onBack() }
    }}>
    <div className="lobby-art" aria-hidden="true" />
    <header className="arcade-menu-header lobby-header">
      <button type="button" className="arcade-menu-back" aria-label={backLabel} onClick={onBack}>←</button>
      <div><small>{eyebrow}</small><h1 className={artTitle ? 'lobby-title-sr' : undefined}>{title}</h1></div>
      {help && <button type="button" className="lobby-icon" aria-label="Cómo jugar" onClick={() => open('help')}>?</button>}
      <button type="button" className="arcade-menu-fullscreen" aria-label="Pantalla completa" onClick={requestArcadeFullscreen}>⛶</button>
    </header>
    {event && <div className="lobby-event">{event}</div>}
    <div className="lobby-dock">
      {!sheet && notice}
      <button type="button" className="lobby-mode" onClick={() => open('setup')} aria-haspopup="dialog">
        <span className="lobby-thumb" style={current.image ? { backgroundImage: `url("${current.image}")` } : undefined} aria-hidden="true" />
        <span className="lobby-mode-text"><small>{current.stat ?? current.badge ?? 'MODO ELEGIDO'}</small><b>{current.name}</b>{summary && <em>{summary}</em>}</span>
        <span className="lobby-change" aria-hidden="true">CAMBIAR</span>
      </button>
      {!sheet && play}
      {!sheet && action.hint && <small className="lobby-hint" id={hint}>{action.hint}</small>}
    </div>
    <div className="lobby-veil" aria-hidden="true" onClick={close} />
    {sheet && <div ref={panel} className="lobby-sheet" role="dialog" aria-modal="true" aria-labelledby={panelTitle} data-sheet={sheet}>
      <div className="lobby-grab" aria-hidden="true" onPointerDown={e => { drag.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerUp={e => { if (drag.current !== null && e.clientY - drag.current > 60) close(); drag.current = null }} onPointerCancel={() => { drag.current = null }} />
      <button type="button" className="lobby-close" aria-label="Cerrar" onClick={close}>✕</button>
      {sheet === 'setup' ? <>
        <h2 id={panelTitle} className="lobby-sheet-title">Modo y ajustes</h2>
        {modes.length > 0 && <div className="lobby-modes" role="group" aria-label={modesLabel} onKeyDown={e => {
          const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
          if (!step) return
          e.preventDefault(); const i = modes.findIndex(m => m.id === mode), next = modes[menuIndex(Math.max(0, i), step, modes.length)]
          onMode?.(next.id); requestAnimationFrame(() => panel.current?.querySelector<HTMLButtonElement>(`[data-mode="${next.id}"]`)?.focus())
        }}>
          {modes.map(m => <button key={m.id} type="button" data-mode={m.id} aria-pressed={m.id === mode} onClick={() => onMode?.(m.id)}>
            <span className="lobby-thumb" style={m.image ? { backgroundImage: `url("${m.image}")` } : undefined} aria-hidden="true" />
            <span className="lobby-mode-text">{m.badge && <small>{m.badge}</small>}<b>{m.name}</b>{m.note && <em>{m.note}</em>}</span>
            {m.stat && <i>{m.stat}</i>}
          </button>)}
        </div>}
        {settings && <div className="lobby-settings">{modes.length > 0 && <h3>Ajustes</h3>}<ReelLayout.Provider value="list">{settings}</ReelLayout.Provider></div>}
      </> : <>
        <h2 id={panelTitle} className="lobby-sheet-title">Cómo jugar</h2>
        <div className="menu-help lobby-help">{help}</div>
      </>}
      {sheet === 'setup' && notice}
      <div className="lobby-sheet-foot">{play}</div>
    </div>}
  </section>
}
