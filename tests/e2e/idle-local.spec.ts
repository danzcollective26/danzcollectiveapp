import { expect, test, type Page } from '@playwright/test'

const URL_NEW = '/?seccion=arcade&juego=idle-local', KEY = 'danz-idle-local-v1'
const where = async (page: Page) => (await page.locator('.lo-view').getAttribute('data-at'))!.split(',').map(Number)
/** Drags the thumb towards a place and slows down near it. Each time it slides past, it pulls half as hard, so a slow machine arrives too. */
async function walk(page: Page, x: number, z: number, enough = 0.3) {
  const box = (await page.locator('.lo-view').boundingBox())!, cx = box.x + box.width / 2
  // The thumb goes where there is no button in the way.
  const cy = await page.evaluate(([x, y, h]) => y + h * ([0.72, 0.8, 0.62, 0.5, 0.42].find(k => !document.elementFromPoint(x, y + h * k)?.closest('button,input,section')) ?? 0.72), [cx, box.y, box.height])
  await page.mouse.move(cx, cy); await page.mouse.down()
  let gain = 1, was = [0, 0]
  for (const end = Date.now() + 40_000; Date.now() < end;) {
    const [mx, mz] = await where(page), dx = x - mx, dz = z - mz, far = Math.hypot(dx, dz)
    if (far <= enough) {
      // The last reading can be old: it lets go and looks again before calling it done.
      await page.mouse.move(cx, cy); await page.waitForTimeout(400); const [sx, sz] = await where(page); if (Math.hypot(x - sx, z - sz) <= 0.5) break
      continue
    }
    if (dx * was[0] + dz * was[1] < 0) gain = Math.max(0.15, gain / 2)
    was = [dx, dz]; const pull = 9 + 22 * gain * Math.min(1, far / 2.5); await page.mouse.move(cx + dx / far * pull, cy + dz / far * pull); await page.waitForTimeout(60)
  }
  await page.mouse.up()
}
const goal = (page: Page) => page.locator('.ed-goal span')
/** Stands on a place until the goal moves on. A slow machine can slide past the circle, so it steps back in, as a person would. */
async function standUntil(page: Page, x: number, z: number, next: RegExp) {
  await expect(async () => {
    if (!next.test(await goal(page).innerText())) await walk(page, x, z)
    await expect(goal(page)).toHaveText(next, { timeout: 12_000 })
  }).toPass({ timeout: 90_000 })
}

test('the first client is received, served and paid by hand, and the money buys the first upgrade', async ({ page }) => {
  test.setTimeout(300_000); await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.goto(URL_NEW); await expect(page.locator('.lo-tags')).toBeAttached({ timeout: 60_000 })
  await expect(goal(page)).toHaveText('Ponte en la marca de la Puerta')
  // Sliding past the desk can already pick up boxes: that is a later goal, and also fine.
  await standUntil(page, -1.95, -0.5, /Coge cajas|Lleva las cajas/)
  await standUntil(page, 2.3, 0.2, /Lleva las cajas a Música/)
  await walk(page, 0, 0.2); await walk(page, 0, -5.6)
  await standUntil(page, -1.9, -5.6, /Pisa el dinero|Toca Música/)
  await standUntil(page, -2.95, -5.05, /Toca Música y sube el puesto al 2/)
  expect(errors).toEqual([])
})
test('stations and people are bought from the sign of the room, and the save is its own', async ({ page }) => {
  test.slow(); await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(([key, raw]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, raw) }, [KEY, JSON.stringify({ v: 1, loops: 5000, goal: 7, rooms: [{ level: 1 }, { level: 1 }, { level: 1 }, { level: 1 }] })])
  await page.goto(URL_NEW); await page.getByRole('button', { name: /^Puerta, nivel 1/ }).click({ timeout: 60_000 })
  const sheet = page.getByRole('region', { name: 'Puerta' }); await sheet.getByRole('button', { name: /^Contratar a Mono/ }).click(); await expect(sheet.getByRole('button', { name: /^Mejorar a Mono/ })).toBeVisible(); await sheet.getByRole('button', { name: /^Mejorar puesto/ }).click(); await expect(sheet.getByText('nivel 2')).toBeVisible(); await sheet.getByRole('button', { name: 'Cerrar' }).click()
  await page.getByRole('button', { name: /^Tú/ }).click(); await page.getByRole('button', { name: /^Mejorar piernas/ }).click(); await expect(page.getByText('1/5')).toBeVisible(); await page.getByRole('button', { name: 'Cerrar' }).click()
  // The thumb: pressing and dragging moves the player.
  const [x] = await where(page), box = (await page.locator('.lo-view').boundingBox())!, cx = box.x + box.width / 2, cy = box.y + box.height * 0.72; await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 60, cy, { steps: 3 }); await expect.poll(async () => (await where(page))[0], { timeout: 20_000 }).toBeGreaterThan(x + 0.8); await page.mouse.up()
  for (const name of ['Salir del juego', 'Poner sonido']) { const b = (await page.getByRole('button', { name }).boundingBox())!; expect(b.width).toBeGreaterThanOrEqual(44); expect(b.height).toBeGreaterThanOrEqual(44) }
  await page.getByRole('button', { name: 'Salir del juego' }).click(); await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
  const saved = await page.evaluate(key => ({ mine: JSON.parse(localStorage.getItem(key)!) as { rooms: { level: number; staff: number }[]; me: { legs: number } }, others: Object.keys(localStorage).filter(k => /^danz-idle/.test(k) && !k.startsWith('danz-idle-local')) }), KEY)
  expect(saved.mine.rooms[0]).toMatchObject({ level: 2, staff: 1 }); expect(saved.mine.me.legs).toBe(1); expect(saved.others).toEqual([])
})
test('the board hands orders, scenery, prizes and records, and the tour takes the place to another city', async ({ page }) => {
  test.slow(); await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  const rooms = Array.from({ length: 12 }, () => ({ level: 2, served: 10 })), orders = [{ kind: 'mine', place: 2, need: 5, from: 0, reward: 500, disc: true }, { kind: 'boxes', place: 2, need: 500, from: 0, reward: 10, disc: false }, { kind: 'vip', place: 2, need: 1, from: 0, reward: 10, disc: false }]
  await page.addInitScript(([key, raw]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, raw) }, [KEY, JSON.stringify({ v: 1, loops: 5000, goal: 14, rooms, orders, done: { mine: 12 } })])
  await page.goto(URL_NEW); await page.getByRole('button', { name: /^Tablón/ }).click({ timeout: 60_000 }); const board = page.getByRole('dialog', { name: 'Tablón' })
  await board.getByRole('button', { name: 'Entregar' }).click(); await expect(page.getByText('Disco nuevo')).toBeVisible()
  await board.getByRole('tab', { name: 'Discos' }).click(); await expect(board.getByText('1 de 30')).toBeVisible()
  await board.getByRole('tab', { name: 'Decorar' }).click(); await board.getByRole('button', { name: /^Comprar Sofá/ }).click(); await expect(board.getByRole('button', { name: /^Mover/ })).toBeVisible()
  await board.getByRole('tab', { name: 'Premios' }).click(); await board.getByRole('button', { name: 'Recoger Primera noche' }).click(); await expect(board.getByText('Hecho').first()).toBeAttached()
  expect(await board.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  await board.getByRole('tab', { name: 'Gira' }).click(); await board.getByRole('button', { name: 'Irse a Ibiza' }).click(); await board.getByRole('button', { name: /^Sí/ }).click(); await expect(board).toBeHidden(); await expect(page.getByText('¡Hola, Ibiza!')).toBeVisible()
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!) as { city: number; discs: string[]; rooms: { level: number }[] }, KEY); expect(saved.city).toBe(1); expect(saved.discs).toHaveLength(2); expect(saved.rooms.filter(r => r.level)).toHaveLength(3); expect(errors).toEqual([])
})
test('the hands, the clothes, the paint, the team and the nights', async ({ page }) => {
  test.setTimeout(480_000); await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  const rooms = Array.from({ length: 12 }, () => ({ level: 4, staff: 2, stock: 8, energy: 20 }))
  await page.addInitScript(([key, raw]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, raw) }, [KEY, JSON.stringify({ v: 1, loops: 5000, goal: 20, rooms, done: { mine: 12 } })])
  await page.goto(URL_NEW); await expect(page.locator('.lo-tags')).toBeAttached({ timeout: 60_000 })
  // On the mark of the door there is always somebody waiting, with a pass to look at. The card gives way to the next client
  // after four seconds, so it is measured and touched in one go; what counts is that the game took the answer.
  const tries = () => page.evaluate(key => (JSON.parse(localStorage.getItem(key)!) as { done: { tries?: number } }).done.tries ?? 0, KEY)
  await expect(async () => {
    if (!await tries()) {
      // A slow machine can slide off the mark, and off it no card ever comes: it steps back in before looking again.
      // At one or two frames a second the walk alone takes its 40 seconds and the queue moves at a third of its pace, so there is room for several goes.
      await walk(page, -1.95, -0.5)
      const keys = await (await page.waitForFunction(() => {
        const all = [...document.querySelectorAll('section[aria-label="¿Es el pase de hoy?"] button')].map(b => b.getBoundingClientRect())
        return all.length > 1 && all.map(r => ({ x: r.x, y: r.y, width: r.width, height: r.height }))
      }, undefined, { timeout: 45_000 })).jsonValue()
      if (!keys) throw new Error('No card')
      await page.mouse.click(keys[0].x + keys[0].width / 2, keys[0].y + keys[0].height / 2)
      for (const k of keys) { expect(k.height).toBeGreaterThanOrEqual(44); expect(k.x).toBeGreaterThanOrEqual(0); expect(k.x + k.width).toBeLessThanOrEqual(page.viewportSize()!.width) }
    }
    await expect.poll(tries, { timeout: 20_000 }).toBeGreaterThan(0)
  }).toPass({ timeout: 270_000 })
  await page.getByRole('button', { name: /^Tú/ }).click(); await page.getByRole('button', { name: 'Cambiarme de ropa' }).click()
  const wardrobe = page.getByRole('region', { name: 'Tu ropa' });
  // The phone's Back undoes one step, it does not leave the game.
  await expect(wardrobe).toBeVisible(); await page.goBack(); await expect(wardrobe).toBeHidden(); await page.getByRole('button', { name: 'Cambiarme de ropa' }).click(); await wardrobe.getByRole('button', { name: 'Disco Culture' }).click(); await wardrobe.getByRole('tab', { name: 'Pelo' }).click(); await wardrobe.getByRole('button', { name: 'Trenzas' }).click(); await wardrobe.getByRole('button', { name: 'Listo' }).click(); await expect(wardrobe).toBeHidden()
  await page.getByRole('button', { name: /^Puerta, nivel/ }).click(); const door = page.getByRole('region', { name: 'Puerta' }); await door.getByRole('button', { name: 'Pintar la sala' }).click(); await door.getByRole('button', { name: 'Damero' }).click(); await door.getByRole('button', { name: 'Listo' }).click()
  await walk(page, 0, 0.6); await walk(page, 0, -5); await page.getByRole('button', { name: /^Moda, nivel/ }).click(); const moda = page.getByRole('region', { name: 'Moda' }); await moda.getByRole('button', { name: 'Cambiar de persona' }).click(); await moda.getByRole('button', { name: /^Luitzmi/ }).click(); await expect(moda.getByRole('heading', { name: /^Luitzmi/ })).toBeVisible(); await moda.getByRole('button', { name: 'Cerrar' }).click()
  await page.getByRole('button', { name: /^Tablón/ }).click(); const board = page.getByRole('dialog', { name: 'Tablón' }); await board.getByRole('tab', { name: 'Noches' }).click(); expect(await board.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true); await board.getByRole('button', { name: 'Empezar Festival' }).click(); await expect(board).toBeHidden(); await expect(page.locator('.lo-night')).toContainText('Festival')
  await page.getByRole('button', { name: 'Salir del juego' }).click(); await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!) as { look: { top: number; hair: number }; paint: { floor: number }[]; posts: number[] }, KEY)
  expect(saved.look).toMatchObject({ top: 2, hair: 4 }); expect(saved.paint[0].floor).toBeGreaterThan(0); expect(saved.posts[3]).toBe(2); expect(errors).toEqual([])
})
test('two windows, a lost drawing, panels that pause and a phone on its side', async ({ page, context }) => {
  test.setTimeout(240_000); await page.emulateMedia({ reducedMotion: 'reduce' })
  const rooms = Array.from({ length: 5 }, () => ({ level: 3, staff: 1, stock: 4, energy: 9 }))
  await context.addInitScript(([key, raw]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, raw) }, [KEY, JSON.stringify({ v: 1, loops: 9000, goal: 20, rooms, done: { mine: 12 } })])
  const ready = (p: typeof page) => expect(p.locator('.lo-tags')).toBeAttached({ timeout: 60_000 })
  await page.goto(URL_NEW); await ready(page)
  // A panel stops the place, holds the focus and gives it back.
  await page.getByRole('button', { name: /^Tablón/ }).click(); const board = page.getByRole('dialog', { name: 'Tablón' }), at = () => page.locator('.lo-view').getAttribute('data-at'); await expect(board).toBeFocused(); const was = await at()
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(500); await page.keyboard.up('ArrowUp'); expect(await at()).toBe(was)
  await board.getByRole('tab', { name: 'Noches' }).click(); await expect(board.getByText('La noche de hoy')).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.getByRole('button', { name: /^Tablón/ })).toBeFocused()
  // On its side the sheet of a room fits, with its cross.
  const size = page.viewportSize()!; await page.setViewportSize({ width: 844, height: 390 }); await page.locator('.lo-tag').first().evaluate(e => (e as HTMLElement).click()); const sheet = (await page.locator('.ed-sheet').boundingBox())!, cross = (await page.locator('.ed-sheet .ed-close').boundingBox())!
  expect(sheet.y).toBeGreaterThanOrEqual(0); expect(cross.y).toBeGreaterThanOrEqual(0); expect(sheet.y + sheet.height).toBeLessThanOrEqual(390); await page.keyboard.press('Escape'); await page.setViewportSize(size)
  // The window that opens later has the game; the first one stops until it is asked to go on.
  const other = await context.newPage(); await other.emulateMedia({ reducedMotion: 'reduce' }); await other.goto(URL_NEW); await ready(other); const sign = page.getByRole('alertdialog', { name: 'Abierto en otra ventana' }); await expect(sign).toBeVisible(); await other.close()
  await sign.getByRole('button', { name: 'Seguir aquí' }).click(); await ready(page); await expect(sign).toBeHidden()
  await page.locator('.lo-view canvas').evaluate(c => (c as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
  await page.getByRole('button', { name: 'Volver a cargar' }).click(); await ready(page)
  // The photo is made on the phone.
  await page.getByRole('button', { name: /^Tú/ }).click(); await page.getByRole('button', { name: 'Foto del local' }).click(); await expect(page.getByRole('img', { name: 'Foto del local' })).toBeVisible()
})
test('the library opens it in place of the old Idle Studio, which keeps its link and its save', async ({ page }) => {
  test.slow(); await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?seccion=arcade'); await page.evaluate(() => localStorage.setItem('danz-idle-prototype-v1', '{"kept":true}'))
  await expect(page.locator('.arcade-choice').filter({ hasText: 'DANZ Idle Studio' })).toHaveCount(0)
  await page.locator('.arcade-choice-local').click()
  await expect(page).toHaveURL(/juego=idle-local/); await expect(page.locator('.lo-tags')).toBeAttached({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Salir del juego' }).click()
  await expect(page.locator('.arcade-choice-local')).toBeVisible(); await expect(page).not.toHaveURL(/juego=/)
  expect(await page.evaluate(() => localStorage.getItem('danz-idle-prototype-v1'))).toBe('{"kept":true}')
  await page.evaluate(() => localStorage.removeItem('danz-idle-prototype-v1')); await page.goto('/?seccion=arcade&juego=idle-studio')
  await expect(page.getByRole('dialog', { name: 'Crea tu personaje' })).toBeVisible({ timeout: 30_000 })
})
