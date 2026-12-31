/** `/hotel` is the address of the invitation: it has its own picture in a chat, and opens the same app inside the game. */
export function atajo(pathname: string, search: string): string | null {
  if (!/^\/hotel(?:\/|\/index\.html)?$/.test(pathname)) return null
  const sala = new URLSearchParams(search).get('sala')
  return `/?seccion=arcade&juego=hotel${sala ? `&sala=${encodeURIComponent(sala.slice(0, 60))}` : ''}`
}
if (typeof window !== 'undefined') { const to = atajo(window.location.pathname, window.location.search); if (to) try { window.history.replaceState(null, '', to) } catch { /* the app opens at home */ } }
