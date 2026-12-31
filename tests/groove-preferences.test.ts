import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseGroovePreferences } from '../src/arcade/groovePreferences.ts'

test('new browsers and corrupt local preferences keep the classic accessible defaults', () => {
  for (const raw of [null, '', 'oops', 'null', '[]', 'true', '42']) assert.deepEqual(parseGroovePreferences(raw), { style: 'classic', effects: 'auto', bestCuts: 0, latency: 0, vibration: true, music: 100, sounds: 100 })
})
test('the cosmetic unlock requires twenty real cuts in one recorded session', () => {
  for (const bestCuts of [0, 19, -1, 1.5, '20', 10001, null]) {
    const p = parseGroovePreferences(JSON.stringify({ bestCuts, style: 'club', effects: 'lite' }))
    assert.equal(p.style, 'classic'); assert.equal(p.effects, 'lite')
  }
  assert.deepEqual(parseGroovePreferences('{"bestCuts":20,"style":"club","effects":"lite"}'), { bestCuts: 20, latency: 0, style: 'club', effects: 'lite', vibration: false, music: 100, sounds: 100 })
})
test('valid progress survives an unknown future style without altering the session rules', () => {
  assert.deepEqual(parseGroovePreferences('{"bestCuts":32,"style":"future","effects":"future","lives":99,"points":9999}'), { bestCuts: 32, latency: 0, style: 'classic', effects: 'auto', vibration: true, music: 100, sounds: 100 })
})

test('vibration has its own switch and keeps the old choice of soft effects', () => {
  assert.equal(parseGroovePreferences('{"effects":"lite"}').vibration, false)
  assert.equal(parseGroovePreferences('{"effects":"lite","vibration":true}').vibration, true)
  assert.equal(parseGroovePreferences('{"vibration":false}').vibration, false)
  assert.equal(parseGroovePreferences('{"vibration":"no"}').vibration, true)
})

test('audio latency is kept within 0-300 ms and rounded', () => {
  assert.equal(parseGroovePreferences('{"latency":180}').latency, 180)
  assert.equal(parseGroovePreferences('{"latency":999}').latency, 300)
  assert.equal(parseGroovePreferences('{"latency":-20}').latency, 0)
  assert.equal(parseGroovePreferences('{"latency":"200"}').latency, 0)
})

test('music and effects have their own volume, 0-100, and old saves stay at full', () => {
  const p = parseGroovePreferences('{"music":30,"sounds":0}'); assert.equal(p.music, 30); assert.equal(p.sounds, 0)
  const odd = parseGroovePreferences('{"music":900,"sounds":"5"}'); assert.equal(odd.music, 100); assert.equal(odd.sounds, 100)
})
