import type { ReactNode } from 'react'
import { GAME_TITLE } from './butano/title'
import { dailyBoard, type DailyGame } from './dailyBoard'
import { RankingButton } from './ranking/Ranking'
import { ALL_BOARDS } from './ranking/boards'
import './arcadeChooser.css'

type ArcadeChoice = 'snake' | 'groove' | 'collecta' | 'kart' | 'drop' | 'seis' | 'clash' | 'pinball' | 'mike' | 'butano' | 'maleta' | 'merendola' | 'letra' | 'bafle' | 'cano' | 'futbolin' | 'local' | 'hotel' | 'balonia'
/** The approved cover, whole. Phones download a copy resized to what they show; the full one stays as the source. */
const cover = (src: string, width: number, height: number, small: string, eager = false) => <img src={src} srcSet={`/arcade/thumbs/${small}.webp ${small.split('-').at(-1)}w, ${src} ${width}w`} sizes="54px" alt="" width={width} height={height} decoding="async" loading={eager ? undefined : 'lazy'}/>
const FEATURED_COVER = <img src="/arcade/jack-approved-mobile.webp" srcSet="/arcade/thumbs/jack-480.webp 480w, /arcade/jack-approved-mobile.webp 720w" sizes="(max-width:700px) 42vw, 300px" alt="" width={720} height={960} decoding="async" fetchPriority="high"/>
/** Library order. The first one is featured; covers are shown whole and exactly as approved. */
const GAMES: { id: ArcadeChoice; name: string; detail: string; art: ReactNode }[] = [
  { id: 'snake', name: 'La que has liao, Jack', detail: 'Esquiva, crece y sobrevive.', art: FEATURED_COVER },
  { id: 'maleta', name: 'LA MALETA', detail: 'Junta piezas y que cierre, 15 bolos y 60 niveles', art: cover('/arcade/maleta/portada-alpi-v1.webp', 800, 1200, 'maleta-alpi-180', true) },
  { id: 'groove', name: 'Groove Ninja', detail: 'Vinyl Cut y Scratch', art: cover('/arcade/groove-ninja-approved-mobile.webp', 720, 960, 'groove-180', true) },
  // Made with the game's own figures and furniture.
  { id: 'hotel', name: 'HOTEL DANZ', detail: 'Con amigos, en directo', art: cover('/arcade/hotel-danz/portada-v1.webp', 1080, 1440, 'hotel-180') },
  { id: 'kart', name: 'DANZPORTER', detail: 'Carreras, 7 circuitos', art: cover('/arcade/danzporter-cover-v1.webp', 720, 960, 'kart-180', true) },
  { id: 'collecta', name: 'DANZ Collecta', detail: 'Arena y Persecución', art: cover('/arcade/collecta-mobile-v1.webp', 600, 800, 'collecta-180') },
  { id: 'seis', name: 'SEIS', detail: 'Cartas', art: cover('/arcade/seis-cover-v1.webp', 800, 1200, 'seis-180') },
  { id: 'drop', name: 'Drop Defense', detail: 'Defensa de la puerta', art: cover('/arcade/drop/3d/cover.webp', 1080, 1440, 'drop-180') },
  { id: 'pinball', name: 'TwoHandsJokano', detail: 'Pinball, 3 salas', art: cover('/arcade/twohandsjokano-cover.webp', 1086, 1448, 'pinball-180') },
  // Provisional art made with the fighters already in the game: the painted cover is still pending approval.
  { id: 'clash', name: 'TEKNO K.O.', detail: 'Lucha, 12 del estudio', art: <span className="arcade-clash-art">{cover('/arcade/tekno-ko/juanfranela.webp', 262, 560, 'clash-a-180')}{cover('/arcade/tekno-ko/chicharro.webp', 253, 560, 'clash-b-180')}</span> },
  // Provisional art: the game's own lobby scene. It has no approved cover yet.
  { id: 'mike', name: 'MIKE&MONEY', detail: 'Zombis molestos, Mike lo paga todo', art: cover('/arcade/mike-money/lobby-madrid-v6.webp', 780, 1688, 'mike-180') },
  { id: 'butano', name: GAME_TITLE, detail: 'WiTzMi sin llaves, 12 niveles', art: cover('/arcade/butano/portada-y-las-llaves-v1.webp', 900, 1350, 'butano-180') },
  // Painted by the owner with the crew as medals. Approved 27/12/2026.
  { id: 'merendola', name: 'Merendola Blindada', detail: 'Tanques de juguete, historia y en directo', art: cover('/arcade/merendola/portada-v7.webp', 900, 1200, 'merendola-180') },
  // Drawn from scratch as an action poster. Published by the owner on 27/12.
  { id: 'bafle', name: 'Operación Bafle', detail: 'Correr y disparar, 4 misiones', art: cover('/arcade/bafle/portada-v8.webp', 900, 1200, 'bafle-180') },
  // Lives on its own Cloudflare site and opens in its own tab. Provisional cover made with the game itself.
  { id: 'balonia', name: 'BALONIA', detail: 'Fútbol en 3D: carrera, liga y torneos', art: cover('/arcade/balonia/portada-v1.webp', 800, 1200, 'balonia-180') },
  // Made with the game itself. The owner has not approved it as the final cover yet.
  { id: 'cano', name: 'Rey del Caño', detail: 'Fútbol callejero, historia y liga', art: cover('/arcade/rey-del-cano/portada-v1.webp', 800, 1200, 'cano-180') },
  // Made with the game itself: hands and the flower, no faces. Pending the owner's approval.
  { id: 'futbolin', name: 'Futbolín Backstage', detail: 'Por parejas, la gira y en directo', art: cover('/arcade/futbolin-backstage/img/portada.webp', 800, 1200, 'futbolin-180') },
  // Made with the game itself.
  { id: 'letra', name: 'Letra pequeña', detail: 'Tiendas, trolas y trampas, de 1 a 4', art: cover('/arcade/letra-pequena/portada-v2.webp', 600, 800, 'letra-180') },
  // Takes the place of the pixel Idle Studio, which still opens from its own link with its own save.
  { id: 'local', name: 'EL LOCAL', detail: 'Tu propio club: 12 salas y 6 ciudades', art: cover('/arcade/idle-local/el-local-cover-v1.webp', 1080, 1440, 'local-180') },
]
export const BALONIA_URL = 'https://balonia.danzcollective.workers.dev/'
export const ARCADE_GAME_COUNT = GAMES.length
export default function ArcadeChooser({ onSelect, onDaily }: { onSelect: (choice: ArcadeChoice) => void; onDaily: (game: DailyGame) => void }) {
  const today = dailyBoard(), done = today.filter(entry => entry.done).length
  const [featured, ...rest] = GAMES
  return <div className="arcade-chooser" role="group" aria-label="Elegir juego de ARCADANZ">
    <button type="button" className="arcade-choice arcade-featured" onClick={() => onSelect(featured.id)}>
      {featured.art}
      <span className="arcade-choice-copy"><small>Destacado</small><strong>{featured.name}</strong><span>{featured.detail}</span><b>Jugar</b></span>
    </button>
    <section className="arcade-daily" aria-labelledby="arcade-daily-title">
      <header><h2 id="arcade-daily-title">Retos de hoy</h2><span>{done === today.length ? 'Los has hecho todos' : `${done} de ${today.length} hechos`}</span></header>
      <ul>{today.map(entry => <li key={entry.id}><button type="button" className="arcade-daily-game" data-done={entry.done || undefined} onClick={() => onDaily(entry.id)}>
        <img src={`/arcade/thumbs/${entry.id === 'snake' ? 'jack' : entry.id === 'clash' ? 'clash-b' : entry.id}-180.webp`} alt="" width="42" height="56" decoding="async"/>
        <span><strong>{entry.name}</strong><small>{entry.status}</small></span>
      </button></li>)}</ul>
      <p>El mismo reto para todo el mundo. Cambia cada noche y no da DANZPOINTS.</p>
    </section>
    <div className="arcade-list-head"><h2 className="arcade-list-title">Todos los juegos</h2><RankingButton boards={ALL_BOARDS} label="Clasificaciones"/></div>
    <div className="arcade-list">
      {rest.map(game => <button type="button" key={game.id} className={`arcade-choice arcade-choice-${game.id}`} onClick={() => onSelect(game.id)}>
        <span className="arcade-thumb">{game.art}</span>
        <span className="arcade-choice-copy"><strong>{game.name}</strong><span>{game.detail}</span></span>
        <b>Jugar</b>
      </button>)}
    </div>
  </div>
}
