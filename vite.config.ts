import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Local-only tools live in public/ so the dev server can open them, but they must not ship to production:
 * the gallery rescue page reads the browser's IndexedDB, and the layout test pages are internal.
 */
export const LOCAL_ONLY_PAGES = ['backup-galerias.html', 'test-arcade-frames.html', 'test-collecta-layouts.html', 'test-collecta-solo-layouts.html']
function dropLocalOnlyPages(): Plugin {
  let outDir = 'dist'
  return {
    name: 'danz-drop-local-only-pages',
    apply: 'build',
    configResolved(config) { outDir = resolve(config.root, config.build.outDir) },
    closeBundle() { for (const page of LOCAL_ONLY_PAGES) rmSync(resolve(outDir, page), { force: true }) },
  }
}

/** The same app at another address, with its own title and picture: chats read them without running anything. */
type Card = { path: string; title: string; description: string; image: string; tab: string }
const HOTEL: Card = { path: 'hotel', title: 'Te esperan en HOTEL DANZ', description: 'Un hotel en directo con salas, juegos y tu propia habitación. Entra y busca a los tuyos.', image: '/arcade/hotel-danz/compartir-v1.jpg', tab: 'HOTEL DANZ' }
export const INVITA: Card = { path: 'invita', title: 'Entra en DANZ', description: 'Noches, música y juegos hechos en casa. Entras sin registrarte.', image: '/brand/invita-1200x630-v1.jpg', tab: 'DANZ Collective' }
export const INVITACION: Card = { path: 'invitacion', title: 'Tienes una invitación personal', description: 'Alguien quiere que entres en DANZ. Ábrela.', image: '/brand/invitacion-1200x630-v1.jpg', tab: 'DANZ Collective' }
export function linkCard(html: string, card: Card): string {
  const put = (page: string, find: RegExp, to: string) => { if (!find.test(page)) throw new Error(`Link preview: ${find} is not in index.html`); return page.replace(find, to) }
  const meta = (page: string, name: string, value: string) => put(page, new RegExp(`(<meta property="og:${name}" content=")[^"]*`), `$1${value}`)
  let page = meta(html, 'title', card.title)
  page = meta(page, 'description', card.description)
  page = meta(page, 'url', `https://danzcollectiveapp.vercel.app/${card.path}`)
  page = meta(page, 'image', `https://danzcollectiveapp.vercel.app${card.image}`)
  return put(page, /<title>[^<]*<\/title>/, `<title>${card.tab}</title>`)
}
export const hotelCard = (html: string) => linkCard(html, HOTEL)
function linkPages(): Plugin {
  let outDir = 'dist'
  return {
    name: 'danz-link-pages',
    apply: 'build',
    configResolved(config) { outDir = resolve(config.root, config.build.outDir) },
    closeBundle() {
      const html = readFileSync(resolve(outDir, 'index.html'), 'utf8')
      for (const card of [HOTEL, INVITA, INVITACION]) { mkdirSync(resolve(outDir, card.path), { recursive: true }); writeFileSync(resolve(outDir, card.path, 'index.html'), linkCard(html, card)) }
    },
  }
}

export default defineConfig({
  plugins: [react(), dropLocalOnlyPages(), linkPages()],
  server: { allowedHosts: ['terminal.local'] },
})
