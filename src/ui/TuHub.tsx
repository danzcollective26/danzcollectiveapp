import './tuHub.css'

export type TuDestination = 'pasaporte' | 'danzpoints' | 'fotos' | 'danzflor' | 'cuenta' | 'admin'
const ITEMS: { id: TuDestination; title: string; subtitle: string }[] = [
  { id: 'pasaporte', title: 'MI PASAPORTE', subtitle: 'Pases, sellos de cada noche y galerías' },
  { id: 'danzpoints', title: 'DANZPOINTS', subtitle: 'Puntos y recompensas' },
  { id: 'fotos', title: 'MIS FOTOS', subtitle: 'Álbumes de tus noches' },
  { id: 'danzflor', title: 'DANZFLOR', subtitle: 'Moda y colecciones' },
  { id: 'cuenta', title: 'MI CUENTA', subtitle: 'Perfil, inicio de sesión y privacidad' },
]

/** "Tú" (approved 02/12): one place for everything personal, replacing the MÁS sheet. */
export default function TuHub({ name, adminAvailable, onOpen }: { name: string | null; adminAvailable: boolean; onOpen: (id: TuDestination) => void }) {
  const items = adminAvailable ? [...ITEMS, { id: 'admin' as const, title: 'ADMINISTRACIÓN', subtitle: 'Gestión del colectivo' }] : ITEMS
  return <section className="tu-hub" aria-label="Tú">
    <p className="tu-hub-hello">{name ? `Hola, ${name}.` : 'Entra en tu cuenta para guardar pases, sellos y puntos.'}</p>
    <div className="tu-hub-grid">
      {items.map(item => <button type="button" key={item.id} className={`tu-hub-card${item.id === 'pasaporte' ? ' is-pass' : ''}`} onClick={() => onOpen(item.id)}>
        <strong>{item.title}</strong><small>{item.subtitle}</small><span aria-hidden="true">↗</span>
      </button>)}
    </div>
  </section>
}
