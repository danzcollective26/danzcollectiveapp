import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); sessionStorage.setItem('danz-yeppo-visit-peek-v1', 'done'); if (!location.search.includes('tutorial=1')) localStorage.setItem('danz-nnc-tutorial-v1', '1') } catch { /* optional */ }
  })
})

async function openDoor(page: Page) {
  await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice').filter({ hasText: 'NOMENOCONESO' }).click()
  await expect(page).toHaveURL(/juego=nomenoconeso/)
  await expect(page.getByRole('heading', { name: 'NOMENOCONESO', exact: true })).toBeVisible()
}

test('NomeNoConEso opens from the library: room map, QR scan, frisk, decisions and pause', async ({ page }) => {
  await openDoor(page)
  await page.getByRole('button', { name: 'ABRIR LA PUERTA →' }).click()
  await expect(page.getByRole('img', { name: /Plano de la sala: \d+ personas dentro/ })).toBeVisible()
  await expect(page.getByRole('list', { name: /Cola:/ })).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: /PASO|OJO|ESPERA/ }).first()).toBeVisible()
  await expect(page.getByText(/COLA · \d+ esperando/)).toBeVisible()
  await page.getByRole('button', { name: '📱 ESCANEAR QR' }).click()
  const reader = page.getByRole('dialog', { name: 'Lector de QR' })
  await expect(reader).toBeVisible()
  await expect(reader.locator('.nnc-pass')).toBeVisible({ timeout: 3000 })
  // The pass closes by itself after a moment; tap only if it is still open.
  await reader.getByRole('button', { name: 'VOLVER A LA PUERTA' }).click({ timeout: 2000 }).catch(() => {})
  await expect(reader).toHaveCount(0, { timeout: 5000 })
  await expect(page.locator('.nnc-stamp')).toBeVisible()
  await page.getByRole('button', { name: '✅ PASA', exact: true }).click()
  await page.getByRole('button', { name: '✋ CACHEAR' }).click()
  const frisk = page.getByRole('dialog', { name: 'Cacheo' })
  await expect(frisk).toBeVisible()
  await frisk.getByRole('button', { name: 'Chaqueta' }).click()
  await frisk.getByRole('button', { name: 'TERMINAR CACHEO' }).click()
  await expect(frisk).toHaveCount(0)
  await page.getByRole('button', { name: '🚫 FUERA', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: /^[✓✗]/ })).toBeVisible()
  await page.getByRole('button', { name: 'PAUSA', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'PAUSA DE PUERTA' })).toBeVisible()
  await page.getByRole('button', { name: 'VOLVER A LA PUERTA' }).click()
  await page.getByRole('button', { name: 'Volver a ARCADANZ' }).click()
  await expect(page.getByRole('group', { name: 'Elegir juego de ARCADANZ' })).toBeVisible()
})

test('a full night ends with stats and keeps a local record', async ({ page }) => {
  test.setTimeout(90_000)
  await page.clock.install()
  await openDoor(page)
  await page.getByRole('button', { name: 'ABRIR LA PUERTA →' }).click()
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: '🚫 FUERA', exact: true }).click()
  const end = page.getByRole('dialog', { name: 'Fin de la noche' })
  // Advance the simulated clock in steps: slower emulated devices render fewer frames per step.
  for (let i = 0; i < 12 && !(await end.isVisible()); i++) await page.clock.runFor(15_000)
  await expect(end).toBeVisible()
  await expect(end).toContainText(/QR falsos pillados/)
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('danz-collecta-nomenoconeso-v1') ?? 'null'))
  expect(saved?.schemaVersion).toBe(1)
  expect(typeof saved?.bestScoreByNight?.['noche-01-ensayo']).toBe('number')
  expect(saved?.pointsIntent?.claim).toBe(false)
})

test('Collecta keeps its three modes', async ({ page }) => {
  await page.goto('/?seccion=arcade&juego=collecta')
  await expect(page.getByRole('button', { name: 'Seleccionar NOMENOCONESO' })).toHaveCount(0)
})

test('first visit shows a three-step tutorial; the ? button reopens it', async ({ page }) => {
  await page.goto('/?seccion=arcade&juego=nomenoconeso&tutorial=1')
  const tut = page.getByRole('dialog', { name: 'Cómo se juega' })
  await expect(tut).toContainText('TÚ LLEVAS LA PUERTA')
  await tut.getByRole('button', { name: 'SIGUIENTE →' }).click()
  await tut.getByRole('button', { name: 'SIGUIENTE →' }).click()
  await tut.getByRole('button', { name: '¡ENTENDIDO!' }).click()
  await expect(tut).toHaveCount(0)
  await page.getByRole('button', { name: 'ABRIR LA PUERTA →' }).click()
  await expect(page.getByLabel('Lo que sabes de esta persona')).toBeVisible()
  await page.getByRole('button', { name: 'Cómo se juega' }).click()
  await expect(page.getByRole('dialog', { name: 'Cómo se juega' })).toBeVisible()
})
