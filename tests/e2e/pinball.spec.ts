import { expect, test } from '@playwright/test'

const init = async (page: import('@playwright/test').Page) => page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })

test('TwoHandsJokano opens from the library on El Antro, launches a ball and pauses when hidden', async ({ page }) => {
  await init(page)
  await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice').filter({ hasText: 'TwoHandsJokano' }).click()
  await expect(page).toHaveURL(/juego=pinball/)
  await expect(page.locator('.pinball-table-card').filter({ hasText: 'MESA 2' })).toBeDisabled()
  await expect(page.locator('.pinball-table-card')).toHaveCount(2)  // La Nave and El After are drafts: only on /test
  await page.locator('.pinball-table-card').filter({ hasText: 'MESA 1' }).click()
  await expect(page).toHaveURL(/mesa=antro/)
  const game = page.locator('.pinball-game')
  await page.getByRole('button', { name: 'JUGAR', exact: true }).click()
  await expect(game).toHaveAttribute('data-phase', 'launch')
  await expect(page.locator('.pinball-canvas canvas.pinball-3d')).toBeVisible()
  const plunger = page.locator('.pinball-plunger')
  await plunger.dispatchEvent('pointerdown'); await page.waitForTimeout(700); await plunger.dispatchEvent('pointerup')
  await expect(game).toHaveAttribute('data-phase', 'playing')
  await expect(page.getByRole('button', { name: 'Flipper izquierdo' })).toBeVisible()
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
  await expect(page.getByRole('button', { name: 'SEGUIR LA SESIÓN' })).toBeVisible()
})

test('Amazonia opens directly when every table is open for testing', async ({ page }) => {
  await init(page)
  await page.goto('/?seccion=arcade&juego=pinball&mesas=todas&mesa=amazonia')
  await expect(page.locator('.pinball-game')).toHaveAttribute('data-table', 'amazonia')
  await page.getByRole('button', { name: 'JUGAR', exact: true }).click()
  await expect(page.locator('.pinball-canvas canvas.pinball-3d')).toBeVisible()
})
