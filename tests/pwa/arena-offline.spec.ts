import { expect, test } from '@playwright/test'

test('a prepared /test Arena link opens and plays a local duel without a connection', async ({ page, context }) => {
  test.slow()
  await page.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
  await page.goto('/?seccion=tu')
  await expect(page.getByText('ARCADANZ disponible sin conexión', { exact: true })).toBeVisible({ timeout: 20000 })
  await context.setOffline(true)
  await page.goto('/test?seccion=arcade&juego=arena')
  await expect(page.locator('.arena-board')).toHaveAttribute('data-ready', 'true', { timeout: 15000 })
  await page.getByRole('button', { name: 'EMPEZAR DUELO', exact: true }).click()
  await expect(page.locator('.arena-game')).toHaveAttribute('data-phase', 'playing')
  await page.getByRole('button', { name: 'P1 Soltar disco', exact: true }).click()
  // Without a GPU a frame can outlast the fuse: the disc is seen on the floor, or its wave already sent P1 to the stands.
  const game = page.locator('.arena-game')
  await expect.poll(async () => await game.getAttribute('data-bombs') === '1' || await game.getAttribute('data-p1') !== '1,1').toBe(true)
})
