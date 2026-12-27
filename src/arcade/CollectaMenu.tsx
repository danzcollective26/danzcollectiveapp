import { useBackStep } from './backStep'
import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react'
import { requestArcadeFullscreen } from './arcadeFullscreen'
import { keepTabInside, useOnlySurface } from './menuSurface'
import { ReelLayout } from './SelectionReel'
import './arcadeMenu.css'
import './arcadeLobby.css'

export type CollectaScreen = 'home' | 'mode' | 'setup'
export type CollectaSheet = 'rules' | 'editor' | 'look' | 'settings' | 'help'
const FIRST: Record<CollectaScreen, string> = { home: '.collecta-resume,.collecta-who button', mode: '.lobby-modes button[aria-pressed=true],.lobby-modes button', setup: '.lobby-play' }

/** Collecta's own way in: the cover, then one question per screen. Everything optional opens on top and closes back to the same place. */
export default function CollectaMenu({ screen, title, onBack, backLabel, sheet, sheetTitle, sheetBody, onSheet, action, children }: {
  screen: CollectaScreen; title: string; onBack: () => void; backLabel: string
  sheet: CollectaSheet | null; sheetTitle: string; sheetBody: ReactNode; onSheet: (sheet: CollectaSheet | null) => void
  action?: { label: string; onClick: () => void; disabled?: boolean }; children: ReactNode
}) {
  const menu = useRef<HTMLElement>(null), panel = useRef<HTMLDivElement>(null), opener = useRef<HTMLElement | null>(null), shown = useRef(screen), panelTitle = useId()
  useOnlySurface(menu, FIRST.home)
  useEffect(() => {
    if (shown.current === screen) return
    shown.current = screen
    menu.current?.querySelector<HTMLElement>(FIRST[screen])?.focus({ preventScroll: true, focusVisible: false } as FocusOptions)
  }, [screen])
  useEffect(() => {
    if (!sheet) { opener.current?.focus({ preventScroll: true }); opener.current = null; return }
    panel.current?.querySelector<HTMLElement>('[aria-pressed=true],button')?.focus({ preventScroll: true, focusVisible: false } as FocusOptions)
  }, [sheet])
  const close = () => onSheet(null)
  useBackStep(sheet !== null || screen !== 'home', () => { if (sheet) close(); else onBack() })
  return <section ref={menu} role="dialog" aria-modal="true" aria-label="Menú de DANZ COLLECTA" className={`arcade-console-menu arcade-lobby collecta-menu${sheet ? ' is-sheet-open' : ''}`} data-screen={screen} style={{ '--menu-art': 'url("/arcade/collecta-mobile-v1.webp")', '--menu-accent': '#efc267' } as CSSProperties}
    onKeyDown={e => { e.stopPropagation(); keepTabInside(e, sheet ? panel.current : e.currentTarget); if (e.key === 'Escape') { e.preventDefault(); if (sheet) close(); else onBack() } }}>
    <div className="lobby-art" aria-hidden="true"/>
    <div className="collecta-screen" inert={sheet !== null} onClickCapture={e => { opener.current = (e.target as HTMLElement).closest('button') }}>
      <header className="arcade-menu-header collecta-top">
        <button type="button" className="arcade-menu-back" aria-label={backLabel} onClick={onBack}><i aria-hidden="true">←</i>{screen === 'home' ? 'Juegos' : 'Atrás'}</button>
        <h1 className={screen === 'home' ? 'lobby-title-sr' : undefined}>{title}</h1>
        <button type="button" className="lobby-icon" aria-label="Cómo jugar" onClick={() => onSheet('help')}>?</button>
        <button type="button" className="lobby-icon" aria-label="Ajustes" onClick={() => onSheet('settings')}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg></button>
        {screen === 'home' && <button type="button" className="arcade-menu-fullscreen" aria-label="Pantalla completa" onClick={requestArcadeFullscreen}>⛶</button>}
      </header>
      <div className="collecta-body"><ReelLayout.Provider value="list">{children}</ReelLayout.Provider></div>
      {action && <div className="collecta-foot"><button type="button" className="arcade-menu-start lobby-play" disabled={action.disabled} onClick={action.onClick}><span>{action.label}</span><b aria-hidden="true">→</b></button></div>}
    </div>
    <div className="lobby-veil" aria-hidden="true" onClick={close}/>
    {sheet && <div ref={panel} className="lobby-sheet" role="dialog" aria-modal="true" aria-labelledby={panelTitle} data-sheet={sheet}>
      <button type="button" className="lobby-close" aria-label="Cerrar" onClick={close}>✕</button>
      <h2 id={panelTitle} className="lobby-sheet-title">{sheetTitle}</h2>
      <div className={sheet === 'help' ? 'menu-help lobby-help' : 'lobby-settings collecta-settings'}><ReelLayout.Provider value="list">{sheetBody}</ReelLayout.Provider></div>
      <div className="lobby-sheet-foot"><button type="button" className="collecta-done" onClick={close}>LISTO</button></div>
    </div>}
  </section>
}
