import { useState, type ReactNode } from 'react'
import { GAME_TITLE } from './butano/title'
import './arcadeChooser.css'

type ArcadeChoice = 'snake' | 'groove' | 'collecta' | 'kart' | 'drop' | 'seis' | 'clash' | 'pinball' | 'mike' | 'butano' | 'merendola' | 'idle'
const cover = (src: string, width: number, height: number, eager = false) => <img src={src} alt="" width={width} height={height} decoding="async" loading={eager ? undefined : 'lazy'}/>
/** Library order. The first one is featured; covers are shown whole and exactly as approved. */
const GAMES: { id: ArcadeChoice; name: string; detail: string; art: ReactNode }[] = [
  { id: 'snake', name: 'La que has liao, Jack', detail: 'Esquiva, crece y sobrevive.', art: cover('/arcade/jack-approved-mobile.webp', 1086, 1448, true) },
  { id: 'groove', name: 'Groove Ninja', detail: 'Vinyl Cut y Scratch Session', art: cover('/arcade/groove-ninja-approved-mobile.webp', 1086, 1448, true) },
  { id: 'kart', name: 'DANZPORTER', detail: 'Carreras, 7 circuitos', art: cover('/arcade/danzporter-cover-v1.webp', 600, 800, true) },
  { id: 'collecta', name: 'DANZ Collecta', detail: 'Arena y Persecución', art: cover('/arcade/collecta-mobile-v1.webp', 600, 800) },
  { id: 'seis', name: 'SEIS', detail: 'Cartas', art: cover('/arcade/seis-cover-v1.webp', 800, 1200) },
  { id: 'drop', name: 'Drop Defense', detail: 'Defensa de la puerta', art: cover('/arcade/drop/3d/cover.webp', 1080, 1440) },
  { id: 'pinball', name: 'TwoHandsJokano', detail: 'Pinball, 3 salas', art: cover('/arcade/twohandsjokano-cover.webp', 1086, 1448) },
  // Provisional art made with the fighters already in the game: the painted cover is still pending approval.
  { id: 'clash', name: 'TEKNO K.O.', detail: 'Lucha, 12 del estudio', art: <span className="arcade-clash-art">{cover('/arcade/tekno-ko/juanfranela.webp', 262, 560)}{cover('/arcade/tekno-ko/chicharro.webp', 253, 560)}</span> },
  // Provisional art: the game's own lobby scene. It has no approved cover yet.
  { id: 'mike', name: 'MIKE&MONEY', detail: 'Zombis molestos, Mike lo paga todo', art: cover('/arcade/mike-money/lobby-madrid-v4.webp', 780, 1688) },
  { id: 'butano', name: GAME_TITLE, detail: 'WiTzMi sin llaves, 12 niveles', art: cover('/arcade/butano/portada-y-las-llaves-v1.webp', 900, 1350) },
  // Provisional art: a capture of the game itself. It has no approved cover yet.
  { id: 'merendola', name: 'Merendola Blindada', detail: 'Tanques de juguete, reto diario y en directo', art: cover('/arcade/merendola/portada-v2.webp', 600, 800) },
  { id: 'idle', name: 'DANZ Idle Studio', detail: 'Monta tu estudio y hazlo crecer', art: cover('/arcade/idle-studio-industrial.webp', 1200, 900) },
]
export const ARCADE_GAME_COUNT = GAMES.length
const YEPPO_DARES: Record<Exclude<ArcadeChoice, 'idle'>, string[]> = {
  mike: ['En MADRID, llega al jefe sin que el zombi de «¿me prestas 5 €?» te quite ni un euro.', 'Guarda el DROP para el jefe y suéltalo cuando te rodeen. Lo compras todo.'],
  clash: ['Gana una ronda golpeando AL BEAT hasta llenar el HYPE. Luego suelta el DROP.', 'Bloquea un barrido agachado y castiga con un agarre. Elegancia de guardarropa.'],
  butano: ['Supera LA FACHADA con las tres estrellas. Sin bombonazos, figura.', 'Abre LA AZOTEA sin gastar los CUERNOS.'],
  merendola: ['Cruza el pasillo de los cañones sin perder ni una vida. De escondite en escondite.', 'Reta a la crew en directo: crea una sala, pasa el código y jugad dos contra dos.'],
  pinball: ['Una mesa por sala del colectivo: empieza en El Antro.', 'Saca PLATA en El Antro y se abre Amazonia.', 'Vence a EL CAIMÁN de Amazonia o apaga LA BOLA DE FUEGO de Shangó.'],
  drop: ['Supera tres oleadas sin que se cuele nadie. El aforo es sagrado.', 'Guarda a Mike para la oleada más dura y suéltalo cuando llegue la tentación.'],
  seis: ['Di SEIS con una carta y cierra la mano antes de que Yeppo te cobre las dos.', 'Gana una mesa en difícil sin callarte el grito.'],
  kart: ['Carga un derrape y suéltalo al salir de la curva. Que la crew te vea la matrícula.', 'Completa tres vueltas en Contrarreloj y guarda tu primera marca.', 'Gana una CREW RACE en la CURVA DEL VINILO sin pisar los boxes.'],
  collecta: ['Gana una ronda de Arena creando una cadena de discos. Pero sal de la onda, figura.', 'En Persecución, pilla al rival y escapa antes de que te la devuelva. Así, con cariño.'],
  snake: [
    'Sobrevive hasta recoger 5 objetivos sin parar. ¡Que no te coman los nervios!',
    'Intenta superar tu propio récord en modo Clásico. Yo pongo los pétalos de la suerte.',
    'Atrévete con Laberinto y llega al siguiente nivel. Ni un choque tonto, ¿eh?',
  ],
  groove: [
    'Encadena 5 cortes seguidos en Vinyl Cut sin perder una vida.',
    'Consigue un multicorte y termina la sesión con al menos 3 vidas.',
    'Prueba Scratch Session y clava 3 gestos PERFECTO en una sesión.',
  ],
}
function dayNumber() {
  const today = new Date()
  return Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000)
}

export default function ArcadeChooser({ onSelect }: { onSelect: (choice: ArcadeChoice) => void }) {
  const [active, setActive] = useState<keyof typeof YEPPO_DARES>('snake')
  const [challengeOpen, setChallengeOpen] = useState(false)
  const [challengeIndex, setChallengeIndex] = useState(0)
  const challenge = YEPPO_DARES[active][(dayNumber() + challengeIndex) % YEPPO_DARES[active].length]
  const [featured, ...rest] = GAMES
  return <div className="arcade-chooser" role="group" aria-label="Elegir juego de ARCADANZ">
    <button type="button" className="arcade-choice arcade-featured" onClick={() => onSelect(featured.id)}>
      {featured.art}
      <span className="arcade-choice-copy"><small>Destacado</small><strong>{featured.name}</strong><span>{featured.detail}</span><b>Jugar</b></span>
    </button>
    <h2 className="arcade-list-title">Todos los juegos</h2>
    <div className="arcade-list">
      {rest.map(game => <button type="button" key={game.id} className={`arcade-choice arcade-choice-${game.id}`} onClick={() => onSelect(game.id)}>
        <span className="arcade-thumb">{game.art}</span>
        <span className="arcade-choice-copy"><strong>{game.name}</strong><span>{game.detail}</span></span>
        <b>Jugar</b>
      </button>)}
    </div>
    <div className="arcade-yeppo-challenge">
      <div><strong>Reto de Yeppo</strong><span>Un reto extra. No cambia puntos ni clasificaciones.</span></div>
      <button type="button" aria-expanded={challengeOpen} onClick={() => setChallengeOpen(value => !value)}>{challengeOpen ? 'Ocultar' : 'Ver reto'}</button>
      {challengeOpen && <div className="arcade-yeppo-dare"><div className="arcade-challenge-games" role="group" aria-label="Juego del reto de Yeppo"><button type="button" aria-pressed={active==='snake'} onClick={()=>setActive('snake')}>JACK</button><button type="button" aria-pressed={active==='groove'} onClick={()=>setActive('groove')}>GROOVE NINJA</button><button type="button" aria-pressed={active==='kart'} onClick={()=>setActive('kart')}>DANZPORTER</button><button type="button" aria-pressed={active==='collecta'} onClick={()=>setActive('collecta')}>DANZ COLLECTA</button><button type="button" aria-pressed={active==='seis'} onClick={()=>setActive('seis')}>SEIS</button></div><p role="status">{challenge}</p><button type="button" onClick={() => setChallengeIndex(index => index + 1)}>Otro reto</button><small>Reto voluntario de Yeppo: todavía no registra cumplimiento ni concede premios.</small></div>}
    </div>
  </div>
}
