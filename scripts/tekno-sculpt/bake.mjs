/** node scripts/tekno-sculpt/bake.mjs chicharro → public/arcade/tekno-ko/cuerpos/chicharro.bin */
import { mkdirSync, writeFileSync } from 'node:fs'
import { add, clamp, dot, norm, skinOf, slope, split, step, sub } from './sdf.mjs'
import { BONES, J, armAxes, mid } from './skeleton.mjs'

const id = process.argv[2] ?? 'chicharro', { parts } = await import(`./${id}.mjs`), B = name => BONES.indexOf(name)
const MATS = ['cloth', 'skin', 'hair', 'leather', 'metal']

/** Two bones and the half-turned one between them, over `r` at each side of the joint. */
const joint = (t, r, a, h, b) => { const u = clamp(t / r, -1, 1); const s = x => x * x * (3 - 2 * x); return u < 0 ? [[a, s(-u)], [h, 1 - s(-u)]] : [[h, 1 - s(u)], [b, s(u)]] }
const scale = (w, k) => w.map(([b, v]) => [b, v * k])
const armChain = (p, s, from) => {
  const { shoulder, elbow, wrist } = J[s], u = norm(sub(elbow, shoulder)), f = norm(sub(wrist, elbow)), bis = norm(add(u, f))
  const te = dot(sub(p, elbow), bis)
  if (te > -11) return joint(te, 11, B('arm' + s), B('elbow' + s), B('fore' + s))
  return joint(dot(sub(p, shoulder), u) - 4, 17, from, B('clav' + s), B('arm' + s))
}
const RIG = {
  top(p, part) {
    const s = p[0] >= 0 ? 'L' : 'R'
    // Trunk: hips, waist and chest by height; the arm takes over past the armpit.
    const body = joint(p[1] - 172, 20, B('hips'), B('waist'), B('chest'))
    const arm = part.arm(p)
    return [...scale(body, 1 - arm), ...scale(armChain(p, s, B('chest')), arm)]
  },
  legs(p) {
    const s = p[0] >= 0 ? 'L' : 'R', { hip, knee, ankle } = J[s], u = norm(sub(knee, hip)), f = norm(sub(ankle, knee)), tk = dot(sub(p, knee), norm(add(u, f)))
    if (tk > -14) return joint(tk, 14, B('thigh' + s), B('knee' + s), B('shin' + s))
    const w = joint(dot(sub(p, hip), u) - 5, 17, B('hips'), B('glute' + s), B('thigh' + s)), k = step(0, 7, Math.abs(p[0]) + Math.max(0, 128 - p[1]) * 0.6)
    return [...scale(w, k), [B('hips'), 1 - k]]
  },
  arms: p => armChain(p, p[0] >= 0 ? 'L' : 'R', B('chest')),
  head: p => joint(p[1] - 251, 9, B('chest'), B('neck'), B('head')),
}
const weigh = (part, p) => {
  const { rig } = part
  const sum = new Map(); for (const [b, v] of RIG[rig] ? RIG[rig](p, part) : [[B(rig), 1]]) sum.set(b, (sum.get(b) ?? 0) + v)
  const top = [...sum].filter(x => x[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((a, x) => a + x[1], 0)
  while (top.length < 4) top.push([0, 0]); return top.map(([b, v]) => [b, v / all])
}

// Everything in the space of the standing pose.
const axes = { L: armAxes('L').fore, R: armAxes('R').fore }
const placed = parts.map(part => {
  const at = part.at ?? (part.hand ? J[part.hand].wrist : [0, 0, 0]), m = part.hand ? axes[part.hand] : null
  return { ...part, out: p => m ? add(add(add(at, m[0], p[0]), m[1], p[1]), m[2], p[2]) : add(at, p), turn: n => m ? norm([0, 1, 2].map(i => m[0][i] * n[0] + m[1][i] * n[1] + m[2][i] * n[2])) : n, in: p => { const v = sub(p, at); return m ? m.map(a => dot(v, a)) : v } }
})
const inside = (part, p, r) => p.every((x, i) => x > part.box[0][i] - r && x < part.box[1][i] + r)
/** How closed in a point is, 0 to 1: folds, armpits and under the chin. */
const shade = (part, world, n) => {
  let dark = 0
  for (const [d, k] of [[1.5, 0.5], [4, 0.42], [9, 0.3], [18, 0.16]]) {
    const q = add(world, n, d); let near = d
    for (const o of placed) { if (o.hand && (o.name !== part.name)) continue; const l = o.in(q); if (inside(o, l, d)) near = Math.min(near, o.f(l)) }
    dark += k * clamp((d - near) / d)
  }
  return clamp(1 - dark)
}
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))

// Closed hands go first and open ones last, so only one pair is drawn at a time.
const turnOf = part => part.name.startsWith('fist') ? 0 : part.name.startsWith('open') ? 2 : 1, cuts = [0, 0, 0]
placed.sort((a, b) => turnOf(a) - turnOf(b))

const V = { p: [], n: [], c: [], m: [], i: [], w: [], uv: [] }, index = [], report = []
for (const part of placed) {
  let mesh = skinOf(part.f, part.box, part.h)
  if (part.face) split(mesh, p => p[2] - 3, part.f)
  for (const [line, , , edges] of part.paint) for (const edge of edges ?? [line]) split(mesh, edge, part.f)
  const from = V.p.length, used = new Map(), info = new Map()
  for (const t of mesh.tris) {
    const [a, b, c] = t.map(i => mesh.points[i]), centre = [0, 1, 2].map(i => (a[i] + b[i] + c[i]) / 3)
    let color = part.color, mat = part.mat; for (const [line, over, kind] of part.paint) if (line(centre) > 0) { color = over; mat = kind ?? mat }
    const big = part.face ?? 1, front = part.face && centre[2] > 3
    for (const i of t) {
      const key = `${i}|${color}|${front}`; let j = used.get(key)
      if (j === undefined) {
        const p = mesh.points[i]; let k = info.get(i)
        if (!k) { const n = part.turn(slope(part.f, p)), world = part.out(p); info.set(i, k = { n, world, ao: shade(part, world, n), w: weigh(part, world) }) }
        j = V.p.length; used.set(key, j)
        V.p.push(k.world); V.n.push(k.n); V.c.push(hex(color)); V.m.push([Math.round(k.ao * 255), MATS.indexOf(mat)]); V.i.push(k.w.map(x => x[0])); V.w.push(k.w.map(x => Math.round(x[1] * 255)))
        // The face is painted from the front: 48 units wide and tall, from the chin up.
        V.uv.push(front ? [clamp(p[0] / big / 48 + 0.5), clamp((p[1] / big - 2) / 48)] : [0, 0])
      }
      index.push(j)
    }
  }
  cuts[turnOf(part)] = index.length
  report.push(`${part.name} ${V.p.length - from}`)
}
const count = V.p.length, head = Buffer.from(JSON.stringify({ count, index: index.length, fist: cuts[0], body: cuts[1], bones: BONES, joints: J }).padEnd(1024)), wide = count > 65535
if (wide) throw new Error('Too many points')
const pos = new Int16Array(V.p.flat().map(x => Math.round(x * 64))), nor = new Int8Array(V.n.flat().map(x => Math.round(x * 127))), uv = new Uint16Array(V.uv.flat().map(x => Math.round(x * 65535)))
const u8 = a => Buffer.from(new Uint8Array(a.flat())), raw = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength)
const dir = new URL('../../public/arcade/tekno-ko/cuerpos/', import.meta.url); mkdirSync(dir, { recursive: true })
const file = Buffer.concat([head, raw(pos), raw(uv), raw(new Uint16Array(index)), raw(nor), u8(V.c), u8(V.m), u8(V.i), u8(V.w)])
writeFileSync(new URL(`${id}.bin`, dir), file)
console.log(`${id}: ${count} puntos, ${index.length / 3} triángulos, ${Math.round(file.length / 1024)} KB`); console.log(report.join(' · '))
