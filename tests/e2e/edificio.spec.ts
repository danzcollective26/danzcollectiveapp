import { expect, test } from '@playwright/test'

const URL_NEW = '/?seccion=arcade&juego=idle-edificio'
const seed = (levels: number[], more: Record<string, unknown> = {}) => JSON.stringify({ v: 1, loops: 500, tour: 0, earned: 0, hype: 0, time: 0, stock: [], savedAt: Date.now(), levels, ...more })

test('the building opens, upgrades, grows a floor and keeps its own save', async ({ page }) => {
  test.slow()
  // Without the slow sway of the camera the buttons stand still, so every click has to land on them.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(raw => { if (!localStorage.getItem('danz-idle-edificio-v1')) localStorage.setItem('danz-idle-edificio-v1', raw) }, seed([1, 3, 0, 0, 0, 0, 0]))
  await page.goto(URL_NEW)
  await expect(page.getByRole('button', { name: /^Construir Moda/ })).toBeEnabled({ timeout: 60_000 })
  await expect(page.locator('.ed-view canvas')).toBeVisible()
  await page.getByRole('button', { name: /^Construir Moda/ }).click()
  // The banner lasts under three seconds, less than a slow machine takes to look: check what stays.
  await expect(page.getByRole('button', { name: /^Mejorar Moda por/, includeHidden: true })).toBeAttached()
  await page.getByRole('button', { name: /^Mejorar Música por/ }).click()
  await page.getByRole('button', { name: /Edificio$/ }).click()
  const panel = page.getByRole('dialog')
  await expect(panel.getByRole('button', { name: /^Moda/ })).toBeEnabled(); await expect(panel.getByRole('button', { name: /^Vídeo/ })).toBeDisabled()
  await panel.getByRole('button', { name: /^Moda/ }).click()
  await expect(page.getByRole('region', { name: 'Moda' })).toBeVisible()
  await page.getByRole('button', { name: 'Ver todo el edificio' }).click()
  for (const name of ['Salir del juego', 'Poner música']) { const box = await page.getByRole('button', { name }).boundingBox(); expect(box!.width).toBeGreaterThanOrEqual(44); expect(box!.height).toBeGreaterThanOrEqual(44) }
  await page.getByRole('button', { name: 'Salir del juego' }).click()
  await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('danz-idle-edificio-v1')!) as { levels: number[] })
  expect(saved.levels.slice(0, 4)).toEqual([1, 4, 1, 0]); expect(errors).toEqual([])
})

test('the money made while away is handed over once', async ({ page }) => {
  test.slow()
  await page.addInitScript(raw => { if (!localStorage.getItem('danz-idle-edificio-v1')) localStorage.setItem('danz-idle-edificio-v1', raw) }, seed([5, 5, 0, 0, 0, 0, 0], { savedAt: Date.now() - 7_200_000 }))
  await page.goto(URL_NEW)
  await page.getByRole('button', { name: 'Cobrar' }).click({ timeout: 60_000 })
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.ed-money strong')).toContainText('K')
})
