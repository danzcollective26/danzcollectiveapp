/**
 * Two ways into DANZ, and both leave the app open to everybody:
 * `/invita` is the same for all (the one for Instagram) and `/invitacion` is written for one person.
 * The names travel after the #, so they stay in the two phones and never reach a server.
 * Anyone can write any name: an invitation is a greeting, never a permission.
 */
export const DESTINOS = [
  { id: 'inicio', name: 'La portada', enter: 'Entrar en DANZ' },
  { id: 'arcade', name: 'Los juegos', enter: 'Entrar y jugar' },
  { id: 'noches', name: 'Las noches', enter: 'Entrar y ver las noches' },
  { id: 'musica', name: 'La música', enter: 'Entrar y escuchar' },
] as const
export type Destino = (typeof DESTINOS)[number]['id']
export type Invitacion = { kind: 'general' } | { kind: 'personal'; para: string; de: string; a: Destino }
export const NOMBRE_MAX = 24

/** Letters, digits and what a nickname needs. Without dots or slashes there is no way to slip an address in. */
export const nombre = (raw: string | null | undefined) => (raw ?? '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N}\p{Extended_Pictographic}\u200d\ufe0f '’&$_-]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, NOMBRE_MAX)

export function leeInvitacion(pathname: string, hash: string): Invitacion | null {
  if (/^\/invita(?:\/|\/index\.html)?$/.test(pathname)) return { kind: 'general' }
  if (!/^\/invitacion(?:\/|\/index\.html)?$/.test(pathname)) return null
  const p = new URLSearchParams(hash.replace(/^#/, '')), para = nombre(p.get('para')).trim(), de = nombre(p.get('de')).trim()
  // Some apps drop what follows the #: the general one is still a good welcome.
  if (!para && !de) return { kind: 'general' }
  return { kind: 'personal', para, de, a: DESTINOS.find(d => d.id === p.get('a'))?.id ?? 'inicio' }
}

export const enlaceGeneral = (origin: string) => `${origin}/invita`
export function enlacePersonal(origin: string, { para, de, a }: { para: string; de: string; a: Destino }) {
  const p = new URLSearchParams({ para: nombre(para).trim(), de: nombre(de).trim() })
  if (a !== 'inicio') p.set('a', a)
  return `${origin}/invitacion#${p}`
}

/** Where the app goes once the invitation is accepted. */
export const entrada = (a: Destino) => a === 'inicio' ? '/' : `/?seccion=${a}`

export type Enviado = 'shared' | 'copied' | 'cancelled' | 'failed'
/** Call it straight from the tap: browsers only open the share sheet right after one. */
export async function envia(text: string, url: string): Promise<Enviado> {
  if (navigator.share) try { await navigator.share({ text, url }); return 'shared' } catch (e) { if ((e as Error)?.name === 'AbortError') return 'cancelled' }
  return copia(`${text} ${url}`)
}
export async function copia(text: string): Promise<Enviado> {
  try { await navigator.clipboard.writeText(text); return 'copied' } catch { return 'failed' }
}
