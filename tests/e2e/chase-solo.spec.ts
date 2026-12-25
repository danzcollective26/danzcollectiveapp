import { expect, test } from '@playwright/test'
import { menuTab, selectReel } from './consoleMenus'
test.use({ hasTouch: true })

test('Persecución contra la máquina: se elige en el menú, un solo mando y el rival se mueve solo', async ({ page }, testInfo) => {
  test.slow() // 3D on software graphics: every frame is slow on a shared runner.
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); sessionStorage.setItem('danz-yeppo-visit-peek-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new Error('no fullscreen')) })
  await page.goto('/test?seccion=arcade&juego=collecta')
  await selectReel(page, 'Modo de DANZ Collecta', 'PERSECUCIÓN')
  await menuTab(page, 'MAPA')
  const rival = page.getByRole('button', { name: 'MÁQUINA · ENCARGADO', exact: true })
  await rival.click(); await expect(rival).toHaveAttribute('aria-pressed', 'true')
  await menuTab(page, 'MANDOS')
  await expect(page.getByRole('group', { name: 'Mando P2', exact: true })).toHaveCount(0)
  await menuTab(page, 'JUGAR')
  await page.getByRole('button', { name: 'JUGAR PERSECUCIÓN', exact: true }).click()
  await expect(page.locator('.chase-board')).toHaveAttribute('data-ready', 'true', { timeout: 20_000 })
  const game = page.locator('.chase-game')
  await expect(game).toHaveAttribute('data-opponent', 'normal')
  for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }, { width: 844, height: 390 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(size)
    await expect(page.locator('.chase-controller')).toHaveCount(1)
    await expect(page.locator('.chase-controller .versus-face')).toHaveCSS('transform', /matrix\(1, 0, 0, 1,/)
    const board = (await page.locator('.chase-board').boundingBox())!, pad = (await page.locator('.chase-controller').boundingBox())!
    expect(size.width > size.height ? pad.x + pad.width <= board.x : pad.y >= board.y + board.height).toBe(true)
    for (const button of await page.locator('.chase-controller button').all()) {
      const r = (await button.boundingBox())!
      expect(r.width).toBeGreaterThanOrEqual(44); expect(r.height).toBeGreaterThanOrEqual(44)
      expect(r.x).toBeGreaterThanOrEqual(0); expect(r.x + r.width).toBeLessThanOrEqual(size.width); expect(r.y + r.height).toBeLessThanOrEqual(size.height)
    }
  }
  await page.getByRole('button', { name: 'EMPEZAR PERSECUCIÓN', exact: true }).click()
  await expect(game).toHaveAttribute('data-phase', 'playing')
  const before = await game.getAttribute('data-p2')
  await page.keyboard.press('l')
  await expect.poll(() => game.getAttribute('data-p2')).not.toBe(before)
  // The arrow keys also move P1 when nobody else plays; up climbs the turned board.
  const x = async () => Number((await game.getAttribute('data-p1'))!.split(',')[0]), from = await x()
  await page.keyboard.down('ArrowUp'); await expect.poll(x).toBeGreaterThan(from + 20); await page.keyboard.up('ArrowUp')
  await expect(page.getByLabel('Segundos con la factura del jugador 1')).not.toHaveText('0s')
  await testInfo.attach('Persecución contra la máquina', { body: await page.screenshot(), contentType: 'image/png' })
})
