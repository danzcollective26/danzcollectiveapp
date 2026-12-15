import { expect, test } from '@playwright/test'

test('TwoHandsJokano pinball opens El Antro from the library, launches a ball and pauses when hidden', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
  await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice').filter({ hasText: 'Mesa 1: El Antro' }).click()
  await expect(page).toHaveURL(/juego=pinball/)
  const amazonia = page.getByRole('button', { name: /AMAZONIA CLUB/ })
  await expect(amazonia).toBeDisabled()
  await expect(amazonia).toContainText('BACKSTAGE')
  await page.getByRole('button', { name: 'JUGAR', exact: true }).click()
  const game = page.locator('.pinball-game')
  await expect(game).toHaveAttribute('data-phase', 'launch')
  await expect(page.locator('canvas.pinball-canvas')).toBeVisible()
  const plunger = page.locator('.pinball-plunger')
  await expect(plunger).toBeEnabled()
  await plunger.dispatchEvent('pointerdown'); await page.waitForTimeout(700); await plunger.dispatchEvent('pointerup')
  await expect(game).toHaveAttribute('data-phase', 'playing')
  await expect(page.getByRole('button', { name: 'Flipper izquierdo' })).toBeVisible()
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
  await expect(page.getByRole('button', { name: 'SEGUIR LA SESIÓN' })).toBeVisible()
  expect(errors).toEqual([])
})

test('two players by turns show both scores', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done') })
  await page.goto('/?seccion=arcade&juego=pinball')
  await page.getByRole('button', { name: '2 · POR TURNOS' }).click()
  await page.getByRole('button', { name: 'JUGAR', exact: true }).click()
  await expect(page.locator('.pinball-players span')).toHaveCount(2)
  await expect(page.locator('.pinball-players .is-turn')).toContainText('J1')
})

test('both flippers visibly swing on a short tap and can be held independently', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('danz-yeppo-welcome-v1', 'done')
    Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported'))
  })
  await page.goto('/test?seccion=arcade&juego=pinball')
  await page.getByRole('button', { name: 'JUGAR', exact: true }).click()
  await expect(page.locator('.pinball-plunger')).toBeEnabled()
  const swing = await page.evaluate(async () => {
    const canvas = document.querySelector<HTMLCanvasElement>('.pinball-canvas')!
    const ctx = canvas.getContext('2d')!
    // These samples lie within the cream tip at full extension. Compare to the same ink at rest.
    const tip = (x: number) => Array.from(ctx.getImageData(x * canvas.width / 360, 546 * canvas.width / 360, 1, 1).data).slice(0, 3)
    const rest = [tip(140), tip(194)]
    const raised = (i: number) => tip(i ? 194 : 140).some((c, j) => Math.abs(c - rest[i][j]!) > 60)
    const waitFrame = () => new Promise(resolve => requestAnimationFrame(resolve))
    const stage = document.querySelector('.pinball-stage')!.getBoundingClientRect()
    const hit = document.elementFromPoint(stage.x + stage.width * .25, stage.y + stage.height * .18)!
    const right = document.querySelector('[aria-label="Pala derecha"]')!
    const emit = (el: Element, name: string, id: number) => el.dispatchEvent(new PointerEvent(name, { bubbles: true, pointerId: id, button: 0 }))
    emit(hit, 'pointerdown', 1); emit(hit, 'pointerup', 1)
    emit(right, 'pointerdown', 2)
    let sawLeft = false
    for (let n = 0; n < 32; n++) { await waitFrame(); sawLeft ||= raised(0) }
    const held = [raised(0), raised(1)]
    emit(right, 'pointercancel', 2)
    for (let n = 0; n < 24; n++) await waitFrame()
    return { hit: hit.closest('button')?.getAttribute('aria-label'), sawLeft, held, released: !raised(1) }
  })
  expect(swing).toEqual({ hit: 'Flipper izquierdo', sawLeft: true, held: [false, true], released: true })
})
