import * as THREE from 'three'
import { isPart, type Target } from './engine'
import { CREAM, INK, type Kit } from './kit3d'
import { ENEMIES, type BossId, type EnemyKind } from './rooms'

/** Everyone who comes at you, and the two bosses. They only draw what engine.ts says. */
export type Actor = {
  kind: EnemyKind; group: THREE.Group
  update: (t: Target, now: number, beat: number) => void
}
const LABELS = ['#ffd21f', '#ff4b3e', '#19c3c0', '#ff8a2b']

export function createActor(kit: Kit, kind: EnemyKind, seed: number): Actor {
  const { solid, mesh, geo, tex, toon, face, light, keep, sticker } = kit, group = new THREE.Group(), body = new THREE.Group(); group.add(body)
  const r = ENEMIES[kind].radius, grooves = groovesOf(kit)
  const spins: THREE.Object3D[] = [], tick: ((t: Target, now: number, beat: number) => void)[] = []
  const record = (radius: number, rim: number | string, label: string, mood: Parameters<Kit['face']>[1], share = .62, parent: THREE.Object3D = body) => {
    solid(geo.disc, rim, [radius, radius, .2], [0, 0, 0], parent, radius * .12, CREAM)
    const top = mesh(geo.plane, grooves, [radius * 1.94, radius * 1.94, 1], [0, 0, .115], parent); spins.push(top)
    return mesh(geo.plane, face(label, mood), [radius * share * 2, radius * share * 2, 1], [0, 0, .15], parent)
  }
  if (kind === 'vinilo') record(r, 0x2c2145, LABELS[seed % 4], 'rabia')
  else if (kind === 'single') { solid(geo.disc, ['#ff5fa8', '#38e0d0', '#ffd21f'][seed % 3], [r, r, .18], [0, 0, 0], body, .07, CREAM); mesh(geo.plane, face(['#ff5fa8', '#38e0d0', '#ffd21f'][seed % 3], 'mini'), [r * 1.7, r * 1.7, 1], [0, 0, .11], body) }
  else if (kind === 'blindado') {
    record(r * .86, 0x59687c, '#aebccb', 'rabia', .6)
    const plates = [0, 1, 2, 3].map(i => { const p = new THREE.Group(); p.rotation.z = i * Math.PI / 2 + Math.PI / 4; body.add(p); solid(geo.box, 0xc4d2de, [r * 1.12, r * .46, .34], [0, r * .82, .1], p, .055); for (const x of [-.38, .38]) mesh(geo.ball, toon(0x5e6f80), [.075, .075, .05], [x * r, r * .82, .29], p); return p })
    tick.push(t => plates.forEach((p, i) => { p.visible = t.hp / t.maxHp > i * .25 + .01 }))
  } else if (kind === 'fantasma') {
    const glass = keep(new THREE.MeshToonMaterial({ color: 0x9df6ff, emissive: 0x2fc7ff, emissiveIntensity: .55, transparent: true, opacity: .78 }))
    mesh(geo.disc, glass, [r, r, .16], [0, 0, 0], body); mesh(geo.torus, toon(CREAM), [r, r, .6], [0, 0, 0], body)
    const tail = [-.55, 0, .55].map((x, i) => mesh(geo.cone, glass, [r * .3, r * (i === 1 ? 1.1 : .8), r * .16], [x * r, -r * 1.12, -.05], body)); tail.forEach(o => { o.rotation.z = Math.PI })
    mesh(geo.plane, face('#dffcff', 'fantasma'), [r * 1.35, r * 1.35, 1], [0, .06, .12], body)
    tick.push((t, now) => { glass.opacity = .5 + .3 * Math.sin(now * 5 + t.phase); tail.forEach((o, i) => { o.rotation.z = Math.PI + Math.sin(now * 8 + i) * .25 }) })
  } else if (kind === 'maxi') {
    record(r, 0x3b1f6e, '#ff5a3c', 'dientes', .6)
    for (const s of [-1, 1]) { const horn = solid(geo.cone, 0xffd21f, [.3, .75, .3], [s * r * .62, r * .98, 0], body, .06); horn.rotation.z = -s * .5 }
  } else if (kind === 'gemelo') {
    const awake = record(r, 0x7a35d8, '#c79bff', 'pillo'), asleep = mesh(geo.plane, face('#8d86a0', 'ko'), [r * 1.24, r * 1.24, 1], [0, 0, .16], body)
    tick.push(t => { awake.visible = t.down <= 0; asleep.visible = t.down > 0 })
  } else if (kind === 'casete') {
    solid(geo.box, 0xff7b2e, [r * 2.1, r * 1.4, .5], [0, 0, 0], body, .09, CREAM); mesh(geo.box, toon(0xfff3d6), [r * 1.8, r * .85, .1], [0, .12, .24], body); mesh(geo.box, toon(INK), [r * 1.3, r * .5, .1], [0, .12, .28], body)
    for (const s of [-1, 1]) { const reel = new THREE.Group(); reel.position.set(s * .38, .12, .36); body.add(reel); mesh(geo.disc, toon(0xffffff), [.25, .25, .06], [0, 0, 0], reel); for (let i = 0; i < 3; i++) mesh(geo.box, toon(INK), [.08, .2, .05], [Math.cos(i * 2.1) * .13, Math.sin(i * 2.1) * .13, .04], reel).rotation.z = i * 2.1 + 1.57; mesh(geo.disc, toon(0xff3d33), [.07, .07, .09], [0, 0, .03], reel); spins.push(reel); const brow = mesh(geo.box, toon(INK), [.56, .13, .1], [s * .4, .45, .36], body); brow.rotation.z = s * .4 }
    const gun = solid(geo.disc, 0x2c2145, [.2, .2, .5], [0, -.5, .35], body, .05); const glow = mesh(geo.ball, toon(0xffd21f, 0xffb000, 1), [.16, .16, .1], [0, 0, .28], gun)
    tick.push(t => { glow.scale.setScalar(t.d <= 14 ? .1 + Math.max(0, 1 - t.shoot / 1200) * .22 : .1) })
  } else if (kind === 'bola') {
    const mirror = keep(new THREE.MeshPhongMaterial({ color: 0xdfe9ff, specular: 0xffffff, shininess: 60, flatShading: true, emissive: 0x4a4f86 })), ball = mesh(geo.facet, mirror, [r, r, r], [0, 0, 0], body); mesh(geo.ball, kit.shell(CREAM), [r + .13, r + .13, r + .13], [0, 0, 0], body)
    solid(geo.box, INK, [r * 1.6, .5, .25], [0, .25, r * .93], body, .05, CREAM); for (const s of [-1, 1]) mesh(geo.box, toon(0x3d3160, 0xff3dbb, .5), [r * .62, .3, .08], [s * r * .4, .25, r * .93 + .13], body)
    mesh(geo.box, toon(INK), [.9, .12, .1], [0, -.5, r * .94], body); solid(geo.rod, 0xffd21f, [.2, .3, .2], [0, r + .12, 0], body, .05)
    tick.push((_, now) => { ball.rotation.y = now * 1.3 })
  } else if (kind === 'dorado') {
    record(r, 0xffc21f, '#ffe45c', 'oro', .72)
    const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * r * .9, .1, -.05); body.add(w); solid(geo.ball, 0xffffff, [.62, .28, .08], [s * .5, .1, 0], w, .06); return w }), halo = mesh(geo.plane, light(0xffd76a, .7, tex.soft), [r * 5, r * 5, 1], [0, 0, -.3], body)
    tick.push((_, now) => { wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(now * 22) * .6 }); halo.rotation.z = now })
  } else if (kind === 'acople') {
    solid(geo.box, 0xd3182c, [r * 1.7, r * 2, 1], [0, 0, 0], body, .1); const cone = solid(geo.disc, 0x2a0810, [.62, .62, .2], [0, -.26, .5], body, .05); const core = mesh(geo.ball, toon(0xffd21f, 0xff5a00, .8), [.26, .26, .2], [0, 0, .12], cone); mesh(geo.disc, toon(0x2a0810), [.24, .24, .2], [0, .66, .48], body)
    const sign = mesh(geo.plane, sticker(noShoot(kit)), [1.9, 1.9, 1], [0, .1, .95], body); (sign.material as THREE.MeshBasicMaterial).depthTest = false; sign.renderOrder = 6
    tick.push((_, now, beat) => { cone.scale.setScalar(1 + beat * .2); core.scale.setScalar(.24 + beat * .1); body.rotation.z = Math.sin(now * 30) * .035 })
  } else if (kind === 'vida') {
    const petals = new THREE.Group(); body.add(petals); for (let i = 0; i < 6; i++) solid(geo.ball, 0xffffff, [.4, .4, .16], [Math.cos(i * 1.047) * .56, Math.sin(i * 1.047) * .56, 0], petals, .07); solid(geo.ball, 0x6fe04a, [.4, .4, .3], [0, 0, .06], petals, .06)
    mesh(geo.plane, light(0x9dff6a, .8, tex.soft), [4.6, 4.6, 1], [0, 0, -.3], body); tick.push((_, now) => { petals.rotation.z = now * 1.4 })
  } else if (kind === 'aguja') { const o = solid(geo.cone, 0xffd21f, [.3, 1.2, .3], [0, 0, 0], body, .07); o.rotation.x = Math.PI / 2; mesh(geo.plane, light(0xff5a2a, .9, tex.soft), [2.2, 2.2, 1], [0, 0, -.2], body) }
  else if (kind === 'puno') {
    solid(geo.box, 0x2c2145, [3.4, 3.4, 1.8], [0, 0, 0], body, .14, CREAM); const cone = solid(geo.disc, 0xff3d33, [1.25, 1.25, .3], [0, 0, .95], body, .08); mesh(geo.ball, toon(0xffd21f), [.55, .55, .35], [0, 0, .18], cone); for (const x of [-1.35, 1.35]) for (const y of [-1.35, 1.35]) mesh(geo.ball, toon(0xffd21f), [.17, .17, .12], [x, y, .92], body)
    tick.push((_, __, beat) => cone.scale.setScalar(1 + beat * .1))
  } else if (kind === 'plato') {
    solid(geo.disc, 0xfff3d6, [r, r, .3], [0, 0, 0], body, .12); const top = mesh(geo.plane, grooves, [r * 1.7, r * 1.7, 1], [0, 0, .18], body); spins.push(top); mesh(geo.disc, toon(0xff3d33), [r * .42, r * .42, .14], [0, 0, .2], body); mesh(geo.disc, toon(INK), [r * .2, r * .2, .16], [0, 0, .24], body); mesh(geo.ball, toon(0xffffff), [.13, .13, .06], [-.13, .15, .34], body)
  } else if (kind === 'gancho') {
    // The hook of a hanger, with a sleeve behind it.
    solid(geo.box, 0x7a4a2a, [2, 2.2, 1.4], [0, .5, -.3], body, .13, CREAM); const hook = solid(geo.torus, 0xd8d4ee, [1.05, 1.05, 2.4], [0, -.7, .5], body, .1); hook.rotation.z = .6; mesh(geo.ball, toon(0xffd21f), [.34, .34, .34], [0, .5, .5], body); tick.push((_, now) => { hook.rotation.z = Math.sin(now * 3) * .5 })
  } else if (kind === 'lente') {
    solid(geo.box, INK, [r * 1.85, r * 1.3, .5], [0, 0, 0], body, .16, CREAM); for (const x of [-.55, .1]) mesh(geo.box, toon(0x38e0ff, 0x38e0ff, .6), [.26, r * .95, .08], [x, 0, .3], body).rotation.z = -.5
  } else {
    solid(geo.disc, 0xffd21f, [r * 1.16, r, .35], [0, 0, 0], body, .13); const jaw = new THREE.Group(); body.add(jaw); mesh(geo.disc, toon(0x5a0a1e), [r, r * .84, .4], [0, 0, 0], jaw); const core = mesh(geo.ball, toon(0xff5a2a, 0xff2a00, .9), [r * .5, r * .42, .4], [0, 0, .2], jaw)
    for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) { const o = solid(geo.cone, 0xffffff, [.24, .5, .16], [i * .5, s * r * (.62 - Math.abs(i) * .07), .3], jaw, .04); o.rotation.z = s > 0 ? Math.PI : 0 }
    tick.push((_, __, beat) => core.scale.setScalar(r * (.4 + beat * .16)))
  }

  // Shared marks: hit flash, paint, danger ring, health and the wind-up of a boss.
  const flash = mesh(geo.disc, light(0xffffff, .85), [r * 1.05, r * 1.05, .7], [0, 0, 0], group); flash.renderOrder = 7
  const paint = mesh(geo.plane, sticker(tex.splat, { color: 0x6fe04a, depthTest: false }), [r * 1.5, r * 1.5, 1], [r * .55, r * .55, .5], group); paint.renderOrder = 6
  const danger = mesh(geo.ring, keep(new THREE.MeshBasicMaterial({ color: 0xff2f3e, transparent: true, depthTest: false, side: THREE.DoubleSide, fog: false })), [1, 1, 1], [0, 0, .4], group); danger.renderOrder = 8
  const bar = new THREE.Group(); bar.position.set(0, r + .55, .4); group.add(bar); const wide = Math.max(1.5, r * 1.5)
  const flat = (c: number) => new THREE.MeshBasicMaterial({ color: c, depthTest: false, fog: false, transparent: true })
  mesh(geo.plane, keep(flat(INK)), [wide + .16, .36, 1], [0, 0, 0], bar).renderOrder = 8; const life = mesh(geo.plane, keep(flat(0xff3d33)), [wide, .2, 1], [0, 0, 0], bar); life.renderOrder = 9
  const boss = isPart(kind), safe = kind === 'dorado' || kind === 'vida' || kind === 'acople'
  return {
    kind, group,
    update(t, now, beat) {
      for (const f of tick) f(t, now, beat)
      spins.forEach((o, i) => { o.rotation.z = -now * (3 + (seed % 3)) * (i % 2 ? -1 : 1) - t.phase })
      const sleep = t.down > 0
      body.rotation.y = boss ? 0 : Math.sin(now * 2.6 + t.phase) * .32; body.rotation.x = boss ? 0 : Math.cos(now * 2.1 + t.phase) * .2; if (kind !== 'acople') body.rotation.z = sleep ? Math.sin(now * 20) * .1 : Math.sin(now * 3 + t.phase) * .1
      const grow = Math.min(1, t.age / 260), punch = t.flash > 0 ? 1 + t.flash / 110 * .14 : 1; group.scale.setScalar(Math.max(.01, grow) * punch * (kind === 'vinilo' || kind === 'maxi' ? 1 + beat * .05 : 1))
      flash.visible = t.flash > 40; paint.visible = t.painted > 0
      bar.visible = t.maxHp > 2 && t.hp < t.maxHp && !sleep; if (bar.visible) { const k = Math.max(.02, t.hp / t.maxHp); life.scale.x = wide * k; life.position.x = -wide * (1 - k) / 2 }
      danger.visible = t.charge > 0 || (!boss && !safe && t.d < 9.5 && !sleep)
      if (danger.visible) { const k = t.charge > 0 ? r * (1.2 + t.charge / 2600 * 2) : r * 1.35 * (1 + Math.max(0, Math.sin(now * 16)) * .08); danger.scale.set(k, k, 1); (danger.material as THREE.MeshBasicMaterial).color.set(t.charge > 0 && Math.sin(now * 24) > 0 ? 0xffe45c : 0xff2f3e) }
    },
  }
}
const cache = new WeakMap<Kit, { grooves: THREE.MeshBasicMaterial; stop: THREE.Texture }>()
function shared(kit: Kit) {
  let c = cache.get(kit)
  if (!c) {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128; const g = canvas.getContext('2d')!
    g.lineWidth = 15; g.strokeStyle = '#fff3d6'; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.moveTo(30, 30); g.lineTo(98, 98); g.stroke(); g.lineWidth = 9; g.strokeStyle = '#ff2f3e'; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.moveTo(30, 30); g.lineTo(98, 98); g.stroke()
    const stop = kit.keep(new THREE.CanvasTexture(canvas)); stop.colorSpace = THREE.SRGBColorSpace
    // Cut the square corners of the grooves texture.
    const grooves = kit.sticker(kit.tex.grooves); grooves.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if (distance(vMapUv, vec2(.5)) > .492) discard;') }
    c = { grooves, stop }; cache.set(kit, c)
  }
  return c
}
const groovesOf = (kit: Kit) => shared(kit).grooves
const noShoot = (kit: Kit) => shared(kit).stop

export type BossView = { group: THREE.Group; update: (now: number, beat: number, mood: { enter: number; dead: number; hurt: number; stage: number; parts: ReadonlyMap<string, THREE.Vector3> }) => void }
/** The body behind the parts. The parts themselves are actors, so they can be aimed at one by one. */
export function createBoss(kit: Kit, id: BossId): BossView {
  const { solid, mesh, geo, toon, light, tex } = kit, group = new THREE.Group()
  const lamps: THREE.Object3D[] = [], bars: THREE.Mesh[] = []; let spin: THREE.Object3D | null = null
  if (id === 'gramola') {
    solid(geo.box, 0xc4362f, [7.4, 6.2, 2], [0, -1.3, -1.6], group, .2, CREAM); const dome = solid(geo.disc, 0xc4362f, [3.7, 3.7, 2], [0, 1.7, -1.6], group, .2, CREAM); dome.scale.y = .92
    for (const [radius, color] of [[3.35, '#ffd21f'], [2.95, '#38e0d0'], [2.55, '#ff5fa8']] as const) { const arc = mesh(geo.torus, toon(color, color, .55), [radius, radius, 1], [0, 1.7, -.55], group); arc.scale.y = radius * .92; lamps.push(arc) }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) lamps.push(mesh(geo.box, toon(['#ffd21f', '#38e0d0', '#ff5fa8'][i], ['#ffd21f', '#38e0d0', '#ff5fa8'][i], .55), [.26, 5, .3], [s * (3.35 - i * .4), -1.4, -.5], group))
    mesh(geo.box, toon(0x2a0810), [5.2, 5, .4], [0, 0, -.72], group); for (let i = 0; i < 7; i++) bars.push(mesh(geo.box, toon(0xffd21f), [.4, .5, .2], [-1.5 + i * .5, -3.4, -.4], group))
  } else if (id === 'percha') {
    // A coat nobody came back for: hat, collar and two eyes in the dark.
    solid(geo.box, 0x8a5a34, [6.2, 6.4, 1.8], [0, -1.2, -1.6], group, .2, CREAM); for (const s of [-1, 1]) { const lapel = solid(geo.box, 0xb5824c, [1.5, 4, .4], [s * 1.5, .3, -.6], group, .08); lapel.rotation.z = -s * .3; mesh(geo.ball, toon(0xffd21f), [.26, .26, .14], [s * .7, -3, -.6], group); solid(geo.box, 0x8a5a34, [2, 1.7, 1.8], [s * 3.1, 1.2, -1.5], group, .16, CREAM) }
    solid(geo.ball, INK, [1.9, 1.8, 1.2], [0, 3.2, -1.3], group, .14, 0xb5824c); for (const s of [-1, 1]) lamps.push(mesh(geo.ball, toon(0xffe45c, 0xffd21f, 1), [.42, .5, .2], [s * .75, 3.2, 0], group))
    solid(geo.box, 0x5a1430, [5.2, .35, 2.4], [0, 4.7, -1.2], group, .12, CREAM); solid(geo.box, 0x5a1430, [3, 1.8, 1.9], [0, 5.6, -1.3], group, .12, CREAM); mesh(geo.box, toon(0x38e0d0), [3.1, .4, 2], [0, 5, -1.25], group); solid(geo.box, CREAM, [1.3, .8, .1], [2.2, -.4, -.5], group, .06)
  } else if (id === 'sol') {
    // The sunrise, in person, and in a bad mood.
    const rays = new THREE.Group(); rays.position.z = -1.8; group.add(rays); for (let i = 0; i < 14; i++) { const a = i * .4488, o = solid(geo.cone, i % 2 ? 0xff8a2b : 0xffd21f, [.95, 2.2, .4], [Math.cos(a) * 5.4, Math.sin(a) * 5.4, 0], rays, .1, CREAM); o.rotation.z = a - Math.PI / 2 }
    solid(geo.disc, 0xffd21f, [4.5, 4.5, 1], [0, 0, -1.5], group, .2, CREAM); mesh(geo.disc, toon(0xffe98a), [3.7, 3.7, 1.05], [-.3, .3, -1.48], group); for (const s of [-1, 1]) { mesh(geo.ball, toon(0xff8a5a), [.8, .5, .15], [s * 2.9, -.9, -.9], group); const brow = solid(geo.box, 0xb5482f, [2.4, .5, .4], [s * 1.8, 2.75, -.6], group, .06); brow.rotation.z = s * .28; for (const [k, color] of [[.75, 0xffffff], [.35, INK]] as const) mesh(geo.ball, toon(color), [k, k * 1.1, .2], [s * 1.8, 1.1, k > .5 ? -.95 : -.75], group) }
    spin = rays
  } else {
    // DJ BUCLE: a booth that grew a head. Mixer jaw, sun visor, headphones and two speaker fists.
    solid(geo.box, 0x4a2a9e, [6.8, 7, 2.4], [0, .5, -1.9], group, .22, CREAM); solid(geo.box, 0x2c1766, [6.2, 2.4, .5], [0, 2.1, -.75], group, .1); solid(geo.box, 0x2c1766, [4.6, 2.9, .5], [0, -.75, -.75], group, .1)
    const band = mesh(geo.torus, toon(0xff3d33), [3.9, 3.4, 4], [0, 2.1, -1.9], group); band.renderOrder = 0
    for (const s of [-1, 1]) { solid(geo.box, 0xff3d33, [1.1, 2.7, 2.2], [s * 3.9, 1.7, -1.7], group, .16, CREAM); const brow = solid(geo.box, INK, [2.6, .55, .5], [s * 1.7, 3.75, -.35], group, 0); brow.rotation.z = s * .26 }
    solid(geo.box, 0xffd21f, [4.4, 1, 1.6], [0, 4.4, -1.7], group, .14); solid(geo.box, 0xffd21f, [5.2, .3, 1.6], [0, 4, -.3], group, .1)
    for (let i = 0; i < 11; i++) bars.push(mesh(geo.box, toon(i < 6 ? 0x6fe04a : i < 9 ? 0xffd21f : 0xff3d33), [.36, .5, .2], [-2.5 + i * .5, -2.7, -.6], group))
  }
  // Until it is their turn, the eyes stay behind the shades and the mouth stays shut.
  const shades = new THREE.Group(), teeth = new THREE.Group(); group.add(shades, teeth)
  if (id === 'bucle') { for (const s of [-1, 1]) { const lens = solid(geo.box, INK, [2.7, 1.5, .4], [s * 1.6, 2.2, -.2], shades, .12, CREAM); lens.rotation.z = -s * .06; for (const x of [-.5, .1]) mesh(geo.box, toon(0x38e0ff, 0x38e0ff, .6), [.2, 1.1, .06], [x, 0, .2], lens).rotation.z = -.5 } mesh(geo.box, toon(CREAM), [.7, .25, .3], [0, 2.4, -.2], shades) }
  const mouth = id === 'bucle' ? -.7 : id === 'sol' ? -1.5 : -.8; solid(geo.box, INK, [3.1, 1.25, .3], [0, mouth, -.4], teeth, .1, 0xffd21f); for (const y of [-.27, .27]) for (let i = 0; i < 6; i++) mesh(geo.box, toon(0xffffff), [.43, .46, .2], [-1.15 + i * .46, mouth + y, -.2], teeth)
  const reach = id === 'bucle' || id === 'percha'
  const arms = [-1, 1].map(s => { const links = Array.from({ length: 5 }, () => solid(geo.ball, id === 'percha' ? 0x8a5a34 : 0x6f5fb0, [.42, .42, .42], [0, 0, 0], group, .08)); links.forEach(l => { l.visible = reach }); return { s, links } })
  const smoke = mesh(geo.plane, light(0xff5a2a, 0, tex.soft), [14, 14, 1], [0, 0, -3], group)
  return {
    group,
    update(now, beat, m) {
      const fall = m.dead, rise = 1 - (1 - Math.min(1, m.enter)) ** 3
      group.position.y += (rise - 1) * 13 - fall * fall * 9; group.rotation.z = fall ? Math.sin(now * 34) * .05 + fall * .25 : Math.sin(now * 1.3) * .03 + (m.hurt > 0 ? Math.sin(now * 60) * .03 : 0); group.scale.setScalar(1 + beat * .018)
      bars.forEach((o, i) => { o.scale.y = .25 + Math.abs(Math.sin(now * 5 + i * .9)) * .9 * (fall ? .2 : 1) }); lamps.forEach((o, i) => { o.visible = !fall || Math.sin(now * 40 + i) > 0 })
      if (spin) spin.rotation.z = now * .4
      shades.visible = m.stage < 1; teeth.visible = m.stage < (id === 'bucle' ? 2 : 1)
      for (const a of arms) { const fist = m.parts.get(a.s < 0 ? 'left' : 'right'); a.links.forEach((l, i) => { l.visible = reach && Boolean(fist); if (!fist) return; const k = (i + .5) / 5; l.position.set(a.s * 3.2 + (fist.x - a.s * 3.2) * k, -.9 + (fist.y + .9) * k - Math.sin(k * Math.PI) * .5, -1.6 + (fist.z + 1) * k) }) }
      (smoke.material as THREE.MeshBasicMaterial).opacity = fall ? .8 : 0
    },
  }
}
