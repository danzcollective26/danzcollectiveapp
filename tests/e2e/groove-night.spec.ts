import { expect, test, type Page } from '@playwright/test'
import { selectReel } from './consoleMenus'
test.use({ hasTouch: true })
test.setTimeout(90_000)
// Real clock and real pointer: this covers opening, cutting, pausing and leaving. The rules have their own unit tests.
async function open(page: Page) {
  await page.addInitScript(() => { localStorage.setItem('danz-groove-music-v1', 'practice'); localStorage.setItem('danz-groove-muted', 'true'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
  await page.goto('/?seccion=arcade&juego=groove-ninja')
  await expect(page.getByRole('dialog', { name: 'Menú de GROOVE NINJA', exact: true })).toBeVisible()
}
const game = (page: Page) => page.getByRole('application', { name: /^Vinyl Cut/ })

test('VINYL CUT in 3D is the main mode: it opens, cuts, pauses and goes back to the menu', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await open(page); const menu = page.locator('.arcade-console-menu')
  await expect(menu).toContainText('VINYL CUT'); await menu.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(game(page)).toBeVisible({ timeout: 20_000 }); await expect(page.locator('.gv-canvas')).toBeVisible()
  await expect(game(page)).toHaveAttribute('data-phase', 'play', { timeout: 20_000 })
  const { width, height } = page.viewportSize()!
  // Sweep the middle of the screen until a record is cut.
  await expect(async () => {
    for (const y of [.35, .5, .65]) { await page.mouse.move(width * .08, height * y); await page.mouse.down(); await page.mouse.move(width * .92, height * (y + .05), { steps: 6 }); await page.mouse.up() }
    expect(Number(await game(page).getAttribute('data-score'))).toBeGreaterThan(0)
  }).toPass({ timeout: 40_000, intervals: [150] })
  await page.keyboard.press('Escape'); const pause = page.getByRole('dialog', { name: 'Pausa', exact: true }); await expect(pause).toBeVisible()
  const score = await game(page).getAttribute('data-score'); await page.waitForTimeout(700); expect(await game(page).getAttribute('data-score')).toBe(score)
  // The same settings as in the menu, and they stay saved.
  await pause.getByRole('button', { name: 'AJUSTES', exact: true }).click(); const tuning = page.getByRole('dialog', { name: 'Ajustes', exact: true })
  await tuning.getByRole('button', { name: 'EFECTOS SUAVES', exact: true }).click(); await expect(game(page)).toHaveAttribute('data-calm', 'true')
  await tuning.getByRole('button', { name: 'VIBRACIÓN', exact: true }).click()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('danz-groove-visuals-v1')!))).toMatchObject({ effects: 'lite', vibration: false })
  await tuning.getByRole('slider', { name: 'Volumen: música' }).fill('30'); await tuning.getByRole('slider', { name: 'Volumen: efectos' }).press('ArrowLeft')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('danz-groove-visuals-v1')!))).toMatchObject({ music: 30, sounds: 90 })
  await tuning.getByRole('button', { name: 'LISTO', exact: true }).click()
  await pause.getByRole('button', { name: 'SEGUIR', exact: true }).click(); await expect(pause).toHaveCount(0)
  await page.getByRole('button', { name: 'Pausar', exact: true }).click()
  await page.getByRole('button', { name: 'SALIR AL MENÚ', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Menú de GROOVE NINJA', exact: true })).toBeVisible(); await expect(page.locator('.gv-canvas')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('the previous Vinyl Cut is still there as ARCADE RETRO', async ({ page }) => {
  await open(page); await selectReel(page, 'Modo de Groove Ninja', 'RETRO')
  await page.locator('.arcade-console-menu').getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(page.locator('.gn-panel')).toHaveAttribute('data-status', 'playing', { timeout: 15_000 }); await expect(page.locator('.gn-panel')).toHaveAttribute('data-mode', 'cut')
})

test('ARCADE RETRO keeps its records round on an upright phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await open(page); await selectReel(page, 'Modo de Groove Ninja', 'RETRO')
  await page.locator('.arcade-console-menu').getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(page.locator('.gn-panel')).toHaveAttribute('data-status', 'playing', { timeout: 15_000 })
  const ratio = await page.locator('.gn-board .gn-lives circle').first().evaluate(el => { const r = el.getBoundingClientRect(); return r.width / r.height })
  expect(Math.abs(ratio - 1)).toBeLessThan(.06)
})

test('the night of today opens from its poster and from Retos de hoy; the hard one waits for a win', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('danz-groove-music-v1', 'practice'))
  await open(page); const menu = page.locator('.arcade-console-menu')
  await menu.getByRole('button', { name: 'CAMBIAR' }).click()
  await expect(page.getByRole('button', { name: /NOCHE DIFÍCIL/ })).toContainText('Cierra una noche')
  await page.getByRole('button', { name: /NOCHE DE HOY/ }).click()
  await expect(game(page)).toBeVisible({ timeout: 20_000 }); await expect(game(page)).toContainText('HOY 1/6')
  await page.goto('/?seccion=arcade&juego=groove-ninja&reto=hoy')
  await expect(page.locator('.arcade-console-menu')).toContainText('NOCHE DE HOY')
})
