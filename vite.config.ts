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

/** The same app at /hotel, with the hotel's own title and picture: chats read them without running anything. */
export function hotelCard(html: string): string {
  const put = (page: string, find: RegExp, to: string) => { if (!find.test(page)) throw new Error(`Link preview: ${find} is not in index.html`); return page.replace(find, to) }
  const meta = (page: string, name: string, value: string) => put(page, new RegExp(`(<meta property="og:${name}" content=")[^"]*`), `$1${value}`)
  let page = meta(html, 'title', 'Te esperan en HOTEL DANZ')
  page = meta(page, 'description', 'Un hotel en directo con salas, juegos y tu propia habitación. Entra y busca a los tuyos.')
  page = meta(page, 'url', 'https://danzcollectiveapp.vercel.app/hotel')
  page = meta(page, 'image', 'https://danzcollectiveapp.vercel.app/arcade/hotel-danz/compartir-v1.jpg')
  return put(page, /<title>[^<]*<\/title>/, '<title>HOTEL DANZ</title>')
}
function hotelPage(): Plugin {
  let outDir = 'dist'
  return {
    name: 'danz-hotel-page',
    apply: 'build',
    configResolved(config) { outDir = resolve(config.root, config.build.outDir) },
    closeBundle() { mkdirSync(resolve(outDir, 'hotel'), { recursive: true }); writeFileSync(resolve(outDir, 'hotel/index.html'), hotelCard(readFileSync(resolve(outDir, 'index.html'), 'utf8'))) },
  }
}

export default defineConfig({
  plugins: [react(), dropLocalOnlyPages(), hotelPage()],
  server: { allowedHosts: ['terminal.local'] },
})
