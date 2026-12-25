import type { NightsResult } from '../events/nights'
import { HomeNextNight } from '../events/NightsAgenda'
import type { DanzSection } from './MobileBottomNav'
import './homeScreen.css'

type Artist = { id: string; name: string; image?: string | null }
type Props = {
  artists: Artist[]
  nights: NightsResult | null
  onNight: (slug: string) => void
  go: (page: DanzSection) => void
}

const HERO = '/artists/chicharro-es.jpg'
const GAMES = [
  { src: '/arcade/jack-approved-mobile.webp', width: 1086, height: 1448 },
  { src: '/arcade/groove-ninja-approved-mobile.webp', width: 1086, height: 1448 },
  { src: '/arcade/danzporter-cover-v1.webp', width: 600, height: 800 },
]

const Chevron = () => <svg className="home-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>

/** Home (approved 25/12): real photography first, one lime action, and no game look outside the games. */
export default function HomeScreen({ artists, nights, onNight, go }: Props) {
  // The portrait at the top is not repeated in the first place of the music row.
  const portraits = artists.filter(artist => artist.image)
  const row = [...portraits.filter(artist => artist.image !== HERO), ...portraits.filter(artist => artist.image === HERO)]
  return <>
    <section className="home-hero">
      <img className="home-hero-photo" src={HERO} alt="" width="640" height="640" fetchPriority="high"/>
      <div className="content home-hero-copy">
        <h1>Vive.<br/>Recuerda.<br/>Juega.</h1>
        <HomeNextNight result={nights} onOpen={onNight} onAgenda={() => go('danzers')}/>
      </div>
    </section>

    <section className="content home-block" aria-labelledby="home-music">
      <header><h2 id="home-music">Música</h2><button type="button" onClick={() => go('danzin')}>Ver artistas</button></header>
      <div className="home-artists">
        {row.map(artist => <button type="button" key={artist.id} onClick={() => go('danzin')}>
          <img src={artist.image!} alt="" width="640" height="640" loading="lazy" decoding="async"/><span>{artist.name}</span>
        </button>)}
      </div>
    </section>

    <section className="content home-block danz-home-priority" aria-labelledby="home-yours">
      <header><h2 id="home-yours">Tus noches</h2></header>
      <button type="button" className="feature home-row" onClick={() => go('fotos')}><span><strong>Fotos</strong><small>Las noches pasan. Los recuerdos quedan.</small></span><Chevron/></button>
      <button type="button" className="feature home-row" onClick={() => go('pasaporte')} aria-label="Abrir mi Pasaporte DANZ y ver mis sellos"><span><strong>Pasaporte</strong><small>Una fiesta, un sello, un recuerdo.</small></span><Chevron/></button>
    </section>

    <section className="content home-pair">
      <button type="button" className="home-shop" onClick={() => go('danzflor')}>
        <img src="/shop/tracks-cocktails-tee-3-b6d9b879b280.webp" alt="" width="960" height="1332" loading="lazy" decoding="async"/>
        <span><strong>DANZFLOR</strong><small>Moda y colecciones</small></span>
      </button>
      <button type="button" className="home-games" onClick={() => go('arcade')}>
        <span className="home-games-copy"><span><strong>Arcade</strong><small>Juega, compite y descubre.</small></span><Chevron/></span>
        <span className="home-games-covers" aria-hidden="true">{GAMES.map(game => <img key={game.src} src={game.src} alt="" width={game.width} height={game.height} loading="lazy" decoding="async"/>)}</span>
      </button>
    </section>
  </>
}
