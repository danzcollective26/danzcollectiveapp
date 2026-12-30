import { startMode } from './consoleMenus'
import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page) => {
  await page.goto('/?seccion=arcade&juego=la-maleta')
  await page.getByRole('button', { name: /JUGAR AHORA/ }).click()
  await page.getByRole('button', { name: 'VAMOS' }).click({ timeout: 20_000 })
  await expect(page.locator('.maleta-canvas')).toBeVisible({ timeout: 20_000 })
}

test('LA MALETA is offered in the test lab', async ({ page }) => {
  await page.goto('/test')
  await page.getByRole('button', { name: /PROBAR LA MALETA/ }).click()
  await expect(page.getByRole('button', { name: /JUGAR AHORA/ })).toBeVisible({ timeout: 20_000 })
})

test('one finger drops pieces, two alike join, and the case pauses and leaves', async ({ page }) => {
  test.slow()
  await open(page)
  const game = page.locator('.maleta'), box = (await page.locator('.maleta-stage').boundingBox())!
  await expect.poll(async () => {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * .45); await page.mouse.down(); await page.mouse.up()
    return Number(await game.getAttribute('data-score'))
  }, { timeout: 60_000, intervals: [900] }).toBeGreaterThan(0)
  await page.keyboard.press('p')
  const pause = page.getByRole('dialog', { name: 'Pausa' })
  await expect(pause).toBeVisible()
  await pause.getByRole('button', { name: 'SEGUIR' }).click()
  await expect(pause).toHaveCount(0)
  await page.getByRole('button', { name: 'Pausa' }).click()
  await pause.getByRole('button', { name: 'SALIR' }).click()
  await expect(page.getByRole('button', { name: /JUGAR AHORA/ })).toBeVisible()
})

for (const [name, width, height] of [['portrait', 390, 844], ['small phone', 320, 568], ['landscape', 844, 390], ['desktop', 1280, 900]] as const) test(`the panels fit without covering each other: ${name}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await page.addInitScript(() => localStorage.setItem('danz-maleta-gira-v1', '[3]')); await page.goto('/?seccion=arcade&juego=la-maleta'); await page.getByRole('button', { name: /JUGAR AHORA/ }).click()
  await page.getByRole('button', { name: /^Bolo 2: / }).click(); await page.getByRole('button', { name: 'VAMOS' }).click(); await expect(page.locator('.maleta-canvas')).toBeVisible({ timeout: 20_000 }); await expect(page.locator('.maleta-next img').first()).toBeVisible()
  const rects = await page.evaluate(() => ['.maleta-icon', '.maleta-score', '.maleta-goals', '.maleta-next', '.maleta-foot ol', '.maleta-shake'].map(q => { const r = document.querySelector(q)!.getBoundingClientRect(); return { q, l: r.left, t: r.top, r: r.right, b: r.bottom } }))
  if (width > height * 1.15) for (const r of rects) expect(r.r < width * .32 || r.l > width * .68, `${r.q} leaves the case free`).toBe(true)
  for (const a of rects) {
    expect(a.l, a.q).toBeGreaterThanOrEqual(0); expect(a.t, a.q).toBeGreaterThanOrEqual(0); expect(a.r, a.q).toBeLessThanOrEqual(width); expect(a.b, a.q).toBeLessThanOrEqual(height)
    for (const b of rects) if (a !== b) expect(a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1, `${a.q} / ${b.q}`).toBe(false)
  }
})

test('LA GIRA opens its gigs in order, explains the news and MALETA LIBRE stays as it was', async ({ page }) => {
  // Two 3D loads, each allowed 20 s below, do not fit in the default 30 s on a slow machine.
  test.setTimeout(60_000)
  await page.addInitScript(() => localStorage.setItem('danz-maleta-gira-v1', '[3,2,3,1,3,2]'))
  await page.goto('/?seccion=arcade&juego=la-maleta')
  await page.getByRole('button', { name: /JUGAR AHORA/ }).click()
  const map = page.getByRole('dialog', { name: 'LA GIRA' })
  await expect(map.getByLabel('14 de 45 estrellas')).toBeVisible()
  await expect(map.getByRole('button', { name: 'Bolo 8, cerrado' })).toBeDisabled()
  await map.getByRole('button', { name: /Bolo 7: EL CHIRINGUITO/ }).click()
  const card = page.getByRole('dialog', { name: 'Bolo 7: EL CHIRINGUITO' })
  await expect(card.getByText('ECHA 2 TRASTOS')).toBeVisible({ timeout: 20_000 }); await expect(card.getByText(/sale volando/)).toBeVisible()
  await card.getByRole('button', { name: 'VAMOS' }).click(); await expect(card).toHaveCount(0)
  await expect(page.locator('.maleta-goals li')).toHaveCount(2)
  await page.keyboard.press('p'); await page.getByRole('dialog', { name: 'Pausa' }).getByRole('button', { name: 'VER LA GIRA' }).click()
  await expect(map).toBeVisible(); await map.getByRole('button', { name: 'Volver' }).click()
  await startMode(page, 'LIBRE')
  await expect(page.locator('.maleta-canvas')).toBeVisible({ timeout: 20_000 }); await expect(page.locator('.maleta-goals')).toHaveCount(0)
})

test('the library shows LA MALETA with its cover and leaving goes back there', async ({ page }) => {
  await page.goto('/?seccion=arcade')
  const card = page.locator('.arcade-choice-maleta')
  await expect.poll(() => card.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
  await card.click()
  await expect(page.getByRole('button', { name: /JUGAR AHORA/ })).toBeVisible(); await expect(page).toHaveURL(/juego=la-maleta/)
  await page.getByRole('button', { name: 'Volver a la biblioteca ARCADANZ' }).click()
  await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
})

test('the phone Back button goes one step at a time: pause, menu, library', async ({ page }) => {
  await page.goto('/?seccion=arcade'); await page.locator('.arcade-choice-maleta').click()
  await startMode(page, 'LIBRE')
  await expect(page.locator('.maleta-canvas')).toBeVisible({ timeout: 20_000 })
  await page.goBack(); await expect(page.getByRole('dialog', { name: 'Pausa' })).toBeVisible()
  // The game re-arms Back in the next task; a busy renderer can delay it past the dialog.
  await expect.poll(() => page.evaluate(() => Boolean(window.history.state?.danzStep))).toBe(true)
  await page.goBack(); await expect(page.getByRole('button', { name: /JUGAR AHORA/ })).toBeVisible()
  await page.goBack(); await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
})

test('the big gigs give a case that can be worn in every mode', async ({ page }) => {
  await page.addInitScript(() => { if (!localStorage.getItem('danz-maleta-gira-v1')) localStorage.setItem('danz-maleta-gira-v1', '[3,2,3,1,3,2,1,1,1]') })
  await page.goto('/?seccion=arcade&juego=la-maleta')
  await page.getByRole('button', { name: /JUGAR AHORA/ }).click()
  const map = page.getByRole('dialog', { name: 'LA GIRA' }), cases = page.getByRole('group', { name: 'Tu maleta' })
  await map.getByRole('button', { name: /Bolo 10: EL AFTER/ }).click()
  await expect(page.getByRole('dialog', { name: 'Bolo 10: EL AFTER' }).getByText('LA DEL AFTER')).toBeVisible({ timeout: 20_000 })
  await page.getByRole('button', { name: 'VER LA GIRA' }).click(); await map.getByRole('button', { name: 'Volver' }).click(); await page.getByRole('button', { name: 'Ajustes' }).click()
  await expect(cases.getByRole('button', { name: 'LA DE ORO: se gana en el bolo 15' })).toBeDisabled()
  await cases.getByRole('button', { name: 'LA ÁCIDA' }).click()
  await expect(cases.getByRole('button', { name: 'LA ÁCIDA' })).toHaveAttribute('aria-pressed', 'true')
  await page.reload(); await page.getByRole('button', { name: 'Ajustes' }).click()
  await expect(page.getByRole('group', { name: 'Tu maleta' }).getByRole('button', { name: 'LA ÁCIDA' })).toHaveAttribute('aria-pressed', 'true')
})

test('CON OBSTÁCULOS starts at once, says what is inside and changes it as pieces fall', async ({ page }) => {
  test.slow() // it adds up to more than 30 s on a machine without a graphics card
  // Three pieces per change instead of fifteen: dropping fifteen one by one is too slow without a graphics card.
  await page.route('**/maleta/obstacles.ts*', async route => { const response = await route.fetch(); await route.fulfill({ response, body: (await response.text()).replace(/CHANGE = 15/, 'CHANGE = 3') }) })
  await page.goto('/?seccion=arcade&juego=la-maleta')
  await startMode(page, 'CON OBSTÁCULOS')
  await expect(page.locator('.maleta-banner')).toContainText('PIVOTES'); await expect(page.locator('.maleta-change')).toHaveText('CAMBIA EN 3')
  await expect(page.getByRole('list', { name: 'Encargo' })).toHaveCount(0)
  for (let i = 2; i > 0; i--) await expect(async () => { if (await page.locator('.maleta-change').textContent() !== `CAMBIA EN ${i}`) await page.keyboard.press(i % 3 ? 'Space' : 'ArrowDown'); await expect(page.locator('.maleta-change')).toHaveText(`CAMBIA EN ${i}`, { timeout: 400 }) }).toPass({ timeout: 8000 })
  await expect(async () => { await page.keyboard.press('Space'); await expect(page.getByRole('status').first()).toContainText('CINTA', { timeout: 400 }) }).toPass({ timeout: 8000 })
  await page.keyboard.press('p'); await page.getByRole('dialog', { name: 'Pausa' }).getByRole('button', { name: 'SALIR' }).click(); await expect(page.getByRole('button', { name: /JUGAR AHORA/ })).toBeVisible()
})

// Two levels with nothing in the way: one asks for a ball, the other for two that join.
const easyShots = (page: Page) => page.route('**/maleta/shotLevels.ts*', async route => { const response = await route.fetch(); await route.fulfill({ response, body: (await response.text()).replace(/SHOT_LEVELS = /, 'SHOT_LEVELS = [0, 1].map(goal => ({ box: { x: 5, w: 3 }, bars: [], goal, queue: [0, 0, 0, 0, 0, 0] })) || ') }) })

test('LA BOLA opens level after level: get the ball in and the next one opens', async ({ page }) => {
  // A ball takes as long to fall as the machine needs to draw it: a slow one gets more time, not a different test.
  test.slow()
  await easyShots(page); await page.goto('/?seccion=arcade&juego=la-maleta'); await startMode(page, 'LA BOLA')
  const map = page.getByRole('dialog', { name: 'LA BOLA' }); await expect(map.getByRole('button', { name: 'Nivel 2, cerrado' })).toBeDisabled()
  await map.getByRole('button', { name: /^Nivel 1\./ }).click()
  // The first level of a zone says where you are, what is new and what you win there.
  const door = page.getByRole('dialog', { name: 'Zona 1: LA COLA' }); await expect(door).toContainText('EN LISTA', { timeout: 20_000 }); await door.getByRole('button', { name: 'VAMOS' }).click()
  await expect(page.locator('.maleta-goals')).toContainText('0/1')
  await page.keyboard.press('Space')
  const end = page.getByRole('dialog', { name: 'Fin de la partida' }); await expect(end.getByLabel('3 de 3 estrellas')).toBeVisible({ timeout: 40_000 })
  await end.getByRole('button', { name: 'SIGUIENTE NIVEL' }).click(); await expect(page.locator('.maleta-next')).toHaveAttribute('aria-label', 'Sigue: bola rosa')
})

test('LA BOLA joins two balls alike and keeps the stars', async ({ page }) => {
  test.slow()
  await page.addInitScript(() => { if (!localStorage.getItem('danz-maleta-bola-v1')) localStorage.setItem('danz-maleta-bola-v1', '[3]') })
  await easyShots(page); await page.goto('/?seccion=arcade&juego=la-maleta'); await startMode(page, 'LA BOLA')
  const map = page.getByRole('dialog', { name: 'LA BOLA' }), end = page.getByRole('dialog', { name: 'Fin de la partida' })
  await map.getByRole('button', { name: /^Nivel 2\. 0/ }).click(); await expect(page.locator('.maleta-goals')).toContainText('0/1')
  // However slow the machine draws, it throws again only while the level is not over. A third ball still leaves three stars.
  await expect(async () => { if (!await end.isVisible()) await page.keyboard.press('Space'); await expect(end.getByLabel('3 de 3 estrellas')).toBeVisible({ timeout: 2500 }) }).toPass({ timeout: 45_000 })
  await end.getByRole('button', { name: 'VER NIVELES' }).click(); await expect(map.getByRole('button', { name: /^Nivel 2\. 3/ })).toBeEnabled(); await expect(map).toContainText('6/')
  await map.getByRole('button', { name: 'Volver' }).click(); await expect(page.getByRole('button', { name: /JUGAR AHORA/ })).toBeVisible()
})

test('a game left halfway waits where it was, also after closing the app', async ({ page }) => {
  test.slow()
  await page.goto('/?seccion=arcade&juego=la-maleta'); await startMode(page, 'LIBRE')
  const game = page.locator('.maleta'), pause = page.getByRole('dialog', { name: 'Pausa' })
  await expect(page.locator('.maleta-canvas')).toBeVisible({ timeout: 20_000 })
  await expect.poll(async () => { await page.keyboard.press('Space'); return Number(await game.getAttribute('data-score')) }, { timeout: 60_000, intervals: [900] }).toBeGreaterThan(0)
  await page.keyboard.press('p'); await expect(pause).toBeVisible(); const score = await game.getAttribute('data-score')
  await page.reload(); await expect(page.locator('body')).toContainText('Te espera a medias')
  await page.getByRole('button', { name: /JUGAR AHORA/ }).click()
  await expect(pause).toContainText('TE ESTABA ESPERANDO', { timeout: 20_000 }); await expect(game).toHaveAttribute('data-score', score!)
  // Starting again asks once: the first tap does not throw it away.
  await pause.getByRole('button', { name: 'REPETIR' }).click(); await expect(pause).toContainText('¿EMPEZAR OTRA VEZ?'); await pause.getByRole('button', { name: 'NO, SIGO' }).click()
  await pause.getByRole('button', { name: 'CÓMO JUGAR' }).click(); await expect(page.getByRole('dialog', { name: 'Cómo jugar' })).toContainText('MENEO'); await page.getByRole('button', { name: 'ENTENDIDO' }).click()
  await pause.getByRole('button', { name: 'SOLO EFECTOS' }).click(); await expect(pause.getByRole('button', { name: 'SOLO EFECTOS' })).toHaveAttribute('aria-pressed', 'true')
  await pause.getByRole('button', { name: 'SEGUIR' }).click(); await expect(pause).toHaveCount(0)
})

test('looking at another gig does not lose the one left halfway, and leaving LA DE HOY keeps its mark for the tables', async ({ page }) => {
  test.slow()
  await page.addInitScript(() => { if (!localStorage.getItem('danz-maleta-gira-v1')) localStorage.setItem('danz-maleta-gira-v1', '[3]') })
  await page.goto('/?seccion=arcade&juego=la-maleta'); await startMode(page, 'LA GIRA')
  const map = page.getByRole('dialog', { name: 'LA GIRA' }), pause = page.getByRole('dialog', { name: 'Pausa' }), left = page.locator('.maleta-score b')
  // A second tap in the place of JUGAR is ignored for a moment, and on a tablet the second gig is right there.
  await expect(map).toBeVisible(); await page.waitForTimeout(500)
  await map.getByRole('button', { name: /^Bolo 2: / }).click(); await page.getByRole('button', { name: 'VAMOS' }).click()
  await expect.poll(async () => { await page.keyboard.press('Space'); return Number(await left.textContent()) }, { timeout: 40_000, intervals: [900] }).toBeLessThan(13)
  await page.waitForTimeout(900); await page.keyboard.press('p'); const pieces = await left.textContent(); await pause.getByRole('button', { name: 'VER LA GIRA' }).click()
  await map.getByRole('button', { name: /^Bolo 1: / }).click(); await page.getByRole('button', { name: 'VER LA GIRA' }).click()
  await map.getByRole('button', { name: /^Bolo 2: .*A medias/ }).click(); await expect(pause).toContainText('TE ESTABA ESPERANDO', { timeout: 20_000 }); await expect(left).toHaveText(pieces!)
  await pause.getByRole('button', { name: 'VER LA GIRA' }).click(); await map.getByRole('button', { name: 'Volver' }).click()
  await startMode(page, 'LA DE HOY'); const game = page.locator('.maleta')
  await expect.poll(async () => { await page.keyboard.press('Space'); return Number(await game.getAttribute('data-score')) }, { timeout: 60_000, intervals: [900] }).toBeGreaterThan(0)
  await page.keyboard.press('p'); await pause.getByRole('button', { name: 'VER EL CALENDARIO' }).click()
  await expect(page.getByRole('dialog', { name: 'LA DE HOY' }).locator('[data-today][data-played]')).toHaveCount(1)
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('danz-arcade-ranking-claim-v1') ?? '{}').board)).toBe('maleta-hoy')
})

test('the gig of the week is over the tour and the calendar keeps every day', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 0, 13, 12)); await page.addInitScript(() => { localStorage.setItem('danz-maleta-gira-v1', '[3]'); localStorage.setItem('danz-maleta-dias-v1', '{"20261230":3107,"20270112":900,"20270111":1200}') })
  await page.goto('/?seccion=arcade&juego=la-maleta'); await startMode(page, 'LA DE HOY')
  const days = page.getByRole('dialog', { name: 'LA DE HOY' }); await expect(days).toContainText('ENERO 2027'); await expect(days.getByLabel('11: 1.200 puntos, la mejor del mes')).toBeVisible()
  await days.getByRole('button', { name: 'Mes anterior' }).click(); await expect(days.getByLabel('30: 3.107 puntos, la mejor del mes')).toBeVisible(); await days.getByRole('button', { name: 'Volver' }).click()
  await startMode(page, 'LA GIRA'); const map = page.getByRole('dialog', { name: 'LA GIRA' })
  await expect(map.getByRole('button', { name: /^El bolo de la semana: EL TARDEO/ })).toBeVisible(); await expect(map.getByRole('button', { name: /^Semana \d/ })).toHaveCount(2)
  await map.getByRole('button', { name: /^Semana 1: EL CUMPLE DE TU PRIMO/ }).click(); await expect(page.getByRole('dialog', { name: 'Semana 1: EL CUMPLE DE TU PRIMO' })).toContainText('Con 15 piezas', { timeout: 20_000 })
})

test('a dare opens on its own mode with the mark to beat, and only once', async ({ page }) => {
  await page.goto('/?seccion=arcade&juego=la-maleta&r=l3107-abc'); await expect(page.locator('.maleta-dare')).toContainText('TE RETAN: 3.107'); await expect(page).not.toHaveURL(/r=l3107/)
  await page.getByRole('button', { name: /JUGAR AHORA/ }).click(); await expect(page.locator('.maleta-score')).toContainText('RETO 3.107', { timeout: 20_000 })
  await page.goto('/?seccion=arcade&juego=la-maleta&r=h900-20250101'.replace('20250101', (20250101).toString(36))); await expect(page.locator('.maleta-dare')).toContainText('Hoy hay otra')
  // The short address, with its own picture, ends in the game with the dare on.
  await page.goto('/maleta/index.html?r=b1-2'); await expect(page.locator('.maleta-dare')).toContainText('TE RETAN: 2 ESTRELLAS', { timeout: 20_000 })
})
