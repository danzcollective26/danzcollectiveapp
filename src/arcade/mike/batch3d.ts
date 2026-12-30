import * as THREE from 'three'
import type { Model } from './models3d.ts'

/** Shared by every material of the scene and refreshed once a frame. */
export type Shared = { uHole: { value: THREE.Vector4 }; uTime: { value: number }; uRim: { value: THREE.Color }; uSnow: { value: number }; uLift: { value: number } }

const VERTEX_HEAD = /* glsl */`
attribute vec4 aCol; attribute vec4 aHull; attribute float aBone; attribute vec4 aAnim; attribute vec3 aTint;
varying vec4 vCol; varying float vFlash; varying float vUp;
uniform float uHull;
#ifdef BONES
uniform sampler2D uBones;
mat4 boneRow(float row) {
  int x = int(aBone + .5) * 3, y = int(row + .5);
  vec4 a = texelFetch(uBones, ivec2(x, y), 0), b = texelFetch(uBones, ivec2(x + 1, y), 0), c = texelFetch(uBones, ivec2(x + 2, y), 0);
  return mat4(a.x, b.x, c.x, 0., a.y, b.y, c.y, 0., a.z, b.z, c.z, 0., a.w, b.w, c.w, 1.);
}
#endif
`
const boneOf = '#ifdef BONES\nmat4 bone = boneRow(aAnim.x) * (1. - aAnim.z) + boneRow(aAnim.y) * aAnim.z;\n#endif\n'
/** The see-through circle around Mike: anything nearer to the camera than him dissolves in a fine dither. */
const HOLE = /* glsl */`
#ifdef HOLE
{
  float k = 1. - length(gl_FragCoord.xy - uHole.xy) / uHole.z;
  if (k > 0. && gl_FragCoord.z < uHole.w) {
    ivec2 p = ivec2(gl_FragCoord.xy) & 3; int v = ((p.x ^ p.y) & 1) * 8 + (p.y & 1) * 4 + (((p.x ^ p.y) >> 1) & 1) * 2 + ((p.y >> 1) & 1);
    if (min(1., k * 3.) > (float(v) + .5) / 16.) discard;
  }
}
#endif
`

/** Body, ink outline and shadow materials that understand the packed models. */
export function modelMaterials(shared: Shared, bones: THREE.Texture | null, hole: boolean) {
  const uniforms = { uBones: { value: bones }, uHull: { value: 0 }, ...shared }, defines: Record<string, string> = {}
  if (bones) defines.BONES = ''
  if (hole) defines.HOLE = ''
  const body = new THREE.MeshLambertMaterial({ color: 0xffffff }); body.defines = { ...defines }
  body.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
      .replace('#include <beginnormal_vertex>', `${boneOf}vec3 objectNormal = normal;\n#ifdef BONES\nobjectNormal = mat3(bone) * objectNormal;\n#endif`)
      .replace('#include <begin_vertex>', `vec3 transformed = position;\n#ifdef BONES\ntransformed = (bone * vec4(transformed, 1.)).xyz;\n#endif\nvec3 paint = aCol.a > .3 && aCol.a < .7 ? aTint * (.35 + aCol.g * 1.25) : aCol.rgb; vCol = vec4(pow(paint, vec3(2.2)), smoothstep(.7, 1., aCol.a)); vFlash = aAnim.w; vUp = normalize(mat3(instanceMatrix) * objectNormal).y;`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCol; varying float vFlash; varying float vUp; uniform vec4 uHole; uniform vec3 uRim; uniform float uSnow, uLift;')
      .replace('#include <color_fragment>', `diffuseColor.rgb = vCol.rgb;\n#ifdef HOLE\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .68, .9), uSnow * smoothstep(.45, .7, vUp) * (1. - vCol.a));\n#endif\n${HOLE}`)
      .replace('#include <opaque_fragment>', /* glsl */`
        // A warm light from behind catches the upper edges, like a lamp over a model table.
        float edge = pow(1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), 3.) * smoothstep(-.1, .7, vNormal.y);
        #ifndef HOLE
        outgoingLight *= uLift; // the cast is lit a little more than the street, so nobody gets lost in the dark
        #endif
        outgoingLight += uRim * edge * (.25 + vCol.rgb);
        outgoingLight = mix(outgoingLight, vCol.rgb * 1.9, vCol.a);
        outgoingLight = vFlash < 0. ? mix(outgoingLight, vec3(1., .08, .12), -vFlash) : mix(outgoingLight, vec3(1.25), vFlash);
        #include <opaque_fragment>`)
  }
  const edge = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide }); edge.defines = { ...defines }
  edge.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms, { uHull: { value: 1.05 } })
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
      .replace('#include <begin_vertex>', `${boneOf}vec3 transformed = position; vec3 grow = aHull.xyz;\n#ifdef BONES\ntransformed = (bone * vec4(transformed, 1.)).xyz; grow = mat3(bone) * grow;\n#endif\ntransformed += normalize(grow + 1e-5) * uHull * aHull.w; vec3 paint = aCol.a > .3 && aCol.a < .7 ? aTint * (.35 + aCol.g * 1.25) : aCol.rgb; vCol = vec4(pow(paint, vec3(2.2)) * .1 + vec3(.012, .004, .024), aHull.w);`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCol; varying float vFlash; uniform vec4 uHole;')
      .replace('#include <color_fragment>', `if (vCol.a < .004) discard; diffuseColor.rgb = vCol.rgb;${HOLE}`)
  }
  const depth = new THREE.MeshDepthMaterial(); depth.defines = bones ? { BONES: '' } : {}
  depth.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`).replace('#include <begin_vertex>', `${boneOf}vec3 transformed = position;\n#ifdef BONES\ntransformed = (bone * vec4(transformed, 1.)).xyz;\n#endif`)
  }
  const key = `mm${bones ? 1 : 0}${hole ? 1 : 0}`; body.customProgramCacheKey = () => `${key}b`; edge.customProgramCacheKey = () => `${key}e`; depth.customProgramCacheKey = () => `${key}d`
  return { body, edge, depth, dispose() { body.dispose(); edge.dispose(); depth.dispose() } }
}
export type ModelMaterials = { body: THREE.Material; edge: THREE.Material; depth: THREE.Material; dispose: () => void }

/**
 * A flat figure with a sticker edge, painted only where something nearer to the camera covers the model.
 * Drawn before the model itself and without touching the depth, so it never shows over the model.
 */
export function ghostMaterials(shared: Shared, bones: THREE.Texture, fill: number, line: number): ModelMaterials {
  const flat = (color: number, hull: number, side: THREE.Side) => {
    const m = new THREE.MeshBasicMaterial({ color, side, fog: false, depthFunc: THREE.GreaterDepth, depthWrite: false }); m.defines = { BONES: '' }
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uBones: { value: bones }, ...shared }, { uHull: { value: hull } })
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
        .replace('#include <begin_vertex>', `${boneOf}vec3 transformed = (bone * vec4(position, 1.)).xyz; transformed += normalize(mat3(bone) * aHull.xyz + 1e-5) * uHull * aHull.w;`)
    }
    m.customProgramCacheKey = () => 'mmghost'; return m
  }
  const body = flat(fill, 0, THREE.FrontSide), edge = flat(line, 2.6, THREE.BackSide), depth = new THREE.MeshDepthMaterial()
  return { body, edge, depth, dispose() { body.dispose(); edge.dispose(); depth.dispose() } }
}

/** A thick line of one colour around a model, behind it: the sticker edge that only the hero has. */
export function haloMaterials(shared: Shared, bones: THREE.Texture, color: number, width: number): ModelMaterials {
  const hull = (paints: boolean) => {
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, fog: false, depthWrite: !paints, colorWrite: paints }); m.defines = { BONES: '' }
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uBones: { value: bones }, ...shared }, { uHull: { value: width } })
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
        .replace('#include <begin_vertex>', `${boneOf}vec3 transformed = (bone * vec4(position, 1.)).xyz; transformed += normalize(mat3(bone) * aHull.xyz + 1e-5) * uHull * aHull.w;`)
    }
    m.customProgramCacheKey = () => 'mmhalo'; return m
  }
  // First the colour, under the hero; after him, only its depth, so what lies on the street cannot paint over it.
  const body = hull(true), edge = hull(false), depth = new THREE.MeshDepthMaterial()
  return { body, edge, depth, dispose() { body.dispose(); edge.dispose(); depth.dispose() } }
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), T = new THREE.Vector3(), S = new THREE.Vector3()
/** Many copies of one model in two draw calls: the body and its ink line. Refilled every frame. */
export class Batch {
  readonly body: THREE.InstancedMesh; readonly edge: THREE.InstancedMesh | null; readonly geometry: THREE.BufferGeometry
  n = 0
  /** Characters keep their ink line at every quality. */
  readonly cast: boolean
  private anim: THREE.InstancedBufferAttribute; private tint: THREE.InstancedBufferAttribute; private max: number
  constructor(scene: THREE.Object3D, model: Model, materials: ModelMaterials, max: number, outline = true, cast = false) {
    this.max = max; this.cast = cast
    const g = this.geometry = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(model.geometry.attributes)) g.setAttribute(k, a); g.setIndex(model.geometry.index)
    this.anim = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.tint = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3)
    for (const a of [this.anim, this.tint]) a.setUsage(THREE.DynamicDrawUsage)
    g.setAttribute('aAnim', this.anim); g.setAttribute('aTint', this.tint)
    this.body = new THREE.InstancedMesh(g, materials.body, max); this.body.customDepthMaterial = materials.depth; this.body.castShadow = this.body.receiveShadow = true
    this.edge = outline ? new THREE.InstancedMesh(g, materials.edge, 0) : null
    this.body.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    for (const m of [this.body, this.edge]) if (m) { m.frustumCulled = false; m.count = 0; scene.add(m) }
    if (this.edge) this.edge.instanceMatrix = this.body.instanceMatrix
  }
  /** Later orders are drawn over earlier ones; the ink line can go before its body. */
  order(body: number, edge = body) { this.body.renderOrder = body; if (this.edge) this.edge.renderOrder = edge; return this }
  reset() { this.n = 0 }
  /** Position in game units (z is the game's y), turn around the vertical, tilt forwards and to the side, size, and squash. */
  add(x: number, y: number, z: number, yaw: number, size: number, o: { pitch?: number; roll?: number; squash?: number; a?: number; b?: number; mix?: number; flash?: number; tint?: THREE.Color } = {}) {
    if (this.n >= this.max) return
    const i = this.n++, q = o.squash ?? 1
    M.compose(T.set(x, y, z), Q.setFromEuler(E.set(o.pitch ?? 0, yaw, o.roll ?? 0)), S.set(size / Math.sqrt(q), size * q, size / Math.sqrt(q))); this.body.setMatrixAt(i, M)
    this.anim.setXYZW(i, o.a ?? 0, o.b ?? 0, o.mix ?? 0, o.flash ?? 0); if (o.tint) this.tint.setXYZ(i, o.tint.r, o.tint.g, o.tint.b)
  }
  /** Sends only what is in use. */
  flush(outline: boolean) {
    this.body.count = this.n; this.body.visible = this.n > 0
    if (this.edge) { this.edge.count = this.n; this.edge.visible = outline && this.n > 0 }
    if (!this.n) return
    for (const [a, size] of [[this.body.instanceMatrix, 16], [this.anim, 4], [this.tint, 3]] as const) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * size); a.needsUpdate = true }
  }
  dispose() { this.body.removeFromParent(); this.edge?.removeFromParent(); this.body.dispose(); this.geometry.dispose() }
}

/** Shapes drawn by the sprite shader, without any picture. */
export const GLOW = 0, RING = 1, DISC = 2, STAR = 3, CARD = 4, PUFF = 5, SHADE = 6
/**
 * Flat shapes for light, smoke, sparks, warnings and health bars: one draw call for all of them.
 * `flat` ones lie on the street; the rest face the camera. Colours are premultiplied, so alpha 0 adds light.
 */
export class Sprites {
  readonly mesh: THREE.Mesh; n = 0
  private a: Float32Array; private b: Float32Array; private c: Float32Array; private attrs: THREE.InstancedBufferAttribute[]; private max: number
  constructor(scene: THREE.Object3D, max: number, flat: boolean, order: number) {
    this.max = max
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3])
    this.a = new Float32Array(max * 4); this.b = new Float32Array(max * 4); this.c = new Float32Array(max * 4)
    this.attrs = [this.a, this.b, this.c].map((v, i) => { const t = new THREE.InstancedBufferAttribute(v, 4); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(['aPos', 'aBox', 'aInk'][i], t); return t })
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: flat, polygonOffsetFactor: -2, polygonOffsetUnits: -8, defines: flat ? { FLAT: '' } : {},
      vertexShader: /* glsl */`attribute vec4 aPos, aBox, aInk; varying vec2 vUv; varying vec4 vInk; varying float vShape;
        void main() { vUv = position.xy; vInk = aInk; vShape = aBox.z; float c = cos(aBox.w), s = sin(aBox.w); vec2 p = position.xy * aBox.xy; p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
        #ifdef FLAT
          gl_Position = projectionMatrix * viewMatrix * vec4(aPos.xyz + vec3(p.x, 0., p.y), 1.);
        #else
          vec4 v = viewMatrix * vec4(aPos.xyz, 1.); v.xy += p; v.z += aPos.w; gl_Position = projectionMatrix * v;
        #endif
        }`,
      fragmentShader: /* glsl */`varying vec2 vUv; varying vec4 vInk; varying float vShape;
        void main() { float r = length(vUv), k = 1.; int s = int(vShape + .5); float w = fwidth(r) * 1.2;
          if (s == 0) { k = max(0., 1. - r); k *= k; } else if (s == 1) k = smoothstep(1., 1. - w, r) * smoothstep(.86 - w, .86, r); else if (s == 2) k = smoothstep(1., 1. - w, r);
          else if (s == 3) { float a = atan(vUv.x, vUv.y); k = step(r, mix(.42, 1., abs(fract(a / 6.28318 * 5. + .5) * 2. - 1.) < .5 ? 1. - 2. * abs(fract(a / 6.28318 * 5. + .5) - .5) * 1.6 : .1)); }
          else if (s == 5) k = smoothstep(1., .55, r); else if (s == 6) k = smoothstep(1., .25, r);
          if (k <= .002) discard; gl_FragColor = vec4(vInk.rgb * k, vInk.a * k);
        }`,
    })
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; scene.add(this.mesh)
  }
  reset() { this.n = 0 }
  /** `alpha` covers what is behind and `light` is how much colour arrives: light 1 with alpha 0 only glows. */
  add(shape: number, x: number, y: number, z: number, w: number, h: number, color: THREE.Color, alpha: number, light = alpha, rot = 0, pull = 0) {
    if (this.n >= this.max) return
    const i = this.n++ * 4; this.a[i] = x; this.a[i + 1] = y; this.a[i + 2] = z; this.a[i + 3] = pull; this.b[i] = w; this.b[i + 1] = h; this.b[i + 2] = shape; this.b[i + 3] = rot
    this.c[i] = color.r * light; this.c[i + 1] = color.g * light; this.c[i + 2] = color.b * light; this.c[i + 3] = alpha
  }
  flush() { (this.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = this.n; this.mesh.visible = this.n > 0; for (const a of this.attrs) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true } }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose() }
}
/** A colour kept in screen values (not converted), because the shaders above work with them. */
export const ink = (hex: string) => { const n = parseInt(hex.slice(1), 16), c = new THREE.Color(); c.r = (n >> 16) / 255; c.g = ((n >> 8) & 255) / 255; c.b = (n & 255) / 255; return c }
