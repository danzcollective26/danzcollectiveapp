import { expect, test } from '@playwright/test'

test('OPERACIÓN BAFLE: del menú a la calle, con mandos táctiles, pausa y salida', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.goto('/?seccion=arcade&juego=operacion-bafle')
  const lobby = page.getByRole('dialog', { name: 'Menú de OPERACIÓN BAFLE' }); await expect(lobby).toBeVisible()
  await lobby.getByRole('button', { name: 'A LA CALLE' }).click()
  const game = page.getByRole('application', { name: 'Operación Bafle' }); await expect(game.locator('canvas')).toBeVisible()
  // Hold FUEGO: records fly and the first neighbours end up dancing.
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(1200); await page.keyboard.up('ArrowRight')
  const fire = game.getByRole('button', { name: 'FUEGO' }); await fire.dispatchEvent('pointerdown', { pointerId: 1, isPrimary: true, bubbles: true })
  await expect.poll(async () => Number(await game.getAttribute('data-score')), { timeout: 20_000 }).toBeGreaterThan(0)
  await fire.dispatchEvent('pointerup', { pointerId: 1, bubbles: true })
  await game.getByRole('button', { name: 'Pausa' }).click()
  const pause = page.getByRole('dialog', { name: 'Pausa' }); await pause.getByRole('button', { name: 'ASPECTO: CARTEL' }).click(); await expect(game).toHaveClass(/look-grabado/)
  await pause.getByRole('button', { name: 'SALIR AL MENÚ' }).click(); await expect(lobby).toBeVisible()
  await lobby.getByRole('button', { name: 'Volver a la biblioteca ARCADANZ' }).click(); await expect(page.getByRole('group', { name: 'Elegir juego de ARCADANZ' })).toBeVisible()
  expect(errors).toEqual([])
})
