import { rmSync } from 'node:fs'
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

export default defineConfig({
  plugins: [react(), dropLocalOnlyPages()],
  server: { allowedHosts: ['terminal.local'] },
})
