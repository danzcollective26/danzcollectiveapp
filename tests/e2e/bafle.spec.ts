import { startMode } from './consoleMenus'
import { expect, test } from '@playwright/test'

test('OPERACIÓN BAFLE: del menú a la calle, con mandos táctiles, pausa y salida', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.goto('/?seccion=arcade&juego=operacion-bafle')
  const lobby = page.getByRole('dialog', { name: 'Menú de OPERACIÓN BAFLE' }); await expect(lobby).toBeVisible()
  await expect(lobby.getByText('1 · LA CALLE').first()).toBeVisible(); await lobby.getByRole('button', { name: 'JUGAR AHORA' }).click()
  const game = page.getByRole('application', { name: 'Operación Bafle' }); await expect(game.locator('canvas')).toBeVisible()
  await expect(game.locator('.bafle-loading')).toHaveCount(0)
  // Hold FUEGO: records fly and the first neighbours end up dancing.
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(1200); await page.keyboard.up('ArrowRight')
  const fire = game.getByRole('button', { name: 'FUEGO' }); await fire.dispatchEvent('pointerdown', { pointerId: 1, isPrimary: true, bubbles: true })
  await expect.poll(async () => Number(await game.getAttribute('data-score')), { timeout: 20_000 }).toBeGreaterThan(0)
  await fire.dispatchEvent('pointerup', { pointerId: 1, bubbles: true })
  await game.getByRole('button', { name: 'Pausa' }).click()
  const pause = page.getByRole('dialog', { name: 'Pausa' }); await pause.getByRole('button', { name: 'ASPECTO: 3D' }).click(); await expect(game).toHaveClass(/look-pixel/)
  await pause.getByRole('button', { name: 'SALIR AL MENÚ' }).click(); await expect(lobby).toBeVisible()
  await lobby.getByRole('button', { name: 'Volver a la biblioteca ARCADANZ' }).click(); await expect(page.getByRole('group', { name: 'Elegir juego de ARCADANZ' })).toBeVisible()
  expect(errors).toEqual([])
})

test('OPERACIÓN BAFLE: la misión del metro se elige en el menú y arranca', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.goto('/?seccion=arcade&juego=operacion-bafle')
  const lobby = page.getByRole('dialog', { name: 'Menú de OPERACIÓN BAFLE' }); await startMode(page, '2 · EL METRO')
  const game = page.getByRole('application', { name: 'Operación Bafle' }); await expect(game.locator('canvas')).toBeVisible()
  await expect(game).toHaveAttribute('data-mission', 'metro')
  await page.keyboard.down('ArrowRight'); await page.keyboard.down('j')
  await expect.poll(async () => Number(await game.getAttribute('data-score')), { timeout: 20_000 }).toBeGreaterThan(0)
  // The phone's Back pauses first, then returns to the game's menu.
  await page.keyboard.up('ArrowRight'); await page.keyboard.up('j')
  await page.goBack(); await expect(page.getByRole('dialog', { name: 'Pausa' })).toBeVisible()
  // The game re-arms Back in the next task; a busy renderer can delay it past the dialog.
  await expect.poll(() => page.evaluate(() => Boolean(window.history.state?.danzStep))).toBe(true)
  await page.goBack(); await expect(lobby).toBeVisible()
  expect(errors).toEqual([])
})

for (const [id, name] of [['garaje', '3 · EL GARAJE'], ['azotea', '4 · LA AZOTEA']] as const) test(`OPERACIÓN BAFLE: la misión ${name} arranca, se juega y conserva el récord antiguo`, async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => { if (!localStorage.getItem('danz-bafle-v3')) localStorage.setItem('danz-bafle-v3', JSON.stringify({ best: 12340, medal: 'PLATA', music: false })) })
  await page.goto('/?seccion=arcade&juego=operacion-bafle')
  const lobby = page.getByRole('dialog', { name: 'Menú de OPERACIÓN BAFLE' }); await expect(lobby.getByText(/RÉCORD 12.340/)).toBeVisible()
  await startMode(page, name)
  const game = page.getByRole('application', { name: 'Operación Bafle' }); await expect(game.locator('canvas')).toBeVisible(); await expect(game).toHaveAttribute('data-mission', id)
  await page.keyboard.down('ArrowRight'); await page.keyboard.down('j')
  await expect.poll(async () => Number(await game.getAttribute('data-score')), { timeout: 20_000 }).toBeGreaterThan(0)
  await page.keyboard.up('ArrowRight'); await page.keyboard.up('j'); expect(errors).toEqual([])
})

test('OPERACIÓN BAFLE: se abre desde la biblioteca y al salir vuelve a ella', async ({ page }) => {
  await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice-bafle').click()
  const lobby = page.getByRole('dialog', { name: 'Menú de OPERACIÓN BAFLE' }); await expect(lobby).toBeVisible()
  await lobby.getByRole('button', { name: 'Volver a la biblioteca ARCADANZ' }).click()
  await expect(page.locator('.arcade-choice-bafle')).toBeVisible()
})

test('OPERACIÓN BAFLE: al caer y al ganar, el panel sale solo, sin tocar nada', async ({ page }) => {
  await page.goto('/?seccion=arcade&juego=operacion-bafle')
  await page.getByRole('dialog', { name: 'Menú de OPERACIÓN BAFLE' }).getByRole('button', { name: 'JUGAR AHORA' }).click()
  const game = page.getByRole('application', { name: 'Operación Bafle' }); await expect(game.locator('canvas')).toBeVisible(); await expect(game.locator('.bafle-loading')).toHaveCount(0)
  // The rules are only reachable in the development build; a published one is covered by the unit tests.
  test.skip(!await page.evaluate(() => '__bafle' in window), 'sin acceso a las reglas')
  type Debug = { g: { hero: { hearts: number; safe: number; y: number; x: number }; phase: string; since: number; rescued: number; captives: unknown[] } }
  const rules = (f: 'die' | 'win') => page.evaluate(f => { const { g } = (window as unknown as { __bafle: Debug }).__bafle; if (f === 'die') Object.assign(g.hero, { hearts: 1, safe: 0, x: 61.5, y: -4 }); else { g.phase = 'win'; g.since = 0 } }, f)
  await rules('die'); const down = page.getByRole('dialog', { name: 'Te han mandado a dormir' }); await expect(down).toBeVisible({ timeout: 15_000 })
  await expect(down).toContainText('Fue el hoyo')
  await down.getByRole('button', { name: /SEGUIR/ }).click(); await expect(down).toHaveCount(0)
  await rules('win'); await expect(page.getByRole('dialog', { name: 'Misión cumplida' })).toBeVisible({ timeout: 15_000 })
})

test('OPERACIÓN BAFLE: la palanca nace bajo el pulgar y un tironcito desde FUEGO salta sin dejar de disparar', async ({ page }) => {
  await page.goto('/?seccion=arcade&juego=operacion-bafle')
  await page.getByRole('dialog', { name: 'Menú de OPERACIÓN BAFLE' }).getByRole('button', { name: 'JUGAR AHORA' }).click()
  const game = page.getByRole('application', { name: 'Operación Bafle' }); await expect(game.locator('canvas')).toBeVisible(); await expect(game.locator('.bafle-loading')).toHaveCount(0)
  test.skip(!await page.evaluate(() => '__bafle' in window), 'sin acceso a las reglas')
  const hero = () => page.evaluate(() => { const { hero: h, shots } = (window as unknown as { __bafle: { g: { hero: { x: number; y: number }; shots: unknown[] } } }).__bafle.g; return { x: h.x, y: h.y, shots: shots.length } })
  const zone = (await game.getByRole('group', { name: /Palanca/ }).boundingBox())!, from = await hero()
  await page.mouse.move(zone.x + zone.width - 45, zone.y + 30); await page.mouse.down(); await page.mouse.move(zone.x + zone.width - 5, zone.y + 30)
  await expect.poll(async () => (await hero()).x).toBeGreaterThan(from.x + .5); await page.mouse.up()
  const fire = (await game.getByRole('button', { name: 'FUEGO' }).boundingBox())!, x = fire.x + fire.width / 2, y = fire.y + fire.height / 2
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y - 32)
  await expect.poll(async () => (await hero()).y, { intervals: [30] }).toBeGreaterThan(.2); expect((await hero()).shots).toBeGreaterThan(0); await page.mouse.up()
})

test('OPERACIÓN BAFLE: NOCHE ENTERA encadena misiones, reparte tres rondas y guarda los sellos', async ({ page }) => {
  test.setTimeout(90_000) // Two missions and five panels: a slow renderer needs more than the usual half minute.
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => { if (!localStorage.getItem('danz-bafle-v3')) localStorage.setItem('danz-bafle-v3', JSON.stringify({ mission: 'noche', music: false, calm: true, lefty: true })) })
  await page.goto('/?seccion=arcade&juego=operacion-bafle')
  await page.getByRole('dialog', { name: 'Menú de OPERACIÓN BAFLE' }).getByRole('button', { name: 'JUGAR AHORA' }).click()
  const game = page.getByRole('application', { name: 'Operación Bafle' }); await expect(game.locator('canvas')).toBeVisible(); await expect(game.locator('.bafle-loading')).toHaveCount(0)
  await expect(game).toHaveAttribute('data-mission', 'calle'); await expect(game).toHaveClass(/is-lefty/); await expect(game.getByLabel('5 vidas')).toBeVisible()
  // Left-handed: FUEGO is on the left of the stick.
  const fire = (await game.getByRole('button', { name: 'FUEGO' }).boundingBox())!, zone = (await game.getByRole('group', { name: /Palanca/ }).boundingBox())!; expect(fire.x).toBeLessThan(zone.x + zone.width / 2)
  test.skip(!await page.evaluate(() => '__bafle' in window), 'sin acceso a las reglas')
  type Debug = { g: { hero: { hearts: number; safe: number }; phase: string; since: number; score: number; fx: unknown[]; secrets: { found: boolean }[] } }
  const end = (phase: 'dead' | 'win') => page.evaluate(phase => { const { g } = (window as unknown as { __bafle: Debug }).__bafle; if (phase === 'win') { g.secrets.forEach(s => { s.found = true }); g.score = 7000; g.fx.push({ type: 'win', x: 0, y: 0 }) } g.phase = phase; g.since = 0 }, phase)
  await end('win'); const won = page.getByRole('dialog', { name: 'Misión cumplida' }); await expect(won).toBeVisible({ timeout: 15_000 }); await won.getByRole('button', { name: 'SIGUE · EL METRO' }).click()
  await expect(game).toHaveAttribute('data-mission', 'metro'); await expect(game.locator('.bafle-loading')).toHaveCount(0); await expect.poll(async () => Number(await game.getAttribute('data-score'))).toBeGreaterThanOrEqual(7000)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('danz-bafle-v3')!).seals.calle)).toContain('discos')
  const down = page.getByRole('dialog', { name: 'Te han mandado a dormir' })
  for (let i = 0; i < 3; i++) { await page.evaluate(() => { (window as unknown as { __bafle: Debug }).__bafle.g.hero.hearts = 0 }); await end('dead'); await expect(down).toBeVisible({ timeout: 15_000 }); await down.getByRole('button', { name: /SEGUIR/ }).click(); await expect(down).toHaveCount(0) }
  await end('dead'); await expect(down.getByText('SE ACABÓ LA NOCHE')).toBeVisible({ timeout: 15_000 }); await expect(down.getByRole('button', { name: /SEGUIR/ })).toHaveCount(0)
  expect(errors).toEqual([])
})

test('OPERACIÓN BAFLE: en un móvil estrecho caben todos los mandos, sin pisarse', async ({ page }) => {
  // En pantalla completa el navegador no deja cambiar el tamaño de la ventana.
  await page.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 720 }); await page.goto('/?seccion=arcade&juego=operacion-bafle')
    await page.getByRole('dialog', { name: 'Menú de OPERACIÓN BAFLE' }).getByRole('button', { name: 'JUGAR AHORA' }).click()
    const game = page.getByRole('application', { name: 'Operación Bafle' }), box = async (s: string) => (await game.locator(s).boundingBox())!
    await expect(game.locator('.bafle-pad')).toBeVisible(); const stick = await box('.bafle-stick'), jump = await box('.is-jump'), fire = await box('.is-fire')
    expect(stick.x).toBeGreaterThanOrEqual(0); expect(stick.x + stick.width).toBeLessThanOrEqual(jump.x); expect(jump.x + jump.width).toBeLessThanOrEqual(fire.x); expect(fire.x + fire.width).toBeLessThanOrEqual(width - 8)
  }
})

test('OPERACIÓN BAFLE: un móvil que ya bajó la calidad sigue viendo la calle entera', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'Depende de la tarjeta gráfica, no del tamaño'); test.setTimeout(90_000)
  const broken: string[] = []; page.on('console', m => { if (/INVALID_OPERATION/.test(m.text())) broken.push(m.text()) })
  await page.addInitScript(() => sessionStorage.setItem('danz-bafle-quality', '[1,true,true]')); await page.goto('/?seccion=arcade&juego=operacion-bafle&bafle=full')
  await page.getByRole('dialog', { name: 'Menú de OPERACIÓN BAFLE' }).getByRole('button', { name: 'JUGAR AHORA' }).click()
  await expect(page.locator('.bafle canvas')).toBeVisible(); await expect(page.locator('.bafle-loading')).toHaveCount(0, { timeout: 60_000 }); await page.waitForTimeout(1500)
  expect(broken).toEqual([])
})

test('OPERACIÓN BAFLE: el arma guardada se cambia con un toque y la pausa tiene los ajustes', async ({ page }) => {
  await page.goto('/?seccion=arcade&juego=operacion-bafle')
  await page.getByRole('dialog', { name: 'Menú de OPERACIÓN BAFLE' }).getByRole('button', { name: 'JUGAR AHORA' }).click()
  const game = page.getByRole('application', { name: 'Operación Bafle' }); await expect(game.locator('canvas')).toBeVisible(); await expect(game.locator('.bafle-loading')).toHaveCount(0)
  test.skip(!await page.evaluate(() => '__bafle' in window), 'sin acceso a las reglas')
  type Debug = { g: { hero: { weapon: string; ammo: number; spare: unknown; safe: number } } }
  await page.evaluate(() => Object.assign((window as unknown as { __bafle: Debug }).__bafle.g.hero, { weapon: 'laser', ammo: 40, spare: { weapon: 'humo', ammo: 9 }, safe: 99 }))
  await game.getByRole('button', { name: 'Cambiar a HUMO' }).dispatchEvent('pointerdown', { pointerId: 3, bubbles: true }); await expect(game.getByRole('button', { name: 'Cambiar a LÁSER' })).toBeVisible()
  await game.getByRole('button', { name: 'Pausa' }).click(); const pause = page.getByRole('dialog', { name: 'Pausa' })
  await pause.getByRole('button', { name: 'ZURDOS: NO' }).click(); await expect(game).toHaveClass(/is-lefty/); await pause.getByRole('button', { name: 'MENOS MOVIMIENTO: NO' }).click()
  await pause.getByRole('button', { name: 'EMPEZAR DE NUEVO' }).click(); await expect(pause).toHaveCount(0); await expect(game).toHaveAttribute('data-score', '0')
})

test('OPERACIÓN BAFLE: pasar el acta, orden del día y ropa por sellos', async ({ page }) => {
  test.setTimeout(90_000) // Three games in a row.
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: async (d: { url: string }) => { (window as unknown as { sent: string }).sent = d.url }, configurable: true }) })
  await page.goto('/?seccion=arcade&juego=operacion-bafle')
  const menu = page.getByRole('dialog', { name: 'Menú de OPERACIÓN BAFLE' }), game = page.getByRole('application', { name: 'Operación Bafle' }), won = page.getByRole('dialog', { name: 'Misión cumplida' })
  const ready = async () => { await expect(game.locator('canvas')).toBeVisible(); await expect(game.locator('.bafle-loading')).toHaveCount(0) }
  await menu.getByRole('button', { name: 'JUGAR AHORA' }).click(); await ready()
  test.skip(!await page.evaluate(() => '__bafle' in window), 'sin acceso a las reglas')
  type Debug = { g: { phase: string; since: number; score: number; fx: unknown[] } }
  const win = (score: number) => page.evaluate(score => { const { g } = (window as unknown as { __bafle: Debug }).__bafle; g.score = score; g.phase = 'win'; g.since = 0; g.fx.push({ type: 'win', x: 0, y: 0 }) }, score)
  await win(5000); await won.getByRole('button', { name: 'PASAR EL ACTA' }).click({ timeout: 15_000 })
  const link = await expect.poll(() => page.evaluate(() => (window as unknown as { sent?: string }).sent)).toContain('acta=1-1-').then(() => page.evaluate(() => (window as unknown as { sent: string }).sent))
  // Whoever opens it finds the challenge, and the address forgets it.
  await page.goto(link); await expect(menu.getByText('5000 puntos a batir')).toBeVisible(); await expect(page).not.toHaveURL(/acta=/)
  await menu.getByRole('button', { name: 'ACEPTAR EL RETO' }).click(); await ready(); await expect(game.getByText('A BATIR 5000')).toBeVisible()
  await win(5600); await expect(won.getByText('ACTA FIRMADA: 600 puntos por encima')).toBeVisible({ timeout: 15_000 }); await expect(won.getByRole('button', { name: 'DEVOLVER EL ACTA' })).toBeVisible()
  // The one of the day keeps its best and leaves the records alone. Three seals, new clothes.
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('danz-bafle-v3')!); localStorage.setItem('danz-bafle-v3', JSON.stringify({ ...s, outfit: 'oro', seals: { calle: ['discos', 'limpio', 'conga'] } })) })
  await page.goto('/?seccion=arcade&juego=operacion-bafle&reto=hoy'); await expect(page.locator('.lobby-now b')).toContainText('ORDEN DEL DÍA')
  await menu.getByRole('button', { name: 'JUGAR AHORA' }).click(); await ready(); await win(7777)
  const late = page.getByRole('button', { name: 'VER RESULTADO' }); await expect(late.or(won)).toBeVisible({ timeout: 15_000 }); if (await late.isVisible()) await late.click()
  await expect(won.getByText('TU MEJOR DE HOY')).toBeVisible({ timeout: 15_000 })
  // The one of today is sent with its day and its score, and an old one says so.
  await won.getByRole('button', { name: 'RETAR A ALGUIEN' }).click(); await expect.poll(() => page.evaluate(() => (window as unknown as { sent?: string }).sent)).toMatch(/reto=hoy&acta=d-[0-9a-z]{3}-/)
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('danz-bafle-v3')!)); expect(kept.daily).toMatchObject({ best: 7777, tries: 1 }); expect(kept.records.calle.score).toBe(5600); expect(kept.outfit).toBe('oro')
  await page.goto('/?seccion=arcade&juego=operacion-bafle&reto=hoy&acta=d-fkg-5zc'); await expect(menu.getByText('ESE RETO YA HA CADUCADO')).toBeVisible(); await menu.getByRole('button', { name: 'VER LA DE HOY' }).click(); await expect(menu.getByRole('button', { name: 'JUGAR AHORA' })).toBeVisible()
  // A damaged save never shuts the game.
  await page.evaluate(() => localStorage.setItem('danz-bafle-v3', '{"records":null,"seals":null,"daily":null,"learned":null}')); await page.reload(); await expect(menu.getByRole('button', { name: 'JUGAR AHORA' })).toBeVisible()
  expect(errors).toEqual([])
})
