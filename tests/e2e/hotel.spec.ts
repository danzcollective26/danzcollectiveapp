import { writeFileSync } from 'node:fs'
import { expect, test, type Browser, type Page, type TestInfo } from '@playwright/test'
import { RealtimeHub } from './helpers/realtimeHub'
import { fakeShare, sentLink } from './helpers/share'
import { installMockSession, mockSupabase } from './helpers/supabase'

type State = { silla: { phase: string; seats: Array<{ id: string; alive: boolean; chair: number | null }>; chairs: number[]; champ: string | null }; people: Record<string, { x: number; y: number; dance: boolean; says: string[] }> }
const state = (page: Page) => page.evaluate(() => {
  const w = (window as any).__hotel
  return { silla: w.game, people: Object.fromEntries([...w.people.values()].map((p: any) => [p.name, { x: p.x, y: p.y, dance: p.dance, says: p.says.map((s: any) => s.text) }])) }
}) as Promise<State>

/** Una cuenta por mote. */
const userOf = (name: string) => `11111111-1111-4111-8111-${Buffer.from(name).toString('hex').padStart(12, '0').slice(-12)}`
/** Entra en el hotel y, si se pide, va por el mapa a otra sala. */
async function enter(browser: Browser, info: TestInfo, hub: RealtimeHub | null, name: string, { signedIn = Boolean(hub), room = 'vestibulo', user = userOf(name) } = {}) {
  const { viewport, userAgent, hasTouch, isMobile } = info.project.use
  const context = await browser.newContext({ viewport, userAgent, hasTouch, isMobile, baseURL: info.project.use.baseURL, reducedMotion: 'reduce' })
  if (hub) await hub.attach(context); else await context.routeWebSocket(/realtime/, ws => ws.close())
  const page = await context.newPage()
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  if (signedIn) await installMockSession(page, user); else await mockSupabase(page)
  if (hub) await hub.serve(page)
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); localStorage.setItem('danz-hotel-normas-v1', '1') })
  await page.goto('/?seccion=arcade&juego=hotel')
  await page.getByLabel('¿Cómo te llamas aquí?').fill(name)
  await page.getByRole('button', { name: 'ENTRAR AL HOTEL' }).click()
  await arrived(page, 'vestibulo', hub && signedIn ? 'online' : 'offline')
  if (room !== 'vestibulo') { await travel(page, room); await arrived(page, room, hub && signedIn ? 'online' : 'offline') }
  return { page, context, errors }
}
async function arrived(page: Page, room: string, status?: string) {
  await expect(page.locator('.hd-room')).toHaveAttribute('data-room', room, { timeout: 12_000 })
  if (status) await expect(page.locator('.hd-room')).toHaveAttribute('data-status', status)
  await expect(page.locator('.hd-dark')).toHaveAttribute('data-on', 'false')
}
async function travel(page: Page, room: string) {
  await page.getByRole('button', { name: 'Mapa', exact: true }).click()
  await page.locator(`.hd-sheet [data-room=${room}]`).click()
}
/** Dos personas en la misma sala, lista la partida y ya empezada. */
async function pair(browser: Browser, info: TestInfo, room: string) {
  const hub = new RealtimeHub()
  const [ana, beto] = [await enter(browser, info, hub, 'Ana', { room }), await enter(browser, info, hub, 'Beto', { room })]
  await expect(ana.page.getByText('2 de 10 en la sala')).toBeVisible()
  return { hub, ana, beto }
}
async function openGame(page: Page, kind: string, bots = false) {
  await page.locator('.hd-play').click()
  await page.locator(`[data-kind=${kind}]`).getByRole('button', { name: bots ? 'Probar con bots' : 'Jugar con gente' }).click()
}
async function together(ana: Page, beto: Page, kind: string) {
  await openGame(beto, kind)
  await ana.getByRole('button', { name: 'Me apunto' }).click()
  await expect.poll(async () => (await state(beto)).silla.seats.length).toBe(2)
  await beto.getByRole('button', { name: 'Empezar ya' }).click()
}
const portal = (page: Page, name: string) => page.evaluate(name => { const w = (window as any).__hotel, p = w.scene.portals.find((q: any) => q.name === name); w.go({ x: p.x, y: p.y }, 'portal', p.i) }, name)

test('rooms are separate: you only see who shares yours, and doors take you to the next one', async ({ browser }, info) => {
  const hub = new RealtimeHub()
  const ana = await enter(browser, info, hub, 'Ana')
  await expect(ana.page.getByText('Nadie más por aquí')).toBeVisible()
  const beto = await enter(browser, info, hub, 'Beto')
  await expect(ana.page.getByText('2 de 10 en la sala')).toBeVisible()
  await expect(beto.page.getByText('2 de 10 en la sala')).toBeVisible()

  // Beto walks through the club's door: Ana is left alone and the map says where the others are.
  await portal(beto.page, 'El Club')
  await arrived(beto.page, 'club', 'online')
  await expect(ana.page.getByText('Nadie más por aquí')).toBeVisible()
  expect((await state(ana.page)).people.Beto).toBeUndefined()
  expect(await beto.page.evaluate(() => { const w = (window as any).__hotel; return [w.self.x, w.self.y] })).toEqual([0, 14])
  await ana.page.getByRole('button', { name: 'Mapa', exact: true }).click()
  await expect(ana.page.locator('.hd-sheet [data-room=club]')).toContainText('1')
  await ana.page.locator('.hd-sheet [data-room=club]').click()
  await arrived(ana.page, 'club', 'online')
  await expect(beto.page.getByText('2 de 10 en la sala')).toBeVisible()

  await ana.page.evaluate(() => (window as any).__hotel.walk(5, 5))
  await expect.poll(async () => { const p = (await state(beto.page)).people.Ana; return p && [p.x, p.y] }, { timeout: 10_000 }).toEqual([5, 5])
  await ana.page.getByRole('button', { name: 'Bailar' }).click()
  await expect.poll(async () => (await state(beto.page)).people.Ana?.dance).toBe(true)

  // Ready-made lines go straight to the room; what you write is signed by the server, and links never get through.
  await ana.page.getByRole('button', { name: 'Frases y gestos' }).click()
  await ana.page.getByRole('button', { name: '¡Temazo!' }).click()
  await expect.poll(async () => (await state(beto.page)).people.Ana?.says).toContain('¡Temazo!')
  await beto.page.getByLabel('Mensaje').fill('¿Bailas? https://malo.example/x')
  await beto.page.getByLabel('Mensaje').press('Enter')
  await expect.poll(async () => (await state(ana.page)).people.Beto?.says).toContain('¿Bailas? ···')

  await ana.page.getByRole('button', { name: /El Club/ }).click()
  await ana.page.getByRole('button', { name: 'Opciones de Beto' }).click()
  await ana.page.getByRole('button', { name: 'Bloquear' }).click()
  await beto.page.getByLabel('Mensaje').fill('¿Me oyes?')
  await beto.page.getByLabel('Mensaje').press('Enter')
  await ana.page.waitForTimeout(500)
  expect((await state(ana.page)).people.Beto?.says).not.toContain('¿Me oyes?')

  await beto.context.close()
  await expect(ana.page.getByText('Nadie más por aquí')).toBeVisible()
  expect((await state(ana.page)).people.Beto).toBeUndefined()
  expect([...ana.errors, ...beto.errors]).toEqual([])
  await ana.context.close()
})

test('La Silla is shared, a tap takes a chair and the game survives its host leaving', async ({ browser }, info) => {
  test.setTimeout(75_000)
  const { ana, beto } = await pair(browser, info, 'club')
  await openGame(beto.page, 'silla')
  // One person is not enough: the room says so instead of filling it with bots.
  await expect(beto.page.getByText(/espera gente/)).toBeVisible()
  await ana.page.getByRole('button', { name: 'Me apunto' }).click()
  await expect(beto.page.getByText(/empieza en/)).toBeVisible()
  await expect.poll(async () => (await state(ana.page)).silla.seats.length).toBe(2)
  await beto.page.getByRole('button', { name: 'Empezar ya' }).click()
  for (const p of [ana.page, beto.page]) await expect(p.locator('.hd-room')).toHaveAttribute('data-phase', 'music', { timeout: 10_000 })
  await expect(beto.page.locator('.hd-room')).toHaveAttribute('data-phase', 'stop', { timeout: 15_000 })
  // Beto is not the host: a real tap on the nearest free chair must be granted by Ana's screen.
  const spot = await beto.page.evaluate(() => {
    const w = (window as any).__hotel, me = w.self, tiles = [[11, 8], [11, 9], [11, 10], [11, 11], [13, 8], [13, 9], [13, 10], [13, 11]]
    const free = w.game.chairs.filter((c: number) => !w.game.seats.some((s: any) => s.chair === c))
    const [x, y] = free.map((c: number) => tiles[c]).sort((a: number[], b: number[]) => Math.hypot(a[0]! - me.x, a[1]! - me.y) - Math.hypot(b[0]! - me.x, b[1]! - me.y))[0]
    const scale = w.cam.k / Math.min(2, devicePixelRatio)
    return { x: w.cam.x + (112 * 16 + 24 + (x - y) * 16) * scale, y: w.cam.y + (84 + 24 + (x + y + 1) * 8) * scale }
  })
  await beto.page.mouse.click(spot.x, spot.y)
  await expect.poll(async () => { const s = await state(ana.page); return s.silla.seats[0]!.chair !== null || s.silla.phase }, { timeout: 5_000 }).toBe(true)
  await ana.context.close()
  await expect(beto.page.getByText('Nadie más por aquí')).toBeVisible()
  await expect(beto.page.locator('.hd-room')).toHaveAttribute('data-phase', 'win', { timeout: 45_000 })
  expect((await state(beto.page)).silla.champ).toBeTruthy()
  expect([...ana.errors, ...beto.errors]).toEqual([])
  await beto.context.close()
})

test('without a connection the hotel still opens, bots are announced and leaving goes step by step', async ({ browser }, info) => {
  test.setTimeout(60_000)
  const solo = await enter(browser, info, null, 'Sola', { signedIn: true, room: 'club' })
  await expect(solo.page.getByText('Sin conexión', { exact: true })).toBeVisible()
  await openGame(solo.page, 'silla', true)
  await expect(solo.page.getByText(/La Silla con bots empieza en/)).toBeVisible()
  await solo.page.getByRole('button', { name: 'Empezar ya' }).click()
  await expect(solo.page.locator('.hd-room')).toHaveAttribute('data-phase', 'music', { timeout: 10_000 })
  await expect(solo.page.locator('.hd-banner')).toContainText('Prueba con bots')
  const { silla, people } = await state(solo.page)
  expect(silla.seats).toHaveLength(4)
  expect(Object.keys(people).filter(n => n.startsWith('Bot '))).toHaveLength(3)
  await solo.page.getByRole('button', { name: 'Dejar la partida' }).click()
  await expect(solo.page.locator('.hd-room')).toHaveAttribute('data-phase', 'idle', { timeout: 10_000 })
  expect(Object.keys((await state(solo.page)).people).filter(n => n.startsWith('Bot '))).toHaveLength(0)
  expect(await solo.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  // The phone's Back goes one step at a time: panel, match, hotel entrance.
  await solo.page.getByRole('button', { name: 'Mapa', exact: true }).click()
  await solo.page.goBack()
  await expect(solo.page.locator('.hd-sheet')).toHaveCount(0)
  await openGame(solo.page, 'silla', true)
  await expect(solo.page.locator('.hd-room')).toHaveAttribute('data-phase', 'lobby')
  await solo.page.goBack()
  await expect(solo.page.locator('.hd-room')).toHaveAttribute('data-phase', 'idle')
  // The next step is armed in the following task; no finger is faster, but this test can be.
  await expect.poll(() => solo.page.evaluate(() => history.state?.danzStep)).toBeTruthy()
  await solo.page.goBack()
  await solo.page.getByRole('button', { name: 'ENTRAR AL HOTEL' }).click()
  await arrived(solo.page, 'vestibulo')
  await solo.page.getByRole('button', { name: '← Salir' }).click()
  await solo.page.getByRole('button', { name: 'Ajustes' }).click()
  await solo.page.getByRole('button', { name: 'LISTO' }).click()
  await solo.page.getByRole('button', { name: '← Juegos' }).click()
  await expect(solo.page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
  expect(solo.errors).toEqual([])
  await solo.context.close()
})

test('football: the hotel hears that someone is looking for people, and the match counts on both screens', async ({ browser }, info) => {
  test.setTimeout(90_000)
  const hub = new RealtimeHub()
  const ana = await enter(browser, info, hub, 'Ana', { room: 'estadio' }), beto = await enter(browser, info, hub, 'Beto')
  await openGame(ana.page, 'futbol')
  await expect(beto.page.getByText('Ana busca gente para Fútbol')).toBeVisible()
  await beto.page.locator('.hd-toasts').getByRole('button', { name: 'Ir' }).click()
  await arrived(beto.page, 'estadio', 'online')
  await beto.page.getByRole('button', { name: 'Me apunto' }).click()
  await ana.page.getByRole('button', { name: 'Empezar ya' }).click()
  for (const p of [ana.page, beto.page]) await expect(p.locator('.hd-room')).toHaveAttribute('data-phase', 'music', { timeout: 15_000 })
  await expect(ana.page.locator('.hd-banner')).toContainText('Vas con el azul')
  await expect(beto.page.locator('.hd-banner')).toContainText('Vas con el rosa')
  // Beto is not the host: runs to the ball and presses the real button until it goes in.
  const shoot = beto.page.getByRole('button', { name: 'Chutar' })
  await expect.poll(async () => { await beto.page.evaluate(() => { const w = (window as any).__hotel; w.walk(Math.min(43, Math.max(30, Math.floor(w.ball.x))), Math.min(14, Math.max(7, Math.floor(w.ball.y)))) }); await shoot.dispatchEvent('pointerdown', {}, { timeout: 500 }).catch(() => {}); return ana.page.evaluate(() => (window as any).__hotel.game.chairs[1] ?? 0) }, { timeout: 45_000, intervals: [250] }).toBeGreaterThan(0)
  await expect(beto.page.locator('.hd-banner')).toContainText(/Azul 0 - [1-5] Rosa/)
  await ana.context.close()
  // a cut keeps the seat for twelve seconds; after that the match is over for whoever is left
  await expect(beto.page.locator('.hd-room')).toHaveAttribute('data-phase', 'win', { timeout: 20_000 })
  await expect(beto.page.locator('.hd-banner')).toContainText('GANA EL ROSA')
  expect([...ana.errors, ...beto.errors]).toEqual([])
  await beto.context.close()
})

test('slides, the tube between floors, the ball and the arcade machines are shared', async ({ browser }, info) => {
  test.setTimeout(90_000)
  const { ana, beto } = await pair(browser, info, 'azotea')
  const see = (page: Page, who: string) => page.evaluate(who => { const p = [...(window as any).__hotel.people.values()].find((q: any) => q.name === who) as any; return p && { x: p.x, y: p.y, ride: p.ride?.r ?? null, trip: p.trip?.way ?? null, busy: p.busy } }, who)
  await ana.page.getByRole('button', { name: 'Mapa', exact: true }).click()
  await ana.page.getByRole('button', { name: /Toboganes/ }).first().click()
  await expect.poll(async () => { const p = await see(beto.page, 'Ana'); return [p.x, p.y] }, { timeout: 15_000 }).toEqual([31, 16])
  await ana.page.evaluate(() => (window as any).__hotel.go({ x: 33, y: 16 }, 'ride', 1))
  await expect.poll(async () => (await see(beto.page, 'Ana')).ride, { timeout: 10_000 }).toBe(1)
  await expect.poll(async () => { const p = await see(beto.page, 'Ana'); return [p.x, p.y, p.ride] }, { timeout: 12_000 }).toEqual([35, 24, null])
  // Both go down the tube, one after the other, and splash into the sea of the beach.
  await portal(ana.page, 'Tubo a la Playa')
  await expect.poll(async () => (await see(beto.page, 'Ana'))?.trip ?? 'gone', { timeout: 15_000 }).not.toBeNull()
  await arrived(ana.page, 'playa', 'online')
  await portal(beto.page, 'Tubo a la Playa')
  await arrived(beto.page, 'playa', 'online')
  await expect.poll(async () => { const p = await see(ana.page, 'Beto'); return p && [p.x, p.y] }, { timeout: 10_000 }).toEqual([53, 49])

  // Beto runs through the ball; Ana sees it move.
  for (const p of [ana.page, beto.page]) { await travel(p, 'estadio'); await arrived(p, 'estadio', 'online') }
  await expect(beto.page.getByText('2 de 10 en la sala')).toBeVisible()
  await beto.page.evaluate(() => (window as any).__hotel.walk(33, 11))
  await expect.poll(async () => (await see(beto.page, 'Beto')).x, { timeout: 20_000 }).toBe(33)
  await beto.page.evaluate(() => (window as any).__hotel.walk(41, 11))
  await expect.poll(() => ana.page.evaluate(() => (window as any).__hotel.ball.x !== 37), { timeout: 8_000 }).toBe(true)

  for (const p of [ana.page, beto.page]) { await travel(p, 'recreativos'); await arrived(p, 'recreativos', 'online') }
  await beto.page.evaluate(() => (window as any).__hotel.go({ x: 19, y: 1 }, 'machine', 1))
  await expect(beto.page.getByRole('dialog', { name: 'TwoHandsJokano' })).toBeVisible({ timeout: 20_000 })
  await expect.poll(async () => (await see(ana.page, 'Beto')).busy).toBe(true)
  await beto.page.locator('.hd-machine').getByRole('button', { name: 'Volver a la biblioteca ARCADANZ' }).click({ timeout: 8_000 })
  await expect(beto.page.locator('.hd-machine')).toHaveCount(0)
  await expect.poll(async () => (await see(ana.page, 'Beto')).busy).toBe(false)
  await beto.page.evaluate(() => (window as any).__hotel.go({ x: 23, y: 1 }, 'machine', 3))
  const bafle = beto.page.locator('.hd-machine'), menu = bafle.getByRole('dialog', { name: 'Menú de OPERACIÓN BAFLE' })
  await expect(menu).toBeVisible({ timeout: 20_000 })
  await menu.getByRole('button', { name: 'JUGAR AHORA' }).click()
  await expect(bafle.getByRole('application', { name: 'Operación Bafle' })).toHaveClass(/look-pixel/)
  await bafle.getByRole('button', { name: 'Pausa' }).click()
  await bafle.getByRole('button', { name: 'SALIR AL MENÚ' }).click()
  await menu.getByRole('button', { name: 'Volver a la biblioteca ARCADANZ' }).click()
  await expect(beto.page.locator('.hd-machine')).toHaveCount(0)
  expect([...ana.errors, ...beto.errors]).toEqual([])
  await ana.context.close(); await beto.context.close()
})

for (const kind of ['colores', 'tiburon'] as const) test(`${kind}: both screens see the same board and only the right tile saves you`, async ({ browser }, info) => {
  test.setTimeout(75_000)
  const { ana, beto } = await pair(browser, info, kind === 'colores' ? 'recreativos' : 'azotea')
  await together(ana.page, beto.page, kind)
  for (const p of [ana.page, beto.page]) await expect(p.locator('.hd-room')).toHaveAttribute('data-phase', 'stop', { timeout: 15_000 })
  // Beto (not the host) goes to a safe tile, Ana to a wrong one.
  const walk = (page: Page, good: boolean) => page.evaluate(async good => {
    const w = (window as any).__hotel, m = await import(/* @vite-ignore */ '/src/arcade/hotel/partida.ts' as string)
    const a = m.ARENA[w.game.kind], safe = m.safeTiles(w.game), me = w.self
    const all = Array.from({ length: 64 }, (_, i) => ({ x: a.x + i % 8, y: a.y + Math.floor(i / 8) })).filter(t => safe.some((s: any) => s.x === t.x && s.y === t.y) === good)
    const t = all.sort((p, q) => Math.hypot(p.x - me.x, p.y - me.y) - Math.hypot(q.x - me.x, q.y - me.y))[0]!
    w.walk(t.x, t.y)
    return JSON.stringify(safe)
  }, good)
  const [seenByBeto, seenByAna] = await Promise.all([walk(beto.page, true), walk(ana.page, false)])
  expect(seenByBeto).toBe(seenByAna)
  await expect(beto.page.locator('.hd-room')).toHaveAttribute('data-phase', 'out', { timeout: 10_000 })
  const seats = (await state(beto.page)).silla.seats
  expect(seats[0]!.alive).toBe(true); expect(seats[1]!.alive).toBe(false)
  await expect(ana.page.getByRole('button', { name: 'Dejar la partida' })).toHaveCount(0)
  expect([...ana.errors, ...beto.errors]).toEqual([])
  await ana.context.close(); await beto.context.close()
})

test('El Pato: hold to walk, get caught while it looks and win at the line', async ({ browser }, info) => {
  test.setTimeout(75_000)
  const { ana, beto } = await pair(browser, info, 'gallinero')
  await together(ana.page, beto.page, 'pato')
  const prog = (page: Page) => page.evaluate(() => ([...(window as any).__hotel.people.values()].find((q: any) => q.name === 'Beto') as any).prog as number)
  const button = beto.page.locator('.hd-run')
  await expect(button).toBeVisible({ timeout: 15_000 })
  const box = (await button.boundingBox())!
  await beto.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await beto.page.mouse.down()
  await expect.poll(() => prog(ana.page), { timeout: 5_000 }).toBeGreaterThan(0.5)
  // Ana's screen decides: whoever keeps walking under its gaze goes back to the start.
  await expect(beto.page.getByText('¡Te ha visto! A la salida')).toBeVisible({ timeout: 12_000 })
  await beto.page.mouse.up()
  // From here Beto plays well: walks only while the duck counts.
  await beto.page.evaluate(() => { const w = (window as any).__hotel; const t = setInterval(() => { if (w.game.phase === 'idle' || w.game.phase === 'win') { clearInterval(t); return } w.setRun(w.game.phase === 'music') }, 30) })
  await expect(beto.page.locator('.hd-room')).toHaveAttribute('data-phase', 'win', { timeout: 50_000 })
  expect((await state(ana.page)).silla.champ).toBeTruthy()
  expect([...ana.errors, ...beto.errors]).toEqual([])
  await ana.context.close(); await beto.context.close()
})

for (const kind of ['karts', 'bomba', 'pintura'] as const) test(`${kind}: two screens play the same round and agree on the winner`, async ({ browser }, info) => {
  test.setTimeout(100_000)
  const { ana, beto } = await pair(browser, info, kind === 'karts' ? 'circuito' : 'gimnasio')
  await together(ana.page, beto.page, kind)
  for (const p of [ana.page, beto.page]) await expect(p.locator('.hd-room')).toHaveAttribute('data-phase', 'music', { timeout: 15_000 })
  const see = (page: Page, who: string) => page.evaluate(([who, kind]) => {
    const w = (window as any).__hotel, p = [...w.people.values()].find((q: any) => q.name === who) as any
    return kind === 'pintura' ? w.painted(p.id) as number : p.prog as number
  }, [who, kind])
  if (kind === 'karts') {
    // Beto uses the real button first; then drives well. Ana never accelerates.
    const box = (await beto.page.locator('.hd-run').boundingBox())!
    await beto.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await beto.page.mouse.down()
    await expect.poll(() => see(ana.page, 'Beto'), { timeout: 5_000 }).toBeGreaterThan(1)
    await beto.page.mouse.up()
    await beto.page.evaluate(() => { const w = (window as any).__hotel; const t = setInterval(() => { if (w.game.phase !== 'music') { clearInterval(t); return } w.setRun(w.self.kart.v < 7) }, 30) })
    await expect.poll(() => see(ana.page, 'Beto'), { timeout: 20_000 }).toBeGreaterThan(40)
  } else {
    const a = kind === 'bomba' ? [60, 3, 9] : [47, 3, 10]
    await beto.page.evaluate(a => { const w = (window as any).__hotel; const t = setInterval(() => { if (['win', 'idle'].includes(w.game.phase)) { clearInterval(t); return } if (w.game.phase === 'music' && !w.self.path.length) w.walk(a[0]! + Math.floor(Math.random() * a[2]!), a[1]! + Math.floor(Math.random() * a[2]!)) }, 100) }, a)
    if (kind === 'pintura') {
      await expect.poll(() => see(ana.page, 'Beto'), { timeout: 10_000 }).toBeGreaterThan(8)
      await expect(beto.page.locator('.hd-banner')).toContainText('baldosas')
    } else await expect.poll(() => ana.page.evaluate(() => (window as any).__hotel.game.chairs[0])).toBe(await beto.page.evaluate(() => (window as any).__hotel.game.chairs[0]))
  }
  for (const p of [ana.page, beto.page]) await expect(p.locator('.hd-room')).toHaveAttribute('data-phase', 'win', { timeout: 70_000 })
  expect((await state(ana.page)).silla.champ).toBe((await state(beto.page)).silla.champ)
  for (const p of [ana.page, beto.page]) await expect(p.locator('.hd-room')).toHaveAttribute('data-phase', 'idle', { timeout: 10_000 })
  expect([...ana.errors, ...beto.errors]).toEqual([])
  await ana.context.close(); await beto.context.close()
})

test('the park: rides, fireworks and the photo work for the whole room', async ({ browser }, info) => {
  test.setTimeout(90_000)
  const { ana, beto } = await pair(browser, info, 'playa')
  const see = (page: Page, who: string) => page.evaluate(who => { const p = [...(window as any).__hotel.people.values()].find((q: any) => q.name === who) as any; return [Math.round(p.x), Math.round(p.y), p.ride?.r ?? null] }, who)
  await ana.page.getByRole('button', { name: 'Mapa', exact: true }).click()
  await ana.page.getByRole('button', { name: /El Cañón/ }).click()
  await expect.poll(() => see(beto.page, 'Ana'), { timeout: 25_000 }).toEqual([52, 44, null])
  await ana.page.evaluate(() => (window as any).__hotel.go({ x: 51, y: 44 }, 'ride', 7))
  await expect.poll(async () => (await see(beto.page, 'Ana'))[2], { timeout: 8_000 }).toBe(7)
  await expect.poll(() => see(beto.page, 'Ana'), { timeout: 10_000 }).toEqual([67, 52, null])
  await ana.page.evaluate(() => (window as any).__hotel.go({ x: 58, y: 43 }, 'fx', 0))
  await expect.poll(() => beto.page.evaluate(() => (window as any).__hotel.show !== null), { timeout: 12_000 }).toBe(true)
  // The same strollers are heading to the same places on both screens.
  const strollers = (page: Page) => page.evaluate(() => { const w = (window as any).__hotel; return JSON.stringify([...w.stroll]) })
  await expect.poll(async () => (await strollers(ana.page)) === (await strollers(beto.page))).toBe(true)
  await ana.page.evaluate(() => { (navigator as any).canShare = () => false })
  await ana.page.getByRole('button', { name: 'Frases y gestos' }).click()
  const [photo] = await Promise.all([ana.page.waitForEvent('download'), ana.page.getByRole('button', { name: 'Hacer una foto de la sala' }).click()])
  expect(photo.suggestedFilename()).toBe('hotel-danz.png')
  expect([...ana.errors, ...beto.errors]).toEqual([])
  await ana.context.close(); await beto.context.close()
})

test('your own room: buy, place, move and store things, then open the door to a visit', async ({ browser }, info) => {
  test.setTimeout(75_000)
  const hub = new RealtimeHub()
  const ana = await enter(browser, info, hub, 'Ana'), beto = await enter(browser, info, hub, 'Beto')
  const casa = (page: Page) => page.evaluate(() => { const c = (window as any).__hotel.scene.casa; return { size: c.size, floor: c.floor, items: c.items.map((p: any) => [p.o, p.x, p.y, p.r]) } })
  // By lift, as in the building.
  await portal(ana.page, 'Ascensor')
  await ana.page.getByRole('button', { name: /Mi habitación/ }).click()
  await arrived(ana.page, 'casa')
  await expect(ana.page.getByText('Puerta cerrada')).toBeVisible()
  await ana.page.getByRole('button', { name: 'Decorar' }).click()
  await ana.page.getByRole('button', { name: 'Comprar más cosas' }).click()
  await ana.page.getByRole('button', { name: 'Comprar Sofá de tres por 60 fichas' }).click()
  await ana.page.getByRole('region', { name: 'Tienda de Alpi' }).getByRole('button', { name: 'LISTO' }).click()
  await ana.page.getByRole('button', { name: /Sofá de tres/ }).click()
  // A real tap on the floor puts it there.
  const tap = async (x: number, y: number) => {
    const at = await ana.page.evaluate(([x, y]) => { const w = (window as any).__hotel, r = w.scene.def.rect, s = w.cam.k / Math.min(2, devicePixelRatio), u = r.x + x!, v = r.y + y!; return { x: w.cam.x + (112 * 16 + 24 + (u - v) * 16) * s, y: w.cam.y + (84 + 24 + (u + v + 1) * 8) * s } }, [x, y])
    await ana.page.waitForTimeout(220)
    await ana.page.mouse.click(at.x, at.y)
  }
  await tap(2, 6)
  await expect.poll(async () => (await casa(ana.page)).items.at(-1)).toEqual([0, 2, 6, 0])
  await tap(2, 1)
  await expect.poll(async () => (await casa(ana.page)).items.at(-1)).toEqual([0, 2, 1, 0])
  await ana.page.getByRole('button', { name: 'Girar' }).click()
  await expect.poll(async () => (await casa(ana.page)).items.at(-1)).toEqual([0, 2, 1, 1])
  await ana.page.getByRole('button', { name: 'Soltar' }).click()
  await ana.page.getByRole('button', { name: 'Suelo', exact: true }).click()
  await ana.page.getByRole('button', { name: 'Damero' }).click()
  await ana.page.getByRole('button', { name: 'Sala', exact: true }).click()
  await ana.page.getByRole('button', { name: 'Abrir a visitas' }).click()
  await ana.page.getByRole('region', { name: 'Decorar' }).getByRole('button', { name: 'LISTO' }).click()
  await expect(ana.page.locator('.hd-room')).toHaveAttribute('data-status', 'online')

  await beto.page.getByRole('button', { name: 'Mapa', exact: true }).click()
  await beto.page.getByRole('button', { name: /Ana Llama y pasa/ }).click()
  await arrived(beto.page, 'casa', 'online')
  await expect(beto.page.getByRole('button', { name: /^Casa de Ana/ })).toBeVisible()
  await expect(beto.page.getByText(/^Estás en Casa de Ana\. De visita/)).toBeAttached()
  await expect.poll(() => casa(beto.page)).toEqual(await casa(ana.page))
  await expect(beto.page.getByRole('button', { name: 'Decorar' })).toHaveCount(0)
  // The room and the coins are still there after reloading.
  const mine = await casa(ana.page)
  await ana.page.reload()
  await ana.page.getByRole('button', { name: 'Mi habitación' }).click()
  await ana.page.getByRole('button', { name: 'ENTRAR AL HOTEL' }).click()
  await arrived(ana.page, 'casa')
  expect(await casa(ana.page)).toEqual(mine)
  // Same account, same person: the visit is still in. When she leaves for good, it goes back to the lobby.
  await expect(ana.page.getByText('2 de 10 en la sala')).toBeVisible()
  await ana.page.getByRole('button', { name: '← Salir' }).click()
  await arrived(beto.page, 'vestibulo')
  expect([...ana.errors, ...beto.errors]).toEqual([])
  await ana.context.close(); await beto.context.close()
})

test('jobs pay: a waiter serves what each table asks for and a porter carries bags without the map', async ({ browser }, info) => {
  test.setTimeout(110_000)
  const { page, context, errors } = await enter(browser, info, null, 'Ana', { room: 'cafeteria' })
  const coins = async () => Number((await page.locator('.hd-purse .hd-coins').textContent())!.trim())
  await page.locator('.hd-play').click()
  await page.getByRole('button', { name: 'Empezar', exact: true }).click()
  for (let k = 1; k <= 2; k++) {
    await expect.poll(() => page.evaluate(() => (window as any).__hotel.clients.length), { timeout: 12_000 }).toBeGreaterThan(0)
    const c = await page.evaluate(() => { const w = (window as any).__hotel, c = [...w.clients].sort((a: any, b: any) => b.wait - a.wait)[0]; w.go({ x: 46 + c.want, y: 61 }, 'tap', c.want); return c })
    await expect.poll(() => page.evaluate(() => (window as any).__hotel.self.drink), { timeout: 8_000 }).toBe(c.want + 1)
    await page.evaluate(seat => { const w = (window as any).__hotel; w.go(w.beside(w.people.get(`cliente:${seat}`)), 'client', seat) }, c.seat)
    await expect(page.locator('.hd-shift')).toContainText(`${k} servidos`, { timeout: 8_000 })
  }
  const before = await coins()
  await page.locator('.hd-shift').getByRole('button').click()
  await expect.poll(coins).toBeGreaterThanOrEqual(before + 6)

  await travel(page, 'vestibulo'); await arrived(page, 'vestibulo')
  await page.locator('.hd-play').click()
  await page.getByRole('button', { name: 'Mejor trabajo un rato' }).click()
  await page.locator('.hd-job', { hasText: 'Botones' }).getByRole('button', { name: 'Empezar' }).click()
  await expect(page.locator('.hd-shift')).toContainText('Maleta para:')
  await page.getByRole('button', { name: 'Mapa', exact: true }).click()
  await expect(page.locator('.hd-sheet [data-room=club]')).toBeDisabled()
  expect(errors).toEqual([])
  await context.close()
})

test('the cinema: popcorn, a seat and the same film for everyone', async ({ browser }, info) => {
  const { ana, beto } = await pair(browser, info, 'cine')
  await ana.page.evaluate(() => (window as any).__hotel.go({ x: 2, y: 70 }, 'drink', 2))
  await expect.poll(() => beto.page.evaluate(() => ([...(window as any).__hotel.people.values()] as any[]).find(p => p.name === 'Ana').drink), { timeout: 10_000 }).toBe(5)
  const seat = await ana.page.evaluate(() => { const w = (window as any).__hotel; for (let y = 58; y < 73; y++) for (let x = 0; x < 16; x++) if (w.scene.seatDir(x, y) && w.scene.grid[y * 72 + x]) { w.walk(x, y); return [x, y] } })
  await expect.poll(() => beto.page.evaluate(() => { const p = ([...(window as any).__hotel.people.values()] as any[]).find(p => p.name === 'Ana'); return [p.x, p.y] }), { timeout: 12_000 }).toEqual(seat)
  expect([...ana.errors, ...beto.errors]).toEqual([])
  await ana.context.close(); await beto.context.close()
})

test('objects do something for everyone, keep their state for latecomers and your own room is one tap away', async ({ browser }, info) => {
  test.setTimeout(75_000)
  const { hub, ana, beto } = await pair(browser, info, 'gimnasio')
  const use = (page: Page, kind: string) => page.evaluate(kind => { const w = (window as any).__hotel, i = w.things.findIndex((t: any) => t.kind === kind); w.reach(i, w.things[i].x, w.things[i].y); return i }, kind)
  const stateOf = (page: Page, i: number) => page.evaluate(i => (window as any).__hotel.objs.get(i)?.n ?? 0, i)
  // A real tap on the painted object, on Ana's screen; Beto sees it change.
  const at = await ana.page.evaluate(() => {
    const w = (window as any).__hotel, i = w.things.findIndex((t: any) => t.kind === 'pelotona')
    w.cam.follow = false; const r = w.topOf(i), s = w.cam.k / w.ratio; w.cam.x = innerWidth / 2 - r.x * s; w.cam.y = innerHeight * 0.45 - r.y * s
    return i
  })
  await ana.page.waitForTimeout(300)
  const spot = await ana.page.evaluate(i => { const w = (window as any).__hotel, r = w.topOf(i), s = w.cam.k / w.ratio; return { x: w.cam.x + r.x * s, y: w.cam.y + (r.y + 12) * s } }, at)
  await ana.page.mouse.click(spot.x, spot.y)
  await expect(ana.page.getByText(/^Nuevo: /)).toBeVisible({ timeout: 10_000 })
  await expect.poll(() => beto.page.evaluate(i => (window as any).__hotel.objs.has(i), at)).toBe(true)
  // The hoop opens up close: touching it throws, and the result is read out.
  await use(ana.page, 'canasta')
  const hoop = ana.page.getByRole('region', { name: 'Canasta' })
  await hoop.locator('canvas').click({ timeout: 10_000 })
  await expect(hoop.getByText(/^Mejor \d+$|Ni aro/).first()).toBeVisible()
  await hoop.getByRole('button', { name: 'Dejarlo' }).click()
  await expect(hoop).toHaveCount(0)
  // Whoever arrives later finds things as they were left.
  const board = await use(beto.page, 'bascula')
  await expect.poll(() => stateOf(beto.page, board), { timeout: 10_000 }).toBeGreaterThan(0)
  const left = await stateOf(beto.page, board)
  const cova = await enter(browser, info, hub, 'Cova', { room: 'gimnasio' })
  await expect.poll(() => stateOf(cova.page, board)).toBe(left)
  await ana.page.getByRole('button', { name: 'Mi habitación' }).click()
  await arrived(ana.page, 'casa')
  await expect(ana.page.locator('.hd-home:not(.hd-invite)')).toHaveCount(0)
  expect([...ana.errors, ...beto.errors, ...cova.errors]).toEqual([])
  await ana.context.close(); await beto.context.close(); await cova.context.close()
})

test('the neighbourhood: out to the street, by metro to a job done by hand', async ({ browser }, info) => {
  test.setTimeout(75_000)
  const { page, context, errors } = await enter(browser, info, null, 'Ana')
  await portal(page, 'La Calle'); await arrived(page, 'calle')
  // Still stepping out of the door: walk once both feet are on the pavement.
  await expect.poll(() => page.evaluate(() => (window as any).__hotel.self.trip)).toBeNull()
  await portal(page, 'Metro')
  await page.locator('.hd-metro [data-room=discos]').click({ timeout: 15_000 })
  await arrived(page, 'discos')
  await page.locator('.hd-play').click()
  await page.getByRole('button', { name: 'Empezar', exact: true }).click()
  const job = page.locator('.hd-cerca')
  await expect(job.locator('.hd-mejor')).toHaveText('0 hechos')
  // Tap sleeves on the drawing itself until the customer gets theirs.
  const box = (await job.locator('canvas').boundingBox())!
  await expect(async () => {
    for (const y of [100, 157]) for (const x of [36, 99, 162]) { await page.mouse.click(box.x + box.width * x / 200, box.y + box.height * (y + 12) / 202); await page.waitForTimeout(420) }
    expect(await job.locator('.hd-mejor').textContent()).not.toBe('0 hechos')
  }).toPass({ timeout: 20_000 })
  const before = Number((await page.locator('.hd-purse .hd-coins').textContent())!.trim())
  await job.getByRole('button', { name: 'Dejarlo' }).click()
  await expect.poll(async () => Number((await page.locator('.hd-purse .hd-coins').textContent())!.trim())).toBeGreaterThan(before)
  await expect(page.locator('.hd-room')).toHaveAttribute('data-cerca', 'false')
  expect(errors).toEqual([])
  await context.close()
})

test('bowling: both throw at once, each on their lane, and the score is the same on both screens', async ({ browser }, info) => {
  test.setTimeout(100_000)
  const { ana, beto } = await pair(browser, info, 'bolera')
  await together(ana.page, beto.page, 'bolos')
  const lane = (p: Page) => p.locator('.hd-cerca canvas[data-kind=bolos]')
  for (const p of [ana.page, beto.page]) await expect(lane(p)).toBeVisible({ timeout: 12_000 })
  const flick = async (p: Page) => { const b = (await lane(p).boundingBox())!, at = (x: number, y: number) => [b.x + b.width * x, b.y + b.height * y] as const; await p.mouse.move(...at(.5, .85)); await p.mouse.down(); await p.mouse.move(...at(.5, .6), { steps: 3 }); await p.mouse.move(...at(.52, .45), { steps: 3 }); await p.mouse.up() }
  await Promise.all([flick(ana.page), flick(beto.page)])
  const points = (p: Page) => p.evaluate(() => (window as any).__hotel.game.chairs as number[])
  await expect.poll(async () => (await points(ana.page)).every(n => n > 0), { timeout: 8_000 }).toBe(true)
  await expect.poll(async () => JSON.stringify(await points(beto.page)) === JSON.stringify(await points(ana.page))).toBe(true)
  // Whoever leaves mid-game hands the crown to the one who stays.
  await ana.context.close()
  await expect(beto.page.locator('.hd-room')).toHaveAttribute('data-phase', 'win', { timeout: 20_000 })
  await expect(beto.page.locator('.hd-room')).toHaveAttribute('data-cerca', 'false', { timeout: 5_000 })
  expect([...ana.errors, ...beto.errors]).toEqual([])
  await beto.context.close()
})

test('without an account you play on your own; an admin and a report keep the room clean', async ({ browser }, info) => {
  test.setTimeout(60_000)
  const hub = new RealtimeHub()
  hub.mods.add(userOf('Ana'))
  const guest = await enter(browser, info, hub, 'Nadie', { signedIn: false })
  await expect(guest.page.getByText('Sin cuenta: vas por libre')).toBeVisible()
  expect(hub.seats.size).toBe(0)
  await guest.context.close()

  const ana = await enter(browser, info, hub, 'Ana'), beto = await enter(browser, info, hub, 'Beto')
  await expect(ana.page.getByText('2 de 10 en la sala')).toBeVisible()
  const options = async (page: Page, who: string) => { await page.locator('.hd-place').click(); await page.getByRole('button', { name: `Opciones de ${who}` }).click() }
  await options(beto.page, 'Ana')
  await expect(beto.page.getByRole('button', { name: /Expulsar/ })).toHaveCount(0)
  await beto.page.getByRole('button', { name: 'Denunciar' }).click()
  await beto.page.getByRole('button', { name: 'Insulta' }).click()
  await expect(beto.page.getByText('Denuncia enviada')).toBeVisible()
  expect(hub.reports).toEqual([{ by: RealtimeHub.pub(userOf('Beto')), who: RealtimeHub.pub(userOf('Ana')), reason: 'insultos' }])
  // Reporting also stops you hearing that person.
  await ana.page.getByLabel('Mensaje').fill('sigo aquí'); await ana.page.getByLabel('Mensaje').press('Enter')
  await beto.page.waitForTimeout(400)
  expect((await state(beto.page)).people.Ana?.says).toEqual([])

  await options(ana.page, 'Beto')
  await ana.page.getByRole('button', { name: 'Expulsar del hotel' }).click()
  await expect(beto.page.locator('.hd-room')).toHaveAttribute('data-status', 'banned')
  await expect(ana.page.getByText('Nadie más por aquí')).toBeVisible()
  expect(hub.refused).toBe(0)
  expect([...guest.errors, ...ana.errors, ...beto.errors]).toEqual([])
  await ana.context.close(); await beto.context.close()
})

test('coins and room follow the account to another device, and what was played without one is not lost', async ({ browser }, info) => {
  const hub = new RealtimeHub(), user = userOf('Ana')
  const coins = (page: Page) => page.locator('.hd-coins').innerText()
  const one = await enter(browser, info, hub, 'Ana')
  await expect.poll(() => hub.saves.get(user)?.rev ?? 0, { timeout: 12_000 }).toBeGreaterThan(0)
  await one.page.evaluate(() => (window as any).__hotel.on.onEvent({ e: 'job', pay: 500, job: 'camarero' }))
  await expect.poll(() => (hub.saves.get(user)?.data as any)?.b.coins ?? 0, { timeout: 12_000 }).toBeGreaterThan(500)
  const had = await coins(one.page)
  await one.context.close()

  // Another phone, with things played without an account: it asks which one to keep.
  const { viewport, userAgent, hasTouch, isMobile, baseURL } = info.project.use
  const context = await browser.newContext({ viewport, userAgent, hasTouch, isMobile, baseURL, reducedMotion: 'reduce' })
  await hub.attach(context)
  const page = await context.newPage()
  await installMockSession(page, user); await hub.serve(page)
  await page.addInitScript(data => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); localStorage.setItem('danz-hotel-normas-v1', '1'); localStorage.setItem('danz-hotel-casa-v1', data) }, JSON.stringify({ ...(hub.saves.get(user)!.data as any).b, coins: 7, done: ['pato'] }))
  await page.goto('/?seccion=arcade&juego=hotel')
  await expect(page.getByLabel('¿Cómo te llamas aquí?')).toHaveValue('Ana')
  await page.getByRole('button', { name: 'ENTRAR AL HOTEL' }).click()
  await expect(page.getByRole('dialog', { name: 'Dos partidas' })).toBeVisible()
  await page.getByRole('button', { name: /De tu cuenta/ }).click()
  await arrived(page, 'vestibulo', 'online')
  expect(await coins(page)).toBe(had)
  await context.close()
})

test('the hotel opens from the library and leaving goes back to it', async ({ page }) => {
  await mockSupabase(page)
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done') })
  await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice-hotel').click()
  await expect(page.getByLabel('¿Cómo te llamas aquí?')).toBeVisible()
  await page.getByRole('button', { name: '← Juegos' }).click()
  await expect(page.locator('.arcade-choice-hotel')).toBeVisible()
})

const coins = (page: Page) => page.locator('.hd-purse .hd-coins').innerText().then(t => Number(t.replace(/\D/g, '')))
/** Sale a la entrada y vuelve a entrar sin recargar. */
async function reenter(page: Page) {
  await page.getByRole('button', { name: '← Salir' }).click()
  await page.getByRole('button', { name: 'ENTRAR AL HOTEL' }).click()
  await arrived(page, 'vestibulo')
}

test('leaving and coming back keeps what you earned, and leaving a shift halfway still pays', async ({ browser }, info) => {
  test.setTimeout(75_000)
  const { page, context, errors } = await enter(browser, info, null, 'Ana', { room: 'tienda' })
  await page.locator('.hd-play').click()
  await page.getByRole('button', { name: /^Comprar .* por \d+ fichas$/ }).nth(1).click()
  await expect.poll(() => coins(page)).toBeLessThan(150)
  const left = await coins(page)
  await page.getByRole('button', { name: 'LISTO' }).click()
  await reenter(page)
  expect(await coins(page)).toBe(left)
  // The phone's Back ends the shift and pays it; «← Salir» does too.
  for (const way of ['back', 'exit'] as const) {
    const before = await coins(page)
    if (way === 'back') { await travel(page, 'playa'); await arrived(page, 'playa') }
    await page.locator('.hd-play').click()
    await page.locator('.hd-job', { hasText: 'Limpieza' }).getByRole('button').click()
    await expect(page.locator('.hd-shift')).toBeVisible()
    await page.evaluate(() => { const w = (window as any).__hotel; w.walk(w.litter[0].x, w.litter[0].y) })
    await expect(page.locator('.hd-shift')).toContainText(/[1-9] de 12/, { timeout: 15_000 })
    if (way === 'back') { await page.goBack(); await expect(page.locator('.hd-shift')).toHaveCount(0); await expect(page.locator('.hd-room')).toBeVisible() }
    else await reenter(page)
    expect(await coins(page)).toBeGreaterThan(before)
  }
  expect(errors).toEqual([])
  await context.close()
})

test('closing the lift without choosing a floor does not break the next trip', async ({ browser }, info) => {
  const { page, context, errors } = await enter(browser, info, null, 'Ana')
  await portal(page, 'Ascensor')
  await expect(page.getByRole('region', { name: 'Ascensor' })).toBeVisible({ timeout: 12_000 })
  await page.goBack()
  await page.locator('.hd-play').click()
  await page.getByRole('button', { name: 'Mejor trabajo un rato' }).click()
  await page.locator('.hd-job', { hasText: 'Barra de la cafetería' }).getByRole('button', { name: 'Ir' }).click()
  await arrived(page, 'cafeteria')
  expect(errors).toEqual([])
  await context.close()
})

test('whoever steps out of the app goes to the back of the queue and does not rewind the match', async ({ browser }, info) => {
  test.setTimeout(75_000)
  const { ana, beto } = await pair(browser, info, 'estadio')
  await together(ana.page, beto.page, 'futbol')
  await expect(beto.page.locator('.hd-room')).toHaveAttribute('data-phase', 'music', { timeout: 15_000 })
  const hide = (page: Page, hidden: boolean) => page.evaluate(hidden => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden }); document.dispatchEvent(new Event('visibilitychange')) }, hidden)
  const boss = (page: Page) => page.evaluate(() => { const w = (window as any).__hotel; return w.people.get(w.hostId)?.name })
  // Ana came in first, so she runs the match until she steps out.
  await expect.poll(() => boss(beto.page)).toBe('Ana')
  await hide(ana.page, true)
  await expect.poll(() => boss(beto.page)).toBe('Beto')
  await beto.page.waitForTimeout(1500)
  await hide(ana.page, false)
  await expect.poll(() => boss(ana.page)).toBe('Beto')
  await beto.page.waitForTimeout(1500)
  expect(await boss(beto.page)).toBe('Beto')
  for (const p of [ana.page, beto.page]) await expect(p.locator('.hd-room')).toHaveAttribute('data-game', 'futbol')
  expect((await state(ana.page)).silla.seats).toHaveLength(2)
  expect([...ana.errors, ...beto.errors]).toEqual([])
  await ana.context.close(); await beto.context.close()
})

test('nobody waits alone: bots meanwhile, whoever comes plays the next one, and «Otra» starts it by itself', async ({ browser }, info) => {
  test.setTimeout(90_000)
  const hub = new RealtimeHub()
  const ana = await enter(browser, info, hub, 'Ana', { room: 'estadio' }), beto = await enter(browser, info, hub, 'Beto')
  await openGame(ana.page, 'futbol')
  await ana.page.getByRole('button', { name: 'Con bots' }).click()
  await expect(ana.page.getByText('Seguimos avisando al hotel')).toBeVisible()
  await ana.page.getByRole('button', { name: 'Empezar ya' }).click()
  await expect(ana.page.locator('.hd-room')).toHaveAttribute('data-phase', 'music', { timeout: 10_000 })
  // Beto finds the room from the lobby's main button, sees a match on and signs up for the next one.
  await beto.page.locator('.hd-play').click()
  await beto.page.locator('.hd-ahora').getByRole('button', { name: /Ana espera en El Estadio/ }).click()
  await arrived(beto.page, 'estadio', 'online')
  await beto.page.getByRole('button', { name: 'Me apunto' }).click()
  await expect(ana.page.getByText('Beto juega contigo la siguiente')).toBeVisible()
  const finish = () => ana.page.evaluate(() => { const w = (window as any).__hotel; w.game = { ...w.game, t: w.game.ends - 60 } })
  await finish()
  for (const p of [ana.page, beto.page]) await expect(p.locator('.hd-room')).toHaveAttribute('data-phase', 'lobby', { timeout: 12_000 })
  await expect.poll(async () => (await state(beto.page)).silla.seats.map(s => s.id).length).toBe(2)
  await expect(beto.page.locator('.hd-room')).toHaveAttribute('data-bots', 'false')
  for (const p of [ana.page, beto.page]) await expect(p.locator('.hd-room')).toHaveAttribute('data-phase', 'music', { timeout: 18_000 })
  await finish()
  // Both tap «Otra»: the next one is on without waiting for the celebration to end.
  for (const p of [ana.page, beto.page]) await p.getByRole('button', { name: 'Otra', exact: true }).click()
  for (const p of [ana.page, beto.page]) await expect(p.locator('.hd-room')).toHaveAttribute('data-phase', 'lobby', { timeout: 4_000 })
  expect((await state(ana.page)).silla.seats).toHaveLength(2)
  expect([...ana.errors, ...beto.errors]).toEqual([])
  await ana.context.close(); await beto.context.close()
})

test('the chat can be closed, a block follows the account and covers whoever has already left, and names cannot pass for staff', async ({ browser }, info) => {
  test.setTimeout(75_000)
  const hub = new RealtimeHub(), beto = await enter(browser, info, hub, 'Beto'), ana = await enter(browser, info, hub, 'Ana')
  await expect(ana.page.getByText('2 de 10 en la sala')).toBeVisible()
  await beto.context.close()
  await expect(ana.page.getByText('Nadie más por aquí')).toBeVisible()
  await ana.page.locator('.hd-place').click()
  await expect(ana.page.getByText('Has coincidido con')).toBeVisible()
  await ana.page.getByRole('button', { name: 'Opciones de Beto' }).click()
  await expect(ana.page.getByRole('button', { name: 'Saludar' })).toHaveCount(0)
  await ana.page.getByRole('button', { name: 'Bloquear' }).click()
  await expect.poll(() => hub.blocks.get(userOf('Ana'))?.size).toBe(1)
  await ana.context.close()

  // Another device, same account: the block is there. The chat is closed: phrases and gestures only.
  hub.chat = false
  const otra = await enter(browser, info, hub, 'Ana')
  await expect(otra.page.getByRole('button', { name: 'Frases y gestos', exact: true }).last()).toBeVisible()
  await expect(otra.page.getByLabel('Mensaje')).toHaveCount(0)
  await otra.page.locator('.hd-place').click()
  await otra.page.getByRole('button', { name: 'Desbloquear a Beto' }).click()
  await expect.poll(() => hub.blocks.get(userOf('Ana'))?.size).toBe(0)
  await otra.page.getByRole('button', { name: '← Salir' }).click()
  await otra.page.getByLabel('¿Cómo te llamas aquí?').fill('Admin DANZ')
  await expect(otra.page.getByRole('button', { name: 'Ese mote está reservado' })).toBeDisabled()
  // First time in with an account: the rules, once.
  await otra.page.evaluate(() => localStorage.removeItem('danz-hotel-normas-v1'))
  await otra.page.getByLabel('¿Cómo te llamas aquí?').fill('Ana')
  await otra.page.getByRole('button', { name: 'ENTRAR AL HOTEL' }).click()
  await otra.page.getByRole('dialog', { name: 'Normas del hotel' }).getByRole('button', { name: 'De acuerdo' }).click()
  await expect(otra.page.getByRole('dialog')).toHaveCount(0)
  expect([...ana.errors, ...otra.errors]).toEqual([])
  await otra.context.close()
})

test('an invitation link puts a friend in the same room', async ({ browser }, info) => {
  const hub = new RealtimeHub(), ana = await enter(browser, info, hub, 'Ana', { room: 'bolera' })
  await ana.page.evaluate(fakeShare)
  await ana.page.screenshot({ path: info.outputPath('invite.png') })
  await ana.page.getByRole('button', { name: 'Invitar', exact: true }).click()
  const link = await sentLink(ana.page); expect(link).toBe('/hotel?sala=bolera')
  const context = await browser.newContext({ baseURL: info.project.use.baseURL, viewport: info.project.use.viewport, reducedMotion: 'reduce' })
  await hub.attach(context); const beto = await context.newPage(); await installMockSession(beto, userOf('Beto')); await hub.serve(beto)
  await beto.addInitScript(() => localStorage.setItem('danz-yeppo-welcome-v1', 'done')); await beto.goto(link)
  await expect(beto.getByText('Te esperan en La Bolera')).toBeVisible()
  await beto.getByLabel('¿Cómo te llamas aquí?').fill('Beto'); await beto.getByRole('button', { name: 'ENTRAR AL HOTEL' }).click()
  await arrived(beto, 'bolera', 'online'); await expect(beto).not.toHaveURL(/sala=/)
  await expect(ana.page.getByText('2 de 10 en la sala')).toBeVisible()
  await ana.context.close(); await context.close()
})

test('a link to your own room opens the door, and a guest is told where they are waited for and comes back there with an account', async ({ browser }, info) => {
  const hub = new RealtimeHub(), ana = await enter(browser, info, hub, 'Ana', { room: 'vestibulo' })
  await ana.page.getByRole('button', { name: 'Mi habitación' }).click(); await arrived(ana.page, 'casa')
  await ana.page.evaluate(fakeShare)
  await ana.page.getByRole('button', { name: 'Abrir e invitar' }).click()
  await arrived(ana.page, 'casa', 'online')
  await ana.page.screenshot({ path: info.outputPath('casa.png') })
  const link = await sentLink(ana.page); expect(link).toMatch(/^\/hotel\?sala=casa-[0-9a-f]{12}$/)
  const { viewport, userAgent, hasTouch, isMobile, baseURL } = info.project.use
  const context = await browser.newContext({ baseURL, viewport, userAgent, hasTouch, isMobile, reducedMotion: 'reduce' })
  await hub.attach(context)
  const guest = await context.newPage(); await mockSupabase(guest)
  await guest.addInitScript(() => localStorage.setItem('danz-yeppo-welcome-v1', 'done')); await guest.goto(link)
  await expect(guest.getByText('Te esperan en su habitación')).toBeVisible(); await expect(guest).not.toHaveURL(/sala=/)
  await guest.getByLabel('¿Cómo te llamas aquí?').fill('Beto')
  await expect(guest.getByRole('button', { name: 'Mirar a solas' })).toBeEnabled()
  await guest.screenshot({ path: info.outputPath('invitado.png') })
  await guest.getByRole('button', { name: 'ENTRAR CON MI CUENTA' }).click()
  await expect(guest).toHaveURL(/seccion=cuenta/)
  await guest.close()
  // Signed in: from the account page straight back to the door, and from there to Ana's room.
  const beto = await context.newPage(); await installMockSession(beto, userOf('Beto')); await hub.serve(beto)
  await beto.goto('/?seccion=cuenta')
  await expect(beto.getByText('Te esperan en su habitación')).toBeVisible({ timeout: 15_000 })
  await beto.getByLabel('¿Cómo te llamas aquí?').fill('Beto'); await beto.getByRole('button', { name: 'ENTRAR AL HOTEL' }).click()
  await arrived(beto, 'casa', 'online')
  await expect(beto.getByRole('button', { name: /^Casa de Ana/ })).toBeVisible()
  await expect(beto.getByRole('button', { name: /[Ii]nvitar/ })).toHaveCount(0)
  await expect(ana.page.getByText('2 de 10 en la sala')).toBeVisible()
  expect(ana.errors).toEqual([]); await ana.context.close(); await context.close()
})

test('without an account the hotel explains why nobody can come, photos say where it is, and a poster shows the real night', async ({ browser }, info) => {
  const { viewport, userAgent, hasTouch, isMobile, baseURL } = info.project.use
  const context = await browser.newContext({ baseURL, viewport, userAgent, hasTouch, isMobile, reducedMotion: 'reduce' }), page = await context.newPage()
  await context.routeWebSocket(/realtime/, ws => ws.close()); await mockSupabase(page)
  const starts = new Date(Date.now() + 9 * 864e5).toISOString()
  await page.route('**/rest/v1/danz_nights**', route => route.fulfill({ json: [{ slug: 'noche-uno', title: 'Noche Uno', starts_at: starts, venue: 'Sala Prueba', city: 'Madrid', ticket_url: 'https://example.com/entradas', status: 'published', lineup: [] }, { slug: 'noche-dos', title: 'Noche Dos', starts_at: new Date(Date.now() + 20 * 864e5).toISOString(), status: 'published', lineup: [] }] }))
  await page.addInitScript(() => localStorage.setItem('danz-yeppo-welcome-v1', 'done')); await page.goto('/?seccion=arcade&juego=hotel')
  await page.getByLabel('¿Cómo te llamas aquí?').fill('Ana'); await page.getByRole('button', { name: 'ENTRAR AL HOTEL' }).click()
  await arrived(page, 'vestibulo', 'offline')
  await page.screenshot({ path: info.outputPath('vestibulo.png') })
  await page.getByRole('button', { name: 'Invitar', exact: true }).click()
  await expect(page.getByText('Para ver a la gente y hablar hace falta cuenta')).toBeVisible()
  await page.getByRole('button', { name: 'Cerrar ✕' }).click()
  await page.evaluate(() => { const w = (window as any).__hotel; w.touch(w.things.findIndex((t: any) => t.kind === 'cartelera')) })
  await expect(page.getByRole('heading', { name: 'Noche Uno' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Entradas' })).toHaveAttribute('href', 'https://example.com/entradas')
  await expect(page.getByRole('link', { name: 'Ver la noche' })).toHaveAttribute('href', '/?seccion=danzers&noche=noche-uno')
  await page.screenshot({ path: info.outputPath('noche.png') })
  await page.getByRole('button', { name: 'Otra noche' }).click()
  await expect(page.getByRole('heading', { name: 'Noche Dos' })).toBeVisible(); await expect(page.getByRole('link', { name: 'Entradas' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Dejarlo' }).click()
  const size = await page.locator('.hd-canvas').evaluate((c: HTMLCanvasElement) => [c.width, c.height])
  await page.evaluate(() => { const w = window as any; w.sent = []; navigator.canShare = () => true; Object.defineProperty(navigator, 'share', { configurable: true, value: async (d: ShareData) => { w.sent.push(d) } }); URL.createObjectURL = (b: any) => { w.sent.push({ files: [b] }); return '#' } })
  await page.getByRole('button', { name: 'Frases y gestos', exact: true }).first().click()
  await page.getByRole('button', { name: 'Hacer una foto de la sala' }).click()
  await expect.poll(() => page.evaluate(() => (window as any).sent.length)).toBe(1)
  const foto = await page.evaluate(async () => { const b = (window as any).sent[0].files[0] as Blob, i = await createImageBitmap(b), t = await new Promise<string>(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(b) }); return { w: i.width, h: i.height, t } })
  expect(foto.w).toBe(size[0]); expect(foto.h).toBeGreaterThan(size[1]!)
  writeFileSync(info.outputPath('foto.png'), Buffer.from(foto.t.split(',')[1]!, 'base64'))
  await context.close()
})

test('bad network and fair prizes: a short cut keeps the match, a lost ending is recovered, a quick win pays and the last note opens 207', async ({ page }) => {
  await page.goto('/manifest.webmanifest')
  const r = await page.evaluate(async () => {
    const at = (p: string) => import(/* @vite-ignore */ p)
    const { HotelWorld } = await at('/src/arcade/hotel/world.ts'), W = await at('/src/arcade/hotel/wire.ts'), LL = await at('/src/arcade/hotel/llave.ts')
    let T = 1e5
    performance.now = () => T
    const q: Array<{ at: number; f: () => void }> = []
    window.setTimeout = ((f: () => void, ms = 0) => { q.push({ at: T + ms, f }); return q.length }) as never
    type P = { id: string; w: any; at: number; on: boolean; ev: any[]; notas: string[] }
    const sala = (room: string) => {
      const ps: P[] = [], S = { sordo: '', sync: () => { const ms = ps.filter(x => x.on).map(x => ({ id: x.id, name: x.id, look: W.DEFAULT_LOOK, at: x.at, away: false })); for (const x of ps) if (x.on) x.w.setMembers(ms, W.hostOf(ms)) },
        entra: (id: string, at: number) => {
          const ev: any[] = [], notas: string[] = [], on = new Proxy({}, { get: (_, k) => (a: any) => { if (k === 'onEvent') ev.push(a); if (k === 'onNote') notas.push(a) } })
          const me: P = { id, w: new HotelWorld({ id, name: id, look: W.DEFAULT_LOOK }, on, { room, via: null }), at, on: true, ev, notas }
          me.w.send = (m: any) => { if (me.on) for (const o of ps) if (o !== me && o.on && S.sordo !== o.id) { const v = W.parseWire(JSON.parse(JSON.stringify(m))); q.push({ at: T + 60, f: () => { if (v && o.on) o.w.receive(id, v) } }) } }
          ps.push(me); S.sync(); me.w.send({ t: 'hola' }); return me
        },
        corre: (ms: number, ya?: () => boolean) => { for (const e = T + ms; T < e;) { T += 1000 / 60; for (const j of q.filter(j => j.at <= T)) { q.splice(q.indexOf(j), 1); j.f() } for (const x of ps) x.w.update(1 / 60, T); if (ya?.()) return true } return false } }
      return S
    }
    const juego = (room: string, kind: string) => { const S = sala(room), a = S.entra('Ana', 1), b = S.entra('Bea', 2); S.corre(500); a.w.play(kind); S.corre(200); b.w.play(kind); S.corre(300); a.w.startNow(); return { S, a, b } }
    const vivos = (p: P) => p.w.game.seats.filter((s: any) => s.alive).length, out: Record<string, unknown> = {}
    for (const quien of ['Ana', 'Bea']) {
      const { S, a, b } = juego('estadio', 'futbol'), x = quien === 'Ana' ? a : b, y = x === a ? b : a
      S.corre(8000); x.on = false; x.w.goSolo(); S.sync(); S.corre(1500); const durante = x.w.game.phase
      x.on = true; x.at = 9; S.sync(); x.w.send({ t: 'hola' }); S.corre(1500)
      out[`corte ${quien}`] = [durante, x.w.game.phase, y.w.game.phase, vivos(x), vivos(y)]
    }
    { const { S, a, b } = juego('estadio', 'futbol'); S.corre(8000); b.on = false; b.w.goSolo(); S.sync(); S.corre(16_000); out.largo = [a.w.game.phase === 'music', b.w.game.phase === 'music', b.notas.some(n => n.includes('no cuenta'))] }
    { const { S, a, b } = juego('gallinero', 'pato'); let fin = false
      fin = S.corre(70_000, () => { a.w.setRun(a.w.game.phase === 'music'); return a.w.game.phase === 'win' }); S.corre(500)
      out.pato = [fin, a.ev.filter(e => e.e === 'game' && e.won).length, b.ev.filter(e => e.e === 'game').length] }
    { const { S, a, b } = juego('recreativos', 'colores'); S.corre(20_000, () => b.w.game.phase === 'stop'); S.corre(200); S.sordo = 'Bea'; S.corre(20_000, () => a.w.game.phase !== 'stop'); S.corre(300); const atascada = b.w.game.phase; S.sordo = ''; S.corre(12_000, () => b.w.game.phase === a.w.game.phase && a.w.game.phase !== 'stop'); out.perdido = [atascada, b.w.game.phase === a.w.game.phase] }
    { const notas = LL.NOTAS_207; out.llave = notas.map((n: any, i: number) => { const S = sala(n.room), a = S.entra('Ana', 1); S.corre(300); a.w.pista = i; a.w.touch(a.w.things.findIndex((t: any) => t.kind === n.kind)); return a.ev.some(e => e.e === 'pista' && e.n === i) }) }
    return out
  })
  for (const quien of ['Ana', 'Bea']) expect(r[`corte ${quien}`], quien).toEqual(['music', 'music', 'music', 2, 2])
  expect(r.largo).toEqual([false, false, true]); expect(r.pato).toEqual([true, 1, 1]); expect(r.perdido).toEqual(['stop', true])
  expect((r.llave as boolean[]).every(Boolean)).toBe(true)
})

test('the keyboard is enough: arrows walk, Enter uses what is near and the focus follows the panels', async ({ browser }, info) => {
  const solo = await enter(browser, info, null, 'Sola', { signedIn: true }), { page } = solo
  const donde = () => page.evaluate(() => { const w = (window as any).__hotel; return [w.self.x, w.self.y] as [number, number] })
  await expect(page.locator('.hd-canvas')).toBeFocused(); await expect(page.getByText(/Estás en Vestíbulo/)).toBeAttached()
  const antes = await donde(); await page.keyboard.press('ArrowUp'); await expect.poll(donde).not.toEqual(antes)
  await page.evaluate(() => { const w = (window as any).__hotel; w.walk(28, 63) }); await expect.poll(donde, { timeout: 10_000 }).toEqual([28, 63])
  await page.keyboard.press('ArrowUp'); await expect(page.getByText(/^Cerca: /)).toBeAttached()
  await page.getByRole('button', { name: 'Mapa', exact: true }).click(); await expect(page.locator('.hd-sheet')).toBeFocused(); await expect(page.getByRole('button', { name: 'Invitar', exact: true })).toHaveCount(0)
  await page.keyboard.press('Escape'); await expect(page.locator('.hd-canvas')).toBeFocused()
  expect(solo.errors).toEqual([]); await solo.context.close()
})

test('each room has its own music and background, and a round tells you by ear what is going on', async ({ browser }, info) => {
  const { page, context, errors } = await enter(browser, info, null, 'Ana')
  // se apunta cada nota que arranca: a qué altura y con qué timbre
  await page.evaluate(() => {
    const w = window as any; w.__notas = []; w.__ruido = 0
    const o = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (this: OscillatorNode, ...a: []) { w.__notas.push(`${Math.round(this.frequency.value)}:${this.type}`); return o.apply(this, a) }
    const b = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...a: []) { if (this.loop) w.__ruido++; return b.apply(this, a) }
  })
  const notas = () => page.evaluate(() => [...new Set((window as any).__notas as string[])])
  const limpia = () => page.evaluate(() => { (window as any).__notas = []; (window as any).__ruido = 0 })
  await travel(page, 'playa'); await arrived(page, 'playa')
  await expect.poll(() => page.evaluate(() => (window as any).__ruido)).toBe(2)
  await travel(page, 'gimnasio'); await arrived(page, 'gimnasio')
  await limpia()
  await openGame(page, 'bomba', true)
  await page.getByRole('button', { name: 'Empezar ya' }).click()
  // tres, dos, uno; ya; y el tictac de la bomba
  for (const n of ['587:square', '1175:square']) await expect.poll(notas, { timeout: 8_000 }).toContain(n)
  await expect.poll(async () => (await notas()).some((n) => n === '1250:square' || n === '440:square'), { timeout: 8_000 }).toBe(true)
  expect(errors).toEqual([])
  await context.close()
})

test('a reason to come back: the first day, a mark after each game, the daily stamp and the album', async ({ browser }, info) => {
  test.setTimeout(60_000)
  const { page, context, errors } = await enter(browser, info, null, 'Ana'), foto = async (n: string) => { if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/${n}.png` }) }
  // el primer día aparece en cuanto se sabe andar, y se puede saltar
  await page.locator('.hd-canvas').focus(); await page.keyboard.press('ArrowUp')
  await expect(page.getByText('Tu primer día · 1 de 4')).toBeVisible({ timeout: 15_000 }); await foto('1-primer-dia')
  await page.locator('.hd-paso > button').first().click(); await expect(page.locator('.hd-sheet')).toBeVisible(); await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Saltar el primer día' }).click(); await expect(page.locator('.hd-paso')).toHaveCount(0)
  // El Pato, solo y contra bots: al ganar, tu marca
  await travel(page, 'gallinero'); await arrived(page, 'gallinero'); await openGame(page, 'pato', true); await page.getByRole('button', { name: 'Empezar ya' }).click()
  await expect.poll(() => page.evaluate(() => (window as any).__hotel.game.phase), { timeout: 12_000 }).toBe('music')
  // a un paso de la meta, y solo se anda mientras el pato cuenta
  await page.evaluate(() => { const w = (window as any).__hotel; w.self.prog = 12; const t = setInterval(() => { if (w.game.phase === 'idle' || w.game.phase === 'win') { clearInterval(t); return } w.setRun(w.game.phase === 'music') }, 30) })
  await expect(page.locator('.hd-room')).toHaveAttribute('data-phase', 'win', { timeout: 20_000 })
  await expect(page.getByText(/^Has llegado en .* primera marca\.$/)).toBeVisible(); await foto('2-marca')
  await page.reload(); await page.getByRole('button', { name: 'ENTRAR AL HOTEL' }).click(); await arrived(page, 'vestibulo')
  await page.locator('.hd-purse').click(); await expect(page.locator('.hd-reto')).toContainText('El reto de hoy'); await foto('3-fichas')
  await page.getByRole('button', { name: 'Abrir el álbum' }).click(); await expect(page.locator('.hd-sellos li')).toHaveCount(30); await foto('4-sellos')
  await page.getByRole('button', { name: 'Objetos', exact: true }).click(); await expect(page.locator('.hd-cosas li[data-visto=false]').first()).toBeVisible(); await foto('5-objetos')
  await page.getByRole('button', { name: 'Marcas', exact: true }).click(); await expect(page.locator('.hd-marca').filter({ hasText: ' s' }).first()).toBeVisible(); await foto('6-marcas')
  expect(errors).toEqual([]); await context.close()
})

test('the wardrobe grows, everyone arrives different and Colores is steered with a finger', async ({ browser }, info) => {
  test.setTimeout(90_000)
  const { page, context, errors } = await enter(browser, info, null, 'Ana'), room = page.locator('.hd-room')
  // lo elegido en el armario se ve en la sala
  await page.getByRole('button', { name: 'Cambiar de ropa' }).click()
  for (const n of ['Rizos', 'Sudadera', 'Falda']) { await page.getByRole('button', { name: n, exact: true }).click(); await expect(page.getByRole('button', { name: n, exact: true })).toHaveAttribute('aria-pressed', 'true') }
  await page.getByRole('button', { name: 'Ponérmelo' }).click()
  expect(await page.evaluate(() => { const s = (window as any).__hotel.self.spec; return [s.cut, s.prenda, s.abajo] })).toEqual([3, 'sudadera', 'falda'])
  await travel(page, 'recreativos')
  await page.locator('.hd-play').click()
  await page.locator('[data-kind=colores]').getByRole('button', { name: 'Probar con bots' }).click()
  await page.getByRole('button', { name: 'Empezar ya' }).click()
  await expect(room).toHaveAttribute('data-phase', /music|stop/, { timeout: 20_000 })
  const donde = () => page.evaluate(() => { const s = (window as any).__hotel.self; return s.x + s.y }), box = (await page.locator('.hd-canvas').boundingBox())!
  const antes = await donde(), x = box.x + box.width / 2, y = box.y + box.height / 2
  // arrastrar hacia abajo la lleva hacia abajo, sin mover la cámara
  await page.mouse.move(x, y - 60); await page.mouse.down(); await page.mouse.move(x, y + 90, { steps: 6 })
  await expect.poll(donde).toBeGreaterThan(antes + 1)
  await page.mouse.up()
  // un gesto de un tirón, con todos los avisos a la vez, acaba donde acaba el dedo
  const lejos = await donde()
  await page.evaluate(([x, y]) => {
    const c = document.querySelector('.hd-canvas') as HTMLCanvasElement, f = (type: string, clientY: number) => c.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x, clientY, bubbles: true }))
    c.setPointerCapture = () => {}
    f('pointerdown', y!); f('pointermove', y! + 90); f('pointermove', y!); f('pointermove', y! - 120); f('pointerup', y! - 120)
  }, [x, y])
  await expect.poll(donde).toBeLessThan(lejos - 1)
  expect(errors).toEqual([]); await context.close()
})

test('looking after people: rules at hand, a blocked person is a nameless shadow, risky questions offer help and a sanction says why', async ({ browser }, info) => {
  test.setTimeout(75_000)
  const hub = new RealtimeHub(); hub.reviewed.set(userOf('Ana'), 1)
  const ana = await enter(browser, info, hub, 'Ana'), beto = await enter(browser, info, hub, 'Beto'), carla = await enter(browser, info, hub, 'Carla')
  await expect(ana.page.getByText('3 de 10 en la sala')).toBeVisible()
  const say = async (page: Page, text: string) => { await page.getByLabel('Mensaje').fill(text); await page.getByLabel('Mensaje').press('Enter') }
  // An ordinary line asks nothing; one that fishes for data offers help, once per person.
  await say(beto.page, '¿jugamos a la silla?')
  await expect.poll(async () => (await state(ana.page)).people.Beto?.says).toContain('¿jugamos a la silla?')
  const ojo = ana.page.getByRole('alertdialog', { name: '¿Va todo bien?' })
  await expect(ojo).toHaveCount(0)
  await say(beto.page, '¿estás sola en casa?')
  await expect(ojo).toContainText('¿Te incomoda lo que dice Beto?')
  await ana.page.screenshot({ path: info.outputPath('ojo.png') })
  await ojo.getByRole('button', { name: 'Denunciar' }).click()
  await ana.page.getByRole('button', { name: 'Pide o cuenta datos personales' }).click()
  await expect(ana.page.getByText('Denuncia enviada')).toBeVisible()
  expect(hub.reports.at(-1)).toEqual({ by: RealtimeHub.pub(userOf('Ana')), who: RealtimeHub.pub(userOf('Beto')), reason: 'datos' })
  // From then on Beto is a shadow for Ana: no words, no gestures. Carla still sees both.
  await beto.page.getByRole('button', { name: 'Frases y gestos' }).first().click()
  await beto.page.getByRole('button', { name: 'Gesto 🔥' }).click()
  const gesto = (page: Page) => page.evaluate(() => { const w = (window as any).__hotel, p = [...w.people.values()].find((q: any) => q.name === 'Beto') as any; return [p.emote?.text ?? null, w.muted.has(p.id)] })
  await expect.poll(() => gesto(carla.page)).toEqual(['🔥', false])
  expect(await gesto(ana.page)).toEqual([null, true])
  await ana.page.evaluate(() => (window as any).__hotel.walk(23, 68))
  await beto.page.evaluate(() => (window as any).__hotel.walk(23, 70))
  await expect.poll(async () => (await state(ana.page)).people.Beto?.y, { timeout: 10_000 }).toBe(70)
  await ana.page.screenshot({ path: info.outputPath('sombra.png') })
  // Rules and help, inside the hotel.
  await ana.page.locator('.hd-place').click()
  await ana.page.getByRole('button', { name: 'Normas y ayuda' }).click()
  const ayuda = ana.page.getByRole('region', { name: 'Normas y ayuda' })
  await expect(ayuda.getByRole('link', { name: /900 20 20 10/ })).toHaveAttribute('href', 'tel:900202010')
  expect(await ayuda.evaluate(e => e.scrollWidth <= e.clientWidth)).toBe(true)
  await ana.page.screenshot({ path: info.outputPath('ayuda.png') })
  // Whoever is silenced or sent out is told why.
  hub.muted.add(userOf('Beto')); hub.why.set(userOf('Beto'), 'datos')
  await say(beto.page, 'hola')
  await expect(beto.page.getByText(/Tienes el chat en pausa hasta .*por pedir o contar datos personales/)).toBeVisible()
  hub.banned.add(userOf('Beto')); hub.seats.delete(userOf('Beto'))
  await beto.page.evaluate(() => (window as any).__hotel.walk(5, 62))
  await expect(beto.page.locator('.hd-room')).toHaveAttribute('data-status', 'banned', { timeout: 30_000 })
  await beto.page.locator('.hd-place').click()
  await expect(beto.page.getByText(/Estás fuera del hotel hasta .*por pedir o contar datos personales/)).toBeVisible()
  expect([...ana.errors, ...beto.errors, ...carla.errors]).toEqual([])
  for (const p of [ana, beto, carla]) await p.context.close()
})

test('rules and help are in the settings, and La Hora DANZ counts down and is presented', async ({ page }) => {
  await mockSupabase(page)
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); localStorage.setItem('danz-hotel-normas-v1', '1') })
  await page.clock.install({ time: new Date('2027-01-14T19:58:50Z') })
  await page.goto('/?seccion=arcade&juego=hotel')
  await page.getByRole('button', { name: 'Ajustes' }).click()
  await page.getByRole('button', { name: 'Normas y ayuda' }).click()
  await expect(page.getByRole('heading', { name: 'Normas y ayuda' })).toBeVisible()
  await expect(page.getByText('Para escribirnos desde aquí hace falta entrar con tu cuenta.')).toBeVisible()
  await page.getByRole('button', { name: 'LISTO' }).click()
  await page.getByRole('button', { name: 'LISTO' }).click()
  await page.getByLabel('¿Cómo te llamas aquí?').fill('Ana')
  await page.getByRole('button', { name: 'ENTRAR AL HOTEL' }).click()
  await arrived(page, 'vestibulo')
  await expect(page.locator('.hd-cuenta')).toContainText(/La Hora DANZ en (1:\d\d|0:\d\d)/)
  await page.locator('.hd-cuenta').getByRole('button', { name: 'Ir' }).click()
  await expect(page.locator('.hd-room')).not.toHaveAttribute('data-room', 'vestibulo')
  // Luitzmi comes in through the door to present it, wherever it is.
  await page.clock.fastForward(await page.evaluate(() => Date.UTC(2027, 0, 14, 20, 0, 1) - Date.now()))
  await expect(page.locator('.hd-cuenta')).toHaveCount(0)
  await expect.poll(async () => (await state(page)).people.Luitzmi?.says ?? []).toContain('¡Esto es La Hora DANZ!')
  await page.clock.fastForward(5_600)
  await expect.poll(async () => (await state(page)).people.Luitzmi!.says.join(' ')).toContain('Hoy toca')
})
