import assert from 'node:assert/strict'
import test from 'node:test'
import { canDaily, canTour, cityDisc, createLocal, goOnTour, hardAt, parse, patienceTimes, serialize, startDaily, startDrop, starVips, step, TOUR_SERVED, type Event, type Local } from '../src/arcade/hotel/engine.ts'
import { createPlay, GESTURES } from '../src/arcade/hotel/gestures.ts'
import { COUNT, padOf, type PlaceId } from '../src/arcade/hotel/local.ts'
import { CITIES, dailyNight, DISCS, NIGHTS } from '../src/arcade/hotel/more.ts'
import { sample } from '../src/arcade/hotel/sample.ts'
import { BROKEN_KEY, COPY_KEY, openSave, takeTurn, writeSave } from '../src/arcade/hotel/save.ts'
import { BEAT, PART, STYLES } from '../src/arcade/hotel/sound.ts'
import { SAYS, TRAITS } from '../src/arcade/hotel/team.ts'
import { SAVE_KEY } from '../src/arcade/hotel/engine.ts'
import { play, setMode } from './hotelBot.ts'

const still = { x: 0, z: 0 }
const run = (g: Local, seconds: number) => { const out: Event[] = []; for (let t = 0; t < seconds; t += 0.05) out.push(...step(g, still, 0.05)); return out }
const memory = () => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) } } }

test('a damaged save comes back from its copy and is kept apart, never thrown away', () => {
  const s = memory(), g = createLocal(3); g.loops = 900; assert.equal(openSave(s).how, 'new')
  assert.ok(writeSave(s, 'a', g)); assert.equal(openSave(s).how, 'saved'); s.setItem(SAVE_KEY, serialize(g).slice(0, -9)); const back = openSave(s); assert.equal(back.how, 'copy'); assert.equal(back.game!.loops, 900); assert.ok(s.m.get(BROKEN_KEY))
  const none = memory(); none.setItem(SAVE_KEY, '{"v":2,"loops":7}'); assert.deepEqual(openSave(none), { game: null, how: 'broken' }); assert.equal(none.m.get(BROKEN_KEY), '{"v":2,"loops":7}'); assert.equal(none.m.get(COPY_KEY), undefined)
})
test('only the last window that opened writes', () => {
  const s = memory(), a = createLocal(1), b = createLocal(2); takeTurn(s, 'a'); a.loops = 5; assert.ok(writeSave(s, 'a', a)); takeTurn(s, 'b'); b.loops = 80; assert.ok(writeSave(s, 'b', b)); assert.equal(writeSave(s, 'a', a), false); assert.equal(openSave(s).game!.loops, 80)
})
test('nobody of the team finishes the client the player is looking after', () => {
  const g = sample('madrid'); g.rooms[2].staff = 10; g.rooms[2].energy = 25; g.rooms[2].stock = 9; Object.assign(g.me, padOf(2)); g.clients = [{ id: 1, look: 0, vip: false, state: 'wait', place: 2, slot: 0, x: -4, z: -5, ry: 0, walking: false, path: [], patience: 1, progress: 0, paid: true, mood: 'ok' } as unknown as Local['clients'][number]]
  const mine = g.done.mine; g.arrival = 99; run(g, 8); assert.ok(g.done.mine > mine)
})
test('stars go down when people are left waiting, and good ones bring VIPs and less patience', () => {
  const g = sample('madrid'); g.rating = 4.8; g.rooms.forEach(r => { r.staff = 0; r.stock = 0 }); Object.assign(g.me, { x: 4.9, z: 1.2 }); run(g, 240); assert.ok(g.rating < 3.5, `${g.rating}`)
  const at = (rating: number) => { const h = createLocal(1); h.rating = rating; return h }; assert.ok(starVips(at(4.6)) > starVips(at(3))); assert.ok(patienceTimes(at(5)) < patienceTimes(at(3)))
})
test('getting better beats saving everything for the next room', () => {
  const reach = (mode: 'some' | 'save') => { setMode(mode); const g = createLocal(3); play(g, 60 * 21); setMode('normal'); return g.rooms.filter(r => r.level).length }
  const some = reach('some'), save = reach('save'); assert.ok(some >= save + 3, `${some} ${save}`)
})
test('the tour waits until Tomy has played, and each city gives its own record once', () => {
  const g = sample('madrid'); g.rooms[COUNT - 1].served = 0; assert.equal(canTour(g), false); g.rooms[COUNT - 1].served = TOUR_SERVED; assert.ok(canTour(g))
  const disc = cityDisc(g)!; assert.ok(goOnTour(g)); assert.ok(g.discs.includes(disc)); assert.equal(new Set(DISCS.filter(d => d.city).map(d => d.city)).size, CITIES.length)
})
test('the night of the day is the same for everybody, changes, is played once and never by waiting', () => {
  const days = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 30 + i)).toISOString().slice(0, 10)); assert.deepEqual(dailyNight(days[0]), dailyNight(days[0])); assert.equal(new Set(days.map(d => dailyNight(d).night)).size, NIGHTS.length); assert.equal(new Set(days.map(d => dailyNight(d).twist)).size, 3)
  const idle = sample('madrid'), day = days[0]; assert.ok(startDaily(idle, day)); const loops = idle.loops; Object.assign(idle.me, { x: 4.9, z: 1.2 }); run(idle, 185); assert.equal(idle.today, ''); assert.equal(idle.loops, loops); assert.ok(canDaily(idle, day), 'losing lets one try again')
  // With clean hands every kind can be won.
  for (const night of NIGHTS.map(n => n.id)) { const d = days.find(x => dailyNight(x).night === night)!, g = sample('madrid'); g.nightIn = 0; startDaily(g, d); play(g, 185, true, () => {}, 1 / 20, 1); assert.equal(g.today, d, `${night} ${dailyNight(d).twist}`); assert.equal(canDaily(g, d), false); assert.equal(g.dailies, 1) }
})
test('a DROP and a night in course survive a reload', () => {
  const g = sample('madrid'); g.hype = 100; startDrop(g); g.nightIn = 0; startDaily(g, '2026-12-30'); run(g, 2); const back = parse(serialize(g))!; assert.equal(back.drop, g.drop); assert.deepEqual(back.night, g.night)
  const odd = parse(JSON.stringify({ ...JSON.parse(serialize(g)), night: { id: 'x' }, drop: 'a', today: 4 }))!; assert.equal(odd.night, null); assert.equal(odd.drop, 0); assert.equal(odd.today, '')
})
test('little games get harder with the room, and the rhythm is on the beat of the song', () => {
  assert.deepEqual([hardAt(1), hardAt(4), hardAt(8)], [0, 1, 2]); const roll = () => 0.4
  for (const id of ['envios', 'musica', 'arcade', 'sala'] as PlaceId[]) assert.ok(createPlay(id, roll, 2).data.length > createPlay(id, roll).data.length, id)
  for (let k = 0; k < 4; k++) for (const t of createPlay('musica', () => k / 4 + 0.1, 2).data) { const half = t / BEAT * 2; assert.ok(Math.abs(half - Math.round(half)) < 1e-6); assert.ok(t < GESTURES.musica.seconds) }
})
test('every city has its sound, every room its part and every person their words', () => { assert.equal(Object.keys(STYLES).length, CITIES.length); assert.equal(Object.keys(PART).length, COUNT - 2); assert.equal(SAYS.length, TRAITS.length); for (const s of SAYS) assert.ok(s.hello && s.sleepy) })
