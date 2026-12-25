import { expect, test } from '@playwright/test'
import { menuTab, selectReel } from './consoleMenus'
test.use({ hasTouch: true })
test.beforeEach(async ({ page }) => {
  test.slow() // 3D on software graphics: every frame is slow on a shared runner.
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); sessionStorage.setItem('danz-yeppo-visit-peek-v1', 'done') })
})

test('la vista previa enseña la pista de Arena y el mapa de Persecución que se eligen', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message))
  await page.goto('/test?seccion=arcade&juego=collecta')
  await selectReel(page, 'Modo de DANZ Collecta', 'ARENA'); await menuTab(page, 'PISTA')
  const preview = page.locator('.collecta-preview')
  await expect(preview).toHaveAttribute('data-ready', 'true', { timeout: 20_000 })
  for (const id of ['almacen', 'escenario']) {
    await page.locator(`[data-choice="${id}"]`).dispatchEvent('click')
    await expect(preview).toHaveAttribute('data-track', id)
  }
  await expect(preview).toContainText('ESCENARIO')
  await selectReel(page, 'Modo de DANZ Collecta', 'PERSECUCIÓN'); await menuTab(page, 'MAPA')
  await page.locator('[data-choice="ropero"]').dispatchEvent('click')
  await expect(preview).toHaveAttribute('data-track', 'ropero')
  await expect(preview).toHaveAttribute('data-ready', 'true', { timeout: 20_000 })
  await expect(preview.locator('canvas')).toHaveCount(1)
  // The drawing goes away with the menu: a match never shares the graphics with it.
  await menuTab(page, 'JUGAR')
  await expect(preview).toHaveCount(0)
  expect(errors).toEqual([])
})

test('la vista previa deja sitio para elegir en apaisado y no sale en arcade retro', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/test?seccion=arcade&juego=collecta')
  await selectReel(page, 'Modo de DANZ Collecta', 'ARENA'); await menuTab(page, 'PISTA')
  const preview = page.locator('.collecta-preview')
  await expect(preview).toBeVisible()
  expect((await preview.boundingBox())!.height).toBeLessThanOrEqual(110)
  await page.evaluate(() => localStorage.setItem('danz-collecta-style-v1', 'retro')); await page.reload()
  await selectReel(page, 'Modo de DANZ Collecta', 'ARENA'); await menuTab(page, 'PISTA')
  await expect(page.locator('[data-choice="almacen"]')).toBeAttached()
  await expect(preview).toHaveCount(0)
})
