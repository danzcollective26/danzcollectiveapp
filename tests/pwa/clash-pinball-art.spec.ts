import { expect, test } from '@playwright/test'
import { FIGHTER_IDS } from '../../src/arcade/clash/fighters'

test('the offline build opens both tableside games and decodes each fighter’s distinct grounded poses', async ({ page, context }) => {
  await page.addInitScript(() => {
    localStorage.setItem('danz-yeppo-welcome-v1', 'done')
    Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported'))
  })
  await page.goto('/')
  await expect(page.getByText('ARCADANZ disponible sin conexión', { exact: true })).toBeVisible({ timeout: 20000 })
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
  await context.setOffline(true)
  await page.goto('/test?seccion=arcade&juego=pinball')
  await page.getByRole('button', { name: 'JUGAR', exact: true }).click()
  await expect(page.locator('.pinball-game')).toHaveAttribute('data-phase', 'launch')
  await page.evaluate(async () => { const art = new Image(); art.src = '/arcade/pinball/el-antro-print.webp'; await art.decode() })
  await page.goto('/test?seccion=arcade&juego=tekno-ko')
  await page.getByRole('button', { name: 'ENTRENAMIENTO' }).click()
  await page.getByRole('button', { name: /A PISTA/ }).click()
  await expect(page.locator('.clash-stage canvas')).toBeVisible()
  const bounds = await page.evaluate(async ids => {
    const canvas = document.createElement('canvas')
    canvas.width = 416; canvas.height = 328
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    return Promise.all(ids.map(async id => {
      const im = new Image()
      im.src = '/arcade/tekno-ko/motion/' + id + '.webp'
      await im.decode()
      const cells = Array.from({ length: 6 }, (_, i) => {
        ctx.clearRect(0, 0, 416, 328)
        ctx.drawImage(im, -(i % 3) * 416, -Math.floor(i / 3) * 328)
        const rgba = ctx.getImageData(0, 0, 416, 328).data
        let minX = 416, maxX = 0, minY = 328, maxY = 0
        for (let y = 0; y < 328; y++) for (let x = 0; x < 416; x++) {
          if (rgba[(y * 416 + x) * 4 + 3] < 128) continue
          minX = Math.min(minX, x); maxX = Math.max(maxX, x)
          minY = Math.min(minY, y); maxY = Math.max(maxY, y)
        }
        return { width: maxX - minX, top: minY, sole: maxY }
      })
      return { id, cells }
    }))
  }, FIGHTER_IDS)
  for (const { id, cells } of bounds) {
    const [guard, crouch, jab, cross, upper, sweep] = cells
    expect(crouch.top - guard.top, id).toBeGreaterThan(35)
    expect(sweep.width - crouch.width, id).toBeGreaterThan(60)
    expect(jab.width - guard.width, id).toBeGreaterThan(30)
    expect(cross.width - crouch.width, id).toBeGreaterThan(30)
    expect(crouch.top - upper.top, id).toBeGreaterThan(35)
    expect(Math.max(...cells.map(c => c.sole)) - Math.min(...cells.map(c => c.sole)), id).toBeLessThan(3)
  }
})
