import { expect, test, type Browser, type Page, type TestInfo } from '@playwright/test'
import { RealtimeHub } from './helpers/realtimeHub'
import { installMockSession, mockSupabase } from './helpers/supabase'

type State = { silla: { phase: string; seats: Array<{ id: string; alive: boolean; chair: number | null }>; chairs: number[]; champ: string | null }; people: Record<string, { x: number; y: number; dance: boolean; says: string[] }> }
const state = (page: Page) => page.evaluate(() => {
  const w = (window as any).__hotel
  return { silla: w.silla, people: Object.fromEntries([...w.people.values()].map((p: any) => [p.name, { x: p.x, y: p.y, dance: p.dance, says: p.says.map((s: any) => s.text) }])) }
}) as Promise<State>

async function enter(browser: Browser, info: TestInfo, hub: RealtimeHub | null, name: string, signedIn = false) {
  const { viewport, userAgent, hasTouch, isMobile } = info.project.use
  const context = await browser.newContext({ viewport, userAgent, hasTouch, isMobile, baseURL: info.project.use.baseURL, reducedMotion: 'reduce' })
  if (hub) await hub.attach(context); else await context.routeWebSocket(/realtime/, ws => ws.close())
  const page = await context.newPage()
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  if (signedIn) await installMockSession(page); else await mockSupabase(page)
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done') })
  await page.goto('/?seccion=arcade&juego=hotel')
  await page.getByLabel('¿Cómo te llamas aquí?').fill(name)
  await page.getByRole('button', { name: 'Entrar al club' }).click()
  await expect(page.locator('.hd-room')).toHaveAttribute('data-status', hub ? 'online' : 'offline')
  return { page, context, errors }
}

test('two people meet in the common room, walk, dance and chat', async ({ browser }, info) => {
  const hub = new RealtimeHub()
  const ana = await enter(browser, info, hub, 'Ana')
  await expect(ana.page.getByText('Solo la casa y tú')).toBeVisible()
  const beto = await enter(browser, info, hub, 'Beto', true)
  await expect(ana.page.getByText('2 de 12 en la sala')).toBeVisible()
  await expect(beto.page.getByText('2 de 12 en la sala')).toBeVisible()

  await ana.page.evaluate(() => (window as any).__hotel.walk(5, 5))
  await expect.poll(async () => { const p = (await state(beto.page)).people.Ana; return p && [p.x, p.y] }).toEqual([5, 5])
  await ana.page.getByRole('button', { name: 'Bailar' }).click()
  await expect.poll(async () => (await state(beto.page)).people.Ana?.dance).toBe(true)

  // A guest uses the ready-made lines; only an account writes freely, and links never get through.
  await expect(ana.page.getByLabel('Mensaje')).toHaveCount(0)
  await ana.page.getByRole('button', { name: 'Frases y gestos' }).click()
  await ana.page.getByRole('button', { name: '¡Temazo!' }).click()
  await expect.poll(async () => (await state(beto.page)).people.Ana?.says).toContain('¡Temazo!')
  await beto.page.getByLabel('Mensaje').fill('¿Bailas? https://malo.example/x')
  await beto.page.getByLabel('Mensaje').press('Enter')
  await expect.poll(async () => (await state(ana.page)).people.Beto?.says).toContain('¿Bailas? ···')

  await ana.page.getByRole('button', { name: /El Club/ }).click()
  await ana.page.getByRole('button', { name: 'Silenciar' }).click()
  await beto.page.getByLabel('Mensaje').fill('¿Me oyes?')
  await beto.page.getByLabel('Mensaje').press('Enter')
  await ana.page.waitForTimeout(500)
  expect((await state(ana.page)).people.Beto?.says).not.toContain('¿Me oyes?')

  await beto.context.close()
  await expect(ana.page.getByText('Solo la casa y tú')).toBeVisible()
  expect((await state(ana.page)).people.Beto).toBeUndefined()
  expect([...ana.errors, ...beto.errors]).toEqual([])
  await ana.context.close()
})

test('La Silla is shared, a tap takes a chair and the game survives its host leaving', async ({ browser }, info) => {
  test.setTimeout(75_000)
  const hub = new RealtimeHub()
  const ana = await enter(browser, info, hub, 'Ana'), beto = await enter(browser, info, hub, 'Beto')
  await expect(beto.page.getByText('2 de 12 en la sala')).toBeVisible()
  await beto.page.getByRole('button', { name: /Jugar a La Silla/ }).click()
  await ana.page.getByRole('button', { name: 'Me apunto' }).click()
  await expect(beto.page.getByText(/Beto, Ana/)).toBeVisible()
  await beto.page.getByRole('button', { name: 'Empezar ya' }).click()
  for (const p of [ana.page, beto.page]) await expect(p.locator('.hd-room')).toHaveAttribute('data-phase', 'music', { timeout: 10_000 })
  await expect(beto.page.locator('.hd-room')).toHaveAttribute('data-phase', 'stop', { timeout: 15_000 })
  // Beto is not the host: a real tap on the nearest free chair must be granted by Ana's screen.
  const spot = await beto.page.evaluate(() => {
    const w = (window as any).__hotel, me = w.self, tiles = [[11, 8], [11, 9], [11, 10], [11, 11], [13, 8], [13, 9], [13, 10], [13, 11]]
    const free = w.silla.chairs.filter((c: number) => !w.silla.seats.some((s: any) => s.chair === c))
    const [x, y] = free.map((c: number) => tiles[c]).sort((a: number[], b: number[]) => Math.hypot(a[0]! - me.x, a[1]! - me.y) - Math.hypot(b[0]! - me.x, b[1]! - me.y))[0]
    const scale = w.cam.k / Math.min(3, devicePixelRatio)
    return { x: w.cam.x + (16 * 16 + 24 + (x - y) * 16) * scale, y: w.cam.y + (72 + 24 + (x + y + 1) * 8) * scale }
  })
  await beto.page.mouse.click(spot.x, spot.y)
  await expect.poll(async () => { const s = await state(ana.page); return s.silla.seats[0]!.chair !== null || s.silla.phase }, { timeout: 5_000 }).toBe(true)
  await ana.context.close()
  await expect(beto.page.getByText('Solo la casa y tú')).toBeVisible()
  await expect(beto.page.locator('.hd-room')).toHaveAttribute('data-phase', 'win', { timeout: 45_000 })
  expect((await state(beto.page)).silla.champ).toBeTruthy()
  expect([...ana.errors, ...beto.errors]).toEqual([])
  await beto.context.close()
})

test('without a connection the club still opens with the house crew', async ({ browser }, info) => {
  const solo = await enter(browser, info, null, 'Sola')
  await expect(solo.page.getByText('Sin conexión · con la casa')).toBeVisible()
  await solo.page.getByRole('button', { name: /Jugar a La Silla/ }).click()
  await solo.page.getByRole('button', { name: 'Empezar ya' }).click()
  await expect(solo.page.locator('.hd-room')).toHaveAttribute('data-phase', 'music', { timeout: 10_000 })
  expect((await state(solo.page)).silla.seats).toHaveLength(4)
  await solo.page.getByRole('button', { name: 'Dejar la partida' }).click()
  await expect(solo.page.locator('.hd-room')).toHaveAttribute('data-phase', 'idle', { timeout: 10_000 })
  expect(await solo.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await solo.page.getByRole('button', { name: 'Salir del hotel' }).click()
  await expect(solo.page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
  expect(solo.errors).toEqual([])
  await solo.context.close()
})
