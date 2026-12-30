import { expect, test } from '@playwright/test'
import { openPosters } from './consoleMenus'

const init = async (page: import('@playwright/test').Page) => page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })

test('TwoHandsJokano opens from the library on El Antro, launches a ball and pauses when hidden', async ({ page }) => {
  test.slow() // 3D on software graphics: every frame is slow on a shared runner.
  await init(page)
  await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice').filter({ hasText: 'TwoHandsJokano' }).click()
  await expect(page).toHaveURL(/juego=pinball/)
  const lobby = page.locator('.arcade-lobby')
  await expect(lobby).toBeVisible()
  await openPosters(page); await expect(lobby.locator('[data-mode]')).toHaveCount(3)  // El After is a draft: only on /test
  await lobby.locator('[data-mode="amazonia"]').click({ force: true })  // Locked: explains what opens it and stays unselected
  await expect(lobby.locator('[data-mode="amazonia"]')).toContainText('EL ANTRO')
  await expect(lobby.locator('[data-mode="amazonia"]')).toHaveAttribute('aria-pressed', 'false')
  await expect(lobby.locator('[data-mode="shango"]')).toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('Escape')
  const game = page.locator('.pinball-game')
  await lobby.getByRole('button', { name: /JUGAR AHORA/ }).first().click()
  await expect(page).toHaveURL(/mesa=antro/)
  await expect(game).toHaveAttribute('data-phase', 'launch')
  await expect(page.locator('.pinball-canvas canvas.pinball-3d')).toBeVisible({ timeout: 45000 })
  const plunger = page.locator('.pinball-plunger')
  await plunger.dispatchEvent('pointerdown'); await page.waitForTimeout(700); await plunger.dispatchEvent('pointerup')
  await expect(game).toHaveAttribute('data-phase', 'playing')
  await expect(page.getByRole('button', { name: 'Flipper izquierdo' })).toBeVisible()
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
  await expect(page.getByRole('button', { name: 'SEGUIR LA SESIÓN' })).toBeVisible()
})

test('Amazonia opens directly when every table is open for testing', async ({ page }) => {
  test.slow() // 3D on software graphics: every frame is slow on a shared runner.
  await init(page)
  await page.goto('/?seccion=arcade&juego=pinball&mesas=todas&mesa=amazonia')
  await expect(page.locator('.pinball-game')).toHaveAttribute('data-table', 'amazonia')
  await page.getByRole('button', { name: 'JUGAR', exact: true }).click()
  await expect(page.locator('.pinball-canvas canvas.pinball-3d')).toBeVisible({ timeout: 45000 })
})

const flat = '/?seccion=arcade&juego=pinball&mesas=todas&vista=2d&mesa='
type Dev = Window & { __pinball?: () => any; __pinballHooks?: any } // eslint-disable-line @typescript-eslint/no-explicit-any
const openTable = async (page: import('@playwright/test').Page, id: string) => {
  await init(page); await page.goto(flat + id)
  await page.getByRole('button', { name: 'JUGAR', exact: true }).click()
  await page.waitForFunction(() => (window as Dev).__pinball?.()?.ball, null, { timeout: 45000 })
  await expect(page.locator('.pinball-plunger')).toBeEnabled()
}

test('letting go of LANZAR at its edge is not a push, and neither the guide nor Back lose the game', async ({ page }) => {
  await openTable(page, 'antro')
  const game = page.locator('.pinball-game'), r = (await page.locator('.pinball-plunger').boundingBox())!
  await page.mouse.move(r.x + r.width * 0.1, r.y + r.height / 2); await page.mouse.down(); await page.waitForTimeout(400); await page.mouse.up()
  await expect(game).toHaveAttribute('data-phase', 'playing')
  await expect(page.locator('.pinball-nudge small')).toHaveText('3 antes del TILT')
  await page.evaluate(() => { for (let i = 0; i < 6; i++) (window as Dev).__pinballHooks.onHit('pop', 0) })
  await page.getByRole('button', { name: 'Pausa', exact: true }).click()
  const score = Number(await game.getAttribute('data-score')); expect(score).toBeGreaterThanOrEqual(3000)
  await page.locator('.pinball-more summary').click()
  await page.getByRole('button', { name: 'VER LA GUÍA EN LA PRÓXIMA PARTIDA' }).click()
  await expect(page.getByRole('button', { name: /LA VERÁS/ })).toBeVisible()
  await expect(game).toHaveAttribute('data-score', String(score))
  // Back during the 3, 2, 1 returns to the pause; leaving asks first.
  await page.getByRole('button', { name: 'SEGUIR LA SESIÓN' }).click(); await expect(page.locator('.pinball-count')).toBeVisible()
  await page.goBack(); await expect(page.getByRole('dialog', { name: 'Pausa' })).toBeVisible()
  await page.getByRole('button', { name: 'SALIR AL MENÚ' }).click()
  await expect(game).toHaveAttribute('data-score', String(score))
  await page.getByRole('button', { name: /TERMINAR LA PARTIDA/ }).click()
  await expect(page.locator('.arcade-lobby')).toBeVisible()
})

test('a flipper held during the 3, 2, 1 is up when the ball moves again', async ({ page }) => {
  await openTable(page, 'antro')
  await page.keyboard.down(' '); await page.waitForTimeout(500); await page.keyboard.up(' ')
  await expect(page.locator('.pinball-game')).toHaveAttribute('data-phase', 'playing')
  await page.keyboard.press('Escape'); await page.getByRole('button', { name: 'SEGUIR LA SESIÓN' }).click()
  await expect(page.locator('.pinball-count')).toBeVisible(); await page.keyboard.down('z')
  await expect(page.locator('.pinball-count')).toHaveCount(0)
  await expect(page.locator('.pinball-flip[data-flip=left]')).toHaveAttribute('data-pressed', 'true')
})

test('a table that cannot be loaded says so and can be tried again', async ({ page }) => {
  await init(page)
  let broken = true
  await page.route(/pinball\/fonts\.ts/, r => broken ? r.abort() : r.continue())
  await page.goto(flat + 'antro'); await page.getByRole('button', { name: 'JUGAR', exact: true }).click()
  await expect(page.getByText('NO SE HA PODIDO CARGAR LA MESA.')).toBeVisible()
  broken = false; await page.getByRole('button', { name: 'REINTENTAR' }).click()
  await expect(page.locator('.pinball-plunger')).toBeEnabled({ timeout: 45000 })
})

test('steel ball: walls give it back, a held ball rolls off the bat, a weak shot does not climb the ramp', async ({ page }) => {
  await openTable(page, 'amazonia')
  const seen = await page.evaluate(() => {
    const s = (window as Dev).__pinball!(), h = (window as Dev).__pinballHooks, c = { left: false, right: false, plunger: 0, tilted: false }, hits: string[] = []
    s.game.loop.sleep(); h.controls = () => c; h.onHit = (k: string) => hits.push(k); h.onDrain = h.onLaneRest = h.onLaunchReady = () => {}
    const put = (x: number, y: number, vx: number, vy: number) => { s.matter.body.setPosition(s.ball, { x, y }); s.matter.body.setVelocity(s.ball, { x: vx, y: vy }) }, run = (n: number, until = () => false) => { for (let i = 0; i < n; i++) { s.update(0, 16.7); if (until()) return true } return false }
    s.reset(); put(40, 300, -12, 0); run(30, () => s.vel().x > 0.01); const back = s.vel().x
    s.reset(); c.left = true; run(20); put(54, 480, 0, 2); run(180); const held = s.ball.position.y < 575; c.left = false; const rolled = run(150, () => s.ball.position.y > 580)
    const climb = (v: number) => { s.reset(); hits.length = 0; put(118, 350, 0, -v); run(200, () => hits.includes('skyramp') || s.ball.position.y > 480); return hits.includes('skyramp') }
    return { back, held, rolled, weak: climb(6), strong: climb(16) }
  })
  expect(seen.back).toBeGreaterThan(3); expect(seen).toMatchObject({ held: true, rolled: true, weak: false, strong: true })
})

test('in the real game a multiball gives lost balls back for ten seconds, and one touch is one push', async ({ page }) => {
  await openTable(page, 'antro')
  await page.keyboard.down(' '); await page.waitForTimeout(500); await page.keyboard.up(' ')
  await expect(page.locator('.pinball-game')).toHaveAttribute('data-phase', 'playing')
  const balls = await page.evaluate(() => {
    const s = (window as Dev).__pinball!(), h = (window as Dev).__pinballHooks
    s.game.loop.sleep(); h.onDrain = () => {}
    for (let lock = 0; lock < 2; lock++) { for (const i of [0, 1, 2]) h.onHit('jko', i); h.onHit('saucer', 0) }
    const lose = () => { s.update(0, 16.7); s.matter.body.setPosition(s.extras[0], { x: 163, y: 700 }); s.update(0, 16.7); return h.view().extraBalls }
    const cheer = h.view().cheer?.kind, running = s.cheering()?.kind, early = lose(); h.onTick(10_000); return { cheer, running, early, late: lose() }
  })
  expect(balls).toEqual({ cheer: 'multiball', running: 'multiball', early: 2, late: 1 })
  await page.locator('[data-nudge="2.5"]').evaluate(b => {
    const touch = new Touch({ identifier: 5, target: b, clientX: 1, clientY: 1 })
    b.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: false, touches: [touch], changedTouches: [touch] })); (b as HTMLElement).click()
  })
  await expect(page.locator('.pinball-nudge small')).toHaveText('2 antes del TILT')
})
