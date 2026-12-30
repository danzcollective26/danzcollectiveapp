/**
 * node scripts/tekno-sculpt/slim.mjs [folder] → rewrites every baked body with fewer triangles: a near one that
 * keeps colours, folds and face, and a far one with only the shape, for outlines, shadows, reflections and trails.
 * Run it once, right after bake.mjs. Bodies that are already slim are left alone.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { constants, deflateSync, inflateSync } from 'node:zlib'
import { MeshoptSimplifier as simplifier } from 'three/addons/libs/meshopt_simplifier.module.js'

await simplifier.ready
const dir = process.argv[2] ?? new URL('../../public/arcade/tekno-ko/cuerpos/', import.meta.url).pathname, NEAR = +(process.env.NEAR ?? 0.3), FAR = +(process.env.FAR ?? 0.45)
/** Columns kept as steps from the value before: the opposite of bake.mjs. */
const reader = raw => { let at = 2048; return {
  wide(rows, size) { const out = Array.from({ length: rows }, () => []), all = rows * size; for (let c = 0; c < size; c++) { let v = 0; for (let r = 0; r < rows; r++) { const z = raw[at + c * rows + r] | raw[at + all + c * rows + r] << 8; v = v + (z & 1 ? ~(z >> 1) : z >> 1) & 65535; out[r][c] = v } } at += all * 2; return out },
  byte(rows, size) { const out = Array.from({ length: rows }, () => []); for (let c = 0; c < size; c++) { let v = 0; for (let r = 0; r < rows; r++) out[r][c] = v = v + raw[at + c * rows + r] & 255 } at += rows * size; return out },
} }
const wide = (rows, size) => { const lo = [], hi = []; for (let c = 0; c < size; c++) { let last = 0; for (const r of rows) { const v = r[c], d = v - last & 65535; last = v; const z = d & 32768 ? (~d & 32767) << 1 | 1 : d << 1; lo.push(z & 255); hi.push(z >> 8) } } return Buffer.from([...lo, ...hi]) }
const byte = (rows, size) => { const out = []; for (let c = 0; c < size; c++) { let last = 0; for (const r of rows) { out.push(r[c] - last & 255); last = r[c] } } return Buffer.from(out) }
const signed = (v, half) => v >= half ? v - half * 2 : v

for (const file of readdirSync(dir).filter(f => f.endsWith('.bin'))) {
  const raw = inflateSync(readFileSync(`${dir}/${file}`)), head = JSON.parse(raw.subarray(0, 2048).toString()), { count, index, fist, body } = head
  if (head.far) { console.log(`${file}: ya estaba`); continue }
  const read = reader(raw), P = read.wide(count, 3), UV = read.wide(count, 2), I = Uint32Array.from(read.wide(index, 1), r => r[0]), N = read.byte(count, 3), C = read.byte(count, 3), M = read.byte(count, 2), B = read.byte(count, 4), W = read.byte(count, 4)
  const position = Float32Array.from(P.flat(), v => signed(v, 32768) / 64), look = new Float32Array(count * 9)
  for (let i = 0; i < count; i++) look.set([...N[i].map(v => signed(v, 128) / 127), ...C[i].map(v => v / 255), M[i][0] / 255, UV[i][0] / 65535, UV[i][1] / 65535], i * 9)
  const cuts = [0, fist, body, index], pieces = list => list.map(a => a.length)
  const near = [0, 1, 2].map(k => { const part = I.subarray(cuts[k], cuts[k + 1]); return simplifier.simplifyWithAttributes(part, position, 3, look, 9, [0.9, 0.9, 0.9, 2, 2, 2, 1, 12, 12], null, 0, NEAR, ['LockBorder', 'ErrorAbsolute'])[0] })
  const far = near.map(part => simplifier.simplify(part, position, 3, 0, FAR, ['LockBorder', 'ErrorAbsolute'])[0])
  // Neighbours in the list are neighbours on the body, so it packs well and draws fast.
  const seen = new Map(), all = [...near, ...far].flatMap(part => [...part]).map(v => { let j = seen.get(v); if (j === undefined) seen.set(v, j = seen.size); return j }), keep = [...seen.keys()], pick = rows => keep.map(v => rows[v])
  const [a, b, c] = pieces(near), [d, e, f] = pieces(far), whole = a + b + c
  const next = Buffer.from(JSON.stringify({ ...head, count: keep.length, index: all.length, fist: a, body: a + b, far: [whole, whole + d, whole + d + e], end: whole }).padEnd(2048))
  const packed = deflateSync(Buffer.concat([next, wide(pick(P), 3), wide(pick(UV), 2), wide(all.map(v => [v]), 1), byte(pick(N), 3), byte(pick(C), 3), byte(pick(M), 2), byte(pick(B), 4), byte(pick(W), 4)]), { level: 9, strategy: constants.Z_DEFAULT_STRATEGY })
  writeFileSync(`${dir}/${file}`, packed)
  console.log(`${file}: ${index / 3} → ${whole / 3} y ${(d + e + f) / 3} triángulos, ${count} → ${keep.length} puntos, ${Math.round(packed.length / 1024)} KB`)
}
