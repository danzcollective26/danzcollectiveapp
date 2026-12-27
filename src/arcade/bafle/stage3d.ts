/**
 * OPERACIÓN BAFLE · the picture. Draws the state of engine.ts and never changes it. The same scene has two
 * looks: full 3D, and `pixel`, painted small with few colours and a dither, like the arcade boards of the 90s.
 */
import * as THREE from 'three'
import { BOSS_BOX, jet, type Foe, type Fx, type Game, type HeroId, type ShotKind } from './engine'
import { Person, crowdInk, forgetCasts, type PoseIn } from './crowd3d'
import { buildStreet, sign } from './street3d'
import * as T from './things3d'
import { PRINTS, SPOTS, createPrint, type PrintId } from './print'

export type LookId = '3d' | 'pixel' | PrintId
export interface Stage { /** Units of street that fit across. */ view: number; resize(w: number, h: number): void; render(g: Game, dt: number): void; effect(fx: Fx): void; project(x: number, y: number): { x: number; y: number }; setLook(look: LookId): void; dispose(): void }
const FOV = 22, TAN = Math.tan(FOV / 2 * Math.PI / 180), PIXEL_ROWS = 208, PUFFS = 90, BITS = 160, NOTES = 40
const FLOAT_COLORS = ['#ffb04a', '#ff5a4a', '#e8e0d0']

export function createStage(host: HTMLElement, o: { game: Game; hero: HeroId; look: LookId; reduced: boolean; onLost: () => void }): Stage | null {
  let renderer: THREE.WebGLRenderer
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }) } catch { return null }
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), software = /swiftshader|llvmpipe|software|softpipe/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''))
  // Without a graphics card, fewer pixels and no shadows. ?bafle=full forces everything for screenshots.
  const lite = software && new URLSearchParams(location.search).get('bafle') !== 'full'
  let ratio = lite ? .5 : Math.min(2, window.devicePixelRatio || 1), look = o.look, slow = 0, frames = 0, spent = 0
  renderer.shadowMap.enabled = !lite; renderer.shadowMap.type = THREE.PCFShadowMap
  const el = renderer.domElement; el.className = 'bafle-canvas'; el.setAttribute('aria-hidden', 'true'); host.prepend(el)
  const lost = (e: Event) => { e.preventDefault(); o.onLost() }; el.addEventListener('webglcontextlost', lost)

  const trash: { dispose(): void }[] = [], keep = <D extends { dispose(): void }>(d: D) => { trash.push(d); return d }
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#4a3444', 26, 70); scene.background = new THREE.Color('#14152a')
  const camera = new THREE.PerspectiveCamera(FOV, 1, 4, 90)
  const hemi = new THREE.HemisphereLight('#aab4d8', '#4a3a48', 1.7), sun = new THREE.DirectionalLight('#ffc890', 2.6); sun.castShadow = !lite; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.002; sun.shadow.normalBias = .03
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 12, bottom: -8, near: 1, far: 50 }); scene.add(hemi, sun, sun.target)
  const steps = keep(new THREE.DataTexture(new Uint8Array([125, 190, 255]), 3, 1, THREE.RedFormat)); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true
  const toon = keep(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps })), hot = keep(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps, emissive: '#ffffff', emissiveIntensity: .6 }))
  const inkBody = keep(crowdInk(3.4)), inkThing = keep(crowdInk(.028)), inkProp = keep(crowdInk(3.2))
  const street = buildStreet(o.game.level, steps, inkThing, !lite); scene.add(street.group)

  // --- Things that move ---------------------------------------------------
  const solid = (g: THREE.BufferGeometry, ink: THREE.Material = inkThing) => { keep(g); const group = new THREE.Group(), body = new THREE.Mesh(g, toon), line = new THREE.Mesh(g, ink); body.castShadow = !lite; group.add(line, body); return group }
  const paint = (g: THREE.Object3D, flash: boolean) => g.traverse(m => { const mesh = m as THREE.Mesh; if (mesh.isMesh && (mesh.material === toon || mesh.material === hot)) mesh.material = flash ? hot : toon })
  const people = new Map<string, Person>(), used = new Set<string>()
  const person = (key: string, who: Person['who']) => { let p = people.get(key); if (!p) { p = new Person(who, steps, inkBody, !lite); people.set(key, p); scene.add(p.group) } p.group.visible = true; used.add(key); return p }
  const gun = solid(T.gunGeometry(), inkProp); gun.matrixAutoUpdate = false; scene.add(gun)
  const props = { escoba: keep(T.broomGeometry()), presidente: keep(T.folderGeometry()) }, held = new Map<number, THREE.Group>()
  const prop = (f: Foe) => { let p = held.get(f.id); if (!p) { p = solid(props[f.kind as 'escoba'], inkProp); p.matrixAutoUpdate = false; held.set(f.id, p); scene.add(p) } return p }
  const van = solid(T.vanGeometry()), cannon = solid(T.cannonGeometry()); cannon.position.set(-.2, 2.38, 0); van.add(cannon); scene.add(van)
  const boss = new THREE.Group(), nozzle = solid(T.nozzleGeometry()), brushes = [0, 1].map(() => solid(T.brushGeometry())), beacons = [0, 1].map(() => new THREE.Mesh(keep(T.beaconGeometry()), hot))
  boss.add(solid(T.bossGeometry()), nozzle, ...brushes, ...beacons); nozzle.position.set(-1.1, 3.05, 0); brushes[0].position.set(-2.25, .05, .75); brushes[1].position.set(-2.25, .05, -.75); beacons[0].position.set(-1.5, 2.72, .6); beacons[1].position.set(-.7, 2.72, .6); boss.visible = false; scene.add(boss)
  const plate = sign('LIMPIEZA 3000', 1.6, .5, '#d0cfc8', '#1f2c4a', { tilt: 0 }); plate.position.set(.84, 1.7, .92); keep(plate.geometry); keep(plate.material as THREE.MeshBasicMaterial); keep((plate.material as THREE.MeshBasicMaterial).map!); boss.add(plate)
  const water = new THREE.Mesh(keep(new THREE.CylinderGeometry(.3, .34, 1, 14, 1, true)), keep(new THREE.MeshBasicMaterial({ color: '#8fe4ff', transparent: true, opacity: .85 }))), foam = new THREE.Mesh(keep(new THREE.CylinderGeometry(.13, .16, 1, 10, 1, true)), keep(new THREE.MeshBasicMaterial({ color: '#ffffff' })))
  water.rotation.z = foam.rotation.z = Math.PI / 2; scene.add(water, foam)
  const aim = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({ color: '#ff3b4c', transparent: true, opacity: .3, depthWrite: false }))); scene.add(aim)
  const drones = new Map<number, THREE.Group>(), droneG = keep(T.droneGeometry()), rotorG = keep(T.rotorGeometry()), mega = new Map<number, THREE.Group>(), megaG = keep(T.megaphoneGeometry())
  const crateG = { caja: keep(T.boxGeometry()), contenedor: keep(T.binGeometry()) }, crates = new Map<number, THREE.Group>(), giftG = Object.fromEntries(Object.entries(T.GIFTS).map(([k, f]) => [k, keep(f())])), gifts = new Map<number, THREE.Group>()
  const chairG = keep(T.chairGeometry()), ropeG = keep(T.ropeGeometry()), cardG = keep(T.postcardGeometry())
  const seats = o.game.captives.map(c => { const s = solid(chairG), rope = solid(ropeG), card = c.away ? solid(cardG) : null; if (card) s.add(card); else s.add(rope); s.position.set(c.x, c.y, -.55); scene.add(s); return { s, rope } })

  // --- Shots, puffs and notes: instanced ------------------------------------
  const at = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), size = new THREE.Vector3(), tint = new THREE.Color()
  const many = (g: THREE.BufferGeometry, m: THREE.Material, n: number, z = 0) => { const i = new THREE.InstancedMesh(g, m, n); i.count = 0; i.frustumCulled = false; i.renderOrder = z; scene.add(i); trash.push(i); return i }
  const shotG = Object.fromEntries(Object.entries(T.SHOTS).map(([k, f]) => { const g = keep(f()); return [k, [many(g, inkThing, 60), many(g, toon, 60)]] })) as unknown as Record<string, THREE.InstancedMesh[]>
  const glow = keep(new THREE.MeshBasicMaterial({ color: '#ffffff' })), beam = many(keep(new THREE.BoxGeometry(1.5, .09, .09)), glow, 60), wave = many(keep(new THREE.TorusGeometry(1, .11, 8, 26, Math.PI * 1.1)), glow, 40), hush = many(keep(new THREE.TorusGeometry(1, .16, 8, 22)), glow, 30)
  const puffM = keep(new THREE.MeshToonMaterial({ gradientMap: steps, emissive: '#442211', emissiveIntensity: .5 })), puffG = keep(new THREE.IcosahedronGeometry(1, 2)), puffs = many(puffG, puffM, PUFFS), bits = many(keep(new THREE.BoxGeometry(1, 1, 1)), glow, BITS)
  const noteMap = keep((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; x.font = '900 60px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = '#17121f'; x.strokeText('♪', 32, 34); x.fillStyle = '#fff'; x.fillText('♪', 32, 34); return new THREE.CanvasTexture(c) })())
  const notes = many(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({ map: noteMap, transparent: true, alphaTest: .4, fog: false })), NOTES, 6)
  const blobMap = keep((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, r = x.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, '#07070ccc'); r.addColorStop(.6, '#07070c88'); r.addColorStop(1, '#07070c00'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })())
  const blobs = many(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({ map: blobMap, transparent: true, depthWrite: false })), 60, 1)
  type Puff = { x: number; y: number; z: number; vx: number; vy: number; r: number; age: number; life: number; color: string }
  type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; s: number; age: number; life: number; color: string; note?: boolean }
  let smoke: Puff[] = [], dust: Bit[] = [], shake = 0, time = 0, noteAt = 0, kick = 0
  const rnd = (a = 1) => (Math.random() - .5) * 2 * a
  const place = (m: THREE.InstancedMesh, x: number, y: number, z: number, rx: number, ry: number, rz: number, sx: number, sy = sx, sz = sx, color?: string) => { if (m.count >= m.instanceMatrix.count) return; at.compose(pos.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), size.set(sx, sy, sz)); m.setMatrixAt(m.count, at); if (color) m.setColorAt(m.count, tint.set(color)); m.count++ }
  const pop = (x: number, y: number, n: number, colors: string[], speed: number, note = false) => { for (let i = 0; i < n; i++) dust.push({ x, y, z: rnd(.3) + .3, vx: rnd(speed), vy: Math.random() * speed, vz: rnd(1.4), s: note ? .5 : .07 + Math.random() * .1, age: 0, life: note ? 1.1 + Math.random() * .6 : .35 + Math.random() * .3, color: colors[i % colors.length], note }) }

  // --- Pixel look: small picture, few colours, ordered dither -----------------
  const small = keep(new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); small.texture.colorSpace = THREE.NoColorSpace
  const post = keep(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: small.texture }, size: { value: new THREE.Vector2(1, 1) } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
    uniform sampler2D map; uniform vec2 size; varying vec2 u;
    float bayer(vec2 p){ vec2 a = mod(floor(p), 4.); float m = mod(a.x, 2.) * 2. + mod(a.y, 2.) * 3. - mod(a.x, 2.) * mod(a.y, 2.) * 4.; vec2 b = floor(a / 2.); float n = b.x * 2. + b.y * 3. - b.x * b.y * 4.; return (m * 4. + n + .5) / 16. - .5; }
    vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(vec3(.0031308), c)); }
    void main(){ vec2 p = (floor(u * size) + .5) / size; vec3 c = srgb(texture2D(map, p).rgb); float g = dot(c, vec3(.3, .59, .11)); c = mix(vec3(g), c, 1.22); c = (c - .5) * 1.08 + .5;
      gl_FragColor = vec4(floor(clamp(c, 0., 1.) * 9. + .5 + bayer(u * size) * .3) / 9., 1.); }` }))
  const screen = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); screen.add(new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), post))

  const print = keep(createPrint()), printed = () => look in PRINTS
  /** Where music is sounding: the colour of `musica` lives there. */
  let echoes: { x: number; y: number; r: number; age: number; life: number }[] = []

  let W = 1, H = 1, tall = 8, base = -1.5, lift = 0
  const api: Stage = {
    view: 16,
    resize(w, h) {
      W = Math.max(1, w); H = Math.max(1, h); const aspect = W / H
      tall = aspect > 1.2 ? 7.8 : 9.4; if (tall * aspect < 11) tall = 11 / aspect; if (tall * aspect > 18.5) tall = 18.5 / aspect
      base = aspect > 1.2 ? -1.75 : -1.5; api.view = tall * aspect; camera.aspect = aspect; camera.updateProjectionMatrix(); fit()
    },
    setLook(next) { look = next; fit() },
    effect(fx) {
      if (look === 'musica' && ['dance', 'boom', 'melee', 'rescue', 'pickup', 'win'].includes(fx.type)) echoes.push({ x: fx.x, y: fx.y, r: fx.type === 'dance' ? 2 : fx.type === 'win' ? 14 : 1.7, age: 0, life: fx.type === 'win' ? 6 : 1.1 })
      switch (fx.type) {
        case 'shot': kick = 1; pop(fx.x, fx.y, fx.weapon === 'graves' || fx.weapon === 'bajo' ? 4 : 1, ['#fff3b0', '#ffd23f'], 3); break
        case 'spark': pop(fx.x, fx.y, fx.block ? 2 : 3, fx.block ? ['#ffffff', '#8fb2ff'] : ['#ffffff', '#ffc04a', '#ff7a2a'], 4); break
        case 'melee': pop(fx.x, fx.y, 9, ['#ffffff', '#ff7a2a', '#ffc04a'], 6); shake = Math.max(shake, .1); break
        case 'dance': pop(fx.x, fx.y, 2, FLOAT_COLORS, 2.4, true); break
        case 'boom': {
          const n = (fx.size < 1.25 ? 3 : Math.round(3 + fx.size * 1.6)); shake = Math.max(shake, .12 + fx.size * .07)
          for (let i = 0; i < n; i++) { const a = i / n * 6.28, r = fx.size * (.25 + Math.random() * .5); smoke.push({ x: fx.x + Math.cos(a) * r * .5, y: fx.y + Math.sin(a) * r * .5, z: .2 + rnd(.4), vx: Math.cos(a) * fx.size * 2.6, vy: Math.sin(a) * fx.size * 2.2 + 1, r: Math.min(.62, fx.size * (.2 + Math.random() * .16)), age: -Math.random() * .06, life: .2 + Math.random() * .16, color: ['#ffe9b0', '#ff9a2e', '#e8501e', '#7a2a18'][i % 4] }) }
          pop(fx.x, fx.y, 8, ['#fff3b0', '#ff7a1a', '#ffb04a'], 8); break
        }
        case 'land': case 'jump': for (const d of [-1, 1]) smoke.push({ x: fx.x, y: fx.y + .1, z: .3, vx: d * 1.6, vy: .5, r: .14, age: 0, life: .3, color: '#8a8590' }); break
        case 'hurt': case 'vanhurt': shake = Math.max(shake, .24); pop(fx.x, fx.y, 8, ['#ff3b4c', '#ffffff'], 5); break
        case 'rescue': case 'win': case 'checkpoint': pop(fx.x, fx.y, fx.type === 'win' ? 26 : 9, FLOAT_COLORS, fx.type === 'win' ? 7 : 3.4, true); break
        case 'pickup': pop(fx.x, fx.y, 10, ['#ffffff', '#d9fa69'], 4); break
        case 'bossin': shake = .35; break
      }
    },
    project(x, y) { const v = new THREE.Vector3(x, y, 0).project(camera); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H } },
    render(g, dt) {
      time += dt; kick = Math.max(0, kick - dt * 9); shake = Math.max(0, shake - dt * .9)
      const amount = o.reduced ? 0 : shake, dist = tall / 2 / TAN, high = Math.max(0, g.hero.y + 3.1 - (base + tall)); lift += (high - lift) * Math.min(1, dt * 5)
      const cy = base + tall / 2 + lift, cx = g.cam + rnd(amount) * .5
      camera.position.set(cx, cy + 1.5 + rnd(amount) * .5, dist); camera.lookAt(cx, cy, 0); camera.updateMatrixWorld()
      const fog = scene.fog as THREE.Fog; fog.near = dist + 5; fog.far = dist + 58; sun.position.set(g.cam + 7, 13, 11); sun.target.position.set(g.cam, 1, 0); street.follow(g.cam)
      for (const m of [beam, wave, hush, puffs, bits, notes, blobs, ...Object.values(shotG).flat()]) m.count = 0
      used.clear()
      const shade = (x: number, y: number, z: number, w: number) => place(blobs, x, y + .025, z, -Math.PI / 2, 0, 0, w, w * .5, 1)

      // Hero
      const h = g.hero, blink = h.safe > 0 && g.phase === 'play' && Math.floor(time * 16) % 2 === 0, me = person('hero', o.hero), dead = g.phase === 'dead', won = g.phase === 'win' && !h.inVan
      const hero: PoseIn = { x: h.x, y: h.y, z: 0, face: h.face, stride: h.stride, pace: Math.abs(h.vx) / 5.8, ground: h.ground, vy: h.vy, crouch: h.crouch ? 1 : 0, act: dead ? 'down' : won ? 'cheer' : 'gun', swing: h.throwing > 0 ? h.throwing / .25 : h.melee > 0 ? h.melee / .25 : 0, aim: h.aim, recoil: h.recoil, time, style: 0, flash: h.hurt > .22 ? 1 : 0 }
      if (h.inVan) { me.group.visible = false; gun.visible = false }
      else { gun.matrix.copy(me.pose(hero, dt)); me.group.visible = !blink; gun.visible = !blink && !dead && !won; shade(h.x, Math.max(0, floorOf(g, h.x, h.y)), 0, 1.1) }

      // Neighbours: awake at the front, dancing at the back.
      for (const f of g.foes) {
        if (Math.abs(f.x - g.cam) > api.view / 2 + 2.5) continue
        if (f.kind === 'dron' || f.kind === 'megafono') { thingFoe(f); shade(f.x, 0, 0, f.kind === 'dron' ? .9 : 1.5); continue }
        const dancing = f.state === 'dance', p = person(`f${f.id}`, f.kind), back = dancing ? -Math.min(1.9, f.act * 4) : f.kind === 'senora' ? .3 : 0, wind = f.state === 'windup' ? { vecino: .5, senora: .5, escoba: .34, presidente: .5 }[f.kind as 'vecino'] : 0
        const swing = f.state === 'windup' ? .65 * (1 - Math.max(0, f.act) / wind) + .05 : f.state === 'recover' ? .85 : 0
        const act: PoseIn['act'] = dancing ? 'cheer' : f.state === 'scared' ? 'panic' : f.kind === 'escoba' ? 'broom' : f.kind === 'presidente' && f.shield > 0 ? 'shield' : 'walk'
        const m = p.pose({ x: f.x, y: f.y, z: -back, face: f.face, stride: f.stride, pace: dancing ? 0 : Math.abs(f.vx) / 3.4, ground: f.ground, vy: f.vy, crouch: 0, act, swing, aim: 0, recoil: 0, time, style: f.id % 7, flash: f.hurt > 0 && !dancing ? 1 : 0, spin: dancing && !o.reduced ? -f.act * 11 : 0 }, dt)
        if (!dancing) shade(f.x, f.y > .1 && f.ground ? f.y : Math.max(0, floorOf(g, f.x, f.y)), -back, 1)
        if ((f.kind === 'escoba' || f.kind === 'presidente') && !dancing && (f.kind === 'escoba' || f.shield > 0)) { const t = prop(f); t.matrix.copy(m); t.visible = true; paint(t, f.hurt > 0) }
      }
      for (const [id, t] of held) if (!g.foes.some(f => f.id === id && f.state !== 'dance' && (f.kind === 'escoba' || f.shield > 0))) { t.removeFromParent(); held.delete(id) }
      for (const map of [drones, mega]) for (const [id, t] of map) if (!g.foes.some(f => f.id === id)) { t.removeFromParent(); map.delete(id) }

      // The crew: tied to a chair until you get there, then a dance.
      g.captives.forEach((c, i) => {
        const near = Math.abs(c.x - g.cam) < api.view / 2 + 2; seats[i].s.visible = near; seats[i].rope.visible = !c.free; seats[i].s.position.z = c.free ? -1 : -.45
        if (!near || c.away) return
        const p = person(`c${i}`, c.who); p.pose({ x: c.x + (c.free ? Math.min(.9, c.age * 2) : 0), y: c.y, z: c.free ? -.5 : -.4, face: h.x < c.x && !c.free ? -1 : 1, stride: 0, pace: 0, ground: true, vy: 0, crouch: 0, act: c.free ? (c.age < 1.2 ? 'cheer' : 'dance') : 'tied', swing: 0, aim: 0, recoil: 0, time, style: i * 2 + 1, flash: 0 }, dt); shade(c.x, c.y, -.4, 1.2)
      })
      // Bodies are heavy: whoever is out of the picture goes.
      for (const [key, p] of people) if (!used.has(key)) { p.dispose(); people.delete(key) }

      const v = g.van; van.visible = !v.gone && Math.abs(v.x - g.cam) < api.view / 2 + 3
      if (van.visible) { const drive = h.inVan ? 1 : 0, bump = Math.sin(time * 26) * .018 * drive + Math.abs(Math.sin(time * 6.6)) * .05; van.position.set(v.x, v.y + bump, -.1); van.rotation.z = -v.vx * .006 + (v.ground ? 0 : v.vy * .012); van.scale.set(1, 1 + Math.abs(Math.sin(time * 6.6)) * .018, 1); cannon.rotation.set(0, h.face < 0 && drive ? Math.PI : 0, drive ? v.aim : .25); cannon.scale.setScalar(1 + v.recoil * .13); paint(van, v.hurt > 0); shade(v.x, 0, 0, 3.8) }
      drawBoss(g)
      sync(g.crates, crates, c => crateG[c.kind], (t, c) => { t.position.set(c.x, c.y, -.15); t.rotation.z = c.hurt > 0 ? .05 : 0; paint(t, c.hurt > 0) }, g.cam)
      sync(g.pickups, gifts, p => giftG[p.gift], (t, p) => { t.position.set(p.x, p.y + .12 + Math.sin(time * 4) * .07, .25); t.rotation.y = Math.sin(time * 2.4) * .7; t.scale.setScalar(1.15) }, g.cam)

      for (const s of g.shots) {
        const turn = Math.atan2(s.vy, s.vx)
        if (s.kind === 'laser') place(beam, s.x, s.y, 0, 0, 0, turn, 1, 1, 1, Math.floor(s.age * 30) % 2 ? '#ff3a4a' : '#ffffff')
        else if (s.kind === 'graves') { for (let i = 0; i < 3; i++) place(wave, s.x - Math.cos(turn) * i * .3, s.y - Math.sin(turn) * i * .3, 0, 0, 0, turn - Math.PI * .55, s.size * (1 - i * .24), s.size * (1 - i * .24), 1, ['#ffd08a', '#ff7a2a', '#a8321c'][i]) }
        else if (s.kind === 'chist') { for (let i = 0; i < 2; i++) place(hush, s.x - Math.sign(s.vx) * i * .22, s.y, 0, 0, 1.15, 0, s.size * (1 - i * .3), s.size * (1 - i * .3), 1, i ? '#ffffff' : '#ff3b4c') }
        else { const spin = s.kind === 'plato' ? s.age * 24 : s.kind === 'casete' || s.kind === 'multa' ? s.age * 13 : s.kind === 'bajo' ? turn : s.age * 9 * Math.sign(-s.vx || 1), tilt = s.kind === 'plato' ? .9 : 0; for (const m of shotG[s.kind as Exclude<ShotKind, 'laser' | 'graves' | 'chist'>]) place(m, s.x, s.y, 0, 0, tilt, spin, 1); if (s.kind === 'bajo' || s.kind === 'bola') dust.push({ x: s.x, y: s.y, z: 0, vx: 0, vy: 0, vz: 0, s: .1, age: 0, life: .22, color: s.kind === 'bajo' ? '#ff9a3a' : '#9aa4b8' }) }
        if (!s.mine && s.kind !== 'chist') shade(s.x, 0, 0, .5)
      }

      // Notes rise from the party; everything loose falls and fades by shrinking.
      noteAt -= dt; if (noteAt <= 0) { noteAt = .4; const party = g.foes.filter(f => f.state === 'dance' && Math.abs(f.x - g.cam) < api.view / 2), f = party[Math.floor(Math.random() * party.length)]; if (f) dust.push({ x: f.x + rnd(.4), y: f.y + 1.9, z: -1, vx: rnd(.5), vy: 1.3, vz: 0, s: .42, age: 0, life: 1.3, color: FLOAT_COLORS[Math.floor(Math.random() * 4)], note: true }) }
      if (smoke.length > PUFFS) smoke = smoke.slice(-PUFFS); if (dust.length > BITS) dust = dust.slice(-BITS)
      smoke = smoke.filter(p => { p.age += dt; if (p.age < 0) return true; const k = p.age / p.life; if (k >= 1) return false; p.vx *= .93; p.vy *= .94; p.x += p.vx * dt; p.y += (p.vy + .8) * dt; place(puffs, p.x, p.y, p.z, 0, 0, 0, p.r * (k < .25 ? .6 + k * 2.4 : 1.2 * (1 - (k - .25) / .75)), undefined, undefined, k < .3 ? p.color : k < .5 ? '#b8481e' : '#38323a'); return true })
      dust = dust.filter(b => { b.age += dt; const k = b.age / b.life; if (k >= 1) return false; if (!b.note) b.vy -= 15 * dt; else { b.vy *= .97; b.vx = b.vx * .96 + Math.sin(b.age * 6 + b.s * 40) * .06 } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.note) place(notes, b.x, b.y, Math.max(b.z, -1), 0, 0, Math.sin(b.age * 5) * .3, b.s * Math.min(1, k * 6) * Math.min(1, (1 - k) * 3), undefined, 1, b.color); else place(bits, b.x, b.y, b.z, b.age * 9, 0, b.age * 7, b.s * (1 - k * .7), undefined, undefined, b.color); return true })
      for (const m of [beam, wave, hush, puffs, bits, notes, blobs, ...Object.values(shotG).flat()]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.visible = m.count > 0 }

      if (look === 'pixel') { renderer.setRenderTarget(small); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(screen, flat) }
      else if (printed()) {
        const u = print.uniforms, pxs = u.size.value.y / tall; u.near.value = camera.near; u.far.value = camera.far; u.dist.value = dist; u.style.value = PRINTS[look as PrintId]; u.slide.value.set(cx * pxs, cy * pxs)
        if (look === 'musica') {
          echoes = echoes.filter(q => (q.age += dt) < q.life)
          const from: [number, number, number][] = [...echoes.slice(-6).map(q => { const t = q.age / q.life; return [q.x, q.y, q.r * Math.min(1, t * 6) * Math.min(1, (1 - t) * 2.4)] as [number, number, number] }), ...(h.inVan ? [[v.x, v.y + 1.3, 2.1 + v.recoil * .3] as [number, number, number]] : [[h.x - h.face * .35, h.y + 1.1, .95 + h.recoil * .12] as [number, number, number]]), ...g.shots.filter(s => s.mine).slice(-7).map(s => [s.x, s.y, .32 + s.size] as [number, number, number])]
          for (let i = 0; i < SPOTS; i++) { const s = from[i]; if (!s) { print.spots[i].set(0, 0, 0); continue } const q = api.project(s[0], s[1]); print.spots[i].set(q.x / W, 1 - q.y / H, s[2] / tall) }
        }
        renderer.setRenderTarget(print.target); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(print.scene, flat)
      } else renderer.render(scene, camera)
      // A phone that cannot keep up gets fewer pixels first and no shadows later.
      if (!lite && dt > 0) { frames++; spent += dt; if (frames >= 90) { slow = spent / frames > 1 / 42 ? slow + 1 : 0; frames = 0; spent = 0; if (slow >= 2) { slow = 0; if (look !== 'pixel' && ratio > 1) { ratio = Math.max(1, ratio - .5); fit() } else if (renderer.shadowMap.enabled && sun.castShadow) sun.castShadow = false } } }
    },
    dispose() { el.removeEventListener('webglcontextlost', lost); for (const p of people.values()) p.dispose(); street.dispose(); for (const t of trash) t.dispose(); forgetCasts(); sun.shadow.map?.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove() },
  }
  const fit = () => {
    if (look === 'pixel') { const rows = Math.round(PIXEL_ROWS * Math.max(1, tall / 8)), cols = Math.round(rows * W / H); small.setSize(cols, rows); post.uniforms.size.value.set(cols, rows); renderer.setPixelRatio(lite ? .5 : Math.min(2, window.devicePixelRatio || 1)) } else renderer.setPixelRatio(ratio)
    renderer.setSize(W, H, false); if (printed()) { const r = renderer.getPixelRatio(); print.resize(Math.round(W * r), Math.round(H * r)) }
  }
  const floorOf = (g: Game, x: number, y: number) => { let best = 0; for (const p of g.level.platforms) if (x > p.x && x < p.x + p.w && y >= p.y - .05 && p.y > best) best = p.y; return best }
  const thingFoe = (f: Foe) => {
    const map = f.kind === 'dron' ? drones : mega; let t = map.get(f.id)
    if (!t) { t = solid(f.kind === 'dron' ? droneG : megaG); if (f.kind === 'dron') t.add(new THREE.Mesh(rotorG, toon)); map.set(f.id, t); scene.add(t) }
    t.position.set(f.x, f.y, 0); t.scale.set(1, 1, 1); t.rotation.y = f.face < 0 ? Math.PI : 0
    if (f.kind === 'dron') { t.rotation.z = -f.vx * .06 * f.face; t.children[2].position.y = Math.sin(time * 60) * .012 } else t.scale.setScalar(1 + (f.state === 'windup' ? Math.sin(time * 50) * .05 : 0))
    paint(t, f.hurt > 0)
  }
  const drawBoss = (g: Game) => {
    const b = g.boss; boss.visible = Boolean(b); water.visible = foam.visible = aim.visible = false; if (!b) return
    const shakeIt = b.move === 'carga' && b.t < .8 ? rnd(.06) : b.move === 'fuera' ? rnd(.09) : 0; boss.position.set(b.x + shakeIt, Math.abs(Math.sin(time * 14)) * .03, -.2); boss.rotation.z = b.move === 'fuera' ? -.05 : 0
    brushes.forEach((t, i) => { t.rotation.y = time * (b.move === 'carga' ? 22 : 7) * (i ? -1 : 1) }); beacons.forEach((t, i) => t.scale.setScalar(Math.floor(time * 6 + i) % 2 ? 1.35 : .8)); paint(boss, b.hurt > 0)
    place(blobs, b.x, .03, 0, -Math.PI / 2, 0, 0, 5.6, 2.4, 1)
    const j = jet(b), y = b.low ? .4 : 1.5, from = b.x - BOSS_BOX.half, to = g.level.boss.from - 2; nozzle.rotation.z = b.move === 'agua' ? (b.low ? .75 : .5) : b.move === 'basura' ? -.7 : .1
    if (b.move === 'agua' && !j && b.t <= .95) { aim.visible = Math.floor(b.t * 12) % 2 === 0; aim.position.set((from + to) / 2, y, .3); aim.scale.set(from - to, b.low ? .7 : .85, 1) }
    if (j) { water.visible = foam.visible = true; for (const w of [water, foam]) { w.position.set((from + to) / 2, y, 0); w.scale.set(1 + Math.sin(time * 50) * .1, from - to, 1 + Math.sin(time * 40) * .1) } foam.position.y += Math.sin(time * 30) * .08; for (let i = 0; i < 2; i++) dust.push({ x: to + Math.random() * (from - to), y: y + rnd(.3), z: .3, vx: -5, vy: 1 + Math.random() * 2, vz: rnd(1), s: .13, age: 0, life: .35, color: i ? '#ffffff' : '#8fe4ff' }) }
    if (b.hp < b.max * .5 && b.move !== 'fuera' && Math.random() < .12) smoke.push({ x: b.x + 1.2, y: 3.6, z: 0, vx: .4, vy: 1.4, r: .32, age: .25, life: .9, color: '#38323a' })
  }
  function sync<I extends { id: number; x: number }>(items: I[], map: Map<number, THREE.Group>, shape: (i: I) => THREE.BufferGeometry, set: (t: THREE.Group, i: I) => void, cam: number) {
    const live = new Set(items.map(i => i.id)); for (const [id, t] of map) if (!live.has(id)) { t.removeFromParent(); map.delete(id) }
    for (const i of items) { let t = map.get(i.id); if (!t) { t = solid(shape(i)); map.set(i.id, t); scene.add(t) } t.visible = Math.abs(i.x - cam) < api.view / 2 + 2; if (t.visible) set(t, i) }
  }
  return api
}
