import { expect, test } from '@playwright/test'

test.use({ hasTouch: true })
test('DROP DEFENSE opens, builds on a pad, runs a wave and pauses when hidden', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
  await page.goto('/test?seccion=arcade&juego=drop-defense')
  const game = page.locator('.drop-game')
  await expect(game).toHaveAttribute('data-phase', 'ready')
  await page.getByRole('button', { name: 'ABRIR PUERTAS', exact: true }).click()
  await expect(game).toHaveAttribute('data-phase', 'build')
  await page.locator('.drop-pad').first().click()
  await expect(game).toHaveAttribute('data-money', '60')
  await expect(page.locator('.drop-pad.is-built')).toHaveCount(1)
  await page.getByRole('button', { name: 'SIGUIENTE OLEADA', exact: true }).click()
  await expect(game).toHaveAttribute('data-phase', 'wave')
  await expect(game).toHaveAttribute('data-wave', '1')
  await expect.poll(() => page.locator('.drop-enemy').count(), { timeout: 8000 }).toBeGreaterThan(0)
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
  await expect(game).toHaveAttribute('data-phase', 'paused')
  await expect(page.getByRole('button', { name: 'SEGUIR LA NOCHE', exact: true })).toBeVisible()
})

test('the library lists DROP DEFENSE and the Yeppo bubble stays out of the board', async ({ page }) => {
  await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice').filter({ hasText: 'DROP DEFENSE' }).click()
  await expect(page.locator('.drop-game')).toBeVisible()
  await expect(page.getByText('HABLA CONMIGO')).toHaveCount(0)
})

test('the ×2 control speeds up the build countdown and can be switched back', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
  await page.goto('/test?seccion=arcade&juego=drop-defense')
  const game = page.locator('.drop-game')
  await page.getByRole('button', { name: 'ABRIR PUERTAS', exact: true }).click()
  const fast = page.getByRole('button', { name: 'Acelerar a doble velocidad' })
  await fast.click()
  await expect(page.getByRole('button', { name: 'Velocidad normal' })).toHaveAttribute('aria-pressed', 'true')
  // The 7 s build phase ends in about 3.5 s at double speed.
  await expect(game).toHaveAttribute('data-phase', 'wave', { timeout: 5500 })
  await page.getByRole('button', { name: 'Velocidad normal' }).click()
  await expect(fast).toHaveAttribute('aria-pressed', 'false')
})
