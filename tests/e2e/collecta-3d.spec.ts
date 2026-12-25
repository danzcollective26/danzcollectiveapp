import { expect, test, type Page } from '@playwright/test'
import { collectaMode, menuTab } from './consoleMenus'

async function open(page: Page, game: string) {
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); sessionStorage.setItem('danz-yeppo-visit-peek-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new Error('no fullscreen')) })
  await page.goto(`/test?seccion=arcade&juego=${game}`)
  await expect(page.locator('[data-ready=true]')).toBeVisible({ timeout: 20_000 })
}

test('en vertical la pista se gira, llena el hueco y el mando sigue la vista', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page, 'arena-solo')
  const game = page.locator('.arena-game')
  await expect(game).toHaveAttribute('data-turned', 'true')
  const canvas = (await page.locator('.arena-board canvas').boundingBox())!
  expect(canvas.width).toBeGreaterThan(370); expect(canvas.height).toBeGreaterThan(500)
  await page.getByRole('button', { name: /^EMPEZAR/ }).click()
  // Up on the pad climbs the turned board: +x on the map.
  await page.keyboard.down('w')
  await expect.poll(async () => Number((await game.getAttribute('data-p1'))!.split(',')[0])).toBeGreaterThan(1)
  await page.keyboard.up('w')
})

test('en apaisado la pista no se gira', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await open(page, 'arena-solo')
  await expect(page.locator('.arena-game')).not.toHaveAttribute('data-turned', 'true')
})

for (const [game, board] of [['arena', '.arena-board'], ['pilla-pilla', '.chase-board']] as const) test(`${game}: si el 3D pierde la gráfica, sigue en 2D`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page, game)
  const root = page.locator(`section:has(${board})[data-phase]`).first()
  await expect(root).toHaveAttribute('data-turned', 'true')
  await page.locator(`${board} canvas`).evaluate(c => { (c as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext() })
  await expect(root).not.toHaveAttribute('data-turned', 'true', { timeout: 15_000 })
  await expect(page.locator(`${board} canvas`)).toHaveCount(1)
  await page.getByRole('button', { name: /^EMPEZAR/ }).click()
  await expect(root).toHaveAttribute('data-phase', 'playing')
  await expect.poll(async () => Number(await root.getAttribute('data-elapsed'))).toBeGreaterThan(0)
})

test('arcade retro se elige en Ajustes, se recuerda y deja la pista plana', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); sessionStorage.setItem('danz-yeppo-visit-peek-v1', 'done') })
  await page.goto('/test?seccion=arcade&juego=collecta')
  await collectaMode(page, 'YO', 'CONTRA LA MÁQUINA'); await menuTab(page, 'LOOK')
  await expect(page.locator('.collecta-cast canvas')).toBeVisible({ timeout: 15_000 })
  await menuTab(page, 'MANDOS'); await page.getByRole('button', { name: 'ARCADE RETRO', exact: true }).click(); await menuTab(page, 'LOOK')
  await expect(page.locator('.collecta-cast')).toHaveCount(0)
  await open(page, 'arena-solo')
  await expect(page.locator('.arena-game')).not.toHaveAttribute('data-turned', 'true')
  await expect(page.locator('.collecta-cast')).toHaveCount(0)
})

test('la ficha de partida enseña a los dos personajes en 3D', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page, 'arena')
  await expect(page.locator('.collecta-cast canvas')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('button', { name: /^EMPEZAR/ })).toBeInViewport()
})

test('noche de jefe: entra con su nombre, el reloj espera y su truco avisa antes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => { localStorage.setItem('danz-collecta-campaign-v1', JSON.stringify({ '1-1': 1, '1-2': 1, '1-3': 1 })); localStorage.setItem('danz-arcade-lobby-collecta-v1', 'campaign'); localStorage.setItem('danz-yeppo-welcome-v1', 'done'); sessionStorage.setItem('danz-yeppo-visit-peek-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new Error('no fullscreen')) })
  await page.goto('/test?seccion=arcade&juego=collecta')
  await collectaMode(page, 'YO', 'TURNO DE NOCHE')
  await page.locator('.collecta-campaign button[data-boss]').first().click()
  await page.getByRole('button', { name: /NOCHE|TURNO|JUGAR/ }).last().click()
  const game = page.locator('.arena-game')
  await expect(game).toHaveAttribute('data-boss', 'paco', { timeout: 20_000 })
  await expect(page.locator('[data-ready=true]')).toBeVisible({ timeout: 20_000 })
  // The clock is read in the page when the name comes up: asking from outside arrives late on a slow runner.
  await game.evaluate(el => { const look = new MutationObserver(() => { if (!document.querySelector('.mode-stinger')?.textContent?.includes('PACO EL DE LA PUERTA')) return; document.body.dataset.introClock = el.getAttribute('data-elapsed')!; look.disconnect() }); look.observe(document.body, { subtree: true, childList: true, characterData: true }) })
  await page.getByRole('button', { name: /^EMPEZAR/ }).click()
  await expect(page.locator('body')).toHaveAttribute('data-intro-clock', /^\d+$/)
  expect(Number(await page.locator('body').getAttribute('data-intro-clock'))).toBeLessThan(400)
  await expect(page.locator('.arena-p1 header')).toContainText('CONTROL')
  await expect.poll(async () => Number(await game.getAttribute('data-elapsed')), { timeout: 15_000 }).toBeGreaterThan(300)
})

test('la última caída se repite y se puede saltar', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => localStorage.setItem('danz-collecta-prefs-v1', JSON.stringify({ rules: { stage: 'club', wins: 3, roundMs: 60000, suddenDeath: true, revenge: false, powerups: 'all' }, botLevel: 'normal' })))
  await open(page, 'arena')
  await page.getByRole('button', { name: /^EMPEZAR/ }).click()
  await page.keyboard.press('f')
  await expect(page.locator('.arena-game')).toHaveAttribute('data-phase', 'round-over', { timeout: 20_000 })
  // The replay is short and frames are slow without a GPU: press at once instead of waiting for a still button.
  await page.getByRole('button', { name: /SALTAR/ }).dispatchEvent('click')
  await expect(page.getByRole('button', { name: /SIGUIENTE RONDA/ })).toBeVisible()
  await expect(page.locator('.arena-replay')).toHaveCount(0)
})
