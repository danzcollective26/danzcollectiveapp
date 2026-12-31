/**
 * TEKNO K.O. — 3D stage. The place is real geometry with lights and shadows; so are
 * the fighters, who stand on the plane z = 0. The camera
 * moves around with an off-axis lens, so that plane always maps straight to the screen: hit boxes,
 * effects and drawings stay aligned however much the place turns behind them.
 */
import * as THREE from 'three'
import { FIRST_SIGN, STAGE, defOf, risen, type ClashState, type Fighter, type PlayerId } from './engine'
import { moveFx, superFx } from './fx'
import { Figure, softwareGl, toonSteps } from './figure3d'
import { fighterMotion } from './motion'
import { dropTime } from './rig3d'
import { Objects } from './objects3d'
import { CanvasPen } from './pen'
import { Cap } from './cap'
import { LABELS, LABEL_LIFE, STEP, Show, hex, labelPop, labelY, type ClashStage, type ClashStageHooks, type LabelName } from './show'
import { buildVenue } from './venue3d'
import { buildParty } from './club3d'
import { Buzz } from './buzz'
import { ENTER } from './acts3d'

/** Distance from the lens to the fight and height of the lens, in world units. */
const FAR = 1080, EYE = 250

/** Pixels per screen point at each quality step; the last step also drops shadows and reflections. */
const SHARP = [2, 1.4, 1, 1]
const VEIL = { pista: 0.24, estudio: 0.34, puerta: 0.24 } as const
const LEVEL_KEY = 'danz-clash-quality-v1', WEEK = 7 * 24 * 3600 * 1000
/** What this device could hold last time. A week later it tries one step better. */
const readLevel = () => { try { const v = JSON.parse(localStorage.getItem(LEVEL_KEY) ?? 'null'), n = Number(v?.level); return Number.isInteger(n) && n > 0 && n < 4 ? (Date.now() - Number(v.at) > WEEK ? n - 1 : n) : 0 } catch { return 0 } }
const saveLevel = (level: number) => { try { localStorage.setItem(LEVEL_KEY, JSON.stringify({ level, at: Date.now() })) } catch { /* It will be measured again. */ } }

/** Null when the browser cannot do WebGL; the page then uses the 2D stage. */
export function createStage3d(parent: HTMLElement, hooks: ClashStageHooks): ClashStage | null {
  let renderer: THREE.WebGLRenderer
  try { renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true, powerPreference: 'high-performance' }) } catch { return null }
  const reduced = hooks.reducedMotion, buzz = new Buzz(hooks.reducedMotion), show = new Show({ ...hooks, get boxes() { return hooks.boxes }, tick() { const events = hooks.tick(); buzz.hear(events, hooks.read()); return events } })
  // Without a GPU: fewer pixels and no shadows.
  const software = softwareGl(renderer)
  const sharp = Math.min(2, Math.max(1, window.devicePixelRatio || 1))
  let level = software ? 0 : readLevel()
  const pixels = () => software ? 0.5 : Math.min(sharp, SHARP[level])
  let ratio = pixels()
  const inkRatio = software ? 1 : Math.min(1.5, sharp), shadows = !software && level < 3
  renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = THREE.PCFShadowMap
  const el = renderer.domElement, ink = document.createElement('canvas'), pen = new CanvasPen(ink.getContext('2d')!)
  for (const c of [el, ink]) Object.assign(c.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' })
  parent.append(el, ink)

  const scene = new THREE.Scene(), venue = buildVenue(hooks.stage ?? 'pista'), { mood } = venue
  scene.background = new THREE.Color(mood.back); scene.fog = new THREE.Fog(mood.back, FAR + 380, FAR + 1900); scene.add(venue.group)
  const party = buildParty(); scene.add(party.group)
  scene.add(new THREE.HemisphereLight(mood.sky, mood.soil, mood.ambient))
  const sun = new THREE.DirectionalLight(mood.key, mood.keyPower); sun.position.set(-260, 760, 620); sun.target.position.set(0, 0, -60); sun.castShadow = shadows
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
  // The veil is thick behind the bodies and thin above them, where the signs and the lamps shine. `flat` covers all alike.
  const flat = { value: 0 }
  dim.material.onBeforeCompile = s => {
    s.uniforms.uFlat = flat; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHigh = position.y * 4000. + 300.;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFlat; varying float vHigh;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= mix(mix(.55, 1., smoothstep(-40., 60., vHigh)) * mix(1., .12, smoothstep(300., 460., vHigh)), 1., uFlat);')
  }

  const steps = keep(toonSteps())
  const figures = hooks.read().fighters.map((f, i) => new Figure(scene, f.def, i as PlayerId, { left: mood.left, right: mood.right, steps }, hex(defOf(f).color), shadows, software, hooks.wear?.[i]))
  const objects = new Objects(scene, steps, shadows, reduced)
  const lamp = Array.from({ length: 5 }, () => new THREE.Color()), ink2 = new THREE.Color(), tones = hooks.read().fighters.map(f => hex(defOf(f).color)) as [number, number]
  let disposed = false, running = 0, frame = 0, sway = 0, rise = 0, waiting = false, walked = 0

  const words = new Map<LabelName, HTMLCanvasElement>()
  for (const [name, [text, color, size]] of Object.entries(LABELS) as [LabelName, (typeof LABELS)[LabelName]][]) {
    const c = document.createElement('canvas'), x = c.getContext('2d')!, font = `${size * 2}px "Clash Anton", Impact, "Arial Black", Arial`; x.font = font
    c.width = Math.ceil(x.measureText(text).width) + 28; c.height = size * 3; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 12; x.strokeStyle = '#0b0b0f'; x.strokeText(text, c.width / 2, c.height / 2); x.fillStyle = color; x.fillText(text, c.width / 2, c.height / 2); words.set(name, c)
  }

  const drawFighter = (state: ClashState, i: PlayerId, front: boolean, k: number, view: ReturnType<Show['view']>) => {
    const f = state.fighters[i], other = state.fighters[i ? 0 : 1], { zoom, sx, sy } = view, figure = figures[i], motion = fighterMotion(f, state.frame, reduced)
    const lying = f.y <= 0 && (f.state === 'ko' || (f.state === 'knockdown' && risen(f) < 34)), wide = (lying ? 280 : 200) - Math.min(100, f.y / 3), x = f.x - STAGE.width / 2 + show.rattle(f, state, 1)
    blobs[i].position.set(x - (lying ? f.facing * 60 : 0), 3 + i * 0.4, 0); blobs[i].scale.set(wide, lying ? 90 : 74, 1)
    const aura = auras[i]; aura.visible = f.state === 'attack' && f.move === 'super'
    if (aura.visible) { aura.position.set(x, f.y + 150, 0); const m = aura.material; m.color.set(defOf(f).color); m.opacity = 0.75 }
    if (show.land[i] > 0) { motion.stretch *= 1 - 0.1 * show.land[i] / 9; show.land[i] -= k }
    // The body holds still during a freeze frame, whatever the screen's refresh rate.
    figure.beaten = (state.phase === 'ko' || state.phase === 'over') && state.roundWinner !== i
    figure.scene = state.phase !== 'intro' ? null : state.round === 1 ? (walked > 0 && !waiting ? null : { name: 'enter', time: waiting ? Math.min(ENTER - 1, (walked - 6) * 0.7) : state.phaseFrame - FIRST_SIGN }) : { name: 'again', time: state.phaseFrame - 6 }
    figure.foe = other; figure.bare = state.projectiles.some(p => p.owner === i)
    figure.pose(f, motion, x, f.y, state.hitstop > 0 && f.state === 'attack' && !(f.move === 'throw' || f.move === 'super' && (f.frame < 2 || dropTime(f) === 'finish')) ? 0 : k, front ? 14 : 10, show.fast(f), reduced, state.frame, Math.abs(f.y - other.y) < 190 ? Math.abs(f.x - other.x) : Infinity)
    // A DROP bathes the rival in the attacker's colour; a clean hit warms the body for the freeze frame.
    const bathed = other.state === 'attack' && other.move === 'super'
    const white = show.white[i] > 0; if (white) show.white[i] -= k
    figure.glow.set(white ? 0xd8cfc4 : f.state === 'hitstun' && state.hitstop > 0 ? 0x2a1814 : f.state === 'attack' && f.move === 'super' ? 0x0b0912 : bathed ? defOf(other).color : 0); if (bathed && !white) figure.glow.multiplyScalar(0.08)
    // Each body takes the light of the spot where it stands, breathes with the beat and turns to the colour of the moment.
    const spot = Math.max(-1, Math.min(1, (f.x - STAGE.width / 2) / 560)), heat = Math.max(buzz.drop, buzz.party), swell = 0.8 + buzz.pulse * 0.4
    lamp[0].set(mood.left).lerp(lamp[3].set(buzz.color), heat * 0.7).multiplyScalar(swell); lamp[1].set(mood.right).lerp(lamp[3], heat * 0.7).multiplyScalar(swell)
    lamp[2].set(mood.floor[1]).lerp(lamp[4].set(mood.floor[spot < 0 ? 0 : 2]), Math.abs(spot)).lerp(lamp[3], heat).multiplyScalar(0.75 + buzz.pulse * 0.5); figure.lit(lamp[0], lamp[1], lamp[2])
    const X = sx(f.x), Y = sy(f.y)
    if (!reduced) show.swing(pen, f, X, Y, zoom, reduced)
    moveFx(pen, f, sx, sy, zoom, reduced, true); show.status(pen, f, state, X, Y, zoom)
    if (hooks.boxes) show.trainingBoxes(pen, f, sx, sy, zoom, inkRatio)
  }

  const draw = (state: ClashState, k: number) => {
    const W = ink.width, H = ink.height, c = pen.c, view = show.view(state, W, H, k), { zoom, ground, sx, sy } = view, [a, b] = state.fighters
    c.globalAlpha = 1; c.clearRect(0, 0, W, H)
    waiting = Boolean(hooks.entrance?.()); if (waiting) walked += k
    buzz.step(state, k, waiting)
    const now = { time: buzz.time, pulse: buzz.pulse, beat: buzz.beat, reduced: reduced || Boolean(hooks.calm?.()), mood: buzz }
    venue.update(now); party.update(now, [a.x - STAGE.width / 2, b.x - STAGE.width / 2], tones)
    // The lens drifts with the fight and swings low and wide for a DROP or a K.O.
    const drop = state.fighters.findIndex(f => f.state === 'attack' && f.move === 'super'), ended = state.phase === 'ko' || state.phase === 'over'
    const goal = reduced ? 0 : drop >= 0 ? -state.fighters[drop].facing * 330 : ended ? 300 : Math.sin(state.frame / 190) * 55
    sway += (goal - sway) * Math.min(1, (drop >= 0 || ended ? 0.06 : 0.03) * k); rise += ((reduced ? 0 : drop >= 0 ? -130 : ended ? -150 : 0) - rise) * Math.min(1, 0.05 * k)
    const lensX = show.camX - STAGE.width / 2 + sway, lensY = EYE + rise, near = camera.near / FAR, left = (sx(0) - 0) / -zoom - STAGE.width / 2
    camera.position.set(lensX, lensY, FAR); camera.updateMatrixWorld()
    camera.projectionMatrix.makePerspective((left - lensX) * near, (left + W / zoom - lensX) * near, (ground / zoom - lensY) * near, ((ground - H) / zoom - lensY) * near, camera.near, camera.far)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()

    // Always a thin veil between the place and the fighters, so they stand out; thicker during a DROP.
    dim.position.set(lensX, 300, -30); dim.material.opacity = Math.max(VEIL[hooks.stage ?? 'pista'], Math.min(0.62, Math.max(show.superDim, drop >= 0 && !reduced ? 22 : 0) / 34)); if (show.superDim > 0) show.superDim -= k
    // The first instant of a K.O. is two inks: the winner's colour and the bodies.
    const blow = !reduced && !hooks.calm?.() && show.ko && !show.ko.time && show.ko.winner !== null && show.ko.age < 18 ? show.ko : null
    flat.value = blow ? 1 : Math.min(1, Math.max(0, (dim.material.opacity - 0.38) * 2)); dim.material.color.set(0x07040c); if (blow) { dim.material.color.lerp(ink2.set(blow.color), Math.min(0.92, 0.25 + blow.age / 6)); dim.material.opacity = Math.max(dim.material.opacity, blow.age < 10 ? 1 : 1 - (blow.age - 10) / 8) }
    const order: PlayerId[] = a.state === 'attack' || (b.state !== 'attack' && a.state === 'win') ? [1, 0] : [0, 1]
    order.forEach((i, n) => drawFighter(state, i, n === 1, k, view))
    const time = state.frame / 60 * 1000
    objects.frame(state, time)
    state.fighters.forEach((f: Fighter, i) => { if (f.state === 'attack' && f.move === 'super') superFx(pen, { width: W, height: H }, f, state.fighters[i ? 0 : 1], sx, sy, zoom, time, reduced, true) })
    show.particles(pen, sx, sy, zoom, k)
    for (const l of show.labels) { const w = words.get(l.name)!, s = Math.max(0.25 * inkRatio, zoom * 0.5) * labelPop(l); c.save(); c.globalAlpha = Math.max(0, Math.min(1, (LABEL_LIFE - l.age) / 14)); c.translate(sx(l.x), sy(labelY(l))); c.rotate(-0.07); c.drawImage(w, -w.width * s / 2, -w.height * s / 2, w.width * s, w.height * s); c.restore() }
    if (show.flash > 0) { pen.fillStyle(0xfff4e0, show.flash / 26).fillRect(0, 0, W, H); show.flash -= k }
    renderer.render(scene, camera)
  }
  const fit = () => {
    const w = Math.max(1, parent.clientWidth), h = Math.max(1, parent.clientHeight)
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); ink.width = Math.round(w * inkRatio); ink.height = Math.round(h * inkRatio)
  }
  // Hidden gauge for trying real phones: add &medir=1 to the address.
  const gauge = new URLSearchParams(location.search).has('medir') ? document.createElement('output') : null, laps: number[] = []
  if (gauge) { gauge.style.cssText = 'position:absolute;left:50%;top:76px;translate:-50% 0;z-index:3;padding:4px 8px;background:#000c;color:#c8ff3f;font:700 13px/1.4 monospace;white-space:pre'; parent.append(gauge) }
  const measure = (took: number) => {
    laps.push(took); if (!gauge || laps.length < 60) return
    laps.sort((a, b) => a - b); const { render } = renderer.info
    gauge.textContent = `${Math.round(1000 / laps[30])} FPS · peor ${Math.round(laps[57])} ms · nivel ${level}\n${render.calls} dibujos · ${Math.round(render.triangles / 1000)}k triángulos`; laps.length = 0
  }
  const cap = new Cap()
  const loop = (now: number) => {
    if (disposed) return
    running = requestAnimationFrame(loop)
    if (cap.skip(now)) return
    const took = show.advance(now), paused = hooks.paused()
    if (gauge) measure(took)
    // A paused fight does not move: repaint only now and then, in case the window changed.
    const live = !paused || Boolean(hooks.entrance?.())
    if (!live && frame++ % 20) return
    if (!software && level < 3 && show.struggling(took)) {
      do level += 1; while (level < 3 && pixels() === ratio)
      saveLevel(level); ratio = pixels(); fit()
      // Shadows go with the next fight: dropping them now would rebuild every material and stall this one.
      if (level === 3) for (const f of figures) f.plain = true
    }
    draw(show.picture(hooks.read()), live ? Math.min(3, took / STEP) : 0)
  }
  const lost = (e: Event) => { e.preventDefault(); if (!disposed) hooks.lost?.() }
  el.addEventListener('webglcontextlost', lost)
  const observer = new ResizeObserver(() => { if (!disposed) fit() }); observer.observe(parent)
  if (level === 3 || software) for (const f of figures) f.plain = true
  // Specials and DROPs are prepared during the presentation, not on their first use.
  objects.warm(hooks.read())
  fit(); void renderer.compileAsync(scene, camera).catch(() => undefined).then(() => { if (!disposed) running = requestAnimationFrame(loop) })
  return {
    destroy() {
      disposed = true; cancelAnimationFrame(running); observer.disconnect(); el.removeEventListener('webglcontextlost', lost)
      venue.dispose(); party.dispose(); objects.dispose(); for (const f of figures) f.dispose(); for (const t of trash) t.dispose(); sun.shadow.map?.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove(); ink.remove(); gauge?.remove()
    },
  }
}
