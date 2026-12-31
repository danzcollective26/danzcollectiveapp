/* BUILD is injected during compilation. Never add API routes or private data here. */
const PREFIX = 'danz-shell-v1-'
const CACHE = PREFIX + BUILD.version
const allowed = new Set(BUILD.paths)
// Heavy games are not part of the first install: each one is saved once someone plays it.
const games = BUILD.games || {}
const heads = new Set(BUILD.heads || [])
const playable = new Map(Object.entries(games).flatMap(([game, paths]) => paths.map(path => [path, game])))

/** A dare of LA MALETA: what it is and the mark to beat, nothing about anybody. */
const DARE = /^[lohgb]\d{1,6}-[0-9a-z]{1,8}$/
/** MERENDOLA BLINDADA: the code of a room, or a friend's mark of one day (date, points and nickname). */
const MESA = /^[A-Z0-9]{5}$/, MARCA = /^(?:hoy|\d{4}-\d\d-\d\d_\d{1,4}(?:_[^&#<>]{1,40})?)$/
function shortMerendola(url) {
  if (!['/merendola', '/merendola/', '/merendola/index.html'].includes(url.pathname)) return null
  const sala = url.searchParams.get('sala') || '', reto = url.searchParams.get('reto') || ''
  return `/?seccion=arcade&juego=merendola${MESA.test(sala) ? `&sala=${sala}` : ''}${MARCA.test(reto) ? `&reto=${encodeURIComponent(reto)}` : ''}`
}
/** TEKNO K.O.: a fight told again (and how hard to beat it), the code of a room, or the big screen. */
const FIGHT = { ver: /^[\w-]{1,12000}$/, nivel: /^[023]$/, sala: /^[A-HJ-NP-Z2-9]{5}$/, pantalla: /^grande$/ }
function shortTekno(url) {
  if (!['/tekno', '/tekno/', '/tekno/index.html'].includes(url.pathname)) return null
  return `/?seccion=arcade&juego=tekno-ko${Object.entries(FIGHT).map(([k, ok]) => ok.test(url.searchParams.get(k) || '') ? `&${k}=${url.searchParams.get(k)}` : '').join('')}`
}
/** The short address of LA MALETA is a page that jumps to the game: without a connection the jump is made here. */
function shortMaleta(url) {
  if (!['/maleta', '/maleta/', '/maleta/index.html'].includes(url.pathname)) return null
  const dare = url.searchParams.get('r') || ''
  return `/?seccion=arcade&juego=la-maleta${DARE.test(dare) ? `&r=${dare}` : ''}`
}
function publicGameNavigation(url) {
  if (!['/', '/index.html', '/test', '/test/'].includes(url.pathname)) return false
  if (!url.search) return true
  const params = url.searchParams
  if (new Set(params.keys()).size !== [...params].length) return false
  if (params.get('seccion') !== 'arcade') return false
  if (params.get('juego') === 'la-maleta' && DARE.test(params.get('r') || '')) params.delete('r')
  if (params.get('juego') === 'merendola') { if (MARCA.test(params.get('reto') || '')) params.delete('reto'); if (MESA.test(params.get('sala') || '')) params.delete('sala') }
  if (params.get('juego') === 'tekno-ko') for (const [k, ok] of Object.entries(FIGHT)) if (ok.test(params.get(k) || '')) params.delete(k)
  if (params.get('reto') === 'hoy' && params.has('juego')) params.delete('reto')
  // PÍCALE: the whole challenge travels in the address, letters, digits and dashes only.
  if (['witzmi', 'butano'].includes(params.get('juego')) && /^[0-9A-Za-z-]{1,2700}$/.test(params.get('pique') ?? '')) params.delete('pique')
  if (params.get('juego') === 'jack' && /^j1-[0-9a-z]{1,6}-[0-6]-[0-9a-z]{1,6}$/.test(params.get('pique') ?? '')) params.delete('pique')
  // Pinball links carry the table and, when a friend dares you, the score to beat.
  if (params.get('juego') === 'pinball' && ['antro', 'amazonia', 'shango'].includes(params.get('mesa'))) { params.delete('mesa'); if (/^[1-9]\d{0,8}$/.test(params.get('reto') ?? '')) params.delete('reto') }
  return params.size === 1 || (params.size === 2 && ['groove-ninja', 'jack', 'snake', 'arena', 'pilla-pilla', 'collecta', 'arena-solo', 'kart', 'danzporter', 'seis', 'danz-clash', 'tekno-ko', 'pinball', 'mike-money', 'witzmi', 'butano', 'la-maleta', 'operacion-bafle', 'letra-pequena', 'merendola', 'idle-local'].includes(params.get('juego')))
}

async function staticResponse(path, cache = 'reload') {
  // Hosting canonicalizes /index.html to /. Fetch that final URL directly,
  // while retaining /index.html as the stable key used for offline reloads.
  const response = await fetch(new URL(path === '/index.html' ? '/' : path, self.location.origin), { cache, credentials: 'same-origin', redirect: 'error' })
  if (!response.ok || response.redirected || new URL(response.url).origin !== self.location.origin) throw new Error('Application file unavailable')
  const mime = response.headers.get('content-type') || ''
  // A private hosting sign-in page may be returned with status 200. Never save it.
  if (path === '/index.html') {
    if (!mime.includes('text/html') || !(await response.clone().text()).includes('name="danz-shell"')) throw new Error('Not the DANZ application shell')
  } else if (path.endsWith('.html')) {
    if (!mime.includes('text/html') || !(await response.clone().text()).includes('name="danz-game"')) throw new Error('Not a DANZ game')
  } else if (path.endsWith('.js') ? !/javascript|ecmascript/.test(mime)
    : path.endsWith('.css') ? !mime.includes('text/css')
    : path.endsWith('.png') ? !mime.includes('image/png')
    : /\.jpe?g$/.test(path) ? !mime.includes('image/jpeg')
    : path.endsWith('.webp') ? !mime.includes('image/webp')
    : path.endsWith('.svg') ? !mime.includes('image/svg+xml')
    : path.endsWith('.woff2') ? !mime.includes('font/woff2')
    // 3D models: hosts may leave the type out, but a sign-in page always comes as text.
    : path.endsWith('.bin') ? mime.includes('text/')
    : !/json|manifest/.test(mime)) throw new Error('Unexpected application file type')
  return response
}

/** The name of a bundle carries its contents: if the version before has it, it is the same file. */
async function kept(path) {
  if (!/^\/assets\/.+-[\w-]{8}\.(?:js|css)$/.test(path)) return null
  for (const name of (await caches.keys()).filter(name => name.startsWith(PREFIX) && name !== CACHE)) { const saved = await (await caches.open(name)).match(path); if (saved) return saved }
  return null
}
/** One file that fails for a moment must not throw away all the others. 'no-cache' asks again and only downloads what has changed. */
async function patient(path) {
  try { return await staticResponse(path, 'no-cache') } catch { return staticResponse(path) }
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    try {
      // A few at a time, so that whoever is loading a game meanwhile keeps most of the network.
      const left = [...BUILD.paths], work = async () => { for (let path = left.shift(); path; path = left.shift()) await cache.put(path, await kept(path) || await patient(path)) }
      await Promise.all(Array.from({ length: 6 }, work))
    } catch (error) {
      await caches.delete(CACHE)
      throw error
    }
  })())
  // Updates wait for an explicit choice in the app. No automatic page reload.
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Retain one previous shell for tabs still running the preceding build.
    const old = (await caches.keys()).filter(name => name.startsWith(PREFIX) && name !== CACHE)
    await Promise.all(old.slice(0, -1).map(name => caches.delete(name)))
    await self.clients.claim()
  })())
})

// All or nothing, and only the files listed in the build. 'no-cache' revalidates what the game has just downloaded.
async function keepGame(game) {
  const paths = Object.hasOwn(games, game) ? games[game] : []
  const cache = await caches.open(CACHE)
  if (!paths.length || await cache.match(paths[0])) return
  const files = await Promise.all(paths.map(async path => [path, await staticResponse(path, 'no-cache')]))
  for (const [path, response] of files.reverse()) await cache.put(path, response) // the first path goes last: it marks the game as complete
}

self.addEventListener('message', event => {
  if (event.data?.type === 'DANZ_KEEP_GAME') event.waitUntil(keepGame(event.data.game).catch(() => {}))
  if (event.data?.type === 'DANZ_ACTIVATE_UPDATE') event.waitUntil(self.skipWaiting())
})

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  const short = request.mode === 'navigate' && (shortMaleta(url) || shortMerendola(url) || shortTekno(url))
  if (short) {
    event.respondWith(fetch(request).catch(() => Response.redirect(new URL(short, self.location.origin), 302)))
    return
  }
  // The heads of MERENDOLA BLINDADA are heavy and never change under the same number: each one stays once it has been seen.
  if (heads.has(url.pathname) && /^\?v=\d+$/.test(url.search)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE), key = url.pathname + url.search, saved = await cache.match(key)
      if (saved) return saved
      const response = await fetch(request)
      if (response.ok && !response.redirected && /javascript|ecmascript/.test(response.headers.get('content-type') || '')) event.waitUntil(cache.put(key, response.clone()).catch(() => {}))
      return response
    })())
    return
  }
  // Only explicit public game navigation can carry a query. Never callbacks,
  // passes, photo signatures, arbitrary parameters or duplicate parameters.
  if (url.search && (request.mode !== 'navigate' || !publicGameNavigation(url))) return
  if (request.mode === 'navigate' && publicGameNavigation(url)) {
    event.respondWith((async () => {
      // Online requests always reach hosting, including its private-access gate.
      try { return await fetch(request) }
      catch {
        return (await (await caches.open(CACHE)).match('/index.html'))
          || new Response('Conecta a Internet para abrir DANZ por primera vez.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } })
      }
    })())
  } else if (allowed.has(url.pathname) && url.pathname !== '/index.html') {
    event.respondWith((async () => (await (await caches.open(CACHE)).match(url.pathname)) || fetch(request))())
  } else if (playable.has(url.pathname)) {
    event.respondWith((async () => {
      try { return await fetch(request) }
      catch {
        return (await (await caches.open(CACHE)).match(url.pathname))
          || new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="margin:0;height:100vh;display:grid;place-items:center;background:#07181f;color:#f7f4dc;font:700 18px system-ui;text-align:center"><p style="padding:24px">Sin conexión.<br>Juega una vez con Internet y ya podrás abrirlo sin ella.', { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } })
      }
    })())
  } else if (url.pathname.startsWith('/assets/')) {
    // Earlier hashed bundles can only be read from existing app caches, never added.
    event.respondWith((async () => {
      for (const name of (await caches.keys()).filter(name => name.startsWith(PREFIX))) {
        const cached = await (await caches.open(name)).match(url.pathname)
        if (cached) return cached
      }
      return fetch(request)
    })())
  }
  // Supabase Auth/REST/Storage, signed URLs, callbacks, pass tokens, backups and
  // every other request bypass this worker. Nothing is cached outside the lists in BUILD.
})
