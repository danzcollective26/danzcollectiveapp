import { test } from 'node:test'
import assert from 'node:assert/strict'
import { STUDIO_ORDERS, currentOrder, orderBonus } from '../src/arcade/idle/orders.ts'
import { IDLE_CONFIG, stationById } from '../src/arcade/idle/idle-config.ts'
import { createInitialState, startJob, settle, levelCost, levelUp } from '../src/arcade/idle/idle-engine.ts'
import { productName, type Good } from '../src/arcade/idle/products.ts'

test('all five commissions can be completed using current production or saved original stock', () => {
  const stations = Object.fromEntries(STUDIO_ORDERS.map(o => [o.stationId, { unlocked: true, level: 60 }]))
  const done: string[] = []
  for (const original of STUDIO_ORDERS) {
    const order = currentOrder(stations, done)!
    assert.equal(order.product, productName(original.stationId, 60))
    const goods: Good[] = Array.from({ length: 4 }, (_, i) => ({ stationId: order.stationId, tier: i < 2 ? 1 : 3, name: i < 2 ? original.product : order.product }))
    assert.equal(orderBonus(stations, done, goods.slice(1)), null)
    assert.equal(orderBonus(stations, done, goods)?.id, original.id)
    done.push(original.id)
    assert.equal(orderBonus(stations, done, goods), null)
  }
  assert.equal(currentOrder(stations, done), null)
})

test('a new studio finances and delivers the whole collection through normal jobs and upgrades', () => {
  let state = createInitialState()
  let now = 0
  function finishJob(stationId: string) {
    const started = startJob(state, IDLE_CONFIG, stationId, now)
    assert.equal(started.error, null)
    assert.ok(started.state.activeJob)
    now += started.state.activeJob.durationMs
    state = settle(started.state, IDLE_CONFIG, now).state
  }
  function shipBatch(stationId: string) {
    for (let i = 0; i < 4; i++) finishJob(stationId)
    finishJob('envios')
  }
  for (const [index, order] of STUDIO_ORDERS.entries()) {
    assert.equal(currentOrder(state.stations, state.ordersDone)?.id, order.id)
    shipBatch(order.stationId)
    assert.equal(state.ordersDone?.at(-1), order.id)
    const next = STUDIO_ORDERS[index + 1]
    if (!next) break
    const station = stationById(IDLE_CONFIG, order.stationId)!
    const gate = stationById(IDLE_CONFIG, next.stationId)!.unlock[0]!
    while (state.stations[station.id]!.level < gate.level) {
      const cost = levelCost(station, state.stations[station.id]!.level)
      while (state.currency < cost) shipBatch(station.id)
      const upgraded = levelUp(state, IDLE_CONFIG, station.id)
      assert.equal(upgraded.error, null)
      state = upgraded.state
    }
  }
  assert.deepEqual(state.ordersDone, STUDIO_ORDERS.map(order => order.id))
  assert.equal(currentOrder(state.stations, state.ordersDone), null)
})
