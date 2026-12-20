import { expect, test } from '@playwright/test'

test('MONTAJE opens from /test, plays, jumps and pauses when hidden', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
  await page.goto('/test')
  await page.getByRole('button', { name: /PROBAR MONTAJE/ }).click()
  await expect(page).toHaveURL(/juego=montaje/)
  await page.locator('.lobby-play').first().click()
  const game = page.locator('.montaje-game')
  await expect(game).toHaveAttribute('data-phase', 'play')
  await expect(page.locator('canvas.montaje-canvas')).toBeVisible()
  // The jump button and the pad are reachable and big enough for thumbs.
  for (const selector of ['.montaje-jump', '.montaje-pad']) {
    const box = await page.locator(selector).boundingBox()
    expect(box && box.width >= 64 && box.height >= 64).toBeTruthy()
  }
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(300); await page.keyboard.press('Space'); await page.keyboard.up('ArrowRight')
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
  await expect(page.getByRole('button', { name: 'SEGUIR MONTANDO' })).toBeVisible()
  expect(errors).toEqual([])
})

test('MONTAJE can start on LA CABINA and shows the socket counter', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done') })
  await page.goto('/?seccion=arcade&juego=montaje')
  await page.locator('.lobby-mode').click()
  await page.getByRole('button', { name: /PANTALLA 4/ }).click()
  await page.locator('.lobby-sheet .lobby-play').click()
  await expect(page.locator('.montaje-hud')).toContainText('TOMAS 0/5')
  await expect(page.locator('.montaje-game')).toHaveAttribute('aria-label', 'MONTAJE, pantalla 4')
})
