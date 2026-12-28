import { expect, test } from '@playwright/test'
import { openPosters, startMode } from './consoleMenus'

test('MIKE&MONEY opens from the library, plays Madrid with the touch stick and pauses when hidden', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
  await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice').filter({ hasText: 'MIKE&MONEY' }).click()
  await expect(page).toHaveURL(/juego=mike-money/)
  // The shared ARCADANZ lobby: art, the last city and one big start button.
  await expect(page.locator('.arcade-lobby')).toBeVisible()
  await expect(page.locator('.lobby-now')).toContainText('MADRID')
  await page.getByRole('button', { name: 'JUGAR AHORA' }).click()
  const game = page.locator('.mike-game')
  await expect(game).toHaveAttribute('data-phase', 'playing')
  await expect(game).toHaveAttribute('data-city', 'madrid')
  await expect(page.locator('canvas.mike-canvas')).toBeVisible()
  // Drag the floating stick.
  const box = (await page.locator('.mike-stage').boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2, { steps: 4 })
  await expect(page.locator('.mike-stick')).toBeVisible()
  await page.mouse.up()
  await expect(page.locator('.mike-stick')).toHaveCount(0)
  await expect.poll(async () => Number(await game.getAttribute('data-time')), { timeout: 10000 }).toBeGreaterThanOrEqual(2)
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
  await expect(page.getByRole('button', { name: 'SEGUIR', exact: true }).last()).toBeVisible()
  expect(errors).toEqual([])
})

test('Beijing opens once Madrid is clean, and the lobby says so before', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done') })
  await page.goto('/?seccion=arcade&juego=mike-money')
  await openPosters(page); const beijing = page.locator('[data-mode="pekin"]')
  await expect(beijing).toContainText('Limpia MADRID')
  await beijing.click({ force: true }); await expect(page.locator('.lobby-posters')).toBeVisible() // locked: it does not start
  await expect(beijing).toHaveAttribute('aria-pressed', 'false')
  await page.evaluate(() => localStorage.setItem('danz-mike-money-v1', JSON.stringify({ beaten: ['madrid'], best: {} })))
  await page.reload()
  await startMode(page, 'PEKÍN')
  await expect(page.locator('.mike-game')).toHaveAttribute('data-city', 'pekin')
  await expect(page.locator('.mike-game')).toHaveAttribute('data-phase', 'playing')
})

test('the 3D city is the normal look and ARCADE RETRO brings the sprites back', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done') })
  await page.goto('/?seccion=arcade&juego=mike-money')
  const game = page.locator('.mike-game')
  await expect(game).toHaveAttribute('data-look', 'diorama')
  await page.getByRole('button', { name: 'Ajustes', exact: true }).click()
  await page.getByRole('button', { name: 'ASPECTO: DIORAMA 3D' }).click()
  await expect(page.getByRole('button', { name: 'ASPECTO: ARCADE RETRO' })).toBeVisible()
  await page.locator('.lobby-done').click(); await page.getByRole('button', { name: 'JUGAR AHORA' }).click()
  await expect(game).toHaveAttribute('data-look', 'retro')
  await expect.poll(async () => Number(await game.getAttribute('data-time')), { timeout: 10000 }).toBeGreaterThanOrEqual(1)
  await page.reload()
  await expect(game).toHaveAttribute('data-look', 'retro')
})

test('without the 3D models the game still starts, with the sprites', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done') })
  await page.route('**/diorama-v1.bin', route => route.abort())
  await page.goto('/?seccion=arcade&juego=mike-money')
  await page.getByRole('button', { name: 'JUGAR AHORA' }).click()
  await expect(page.locator('.mike-game')).toHaveAttribute('data-look', 'retro')
  await expect.poll(async () => Number(await page.locator('.mike-game').getAttribute('data-time')), { timeout: 10000 }).toBeGreaterThanOrEqual(1)
})
