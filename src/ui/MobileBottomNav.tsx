import './MobileBottomNav.css'

export type DanzSection = 'inicio' | 'pasaporte' | 'fotos' | 'arcade' | 'danzers' | 'danzin' | 'danzflor' | 'danzpoints' | 'cuenta' | 'admin' | 'tu' | 'invitar'

type Props = {
  page: DanzSection
  navigate: (page: DanzSection) => void
  adminAvailable: boolean
}

// Approved 02/12: five destinations. Personal sections (pasaporte, puntos, fotos, tienda, cuenta) live under Tú.
type MainTab = 'inicio' | 'danzers' | 'danzin' | 'arcade' | 'tu'
const TABS: { id: MainTab; label: string; icon: string }[] = [
  { id: 'inicio', label: 'INICIO', icon: 'home' },
  { id: 'danzers', label: 'NOCHES', icon: 'night' },
  { id: 'danzin', label: 'MÚSICA', icon: 'music' },
  { id: 'arcade', label: 'ARCADE', icon: 'arcade' },
  { id: 'tu', label: 'TÚ', icon: 'you' },
]
const TU_GROUP: DanzSection[] = ['tu', 'invitar', 'pasaporte', 'danzpoints', 'cuenta', 'fotos', 'danzflor', 'admin']
export const navTab = (page: DanzSection): DanzSection => TU_GROUP.includes(page) ? 'tu' : page

function NavIcon({ name }: { name: string }) {
  const base = { viewBox: '0 0 24 24', width: 24, height: 24, stroke: 'currentColor', strokeWidth: 1.75, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const }
  if (name === 'home') return <svg {...base}><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg>
  if (name === 'night') return <svg {...base}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/></svg>
  if (name === 'music') return <svg {...base}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>
  if (name === 'you') return <svg {...base}><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>
  if (name === 'photos') return <svg {...base}><rect x="3" y="5" width="16" height="15" rx="2"/><path d="M8 5V3h12a2 2 0 0 1 2 2v12h-3M3 16l5-5 4 4 2-2 5 5"/><circle cx="14" cy="9" r="1"/></svg>
  if (name === 'arcade') return <svg {...base}><path d="M7.5 8h9a5 5 0 0 1 4.8 3.6l1.1 5.1a2.6 2.6 0 0 1-4 2.7l-3-2.4h-6l-3 2.4a2.6 2.6 0 0 1-4-2.7l1.1-5.1A5 5 0 0 1 7.5 8Z"/><path d="M8 11v5m-2.5-2.5h5M16.5 12h.01m2 2h.01"/></svg>
  return <svg {...base}><path d="M3 8V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a3 3 0 0 0 0 6v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5a3 3 0 0 0 0-6Z"/><path d="M13 4v3m0 3v4m0 3v3" strokeDasharray="2 2"/></svg>
}

export default function MobileBottomNav({ page, navigate }: Props) {
  const active = navTab(page)
  return <nav className="danz-bottom-nav" aria-label="Navegación principal móvil">
    {TABS.map(tab => <button type="button" key={tab.id} className={active === tab.id ? 'is-active' : ''} onClick={() => navigate(tab.id)} aria-current={active === tab.id ? 'page' : undefined}>
      <NavIcon name={tab.icon}/><span>{tab.label}</span>
    </button>)}
  </nav>
}
