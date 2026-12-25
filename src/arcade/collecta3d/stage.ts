import * as THREE from 'three'
import { fitFrustum } from './framing'
import type { Mood } from './venue'
import { canvasTexture, createMaterials, disposeTree, paintFlower, softDot, Words } from './kit'

export type Box = { x: number; z: number; hx: number; hz: number }
/** What the camera should frame: a floor rectangle, how far it leans and how much closer than "all of it". */
export type Shot = { box: Box; tilt: number; zoom?: number; follow?: { x: number; z: number }; headroom?: number }
const FOV = 26

export type Debris = { p: THREE.Vector3; v: THREE.Vector3; spin: THREE.Vector3; r: THREE.Euler; life: number; max: number; size: number }
class Swarm {
  readonly mesh: THREE.InstancedMesh; private live: Debris[] = []; private next = 0
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = new THREE.Vector3(); private c = new THREE.Color()
  constructor(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, private max: number, private gravity: number, private drag: number) {
    this.mesh = new THREE.InstancedMesh(geometry, material, max); this.mesh.frustumCulled = false; this.mesh.count = 0
    this.mesh.setColorAt(0, new THREE.Color(1, 1, 1)); parent.add(this.mesh)
  }
  burst(x: number, y: number, z: number, count: number, force: number, size: number, colors: readonly number[]) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, f = force * (.4 + Math.random() * .7), max = 700 + Math.random() * 600
      const item: Debris = { p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(Math.cos(a) * f, force * (.9 + Math.random()), Math.sin(a) * f), spin: new THREE.Vector3(Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6), r: new THREE.Euler(Math.random() * 6, Math.random() * 6, 0), life: max, max, size: size * (.6 + Math.random() * .8) }
      const slot = this.live.length < this.max ? this.live.push(item) - 1 : this.next++ % this.max
      this.live[slot] = item; this.mesh.setColorAt(slot, this.c.set(colors[i % colors.length]))
    }
    this.mesh.instanceColor!.needsUpdate = true
  }
  get busy() { return this.live.some(d => d.life > 0) }
  tick(dt: number) {
    const t = Math.min(.05, dt / 1000)
    this.live.forEach((d, i) => {
      if (d.life > 0) {
        d.life -= dt; d.v.y -= this.gravity * t; d.v.multiplyScalar(1 - this.drag * t); d.p.addScaledVector(d.v, t)
        d.r.x += d.spin.x * t; d.r.y += d.spin.y * t
        if (d.p.y < .05) { d.p.y = .05; d.v.set(d.v.x * .5, Math.abs(d.v.y) * .35, d.v.z * .5) }
      }
      const k = d.life <= 0 ? 0 : d.size * Math.min(1, d.life / 250)
      this.mesh.setMatrixAt(i, this.m.compose(d.p, this.q.setFromEuler(d.r), this.s.setScalar(k)))
    })
    this.mesh.count = this.live.length; this.mesh.instanceMatrix.needsUpdate = true
  }
  clear() { this.live = []; this.mesh.count = 0 }
}
type Float = { sprite: THREE.Sprite; born: number; life: number; y: number; big: boolean; ratio: number }

/** Renderer, lights, camera, effects and the frame loop shared by Arena and Persecución. */
export function createStage(parent: HTMLElement, mood: Mood, floor: { w: number; d: number }, handlers: { frame: (now: number, dt: number) => void; idle: () => boolean; lost: () => void; resized: () => void }) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  // Software WebGL (no GPU): same scene without shadows and at one pixel per point. ?collecta3d=full keeps the full look for screenshots.
  const software = /swiftshader|llvmpipe|software|basic render/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '')) && !location.search.includes('collecta3d=full')
  let ratio = software ? .75 : Math.min(window.devicePixelRatio || 1, 2)
  renderer.setPixelRatio(ratio); renderer.toneMapping = THREE.NoToneMapping
  renderer.shadowMap.enabled = !software; renderer.shadowMap.type = THREE.PCFShadowMap
  Object.assign(renderer.domElement.style, { display: 'block', width: '100%', height: '100%', touchAction: 'none' })
  parent.append(renderer.domElement)

  const scene = new THREE.Scene(); scene.background = new THREE.Color(mood.dark); scene.fog = new THREE.Fog(mood.dark, 30, 58)
  const materials = createMaterials(mood.rim), words = new Words()
  const ambient = new THREE.HemisphereLight(mood.ambient, 0x5a3f7a, 1.75); scene.add(ambient)
  const key = new THREE.DirectionalLight(mood.key, 2.3), S = Math.hypot(floor.w, floor.d) / 2 + .5
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.002; key.shadow.normalBias = .03
  Object.assign(key.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 2, far: 40 })
  scene.add(key, key.target)
  const flash = new THREE.PointLight(0xffb14a, 0, 9, 1.4); flash.position.y = 1.6; scene.add(flash)

  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 90)
  let yaw = 0, shot: Shot = { box: { x: 0, z: 0, hx: floor.w / 2, hz: floor.d / 2 }, tilt: .5 }, snap = true, shake = 0
  const goal = new THREE.Vector3(), turn = new THREE.Quaternion(), right = new THREE.Vector3(), up = new THREE.Vector3(), out = new THREE.Vector3(), probe = new THREE.Vector3()
  const aim = () => {
    turn.setFromEuler(new THREE.Euler(-(Math.PI / 2 - shot.tilt), yaw, 0, 'YXZ'))
    right.set(1, 0, 0).applyQuaternion(turn); up.set(0, 1, 0).applyQuaternion(turn); out.set(0, 0, 1).applyQuaternion(turn)
    const { x, z, hx, hz } = shot.box, tanY = Math.tan(FOV * Math.PI / 360), tanX = tanY * camera.aspect, points = []
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [0, shot.headroom ?? .7]) { probe.set(x + sx * hx, y, z + sz * hz); points.push({ x: probe.dot(right), y: probe.dot(up), z: probe.dot(out) }) }
    const f = fitFrustum(points, tanX, tanY), ground = f.z - (x * out.x + z * out.z)
    const px = parent.clientHeight / (2 * tanY * ground), zoom = Math.max(1, Math.min(shot.zoom ?? 1, 74 / px))
    let cx = f.x, cy = f.y; const cz = f.z - ground * (1 - 1 / zoom)
    if (shot.follow && zoom > 1.01) {
      // Slide towards the player, but never show less board than the frame can hold.
      probe.set(shot.follow.x, 0, shot.follow.z)
      const seenX = ground / zoom * tanX, seenY = ground / zoom * tanY, spanX = f.z * tanX * .98, spanY = f.z * tanY * .98
      const halfX = Math.abs(right.x) * hx + Math.abs(right.z) * hz, halfY = (Math.abs(up.x) * hx + Math.abs(up.z) * hz) + .25
      cx = f.x + THREE.MathUtils.clamp(probe.dot(right) - f.x, -Math.max(0, Math.min(halfX, spanX) - seenX), Math.max(0, Math.min(halfX, spanX) - seenX))
      cy = f.y + THREE.MathUtils.clamp(probe.dot(up) - f.y, -Math.max(0, Math.min(halfY, spanY) - seenY), Math.max(0, Math.min(halfY, spanY) - seenY))
    }
    goal.set(0, 0, 0).addScaledVector(right, cx).addScaledVector(up, cy).addScaledVector(out, cz)
  }
  const light = () => { key.position.set(-4, 13, 5).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw) }
  light()

  const shards = new Swarm(scene, new THREE.BoxGeometry(1, .3, .7), new THREE.MeshToonMaterial({ gradientMap: materials.gradient }), software ? 60 : 160, 13, .6)
  const invoice = canvasTexture(64, 84, c => { c.fillStyle = '#fff6e0'; c.fillRect(0, 0, 64, 84); c.fillStyle = '#6b5f7a'; for (let i = 0; i < 4; i++) c.fillRect(9, 14 + i * 9, i % 2 ? 32 : 44, 4); c.strokeStyle = '#2f9f57'; c.lineWidth = 5; c.strokeRect(12, 54, 40, 19); paintFlower(c, 51, 11, 7, '#ff5fa8', '#fff6e0') })
  const papers = new Swarm(scene, new THREE.PlaneGeometry(1, 1.3), new THREE.MeshBasicMaterial({ map: invoice, side: THREE.DoubleSide }), software ? 24 : 70, 4.2, 1.6)
  const dot = softDot(), floats: Float[] = [], puffs: { sprite: THREE.Sprite; born: number; life: number; size: number }[] = []

  let disposed = false, running = 0, last = performance.now(), slow = 0, seen = 0
  const resize = () => {
    const w = Math.max(1, parent.clientWidth), h = Math.max(1, parent.clientHeight)
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); snap = true; handlers.resized()
  }
  const draw = (now: number) => {
    const dt = Math.min(1000, Math.max(0, now - last)); last = now
    handlers.frame(now, dt)
    if (!reduced) { shards.tick(dt); papers.tick(dt) }
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i], t = (now - f.born) / f.life
      if (t >= 1) { scene.remove(f.sprite); f.sprite.material.dispose(); floats.splice(i, 1); continue }
      const pop = reduced ? 1 : t < .18 ? .5 + t / .18 * .65 : 1.15 - Math.min(.15, (t - .18) * .6), size = (f.big ? .9 : .46) * pop
      f.sprite.scale.set(size * f.ratio, size, 1); f.sprite.position.y = f.y + (reduced ? 0 : t * .7); f.sprite.material.opacity = Math.min(1, (1 - t) * 3)
    }
    for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i], t = (now - p.born) / p.life; if (t >= 1) { scene.remove(p.sprite); p.sprite.material.dispose(); puffs.splice(i, 1) } else { p.sprite.scale.setScalar(p.size * (.5 + t)); p.sprite.material.opacity = (1 - t) * .8 } }
    flash.intensity *= Math.pow(.004, dt / 1000)
    aim()
    const ease = snap || reduced ? 1 : 1 - Math.pow(.0025, dt / 1000)
    camera.position.lerp(goal, ease); camera.quaternion.slerp(turn, ease); snap = false
    if (shake > 0 && !reduced) { shake = Math.max(0, shake - dt / 260); camera.position.addScaledVector(right, Math.sin(now / 17) * shake * .13).addScaledVector(up, Math.cos(now / 13) * shake * .1) }
    renderer.render(scene, camera)
    // Adaptive quality: three slow seconds lower the resolution first and drop the shadows last.
    if (!software && dt > 0 && dt < 250) { seen += dt; slow += dt > 23 ? dt : -dt * .5; slow = Math.max(0, slow); if (slow > 3000 && seen > 4000) { slow = 0; seen = 0; if (ratio > 1.05) { ratio = Math.max(1, ratio - .4); renderer.setPixelRatio(ratio); resize() } else if (key.castShadow) key.castShadow = false } }
  }
  const loop = (now: number) => {
    running = 0; if (disposed) return
    draw(now)
    if (!disposed && !handlers.idle()) running = requestAnimationFrame(loop)
  }
  const wake = (reset = false) => { if (disposed) return; if (reset || !running) last = performance.now(); if (!running) running = requestAnimationFrame(loop) }
  const lost = (event: Event) => { event.preventDefault(); if (!disposed) handlers.lost() }
  renderer.domElement.addEventListener('webglcontextlost', lost)
  const observer = new ResizeObserver(() => { if (!disposed) { resize(); wake() } })
  return {
    scene, camera, materials, words, reduced, software, shards, papers, dot, wake, renderer,
    start() { resize(); observer.observe(parent); wake(true) },
    /** A new round can move to another venue: relight the same scene instead of rebuilding the renderer. */
    setMood(next: Mood) { scene.background = new THREE.Color(next.dark); (scene.fog as THREE.Fog).color.set(next.dark); ambient.color.set(next.ambient); key.color.set(next.key); materials.uniforms.uRim.value.set(next.rim) },
    /** Forget everything the last frames left flying (new round, turned board). */
    sweep() { shards.clear(); papers.clear(); shake = 0; for (const f of [...floats, ...puffs]) { scene.remove(f.sprite); f.sprite.material.dispose() } floats.length = 0; puffs.length = 0 },
    setYaw(value: number) { yaw = value; snap = true; light() },
    setShot(next: Shot) { shot = next },
    snap() { snap = true },
    shake(force: number) { shake = Math.min(1.6, shake + force) },
    flash(x: number, z: number, color: number, power: number) { flash.position.set(x, 1.6, z); flash.color.set(color); flash.intensity = Math.max(flash.intensity, power) },
    /** Comic word that pops over the floor. */
    shout(text: string, color: number, x: number, z: number, big = false) {
      const { texture, ratio: r } = words.shout(text, color), sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, depthWrite: false, transparent: true }))
      sprite.renderOrder = 30; sprite.position.set(x, 1.5, z); scene.add(sprite); floats.push({ sprite, born: performance.now(), life: big ? 1500 : 950, y: 1.5, big, ratio: Math.min(r, big ? 7 : 9) })
    },
    puff(x: number, y: number, z: number, color: number, size: number, life = 420) {
      if (reduced || puffs.length > 40) return
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sprite.position.set(x, y, z); scene.add(sprite); puffs.push({ sprite, born: performance.now(), life, size })
    },
    destroy() {
      disposed = true; cancelAnimationFrame(running); observer.disconnect(); renderer.domElement.removeEventListener('webglcontextlost', lost)
      disposeTree(scene); words.dispose(); dot.dispose(); materials.gradient.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
    },
  }
}
export type Stage = ReturnType<typeof createStage>

/** Name pill that always faces the camera; P2 can read theirs from the far end of the phone. */
export class Tag {
  readonly sprite = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, depthWrite: false, transparent: true }))
  private text = ''
  constructor(private stage: Stage, private color: number, flipped = false) { this.sprite.renderOrder = 20; if (flipped) this.sprite.material.rotation = Math.PI; stage.scene.add(this.sprite) }
  flip(on: boolean) { this.sprite.material.rotation = on ? Math.PI : 0 }
  set(text: string, size = .34) {
    if (text === this.text) return
    this.text = text; const { texture, ratio } = this.stage.words.tag(text, this.color); this.sprite.material.map = texture; this.sprite.material.needsUpdate = true; this.sprite.scale.set(size * ratio, size, 1)
  }
}
