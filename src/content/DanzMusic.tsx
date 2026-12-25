import type { Artist } from './collective'

// Keep DANZ on the music section while the native link opens the platform.
// Never target the enclosing window: embedded hosts can forbid top navigation.
function rememberMusic() {
  try {
    const url = new URL(window.location.href)
    url.searchParams.set('seccion', 'musica')
    window.history.replaceState(window.history.state, '', url)
  } catch { /* Restricted previews may deny history writes; navigation still works. */ }
}

export default function DanzMusic({ artists }: { artists: Artist[] }) {
  if (!artists.length) return <div className="empty-state"><span className="empty-icon">♫</span><div><h2>El sonido de DANZ</h2><p>Próximamente, los DJs del colectivo y sus perfiles oficiales de Spotify, SoundCloud y YouTube.</p></div><span className="pill">PRÓXIMAMENTE</span></div>
  return <div className="artist-grid" aria-label="DJs del colectivo">
    {artists.map(artist => <article className="artist-card" data-artist={artist.id} key={artist.id} aria-label={artist.name}>
      <a className="artist-profile" href={(artist.links.find(link => link.label === 'SoundCloud') ?? artist.links[0]).href} target="_blank" rel="noopener noreferrer" onClick={rememberMusic} aria-label={`Escuchar a ${artist.name}`}>
        {artist.image && <div className="artist-portrait"><img src={artist.image} alt={`Retrato de ${artist.name}`} width="640" height="640" decoding="async" /></div>}
        <span className="artist-name-row"><h2>{artist.name}</h2><span className="artist-listen">Escuchar</span></span>
      </a>
      <div className="artist-links">{artist.links.map(link => <a className="outline-btn external-btn" key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" onClick={rememberMusic} aria-label={`${artist.name} en ${link.label}${link.label === 'YouTube' && artist.youtubeChannelName ? ` · ${artist.youtubeChannelName}` : ''}`}><span>{link.label}{link.label === 'YouTube' && artist.youtubeChannelName && <small>{artist.youtubeChannelName}</small>}</span></a>)}</div>
    </article>)}
  </div>
}
