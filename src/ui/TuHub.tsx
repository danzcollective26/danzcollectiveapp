import './tuHub.css'

export type TuDestination = 'pasaporte' | 'danzpoints' | 'fotos' | 'danzflor' | 'cuenta' | 'admin' | 'invitar'
const ITEMS: { id: TuDestination; title: string; subtitle: string }[] = [
  { id: 'pasaporte', title: 'Mi pasaporte', subtitle: 'Pases, sellos de cada noche y galerías' },
  { id: 'danzpoints', title: 'DANZPOINTS', subtitle: 'Puntos y recompensas' },
  { id: 'fotos', title: 'Mis fotos', subtitle: 'Álbumes de tus noches' },
  { id: 'danzflor', title: 'DANZFLOR', subtitle: 'Moda y colecciones' },
  { id: 'invitar', title: 'Invitar a DANZ', subtitle: 'Para alguien en concreto o para todo el mundo' },
  { id: 'cuenta', title: 'Mi cuenta', subtitle: 'Perfil, inicio de sesión y privacidad' },
]

/** "Tú" (approved 02/12): one place for everything personal, replacing the MÁS sheet. */
export default function TuHub({ name, adminAvailable, onOpen }: { name: string | null; adminAvailable: boolean; onOpen: (id: TuDestination) => void }) {
  const items = adminAvailable ? [...ITEMS, { id: 'admin' as const, title: 'Administración', subtitle: 'Gestión del colectivo' }] : ITEMS
  return <section className="tu-hub" aria-label="Tú">
    <p className="tu-hub-hello">{name ? `Hola, ${name}.` : 'Entra en tu cuenta para guardar pases, sellos y puntos.'}</p>
    <div className="tu-hub-grid">
      {items.map(item => <button type="button" key={item.id} className="tu-hub-card" onClick={() => onOpen(item.id)}>
        <span><strong>{item.title}</strong><small>{item.subtitle}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
      </button>)}
    </div>
  </section>
}
