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

/** Collects coloured primitives and merges them into one geometry. */
export class Sculpt {
  private parts: THREE.BufferGeometry[] = []
  add(geometry: THREE.BufferGeometry, color: Color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone(); geometry.dispose()
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name)
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)))
    const c = new THREE.Color(color), n = g.attributes.position.count, colors = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); this.parts.push(g); return this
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
  const glow = keep(new THREE.MeshBasicMaterial({ vertexColors: true }))
  const paint = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const c = canvas.getContext('2d')!; draw(c)
    const t = keep(new THREE.CanvasTexture(canvas)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
  }
  const soft = paint(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#ffffff66'); g.addColorStop(1, '#fff0'); c.fillStyle = g; c.fillRect(0, 0, 128, 128) })
  const put = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = group, shadow = false) => {
    const m = new THREE.Mesh(keep(geometry), material); m.position.set(x, y, z); m.castShadow = shadow; parent.add(m); return m
  }
  const light = (color: Color, opacity: number, map: THREE.Texture | null = soft) => keep(new THREE.MeshBasicMaterial({ color, map, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true, fog: false }))
  /** Pool of coloured light lying on the floor. */
  const pool = (color: Color, x: number, z: number, w: number, d: number, opacity: number) => { const m = put(new THREE.PlaneGeometry(w, d), light(color, opacity), x, 1.5, z); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m }
  const halo = (color: Color, x: number, y: number, z: number, w: number, h: number, opacity: number) => { const m = put(new THREE.PlaneGeometry(w, h), light(color, opacity), x, y, z); m.renderOrder = 2; return m }
  /** Dancers in one draw call; every body hops with its own phase in the shader. */
  const crowd = (places: { x: number; y: number; z: number; s: number; color: Color }[]) => {
    const uniforms = { uTime: { value: 0 }, uHop: { value: 0 } }
    const material = keep(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps }))
    material.onBeforeCompile = s => {
      Object.assign(s.uniforms, uniforms)
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uHop;')
        .replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
#ifdef USE_INSTANCING
float own = fract(instanceMatrix[3].x * .173 + instanceMatrix[3].z * .057);
float hop = abs(sin((uTime * 2. + own * .3) * 3.14159));
transformed.y += hop * uHop * (.6 + own);
transformed.x += sin((uTime + own * 2.) * 3.14159) * uHop * .5 * smoothstep(20., 160., position.y);
if (position.y > 178.) transformed.x += sin(uTime * 6.28 + own * 9.) * uHop * .8;
#endif`)
    }
    material.customProgramCacheKey = () => 'tekno-crowd'
    const kinds = [0, 1, 2].map(kind => {
      const s = new Sculpt(), body = kind === 1 ? 0xffffff : 0xe8e0f4
      s.box(body, 62, 82, 34, 0, 108, 0, 16).ball(0xffd9c0, 25, 0, 176, 0, 10, 7).box(0x3a3348, 24, 74, 26, -16, 34, 0, 0).box(0x3a3348, 24, 74, 26, 16, 34, 0, 0)
      s.ball(kind === 2 ? 0x9a5a34 : 0x33283c, 27, 0, 183, -5, 10, 7)
      s.box(0x1b1428, 6, 6, 4, -9, 176, 23, 0).box(0x1b1428, 6, 6, 4, 9, 176, 23, 0).box(kind ? 0xc4405a : 0x1b1428, 13, 4, 4, 0, 165, 23, 0)
      const arm = (h: number, x: number, y: number, z: number, rz: number) => s.tube(body, 10, h, x, y, z, 0, rz, 10, 8)
      if (kind === 0) { arm(96, -44, 180, 0, 0.28); arm(70, 42, 112, 6, 0.3) }
      else if (kind === 1) { arm(96, -42, 184, 0, 0.2); arm(96, 42, 184, 0, -0.2) }
      else { arm(92, 44, 180, 4, -0.35); arm(70, -42, 112, 8, -0.3) }
      return s.build()
    })
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color()
    kinds.forEach((geometry, kind) => {
      const mine = places.filter((_, i) => i % 3 === kind); if (!mine.length) { geometry.dispose(); return }
      const mesh = keep(new THREE.InstancedMesh(keep(geometry), material, mine.length)); mesh.frustumCulled = false; group.add(mesh)
      mine.forEach((p, i) => { q.setFromEuler(new THREE.Euler(0, (hash(p.x + p.z) - 0.5) * 0.9, 0)); mesh.setMatrixAt(i, m.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(p.s, p.s, p.s))); mesh.setColorAt(i, c.set(p.color)) })
    })
    return uniforms
  }
  return { group, keep, toon, glow, soft, paint, put, light, pool, halo, crowd, dispose() { for (const t of trash) t.dispose() } }
}

/** The DANZ daisy as a neon tube. */
const neonFlower = (size: number) => {
  const s = new Sculpt()
  for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i / 5 * Math.PI * 2; const petal = new THREE.TorusGeometry(size * 0.3, size * 0.035, 8, 24); petal.scale(1.35, 0.85, 1); petal.rotateZ(a); s.add(petal, 0xffffff, Math.cos(a) * size * 0.52, Math.sin(a) * size * 0.52, 0) }
  return s.ring(0xffffff, size * 0.12, size * 0.035).build()
}
const font = (px: number) => `${px}px "Clash Anton", Impact, "Arial Black", Arial, sans-serif`

function night(): Venue {
  const k = kit(), { group } = k
  // Lit dance floor, tile by tile.
  const cols = 22, rows = 8, size = 104
  const tileMat = k.keep(new THREE.MeshLambertMaterial()), tiles = k.keep(new THREE.InstancedMesh(k.keep(new THREE.PlaneGeometry(size - 5, size - 5).rotateX(-Math.PI / 2)), tileMat, cols * rows))
  tiles.receiveShadow = true; tiles.frustumCulled = false; group.add(tiles)
  const m = new THREE.Matrix4(), tileX = (i: number) => (i % cols - (cols - 1) / 2) * size, tileZ = (i: number) => 290 - Math.floor(i / cols) * size
  for (let i = 0; i < cols * rows; i++) tiles.setMatrixAt(i, m.makeTranslation(tileX(i), 0, tileZ(i)))
  const under = k.put(new THREE.PlaneGeometry(cols * size + 1600, rows * size + 900), k.keep(new THREE.MeshLambertMaterial({ color: 0x120a22 })), 0, -4, -160); under.rotation.x = -Math.PI / 2
  const palette = [0x57307c, 0x3e2867, 0x482b70].map(c => new THREE.Color(c)), hot = [0xff3d8b, 0xffa53a, 0x2fc6d6].map(c => new THREE.Color(c)), shade = new THREE.Color()

  const solid = new Sculpt(), lamps = new Sculpt()
  // Barrier with printed panels between the floor and the crowd.
  solid.box(0x2a2140, 2700, 58, 14, 0, 28, -470, 4); lamps.box(0xff4f8f, 2700, 5, 6, 0, 60, -466, 0)
  for (let x = -1300; x <= 1300; x += 130) solid.box(0x5a4f7a, 7, 66, 18, x, 32, -466, 2)
  // Booth.
  solid.box(0x1d1530, 620, 190, 150, 0, 95, -850, 10).box(0x3a2d5c, 660, 16, 180, 0, 196, -850, 6)
  for (let i = -4; i <= 4; i++) lamps.box(i % 2 ? 0xffb347 : 0xff4f8f, 46, 96, 4, i * 62, 96, -773, 0)
  for (const x of [-180, 180]) solid.box(0x15101f, 190, 24, 130, x, 214, -846, 6)
  solid.box(0x241b38, 120, 30, 120, 0, 216, -846, 6); for (let i = 0; i < 12; i++) lamps.box([0x2fd0ff, 0xffd23f, 0xff4f8f][i % 3], 12, 6, 12, -42 + (i % 4) * 28, 233, -880 + Math.floor(i / 4) * 30, 0)
  // Speaker stacks.
  const cones: THREE.Mesh[] = [], cone = new Sculpt().tube(0x2b2440, 62, 26, 0, 0, 0, Math.PI / 2, 0, 46).ball(0xd9d0e8, 20, 0, 0, 8).build(); k.keep(cone)
  for (const side of [-1, 1]) for (const [dx, top] of [[0, 4], [205, 3]]) for (let i = 0; i < top; i++) {
    const x = side * (520 + dx), y = 84 + i * 164; solid.box(0x231a36, 190, 156, 150, x, y, -800, 10); lamps.ring(i % 2 ? 0x4a5f96 : 0x6b4a86, 68, 4, x, y, -724)
    const c = new THREE.Mesh(cone, k.toon); c.position.set(x, y, -728); group.add(c); cones.push(c)
  }
  // Truss with moving heads.
  for (const y of [640, 690]) solid.tube(0x8f86ab, 7, 2600, 0, y, -430, 0, Math.PI / 2)
  for (let x = -1300; x < 1300; x += 74) solid.tube(0x766d92, 4, 92, x, 665, -430, 0, x % 148 ? 0.75 : -0.75, 4, 6)
  k.put(solid.build(), k.toon); k.put(lamps.build(), k.glow)
  // LED wall.
  const screen = document.createElement('canvas'); screen.width = 512; screen.height = 192
  const c = screen.getContext('2d')!, screenTex = k.keep(new THREE.CanvasTexture(screen)); screenTex.colorSpace = THREE.SRGBColorSpace
  k.put(new RoundedBoxGeometry(1430, 560, 30, 1, 10), k.keep(new THREE.MeshToonMaterial({ color: 0x1b1330 })), 0, 420, -1090)
  k.put(new THREE.PlaneGeometry(1390, 520), k.keep(new THREE.MeshBasicMaterial({ map: screenTex, fog: false })), 0, 420, -1072)
  let drawn = -1
  const wall = (b: Beat) => {
    const step = Math.floor(b.time * 12); if (step === drawn) return
    drawn = step; const hue = [['#ff3d8b', '#5c1546'], ['#ffa53a', '#5a2a12'], ['#2fc6d6', '#0d3f56']][(b.beat >> 3) % 3], t = b.reduced ? 0 : b.time
    c.fillStyle = '#150b26'; c.fillRect(0, 0, 512, 192); c.fillStyle = hue[1]
    for (let i = 0; i < 32; i++) { const v = (0.3 + 0.7 * Math.abs(Math.sin(i * 1.7 + t * 3.1) * Math.cos(i * 0.6 - t * 2.3))) * (0.6 + b.pulse * 0.4); for (let j = 0; j < Math.round(v * 13); j++) c.fillRect(i * 16 + 2, 184 - j * 14, 12, 10) }
    // Two halves, below the score and at each side of the booth, so nothing covers the name.
    c.font = font(118); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 12; c.strokeStyle = '#150b26'; for (const [word, x] of [['DA', 160], ['NZ', 352]] as const) c.strokeText(word, x, 134); c.fillStyle = hue[0]; c.globalAlpha = 0.72 + b.pulse * 0.28; for (const [word, x] of [['DA', 160], ['NZ', 352]] as const) c.fillText(word, x, 134); c.globalAlpha = 1
    c.fillStyle = '#0003'; for (let y = 0; y < 192; y += 4) c.fillRect(0, y, 512, 1.5)
    screenTex.needsUpdate = true
  }
  // DJ with headphones, a nodding head and one arm up.
  const dj = new THREE.Group(); dj.position.set(0, 190, -905); group.add(dj)
  k.put(new Sculpt().box(0xff4f8f, 110, 150, 60, 0, 75, 0, 28).tube(0xff4f8f, 16, 120, 66, 60, 34, 0.9, -0.2).build(), k.toon, 0, 0, 0, dj)
  const djHead = k.put(new Sculpt().ball(0xf0b890, 44, 0, 44, 0).ball(0x2a1f33, 47, 0, 54, -10).ring(0xffd23f, 50, 7, 0, 46, 0).box(0xffd23f, 18, 40, 40, -48, 42, 4, 8).box(0xffd23f, 18, 40, 40, 48, 42, 4, 8).box(0x15101f, 74, 16, 10, 0, 46, 42, 4).build(), k.toon, 0, 150, 0, dj)
  const djArm = new THREE.Group(); djArm.position.set(-56, 128, 0); dj.add(djArm); k.put(new Sculpt().tube(0xff4f8f, 16, 130, 0, 60, 0).ball(0xf0b890, 20, 0, 134, 0).build(), k.toon, 0, 0, 0, djArm)
  const records = [-180, 180].map(x => { const r = k.put(new Sculpt().tube(0x0d0a14, 62, 6).tube(0xffd23f, 20, 8).box(0xd9d0e8, 44, 8, 4, 38, 0, 0, 0).build(), k.toon, x, 230, -846); return r })
  // Crowd in front of the booth.
  const tints = [0x8a4a9c, 0xa8456f, 0x4a5aa8, 0x6a3f92, 0xb06a4a]
  const places = Array.from({ length: 84 }, (_, i) => { const row = i % 3; return { x: -1270 + (i - row) / 3 * 94 + row * 31 + hash(i) * 26, y: -34 + row * 16, z: -530 - row * 74 - hash(i + 50) * 22, s: 0.86 + hash(i + 9) * 0.16, color: new THREE.Color(tints[i % 5]).multiplyScalar(1 - row * 0.2) } })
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
      dance.uTime.value = b.time; dance.uHop.value = b.reduced ? 0 : 26
      if (!b.reduced) { djHead.rotation.x = 0.1 + b.pulse * 0.22; djArm.rotation.z = 0.35 + Math.sin(b.time * Math.PI * 2) * 0.16; for (const r of records) r.rotation.y = -b.time * 4 }
      beams.forEach(({ g, mat }, i) => { const lit = b.reduced || (i + b.beat) % 4 !== 0; g.rotation.z = b.reduced ? 0 : Math.sin(b.time * 0.9 + i * 1.1) * 0.5; g.rotation.x = b.reduced ? 0 : Math.sin(b.time * 0.7 + i) * 0.25; mat.color.set(beamColors[(i + (b.beat >> 2)) % 3]); mat.opacity = lit ? 0.17 + b.pulse * 0.17 : 0.04 })
      pools.forEach((p, i) => { p.position.x = [-620, 0, 620][i] + (b.reduced ? 0 : Math.sin(b.time * 0.8 + i * 2) * 130); (p.material as THREE.MeshBasicMaterial).opacity = 0.16 + b.pulse * 0.12 })
      ;(haze.material as THREE.MeshBasicMaterial).opacity = 0.1 + b.pulse * 0.08
    },
    dispose: k.dispose,
  }
}

const brick = (k: ReturnType<typeof kit>, base: string, dark: string, joint: string) => {
  const t = k.paint(256, 256, c => { c.fillStyle = joint; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const n = hash(y * 7 + (x + 4) % 4); c.fillStyle = n > 0.62 ? dark : base; c.globalAlpha = 0.82 + n * 0.18; c.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); c.fillStyle = '#ffffff12'; c.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 4) } c.globalAlpha = 1 })
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t
}
/** Wall piece whose bricks keep their size. */
const wallPiece = (w: number, h: number) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 260, uv.getY(i) * h / 260); return g }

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
  const garments = [0xe8213a, 0xf4f0e6, 0x2f6fe0, 0x1b1526, 0xffb020, 0x2f9e57].map((color, i) => { const g = new THREE.Group(); g.position.set(512 + i * 76, 384, -480); group.add(g); k.put(new Sculpt().add(new THREE.ExtrudeGeometry(shirt, { depth: 20, bevelEnabled: true, bevelSize: 4, bevelThickness: 4, bevelSegments: 1 }), color, 0, -26, -10, 0, 0.55).tube(0xd8d2e0, 3, 30, 0, -12, 0).build(), k.toon, 0, 0, 0, g); return g })
  const form = new THREE.LatheGeometry([[0, 0], [40, 0], [52, 40], [36, 96], [50, 150], [44, 186], [14, 202], [13, 226], [0, 228]].map(([x, y]) => new THREE.Vector2(x, y)), 20)
  s.add(form, 0xe8d3b0, 1070, 150, -440).tube(0x4a2d22, 8, 150, 1070, 75, -440).tube(0x4a2d22, 44, 10, 1070, 5, -440).box(0xffd23f, 8, 150, 4, 1062, 250, -392, 0)
  for (let i = 0; i < 5; i++) s.tube([0x2fc6d6, 0xff4f8f, 0xffd23f, 0x7a5cff, 0xf4f0e6][i], 22, 210, -1180 + i * 40, 105 + (i % 2) * 12, -540 + (i % 3) * 20, 0.08, (hash(i) - 0.5) * 0.12)
  // Hanging bulbs.
  const bulbs = Array.from({ length: 7 }, (_, i) => { const g = new THREE.Group(); g.position.set(-960 + i * 320, 900, -330); group.add(g); k.put(new Sculpt().tube(0x1a1012, 2.5, 330, 0, -165, 0).tube(0x2b2233, 13, 26, 0, -330, 0).build(), k.toon, 0, 0, 0, g); k.put(new Sculpt().ball(0xfff0c8, 19, 0, -356, 0).build(), k.glow, 0, 0, 0, g); const h = new THREE.Mesh(new THREE.PlaneGeometry(210, 210), k.light(0xffb45a, 0.4)); k.keep(h.geometry); h.position.y = -356; h.renderOrder = 3; g.add(h); return { g, h } })
  k.put(s.build(), k.toon); k.put(lamps.box(0xffb84a, 5, 5, 5, 0, -50, 0, 0).build(), k.glow)
  const flower = k.put(neonFlower(150), k.keep(new THREE.MeshBasicMaterial({ color: 0xff86b4 })), -360, 560, Z + 34); flower.position.x = 520
  const flowerGlow = k.halo(0xff4f8f, 520, 560, Z + 26, 620, 560, 0.5)
  // Working screens and a vase that grows layer by layer.
  const screen = document.createElement('canvas'); screen.width = 256; screen.height = 80; const c = screen.getContext('2d')!, tex = k.keep(new THREE.CanvasTexture(screen)); tex.colorSpace = THREE.SRGBColorSpace
  const screenMat = k.keep(new THREE.MeshBasicMaterial({ map: tex })); [-830, -630].forEach((x, i) => { const g = new THREE.PlaneGeometry(162, 100), uv = g.attributes.uv; for (let n = 0; n < uv.count; n++) uv.setX(n, (uv.getX(n) + i) / 2); k.put(g, screenMat, x, 268, -531) })
  const vaseGeo = k.keep(new THREE.LatheGeometry(Array.from({ length: 13 }, (_, i) => new THREE.Vector2(24 + Math.sin(i * 0.55) * 13, i * 9)), 8)), vaseMat = k.keep(new THREE.MeshToonMaterial({ color: 0xff8a1f, side: THREE.DoubleSide }))
  const prints = [-140, 140].map(x => { const v = new THREE.Mesh(vaseGeo, vaseMat); v.position.set(x, 201, -520); group.add(v); const head = k.put(new Sculpt().box(0x2b2233, 34, 26, 30, 0, 14, 0, 4).tube(0xffd23f, 3, 14, 0, -3, 0, 0, 0, 8).box(0x8f86ab, 160, 6, 6, 0, 16, 0, 1).build(), k.toon, x, 215, -520); return { v, head, x } })
  const dance = k.crowd([[-1130, -360], [-1230, -300], [1190, -330], [1260, -250], [-1040, -330], [1130, -300]].map(([x, z], i) => ({ x, y: 0, z, s: 1.12, color: [0x7fb0d8, 0xe08a5a, 0xc87fa8][i % 3] })))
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
  const dance = k.crowd(Array.from({ length: 34 }, (_, i) => i < 14
    ? { x: -330 + (i % 7) * 110, y: 0, z: -640 - Math.floor(i / 7) * 170, s: 1, color: 0x5a1c4a }
    // The queue along the wall.
    : { x: (i % 2 ? 1 : -1) * (430 + Math.floor((i - 14) / 2) * 92 + hash(i) * 20), y: 0, z: -330 + hash(i + 3) * 40, s: 1.1, color: [0x7f8fd8, 0xd87a9a, 0xd8a05a, 0x6fb8a8][i % 4] }))
  const s = new Sculpt(), lamps = new Sculpt()
  s.box(0x1b1428, 40, 400, 90, -228, 200, Z + 12, 6).box(0x1b1428, 40, 400, 90, 228, 200, Z + 12, 6).box(0x1b1428, 496, 44, 100, 0, 398, Z + 12, 6)
  for (const side of [-1, 1]) s.box(0x3a2850, 24, 370, 190, side * 214, 186, Z - 96, 4)
  lamps.box(0xff5fa8, 6, 370, 6, -204, 186, Z + 56, 0).box(0xff5fa8, 6, 370, 6, 204, 186, Z + 56, 0).box(0xff5fa8, 414, 6, 6, 0, 374, Z + 56, 0)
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
  k.put(s.build(), k.toon); k.put(lamps.build(), k.glow)
  const poster = k.paint(512, 256, c => { for (let i = 0; i < 4; i++) { c.fillStyle = ['#ffd23f', '#ff4f8f', '#2fc6d6', '#f4f0e6'][i]; c.fillRect(i * 128 + 5, 6, 118, 244); c.fillStyle = '#1b1428'; c.font = font(34); c.textAlign = 'center'; c.fillText(['DANZ', 'TEKNO', 'AFTER', 'K.O.'][i], i * 128 + 64, 60); c.beginPath(); c.arc(i * 128 + 64, 150, 42, 0, 7); c.fill(); c.fillStyle = ['#ff4f8f', '#ffd23f', '#f4f0e6', '#e8213a'][i]; c.beginPath(); c.arc(i * 128 + 64, 150, 15, 0, 7); c.fill() } })
  for (const x of [-720, 720]) k.put(new THREE.PlaneGeometry(420, 210), k.keep(new THREE.MeshLambertMaterial({ map: poster })), x, 330, Z + 4)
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
