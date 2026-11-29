#!/usr/bin/env node
/**
 * Jugador virtual de ARCADANZ.
 *
 * Abre cada juego en un móvil simulado (Pixel 7), lo juega con un bot sencillo,
 * graba vídeo, toma capturas y mide señales básicas:
 * - errores de consola;
 * - desbordamiento horizontal;
 * - tareas largas;
 * - cuadros por segundo en el navegador headless.
 * Genera `jugador-virtual/index.html` con todo.
 *
 * Uso:
 *   npm run build && npx vite preview --port 4173 &
 *   node scripts/jugador-virtual.mjs [url-base] [juego,juego]
 *
 * Los FPS son del navegador simulado en este ordenador. No equivalen a una
 * prueba en un teléfono físico.
 */
import { mkdir, rm, readdir, rename, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

const base = (process.argv[2] ?? 'http://localhost:4173').replace(/\/$/, '')
const only = process.argv[3]?.split(',')
const out = resolve('jugador-virtual')
const executablePath = process.env.DANZ_CHROMIUM ?? (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined)

// DANZ_PLAYWRIGHT lets a machine point at another Playwright install, for example one that ships the video encoder.
const { chromium, devices } = process.env.DANZ_PLAYWRIGHT ? (await import(process.env.DANZ_PLAYWRIGHT)).default : await import('@playwright/test')
const sleep = ms => new Promise(r => setTimeout(r, ms))
const rnd = list => list[Math.floor(Math.random() * list.length)]
async function clickIf(page, locator, timeout = 1500) {
  try { await locator.first().click({ timeout }); return true } catch { return false }
}
/** Finish a first-run guide if it is open, capturing it once. */
async function guide(page, shot) {
  const dialog = page.getByRole('dialog', { name: /^Cómo se juega/ })
  if (!(await dialog.count())) return
  if (shot) await shot('guia')
  for (let i = 0; i < 4 && await dialog.count(); i++) await clickIf(page, dialog.getByRole('button', { name: /SIGUIENTE|A JUGAR/ }), 800)
}
async function hold(page, keys, ms) {
  for (const k of keys) await page.keyboard.down(k)
  await sleep(ms)
  for (const k of keys) await page.keyboard.up(k)
}
async function swipe(page, x1, y1, x2, y2) {
  await page.mouse.move(x1, y1); await page.mouse.down(); await page.mouse.move(x2, y2, { steps: 6 }); await page.mouse.up()
}

/** Each scenario opens one game and plays it for a while. `shot(name)` saves a capture. */
const SCENARIOS = {
  jack: {
    title: 'La que has liao, Jack',
    url: '/?seccion=arcade&juego=jack',
    async play(page, shot) {
      await clickIf(page, page.getByRole('button', { name: 'JUGAR AHORA', exact: true }), 4000)
      await sleep(400); await guide(page, shot)
      await sleep(800); await shot('inicio')
      const dirs = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft']
      for (let i = 0; i < 40; i++) { await page.keyboard.press(dirs[(i + (i % 3)) % 4]); await sleep(300) }
      await shot('jugando')
      await sleep(1500); await shot('final')
    },
  },
  groove: {
    title: 'Groove Ninja',
    url: '/?seccion=arcade&juego=groove-ninja',
    async play(page, shot) {
      await clickIf(page, page.getByRole('button', { name: 'JUGAR AHORA', exact: true }), 4000)
      await sleep(400); await guide(page, shot)
      await sleep(1200); await shot('inicio')
      const vp = page.viewportSize()
      for (let i = 0; i < 45; i++) {
        const y = vp.height * (0.3 + Math.random() * 0.4)
        await swipe(page, vp.width * 0.1, y, vp.width * 0.9, y + (Math.random() - 0.5) * 120)
        await sleep(220)
        if (i === 20) await shot('jugando')
      }
      await shot('final')
    },
  },
  'collecta-solo': {
    title: 'DANZ Collecta · Contra la máquina',
    url: '/?seccion=arcade&juego=arena-solo',
    async play(page, shot) {
      await clickIf(page, page.getByRole('button', { name: 'EMPEZAR TURNO', exact: true }), 4000)
      await sleep(400); await guide(page, shot)
      await sleep(800); await shot('inicio')
      for (let i = 0; i < 30; i++) {
        await hold(page, [rnd(['w', 'a', 's', 'd'])], 260)
        if (i % 4 === 0) await page.keyboard.press('f')
        await sleep(120)
        if (i === 15) await shot('jugando')
      }
      await shot('final')
    },
  },
  'collecta-persecucion': {
    title: 'DANZ Collecta · Persecución',
    url: '/?seccion=arcade&juego=pilla-pilla',
    async play(page, shot) {
      await clickIf(page, page.getByRole('button', { name: 'EMPEZAR PERSECUCIÓN', exact: true }), 4000)
      await sleep(400); await guide(page, shot)
      await sleep(800); await shot('inicio')
      for (let i = 0; i < 24; i++) {
        await hold(page, [rnd(['w', 'a', 's', 'd']), rnd(['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'])], 450)
        if (i === 12) await shot('jugando')
      }
      await shot('final')
    },
  },
  danzporter: {
    title: 'DANZPORTER',
    url: '/?seccion=arcade&juego=kart',
    async play(page, shot) {
      await clickIf(page, page.getByRole('button', { name: 'SALIR A PISTA', exact: true }), 5000)
      await sleep(400); await guide(page, shot)
      await sleep(3500); await shot('salida')
      for (let i = 0; i < 12; i++) {
        await hold(page, ['w', rnd(['a', 'd', 'w'])], 700)
        if (i === 6) await shot('carrera')
      }
      await shot('final')
    },
  },
  seis: {
    title: 'SEIS',
    url: '/?seccion=arcade&juego=seis',
    async play(page, shot) {
      await clickIf(page, page.getByRole('button', { name: 'JUGAR AHORA', exact: true }), 4000)
      await sleep(600); await shot('tutorial')
      await clickIf(page, page.getByRole('button', { name: 'SALTAR' }))
      for (let i = 0; i < 40; i++) {
        if (await clickIf(page, page.getByRole('button', { name: /^SEIS/ }), 200)) continue
        const choice = page.locator('.seis-choices button')
        if (await choice.count()) { await clickIf(page, choice, 400); continue }
        const ok = page.locator('.seis-play.is-ok')
        if (await ok.count()) { await clickIf(page, ok, 400); await sleep(200); if (i === 3) await shot('ficha'); await clickIf(page, page.getByRole('button', { name: 'JUGAR ESTA CARTA' }), 400) }
        else await clickIf(page, page.locator('.seis-draw'), 400)
        await sleep(700)
        if (await page.locator('.seis-over h2').filter({ hasNotText: 'PAUSA' }).count()) break
      }
      await shot('final')
    },
  },
  nomenoconeso: {
    title: 'NomeNoConEso',
    url: '/?seccion=arcade&juego=nomenoconeso',
    init: () => { try { localStorage.setItem('danz-nnc-tutorial-v1', 'done') } catch { /* optional */ } },
    async play(page, shot) {
      await clickIf(page, page.getByRole('button', { name: 'ABRIR LA PUERTA →' }), 4000)
      await sleep(1500); await shot('puerta')
      for (let i = 0; i < 14; i++) {
        if (await clickIf(page, page.getByRole('button', { name: '📱 ESCANEAR QR' }), 600)) {
          if (i === 1) { await sleep(500); await shot('escaner') }
          await clickIf(page, page.getByRole('dialog', { name: 'Lector de QR' }).getByRole('button', { name: 'VOLVER A LA PUERTA' }), 2800)
        }
        await clickIf(page, page.getByRole('button', { name: rnd(['✅ PASA', '✅ PASA', '⛔ NO PASA']) }), 800)
        await sleep(900)
        await clickIf(page, page.getByRole('button', { name: /SIGUIENTE|CONTINUAR/ }), 300)
      }
      await shot('final')
    },
  },
  idle: {
    title: 'DANZ Idle Studio',
    url: '/?seccion=arcade&juego=idle-studio',
    async play(page, shot) {
      await sleep(1500); await shot('estudio')
      for (let i = 0; i < 12; i++) {
        const b = page.locator('main button:visible')
        const n = await b.count(); if (!n) break
        await clickIf(page, b.nth(Math.floor(Math.random() * Math.min(n, 12))), 600)
        await sleep(500)
        if (i === 6) await shot('jugando')
      }
      await shot('final')
    },
  },
}

async function measure(page, ms = 3000) {
  return page.evaluate(ms => new Promise(done => {
    const frames = []; let last = performance.now(); let long = 0
    let po; try { po = new PerformanceObserver(list => { long += list.getEntries().length }); po.observe({ type: 'longtask', buffered: false }) } catch { /* unsupported */ }
    const end = last + ms
    const tick = now => { frames.push(now - last); last = now; if (now < end) requestAnimationFrame(tick); else { po?.disconnect(); const sorted = [...frames].sort((a, b) => a - b); done({ fps: Math.round(frames.length / (ms / 1000)), p95: Math.round(sorted[Math.floor(sorted.length * 0.95)] ?? 0), long, overflow: document.documentElement.scrollWidth > innerWidth + 1 }) } }
    requestAnimationFrame(tick)
  }), ms)
}

await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true })
const browser = await chromium.launch({ executablePath })
const results = []
for (const [id, sc] of Object.entries(SCENARIOS)) {
  if (only && !only.includes(id)) continue
  const dir = join(out, id); await mkdir(dir, { recursive: true })
  const ctx = await browser.newContext({ ...devices['Pixel 7'], recordVideo: { dir, size: { width: 412, height: 839 } } })
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('danz-yeppo-welcome-v1', 'done')
      sessionStorage.setItem('danz-yeppo-visit-peek-v1', 'done')
      ;['groove', 'snake', 'collecta', 'danzporter'].forEach(g => sessionStorage.setItem('danz-arcade-intro-seen:' + g, '1'))
    } catch { /* optional */ }
  })
  if (sc.init) await ctx.addInitScript(sc.init)
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  const shots = []
  const shot = async name => { const file = `${id}/${shots.length + 1}-${name}.png`; await page.screenshot({ path: join(out, file) }); shots.push({ name, file }) }
  const started = Date.now(); let crash = null; let perf = null
  try {
    await page.goto(base + sc.url, { waitUntil: 'networkidle' })
    await sleep(800)
    const playing = sc.play(page, shot)
    await sleep(4000); perf = await measure(page).catch(() => null)
    await playing
  } catch (e) { crash = String(e.message ?? e).split('\n')[0] }
  await ctx.close()
  const video = (await readdir(dir)).find(f => f.endsWith('.webm'))
  if (video) await rename(join(dir, video), join(dir, 'partida.webm'))
  results.push({ id, title: sc.title, seconds: Math.round((Date.now() - started) / 1000), errors: [...new Set(errors)].slice(0, 8), perf, crash, shots, video: video ? `${id}/partida.webm` : null })
  console.log(`${crash ? '✘' : '✓'} ${sc.title}: ${perf ? `${perf.fps} fps sim · p95 ${perf.p95} ms · ${perf.long} tareas largas` : 'sin medida'} · ${errors.length} errores${crash ? ' · ' + crash : ''}`)
}
await browser.close()

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const html = `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Jugador virtual</title>
<style>body{margin:0;background:#101011;color:#f3f0e8;font:15px/1.45 system-ui,sans-serif}main{max-width:1100px;margin:auto;padding:16px}h1{margin:.2em 0}section{border:1px solid #333;border-radius:12px;padding:12px;margin:14px 0}.row{display:flex;gap:10px;overflow-x:auto}.row img,.row video{height:420px;border-radius:8px;border:1px solid #333}.ok{color:#d9ff6b}.bad{color:#ff789f}small{color:#aaa}</style>
<main><h1>Jugador virtual · ARCADANZ</h1><p><small>${new Date().toISOString().slice(0, 16).replace('T', ' ')} · Pixel 7 simulado · ${esc(base)}. Los FPS son del navegador simulado, no de un móvil real.</small></p>
${results.map(r => `<section><h2>${esc(r.title)} <span class="${r.crash || r.errors.length ? 'bad' : 'ok'}">${r.crash ? '✘ se paró' : r.errors.length ? '⚠ con avisos' : '✓ jugado'}</span></h2>
<p>${r.perf ? `${r.perf.fps} fps simulados · cuadro lento p95 ${r.perf.p95} ms · ${r.perf.long} tareas largas · ${r.perf.overflow ? '<b class="bad">se sale de la pantalla</b>' : 'cabe en pantalla'}` : 'sin medida'} · ${r.seconds} s de partida</p>
${r.crash ? `<p class="bad">${esc(r.crash)}</p>` : ''}${r.errors.length ? `<details><summary>${r.errors.length} errores de consola</summary><pre>${esc(r.errors.join('\n'))}</pre></details>` : ''}
<div class="row">${r.video ? `<video src="${r.video}" controls muted playsinline preload="metadata"></video>` : ''}${r.shots.map(s => `<img src="${s.file}" alt="${esc(s.name)}" loading="lazy">`).join('')}</div></section>`).join('')}
</main></html>`
await writeFile(join(out, 'index.html'), html)
await writeFile(join(out, 'resultados.json'), JSON.stringify(results, null, 2))
console.log(`Informe: ${join(out, 'index.html')}`)
