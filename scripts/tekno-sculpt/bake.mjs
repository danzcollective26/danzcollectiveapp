/** node scripts/tekno-sculpt/bake.mjs chicharro [-v] → public/arcade/tekno-ko/cuerpos/chicharro.bin. `gente:ana` bakes one of the crowd, for crowd.mjs; OUT is another folder. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { deflateSync, constants } from 'node:zlib'
import { add, clamp, dot, norm, skinOf, slope, split, step, sub } from './sdf.mjs'
import { BONES, armAxes } from './skeleton.mjs'

const id = process.argv[2] ?? 'chicharro', [file, who] = id.split(':'), { parts, body } = await import(`./${file}.mjs`).then(m => who ? m.people[who] : m), { J } = body, used = BONES.filter(b => !(b.startsWith('tail') && !J.tail) && !(b === 'item' && !parts.some(p => p.rig === b))), B = name => used.indexOf(name)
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
/** Cloth or hair that hangs: it follows `from` where it is sewn and then bends along its three bones. */
const hang = (p, from) => { const [a, b, c] = J.tail, r = (a[1] - b[1]) * 0.46, y = -p[1]; return p[1] > a[1] - r * 0.4 ? joint(y + a[1] + 2, 9, B(from), B('tail0'), B('tail0')) : y < -(b[1] + c[1]) / 2 ? soft(y + b[1], r, 'tail0', 'tail1') : soft(y + c[1], r, 'tail1', 'tail2') }
const soft = (t, r, a, b) => { const u = step(-r, r, t); return [[B(a), 1 - u], [B(b), u]] }
const RIG = {
  cape: p => hang(p, 'chest'), mane: p => hang(p, 'head'),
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
const axes = { L: armAxes(J.L).fore, R: armAxes(J.R).fore }
const placed = parts.map(part => {
  const at = part.at ?? (part.rig === 'item' ? J.item : null) ?? (part.hand ?? part.on ? J[part.hand ?? part.on].wrist : [0, 0, 0]), m = part.hand ?? part.on ? axes[part.hand ?? part.on] : null
  return { ...part, out: p => m ? add(add(add(at, m[0], p[0]), m[1], p[1]), m[2], p[2]) : add(at, p), turn: n => m ? norm([0, 1, 2].map(i => m[0][i] * n[0] + m[1][i] * n[1] + m[2][i] * n[2])) : n, in: p => { const v = sub(p, at); return m ? m.map(a => dot(v, a)) : v } }
})
const inside = (part, p, r) => p.every((x, i) => x > part.box[0][i] - r && x < part.box[1][i] + r)
/** How closed in a point is, 0 to 1: folds, armpits and under the chin. */
const shade = (part, world, n) => {
  let dark = 0
  for (const [d, k] of [[1.5, 0.5], [4, 0.42], [9, 0.3], [18, 0.16]]) {
    const q = add(world, n, d); let near = d
    for (const o of placed) { if (o.hand && o.name !== part.name || o.ghost) continue; const l = o.in(q); if (inside(o, l, d)) near = Math.min(near, o.f(l)) }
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
const count = V.p.length; if (count > 65535) throw new Error(`Too many points: ${count}. ${report.join(' · ')}`)
const round = v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : Array.isArray(v) ? v.map(round) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, round(x)]))
const head = Buffer.from(JSON.stringify({ count, index: index.length, fist: cuts[0], body: cuts[1], bones: used, joints: round(J) }).padEnd(2048))
/** Column by column, each value as the step from the one before: neighbours are alike, so it packs to a third. */
const wide = (rows, size, k) => { const lo = [], hi = []; for (let c = 0; c < size; c++) { let last = 0; for (const r of rows) { const v = Math.round(r[c] * k) & 65535, d = v - last & 65535; last = v; const z = d & 32768 ? (~d & 32767) << 1 | 1 : d << 1; lo.push(z & 255); hi.push(z >> 8) } } return Buffer.from([...lo, ...hi]) }
const byte = (rows, size, k = 1) => { const out = []; for (let c = 0; c < size; c++) { let last = 0; for (const r of rows) { const v = Math.round(r[c] * k) & 255; out.push(v - last & 255); last = v } } return Buffer.from(out) }
const dir = process.env.OUT ? pathToFileURL(process.env.OUT + '/') : new URL('../../public/arcade/tekno-ko/cuerpos/', import.meta.url); mkdirSync(dir, { recursive: true })
const plain = Buffer.concat([head, wide(V.p, 3, 64), wide(V.uv, 2, 65535), wide(index.map(i => [i]), 1, 1), byte(V.n, 3, 127), byte(V.c, 3), byte(V.m, 2), byte(V.i, 4), byte(V.w, 4)]), packed = deflateSync(plain, { level: 9, strategy: constants.Z_DEFAULT_STRATEGY })
writeFileSync(new URL(`${who ?? id}.bin`, dir), packed)
console.log(`${id}: ${count} puntos, ${index.length / 3} triángulos, ${Math.round(packed.length / 1024)} KB`); if (process.argv.includes('-v')) console.log(report.join(' · '))
