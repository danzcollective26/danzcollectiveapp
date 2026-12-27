import { expect, test } from '@playwright/test'

test('OPERACIÓN BAFLE: del menú a la calle, con mandos táctiles, pausa y salida', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.goto('/?seccion=arcade&juego=operacion-bafle')
  const lobby = page.getByRole('dialog', { name: 'Menú de OPERACIÓN BAFLE' }); await expect(lobby).toBeVisible()
  await expect(lobby.getByText('1 · LA CALLE').first()).toBeVisible(); await lobby.getByRole('button', { name: 'JUGAR AHORA' }).click()
  const game = page.getByRole('application', { name: 'Operación Bafle' }); await expect(game.locator('canvas')).toBeVisible()
  // Hold FUEGO: records fly and the first neighbours end up dancing.
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(1200); await page.keyboard.up('ArrowRight')
  const fire = game.getByRole('button', { name: 'FUEGO' }); await fire.dispatchEvent('pointerdown', { pointerId: 1, isPrimary: true, bubbles: true })
  await expect.poll(async () => Number(await game.getAttribute('data-score')), { timeout: 20_000 }).toBeGreaterThan(0)
  await fire.dispatchEvent('pointerup', { pointerId: 1, bubbles: true })
  await game.getByRole('button', { name: 'Pausa' }).click()
  const pause = page.getByRole('dialog', { name: 'Pausa' }); await pause.getByRole('button', { name: 'ASPECTO: 3D' }).click(); await expect(game).toHaveClass(/look-pixel/)
  await pause.getByRole('button', { name: 'SALIR AL MENÚ' }).click(); await expect(lobby).toBeVisible()
  await lobby.getByRole('button', { name: 'Volver a la biblioteca ARCADANZ' }).click(); await expect(page.getByRole('group', { name: 'Elegir juego de ARCADANZ' })).toBeVisible()
  expect(errors).toEqual([])
})

test('OPERACIÓN BAFLE: la misión del metro se elige en el menú y arranca', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.goto('/?seccion=arcade&juego=operacion-bafle')
  const lobby = page.getByRole('dialog', { name: 'Menú de OPERACIÓN BAFLE' }); await lobby.getByRole('button', { name: /2 · EL METRO/ }).click()
  await lobby.getByRole('button', { name: 'JUGAR AHORA' }).click()
  const game = page.getByRole('application', { name: 'Operación Bafle' }); await expect(game.locator('canvas')).toBeVisible()
  await expect(game).toHaveAttribute('data-mission', 'metro')
  await page.keyboard.down('ArrowRight'); await page.keyboard.down('j')
  await expect.poll(async () => Number(await game.getAttribute('data-score')), { timeout: 20_000 }).toBeGreaterThan(0)
  // The phone's Back pauses first, then returns to the game's menu.
  await page.keyboard.up('ArrowRight'); await page.keyboard.up('j')
  await page.goBack(); await expect(page.getByRole('dialog', { name: 'Pausa' })).toBeVisible()
  // The game re-arms Back in the next task; a busy renderer can delay it past the dialog.
  await expect.poll(() => page.evaluate(() => Boolean(window.history.state?.danzStep))).toBe(true)
  await page.goBack(); await expect(lobby).toBeVisible()
  expect(errors).toEqual([])
})

for (const [id, name] of [['garaje', '3 · EL GARAJE'], ['azotea', '4 · LA AZOTEA']] as const) test(`OPERACIÓN BAFLE: la misión ${name} arranca, se juega y conserva el récord antiguo`, async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => { if (!localStorage.getItem('danz-bafle-v3')) localStorage.setItem('danz-bafle-v3', JSON.stringify({ best: 12340, medal: 'PLATA', music: false })) })
  await page.goto('/?seccion=arcade&juego=operacion-bafle')
  const lobby = page.getByRole('dialog', { name: 'Menú de OPERACIÓN BAFLE' }); await expect(lobby.getByText(/RÉCORD 12.340/)).toBeVisible()
  const mission = lobby.getByRole('button', { name: new RegExp(name) }); await expect(mission).toBeInViewport(); await mission.click()
  await lobby.getByRole('button', { name: 'JUGAR AHORA' }).click()
  const game = page.getByRole('application', { name: 'Operación Bafle' }); await expect(game.locator('canvas')).toBeVisible(); await expect(game).toHaveAttribute('data-mission', id)
  await page.keyboard.down('ArrowRight'); await page.keyboard.down('j')
  await expect.poll(async () => Number(await game.getAttribute('data-score')), { timeout: 20_000 }).toBeGreaterThan(0)
  await page.keyboard.up('ArrowRight'); await page.keyboard.up('j'); expect(errors).toEqual([])
})

test('OPERACIÓN BAFLE: se abre desde la biblioteca y al salir vuelve a ella', async ({ page }) => {
  await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice-bafle').click()
  const lobby = page.getByRole('dialog', { name: 'Menú de OPERACIÓN BAFLE' }); await expect(lobby).toBeVisible()
  await lobby.getByRole('button', { name: 'Volver a la biblioteca ARCADANZ' }).click()
  await expect(page.locator('.arcade-choice-bafle')).toBeVisible()
})
