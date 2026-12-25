import * as THREE from 'three'
import { CREAM, INK, type Kit } from './kit3d'
import type { WeaponId } from './rooms'

/** The eight weapons of the arsenal seen from behind, in the hand of the ninja. They point towards -z. */
export type Held = { group: THREE.Group; muzzle: THREE.Vector3; kick: number; update: (now: number, since: number) => void }
const SLEEVE = 0x2b2140

export function createHeld(kit: Kit, id: WeaponId): Held {
  const { solid, mesh, geo, toon } = kit, group = new THREE.Group(), gun = new THREE.Group(); group.add(gun)
  const tube = (color: number, radius: number, length: number, z: number, y = 0, edge = .035) => { const o = solid(geo.rod, color, [radius, length, radius], [0, y, z], gun, edge, CREAM); o.rotation.x = Math.PI / 2; return o }
  let move: Held['update'] = () => {}, muzzle = new THREE.Vector3(0, .06, -1.5), kick = .16
  // Arm, cuff with the two cream stripes of the hoodie, and glove.
  const arm = (x: number, z: number, turn: number) => {
    const a = new THREE.Group(); a.position.set(x, -.34, z); a.rotation.set(.62, turn, 0); gun.add(a)
    solid(geo.box, SLEEVE, [.46, .46, 1.7], [0, -.06, 1.05], a, .035, CREAM); for (const s of [.42, .62]) mesh(geo.box, toon(CREAM), [.485, .485, .09], [0, -.06, s], a)
    solid(geo.box, 0xff3d33, [.36, .4, .36], [0, 0, .06], a, .035, CREAM); for (let i = 0; i < 3; i++) solid(geo.box, 0xff3d33, [.4, .11, .15], [0, .12 - i * .125, -.14], a, .02, INK)
  }
  if (id === 'yeppo') {
    // A boxing glove on a spring: the glove leaves the cuff and comes back.
    const cuff = new THREE.Group(); gun.add(cuff); solid(geo.box, SLEEVE, [.52, .52, 1.7], [0, -.45, 1.15], cuff, .035, CREAM).rotation.x = .45
    tubeOn(cuff, 0xffffff, .4, .34, .2); const fist = new THREE.Group(); gun.add(fist)
    solid(geo.ball, 0xb9f23c, [.52, .48, .56], [0, .02, -.42], fist, .045, CREAM); for (let i = 0; i < 4; i++) solid(geo.ball, 0xb9f23c, [.16, .2, .2], [-.33 + i * .22, .1, -.86], fist, .03, INK); solid(geo.ball, 0xb9f23c, [.17, .17, .3], [.46, -.12, -.5], fist, .035, INK)
    for (const s of [-1, 1]) { mesh(geo.ball, toon(0xffffff), [.1, .12, .06], [s * .15, .43, -.3], fist); mesh(geo.ball, toon(INK), [.05, .06, .05], [s * .15, .47, -.27], fist) }
    const coil = Array.from({ length: 7 }, () => mesh(geo.torus, toon(0xdfe6f2), [.2, .2, .5], [0, 0, 0], gun))
    muzzle = new THREE.Vector3(0, .05, -.9); kick = -.1
    move = (_, since) => { const out = since < .34 ? Math.sin(since / .34 * Math.PI) * 2.6 : 0; fist.position.z = -out; coil.forEach((c, i) => { c.visible = out > .1; c.position.z = .1 - out * (i + .5) / 7 }) }
    return { group, muzzle, kick, update: move }
  }
  function tubeOn(parent: THREE.Object3D, color: number, radius: number, length: number, z: number) { const o = solid(geo.rod, color, [radius, length, radius], [0, 0, z], parent, .035, CREAM); o.rotation.x = Math.PI / 2; return o }
  arm(.02, .22, 0)
  if (id === 'blaster') {
    solid(geo.box, 0xff9a1f, [.4, .4, 1.05], [0, 0, -.2], gun, .035, CREAM); solid(geo.box, INK, [.16, .16, .5], [0, .29, -.15], gun, .025, CREAM); mesh(geo.ball, toon(0x9df6ff, 0x38e0ff, .7), [.07, .07, .06], [0, .29, .12], gun)
    const rings = [0, 1, 2].map(i => tube(0xffd21f, .2 - i * .015, .08, -.82 - i * .19)); tube(0x3d3160, .12, .7, -1); tube(CREAM, .15, .12, -1.42); muzzle.set(0, 0, -1.55)
    move = (now, since) => rings.forEach((r, i) => r.scale.setScalar(1 + Math.max(0, .12 - since) * .9 * (3 - i) + Math.sin(now * 6 - i) * .02))
  } else if (id === 'scatter') {
    solid(geo.box, 0xffd21f, [.46, .4, .95], [0, 0, -.15], gun, .035, CREAM); for (const x of [-.15, .15]) { const b = tube(0x3d3160, .14, .95, -1, .04); b.position.x = x; const e = tube(0xffd21f, .18, .1, -1.46, .04); e.position.x = x }
    const pump = solid(geo.box, 0xff3d33, [.5, .24, .42], [0, -.16, -.85], gun, .03, CREAM), ball = solid(geo.facet, kit.keep(new THREE.MeshPhongMaterial({ color: 0xe6ecff, flatShading: true, shininess: 80, specular: 0xffffff, emissive: 0x3b3f70 })), [.24, .24, .24], [0, .42, -.05], gun, .03, CREAM); kick = .3
    move = (now, since) => { ball.rotation.y = now * 2; pump.position.z = -.85 + (since < .4 ? Math.sin(since / .4 * Math.PI) * .32 : 0) }
  } else if (id === 'laser') {
    solid(geo.box, 0xff4b3e, [.36, .36, 1.25], [0, 0, -.2], gun, .035, CREAM); solid(geo.box, INK, [.18, .14, .7], [0, .28, -.25], gun, .025, CREAM); const coils = [0, 1, 2, 3].map(i => tube(0xffffff, .21, .06, -.92 - i * .15)); tube(0xffd3cf, .1, .75, -1.1); const tip = mesh(geo.ball, toon(0xffffff, 0xff6a5a, 1), [.14, .14, .2], [0, 0, -1.55], gun); muzzle.set(0, 0, -1.7); kick = .08
    move = (now, since) => { coils.forEach((c, i) => c.scale.setScalar(1 + Math.max(0, Math.sin(now * 9 - i)) * .08)); tip.scale.setScalar(.12 + Math.max(0, .3 - since) * .5) }
  } else if (id === 'paint') {
    solid(geo.box, 0x42c43a, [.42, .4, .95], [0, 0, -.2], gun, .035, CREAM); const tank = mesh(geo.ball, kit.keep(new THREE.MeshToonMaterial({ color: 0xb8ff9a, transparent: true, opacity: .5 })), [.27, .27, .27], [0, .4, -.05], gun); const load = mesh(geo.ball, toon(0x6fe04a, 0x2f9a1a, .5), [.21, .17, .21], [0, .37, -.05], gun); tube(0x3d3160, .19, .5, -.9); tube(0xffd21f, .14, .3, -1.26); muzzle.set(0, 0, -1.45); kick = .22
    move = (now, since) => { load.rotation.z = Math.sin(now * 5) * .2; const k = Math.min(1, since / .8); load.scale.y = .06 + k * .12; tank.scale.setScalar(.27 + Math.max(0, .15 - since) * .5) }
  } else if (id === 'cannon') {
    tube(0xff8f6b, .32, 1.05, -.25); for (const z of [.1, -.28, -.66]) tube(0x3d3160, .35, .07, z); const horn = solid(geo.cone, 0xff8f6b, [.62, .7, .62], [0, 0, -1.1], gun, .04, CREAM); horn.rotation.x = Math.PI / 2; const mouth = mesh(geo.disc, toon(0x5a1430), [.54, .54, .04], [0, 0, -1.47], gun); solid(geo.box, CREAM, [.2, .2, .2], [0, .42, .05], gun, .03, INK); muzzle.set(0, 0, -1.55); kick = .42
    move = (now, since) => { const k = 1 + Math.max(0, .25 - since) * 1.4 + Math.sin(now * 13) * .008; horn.scale.set(k, 1, k); mouth.scale.set(.54 * k, .54 * k, .04) }
  } else if (id === 'boomerang') {
    solid(geo.box, 0xffa036, [.36, .36, .9], [0, 0, -.1], gun, .035, CREAM); solid(geo.box, 0xffd21f, [.16, .12, .9], [0, .14, -.85], gun, .03, CREAM); const plate = new THREE.Group(); plate.position.set(0, .3, -1.05); gun.add(plate); solid(geo.rod, 0x2c2145, [.62, .07, .62], [0, 0, 0], plate, .035, CREAM); mesh(geo.rod, toon(0xffd21f), [.24, .1, .24], [0, .01, 0], plate); mesh(geo.box, toon(INK), [.06, .11, .3], [0, .02, 0], plate); muzzle.set(0, .3, -1.6)
    move = (now, since) => { plate.rotation.y = now * 9; plate.visible = since > .5 }
  } else {
    solid(geo.box, 0xfff6d9, [.4, .38, .9], [0, 0, -.15], gun, .035, INK); tube(0x3d3160, .16, .6, -.85); const bloom = new THREE.Group(); bloom.position.set(0, 0, -1.25); gun.add(bloom); for (let i = 0; i < 6; i++) solid(geo.ball, 0xffffff, [.24, .24, .12], [Math.cos(i * 1.047) * .32, Math.sin(i * 1.047) * .32, 0], bloom, .035, INK); solid(geo.ball, 0xffd21f, [.2, .2, .16], [0, 0, .05], bloom, .035, INK); muzzle.set(0, 0, -1.45); kick = .25
    move = (now, since) => { bloom.rotation.z = now * 1.6; bloom.scale.setScalar(Math.min(1, .3 + since * .6)) }
  }
  return { group, muzzle, kick, update: move }
}
