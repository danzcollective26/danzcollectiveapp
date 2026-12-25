/**
 * TEKNO K.O. — 3D stage. The place is real geometry with lights and shadows; so are
 * the fighters, who stand on the plane z = 0. The camera
 * moves around with an off-axis lens, so that plane always maps straight to the screen: hit boxes,
 * effects and drawings stay aligned however much the place turns behind them.
 */
import * as THREE from 'three'
import { BEAT_FRAMES, STAGE, defOf, type ClashState, type Fighter, type PlayerId } from './engine'
import { drawShot, moveFx, superFx } from './fx'
import { Figure } from './figure3d'
import { fighterMotion } from './motion'
import { CanvasPen } from './pen'
import { LABELS, LABEL_LIFE, STEP, Show, hex, labelPop, labelY, type ClashStage, type ClashStageHooks, type LabelName } from './show'
import { buildVenue } from './venue3d'

/** Distance from the lens to the fight and height of the lens, in world units. */
const FAR = 1080, EYE = 250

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

  const steps = keep(new THREE.DataTexture(new Uint8Array([120, 176, 226, 255]), 4, 1, THREE.RedFormat)); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true
  const figures = hooks.read().fighters.map((f, i) => new Figure(scene, f.def, i as PlayerId, { left: mood.left, right: mood.right, steps }, hex(defOf(f).color), !software))
  let disposed = false, running = 0, frame = 0, sway = 0, rise = 0

  const words = new Map<LabelName, HTMLCanvasElement>()
  for (const [name, [text, color, size]] of Object.entries(LABELS) as [LabelName, (typeof LABELS)[LabelName]][]) {
    const c = document.createElement('canvas'), x = c.getContext('2d')!, font = `${size * 2}px Impact, "Arial Black", Arial`; x.font = font
    c.width = Math.ceil(x.measureText(text).width) + 28; c.height = size * 3; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 12; x.strokeStyle = '#0b0b0f'; x.strokeText(text, c.width / 2, c.height / 2); x.fillStyle = color; x.fillText(text, c.width / 2, c.height / 2); words.set(name, c)
  }

  const drawFighter = (state: ClashState, i: PlayerId, front: boolean, k: number, view: ReturnType<Show['view']>) => {
    const f = state.fighters[i], other = state.fighters[i ? 0 : 1], { zoom, sx, sy } = view, figure = figures[i], motion = fighterMotion(f, state.frame, reduced)
    const lying = f.y <= 0 && (f.state === 'ko' || (f.state === 'knockdown' && f.frame < 34)), wide = (lying ? 280 : 200) - Math.min(100, f.y / 3), x = f.x - STAGE.width / 2 + show.rattle(f, state, 1)
    blobs[i].position.set(x - (lying ? f.facing * 60 : 0), 3 + i * 0.4, 0); blobs[i].scale.set(wide, lying ? 90 : 74, 1)
    const aura = auras[i]; aura.visible = f.state === 'attack' && f.move === 'super'
    if (aura.visible) { aura.position.set(x, f.y + 150, 0); const m = aura.material; m.color.set(defOf(f).color); m.opacity = 0.75 }
    if (show.land[i] > 0) { motion.stretch *= 1 - 0.1 * show.land[i] / 9; show.land[i] -= k }
    // The body holds still during a freeze frame, whatever the screen's refresh rate.
    figure.pose(f, motion, x, f.y, state.hitstop > 0 && f.state === 'attack' ? 0 : k, front ? 14 : 10, show.fast(f), reduced, state.frame)
    // A DROP bathes the rival in the attacker's colour; a clean hit warms the body for the freeze frame.
    const bathed = other.state === 'attack' && other.move === 'super'
    figure.glow.set(f.state === 'hitstun' && state.hitstop > 0 ? 0x5a2014 : f.state === 'attack' && f.move === 'super' ? 0x22160a : bathed ? defOf(other).color : 0); if (bathed) figure.glow.multiplyScalar(0.14)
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
      venue.dispose(); for (const f of figures) f.dispose(); for (const t of trash) t.dispose(); sun.shadow.map?.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove(); ink.remove()
    },
  }
}
