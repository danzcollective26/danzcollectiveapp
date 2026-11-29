import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** Browser suites set DANZ_E2E=1 so the cabinet opens at once. A spec opts back in with sessionStorage danz-arcade-intro-force=1. Production builds leave this out. */
function playwrightIntroBypass(): Plugin {
  const enabled = process.env.DANZ_E2E === '1'
  return {
    name: 'danz-playwright-intro-bypass',
    transformIndexHtml(html) {
      if (!enabled) return html
      const script = `<script>try{if(sessionStorage.getItem('danz-arcade-intro-force')!=='1')['groove','snake','collecta','danzporter'].forEach(function(id){sessionStorage.setItem('danz-arcade-intro-seen:'+id,'1')});if(sessionStorage.getItem('danz-guide-force')!=='1')['jack','groove','collecta','danzporter'].forEach(function(id){localStorage.setItem('danz-guide-'+id+'-v1','1')})}catch(e){}</script>`
      return html.replace('<head>', `<head>${script}`)
    },
  }
}

// Vercel exposes these system variables at build time. They identify the build
// on preview deployments only (issue #67); nothing secret is embedded.
const build = {
  env: process.env.VERCEL_ENV ?? 'local',
  sha: (process.env.VERCEL_GIT_COMMIT_SHA ?? '').slice(0, 7),
  ref: process.env.VERCEL_GIT_COMMIT_REF ?? '',
}

export default defineConfig({
  plugins: [react(), playwrightIntroBypass()],
  define: { __DANZ_BUILD__: JSON.stringify(build) },
  server: { allowedHosts: ['terminal.local'] },
})
