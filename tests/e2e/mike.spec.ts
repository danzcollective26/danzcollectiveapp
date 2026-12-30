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
  await page.route('**/diorama-v3.bin', route => route.abort())
  await page.goto('/?seccion=arcade&juego=mike-money')
  await page.getByRole('button', { name: 'JUGAR AHORA' }).click()
  await expect(page.locator('.mike-game')).toHaveAttribute('data-look', 'retro')
  await expect.poll(async () => Number(await page.locator('.mike-game').getAttribute('data-time')), { timeout: 10000 }).toBeGreaterThanOrEqual(1)
})

test('the DROP goes off with one thumb on the stick, and the stick keeps going', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'two thumbs need a phone')
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done') })
  await page.route('**/diorama-v3.bin', route => route.abort())
  // Start with the bar full instead of playing a minute to fill it.
  await page.route('**/arcade/mike/engine.ts*', async route => { const r = await route.fetch(), body = (await r.text()).replace(/\bdrop: 0\b/, 'drop: 100'); await route.fulfill({ response: r, body }) })
  await page.goto('/?seccion=arcade&juego=mike-money')
  await page.getByRole('button', { name: 'JUGAR AHORA' }).click()
  const button = page.locator('.mike-drop'), stick = page.locator('.mike-stick')
  await expect(button).toBeEnabled()
  const box = (await page.locator('.mike-stage').boundingBox())!, b = (await button.boundingBox())!
  const thumb = { x: box.x + box.width / 3, y: box.y + box.height * 0.6, id: 1 }, other = { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 2 }
  const cdp = await page.context().newCDPSession(page)
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: typeof thumb[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  await touch('touchStart', [thumb])
  await touch('touchMove', [{ ...thumb, x: thumb.x + 30 }])
  await expect(stick).toBeVisible()
  await touch('touchStart', [{ ...thumb, x: thumb.x + 30 }, other])
  await expect(button).toBeDisabled()
  // Lifting the second thumb only: the first one is still down.
  await touch('touchMove', [{ ...thumb, x: thumb.x + 34 }])
  await expect(stick).toBeVisible()
  await touch('touchEnd', [])
  await expect(stick).toHaveCount(0)
})

test('a slow phone keeps the 3D look, and a lost picture pauses the run and comes back', async ({ page }) => {
  test.setTimeout(60000)
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done') })
  await page.goto('/?seccion=arcade&juego=mike-money')
  await page.getByRole('button', { name: 'JUGAR AHORA' }).click()
  const game = page.locator('.mike-game'), canvas = page.locator('canvas.mike-canvas')
  await expect(canvas).toHaveAttribute('data-quality', /low|light|mid|full/, { timeout: 20000 })
  await expect.poll(async () => Number(await game.getAttribute('data-time')), { timeout: 20000 }).toBeGreaterThanOrEqual(1)
  await page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>('canvas.mike-canvas')!, x = c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!; (window as unknown as { back: () => void }).back = () => x.restoreContext(); x.loseContext() })
  await expect(page.getByText('El móvil ha parado la imagen')).toBeVisible()
  const go = page.getByRole('button', { name: 'SEGUIR', exact: true }).last()
  await expect(go).toBeDisabled()
  await page.evaluate(() => (window as unknown as { back: () => void }).back())
  await expect(go).toBeEnabled(); await expect(page.locator('.mike-look')).toContainText('Calidad gráfica')
  const before = Number(await game.getAttribute('data-time')); await go.click()
  await expect.poll(async () => Number(await game.getAttribute('data-time')), { timeout: 15000 }).toBeGreaterThan(before)
  await expect(game).toHaveAttribute('data-look', 'diorama')
})

test('the Fund has its own door on the cover, and a purchase stays bought', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); if (!localStorage.getItem('danz-mike-money-fondo-v1')) localStorage.setItem('danz-mike-money-fondo-v1', JSON.stringify({ money: 130, perks: {} })) })
  await page.goto('/?seccion=arcade&juego=mike-money')
  await page.locator('.mike-fund-chip').click()
  const shop = page.getByRole('dialog', { name: 'El fondo de Mike' })
  await shop.getByRole('button', { name: /^Chaleco forrado/ }).click()
  await expect(shop.locator('header b')).toHaveText('10 €')
  await shop.getByRole('button', { name: 'VOLVER' }).click()
  await expect(page.locator('.mike-fund-chip')).toContainText('10 €')
  await page.reload(); await expect(page.locator('.mike-fund-chip')).toContainText('10 €')
})

test('a card says what changes and shows the team; losing shows the fall first and then what is missing', async ({ page }) => {
  test.setTimeout(60000)
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done') })
  await page.route('**/diorama-v3.bin', route => route.abort())
  // A first card at once, every card about the bills, and one blow from losing after it.
  await page.route('**/arcade/mike/engine.ts*', async route => {
    const r = await route.fetch(), body = (await r.text()).replace(/\bxpNext: 8\b/, 'xpNext: 1').replace(/\bhp: life\b/, 'hp: 4').replace(/\bspawnAcc: 6\b/, 'spawnAcc: 40')
    await route.fulfill({ response: r, body })
  })
  await page.goto('/?seccion=arcade&juego=mike-money')
  await page.getByRole('button', { name: 'JUGAR AHORA' }).click()
  const game = page.locator('.mike-game')
  await expect(page.locator('.mike-choice').first()).toBeVisible({ timeout: 20000 })
  await expect(page.locator('.mike-choice .mike-gains').first()).toContainText(/\d/)
  await expect(page.getByRole('region', { name: 'TU EQUIPO' }).getByRole('listitem', { name: 'Fajo de billetes, nivel 1 de 5' })).toBeVisible()
  // Other cards, twice per run and never the same three.
  const names = () => page.locator('.mike-choice strong').allTextContents(), first = await names()
  await page.waitForTimeout(400); await page.getByRole('button', { name: 'OTRAS CARTAS quedan 2' }).click()
  await expect(page.locator('.mike-reroll')).toContainText('queda 1'); expect((await names()).filter(n => first.includes(n))).toEqual([])
  await page.waitForTimeout(400); await page.locator('.mike-reroll').click(); await expect(page.locator('.mike-reroll')).toHaveCount(0)
  for (let i = 0; i < 40 && await game.getAttribute('data-phase') !== 'lost'; i++) { await page.keyboard.press('1'); await page.waitForTimeout(500) }
  await expect(game).toHaveAttribute('data-phase', 'lost')
  await expect(page.locator('.mike-goal')).toContainText(/Te faltan \d+ € para «Cartera magnética»/)
  await page.locator('.mike-goal').click(); await expect(page.locator('.mike-fund')).toBeVisible()
  await page.getByRole('button', { name: 'OTRA VEZ' }).click(); await expect(game).toHaveAttribute('data-phase', /playing|levelup/)
})

test('after a win Mike dances before the result, and Back asks before leaving a run', async ({ page }) => {
  test.setTimeout(60000)
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done') })
  await page.route('**/diorama-v3.bin', route => route.abort())
  // The run is won three seconds in.
  await page.route('**/arcade/mike/engine.ts*', async route => {
    const r = await route.fetch(), body = (await r.text()).replace(/\bwinAt: 0\b/, 'winAt: 3')
    await route.fulfill({ response: r, body })
  })
  await page.goto('/?seccion=arcade&juego=mike-money')
  await page.getByRole('button', { name: 'JUGAR AHORA' }).click()
  const game = page.locator('.mike-game')
  await expect.poll(async () => Number(await game.getAttribute('data-time')), { timeout: 20000 }).toBeGreaterThanOrEqual(1)
  await page.goBack(); await expect(page.getByRole('heading', { name: 'EN PAUSA.' })).toBeVisible()
  await page.goBack(); await expect(page.getByRole('button', { name: /¿SEGURO\?/ })).toBeVisible()
  await expect(game).toHaveAttribute('data-phase', 'playing')
  await page.getByRole('button', { name: 'SEGUIR', exact: true }).last().click()
  // The city is already saved while he dances, and the result comes by itself.
  await expect.poll(() => page.evaluate(() => localStorage.getItem('danz-mike-money-v1') ?? ''), { timeout: 15000 }).toContain('"beaten":["madrid"]')
  await expect(game).toHaveAttribute('data-phase', 'playing')
  await expect(page.getByRole('heading', { name: '¡MADRID LIMPIA!' })).toBeVisible({ timeout: 10000 })
  // The city can now be played with more JALEO, from here and from the cover; that level keeps no record.
  const best = await page.evaluate(() => JSON.parse(localStorage.getItem('danz-mike-money-v1')!).best.madrid)
  await page.getByRole('button', { name: 'MÁS JALEO: MÁS GENTE' }).click(); await expect(game).toHaveAttribute('data-phase', 'playing')
  await expect(page.getByRole('heading', { name: '¡MADRID LIMPIA!' })).toBeVisible({ timeout: 30000 })
  await expect(page.locator('.mike-kicker')).toContainText('JALEO 2'); await expect(page.locator('.mike-record')).toHaveCount(0)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('danz-mike-money-v1')!).best.madrid)).toEqual(best)
  await expect(page.getByRole('button', { name: 'MÁS JALEO: CON PRISA' })).toBeVisible()
  await page.getByRole('button', { name: 'SALIR AL MENÚ' }).click()
  const chip = page.locator('.mike-fund-chip.is-heat'); await expect(chip).toContainText('Más gente')
  await chip.click(); await expect(chip).toContainText('Con prisa'); await chip.click(); await expect(chip).toContainText('Normal')
})
