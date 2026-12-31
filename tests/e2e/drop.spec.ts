import { menuTab, startMode } from './consoleMenus'
import { expect, test } from '@playwright/test'

test.use({ hasTouch: true })
test('DROP DEFENSE opens, builds on a pad, runs a wave and pauses when hidden', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
  await page.goto('/test?seccion=arcade&juego=drop-defense')
  const game = page.locator('.drop-game')
  await expect(page.getByRole('dialog', { name: 'Menú de DROP DEFENSE', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(game).toHaveAttribute('data-phase', 'build')
  await page.locator('.drop-pad').first().dblclick()
  await expect(game).toHaveAttribute('data-money', '60')
  await expect(page.locator('.drop-pad.is-built')).toHaveCount(1)
  await page.getByRole('button', { name: /^Siguiente oleada/ }).click()
  await expect(game).toHaveAttribute('data-phase', 'wave')
  await expect(game).toHaveAttribute('data-wave', '1')
  await expect.poll(async () => Number(await game.getAttribute('data-enemies')), { timeout: 8000 }).toBeGreaterThan(0)
  await expect(page.locator('.drop-canvas')).toBeVisible()
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
  await expect(game).toHaveAttribute('data-phase', 'paused')
  await expect(page.getByRole('button', { name: 'SEGUIR LA NOCHE', exact: true })).toBeVisible()
})

test('the library lists DROP DEFENSE and the Yeppo bubble stays out of the board', async ({ page }) => {
  await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice').filter({ hasText: 'DROP DEFENSE' }).click()
  await expect(page.locator('.arcade-lobby')).toBeVisible()
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(page.locator('.drop-game')).toBeVisible()
  await expect(page.getByText('HABLA CONMIGO')).toHaveCount(0)
})

test('the speed control cycles ×1, ×2, ×3 and speeds up the build countdown', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
  await page.goto('/test?seccion=arcade&juego=drop-defense')
  const game = page.locator('.drop-game')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  // The first build waits for the first tower, so the clock only starts after building one.
  await expect(page.getByRole('button', { name: /^Siguiente oleada/ })).toBeDisabled()
  await page.locator('.drop-pad').first().dblclick()
  await expect(page.locator('.drop-pad.is-built')).toHaveCount(1)
  const speed = page.locator('.drop-fast')
  await expect(speed).toHaveText('×1')
  await speed.click(); await expect(speed).toHaveText('×2')
  await speed.click(); await expect(speed).toHaveText('×3'); await expect(speed).toHaveAttribute('aria-pressed', 'true')
  // The 7 s build phase ends in about 2.3 s at triple speed.
  await expect(game).toHaveAttribute('data-phase', 'wave', { timeout: 4500 })
  await speed.click(); await expect(speed).toHaveText('×1'); await expect(speed).toHaveAttribute('aria-pressed', 'false')
})

test('a big tower sprite never steals the tap of the pad next to it, and the night survives a reload', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
  await page.goto('/test?seccion=arcade&juego=drop-defense')
  const game = page.locator('.drop-game')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  // Club pads 1 and 0: the level-1 cannon on pad 1 is drawn right over pad 0.
  await page.locator('.drop-pad').nth(1).locator('.drop-pad-hit').dblclick()
  await expect(game).toHaveAttribute('data-money', '60')
  await page.locator('.drop-pad').nth(0).locator('.drop-pad-hit').dblclick()
  await expect(game).toHaveAttribute('data-money', '10')
  await expect(page.locator('.drop-pad.is-built')).toHaveCount(2)
  await expect(page.locator('.drop-preview')).toContainText('5')
  await page.reload()
  await expect(page.getByRole('button', { name: 'SEGUIR LA NOCHE', exact: true })).toBeVisible()
  await expect(game).toHaveAttribute('data-money', '10')
  await page.getByRole('button', { name: 'SEGUIR LA NOCHE', exact: true }).click()
  await expect(game).toHaveAttribute('data-phase', 'build')
  await expect(page.locator('.drop-pad.is-built')).toHaveCount(2)
})

test('tapping a tower opens its sheet with both branches, upgrades it and can sell it', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
  await page.goto('/test?seccion=arcade&juego=drop-defense')
  const game = page.locator('.drop-game')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await page.locator('.drop-pad').first().dblclick()
  await expect(game).toHaveAttribute('data-money', '60')
  await page.locator('.drop-pad').first().click()
  const sheet = page.getByRole('dialog', { name: 'CAÑÓN BAFLE nivel 1' })
  await expect(sheet.getByRole('button', { name: /SUBWOOFER/ })).toBeVisible()
  await expect(sheet.getByRole('button', { name: /LINE ARRAY/ })).not.toContainText('→')
  await sheet.getByRole('button', { name: 'NÚMEROS' }).click()
  await expect(sheet.getByRole('button', { name: /LINE ARRAY/ })).toContainText('→')
  await sheet.getByRole('button', { name: /LINE ARRAY/ }).click()
  await expect(sheet).toHaveCount(0)
  await expect(game).toHaveAttribute('data-money', '15')
  const built = page.locator('.drop-pad.is-built').first()
  await expect(built).toHaveAttribute('aria-label', /nivel 2/)
  // Selling gives back 70 % of what was spent (50 + 45).
  await built.click()
  const sell = page.getByRole('dialog', { name: /nivel 2/ }).getByRole('button', { name: /VENDER/ })
  await sell.click(); await expect(sell).toContainText('¿SEGURO?'); await expect(page.locator('.drop-pad.is-built')).toHaveCount(1)
  await page.waitForTimeout(400); await sell.click()
  await expect(page.locator('.drop-pad.is-built')).toHaveCount(0)
  await expect(game).toHaveAttribute('data-money', String(15 + Math.floor(95 * 0.7)))
})

test('the common lobby picks the night, the game uses it and the menu comes back from pause', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
  await page.goto('/test?seccion=arcade&juego=drop-defense')
  const lobby = page.getByRole('dialog', { name: 'Menú de DROP DEFENSE', exact: true })
  await expect(lobby.locator('.lobby-now')).toContainText('NOCHE DE SÁBADO')
  await menuTab(page, 'CÓMO JUGAR')
  await expect(lobby.getByText('EL AFORO ES SAGRADO.')).toBeVisible()
  await lobby.getByRole('button', { name: 'Cerrar', exact: true }).click()
  await startMode(page, 'LLENO TOTAL')
  const game = page.locator('.drop-game')
  await expect(game).toHaveAttribute('data-phase', 'build')
  await expect(game).toHaveAttribute('data-lives', '10')
  await expect(game).toHaveAttribute('data-money', '200')
  await page.keyboard.press('Escape')
  await expect(game).toHaveAttribute('data-phase', 'paused')
  await page.getByRole('button', { name: 'DEJAR LA NOCHE Y VOLVER AL MENÚ' }).click()
  await expect(lobby.locator('.lobby-now')).toContainText('LLENO TOTAL')
  await page.reload()
  await expect(page.getByRole('dialog', { name: 'Menú de DROP DEFENSE', exact: true }).locator('.lobby-now')).toContainText('LLENO TOTAL')
})

const quiet = () => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) }

test('the retro arcade look keeps the original board, and the pause menu switches without losing the night', async ({ page }) => {
  await page.addInitScript(quiet)
  await page.goto('/test?seccion=arcade&juego=drop-defense')
  const lobby = page.getByRole('dialog', { name: 'Menú de DROP DEFENSE', exact: true }), game = page.locator('.drop-game')
  await lobby.getByRole('button', { name: 'Ajustes', exact: true }).click()
  await lobby.getByRole('button', { name: 'ARCADE RETRO', exact: true }).click()
  await lobby.locator('.lobby-done').click()
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(game).toHaveAttribute('data-look', 'retro')
  await expect(page.locator('svg.drop-board')).toBeVisible(); await expect(page.locator('.drop-canvas')).toHaveCount(0)
  await page.locator('.drop-pad').first().dblclick()
  await expect(game).toHaveAttribute('data-money', '60')
  await page.getByRole('button', { name: /^Siguiente oleada/ }).click()
  await expect.poll(() => page.locator('.drop-enemy').count(), { timeout: 8000 }).toBeGreaterThan(0)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'CLUB 3D', exact: true }).click()
  await page.getByRole('button', { name: 'SEGUIR LA NOCHE', exact: true }).click()
  await expect(game).toHaveAttribute('data-look', '3d'); await expect(page.locator('.drop-canvas')).toBeVisible()
  await expect(page.locator('.drop-pad.is-built')).toHaveCount(1); await expect(game).toHaveAttribute('data-wave', '1')
})

test('without WebGL the night still opens, on the retro board', async ({ page }) => {
  await page.addInitScript(quiet)
  await page.addInitScript(() => { const original = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind.startsWith('webgl') ? null : (original as (...a: unknown[]) => unknown).call(this, kind, ...rest) } as typeof original })
  await page.goto('/test?seccion=arcade&juego=drop-defense')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(page.locator('.drop-game')).toHaveAttribute('data-look', 'retro')
  await page.locator('.drop-pad').first().dblclick()
  await expect(page.locator('.drop-pad.is-built')).toHaveCount(1)
})

test('the board follows the screen: every pad stays tappable after turning the phone', async ({ page }) => {
  await page.addInitScript(quiet)
  await page.goto('/test?seccion=arcade&juego=drop-defense')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  for (const size of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size); await page.waitForTimeout(400)
    const covered = await page.locator('.drop-pad').evaluateAll(pads => pads.filter(p => { const b = p.getBoundingClientRect(); return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest('.drop-pad') !== p }).length)
    expect(covered).toBe(0)
  }
})

test('a saved night offers AFTER HOURS and goes on past wave 10', async ({ page }) => {
  await page.addInitScript(quiet)
  await page.goto('/test?seccion=arcade&juego=drop-defense')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await page.locator('.drop-pad').first().dblclick()
  await expect(page.locator('.drop-pad.is-built')).toHaveCount(1)
  // Fast-forward the saved night to an empty last wave: the next step wins it.
  await page.keyboard.press('Escape')
  const saved = await page.evaluate(() => JSON.stringify({ ...JSON.parse(localStorage.getItem('danz-drop-night-v1')!), phase: 'paused', resumePhase: 'wave', wave: 10, queue: [], enemies: [] }))
  await page.addInitScript(night => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('danz-drop-night-v1', night) } }, saved)
  await page.reload()
  await page.getByRole('button', { name: 'SEGUIR LA NOCHE', exact: true }).click()
  await page.getByRole('button', { name: /SEGUIR EN AFTER HOURS/ }).click()
  const game = page.locator('.drop-game')
  await expect(game).toHaveAttribute('data-after', 'true'); await expect(game).toHaveAttribute('data-phase', 'build')
  await page.getByRole('button', { name: /^Siguiente oleada/ }).click()
  await expect(game).toHaveAttribute('data-wave', '11')
})

test('the first tap shows the reach, the second one builds, and a cannon can be told who to shoot', async ({ page }) => {
  await page.addInitScript(quiet)
  await page.goto('/test?seccion=arcade&juego=drop-defense')
  const game = page.locator('.drop-game'), pads = page.locator('.drop-pad')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await pads.first().click()
  await expect(pads.first()).toHaveClass(/is-plan/); await expect(page.locator('.drop-message')).toContainText('otra vez')
  await expect(game).toHaveAttribute('data-money', '110')
  await pads.nth(2).click()
  await expect(pads.nth(2)).toHaveClass(/is-plan/); await expect(page.locator('.drop-pad.is-built')).toHaveCount(0)
  await pads.nth(2).click()
  await expect(page.locator('.drop-pad.is-built')).toHaveCount(1); await expect(game).toHaveAttribute('data-money', '60')
  await pads.nth(2).click()
  // One button goes round the four ways of aiming.
  const aim = page.locator('.drop-aim')
  await expect(aim).toContainText('PRIMERO'); await aim.click(); await aim.click()
  await expect(aim).toContainText('MÁS DURO')
})

test('the laser and the ticket booth open with stars', async ({ page }) => {
  await page.addInitScript(quiet)
  await page.goto('/test?seccion=arcade&juego=drop-defense')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(page.locator('.drop-picker .is-locked')).toHaveCount(2)
  await page.keyboard.press('Escape'); await page.getByRole('button', { name: 'DEJAR LA NOCHE Y VOLVER AL MENÚ' }).click()
  await page.evaluate(() => { localStorage.setItem('danz-drop-records-v1', JSON.stringify({ tranquila: { won: true, lives: 20, wave: 10, stars: 3 } })) })
  await page.reload()
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(page.locator('.drop-picker .is-locked')).toHaveCount(1)
  await page.getByRole('button', { name: /LÁSER DE PISTA/ }).click()
  await page.locator('.drop-pad').first().dblclick()
  await expect(page.locator('.drop-game')).toHaveAttribute('data-money', '40')
})

/** Opens the game on a night prepared with the real engine, paused. */
async function openNight(page: import('@playwright/test').Page, make: { mode?: string; wave: number; after?: boolean; phase?: string; pads?: number; enemy?: string }) {
  await page.addInitScript(quiet)
  await page.goto('/test?seccion=arcade&juego=drop-defense')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await page.locator('.drop-pad').first().dblclick()
  await page.keyboard.press('Escape')
  await page.evaluate(o => {
    const s = JSON.parse(localStorage.getItem('danz-drop-night-v1')!), one = s.defenses[0]
    const night = { ...s, wave: o.wave, after: o.after, phase: o.phase ?? 'paused', resumePhase: 'wave', queue: [], money: 500, defenses: Array.from({ length: o.pads ?? 1 }, (_, pad) => ({ ...one, pad })),
      enemies: o.phase === 'won' ? [] : [{ id: 90, type: o.enemy ?? 'tentacion', wave: o.wave, distance: 0, hp: 9999, maxHp: 9999, slowUntil: 0, stunUntil: 0 }] }
    window.addEventListener('pagehide', () => localStorage.setItem('danz-drop-night-v1', JSON.stringify(night)))
  }, make)
  await page.reload()
}

test('stopping an AFTER HOURS night from the pause keeps its record', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('danz-drop-records-v1', JSON.stringify({ normal: { won: true, lives: 9, wave: 10, stars: 1 } })))
  await openNight(page, { wave: 18, after: true })
  await page.getByRole('button', { name: 'PLANTARSE Y GUARDAR LA MARCA' }).click()
  await expect(page.locator('.drop-card h1')).toHaveText('17 OLEADAS SUPERADAS.')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('danz-drop-records-v1')!).normal.after)).toBe(17)
})

test('a saved night waits after closing the app, and Space presses the button it is on', async ({ page }) => {
  await openNight(page, { wave: 10, phase: 'won' })
  const after = page.getByRole('button', { name: /SEGUIR EN AFTER HOURS/ }), game = page.locator('.drop-game')
  await expect(after).toBeVisible()
  await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab')
  for (let i = 0; i < 6 && !(await after.evaluate(b => b === document.activeElement)); i++) await page.keyboard.press('Tab')
  expect(await page.evaluate(() => document.activeElement?.closest('.drop-overlay') !== null)).toBe(true)
  await page.keyboard.press('Space')
  await expect(game).toHaveAttribute('data-after', 'true'); await expect(game).toHaveAttribute('data-phase', 'build')
  await page.keyboard.press('Space'); await expect(game).toHaveAttribute('data-phase', 'paused')
})

test('with the keyboard, Space on a defense opens its sheet', async ({ page }) => {
  await openNight(page, { wave: 3 })
  await page.getByRole('button', { name: 'SEGUIR LA NOCHE', exact: true }).click()
  for (let i = 0; i < 12 && !(await page.evaluate(() => document.activeElement?.classList.contains('drop-pad'))); i++) await page.keyboard.press('Tab')
  await page.locator('.drop-pad').first().focus(); await page.keyboard.press('Space')
  await expect(page.locator('.drop-sheet')).toBeVisible(); await expect(page.locator('.drop-game')).toHaveAttribute('data-phase', 'wave')
})

// One test per screen: twelve sheets over a software-drawn 3D board already fill a slow machine's minute.
for (const size of [{ width: 390, height: 844 }, { width: 360, height: 640 }, { width: 844, height: 390 }]) test(`the sheet never hides the defense it is about at ${size.width}x${size.height}`, async ({ page }) => {
  test.setTimeout(60_000)
  await page.setViewportSize(size)
  await openNight(page, { wave: 3, pads: 12 })
  await page.getByRole('button', { name: 'SEGUIR LA NOCHE', exact: true }).click()
  await page.waitForTimeout(400)
  const hidden: number[] = []
  for (let i = 0; i < 12; i++) {
    await page.locator('.drop-pad').nth(i).evaluate(b => (b as HTMLElement).click()); await expect(page.locator('.drop-sheet')).toBeVisible(); await page.waitForTimeout(40)
    const [pad, sheet] = await page.evaluate(n => [document.querySelectorAll('.drop-pad')[n].getBoundingClientRect(), document.querySelector('.drop-sheet')!.getBoundingClientRect()].map(r => ({ x: r.x + r.width / 2, y: r.y + r.height / 2, l: r.left, r: r.right, t: r.top, b: r.bottom })), i)
    expect(sheet.t).toBeGreaterThanOrEqual(0); expect(sheet.b).toBeLessThanOrEqual(size.height)
    if (pad.x > sheet.l && pad.x < sheet.r && pad.y > sheet.t && pad.y < sheet.b) hidden.push(i)
    await page.keyboard.press('Escape')
  }
  expect(hidden).toEqual([])
})

test('muting DROP DEFENSE stays in DROP DEFENSE, and an old mute stops reaching the other games', async ({ page }) => {
  await page.addInitScript(quiet)
  await page.addInitScript(() => { if (!sessionStorage.getItem('old')) { sessionStorage.setItem('old', '1'); localStorage.setItem('danz-delight-muted', 'true') } })
  await page.goto('/test?seccion=arcade&juego=drop-defense')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  expect(await page.evaluate(() => localStorage.getItem('danz-delight-muted'))).toBeNull()
  await page.getByRole('button', { name: 'Activar sonido', exact: true }).click()
  await page.getByRole('button', { name: 'Silenciar', exact: true }).click()
  expect(await page.evaluate(() => [localStorage.getItem('danz-drop-muted-v1'), localStorage.getItem('danz-delight-muted')])).toEqual(['true', null])
})

test('losing the 3D in the middle of a wave pauses the night', async ({ page }) => {
  await openNight(page, { wave: 3 })
  await page.getByRole('button', { name: 'SEGUIR LA NOCHE', exact: true }).click()
  await expect(page.locator('.drop-game')).toHaveAttribute('data-phase', 'wave')
  await page.evaluate(() => (document.querySelector('.drop-canvas') as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
  await expect(page.locator('.drop-game')).toHaveAttribute('data-look', 'retro'); await expect(page.locator('.drop-game')).toHaveAttribute('data-phase', 'paused')
})

test('the night has music, the defenses are heard, pausing silences it and each volume is kept', async ({ page }) => {
  await page.addInitScript(quiet)
  await page.addInitScript(() => { const w = window as unknown as { made: number }; w.made = 0; const original = BaseAudioContext.prototype.createOscillator; BaseAudioContext.prototype.createOscillator = function () { w.made++; return original.call(this) } })
  await page.goto('/test?seccion=arcade&juego=drop-defense')
  const made = () => page.evaluate(() => (window as unknown as { made: number }).made)
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect.poll(made).toBeGreaterThan(5)
  await page.locator('.drop-pad').first().dblclick()
  await page.keyboard.press('Escape'); await page.waitForTimeout(150)
  const paused = await made(); await page.waitForTimeout(600); expect(await made()).toBe(paused)
  await page.getByRole('slider', { name: 'MÚSICA' }).fill('0'); await page.getByRole('slider', { name: 'EFECTOS' }).fill('6')
  expect(await page.evaluate(() => [localStorage.getItem('danz-drop-music-v1'), localStorage.getItem('danz-drop-effects-v1')])).toEqual(['0', '0.6'])
  // Without music, what is heard are the defenses and the crowd.
  await page.getByRole('button', { name: 'SEGUIR LA NOCHE', exact: true }).click(); await page.waitForTimeout(300)
  const before = await made(); await page.getByRole('button', { name: /^Siguiente oleada/ }).click()
  await expect.poll(made, { timeout: 10_000 }).toBeGreaterThan(before + 12)
  await page.getByRole('button', { name: 'Silenciar', exact: true }).click()
  const muted = await made(); await page.waitForTimeout(1500); expect(await made()).toBe(muted)
})

test('calling a wave on top of another says what it costs, and wave 8 turns the lights out', async ({ page }) => {
  await openNight(page, { wave: 7 })
  await page.getByRole('button', { name: 'SEGUIR LA NOCHE', exact: true }).click()
  const game = page.locator('.drop-game'), call = page.getByRole('button', { name: /^Llamar ya la siguiente oleada: más \d+ de caja, pero vienen un \d+ % más duros/ })
  await expect(page.locator('.drop-preview')).toHaveAttribute('aria-label', /APAGÓN/); await expect(call).toContainText('CON PRISA ×1')
  await expect(game).not.toHaveClass(/is-dark/)
  await call.click()
  await expect(game).toHaveAttribute('data-wave', '8'); await expect(game).toHaveClass(/is-dark/); await expect(page.locator('.drop-message')).toContainText('vienen con prisa')
})

for (const size of [{ width: 360, height: 640 }, { width: 844, height: 390 }]) test(`the boss bar, the scoreboard and the sheet stay off the path at ${size.width}x${size.height}`, async ({ page }) => {
  await page.setViewportSize(size)
  await openNight(page, { wave: 10, pads: 3, enemy: 'segurata' })
  await page.getByRole('button', { name: 'SEGUIR LA NOCHE', exact: true }).click()
  const bar = page.locator('.drop-boss3d'); await expect(bar).toBeVisible(); await expect(bar).toContainText('EL SEGURATA')
  const over = await page.evaluate(() => { const boxes = ['.drop-boss3d', '.drop-top .drop-hud'].map(s => document.querySelector(s)!.getBoundingClientRect()); return [...document.querySelectorAll('.drop-pad')].filter(p => { const b = p.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2; return boxes.some(r => x > r.left && x < r.right && y > r.top && y < r.bottom) }).length })
  expect(over).toBe(0)
  expect(await page.locator('.drop-hud b').evaluateAll(all => Math.min(...all.map(b => parseFloat(getComputedStyle(b).fontSize))))).toBeGreaterThanOrEqual(26)
})
