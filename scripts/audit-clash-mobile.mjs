// TEKNO K.O. (antes DANZ CLASH) mobile audit: node scripts/audit-clash-mobile.mjs <base-url> <screenshot-dir>
// Emulated Pixel 7 (landscape/portrait), optional 4x CPU throttle, multi-touch input, fps/p95/long tasks.
import { chromium, devices } from '@playwright/test'
const base = process.argv[2], out = process.argv[3]
const browser = await chromium.launch()
const report = {}
async function run(name, viewport, mode, throttle) {
  const ctx = await browser.newContext({ ...devices['Pixel 7'], viewport })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done') })
  const cdp = await ctx.newCDPSession(page)
  await page.goto(base + '/test?seccion=arcade&juego=danz-clash')
  // The cover opens on the last mode: the posters are behind CAMBIAR.
  await page.locator('.lobby-change').click()
  await page.locator('.lobby-poster').filter({ has: page.locator('b', { hasText: new RegExp(`^${mode}$`) }) }).click()
  await page.getByRole('button', { name: /JUGAR AHORA/ }).click()
  await page.locator('.clash-stage canvas').waitFor()
  if (throttle) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle })
  await page.waitForTimeout(1600)
  // Hold right on the pad with one finger while tapping GOLPE with another (multi-touch).
  const pad = await page.locator('.clash-arrows, .clash-stick').first().boundingBox()
  const golpe = await page.getByRole('button', { name: 'P1 GOLPE' }).boundingBox()
  const stats = page.evaluate(() => new Promise(resolve => {
    const frames = [], long = []
    const po = new PerformanceObserver(l => l.getEntries().forEach(e => long.push(Math.round(e.duration)))); po.observe({ type: 'longtask', buffered: false })
    let last = performance.now(); const end = last + 6000
    const loop = t => { frames.push(t - last); last = t; if (t < end) requestAnimationFrame(loop); else { po.disconnect(); const s = [...frames].sort((a, b) => a - b); resolve({ fps: Math.round(frames.length / 6), p95: Math.round(s[Math.floor(s.length * .95)]), worst: Math.round(s[s.length - 1]), longTasks: long.length, longest: Math.max(0, ...long) }) } }
    requestAnimationFrame(loop)
  }))
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pad.x + pad.width * .92, y: pad.y + pad.height / 2, id: 1 }] })
  // Walk in first: mashing forward+GOLPE from afar chains heavies that barely advance.
  await page.waitForTimeout(1500)
  for (let i = 0; i < 12; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pad.x + pad.width * .92, y: pad.y + pad.height / 2, id: 1 }, { x: golpe.x + golpe.width / 2, y: golpe.y + golpe.height / 2, id: 2 }] })
    await page.waitForTimeout(60)
    // CDP lists the touches still down after each event; release all, then put the pad finger back.
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pad.x + pad.width * .92, y: pad.y + pad.height / 2, id: 1 }] })
    await page.waitForTimeout(250)
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const perf = await stats
  const hud = await page.evaluate(() => ({ hp1: document.querySelector('[data-hp="1"]')?.style.getPropertyValue('--v'), timer: document.querySelector('[data-timer]')?.textContent, overflowX: document.documentElement.scrollWidth > innerWidth, overflowY: document.documentElement.scrollHeight > innerHeight + 1 }))
  await page.screenshot({ path: `${out}/clash-${name}.png` })
  report[name] = { ...perf, ...hud, errors }
  await ctx.close()
}
await run('landscape-cpu-4x', { width: 915, height: 412 }, 'CONTRA LA IA', 4)
await run('landscape-training', { width: 915, height: 412 }, 'APRENDE', 0)
await run('portrait-training', { width: 412, height: 915 }, 'APRENDE', 0)
await run('portrait-arcade', { width: 412, height: 915 }, 'ARCADE', 0)
console.log(JSON.stringify(report, null, 1))
await browser.close()
