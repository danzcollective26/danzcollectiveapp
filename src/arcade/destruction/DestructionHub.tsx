import { useBackStep } from '../backStep'
import { lazy, Suspense, useState } from 'react'
import ArcadeLobby from '../ArcadeLobby'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import GrooveDestruction from '../GrooveDestruction'
import { readProgress } from './engine'
import { ROOMS } from './rooms'
import './hub.css'

const DestructionNight = lazy(() => import('./DestructionNight'))
const MODE_KEY = 'danz-destruccion-mode-v1', MEDALS = ['sin medalla', 'bronce', 'plata', 'oro']
type Mode = 'noche' | 'retro'
const savedMode = (): Mode => { try { return localStorage.getItem(MODE_KEY) === 'retro' ? 'retro' : 'noche' } catch { return 'noche' } }

/** Door of DESTRUCCIÓN: LA NOCHE in 3D by default and the 60-second original as Arcade retro. */
export default function DestructionHub({ onBack }: { onBack: () => void }) {
  const [mode, setMode] = useState<Mode>(savedMode), [open, setOpen] = useState<Mode | null>(null), [room, setRoom] = useState(0)
  const progress = readProgress(), n = Math.min(room, progress.room)
  const pick = (id: string) => { const next: Mode = id === 'retro' ? 'retro' : 'noche'; setMode(next); try { localStorage.setItem(MODE_KEY, next) } catch { /* Optional preference. */ } }
  useBackStep(open === null, onBack)
  if (open === 'retro') return <GrooveDestruction direct onBack={() => setOpen(null)} />
  if (open === 'noche') return <Suspense fallback={<div className="noche-loading" role="status">ABRIENDO LA PUERTA…</div>}><DestructionNight startRoom={n} onExit={() => setOpen(null)} onRetro={() => { pick('retro'); setOpen('retro') }} /></Suspense>
  const best = progress.best ? `Récord ${progress.best.toLocaleString('es-ES')}` : 'Sin récord'
  return <ArcadeLobby title="DESTRUCCIÓN" art="/arcade/groove/destruccion-noche.webp" accent="#ffd21f" modesLabel="Modo de Destrucción" mode={mode} onMode={pick} onBack={onBack} backLabel="Volver a Groove Ninja" backText="Groove" ranking={mode === 'noche' ? { boards: ['destruccion'] } : undefined}
    modes={[{ id: 'noche', name: 'LA NOCHE', note: 'Ocho salas y cuatro jefes', image: '/arcade/modos/groove-destruccion.webp', stat: best }, { id: 'retro', name: 'RETRO', note: '60 segundos', image: '/arcade/modos/destruccion-retro.webp', stat: '60 s' }]}
    summary={mode === 'retro' ? '60 segundos · sin récord' : `Empiezas en la sala ${n + 1}: ${ROOMS[n].name}`}
    settings={mode === 'noche' ? <div className="noche-rooms" role="group" aria-label="Sala de inicio">{ROOMS.map((r, i) => <button key={r.name} type="button" disabled={i > progress.room} aria-pressed={i === n} data-medal={progress.medals[i]} onClick={() => setRoom(i)} aria-label={`Sala ${i + 1}, ${r.name}, ${i > progress.room ? 'sin abrir' : MEDALS[progress.medals[i]]}`}><b>{i + 1}</b><span>{i > progress.room ? 'CERRADA' : r.name}</span><i aria-hidden="true" /></button>)}<small className="lobby-note">El récord de la noche cuenta desde la sala 1. Las medallas, desde cualquiera.</small></div> : undefined}
    help={<div className="menu-help"><h2>ROMPE LA NOCHE.</h2><p>Toca donde quieras disparar o mantén el dedo pulsado. Si un vinilo te alcanza, pierdes una de tus cuatro vidas.</p><p>En cada sala encuentras un arma, y cada arma tiene su enemigo. Su botón parpadea cuando toca usarla. Cada una se recarga por su cuenta: alterna.</p><p>No dispares a los <b>altavoces rojos</b>. Los <b>dorados</b> llenan el <b>DROP</b>. Los focos, las pantallas y los altavoces del fondo también se rompen y dan puntos. Lo que lleva un <b>aro que parpadea</b> cae encima de todos: guárdalo para el peor momento.</p><p>Cuando un jefe se rodee de un <b>anillo rojo</b>, dispárale ahí antes de que se cierre.</p><small>Ratón, dedo o teclas: 1 a 8 para el arma, espacio para el DROP y P para pausar. La clasificación no da DANZPOINTS.</small></div>}
    action={{ label: mode === 'retro' ? 'JUGAR AHORA' : n ? `JUGAR DESDE LA SALA ${n + 1}` : 'JUGAR AHORA', onClick: () => { requestArcadeFullscreen(); setOpen(mode) } }} />
}
