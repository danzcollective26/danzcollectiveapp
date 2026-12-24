/**
 * TEKNO K.O. — 3D stage. The place is real geometry with lights and shadows; the fighters are the
 * drawn poses, lit per pixel as if they had volume and standing on the plane z = 0. The camera
 * moves around with an off-axis lens, so that plane always maps straight to the screen: hit boxes,
 * effects and drawings stay aligned however much the place turns behind them.
 */
import * as THREE from 'three'
import { BEAT_FRAMES, STAGE, defOf, type ClashState, type Fighter, type PlayerId } from './engine'
import { fighterArt } from './fighters'
import { drawShot, moveFx, superFx } from './fx'
import { POSES, TILE, bend, fighterMotion, motionArt, type Motion } from './motion'
import { CanvasPen } from './pen'
import { ART_H, LABELS, LABEL_LIFE, RIM, STEP, Show, hex, labelPop, labelY, type ClashStage, type ClashStageHooks, type LabelName } from './show'
import { buildVenue } from './venue3d'

const UNIT = ART_H / TILE.standing
const COLS = 18, ROWS = 14, POINTS = (COLS + 1) * (ROWS + 1)
/** Distance from the lens to the fight and height of the lens, in world units. */
const FAR = 1080, EYE = 250
/** How far the rounded relief stands out of the drawing. */
const RELIEF = 30
const DOWN = 4

const VERTEX = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
const FRAGMENT = `
uniform sampler2D map; uniform sampler2D relief; uniform float facing; uniform vec2 turn; uniform vec3 key; uniform vec3 left; uniform vec3 right; uniform vec3 add; uniform vec4 flat_; uniform float opacity; uniform float lit;
varying vec2 vUv;
void main(){
  vec4 t = texture2D(map, vUv); if (t.a < .03) discard;
  vec3 c = t.rgb;
  if (lit > .5) {
    vec2 r = (texture2D(relief, vUv).xy * 2. - 1.) * vec2(facing, 1.);
    r = vec2(r.x * turn.x - r.y * turn.y, r.x * turn.y + r.y * turn.x);
    vec3 n = normalize(vec3(r, .55));
    float d = dot(n, normalize(vec3(-.35, .75, .65)));
    // Two flat tones, like the cel shading of the place.
    c *= mix(vec3(.66, .58, .8), key, smoothstep(.3, .46, d));
    float edge = 1. - n.z;
    c += (left * smoothstep(.62, .86, -n.x) + right * smoothstep(.62, .86, n.x)) * edge * .5;
  }
  c = mix(c, flat_.rgb, flat_.a) + add;
  gl_FragColor = vec4(c, t.a * opacity);
  #include <colorspace_fragment>
}`

interface Skin { map: THREE.Texture; relief: THREE.Texture; height: Float32Array; w: number; h: number }
interface Body { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; position: THREE.BufferAttribute; uv: THREE.BufferAttribute }
interface Puppet { skin: Skin; body: Body; shell: Body; mirror: Body; ghosts: Body[]; trail: { points: Float32Array; uv: Float32Array }[] }

/** Volume guessed from the silhouette: the further from the edge, the closer to the camera. */
function carve(canvas: HTMLCanvasElement): Pick<Skin, 'relief' | 'height' | 'w' | 'h'> {
  const w = Math.round(canvas.width / DOWN), h = Math.round(canvas.height / DOWN), small = document.createElement('canvas'); small.width = w; small.height = h
  const c = small.getContext('2d', { willReadFrequently: true })!; c.drawImage(canvas, 0, 0, w, h)
  const data = c.getImageData(0, 0, w, h).data, alpha = new Float32Array(w * h), height = new Float32Array(w * h)
  for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3] / 255
  const blur = (from: Float32Array, radius: number) => {
    const pass = (input: Float32Array, step: number, lines: number, jump: number, count: number) => { const out = new Float32Array(input.length); for (let l = 0; l < lines; l++) { let sum = 0; const at = (i: number) => i < 0 || i >= count ? 0 : input[l * jump + i * step]; for (let i = -radius; i <= radius; i++) sum += at(i); for (let i = 0; i < count; i++) { out[l * jump + i * step] = sum / (radius * 2 + 1); sum += at(i + radius + 1) - at(i - radius) } } return out }
    return pass(pass(from, 1, h, w, w), w, w, 1, h)
  }
  const near = blur(blur(alpha, 2), 2), wide = blur(blur(alpha, 5), 5)
  for (let i = 0; i < height.length; i++) { const tone = (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 765; height[i] = alpha[i] * (Math.max(0, near[i] * 2 - 1) * 0.45 + Math.max(0, wide[i] * 2 - 1) * 0.4 + tone * 0.1) }
  const round = blur(height, 1), normal = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (round[y * w + Math.min(w - 1, x + 1)] - round[y * w + Math.max(0, x - 1)]) * 4.5, dy = (round[Math.min(h - 1, y + 1) * w + x] - round[Math.max(0, y - 1) * w + x]) * 4.5, l = Math.max(1, Math.hypot(dx, dy))
    // Rows go bottom-up like the flipped drawing.
    normal.set([(-dx / l * 0.5 + 0.5) * 255, (dy / l * 0.5 + 0.5) * 255, 255, 255], ((h - 1 - y) * w + x) * 4)
  }
  const relief = new THREE.DataTexture(normal, w, h); relief.magFilter = relief.minFilter = THREE.LinearFilter; relief.needsUpdate = true
  return { relief, height: round, w, h }
}

function skinOf(image: HTMLImageElement, player: PlayerId): Skin {
  const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height
  const c = canvas.getContext('2d')!
  // The player's colour around the drawing, once.
  for (const [r, n] of [[3.4, 12], [1.8, 8]]) for (let i = 0; i < n; i++) c.drawImage(image, Math.cos(i / n * 6.2832) * r, Math.sin(i / n * 6.2832) * r)
  c.globalCompositeOperation = 'source-in'; c.fillStyle = `#${RIM[player].toString(16).padStart(6, '0')}`; c.fillRect(0, 0, canvas.width, canvas.height)
  c.globalCompositeOperation = 'source-over'; c.drawImage(image, 0, 0)
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4
  return { map, ...carve(canvas) }
}
const load = (url: string) => new Promise<HTMLImageElement | null>(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = url })

/** Null when the browser cannot do WebGL; the page then uses the 2D stage. */
export function createStage3d(parent: HTMLElement, hooks: ClashStageHooks): ClashStage | null {
  let renderer: THREE.WebGLRenderer
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }) } catch { return null }
  const reduced = hooks.reducedMotion, show = new Show(hooks)
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  // Without a GPU: fewer pixels and no shadows. window.tekno3dFull keeps the full look for screenshots.
  const software = /swiftshader|llvmpipe|software|basic render/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '')) && !('tekno3dFull' in window)
  let ratio = software ? 0.5 : Math.min(2, Math.max(1, window.devicePixelRatio || 1))
  const inkRatio = software ? 1 : ratio
  renderer.shadowMap.enabled = !software; renderer.shadowMap.type = THREE.PCFShadowMap
  const el = renderer.domElement, ink = document.createElement('canvas'), pen = new CanvasPen(ink.getContext('2d')!)
  for (const c of [el, ink]) Object.assign(c.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' })
  parent.append(el, ink)

  const scene = new THREE.Scene(), venue = buildVenue(hooks.stage ?? 'pista'), { mood } = venue
  scene.background = new THREE.Color(mood.back); scene.fog = new THREE.Fog(mood.back, FAR + 380, FAR + 1900); scene.add(venue.group)
  scene.add(new THREE.HemisphereLight(mood.sky, mood.soil, mood.ambient))
  const sun = new THREE.DirectionalLight(mood.key, mood.keyPower); sun.position.set(-260, 760, 620); sun.target.position.set(0, 0, -60); sun.castShadow = !software
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.002; Object.assign(sun.shadow.camera, { left: -900, right: 900, top: 520, bottom: -420, near: 100, far: 1900 }); scene.add(sun, sun.target)
  const camera = new THREE.PerspectiveCamera(30, 1, 60, 3200)

  const trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(o: T) => { trash.push(o); return o }
  const blobMap = keep((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#000'); g.addColorStop(0.5, '#000a'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })())
  const plane = keep(new THREE.PlaneGeometry(1, 1)), blobMat = keep(new THREE.MeshBasicMaterial({ map: blobMap, transparent: true, depthWrite: false, opacity: 0.6, fog: false }))
  const blobs = [0, 1].map(() => { const b = new THREE.Mesh(plane, blobMat); b.rotation.x = -Math.PI / 2; b.position.y = 3; b.renderOrder = 4; scene.add(b); return b })
  const glowMap = keep((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })())
  const auras = [0, 1].map(() => { const a = new THREE.Mesh(plane, keep(new THREE.MeshBasicMaterial({ map: glowMap, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false }))); a.scale.set(620, 620, 1); a.renderOrder = 7; a.visible = false; scene.add(a); return a })
  // Darkens the place, not the fighters, during a DROP.
  const dim = new THREE.Mesh(plane, keep(new THREE.MeshBasicMaterial({ color: 0x07040c, transparent: true, depthWrite: false, depthTest: false, fog: false }))); dim.scale.set(6000, 4000, 1); dim.renderOrder = 6; scene.add(dim)

  const index: number[] = []
  for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) { const a = r * (COLS + 1) + q, d = a + COLS + 1; index.push(a, d, a + 1, a + 1, d, d + 1) }
  const bodyOf = (skin: Skin, order: number, lit: boolean): Body => {
    const g = keep(new THREE.BufferGeometry()), position = new THREE.BufferAttribute(new Float32Array(POINTS * 3), 3).setUsage(THREE.DynamicDrawUsage), uv = new THREE.BufferAttribute(new Float32Array(POINTS * 2), 2).setUsage(THREE.DynamicDrawUsage)
    g.setAttribute('position', position); g.setAttribute('uv', uv); g.setIndex(index)
    const material = keep(new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { map: { value: skin.map }, relief: { value: skin.relief }, facing: { value: 1 }, turn: { value: new THREE.Vector2(1, 0) }, key: { value: new THREE.Color(1.06, 1.05, 1.03) }, left: { value: new THREE.Color(mood.left) }, right: { value: new THREE.Color(mood.right) }, add: { value: new THREE.Color(0) }, flat_: { value: new THREE.Vector4(0, 0, 0, 0) }, opacity: { value: 1 }, lit: { value: lit ? 1 : 0 } } }))
    const mesh = new THREE.Mesh(g, material); mesh.frustumCulled = false; mesh.renderOrder = order; scene.add(mesh)
    return { mesh, position, uv }
  }
  const flat = (b: Body, color: number, amount: number) => { const c = new THREE.Color(color); b.mesh.material.uniforms.flat_.value.set(c.r, c.g, c.b, amount) }
  const puppets: (Puppet | null)[] = [null, null], stills: (THREE.Mesh | null)[] = [null, null]
  let disposed = false, running = 0, frame = 0, sway = 0, rise = 0

  /** Grid points around the feet, in world units, with the relief towards the camera. */
  const shape = (into: Body, skin: Skin, motion: Motion, facing: number, x: number, y: number, flip = 1, depth = 0) => {
    const cell = POSES.indexOf(motion.pose), cx = (cell % TILE.columns) * TILE.width, cy = Math.floor(cell / TILE.columns) * TILE.height, W = TILE.width * TILE.columns, H = TILE.height * 2
    const p = into.position.array as Float32Array, t = into.uv.array as Float32Array
    let i = 0
    for (let r = 0; r <= ROWS; r++) for (let q = 0; q <= COLS; q++, i++) {
      const px = 1 + (q / COLS) * (TILE.width - 2), py = 1 + (r / ROWS) * (TILE.height - 2), [u, v] = bend(px - TILE.anchorX, TILE.baseline - py, motion)
      const high = skin.height[Math.min(skin.h - 1, Math.floor((cy + py) / DOWN)) * skin.w + Math.min(skin.w - 1, Math.floor((cx + px) / DOWN))]
      p[i * 3] = x + u * UNIT * facing; p[i * 3 + 1] = y + v * UNIT * flip; p[i * 3 + 2] = depth || high * RELIEF
      t[i * 2] = (cx + px) / W; t[i * 2 + 1] = 1 - (cy + py) / H
    }
    into.position.needsUpdate = into.uv.needsUpdate = true
  }

  void Promise.all(hooks.read().fighters.map(async (f, i) => {
    const sheet = await load(motionArt(f.def)); if (disposed) return
    if (!sheet) {
      const art = await load(fighterArt(f.def)); if (disposed || !art) return
      const map = keep(new THREE.CanvasTexture(art)); map.colorSpace = THREE.SRGBColorSpace
      const m = new THREE.Mesh(plane, keep(new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, side: THREE.DoubleSide, fog: false }))); m.scale.set(ART_H * art.width / art.height, ART_H, 1); m.renderOrder = 10; scene.add(m); stills[i] = m; return
    }
    const skin = skinOf(sheet, i as PlayerId); keep(skin.map); keep(skin.relief)
    const p: Puppet = { skin, body: bodyOf(skin, 10, true), shell: bodyOf(skin, 9, false), mirror: bodyOf(skin, 3, false), ghosts: [bodyOf(skin, 8, false), bodyOf(skin, 8, false)], trail: [] }
    const color = hex(defOf(f).color)
    p.body.mesh.castShadow = !software
    // The shadow pass copies these two from the visible material.
    Object.assign(p.body.mesh.material, { map: skin.map, alphaTest: 0.5 })
    p.body.mesh.customDepthMaterial = keep(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: skin.map, alphaTest: 0.5, side: THREE.DoubleSide }))
    flat(p.shell, new THREE.Color(RIM[i]).multiplyScalar(0.34).getHex(), 1); p.mirror.mesh.material.uniforms.opacity.value = 0.2
    for (const g of p.ghosts) { flat(g, color, 1); g.mesh.visible = false }
    puppets[i] = p
  }))

  const words = new Map<LabelName, HTMLCanvasElement>()
  for (const [name, [text, color, size]] of Object.entries(LABELS) as [LabelName, (typeof LABELS)[LabelName]][]) {
    const c = document.createElement('canvas'), x = c.getContext('2d')!, font = `${size * 2}px Impact, "Arial Black", Arial`; x.font = font
    c.width = Math.ceil(x.measureText(text).width) + 28; c.height = size * 3; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 12; x.strokeStyle = '#0b0b0f'; x.strokeText(text, c.width / 2, c.height / 2); x.fillStyle = color; x.fillText(text, c.width / 2, c.height / 2); words.set(name, c)
  }

  const drawFighter = (state: ClashState, i: PlayerId, front: boolean, k: number, view: ReturnType<Show['view']>) => {
    const f = state.fighters[i], other = state.fighters[i ? 0 : 1], { zoom, sx, sy } = view, puppet = puppets[i], motion = fighterMotion(f, state.frame, reduced)
    const lying = f.y <= 0 && (f.state === 'ko' || (f.state === 'knockdown' && f.frame < 34)), wide = (lying ? 280 : 200) - Math.min(100, f.y / 3), x = f.x - STAGE.width / 2 + show.rattle(f, state, 1)
    blobs[i].position.set(x - (lying ? f.facing * 60 : 0), 3 + i * 0.4, 0); blobs[i].scale.set(wide, lying ? 90 : 74, 1)
    const aura = auras[i]; aura.visible = f.state === 'attack' && f.move === 'super'
    if (aura.visible) { aura.position.set(x, f.y + 150, 0); const m = aura.material; m.color.set(defOf(f).color); m.opacity = 0.75 }
    if (puppet) {
      if (show.land[i] > 0) { motion.stretch *= 1 - 0.1 * show.land[i] / 9; show.land[i] -= k }
      const { body, shell, mirror, ghosts, trail, skin } = puppet, order = front ? 14 : 10
      shape(body, skin, motion, f.facing, x, f.y); body.mesh.renderOrder = order
      // A darker copy a little behind gives the cut-out a visible edge when the camera swings.
      shape(shell, skin, motion, f.facing, x, f.y, 1, -16); shell.mesh.renderOrder = order - 1
      shape(mirror, skin, motion, f.facing, x, -f.y * 0.6 - 4, -0.6, -1)
      const u = body.mesh.material.uniforms, a = -motion.rot * f.facing * Math.PI / 180
      u.facing.value = f.facing; u.turn.value.set(Math.cos(a), Math.sin(a))
      // A DROP bathes the rival in the attacker's colour; a clean hit warms the body for the freeze frame.
      const bathed = other.state === 'attack' && other.move === 'super'
      u.add.value.set(f.state === 'hitstun' && state.hitstop > 0 ? 0x3a140c : f.state === 'attack' && f.move === 'super' ? 0x22160a : bathed ? defOf(other).color : 0); if (bathed) u.add.value.multiplyScalar(0.14)
      const fast = show.fast(f)
      if (state.hitstop === 0) { trail.push({ points: (body.position.array as Float32Array).slice(), uv: (body.uv.array as Float32Array).slice() }); if (trail.length > 7) trail.shift() }
      ghosts.forEach((g, n) => { const old = trail[n * 3]; g.mesh.visible = fast && trail.length > 6; if (!g.mesh.visible || !old) return; (g.position.array as Float32Array).set(old.points); (g.uv.array as Float32Array).set(old.uv); g.position.needsUpdate = g.uv.needsUpdate = true; g.mesh.material.uniforms.opacity.value = 0.14 + n * 0.12; g.mesh.renderOrder = order - 2 })
    } else if (stills[i]) { const m = stills[i]!; m.position.set(x, f.y + ART_H / 2, 0); m.scale.x = Math.abs(m.scale.x) * f.facing; m.rotation.z = -f.facing * (motion.rot + motion.lean) * Math.PI / 180 }
    const X = sx(f.x), Y = sy(f.y)
    if (!reduced) show.swing(pen, f, X, Y, zoom, reduced)
    moveFx(pen, f, sx, sy, zoom, reduced); show.status(pen, f, state, X, Y, zoom)
    if (state.training) show.trainingBoxes(pen, f, sx, sy, zoom, inkRatio)
  }

  const draw = (state: ClashState, k: number) => {
    const W = ink.width, H = ink.height, c = pen.c, view = show.view(state, W, H, k), { zoom, ground, sx, sy, pulse } = view, [a, b] = state.fighters
    c.globalAlpha = 1; c.clearRect(0, 0, W, H)
    const beat = Math.floor(state.frame / BEAT_FRAMES)
    venue.update({ time: state.frame / 60, pulse, beat, reduced })
    // The lens drifts with the fight and swings low and wide for a DROP or a K.O.
    const drop = state.fighters.findIndex(f => f.state === 'attack' && f.move === 'super'), ended = state.phase === 'ko' || state.phase === 'over'
    const goal = reduced ? 0 : drop >= 0 ? -state.fighters[drop].facing * 330 : ended ? 300 : Math.sin(state.frame / 190) * 55
    sway += (goal - sway) * Math.min(1, (drop >= 0 || ended ? 0.06 : 0.03) * k); rise += ((reduced ? 0 : drop >= 0 ? -130 : ended ? -150 : 0) - rise) * Math.min(1, 0.05 * k)
    const lensX = show.camX - STAGE.width / 2 + sway, lensY = EYE + rise, near = camera.near / FAR, left = (sx(0) - 0) / -zoom - STAGE.width / 2
    camera.position.set(lensX, lensY, FAR); camera.updateMatrixWorld()
    camera.projectionMatrix.makePerspective((left - lensX) * near, (left + W / zoom - lensX) * near, (ground / zoom - lensY) * near, ((ground - H) / zoom - lensY) * near, camera.near, camera.far)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()

    dim.visible = show.superDim > 0; if (dim.visible) { dim.position.set(lensX, 300, -30); dim.material.opacity = Math.min(0.62, show.superDim / 34); show.superDim -= k }
    const order: PlayerId[] = a.state === 'attack' || (b.state !== 'attack' && a.state === 'win') ? [1, 0] : [0, 1]
    order.forEach((i, n) => drawFighter(state, i, n === 1, k, view))
    const time = state.frame / 60 * 1000
    for (const p of state.projectiles) drawShot(pen, p, defOf(state.fighters[p.owner]), sx, sy, zoom, time, reduced)
    state.fighters.forEach((f: Fighter, i) => { if (f.state === 'attack' && f.move === 'super') superFx(pen, { width: W, height: H }, f, state.fighters[i ? 0 : 1], sx, sy, zoom, time, reduced) })
    show.particles(pen, sx, sy, zoom, k)
    for (const l of show.labels) { const w = words.get(l.name)!, s = Math.max(0.25 * inkRatio, zoom * 0.5) * labelPop(l); c.save(); c.globalAlpha = Math.max(0, Math.min(1, (LABEL_LIFE - l.age) / 14)); c.translate(sx(l.x), sy(labelY(l))); c.rotate(-0.07); c.drawImage(w, -w.width * s / 2, -w.height * s / 2, w.width * s, w.height * s); c.restore() }
    if (show.flash > 0) { pen.fillStyle(0xfff4e0, show.flash / 26).fillRect(0, 0, W, H); show.flash -= k }
    renderer.render(scene, camera)
  }
  const fit = () => {
    const w = Math.max(1, parent.clientWidth), h = Math.max(1, parent.clientHeight)
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); ink.width = Math.round(w * inkRatio); ink.height = Math.round(h * inkRatio)
  }
  const loop = () => {
    if (disposed) return
    running = requestAnimationFrame(loop)
    const took = show.advance(), paused = hooks.paused()
    // A paused fight does not move: repaint only now and then, in case the window changed.
    if (paused && frame++ % 20) return
    if (!software && (ratio > 1 || renderer.shadowMap.enabled) && show.struggling(took, 24)) {
      if (ratio > 1) { ratio = ratio > 1.4 ? 1.4 : 1; fit() } else { renderer.shadowMap.enabled = false; sun.castShadow = false }
    }
    draw(hooks.read(), paused ? 0 : Math.min(3, took / STEP))
  }
  const lost = (e: Event) => { e.preventDefault(); if (!disposed) hooks.lost?.() }
  el.addEventListener('webglcontextlost', lost)
  const observer = new ResizeObserver(() => { if (!disposed) fit() }); observer.observe(parent)
  fit(); running = requestAnimationFrame(loop)
  return {
    destroy() {
      disposed = true; cancelAnimationFrame(running); observer.disconnect(); el.removeEventListener('webglcontextlost', lost)
      venue.dispose(); for (const t of trash) t.dispose(); sun.shadow.map?.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove(); ink.remove()
    },
  }
}
