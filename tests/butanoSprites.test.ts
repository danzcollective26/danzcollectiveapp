import assert from 'node:assert/strict'
import test from 'node:test'
import * as crew from '../src/arcade/butano/crew.ts'
import * as sheet from '../src/arcade/butano/sprites.ts'

// The art is typed by hand, one letter per pixel: a slip would show up as a magenta dot or a jumping frame.
const grids: [string, string[]][] = []
const collect = (name: string, v: unknown): void => {
  if (Array.isArray(v) && v.every(r => typeof r === 'string')) grids.push([name, v as string[]])
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) collect(`${name}.${k}`, x)
}
for (const [name, v] of Object.entries(sheet)) if (name !== 'PALETTE' && typeof v === 'object') collect(name, v)

for (const [name, v] of Object.entries(crew)) if (name !== 'HOODIES' && typeof v === 'object') collect(name, v)

test('BUTANO: every sprite only uses inks from the palette', () => {
  assert.ok(grids.length > 40)
  for (const [name, g] of grids) for (const row of g) for (const c of row) assert.ok(c === '.' || sheet.PALETTE[c], `${name}: «${c}»`)
})

test('BUTANO: WiTzMi keeps his feet on the last row in every frame', () => {
  const frames = grids.filter(([n]) => n.startsWith('WITZMI')); assert.ok(frames.length >= 14)
  for (const [name, g] of frames) { assert.equal(g.length, 32, name); assert.ok(g.every(r => r.length === 26), name); assert.match(g[31], /[^.]/, name) }
})

test('BUTANO: every friend stands on the last row, and hoodies only use real inks', () => {
  for (const [id, g] of Object.entries(crew.CREW)) { assert.equal(g.length, 30, id); assert.match(g[29], /[^.]/, id) }
  for (const h of crew.HOODIES) for (const c of Object.values(h.map)) assert.ok(sheet.PALETTE[c], h.id)
})
