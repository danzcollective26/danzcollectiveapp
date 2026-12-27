import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { CASE, HAND_Y, landing, PIECES, radius, type Event, type Game, type Level } from './engine.ts'
import { COLORS, createPieces, drawIcons, flower, paint } from './pieces3d.ts'

/** LA MALETA in 3D: an open flight case in a dark club. It only draws engine.ts; the rules never look here. */
export type Insets = { top: number; bottom: number; left: number; right: number }
export type Stage = {
  icons: string[]
  resize: (w: number, h: number, insets: Insets) => void
  render: (g: Game, dt: number, beat: number) => void
  effect: (e: Event) => void
  /** Screen x to case x, and case point to screen. */
  toCase: (x: number) => number
  project: (x: number, y: number) => { x: number; y: number }
  dispose: () => void
}
const MAX = 72, SPARKS = 260, D = 1.75

export function createStage(host: HTMLElement, options: { reduced: boolean; onLost: () => void }): Stage | null {
  let renderer: THREE.WebGLRenderer
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }) } catch { return null }
  const { reduced } = options, gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = /swiftshader|llvmpipe|software|softpipe/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''))
  // Without a GPU keep it fluid. ?maleta3d=full forces the full look for reference screenshots.
  const lite = software && new URLSearchParams(location.search).get('maleta3d') !== 'full'
  let ratio = lite ? .6 : Math.min(window.devicePixelRatio || 1, 2), slow = 0
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12
  renderer.shadowMap.enabled = !lite; renderer.shadowMap.type = THREE.PCFShadowMap
  const el = renderer.domElement; el.className = 'maleta-canvas'; el.setAttribute('aria-hidden', 'true'); host.prepend(el)
  const lost = (e: globalThis.Event) => { e.preventDefault(); options.onLost() }; el.addEventListener('webglcontextlost', lost)
  const trash: { dispose: () => void }[] = [], keep = <T extends { dispose: () => void }>(o: T): T => { trash.push(o); return o }

  // --- What the shiny things reflect: a dark club with soft boxes of light ---
  const club = new THREE.Scene(); club.background = new THREE.Color(0x0a0714)
  const panel = (color: number, power: number, at: [number, number, number], size: [number, number]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(...at); m.lookAt(0, 0, 0); club.add(m) }
  panel(0xfff2dd, 9, [-4, 7, 5], [5, 2.4]); panel(0xff4fa8, 7, [8, 2, 3], [2, 6]); panel(0x3fb8ff, 7, [-8, 0, 3], [2, 6]); panel(0xffffff, 5, [2, 5, 9], [3, 1]); panel(0xc9f23a, 4, [3, -6, 6], [5, 1.4]); panel(0x8a4dff, 4, [0, 3, -9], [9, 3])
  for (let i = 0; i < 16; i++) panel([0xffffff, 0xffb14a, 0xff4fa8, 0x4fd2ff][i % 4], 10, [Math.sin(i * 2.4) * 8, Math.cos(i * 1.7) * 7, 5 + (i * 37 % 40) / 10], [.5, .5])
  const pmrem = new THREE.PMREMGenerator(renderer), env = keep(pmrem.fromScene(club, .015)).texture; pmrem.dispose()
  club.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } })

  const kit = createPieces(keep), icons = drawIcons(renderer, kit.levels, env)
  const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = .75; scene.background = new THREE.Color(0x07050d); scene.fog = new THREE.Fog(0x07050d, 60, 120)
  const camera = new THREE.PerspectiveCamera(19, 1, 1, 200)
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.6); sun.position.set(-7, 22, 15); sun.target.position.set(0, 5, 0); sun.castShadow = !lite; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; sun.shadow.radius = 4
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 13, bottom: -12, near: 4, far: 50 })
  const pink = new THREE.PointLight(0xff3f9c, 60, 18, 1.7), blue = new THREE.PointLight(0x2fa8ff, 60, 18, 1.7), pop = new THREE.PointLight(0xffffff, 0, 12, 1.6); pink.position.set(6.5, 9, 4); blue.position.set(-6.5, 3, 4)
  scene.add(new THREE.HemisphereLight(0xcfd4ff, 0x3a1f52, .7), sun, sun.target, pink, blue, pop)
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, size: [number, number, number], at: [number, number, number], parent: THREE.Object3D, shadow = false) => { const o = new THREE.Mesh(geo, mat); o.scale.set(...size); o.position.set(...at); o.receiveShadow = !lite; o.castShadow = shadow && !lite; parent.add(o); return o }
  const plane = keep(new THREE.PlaneGeometry(1, 1)), box = keep(new THREE.BoxGeometry(1, 1, 1)), ball = keep(new THREE.SphereGeometry(1, 20, 14))
  const soft = keep(paint(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.35, '#ffffff66'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 128, 128) }))
  const light = (color: THREE.ColorRepresentation, opacity: number, map: THREE.Texture | null = soft) => keep(new THREE.MeshBasicMaterial({ color, opacity, map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }))

  // --- The room behind: out-of-focus lights and two beams ---
  const bokehTex = keep(paint(128, 128, g => { const r = g.createRadialGradient(64, 64, 20, 64, 64, 60); r.addColorStop(0, '#ffffff88'); r.addColorStop(.86, '#ffffffbb'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 128, 128) }))
  const bokeh = Array.from({ length: 26 }, (_, i) => { const m = light(['#ff3f9c', '#3fa9ff', '#ffb14a', '#9d5cff', '#c9f23a'][i % 5], .1 + (i * 13 % 10) / 90, bokehTex), s = 1.6 + (i * 29 % 30) / 12; return mesh(plane, m, [s, s, 1], [((i * 61) % 100 / 100 - .5) * 34, -6 + (i * 37 % 100) / 100 * 32, -16 - i % 4 * 2], scene) })
  const beamGeo = keep(new THREE.CylinderGeometry(.15, 2.6, 26, 24, 1, true).translate(0, -13, 0)), beamTex = keep(paint(4, 128, g => { const r = g.createLinearGradient(0, 0, 0, 128); r.addColorStop(0, '#fff'); r.addColorStop(1, '#0000'); g.fillStyle = r; g.fillRect(0, 0, 4, 128) }))
  const beams = [['#ff3f9c', -7], ['#3fa9ff', 7]].map(([c, x]) => { const b = new THREE.Mesh(beamGeo, light(c, .1, beamTex)); b.position.set(Number(x), 22, -11); scene.add(b); return b })
  const floor = mesh(plane, keep(new THREE.MeshStandardMaterial({ color: 0x0d0a16, roughness: .28, metalness: .5 })), [90, 60, 1], [0, -1.95, 0], scene); floor.rotation.x = -Math.PI / 2
  for (const [c, x] of [['#ff3f9c', 5], ['#3fa9ff', -5]] as const) { const pool = mesh(plane, light(c, .2), [18, 12, 1], [x, -1.93, 3], scene); pool.rotation.x = -Math.PI / 2 }

  // --- The flight case ---------------------------------------------------
  const flight = new THREE.Group(); scene.add(flight)
  const W = CASE.w, H = CASE.h, T = .42
  const grain = keep(paint(256, 256, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { g.fillStyle = i % 2 ? '#9c9c9c' : '#646464'; g.fillRect((i * 73.13) % 256, (i * 31.77) % 256, 2, 2) } }, false)); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(3, 3)
  const laminate = kit.std({ color: 0x17141f, roughness: .5, metalness: .25, bumpMap: grain, bumpScale: .8 }), alu = kit.std({ color: 0xc4ccda, metalness: 1, roughness: .28 })
  // Egg-crate foam: light painted on the bumps so it also reads without shadows.
  const foamTex = keep(paint(256, 256, g => {
    g.fillStyle = '#2b1c49'; g.fillRect(0, 0, 256, 256)
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = x * 64 + 32, cy = y * 64 + 32, r = g.createRadialGradient(cx - 6, cy - 10, 2, cx, cy, 42); r.addColorStop(0, '#6f4bb0'); r.addColorStop(.45, '#452c77'); r.addColorStop(1, '#1a1030'); g.fillStyle = r; g.fillRect(x * 64, y * 64, 64, 64) }
  })); foamTex.wrapS = foamTex.wrapT = THREE.RepeatWrapping; foamTex.repeat.set(3, 3 * H / W)
  const foam = kit.std({ map: foamTex, roughness: .95, envMapIntensity: .25 }), foamSide = kit.std({ color: 0x3a2566, roughness: .95, envMapIntensity: .3 })
  mesh(box, foam, [W, H, .2], [0, H / 2, -D - .1], flight); mesh(box, foamSide, [W + .02, .2, D * 2], [0, -.1, 0], flight)
  for (const s of [-1, 1]) { mesh(box, foamSide, [.16, H, D * 2], [s * (W / 2 + .08), H / 2, 0], flight); mesh(box, laminate, [T, H + 1.6, D * 2 + .2], [s * (W / 2 + .16 + T / 2), H / 2 - .8, 0], flight, true) }
  mesh(box, laminate, [W + T * 2 + .3, H + 1.6, .2], [0, H / 2 - .8, -D - .3], flight)
  const front = mesh(keep(new RoundedBoxGeometry(W + T * 2 + .32, 1.62, .34, 3, .06)), laminate, [1, 1, 1], [0, -.98, D + .02], flight, true); front.receiveShadow = !lite
  // Aluminium edges, ball corners, latches and the plate with the name.
  const edge = keep(new RoundedBoxGeometry(1, 1, 1, 2, .12))
  for (const s of [-1, 1]) { mesh(edge, alu, [T + .24, H + 1.7, .2], [s * (W / 2 + .16 + T / 2), H / 2 - .8, D + .16], flight, true); mesh(edge, alu, [T + .24, .22, D * 2 + .4], [s * (W / 2 + .16 + T / 2), H + .06, 0], flight) }
  mesh(edge, alu, [W + T * 2 + .5, .2, .24], [0, -.13, D + .16], flight); mesh(edge, alu, [W + T * 2 + .5, .2, .24], [0, -1.78, D + .16], flight); mesh(edge, alu, [W + T * 2 + .4, .22, .3], [0, H + .06, -D - .24], flight)
  for (const x of [-1, 1]) for (const [y, z] of [[-1.72, D + .16], [H + .05, D + .12]]) mesh(ball, kit.chrome, [.36, .36, .36], [x * (W / 2 + .16 + T / 2), y, z], flight, true)
  const plate = kit.std({ metalness: .85, roughness: .3, color: 0xffffff, map: keep(paint(1024, 180, g => {
    const r = g.createLinearGradient(0, 0, 0, 180); r.addColorStop(0, '#f4f1e8'); r.addColorStop(1, '#b9b6ae'); g.fillStyle = r; g.fillRect(0, 0, 1024, 180); g.strokeStyle = '#17141f'; g.lineWidth = 6; g.strokeRect(12, 12, 1000, 156)
    flower(g, 110, 90, 116, '#17141f'); flower(g, 914, 90, 116, '#17141f'); g.fillStyle = '#17141f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 94px system-ui,sans-serif'; g.fillText('LA MALETA', 512, 96)
  })) })
  mesh(keep(new RoundedBoxGeometry(1, 1, 1, 2, .04)), plate, [5.4, .95, .08], [0, -.96, D + .24], flight)
  for (const s of [-1, 1]) { mesh(edge, kit.chrome, [1, .9, .12], [s * 4.1, -.96, D + .26], flight); mesh(edge, kit.dark, [.62, .5, .1], [s * 4.1, -.96, D + .33], flight); const key = mesh(edge, kit.chrome, [.5, .16, .16], [s * 4.1, -.96, D + .4], flight); key.rotation.z = Math.PI / 4 * s }
  // The lid, open behind, with the stickers of a long season.
  const lid = new THREE.Group(); lid.position.set(0, H + .2, -D - .3); lid.rotation.x = -.42; flight.add(lid)
  mesh(box, laminate, [W + T * 2 + .3, 5.6, .5], [0, 2.8, -.3], lid)
  mesh(plane, kit.std({ roughness: .9, envMapIntensity: .3, map: keep(paint(1024, 512, g => {
    g.fillStyle = '#231640'; g.fillRect(0, 0, 1024, 512); for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const r = g.createRadialGradient(x * 64 + 28, y * 64 + 24, 2, x * 64 + 32, y * 64 + 32, 42); r.addColorStop(0, '#4c3380'); r.addColorStop(1, '#170d2b'); g.fillStyle = r; g.fillRect(x * 64, y * 64, 64, 64) }
    const tag = (x: number, y: number, a: number, w: number, h: number, back: string, ink: string, text: string, size: number) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16, 18); g.fill(); g.fillStyle = back; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 12); g.fill(); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${size}px system-ui,sans-serif`; g.fillText(text, 0, 4); g.restore() }
    tag(210, 330, -.09, 300, 96, '#c9f23a', '#14180a', 'FRÁGIL (YO)', 46); tag(800, 350, .08, 330, 96, '#ff3d94', '#fff', 'NO ES EQUIPAJE', 38); tag(500, 180, .03, 250, 78, '#17141f', '#ffd45c', '06:00 AM', 46)
    g.fillStyle = '#fff'; g.beginPath(); g.arc(520, 370, 74, 0, 7); g.fill(); flower(g, 520, 370, 120, '#17141f')
  })) }), [W + .3, 5, 1], [0, 2.75, -.03], lid)
  for (const s of [-1, 1]) mesh(edge, alu, [.24, 5.8, .62], [s * (W / 2 + T + .12), 2.8, -.28], lid)
  // The rim: a strip of light that turns red when the case no longer closes.
  const rimMat = keep(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }))
  mesh(box, rimMat, [W, .07, .07], [0, H, -D + .05], flight); for (const s of [-1, 1]) mesh(box, rimMat, [.07, .07, D * 2], [s * (W / 2 - .02), H, 0], flight)
  const rimGlow = mesh(plane, light('#ffffff', .3), [W * 1.15, 2.2, 1], [0, H, -D + .1], flight), calm = new THREE.Color('#c9f23a'), alarm = new THREE.Color('#ff2436')
  // Reflections of the mirror ball on the foam.
  const spots = Array.from({ length: 18 }, (_, i) => mesh(plane, light(['#ffffff', '#ff9ad0', '#9adcff'][i % 3], 0), [.7, .55, 1], [0, 0, -D + .04], flight))

  // --- Pieces: one instanced mesh per part ---------------------------------
  const pieces = new THREE.Group(); flight.add(pieces)
  const drawn = kit.levels.map(parts => parts.map(p => { const o = new THREE.InstancedMesh(p.geo, p.mat, MAX); o.count = 0; o.frustumCulled = false; o.castShadow = Boolean(p.shadow) && !lite; o.receiveShadow = !lite && !p.pump; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); pieces.add(o); keep(o); return o }))
  const m = new THREE.Matrix4(), n = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), c3 = new THREE.Color()
  const counts = kit.levels.map(() => 0), pumps = new Map<number, number>()
  function put(level: Level, id: number, x: number, y: number, z: number, a: number, r: number, squash: number, pump: number) {
    const i = counts[level]; if (i >= MAX) return
    counts[level]++
    const k = squash * squash * .16 * Math.cos((1 - squash) * 9)
    e.set(((id * 37) % 7 - 3) * .022, ((id * 53) % 9 - 4) * .03, a, 'YXZ'); q.setFromEuler(e); s3.set(r * (1 + k), r * (1 - k), r * (1 + Math.abs(k) * .4)); v.set(x, y, z)
    // Squash follows the ground, not the spin of the piece.
    m.makeRotationFromQuaternion(q); n.makeScale(s3.x, s3.y, s3.z); m.premultiply(n); m.setPosition(v)
    kit.levels[level].forEach((part, j) => {
      n.copy(m); if (part.pump) { const w = pump * .09; n.multiply(tmp.makeTranslation(0, 0, w)) }
      if (part.at) n.multiply(part.at)
      drawn[level][j].setMatrixAt(i, n)
    })
  }
  const tmp = new THREE.Matrix4()

  // --- Aim, sparks, rings --------------------------------------------------
  const guide = mesh(plane, light('#ffffff', .3, beamTex), [.1, 1, 1], [0, 0, .2], flight), ghost = mesh(keep(new THREE.RingGeometry(.9, 1, 48)), light('#ffffff', .5, null), [1, 1, 1], [0, 0, .2], flight), halo = mesh(plane, light('#ffffff', .35), [1, 1, 1], [0, 0, -.8], flight)
  const spark = keep(new THREE.BufferGeometry()), sPos = new Float32Array(SPARKS * 3), sCol = new Float32Array(SPARKS * 3), sSize = new Float32Array(SPARKS), sVel = new Float32Array(SPARKS * 3), sLife = new Float32Array(SPARKS); let sNext = 0
  spark.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); spark.setAttribute('color', new THREE.BufferAttribute(sCol, 3)); spark.setAttribute('size', new THREE.BufferAttribute(sSize, 1))
  const sparkMat = keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: { value: 30 } }, vertexShader: 'attribute float size; attribute vec3 color; varying vec3 vC; uniform float px; void main(){ vC=color; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=size*px; }', fragmentShader: 'varying vec3 vC; void main(){ vec2 d=abs(gl_PointCoord-.5)*2.; float s=max(0.,1.-d.x*d.y*9.-max(d.x,d.y)); float c=max(0.,1.-length(d)); gl_FragColor=vec4(vC*(s*1.4+c*c),1.); }' }))
  const sparks = new THREE.Points(spark, sparkMat); sparks.frustumCulled = false; flight.add(sparks)
  const burst = (x: number, y: number, count: number, color: string, power: number) => {
    for (let i = 0; i < (reduced ? Math.min(6, count) : count); i++) {
      const k = sNext++ % SPARKS, a = Math.random() * Math.PI * 2, w = power * (.35 + Math.random() * .8); c3.set(Math.random() < .3 ? '#ffffff' : color)
      sPos.set([x, y, .9 + Math.random()], k * 3); sVel.set([Math.cos(a) * w, Math.sin(a) * w + 2, Math.random() * 3], k * 3); sCol.set([c3.r, c3.g, c3.b], k * 3); sLife[k] = .5 + Math.random() * .6; sSize[k] = .35 + Math.random() * .5
    }
  }
  const rings = Array.from({ length: 6 }, () => ({ o: mesh(ghost.geometry, light('#ffffff', 0, null), [1, 1, 1], [0, 0, 1], flight), f: mesh(plane, light('#ffffff', 0), [1, 1, 1], [0, 0, 1.1], flight), t: 1, r: 1 })); let ringNext = 0
  const ring = (x: number, y: number, r: number, color: string) => { const k = rings[ringNext++ % rings.length]; k.t = 0; k.r = r; for (const o of [k.o, k.f]) { o.position.x = x; o.position.y = y; (o.material as THREE.MeshBasicMaterial).color.set(color) } }

  let time = 0, jolt = 0, popped = 0, held = 0, heldX = 0, heldLevel: Level = 0, w = 1, h = 1, unit = 30, party = 0
  const span = { left: -W / 2 - .95, right: W / 2 + .95, bottom: -2, top: HAND_Y + 1.5 }
  return {
    icons,
    resize(width, height, inset) {
      w = Math.max(1, width); h = Math.max(1, height); renderer.setPixelRatio(ratio); renderer.setSize(w, h)
      const bw = Math.max(60, w - inset.left - inset.right), bh = Math.max(60, h - inset.top - inset.bottom); unit = Math.min(bw / (span.right - span.left), bh / (span.top - span.bottom))
      const cy = (span.top + span.bottom) / 2, dist = h / unit / 2 / Math.tan(camera.fov * Math.PI / 360) + D
      camera.aspect = w / h; camera.position.set(0, cy + dist * .1, dist); camera.lookAt(0, cy, 0)
      // Slide the picture so the case sits between the panels, not in the middle of the screen.
      camera.setViewOffset(w, h, -(inset.left - inset.right) / 2, -(inset.top - inset.bottom) / 2 + (bh - unit * (span.top - span.bottom)) * -.12, w, h); camera.updateProjectionMatrix()
      sparkMat.uniforms.px.value = unit * ratio
    },
    render(g, dt, beat) {
      time += dt; if (!lite && dt > 0) { slow = slow * .97 + (dt > .024 ? 1 : 0) * .03; if (slow > .6 && ratio > 1) { ratio = Math.max(1, ratio - .35); slow = 0; renderer.setPixelRatio(ratio); renderer.setSize(w, h); sparkMat.uniforms.px.value = unit * ratio } }
      jolt = Math.max(0, jolt - dt * 4); popped = Math.max(0, popped - dt * 3.4); party = Math.max(0, party - dt)
      counts.fill(0); let mirrors = 0
      for (const p of g.pieces) {
        const pump = Math.max(pumps.get(p.id) ?? 0, beat * .55); if (pumps.has(p.id)) { const k = pumps.get(p.id)! - dt * 5; if (k > 0) pumps.set(p.id, k); else pumps.delete(p.id) }
        if (p.level === 5) mirrors++
        if (p.squash > .7 && p.level === 4) pumps.set(p.id, 1)
        put(p.level, p.id, p.x - W / 2, p.y, ((p.id * 29) % 5 - 2) * .06, p.a, radius(p), reduced ? 0 : p.squash, pump)
      }
      // The piece in your hand.
      const playing = g.phase === 'playing', r = PIECES[g.current].r; held = playing ? Math.min(1, held + dt * (g.cooldown > .2 ? 0 : 6)) : 0
      if (heldLevel !== g.current || g.cooldown > .2) { heldLevel = g.current; if (g.cooldown > .2) held = 0 }
      heldX += (g.handX - W / 2 - heldX) * (1 - Math.exp(-dt * 26))
      const show = held > .02, bob = reduced ? 0 : Math.sin(time * 3) * .07
      if (show) put(g.current, 999, heldX, HAND_Y + bob, .2, (g.handX - W / 2 - heldX) * -.5, r * (1 - (1 - held) ** 3), 0, beat)
      guide.visible = ghost.visible = halo.visible = show && playing
      if (show) {
        const y = landing(g), top = HAND_Y - r; guide.position.set(heldX, (top + y) / 2, .2); guide.scale.set(.16, Math.max(.1, top - y), 1); ghost.position.set(heldX, y, .3); ghost.scale.setScalar(r); halo.position.set(heldX, HAND_Y, -.8); halo.scale.setScalar(r * 4.4)
        ;(halo.material as THREE.MeshBasicMaterial).color.set(COLORS[g.current]); (ghost.material as THREE.MeshBasicMaterial).opacity = .22 + .14 * Math.sin(time * 5)
      }
      kit.levels.forEach((parts, l) => parts.forEach((_, j) => { const o = drawn[l][j]; o.count = counts[l]; o.visible = counts[l] > 0; o.instanceMatrix.needsUpdate = true }))
      const shaking = reduced ? 0 : g.shaking; flight.position.x = -Math.sin(g.shaking * 34) * .28 * (shaking > 0 ? 1 : 0); flight.rotation.z = Math.sin(g.shaking * 34) * .018 * (shaking > 0 ? 1 : 0); flight.position.y = reduced ? 0 : -jolt * jolt * .16
      // Lights of the room.
      const danger = g.danger, pulse = danger > 0 ? .5 + .5 * Math.sin(time * 14) : 0; rimMat.color.copy(calm).lerp(alarm, Math.min(1, danger * 2)).multiplyScalar(1 + beat * .3 + pulse * .8); const glow = rimGlow.material as THREE.MeshBasicMaterial; glow.color.copy(rimMat.color); glow.opacity = .14 + beat * .1 + danger * .5
      pink.intensity = 55 + beat * 30 + party * 60; blue.intensity = 55 + beat * 30 + party * 60; pop.intensity = popped * popped * 120
      if (!reduced) { bokeh.forEach((b, i) => { b.position.y += Math.sin(time * .4 + i) * dt * .25; (b.material as THREE.MeshBasicMaterial).opacity = (.1 + (i * 13 % 10) / 90) * (.8 + beat * .5) }); beams.forEach((b, i) => { b.rotation.z = Math.sin(time * .5 + i * 2.2) * .35 + (i ? -.15 : .15); (b.material as THREE.MeshBasicMaterial).opacity = .07 + beat * .07 + party * .06 }) }
      spots.forEach((o, i) => { const a = time * (reduced ? 0 : .35) + i * 2.4, mat = o.material as THREE.MeshBasicMaterial; mat.opacity += ((mirrors || party > 0 ? .34 : 0) - mat.opacity) * Math.min(1, dt * 3); o.visible = mat.opacity > .01; o.position.x = Math.sin(a) * (W / 2 - .5); o.position.y = H / 2 + Math.sin(a * .73 + i) * (H / 2 - .6) })
      for (let i = 0; i < SPARKS; i++) { if (sLife[i] <= 0) { sSize[i] = 0; continue } sLife[i] -= dt; sVel[i * 3 + 1] -= 13 * dt; for (let j = 0; j < 3; j++) sPos[i * 3 + j] += sVel[i * 3 + j] * dt; if (sLife[i] < .3) sSize[i] *= 1 - dt * 6 }
      for (const key of ['position', 'color', 'size']) spark.attributes[key].needsUpdate = true
      for (const k of rings) { k.t = Math.min(1, k.t + dt * 2.6); const o = 1 - (1 - k.t) ** 3, live = k.t < 1; k.o.visible = k.f.visible = live; k.o.scale.setScalar(k.r * (1 + o * .9)); k.f.scale.setScalar(k.r * (3.4 + o)); (k.o.material as THREE.MeshBasicMaterial).opacity = (1 - k.t) * .8; (k.f.material as THREE.MeshBasicMaterial).opacity = (1 - k.t) ** 2 * .85 }
      renderer.render(scene, camera)
    },
    effect(ev) {
      if (ev.type === 'merge') { const r = PIECES[ev.level].r, x = ev.x - W / 2; ring(x, ev.y, r, COLORS[ev.level]); burst(x, ev.y, 10 + ev.level * 7, COLORS[ev.level], 4 + ev.level * 1.3); pop.color.set(COLORS[ev.level]); pop.position.set(x, ev.y, 3.4); popped = .5 + ev.level * .09; if (ev.level === 6) party = 3 }
      else if (ev.type === 'double') { ring(ev.x - W / 2, ev.y, 4, '#ffd45c'); burst(ev.x - W / 2, ev.y, 160, '#ffd45c', 13); popped = 1; pop.color.set('#ffd45c'); pop.position.set(ev.x - W / 2, ev.y, 4); party = 5 }
      else if (ev.type === 'hit') { const k = PIECES[ev.level].r * ev.speed / 50; jolt = Math.min(1, Math.max(jolt, k)); if (ev.speed > 14) burst(ev.x - W / 2, ev.y, 3, '#9b8fc0', 2) }
    },
    toCase(x) { return (x - w / 2 - (cameraShift())) / unit + W / 2 },
    project(x, y) { v.set(x - W / 2, y, 0).project(camera); return { x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h } },
    dispose() { el.removeEventListener('webglcontextlost', lost); trash.forEach(o => o.dispose()); renderer.dispose(); el.remove() },
  }
  /** Horizontal slide applied in resize (landscape puts the panels at one side). */
  function cameraShift() { return -(camera.view?.offsetX ?? 0) }
}
