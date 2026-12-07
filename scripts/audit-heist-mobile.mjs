// Local audit helper (not shipped; run: node scripts/audit-heist-mobile.mjs <dev-url> [screenshot.png]): plays Manager Heist in a mobile viewport with 4x CPU throttling
// and reports frame pacing, long tasks and whether the clock and the player actually move.
import { chromium, devices } from '@playwright/test'

const base = process.argv[2] ?? 'http://localhost:5180'
const browser = await chromium.launch()
const context = await browser.newContext({ ...devices['Pixel 7'] })
const page = await context.newPage()
const errors = []
page.on('pageerror', e => errors.push(String(e)))
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
const cdp = await context.newCDPSession(page)
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
await page.goto(`${base}/?seccion=arcade&juego=manager-heist`)
await page.getByRole('button', { name: /ENTRAR AL AFTER/ }).click()
await page.waitForTimeout(1500)
const clockBefore = await page.locator('.heist-hud, [class*=heist]').getByText(/^\d:\d\d$/).first().textContent().catch(() => null)
const stats = await page.evaluate(() => new Promise(resolve => {
  const frames = []; let last = performance.now(); let longTasks = 0
  try { new PerformanceObserver(list => { longTasks += list.getEntries().length }).observe({ type: 'longtask', buffered: false }) } catch { /* unsupported */ }
  const tick = now => { frames.push(now - last); last = now; if (frames.length < 300) requestAnimationFrame(tick); else done() }
  const done = () => {
    frames.sort((a, b) => a - b)
    const avg = frames.reduce((a, b) => a + b, 0) / frames.length
    resolve({ fps: +(1000 / avg).toFixed(1), p95: +frames[Math.floor(frames.length * 0.95)].toFixed(1), worst: +frames.at(-1).toFixed(1), longTasks })
  }
  requestAnimationFrame(tick)
}))
// hold right on the keyboard for a second to confirm movement
const canvas = page.locator('canvas').first()
const shot1 = await canvas.screenshot()
await page.keyboard.down('ArrowRight'); await page.waitForTimeout(900); await page.keyboard.up('ArrowRight')
const shot2 = await canvas.screenshot()
const clockAfter = await page.locator('.heist-hud, [class*=heist]').getByText(/^\d:\d\d$/).first().textContent().catch(() => null)
const box = await canvas.boundingBox()
if (process.argv[3]) await page.screenshot({ path: process.argv[3] })
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
console.log(JSON.stringify({ throttle: '4x CPU', viewport: page.viewportSize(), ...stats, clockBefore, clockAfter, moved: !shot1.equals(shot2), canvas: box, horizontalOverflow: overflow, errors }, null, 1))
await browser.close()
