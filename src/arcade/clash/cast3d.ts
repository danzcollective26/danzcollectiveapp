/**
 * TEKNO K.O. — the 12 of the studio modelled in 3D. Every fighter is one geometry made from code:
 * each piece belongs to one bone, so a whole body is a single draw call. Pieces are written in the
 * space of their bone, facing +z, with limbs hanging down from the joint.
 */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import type { FighterDef } from './fighters'

export type FighterId = FighterDef['id']
/** `L` is the lead side, away from the camera; `R` the rear one. `tail` bones are cloth or hair, `item` is what the rear hand holds. */
export const BONES = ['hips', 'chest', 'head', 'eyes', 'mouth', 'browL', 'browR', 'armL', 'foreL', 'armR', 'foreR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'tail0', 'tail1', 'tail2', 'item'] as const
export type Bone = typeof BONES[number]
/** Lengths of the skeleton, in world units (a standing fighter is about 300 tall). */
export const SIZE = { thigh: 72, shin: 70, ankle: 13, arm: 47, fore: 45, shoulderX: 39, shoulderY: 74, neck: 88, hip: 17, tail: 52 } as const
/** Where the cloth hangs from: the shoulders or the back of the head. */
export type Tail = 'none' | 'cape' | 'hair'
export interface Cast { geometry: THREE.BufferGeometry; tail: Tail; /** Overall size and shoulder width. */ scale: number; broad: number }

type Color = THREE.ColorRepresentation
const INK = '#17121f'

export class Body {
  private parts: THREE.BufferGeometry[] = []
  private bone = 0
  private line = 1
  /** Clothes were cut for one width of shoulders: this stretches them to the body that wears them. */
  wide = 1
  /** Width of the chin; beards and stubble follow the face. */
  jaw = 1
  /** Following pieces belong to this bone. `line` 0 leaves them without ink outline (face details). */
  on(bone: Bone, line = 1) { this.bone = BONES.indexOf(bone); this.line = line; return this }
  add(geometry: THREE.BufferGeometry, color: Color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone(); geometry.dispose()
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name)
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)))
    if (this.wide !== 1 && this.bone < 2) g.scale(this.wide, 1, 1)
    if (this.jaw !== 1 && this.bone === 2) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 + (this.jaw - 1) * Math.max(0, Math.min(1, (34 - p.getY(i)) / 26)))) }
    const c = new THREE.Color(color), n = g.attributes.position.count, colors = new Float32Array(n * 3), index = new Uint16Array(n * 4), weight = new Float32Array(n * 4), line = new Float32Array(n).fill(this.line)
    for (let i = 0; i < n; i++) { colors.set([c.r, c.g, c.b], i * 3); index[i * 4] = this.bone; weight[i * 4] = 1 }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4)); g.setAttribute('ink', new THREE.BufferAttribute(line, 1))
    this.parts.push(g); return this
  }
  box(color: Color, w: number, h: number, d: number, x = 0, y = 0, z = 0, round = 3, rx = 0, ry = 0, rz = 0) {
    const r = Math.min(round, w / 2.02, h / 2.02, d / 2.02)
    return this.add(r > 0.4 ? new RoundedBoxGeometry(w, h, d, r > 6 ? 2 : 1, r) : new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz)
  }
  ball(color: Color, r: number, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) { return this.add(new THREE.SphereGeometry(r, r > 12 ? 16 : 10, r > 12 ? 10 : 7), color, x, y, z, 0, 0, 0, sx, sy, sz) }
  tube(color: Color, bottom: number, top: number, h: number, x = 0, y = 0, z = 0, rx = 0, rz = 0, sides = 14) { return this.add(new THREE.CylinderGeometry(top, bottom, h, sides), color, x, y, z, rx, 0, rz) }
  ring(color: Color, r: number, thick: number, x = 0, y = 0, z = 0, rx = 0, ry = 0, arc = Math.PI * 2) { return this.add(new THREE.TorusGeometry(r, thick, 7, 24, arc), color, x, y, z, rx, ry) }
  /** Short hair following the skull, with its hairline above the brows. */
  hair(color: Color, r = 31.5, y = 45, z = -5.5, high = 0.86) { return this.add(new THREE.SphereGeometry(r, 20, 14), color, 0, y, z, -0.12, 0, 0, 1, high, 1) }
  /** Limb hanging from the joint, rounded at both ends. */
  limb(color: Color, top: number, bottom: number, length: number, from = 0) { return this.ball(color, top, 0, -from).tube(color, bottom, top, length, 0, -from - length / 2).ball(color, bottom, 0, -from - length) }
  /** Cloth hanging over the three tail bones; the faces between two bones stretch and bend it. */
  cloth(color: Color, lining: Color, top: number, bottom: number, length: number, thick = 5) {
    top *= this.wide
    const g = new THREE.BoxGeometry(1, length, thick, 8, 12, 1), p = g.attributes.position, seg = SIZE.tail
    const n0 = p.count, bones: number[] = []
    for (let i = 0; i < n0; i++) {
      const y = p.getY(i) - length / 2, t = -y / length, w = top + (bottom - top) * t, x = p.getX(i) * w
      // Folds, deeper towards the hem, wrapping forward at the sides.
      const fold = Math.sin(p.getX(i) * 15) * 5 * t + Math.abs(p.getX(i)) ** 2 * 60 * (1 - t * 0.5)
      bones.push(Math.floor(Math.min(2.999, -y / seg))); p.setXYZ(i, x, y, p.getZ(i) + fold)
    }
    const colors = new Float32Array(n0 * 3), index = new Uint16Array(n0 * 4), weight = new Float32Array(n0 * 4), front = new THREE.Color(lining), back = new THREE.Color(color), first = BONES.indexOf('tail0')
    for (let i = 0; i < n0; i++) { const c = g.attributes.normal.getZ(i) > 0.5 ? front : back; colors.set([c.r, c.g, c.b], i * 3); index[i * 4] = first + bones[i]; weight[i * 4] = 1 }
    // Normals of the whole cloth first; then each row moves to the space of its bone.
    g.computeVertexNormals(); for (let i = 0; i < n0; i++) p.setY(i, p.getY(i) + bones[i] * seg)
    const out = g.toNonIndexed(); g.dispose(); out.deleteAttribute('uv')
    const flat = (from: ArrayLike<number>, size: number) => { const ix = g.index!, a = new Float32Array(ix.count * size); for (let i = 0; i < ix.count; i++) for (let s = 0; s < size; s++) a[i * size + s] = from[ix.getX(i) * size + s]; return a }
    out.setAttribute('color', new THREE.BufferAttribute(flat(colors, 3), 3)); out.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(flat(index, 4)), 4)); out.setAttribute('skinWeight', new THREE.BufferAttribute(flat(weight, 4), 4)); out.setAttribute('ink', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count).fill(1), 1))
    this.parts.push(out); return this
  }
  /** One indexed geometry: shared vertices are skinned once, which matters on a phone. */
  build() { const loose = mergeGeometries(this.parts), g = mergeVertices(loose, 1e-3); loose.dispose(); for (const p of this.parts) p.dispose(); this.parts = []; return g }
}

export interface Look {
  skin: string; top: string; topDark?: string; legs: string; shoe: string; sole?: string
  /** Sleeve length: none, short or long; trousers may be shorts. */
  sleeve: 0 | 1 | 2; shorts?: boolean; cuff?: string
  /** Height, width of shoulders, thickness of the limbs and width of the chin. */
  scale: number; broad: number; arm: number; jaw?: number
  /** Width of shoulders its clothes below are drawn for. */
  cut?: number
  /** Sleeves pushed up to the elbow. */
  rolled?: boolean; browSize?: number
  brow?: string; eyes?: 'open' | 'none'; iris?: string; mouth?: 'line' | 'grin' | 'smirk'
}
const LOOK: Record<FighterId, Look> = {
  juanfranela: { skin: '#efc29c', top: '#24222d', topDark: '#17161f', legs: '#282632', shoe: '#17161f', sole: '#1f8fff', sleeve: 2, scale: 1.03, broad: 0.92, arm: 11.5, jaw: 0.86, cut: 0.96, brow: '#1b1419' },
  chicharro: { skin: '#f0c4a0', top: '#e3243a', topDark: '#a81528', legs: '#4a4b50', shoe: '#22212a', sleeve: 2, cuff: '#f7f3ea', scale: 1.0, broad: 0.98, arm: 12.8, jaw: 0.9, cut: 1, brow: '#3b2a22', iris: '#2f8fe0' },
  jokannon: { skin: '#eebf99', top: '#4b4d56', topDark: '#33353d', legs: '#42454d', shoe: '#4a2f22', sleeve: 2, scale: 0.98, broad: 1.0, arm: 12.8, jaw: 0.92, cut: 0.98, brow: '#16121a' },
  luismisil: { skin: '#d79d6f', top: '#1b1a22', topDark: '#0f0e15', legs: '#1b1a21', shoe: '#f5f2f6', sole: '#ff4fa8', sleeve: 1, scale: 0.97, broad: 0.95, arm: 12.4, jaw: 0.88, cut: 0.99, brow: '#120e12', eyes: 'none' },
  mesm: { skin: '#efbf98', top: '#f5f4f2', topDark: '#cfcfd8', legs: '#3d3d43', shoe: '#1d1c23', sleeve: 1, shorts: true, scale: 0.94, broad: 0.98, arm: 13, jaw: 0.94, cut: 1, brow: '#38241c', mouth: 'smirk' },
  roncero: { skin: '#eabb93', top: '#1c1b24', topDark: '#0e0d14', legs: '#1b1a22', shoe: '#0d0c12', sleeve: 2, cuff: '#f7f3ea', scale: 1.08, broad: 0.92, arm: 12, jaw: 0.8, cut: 0.97, brow: '#17111a' },
  cosanostra: { skin: '#edc09c', top: '#f4f3f5', topDark: '#c9c8d3', legs: '#9b9ba1', shoe: '#1b1a21', sleeve: 2, scale: 1.0, broad: 1.16, arm: 16, jaw: 0.96, cut: 1.08, brow: '#17131a' },
  leonidas: { skin: '#e2a878', top: '#e2a878', topDark: '#c4854f', legs: '#54565f', shoe: '#6b4428', sleeve: 0, scale: 1.03, broad: 1.22, arm: 17.5, jaw: 1.02, cut: 1.12, brow: '#4a2f1c', eyes: 'none', mouth: 'grin' },
  bauldozer: { skin: '#e8b28a', top: '#1d1c23', topDark: '#111017', legs: '#2c3444', shoe: '#1b1a21', sleeve: 1, scale: 1.04, broad: 1.2, arm: 17, jaw: 1.0, cut: 1.1, brow: '#4b4648', mouth: 'grin' },
  tomyhawk: { skin: '#eebd96', top: '#2f9a45', topDark: '#1d6d30', legs: '#3a435c', shoe: '#25242d', sole: '#d9d6de', sleeve: 2, rolled: true, scale: 0.92, broad: 1.04, arm: 14.2, jaw: 1.06, cut: 1, brow: '#1b161c', mouth: 'smirk' },
  monolito: { skin: '#dba679', top: '#201f27', topDark: '#121118', legs: '#201f27', shoe: '#111017', sleeve: 1, scale: 1.15, broad: 1.24, arm: 18, jaw: 1.08, cut: 1.12, brow: '#17131a' },
  alpixel: { skin: '#efc3a0', top: '#1a1922', topDark: '#0e0d15', legs: '#2f3d42', shoe: '#1a1920', sleeve: 1, shorts: true, scale: 1.05, broad: 0.92, arm: 11.5, jaw: 0.92, cut: 0.98, brow: '#5a3522', eyes: 'none' },
}

/** Everything the 12 share: trunk, limbs, fists, shoes and a plain face. */
export function base(s: Body, k: Look) {
  const { skin, top, broad: b, arm } = k, dark = k.topDark ?? top, pants = k.legs
  s.on('hips').box(pants, 54 * b, 34, 40, 0, 1, 0, 14).box(INK, 55 * b, 7, 41, 0, 15, 0, 3)
  s.on('chest').box(top, 57 * b, 40, 38, 0, 22, 0, 14).box(top, 78 * b, 50, 46, 0, 56, 0, 18).tube(skin, 14, 13, 24, 0, 86, -1)
  s.on('head').box(skin, 58, 62, 56, 0, 33, 0, 22).box(skin, 42, 20, 40, 0, 9, 5, 9).ball(skin, 8, -29, 31, -2, 0.6, 1, 1).ball(skin, 8, 29, 31, -2, 0.6, 1, 1)
  s.on('head', 0).box(skin, 9.5, 15, 13, 0, 27.5, 29, 4)
  if (k.eyes !== 'none') {
    s.on('eyes', 0)
    for (const x of [-12.5, 12.5]) s.box(INK, 18.5, 3.2, 5, x * 1.03, 6.6, 1.4, 1.2, 0, 0, Math.sign(x) * 0.12).ball('#ffffff', 8, x, 0, 0, 1, 0.92, 0.45).ball(k.iris ?? '#2a1a18', 4.4, x * 0.94, -0.4, 2.6, 1, 1.15, 0.45).ball('#ffffff', 1.4, x * 0.94 + 1.6, 1.8, 4.4)
  }
  for (const side of [-1, 1]) s.on(side < 0 ? 'browL' : 'browR', 0).box(k.brow ?? INK, 19, 5.5 * (k.browSize ?? 1), 6, 0, 0, 0, 2, 0, 0, side * 0.24)
  s.on('mouth', 0)
  if (k.mouth === 'grin') s.box('#6d1f26', 27, 11, 4, 0, 0, 0, 4).box('#ffffff', 24, 6.5, 5, 0, 1, 0.6, 2)
  else if (k.mouth === 'smirk') s.box('#7c2f2a', 19, 4, 4, 1, 0, 0, 2, 0, 0, 0.16).box('#ffffff', 11, 2, 4.4, 2, 0.8, 0.4, 0.5, 0, 0, 0.16)
  else s.box('#7c2f2a', 16, 3.6, 4, 0, 0, 0, 1.6)
  for (const side of ['L', 'R'] as const) {
    const u: Bone = `arm${side}`, f: Bone = `fore${side}`
    s.on(u).ball(k.sleeve ? top : skin, arm * 1.32, 0, -1).limb(k.sleeve === 2 ? top : skin, arm * 1.08, arm * 0.86, SIZE.arm)
    if (k.sleeve === 1) s.tube(top, arm * 1.36, arm * 1.24, 27, 0, -15).tube(dark, arm * 1.38, arm * 1.36, 4, 0, -28)
    s.on(f).limb(k.sleeve === 2 && !k.rolled ? top : skin, arm * 0.88, arm * 0.72, SIZE.fore - 8)
    if (k.rolled) s.tube(top, arm * 1.12, arm * 1.08, 15, 0, -6).tube(dark, arm * 1.16, arm * 1.14, 4, 0, -14)
    else if (k.sleeve === 2) s.tube(k.cuff ?? dark, arm * 0.95, arm * 0.92, 9, 0, -SIZE.fore + 9)
    // Fist: palm, knuckles and thumb.
    s.box(skin, 24, 22, 24, 0, -SIZE.fore - 6, 1, 9).box(skin, 25, 9, 10, 0, -SIZE.fore - 13, 9, 4).box(skin, 9, 15, 9, side === 'L' ? -10 : 10, -SIZE.fore - 4, 11, 4)
    const t: Bone = `thigh${side}`, h: Bone = `shin${side}`
    const big = 0.55 + 0.45 * arm / 13
    if (k.shorts) s.on(t).ball(pants, 21).tube(pants, 23, 21, 54, 0, -25).limb(skin, 15 * big, 13.5 * big, 30, 42).on(h).limb(skin, 14.5 * big, 10 * big, SIZE.shin - 6).tube('#f4f2f6', 11.5, 11, 9, 0, -SIZE.shin + 9)
    else s.on(t).limb(pants, 21 * big, 16.5 * big, SIZE.thigh).on(h).limb(pants, 17 * big, 13.5 * big, SIZE.shin - 8).tube(pants, 16 * big, 13.5 * big, 16, 0, -SIZE.shin + 8)
    s.on(`foot${side}`).box(k.shoe, 25, 20, 46, 0, -3, 8, 9).box(k.shoe, 22, 16, 26, 0, 6, -2, 8).box(k.sole ?? '#0c0b11', 27, 6, 50, 0, -10.5, 8, 2.5)
  }
}
const diamonds = (s: Body, mark: string, collar: string) => {
  // Argyle: a tall diamond in the middle and one at each side, touching at the corners.
  s.on('chest', 0).add(new THREE.CylinderGeometry(23, 23, 4, 4), mark, 0, 51, 22.8, Math.PI / 2, 0, 0, 1, 1, 1.35)
  for (const x of [-33.5, 33.5]) s.add(new THREE.CylinderGeometry(13, 13, 9, 4), mark, x, 51, 18, Math.PI / 2, Math.sign(x) * 0.35, 0, 1, 1, 1.75)
  s.on('chest').tube(collar, 18, 15, 16, 0, 84, 0).box(collar, 59, 10, 40, 0, 6, 0, 5)
}

const DETAIL: Record<FighterId, (s: Body, k: Look) => Tail> = {
  juanfranela: s => {
    // Beanie, thin moustache, tracksuit with ice-blue piping and the tape measure round the neck.
    s.on('head').ball('#22212c', 33.5, 0, 50, -1, 1, 1.06, 1).tube('#2c2b38', 35, 34, 19, 0, 55, -1, 0, 0, 22)
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; s.on('head', 0).box('#17161f', 2.4, 18, 2.4, Math.cos(a) * 34.6, 55, Math.sin(a) * 34.6 - 1, 0.6, 0, -a) }
    s.on('head', 0).box('#241a1c', 13, 3.2, 4, -6.5, 19.5, 28, 1.3, 0, 0, 0.24).box('#241a1c', 13, 3.2, 4, 6.5, 19.5, 28, 1.3, 0, 0, -0.24).box('#7d6358', 7, 5, 4, 0, 4, 25.5, 2)
    s.on('chest').ring('#1c1b24', 22, 10, 0, 82, -2, Math.PI / 2)
    s.on('chest', 0).box('#1f8fff', 2.6, 72, 3, 0, 40, 23.5, 1).box('#57d3ff', 7, 54, 3, -13, 57, 24, 1, 0, 0, 0.32).box('#57d3ff', 7, 54, 3, 13, 57, 24, 1, 0, 0, -0.32).box('#ffd23f', 10, 14, 5, 0, 29, 25, 1.5).on('chest').ring('#57d3ff', 21, 3.4, 0, 84, 2, Math.PI / 2 - 0.2)
    for (const side of ['L', 'R'] as const) { const x = side === 'L' ? 1 : -1; s.on(`arm${side}`, 0).box('#1f8fff', 3, 42, 5, x * 12, -22, 0, 1); s.on(`fore${side}`, 0).box('#1f8fff', 3, 34, 5, x * 10, -18, 0, 1); s.on(`thigh${side}`, 0).box('#1f8fff', 3, 54, 6, x * 18, -34, 0, 1); s.on(`shin${side}`, 0).box('#1f8fff', 3, 50, 6, x * 14.6, -34, 0, 1) }
    s.on('foreL', 0).tube('#dfe6f2', 0.8, 0.8, 26, 0, -SIZE.fore - 8, 22, Math.PI / 2).ball('#ff5fa8', 2.6, 0, -SIZE.fore - 8, 35)
    return 'none'
  },
  chicharro: s => {
    diamonds(s, '#f7f3ea', '#f7f3ea')
    s.on('head').hair('#4d3a31', 31, 43); s.on('head', 0).box('#8d705c', 60.5, 17, 40, 0, 44, -10, 8)
    s.on('chest').ring('#1b1a22', 21, 4.5, 0, 88, 0, Math.PI / 2 - 0.25).tube('#1b1a22', 11, 11, 10, -20, 84, 14, Math.PI / 2, 0).tube('#1b1a22', 11, 11, 10, 20, 84, 14, Math.PI / 2, 0).tube('#e3243a', 6, 6, 11, -20, 84, 14.6, Math.PI / 2, 0).tube('#e3243a', 6, 6, 11, 20, 84, 14.6, Math.PI / 2, 0)
    return 'none'
  },
  jokannon: s => {
    messy(s, '#1a171f', 9)
    glasses(s, '#15131a')
    stubble(s, '#5d4438'); s.on('head', 0).tube('#e2c08a', 1.1, 1.1, 20, 8, 14, 33, Math.PI / 2.3, -0.5)
    s.on('chest').ring('#33353d', 17, 5, 0, 81, 0, Math.PI / 2).box('#33353d', 60, 9, 41, 0, 4, 0, 4)
    for (const x of [-31, 31]) s.on('head', 0).ring('#15131a', 4, 1.6, x, 23, -1, 0, Math.PI / 2)
    // The printed gauntlet: layers, plates and big square knuckles.
    s.on('foreR').tube('#ff8a1f', 21, 17, 30, 0, -20)
    for (let i = 0; i < 5; i++) s.tube(i % 2 ? '#d96a0c' : '#ff9d3f', 20.5 + i * 0.5, 20 + i * 0.5, 3, 0, -10 - i * 6)
    s.box('#ff8a1f', 42, 36, 42, 0, -SIZE.fore - 8, 2, 10)
    for (const x of [-14, -4.6, 4.8, 14.2]) s.box('#ffa347', 8.4, 15, 14, x, -SIZE.fore - 20, 17, 3)
    s.box('#d96a0c', 13, 22, 15, 20, -SIZE.fore - 4, 14, 4).tube('#7a3a08', 5, 5, 6, 0, -SIZE.fore - 4, 23, Math.PI / 2)
    return 'none'
  },
  luismisil: s => {
    diamonds(s, '#f5f2f6', '#f5f2f6')
    // Tight curls over faded sides, aviators, hoops and the rocket trainers.
    s.on('head').hair('#15121a', 31, 46)
    for (let i = 0; i < 19; i++) { const a = i * 2.4, r = 6 + Math.sqrt(i) * 5.4; s.ball(i % 3 ? '#15121a' : '#2b2530', 8.5, Math.cos(a) * r, 69 - r * 0.32, Math.sin(a) * r * 0.9 - 2) }
    s.on('head', 0).box('#5b4336', 59.5, 20, 40, 0, 44, -9, 8).box('#c9ccd6', 50, 2.4, 4, 0, 45, 30, 1)
    for (const x of [-13, 13]) s.box('#14121a', 22, 18, 5, x, 37, 30, 7).box('#6d7f95', 8, 3, 1, x - 3, 41, 33, 0.8, 0, 0, 0.5)
    for (const x of [-31, 31]) s.ring('#ffd23f', 5, 1.2, x, 20, -1, 0, Math.PI / 2)
    stubble(s, '#7f5338')
    for (const side of ['L', 'R'] as const) s.on(`foot${side}`).box('#f5f2f6', 25, 24, 27, 0, 12, -3, 8).box('#ff4fa8', 26, 7, 16, 0, 3, 2, 2).on(`foot${side}`, 0).box('#ff4fa8', 26, 12, 6, 0, 14, -4, 2, 0.5)
    return 'none'
  },
  mesm: s => {
    messy(s, '#3b2620', 7); stubble(s, '#7d5a45')
    for (let i = 0; i < 15; i++) { const a = -0.35 + i / 14 * (Math.PI + 0.7); s.on('chest').ball('#ffcb2e', 4.6, Math.cos(a) * 21, 84 - Math.sin(a) * 27, 13 + Math.sin(a) * 13) }
    s.ball('#ffcb2e', 8, 0, 51, 26, 1, 1, 0.5).on('chest', 0).box('#8a5a08', 3, 9, 2, 0, 51, 30, 0.8)
    s.on('foreL').tube('#ffcb2e', 13, 13, 7, 0, -SIZE.fore + 10).tube('#fff3c4', 7, 7, 5, 0, -SIZE.fore + 10, 11, Math.PI / 2)
    return 'none'
  },
  roncero: s => {
    // Dinner jacket with satin lapels, blue bow tie, goatee, match and the long hair tied back.
    s.on('head').hair('#15111a', 32.5, 46, -5).box('#15111a', 61, 40, 26, 0, 38, -18, 12).box('#15111a', 8, 52, 18, -30, 26, -4, 4, 0, 0, -0.06).box('#15111a', 8, 52, 18, 30, 26, -4, 4, 0, 0, 0.06)
    s.on('head', 0).add(new THREE.ConeGeometry(9, 13, 4), '#15111a', 0, 62, 24, Math.PI - 0.5, 0, 0).box('#15111a', 21, 5, 5, 0, 20, 28, 2).box('#15111a', 5, 16, 5, -10, 12, 27.5, 2).box('#15111a', 5, 16, 5, 10, 12, 27.5, 2).box('#15111a', 17, 11, 7, 0, 4, 25.5, 3).tube('#e2c08a', 1.1, 1.1, 18, 8, 13, 34, Math.PI / 2.3, -0.4).ball('#ff4a3d', 2.4, 13, 17, 41)
    s.on('chest', 0).box('#f7f3ea', 24, 52, 4, 0, 56, 22.6, 1).box('#3c3a4c', 9, 56, 5, -15, 52, 23, 1, 0, 0, 0.3).box('#3c3a4c', 9, 56, 5, 15, 52, 23, 1, 0, 0, -0.3).ball(INK, 2, 0, 58, 25).ball(INK, 2, 0, 46, 25).box('#f7f3ea', 10, 6, 3, 25, 62, 23, 1)
    s.on('chest').box('#2f6bff', 14, 13, 8, -8, 80, 21, 3, 0, 0, 0.25).box('#2f6bff', 14, 13, 8, 8, 80, 21, 3, 0, 0, -0.25).box('#1f4bd0', 6, 8, 10, 0, 80, 21, 2).box('#1c1b24', 60, 26, 44, 0, 2, 0, 8)
    s.on('tail0').ball('#15111a', 9, 0, 0, 0).limb('#15111a', 9, 10, 34).on('tail1').limb('#15111a', 10, 7, 32, -4).on('tail2').limb('#15111a', 7, 2, 24, -4)
    return 'hair'
  },
  cosanostra: s => {
    // White hoodie, the long beard and a black coat over the shoulders.
    s.on('head').hair('#17131a', 31.5, 47).box('#17131a', 40, 13, 34, 0, 70, 1, 6).box('#17131a', 56, 24, 22, 0, 9, 18, 9).box('#17131a', 46, 38, 22, 0, -8, 27, 9).box('#17131a', 32, 36, 18, 0, -30, 34, 8)
    s.on('head', 0).box('#4c3c38', 60.4, 18, 38, 0, 44, -10, 6).box('#17131a', 25, 5, 5, 0, 20.5, 28.5, 2)
    s.on('chest').ring('#dedde6', 24, 11, 0, 82, -5, Math.PI / 2).box('#dedde6', 40, 21, 6, 0, 20, 19, 4).box('#17161d', 24, 62, 52, -39, 50, -4, 9).box('#17161d', 24, 62, 52, 39, 50, -4, 9)
    s.on('chest', 0).box('#c9c8d3', 2.4, 24, 3, -8, 66, 26, 1).box('#c9c8d3', 2.4, 24, 3, 8, 66, 26, 1)
    for (const side of ['L', 'R'] as const) s.on(`fore${side}`, 0).ring('#ffcb2e', 5, 1.8, -5, -SIZE.fore - 13, 11, 0, Math.PI / 2).ring('#ffcb2e', 5, 1.8, 5, -SIZE.fore - 13, 11, 0, Math.PI / 2)
    s.cloth('#17161d', '#34303c', 92, 130, 154)
    return 'cape'
  },
  leonidas: s => {
    // Bronze helmet over dark shades, bare chest, leather belt, boots and the red cape.
    const bronze = '#b98a3c', deep = '#7d5a20'
    s.on('head').box(bronze, 68, 40, 66, 0, 57, -2, 24).box(bronze, 12, 46, 46, -30, 24, -5, 5).box(bronze, 12, 46, 46, 30, 24, -5, 5).box(bronze, 62, 52, 14, 0, 28, -28, 6).box(deep, 10, 16, 70, 0, 75, -3, 4).box(deep, 71, 7, 69, 0, 43, -2, 3)
    s.on('head', 0).box('#120f16', 50, 13, 7, 0, 36, 29, 4).box('#8fa6c4', 12, 3, 1, -13, 38.5, 33.4, 0.8, 0, 0, 0.4).box('#8fa6c4', 12, 3, 1, 11, 38.5, 33.4, 0.8, 0, 0, 0.4)
    for (const x of [-30, -10, 10, 30]) s.ball('#e0b865', 2.2, x, 43, 33)
    s.on('chest').ball('#e9b283', 21, -18, 62, 14, 1, 0.75, 0.55).ball('#e9b283', 21, 18, 62, 14, 1, 0.75, 0.55).box('#6b4428', 65, 12, 44, 0, 3, 0, 4).box('#d9b04a', 16, 13, 6, 0, 3, 22, 2)
    s.on('chest', 0); for (const y of [40, 28, 17]) for (const x of [-8, 8]) s.box('#e9b283', 13, 9, 4, x, y, 18.4, 3)
    s.on('chest').ring('#c81e30', 25, 9, 0, 80, -2, Math.PI / 2 - 0.12)
    for (const side of ['L', 'R'] as const) s.on(`fore${side}`).tube('#6b4428', 13.5, 14, 18, 0, -SIZE.fore + 14).on(`shin${side}`).tube('#6b4428', 16, 18, 40, 0, -SIZE.shin + 24).tube('#8a5a38', 19, 19, 6, 0, -SIZE.shin + 44)
    s.cloth('#d0203a', '#8f1226', 84, 134, 154)
    return 'cape'
  },
  bauldozer: s => {
    // Hard hat, hi-vis vest and the flight case on the hip.
    s.on('head').ball('#ffd21f', 35, 0, 50, -1, 1, 0.84, 1.02).box('#ffd21f', 76, 5, 78, 0, 49, 5, 2.5).box('#f0b400', 13, 11, 60, 0, 76, -2, 4).box('#5a5152', 60.5, 14, 36, 0, 40, -12, 5)
    s.on('head', 0).box('#5a4a45', 25, 4.5, 5, 0, 20.8, 28.5, 2).box('#5a4a45', 12, 8, 6, 0, 3, 26, 3)
    s.on('chest').box('#e9f01c', 25, 78, 50, -26, 44, 0, 8).box('#e9f01c', 25, 78, 50, 26, 44, 0, 8).box('#e9f01c', 80, 74, 12, 0, 44, -20, 5)
    s.on('chest', 0).box('#dfe4ee', 26, 8, 52, -26.4, 22, 0, 2).box('#dfe4ee', 26, 8, 52, 26.4, 22, 0, 2).box('#dfe4ee', 7, 64, 52, -27, 52, 0.4, 2).box('#dfe4ee', 7, 64, 52, 27, 52, 0.4, 2)
    s.on('hips').box('#8b919d', 20, 44, 62, -46, -18, -14, 3).box('#c6ccd6', 22, 5, 64, -46, 0, -14, 1).box('#c6ccd6', 22, 5, 64, -46, -38, -14, 1).box('#1d1c23', 6, 7, 20, -46, 8, -14, 2)
    return 'none'
  },
  tomyhawk: s => {
    // Fringe, green jumper and the big axe, always in the rear hand.
    s.on('head').hair('#1d1a20', 33, 45, -3).box('#1d1a20', 61, 26, 34, 0, 42, -13, 8)
    for (let i = 0; i < 6; i++) s.box('#1d1a20', 11, 17, 8, -24 + i * 9.6, 53 - (i % 2) * 3, 27, 3, 0, 0, 0.18)
    s.on('chest').ring('#1d6d30', 17, 5, 0, 81, 0, Math.PI / 2).box('#1d6d30', 60, 9, 41, 0, 4, 0, 4)
    const y = 0 // The item hangs from the fist, not from the elbow.
    s.on('item').tube('#a8743a', 4.5, 4.5, 128, 0, y, 40, Math.PI / 2).tube('#6e4820', 5.4, 5.4, 22, 0, y, -12, Math.PI / 2).box('#8f97a5', 14, 22, 24, 0, y, 92, 3)
    s.box('#aeb6c4', 9, 40, 34, 0, y - 24, 92, 3).box('#e8ecf4', 5, 10, 46, 0, y - 46, 92, 2).box('#aeb6c4', 9, 24, 24, 0, y + 18, 92, 3)
    return 'none'
  },
  monolito: s => {
    // Doorman: fade, square beard, earpiece, armband and a torch that is always on.
    s.on('head').hair('#241d22', 31, 43).box('#1a151b', 52, 20, 18, 0, 6, 20, 7)
    s.on('head', 0).box('#6b4d3c', 60, 16, 40, 0, 48, -9, 6).box('#1a151b', 25, 5, 5, 0, 20.5, 28.5, 2).box('#1a151b', 6, 18, 14, -28, 14, 14, 2).box('#1a151b', 6, 18, 14, 28, 14, 14, 2).ball('#f4f2f6', 4, 31, 30, 5).tube('#f4f2f6', 1.4, 1.4, 34, 30, 12, -8)
    s.on('chest').box('#121118', 22, 20, 5, -19, 58, 22.5, 2).box('#121118', 22, 20, 5, 19, 58, 22.5, 2).box('#121118', 14, 10, 30, -12, 82, 8, 3, 0, 0.4).box('#121118', 14, 10, 30, 12, 82, 8, 3, 0, -0.4).box('#0d0c12', 65, 11, 43, 0, 4, 0, 4).box('#c6ccd6', 16, 11, 5, 0, 4, 22, 1.5)
    s.on('armL').tube('#ffd400', 22.5, 22, 15, 0, -18).on('armL', 0).box('#1a151b', 3, 7, 20, 22, -18, 0, 1)
    const y = -SIZE.fore - 6
    s.on('foreR').tube('#2b2a33', 6, 6, 40, 0, y, 12, Math.PI / 2).tube('#3d3b48', 11, 7, 14, 0, y, 38, -Math.PI / 2).on('foreR', 0).tube('#fff7cf', 9.5, 9.5, 3, 0, y, 46, Math.PI / 2)
    return 'none'
  },
  alpixel: s => {
    // Mirrored rainbow visor, RGB stripes and the camera on the lead hand.
    messy(s, '#6b4128', 5)
    const bands = ['#ff3b5c', '#ff9d2e', '#ffe23f', '#3fe07a', '#2ec8ff', '#7a5cff']
    s.on('head', 0).box('#15131a', 58, 17, 8, 0, 37, 26.5, 5); bands.forEach((c, i) => s.box(c, 9, 12, 4, -22.5 + i * 9, 37, 30, 1))
    stubble(s, '#a67a5c')
    s.on('chest', 0); ['#2f6bff', '#36c95f', '#ff3b4c'].forEach((c, i) => s.box(c, 79 - i * 2, 4, 47, 0, 60 - i * 8, 0, 2))
    const y = -SIZE.fore - 10
    s.on('foreL').box('#23222b', 38, 25, 20, 0, y - 6, 20, 4).tube('#0f0e14', 10, 11, 17, 0, y - 6, 36, Math.PI / 2).box('#23222b', 14, 9, 12, 0, y + 10, 20, 2).on('foreL', 0).tube('#2ec8ff', 7.4, 7.4, 2, 0, y - 6, 45, Math.PI / 2).ball('#ff3b4c', 2.2, 13, y + 8, 27)
    return 'none'
  },
}
/** Ruffled hair in tufts. */
function messy(s: Body, color: string, spike: number) {
  s.on('head').hair(color, 33, 45, -4).box(color, 62, 28, 34, 0, 42, -14, 9)
  for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2 + 0.3, r = i % 2 ? 24 : 19; s.add(new THREE.ConeGeometry(9, 14 + spike, 6), color, Math.cos(a) * r, 66 + (i % 3) * 2, Math.sin(a) * r - 1, Math.sin(a) * 0.95, 0, -Math.cos(a) * 0.95) }
  for (const x of [-16, -4, 9]) s.add(new THREE.ConeGeometry(8, 16 + spike, 6), color, x, 55, 26, Math.PI - 0.35, 0, 0.35)
}
function stubble(s: Body, color: string) { s.on('head', 0).box(color, 44, 13, 40, 0, 4.5, 6, 6).box(color, 21, 4, 4, 0, 20.5, 27.5, 1.6) }
function glasses(s: Body, color: string) {
  s.on('head', 0)
  for (const x of [-13.5, 13.5]) { s.box(color, 25, 3, 4, x, 46, 32, 1).box(color, 25, 3, 4, x, 29, 32, 1).box(color, 3, 19, 4, x - 11.5, 37.5, 32, 1).box(color, 3, 19, 4, x + 11.5, 37.5, 32, 1) }
  s.box(color, 6, 3, 4, 0, 40, 32, 1).box(color, 3, 3, 34, -29, 41, 16, 1).box(color, 3, 3, 34, 29, 41, 16, 1)
}

const ready = new Map<FighterId, Cast>()
/** The last four bodies stay modelled, so a rematch opens at once. Disposing the geometry only frees the graphics card. */
export function castOf(id: FighterId): Cast {
  const cast = ready.get(id) ?? buildCast(id)
  ready.delete(id); ready.set(id, cast)
  if (ready.size > 4) ready.delete(ready.keys().next().value!)
  return cast
}
export function buildCast(id: FighterId): Cast {
  const s = new Body(), look = LOOK[id]
  s.jaw = look.jaw ?? 1; base(s, look); s.wide = look.broad / (look.cut ?? look.broad)
  const tail = DETAIL[id](s, look)
  return { geometry: s.build(), tail, scale: look.scale, broad: look.broad }
}
