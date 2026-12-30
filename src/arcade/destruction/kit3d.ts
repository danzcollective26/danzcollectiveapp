import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

/** Building blocks of the 3D look shared by everything in LA NOCHE: flat toon colours, cream sticker edges, comic textures. */
export const CREAM = 0xfff3d6, INK = 0x120a1e
export type V3 = [number, number, number]
export function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}
export type Kit = ReturnType<typeof createKit>
export function createKit() {
  const trash: { dispose: () => void }[] = []
  const keep = <T extends { dispose: () => void }>(o: T): T => { trash.push(o); return o }
  const steps = keep(new THREE.DataTexture(new Uint8Array([105, 185, 255]), 3, 1, THREE.RedFormat)); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true
  const toons = new Map<string, THREE.MeshToonMaterial>(), flats = new Map<number | string, THREE.MeshBasicMaterial>()
  const toon = (color: number | string, emissive: number | string = 0, power = 1) => {
    const key = `${color}|${emissive}|${power}`; let m = toons.get(key)
    if (!m) { m = keep(new THREE.MeshToonMaterial({ color, gradientMap: steps, emissive, emissiveIntensity: power })); toons.set(key, m) }
    return m
  }
  const shell = (color: number | string) => { let m = flats.get(color); if (!m) { m = keep(new THREE.MeshBasicMaterial({ color, side: THREE.BackSide })); flats.set(color, m) } return m }
  const light = (color: THREE.ColorRepresentation, opacity: number, map: THREE.Texture | null = null) => keep(new THREE.MeshBasicMaterial({ color, opacity, map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }))
  const sticker = (map: THREE.Texture, extra: THREE.MeshBasicMaterialParameters = {}) => keep(new THREE.MeshBasicMaterial({ map, transparent: true, ...extra }))
  const geo = {
    box: keep(new RoundedBoxGeometry(1, 1, 1, 1, .1)), ball: keep(new THREE.SphereGeometry(1, 20, 14)), head: keep(new THREE.SphereGeometry(1, 12, 8)), facet: keep(new THREE.IcosahedronGeometry(1, 2)),
    /** Lies on its side, facing the player: a record. */
    disc: keep(new THREE.CylinderGeometry(1, 1, 1, 40).rotateX(Math.PI / 2)), rod: keep(new THREE.CylinderGeometry(1, 1, 1, 18)), cone: keep(new THREE.CylinderGeometry(.15, 1, 1, 18)),
    plane: keep(new THREE.PlaneGeometry(1, 1)), ring: keep(new THREE.RingGeometry(.86, 1, 48)), torus: keep(new THREE.TorusGeometry(1, .14, 10, 36)), beam: keep(new THREE.CylinderGeometry(.16, 1, 1, 18, 1, true).translate(0, -.5, 0)),
  }
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], size: V3, at: V3, parent?: THREE.Object3D) => { const o = new THREE.Mesh(g, m); o.scale.set(...size); o.position.set(...at); parent?.add(o); return o }
  /** A part plus its outline, kept in one group so they turn together. */
  const solid = (g: THREE.BufferGeometry, color: number | string | THREE.Material, size: V3, at: V3, parent: THREE.Object3D, edge = .06, ink: number | string = INK) => {
    const o = new THREE.Group(); o.position.set(...at); parent.add(o)
    mesh(g, color instanceof THREE.Material ? color : toon(color), size, [0, 0, 0], o)
    if (edge) {
      // Boxes are measured by their full side; balls and cylinders by radius, and cylinders are 1 long.
      const long = g === geo.box ? [2, 2, 2] : g === geo.disc ? [1, 1, 2] : g === geo.rod || g === geo.cone ? [1, 2, 1] : [1, 1, 1]
      mesh(g, shell(ink), size.map((v, i) => v + edge * long[i]) as V3, [0, 0, 0], o)
    }
    return o
  }
  const tex = {
    soft: keep(paint(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.35, '#ffffff70'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 128, 128) })),
    shade: keep(paint(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#000b'); r.addColorStop(.6, '#0007'); r.addColorStop(1, '#0000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64) })),
    /** The comic explosion of the cover: spikes in red, yellow and cream. */
    boom: keep(paint(256, 256, g => {
      const star = (r: number, inner: number, n: number, color: string, turn: number) => { g.fillStyle = color; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + turn, q = (i % 2 ? inner : r) * (i % 4 === 0 ? 1 : .84); g.lineTo(128 + Math.cos(a) * q, 128 + Math.sin(a) * q) } g.closePath(); g.fill() }
      star(126, 74, 12, '#120a1e', 0); star(117, 68, 12, '#ff3d33', 0); star(92, 52, 12, '#ffd21f', .14); star(60, 34, 10, '#fff8e6', .3)
    })),
    splat: keep(paint(256, 256, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 62, 0, 7); g.fill(); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 70 + (i * 37) % 44, s = 9 + (i * 13) % 17; g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, s, 0, 7); g.fill(); g.lineWidth = s; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.stroke() } })),
    grooves: keep(paint(256, 256, g => {
      g.fillStyle = '#231a38'; g.fillRect(0, 0, 256, 256); g.lineWidth = 2.4
      for (let r = 48; r < 126; r += 8) { g.strokeStyle = r % 16 ? '#3d3160' : '#160f26'; g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke() }
      for (const a of [.7, 3.84]) { g.fillStyle = '#ffffff3d'; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 126, a - .24, a + .24); g.fill(); g.fillStyle = '#ffffff30'; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 126, a - .1, a + .1); g.fill() }
    })),
  }
  type Mood = 'rabia' | 'mini' | 'rendija' | 'fantasma' | 'dientes' | 'pillo' | 'oro' | 'ko'
  const faces = new Map<string, THREE.MeshBasicMaterial>()
  /** A record label with a face: angry eyes read well even when the disc is small. */
  const face = (color: string, mood: Mood) => {
    const key = color + mood; let m = faces.get(key); if (m) return m
    m = sticker(keep(paint(256, 256, g => {
      g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fillStyle = '#120a1e'; g.fill(); g.beginPath(); g.arc(128, 128, 110, 0, 7); g.fillStyle = color; g.fill()
      g.save(); g.clip(); g.fillStyle = '#ffffff38'; g.beginPath(); g.arc(94, 66, 104, 0, 7); g.fill(); g.restore()
      const eye = (side: number) => {
        const x = 128 + side * 45
        if (mood === 'ko') { g.strokeStyle = '#120a1e'; g.lineWidth = 15; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x - 20, 104 - 20 * s); g.lineTo(x + 20, 104 + 20 * s); g.stroke() } return }
        const tall = mood === 'mini' ? 46 : mood === 'fantasma' ? 44 : 36
        g.save(); g.beginPath(); g.moveTo(x - 50, 104 - (side > 0 ? 6 : 46)); g.lineTo(x + 50, 104 - (side > 0 ? 46 : 6)); g.lineTo(x + 50, 200); g.lineTo(x - 50, 200); g.closePath(); if (mood !== 'fantasma' && mood !== 'oro') g.clip()
        g.beginPath(); g.ellipse(x, 104, 34, tall, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 9; g.strokeStyle = '#120a1e'; g.stroke(); g.beginPath(); g.arc(x - side * 9, 110, mood === 'fantasma' ? 19 : 13, 0, 7); g.fillStyle = '#120a1e'; g.fill(); g.restore()
        if (mood !== 'fantasma' && mood !== 'oro') { g.lineWidth = 16; g.strokeStyle = '#120a1e'; g.beginPath(); g.moveTo(x + side * 38, 56); g.lineTo(x - side * 32, 88); g.stroke() }
      }
      eye(-1); eye(1); g.lineWidth = 9; g.strokeStyle = '#120a1e'
      if (mood === 'fantasma') { g.beginPath(); g.ellipse(128, 182, 18, 26, 0, 0, 7); g.fillStyle = '#120a1e'; g.fill() }
      else if (mood === 'oro' || mood === 'pillo') { g.beginPath(); g.arc(128, 148, 38, .25, Math.PI - .25); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.stroke() }
      else if (mood === 'ko') { g.beginPath(); g.arc(128, 194, 26, Math.PI, 0); g.stroke() }
      else { const h = mood === 'dientes' ? 58 : 38; g.beginPath(); g.roundRect(76, 158, 104, h, 14); g.fillStyle = '#fff'; g.fill(); g.stroke(); g.lineWidth = 6; g.beginPath(); for (let i = 1; i < 4; i++) { g.moveTo(76 + i * 26, 158); g.lineTo(76 + i * 26, 158 + h) } g.moveTo(76, 158 + h / 2); g.lineTo(180, 158 + h / 2); g.stroke() }
    })), { alphaTest: .4 }); faces.set(key, m); return m
  }
  return { keep, toon, shell, light, sticker, geo, mesh, solid, tex, face, dispose() { trash.forEach(o => o.dispose()) } }
}
