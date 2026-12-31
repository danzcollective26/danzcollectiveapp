import { sentLink, stubShare } from './helpers/share'
import { Turns } from './helpers/turns'
import { expect, test, type BrowserContext, type Page, type WebSocketRoute } from '@playwright/test'

const quiet = (page: Page) => page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) })

/** A stand-in for Supabase Realtime (protocol 2.0.0): joins rooms and passes broadcasts on to everyone else. */
async function relay(context: BrowserContext) {
  const rooms = new Map<string, Set<WebSocketRoute>>(), text = new TextDecoder()
  await context.routeWebSocket(/\/realtime\/v1\/websocket/, ws => {
    ws.onMessage(raw => {
      if (typeof raw === 'string') {
        const [join, ref, topic, event] = JSON.parse(raw) as string[]
        if (event === 'phx_join') { if (!rooms.has(topic)) rooms.set(topic, new Set()); rooms.get(topic)!.add(ws) }
        if (event === 'phx_leave') rooms.get(topic)?.delete(ws)
        ws.send(JSON.stringify([join, ref, topic, 'phx_reply', { status: 'ok', response: { postgres_changes: [] } }]))
        return
      }
      const [, join, ref, topicSize, eventSize, metaSize, encoding] = raw, start = 7 + join + ref
      const topic = raw.subarray(start, start + topicSize), event = raw.subarray(start + topicSize, start + topicSize + eventSize), body = raw.subarray(start + topicSize + eventSize + metaSize)
      const out = Buffer.concat([Buffer.from([4, topicSize, eventSize, 0, encoding]), topic, event, body])
      for (const other of rooms.get(text.decode(topic)) ?? []) if (other !== ws) other.send(out)
    })
    ws.onClose(() => { for (const room of rooms.values()) room.delete(ws) })
  })
}
const game = (page: Page) => page.frameLocator('iframe[title="Merendola Blindada"]')
async function open(page: Page) {
  await quiet(page); await page.goto('/?seccion=arcade&juego=merendola')
  await expect(game(page).locator('#casa')).toBeVisible({ timeout: 60_000 })
}

test('Merendola opens from the library and returns to it', async ({ page }) => {
  test.setTimeout(90_000)
  const errors: string[] = []; page.on('pageerror', e => errors.push(String(e)))
  await quiet(page); await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice').filter({ hasText: 'Merendola Blindada' }).click()
  await expect(page).toHaveURL(/juego=merendola/)
  await expect(game(page).locator('.p-ya')).toBeVisible({ timeout: 60_000 })
  await game(page).locator('#casa').click()
  await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
  await expect(page.locator('.merendola-game')).toHaveCount(0)
  expect(await page.locator('body').evaluate(el => el.style.overflow)).not.toBe('hidden')
  expect(errors).toEqual([])
})

test('a DANZPORTER head can drive the tank, and phone Back goes one step at a time', async ({ page }) => {
  test.setTimeout(90_000)
  await quiet(page); await page.goto('/?seccion=arcade')
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 64; canvas.getContext('2d')!.fillRect(16, 8, 32, 48)
    const open = indexedDB.open('danzporter-heads', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('heads', { keyPath: 'id' })
    open.onerror = () => reject(open.error)
    open.onsuccess = () => { const tx = open.result.transaction('heads', 'readwrite'); tx.objectStore('heads').put({ id: '11111111-1111-4111-8111-111111111111', name: 'PRUEBA', createdAt: 1, png: canvas.toDataURL('image/png') }); tx.oncomplete = () => { open.result.close(); resolve() } }
  }))
  await page.locator('.arcade-choice').filter({ hasText: 'Merendola Blindada' }).click()
  await game(page).getByRole('button', { name: 'MI TANQUE' }).click({ timeout: 60_000 })
  await game(page).getByRole('button', { name: '+ Crear' }).click()
  await game(page).getByRole('button', { name: 'Usar el cabezón PRUEBA' }).click()
  await expect(game(page).locator('#en')).toHaveValue('PRUEBA')
  await game(page).locator('#save').click(); await expect(game(page).locator('#cn')).toHaveText('PRUEBA')
  await game(page).locator('#gavuelve').click(); await game(page).locator('.p-cambiar').click()
  await game(page).locator('[data-m=diario]').click(); await expect(game(page).locator('#hud')).toBeVisible()
  await page.goBack(); await expect(game(page).locator('#pause')).toBeVisible()
  await page.goBack(); await expect(game(page).locator('.portada')).toBeVisible()
  await page.goBack(); await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
})

test('two phones meet with one tap and a link, play live, and quitting gives the duel to the other', async ({ page, context }) => {
  test.setTimeout(180_000)
  const turns = new Turns(1); turns.playing.add('another match'); await turns.serve(context)
  await relay(context); const rival = await context.newPage()
  // Two phones, two phone screens: drawing both at desktop size without a GPU starves the run.
  for (const p of [page, rival]) await p.setViewportSize({ width: 390, height: 844 })
  await stubShare(page); await open(page)
  await game(page).locator('#pamigo').click()
  // A tab in the background barely draws, so each phone comes to the front when it is its turn.
  await page.bringToFront(); await game(page).getByRole('button', { name: 'Invitar a un amigo' }).click()
  const code = (await game(page).locator('#rdn').innerText()).replace('Sala ', ''); expect(code).toMatch(/^[A-Z2-9]{5}$/)
  const link = await sentLink(page); expect(link).toBe(`/merendola?sala=${code}`)
  // The link leaves the friend inside the room, with nothing to press.
  await rival.bringToFront(); await rival.goto(link.replace('?', '/index.html?')); await expect(game(rival).locator('#rdn')).toHaveText(`Sala ${code}`, { timeout: 60_000 })
  await expect(game(page).locator('#sbox')).toContainText('¡Estáis todos!', { timeout: 20_000 })
  await page.bringToFront(); await game(page).getByRole('button', { name: 'Empezar' }).click()
  // Over Cloudflare (DANZ_DIRECTO_URL, see cloudflare/salas) there is no queue to wait in.
  if (!process.env.DANZ_DIRECTO_URL) for (const p of [page, rival]) { await p.bringToFront(); await expect(game(p).locator('#sbox')).toContainText('Sois los siguientes', { timeout: 20_000 }) }
  turns.playing.delete('another match'); await page.bringToFront()
  for (const p of [page, rival]) await expect(game(p).locator('#hud')).toBeVisible({ timeout: 20_000 })
  await rival.bringToFront()
  // The pause key works with a mouse too, when the game holds the pointer. Pressing it while already paused would resume.
  const quit = game(rival).locator('#quit')
  await expect(async () => { if (!await quit.isVisible()) await game(rival).locator('body').press('p'); await expect(quit).toBeVisible({ timeout: 3_000 }) }).toPass({ timeout: 60_000 })
  await quit.click()
  await expect(game(rival).locator('#sala')).toBeVisible()
  await page.bringToFront(); await expect(game(page).locator('#et')).toHaveText('¡Has ganado!', { timeout: 30_000 })
})

/** Two phones already playing a duel. Returns the frame of the game in each one. */
async function duel(page: Page, rival: Page, context: BrowserContext) {
  await new Turns(1).serve(context); await relay(context)
  for (const p of [page, rival]) await p.setViewportSize({ width: 390, height: 844 })
  await stubShare(page); await open(page); await game(page).locator('#pamigo').click()
  await game(page).locator('#apodo').fill('Nora'); await game(page).locator('#apodo').blur()
  await game(page).getByRole('button', { name: 'Invitar a un amigo' }).click()
  await rival.bringToFront(); await rival.goto((await sentLink(page)).replace('?', '/index.html?')); await expect(game(rival).locator('#sbox')).toContainText('Nora, con', { timeout: 60_000 })
  await page.bringToFront(); await expect(game(page).locator('#sbox')).toContainText('¡Estáis todos!', { timeout: 20_000 })
  await game(page).getByRole('button', { name: 'Empezar' }).click()
  for (const p of [page, rival]) { await p.bringToFront(); await expect(game(p).locator('#hud')).toBeVisible({ timeout: 30_000 }) }
}
const inside = (page: Page) => page.frames().find(f => f.url().includes('/merendola/index.html'))!

test('a phone that reloads in the middle of a duel comes back to it with the same score', async ({ page, context }) => {
  test.setTimeout(180_000); const rival = await context.newPage(); await duel(page, rival, context)
  await inside(rival).evaluate('merendola.s.me.inv = 0; merendola.s.me.boom(merendola.s.tanks.find(t => t.team))')
  await expect.poll(() => inside(rival).evaluate('merendola.s.me.deaths')).toBe(1)
  await rival.reload(); await expect(game(rival).locator('#hud')).toBeVisible({ timeout: 60_000 })
  expect(await inside(rival).evaluate('merendola.s.me.deaths')).toBe(1)
  await page.bringToFront(); await expect.poll(() => inside(page).evaluate('merendola.s.tanks.find(t => t.team).deaths'), { timeout: 20_000 }).toBe(1)
  await expect(game(page).locator('#end')).toBeHidden()
})

test('a rematch does not wait for somebody who has left, and the friend is remembered by nickname', async ({ page, context }) => {
  test.setTimeout(180_000); const rival = await context.newPage(); await duel(page, rival, context)
  await inside(rival).evaluate('merendola.RED.abandona(); merendola.RED.deja()')
  await page.bringToFront(); await expect(game(page).locator('#et')).toHaveText('¡Has ganado!', { timeout: 30_000 })
  await game(page).locator('#revancha').click()
  await expect(game(page).locator('#sbox')).toContainText('se ha ido', { timeout: 20_000 })
  await expect(game(page).getByRole('button', { name: 'Esperando' })).toHaveCount(0)
  const seen = await inside(page).evaluate(`JSON.parse(localStorage.getItem('merendola.duelos'))`) as Record<string, number[]>
  expect(Object.keys(seen)[0]).toMatch(/^#[a-z0-9]{12}$/); expect(Object.values(seen)[0]).toEqual([1, 0])
})

/** Two phones already playing the battle, two against two, with the machine in the empty seats. */
async function battle(page: Page, rival: Page, context: BrowserContext) {
  await new Turns(1).serve(context); await relay(context)
  for (const p of [page, rival]) await p.setViewportSize({ width: 390, height: 844 })
  await stubShare(page); await open(page); await game(page).locator('#pamigo').click()
  await game(page).getByRole('button', { name: 'Invitar a varios' }).click()
  await rival.bringToFront(); await rival.goto((await sentLink(page)).replace('?', '/index.html?')); await expect(game(rival).locator('#sbox')).toContainText('Batalla, dos contra dos', { timeout: 60_000 })
  await page.bringToFront(); await expect(game(page).locator('#rdgo')).toBeVisible({ timeout: 20_000 }); await game(page).locator('#rdgo').click()
  for (const p of [page, rival]) { await p.bringToFront(); await expect(game(p).locator('#hud')).toBeVisible({ timeout: 30_000 }) }
}
const score = (page: Page) => inside(page).evaluate('merendola.s.score.map(Math.floor)') as Promise<number[]>

test('friends share the battle: same score on both phones, and it goes on when whoever opened the room leaves', async ({ page, context }) => {
  test.setTimeout(180_000); const rival = await context.newPage(); await battle(page, rival, context)
  // Each phone sees itself in blue, so the score is mirrored. One phone keeps it: the other follows.
  await page.bringToFront(); await inside(page).evaluate('merendola.s.score[0] = 40; merendola.s.score[1] = 20')
  await rival.bringToFront(); await expect.poll(async () => (await score(rival))[1], { timeout: 20_000 }).toBeGreaterThanOrEqual(40)
  expect((await score(rival))[0]).toBeLessThan(40)
  await inside(page).evaluate('merendola.RED.abandona(); merendola.RED.deja()')
  await expect.poll(() => inside(rival).evaluate('merendola.RED.manda()'), { timeout: 30_000 }).toBe(true)
  await expect(game(rival).locator('#hud')).toBeVisible(); await expect(game(rival).locator('#end')).toBeHidden()
  expect((await score(rival))[1]).toBeGreaterThanOrEqual(40)
  expect(await inside(rival).evaluate('merendola.RED.sala.host && merendola.s.tanks.filter(t => !t.o.red).length')).toBe(4)
  await inside(rival).evaluate('merendola.RED.canta(true)'); await expect(game(rival).locator('#et')).toHaveText('¡Has ganado!')
})

test('reloading in the middle of a battle gives the tank back, with the score the others kept', async ({ page, context }) => {
  test.setTimeout(180_000); const rival = await context.newPage(); await battle(page, rival, context)
  await page.bringToFront(); await inside(page).evaluate('merendola.s.score[0] = 30')
  await rival.bringToFront(); await expect.poll(async () => (await score(rival))[1], { timeout: 20_000 }).toBeGreaterThanOrEqual(30)
  // The one that reloads is the one keeping the score: the other phone takes over meanwhile.
  await page.reload(); await rival.bringToFront(); await expect.poll(() => inside(rival).evaluate('merendola.RED.manda()'), { timeout: 30_000 }).toBe(true)
  await page.bringToFront(); await expect(game(page).locator('#hud')).toBeVisible({ timeout: 60_000 })
  await expect.poll(async () => (await score(page))[0], { timeout: 30_000 }).toBeGreaterThanOrEqual(30)
  expect(await inside(page).evaluate('merendola.RED.manda()')).toBe(false)
})

test('whoever arrives with the match started waits inside the room and plays the next one', async ({ page, context }) => {
  // Two phones drawing a battle while a third one loads: a slow machine needs more than a minute for it.
  test.setTimeout(420_000); const rival = await context.newPage(); await battle(page, rival, context)
  const late = await context.newPage(); await late.setViewportSize({ width: 390, height: 844 }); await late.goto((await sentLink(page)).replace('?', '/index.html?'))
  await expect(game(late).locator('#sbox')).toContainText('entras en la siguiente', { timeout: 150_000 })
  await page.bringToFront(); await inside(page).evaluate('merendola.RED.canta(true)'); await expect(game(page).locator('#end')).toBeVisible({ timeout: 30_000 })
  await inside(page).evaluate('merendola.RED.quiere()'); await rival.bringToFront(); await expect(game(rival).locator('#end')).toBeVisible({ timeout: 60_000 })
  await inside(rival).evaluate('merendola.RED.quiere()')
  await late.bringToFront(); await expect(game(late).locator('#hud')).toBeVisible({ timeout: 150_000 })
})

/** The game page on its own, with its clock stopped so that the test moves it. */
async function alone(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/arcade/merendola/index.html')
  await expect(page.locator('.portada')).toBeVisible({ timeout: 60_000 }); await page.evaluate('merendola.stop(); merendola.garaje()')
}

test('each member can be customised and keeps their own head', async ({ page }) => {
  test.setTimeout(120_000); await alone(page)
  const heads = await page.evaluate(`EQUIPO.map(q => {
    merendola.garaje(); [...document.querySelectorAll('#pick button')].find(b => b.textContent.includes(q.n)).click()
    document.querySelector('#cust').click(); if (!document.querySelector('#opts').children.length) return q.id + ' is empty'
    document.querySelector('#save').click(); const saved = JSON.parse(localStorage.getItem('merendola.mine'))[0]
    document.querySelector('#cust').click(); document.querySelector('#del').click(); document.querySelector('#del').click()
    return saved.cabeza
  })`)
  expect(heads).toEqual(await page.evaluate('EQUIPO.map(q => q.id)'))
})

test('no mission of the main story is won by standing still', async ({ page }) => {
  test.setTimeout(180_000); await alone(page)
  expect(await page.evaluate(`MISIONES.filter(m => {
    merendola.start(m); for (let i = 0; i < 12000 && merendola.s.state === 'play'; i++) merendola.step(1 / 30)
    return !document.querySelector('#et').textContent.includes('PARTY OVER')
  }).map(m => m.n)`)).toEqual([])
})

test('a famous guest joins the crew only after finishing their episode', async ({ page }) => {
  await alone(page)
  await expect(page.locator('#pick .cerrado')).toHaveCount(20)
  await page.locator('#pick .cerrado', { hasText: 'Zanahorios' }).click()
  await expect(page.locator('#mg')).toContainText('entra en tu equipo')
  await page.evaluate('merendola.eps = { zanahorios: [1, 1, 1] }; merendola.garaje()')
  await expect(page.locator('#pick .cerrado')).toHaveCount(19)
  await page.locator('#pick [data-id=zanahorios]').click()
  await expect(page.locator('#cn')).toHaveText('Zanahorios')
})

test('a retired character hands over to a stand-in and what was won still counts', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('merendola.who', '"palillo"'); localStorage.setItem('merendola.eps', '{"patuco":[3,2,1]}') })
  await alone(page)
  expect(await page.evaluate(`({ who: document.querySelector('#cn').textContent, stars: merendola.cuenta('estrellas'), missions: merendola.cuenta('misiones'), left: Object.keys(JUBILADOS).filter(id => EPIS[id] || !merendola.byId(JUBILADOS[id])),
    strangers: [...MISIONES, ...Object.values(EPIS).flatMap(e => e.m)].flatMap(m => [...m.foes, ...(m.jefe ? [m.jefe[0]] : [])]).filter(id => !merendola.byId(id)) })`))
    .toEqual({ who: 'Cap. Gambín', stars: 6, missions: 3, left: [], strangers: [] })
})

test('the gallery shows the forty and opens the episode of the one that is tapped', async ({ page }) => {
  await alone(page)
  const total = await page.evaluate(`(() => { merendola.garaje(); [...document.querySelectorAll('#pick button')].find(b => b.textContent.includes('Ver los 40')).click()
    return [...document.querySelectorAll('#gal button')].filter(b => /\\d+$/.test(b.textContent.trim()) && !b.querySelector('img')).map(b => +b.textContent.match(/\\d+$/)[0]) })()`) as number[]
  expect(total).toEqual([12, 20, 8])
  await expect(page.locator('#gal')).toBeVisible()
})

test('eight good beats turn the special into the golden star, and it is spent once', async ({ page }) => {
  await alone(page)
  expect(await page.evaluate(`(() => { merendola.start(MISIONES[3]); const me = merendola.s.me; for (let i = 0; i < 60; i++) merendola.step(1 / 30)
    const before = !!me.num; me.arma(); const armed = !!me.num; merendola.inp.abl = true; merendola.step(1 / 30); return [before, armed, !!me.num, Object.keys(NUMERO).length] })()`)).toEqual([false, true, false, 12])
})

test('a dare link shows the mark to beat and leaves the address clean', async ({ page }) => {
  const day = await page.evaluate(() => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date()))
  await page.goto(`/?seccion=arcade&juego=merendola&reto=${day}_1640_Nora`)
  await expect(page.frameLocator('.merendola-game iframe').getByText('Supera a Nora: 1640')).toBeVisible({ timeout: 60_000 })
  expect(page.url()).not.toContain('reto=')
})

test('every place has its own shape, both teams can reach the plate and nobody starts inside a wall', async ({ page }) => {
  await alone(page)
  const places = await page.evaluate(`Object.keys(ESCENA).map(k => { merendola.start({ ...EPIS.troncoso.m[2], sitio: k })
    const t = merendola.s.tanks, me = merendola.s.me; return { k, start: Math.round(me.x) + ',' + Math.round(me.z), walls: COL.length + ':' + ESCENA[k].map.length,
      stuck: t.filter(q => !cabe(q.x, q.z, 1.5)).length, fair: COL.every(c => COL.some(o => Math.abs(o.x + c.x) < .1 && Math.abs(o.z + c.z) < .1)), trap: !!TRAMPA[k] } })`) as { k: string; start: string; stuck: number; fair: boolean; trap: boolean }[]
  expect(places).toHaveLength(6)
  for (const p of places) expect(p, p.k).toMatchObject({ stuck: 0, fair: true, trap: true })
  expect(new Set(places.map(p => p.start)).size).toBeGreaterThan(2)
  expect(await page.evaluate(`new Set(MISIONES.slice(0, 3).map(m => m.sitio)).size`)).toBe(3)
})

test('the settings on the cover open and the next mission starts without going through the list', async ({ page }) => {
  // It sets up three battles in a row: on GitHub's slowest machines each one takes several seconds to build.
  test.setTimeout(120_000)
  await alone(page)
  await page.evaluate('merendola.menu()')
  await page.locator('.p-tuerca').click()
  await page.locator('.p-opcion', { hasText: 'Música: sí' }).click()
  await expect(page.locator('.p-opcion', { hasText: 'Música: no' })).toBeVisible()
  await page.locator('.p-listo').click()
  const next = () => page.evaluate(`document.querySelector('#en2').onclick()`), where = () => page.evaluate('merendola.s.state + (merendola.mis && merendola.mis.tipo + merendola.mis.i)')
  await page.evaluate('merendola.start(MISIONES[0]); merendola.finish(true)')
  // The first mission leads to a short battle, and that battle back to the story
  await expect(page.locator('#en2')).toHaveText('Tu primera batalla')
  await next(); await expect.poll(where, { timeout: 30_000 }).toBe('playprimera0')
  await expect(page.locator('#telon')).toBeHidden()
  // Losing it offers the rematch in the big button
  await page.evaluate('merendola.s.score[1] = 50; merendola.finish()'); await expect(page.locator('#en2')).toHaveText('Revancha')
  await next(); await expect.poll(where, { timeout: 30_000 }).toBe('playprimera0'); await expect(page.locator('#telon')).toBeHidden()
  await page.evaluate('merendola.s.score[0] = 50; merendola.finish()')
  await expect(page.locator('#en2')).toHaveText('Seguir la historia')
  // The second mission shows its card first: who asks for it and what for
  await next(); await expect(page.locator('#story')).toBeVisible(); await expect(page.locator('#mt')).toHaveText(await page.evaluate('MISIONES[1].n') as string)
  await page.locator('#mplay').click(); await expect.poll(where, { timeout: 30_000 }).toBe('playcamp1')
  expect(await page.evaluate(`localStorage.getItem('merendola.modo')`)).toBe('"batalla"')
})

test('a story battle uses the new rules up to its own goal, and closes with the dance', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('merendola.mandos', 'true')); await alone(page)
  const r = await page.evaluate(`(() => { merendola.start(MISIONES[4]); const s = merendola.s, q = merendola.mis.q
    s.score[0] = q; s.score[1] = 10; merendola.step(1 / 30); return [q, s.state, !!merendola.baile] })()`)
  expect(r).toEqual([60, 'play', true])
})

test('every finished match leaves crumbs, losing too, and they open prizes', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('merendola.mandos', 'true')); await alone(page)
  const crumbs = () => page.evaluate(`JSON.parse(localStorage.getItem('merendola.migas') || '{"m":0}').m`)
  // Leaving at once gives nothing
  await page.evaluate('merendola.start(); merendola.finish()'); expect(await crumbs()).toBe(0)
  const play = (win: boolean, hands = true) => page.evaluate(`(() => { const key = t => dispatchEvent(new KeyboardEvent(t, { code: 'KeyW' })); merendola.start(); if (${hands}) key('keydown'); for (let i = 0; i < 30 * 13; i++) { merendola.step(1 / 30); merendola.s.score[0] = merendola.s.score[1] = 0 } merendola.s.score[${win ? 0 : 1}] = 9; key('keyup'); merendola.finish() })()`)
  // Nor does leaving the phone on the table
  await play(true, false); expect(await crumbs()).toBe(0)
  await play(false); expect(await crumbs()).toBe(1)
  await expect(page.locator('#mig')).toContainText('+1 miga. Te falta 1 para «Micrófono»')
  await play(true); expect(await crumbs()).toBe(3)
  await expect(page.locator('#eg')).toContainText('Micrófono')
})

test('the game open in two windows keeps what is won in both', async ({ page }) => {
  await alone(page); const other = await page.context().newPage(); await alone(other)
  await page.evaluate('merendola.start(MISIONES[1]); merendola.finish(true)')
  await other.evaluate('merendola.start(MISIONES[2]); merendola.finish(true)')
  expect(await other.evaluate(`Object.keys(JSON.parse(localStorage.getItem('merendola.done')))`)).toEqual(['1', '2']); await other.close()
})

test('an old invitation says that the friend is away and offers something to do', async ({ page }) => {
  await alone(page)
  await page.evaluate(`merendola.conecta((_n, _f, ready) => { setTimeout(() => ready(true), 20); return { manda() {}, cierra() {} } }, null, { codigo: 'ZZZZZ' })`)
  await expect(page.locator('#sbox')).toContainText('Tu amigo no está ahora mismo.', { timeout: 15_000 })
  await expect(page.getByRole('button', { name: 'Jugar mientras' })).toBeVisible({ timeout: 25_000 })
  await expect(page.getByRole('button', { name: 'Crear sala e invitarle' })).toBeVisible()
})

test('a challenge from another day is still played, without touching the mark of today', async ({ page }) => {
  await alone(page)
  const day = new Date(Date.now() - 864e5).toISOString().slice(0, 10)
  await page.evaluate(`merendola.menu(); merendola.conecta(null, null, { reto: '${day}_640_Lola' })`)
  await expect(page.locator('.p-placa')).toContainText('Lola te retó')
  await page.locator('#pya').click(); await expect.poll(() => page.evaluate('merendola.mis && merendola.mis.dia')).toBe(day)
  await page.evaluate('merendola.finish(false)'); await expect(page.locator('#es')).toContainText('para superar a Lola')
  expect(await page.evaluate(`localStorage.getItem('merendola.diario')`)).toBeNull()
})

test('a battle moves the plate around and only ends with a last dance on it', async ({ page }) => {
  test.setTimeout(120_000); await page.addInitScript(() => localStorage.setItem('merendola.mandos', 'true')); await alone(page)
  const r = await page.evaluate(`(() => { merendola.start(); const s = () => merendola.s, seen = new Set(); s().me.auto = true
    for (let i = 0; i < 30 * 40 && s().state === 'play'; i++) { merendola.step(1 / 30); seen.add(Math.round(merendola.foco.x) + ',' + Math.round(merendola.foco.z)) }
    s().score[0] = 100; merendola.step(1 / 30); const after = s().state, dance = !!merendola.baile
    for (const t of s().tanks) { t.auto = t.human; if (t.team) t.dead = 1e9; else if (t.dead) { t.dead = 0; t.spawn() } }
    let n = 0; for (; n < 30 * 60 && s().state === 'play'; n++) merendola.step(1 / 30)
    return { spots: seen.size, after, dance, end: s().state, slow: n > 140, title: document.querySelector('#et').textContent } })()`)
  expect(r).toEqual({ spots: 3, after: 'play', dance: true, end: 'end', slow: true, title: '¡Os coméis la tarta!' })
})

test('a file that does not arrive says so and offers to try again', async ({ page }) => {
  await page.route('**/merendola/mapas.js*', r => r.abort())
  await page.goto('/arcade/merendola/index.html')
  await expect(page.locator('#load button')).toHaveText('Reintentar', { timeout: 60_000 })
  await page.unroute('**/merendola/mapas.js*')
  await page.locator('#load button').click()
  await expect(page.locator('#load')).toBeHidden({ timeout: 60_000 })
})

test('running out of time also opens the last dance, and one prize never becomes a hundred', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('merendola.mandos', 'true')); await alone(page)
  const late = await page.evaluate(`(() => { merendola.start(); const s = merendola.s; s.score[0] = 60; s.score[1] = 40
    for (let i = 0; i < 30 * 181 && !merendola.baile && merendola.s.state === 'play'; i++) { merendola.step(1 / 30); s.score[0] = 60; s.score[1] = 40 }
    return [merendola.s.state, merendola.baile && merendola.baile.meta] })()`)
  // In the very step the clock ends somebody may still score a point or a dance
  expect(late[0]).toBe('play'); expect(late[1]).toBeGreaterThanOrEqual(60); expect(late[1]).toBeLessThanOrEqual(64)
  await page.evaluate('merendola.start(EPIS.chichabass.m[0]); merendola.finish(true)')
  expect(await page.locator('#eg .pr button').count()).toBeLessThan(8)
})

test('two easy wins offer the next level, two defeats the one before, and nothing changes by itself', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('merendola.mandos', 'true')); await alone(page)
  const end = (a: number, b: number) => page.evaluate(`merendola.start(); merendola.s.score[0] = ${a}; merendola.s.score[1] = ${b}; merendola.finish()`)
  const offer = page.locator('#niv'), level = () => page.evaluate(`JSON.parse(localStorage.getItem('merendola.level') || '"medio"')`)
  const hidden = () => offer.evaluate(e => (e as HTMLElement).hidden)
  await end(104, 40); expect(await hidden()).toBe(true)
  await end(104, 40); expect(await hidden()).toBe(false); await expect(offer).toHaveText('Te sobra nivel. ¿Subimos a Picante?'); expect(await level()).toBe('medio')
  await page.evaluate(`document.querySelector('#niv').onclick()`); await expect.poll(level).toBe('normal')
  await expect(page.locator('#telon')).toBeHidden()
  await end(40, 104); await end(90, 104); await expect(offer).toHaveText('¿Bajamos a Normal?'); expect(await level()).toBe('normal')
})

test('every episode ends in a basic fight', async ({ page }) => {
  await alone(page)
  const last = await page.evaluate(`Object.values(EPIS).map(e => e.m[e.m.length - 1].k)`) as string[]
  expect(last.length).toBe(40); expect(last.filter(k => !['duelo', 'derribos', 'puntos'].includes(k))).toEqual([])
})
