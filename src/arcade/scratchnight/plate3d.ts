import * as THREE from 'three'
import { burstTexture, CREAM, GOLD, INK, RED, recordFace, softTexture, TEAL, YELLOW } from '../groovenight/art'
import type { Deck } from '../groovenight/stage3d'
import { dropping, type Dir, type Scratch } from './engine'

/**
 * The record you hold: huge, with its centre on the lower edge, so your finger is always above it and
 * dragging right is always forwards. The marks travel down a lane from the crowd to the needle.
 */
const BEATS = 3.2, FAR = -34, INKS: Record<string, string> = { '1': YELLOW, '-1': RED }
/** Where the plate is, in units of the picture plane. The component needs it to read the finger. */
export function plateOf(f: { w: number; h: number }) { const wide = f.w > f.h, top = -f.h / 2 + f.h * (wide ? .35 : .33), r = wide ? f.h * .52 : f.h * .355; return { r, top, y: top - r } }

export function createPlate(scene: THREE.Scene, state: () => Scratch, options: { flower: string; reduced: boolean }): Deck & { strike: (kind: 'perfecto' | 'bien' | 'miss' | 'free', dir: Dir) => void } {
  const trash: { dispose: () => void }[] = [], keep = <T extends { dispose: () => void }>(o: T) => { trash.push(o); return o }
  const flat = (color: string, extra: THREE.MeshBasicMaterialParameters = {}) => keep(new THREE.MeshBasicMaterial({ color, ...extra }))
  const disc = keep(new THREE.CircleGeometry(1, 96)), plane = keep(new THREE.PlaneGeometry(1, 1)), add = (g: THREE.BufferGeometry, m: THREE.Material, z: number, parent: THREE.Object3D, order = 0) => { const o = new THREE.Mesh(g, m); o.position.z = z; o.renderOrder = order; parent.add(o); return o }
  const root = new THREE.Group(); scene.add(root)
  const plate = new THREE.Group(); root.add(plate)
  // Paper edge, ink line, strobe rim and the record itself: the four rings of the cover's drawing.
  add(disc, flat(CREAM), -.06, plate).scale.setScalar(1.055); add(disc, flat(INK), -.04, plate).scale.setScalar(1.035)
  const spin = new THREE.Group(); plate.add(spin)
  const rimMat = keep(new THREE.MeshBasicMaterial({ color: '#c9bda0' })); add(disc, rimMat, -.03, spin)
  const dotGeo = keep(new THREE.CircleGeometry(.011, 10)), dots = keep(new THREE.InstancedMesh(dotGeo, flat(INK), 72)), m4 = new THREE.Matrix4(); for (let i = 0; i < 72; i++) dots.setMatrixAt(i, m4.makeTranslation(Math.cos(i / 36 * Math.PI) * .972, Math.sin(i / 36 * Math.PI) * .972, -.02)); spin.add(dots)
  const face = keep(new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .4 })); add(disc, face, -.01, spin).scale.setScalar(.945)
  let gone = false
  const paint = (flower: HTMLImageElement | null) => { face.map?.dispose(); face.map = recordFace(1024, { vinyl: '#1d1614', groove: '#54453f', label: RED, text: 'DANZ', ink: CREAM }, flower); face.map.anisotropy = 4; face.needsUpdate = true }
  paint(null); const img = new Image(); img.onload = () => { if (!gone) void (document.fonts?.load("20px 'Groove Anton'") ?? Promise.resolve()).catch(() => {}).then(() => { if (!gone) paint(img) }) }; img.src = options.flower
  // Tape on the record, as real scratchers do: it shows how far you have pulled.
  for (let i = 0; i < 3; i++) { const g = new THREE.Group(); g.rotation.z = i * Math.PI * 2 / 3; spin.add(g); const ink = add(plane, flat(INK), .001, g), tape = add(plane, flat(i ? CREAM : YELLOW), .002, g); for (const [o, a, b] of [[ink, .05, .43], [tape, .032, .41]] as const) { o.scale.set(a, b, 1); o.position.y = .7 } }
  const shine = add(plane, keep(new THREE.MeshBasicMaterial({ map: keep(softTexture()), color: '#fff', transparent: true, opacity: .16, depthWrite: false })), .01, plate); shine.scale.set(.9, .5, 1); shine.position.set(-.45, .62, .01); shine.rotation.z = .7

  // The lane and the needle.
  const lane = new THREE.Group(); root.add(lane)
  const strip = (width: number, color: string, z: number) => { const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setIndex([0, 1, 2, 1, 3, 2]); const o = new THREE.Mesh(g, flat(color, { side: THREE.DoubleSide })); o.frustumCulled = false; o.userData = { width, z }; lane.add(o); return o }
  /** Painted over everything else, in the order given. */
  const over = { depthTest: false, transparent: true, side: THREE.DoubleSide }
  const strips = [strip(2.72, CREAM, -.42), strip(2.5, INK, -.36)]; strips.forEach((s, i) => { s.renderOrder = 1 + i })
  const hit = new THREE.Vector3(), far = new THREE.Vector3(), ring = new THREE.Group(); root.add(ring)
  const hoop = keep(new THREE.RingGeometry(.98, 1.2, 48)), hoopInk = keep(new THREE.RingGeometry(.9, 1.3, 48)); add(hoopInk, flat(INK, over), 0, ring, 6); add(disc, flat(INK, over), -.02, ring, 4).scale.setScalar(1.1); const hoopMat = flat(CREAM, over); add(hoop, hoopMat, .02, ring, 7)
  const arm = new THREE.Group(); root.add(arm); const armGeo = keep(new THREE.BoxGeometry(1, 1, 1)); for (const [o, x, y, z] of [[add(armGeo, flat(INK, over), 0, arm, 8), .5, 7.2, .1], [add(armGeo, flat('#efe6d2', over), .1, arm, 9), .28, 7, .1]] as const) { o.scale.set(x, y, z); o.position.y = 3.6 } for (const [c, x, y, z] of [[INK, .95, 1.25, .2], [TEAL, .7, 1, .3]] as const) { const o = add(armGeo, flat(c, over), z, arm, 10); o.scale.set(x, y, .1) }

  // Marks: a pool of tokens with their arrow, and a ribbon for the long ones.
  const shape = new THREE.Shape(); ([[.72, 0], [.1, .6], [.1, .25], [-.66, .25], [-.66, -.25], [.1, -.25], [.1, -.6]] as const).forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y)); shape.closePath()
  const arrow = keep(new THREE.ShapeGeometry(shape)), small = keep(new THREE.CircleGeometry(1, 40)), fills = { '1': flat(INKS['1'], over), '-1': flat(INKS['-1'], over) }, inkMat = flat(INK, over), paper = flat(CREAM, over)
  // Tokens stand upright on a sloping lane: they are painted over it, never cut by it.
  type Token = { g: THREE.Group; fill: THREE.Mesh; arrow: THREE.Mesh; tail: THREE.Mesh }
  const tokens: Token[] = Array.from({ length: 26 }, () => {
    const g = new THREE.Group(); root.add(g); add(small, paper, 0, g, 11).scale.setScalar(1.08); add(small, inkMat, .01, g, 12).scale.setScalar(1); const fill = add(small, fills['1'], .02, g, 13); fill.scale.setScalar(.86); const a = add(arrow, inkMat, .03, g, 14)
    const tail = strip(1.3, YELLOW, -.3); tail.renderOrder = 5; return { g, fill, arrow: a, tail }
  })
  const along = (u: number, out: THREE.Vector3) => out.lerpVectors(hit, far, u), a = new THREE.Vector3(), b = new THREE.Vector3()
  const lay = (o: THREE.Mesh, u0: number, u1: number) => { const p = o.geometry.attributes.position as THREE.BufferAttribute, w = o.userData.width / 2, z = o.userData.z; along(u0, a); along(u1, b); p.setXYZ(0, a.x - w, a.y, a.z + z); p.setXYZ(1, a.x + w, a.y, a.z + z); p.setXYZ(2, b.x - w, b.y, b.z + z); p.setXYZ(3, b.x + w, b.y, b.z + z); p.needsUpdate = true }
  const pop = add(plane, keep(new THREE.MeshBasicMaterial({ map: keep(burstTexture(YELLOW, CREAM, 9)), transparent: true, depthWrite: false, depthTest: false })), .3, ring, 5); pop.visible = false
  let popAt = -9, popSize = 1, kick = 0, bad = -9, clock = 0
  return {
    resize(f) {
      const p = plateOf(f), wide = f.w > f.h; plate.position.set(0, p.y, .2); plate.scale.setScalar(p.r)
      const size = wide ? .82 : .95; hit.set(0, p.top + (wide ? .35 : .5), .9); far.set(0, wide ? 9 : 14, FAR); ring.position.copy(hit); ring.scale.setScalar(size); ring.position.z = .5; tokens.forEach(t => t.g.scale.setScalar(size))
      arm.position.set(hit.x + size * 1.35, hit.y + size * .35, .7); arm.rotation.z = wide ? -1.05 : -.72; arm.scale.setScalar(wide ? .8 : .9)
      strips.forEach(s => lay(s, -.02, 1.05))
    },
    strike(kind, dir) { if (kind === 'miss') { bad = clock; return } popAt = clock; popSize = kind === 'perfecto' ? 5.2 : kind === 'free' ? 4.4 : 3.6; kick = dir },
    update(now, dt) {
      const g = state(), heard = g.time - g.latency; clock = now; spin.rotation.z = -g.angle
      const hot = dropping(g), beat = options.reduced ? .2 : (1 - g.time % g.beatMs / g.beatMs) ** 2; kick *= Math.exp(-14 * dt)
      rimMat.color.set(hot ? GOLD : now - bad < .25 ? RED : '#c9bda0'); hoopMat.color.set(now - bad < .25 ? RED : hot ? GOLD : CREAM)
      ring.scale.setScalar((ring.userData.s ??= ring.scale.x) * (1 + beat * .07)); ring.position.x = options.reduced ? 0 : kick * .16
      const t = (now - popAt) / .22; pop.visible = t >= 0 && t < 1; if (pop.visible) { pop.scale.setScalar(popSize * (.55 + t * .5)); (pop.material as THREE.MeshBasicMaterial).opacity = t > .6 ? (1 - t) / .4 : 1 }
      const span = BEATS * g.beatMs; let n = 0
      for (const m of g.marks) {
        const u = (m.at - heard) / span, end = (m.at + m.len - heard) / span; if (u > 1 || n >= tokens.length) continue
        const o = tokens[n++], at = m.hit ? 0 : u; o.g.visible = true; along(at, o.g.position); if (m.hit) o.g.position.z += .1; o.g.position.z += (1 - at) * .05
        const key = String(m.dir) as '1' | '-1'; o.fill.material = fills[key]; o.arrow.rotation.z = m.dir > 0 ? 0 : Math.PI
        o.tail.visible = m.len > 0; if (m.len) { o.tail.material = fills[key]; lay(o.tail, Math.max(0, at), Math.min(1, Math.max(0, end))) }
      }
      for (let i = n; i < tokens.length; i++) { tokens[i].g.visible = false; tokens[i].tail.visible = false }
    },
    dispose() { gone = true; img.onload = null; face.map?.dispose(); trash.forEach(o => o.dispose()); scene.remove(root) },
  }
}
