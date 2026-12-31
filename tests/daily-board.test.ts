import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { beforeEach, test } from 'node:test'
import { dailyBoard, dailyThumb } from '../src/arcade/dailyBoard.ts'
import { jackDailySeed, saveJackDaily } from '../src/snake.ts'
import { dailyChallenge, saveDailyBest } from '../src/arcade/kart/daily.ts'
import { dailyDay, recordDaily } from '../src/arcade/seis/progress.ts'
import { DAILY_KEY as CLASH_KEY, dailyResult, dayKey, parseDaily } from '../src/arcade/clash/daily.ts'
import { nightDay, saveDay } from '../src/arcade/groovenight/engine.ts'
import { daySeed, emptyRecords } from '../src/arcade/butano/engine.ts'
import { dayOf as bafleDay } from '../src/arcade/bafle/orden.ts'
import { dayKey as collectaDay } from '../src/arcade/arena/collectaSession.ts'
import { record as recordMaleta, createGame as createMaleta, daySeed as maletaDay, parseRecords } from '../src/arcade/maleta/engine.ts'

const store = new Map<string, string>()
const fake = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v) }, removeItem: (k: string) => { store.delete(k) } }
Object.defineProperty(globalThis, 'localStorage', { value: fake, configurable: true })
beforeEach(() => store.clear())
const of = (id: string) => dailyBoard().find(e => e.id === id)!

test('a fresh browser has ten pending challenges', () => {
  assert.equal(dailyBoard().length, 10)
  assert.ok(dailyBoard().every(e => !e.done && e.status === 'Pendiente'))
})

test('every challenge shows a thumbnail that exists', () => {
  for (const { id } of dailyBoard()) assert.ok(existsSync(new URL(`../public${dailyThumb(id)}`, import.meta.url)), id)
})

test('it understands what every game saves today', () => {
  const now = new Date()
  saveJackDaily(jackDailySeed(now), 1230)
  recordDaily(dailyDay(now), false, 20)
  assert.deepEqual([of('seis').done, of('seis').status], [false, 'Empezado'])
  recordDaily(dailyDay(now), true, 14)
  saveDailyBest(dailyChallenge(now).key, 83456)
  localStorage.setItem(CLASH_KEY, JSON.stringify(dailyResult(parseDaily(null), dayKey(now), 2)))
  localStorage.setItem('danz-butano-records-v1', JSON.stringify({ ...emptyRecords(), daily: { day: daySeed(now), best: 4500 } }))
  localStorage.setItem('danz-collecta-daily-v1', JSON.stringify({ day: collectaDay(now), won: true, seconds: 41.6, stars: 2, tries: 3 }))
  const packed = createMaleta(1); packed.score = 2100; localStorage.setItem('danz-maleta-v1', JSON.stringify(recordMaleta(parseRecords(null), packed, maletaDay(now))))
  localStorage.setItem('danz-bafle-v3', JSON.stringify({ daily: { day: bafleDay(now), best: 0, tries: 1 } }))
  assert.equal(of('bafle').status, 'Empezado')
  saveDay(nightDay(now), 41500)
  localStorage.setItem('danz-bafle-v3', JSON.stringify({ daily: { day: bafleDay(now), best: 7200, tries: 2 } }))
  localStorage.setItem('merendola.diario', JSON.stringify({ d: bafleDay(now), m: 1640, i: 1, s: 1, ds: bafleDay(now) }))
  assert.deepEqual(dailyBoard().map(e => e.status), ['1230 puntos', 'Ganado en 14 turnos', '1:23,4', 'Ganado en 42 s', '2 estrellas', '4500 puntos', '2100 puntos', '41.500 puntos', '7200 puntos', '1640 puntos'])
  assert.ok(dailyBoard().every(e => e.done))
})

test('yesterday and broken storage count as pending', () => {
  const yesterday = new Date(Date.now() - 86_400_000)
  saveJackDaily(jackDailySeed(yesterday), 500); saveDailyBest(dailyChallenge(yesterday).key, 90000); recordDaily(dailyDay(yesterday), true, 9)
  store.set('danz-clash-daily-v1', '{oops'); store.set('danz-collecta-daily-v1', '7')
  assert.ok(dailyBoard().every(e => !e.done))
})
