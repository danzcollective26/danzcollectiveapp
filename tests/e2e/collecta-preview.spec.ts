import { expect, test } from '@playwright/test'
import { collectaMode, menuTab } from './consoleMenus'
test.use({ hasTouch: true })
test.beforeEach(async ({ page }) => {
  test.slow() // 3D on software graphics: every frame is slow on a shared runner.
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); sessionStorage.setItem('danz-yeppo-visit-peek-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new Error('no fullscreen')) })
})

test('el carrusel enseña en 3D la pista y el mapa que se eligen, y lo deslizado queda elegido', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message))
  await page.goto('/test?seccion=arcade&juego=collecta')
  await collectaMode(page, 'DOS', 'ARENA')
  const preview = page.locator('.collecta-preview')
  await expect(preview).toHaveAttribute('data-ready', 'true', { timeout: 20_000 })
  await page.getByRole('button', { name: 'Pista de Arena: siguiente', exact: true }).click()
  await expect(preview).toHaveAttribute('data-track', 'club')
  // A finger drag ends as a scroll: the card that stops in the middle is the choice.
  const slid = page.locator('[data-choice="barra"]')
  await page.locator('.collecta-track').evaluate((box, id) => { const card = box.querySelector<HTMLElement>(`[data-choice="${id}"]`)!; box.scrollTo({ left: card.offsetLeft - (box.clientWidth - card.offsetWidth) / 2, behavior: 'instant' }) }, 'barra')
  await expect(slid).toHaveAttribute('aria-pressed', 'true')
  await expect(preview).toHaveAttribute('data-track', 'barra')
  await expect(page.locator('.collecta-chosen')).toContainText('BARRA MOJADA')
  // Turning the phone keeps the choice.
  const size = page.viewportSize()!; await page.setViewportSize({ width: size.height, height: size.width })
  await page.waitForTimeout(500); await expect(slid).toHaveAttribute('aria-pressed', 'true')
  await collectaMode(page, 'DOS', 'PERSECUCIÓN')
  await page.locator('[data-choice="ropero"]').dispatchEvent('click')
  await expect(preview).toHaveAttribute('data-track', 'ropero')
  await expect(preview).toHaveAttribute('data-ready', 'true', { timeout: 20_000 })
  await expect(preview.locator('canvas')).toHaveCount(1)
  // The drawing goes away with the menu: a match never shares the graphics with it.
  await page.getByRole('button', { name: 'JUGAR PERSECUCIÓN', exact: true }).click()
  await expect(preview).toHaveCount(0)
  expect(errors).toEqual([])
})

test('quién juega, atrás paso a paso y seguir donde lo dejaste', async ({ page }) => {
  await page.goto('/test?seccion=arcade&juego=collecta')
  const menu = page.locator('.collecta-menu')
  await expect(page.locator('.collecta-resume')).toHaveCount(0) // Nothing to resume on a first visit.
  await page.getByRole('button', { name: /^YO/ }).click()
  await expect(page.locator('[data-mode]')).toHaveCount(4)
  await page.keyboard.press('Escape'); await expect(menu).toHaveAttribute('data-screen', 'home')
  await collectaMode(page, 'YO', 'PERSECUCIÓN')
  await expect(page.getByRole('group', { name: 'Rival', exact: true })).toBeVisible()
  await collectaMode(page, 'DOS', 'PERSECUCIÓN')
  await expect(page.getByRole('group', { name: 'Rival', exact: true })).toHaveCount(0)
  await collectaMode(page, 'DOS', 'ARENA')
  await page.getByRole('button', { name: 'RÁPIDA', exact: true }).click()
  await expect(page.locator('.collecta-hint')).toContainText('una ronda')
  await page.reload()
  await expect(page.locator('.collecta-resume')).toContainText('ARENA')
  await page.locator('.collecta-resume').click()
  await expect(page.getByRole('button', { name: 'EMPEZAR DUELO', exact: true })).toBeVisible({ timeout: 20_000 })
})

test('A mi gusto se marca solo al cambiar una regla y se puede volver a las normales', async ({ page }) => {
  await page.goto('/test?seccion=arcade&juego=collecta')
  await collectaMode(page, 'YO', 'CONTRA LA MÁQUINA')
  const mine = page.getByRole('button', { name: 'A MI GUSTO', exact: true })
  await expect(page.getByRole('button', { name: 'NORMAL', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await menuTab(page, 'REGLAS')
  await page.getByRole('button', { name: '90 s', exact: true }).click()
  await page.getByRole('button', { name: 'LISTO', exact: true }).click()
  await expect(mine).toHaveAttribute('aria-pressed', 'true'); await expect(mine).toBeFocused()
  await page.getByRole('button', { name: 'NORMAL', exact: true }).click()
  await expect(page.locator('.collecta-hint')).toContainText('60 s')
})

test('cada pantalla cabe a lo ancho, con botones de dedo, y en arcade retro la pista sale en imagen', async ({ page }) => {
  await page.goto('/test?seccion=arcade&juego=collecta')
  const fits = async () => {
    expect(await page.locator('.collecta-menu').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
    const body = await page.locator('.collecta-body').evaluate(el => el.scrollWidth <= el.clientWidth); expect(body).toBe(true)
    for (const button of await page.locator('.collecta-screen button:visible').all()) { const r = (await button.boundingBox())!; expect(r.width).toBeGreaterThanOrEqual(44); expect(r.height).toBeGreaterThanOrEqual(44) }
  }
  for (const size of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size); await fits()
    for (const mode of ['TURNO DE NOCHE', 'RETO DIARIO', 'CONTRA LA MÁQUINA', 'PERSECUCIÓN']) {
      await collectaMode(page, 'YO', mode); await fits()
      await expect(page.locator('.lobby-play')).toBeInViewport({ ratio: 1 })
    }
  }
  await menuTab(page, 'MANDOS'); await page.getByRole('button', { name: 'ARCADE RETRO', exact: true }).click(); await page.reload()
  await collectaMode(page, 'DOS', 'ARENA')
  await expect(page.locator('.collecta-preview')).toBeVisible()
  await expect(page.locator('.collecta-preview canvas')).toHaveCount(0)
})
