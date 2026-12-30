import { expect, test, type Page } from '@playwright/test'
import { selectReel } from './consoleMenus'
test.use({ hasTouch: true })
test.setTimeout(90_000)
// Real clock and real pointer: opening, turning the record, pausing and leaving. The rules have their own unit tests.
const game = (page: Page) => page.getByRole('application', { name: /^Scratch/ })
test('SCRATCH: you turn the record with your finger, wrong strokes count, and it pauses and goes back to the menu', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => { localStorage.setItem('danz-groove-music-v1', 'practice'); localStorage.setItem('danz-groove-muted', 'true'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
  await page.goto('/?seccion=arcade&juego=groove-ninja'); await selectReel(page, 'Modo de Groove Ninja', 'SCRATCH')
  await page.locator('.arcade-console-menu').getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(game(page)).toBeVisible({ timeout: 20_000 }); await expect(page.locator('.gv-canvas')).toBeVisible()
  await expect(game(page)).toHaveAttribute('data-phase', 'play', { timeout: 20_000 })
  const { width, height } = page.viewportSize()!
  // Back and forth over the plate: sooner or later one stroke meets its mark.
  await page.mouse.move(width * .4, height * .8); await page.mouse.down()
  await expect(async () => {
    await page.mouse.move(width * .62, height * .8, { steps: 3 }); await page.waitForTimeout(130); await page.mouse.move(width * .4, height * .8, { steps: 3 })
    expect(Number(await game(page).getAttribute('data-score'))).toBeGreaterThan(0)
  }).toPass({ timeout: 40_000, intervals: [120] })
  await page.mouse.up()
  // Hands off: the marks escape and the floor empties.
  await expect.poll(async () => Number(await game(page).getAttribute('data-energy')), { timeout: 40_000 }).toBeLessThan(75)
  await page.keyboard.press('Escape'); const pause = page.getByRole('dialog', { name: 'Pausa', exact: true }); await expect(pause).toBeVisible()
  const energy = await game(page).getAttribute('data-energy'); await page.waitForTimeout(700); expect(await game(page).getAttribute('data-energy')).toBe(energy)
  await pause.getByRole('button', { name: 'SALIR AL MENÚ', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Menú de GROOVE NINJA', exact: true })).toBeVisible(); await expect(page.locator('.gv-canvas')).toHaveCount(0)
  expect(errors).toEqual([])
})
