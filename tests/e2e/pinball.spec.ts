import { expect, test } from '@playwright/test'
import { openPosters } from './consoleMenus'

const init = async (page: import('@playwright/test').Page) => page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })

test('TwoHandsJokano opens from the library on El Antro, launches a ball and pauses when hidden', async ({ page }) => {
  test.slow() // 3D on software graphics: every frame is slow on a shared runner.
  await init(page)
  await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice').filter({ hasText: 'TwoHandsJokano' }).click()
  await expect(page).toHaveURL(/juego=pinball/)
  const lobby = page.locator('.arcade-lobby')
  await expect(lobby).toBeVisible()
  await openPosters(page); await expect(lobby.locator('[data-mode]')).toHaveCount(3)  // El After is a draft: only on /test
  await lobby.locator('[data-mode="amazonia"]').click({ force: true })  // Locked: explains what opens it and stays unselected
  await expect(lobby.locator('[data-mode="amazonia"]')).toContainText('EL ANTRO')
  await expect(lobby.locator('[data-mode="amazonia"]')).toHaveAttribute('aria-pressed', 'false')
  await expect(lobby.locator('[data-mode="shango"]')).toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('Escape')
  const game = page.locator('.pinball-game')
  await lobby.getByRole('button', { name: /JUGAR AHORA/ }).first().click()
  await expect(page).toHaveURL(/mesa=antro/)
  await expect(game).toHaveAttribute('data-phase', 'launch')
  await expect(page.locator('.pinball-canvas canvas.pinball-3d')).toBeVisible({ timeout: 45000 })
  const plunger = page.locator('.pinball-plunger')
  await plunger.dispatchEvent('pointerdown'); await page.waitForTimeout(700); await plunger.dispatchEvent('pointerup')
  await expect(game).toHaveAttribute('data-phase', 'playing')
  await expect(page.getByRole('button', { name: 'Flipper izquierdo' })).toBeVisible()
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
  await expect(page.getByRole('button', { name: 'SEGUIR LA SESIÓN' })).toBeVisible()
})

test('Amazonia opens directly when every table is open for testing', async ({ page }) => {
  test.slow() // 3D on software graphics: every frame is slow on a shared runner.
  await init(page)
  await page.goto('/?seccion=arcade&juego=pinball&mesas=todas&mesa=amazonia')
  await expect(page.locator('.pinball-game')).toHaveAttribute('data-table', 'amazonia')
  await page.getByRole('button', { name: 'JUGAR', exact: true }).click()
  await expect(page.locator('.pinball-canvas canvas.pinball-3d')).toBeVisible({ timeout: 45000 })
})
