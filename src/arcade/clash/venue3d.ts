/**
 * TEKNO K.O. — the three places in 3D: LA NOCHE (dance floor and booth), EL ESTUDIO and LA PUERTA.
 * Same units as the engine: x runs along the fight, y up, z towards the camera; the fight happens
 * on z = 0. Everything is built from code, merged by material and lit in flat steps of light.
 */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ClashStageName } from './scenery'

export interface Beat { /** Seconds of fight. */ time: number; /** 1 on the beat, falling to 0. */ pulse: number; beat: number; reduced: boolean }
export interface Venue {
  group: THREE.Group
  mood: { back: number; sky: number; soil: number; ambient: number; key: number; keyPower: number; /** Coloured light on the fighters from each side. */ left: number; right: number }
  update(b: Beat): void
  dispose(): void
}
type Color = THREE.ColorRepresentation
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }

/** Where each corner goes when the piece grows evenly: the ink line is drawn with it. */
const outward = (g: THREE.BufferGeometry) => {
  const p = g.attributes.position, n = g.attributes.normal, sum = new Map<string, number[]>(), key = (i: number) => `${Math.round(p.getX(i) * 8)},${Math.round(p.getY(i) * 8)},${Math.round(p.getZ(i) * 8)}`, out = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) { const k = key(i), v = sum.get(k); if (!v) sum.set(k, [n.getX(i), n.getY(i), n.getZ(i)]); else if (Math.abs(n.getX(i) * v[0] + n.getY(i) * v[1] + n.getZ(i) * v[2]) < Math.hypot(...v) * 0.98) { v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i) } }
  for (let i = 0; i < p.count; i++) { const v = sum.get(key(i))!, l = Math.hypot(...v) || 1; out.set(v.map(x => x / l), i * 3) }
  return new THREE.BufferAttribute(out, 3)
}
/** Collects coloured primitives and merges them into one geometry. */
export class Sculpt {
  private parts: THREE.BufferGeometry[] = []
  add(geometry: THREE.BufferGeometry, color: Color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone(); geometry.dispose()
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name)
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)))
    const c = new THREE.Color(color), n = g.attributes.position.count, colors = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); g.setAttribute('outward', outward(g)); this.parts.push(g); return this
  }
  box(color: Color, w: number, h: number, d: number, x = 0, y = 0, z = 0, round = 4, rx = 0, ry = 0, rz = 0) {
    const r = Math.min(round, w / 2.01, h / 2.01, d / 2.01)
    return this.add(r > 0.5 ? new RoundedBoxGeometry(w, h, d, 1, r) : new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz)
  }
  tube(color: Color, r: number, h: number, x = 0, y = 0, z = 0, rx = 0, rz = 0, top = r, sides = 18) { return this.add(new THREE.CylinderGeometry(top, r, h, sides), color, x, y, z, rx, 0, rz) }
  ball(color: Color, r: number, x = 0, y = 0, z = 0, sides = 16, rows = 12) { return this.add(new THREE.SphereGeometry(r, sides, rows), color, x, y, z) }
  ring(color: Color, r: number, thick: number, x = 0, y = 0, z = 0, rx = 0, ry = 0) { return this.add(new THREE.TorusGeometry(r, thick, 8, 28), color, x, y, z, rx, ry) }
  build() { const g = mergeGeometries(this.parts); for (const p of this.parts) p.dispose(); this.parts = []; return g }
}

function kit() {
  const trash: { dispose(): void }[] = [], group = new THREE.Group()
  const keep = <T extends { dispose(): void }>(o: T) => { trash.push(o); return o }
  const steps = keep(new THREE.DataTexture(new Uint8Array([88, 150, 210, 255]), 4, 1, THREE.RedFormat)); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true
  const toon = keep(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps }))
  // The same light as the fighters: violet shadows and darker towards the floor, where things stand.
  toon.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTall;').replace('#include <project_vertex>', '#include <project_vertex>\nvTall = (modelMatrix * vec4(transformed, 1.)).y;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTall;').replace('#include <opaque_fragment>', `float seen = dot(outgoingLight, vec3(.33)) / max(dot(diffuseColor.rgb, vec3(.33)), .02);
outgoingLight *= mix(vec3(.66, .56, .86), vec3(1.), smoothstep(.45, .85, seen)) * mix(.6, 1., smoothstep(-10., 120., vTall));
#include <opaque_fragment>`)
  }
  toon.customProgramCacheKey = () => 'tekno-place'
  const line = keep(new THREE.MeshBasicMaterial({ color: 0x0d0916, side: THREE.BackSide }))
  line.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 outward;').replace('#include <begin_vertex>', 'vec3 transformed = position + outward * 2.6;') }
  line.customProgramCacheKey = () => 'tekno-place-line'
  const glow = keep(new THREE.MeshBasicMaterial({ vertexColors: true }))
  const paint = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const c = canvas.getContext('2d')!; draw(c)
    const t = keep(new THREE.CanvasTexture(canvas)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
  }
  const soft = paint(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#ffffff66'); g.addColorStop(1, '#fff0'); c.fillStyle = g; c.fillRect(0, 0, 128, 128) })
  const put = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = group, shadow = false) => {
    const m = new THREE.Mesh(keep(geometry), material); m.position.set(x, y, z); m.castShadow = shadow; parent.add(m); return m
  }
  /** A solid thing with its ink line. */
  const solid = (geometry: THREE.BufferGeometry, x = 0, y = 0, z = 0, parent: THREE.Object3D = group) => { const m = put(geometry, toon, x, y, z, parent); m.add(new THREE.Mesh(geometry, line)); return m }
  const light = (color: Color, opacity: number, map: THREE.Texture | null = soft) => keep(new THREE.MeshBasicMaterial({ color, map, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true, fog: false }))
  /** Pool of coloured light lying on the floor. */
  const pool = (color: Color, x: number, z: number, w: number, d: number, opacity: number) => { const m = put(new THREE.PlaneGeometry(w, d), light(color, opacity), x, 1.5, z); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m }
  const halo = (color: Color, x: number, y: number, z: number, w: number, h: number, opacity: number) => { const m = put(new THREE.PlaneGeometry(w, h), light(color, opacity), x, y, z); m.renderOrder = 2; return m }
  const picture = (file: string) => { const t = keep(new THREE.TextureLoader().load(`/arcade/tekno-ko/${file}.webp`)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t }
  /** Soft shadow under something that stands on the floor. */
  const shade = (x: number, z: number, w: number, d: number, opacity = 0.5) => { const m = put(new THREE.PlaneGeometry(w, d), keep(new THREE.MeshBasicMaterial({ color: 0x05030a, map: soft, opacity, transparent: true, depthWrite: false, fog: false })), x, 1, z); m.rotation.x = -Math.PI / 2; return m }
  /**
   * People in one draw call: pictures of the sculpted crowd (scripts/tekno-sculpt/crowd.mjs), eight of them in five poses.
   * Each keeps their own rhythm in the shader. They look towards the fight; `calm` ones only watch it.
   */
  const crowd = (places: { x: number; y: number; z: number; s: number; tint: Color; calm?: boolean; who: number }[]) => {
    const uniforms = { uTime: { value: 0 }, uHop: { value: 0 } }, W = 184, H = 368
    const material = keep(new THREE.MeshBasicMaterial({ map: picture('publico'), transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }))
    material.onBeforeCompile = s => {
      Object.assign(s.uniforms, uniforms)
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uHop; attribute vec4 own; varying float vUp;')
        .replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
float turn = uTime * 2. + own.y * .3, hop = uHop > 0. ? abs(sin(turn * 3.14159)) : 0., beat = uHop > 0. ? floor(turn) : 0., tall = position.y / ${H}.;
transformed.y = position.y * (.97 + .03 * hop) + hop * uHop * (.5 + own.y) * (1. - own.w * .7);
transformed.x += sin(uTime * 3.14159 + own.y * 6.) * min(uHop, 14.) * .5 * tall;
float pose = own.w > .5 ? (mod(floor(beat / 8.) + floor(own.y * 7.), 3.) < 1. ? 4. : 0.) : mod(floor(own.y * 5.) + mod(beat, 2.) * 2. + floor(beat / 8.), 5.);
vUp = tall;`)
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2((own.x + mix(.006, .994, own.z > 0. ? uv.x : 1. - uv.x)) / 8., 1. - (pose + 1. - mix(.004, .996, uv.y)) / 5.);')
      // The vertex shader needs the pose before the picture is chosen.
      const body = s.vertexShader, at = body.indexOf('#include <uv_vertex>'), end = body.indexOf('\n', body.indexOf('vMapUv = vec2(')), pick = body.slice(at, end)
      s.vertexShader = (body.slice(0, at) + body.slice(end)).replace('vUp = tall;', `vUp = tall;\n${pick}`)
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(.42, .36, .56), vec3(1.), smoothstep(0., .62, vUp));')
    }
    material.customProgramCacheKey = () => 'tekno-crowd'
    // From the back to the front, so each one covers whoever is behind.
    const sorted = [...places].sort((a, b) => a.z - b.z), geometry = keep(new THREE.PlaneGeometry(W, H).translate(0, H / 2 - 6, 0)), own = new Float32Array(sorted.length * 4), mesh = keep(new THREE.InstancedMesh(geometry, material, sorted.length)), m = new THREE.Matrix4(), c = new THREE.Color()
    sorted.forEach((p, i) => {
      own.set([p.who, hash(p.x * 0.37 + i), p.x > 0 !== hash(i + 0.4) > 0.86 ? -1 : 1, p.calm ? 1 : 0], i * 4)
      mesh.setMatrixAt(i, m.makeScale(p.s, p.s, 1).setPosition(p.x, p.y, p.z)); mesh.setColorAt(i, c.set(p.tint))
    })
    geometry.setAttribute('own', new THREE.InstancedBufferAttribute(own, 4)); mesh.frustumCulled = false; mesh.renderOrder = 0.5; group.add(mesh)
    return uniforms
  }
  return { group, keep, toon, glow, soft, paint, put, solid, picture, shade, light, pool, halo, crowd, dispose() { for (const t of trash) t.dispose() } }
}

/** The DANZ daisy as a neon tube. */
const neonFlower = (size: number) => {
  const s = new Sculpt()
  for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i / 5 * Math.PI * 2; const petal = new THREE.TorusGeometry(size * 0.3, size * 0.035, 8, 24); petal.scale(1.35, 0.85, 1); petal.rotateZ(a); s.add(petal, 0xffffff, Math.cos(a) * size * 0.52, Math.sin(a) * size * 0.52, 0) }
  return s.ring(0xffffff, size * 0.12, size * 0.035).build()
}
/** The DANZ daisy, painted. */
const daisy = (c: CanvasRenderingContext2D, x: number, y: number, r: number, petal: string, heart: string, turn = 0) => {
  c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = petal
  for (let i = 0; i < 5; i++) { c.rotate(Math.PI * 0.4); c.beginPath(); c.ellipse(0, -r * 0.58, r * 0.3, r * 0.44, 0, 0, 7); c.fill() }
  c.fillStyle = heart; c.beginPath(); c.arc(0, 0, r * 0.24, 0, 7); c.fill(); c.restore()
}
/** Rays from a point, like an old fight poster. */
const rays = (c: CanvasRenderingContext2D, x: number, y: number, n: number, far: number, turn: number) => { c.beginPath(); for (let i = 0; i < n; i++) { const a = turn + i / n * Math.PI * 2, b = a + Math.PI / n; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far); c.lineTo(x + Math.cos(b) * far, y + Math.sin(b) * far) } c.fill() }
/** Four posters side by side, 256 by 384 each, a little torn and stained. */
const posters = (c: CanvasRenderingContext2D) => ([['DANZ', '#ffd23f', '#ff4f8f', '#1b1428'], ['TEKNO', '#ff4f8f', '#5b1a6e', '#fff4e0'], ['AFTER', '#1f9fb4', '#0f4a68', '#ffd23f'], ['K.O.', '#f4f0e6', '#e8213a', '#1b1428']] as const).forEach(([word, base, second, ink], i) => {
  const x = i * 256; c.save(); c.beginPath(); c.rect(x + 8, 8, 240, 368); c.clip(); c.fillStyle = base; c.fillRect(x, 0, 256, 384); c.fillStyle = second
  if (i === 1) for (let r = 150; r > 20; r -= 32) { c.beginPath(); c.arc(x + 128, 236, r, 0, 7); c.fillStyle = (r / 32 | 0) % 2 ? second : base; c.fill() } else if (i === 2) for (let y = 130; y < 384; y += 26) { c.beginPath(); c.moveTo(x, y); for (let k = 0; k <= 256; k += 16) c.lineTo(x + k, y + Math.sin(k / 26 + y) * 9); c.lineTo(x + 256, y + 13); c.lineTo(x, y + 13); c.fill() } else rays(c, x + 128, 236, 14, 340, 0.1)
  daisy(c, x + 128, 236, i === 2 ? 74 : 86, i === 1 ? '#ffd23f' : i === 3 ? '#1b1428' : '#fff4f8', i === 3 ? '#ffd23f' : ink, i * 0.3)
  c.fillStyle = ink; c.font = font(92); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(word, x + 128, 74, 216); c.fillRect(x + 24, 340, 208, 5); c.font = font(20); c.fillText('DANZ COLLECTIVE', x + 128, 358, 200)
  c.fillStyle = '#0000001c'; for (let k = 0; k < 14; k++) c.fillRect(x + hash(k + i) * 256, hash(k + i + 9) * 384, 3 + hash(k) * 40, 2); c.restore()
})
const font = (px: number) => `${px}px "Clash Anton", Impact, "Arial Black", Arial, sans-serif`

function night(): Venue {
  const k = kit(), { group } = k
  // Lit dance floor, tile by tile.
  const cols = 22, rows = 8, size = 104
  const gloss = k.paint(128, 128, c => {
    const g = c.createRadialGradient(64, 58, 6, 64, 64, 92); g.addColorStop(0, '#fff'); g.addColorStop(0.6, '#cfc8dc'); g.addColorStop(1, '#8b82a4'); c.fillStyle = g; c.fillRect(0, 0, 128, 128)
    c.strokeStyle = '#ffffffb0'; c.lineWidth = 3; c.strokeRect(5, 5, 118, 118); c.strokeStyle = '#4a4060'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, 125, 125)
    c.fillStyle = '#ffffff50'; c.beginPath(); c.moveTo(16, 60); c.lineTo(60, 14); c.lineTo(78, 14); c.lineTo(16, 78); c.fill(); c.beginPath(); c.moveTo(16, 92); c.lineTo(92, 14); c.lineTo(98, 14); c.lineTo(16, 99); c.fill()
  }), tileMat = k.keep(new THREE.MeshLambertMaterial({ map: gloss })), tiles = k.keep(new THREE.InstancedMesh(k.keep(new THREE.PlaneGeometry(size - 5, size - 5).rotateX(-Math.PI / 2)), tileMat, cols * rows))
  tiles.receiveShadow = true; tiles.frustumCulled = false; group.add(tiles)
  const m = new THREE.Matrix4(), tileX = (i: number) => (i % cols - (cols - 1) / 2) * size, tileZ = (i: number) => 290 - Math.floor(i / cols) * size
  for (let i = 0; i < cols * rows; i++) tiles.setMatrixAt(i, m.makeTranslation(tileX(i), 0, tileZ(i)))
  const under = k.put(new THREE.PlaneGeometry(cols * size + 1600, rows * size + 900), k.keep(new THREE.MeshLambertMaterial({ color: 0x120a22 })), 0, -4, -160); under.rotation.x = -Math.PI / 2
  const palette = [0x7a45ae, 0x563890, 0x663c9e].map(c => new THREE.Color(c)), hot = [0xff3d8b, 0xffa53a, 0x2fc6d6].map(c => new THREE.Color(c)), shade = new THREE.Color()

  const solid = new Sculpt(), lamps = new Sculpt()
  // Barrier with printed panels between the floor and the crowd.
  solid.box(0x2a2140, 2700, 58, 14, 0, 28, -470, 4); lamps.box(0xff4f8f, 2700, 5, 6, 0, 60, -466, 0)
  for (let x = -1300; x <= 1300; x += 130) solid.box(0x5a4f7a, 7, 66, 18, x, 32, -466, 2)
  // One printed sheet between every two posts.
  const banner = k.paint(1024, 180, c => { c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < 2; i++) { const x = i * 512; c.fillStyle = i ? '#3a1c4e' : '#231a3a'; c.fillRect(x, 0, 512, 180); c.fillStyle = i ? '#2fc6d6' : '#ff4f8f'; c.fillRect(x, 156, 512, 10); c.font = font(124); c.fillStyle = i ? '#2fc6d6' : '#fff4f8'; c.fillText(i ? 'K.O.' : 'DANZ', x + 200, 84, 230); daisy(c, x + 396, 80, 58, '#ffd23f', '#ff4f8f') } })
  banner.wrapS = THREE.RepeatWrapping; banner.repeat.x = 10; k.put(new THREE.PlaneGeometry(2600, 46), k.keep(new THREE.MeshLambertMaterial({ map: banner })), 0, 30, -459)
  // Booth.
  solid.box(0x1d1530, 620, 190, 150, 0, 95, -850, 10).box(0x3a2d5c, 660, 16, 180, 0, 196, -850, 6)
  for (let i = -4; i <= 4; i++) lamps.box(i % 2 ? 0xffb347 : 0xff4f8f, 46, 96, 4, i * 62, 96, -773, 0)
  for (const x of [-180, 180]) solid.box(0x15101f, 190, 24, 130, x, 214, -846, 6)
  solid.box(0x241b38, 120, 30, 120, 0, 216, -846, 6); for (let i = 0; i < 12; i++) lamps.box([0x2fd0ff, 0xffd23f, 0xff4f8f][i % 3], 12, 6, 12, -42 + (i % 4) * 28, 233, -880 + Math.floor(i / 4) * 30, 0)
  // Speaker stacks.
  const cones: THREE.Mesh[] = [], cone = new Sculpt().tube(0x4a3f66, 60, 12, 0, 0, 0, Math.PI / 2, 0, 60, 28).tube(0x17111f, 53, 14, 0, 0, 1, Math.PI / 2, 0, 53, 28).tube(0x3a3052, 46, 16, 0, 0, 2, Math.PI / 2, 0, 30, 28).tube(0x2a2240, 34, 20, 0, 0, 1, Math.PI / 2, 0, 24, 24).ball(0xb8add0, 19, 0, 0, 8).build(); k.keep(cone)
  for (const side of [-1, 1]) for (const [dx, top] of [[0, 4], [205, 3]]) for (let i = 0; i < top; i++) {
    const x = side * (520 + dx), y = 84 + i * 164; solid.box(0x3a2c58, 190, 156, 150, x, y, -800, 10).box(0x1d1530, 170, 138, 6, x, y, -726, 5); lamps.ring(i % 2 ? 0x5f86d8 : 0xb85fa0, 66, 3.4, x, y, -720)
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) solid.tube(0x9a8fba, 5, 5, x + a * 76, y + b * 60, -721, Math.PI / 2, 0, 5, 8)
    const c = new THREE.Mesh(cone, k.toon); c.position.set(x, y, -728); group.add(c); cones.push(c)
  }
  // Truss with moving heads.
  for (const y of [640, 690]) solid.tube(0x8f86ab, 7, 2600, 0, y, -430, 0, Math.PI / 2)
  for (let x = -1300; x < 1300; x += 74) solid.tube(0x766d92, 4, 92, x, 665, -430, 0, x % 148 ? 0.75 : -0.75, 4, 6)
  k.solid(solid.build()); k.put(lamps.build(), k.glow)
  // LED wall.
  const screen = document.createElement('canvas'); screen.width = 512; screen.height = 192
  const c = screen.getContext('2d')!, screenTex = k.keep(new THREE.CanvasTexture(screen)); screenTex.colorSpace = THREE.SRGBColorSpace
  k.put(new RoundedBoxGeometry(1430, 560, 30, 1, 10), k.keep(new THREE.MeshToonMaterial({ color: 0x1b1330 })), 0, 420, -1090)
  k.put(new THREE.PlaneGeometry(1390, 520), k.keep(new THREE.MeshBasicMaterial({ map: screenTex, fog: false })), 0, 420, -1072)
  let drawn = -1
  const wall = (b: Beat) => {
    const step = Math.floor(b.time * 12); if (step === drawn) return
    drawn = step; const hue = [['#ff3d8b', '#5c1546'], ['#ffa53a', '#5a2a12'], ['#2fc6d6', '#0d3f56']][(b.beat >> 3) % 3], t = b.reduced ? 0 : b.time
    c.fillStyle = '#150b26'; c.fillRect(0, 0, 512, 192); c.fillStyle = hue[1]; rays(c, 256, 120, 16, 420, t * 0.25)
    c.globalAlpha = 0.5; daisy(c, 256, 96, 74 + b.pulse * 8, '#ffd9ea', '#ffd23f', t * 0.5); c.globalAlpha = 1
    c.fillStyle = hue[0]; for (let i = 0; i < 32; i++) { const v = (0.3 + 0.7 * Math.abs(Math.sin(i * 1.7 + t * 3.1) * Math.cos(i * 0.6 - t * 2.3))) * (0.6 + b.pulse * 0.4); c.globalAlpha = 0.5; for (let j = 0; j < Math.round(v * 5); j++) c.fillRect(i * 16 + 2, 184 - j * 9, 12, 6) }
    c.globalAlpha = 1
    // Two halves, below the score and at each side of the booth, so nothing covers the name.
    c.font = font(118); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 12; c.strokeStyle = '#150b26'; for (const [word, x] of [['DA', 160], ['NZ', 352]] as const) c.strokeText(word, x, 134); c.fillStyle = hue[0]; c.globalAlpha = 0.72 + b.pulse * 0.28; for (const [word, x] of [['DA', 160], ['NZ', 352]] as const) c.fillText(word, x, 134); c.globalAlpha = 1
    c.fillStyle = '#0003'; for (let y = 0; y < 192; y += 4) c.fillRect(0, y, 512, 1.5)
    screenTex.needsUpdate = true
  }
  // The DJ, sculpted like the fighters and photographed in four poses.
  const djMap = k.picture('dj'); djMap.repeat.x = 0.25
  const dj = k.put(new THREE.PlaneGeometry(315, 378).translate(0, 189, 0), k.keep(new THREE.MeshBasicMaterial({ map: djMap, color: 0xe8dcff, transparent: true, depthWrite: false, fog: false })), 0, 196, -905); dj.renderOrder = 0.4
  const records = [-180, 180].map(x => { const r = k.solid(new Sculpt().tube(0x0d0a14, 62, 6).tube(0xffd23f, 20, 8).box(0xd9d0e8, 44, 8, 4, 38, 0, 0, 0).build(), x, 230, -846); return r })
  // Crowd in front of the booth.
  const places = Array.from({ length: 78 }, (_, i) => { const row = i % 3; return { x: -1290 + (i - row) / 3 * 103 + row * 34 + hash(i) * 22, y: -78 + row * 15, z: -520 - row * 74 - hash(i + 50) * 22, s: 0.9 + hash(i + 9) * 0.12, tint: [0xc0a8e4, 0x9074c4, 0x624c9c][row], who: ((i - row) / 3 * 3 + row * 5 + (hash(i >> 4) > 0.5 ? 1 : 0)) % 8 } })
  const dance = k.crowd(places)
  // Beams.
  const beamMap = k.paint(32, 128, g => { const l = g.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, '#fff'); l.addColorStop(0.5, '#ffffff55'); l.addColorStop(1, '#fff0'); g.fillStyle = l; g.fillRect(0, 0, 32, 128) })
  const beamGeo = k.keep(new THREE.CylinderGeometry(9, 92, 720, 20, 1, true).translate(0, -360, 0)), headGeo = k.keep(new Sculpt().box(0x2b2440, 40, 52, 40, 0, 0, 0, 8).tube(0xffffff, 17, 6, 0, -28, 0).build())
  const beams = Array.from({ length: 8 }, (_, i) => {
    const g = new THREE.Group(); g.position.set(-1050 + i * 300, 622, -430); group.add(g)
    const mat = k.light(0xffffff, 0.2, beamMap), b = new THREE.Mesh(beamGeo, mat); b.renderOrder = 3; g.add(new THREE.Mesh(headGeo, k.toon), b); return { g, mat }
  })
  const pools = [-620, 0, 620].map((x, i) => k.pool([0xff3d8b, 0xffa53a, 0x3f8fe0][i], x, -20, 760, 420, 0.22))
  const haze = k.halo(0xff4f8f, 0, 240, -640, 2600, 620, 0.16)
  const beamColors = [0xff4f8f, 0xffa24f, 0x4fa8ff]
  return {
    group, mood: { back: 0x0f0820, sky: 0xc9b8ff, soil: 0x6a3a78, ambient: 1.9, key: 0xfff0dc, keyPower: 2.1, left: 0xff4f9a, right: 0x3fc8ff },
    update(b) {
      for (let i = 0; i < cols * rows; i++) {
        const x = i % cols, y = Math.floor(i / cols), n = hash(i + (b.reduced ? 0 : (b.beat >> 1) * 31))
        shade.copy(palette[(x + y) % 3])
        if (n > 0.86) shade.lerp(hot[Math.floor(n * 100) % 3], 0.3 + b.pulse * 0.4)
        // Ring of light running out from the middle on every beat.
        const ring = b.reduced ? 0 : Math.max(0, 1 - Math.abs(Math.hypot(tileX(i), tileZ(i) * 1.6) / 110 - (1 - b.pulse) * 13) * 0.6); shade.lerp(hot[(b.beat >> 2) % 3], ring * 0.28)
        tiles.setColorAt(i, shade)
      }
      tiles.instanceColor!.needsUpdate = true
      wall(b); const pump = 1 + (b.reduced ? 0 : b.pulse * 0.35); for (const o of cones) o.scale.z = pump
      dance.uTime.value = b.time; dance.uHop.value = b.reduced ? 0 : 24
      if (!b.reduced) { djMap.offset.x = [0, 1, 0, 2, 0, 3][(b.beat >> 2) % 6] / 4; dj.scale.set(1 + b.pulse * 0.012, 1 - b.pulse * 0.025, 1); for (const r of records) r.rotation.y = -b.time * 4 }
      beams.forEach(({ g, mat }, i) => { const lit = b.reduced || (i + b.beat) % 4 !== 0; g.rotation.z = b.reduced ? 0 : Math.sin(b.time * 0.9 + i * 1.1) * 0.5; g.rotation.x = b.reduced ? 0 : Math.sin(b.time * 0.7 + i) * 0.25; mat.color.set(beamColors[(i + (b.beat >> 2)) % 3]); mat.opacity = lit ? 0.17 + b.pulse * 0.17 : 0.04 })
      pools.forEach((p, i) => { p.position.x = [-620, 0, 620][i] + (b.reduced ? 0 : Math.sin(b.time * 0.8 + i * 2) * 130); (p.material as THREE.MeshBasicMaterial).opacity = 0.16 + b.pulse * 0.12 })
      ;(haze.material as THREE.MeshBasicMaterial).opacity = 0.1 + b.pulse * 0.08
    },
    dispose: k.dispose,
  }
}

const brick = (k: ReturnType<typeof kit>, base: string, dark: string, joint: string) => {
  const t = k.paint(1024, 1024, c => {
    c.fillStyle = joint; c.fillRect(0, 0, 1024, 1024)
    for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) {
      const n = hash(y * 17 + (x + 8) % 8), m = hash(y * 5 + (x + 8) % 8 + 40), X = x * 128 + (y % 2) * 64 + 5, Y = y * 64 + 5, w = 119, h = 55
      c.fillStyle = n > 0.6 ? dark : base; c.beginPath(); c.roundRect(X, Y, w, h, 7); c.fill(); if (m > 0.8) { c.fillStyle = '#ffffff12'; c.fill() } else if (m < 0.2) { c.fillStyle = '#00000026'; c.fill() }
      // Light on the upper edge, shade below, and a chip or a crack here and there.
      c.fillStyle = '#ffffff20'; c.fillRect(X + 6, Y + 2, w - 12, 5); c.fillStyle = '#00000038'; c.fillRect(X + 6, Y + h - 8, w - 12, 7)
      if (n > 0.82) { c.fillStyle = joint; c.beginPath(); c.moveTo(X + w, Y); c.lineTo(X + w - 22 * m - 8, Y); c.lineTo(X + w, Y + 18); c.fill() }
      if (m > 0.86) { c.strokeStyle = '#00000060'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(X + 30, Y + 4); c.lineTo(X + 42, Y + 24); c.lineTo(X + 36, Y + 34); c.lineTo(X + 50, Y + 52); c.stroke() }
      c.fillStyle = '#00000022'; for (let i = 0; i < 4; i++) c.fillRect(X + 10 + hash(i + n * 90) * 95, Y + 12 + hash(i + m * 70) * 32, 5, 3)
    }
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t
}
/** Wall piece whose bricks keep their size. */
const wallPiece = (w: number, h: number) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 520, uv.getY(i) * h / 520); return g }

function workshop(): Venue {
  const k = kit(), { group } = k
  const planks = k.paint(1024, 512, c => { for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const n = hash(y * 13 + x * 5); c.fillStyle = ['#a8683c', '#9a5c34', '#b3744a', '#8f5530'][Math.floor(n * 4)]; const at = x * 300 + (y % 3) * 110; c.fillRect(at, y * 64, 298, 62); c.strokeStyle = '#5a301a55'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(at, y * 64 + 14 + i * 17); c.bezierCurveTo(at + 90, y * 64 + 6 + i * 20, at + 190, y * 64 + 26 + i * 14, at + 298, y * 64 + 14 + i * 17); c.stroke() } } })
  planks.wrapS = planks.wrapT = THREE.RepeatWrapping; planks.repeat.set(3, 1.4)
  const floor = k.put(new THREE.PlaneGeometry(3400, 1100), k.keep(new THREE.MeshLambertMaterial({ map: planks })), 0, 0, -200); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true
  const bricks = k.keep(new THREE.MeshLambertMaterial({ map: brick(k, '#8a4a3a', '#74392f', '#4a2622') })), Z = -620
  // The wall leaves a real hole for the window, so the city behind moves with the camera.
  k.put(wallPiece(1330, 900), bricks, -1005, 450, Z); k.put(wallPiece(1330, 900), bricks, 1005, 450, Z); k.put(wallPiece(680, 190), bricks, 0, 95, Z); k.put(wallPiece(680, 210), bricks, 0, 795, Z)
  const city = k.paint(1024, 512, c => {
    const sky = c.createLinearGradient(0, 0, 0, 512); sky.addColorStop(0, '#241a55'); sky.addColorStop(0.6, '#8a3f86'); sky.addColorStop(1, '#ff8a5a'); c.fillStyle = sky; c.fillRect(0, 0, 1024, 512); c.fillStyle = '#ffe9c0'; c.beginPath(); c.arc(760, 120, 38, 0, 7); c.fill()
    for (const [tone, base, step] of [['#4a2a6e', 230, 78], ['#261546', 310, 62]] as const) for (let i = 0; i < 1024 / step + 1; i++) { const h = 512 - base + hash(i + step) * 150; c.fillStyle = tone; c.fillRect(i * step, 512 - h, step - 4, h); for (let y = 512 - h + 14; y < 500; y += 20) for (let x = 8; x < step - 14; x += 15) if (hash(i * 31 + x + y * 3) > 0.55) { c.fillStyle = '#ffd98a'; c.fillRect(i * step + x, y, 7, 10); c.fillStyle = tone } }
  })
  k.put(new THREE.PlaneGeometry(2000, 1000), k.keep(new THREE.MeshBasicMaterial({ map: city, fog: false })), 0, 480, -1050)
  const s = new Sculpt(), lamps = new Sculpt()
  for (const x of [-340, -113, 113, 340]) s.box(0x3a2320, 16, 520, 26, x, 440, Z + 4, 3); for (const y of [186, 440, 694]) s.box(0x3a2320, 696, 16, 30, 0, y, Z + 4, 3)
  s.box(0x5a372c, 3400, 30, 16, 0, 15, Z + 10, 3)
  // Music corner: desk, two monitors, keyboard and speakers.
  s.box(0x6b4330, 520, 20, 190, -720, 176, -500, 6); for (const x of [-960, -480]) s.box(0x4a2d22, 18, 170, 170, x, 85, -500, 4)
  for (const x of [-830, -630]) s.box(0x17121f, 178, 116, 14, x, 268, -540, 6).box(0x17121f, 20, 30, 20, x, 200, -540, 2)
  s.box(0x201a2b, 330, 16, 74, -730, 194, -446, 5); for (let i = 0; i < 20; i++) s.box(i % 7 === 2 || i % 7 === 5 ? 0x201a2b : 0xf6efe0, 13, 8, 46, -876 + i * 15.4, 205, -442, 1)
  const cones: THREE.Mesh[] = [], cone = k.keep(new Sculpt().tube(0x17121f, 38, 16, 0, 0, 0, Math.PI / 2, 0, 28).ball(0xffb84a, 13, 0, 0, 5).build())
  for (const x of [-995, -470]) { s.box(0x2b2233, 108, 178, 100, x, 275, -520, 8).tube(0xffb84a, 17, 6, x, 328, -468, Math.PI / 2); const c = new THREE.Mesh(cone, k.toon); c.position.set(x, 250, -464); group.add(c); cones.push(c) }
  // 3D printing corner under the window.
  s.box(0x7a4d34, 560, 20, 170, 0, 170, -520, 6); for (const x of [-250, 250]) s.box(0x4a2d22, 18, 164, 150, x, 82, -520, 4)
  for (const x of [-140, 140]) { for (const dx of [-74, 74]) for (const dz of [-56, 56]) s.box(0xe9e2d2, 11, 176, 11, x + dx, 268, -520 + dz, 2); s.box(0xe9e2d2, 164, 14, 128, x, 356, -520, 3).box(0x2b2233, 164, 20, 128, x, 190, -520, 4).ring(0xff8a1f, 32, 11, x, 392, -520, 0.2) }
  s.box(0xff8a1f, 74, 54, 60, 0, 208, -500, 6)
  // Fashion corner: rail with garments, dress form and rolls of cloth.
  for (const x of [470, 940]) s.tube(0xd8d2e0, 7, 390, x, 195, -480); s.tube(0xd8d2e0, 7, 490, 705, 388, -480, 0, Math.PI / 2)
  const shirt = new THREE.Shape(); shirt.moveTo(-20, 0); shirt.quadraticCurveTo(0, -16, 20, 0); shirt.lineTo(64, -22); shirt.lineTo(52, -74); shirt.lineTo(36, -66); shirt.lineTo(40, -190); shirt.lineTo(-40, -190); shirt.lineTo(-36, -66); shirt.lineTo(-52, -74); shirt.lineTo(-64, -22)
  const garments = [0xe8213a, 0xf4f0e6, 0x2f6fe0, 0x1b1526, 0xffb020, 0x2f9e57].map((color, i) => { const g = new THREE.Group(); g.position.set(512 + i * 76, 384, -480); group.add(g); k.solid(new Sculpt().add(new THREE.ExtrudeGeometry(shirt, { depth: 20, bevelEnabled: true, bevelSize: 4, bevelThickness: 4, bevelSegments: 1 }), color, 0, -26, -10, 0, 0.55).tube(0xd8d2e0, 3, 30, 0, -12, 0).build(), 0, 0, 0, g); return g })
  const form = new THREE.LatheGeometry([[0, 0], [40, 0], [52, 40], [36, 96], [50, 150], [44, 186], [14, 202], [13, 226], [0, 228]].map(([x, y]) => new THREE.Vector2(x, y)), 20)
  s.add(form, 0xe8d3b0, 1070, 150, -440).tube(0x4a2d22, 8, 150, 1070, 75, -440).tube(0x4a2d22, 44, 10, 1070, 5, -440).box(0xffd23f, 8, 150, 4, 1062, 250, -392, 0)
  for (let i = 0; i < 5; i++) s.tube([0x2fc6d6, 0xff4f8f, 0xffd23f, 0x7a5cff, 0xf4f0e6][i], 22, 210, -1180 + i * 40, 105 + (i % 2) * 12, -540 + (i % 3) * 20, 0.08, (hash(i) - 0.5) * 0.12)
  // Shelves with records and plants over the desk, a rug, posters and boxes ready to be sent.
  for (const [x, y, w] of [[-740, 392, 520], [-740, 512, 520]] as const) { s.box(0x6b4330, w, 12, 70, x, y, -580, 3); for (const dx of [-w / 2 + 30, w / 2 - 30]) s.box(0x3a2320, 10, 26, 50, x + dx, y - 18, -585, 2) }
  for (let i = 0; i < 44; i++) { const top = i % 2, n = hash(i + 3), x = -965 + (i >> 1) * 15.5 + (top ? 90 : 0); s.box([0xe8455a, 0x2fa8b8, 0xf0c040, 0x6a50c8, 0xf0e8d8, 0x2b2233, 0xff8a3a][Math.floor(n * 7)], 11, 62 + n * 10, 52, x, (top ? 518 : 398) + 32 + n * 5, -580, 1, 0, 0, n > 0.9 ? 0.12 : 0) }
  const plant = (x: number, y: number, z: number, size: number) => { s.tube(0xd8683c, 17 * size, 32 * size, x, y + 16 * size, z, 0, 0, 23 * size, 14); for (let i = 0; i < 11; i++) { const a = i * 2.4, tilt = 0.35 + hash(i + x) * 0.75, leaf = new THREE.SphereGeometry(1, 8, 6); leaf.scale(9 * size, 44 * size, 3.4 * size); leaf.translate(0, 40 * size, 0); leaf.rotateX(tilt); leaf.rotateY(a); s.add(leaf, i % 3 ? 0x3f9a58 : 0x2c7548, x, y + 30 * size, z) } }
  plant(-560, 518, -575, 0.8); plant(-415, 0, -500, 2); plant(395, 0, -540, 1.7); plant(255, 180, -540, 0.7)
  for (const [x, y, w, tone] of [[420, 40, 130, 0xc89058], [432, 112, 100, 0xb87e48]] as const) s.box(tone, w, 76, 90, x + 700, y, -400, 3).box(0xf0e0c0, 16, 77, 91, x + 700, y, -400, 1)
  const art = k.paint(1024, 384, posters); k.put(new THREE.PlaneGeometry(640, 240), k.keep(new THREE.MeshLambertMaterial({ map: art })), -1330, 430, Z + 6)
  const rug = k.paint(1024, 512, c => { c.fillStyle = '#5a2348'; c.beginPath(); c.ellipse(512, 256, 508, 252, 0, 0, 7); c.fill(); for (const [r, tone] of [[0.92, '#f0c04c'], [0.87, '#a8325c'], [0.62, '#f3e2c4'], [0.57, '#2a6a78']] as const) { c.fillStyle = tone; c.beginPath(); c.ellipse(512, 256, 508 * r, 252 * r, 0, 0, 7); c.fill() } for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; c.save(); c.translate(512 + Math.cos(a) * 382, 256 + Math.sin(a) * 189); c.scale(1, 0.5); daisy(c, 0, 0, 34, '#ffd9a0', '#5a2348', a); c.restore() } c.save(); c.translate(512, 256); c.scale(1, 0.5); daisy(c, 0, 0, 230, '#ffb0c8', '#ffd23f'); c.restore() })
  const mat = k.put(new THREE.PlaneGeometry(1240, 380), k.keep(new THREE.MeshLambertMaterial({ map: rug, color: 0xa89a9a, transparent: true, depthWrite: false })), 0, 0.6, 20); mat.rotation.x = -Math.PI / 2; mat.receiveShadow = true
  for (const [x, z, w] of [[-720, -470, 700], [0, -490, 720], [705, -450, 620], [-415, -495, 130], [395, -535, 120], [1120, -395, 230]] as const) k.shade(x, z, w, 170, 0.6)
  // Hanging bulbs.
  const bulbs = Array.from({ length: 7 }, (_, i) => { const g = new THREE.Group(); g.position.set(-960 + i * 320, 900, -330); group.add(g); k.solid(new Sculpt().tube(0x1a1012, 2.5, 330, 0, -165, 0).tube(0x2b2233, 13, 26, 0, -330, 0).build(), 0, 0, 0, g); k.put(new Sculpt().ball(0xfff0c8, 19, 0, -356, 0).build(), k.glow, 0, 0, 0, g); const h = new THREE.Mesh(new THREE.PlaneGeometry(210, 210), k.light(0xffb45a, 0.4)); k.keep(h.geometry); h.position.y = -356; h.renderOrder = 3; g.add(h); return { g, h } })
  k.solid(s.build()); k.put(lamps.box(0xffb84a, 5, 5, 5, 0, -50, 0, 0).build(), k.glow)
  const flower = k.put(neonFlower(150), k.keep(new THREE.MeshBasicMaterial({ color: 0xff86b4 })), -360, 560, Z + 34); flower.position.x = 520
  const flowerGlow = k.halo(0xff4f8f, 520, 560, Z + 26, 620, 560, 0.5)
  // Working screens and a vase that grows layer by layer.
  const screen = document.createElement('canvas'); screen.width = 256; screen.height = 80; const c = screen.getContext('2d')!, tex = k.keep(new THREE.CanvasTexture(screen)); tex.colorSpace = THREE.SRGBColorSpace
  const screenMat = k.keep(new THREE.MeshBasicMaterial({ map: tex })); [-830, -630].forEach((x, i) => { const g = new THREE.PlaneGeometry(162, 100), uv = g.attributes.uv; for (let n = 0; n < uv.count; n++) uv.setX(n, (uv.getX(n) + i) / 2); k.put(g, screenMat, x, 268, -531) })
  const vaseGeo = k.keep(new THREE.LatheGeometry(Array.from({ length: 13 }, (_, i) => new THREE.Vector2(24 + Math.sin(i * 0.55) * 13, i * 9)), 8)), vaseMat = k.keep(new THREE.MeshToonMaterial({ color: 0xff8a1f, side: THREE.DoubleSide }))
  const prints = [-140, 140].map(x => { const v = new THREE.Mesh(vaseGeo, vaseMat); v.position.set(x, 201, -520); group.add(v); const head = k.solid(new Sculpt().box(0x2b2233, 34, 26, 30, 0, 14, 0, 4).tube(0xffd23f, 3, 14, 0, -3, 0, 0, 0, 8).box(0x8f86ab, 160, 6, 6, 0, 16, 0, 1).build(), x, 215, -520); return { v, head, x } })
  const watching = [[-1130, -360, 0], [-1230, -300, 3], [1190, -330, 4], [1270, -250, 5], [-1040, -330, 7], [-335, -455, 6], [560, -400, 2], [1050, -370, 1]] as const
  const dance = k.crowd(watching.map(([x, z, who]) => ({ x, y: 0, z, s: 0.98, tint: 0xe2c4b0, who, calm: true }))); for (const [x, z] of watching) k.shade(x + 6, z + 4, 150, 60)
  const pools = [-560, 120, 760].map(x => k.pool(0xffb45a, x, -40, 780, 420, 0.24))
  let drawn = -1
  return {
    group, mood: { back: 0x2a1716, sky: 0xffe6c8, soil: 0x8a5038, ambient: 1.9, key: 0xfff2da, keyPower: 2, left: 0xffb25a, right: 0xff6fa8 },
    update(b) {
      const t = b.reduced ? 0 : b.time
      bulbs.forEach(({ g, h }, i) => { g.rotation.z = Math.sin(t * 1.1 + i) * 0.03; (h.material as THREE.MeshBasicMaterial).opacity = 0.3 + b.pulse * 0.2 })
      garments.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.6 + i * 0.8) * 0.045 }); for (const o of cones) o.scale.z = 1 + (b.reduced ? 0 : b.pulse * 0.4)
      prints.forEach(({ v, head, x }, i) => { const grown = b.reduced ? 0.8 : (t * 0.035 + i * 0.4) % 1; v.scale.y = Math.max(0.04, grown); head.position.set(x + Math.sin(t * 5 + i) * 26, 213 + grown * 108, -520) })
      ;(flowerGlow.material as THREE.MeshBasicMaterial).opacity = 0.34 + b.pulse * 0.24; for (const p of pools) (p.material as THREE.MeshBasicMaterial).opacity = 0.2 + b.pulse * 0.08
      dance.uTime.value = b.time; dance.uHop.value = b.reduced ? 0 : 13
      const step = Math.floor(b.time * 10); if (step === drawn) return
      drawn = step; c.fillStyle = '#141026'; c.fillRect(0, 0, 256, 80)
      for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) if (hash(y * 9 + x) > 0.35) { c.fillStyle = ['#2fc6d6', '#ffb347', '#7ddc7a', '#ff5f8f', '#7a8cff'][y]; c.fillRect(6 + x * 15, 8 + y * 13, 12, 9) }
      c.fillStyle = '#fff'; c.fillRect(6 + (t * 30) % 116, 4, 2, 70)
      for (let i = 0; i < 20; i++) { const h = 6 + Math.abs(Math.sin(i * 1.3 + t * 5)) * 50 * (0.5 + b.pulse * 0.5); c.fillStyle = i > 14 ? '#ff5f8f' : '#2fc6d6'; c.fillRect(134 + i * 6, 74 - h, 4, h) }
      tex.needsUpdate = true
    },
    dispose: k.dispose,
  }
}

function door(): Venue {
  const k = kit(), { group } = k, Z = -440
  // Wet street: the neon is painted upside down on it.
  const street = k.paint(1024, 512, c => {
    c.fillStyle = '#2a2c46'; c.fillRect(0, 0, 1024, 512); for (let i = 0; i < 1500; i++) { c.fillStyle = hash(i) > 0.5 ? '#3b3e60' : '#20223a'; c.fillRect(hash(i + 0.3) * 1024, hash(i + 0.7) * 512, 3, 2) }
    c.fillStyle = '#4a4d70'; c.fillRect(0, 0, 1024, 74); c.fillStyle = '#1b1c30'; for (let x = 0; x < 1024; x += 64) c.fillRect(x, 0, 2, 74); c.fillRect(0, 72, 1024, 6)
    c.globalCompositeOperation = 'lighter'; for (const [x, w, color] of [[512, 150, '#ff3d8b'], [300, 90, '#2f8fd6'], [724, 90, '#ffa53a']] as const) { const g = c.createLinearGradient(0, 70, 0, 430); g.addColorStop(0, `${color}aa`); g.addColorStop(1, `${color}00`); c.fillStyle = g; for (let i = 0; i < 18; i++) c.fillRect(x - w / 2 + hash(i + x) * w, 78 + hash(i) * 60, 8 + hash(i + 4) * 26, 250) }
  })
  const floor = k.put(new THREE.PlaneGeometry(3400, 900), k.keep(new THREE.MeshLambertMaterial({ map: street })), 0, 0, 10); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true
  const bricks = k.keep(new THREE.MeshLambertMaterial({ map: brick(k, '#4d3a68', '#3e2f58', '#251a3a') }))
  k.put(wallPiece(1480, 1000), bricks, -960, 500, Z); k.put(wallPiece(1480, 1000), bricks, 960, 500, Z); k.put(wallPiece(440, 620), bricks, 0, 690, Z)
  // Inside: pink light, haze and silhouettes dancing far behind the doorway.
  k.put(new THREE.PlaneGeometry(1500, 760), k.keep(new THREE.MeshBasicMaterial({ color: 0x8f1d5c, fog: false })), 0, 330, -1150)
  const glow = k.halo(0xff5fa8, 0, 220, -1100, 1100, 900, 0.8), spill = k.pool(0xff4f9a, 0, -250, 720, 620, 0.5)
  const people = Array.from({ length: 34 }, (_, i) => i < 14
    ? { x: -330 + (i % 7) * 110, y: 0, z: -640 - Math.floor(i / 7) * 170, s: 0.96, who: (i * 3 + (i > 6 ? 2 : 0)) % 8, tint: i < 7 ? 0xb0407c : 0x8a2a64, calm: false }
    // The queue along the wall.
    : { x: (i % 2 ? 1 : -1) * (440 + Math.floor((i - 14) / 2) * 96 + hash(i) * 20), y: 0, z: -330 + hash(i + 3) * 40, s: 1, who: ((i - 14 >> 1) * 3 + i % 2 * 4) % 8, tint: 0xc4b8e8, calm: i % 5 !== 0 })
  const dance = k.crowd(people); for (const p of people.slice(14)) k.shade(p.x + 6, p.z + 4, 150, 60)
  const s = new Sculpt(), lamps = new Sculpt()
  s.box(0x1b1428, 40, 400, 90, -228, 200, Z + 12, 6).box(0x1b1428, 40, 400, 90, 228, 200, Z + 12, 6).box(0x1b1428, 496, 44, 100, 0, 398, Z + 12, 6)
  for (const side of [-1, 1]) s.box(0x3a2850, 24, 370, 190, side * 214, 186, Z - 96, 4)
  lamps.box(0xff5fa8, 6, 370, 6, -204, 186, Z + 56, 0).box(0xff5fa8, 6, 370, 6, 204, 186, Z + 56, 0).box(0xff5fa8, 414, 6, 6, 0, 374, Z + 56, 0)
  for (let i = 0; i < 13; i++) lamps.ball(i % 2 ? 0xffd9a0 : 0xffb060, 8, -216 + i * 36, 398, Z + 66, 10, 8)
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) lamps.ball(i % 2 ? 0xffd9a0 : 0xffb060, 8, side * 228, 40 + i * 42, Z + 61, 10, 8)
  const tag = k.paint(512, 256, c => { c.lineJoin = 'round'; c.lineCap = 'round'; c.font = font(150); c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(256, 128); c.rotate(-0.09); c.lineWidth = 26; c.strokeStyle = '#150d24'; c.strokeText('DANZ', 0, 0, 440); c.lineWidth = 12; c.strokeStyle = '#fff4f8'; c.strokeText('DANZ', 0, 0, 440); const g = c.createLinearGradient(0, -70, 0, 70); g.addColorStop(0, '#2fe0d0'); g.addColorStop(1, '#6a4cff'); c.fillStyle = g; c.fillText('DANZ', 0, 0, 440); c.restore(); c.fillStyle = '#6a4cff'; for (const x of [130, 226, 330, 402]) { c.fillRect(x, 170, 5, 30 + hash(x) * 44) } })
  for (const side of [-1, 1]) k.put(new THREE.PlaneGeometry(330, 165), k.keep(new THREE.MeshLambertMaterial({ map: tag, transparent: true, depthWrite: false })), side * 1140, 330, Z + 3)
  // Red carpet, posts and ropes.
  s.box(0xa81f3c, 330, 3, 250, 0, 1.5, Z + 160, 0)
  const rope = (x1: number, z1: number, x2: number, z2: number) => { const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x1, 100, z1), new THREE.Vector3((x1 + x2) / 2, 52, (z1 + z2) / 2), new THREE.Vector3(x2, 100, z2)); s.add(new THREE.TubeGeometry(curve, 14, 7, 8), 0xd8283f) }
  for (const side of [-1, 1]) {
    const posts = [[190, Z + 80], [190, Z + 230], [390, Z + 230], [640, Z + 230], [890, Z + 230], [1140, Z + 230]].map(([x, z]) => [x * side, z])
    posts.forEach(([x, z], i) => { s.tube(0xe0b040, 6, 104, x, 52, z).tube(0xe0b040, 26, 8, x, 4, z).ball(0xffd86a, 11, x, 110, z); if (i) rope(posts[i - 1][0], posts[i - 1][1], x, z) })
    // Wall lamps, posters, pipes and bins.
    s.box(0x1b1428, 40, 60, 40, side * 330, 330, Z + 20, 8); lamps.ball(0xffd9a0, 17, side * 330, 292, Z + 26)
    s.tube(0x6a5a8a, 11, 1000, side * 1180, 500, Z + 16).box(0x2f6f5a, 130, 150, 90, side * 1260, 75, Z + 90, 10).box(0x24564a, 140, 18, 98, side * 1260, 156, Z + 90, 6)
  }
  k.solid(s.build()); k.put(lamps.build(), k.glow)
  const poster = k.paint(1024, 384, posters)
  for (const x of [-720, 720]) k.put(new THREE.PlaneGeometry(560, 210), k.keep(new THREE.MeshLambertMaterial({ map: poster })), x, 330, Z + 4)
  // Sign.
  const sign = k.paint(1024, 256, c => { c.font = font(170); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; for (const [w, color] of [[34, '#ff2f6d33'], [20, '#ff2f6d88'], [9, '#ff86b4']] as const) { c.lineWidth = w; c.strokeStyle = color; c.strokeText('TEKNO K.O.', 512, 130, 960) } c.fillStyle = '#fff4f8'; c.fillText('TEKNO K.O.', 512, 130, 960) })
  const signMat = k.keep(new THREE.MeshBasicMaterial({ map: sign, transparent: true, depthWrite: false, fog: false })), board = k.put(new THREE.PlaneGeometry(860, 215), signMat, 0, 530, Z + 40); board.renderOrder = 3
  const signGlow = k.halo(0xff3d8b, 0, 520, Z + 20, 1300, 520, 0.5)
  const flowers = [-1, 1].map(side => k.put(neonFlower(74), k.keep(new THREE.MeshBasicMaterial({ color: side > 0 ? 0xffc46a : 0x6fd8ff })), side * 520, 545, Z + 34))
  const pools = [-1, 1].map(side => k.pool(side > 0 ? 0xffa53a : 0x3f9fe0, side * 560, 20, 760, 420, 0.24))
  // Rain.
  const drops = 220, rainGeo = new THREE.BufferGeometry(), pos = new Float32Array(drops * 6); rainGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
  const rain = new THREE.LineSegments(k.keep(rainGeo), k.keep(new THREE.LineBasicMaterial({ color: 0xa8c4ff, transparent: true, opacity: 0.34 }))); rain.frustumCulled = false; group.add(rain)
  return {
    group, mood: { back: 0x120d24, sky: 0xb0b8ff, soil: 0x5a3a72, ambient: 1.9, key: 0xe8ecff, keyPower: 2, left: 0x4fb8ff, right: 0xffa04f },
    update(b) {
      const flick = b.reduced ? 1 : hash(Math.floor(b.time * 14)) > 0.96 ? 0.45 : 0.86 + b.pulse * 0.14; signMat.color.setScalar(flick); (signGlow.material as THREE.MeshBasicMaterial).opacity = 0.4 * flick
      ;(glow.material as THREE.MeshBasicMaterial).opacity = 0.5 + b.pulse * 0.4; (spill.material as THREE.MeshBasicMaterial).opacity = 0.34 + b.pulse * 0.26
      for (const p of pools) (p.material as THREE.MeshBasicMaterial).opacity = 0.2 + b.pulse * 0.08
      flowers.forEach((f, i) => { f.rotation.z = b.reduced ? 0 : Math.sin(b.time + i) * 0.08 })
      dance.uTime.value = b.time; dance.uHop.value = b.reduced ? 0 : 14
      rain.visible = !b.reduced; if (b.reduced) return
      for (let i = 0; i < drops; i++) { const y = 900 - (hash(i) * 900 + b.time * (1300 + hash(i + 2) * 500)) % 900, x = (hash(i + 5) - 0.5) * 2600 + y * 0.06, z = -390 + hash(i + 8) * 620; pos.set([x, y, z, x + 3, y + 46, z], i * 6) }
      rainGeo.attributes.position.needsUpdate = true
    },
    dispose: k.dispose,
  }
}

export const buildVenue = (name: ClashStageName): Venue => name === 'estudio' ? workshop() : name === 'puerta' ? door() : night()
