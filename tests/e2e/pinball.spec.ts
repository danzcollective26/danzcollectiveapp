import { expect, test } from '@playwright/test'

test('TwoHandsJokano pinball opens El Antro from the library, launches a ball and pauses when hidden', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
  await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice').filter({ hasText: 'Mesa 1: El Antro' }).click()
  await expect(page).toHaveURL(/juego=pinball/)
  const amazonia = page.getByRole('button', { name: /AMAZONIA CLUB/ })
  await expect(amazonia).toBeDisabled()
  await expect(amazonia).toContainText('BACKSTAGE')
  await page.getByRole('button', { name: 'JUGAR', exact: true }).click()
  const game = page.locator('.pinball-game')
  await expect(game).toHaveAttribute('data-phase', 'launch')
  await expect(page.locator('canvas.pinball-canvas')).toBeVisible()
  const plunger = page.locator('.pinball-plunger')
  await expect(plunger).toBeEnabled()
  await plunger.dispatchEvent('pointerdown'); await page.waitForTimeout(700); await plunger.dispatchEvent('pointerup')
  await expect(game).toHaveAttribute('data-phase', 'playing')
  await expect(page.getByRole('button', { name: 'Flipper izquierdo' })).toBeVisible()
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
  await expect(page.getByRole('button', { name: 'SEGUIR LA SESIÓN' })).toBeVisible()
  expect(errors).toEqual([])
})

test('two players by turns show both scores', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done') })
  await page.goto('/?seccion=arcade&juego=pinball')
  await page.getByRole('button', { name: '2 · POR TURNOS' }).click()
  await page.getByRole('button', { name: 'JUGAR', exact: true }).click()
  await expect(page.locator('.pinball-players span')).toHaveCount(2)
  await expect(page.locator('.pinball-players .is-turn')).toContainText('J1')
})
