import * as THREE from 'three'
import { MAP, type Obstacle } from './cities.ts'
import { orbiters, seeded, WAVE_SPEED, BURST_WARN, TAICHI_DASH, TAICHI_WARN, type Enemy, type Game, type GameEvent } from './engine.ts'
import { Batch, CARD, DISC, ghostMaterials, GLOW, haloMaterials, ink, modelMaterials, PUFF, RING, SHADE, Sprites, STAR, type Shared } from './batch3d.ts'
import { buildGround, groundAt, type Ground } from './ground3d.ts'
import { createPost, type Grade } from './post3d.ts'
import { boneTexture, MAX_BONES, type Clip, type Model } from './models3d.ts'
import { createQuality, QUALITY, type Level } from './quality.ts'
import { carXY, makeStreet, stepStreet, type Street } from './street.ts'

/**
 * MIKE&MONEY · the lit 3D diorama (MM50). It only draws the state of engine.ts: one sun with real shadows over a
 * model-railway city, with every character and building as real geometry. Game x is world x, game y is world z
 * and one unit is one game unit. Texts, banners and arrows stay on the 2D layer of render.ts.
 */
export type Label = { text: string; x: number; y: number; h: number; size: number; color: string }
export type Stage3D = {
  /** Returns how much street the camera sees, so the crowd walks in from outside it. */
  resize: (w: number, h: number, top: number) => { w: number; h: number }
  consume: (events: GameEvent[]) => void
  draw: (g: Game, dt: number, now: number, view: { shakeX: number; shakeY: number; cine: number; top: number; flow: number }) => void
  /** Screen position, in CSS pixels, of a point `height` units above the street. */
  project: (x: number, y: number, height?: number) => { x: number; y: number }
  inView: (x: number, y: number) => boolean
  labels: Label[]
  dispose: () => void
}

const TILT = 46 * Math.PI / 180, FOV = 22, SPARKS = 420, CROWD = 150
const SHIRTS = ['#c3c9c4', '#3fb2c0', '#d8604a', '#d9a63c', '#d85a92', '#5180dc'].map(c => ink(c))
const PIGEONS = ['#a9afc0', '#c4c7d2', '#858a9a'].map(c => ink(c)), CONFETTI = ['#ffd23f', '#ff5fa2', '#6bd5ff', '#9be564', '#ffffff'].map(c => ink(c))
const CARS = { madrid: ['m0', 'm0', 'm2', 'm3', 'm4'], pekin: ['p0', 'p1', 'p2', 'p3'] }
const HOUSES = { madrid: ['casa_m1', 'casa_m2', 'casa_m3'], pekin: ['casa_p1', 'casa_p2', 'casa_p3'] }
/** Colours a city gives its trees and its walls, one per tree and per house. */
const TREES = { madrid: ['#4f9a3a', '#7fae34', '#e0a52e', '#3f8a4a', '#c8742a'].map(c => ink(c)), pekin: ['#ff8ab4', '#f26a9a', '#2f7a5e', '#ffa9c8', '#3a8a6a'].map(c => ink(c)) }
const WALLS = { madrid: ['#f0a648', '#e8705a', '#f2cf9a', '#d85a78', '#e88a4a', '#8a86d0'].map(c => ink(c)), pekin: ['#8a86b8', '#b85a5a', '#6a8ab0', '#a87aa0', '#c89a6a'].map(c => ink(c)) }
/** Footprint each prop was modelled for (radius or width), as in render.ts. */
const BASE: Record<string, number> = { farola: 12, farolillo: 12, arbol: 12, fuente: 70, estatua: 46, pagoda: 60, terraza: 90, kiosco: 90, metro: 160, puerta: 50, bicis: 100, alcala: 220, cibeles: 70, churreria: 90, ratonperez: 60, chimeneas: 140, cielo: 92, leon: 16, baozi: 90, dragones: 230, reloj: 216, estanque: 100, cristal: 130, debod: 150, felipe: 20, bocata: 90, rastro: 90, tiananmen: 216, tambor: 100, houhai: 90, siheyuan: 76, mahjong: 26, tanghulu: 52, rickshaw: 56, muralla: 200, casa_m1: 170, casa_m2: 170, casa_m3: 170, casa_p1: 170, casa_p2: 170, casa_p3: 170 }
/** Places that spill light on the street: colour, radius and strength. */
const LIT: Record<string, [string, number, number]> = { kiosco: ['#ffdf9a', 90, .3], churreria: ['#ffcf7a', 95, .34], bocata: ['#ffcf7a', 95, .34], rastro: ['#ffcf7a', 80, .24], terraza: ['#ffcf7a', 85, .26], ratonperez: ['#ffcf7a', 80, .4], baozi: ['#ff9a5a', 100, .42], tanghulu: ['#ff7a5a', 70, .36], siheyuan: ['#ff7a5a', 80, .34], metro: ['#ff8a7a', 110, .3], tiananmen: ['#ffb05a', 220, .36], tambor: ['#ffb05a', 130, .32], pagoda: ['#ffb05a', 150, .34], cielo: ['#ffd23f', 170, .3], alcala: ['#ffe2a0', 190, .24], cibeles: ['#bfe6ff', 130, .2], fuente: ['#bfe6ff', 110, .2] }
type Mood = { sun: string; power: number; from: [number, number, number]; sky: string; earth: string; fill: number; haze: string; rim: string; rimK: number; lamp: number; snow: number; lift: number; hero: number; grade: Grade }
const MOOD: Record<'madrid' | 'pekin', Mood> = {
  // The last sun of a verbena evening: long orange light, violet shadows and every lamp already on.
  madrid: { sun: '#ffab62', power: 3.7, from: [-.86, .5, .42], sky: '#9a9cf0', earth: '#b06a80', fill: 1.55, haze: '#d9718a', rim: '#ffb45e', rimK: 1.5, lamp: .3, snow: 0, lift: 1.2, hero: 1.75, grade: { dark: '#120428', light: '#1c0c00', contrast: .5, colour: 1.1, bloom: .42, edge: .42 } },
  // A snowy night: blue moonlight, white roofs and red lanterns.
  pekin: { sun: '#c8d2ff', power: 1.9, from: [-.6, .78, .5], sky: '#8a96dc', earth: '#58407e', fill: 1.4, haze: '#2b2f6e', rim: '#8fb4ff', rimK: 1.3, lamp: .5, snow: 1, lift: 1.75, hero: 2.5, grade: { dark: '#04072a', light: '#0c0806', contrast: .42, colour: 1.12, bloom: .3, edge: .46 } },
}
/** The level this phone held last time, so a run does not start by stumbling. It can climb again from there. */
const LEVEL = 'danz-mike-money-calidad-v1'
const readLevel = (): Level => { try { const v = localStorage.getItem(LEVEL); return v === '1' || v === '2' ? Number(v) as Level : v === '0' ? 1 : 3 } catch { return 3 } }
const saveLevel = (level: Level) => { try { localStorage.setItem(LEVEL, String(level)) } catch { /* Private mode: it is measured again. */ } }
/** 1 up to `full`, then fades to 0 over `fade` units. */
const near01 = (d: number, full: number, fade: number) => { const k = Math.max(0, Math.min(1, 1 - (d - full) / fade)); return k * k * (3 - 2 * k) }
const turn = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)
const TAU = Math.PI * 2
/** Bodies big enough to hide Mike, like the buildings and the cars: his silhouette shows through them. */
const COVERS = new Set(['mochila', 'tapon', 'tapon-rojo', 'dragon', 'seg-a', 'seg-b'])
/** Mike's drawn size. It changes nothing in the rules: he is hit where he always was. */
const MIKE = 1.1
/** The DROP's bodyguards: how many run out, how far and for how long. */
const RUNNERS = 8, RUN = 430, RUN_TIME = .75, SHOUT = .8
/** Seconds Mike takes to end up sitting on the street when a run is lost. */
export const FALL = .85

export function createStage3D(canvas: HTMLCanvasElement, models: Map<string, Model>, options: { reduced: boolean; onHonk?: () => void; onLost?: () => void; onBack?: () => void }): Stage3D | null {
  let renderer: THREE.WebGLRenderer
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }) } catch { return null }
  const { reduced } = options, gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = /swiftshader|llvmpipe|software|softpipe/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''))
  // full = everything · mid = fewer pixels · light = no glow pass · low = round shadows too. The cast keeps its ink line in all of them.
  // ?mike3d=full (or any other level) holds that look for reference pictures.
  const asked = QUALITY.indexOf(new URLSearchParams(location.search).get('mike3d') as typeof QUALITY[number]), forced = asked >= 0, fixed = forced || software
  const meter3d = createQuality(forced ? asked as Level : software ? 0 : readLevel()); let quality: number = meter3d.level, W = 1, H = 1
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
  const lost = (e: Event) => { e.preventDefault(); options.onLost?.() }, restored = () => options.onBack?.()
  canvas.addEventListener('webglcontextlost', lost); canvas.addEventListener('webglcontextrestored', restored)

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 200, 5200), shared: Shared = { uHole: { value: new THREE.Vector4(0, 0, 1, 0) }, uTime: { value: 0 }, uRim: { value: new THREE.Color() }, uSnow: { value: 0 }, uLift: { value: 1 } }, post = createPost(renderer)
  const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1), sun = new THREE.DirectionalLight(0xffffff, 1)
  sun.castShadow = true; sun.shadow.bias = -.0006; sun.shadow.normalBias = 1.2; sun.shadow.intensity = .78
  scene.add(hemi, sun, sun.target)

  // ── Models ──
  const heroLift = { value: 1 }
  const animated = [...models.keys()].filter(k => k !== 'mike' && models.get(k)!.rows.length), { texture, first } = boneTexture(models, animated)
  const hero = models.get('mike')!, heroData = new Float32Array(MAX_BONES * 12), heroTexture = new THREE.DataTexture(heroData, MAX_BONES * 3, 1, THREE.RGBAFormat, THREE.FloatType)
  const still = modelMaterials(shared, null, true), open = modelMaterials(shared, null, false), alive = modelMaterials(shared, texture, false), mikeMat = modelMaterials({ ...shared, uLift: heroLift }, heroTexture, false)
  const batches = new Map<string, Batch>()
  const batch = (name: string, max: number, outline = true, hole = false, own = name) => { let b = batches.get(own); if (!b) { const m = models.get(name)!; b = new Batch(scene, m, m.rows.length ? alive : hole ? still : open, max, outline, m.rows.length > 0 || name === 'billete' || name === 'caja').order(hole || COVERS.has(name) || name.startsWith('car_') ? 0 : 3); batches.set(own, b) } return b }
  // The city and the bosses go first, then Mike's violet silhouette over whatever hides him, then the crowd and Mike.
  const ghostMat = ghostMaterials(shared, heroTexture, 0x9a5cff, 0xfff1c8), ghost = new Batch(scene, hero, ghostMat, 1, true, true).order(2, 1); ghost.body.castShadow = ghost.body.receiveShadow = false; batches.set('silueta', ghost)
  const mikeBatch = new Batch(scene, hero, mikeMat, 1, true, true).order(5); batches.set('mike', mikeBatch)
  // A cream sticker line around him, outside the ink: nobody else has one. It goes just before him so only its outer edge is seen.
  const haloMat = haloMaterials(shared, heroTexture, 0xfff1c8, 2.4), halo = new Batch(scene, hero, haloMat, 1, true, true).order(4, 6); halo.body.castShadow = halo.body.receiveShadow = false; batches.set('halo', halo)
  const clip = (name: string, which = 'walk'): Clip => { const c = models.get(name)!.clips[which]; return [first[name] + c[0], c[1]] }
  const clips = Object.fromEntries(animated.map(n => [n, models.get(n)!.clips.walk ? clip(n) : clip(n, 'rest')])), fly = clip('paloma', 'fly')
  /** The two frames around a moment of a looping clip, and how far between them. */
  const at = ([row, n]: Clip, t: number) => { const f = ((t % 1) + 1) % 1 * n, i = Math.floor(f); return { a: row + i % n, b: row + (i + 1) % n, mix: f - i } }

  // Danger has a layer of its own: money on the street can never leave a warning without room.
  const floorFx = new Sprites(scene, 900, true, 3), danger = new Sprites(scene, 320, true, 4), air = new Sprites(scene, 1500, false, 8), top = new Sprites(scene, 160, false, 9); (top.mesh.material as THREE.ShaderMaterial).depthTest = false
  const C = (hex: string) => tones.get(hex) ?? (tones.set(hex, ink(hex)), tones.get(hex)!), tones = new Map<string, THREE.Color>()
  const WHITE = C('#ffffff'), GOLD = C('#ffd23f'), BLACK = C('#120a1a'), RED = C('#ff3b30'), MINT = C('#5ef2a0')

  // ── The city ──
  let city = '', ground: Ground | null = null, street: Street | null = null, things: { o: Obstacle; name: string; x: number; y: number; s: number; r: number; turn: number; tall: number; tint: THREE.Color; duck: number; shown: number }[] = [], lamp = .3, chimneys: Obstacle | null = null
  function build(g: Game) {
    city = g.city.id; const mood = MOOD[g.city.id]; ground?.dispose(); ground = buildGround(g.city, g.obstacles, Math.min(8, renderer.capabilities.getMaxAnisotropy())); scene.add(ground.group)
    street = makeStreet(g.city.id, seeded(g.city.id === 'madrid' ? 77 : 88)); lamp = mood.lamp; chimneys = g.obstacles.find(o => o.look === 'chimeneas') ?? null
    sun.color.set(mood.sun); sun.intensity = mood.power; hemi.color.set(mood.sky); hemi.groundColor.set(mood.earth); hemi.intensity = mood.fill
    scene.background = new THREE.Color(mood.haze); scene.fog = new THREE.Fog(mood.haze, 1, 2); shared.uRim.value.set(mood.rim).multiplyScalar(mood.rimK); shared.uSnow.value = mood.snow; shared.uLift.value = mood.lift; heroLift.value = mood.hero; post.grade(mood.grade)
    things = []
    const put = (o: Obstacle, name: string, x: number, y: number, s: number, spin = 0) => { const m = models.get(name); if (!m) return; const paints = name === 'arbol' ? TREES[g.city.id] : WALLS[g.city.id]; m.geometry.computeBoundingSphere(); things.push({ o, name, x, y, s, r: m.geometry.boundingSphere!.radius * s, turn: spin, tall: m.height * s, tint: paints[Math.abs(Math.floor(x * 3.7 + y * 1.3)) % paints.length], duck: 0, shown: -1e9 }) }
    for (const o of g.obstacles) put(o, o.look, o.kind === 'circle' ? o.x : o.x + o.w / 2, o.kind === 'circle' ? o.y : o.y + o.h / 2, (o.kind === 'circle' ? o.r : o.w) / (BASE[o.look] ?? (o.kind === 'circle' ? o.r : o.w)), o.look === 'arbol' ? (o.x * 7 + o.y) % 6.28 : 0)
    // The city goes on beyond the playable streets, so the edge of the map is a row of houses and not a void.
    const rnd = seeded(41), list = HOUSES[g.city.id], wall = (x: number, y: number, s: number) => put({ kind: 'rect', x, y, w: 1, h: 1, look: 'x' }, list[Math.floor(rnd() * 3)], x, y, s)
    for (let row = 0; row < 4; row++) for (let x = -760; x < MAP + 800; x += 178) { wall(x + row * 60, -64 - row * 150, 1 + rnd() * .22); if (row < 2) wall(x + row * 60, MAP + 250 + row * 170, .8 + rnd() * .12) }
    for (let y = 40; y < MAP + 120; y += 140) for (let c = 0; c < 4; c++) { wall(-120 - c * 178, y, .95 + rnd() * .2); wall(MAP + 120 + c * 178, y, .95 + rnd() * .2) }
    const count = new Map<string, number>(); for (const t of things) count.set(t.name, (count.get(t.name) ?? 0) + 1)
    for (const [name, n] of count) batch(name, Math.min(n, 70), true, true)
    // Everything that will walk, fly or fall in this run is made ready now, behind the loading sign, and not the first time it is seen.
    for (const name of animated) if (name !== 'paloma' && name !== 'guarda') batch(name, CROWD)
    batch('paloma', 90); batch('guarda', 16); batch('billete', 400); batch('billete_oro', 400); batch('caja', 400); batch('agua', 400); batch('billete', 200, true, false, 'billete-tiro'); batch('billete', 200, true, false, 'billete-lluvia')
    for (const [name, n] of [['moneda', 60], ['maletin', 12], ['mapa', 40], ['petardo', 80], ['impresora', 6], ['cadena', 6]] as const) batch(name, n)
    const maps = new Set<THREE.Texture>(); ground.group.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined; if (m?.map) maps.add(m.map) }); maps.forEach(t => renderer.initTexture(t))
    renderer.compile(scene, camera)
  }

  // ── Camera ──
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), V = new THREE.Vector3(), ray = new THREE.Vector3(); let distance = 1500, leadX = 0, leadY = 0, visW = 400, visH = 900, near = 300, farAway = 700
  function applyQuality() {
    const dpr = window.devicePixelRatio || 1; renderer.setPixelRatio(forced ? Math.min(quality === 3 ? 6 : 1.5, dpr) : software ? .6 : Math.min([1.25, 1.5, 1.5, 2][quality], dpr))
    renderer.setSize(W, H, false); const px = renderer.getDrawingBufferSize(new THREE.Vector2()); if (quality > 1) post.resize(px.x, px.y); else post.resize(4, 4); sun.castShadow = quality > 0; const size = quality === 3 ? 2048 : 1024
    if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null }
    canvas.dataset.quality = QUALITY[quality]
  }
  /** Where the ray through a screen point (−1..1) meets the street. */
  const floorAt = (nx: number, ny: number, out: THREE.Vector3) => { out.set(nx, ny, .5).unproject(camera).sub(camera.position); return out.multiplyScalar(Math.min(6, -camera.position.y / Math.min(-1e-4, out.y))).add(camera.position) }
  function resize(w: number, h: number, hud: number) {
    W = Math.max(1, w); H = Math.max(1, h); canvas.style.width = `${W}px`; canvas.style.height = `${H}px`; applyQuality()
    const zoom = Math.sqrt(W * H / 340000) * 1.02; distance = H / (2 * zoom * Math.tan(FOV * Math.PI / 360))
    camera.aspect = W / H; camera.updateProjectionMatrix(); closer = 0; place(0, 0, hud); camera.updateMatrixWorld()
    const far = floorAt(1, 1, ray).clone(), close = floorAt(1, -1, V).clone(), side = Math.abs(floorAt(1, .1, ray).x)
    farAway = -far.z; near = close.z; visW = side * 2; visH = Math.max(farAway, near) * 2
    const reach = Math.max(visW * .75, visH * .56) + 60; Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 10, far: 3400 }); sun.shadow.camera.updateProjectionMatrix(); snap = reach * 2 / sun.shadow.mapSize.x
    return { w: visW, h: visH }
  }
  let snap = 1
  /** How close the camera has come to Mike at the end of a run, 0 to 1. */
  let closer = 0
  function place(x: number, z: number, hud: number) {
    const d = distance * (1 - .36 * closer)
    // Mike stands a little under the middle: the bars take the top of the screen.
    z -= (hud * .4) * d * 2 * Math.tan(FOV * Math.PI / 360) / H / Math.sin(TILT)
    look.set(x, 0, z); eye.set(x, Math.sin(TILT) * d, z + Math.cos(TILT) * d); camera.position.copy(eye); camera.lookAt(look)
  }
  const project = (x: number, y: number, height = 0) => { V.set(x, height + groundAt(x, y), y).project(camera); return { x: (V.x + 1) / 2 * W, y: (1 - V.y) / 2 * H } }
  const inView = (x: number, y: number) => { V.set(x, 0, y).project(camera); return Math.abs(V.x) < 1.04 && Math.abs(V.y) < 1.04 }

  // ── Particles ──
  type Bit = { kind: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; size: number; color: THREE.Color; spin: number; bill: boolean }
  const bits: Bit[] = [], rings: { x: number; y: number; r: number; t: number; life: number; color: THREE.Color }[] = []
  const spray = (kind: number, x: number, z: number, h: number, n: number, speed: number, lift: number, life: number, size: number, color: (i: number) => THREE.Color, bill = false) => {
    if (reduced) n = Math.ceil(n / 4)
    for (let i = 0; i < n && bits.length < SPARKS; i++) { const a = Math.random() * TAU, v = speed * (.35 + Math.random() * .75); bits.push({ kind, x, y: h, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: lift * (.5 + Math.random() * .8), t: 0, life: life * (.7 + Math.random() * .6), size: size * (.7 + Math.random() * .6), color: color(i), spin: (Math.random() - .5) * 12, bill }) }
  }
  const party = (i: number) => CONFETTI[i % CONFETTI.length], one = (hex: string) => { const c = C(hex); return () => c }
  let dropAt = -1e9, dropX = 0, dropY = 0, hurtAt = -1e9, hurtA = 0, winAt = -1e9, throwAt = -1e9, throwA = 0, maxShot = 0, lastDust = 0, clock = 0, mx = MAP / 2, my = MAP / 2, rain = 0, since = 1e9
  function consume(events: GameEvent[]) {
    for (const e of events) {
      const big = (e.r ?? 12) > 30
      if (e.type === 'kill' && e.id !== undefined) blows.set(e.id, { x: e.fromX ?? mx, y: e.fromY ?? my, blast: Boolean(e.blast) })
      if (e.type === 'kill') { spray(PUFF, e.x, e.y, 20, big ? 12 : 4, 70, 60, .5, (e.r ?? 12) * .8, one('#e9f3d2')); spray(CARD, e.x, e.y, 30, big ? 26 : 6, big ? 260 : 150, 240, .8, 4, party); spray(GLOW, e.x, e.y, 26, big ? 10 : 3, 180, 170, .35, 9, one('#fff0b0')); if (rings.length < 14) rings.push({ x: e.x, y: e.y, r: (e.r ?? 12) * 2.2, t: 0, life: .3, color: WHITE }) }
      else if (e.type === 'hit') spray(GLOW, e.x, e.y, 34, 2, 220, 120, .2, 8, one('#fff3b0'))
      else if (e.type === 'pickup') spray(STAR, e.x, e.y, 24, 3, 60, 170, .45, 6, one('#ffe27a'))
      else if (e.type === 'chest') { rings.push({ x: e.x, y: e.y, r: 170, t: 0, life: .8, color: GOLD }); spray(DISC, e.x, e.y, 20, 26, 190, 420, 1, 5, one('#ffd23f')); spray(CARD, e.x, e.y, 20, 26, 230, 420, 1.2, 5, party) }
      else if (e.type === 'boom') { const c = C(e.color ?? '#ffd23f'); rings.push({ x: e.x, y: e.y, r: e.r ?? 60, t: 0, life: .42, color: c }); spray(GLOW, e.x, e.y, 14, 10, 320, 180, .34, 12, () => c); if ((e.r ?? 0) >= 60) { spray(PUFF, e.x, e.y, 14, 8, 150, 90, .7, 24, one('#fff0cf')); spray(DISC, e.x, e.y, 14, 9, 220, 320, .8, 5, one('#ffd23f')) } }
      else if (e.type === 'hurt') { hurtAt = clock; hurtA = Math.atan2(my - e.y, mx - e.x); spray(STAR, mx, my, 60, 4, 130, 160, .4, 7, one('#ff8a8a'))
        // Whoever stands where the blow came from is the one who lunges.
        culprit = -1; for (const [id, s] of seen) if (Math.hypot(s.x - e.x, s.y - e.y) < 14) { strikes.set(id, clock); culprit = id; break }
      }
      else if (e.type === 'lose') { loseAt = clock; spray(CARD, mx, my, 70, 22, 260, 430, 1.6, 11, () => MINT, true); spray(STAR, mx, my, 80, 8, 150, 240, .7, 8, one('#ffe27a')) }
      else if (e.type === 'win') { winAt = clock; rain = reduced ? 0 : 1.5; for (const r of [120, 220]) rings.push({ x: mx, y: my, r, t: 0, life: r / 200, color: GOLD }); spray(CARD, mx, my, 90, 40, 260, 520, 1.6, 6, party) }
      else if (e.type === 'level') { rings.push({ x: mx, y: my, r: 130, t: 0, life: .7, color: GOLD }); spray(STAR, mx, my, 40, 16, 160, 330, .9, 7, one('#ffe27a')) }
      else if (e.type === 'drop') { dropAt = clock; since = -1; dropX = e.x; dropY = e.y; rain = reduced ? 0 : 1.1 }
      else if (e.type === 'ready') { rings.push({ x: mx, y: my, r: 110, t: 0, life: .6, color: GOLD }); spray(STAR, mx, my, 60, 10, 120, 260, .7, 7, one('#ffe27a')) }
      else if (e.type === 'rage') spray(GLOW, e.x, e.y, 50, 20, 300, 260, .6, 14, one('#ff6a4a'))
      else if (e.type === 'bossdown') { spray(CARD, e.x, e.y, 60, 60, 330, 620, 1.9, 11, () => MINT, true); spray(CARD, e.x, e.y, 60, 30, 420, 480, 1.4, 6, party); spray(PUFF, e.x, e.y, 30, 16, 200, 120, .9, 40, one('#fff0cf')); rings.push({ x: e.x, y: e.y, r: 320, t: 0, life: .7, color: WHITE }) }
      else if (e.type === 'legend') spray(STAR, e.x, e.y, 50, 12, 110, 200, .8, 6, one('#bfe6ff'))
    }
  }

  // ── Characters ──
  /** Who dealt each death, for the way they fall, and when each zombi last hit Mike. */
  const blows = new Map<number, { x: number; y: number; blast: boolean }>(), strikes = new Map<number, number>(); let culprit = -1, loseAt = 1e12, thud = false
  type Way = 'fly' | 'blast' | 'slump'
  type Seen = { x: number; y: number; yaw: number; kind: string; size: number; r: number; tint?: THREE.Color; tick: number; phase: number; boss: boolean }
  const flashed = new Map<number, number>(), seen = new Map<number, Seen>(), fallen: (Seen & { t: number; dx: number; dy: number; way: Way; down: boolean })[] = [], labels: Label[] = []; let tick = 0, yawMike = 0, walk = 0, pace = 0, throwK = 0, lastTurn = 0
  const nameOf = (e: Enemy) => e.kind !== 'boss' ? e.kind : e.state === 'segment' ? (e.segment ?? 0) % 2 ? 'seg-b' : 'seg-a' : e.boss === 'tapon' ? e.state === 'charge' ? 'tapon-rojo' : 'tapon' : e.boss === 'dragon' ? 'dragon' : e.boss === 'banderin' ? 'guia' : 'foto'
  const spot = (x: number, y: number, r: number, h = 0) => { floorFx.add(SHADE, x, groundAt(x, y) + 1.4, y, r * 1.15, r * 1.15, BLACK, (quality ? .2 : .46) * Math.max(.3, 1 - h / 160)) }
  const meter = (x: number, y: number, h: number, w: number, k: number, color: THREE.Color) => { const base = groundAt(x, y) + h; top.add(CARD, x, base, y, w / 2 + 2, 4.4, BLACK, 1); top.add(CARD, x - w / 2 * (1 - k), base, y, Math.max(.01, w / 2 * k), 2.8, color, 1) }

  /** A boss under constant fire blinks four times a second at most, so its colours stay on screen. */
  const blinks = (id: number, now: number) => { const t = flashed.get(id) ?? -1e9; if (now - t > 250) { flashed.set(id, now); return true } return now - t < 70 }

  function enemies(g: Game, now: number, dt: number) {
    const m = g.mike, lost = g.phase === 'lost'; tick++
    for (const e of g.enemies) {
      let s = seen.get(e.id); const boss = e.kind === 'boss', name = nameOf(e), rides = e.kind === 'patinete' || e.kind === 'timbre', dragon = e.boss === 'dragon' || e.state === 'segment'
      const leader = e.state === 'segment' ? g.enemies.find(b => b.kind === 'boss' && b.segment === (e.segment ?? 0) - 1) ?? g.enemies.find(b => b.id === e.leader) : undefined
      const aim = leader ? Math.atan2(leader.x - e.x, leader.y - e.y) : name.startsWith('tapon') ? e.state === 'aim' && e.aimX !== undefined ? Math.atan2(e.aimX - e.x, e.aimY! - e.y) : Math.abs(e.vx) + Math.abs(e.vy) > 1 ? Math.atan2(e.vx, e.vy) : s?.yaw ?? 1.2 : rides || dragon ? Math.atan2(e.vx, e.vy) : e.lured ? Math.atan2(e.vx, e.vy) : Math.atan2(m.x - e.x, m.y - e.y)
      const size = !boss ? e.r / 14 * .9 : e.state === 'segment' ? e.r / 28 * 2 : e.boss === 'tapon' ? e.r / 62 * 2.1 : e.boss === 'dragon' ? e.r / 44 * 2.3 : e.r / 14 * 1.05
      if (!s) { s = { x: e.x, y: e.y, yaw: aim, kind: name, size, r: e.r, tick, boss: boss && e.state !== 'segment', phase: (e.id * .37) % 1, tint: name === 'pesado' ? SHIRTS[e.id % SHIRTS.length] : undefined }; seen.set(e.id, s) }
      s.yaw = turn(s.yaw, aim, ease(boss ? 7 : 9, dt)); s.x = e.x; s.y = e.y; s.kind = name; s.tick = tick; s.size = size
      s.phase += dt * (boss ? e.state === 'charge' ? 4.5 : 1.7 : rides ? 1.2 : Math.min(2.6, .75 + e.speed / 75))
      if (Math.abs(e.x - look.x) > visW * .5 + 120 || e.y < look.z - farAway - 60 || e.y > look.z + near + 160) continue
      const d = Math.hypot(e.x - m.x, e.y - m.y) || 1, hit = e.flash > 0 && (!boss || blinks(e.id, now)) ? Math.min(1, e.flash / .08) : 0, // Up close he rears back, and when he does hurt Mike he throws his whole body at him.
        hitAgo = (now - (strikes.get(e.id) ?? -1e9)) / 240, lunge = reduced || hitAgo >= 1 ? 0 : Math.sin(Math.PI * hitAgo), rear = reduced || boss || rides ? 0 : Math.max(0, Math.min(1, 1 - (d - e.r - 20) / 52)) * (1 - lunge),
        kick = (boss ? 2 : 7 * hit) - lunge * (boss ? 6 : 13), x = e.x + (e.x - m.x) / d * kick, y = e.y + (e.y - m.y) / d * kick
      const h = lost && !dragon && !reduced ? groundAt(e.x, e.y) + Math.abs(Math.sin(now / 130 + e.id)) * 16 : dragon ? 46 + Math.sin(now / 260 - (e.segment ?? -1) * .55) * (reduced ? 0 : 14) : groundAt(e.x, e.y), f = at(clips[name], reduced ? 0 : s.phase)
      batch(name, boss ? 30 : CROWD).add(x, h, y, s.yaw, size, { ...f, flash: hit * (boss ? .16 : .7), squash: 1 - hit * .16 + lunge * .12, tint: s.tint, pitch: hit * -.12 + (dragon ? 0 : lunge * (boss ? .16 : .5)) - rear * .22, roll: rides && !reduced ? Math.sin(now / 160 + e.id) * .07 : 0 })
      spot(x, y, e.r * (dragon ? 1.5 : boss ? 1.7 : 1.35), dragon ? 60 : 0)
      const tall = models.get(name)!.height * size
      if (boss && e.state !== 'segment') { const p = reduced ? .5 : .5 + .5 * Math.sin(now / 220), r = e.r * (1.75 + p * .15); floorFx.add(RING, e.x, groundAt(e.x, e.y) + 1.6, e.y, r, r, RED, .35 + p * .3) }
      if (e.boss === 'tapon') {
        air.add(GLOW, e.x + Math.sin(s.yaw) * e.r * 1.9, 46, e.y + Math.cos(s.yaw) * e.r * 1.9, 90, 60, C(e.state === 'charge' ? '#ff6a4a' : '#ffe9a8'), 0, .55)
        if (e.state === 'charge' && !reduced && Math.random() < .5) spray(PUFF, e.x - Math.sin(s.yaw) * e.r * 1.8, e.y - Math.cos(s.yaw) * e.r * 1.8, 16, 1, 50, 50, .6, 24, one('#e6e0ec'))
        if (!reduced && Math.sin(now / 90) > .5) labels.push({ text: '¡PIIII!', x: e.x, y: e.y, h: tall + 16, size: 20, color: '#ffd23f' })
      }
      if (lost && e.id === culprit) { const p = .5 + .5 * Math.sin(now / 90); floorFx.add(RING, e.x, groundAt(e.x, e.y) + 2, e.y, e.r * 1.9 + p * 5, e.r * 1.9 + p * 5, RED, .95) }
      if (e.kind === 'prestame') labels.push({ text: e.state === 'flee' ? '€' : '?', x: e.x, y: e.y, h: tall + 18, size: 17, color: '#ffd23f' })
      if (e.kind === 'selfi' && e.state === 'aim') air.add(GLOW, e.x + Math.sin(s.yaw) * 16, 44, e.y + Math.cos(s.yaw) * 16, 26 + Math.sin(now / 50) * 8, 26, WHITE, 0, .9)
      if (rides) floorFx.add(GLOW, e.x + Math.sin(s.yaw) * 44, groundAt(e.x, e.y) + 1.8, e.y + Math.cos(s.yaw) * 44, 36, 36, C('#fff3b0'), 0, .3)
      if (!boss && e.maxHp > 40 && e.hp < e.maxHp) meter(e.x, e.y, tall + 12, 34, Math.max(0, e.hp / e.maxHp), C('#ff5fa2'))
    }
    // Three ways to go: light ones fly off spinning, an explosion throws them from its middle, and a heavy one totters and drops flat.
    for (const [id, s] of seen) if (s.tick !== tick) { seen.delete(id); strikes.delete(id); const b = blows.get(id); if ((b || s.kind === 'foto' || s.kind.startsWith('seg-')) && !reduced && fallen.length < 40) { const  ox = b?.x ?? m.x, oy = b?.y ?? m.y, d = Math.hypot(s.x - ox, s.y - oy) || 1; fallen.push({ ...s, t: 0, dx: (s.x - ox) / d, dy: (s.y - oy) / d, way: s.boss && (s.kind === 'foto' || s.kind === 'guia') ? 'slump' : b?.blast ? 'blast' : s.kind === 'mochila' ? 'slump' : 'fly', down: false }) } }
    blows.clear()
    for (let i = fallen.length - 1; i >= 0; i--) {
      const c = fallen[i], life = c.kind.startsWith('tapon') || c.kind === 'dragon' ? 1.3 : c.way === 'slump' ? c.boss ? 2.1 : 1.2 : c.way === 'blast' ? .85 : .75; c.t += dt; const k = c.t / life; if (k >= 1) { fallen.splice(i, 1); continue }
      if (c.way === 'slump') {
        // A boss on foot takes his time: he totters, looks for something to hold on to and comes down like a wardrobe.
        const wait = c.boss ? .75 : .24, q = Math.max(0, Math.min(1, (c.t - wait) / (c.boss ? .4 : .26))) ** 2, land = c.t - wait - (c.boss ? .4 : .26), x = c.x + c.dx * 34 * q, y = c.y + c.dy * 34 * q
        if (land >= 0 && !c.down) { c.down = true; spray(PUFF, x + c.dx * 30, y + c.dy * 30, 8, c.boss ? 22 : 12, c.boss ? 220 : 130, 50, .7, c.boss ? 32 : 22, one('#f3dfc0')); rings.push({ x: x + c.dx * 26, y: y + c.dy * 26, r: c.boss ? 150 : 62, t: 0, life: .35, color: C('#fff1c8') }) }
        batch(c.kind, 30).add(x, groundAt(x, y) + 9 * q + (land > 0 && land < .16 ? Math.sin(land / .16 * Math.PI) * 7 : 0), y, c.yaw, c.size * (1 - Math.max(0, (k - .82) / .18) ** 2), { a: clips[c.kind][0], b: clips[c.kind][0], pitch: -1.45 * q, roll: c.t < wait ? Math.sin(c.t * (c.boss ? 17 : 38)) * .2 : 0, tint: c.tint }); spot(x, y, c.r * 1.4)
        continue
      }
      const blast = c.way === 'blast', far = (blast ? 200 : Math.max(105, 175 - (c.r - 11) * 20)) * (1 - (1 - k) ** 1.6), h = Math.sin(k * Math.PI * .94) * (blast ? 125 : 72), x = c.x + c.dx * far, y = c.y + c.dy * far
      batch(c.kind, 30).add(x, h + 14 * k, y, c.yaw, c.size * (1 - k ** 4), { a: clips[c.kind][0], b: clips[c.kind][0], pitch: -k * (blast ? 11 : 7.5), tint: c.tint }); spot(x, y, c.r * 1.2, h)
      if (k < .7) for (let j = 0; j < 3; j++) { const a = c.t * 11 + j * 2.09; air.add(STAR, x + Math.cos(a) * 15, h + 40, y + Math.sin(a) * 15, 5, 5, C('#ffe27a'), 1, 1, a) }
    }
  }

  const stride = hero.bones * 12, mixRow = (to: Float32Array, row: number, k: number, hips = k) => { const s = row * stride; for (let i = 0; i < stride; i++) to[i] += hero.rows[s + i] * (i < LEGS ? hips : k) }
  // His first five bones are hips, thighs and shins: on the move he throws from the waist up and the legs keep running.
  const LEGS = 5 * 12, heroRow = new Float32Array(MAX_BONES * 12)
  function mike(g: Game, now: number, dt: number, flow: number) {
    const m = g.mike, moving = Math.hypot(g.input.x, g.input.y) > .1 && g.phase === 'playing' && m.rooted <= 0, won = now - winAt < 4000, fresh = now - throwAt
    pace += ((moving ? 1 : 0) - pace) * ease(14, dt); 
    // Wind up just before the next bill (the wad knows when it is due), whip on release, follow through.
    const due = g.weapons.find(w => w.id === 'fajo')?.cd ?? 1, winding = fresh > 200 && fresh < 900 && due < .07, busy = fresh < 170 || winding
    throwK += ((busy ? 1 : 0) - throwK) * ease(busy ? 45 : 12, dt)
    // He looks where he walks; standing still, at whoever gets the next bill; after a win, at you.
    const fell = Math.max(0, now - loseAt) / 1000, lost = g.phase === 'lost' && fell > 0, shout = (now - dropAt) / 1000 / SHOUT, roars = shout < 1 && !won && !lost
    // The DROP and the fall are for you: he turns to the camera.
    const want = won || lost || roars ? 0 : moving ? Math.atan2(g.input.x, g.input.y) : fresh < 1400 ? Math.atan2(Math.cos(throwA), Math.sin(throwA)) : yawMike
    const before = yawMike; yawMike = turn(yawMike, want, ease(roars ? 26 : 15, dt)); if (dt) lastTurn += (Math.max(-1, Math.min(1, (yawMike - before) / dt / 9)) - lastTurn) * ease(10, dt)
    if (moving) walk += flow * m.speed / 105; heroRow.fill(0)
    const blend = (clip: Clip, t: number, k: number, hips = k) => { if (k < .002 && hips < .002) return; const f = at(clip, t); mixRow(heroRow, f.a, k * (1 - f.mix), hips * (1 - f.mix)); mixRow(heroRow, f.b, k * f.mix, hips * f.mix) }
    // The DROP takes over his whole body: he crouches, bursts open and holds it, once.
    const d = roars ? Math.min(1, shout * 9, (1 - shout) * 6) : 0
    const c = hero.clips, w = Math.max(won || lost ? 1 : 0, d), upper = throwK * (1 - w)
    if (d) { const [row, n] = c.drop, f = Math.min(n - 1.001, shout * n), i = Math.floor(f); mixRow(heroRow, row + i, d * (1 - f + i)); mixRow(heroRow, row + i + 1, d * (f - i)) }
    else if (lost) {
      const [row, n] = c.fall ?? c.idle, f = reduced ? n - 1.001 : Math.min(n - 1.001, fell / FALL * n), i = Math.floor(f); mixRow(heroRow, row + i, 1 - f + i); mixRow(heroRow, row + i + 1, f - i)
      if (!reduced && !thud && fell > FALL * .6) { thud = true; spray(PUFF, m.x, m.y, 8, 12, 120, 50, .7, 20, one('#f3dfc0')); rings.push({ x: m.x, y: m.y, r: 80, t: 0, life: .4, color: C('#fff1c8') }) }
    } else blend(c.win, now / 760, w)
    blend(c.walk, walk, (1 - w) * pace * (1 - upper * .75), (1 - w) * pace); blend(c.idle, reduced ? 0 : now / 1500, (1 - w) * (1 - pace) * (1 - upper * .85)); 
    const arm = (1 - w) * upper * (pace * .75 + (1 - pace) * .85), lunge = (1 - w) * upper * (1 - pace) * .85, follow = winding ? 0 : Math.max(0, Math.min(1, (fresh - 50) / 90)), first = c.throw[0]
    if (winding) mixRow(heroRow, first, arm, lunge); else { mixRow(heroRow, first + 1, arm * (1 - follow), lunge * (1 - follow)); mixRow(heroRow, first + 2, arm * follow, lunge * follow) }
    // Packed as three texels per bone.
    heroData.set(heroRow); heroTexture.needsUpdate = true
    const hurt = Math.max(0, 1 - (now - hurtAt) / 250), ox = Math.cos(hurtA) * 9 * hurt, oy = Math.sin(hurtA) * 9 * hurt, blink = m.invuln > 0 && g.phase === 'playing' && !g.wave && !reduced && Math.floor(now / 70) % 2 === 0, x = m.x + ox, y = m.y + oy, h = groundAt(x, y)
    const pose = { flash: hurt > .2 ? -hurt * .7 : blink ? .14 : 0, pitch: pace * .06 - hurt * .3, roll: reduced ? 0 : -lastTurn * .16 * pace, squash: 1 - hurt * .12 }; for (const b of [mikeBatch, ghost, halo]) b.add(x, h, y, yawMike, MIKE, pose)
    const pulse = reduced ? 1 : 1 + Math.sin(now / 300) * .06; spot(x, y, 26)
    floorFx.add(GLOW, x, h + 1.7, y, 92 * pulse, 92 * pulse, GOLD, 0, .42); floorFx.add(RING, x, h + 1.8, y, 37 * pulse, 37 * pulse, GOLD, .75)
    if (moving && !reduced && now - lastDust > 130) { lastDust = now; spray(PUFF, x - Math.sin(yawMike) * 14, y - Math.cos(yawMike) * 14, 5, 1, 22, 26, .45, 9, one('#f3dfc0')) }
    if (!reduced && m.hp / m.maxHp < .3 && g.phase === 'playing' && Math.random() < .08) spray(GLOW, x, y, 92, 1, 60, 120, .4, 7, one('#8fd8ff'))
    if (m.rooted > 0) labels.push({ text: 'POSANDO', x: m.x, y: m.y, h: 112, size: 16, color: '#ffffff' })
    // The hole in whatever stands in front of him.
    const ratio = renderer.getPixelRatio(); V.set(m.x, h + 42, m.y).project(camera); const px = (V.x + 1) / 2 * W * ratio, py = (V.y + 1) / 2 * H * ratio
    V.set(m.x, h + 10, m.y + 24).project(camera); shared.uHole.value.set(px, py, 92 * ratio * Math.sqrt(W * H / 340000), V.z * .5 + .5)
  }

  function draw(g: Game, dt: number, now: number, view: { shakeX: number; shakeY: number; cine: number; top: number; flow: number }) {
    if (city !== g.city.id) build(g)
    clock = now; measure(dt, now)
    // Camera and Mike live in real time; the street, the crowd and the bits in the air follow the pace of the game.
    const flow = dt * view.flow, m = g.mike; mx = m.x; my = m.y; labels.length = 0; shared.uTime.value = now / 1000
    for (const b of batches.values()) b.reset(); floorFx.reset(); danger.reset(); air.reset(); top.reset()
    // Camera: ahead of Mike's walk, and swinging to a boss when it arrives.
    if (!reduced && g.phase === 'playing') { const k = ease(2.5, dt); leadX += (g.input.x * 46 - leadX) * k; leadY += (g.input.y * 60 - leadY) * k }
    let cx = m.x + leadX, cy = m.y + leadY
    if (view.cine > 0) { const t = 2.2 - view.cine, w = t < .5 ? t / .5 : t < 1.6 ? 1 : Math.max(0, (2.2 - t) / .6), k = w * w * (3 - 2 * w) * .8; let b: Enemy | undefined; for (const e of g.enemies) if (e.kind === 'boss' && e.state !== 'segment' && e.hp > 0 && (!b || e.id > b.id)) b = e; if (b) { cx += (b.x - cx) * k; cy += (b.y - cy) * k } }
    // A run that ends is watched from close: Mike dancing, or Mike on the floor.
    closer += ((g.phase === 'won' || g.phase === 'lost') && !reduced ? 1 - closer : -closer) * ease(3.4, dt)
    place(cx + view.shakeX, cy + view.shakeY, view.top); camera.updateMatrixWorld()
    const mood = MOOD[g.city.id], fog = scene.fog as THREE.Fog; fog.near = distance * 1.22; fog.far = distance * 2.5
    sun.target.position.set(Math.round(look.x / snap) * snap, 0, Math.round((look.z - (farAway - near) * .2) / snap) * snap); sun.position.set(...mood.from as unknown as [number, number, number]).normalize().multiplyScalar(1500).add(sun.target.position); sun.target.updateMatrixWorld()

    for (const s of g.shots) if (s.id > maxShot) { maxShot = s.id; if (s.from === 'mike' && (s.kind === 'billete' || s.kind === 'moneda') && Math.hypot(s.x - m.x, s.y - m.y) < 40) { throwAt = now; throwA = Math.atan2(s.vy, s.vx) } }
    // Buildings and street furniture near the view (shadows reach in from outside it).
    const left = look.x - visW * .5, right = look.x + visW * .5, back = look.z - farAway, front = look.z + near
    for (const t of things) {
      if (t.x + t.r < left - 40 || t.x - t.r > right + 60 || t.y + t.r < back - 60 || t.y - t.tall * 1.05 > front + 40) continue
      const sway = t.name === 'arbol' && !reduced ? Math.sin(now / 900 + t.x) * .018 : 0
      // Whatever is about to stand between the camera and Mike makes room: houses sink to their top floor, trees shrink.
      const house = t.name.startsWith('casa_'), ducks = house || t.name === 'arbol'
      if (ducks) { const gap = t.y - m.y - (house ? 60 * t.s : 0), want = near01(Math.abs(t.x - m.x), house ? 110 * t.s + 40 : 90, 110) * (gap > -30 ? near01(gap, t.tall * .97 + 30, 130) : 0); t.duck += (want - t.duck) * (now - t.shown > 300 ? 1 : dt ? ease(5, dt) : 0); t.shown = now }
      batch(t.name, 70, true, true).add(t.x, house ? -Math.max(0, t.tall - 105) * t.duck : 0, t.y, t.turn, house ? t.s : t.s * (1 - .5 * t.duck), { roll: sway, tint: t.tint })
      const lit = LIT[t.name]
      if (t.name === 'farola' || t.name === 'farolillo') { const red = t.name === 'farolillo', c = C(red ? '#ff6a3a' : '#ffcf7a'), lx = t.x + (red ? 10 * t.s : 0), ly = (red ? 96 : 171) * t.s; air.add(GLOW, lx, ly, t.y, 46, 46, c, 0, red ? .5 : .5 + lamp * .6, 0, 8); floorFx.add(GLOW, lx, 2, t.y, 130, 130, c, 0, lamp) }
      else if (lit && t.o.look !== 'x') floorFx.add(GLOW, t.x, 2, t.y + (t.o.kind === 'rect' ? t.o.h * .5 + 24 : 0), lit[1] * 1.5, lit[1] * 1.1, C(lit[0]), 0, lit[2] * (.5 + lamp))
      if ((t.name === 'cibeles' || t.name === 'fuente') && !reduced) for (let i = 0; i < 2; i++) { const k = (now / 1400 + i / 2) % 1; air.add(GLOW, t.x + Math.cos(i * 3 + now / 300) * 14, 40 + Math.sin(k * Math.PI) * 26, t.y + 20, 10, 16, C('#d6f1ff'), 0, .6 * (1 - k)) }
    }
    if (chimneys?.kind === 'rect' && !reduced) { const t = now / 1000 % 14; if (t < 7) { const k = t / 7, a = Math.sin(k * Math.PI) * .75, x = chimneys.x + 14 + k * (chimneys.w - 28); air.add(PUFF, x, 168 + Math.sin(now / 380) * 6, chimneys.y + 30, 14, 26, C('#eef4ff'), a); air.add(GLOW, x, 168, chimneys.y + 30, 60, 60, C('#bfd8ff'), 0, a * .6) } }

    // Street life.
    if (street) {
      const honks = stepStreet(street, g.phase === 'playing' || g.phase === 'levelup' ? flow : 0, m.x, m.y); if (honks.some(h => inView(h.x, h.y))) options.onHonk?.()
      for (const c of street.cars) {
        const { x, y } = carXY(c); if (x < left - 140 || x > right + 140 || y < back - 90 || y > front + 140) continue
        const yaw = c.axis === 'h' ? c.dir > 0 ? 0 : Math.PI : c.dir > 0 ? -Math.PI / 2 : Math.PI / 2, dx = c.axis === 'h' ? c.dir : 0, dy = c.axis === 'v' ? c.dir : 0
        batch(`car_${CARS[g.city.id][c.look]}`, 16).add(x, -5 + (reduced || c.v < 5 ? 0 : Math.sin(now / 55 + c.pos) * .5), y, yaw, 1); floorFx.add(SHADE, x, -3.6, y, c.axis === 'h' ? 92 : 44, c.axis === 'h' ? 44 : 92, BLACK, quality ? .3 : .55); floorFx.add(GLOW, x + dx * 130, -3, y + dy * 130, 70, 70, C('#fff1c0'), 0, .3 + lamp * .3)
      }
      for (const p of street.pigeons) { if (p.x < left - 40 || p.x > right + 40 || p.y < back || p.y > front + 160) continue; const f = p.fly ? at(fly, now / 130 + p.ph) : at(clips.paloma, now / 1400 + p.ph); batch('paloma', 90).add(p.x, groundAt(p.x, p.y) + p.z, p.y, p.fly ? Math.atan2(p.vx, p.vy) : p.face * 1.2 + p.ph, 1.15, { ...f, tint: PIGEONS[p.tone] }) }
    }

    enemies(g, now, flow); mike(g, now, dt, flow)
    for (const o of orbiters(g)) {
      if (o.kind === 'guarda') { const a = Math.atan2(o.y - m.y, o.x - m.x); batch('guarda', 16).add(o.x, groundAt(o.x, o.y), o.y, Math.atan2(-Math.sin(a), Math.cos(a)), .98, at(clips.guarda, reduced ? 0 : now / 560)); spot(o.x, o.y, 26) }
      else { batch('cadena', 6).add(o.x, 34, o.y, now / 130, 1.05, { pitch: .5 }); air.add(GLOW, o.x, 34, o.y, 44, 44, GOLD, 0, .4); spot(o.x, o.y, 16, 40) }
    }
    // The DROP: bodyguards burst out in a star behind the golden front that sweeps the street.
    // It runs on the game's clock, like the wave that hurts: held while he gathers himself, slow when the street is slow.
    since = since < 0 ? 0 : since + flow
    if (since > 0 && since < .6) { const reach = Math.max(8, since * WAVE_SPEED), a = 1 - (since / .6) ** 3, h = groundAt(dropX, dropY) + 4; danger.add(GLOW, dropX, h, dropY, reach * 1.25, reach * 1.25, GOLD, 0, .3 * a); danger.add(RING, dropX, h + .2, dropY, reach, reach, GOLD, a) }
    // The party is born in the front, not on top of Mike.
    if (since > 0 && since < .42 && !reduced) for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, reach = since * WAVE_SPEED, x = dropX + Math.cos(a) * reach, y = dropY + Math.sin(a) * reach; if (inView(x, y)) { spray(CARD, x, y, 24, 2, 150, 400, 1.2, 5, party); if (!i) spray(STAR, x, y, 30, 1, 120, 320, .8, 8, one('#ffe27a')) } }
    if (since > 0 && since < RUN_TIME && !reduced) for (let i = 0; i < RUNNERS; i++) {
      const a = (i + .5) / RUNNERS * TAU, k = since / RUN_TIME, far = 24 + RUN * (1 - (1 - k) ** 2), x = dropX + Math.cos(a) * far, y = dropY + Math.sin(a) * far
      batch('guarda', 16).add(x, groundAt(x, y), y, Math.atan2(Math.cos(a), Math.sin(a)), 1.1 * Math.min(1, k * 8, (1 - k) * 5), { ...at(clips.guarda, since * 4), pitch: .3 }); spot(x, y, 24)
      if (Math.random() < .35) spray(PUFF, x, y, 8, 1, 40, 40, .5, 16, one('#fff0cf'))
    }
    for (const t of g.turrets) { batch('impresora', 6).add(t.x, groundAt(t.x, t.y), t.y, 0, 1.7, { squash: reduced ? 1 : 1 + Math.sin(now / 70) * .04 }); spot(t.x, t.y, 34); air.add(GLOW, t.x, 34, t.y, 60, 60, MINT, 0, .28) }

    // Money and gifts on the street.
    for (const p of g.pickups) {
      if (p.x < left - 30 || p.x > right + 30 || p.y < back || p.y > front + 40) continue
      const h = groundAt(p.x, p.y), bob = reduced ? 0 : Math.sin(now / 240 + p.id) * 3, rich = p.kind === 'billete' && p.value > 3, tone = p.kind === 'caja' || rich ? GOLD : p.kind === 'agua' ? C('#6bd5ff') : MINT
      const size = p.kind === 'caja' ? 1.5 : 1.15; batch(p.kind === 'billete' ? rich ? 'billete_oro' : 'billete' : p.kind, 400).add(p.x, h + (p.kind === 'caja' ? 3 : 11) + bob, p.y, reduced ? 0 : Math.sin(now / 520 + p.id * 1.7) * .9, size)
      // Bills only shine near Mike; far ones wait quietly, so a carpet of money never outshines the crowd. Prizes always do.
      const prize = p.kind !== 'billete' || rich, close = prize ? 1 : Math.max(0, Math.min(1, (230 - Math.hypot(p.x - m.x, p.y - m.y)) / 70))
      const beat = .5 + .5 * Math.sin(now / 260 + p.id), r = p.kind === 'caja' ? 44 : 15; floorFx.add(GLOW, p.x, h + 1.6, p.y, r * 1.9, r * 1.9, tone, 0, prize ? .5 : .1 + .25 * close); if (close > 0) floorFx.add(RING, p.x, h + 1.8, p.y, r + beat * 3, r + beat * 3, tone, (.3 + .4 * beat) * (prize ? 1 : close * .8))
      if (p.kind === 'caja') air.add(GLOW, p.x, h + 60, p.y, 20, 110, GOLD, 0, .5)
      const tw = (now / 1000 + p.id * .37) % 2.2; if (tw < .35 && !reduced && close > .5) air.add(STAR, p.x + 8, h + 24 + bob, p.y + 4, Math.sin(tw / .35 * Math.PI) * 9, Math.sin(tw / .35 * Math.PI) * 9, WHITE, 1, 1, tw * 4, 10)
    }
    shots(g, now)
    // Boss attacks: one red language for all of them, filling up as they charge.
    for (const w of g.warnings) { const h = groundAt(w.x, w.y) + 2, k = Math.min(1, w.t / w.total); danger.add(DISC, w.x, h, w.y, w.r, w.r, RED, .16); danger.add(DISC, w.x, h + .2, w.y, w.r * k, w.r * k, RED, .36); danger.add(RING, w.x, h + .3, w.y, w.r + 5, w.r + 5, C('#fff1c8'), .85); danger.add(RING, w.x, h + .4, w.y, w.r, w.r, RED, .95) }
    for (const e of g.enemies) {
      const h = groundAt(e.x, e.y) + 2.2
      // A burst about to leave: a red ring closes on the boss; the guide's fan also shows where it goes.
      if (e.wind) {
        const k = 1 - e.wind / BURST_WARN, r = e.r + 14 + 70 * (1 - k); danger.add(DISC, e.x, h, e.y, e.r + 14 + 70, e.r + 14 + 70, RED, .1 + .2 * k); danger.add(RING, e.x, h + .2, e.y, r, r, RED, 1)
        if (e.boss === 'banderin') for (let i = -2; i <= 2; i++) { const a = Math.atan2(e.aimY! - e.y, e.aimX! - e.x) + i * .2, len = 60 + 170 * k; danger.add(CARD, e.x + Math.cos(a) * (e.r + len / 2), h + .3, e.y + Math.sin(a) * (e.r + len / 2), len / 2, 5, RED, .6, .6, a) }
      } else if (e.kind === 'taichi' && e.state === 'aim') {
        const a = Math.atan2(e.aimY! - e.y, e.aimX! - e.x), k = Math.max(0, Math.min(1, 1 - e.timer / TAICHI_WARN)), run = e.speed * 7 * TAICHI_DASH + e.r
        for (const [len, alpha] of [[run, .22], [run * k, .4]]) danger.add(CARD, e.x + Math.cos(a) * len / 2, h, e.y + Math.sin(a) * len / 2, len / 2, e.r + 4, RED, alpha, alpha, a)
      }
    }
    for (const e of g.enemies) if (e.boss === 'tapon' && e.state === 'aim' && e.aimX !== undefined) { const a = Math.atan2(e.aimY! - e.y, e.aimX - e.x), k = Math.max(0, Math.min(1, 1 - e.timer / (e.raged ? .6 : .85))); const wide = e.r + 18, dx = Math.cos(a), dy = Math.sin(a), run = 560 * .85 + 18 // as wide and as long as the hit itself
      for (const [len, alpha] of [[run, .2], [run * k, .36]]) danger.add(CARD, e.x + dx * len / 2, 2.4, e.y + dy * len / 2, len / 2, wide, RED, alpha, alpha, a)
      for (const side of [-1, 1]) danger.add(CARD, e.x + dx * run / 2 - dy * side * wide, 2.6, e.y + dy * run / 2 + dx * side * wide, run / 2, 2.6, C('#fff1c8'), .8, .8, a) }

    particles(flow, now, g)
    for (const b of batches.values()) b.flush(quality > 1 || b.cast)
    floorFx.flush(); danger.flush(); air.flush(); top.flush(); if (quality > 1) post.render(scene, camera); else renderer.render(scene, camera)
  }

  function shots(g: Game, now: number) {
    for (const s of g.shots) {
      const a = Math.atan2(s.vx, s.vy), sp = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / sp, uy = s.vy / sp, h = groundAt(s.x, s.y) + 36
      if (s.kind === 'billete') { batch('billete', 200, true, false, 'billete-tiro').add(s.x, h, s.y, a + Math.PI / 2, 1.35, { pitch: reduced ? 0 : Math.sin(now / 60 + s.id) * .7, roll: .1 }); if (quality) for (let i = 1; i < 4; i++) air.add(GLOW, s.x - ux * i * 13, h + 6, s.y - uy * i * 13, 15 - i * 3, 11 - i * 2, MINT, 0, .5 - i * .12) }
      else if (s.kind === 'moneda') { batch('moneda', 60).add(s.x, h, s.y, now / 60 + s.id, 1.35); air.add(GLOW, s.x, h, s.y, 24, 24, GOLD, 0, .5) }
      else if (s.kind === 'maletin') { const k = s.t && s.total ? s.t / s.total : 0, up = Math.sin(k * Math.PI) * 90; batch('maletin', 12).add(s.x, up + 14, s.y, now / 300, 1.4, { pitch: reduced ? 0 : k * 6 }); spot(s.x, s.y, 22, up); if (s.tx !== undefined && s.ty !== undefined) floorFx.add(RING, s.tx, groundAt(s.tx, s.ty) + 2, s.ty, s.radius ?? 60, s.radius ?? 60, GOLD, .26) }
      if (s.from !== 'zombi') continue
      // Whatever a zombi throws carries the same red ring, in the air and on the street: red hurts, gold and green are yours.
      danger.add(DISC, s.x, h - 34, s.y, 15, 15, RED, .3); danger.add(RING, s.x, h - 34, s.y, 16, 16, RED, .95); air.add(GLOW, s.x, h, s.y, 40, 40, RED, 0, .55)
      if (s.kind === 'mapa') { batch('mapa', 40).add(s.x, h, s.y, now / 170, 1.05, { pitch: .4 }); spot(s.x, s.y, 14, 30); air.add(GLOW, s.x, h, s.y, 26, 26, C('#ff8ab8'), 0, .5) }
      else if (s.kind === 'flash') { air.add(DISC, s.x, h, s.y, 8, 8, C('#6bd5ff'), 1); air.add(DISC, s.x, h, s.y, 5, 5, WHITE, 1, 1, 0, 2); air.add(GLOW, s.x, h, s.y, 36, 36, C('#bfe8ff'), 0, .8) }
      else if (s.kind === 'claxon') { for (let i = 0; i < 3; i++) air.add(RING, s.x - ux * i * 9, h, s.y - uy * i * 9, 15 - i * 3, 15 - i * 3, i ? RED : C('#fff1c8'), 1 - i * .28) }
      else { const flag = s.kind === 'banderin', tone = C(flag ? '#ff5a4a' : '#ff9a3a'); batch('petardo', 80).add(s.x, h, s.y, a - Math.PI / 2, flag ? 1.1 : 1.35, { roll: reduced ? 0 : now / 200 }); air.add(GLOW, s.x - ux * 8, h, s.y - uy * 8, 32 + Math.sin(now / 40 + s.id) * 5, 32, tone, 0, .85) }
    }
  }

  // Dust in the sun for Madrid, snow for Beijing: a small box of flakes that wraps around the camera.
  const motes = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), p: Math.random() * 9 }))
  function particles(dt: number, now: number, g: Game) {
    if (rain > 0) { rain -= dt; for (let i = 0; i < 2; i++) if (bits.length < SPARKS) { const x = look.x + (Math.random() - .5) * visW * .9, z = look.z + (Math.random() * (near + farAway) - farAway) * .8; bits.push({ kind: CARD, x, y: 330, z, vx: (Math.random() - .5) * 60, vy: -120, vz: (Math.random() - .5) * 40, t: 0, life: 1.8, size: 10, color: MINT, spin: 6, bill: true }) } }
    for (let i = bits.length - 1; i >= 0; i--) {
      const p = bits[i]; p.t += dt; if (p.t >= p.life) { bits[i] = bits[bits.length - 1]; bits.pop(); continue }
      const k = p.t / p.life, puff = p.kind === PUFF; p.vy -= (puff ? 40 : p.bill ? 420 : 620) * dt; if (p.bill) p.vy = Math.max(-190, p.vy); if (puff) { p.vx *= .93; p.vz *= .93 }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 3) { p.y = 3; p.vy = Math.abs(p.vy) * .35; p.vx *= .6; p.vz *= .6 }
      if (p.bill) { batch('billete', 200, true, false, 'billete-lluvia').add(p.x, p.y, p.z, p.t * p.spin, p.size / 10 * 1.3, { pitch: p.t * p.spin * .7 }); continue }
      const fade = Math.min(1, (1 - k) * 2.4)
      if (puff) air.add(PUFF, p.x, p.y, p.z, p.size * (.5 + k), p.size * (.5 + k), p.color, .62 * (1 - k)); else if (p.kind === GLOW) air.add(GLOW, p.x, p.y, p.z, p.size, p.size, p.color, 0, fade)
      else air.add(p.kind, p.x, p.y, p.z, p.size * (p.kind === CARD ? Math.abs(Math.cos(p.t * p.spin)) + .15 : 1), p.size, p.color, fade, fade, p.t * p.spin)
    }
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; const k = r.t / r.life; if (k >= 1) { rings.splice(i, 1); continue } if (k < 0) continue; const s = r.r * (1 - (1 - k) ** 3) * 1.1 + 4, h = groundAt(r.x, r.y) + 3; floorFx.add(RING, r.x, h, r.y, s, s, r.color, .9 * (1 - k)); floorFx.add(GLOW, r.x, h, r.y, s * 1.3, s * 1.3, r.color, 0, .4 * (1 - k)) }
    if (reduced || !quality) return
    const snow = g.city.id === 'pekin'
    for (const p of motes) {
      p.y -= dt * (snow ? .16 : .012); const w = visW + 160, d = near + farAway, fx = ((p.x + now / (snow ? 60000 : 40000) + Math.sin(now / 900 + p.p) * .01 - look.x / w) % 1 + 1) % 1, fy = (p.y % 1 + 1) % 1, fz = ((p.z - look.z / d) % 1 + 1) % 1, s = snow ? 3 + p.p % 2.5 : 5
      air.add(snow ? PUFF : GLOW, look.x + (fx - .5) * w, fy * 300, look.z - farAway + fz * d, s, s, snow ? WHITE : C('#ffe7b0'), snow ? .8 : 0, snow ? .8 : .35 + .35 * Math.sin(now / 500 + p.p))
    }
  }

  // ── Keeping it fluid: quality.ts watches the pace and says how much look this phone can hold ──
  let last = 0, rested = true
  function measure(dt: number, now: number) {
    const gap = (now - last) / 1000; last = now
    // The first frame after a pause or a card is not a slow one.
    if (!dt) { rested = true; return }
    if (rested) { rested = false; return }
    const to = meter3d.sample(gap)
    if (to !== null && !fixed) { quality = to; saveLevel(to); applyQuality(); snap = (sun.shadow.camera.right * 2) / sun.shadow.mapSize.x }
    const run = meter3d.run; if (run) canvas.dataset.run = `${run.fps} ${run.low} ${run.hitches}`
    if (!fixed) canvas.dataset.fps = String(meter3d.fps)
  }
  return {
    resize, consume, draw, project, inView, labels,
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost); canvas.removeEventListener('webglcontextrestored', restored); ground?.dispose(); batches.forEach(b => b.dispose()); for (const s of [floorFx, danger, air, top]) s.dispose(); for (const m of [still, open, alive, mikeMat, ghostMat, haloMat]) m.dispose()
      texture.dispose(); heroTexture.dispose(); post.dispose(); sun.shadow.map?.dispose(); renderer.dispose()
    },
  }
}
