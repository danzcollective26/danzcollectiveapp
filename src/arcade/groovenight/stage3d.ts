import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { dropping, multiplier, place, type Disc, type Fx, type Kind, type Night } from './engine'
import { backdropShader, bossFace, burstTexture, CREAM, GOLD, hash, INK, INKS, LABELS, recordFace, RED, shineTexture, softTexture, TEAL, THEMES, YELLOW } from './art'

/**
 * VINYL CUT in 3D, seen from behind the decks: the crowd throws its records at you. The scene only
 * draws the state of engine.ts. The picture plane is z = 0; a record at depth k sits on the ray that
 * goes through its rule position, so what you see is exactly what the blade can hit.
 */
const EYE = 20, SHARDS = 220, HALVES = 28, BURSTS = 14, PEOPLE = 84
export type Blade = { x: number; y: number; down: boolean; trail: readonly { x: number; y: number; at: number }[] }
export type Stage = {
  resize: (width: number, height: number, field: { w: number; h: number }) => void
  render: (g: Night, now: number, dt: number, blade: Blade) => void
  effect: (fx: Fx, g: Night) => void
  dispose: () => void
}
/** Something of its own in the foreground, drawn with the same light and the same frame. */
export type Deck = { resize: (field: { w: number; h: number }) => void; update: (now: number, dt: number) => void; dispose: () => void }
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)

export function createStage(host: HTMLElement, options: { faces: readonly string[]; flower: string; reduced: boolean; onLost: () => void; /** Scratch puts its own plate in front instead of the booth and the katana. */ deck?: (scene: THREE.Scene) => Deck }): Stage | null {
  let renderer: THREE.WebGLRenderer
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }) } catch { return null }
  const { reduced } = options
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = /swiftshader|llvmpipe|software|softpipe/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''))
  // Without a GPU keep the game fluid. ?groove3d=full forces the full look for reference screenshots.
  let ratio = software && new URLSearchParams(location.search).get('groove3d') !== 'full' ? .55 : Math.min(window.devicePixelRatio || 1, 2)
  renderer.setPixelRatio(ratio)
  const el = renderer.domElement; el.className = 'gv-canvas'; el.setAttribute('aria-hidden', 'true'); host.prepend(el)
  const lost = (e: Event) => { e.preventDefault(); options.onLost() }
  el.addEventListener('webglcontextlost', lost)

  const trash: { dispose: () => void }[] = [], keep = <T extends { dispose: () => void }>(o: T): T => { trash.push(o); return o }
  let gone = false
  const scene = new THREE.Scene(); scene.background = new THREE.Color(INK)
  const camera = new THREE.PerspectiveCamera(43, 1, .5, 140); camera.position.z = EYE
  const hemi = new THREE.HemisphereLight(0xfff4e0, 0x5a2a1c, 2.1), sun = new THREE.DirectionalLight(0xfff0d8, 2.2); sun.position.set(-5, 9, 12); scene.add(hemi, sun)
  const world = new THREE.Group(); scene.add(world)
  let field = { w: 7.4, h: 16 }

  // --- Materials and parts ---------------------------------------------
  const steps = keep(new THREE.DataTexture(new Uint8Array([90, 175, 255]), 3, 1, THREE.RedFormat)); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true
  const toons = new Map<string, THREE.MeshToonMaterial>()
  const toon = (color: string, emissive = '#000') => { const key = color + emissive; let m = toons.get(key); if (!m) { m = keep(new THREE.MeshToonMaterial({ color, gradientMap: steps, emissive })); toons.set(key, m) } return m }
  const flat = (color: THREE.ColorRepresentation, extra: THREE.MeshBasicMaterialParameters = {}) => keep(new THREE.MeshBasicMaterial({ color, ...extra }))
  const inkBack = flat(INK, { side: THREE.BackSide }), paperBack = flat(CREAM, { side: THREE.BackSide })
  const geo = {
    box: keep(new RoundedBoxGeometry(1, 1, 1, 2, .09)), ball: keep(new THREE.SphereGeometry(1, 18, 12)), rod: keep(new THREE.CylinderGeometry(1, 1, 1, 28)), cup: keep(new THREE.CylinderGeometry(1, .8, 1, 24, 1, true)),
    disc: keep(new THREE.CircleGeometry(1, 56)), plane: keep(new THREE.PlaneGeometry(1, 1)), ring: keep(new THREE.RingGeometry(.86, 1, 64, 1, Math.PI / 2)), torus: keep(new THREE.TorusGeometry(1, .2, 8, 24)),
  }
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, sx: number, sy: number, sz: number, x = 0, y = 0, z = 0, parent?: THREE.Object3D) => { const o = new THREE.Mesh(g, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); parent?.add(o); return o }
  /** A solid part with its ink line and, if asked, the paper edge outside it. */
  const inked = (g: THREE.BufferGeometry, m: THREE.Material, size: [number, number, number], at: [number, number, number], parent: THREE.Object3D, line = .07, paper = 0) => {
    const o = mesh(g, m, ...size, ...at, parent); mesh(g, inkBack, size[0] + line * 2, size[1] + line * 2, size[2] + line * 2, ...at, parent)
    if (paper) mesh(g, paperBack, size[0] + (line + paper) * 2, size[1] + (line + paper) * 2, size[2] + (line + paper) * 2, ...at, parent)
    return o
  }
  const loader = new THREE.TextureLoader(), image = (url: string) => { const t = keep(loader.load(url)); t.colorSpace = THREE.SRGBColorSpace; return t }
  const soft = keep(softTexture()), shine = keep(shineTexture()), glow = (color: string, opacity: number) => keep(new THREE.MeshBasicMaterial({ color, map: soft, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))

  // --- Record faces ----------------------------------------------------
  const faces = new Map<string, THREE.MeshBasicMaterial>()
  const looks: Record<string, Parameters<typeof recordFace>[1]> = {
    oro: { vinyl: '#d9941a', groove: '#ffe07a', label: CREAM, text: 'ORO' }, flecha: { vinyl: '#155f66', groove: '#3aa6a6', label: '#155f66', text: '' },
    maxi1: { vinyl: '#8f1510', groove: '#e2452f', label: YELLOW, text: 'MAXI', cracks: 2 }, maxi2: { vinyl: '#8f1510', groove: '#e2452f', label: YELLOW, text: 'MAXI', cracks: 1 }, maxi3: { vinyl: '#8f1510', groove: '#e2452f', label: YELLOW, text: 'MAXI' },
  }
  LABELS.forEach((label, i) => { looks[`vinilo${i}`] = { vinyl: '#1d1614', groove: '#54453f', label, text: 'DANZ', ink: i === 1 ? CREAM : INK }; looks[`mini${i}`] = { vinyl: INKS[`mini${i}`], groove: '#ffffff', label: CREAM, text: '7"' } })
  const paintFaces = (flower: HTMLImageElement | null) => { for (const key in looks) { const map = recordFace(key.startsWith('maxi') ? 512 : key.startsWith('mini') ? 192 : 320, looks[key], key === 'flecha' ? null : flower), old = faces.get(key); if (old) { old.map?.dispose(); old.map = map; old.needsUpdate = true } else faces.set(key, new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: .4, side: THREE.DoubleSide })) } }
  paintFaces(null)
  const flowerImage = new Image(); const repaint = () => { if (!gone) void (document.fonts?.load("20px 'Groove Anton'") ?? Promise.resolve()).catch(() => {}).then(() => { if (!gone) paintFaces(flowerImage.naturalWidth ? flowerImage : null) }) }
  flowerImage.onload = repaint; flowerImage.onerror = repaint; flowerImage.src = options.flower
  const lookOf = (d: { kind: Kind; skin: number; hp?: number }) => d.kind === 'oro' || d.kind === 'flecha' ? d.kind : d.kind === 'maxi' ? `maxi${Math.max(1, Math.min(3, d.hp ?? 1))}` : d.kind === 'mini' ? `mini${d.skin}` : `vinilo${d.skin}`
  const shineMat = keep(new THREE.MeshBasicMaterial({ map: shine, transparent: true, depthWrite: false })), edgeMat = flat('#3a2c27')
  const goldGlow = glow('#ffb52e', .75), redGlow = glow('#ff2a10', .9)

  // --- The venue -------------------------------------------------------
  const uniforms = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, d: { value: new THREE.Color() }, time: { value: 0 }, beat: { value: 0 }, light: { value: 1 }, size: { value: 120 } }
  const wall = mesh(geo.plane, keep(new THREE.ShaderMaterial({ uniforms, ...backdropShader, depthWrite: false })), 120, 120, 1, 0, 0, -52, world); wall.renderOrder = -10
  const emblem = new THREE.Group(); emblem.position.set(0, 0, -50); world.add(emblem)
  mesh(geo.disc, flat(CREAM), 5.5, 5.5, 1, 0, 0, 0, emblem); mesh(geo.disc, flat(INK), 5, 5, 1, 0, 0, .05, emblem)
  const petals = mesh(geo.plane, flat('#fff', { map: image(options.flower), transparent: true }), 7.4, 7.4, 1, 0, 0, .1, emblem)
  const stacks: THREE.Object3D[] = [], towers: THREE.Group[] = []
  for (const side of [-1, 1]) {
    const tower = new THREE.Group(); tower.userData.side = side; world.add(tower); towers.push(tower)
    for (let i = 0; i < 4; i++) {
      const box = new THREE.Group(); box.position.y = i * 3.5; tower.add(box); inked(geo.box, toon(i % 2 ? '#2a1f1c' : '#352722'), [4, 3.4, 2.4], [0, 0, 0], box, .1, .1)
      for (const [x, y, r] of i % 2 ? [[-.95, .1, .78], [.95, .1, .78]] : [[0, 0, 1.35]]) {
        const rim = mesh(geo.rod, toon(YELLOW), r + .16, .2, r + .16, x, y, 1.2, box); rim.rotation.x = Math.PI / 2
        const cone = mesh(geo.rod, toon(INK), r, .26, r, x, y, 1.24, box); cone.rotation.x = Math.PI / 2
        const cap = mesh(geo.ball, toon(RED), r * .42, r * .42, .22, x, y, 1.4, box); stacks.push(cone, cap)
      }
    }
  }
  // Moving heads: hard-edged comic beams, not neon.
  const beamGeo = keep(new THREE.CylinderGeometry(.25, 3.2, 40, 20, 1, true)); beamGeo.translate(0, -20, 0)
  const beamMat = flat(YELLOW, { transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide }), beams = [-1.5, -.5, .5, 1.5].map(x => { const b = mesh(beamGeo, beamMat, 1, 1, 1, x, 0, -30, world); b.renderOrder = -5; return b })

  // --- The crowd: it is your life bar ----------------------------------
  const crowd = new THREE.Group(); world.add(crowd)
  const torsoGeo = keep(new THREE.CapsuleGeometry(.62, .9, 4, 12)), headGeo = keep(new THREE.SphereGeometry(.46, 14, 10)), armGeo = keep(new THREE.CapsuleGeometry(.17, 1.05, 3, 8)); armGeo.translate(0, .6, 0)
  const instanced = (g: THREE.BufferGeometry, m: THREE.Material, n: number) => { const o = keep(new THREE.InstancedMesh(g, m, n)); o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); crowd.add(o); return o }
  const white = keep(new THREE.MeshToonMaterial({ gradientMap: steps })), torsos = instanced(torsoGeo, white, PEOPLE), heads = instanced(headGeo, white, PEOPLE), arms = instanced(armGeo, white, PEOPLE * 2)
  const torsoInk = instanced(torsoGeo, inkBack, PEOPLE), headInk = instanced(headGeo, inkBack, PEOPLE), armInk = instanced(armGeo, inkBack, PEOPLE * 2)
  const SHIRTS = [CREAM, RED, TEAL, YELLOW, '#2b211e', '#f08a24', '#0f5f63'], SKINS = ['#f1bf94', '#d99a6c', '#a86a41', '#74452b', '#f6d0ab']
  const people = Array.from({ length: PEOPLE }, (_, i) => { const row = 1 + Math.floor(i / 12); return { row, slot: (i % 12 - 5.5) / 5.5 + (hash(i) - .5) * .1 + (row % 2) * .08, tempo: hash(i + 50) < .35 ? .5 : 1, lag: hash(i + 90) * .5, size: .92 + hash(i + 7) * .2, stay: hash(i + 31), here: 1, up: hash(i + 77) } })
  const color = new THREE.Color(), tint = new THREE.Color()
  const paintCrowd = (theme: (typeof THEMES)[number], dark: boolean) => people.forEach((p, i) => {
    const fade = Math.min(.82, (p.row - 1) * .12 + (dark ? .62 : 0)); tint.set(theme[4])
    torsos.setColorAt(i, color.set(SHIRTS[Math.floor(hash(i + 3) * SHIRTS.length)]).lerp(tint, fade)); color.set(SKINS[Math.floor(hash(i + 13) * SKINS.length)]).lerp(tint, fade); heads.setColorAt(i, color); arms.setColorAt(i * 2, color); arms.setColorAt(i * 2 + 1, color)
    if (i === PEOPLE - 1) for (const o of [torsos, heads, arms]) o.instanceColor!.needsUpdate = true
  })
  // Front row: the crew, with the same faces that ride the cable in Jack.
  const sheets = options.faces.map(image)
  const faceMat = (n: number, frame: number) => { const map = sheets[n].clone(); map.repeat.x = 1 / 3; map.offset.x = frame / 3; keep(map); return keep(new THREE.SpriteMaterial({ map, transparent: true, alphaTest: .3 })) }
  const crew = Array.from({ length: Math.min(7, sheets.length) }, (_, i) => {
    const g = new THREE.Group(); crowd.add(g); inked(torsoGeo, toon([RED, CREAM, TEAL, YELLOW, '#2b211e', CREAM, RED][i]), [1.05, 1, .9], [0, .2, 0], g, .1, .09)
    const limbs = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * .62, .75, 0); g.add(a); inked(armGeo, toon('#e9b48a'), [1, 1, 1], [0, 0, 0], a, .16); return a })
    const mats = [0, 1, 2].map(frame => faceMat(i, frame)), face = new THREE.Sprite(mats[0]); face.center.set(.5, .06); face.scale.setScalar(2.25); face.position.set(0, .9, .5); g.add(face)
    return { g, limbs, mats, face, slot: (i - 3) / 3 * .92, hop: 0, here: 1 }
  })

  // --- Your booth ------------------------------------------------------
  const booth = new THREE.Group(); world.add(booth)
  const platters = [-1, 1].map(side => {
    const deck = new THREE.Group(); deck.position.x = side * 2.55; booth.add(deck); inked(geo.box, toon('#c9bda0'), [3.3, .5, 2.9], [0, -.3, 0], deck, .06, .06)
    const plate = new THREE.Group(); deck.add(plate); mesh(geo.rod, toon('#8d8069'), 1.36, .12, 1.36, 0, .02, 0, plate); mesh(geo.rod, flat(INK), 1.27, .14, 1.27, 0, .04, 0, plate)
    const top = mesh(geo.disc, faces.get(side < 0 ? 'vinilo2' : 'vinilo1')!, 1.24, 1.24, 1, 0, .13, 0, plate); top.rotation.x = -Math.PI / 2
    const arm = new THREE.Group(); arm.position.set(1.32, .24, -1); arm.rotation.y = .5; deck.add(arm); mesh(geo.box, toon('#efe6d2'), .1, .1, 1.7, 0, 0, .8, arm); mesh(geo.rod, toon(INK), .2, .24, .2, 0, 0, 0, arm)
    return plate
  })
  inked(geo.box, toon('#2a1f1c'), [1.65, .62, 2.9], [0, -.24, 0], booth, .06, .06)
  const lamps: THREE.Mesh[] = []; for (let i = 0; i < 6; i++) lamps.push(mesh(geo.box, flat('#3a2c27'), .16, .06, .16, i % 2 ? .22 : -.22, .1, -1.1 + Math.floor(i / 2) * .26, booth))
  for (let i = 0; i < 3; i++) { mesh(geo.box, toon('#120c0a'), .1, .05, 1, -.45 + i * .45, .09, .62, booth); mesh(geo.box, toon(i === 1 ? RED : CREAM), .28, .16, .18, -.45 + i * .45, .14, .4 + i * .2, booth) }

  // --- Things in the air -----------------------------------------------
  type View = { root: THREE.Group; tilt: THREE.Group; face: THREE.Mesh | null; kind: Kind; turn: THREE.Object3D | null; fixed: THREE.Object3D | null }
  const views = new Map<number, View>(), spare: View[] = []
  const arrowShape = new THREE.Shape(); ([[.8, 0], [.2, .58], [.2, .24], [-.72, .24], [-.72, -.24], [.2, -.24], [.2, -.58]] as const).forEach(([x, y], i) => i ? arrowShape.lineTo(x, y) : arrowShape.moveTo(x, y)); arrowShape.closePath()
  const arrowGeo = keep(new THREE.ShapeGeometry(arrowShape)), paperSpike = keep(burstTexture(CREAM, CREAM, 4, CREAM)), spikes = [keep(burstTexture(INK, RED, 4)), keep(burstTexture(YELLOW, CREAM, 9)), keep(burstTexture(RED, YELLOW, 17))]
  const spikePaper = flat('#fff', { map: paperSpike, transparent: true, depthWrite: false }), spikeMat = flat('#fff', { map: spikes[0], transparent: true, depthWrite: false }), arrowInk = flat(INK), arrowPaper = flat(CREAM), arrowFill = flat(YELLOW)
  const amber = keep(new THREE.MeshToonMaterial({ color: '#f39a1e', gradientMap: steps, emissive: '#8a3d00', emissiveIntensity: .5 })), glass = flat('#eafcff', { transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false })
  function build(kind: Kind): View {
    const root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt); let face: THREE.Mesh | null = null, turn: THREE.Object3D | null = null, fixed: THREE.Object3D | null = null
    if (kind === 'maleta') {
      inked(geo.box, toon(RED), [1.9, 1.5, .8], [0, 0, 0], tilt, .07, .08); inked(geo.box, toon('#efe6d2'), [2, .16, .88], [0, .2, 0], tilt, .03)
      for (const x of [-.5, .5]) inked(geo.box, toon(GOLD), [.26, .4, .2], [x, .2, .42], tilt, .04)
      for (const x of [-.88, .88]) for (const y of [-.66, .66]) mesh(geo.ball, toon(GOLD), .2, .2, .2, x, y, .36, tilt)
      const handle = mesh(geo.torus, toon(INK), .34, .3, .4, 0, .82, 0, tilt); handle.rotation.z = 0; const tag = mesh(geo.disc, faces.get('vinilo0')!, .34, .34, 1, 0, -.38, .43, tilt); tag.position.z = .45
    } else if (kind === 'cubata') {
      mesh(geo.rod, inkBack, .74, 1.66, .74, 0, 0, 0, tilt); mesh(geo.rod, paperBack, .81, 1.8, .81, 0, 0, 0, tilt)
      mesh(geo.rod, amber, .58, 1.05, .58, 0, -.2, 0, tilt); mesh(geo.cup, glass, .68, 1.5, .68, 0, 0, 0, tilt)
      for (const [x, y, z] of [[-.2, .34, .2], [.22, .42, -.05], [0, .3, -.25]]) mesh(geo.box, toon('#eafcff'), .36, .36, .36, x, y, z, tilt).rotation.set(x * 3, y, z * 2)
      const lime = mesh(geo.rod, toon('#9ccf3a'), .34, .08, .34, .52, .78, .1, tilt); lime.rotation.x = Math.PI / 2; const straw = mesh(geo.rod, toon(RED), .06, 1.5, .06, -.2, .75, 0, tilt); straw.rotation.z = .3
    } else if (kind === 'acople') {
      const star = mesh(geo.plane, spikeMat, 4.1, 4.1, 1, 0, 0, -.5, root); turn = star; mesh(geo.plane, spikePaper, 1.09, 1.09, 1, 0, 0, -.12, star); mesh(geo.plane, redGlow, 5.4, 5.4, 1, 0, 0, -.6, root)
      inked(geo.box, toon('#2a1614'), [1.35, 1.6, .9], [0, 0, 0], tilt, .06)
      const ring = mesh(geo.torus, toon(RED, '#a01008'), .44, .44, .5, 0, -.24, .46, tilt); ring.renderOrder = 1; mesh(geo.ball, toon(RED, '#ff2a10'), .26, .26, .2, 0, -.24, .5, tilt); mesh(geo.ball, toon(YELLOW, '#8a5a00'), .17, .17, .14, 0, .5, .46, tilt)
    } else {
      if (kind === 'oro') mesh(geo.plane, goldGlow, 3.9, 3.9, 1, 0, 0, -.3, root)
      const rim = mesh(geo.rod, edgeMat, .955, .1, .955, 0, 0, -.06, tilt); rim.rotation.x = Math.PI / 2
      face = mesh(geo.disc, faces.get('vinilo0')!, 1, 1, 1, 0, 0, 0, tilt); if (kind !== 'flecha') mesh(geo.disc, shineMat, .96, .96, 1, 0, 0, .02, tilt)
      if (kind === 'flecha') { fixed = new THREE.Group(); fixed.position.z = .05; root.add(fixed); mesh(arrowGeo, arrowInk, 1.12, 1.24, 1, 0, 0, 0, fixed); mesh(arrowGeo, arrowPaper, 1, 1.05, 1, 0, 0, .02, fixed); mesh(arrowGeo, arrowFill, .84, .78, 1, 0, 0, .04, fixed) }
    }
    scene.add(root); return { root, tilt, face, kind, turn, fixed }
  }
  const takeView = (d: Disc) => { const i = spare.findIndex(v => v.kind === d.kind), v = i >= 0 ? spare.splice(i, 1)[0] : build(d.kind); v.root.visible = true; if (v.face) v.face.material = faces.get(lookOf(d))!; views.set(d.id, v); return v }

  // --- Cuts: real halves along the blade, chips and a comic burst -------
  const JAG = Array.from({ length: 9 }, (_, i) => (hash(i * 5 + 2) - .5) * .17)
  const halfShape = (side: 1 | -1) => { const s = new THREE.Shape(), xs = JAG.map((_, i) => -.92 + i * 1.84 / 8); if (side > 0) { s.moveTo(1, 0); s.absarc(0, 0, 1, 0, Math.PI, false); xs.forEach((x, i) => s.lineTo(x, JAG[i])) } else { s.moveTo(-1, 0); s.absarc(0, 0, 1, Math.PI, Math.PI * 2, false); xs.forEach((_, i) => { const k = xs.length - 1 - i; s.lineTo(xs[k], JAG[k]) }) } s.closePath(); return s }
  const halfGeo = ([1, -1] as const).map(side => { const g = keep(new THREE.ShapeGeometry(halfShape(side), 28)), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2 + .5, p.getY(i) / 2 + .5); return g })
  const lipShape = new THREE.Shape(); JAG.forEach((y, i) => { const x = -.92 + i * 1.84 / 8; if (i) lipShape.lineTo(x, y + .045); else lipShape.moveTo(x, y + .045) }); [...JAG].reverse().forEach((y, i) => lipShape.lineTo(.92 - i * 1.84 / 8, y - .045)); lipShape.closePath()
  const lipGeo = keep(new THREE.ShapeGeometry(lipShape)), lipMat = flat(CREAM, { side: THREE.DoubleSide })
  type Half = { g: THREE.Group; face: THREE.Mesh; vx: number; vy: number; rx: number; rz: number; born: number; k: number }
  const halves: Half[] = Array.from({ length: HALVES }, (_, i) => { const g = new THREE.Group(); g.visible = false; scene.add(g); const face = mesh(halfGeo[i % 2], faces.get('vinilo0')!, 1, 1, 1, 0, 0, 0, g); mesh(lipGeo, lipMat, 1, 1, 1, 0, 0, .02, g); return { g, face, vx: 0, vy: 0, rx: 0, rz: 0, born: -9, k: 1 } })
  let half = 0
  type Burst = { o: THREE.Mesh; born: number; size: number; life: number }
  const bursts: Burst[] = Array.from({ length: BURSTS }, (_, i) => { const o = mesh(geo.plane, keep(new THREE.MeshBasicMaterial({ map: spikes[1 + i % 2], transparent: true, depthWrite: false })), 1, 1, 1, 0, 0, 0, scene); o.visible = false; return { o, born: -9, size: 1, life: .2 } })
  let burstAt = 0
  const slashGeo = keep(new THREE.BufferGeometry()); slashGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 0, .5, 0, 1, 0, 0, 0, -.5, 0]), 3)); slashGeo.setIndex([0, 2, 1, 0, 3, 2])
  const slashes = Array.from({ length: 8 }, () => { const o = mesh(slashGeo, keep(new THREE.MeshBasicMaterial({ color: '#fffdf2', transparent: true, depthTest: false })), 1, 1, 1, 0, 0, 0, scene); o.visible = false; o.renderOrder = 8; return { o, born: -9, size: 1 } })
  let slashAt = 0
  const chipGeo = keep(new THREE.TetrahedronGeometry(.2)), chips = keep(new THREE.InstancedMesh(chipGeo, white, SHARDS)); chips.frustumCulled = false; scene.add(chips)
  const chip = Array.from({ length: SHARDS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, born: -9, life: .8, size: 1 })); let chipAt = 0
  chip.forEach((_, i) => chips.setColorAt(i, color.set(INK)))
  let clock = 0, shake = 0, punch = 0
  const at = (x: number, y: number, k: number, out = new THREE.Vector3()) => out.set(x * field.w / 2 * k, (y - .5) * field.h * k, EYE - EYE * k)
  const spray = (p: THREE.Vector3, n: number, colors: readonly string[], speed: number) => { for (let i = 0; i < (reduced ? n / 3 : n); i++) { const c = chip[chipAt], a = Math.random() * Math.PI * 2, s = speed * (.35 + Math.random()); c.x = p.x; c.y = p.y; c.z = p.z + .3; c.vx = Math.cos(a) * s; c.vy = Math.sin(a) * s + speed * .3; c.vz = Math.random() * speed * .6; c.born = clock; c.life = .5 + Math.random() * .5; c.size = .5 + Math.random() * 1.1; chips.setColorAt(chipAt, color.set(colors[i % colors.length])); chipAt = (chipAt + 1) % SHARDS } chips.instanceColor!.needsUpdate = true }
  const boom = (p: THREE.Vector3, size: number, life = .2, look = -1) => { const b = bursts[burstAt]; burstAt = (burstAt + 1) % BURSTS; b.o.position.copy(p); b.o.position.z -= .4; b.o.rotation.z = Math.random() * 6; b.size = size; b.life = life; b.born = clock; if (look >= 0) (b.o.material as THREE.MeshBasicMaterial).map = spikes[look]; b.o.visible = true }
  const slash = (p: THREE.Vector3, angle: number, size: number) => { const s = slashes[slashAt]; slashAt = (slashAt + 1) % slashes.length; s.o.position.copy(p); s.o.position.z += .6; s.o.rotation.z = angle; s.size = size; s.born = clock; s.o.visible = true }
  const split = (p: THREE.Vector3, k: number, r: number, angle: number, mat: THREE.MeshBasicMaterial, vx: number, vy: number, force = 1) => { for (const side of [1, -1]) { const h = halves[half]; half = (half + 1) % HALVES; h.face.geometry = halfGeo[side > 0 ? 0 : 1]; h.face.material = mat; h.g.position.copy(p); h.g.scale.setScalar(r); h.g.rotation.set(0, 0, angle); h.vx = vx - Math.sin(angle) * side * 3.4 * force; h.vy = vy + Math.cos(angle) * side * 3.4 * force + 1.4; h.rx = side * (2.4 + Math.random() * 3); h.rz = side * (1 + Math.random() * 1.6); h.born = clock; h.k = k; h.g.visible = true } }

  // --- Boss ------------------------------------------------------------
  const bossGroup = new THREE.Group(); bossGroup.visible = false; scene.add(bossGroup)
  const bossTilt = new THREE.Group(); bossGroup.add(bossTilt); const bossMat = keep(new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .4 }))
  const bossRim = mesh(geo.rod, edgeMat, .96, .16, .96, 0, 0, -.1, bossTilt); bossRim.rotation.x = Math.PI / 2; mesh(geo.disc, bossMat, 1, 1, 1, 0, 0, 0, bossTilt)
  const bossStar = mesh(geo.plane, flat('#fff', { map: spikes[2], transparent: true, depthWrite: false }), 3.3, 3.3, 1, 0, 0, -.4, bossGroup)
  const guide = new THREE.Group(); guide.position.z = .5; bossGroup.add(guide)
  const guideFill = flat(YELLOW, { depthTest: false, transparent: true }), guideInk = flat(INK, { depthTest: false, transparent: true })
  for (const [m, extra] of [[guideInk, .05], [guideFill, 0]] as const) { for (let i = -3; i <= 3; i++) { const o = mesh(geo.plane, m, .22 + extra, .085 + extra, 1, i * .31, 0, 0, guide); o.renderOrder = extra ? 5 : 6 } for (const s of [-1, 1]) { const o = mesh(arrowGeo, m, (.3 + extra * 1.3) * s, .42 + extra * 2, 1, s * 1.22, 0, 0, guide); o.renderOrder = extra ? 5 : 6; o.material.side = THREE.DoubleSide } }
  const timer = mesh(geo.ring, flat(YELLOW, { side: THREE.DoubleSide }), -1.17, 1.17, 1, 0, 0, .1, bossGroup), timerInk = mesh(geo.ring, flat(INK), 1.2, 1.2, 1, 0, 0, .05, bossGroup)
  let bossKey = ''

  // --- Katana and its trail --------------------------------------------
  const katana = new THREE.Group(); scene.add(katana)
  const bladeShape = new THREE.Shape(); bladeShape.moveTo(0, 0); bladeShape.quadraticCurveTo(-.3, -.5, -.3, -1.1); bladeShape.quadraticCurveTo(-.34, -3.4, -.16, -5.4); bladeShape.lineTo(.2, -5.4); bladeShape.quadraticCurveTo(.05, -3, .06, -1); bladeShape.closePath()
  const edgeShape = new THREE.Shape(); edgeShape.moveTo(-.02, -.1); edgeShape.quadraticCurveTo(-.3, -.5, -.3, -1.1); edgeShape.quadraticCurveTo(-.34, -3.4, -.16, -5.4); edgeShape.lineTo(-.03, -5.4); edgeShape.quadraticCurveTo(-.19, -3, -.14, -1); edgeShape.closePath()
  const bladeGeo = keep(new THREE.ShapeGeometry(bladeShape, 14)), over = (m: THREE.MeshBasicMaterial) => { m.depthTest = false; m.transparent = true; return m }
  const steel = over(flat('#aebac0')), part = (g: THREE.BufferGeometry, m: THREE.Material, sx: number, sy: number, x: number, y: number, order: number) => { const o = mesh(g, m, sx, sy, 1, x, y, 0, katana); o.renderOrder = order; return o }
  const swordPaper = over(flat(CREAM)), swordInk = over(flat(INK))
  const grown = (width: number) => { const s = bladeGeo.clone(), p = s.attributes.position; for (let i = 0; i < p.count; i++) p.setXY(i, (p.getX(i) + .08) * (1 + width * 5) - .08, p.getY(i) + (p.getY(i) > -.8 ? width * 2 : 0)); return keep(s) }
  part(grown(.16), swordPaper, 1, 1, 0, 0, 20); part(grown(.075), swordInk, 1, 1, 0, 0, 21); part(bladeGeo, steel, 1, 1, 0, 0, 22); part(keep(new THREE.ShapeGeometry(edgeShape, 14)), over(flat('#ffffff')), 1, 1, 0, 0, 23)
  part(geo.disc, swordPaper, .86, .42, .02, -5.5, 24); part(geo.disc, swordInk, .78, .35, .02, -5.5, 25); part(geo.disc, over(flat(GOLD)), .68, .27, .02, -5.5, 26)
  part(geo.plane, swordPaper, .66, 3, .04, -7.2, 20); part(geo.plane, swordInk, .5, 3, .04, -7.2, 21); for (let i = 0; i < 5; i++) { const o = part(geo.plane, over(flat(i % 2 ? RED : CREAM)), .24, .24, .04, -6.1 - i * .5, 22); o.rotation.z = Math.PI / 4 }
  const POINTS = 26, ribbon = (paint: string, width: number, order: number) => { const g = keep(new THREE.BufferGeometry()), a = new THREE.BufferAttribute(new Float32Array(POINTS * 6), 3); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', a); const idx: number[] = []; for (let i = 0; i < POINTS - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx); const o = new THREE.Mesh(g, over(flat(paint, { side: THREE.DoubleSide }))); o.frustumCulled = false; o.renderOrder = order; scene.add(o); return { o, a, width } }
  const ribbons = [ribbon(INK, .62, 10), ribbon(RED, .5, 11), ribbon(YELLOW, .34, 12), ribbon('#fffdf2', .17, 13)]
  const hand = { x: .5, y: .1, angle: 0 }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), tip = new THREE.Vector3()
  const target = THEMES.map(t => t.map(c => new THREE.Color(c)))
  let themeKey = '', light = 1, energy = .7, slow = 0, frames = 0, W = 1, H = 1
  function measure(dt: number) {
    if (dt <= 0 || dt > .2 || software) return
    slow = slow * .97 + dt * .03; if (++frames < 120 || slow < 1 / 42 || ratio <= 1) return
    frames = 0; ratio = Math.max(1, ratio - .5); renderer.setPixelRatio(ratio); renderer.setSize(W, H, false)
  }
  const person = (o: THREE.InstancedMesh, i: number, grow = 1) => { m4.compose(v, q, s3.multiplyScalar(grow)); o.setMatrixAt(i, m4); s3.divideScalar(grow) }

  const deck = options.deck?.(scene); if (deck) booth.visible = false

  return {
    resize(width, height, next) {
      W = width; H = height; field = next; renderer.setSize(width, height, false); camera.aspect = width / height; camera.fov = 2 * Math.atan(next.h / 2 / EYE) * 180 / Math.PI; camera.updateProjectionMatrix()
      const wide = next.w > next.h, floor = deck ? (wide ? -5.3 : -5.6) : wide ? -5.8 : -9.6; deck?.resize(next)
      crowd.position.y = floor; wall.position.y = wide ? 2 : 4; emblem.position.y = wall.position.y; emblem.scale.setScalar(wide ? .8 : 1)
      for (const t of towers) { t.position.set((t.userData.side as number) * (wide ? next.w * .5 + 1.1 : next.w * .72 + .5), floor + 3.2, -12); t.rotation.y = -(t.userData.side as number) * .38 }
      beams.forEach((b, i) => { b.position.set((i - 1.5) * next.w * .75, next.h * 1.35, -32) })
      const scale = wide ? .82 : Math.min(1, next.w / 7.4) * .74; booth.scale.setScalar(scale); booth.position.set(0, -next.h / 2 * .72 + (wide ? .18 : .5), 5.6); booth.rotation.x = .5
      crew.forEach(c => { c.g.position.set(c.slot * next.w * (wide ? .44 : .56) * 1.25, 0, -5) })
    },
    effect(fx, g) {
      if (fx.type === 'cut') {
        const p = at(fx.x, fx.y, fx.k), vx = fx.vx * field.w / 2 * fx.k, vy = fx.vy * field.h * fx.k, great = fx.judge === 'perfecto'
        slash(p, fx.angle, fx.r * (great ? 5.4 : 3.6)); punch = Math.max(punch, great ? .5 : .25)
        if (fx.whole) { boom(p, fx.r * 2.6, .14, 2); spray(p, 8, [RED, INK], 6); return }
        if (fx.kind === 'maleta') { boom(p, 5, .28, 1); spray(p, 22, [RED, GOLD, CREAM], 9); punch = .8 }
        else if (fx.kind === 'cubata') { boom(p, 3.4, .22, 1); spray(p, 26, ['#f39a1e', '#eafcff', '#9ccf3a'], 8) }
        else { split(p, fx.k, fx.r, fx.angle, faces.get(lookOf({ kind: fx.kind, skin: fx.skin, hp: 1 }))!, vx, vy, fx.kind === 'maxi' ? 1.5 : 1); if (fx.kind !== 'mini' || great) boom(p, fx.r * (great || fx.kind === 'oro' || fx.kind === 'maxi' ? 3.7 : 2.7), .17, fx.kind === 'oro' || great ? 1 : 2); spray(p, fx.kind === 'mini' ? 4 : 11, fx.kind === 'oro' ? [GOLD, CREAM] : [INK, INK, LABELS[fx.skin]], 6.5) }
      } else if (fx.type === 'acople') { const p = at(fx.x, fx.y, 1); boom(p, 7, .34, 0); spray(p, 34, [RED, INK, YELLOW], 11); shake = fx.shield ? .25 : 1 }
      else if (fx.type === 'multi') { shake = Math.max(shake, .3); punch = 1 }
      else if (fx.type === 'miss') { shake = Math.max(shake, .22) }
      else if (fx.type === 'throw') { let best: (typeof crew)[number] | null = null; for (const c of crew) if (!best || Math.abs(c.slot - fx.x) < Math.abs(best.slot - fx.x)) best = c; if (best) best.hop = 1 }
      else if (fx.type === 'drop') { punch = 2; shake = .6; for (let i = 0; i < 5; i++) boom(at((i - 2) * .4, .3 + (i % 2) * .35, 1), 6, .4, 1 + i % 2) }
      else if (fx.type === 'eco') boom(at(fx.x, fx.y, 1), 7, .3, 1)
      else if (fx.type === 'bossHit') { const p = at(fx.x, fx.y, 1), r = g.boss?.r ?? 2.4; slash(p, fx.angle, r * 4); boom(p, r * 3.2, .22, 1); spray(p, 26, [INK, CREAM, YELLOW], 11); shake = .5; punch = 1 }
      else if (fx.type === 'bossDown') { const p = at(fx.x, fx.y, 1), r = Math.min(field.w * .33, field.h * .27); split(p, 1, r, .4, bossMat.clone(), 0, 2, 1.6); boom(p, r * 5, .5, 1); spray(p, 90, [INK, GOLD, RED, CREAM], 15); shake = 1; punch = 2 }
      else if (fx.type === 'bossMiss') shake = .7
    },
    render(g, now, dt, blade) {
      clock = now
      const beatPhase = g.time % g.beatMs / g.beatMs, beat = reduced ? .3 : (1 - beatPhase) ** 2.2, hot = dropping(g), dark = Boolean(g.plan[g.tema].dark) && !hot && g.phase !== 'clear'
      const key = `${g.tema}${dark}${hot}`; if (themeKey !== key) { themeKey = key; paintCrowd(THEMES[hot ? 5 : g.tema], dark) }
      const palette = target[hot ? (reduced ? 5 : Math.floor(g.time / g.beatMs) % 2 ? 1 : 5) : g.tema], rate = hot ? 1 : ease(4, dt)
      uniforms.a.value.lerp(palette[0], rate); uniforms.b.value.lerp(palette[1], rate); uniforms.c.value.lerp(palette[2], rate); uniforms.d.value.lerp(palette[3], rate)
      uniforms.time.value = reduced ? 0 : now * (hot ? 5 : 1); uniforms.beat.value = beat * (hot ? 2 : 1); light += ((dark ? .8 : 1) - light) * ease(5, dt); uniforms.light.value = light
      hemi.intensity = dark ? .8 : 2.1; sun.intensity = dark ? .7 : 2.2; beamMat.opacity = hot ? .3 : dark ? .2 : .1 + beat * .05
      petals.rotation.z = reduced ? 0 : -now * .25; beams.forEach((b, i) => { b.rotation.z = (reduced ? 0 : Math.sin(now * (hot ? 3 : .8) + i * 1.7) * .4) + (i - 1.5) * -.12; b.rotation.x = -.35 })
      for (const c of stacks) c.scale.y = (c.userData.y ??= c.scale.y) * (1 + beat * (hot ? .9 : .4))

      // Crowd: energy decides how many stay and how high they jump.
      energy += (g.energy / 100 - energy) * ease(3, dt); const over = g.phase === 'over', jump = reduced ? .12 : over ? 0 : .25 + energy * .75 + (hot ? .7 : 0), wide = field.w > field.h
      people.forEach((p, i) => {
        p.here += ((p.stay < energy * 1.12 && !over ? 1 : 0) - p.here) * ease(2.2, dt)
        const phase = g.time / g.beatMs * p.tempo + p.lag, hop = Math.abs(Math.sin(phase * Math.PI)) * jump, z = -4.5 - p.row * 3.6, k = (EYE - z) / EYE
        const x = p.slot * field.w * (wide ? .56 : .7) * k, y = -3.4 * (1 - p.here) + hop * .8, raise = p.up < .35 + energy * .5 || hot
        s3.setScalar(p.size); q.identity(); v.set(x, y + 1, z); person(torsos, i); v.z -= .06; person(torsoInk, i, 1.12); v.set(x, y + 2.32 * p.size, z); person(heads, i); v.z -= .06; person(headInk, i, 1.17)
        for (const side of [0, 1]) { const n = i * 2 + side, sign = side ? 1 : -1; e.set(0, 0, raise ? -sign * (.18 + Math.sin(phase * Math.PI * 2 + side) * .22) : -sign * 2.5); q.setFromEuler(e); v.set(x + sign * .6 * p.size, y + 1.6 * p.size, z + .1); person(arms, n); v.z -= .08; s3.set(p.size * 1.45, p.size * 1.07, p.size * 1.45); person(armInk, n); s3.setScalar(p.size) }
      })
      for (const o of [torsos, heads, arms, torsoInk, headInk, armInk]) o.instanceMatrix.needsUpdate = true
      const upset = over || g.energy < 30 || g.time < g.jam, happy = hot || g.phase === 'clear' || g.phase === 'win' || multiplier(g) >= 3
      crew.forEach((c, i) => { c.hop = Math.max(0, c.hop - dt * 3.2); c.here += ((over && i % 2 ? 0 : 1) - c.here) * ease(2, dt); const phase = g.time / g.beatMs + i * .13; c.g.position.y = .55 - 4 * (1 - c.here) + Math.abs(Math.sin(phase * Math.PI)) * jump * .55 + c.hop * .5; c.limbs.forEach((a, n) => { const s = n ? 1 : -1; a.rotation.z = c.hop > 0 && n === i % 2 ? -s * (.1 - c.hop * 1.5) : -s * (happy ? .3 + Math.sin(phase * 6.28) * .25 : 2.3) }); c.face.material = c.mats[upset ? 2 : happy || c.hop > .4 ? 1 : 0]; c.face.material.color.setScalar(dark ? .5 : 1.15); c.face.material.rotation = reduced ? 0 : Math.sin(phase * Math.PI) * .07 })
      platters.forEach((p, i) => { p.rotation.y -= dt * (i ? 3.4 : 3.6) * (g.time < g.jam ? -1.5 : 1) })
      lamps.forEach((l, i) => (l.material as THREE.MeshBasicMaterial).color.set(g.flow / 100 * 6 > 5 - i ? (g.flow >= 100 && beat > .4 ? '#ffffff' : i < 2 ? RED : YELLOW) : '#4a3a34'))

      // Records
      const seen = new Set<number>()
      for (const d of g.discs) {
        seen.add(d.id); let o = views.get(d.id); if (o && o.kind !== d.kind) { o.root.visible = false; spare.push(o); views.delete(d.id); o = undefined } o ??= takeView(d)
        const p = place(d, g.flight), far = Math.min(1, (p.k - 1) / 1.2), hurtAge = (g.time - d.hitAt) / 130, kick = hurtAge < 1 && hurtAge >= 0 ? Math.sin(hurtAge * Math.PI) : 0
        at(p.x, p.y, p.k, o.root.position); o.root.position.z += (d.id % 20) * .012
        const grow = Math.min(1, .25 + p.t * 5) * (1 + kick * .16); o.root.scale.setScalar((d.kind === 'maleta' || d.kind === 'acople' || d.kind === 'cubata' ? d.r * .95 : d.r) * grow)
        const wobble = p.t * 2.2 + d.id; o.tilt.rotation.set(Math.sin(wobble) * .3 + far * 1.1, Math.cos(wobble * .8) * .34, d.kind === 'maleta' || d.kind === 'cubata' ? Math.sin(wobble) * .35 : kick * .3)
        if (o.face) { o.face.rotation.z = p.t * (2 + d.spin); if (d.kind === 'maxi') o.face.material = faces.get(lookOf(d))! }
        if (o.turn) { o.turn.rotation.z = reduced ? 0 : now * 2.4; o.turn.scale.setScalar(4.1 + beat * .5) }
        if (o.fixed) { o.fixed.rotation.z = d.dir ?? 0; const slide = reduced ? 0 : (now * 1.6 % 1 - .5) * .22; o.fixed.position.set(Math.cos(d.dir ?? 0) * slide, Math.sin(d.dir ?? 0) * slide, .3); o.tilt.rotation.x *= .4; o.tilt.rotation.y *= .4 }
      }
      for (const [id, o] of views) if (!seen.has(id)) { o.root.visible = false; spare.push(o); views.delete(id) }

      // Boss
      const b = g.boss; bossGroup.visible = Boolean(b)
      if (b) {
        const hurt = g.time - b.hurtAt < 320, look = `${b.id}|${b.scars.length}|${hurt}`; if (look !== bossKey) { bossKey = look; bossMat.map?.dispose(); bossMat.map = bossFace(b.id, b.scars, hurt); bossMat.needsUpdate = true }
        const age = (g.time - b.born) / 1000, inn = Math.min(1, age / 1.2), size = b.r * (1 - (1 - inn) ** 3) * (1 + beat * .03) * (hurt ? .93 : 1)
        at(b.x, b.y, 1.02, bossGroup.position); bossGroup.scale.setScalar(size); bossTilt.rotation.set(Math.sin(now * 1.3) * .14, Math.sin(now * .9) * .2, hurt ? Math.sin(now * 60) * .08 : Math.sin(now * 2) * .06); bossStar.rotation.z = reduced ? 0 : now * .4; bossStar.scale.setScalar(3.1 + beat * .2)
        guide.visible = timer.visible = timerInk.visible = b.open; if (b.open) { const left = Math.max(0, (b.until - g.time) / 1000), share = left / Math.max(.1, (b.until - b.at) / 1000); guide.rotation.z = b.angle; guide.scale.setScalar(1 + beat * .06); timer.geometry.setDrawRange(0, Math.ceil(64 * share) * 6); const urgent = share < .35; guideFill.color.set(urgent ? RED : YELLOW); (timer.material as THREE.MeshBasicMaterial).color.set(urgent ? RED : YELLOW) }
      }

      // Leftovers of the cuts
      for (const h of halves) { if (!h.g.visible) continue; const age = now - h.born; if (age > 1.5 || age < 0) { h.g.visible = false; continue } h.vy -= 21 * dt; h.g.position.x += h.vx * dt; h.g.position.y += h.vy * dt; h.g.position.z += dt * 1.5; h.g.rotateX(h.rx * dt); h.g.rotation.z += h.rz * dt }
      for (const o of bursts) { if (!o.o.visible) continue; const t = (now - o.born) / o.life; if (t >= 1 || t < 0) { o.o.visible = false; continue } o.o.scale.setScalar(o.size * (t < .35 ? .4 + t / .35 * .6 : 1 + (t - .35) * .12)); (o.o.material as THREE.MeshBasicMaterial).opacity = t > .7 ? (1 - t) / .3 : 1 }
      for (const o of slashes) { if (!o.o.visible) continue; const t = (now - o.born) / .16; if (t >= 1 || t < 0) { o.o.visible = false; continue } o.o.scale.set(o.size * (.5 + t * .7), .34 * (1 - t), 1) }
      chip.forEach((c, i) => { const age = now - c.born, live = age >= 0 && age < c.life; if (live) { c.vy -= 24 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt } v.set(c.x, c.y, c.z); e.set(age * 9 + i, age * 7, i); q.setFromEuler(e); s3.setScalar(live ? c.size * Math.min(1, (c.life - age) * 4) : 0); m4.compose(v, q, s3); chips.setMatrixAt(i, m4) }); chips.instanceMatrix.needsUpdate = true

      // Blade: the point is under your finger, the hilt stays in your right hand.
      const rest = { x: .62, y: field.w > field.h ? .24 : .17 }, goal = blade.down ? blade : rest, follow = blade.down ? 1 : ease(7, dt); hand.x += (goal.x - hand.x) * follow; hand.y += (goal.y - hand.y) * follow
      tip.set(hand.x * field.w / 2, (hand.y - .5) * field.h, 0); const gx = field.w * .5 + 1.4, gy = -field.h * .5 - 4, aim = Math.atan2(tip.y - gy, tip.x - gx) - Math.PI / 2
      hand.angle += (aim - hand.angle) * (blade.down ? ease(26, dt) : ease(8, dt)); katana.position.copy(tip); katana.rotation.z = hand.angle; katana.scale.setScalar(field.w > field.h ? .72 : .92); steel.color.set(g.time < g.jam ? RED : hot ? '#ffd65c' : '#b9c6cb')
      katana.visible = !deck && g.phase !== 'over' && g.phase !== 'win'
      const pts = blade.trail.slice(-POINTS), n = pts.length; for (const r of ribbons) {
        r.o.visible = n > 1 && g.time >= g.jam; if (!r.o.visible) continue
        for (let i = 0; i < POINTS; i++) { const j = Math.min(n - 1, i), a = pts[Math.max(0, j - 1)], c = pts[Math.min(n - 1, j + 1)], dx = (c.x - a.x) * field.w / 2, dy = (c.y - a.y) * field.h, l = Math.hypot(dx, dy) || 1, wide = r.width * (j / Math.max(1, n - 1)) ** .7 * (g.upgrades.filo ? 1.45 : 1) * .55, px = pts[j].x * field.w / 2, py = (pts[j].y - .5) * field.h; r.a.setXYZ(i * 2, px - dy / l * wide, py + dx / l * wide, 0); r.a.setXYZ(i * 2 + 1, px + dy / l * wide, py - dx / l * wide, 0) }
        r.a.needsUpdate = true; (r.o.material as THREE.MeshBasicMaterial).color.set(hot && r === ribbons[1] ? GOLD : r === ribbons[1] ? RED : (r.o.userData.c ??= `#${(r.o.material as THREE.MeshBasicMaterial).color.getHexString()}`) as string)
      }
      shake = Math.max(0, shake - dt * 3); punch = Math.max(0, punch - dt * 6); const jolt = reduced ? 0 : shake * shake * .5
      camera.position.set(Math.sin(now * 71) * jolt, Math.cos(now * 83) * jolt, EYE - (reduced ? 0 : Math.min(1, punch) * .28 + beat * .05))
      deck?.update(now, dt); renderer.render(scene, camera); measure(dt)
    },
    dispose() {
      gone = true; deck?.dispose(); el.removeEventListener('webglcontextlost', lost); faces.forEach(m => { m.map?.dispose(); m.dispose() }); bossMat.map?.dispose(); trash.forEach(o => o.dispose())
      scene.traverse(o => { if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh)) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()) })
      renderer.dispose(); renderer.forceContextLoss(); el.remove()
    },
  }
}
