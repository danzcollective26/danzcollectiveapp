import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { heldRadius, barsOf, beltAt, CASE, fall as wayDown, GROW, HAND_Y, landing, left, OVERFLOW, PIECES, radius, SHAKE_BLOWS, SHAKE_TIME, tiltAt, topOf, type Event, type Game, type Kind, type Level, type Twist } from './engine.ts'
import { ACID, COLORS, createPieces, drawIcons, INK, paint, PAPER, PINK } from './pieces3d.ts'
import { BOX_H, boxAt, effectOf, HEAVY, POST as POLE, toneOf, TONES } from './shots.ts'
import { SKINS, type Skin } from './skins.ts'
import { blades, placeArt, sky, spots, type Place } from './places.ts'
import { drawSticker, STICKERS } from './stickers.ts'
import { boards, boxSign, chevrons, dashes, flowerSticker, lidInside, lidOutside, links, metal, plate, pow, rays, smallSign, stripes, tape, wall } from './scenery.ts'

/**
 * LA MALETA in 3D: a flight case in front of a wall of torn posters. It only draws engine.ts; the rules never look here.
 * One warm light, no shadow maps: every shadow is a printed one, which looks the same on a slow phone.
 */
export type Insets = { top: number; bottom: number; left: number; right: number }
export type Stage = {
  /** One per level, then the junk and the fragile strip. */
  icons: string[]
  resize: (w: number, h: number, insets: Insets) => void
  render: (g: Game, dt: number, beat: number) => void
  effect: (e: Event) => void
  setSkin: (skin: Skin) => void
  /** Where the case is opened, and what its clock says. Without a place it is the violet one, in front of the posters. */
  setPlace: (place: Place | null, hour?: string) => void
  /** Paints a place ahead, so that going there does not stop the game. */
  prepare: (place: Place) => void
  /** The nine stickers of feats.ts, stuck on the front: 0 missing, 1 won, 2 golden. */
  setStickers: (won: readonly number[]) => void
  /** The case as it is now, cut out for the photo. */
  photo: () => HTMLCanvasElement | null
  /** Screen x to case x, and case point to screen. */
  toCase: (x: number) => number
  project: (x: number, y: number) => { x: number; y: number }
  dispose: () => void
}
const BALL_INKS = [PINK, '#2f7bff', '#ff6a1f', '#ffc82e', '#bfefff']
const JOIN = .08, MAX = 72, SCRAPS = 150, D = 1.75
const ease = (t: number) => 1 - (1 - t) ** 3, back = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

export function createStage(host: HTMLElement, options: { reduced: boolean; onLost: () => void }): Stage | null {
  let renderer: THREE.WebGLRenderer
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }) } catch { return null }
  const { reduced } = options, gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = /swiftshader|llvmpipe|software|softpipe/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''))
  // Without a GPU keep it fluid. ?maleta3d=full forces the full resolution for reference screenshots.
  const full = new URLSearchParams(location.search).get('maleta3d') === 'full', lite = software && !full
  // A slow phone gives up some sharpness, but never below 1.5: under that the stickers look smudged.
  const sharp = Math.min(window.devicePixelRatio || 1, 2), least = Math.min(sharp, 1.5)
  let ratio = lite ? .6 : sharp, slow = 0, pace = 1 / 60, before = 0, settled = false, since = 0
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1
  const el = renderer.domElement; el.className = 'maleta-canvas'; el.setAttribute('aria-hidden', 'true'); host.prepend(el)
  const lost = (e: globalThis.Event) => { e.preventDefault(); options.onLost() }; el.addEventListener('webglcontextlost', lost)
  const trash: { dispose: () => void }[] = [], keep = <T extends { dispose: () => void }>(o: T): T => { trash.push(o); return o }
  /** What is replaced while playing leaves memory at once: the list would keep its picture until the end. */
  const drop = (o?: { dispose: () => void } | null) => { if (!o) return; o.dispose(); const i = trash.indexOf(o); if (i >= 0) trash.splice(i, 1) }

  // --- What the shiny things reflect: a photo studio with dark gaps between the lights ---
  const studio = new THREE.Scene(); studio.background = new THREE.Color(0x5a5364)
  const panel = (color: number, power: number, at: [number, number, number], size: [number, number]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(...at); m.lookAt(0, 0, 0); studio.add(m) }
  panel(0xfff4e2, 5, [-4, 6, 8], [6, 3]); panel(0xffffff, 5, [5.5, 1, 8], [.8, 7]); panel(0xffffff, 3, [0, 9, 1], [9, 3]); panel(0xffc7e2, 2, [9, 0, 1], [2, 8]); panel(0xc7dcff, 2, [-9, 0, 1], [2, 8]); panel(0x120e16, 1, [1.5, -3, 9], [6, 3]); panel(0x120e16, 1, [0, 0, -9], [14, 12])
  const pmrem = new THREE.PMREMGenerator(renderer), env = keep(pmrem.fromScene(studio, .02)).texture; pmrem.dispose()
  studio.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } })

  const kit = createPieces(keep, env), icons = drawIcons(renderer, [...kit.levels, kit.junk, kit.glass, ...kit.balls, ...kit.effects]), scene = new THREE.Scene(); scene.background = new THREE.Color(INK)
  const camera = new THREE.PerspectiveCamera(22, 1, 1, 220), sun = new THREE.DirectionalLight(0xfff0da, 2.3); sun.position.set(-7, 11, 14); scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8f7fa8, 1.15))
  const plane = keep(new THREE.PlaneGeometry(1, 1)), add = <T extends THREE.Object3D>(o: T, at: [number, number, number], size: [number, number, number], parent: THREE.Object3D): T => { o.position.set(...at); o.scale.set(...size); parent.add(o); return o }
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, at: [number, number, number], size: [number, number, number], parent: THREE.Object3D) => add(new THREE.Mesh(geo, mat), at, size, parent)
  const printed = (map: THREE.Texture | null, o: THREE.MeshBasicMaterialParameters = {}) => kit.flat({ map: map && keep(map), transparent: true, depthWrite: o.transparent === false, ...o })

  // --- The place ---------------------------------------------------------
  const posters = wall(); posters.wrapS = THREE.RepeatWrapping; const wallMat = printed(posters, { transparent: false }), backdrop = mesh(plane, wallMat, [0, 8, -14], [1, 1, 1], scene)
  const floor = mesh(plane, printed(boards(), { transparent: false }), [0, -2, -1], [52, 26, 1], scene); floor.rotation.x = -Math.PI / 2
  const blob = keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 p; void main(){ p=position.xy*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 p; void main(){ float d=length(p); gl_FragColor=vec4(.04,.03,.05,.85*(1.-smoothstep(.45,1.,d))); }' }))
  const ground = mesh(plane, blob, [.5, -1.97, .4], [19, 9, 1], scene); ground.rotation.x = -Math.PI / 2

  // --- The flight case ---------------------------------------------------
  const flight = new THREE.Group(); scene.add(flight)
  const W = CASE.w, H = CASE.h, POST = .84, PX = W / 2 + .06 + POST / 2
  const steel = keep(metal()), laminate = kit.std({ color: 0x1d1823, roughness: .55, envMapIntensity: .5 }), alu = kit.std({ map: steel, metalness: .72, roughness: .36, envMapIntensity: 1.05 }), hollow = kit.std({ color: 0x0c090f, roughness: .8, envMapIntensity: .2 })
  const stock = new Map<THREE.Material, THREE.BufferGeometry[]>()
  /** Boxes are built at their real size, so every bevel is the same, and merged by material. */
  const rb = (mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, r = .06, rz = 0) => { const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)); g.rotateZ(rz); g.translate(x, y, z); if (!stock.has(mat)) stock.set(mat, []); stock.get(mat)!.push(g) }
  const rivet = (x: number, y: number, z: number, r = .085) => { const g = new THREE.SphereGeometry(r, 12, 8).toNonIndexed(); g.scale(1, 1, .6); g.translate(x, y, z); if (!stock.has(kit.chrome)) stock.set(kit.chrome, []); stock.get(kit.chrome)!.push(g) }
  for (const s of [-1, 1]) {
    rb(laminate, POST - .1, H + 1.9, D * 2, s * PX, H / 2 - .85, 0)
    // Aluminium profile with its groove, rivets and stamped corners.
    rb(alu, POST, H + 2.1, .3, s * PX, H / 2 - .85, D + .05, .07); rb(hollow, .13, H - 1.5, .06, s * (PX - .02), H / 2 - .1, D + .19, .03)
    for (let i = 0; i < 7; i++) rivet(s * (PX + .27), .95 + i * 1.72, D + .22)
    rb(alu, 1.5, .5, .2, s * (PX - .3), -1.7, D + .26, .1); rb(alu, .98, 2, .22, s * (PX + .03), -.95, D + .26, .1); rb(alu, 1.02, 1.25, .24, s * (PX + .03), H - .42, D + .24, .1)
    for (const [x, y] of [[.05, -.25], [.05, -1.62], [-.82, -1.7], [.05, H - .1], [.05, H - .78]]) rivet(s * (PX + x), y, D + .41, .11)
    // Butterfly latch, sunk in its dish.
    rb(alu, 1.36, 1.2, .1, s * 3.5, -.98, D + .22, .1); rb(hollow, 1.12, .96, .06, s * 3.5, -.98, D + .27, .16); rivet(s * 3.5, -.98, D + .42, .2)
  }
  rb(laminate, W + POST * 2, 1.8, .4, 0, -.98, D - .02); rb(alu, W + POST * 2, .24, .3, 0, -.12, D + .08, .06); rb(alu, W + POST * 2, .26, .3, 0, -1.84, D + .08, .06); rb(alu, W + POST * 2, .26, .5, 0, H + .06, -D - .3, .06)
  for (const [mat, list] of stock) flight.add(new THREE.Mesh(keep(mergeGeometries(list)), mat))
  stock.forEach(list => list.forEach(g => g.dispose()))
  mesh(plane, printed(plate()), [0, -.98, D + .24], [5.1, 1.03, 1], flight).rotation.z = -.012
  const petal = [printed(flowerSticker(ACID)), printed(flowerSticker(PINK))]; mesh(plane, petal[0], [PX - .02, 2.3, D + .24], [.92, .92, 1], flight).rotation.z = .3; const bloom = mesh(plane, petal[1], [-PX + .05, 8.6, D + .24], [.84, .84, 1], flight); bloom.rotation.z = -.2
  // The handles of the latches are apart, because they turn when the case shuts.
  const handleGeo = keep(new RoundedBoxGeometry(.94, .3, .16, 2, .07)), handles = [-1, 1].map(s => { const o = mesh(handleGeo, kit.chrome, [s * 3.5, -.98, D + .33], [1, 1, 1], flight); o.rotation.z = s * .62; return o })
  // Foam: calm violet with shallow diagonal grooves and a printed vignette. It must never be the first thing you see.
  const tint = { value: new THREE.Color() }, foam = (w: number, h: number, wall = 1) => keep(new THREE.ShaderMaterial({
    uniforms: { size: { value: new THREE.Vector2(w, h) }, glow: { value: new THREE.Color(0, 0, 0) }, tint, wall: { value: wall }, art: { value: null as THREE.Texture | null }, drawn: { value: 0 } },
    vertexShader: 'varying vec2 p; uniform vec2 size; void main(){ p=uv*size; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 p; uniform vec2 size; uniform vec3 glow, tint; uniform float wall, drawn; uniform sampler2D art;
      void main(){ vec3 c=mix(tint,texture2D(art,p/size).rgb,drawn); float s=abs(fract((p.x+p.y)*.62)-.5), w=fwidth(p.x+p.y)*.62;
        c*=mix(.86,1.,smoothstep(.03,.05+w,s)); c*=1.+.05*smoothstep(.12,.06,abs(s-.12));
        float e=min(min(p.x,size.x-p.x),p.y*.9), shade=1.-smoothstep(0.,2.6,e), top=1.-smoothstep(0.,2.2,size.y-p.y);
        vec2 q=mat2(.7071,-.7071,.7071,.7071)*p*3.1; float dot_=length(fract(q)-.5), ink=clamp(shade*.85+top*.35,0.,1.)*.62;
        c=mix(c,c*.62,(1.-smoothstep(ink-w*2.,ink+w*2.,dot_))*step(.05,ink)); c*=mix(1.,.72,shade*shade); c*=mix(.62,1.,wall);
        gl_FragColor=vec4(c+glow,1.); }`,
  }))
  const backFoam = foam(W, H), sideFoam = foam(D * 2, H, 0), lowFoam = foam(W, D * 2, .25)
  mesh(plane, backFoam, [0, H / 2, -D], [W, H, 1], flight); for (const s of [-1, 1]) mesh(plane, sideFoam, [s * W / 2, H / 2, 0], [D * 2, H, 1], flight).rotation.y = -s * Math.PI / 2; mesh(plane, lowFoam, [0, 0, 0], [W, D * 2, 1], flight).rotation.x = -Math.PI / 2
  // The lid, open behind. It flaps with MENEO, sags when the case is about to give up and tries to close at the end.
  const OPEN = -.4, lid = new THREE.Group(); lid.position.set(0, H + .2, -D - .3); lid.rotation.x = OPEN; flight.add(lid)
  { const parts: [THREE.Material, THREE.BufferGeometry[]][] = [[laminate, []], [alu, []]], LW = W + POST * 2, bar = (k: number, w: number, h: number, d: number, x: number, y: number, z: number) => { const g = new RoundedBoxGeometry(w, h, d, 2, .06); g.translate(x, y, z); parts[k][1].push(g) }
    bar(0, LW, 5.5, .5, 0, 2.75, -.34); for (const s of [-1, 1]) { bar(1, .5, 5.6, .7, s * (LW / 2 - .2), 2.8, -.24); bar(1, 1.3, 1.1, .74, s * (LW / 2 - .5), 5.15, -.22) } bar(1, LW, .4, .7, 0, 5.5, -.24)
    for (const [mat, list] of parts) { lid.add(new THREE.Mesh(keep(mergeGeometries(list)), mat)); list.forEach(g => g.dispose()) } }
  let lining = lidInside(...SKINS[0].lid), lined = SKINS[0]; const liningMat = printed(lining, { transparent: false }); mesh(plane, liningMat, [0, 2.7, -.07], [W + .9, 5.3, 1], lid)
  // Shut, the lid hangs in front of the case and covers it whole: it slides forward and grows on the way, when it is too fast to see.
  const SHUT = Math.PI, LONG = (H + .55) / 5.7, cover = mesh(plane, printed(lidOutside(), { transparent: false }), [0, 2.72, -.605], [W + .9, 4.75, 1], lid); cover.rotation.x = Math.PI
  // The tape says how high you can pack; the striped one takes over when it is about to go wrong.
  const limit = mesh(plane, printed(tape(), { transparent: false }), [0, H - .02, -D + .03], [W, .62, 1], flight)
  // What turns in each place: the fan, the lights of the floor, the rays of the sun.
  const wheels = { blades: keep(blades()), lights: keep(spots()), rays: keep(rays()) }, wheelMat = printed(null, { map: wheels.rays }), wheel = mesh(plane, wheelMat, [0, H / 2, -D + .015], [W, H, 1], flight); wheel.visible = false; let swing = 0, clouds: THREE.Texture | null = null
  // The picture turns inside a sheet as big as the back of the case, so nothing is ever painted outside it.
  const turnTo = (a: number, t: NonNullable<Place['turn']>) => { const c = Math.cos(a) / t.size, s = Math.sin(a) / t.size; wheelMat.map!.matrix.set(c * W, s * H, .5 - c * t.x - s * t.y, -s * W, c * H, .5 + s * t.x - c * t.y, 0, 0, 1) }
  for (const t of Object.values(wheels)) t.matrixAutoUpdate = false
  const hazardTex = stripes(); hazardTex.wrapS = THREE.RepeatWrapping; hazardTex.repeat.x = 14; const hazard = printed(hazardTex, { opacity: 0 }), hazardStrip = mesh(plane, hazard, [0, H - .02, -D + .05], [W, .62, 1], flight)
  // A lower roof is seen: everything over the tape is in the dark, and the tape hangs from two chains.
  const roof = new THREE.Group(), shadeOver = mesh(plane, kit.flat({ color: INK, transparent: true, opacity: .62, depthWrite: false }), [0, 0, -D + .02], [W, 1, 1], roof), chains = [-1, 1].map(s => mesh(plane, printed(links(), { depthWrite: false }), [s * 3.6, 0, -D + .04], [.34, 1, 1], roof)); roof.visible = false; flight.add(roof); let topNow = H
  const setTop = (top: number) => { topNow = top; limit.position.y = hazardStrip.position.y = top - .02; const tall = H - top; roof.visible = tall > .1; if (tall > .1) { shadeOver.scale.y = tall; for (const o of [shadeOver, ...chains]) o.position.y = top + tall / 2; for (const o of chains) { o.scale.y = tall; const map = (o.material as THREE.MeshBasicMaterial).map!; map.wrapT = THREE.RepeatWrapping; map.repeat.y = Math.max(1, Math.round(tall / .5)); map.needsUpdate = true } } }

  // Foam that makes the case narrower in some gigs of LA GIRA.
  const padMat = kit.std({ color: 0x2a1450, roughness: .9, envMapIntensity: .2 }), padEdge = kit.flat({ color: ACID }), padInk = kit.flat({ color: INK }), pads = [-1, 1].map(side => {
    const box = mesh(keep(new THREE.BoxGeometry(1, 1, 1)), padMat, [0, H / 2, 0], [1, H, D * 2 - .1], flight), rim = mesh(box.geometry, padInk, [0, H / 2, 0], [.2, H, D * 2], flight), edge = mesh(box.geometry, padEdge, [0, H / 2, 0], [.09, H - .1, D * 2 + .04], flight); return { side, box, rim, edge }
  })
  const setPad = (pad: number) => { for (const { side, box, rim, edge } of pads) { box.visible = rim.visible = edge.visible = pad > 0; const w = Math.max(.01, pad - .12); box.scale.x = w; box.position.x = side * (W / 2 - w / 2); rim.position.x = side * (W / 2 - pad + .1); edge.position.x = side * (W / 2 - pad + .1) } }
  setPad(0)

  // What the mode with obstacles puts inside: pink pins and bars with the same ink and paper edge as the pieces, a belt and a spirit level.
  const twistBox = new THREE.Group(), barInk = kit.flat({ color: INK }), barPaper = kit.flat({ color: PAPER }), barSide = kit.flat({ color: '#8a1256' }), barBody = kit.std({ color: PINK, roughness: .32, envMapIntensity: .9 }), moveBody = kit.std({ color: '#2f7bff', roughness: .32, envMapIntensity: .9 }), moveSide = kit.flat({ color: '#143a86' }), track = kit.flat({ color: PAPER, transparent: true, opacity: .34, depthWrite: false }), arrow = kit.flat({ color: PAPER }), headGeo = keep(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-.5, -.8), new THREE.Vector2(.7, 0), new THREE.Vector2(-.5, .8)]))), kickBody = kit.std({ color: '#ffc82e', roughness: .3, envMapIntensity: .9 }), capGeo = keep(new THREE.CylinderGeometry(1, 1, 1, 28).rotateX(Math.PI / 2)), boxGeo = keep(new THREE.BoxGeometry(1, 1, 1)), starGeo = keep(new THREE.ExtrudeGeometry(new THREE.Shape(Array.from({ length: 20 }, (_, i) => new THREE.Vector2(Math.cos(i * Math.PI / 10), Math.sin(i * Math.PI / 10)).multiplyScalar(i % 2 ? .8 : 1.12))), { depth: 1.1, bevelEnabled: false }).translate(0, 0, -.55)); flight.add(twistBox)
  let twistNow: Twist | null = null, bars: THREE.Group[] = [], beltRun = 0, leaning = 0
  const arrowTex = keep(chevrons()); arrowTex.wrapS = THREE.RepeatWrapping; arrowTex.repeat.x = 9
  const beltMat = kit.flat({ map: arrowTex }), belt = new THREE.Group(); mesh(plane, beltMat, [0, .02, 0], [W, D * 2, 1], belt).rotation.x = -Math.PI / 2; mesh(plane, beltMat, [0, -.12, D + .27], [W + .2, .62, 1], belt); for (const s of [-1, 1]) mesh(capGeo, alu, [s * (W / 2 + .1), -.12, D + .2], [.4, .4, .34], belt); belt.visible = false; flight.add(belt)
  const level = new THREE.Group(); mesh(boxGeo, barInk, [0, 0, -.06], [4.5, .92, .1], level); mesh(boxGeo, barPaper, [0, 0, -.03], [4.3, .72, .1], level); mesh(boxGeo, kit.flat({ color: '#4d2794' }), [0, 0, 0], [4, .46, .1], level); for (const s of [-1, 1]) mesh(boxGeo, barPaper, [s * .52, 0, .02], [.07, .46, .1], level); const bubble = mesh(capGeo, kit.flat({ color: ACID }), [0, 0, .06], [.42, .18, .08], level); level.position.set(0, -.98, D + .46); level.visible = false; flight.add(level)
  const setTwist = (twist: Twist | null) => {
    twistNow = twist; twistBox.clear(); beltRun = 0; belt.visible = Boolean(twist?.belt); level.visible = Boolean(twist?.tilt)
    bars = (twist?.bars ?? []).map(b => {
      const o = new THREE.Group(), long = Math.hypot(b.x2 - b.x1, b.y2 - b.y1), deep = 1.1, lively = Boolean(b.move || b.spin), side = lively ? moveSide : barSide
      // Nested shapes, each one a little closer: dark sides, ink edge, paper inside it and the pink body on top.
      for (const [r, mat, z, d] of [[b.r, side, 0, deep], [b.r, barInk, deep / 2 - .01, .06], [b.r - .06, barPaper, .04, deep], [b.r - .11, b.kick ? kickBody : lively ? moveBody : barBody, .07, deep]] as const) { for (const s of long > 0 ? [-1, 1] : [0]) mesh(capGeo, mat, [s * long / 2, 0, z], [r, r, d], o); if (long > 0) mesh(boxGeo, mat, [0, 0, z], [long, r * 2, d], o) }
      // A trampoline is a spiky star with a pink heart: round and yellow it looked like one more golden ball.
      if (b.kick) { o.clear(); for (const [r, mat, z] of [[1.36, barSide, -.1], [1.34, barInk, .02], [1.16, barPaper, .1], [1, kickBody, .16]] as const) mesh(starGeo, mat, [0, 0, z], [b.r * r, b.r * r, 1], o); mesh(capGeo, barInk, [0, 0, .24], [b.r * .56, b.r * .56, deep], o); mesh(capGeo, barBody, [0, 0, .28], [b.r * .42, b.r * .42, deep], o) }
      // What moves is blue, points where it goes and has its way drawn behind.
      if (b.move && !b.kick) {
        const { x, y } = b.move, a = Math.atan2(y, x), far = Math.hypot(x, y), cx = (b.x1 + b.x2) / 2 - W / 2, cy = (b.y1 + b.y2) / 2, k = Math.min(b.r * .55, .2)
        for (const s of [-1, 1]) { const head = mesh(headGeo, arrow, [Math.cos(a) * s * Math.max(k * 1.1, Math.abs(Math.cos(a)) * long / 2), Math.sin(a) * s * k * 1.1, deep / 2 + .1], [k, k * .8, 1], o); head.rotation.z = a + (s < 0 ? Math.PI : 0) }
        const line = mesh(boxGeo, track, [cx, cy, -D + .1], [far * 2 + Math.abs(Math.cos(a)) * long, .12, .02], twistBox); line.rotation.z = a; for (const s of [-1, 1]) { const end = (far + Math.abs(Math.cos(a)) * long / 2) * s, stop = mesh(boxGeo, track, [cx + Math.cos(a) * end, cy + Math.sin(a) * end, -D + .1], [.12, .6, .02], twistBox); stop.rotation.z = a }
      }
      if (b.spin) mesh(capGeo, kit.chrome, [0, 0, .12], [b.r * .62, b.r * .62, deep], o)
      twistBox.add(o); return o
    })
  }
  // LA BOLA: an open box to land in, and stripes on the rest of the floor, where a ball is lost.
  const goalBox = new THREE.Group(), loseTex = keep(stripes()); loseTex.wrapS = THREE.RepeatWrapping; loseTex.repeat.x = 11
  const lose = mesh(plane, kit.flat({ map: loseTex, color: '#ff4a6e' }), [0, .05, D - .02], [W, .3, 1], flight); goalBox.visible = lose.visible = false; flight.add(goalBox)
  const signMat = printed(boxSign()), boxFront = mesh(boxGeo, barInk, [0, BOX_H / 2, .98], [1, BOX_H, .08], goalBox), boxFace = mesh(boxGeo, kit.flat({ color: ACID }), [0, BOX_H / 2, 1.02], [1, BOX_H - .14, .08], goalBox), boxBack = mesh(boxGeo, kit.flat({ color: '#4c5a08' }), [0, BOX_H / 2, -.9], [1, BOX_H, .08], goalBox)
  mesh(plane, signMat, [0, BOX_H / 2, 1.07], [1.5, .75, 1], goalBox); const poles = [-1, 1].map(() => mesh(boxGeo, barInk, [0, BOX_H / 2, 0], [POLE * 2, BOX_H, 1.9], goalBox))
  let boxWide = 0
  const setBox = (wide: number) => { boxWide = wide; goalBox.visible = lose.visible = wide > 0; boxFront.scale.x = boxBack.scale.x = wide + POLE * 2; boxFace.scale.x = wide + POLE * 2 - .14; poles.forEach((o, i) => { o.position.x = (i ? 1 : -1) * wide / 2 }) }
  // The shader of the foam writes screen colours as they are, so its tint is not converted.
  const setSkin = (skin: Skin) => { laminate.color.set(skin.body); alu.color.set(skin.metal); padMat.color.set(skin.pad); dress(skin) }
  // The outside is the case you chose; the inside and the wall behind belong to the place.
  let here: Place | null = null, hourNow = '06:00', art: THREE.Texture | null = null, inside = ''
  const dress = (skin: Skin) => {
    lined = skin; tint.value.setStyle(here?.foam ?? skin.foam, THREE.LinearSRGBColorSpace); const lid = skin.id === 'serie' && here ? here.lid : skin.lid, name = lid.join() + hourNow
    if (name !== inside) { inside = name; const next = keep(lidInside(...lid, hourNow)); next.offset.copy(lining.offset); drop(lining); liningMat.map = lining = next }
  }
  const wallTint = new THREE.Color(1, 1, 1); let ahead: { place: Place; art: THREE.Texture } | null = null
  const prepare = (place: Place) => { if (place === here || ahead?.place === place) return; drop(ahead?.art); ahead = { place, art: keep(placeArt(place)) }; renderer.initTexture(ahead.art) }
  const setPlace = (place: Place | null, hour = '06:00') => {
    hourNow = hour; if (place !== here) {
      here = place; drop(art); if (place && ahead?.place === place) { art = ahead.art; ahead = null } else art = place ? keep(placeArt(place)) : null; backFoam.uniforms.art.value = art; backFoam.uniforms.drawn.value = art ? 1 : 0; wallTint.set(place?.wall ?? '#ffffff'); if (place) wallTint.multiplyScalar(1.5)
      const t = place?.turn; wheel.visible = Boolean(t); swing = 0
      if (t) { wheelMat.map = wheels[t.kind]; wheelMat.color.set(t.color); wheelMat.opacity = t.opacity; wheelMat.blending = t.kind === 'blades' ? THREE.NormalBlending : THREE.AdditiveBlending; drop(clouds); clouds = place && sky(place); if (clouds) keep(clouds); wheelMat.alphaMap = clouds; wheelMat.needsUpdate = true; turnTo(0, t) }
    }
    dress(lined)
  }
  setSkin(SKINS[0])
  // Stickers on the two posts of the case.
  const stuck = STICKERS.map((_, i) => { const o = mesh(plane, printed(null), [(i % 2 ? 1 : -1) * (PX + (i % 4 < 2 ? .03 : -.05)), 9.9 - Math.floor(i / 2) * 1.62 - i % 2 * .5, D + .235], [1.16, 1.16, 1], flight); o.rotation.z = [.16, -.2, -.12, .14, .22, -.1, -.16, .18, .1][i]; o.visible = false; return o })
  const setStickers = (won: readonly number[]) => { bloom.visible = !(won[0] || won[2]); stuck.forEach((o, i) => { const n = won[i] ?? 0, mat = o.material as THREE.MeshBasicMaterial; o.visible = n > 0; if (n && o.userData.n !== n) { o.userData.n = n; drop(mat.map); mat.map = keep(paint(256, 256, g => drawSticker(g, i, n > 1))); mat.needsUpdate = true } }) }
  // LA BOLA with two boxes: the small one is golden, stands still and raises the ball one colour.
  const small = new THREE.Group(); small.visible = false; flight.add(small)
  const smallFront = mesh(boxGeo, barInk, [0, BOX_H / 2, .98], [1, BOX_H, .08], small), smallFace = mesh(boxGeo, kit.flat({ color: '#ffc82e' }), [0, BOX_H / 2, 1.02], [1, BOX_H - .14, .08], small), smallBack = mesh(boxGeo, kit.flat({ color: '#7a4c08' }), [0, BOX_H / 2, -.9], [1, BOX_H, .08], small), smallPoles = [-1, 1].map(() => mesh(boxGeo, barInk, [0, BOX_H / 2, 0], [POLE * 2, BOX_H, 1.9], small)); mesh(plane, printed(smallSign()), [0, BOX_H / 2, 1.07], [1.42, .88, 1], small)
  let smallWide = 0
  const setSmall = (wide: number) => { smallWide = wide; small.visible = wide > 0; if (!wide) return; smallFront.scale.x = smallBack.scale.x = wide + POLE * 2; smallFace.scale.x = wide + POLE * 2 - .14; smallPoles.forEach((o, i) => { o.position.x = (i ? 1 : -1) * wide / 2 }) }

  // --- Pieces: one instanced mesh per part ---------------------------------
  const pieces = new THREE.Group(); flight.add(pieces)
  const instanced = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, parent: THREE.Object3D) => { const o = new THREE.InstancedMesh(geo, mat, n); o.count = 0; o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(o); return keep(o) }
  const JUNK = 7, GLASS = 8, BALLS = 9, EFFECTS = 14, sets = [...kit.levels, kit.junk, kit.glass, ...kit.balls, ...kit.effects]
  const drawn = sets.map(parts => parts.map(p => instanced(p.geo, p.mat, MAX, pieces)))
  const shade = keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 p; void main(){ p=position.xy*2.5; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 p; void main(){ gl_FragColor=vec4(.09,.03,.17,.62*(1.-smoothstep(.86,1.12,length(p)))); }' })), shadows = instanced(plane, shade, MAX * 2, flight)
  const m = new THREE.Matrix4(), n = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), c3 = new THREE.Color(), tmp = new THREE.Matrix4(), up = new THREE.Matrix4()
  const counts = sets.map(() => 0); let shadeCount = 0
  drawn[GLASS].forEach(o => { o.renderOrder = 3 })
  type Pose = { x: number; y: number; z?: number; a: number; r: number; flat?: number; tall?: number; pump?: number; blink?: number; wink?: number; scared?: boolean; /** Leans to one side, only Yeppo. */ lean?: number; look?: [number, number]; shadow?: boolean }
  function put(level: number, id: number, o: Pose) {
    const i = counts[level]; if (i >= MAX) return
    counts[level]++; const { x, y, z = 0, a, r, pump = 0 } = o, k = (o.flat ?? 0) - (o.tall ?? 0)
    s3.set(r * (1 + k), r * (1 - k), r); v.set(x, y, z)
    // Squash follows the ground, not the spin of the piece.
    const pose = (turn: number, into: THREE.Matrix4) => { e.set(((id * 37) % 7 - 3) * .012, ((id * 53) % 9 - 4) * .016, turn, 'YXZ'); q.setFromEuler(e); into.makeRotationFromQuaternion(q); n.makeScale(s3.x, s3.y, s3.z); into.premultiply(n); into.setPosition(v) }
    pose(a, m); if (level === 6) pose(Math.sin(a) * .22 + (o.lean ?? 0), up); else if (level >= BALLS) pose(0, up)
    sets[level].forEach((part, j) => {
      n.copy(part.face ? up : m); if (part.face && o.look) n.multiply(tmp.makeTranslation(o.look[0] * .035, o.look[1] * .035, 0))
      if (part.pump) n.multiply(tmp.makeScale(1 + pump * .07, 1 + pump * .07, 1 + pump * .3))
      if (part.at) n.multiply(part.at)
      if (part.only === 'left' || part.only === 'right') { const b = clamp(1 - Math.max(o.blink ?? 0, part.only === 'right' ? o.wink ?? 0 : 0), .12); n.multiply(tmp.makeScale(1, o.scared ? 1.25 : b, 1)) } else if (part.only) { const live = (part.only === 'scared') === Boolean(o.scared); if (!live) n.multiply(tmp.makeScale(0, 0, 0)) }
      drawn[level][j].setMatrixAt(i, n)
    })
    if (o.shadow !== false) { n.makeScale(r * 2.5, r * 2.5, 1); n.setPosition(x + .1 + r * .07, y - .12 - r * .09, -D + .035); shadows.setMatrixAt(shadeCount++, n) }
  }

  const ball = (code: number, id: number, o: Pose) => { put(BALLS + toneOf(code), id, o); const effect = effectOf(code); if (effect) put(EFFECTS + (effect === HEAVY ? 0 : 1), id, { ...o, shadow: false }) }
  const wear = (kind: Kind, level: Level, id: number, o: Pose) => { put(kind === 'junk' ? JUNK : level, id, o); if (kind === 'glass') put(GLASS, 0, { ...o, a: level === 6 ? 0 : o.a, shadow: false }) }

  // --- Aim, scraps of paper, bursts ----------------------------------------
  const dashTex = dashes(); dashTex.wrapT = THREE.RepeatWrapping
  const guide = mesh(plane, printed(dashTex, { opacity: .85, color: PAPER }), [0, 0, -D + .3], [.13, 1, 1], flight); guide.renderOrder = 2
  // When something moves inside, the way down is not straight: dots along it.
  const DOTS = 40, dotGeo = keep(new THREE.CircleGeometry(1, 14)), dotInk = instanced(dotGeo, kit.flat({ color: INK }), DOTS, flight), dotPaper = instanced(dotGeo, kit.flat({ color: PAPER }), DOTS, flight)
  const over = { depthTest: false, depthWrite: false } as const, ghostRings = PIECES.map(p => keep(new THREE.RingGeometry(1 - .09 / p.r, 1, 56))), ghostRing = mesh(ghostRings[0], kit.flat({ transparent: true, depthWrite: false }), [0, 0, .75], [1, 1, 1], flight), ghostFill = mesh(keep(new THREE.CircleGeometry(.95, 48)), kit.flat({ transparent: true, opacity: .28, depthWrite: false }), [0, 0, .74], [1, 1, 1], flight)
  // Outline for the twin that would join, and the countdown of the piece that sticks out.
  const twin = mesh(keep(new THREE.RingGeometry(1.03, 1.13, 56)), kit.flat({ color: ACID, transparent: true, ...over }), [0, 0, .4], [1, 1, 1], flight); twin.renderOrder = 6
  const clock = keep(new THREE.ShaderMaterial({ transparent: true, ...over, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 p; uniform float k; void main(){ float a=fract(atan(p.x,p.y)/6.28318+1.); gl_FragColor=a<k?vec4(1.,.18,.24,1.):vec4(.96,.91,.82,.9); }' })), countdown = mesh(keep(new THREE.RingGeometry(1.02, 1.16, 64)), clock, [0, 0, .5], [1, 1, 1], flight); countdown.renderOrder = 7
  const scrapMesh = instanced(plane, kit.flat({ side: THREE.DoubleSide }), SCRAPS, flight), scraps = Array.from({ length: SCRAPS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, w: 0, s: 0, t: 0 })); let sNext = 0
  scrapMesh.setColorAt(0, c3.set(PAPER))
  const burst = (x: number, y: number, r: number, count: number, color: string, power: number) => {
    for (let i = 0; i < (reduced ? 0 : count); i++) {
      const k = sNext++ % SCRAPS, a = Math.random() * Math.PI * 2, w = power * (.45 + Math.random() * .75)
      scraps[k] = { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, z: 1.2 + Math.random() * .6, vx: Math.cos(a) * w, vy: Math.sin(a) * w + 3, vz: Math.random() * 2, a, w: (Math.random() - .5) * 22, s: .13 + Math.random() * .2, t: .4 + Math.random() * .35 }
      scrapMesh.setColorAt(k, c3.set(i % 4 === 0 ? PAPER : i % 4 === 1 ? INK : color))
    }
    if (scrapMesh.instanceColor) scrapMesh.instanceColor.needsUpdate = true
  }
  const powTex = keep(pow()), pows = Array.from({ length: 5 }, () => ({ o: mesh(plane, printed(null, { map: powTex, depthWrite: false }), [0, 0, -1.2], [1, 1, 1], flight), t: 1, r: 1 })); let pNext = 0
  const boom = (x: number, y: number, r: number, color: string) => { const k = pows[pNext++ % pows.length]; k.t = 0; k.r = r; k.o.position.set(x, y, -D + .1 + pNext % 5 * .01); k.o.rotation.z = Math.random() * 3; (k.o.material as THREE.MeshBasicMaterial).color.set(color) }
  const sunburst = mesh(plane, printed(rays(), { color: PINK, opacity: 0, depthWrite: false }), [0, 0, -D + .06], [11, 11, 1], flight)

  // The moment of Yeppo: everything goes dark except a ring of light around them.
  const veilMat = keep(new THREE.ShaderMaterial({ transparent: true, ...over, uniforms: { k: { value: 0 }, at: { value: new THREE.Vector2() }, r: { value: 3.6 } }, vertexShader: 'varying vec2 p; void main(){ p=(modelMatrix*vec4(position,1.)).xy; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 p; uniform vec2 at; uniform float k, r; void main(){ float d=length(p-at), w=fwidth(d); gl_FragColor=vec4(.05,.03,.08,k*.8*smoothstep(r-w,r+w,d)); }' })), veil = mesh(plane, veilMat, [0, H / 2, 2.4], [90, 90, 1], scene); veil.renderOrder = 8; veil.visible = false
  let time = 0, jolt = 0, held = 0, heldX = 0, heldLevel: Level = 0, w = 1, h = 1, unit = 30, party = 0, overAt = 0, wonAt = 0, padNow = 0, alarm = 0, kickAt = 0, knock = 0, knockAt = 0, clack = 0, winker = 0, winkAt = 9, spotAt = 9, burstX = 0, burstY = 0, hop: { x: number; tone: number; t: number } | null = null
  const last = new Map<number, { level: Level; x: number; y: number; a: number }>(), kicks = new Map<number, number>(), hits = new Map<number, { peak: number; was: number }>(), births = new Map<number, number>()
  const joins: { level: Level; x: number; y: number }[] = [], pulls: { level: Level; x: number; y: number; a: number; tx: number; ty: number; t: number }[] = [], dancers: { x: number; y: number; side: number; t: number }[] = [], flung: { x: number; y: number; side: number; t: number; /** A small piece thrown out by the MENEO; without it, junk. */ level?: Level }[] = []
  const forget = (level: Level, x: number, y: number) => { const near = [...last].filter(([, o]) => o.level === level).sort(([, a], [, b]) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (near) last.delete(near[0]) }
  // Yeppo is alive: they follow what falls, jump for joy when something big joins and fall asleep when nothing happens.
  let cheer = 0, lastDrop = 0, calm = 0
  const span = { left: -W / 2 - 1.25, right: W / 2 + 1.25, bottom: -2.1, top: HAND_Y + 1.5 }
  // Everything that will appear later is prepared now: the first blow of the night must not stop the picture.
  renderer.compile(scene, camera); for (const t of [powTex, ...Object.values(wheels)]) renderer.initTexture(t)
  let game: Game | null = null, posing = false
  const stage: Stage = {
    icons,
    resize(width, height, inset) {
      w = Math.max(1, width); h = Math.max(1, height); renderer.setPixelRatio(ratio); renderer.setSize(w, h)
      const bw = Math.max(60, w - inset.left - inset.right), bh = Math.max(60, h - inset.top - inset.bottom); unit = Math.min(bw / (span.right - span.left), bh / (span.top - span.bottom))
      const cy = (span.top + span.bottom) / 2, tan = Math.tan(camera.fov * Math.PI / 360), dist = h / unit / 2 / tan
      camera.aspect = w / h; camera.position.set(0, cy + dist * .12, dist); camera.lookAt(0, cy, 0)
      // Slide the picture so the case sits between the panels, not in the middle of the screen.
      camera.setViewOffset(w, h, -(inset.left - inset.right) / 2, -(inset.top - inset.bottom) / 2 + (bh - unit * (span.top - span.bottom)) * -.12, w, h); camera.updateProjectionMatrix()
      // The posters keep their size and repeat sideways on a wide screen.
      const wide = camera.aspect > 1.15, zoom = wide ? .7 : 1, need = 2.4 * (dist + 14) * tan * Math.max(camera.aspect, .5), high = 32; lining.offset.y = wide ? .2 : 0; backdrop.scale.set(need, high, 1); backdrop.position.y = high / 2 - 3.4; posters.repeat.set(need / high * 1.5 * zoom, zoom); posters.offset.y = wide ? .12 : 0; posters.offset.x = .5 - posters.repeat.x / 2
    },
    render(g, dt, beat) {
      time += dt; kit.time.value = reduced ? 0 : time; if (!lite && !full && dt > 0 && !settled) {
        pace += (dt - pace) * .03; slow = slow * .97 + (dt > .024 ? 1 : 0) * .03; since++; const resize = (to: number) => { ratio = to; slow = since = 0; renderer.setPixelRatio(ratio); renderer.setSize(w, h) }
        // A phone that saves battery draws thirty times a second whatever it is given: if less sharpness did not help, it gets it back.
        if (before && since > 120) { if (pace > before * .9) { settled = true; resize(sharp) } before = 0 }
        else if (slow > .6 && !before && ratio > least) { before = pace; resize(Math.max(least, ratio - .25)) }
      }
      if (reduced) beat = 0
      game = g; const top = topOf(g); if (top !== topNow) setTop(top)
      jolt = Math.max(0, jolt - dt * 5); party = Math.max(0, party - dt); counts.fill(0); shadeCount = 0
      const ended = g.phase === 'over'; overAt = ended ? overAt + dt : 0; const won = g.phase === 'won'; wonAt = won ? wonAt + dt : 0; if (padNow !== g.pad) { padNow = g.pad; setPad(padNow) }
      const twist = g.twist, age = g.time - g.twistAt; if (twist !== twistNow) setTwist(twist)
      if (twist?.bars) { const grown = Math.max(.01, Math.min(1, age / GROW)); barsOf(g).forEach((at, i) => { bars[i].position.set(at.cx - W / 2, at.cy, 0); bars[i].rotation.z = Math.atan2(at.y2 - at.y1, at.x2 - at.x1); bars[i].scale.set(at.x1 === at.x2 && at.y1 === at.y2 ? grown : 1, grown, grown) }) }
      const plus = g.shots?.plus?.w ?? 0; if (plus !== smallWide) setSmall(plus); if (plus) small.position.x = g.shots!.plus!.x - W / 2; limit.visible = !g.shots
      const wide = g.shots?.box.w ?? 0; if (wide !== boxWide) setBox(wide); if (wide) goalBox.position.x = boxAt(g) - W / 2
      // What the box holds peeps over its front.
      const kept = [...g.shots?.inside ?? []].sort((a, b) => b - a), room = kept.reduce((sum, t) => sum + TONES[t].size * 2, 0), fit = Math.min(1, (wide - .1) / Math.max(.1, room)); let along = -room * fit / 2; for (const t of kept) { const r = TONES[t].size * fit; along += r; put(BALLS + t, 40 + t, { x: goalBox.position.x + along, y: BOX_H - .02, z: 0, a: 0, r, shadow: false }); along += r }
      // A ball raised in the small box jumps to the big one, where they are all counted.
      if (hop) { hop.t += dt / .45; if (hop.t >= 1 || reduced || !wide) hop = null; else put(BALLS + hop.tone, 60, { x: hop.x + (goalBox.position.x - hop.x) * hop.t, y: BOX_H + Math.sin(hop.t * Math.PI) * 2.4, z: 1.6, a: 0, r: TONES[hop.tone].size, shadow: false }) }
      beltRun += beltAt(twist?.belt, age) * dt; arrowTex.offset.x = -beltRun / W * arrowTex.repeat.x % 1
      const lean = twist?.tilt ? tiltAt(twist.tilt, age) / twist.tilt.power : 0; leaning = twist?.tilt ? lean : leaning * Math.exp(-dt * 6); bubble.position.x = -lean * 1.5
      // Who joined whom: the engine only keeps the result, so the parents are drawn from where they were last seen.
      const alive = new Set(g.pieces.map(p => p.id))
      for (const j of joins.splice(0)) {
        const child = j.level < 6 && !reduced ? g.pieces.filter(p => p.level === j.level + 1 && p.kind === 'plain').sort((a, b) => a.age - b.age || Math.hypot(a.x - W / 2 - j.x, a.y - j.y) - Math.hypot(b.x - W / 2 - j.x, b.y - j.y))[0] : undefined; if (child) births.set(child.id, 0)
        ;[...last].filter(([id, o]) => !alive.has(id) && o.level === j.level).sort(([, a], [, b]) => Math.hypot(a.x - j.x, a.y - j.y) - Math.hypot(b.x - j.x, b.y - j.y)).slice(0, 2).forEach(([id, o], i) => { last.delete(id); if (j.level === 6) dancers.push({ x: o.x, y: o.y, side: i ? 1 : -1, t: 0 }); else pulls.push({ ...o, tx: j.x, ty: j.y, t: 0 }) })
      }
      // The engine names the newest Yeppo only through its age.
      if (winker < 0) winker = g.pieces.filter(p => p.level === 6).sort((a, b) => a.age - b.age)[0]?.id ?? 0
      if (g.drops !== lastDrop) { lastDrop = g.drops; calm = 0 } else calm += dt; cheer = Math.max(0, cheer - dt / 1.1); const falling = g.pieces.at(-1), prey = falling && falling.age < 1.1 && falling.level < 6 ? { x: falling.x, y: falling.y } : { x: g.handX, y: HAND_Y }, asleep = !reduced && g.phase === 'playing' ? clamp((calm - 7) / 1.2) : 0
      last.clear(); let highest = 0, worst: Game['pieces'][number] | null = null
      const bent = !posing && Boolean(g.twist?.tilt || g.twist?.bars?.some(b => b.move || b.spin)) ? wayDown(g) : null, end = bent?.at(-1), y0 = end?.y ?? landing(g), hx = end?.x ?? g.handX, near = (p: Game['pieces'][number]) => !g.shots && p.level === g.current && p.kind !== 'junk' && g.currentKind !== 'junk' && Math.hypot(p.x - hx, p.y - y0) < PIECES[p.level].r * 2 + .12, twinPiece = held > .5 ? g.pieces.find(near) : undefined
      for (const p of g.pieces) {
        if (wonAt > .45 && p.y > H) continue
        last.set(p.id, { level: p.level, x: p.x - W / 2, y: p.y, a: p.a }); const r = radius(p), hit = hits.get(p.id) ?? { peak: 0, was: 0 }
        if (p.squash > hit.was + .02) { hit.peak = p.squash; if (p.level === 4 && p.kind !== 'junk') kicks.set(p.id, 1) }
        hit.was = p.squash; hits.set(p.id, hit)
        // The parents meet first and the new piece pops out of them, also while the rules hold their breath.
        const born = births.get(p.id); if (born !== undefined) { if (born > .4) births.delete(p.id); else births.set(p.id, born + dt); if (born < JOIN) continue }
        // Flattens on the blow, springs back once and settles; stretches a little while it falls.
        const k = hit.peak > 0 ? p.squash / hit.peak : 0, flat = reduced || ended ? 0 : k * k * (.04 + hit.peak * .1) * Math.cos((hit.peak - p.squash) * 10), tall = !reduced && p.age < .8 && p.squash < .05 && p.vy < -8 ? Math.min(.07, -p.vy / 420) : 0
        const swell = born !== undefined ? (p.size ?? PIECES[p.level].r) / r * (.8 + .2 * back(clamp((born - JOIN) / .28))) : 1, kick = kicks.get(p.id) ?? 0
        if (kick > 0) { if (kick - dt * 5 > 0) kicks.set(p.id, kick - dt * 5); else kicks.delete(p.id) }
        if (p.age > .8 && Math.abs(p.vy) < 4) highest = Math.max(highest, p.y + r); if (p.over > .05 && (!worst || p.over > worst.over)) worst = p
        const blink = (time + p.id * 1.7) % 4.1, yeppo = p.level === 6
        const pose: Pose = { x: p.x - W / 2 + (p.over > .1 && !reduced && !ended ? Math.sin(time * 60) * .05 : 0), y: p.y, z: ((p.id * 29) % 5 - 2) * .05, a: p.a, r: r * swell, flat, tall, pump: Math.max(kick, beat), blink: yeppo ? blink < .14 && !reduced ? 1 : p.age > .45 && p.age < .75 ? 1 : 0 : 0, scared: yeppo && (g.danger > .1 || ended), look: yeppo ? asleep > .5 ? [0, -.8] : [clamp((prey.x - p.x) / 4, -1, 1), clamp((prey.y - p.y) / 5, -1, 1)] : undefined }; if (yeppo && !ended) { if (cheer > 0 && !reduced) { const hop = Math.abs(Math.sin(cheer * Math.PI * 3)) * cheer; pose.y += hop * .55; pose.z = .6; pose.lean = Math.sin(cheer * Math.PI * 6) * .3 * cheer } else if (asleep) { pose.blink = Math.max(pose.blink ?? 0, asleep); pose.lean = asleep * (.16 + Math.sin(time * 1.3) * .07); pose.flat = Math.sin(time * 1.3) * .018 * asleep } }; pose.wink = yeppo && p.id === winker && winkAt < 1.5 ? clamp(Math.sin(clamp((winkAt - .5) / .55) * Math.PI) * 3) : 0; if (p.tone === undefined) wear(p.kind, p.level, p.id, pose); else ball(p.tone + (p.effect ?? 0), p.id, pose)
      }
      for (const id of hits.keys()) if (!alive.has(id)) hits.delete(id)
      for (const id of births.keys()) if (!alive.has(id)) births.delete(id)
      for (let i = pulls.length - 1; i >= 0; i--) { const p = pulls[i]; p.t += dt / JOIN; if (p.t >= 1 || reduced) { pulls.splice(i, 1); continue } const k = p.t * p.t; put(p.level, 0, { x: p.x + (p.tx - p.x) * k, y: p.y + (p.ty - p.y) * k, z: .3, a: p.a, r: PIECES[p.level].r * (1 - k * .3), shadow: false }) }
      // Two Yeppos leave dancing: two hops on the beat, a spin and over the rim.
      for (let i = dancers.length - 1; i >= 0; i--) {
        const d = dancers[i]; d.t += dt / 1.5; if (d.t >= 1 || reduced) { dancers.splice(i, 1); continue }
        const hop = Math.abs(Math.sin(clamp(d.t / .45) * Math.PI * 2)), out = clamp((d.t - .45) / .55), go = out * out
        put(6, 3 + d.side, { x: d.x + (d.side * 2.2 - d.x) * ease(clamp(d.t / .45)) + d.side * go * 5, y: d.y + hop * 1.3 + go * 17, z: 2.4, a: Math.sin(d.t * 14) * .4 + d.side * go * -4, r: 2.7 * (1 - go * .25), blink: d.t > .2 && d.t < .4 ? 1 : 0, shadow: false })
      }
      // Junk leaves over the rim, spinning.
      for (let i = flung.length - 1; i >= 0; i--) { const d = flung[i]; d.t += dt / 1.1; if (d.t >= 1 || reduced) { flung.splice(i, 1); continue } put(d.level ?? JUNK, 1, { x: d.x + d.side * d.t * 7, y: d.y + 26 * d.t - 17 * d.t * d.t, z: 2.5 + d.t * 2, a: d.side * d.t * -11, r: d.level === undefined ? 1.1 : PIECES[d.level].r, shadow: false }) }
      // The piece in your hand.
      const playing = g.phase === 'playing' && left(g) > 0 && !posing, r = heldRadius(g); if (heldLevel !== g.current || g.cooldown > .24) { heldLevel = g.current; held = 0 } held = playing ? Math.min(1, held + dt * (g.cooldown > .24 ? 0 : 5)) : 0
      const dx = g.handX - W / 2 - heldX; heldX += dx * (1 - Math.exp(-dt * 28)); const show = held > .02, bob = reduced ? 0 : Math.sin(time * 3) * .06
      const tone = g.shots?.queue[g.drops]; if (show) (tone === undefined ? (o: Pose) => wear(g.currentKind, g.current, 999, o) : (o: Pose) => ball(tone, 999, o))({ x: heldX, y: HAND_Y + bob, z: 1, a: clamp(dx * -.4, -.5, .5), r: r * (reduced ? held : back(held)), pump: beat, shadow: false })
      guide.visible = ghostRing.visible = ghostFill.visible = show; twin.visible = show && Boolean(twinPiece)
      if (show) {
        const high = HAND_Y - r - .1, low = y0 + r, len = Math.max(.01, high - low), aimX = end ? hx - W / 2 : heldX; guide.visible = len > .3 && !bent; guide.position.set(heldX, low + len / 2, -D + .3); guide.scale.y = len; dashTex.repeat.y = len / .62; dashTex.offset.y = reduced ? 0 : -time * 1.2 % 1
        const color = g.currentKind === 'junk' ? '#ff2e3d' : COLORS[g.current]; ghostRing.geometry = ghostRings[g.current]; for (const o of [ghostRing, ghostFill]) { o.position.set(aimX, y0, o === ghostRing ? .75 : .74); o.scale.setScalar(r); (o.material as THREE.MeshBasicMaterial).color.set(color) } (ghostFill.material as THREE.MeshBasicMaterial).opacity = twinPiece ? .5 : .28
        if (twinPiece) { twin.position.set(twinPiece.x - W / 2, twinPiece.y, .4); twin.scale.setScalar(r * (reduced ? 1 : 1 + .03 * Math.sin(time * 9))) }
      }
      let dots = 0
      if (show && bent) {
        const GAP = .62; let walked = reduced ? 0 : -(time * .74 % GAP), last = bent[0]
        for (const to of bent.slice(1)) { const long = Math.hypot(to.x - last.x, to.y - last.y); while (walked + GAP <= long && dots < DOTS) { walked += GAP; const k = walked / Math.max(.001, long), x = last.x + (to.x - last.x) * k - W / 2, y = last.y + (to.y - last.y) * k; if (y < HAND_Y - r && Math.hypot(x - hx + W / 2, y - y0) > r) { n.makeScale(.15, .15, 1); n.setPosition(x, y, -D + .3); dotInk.setMatrixAt(dots, n); n.makeScale(.1, .1, 1); n.setPosition(x, y, -D + .32); dotPaper.setMatrixAt(dots++, n) } } walked -= long; last = to }
      }
      for (const o of [dotInk, dotPaper]) { o.count = dots; o.visible = dots > 0; o.instanceMatrix.needsUpdate = true }
      countdown.visible = Boolean(worst) && !ended && !posing; if (worst) { clock.uniforms.k.value = clamp(worst.over / OVERFLOW); countdown.position.set(worst.x - W / 2, worst.y, .5); countdown.scale.setScalar(radius(worst)) }
      sets.forEach((parts, l) => parts.forEach((_, j) => { const o = drawn[l][j]; o.count = counts[l]; o.visible = counts[l] > 0; o.instanceMatrix.needsUpdate = true })); shadows.count = shadeCount; shadows.instanceMatrix.needsUpdate = true
      // Near the rim, over it, and out of time: three steps you can tell apart without colour.
      const close = clamp((highest - top + 1.6) / 1), want = g.danger > .02 || ended ? 1 : close * .62; alarm += (want - alarm) * (1 - Math.exp(-dt * 7)); hazard.opacity = alarm > .02 ? clamp(alarm * 1.8) : 0; hazard.color.set(g.danger > .02 || ended ? '#ff4a55' : '#ffb13d'); hazardStrip.scale.y = .62 + alarm * .34 + (reduced ? 0 : beat * alarm * .14); hazardTex.offset.x = reduced ? 0 : time * (g.danger > .02 ? 1.6 : .4) % 1
      // MENEO: it crouches, and each blow throws the whole case to one side; it comes back like a spring.
      const shaking = reduced ? 0 : g.shaking, crouch = shaking > SHAKE_BLOWS[0] ? Math.sin((SHAKE_TIME - shaking) / (SHAKE_TIME - SHAKE_BLOWS[0]) * Math.PI / 2) : 0; knock *= Math.exp(-dt * 7); const spring = knock * Math.cos(Math.max(0, time - knockAt) * 26)
      flight.position.x = spring * .62 - leaning * .045 * 6; flight.rotation.z = -leaning * .045 - spring * .05; flight.position.y = reduced ? 0 : -jolt * jolt * .12 - crouch * .34 + Math.abs(spring) * .3; flight.scale.y = 1 - crouch * .03
      let angle = OPEN - crouch * .1 + Math.abs(spring) * .3; if (g.danger > .66 && !ended && !reduced) angle += .1 + Math.sin(time * 46) * .018
      if (ended) { const t = overAt; angle = reduced ? 1.1 : t < .12 ? OPEN : t < .5 ? OPEN + (1.25 - OPEN) * ((t - .12) / .38) ** 3 : 1.1 + .15 * Math.exp(-(t - .5) * 5) * Math.cos((t - .5) * 17); if (t >= .5 && kickAt === 0) { kickAt = 1; jolt = 1; burst(0, H + .4, 3.5, 26, PINK, 8) } }
      // The good ending: it swings right over, and shuts with one blow.
      else if (won) { angle = reduced ? SHUT : wonAt < .24 ? OPEN - .14 * Math.sin(wonAt / .24 * Math.PI / 2) : wonAt < .62 ? OPEN - .14 + (SHUT - OPEN + .14) * ((wonAt - .24) / .38) ** 2.2 : SHUT - .06 * Math.exp(-(wonAt - .62) * 9) * Math.abs(Math.cos((wonAt - .62) * 20)); if (wonAt >= .62 && kickAt === 0) { kickAt = 1; jolt = 1; party = 2.5; burst(-2.5, H + .5, 2.5, 50, ACID, 11); burst(2.5, H + .5, 2.5, 50, PINK, 11) }
        // Clac, clac: one latch after the other.
        for (const [i, at] of [.82, .94].entries()) if (wonAt >= at && clack === i) { clack++; jolt = .6; burst(i ? 3.5 : -3.5, -.98, .4, 16, ACID, 6) } }
      else { kickAt = 0; clack = 0 }
      handles.forEach((o, i) => { const s = i ? 1 : -1, open = s * .62, k = won ? ease(clamp((wonAt - (i ? .88 : .76)) / .1)) : 0; o.rotation.z = open + (s * Math.PI / 2 - open) * k })
      const fall = clamp((angle - .5) / (SHUT - .9)), front = fall * fall * (3 - 2 * fall); lid.rotation.x = angle; lid.scale.set(1 + .012 * front, 1 + (LONG - 1) * front, 1); lid.position.z = -D - .3 + (D * 2 + .7) * front; cover.visible = angle > 1.3
      wallMat.color.copy(wallTint).multiplyScalar(.8 + beat * .1 + (party > 0 && !reduced ? .22 : 0)); if (here?.turn) { swing += reduced ? 0 : dt * here.turn.speed * (party > 0 ? 4 : 1); turnTo(swing, here.turn) } if (here?.turn && here.turn.kind !== 'blades') wheelMat.opacity = here.turn.opacity * (reduced ? 1 : .75 + beat * .5); backFoam.uniforms.glow.value.setRGB(.05, .02, .06).multiplyScalar(beat * .7 + (party > 0 ? .8 : 0))
      const shine = sunburst.material as THREE.MeshBasicMaterial; shine.opacity += ((party > 0 ? .55 : 0) - shine.opacity) * Math.min(1, dt * 5); sunburst.visible = shine.opacity > .01; sunburst.rotation.z = reduced ? 0 : time * .35
      sunburst.position.x = burstX; sunburst.position.y = burstY; const queen = g.pieces.find(p => p.id === winker); winkAt += dt; spotAt += dt; if (queen && party > 0) { burstX = queen.x - W / 2; burstY = queen.y }
      const spot = reduced ? 0 : clamp(spotAt / .1) * clamp((1.15 - spotAt) / .35); veil.visible = spot > .01; if (veil.visible) { veilMat.uniforms.k.value = spot; veilMat.uniforms.at.value.set(burstX + flight.position.x, burstY + flight.position.y); veilMat.uniforms.r.value = 3.1 + ease(clamp(spotAt / .25)) * .7 }
      scraps.forEach((s, i) => { if (s.t > 0) { s.t -= dt; s.vy -= 26 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.a += s.w * dt } const k = s.t > 0 ? s.s * Math.min(1, s.t * 7) : 0; e.set(s.a * .7, s.a, s.a); q.setFromEuler(e); n.compose(v.set(s.x, s.y, s.z), q, s3.set(k, k * 1.5, 1)); scrapMesh.setMatrixAt(i, n) }); scrapMesh.count = SCRAPS; scrapMesh.instanceMatrix.needsUpdate = true
      for (const k of pows) { k.t = Math.min(1, k.t + dt * 3.2); const live = k.t < 1; k.o.visible = live; if (live) { const o = k.t < .3 ? back(k.t / .3) : 1; k.o.scale.setScalar(k.r * 3.15 * Math.max(.2, o)); (k.o.material as THREE.MeshBasicMaterial).opacity = k.t < .6 ? 1 : (1 - k.t) / .4 } }
      renderer.render(scene, camera)
    },
    effect(ev) {
      if (ev.type === 'merge') { const r = PIECES[ev.level].r, x = ev.x - W / 2; joins.push({ level: ev.level - 1 as Level, x, y: ev.y }); if (!reduced) boom(x, ev.y, r, ev.level === 2 ? ACID : ev.level === 6 ? PINK : COLORS[ev.level]); burst(x, ev.y, r, 6 + ev.level * 5, COLORS[ev.level], 5 + ev.level * 1.4); if (ev.level > 2 && ev.level < 6 || ev.combo > 2) cheer = 1; if (ev.level > 2) jolt = Math.max(jolt, .3 + ev.level * .1); if (ev.level === 6) { party = 3; spotAt = winkAt = 0; winker = -1; burstX = x; burstY = ev.y } }
      else if (ev.type === 'double') { const x = ev.x - W / 2; joins.push({ level: 6, x, y: ev.y }); if (!reduced) boom(x, ev.y, 3.4, PINK); burst(x, ev.y, 2.4, 70, '#ffc82e', 14); party = 3.5; jolt = 1; winker = 0; burstX = x; burstY = ev.y }
      else if (ev.type === 'blow') { jolt = 1; knock = ev.n % 2 ? -1 : 1; knockAt = time; if (!reduced) { burst(-4.6, .3, .6, 9, PAPER, 6); burst(4.6, .3, .6, 9, PAPER, 6) } }
      else if (ev.type === 'toss') { const x = ev.x - W / 2; forget(ev.level, x, ev.y); flung.push({ x, y: ev.y, side: x < 0 ? -1 : 1, t: 0, level: ev.level }) }
      else if (ev.type === 'split') { const x = ev.x - W / 2, color = BALL_INKS[ev.tone]; if (!reduced) boom(x, ev.y, 1, PAPER); burst(x, ev.y, .3, 18, color, 8) }
      else if (ev.type === 'out') { const x = ev.x - W / 2; forget(2, x, ev.y); flung.push({ x, y: ev.y, side: x < 0 ? -1 : 1, t: 0 }); burst(x, ev.y, .8, 14, '#ff2e3d', 7) }
      else if (ev.type === 'in') { const x = ev.x - W / 2; burstX = x; burstY = BOX_H; if (!reduced) boom(x, BOX_H + .3, ev.plus ? 1.7 : 1.3, ev.plus ? '#ffc82e' : ACID); burst(x, BOX_H, .5, ev.plus ? 60 : 34, '#ffc82e', ev.plus ? 12 : 9); party = Math.max(party, .7); if (ev.plus) hop = { x, tone: ev.tone, t: 0 } }
      else if (ev.type === 'join') { const x = ev.x - W / 2, color = BALL_INKS[ev.tone]; if (!reduced) boom(x, ev.y, TONES[ev.tone].size * 1.6, color); burst(x, ev.y, .4, 26, color, 9) }
      else if (ev.type === 'lost') burst(ev.x - W / 2, .4, .3, 12, '#ff2e3d', 5)
      else if (ev.type === 'break') { const x = ev.x - W / 2; forget(ev.level, x, ev.y); if (!reduced) boom(x, ev.y, PIECES[ev.level].r * .8, '#bfefff'); burst(x, ev.y, PIECES[ev.level].r * .5, 26, '#bfefff', 8) }
      else if (ev.type === 'hit') { if (ev.level > 2) jolt = Math.min(1, Math.max(jolt, PIECES[ev.level].r * ev.speed / 60)); if (ev.speed > 16) burst(ev.x - W / 2, ev.y, .1, 3, PAPER, 3) }
    },
    setSkin, setPlace, prepare, setStickers,
    photo() {
      // The buffer is only there right after drawing.
      posing = true; if (game) stage.render(game, 0, 0); else renderer.render(scene, camera); posing = false; const a = v.set(-W / 2 - 1.35, HAND_Y + 1.1, D).project(camera), x0 = (a.x + 1) / 2, y0 = (1 - a.y) / 2, b = v.set(W / 2 + 1.35, -2.1, D).project(camera), x1 = (b.x + 1) / 2, y1 = (1 - b.y) / 2, c = document.createElement('canvas')
      const px = Math.max(0, x0) * el.width, py = Math.max(0, y0) * el.height, pw = Math.min(1, x1) * el.width - px, ph = Math.min(1, y1) * el.height - py; if (pw < 10 || ph < 10) return null
      const k = Math.min(1, 900 / pw); c.width = Math.round(pw * k); c.height = Math.round(ph * k); const to = c.getContext('2d'); if (!to) return null
      to.drawImage(el, px, py, pw, ph, 0, 0, c.width, c.height); return c
    },
    toCase(x) { return (x - w / 2 + (camera.view?.offsetX ?? 0)) / unit + W / 2 },
    project(x, y) { v.set(x - W / 2, y, 0).project(camera); return { x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h } },
    dispose() { el.removeEventListener('webglcontextlost', lost); trash.forEach(o => o.dispose()); renderer.dispose(); renderer.forceContextLoss(); el.remove() },
  }
  return stage
}
