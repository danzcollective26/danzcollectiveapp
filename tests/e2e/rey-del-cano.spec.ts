import { expect, test, type Page } from '@playwright/test'
import { sentLink, stubShare } from './helpers/share'
import { installMockSession } from './helpers/supabase'

// In-page Supabase double: the league functions answer from memory, the rules themselves are covered by tests/rey-del-cano-database.test.ts.
const league = async (page: Page, signedIn = false) => {
  if (signedIn) await installMockSession(page)
  const calls: string[] = []
  await page.route('https://danz-test.supabase.co/**', route => {
    const name = new URL(route.request().url()).pathname.split('/').pop()!
    if (name.startsWith('cano_')) calls.push(name)
    // Without a nickname there is no team yet; with it, the team's key comes back.
    if (name === 'cano_mia') return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(route.request().postDataJSON()?.p_apodo ? 'llave-de-prueba-0000' : null) })
    if (!name.startsWith('cano_') && signedIn) return route.fallback()
    return route.fulfill({ status: name.startsWith('cano_') ? 200 : 503, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: name === 'cano_liga' ? JSON.stringify({ pendiente: true, apodo: 'Ana' }) : '{}' })
  })
  return calls
}
// Software WebGL draws a frame every few seconds here, so the 3D loop rests while the menus are checked. The first-visit question is already answered.
const still = (page: Page) => page.addInitScript(() => { (window as unknown as { __quieto: number }).__quieto = 1; localStorage.setItem('reydelcano1', JSON.stringify({ visto2: true, visto3: true })) })
const open = async (page: Page) => {
  await still(page)
  await page.goto('/?seccion=arcade&juego=rey-del-cano')
  const game = page.frameLocator('iframe[title="Rey del Caño"]')
  await expect(game.locator('.portada')).toBeVisible({ timeout: 45_000 })
  return game
}

test('Rey del Caño opens from the test lab and leaves to where it came from', async ({ page }) => {
  test.slow(); await league(page); await still(page)
  // The game scripts share one scope: a repeated name silently drops a whole file, such as the live match.
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/test')
  await page.getByRole('button', { name: /PROBAR REY DEL CAÑO/ }).click()
  const game = page.frameLocator('iframe[title="Rey del Caño"]')
  await expect(game.locator('.portada')).toBeVisible({ timeout: 45_000 })
  expect(errors).toEqual([])
  await game.locator('#casa').click()
  await expect(page.locator('.cano-game')).toHaveCount(0)
})

test('the league asks for the app account and leads to it', async ({ page }) => {
  test.slow(); const calls = await league(page), game = await open(page)
  await game.locator('.p-cambiar').click(); await game.locator('[data-m=liga]').click()
  await game.getByRole('button', { name: /^Entrar con mi cuenta/ }).click()
  await expect(page.locator('.cano-game')).toHaveCount(0)
  await expect(page).toHaveURL(/seccion=cuenta/)
  expect(calls).toEqual([])
})

test('with the account open, joining takes only a nickname', async ({ page }) => {
  test.slow(); const calls = await league(page, true), game = await open(page)
  await game.locator('.p-cambiar').click(); await game.locator('[data-m=liga]').click()
  await game.getByLabel('Tu apodo en la liga').fill('Ana')
  await expect(game.getByLabel(/PIN/)).toHaveCount(0)
  await game.getByRole('button', { name: /^Apuntarme/ }).click()
  await expect(game.getByText(/está en la lista/)).toBeVisible()
  expect(calls).toContain('cano_mia'); expect(calls).toContain('cano_liga')
})

test('the character catalogue is searched and dresses the player', async ({ page }) => {
  test.slow(); await league(page); const game = await open(page)
  await game.locator('body').evaluate(() => { location.hash = '#plantilla' })
  await game.getByRole('button', { name: 'Empezar' }).click()
  await game.getByRole('radio', { name: 'Animales' }).click()
  await expect(game.locator('#eCat [data-per="tiburon"]')).toBeVisible()
  await game.getByLabel('Buscar personaje').fill('FONTANERO')
  await expect(game.locator('#eCat [data-per]')).toHaveCount(1)
  await game.locator('#eCat [data-per="fontanero"]').click()
  await expect(game.locator('#eCat [data-per="fontanero"]')).toHaveAttribute('aria-checked', 'true')
})

test('after a live match both phones can watch every goal', async ({ page, context }, info) => {
  test.slow()
  const other = await context.newPage(), games = []
  for (const p of [page, other]) { await league(p); games.push(await open(p)) }
  // Two phones in the same live match, over a local channel instead of the real one.
  for (const [i, p] of [page, other].entries()) await games[i]!.locator('body').evaluate((_, jefe) => new Promise<void>(done => {
    const w = window as any, Live = w.eval('Directo'), c = w.juego.contexto('pachanga')
    const red = new Live({ jefe, sala: 'x', est: null, cambia: () => {}, guarda: () => {}, abre: (n: string, on: (m: unknown) => void, ready: (y: boolean) => void) => { const b = new BroadcastChannel(n); b.onmessage = e => on(e.data); setTimeout(() => ready(true)); return { manda: (m: unknown) => b.postMessage(m), cierra: () => b.close() } }, empieza: () => {} })
    w.juego.jugar({ ...c, m: 'directo', cruce: 1, soyA: jefe, a: jefe ? c.a : c.b, b: jefe ? c.b : c.a, meta: 2, t: 150, regla: '', red }); done()
  }), i === 0)
  // The browser sleeps the page behind, so the test moves both clocks, without painting, until the second goal ends the match.
  const step = (i: number) => games[i]!.locator('body').evaluate(async (_, host) => {
    const w = window as any, { juego } = w, M = juego.M; w.__quieto = true; w.paint ??= juego.E.pintar; juego.E.pintar = () => {}
    for (let n = 0; n < 6; n++) juego.cuadro(1 / 30)
    if (host) { w.since ??= 0; w.since = M.fase === 'juego' ? w.since + .2 : 0; if (w.since > 1.5) { w.since = 0; Object.assign(M.b, { x: w.eval('L') + .5, y: .5, z: .4 }); M.gol(0) } }
    await new Promise(r => setTimeout(r, 5)); return M.fase as string
  }, i === 0)
  let phases = ['', '']; for (let n = 0; n < 200 && phases.some(f => f !== 'fin'); n++) phases = [await step(0), await step(1)]
  expect(phases).toEqual(['fin', 'fin'])
  for (const [i, p] of [page, other].entries()) {
    await p.bringToFront(); const g = games[i]!
    await g.getByRole('button', { name: 'Ver los goles' }).click({ timeout: 30_000 })
    await expect(g.locator('#repe')).toContainText('Gol 1 de 2'); await expect(g.locator('#repe')).toContainText(i ? '0 - 1' : '1 - 0')
    await step(i); await step(i); await g.locator('body').evaluate(() => { const w = window as any; w.juego.E.pintar = w.paint; w.juego.cuadro(1 / 30) }); await p.screenshot({ path: info.outputPath(`goal-${i}.png`) })
    // It goes on by itself, and the last one returns to the result.
    for (let n = 0; n < 40 && (await g.locator('#repe').textContent())!.includes('Gol 1'); n++) await step(i)
    await expect(g.locator('#repe')).toContainText('Gol 2 de 2'); await expect(g.locator('#repe')).toContainText(i ? '0 - 2' : '2 - 0')
    await g.locator('#hud').click({ position: { x: 150, y: 300 } })
    await expect(g.getByRole('button', { name: 'Volver a la liga' })).toBeVisible(); await expect(g.locator('#repe')).toBeHidden()
  }
})

test('the phone back button steps through the game before leaving it', async ({ page }) => {
  test.slow(); await league(page); const game = await open(page)
  await game.locator('.p-cambiar').click(); await game.locator('[data-m=historia]').click()
  await expect(game.getByRole('heading', { name: 'Historia' })).toBeVisible()
  await page.goBack()
  await expect(game.locator('.portada')).toBeVisible()
  await expect(page.locator('.cano-game')).toBeVisible()
})

test('the rival is told with a link that goes straight to the dressing room', async ({ page }, info) => {
  test.slow(); await page.setViewportSize({ width: 390, height: 844 }); await installMockSession(page); await stubShare(page); await still(page)
  const day = 864e5, at = (n: number) => new Date(Date.now() + n * day).toISOString()
  const view = { yo: 1, liga: { nombre: 'Liga del barrio', estado: 'jugando' }, equipos: [{ id: 1, apodo: 'Ana', banda: {} }, { id: 2, apodo: 'Beto', banda: {} }], cruces: [{ id: 7, a: 1, b: 2, j: 1, inicio: at(-1), limite: at(5), limiteD: at(12), res: {}, veces: 0 }] }
  await page.route('https://danz-test.supabase.co/rest/v1/rpc/cano_*', route => { const name = route.request().url().split('/').pop()!; return route.fulfill({ json: name === 'cano_mia' ? 'llave-de-prueba-0000' : name === 'cano_liga' ? view : name === 'cano_presente' ? { rival: false, sala: 'clave' } : {} }) })
  await page.goto('/?seccion=arcade&juego=rey-del-cano&sala=7')
  const game = page.frameLocator('iframe[title="Rey del Caño"]')
  await expect(game.getByRole('heading', { name: 'Vestuario' })).toBeVisible({ timeout: 45_000 })
  await page.screenshot({ path: info.outputPath('vestuario.png') })
  await game.getByRole('button', { name: 'Avisar a mi rival' }).click()
  await expect.poll(() => sentLink(page)).toBe('/?seccion=arcade&juego=rey-del-cano&sala=7')
  await expect(page).not.toHaveURL(/sala=/)
})
