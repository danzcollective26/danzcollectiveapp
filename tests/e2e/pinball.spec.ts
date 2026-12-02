import { expect, test } from '@playwright/test'

test('TWO HANDS JOKANO opens from the library, launches a ball and pauses when hidden', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
  await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice').filter({ hasText: 'TWO HANDS JOKANO' }).click()
  await expect(page).toHaveURL(/juego=pinball/)
  const game = page.locator('.pinball-game')
  await page.getByRole('button', { name: 'JUGAR', exact: true }).click()
  await expect(game).toHaveAttribute('data-phase', 'launch')
  await expect(page.locator('.pinball-canvas canvas')).toBeVisible()
  const plunger = page.locator('.pinball-plunger')
  await plunger.dispatchEvent('pointerdown'); await page.waitForTimeout(700); await plunger.dispatchEvent('pointerup')
  await expect(game).toHaveAttribute('data-phase', 'playing')
  await expect(page.getByRole('button', { name: 'Flipper izquierdo' })).toBeVisible()
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
  await expect(page.getByRole('button', { name: 'SEGUIR LA SESIÓN' })).toBeVisible()
})
