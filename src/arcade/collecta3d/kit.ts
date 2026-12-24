import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

/**
 * Collecta 3D kit: the comic look of the approved cover (flat steps of light, black ink outlines,
 * coloured rims) built only from code. Every model is one merged geometry with vertex colours, so a
 * whole stage costs a few dozen draw calls.
 */
export const INK = 0x0b0812
const colorOf = (value: THREE.ColorRepresentation) => new THREE.Color(value)

/** Collects coloured primitives and merges them into a single geometry. */
export class Sculpt {
  private parts: THREE.BufferGeometry[] = []
  add(geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    geometry.dispose()
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name)
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)))
    const c = colorOf(color), count = g.attributes.position.count, colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) colors.set([c.r, c.g, c.b], i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    this.parts.push(g)
    return this
  }
  box(color: THREE.ColorRepresentation, w: number, h: number, d: number, x = 0, y = 0, z = 0, round = .04, rx = 0, ry = 0, rz = 0) {
    const r = Math.min(round, w / 2.01, h / 2.01, d / 2.01)
    return this.add(r > .004 ? new RoundedBoxGeometry(w, h, d, 1, r) : new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz)
  }
  tube(color: THREE.ColorRepresentation, r: number, h: number, x = 0, y = 0, z = 0, rx = 0, rz = 0, sides = 16, top = r) {
    return this.add(new THREE.CylinderGeometry(top, r, h, sides), color, x, y, z, rx, 0, rz)
  }
  ball(color: THREE.ColorRepresentation, r: number, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
    return this.add(new THREE.SphereGeometry(r, 16, 12), color, x, y, z, 0, 0, 0, sx, sy, sz)
  }
  ring(color: THREE.ColorRepresentation, r: number, thickness: number, x = 0, y = 0, z = 0, rx = 0, ry = 0) {
    return this.add(new THREE.TorusGeometry(r, thickness, 6, 24), color, x, y, z, rx, ry)
  }
  /** The DANZ daisy: eight petals and a centre, lying on the XY plane and facing +Z before rotation. */
  flower(color: THREE.ColorRepresentation, center: THREE.ColorRepresentation, size: number, x: number, y: number, z: number, rx = 0, ry = 0) {
    const turn = new THREE.Euler(rx, ry, 0), at = (dx: number, dy: number, dz: number) => new THREE.Vector3(dx, dy, dz).applyEuler(turn).add(new THREE.Vector3(x, y, z))
    for (let n = 0; n < 8; n++) {
      const a = n / 8 * Math.PI * 2, p = at(Math.cos(a) * size * .62, Math.sin(a) * size * .62, 0)
      const petal = new THREE.CircleGeometry(size * .27, 8)
      petal.scale(1.3, .82, 1); petal.rotateZ(a)
      this.add(petal, color, p.x, p.y, p.z, rx, ry)
    }
    const c = at(0, 0, size * .02)
    return this.add(new THREE.CircleGeometry(size * .24, 12), center, c.x, c.y, c.z, rx, ry)
  }
  build() { const g = mergeGeometries(this.parts); this.parts.forEach(p => p.dispose()); this.parts = []; return g }
}

/** Inverted hull: the same silhouette pushed out along smooth normals and drawn from the inside in ink. */
export function inkHull(geometry: THREE.BufferGeometry, thickness: number) {
  const bare = new THREE.BufferGeometry()
  bare.setAttribute('position', geometry.attributes.position.clone())
  const g = mergeVertices(bare, .002)
  g.computeVertexNormals()
  const p = g.attributes.position, n = g.attributes.normal
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * thickness, p.getY(i) + n.getY(i) * thickness, p.getZ(i) + n.getZ(i) * thickness)
  g.deleteAttribute('normal'); bare.dispose()
  return g
}

export type Model = { geometry: THREE.BufferGeometry; hull: THREE.BufferGeometry }
export function model(sculpt: Sculpt, ink = .022): Model { const geometry = sculpt.build(); return { geometry, hull: inkHull(geometry, ink) } }

/** Shared materials of one scene. `rim` is the colour of the club light behind everything. */
export function createMaterials(rim: number) {
  const steps = new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 214, 214, 214, 255, 255, 255, 255, 255])
  const gradient = new THREE.DataTexture(steps, 4, 1, THREE.RGBAFormat)
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter; gradient.needsUpdate = true
  const uniforms = { uRim: { value: colorOf(rim) }, uTime: { value: 0 }, uBounce: { value: 0 } }
  const rimmed = (material: THREE.MeshToonMaterial, dance = false) => {
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, uniforms)
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim;')
        .replace('#include <opaque_fragment>', 'float rimLight = smoothstep(.62, .8, 1. - max(0., dot(normalize(normal), normalize(vViewPosition)))) * max(0., normal.y * .6 + .4);\noutgoingLight += uRim * rimLight * .55;\n#include <opaque_fragment>')
      // The crowd dances on the GPU: each body hops with its own phase, no matrices are rewritten.
      if (dance) shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uBounce;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat beat = uTime * 6.8 + instanceMatrix[3].x * 2.7 + instanceMatrix[3].z * 1.9;\ntransformed.y += abs(sin(beat)) * uBounce;\ntransformed.x += sin(beat * .5) * uBounce * .6 * position.y;\n#endif')
    }
    material.customProgramCacheKey = () => `collecta-toon-${dance}`
    return material
  }
  const toon = rimmed(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gradient }))
  const crowd = rimmed(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gradient }), true)
  const ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  return { toon, crowd, ink, glow, uniforms, gradient }
}
export type Materials = ReturnType<typeof createMaterials>

/** A model placed many times: toon body plus ink outline, both instanced. */
export class Stamp {
  readonly body: THREE.InstancedMesh; readonly line: THREE.InstancedMesh
  constructor(parent: THREE.Object3D, m: Model, materials: Materials, max: number, material: THREE.Material = materials.toon) {
    this.body = new THREE.InstancedMesh(m.geometry, material, max)
    this.line = new THREE.InstancedMesh(m.hull, materials.ink, max)
    this.line.instanceMatrix = this.body.instanceMatrix
    this.body.castShadow = this.body.receiveShadow = true
    // Instances move every round; skip per-object culling, the whole stage is on screen anyway.
    this.body.frustumCulled = this.line.frustumCulled = false
    this.body.count = this.line.count = 0
    parent.add(this.body, this.line)
  }
  /** Multiplies every instance's colours, e.g. to push scenery into the dark. */
  shade(level: number) { const c = new THREE.Color(level, level, level); for (let i = 0; i < this.body.instanceMatrix.count; i++) this.body.setColorAt(i, c); return this }
  place(matrices: readonly THREE.Matrix4[]) {
    const count = Math.min(matrices.length, this.body.instanceMatrix.count)
    for (let i = 0; i < count; i++) this.body.setMatrixAt(i, matrices[i])
    this.body.count = this.line.count = count
    this.body.instanceMatrix.needsUpdate = true
  }
}
export const matrixAt = (x: number, y: number, z: number, ry = 0, scale = 1, sy = scale) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(scale, sy, scale))

export function canvasTexture(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h
  paint(canvas.getContext('2d')!)
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4
  return texture
}
export const css = (color: number, alpha = 1) => `rgba(${color >> 16 & 255},${color >> 8 & 255},${color & 255},${alpha})`
export function paintFlower(c: CanvasRenderingContext2D, x: number, y: number, size: number, petals: string, center: string) {
  c.fillStyle = petals
  for (let n = 0; n < 8; n++) { const a = n / 8 * Math.PI * 2; c.beginPath(); c.ellipse(x + Math.cos(a) * size * .62, y + Math.sin(a) * size * .62, size * .35, size * .23, a, 0, Math.PI * 2); c.fill() }
  c.fillStyle = center; c.beginPath(); c.arc(x, y, size * .24, 0, Math.PI * 2); c.fill()
}
export const softDot = () => canvasTexture(64, 64, c => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = g; c.fillRect(0, 0, 64, 64)
})
const pillText = (c: CanvasRenderingContext2D, text: string, font: string) => { c.font = font; return Math.ceil(c.measureText(text).width) }

/** Name tags and comic words. Textures are cached by text, so the round timer never repaints them. */
export class Words {
  private cache = new Map<string, { texture: THREE.Texture; ratio: number }>()
  tag(text: string, color: number) {
    return this.get(`t:${text}:${color}`, () => {
      const font = '900 44px system-ui, Arial, sans-serif', probe = document.createElement('canvas').getContext('2d')!, w = pillText(probe, text, font) + 44
      return { ratio: w / 68, texture: canvasTexture(w, 68, c => { c.fillStyle = '#0b0812'; c.beginPath(); c.roundRect(0, 0, w, 68, 20); c.fill(); c.fillStyle = css(color); c.beginPath(); c.roundRect(5, 5, w - 10, 58, 16); c.fill(); c.fillStyle = '#0b0812'; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, 37) }) }
    })
  }
  shout(text: string, color: number) {
    return this.get(`s:${text}:${color}`, () => {
      const font = 'italic 900 72px Impact, "Arial Narrow", sans-serif', probe = document.createElement('canvas').getContext('2d')!, w = pillText(probe, text, font) + 60
      return { ratio: w / 110, texture: canvasTexture(w, 110, c => { c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 18; c.strokeStyle = '#0b0812'; c.strokeText(text, w / 2, 58); c.fillStyle = css(color); c.fillText(text, w / 2, 58) }) }
    })
  }
  private get(key: string, make: () => { texture: THREE.Texture; ratio: number }) { let hit = this.cache.get(key); if (!hit) { hit = make(); this.cache.set(key, hit) } return hit }
  dispose() { for (const { texture } of this.cache.values()) texture.dispose(); this.cache.clear() }
}

/** Frees every geometry, material and texture under a node once. */
export function disposeTree(root: THREE.Object3D) {
  const seen = new Set<{ dispose: () => void }>()
  root.traverse(node => {
    const mesh = node as THREE.Mesh
    if (mesh.geometry) seen.add(mesh.geometry)
    for (const material of Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []) {
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) seen.add(value)
      seen.add(material)
    }
    if (node instanceof THREE.InstancedMesh) seen.add(node)
    if (node instanceof THREE.Light) seen.add(node)
  })
  seen.forEach(item => item.dispose())
}
