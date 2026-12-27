import { selectReel } from './consoleMenus'
import { expect, test, type Page } from '@playwright/test'

test.use({ hasTouch: true })
const fuga = (page: Page) => page.locator('.fuga')
type Hook = { __jackFuga: { game: import('../../src/arcade/jack/engine').Fuga; advance: (g: unknown) => void } }

async function open(page: Page) {
  await page.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
  await page.goto('/?seccion=arcade&juego=jack')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(fuga(page)).toHaveAttribute('data-phase', 'play', { timeout: 20000 })
}
/** Same quiet room for every check: no technician and nothing appearing by surprise. */
const calm = (page: Page) => page.evaluate(() => {
  const g = (window as unknown as Hook).__jackFuga.game
  g.techs = []; g.foods = []; g.nextEvent = g.nextItem = 1e9; g.invulnerable = 0; g.queue = []; g.crew = []; g.tail = null; g.moveT = 0
  const turned = g.w > g.h, at = (x: number, y: number) => turned ? { x: y, y: x } : { x, y }
  g.snake = [at(6, 12), at(6, 13), at(6, 14)]; g.dir = turned ? 'left' : 'up'
})
const dir = (page: Page) => page.evaluate(() => (window as unknown as Hook).__jackFuga.game.dir)

test('LA FUGA is the first choice, fills the screen and pauses, resumes and leaves', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await open(page)
  await expect(fuga(page).locator('canvas')).toBeVisible()
  const box = (await fuga(page).boundingBox())!, view = page.viewportSize()!
  expect(box.width).toBe(view.width); expect(box.height).toBe(view.height)
  await page.getByRole('button', { name: 'Pausar', exact: true }).click()
  const pause = page.getByRole('dialog', { name: 'Pausa', exact: true }); await expect(pause).toBeVisible()
  const clock = () => page.evaluate(() => (window as unknown as Hook).__jackFuga.game.clock), stopped = await clock()
  await page.waitForTimeout(300); expect(await clock()).toBe(stopped)
  await pause.getByRole('button', { name: 'SEGUIR', exact: true }).click(); await expect(pause).toHaveCount(0)
  await expect.poll(clock).toBeGreaterThan(stopped)
  await page.keyboard.press('Escape'); await pause.getByRole('button', { name: 'SALIR AL MENÚ', exact: true }).click()
  await expect(fuga(page)).toHaveCount(0); await expect(page.getByRole('button', { name: 'JUGAR AHORA', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Volver a la biblioteca ARCADANZ', exact: true }).click()
  await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible(); expect(errors).toEqual([])
})

test('a swipe turns before the finger lifts and never scrolls the page', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Touch events via Chromium CDP')
  await open(page); await calm(page)
  const view = page.viewportSize()!, x = view.width / 2, y = view.height / 2, turned = view.width > view.height
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [turned ? { x, y: y + 40 } : { x: x + 40, y }] })
  await expect.poll(() => dir(page)).toBe(turned ? 'down' : 'right')
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})

test('plugging in people lights a device and the end of the night saves the record', async ({ page }) => {
  await open(page); await calm(page)
  await page.evaluate(() => {
    const g = (window as unknown as Hook).__jackFuga.game, d = g.devices[0], m = d.mouth, step = { x: Math.sign(m.x - d.socket.x), y: Math.sign(m.y - d.socket.y) }
    g.snake = [0, 1, 2, 3, 4, 5, 6].map(i => ({ x: m.x + step.x * i, y: m.y + step.y * i })); g.dir = step.x > 0 ? 'left' : step.x < 0 ? 'right' : step.y > 0 ? 'up' : 'down'
    g.crew = [{ id: 901, face: 1 }, { id: 902, face: 2 }]
  })
  await expect(page.locator('.fuga-devices [data-lit=true]')).toHaveCount(1); await expect(fuga(page)).toHaveAttribute('data-crew', '0')
  await page.evaluate(() => { const g = (window as unknown as Hook).__jackFuga.game; g.score = 1234; g.fuses = 0; g.phase = 'crash'; g.phaseT = 5000 })
  const end = page.getByRole('dialog', { name: 'Fin de la fuga', exact: true }); await expect(end).toContainText('¡RÉCORD NUEVO!'); await expect(end).toContainText('1234')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('danz-jack-fuga-v1')!).best)).toBe(1234)
  expect(await page.evaluate(() => localStorage.getItem('danz-snake-best-v1'))).toBeNull()
  await end.getByRole('button', { name: 'OTRA FUGA', exact: true }).click(); await expect(fuga(page)).toHaveAttribute('data-fuses', '3')
})

test('turning the phone keeps the room, pauses it and everything still fits', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await open(page)
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(page.getByRole('dialog', { name: 'Pausa', exact: true })).toBeVisible()
  expect(await page.evaluate(() => { const g = (window as unknown as Hook).__jackFuga.game; return [g.w, g.h] })).toEqual([21, 13])
  for (const name of ['SEGUIR', 'SALIR AL MENÚ']) { const b = (await page.getByRole('button', { name, exact: true }).boundingBox())!; expect(b.y).toBeGreaterThanOrEqual(0); expect(b.y + b.height).toBeLessThanOrEqual(390) }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('the last mode is remembered and Classic stays one tap away', async ({ page }) => {
  await page.goto('/?seccion=arcade&juego=jack'); await selectReel(page, 'Modo de Snake', 'CLÁSICO'); await page.reload()
  await expect(page.locator('.lobby-mode')).toContainText('CLÁSICO')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(fuga(page)).toHaveCount(0); await expect(page.locator('.game-panel')).toHaveClass(/is-3d/); await expect(page.locator('.jack3d canvas')).toBeVisible()
  await expect(page.locator('.game-board .head')).toHaveCount(1)
})

test('Classic, Maze and daily are in 3D; ARCADE RETRO keeps the 2D board and is remembered', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.goto('/?seccion=arcade&juego=jack')
  for (const name of ['LABERINTO', 'RETO DEL DÍA', 'CLÁSICO']) { await selectReel(page, 'Modo de Snake', name); await expect(page.locator('.game-panel')).toHaveClass(/is-3d/, { timeout: 15000 }) }
  await selectReel(page, 'Modo de Snake', 'ARCADE RETRO'); await page.reload()
  await expect(page.locator('.lobby-mode')).toContainText('ARCADE RETRO')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(page.locator('.game-panel')).toHaveClass(/is-retro/); await expect(page.locator('.jack3d')).toHaveCount(0)
  await expect(page.locator('.game-board .head')).toBeVisible(); expect(errors).toEqual([])
})

test('without WebGL the classic modes fall back to the 2D board', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('danz-jack-mode-v1', 'classic'); const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind.startsWith('webgl') ? null : (get as (...a: unknown[]) => unknown).call(this, kind, ...rest) } as typeof get })
  await page.goto('/?seccion=arcade&juego=jack'); await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(page.locator('.jack3d')).toHaveCount(0); await expect(page.locator('.game-board .head')).toBeVisible()
  await expect(page.getByRole('button', { name: /^PAUSAR/ })).toBeVisible()
})

test('losing the graphics context rebuilds the scene, keeps the game and leaves no observer behind', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await open(page); await calm(page)
  await page.evaluate(() => { (window as unknown as Hook).__jackFuga.game.score = 777 })
  const lose = async () => {
    await expect.poll(() => fuga(page).locator('canvas').evaluate((c: HTMLCanvasElement) => c.getContext('webgl2')!.isContextLost())).toBe(false)
    await fuga(page).locator('canvas').evaluate((c: HTMLCanvasElement) => c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
  }
  await lose()
  const pause = page.getByRole('dialog', { name: 'Pausa', exact: true }); await expect(pause).toBeVisible(); await expect(fuga(page).locator('canvas')).toHaveCount(1)
  await expect(fuga(page)).toHaveAttribute('data-score', '777')
  // A device that keeps losing it gets the way out instead of an endless retry.
  await lose(); await lose()
  await expect(page.getByRole('alertdialog')).toBeVisible(); await page.waitForTimeout(300)
  await page.getByRole('button', { name: 'JUGAR CLÁSICO', exact: true }).click(); await expect(fuga(page)).toHaveCount(0)
  expect(errors).toEqual([])
})

test('the 3D board of the classic modes also comes back after losing the context', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => localStorage.setItem('danz-jack-mode-v1', 'classic')); await page.goto('/?seccion=arcade&juego=jack')
  await expect(page.locator('.game-panel')).toHaveClass(/is-3d/, { timeout: 15000 })
  const canvas = page.locator('.jack3d canvas'), lost = () => canvas.evaluate((c: HTMLCanvasElement) => c.getContext('webgl2')!.isContextLost())
  await canvas.evaluate((c: HTMLCanvasElement) => { c.dataset.old = 'yes'; c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext() })
  await expect(page.locator('.jack3d canvas:not([data-old])')).toHaveCount(1); await expect.poll(lost).toBe(false)
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click(); await expect(page.locator('.game-panel')).toHaveClass(/is-3d/); expect(errors).toEqual([])
})
