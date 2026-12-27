import assert from 'node:assert/strict'
import test from 'node:test'
import { liveRooms } from '../src/arcade/merendola/liveRoom.ts'

function fakeClient() {
  const sent: unknown[] = [], removed: unknown[] = []
  let status: (s: string) => void = () => {}, receive: (m: { payload: unknown }) => void = () => {}
  const channel = { on: (_t: string, _f: unknown, cb: typeof receive) => { receive = cb; return channel }, subscribe: (cb: typeof status) => { status = cb; return channel }, send: (m: unknown) => { sent.push(m); return Promise.resolve('ok') } }
  const names: string[] = []
  return { client: { channel: (name: string) => { names.push(name); return channel }, removeChannel: (c: unknown) => { removed.push(c); return Promise.resolve('ok') } } as never, sent, removed, names, status: (s: string) => status(s), receive: (p: unknown) => receive({ payload: p }) }
}

test('a live room only sends while it is joined and goes quiet once closed', () => {
  const f = fakeClient(), got: unknown[] = [], ready: boolean[] = []
  const room = liveRooms(f.client)('merendola-ABCDE', m => got.push(m), r => ready.push(r))
  assert.deepEqual(f.names, ['merendola-ABCDE'])
  room.manda({ a: 1 }); assert.equal(f.sent.length, 0)
  f.status('SUBSCRIBED'); room.manda({ a: 2 }); f.receive({ b: 1 })
  assert.deepEqual(f.sent, [{ type: 'broadcast', event: 'm', payload: { a: 2 } }]); assert.deepEqual(got, [{ b: 1 }])
  f.status('CHANNEL_ERROR'); room.manda({ a: 3 }); assert.equal(f.sent.length, 1)
  room.cierra(); room.cierra(); f.receive({ b: 2 }); f.status('SUBSCRIBED'); room.manda({ a: 4 })
  assert.equal(f.removed.length, 1); assert.equal(got.length, 1); assert.equal(f.sent.length, 1); assert.deepEqual(ready, [true, false])
})
