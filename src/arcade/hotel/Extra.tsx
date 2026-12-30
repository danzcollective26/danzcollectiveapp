/** Pages of «Tú» that are not upgrades: how it is played, the photo and telling us that something fails. */
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { sharePhoto, type Shared } from './photo.ts'

const ReportBug = lazy(() => import('../idle/studio/ReportBug.tsx').then(m => ({ default: m.ReportBug })))
const HOW: [string, string][] = [
  ['Moverte', 'Arrastra el dedo por cualquier sitio, o usa las flechas. Todo se hace poniéndose en las marcas verdes del suelo.'],
  ['La ronda', 'Recibe en la puerta, coge cajas en Envíos, llévalas a la sala, atiende y recoge las flores. Parado no se gana nada.'],
  ['Mejorar', 'Toca el nombre de una sala. El puesto cobra más y la persona trabaja cuando no estás. Suele compensar mejorar antes que ahorrar para la siguiente.'],
  ['Las estrellas', 'Suben al atender deprisa y bajan si alguien se cansa de esperar o sale asustado. Con cuatro o más vienen más VIP y las noches pagan más, pero la gente aguanta menos.'],
  ['El equipo', 'Cada persona tiene algo bueno y una pega. Si se duerme, pasa a su lado. Puedes cambiarla de sala.'],
  ['Los juegos de cada sala', 'Son opcionales: hacerlos bien paga más. Se complican al subir la sala al nivel 4 y al 8.'],
  ['El DROP', 'Se llena atendiendo. Al soltarlo, todos cobran el triple durante unos segundos.'],
  ['Tablón', 'Encargos, noches, discos, decoración, premios y la gira. Con las doce salas abiertas puedes irte a otra ciudad.'],
]
export const HowTo = () => <dl className="lo-how">{HOW.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
export const Report = ({ context, onClose }: { context: string; onClose: () => void }) => <Suspense fallback={<p>Un momento…</p>}><ReportBug context={context} onClose={onClose} /></Suspense>

const SAID: Record<Shared, string> = { shared: 'Enviada', saved: 'Guardada en tus descargas, con el enlace copiado', cancelled: '', failed: 'No se ha podido. Prueba con una captura de pantalla' }
export function PhotoCard({ picture, text }: { picture: HTMLCanvasElement; text: string }) {
  const box = useRef<HTMLDivElement>(null), [said, setSaid] = useState('')
  useEffect(() => { const b = box.current; if (!b) return; picture.setAttribute('role', 'img'); picture.setAttribute('aria-label', 'Foto del local'); b.replaceChildren(picture); return () => b.replaceChildren() }, [picture])
  return <><div ref={box} className="lo-photo" /><button type="button" className="ed-main is-wide" onClick={() => { void sharePhoto(picture, text).then(r => setSaid(SAID[r])) }}>Compartir</button><p role="status">{said || 'Nada sale de tu móvil hasta que la compartas.'}</p></>
}
