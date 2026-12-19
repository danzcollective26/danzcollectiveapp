import { expect, test } from '@playwright/test'

test('AFTERDANZ: lobby, play a card, end turn and the rival answers', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await page.goto('/?seccion=arcade&juego=afterdanz')
  await page.getByRole('button', { name: /EMPEZAR LA NOCHE/ }).click()
  await expect(page.getByLabel('Afterdanz, partida')).toBeVisible()
  await expect(page.locator('.aw-turn')).toHaveText('TU TURNO')
  const hand = page.locator('.aw-hand .aw-card')
  expect(await hand.count()).toBeGreaterThanOrEqual(4)
  await hand.first().click()
  await page.getByRole('button', { name: /PINCHAR/ }).click()
  await expect(page.locator('.aw-leader.is-mine')).toContainText('vinilos 1')
  await page.getByRole('button', { name: 'FIN DE TURNO' }).click()
  await expect(page.locator('.aw-turn')).toHaveText('TURNO RIVAL')
  await expect(page.locator('.aw-turn')).toHaveText('TU TURNO', { timeout: 20000 })
  expect(errors).toEqual([])
})

test('AFTERDANZ is reachable from /test', async ({ page }) => {
  await page.goto('/test')
  await page.getByRole('button', { name: /PROBAR AFTERDANZ/ }).click()
  await expect(page.getByRole('button', { name: /EMPEZAR LA NOCHE/ })).toBeVisible()
})
