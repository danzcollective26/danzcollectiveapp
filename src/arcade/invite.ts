/**
 * One way to invite, shared by every online game: a link that opens the game already inside the room.
 * It goes out through the phone's own share sheet, or to the clipboard where there is none.
 * On Android the installed app opens it by itself, because the whole site is inside its scope.
 */
export type InviteGame = 'tekno-ko' | 'seis' | 'merendola' | 'letra-pequena' | 'rey-del-cano' | 'hotel' | 'futbolin-backstage'
export type InviteResult = 'shared' | 'copied' | 'cancelled' | 'failed'

const TEXT: Record<InviteGame, string> = {
  'tekno-ko': 'Te reto en TEKNO K.O. Toca el enlace y entras directo a mi sala.',
  seis: '¿Una de SEIS? Toca el enlace y entras directo a mi mesa.',
  merendola: 'Te reto en Merendola Blindada. Toca el enlace y entras directo a mi sala.',
  'letra-pequena': '¿Una de Letra pequeña? Toca el enlace y entras directo a mi sala.',
  'rey-del-cano': 'Te espero en el vestuario de Rey del Caño para jugar nuestro directo.',
  'futbolin-backstage': '¿Un futbolín? Toca el enlace y entras directo a mi mesa.',
  hotel: 'Te espero en HOTEL DANZ. Toca el enlace y entra.',
}

/** MERENDOLA BLINDADA, HOTEL DANZ and TEKNO K.O. have their own short page, so that the chat shows their cover and not the one of the app. */
export const inviteLink = (game: InviteGame, room: string, origin = window.location.origin) => game === 'merendola' || game === 'hotel' || game === 'tekno-ko' ? `${origin}/${game === 'tekno-ko' ? 'tekno' : game}?sala=${encodeURIComponent(room)}` : `${origin}/?seccion=arcade&juego=${game}&sala=${encodeURIComponent(room)}`

/** Call it straight from the tap: browsers only open the share sheet right after one. */
export async function shareInvite(game: InviteGame, room: string, says = TEXT[game]): Promise<InviteResult> {
  const url = inviteLink(game, room), text = says
  if (navigator.share) try { await navigator.share({ text, url }); return 'shared' } catch (e) { if ((e as Error)?.name === 'AbortError') return 'cancelled' }
  try { await navigator.clipboard.writeText(`${text} ${url}`); return 'copied' } catch { return 'failed' }
}

/** The room of the invitation this page was opened with. */
export const invitedRoom = () => { try { return (new URLSearchParams(window.location.search).get('sala') ?? '').slice(0, 60) } catch { return '' } }
/** Once the game has read it, the address forgets the room: leaving it must not open it again. */
export function forgetInvite() {
  try {
    const url = new URL(window.location.href); if (!url.searchParams.has('sala')) return
    url.searchParams.delete('sala'); window.history.replaceState(window.history.state, '', url)
  } catch { /* the address stays as it was */ }
}

const KEY = 'danz-invite-v1', KEPT = 60 * 60 * 1000
/** An invitation to a game that needs an account waits here while the person signs in. */
export function keepInvite(game: InviteGame, room: string, now = Date.now()) { try { localStorage.setItem(KEY, JSON.stringify({ game, room, at: now })) } catch { /* the code still works by hand */ } }
export function keptInvite(now = Date.now()): { game: InviteGame; room: string } | null {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { game?: InviteGame; room?: unknown; at?: unknown } | null
    if (!kept?.game || !Object.hasOwn(TEXT, kept.game) || typeof kept.room !== 'string' || typeof kept.at !== 'number' || now - kept.at > KEPT || kept.at > now) return null
    return { game: kept.game, room: kept.room }
  } catch { return null }
}
export function dropInvite() { try { localStorage.removeItem(KEY) } catch { /* it expires by itself */ } }
