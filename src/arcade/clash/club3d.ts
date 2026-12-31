/**
 * TEKNO K.O. — what every place shares when the night catches fire: follow spots, confetti in the
 * winner's colour and the front row with their arms up. It lives over the veil, so it always shines.
 */
import * as THREE from 'three'
import { QUIET, type Mood } from './buzz'
import { kit, type Beat } from './venue3d'

const HIGH = 860, FLAKES = 130
export interface Party { group: THREE.Group; /** `at` is where each fighter stands, from the middle of the stage. */ update(b: Beat, at: readonly [number, number], colors: readonly [number, number]): void; dispose(): void }

export function buildParty(): Party {
  const k = kit(), { group } = k, over = (o: THREE.Object3D, order: number) => { o.renderOrder = order; o.frustumCulled = false; return o }
  // Follow spots: a cone from the ceiling and its pool on the floor.
  const cone = k.paint(128, 128, c => {
    const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#ffffff70'); g.addColorStop(1, '#ffffff26'); c.fillStyle = g; c.fillRect(0, 0, 128, 128)
    c.globalCompositeOperation = 'destination-in'; const w = c.createLinearGradient(0, 0, 128, 0); w.addColorStop(0, '#fff0'); w.addColorStop(0.24, '#fff'); w.addColorStop(0.76, '#fff'); w.addColorStop(1, '#fff0'); c.fillStyle = w; c.fillRect(0, 0, 128, 128)
  })
  // Many slices, so the picture does not bend in a trapezium.
  const beam = k.keep(new THREE.PlaneGeometry(1, 1, 1, 12).translate(0, -0.5, 0)), p = beam.attributes.position
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (36 - p.getY(i) * 250))
  const spots = [0, 1].map(i => {
    const light = k.light(0xffffff, 0, cone), ray = new THREE.Mesh(beam, light), pool = k.pool(0xffffff, 0, 0, 380, 150, 0)
    light.depthTest = false; ray.position.set(i ? 420 : -420, HIGH, -26); group.add(over(ray, 6.6)); over(pool, 6.7)
    return { ray, light, pool, spot: pool.material as THREE.MeshBasicMaterial, x: 0 }
  })
  // Confetti: one draw call, moved by the graphics card.
  const flake = k.keep(new THREE.PlaneGeometry(13, 8)), seeds = new Float32Array(FLAKES * 4)
  for (let i = 0; i < FLAKES; i++) seeds.set([(i * 0.618) % 1, (i * 0.381 + 0.13) % 1, (i * 0.727) % 1, i % 3], i * 4)
  flake.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4))
  const fall = { uAge: { value: 0 }, uFrom: { value: 0 }, uTone: { value: new THREE.Color() } }
  const paper = k.keep(new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false }))
  paper.onBeforeCompile = s => {
    Object.assign(s.uniforms, fall)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uAge, uFrom; attribute vec4 seed; varying float vKind, vFace;').replace('#include <begin_vertex>', `
float t = max(0., uAge - seed.z * .5), spin = t * (5. + seed.y * 7.) + seed.x * 6.;
// Fired from both sides of the winner, and then it floats down.
float side = seed.x > .5 ? 1. : -1., up = 1. - exp(-t * 2.6);
vec3 transformed = vec3(position.x * cos(spin * .7) - position.y * sin(spin * .7), (position.x * sin(spin * .7) + position.y * cos(spin * .7)) * cos(spin), 0.);
float high = 20. + up * (330. + seed.z * 330.) - max(0., t - .5) * (120. + seed.y * 90.); if (uAge <= 0. || high < 6.) transformed *= 0.;
transformed.x += uFrom + side * (90. + up * (80. + seed.y * 480.)) + sin(t * 2.4 + seed.x * 20.) * 24.;
transformed.y += high;
transformed.z += 30.; vKind = seed.w; vFace = cos(spin);`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTone; varying float vKind, vFace;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = (vKind < .5 ? uTone : vKind < 1.5 ? vec3(1., .96, .9) : mix(uTone, vec3(1.), .45)) * (.62 + .38 * abs(vFace));')
  }
  paper.customProgramCacheKey = () => 'tekno-confetti'
  const confetti = k.keep(new THREE.InstancedMesh(flake, paper, FLAKES)), one = new THREE.Matrix4(); for (let i = 0; i < FLAKES; i++) confetti.setMatrixAt(i, one)
  group.add(over(confetti, 16)); confetti.visible = false
  // The front row, almost black against the light: only when nobody is fighting.
  const front = new THREE.Group(), row = k.crowd(Array.from({ length: 15 }, (_, i) => ({ x: -770 + i * 110 + (i * 37) % 30, y: 0, z: i % 2 * 6, s: 1.05 + (i * 7 % 5) * 0.03, tint: 0x1c1430, who: (i * 3 + 1) % 8 }))), people = group.children[group.children.length - 1] as THREE.InstancedMesh
  ;(people.material as THREE.Material).depthTest = false; front.add(over(people, 20)); group.add(front)
  const tone = new THREE.Color(), white = new THREE.Color(0xffffff)
  return {
    group,
    update(b, at, colors) {
      const mood: Readonly<Mood> = b.mood ?? QUIET, since = b.reduced ? 1 : Math.max(0, Math.min(1, (mood.partyAge - 0.4) * 4)), moment = Math.max(mood.drop, mood.party * since)
      spots.forEach((s, i) => {
        // While they walk in, one each; then both for whoever has the moment.
        const goal = moment > mood.entry ? mood.x + (i ? 34 : -34) : at[i]; s.x += (goal - s.x) * (b.reduced ? 1 : 0.16)
        const power = Math.max(mood.entry * 0.75, moment), dx = s.x - s.ray.position.x
        s.ray.rotation.z = Math.atan2(dx, HIGH); s.ray.scale.set(1, Math.hypot(dx, HIGH), 1); s.pool.position.x = s.x
        s.light.color.set(moment > mood.entry ? mood.color : colors[i]).lerp(white, 0.45); s.spot.color.copy(s.light.color)
        const dark = mood.drop > 0.3 && mood.dropAge < 0.16 && !b.reduced
        s.light.opacity = dark ? 0 : power * (0.3 + b.pulse * 0.1); s.spot.opacity = dark ? 0 : power * 0.6; s.ray.visible = s.pool.visible = power > 0.02
      })
      confetti.visible = !b.reduced && mood.party > 0.1 && mood.partyAge > 0.75 && mood.partyAge < (mood.won ? 9 : 3.4)
      // The last K.O. fires twice.
      if (confetti.visible) { fall.uAge.value = mood.won ? (mood.partyAge - 0.75) % 4.2 : mood.partyAge - 0.75; fall.uFrom.value = mood.x; fall.uTone.value.copy(tone.set(mood.color)); confetti.count = mood.won ? FLAKES : FLAKES / 2 | 0 }
      const up = b.reduced ? 0 : Math.max(mood.drop, mood.party * since); front.visible = up > 0.02
      if (front.visible) { front.position.set(0, -470 + up * 92, 190); row(b, 22) }
    },
    dispose: k.dispose,
  }
}
