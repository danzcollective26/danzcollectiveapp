import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

/**
 * v11 SELLO DE CLUB: the comic look DANZPORTER shares with LA FUGA and DANZ Collecta. Three flat steps of
 * light, black ink contours, a cream "sticker" edge on whoever races, and neon that is simply unlit colour.
 * Presentation only: nothing here is read by the race.
 */
export const INK = '#0b0716', CREAM = '#fff8e6'

let steps: THREE.DataTexture | null = null
function gradient() {
  if (!steps) { steps = new THREE.DataTexture(new Uint8Array([88, 88, 88, 255, 172, 172, 172, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true }
  return steps
}
export function toon(color: THREE.ColorRepresentation, extra: THREE.MeshToonMaterialParameters = {}) { return new THREE.MeshToonMaterial({ color, gradientMap: gradient(), ...extra }) }

/** Same colour, map and transparency as a standard material, drawn with flat steps. Cheaper than PBR, too. */
function toonOf(m: THREE.MeshStandardMaterial): THREE.MeshToonMaterial {
  const t = toon(m.color, {
    map: m.map, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, emissiveMap: m.emissiveMap, alphaMap: m.alphaMap, alphaTest: m.alphaTest,
    transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite, side: m.side, vertexColors: m.vertexColors,
    polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits,
  })
  return t
}
/** Swaps every lit material under a node. Shared materials stay shared, so batching still works. */
export function toonify(root: THREE.Object3D) {
  const done = new Map<THREE.Material, THREE.Material>()
  const swap = (m: THREE.Material) => {
    if (!(m instanceof THREE.MeshStandardMaterial)) return m
    let t = done.get(m); if (!t) { t = toonOf(m); done.set(m, t) }
    return t
  }
  root.traverse(o => { if (o instanceof THREE.Mesh) o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material) })
  done.forEach((_, old) => old.dispose())
}

/**
 * Contour: the silhouette pushed out along smooth normals and seen from the inside. The width follows the
 * distance, so a kart at the far end of the straight keeps its line. `behind` pushes it back in depth: only
 * the part outside the silhouette survives, which is how the cream edge wraps the whole kart and not each piece.
 */
function contour(color: string, near: number, far: number, behind: number) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, fog: true })
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <begin_vertex>', `vec4 anchor = vec4(position, 1.); vec3 unscale = vec3(1.);
#ifdef USE_INSTANCING
anchor = instanceMatrix * anchor;
unscale = 1. / vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
#endif
vec3 transformed = position + normal * unscale * (isOrthographic ? ${near.toFixed(2)} : clamp(-(modelViewMatrix * anchor).z * .0062, ${near.toFixed(2)}, ${far.toFixed(2)}));`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${behind ? `if (!isOrthographic) { vec4 back = projectionMatrix * (mvPosition - vec4(0., 0., ${behind.toFixed(1)}, 0.)); gl_Position.z = back.z / back.w * gl_Position.w; }` : ''}`)
  }
  m.customProgramCacheKey = () => `contour/${near}/${far}/${behind}`
  return m
}
/** Bare silhouette (positions and smooth normals only) of one or several geometries. */
function silhouette(parts: THREE.BufferGeometry[]) {
  const bare = parts.map(g => {
    const p = g.index ? g.toNonIndexed() : g, b = new THREE.BufferGeometry()
    b.setAttribute('position', p.attributes.position.clone()); if (p !== g) p.dispose()
    return b
  })
  const joined = bare.length > 1 ? mergeGeometries(bare) : bare[0]
  const g = mergeVertices(joined, .01); g.computeVertexNormals()
  bare.forEach(b => b.dispose()); joined.dispose()
  return g
}
const solid = (o: THREE.Object3D): o is THREE.Mesh => o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && o.material instanceof THREE.MeshToonMaterial && !o.material.transparent && o.material.side === THREE.FrontSide && !(o.geometry instanceof THREE.PlaneGeometry)

/** Ink on every moving part of a kart plus the cream edge around the whole of it. Returns the contour meshes. */
export function stickerKart(root: THREE.Object3D): THREE.Mesh[] {
  const ink = contour(INK, .55, 1.6, 0), cream = contour(CREAM, 1.5, 4.6, 9), byParent = new Map<THREE.Object3D, THREE.Mesh[]>(), out: THREE.Mesh[] = []
  root.updateMatrixWorld(true)
  root.traverse(o => { if (solid(o) && o.parent && o.visible) byParent.set(o.parent, [...(byParent.get(o.parent) ?? []), o]) })
  for (const [parent, meshes] of byParent) {
    const parts = meshes.map(m => { m.updateMatrix(); return m.geometry.clone().applyMatrix4(m.matrix) })
    const g = silhouette(parts); parts.forEach(p => p.dispose())
    for (const material of [ink, cream]) { const line = new THREE.Mesh(g, material); line.castShadow = line.receiveShadow = false; line.userData.contour = true; parent.add(line); out.push(line) }
  }
  return out
}
/** Ink around the scenery: one draw call for everything static and one per instanced set. */
export function inkScenery(scene: THREE.Object3D, skip: ReadonlySet<THREE.Object3D>) {
  const ink = contour(INK, .6, 2, 0), still: THREE.BufferGeometry[] = [], lines: THREE.Mesh[] = []
  scene.updateMatrixWorld(true)
  for (const o of [...scene.children]) {
    if (skip.has(o)) continue
    if (o instanceof THREE.InstancedMesh) {
      if (!(o.material instanceof THREE.MeshToonMaterial) || o.material.transparent || o.count < 1) continue
      const line = new THREE.InstancedMesh(silhouette([o.geometry]), ink, 1)
      line.instanceMatrix = o.instanceMatrix; line.count = o.count; line.frustumCulled = o.frustumCulled; lines.push(line)
    } else if (solid(o)) still.push(o.geometry.clone().applyMatrix4(o.matrixWorld))
  }
  // Set pieces that stay as groups (they spin, bob or hang over the road): one line per group.
  for (const top of scene.children) {
    if (skip.has(top) || !(top instanceof THREE.Group)) continue
    const byParent = new Map<THREE.Object3D, THREE.Mesh[]>()
    top.traverse(o => { if (solid(o) && o.parent) byParent.set(o.parent, [...(byParent.get(o.parent) ?? []), o]) })
    for (const [parent, meshes] of byParent) {
      const parts = meshes.map(m => { m.updateMatrix(); return m.geometry.clone().applyMatrix4(m.matrix) }), line = new THREE.Mesh(silhouette(parts), ink)
      parts.forEach(p => p.dispose()); line.castShadow = line.receiveShadow = false; parent.add(line)
    }
  }
  if (still.length) { lines.push(new THREE.Mesh(silhouette(still), ink)); still.forEach(g => g.dispose()) }
  for (const line of lines) { line.castShadow = line.receiveShadow = false; scene.add(line) }
}

export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; draw(canvas.getContext('2d')!)
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }

export type SkyLook = { top: string; middle: string; low: string; neon: string; second: string; night: boolean; line: 'port' | 'city' | 'hills' | 'stage' }
/**
 * The sky is a real dome around the race, so the horizon stays put when the camera turns: stars and a daisy
 * moon at night, the sun by day, and the skyline of each circuit with its windows lit.
 */
export function skyDome(look: SkyLook) {
  const W = 2048, H = 512, horizon = H * .62
  const map = paint(W, H, c => {
    const g = c.createLinearGradient(0, 0, 0, horizon); g.addColorStop(0, look.top); g.addColorStop(.62, look.middle); g.addColorStop(1, look.low); c.fillStyle = g; c.fillRect(0, 0, W, H)
    if (look.night) for (let n = 0; n < 420; n++) { c.fillStyle = `rgba(255,248,230,${.25 + hash(n) * .7})`; const r = hash(n + 9) > .93 ? 2.4 : 1.2; c.fillRect(hash(n + 3) * W, hash(n + 5) ** 1.3 * horizon * .9, r, r) }
    // Moon (or sun): the DANZ daisy.
    for (const x of [W * .2, W * .7]) {
      const y = horizon * (look.night ? .5 : .56), r = 34
      const halo = c.createRadialGradient(x, y, r * .5, x, y, r * 4); halo.addColorStop(0, look.night ? `${look.neon}88` : '#fff8e699'); halo.addColorStop(1, `${look.neon}00`); c.fillStyle = halo; c.fillRect(x - r * 4, y - r * 4, r * 8, r * 8)
      c.fillStyle = CREAM; for (let n = 0; n < 8; n++) { const a = n * Math.PI / 4; c.beginPath(); c.ellipse(x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .42, r * .27, a, 0, 7); c.fill() }
      c.fillStyle = look.night ? look.neon : '#ffd23f'; c.beginPath(); c.arc(x, y, r * .3, 0, 7); c.fill()
    }
    // Two layers of skyline; it repeats four times around so there is always something behind the next bend.
    const mix = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`
    for (const layer of [0, 1]) {
      const body = look.night ? mix(look.low, INK, layer ? .82 : .45) : mix(look.low, look.top, layer ? .75 : .4), lit = [look.neon, look.second, CREAM]
      c.fillStyle = body; c.strokeStyle = body
      if (look.line === 'hills') { c.beginPath(); c.moveTo(0, horizon); for (let x = 0; x <= W; x += 8) { const u = x / W * Math.PI * 2; c.lineTo(x, horizon - (layer ? 16 : 44) - Math.sin(u * (layer ? 9 : 5) + layer) * (layer ? 10 : 22) - Math.sin(u * 14) * 7) } c.lineTo(W, horizon); c.fill(); continue }
      for (let i = 0, x = layer * 30; x < W; i++) {
        const w = 20 + hash(i + layer * 50) * 30, h = (layer ? 12 : 26) + hash(i * 3 + layer * 7) * (look.line === 'city' ? 62 : 30)
        c.fillStyle = body
        if (look.line === 'port' && i % 5 === 2) {
          // Harbour crane.
          c.fillRect(x + 4, horizon - h - 26, 3, h + 26); c.fillRect(x + 22, horizon - h - 26, 3, h + 26); c.fillRect(x - 28, horizon - h - 30, 80, 4); c.fillRect(x + 12, horizon - h - 46, 3, 18)
          if (look.night) { c.fillStyle = '#ff4b5c'; c.fillRect(x - 28, horizon - h - 33, 3, 3); c.fillRect(x + 49, horizon - h - 33, 3, 3) }
        } else if (look.line === 'stage' && i % 3 === 1) {
          // Speaker stack: cones ringed in neon.
          c.fillRect(x, horizon - h - 16, 24, h + 16); c.lineWidth = 2; for (let y = horizon - h - 4; y < horizon - 6; y += 18) { c.strokeStyle = layer && look.night ? lit[i % 2] : mix(body, INK, .3); c.beginPath(); c.arc(x + 12, y, 6, 0, 7); c.stroke() }
        } else {
          c.fillRect(x, horizon - h, w, h)
          for (let y = horizon - h + 4; y < horizon - 4; y += 6) for (let k = x + 3; k < x + w - 4; k += 5) if (hash(k * 1.7 + y * 3.1) > (look.night ? .55 : .8)) { c.fillStyle = look.night ? lit[Math.floor(hash(k + y) * 3)] : mix(look.low, '#ffffff', .4); c.globalAlpha = layer ? .9 : .5; c.fillRect(k, y, 2.4, 3); c.globalAlpha = 1 }
        }
        x += w + hash(i + 8) * 14
      }
    }
    // Below the line: the haze the fog fades to.
    const haze = c.createLinearGradient(0, horizon - 26, 0, horizon); haze.addColorStop(0, `${look.low}00`); haze.addColorStop(1, look.low); c.fillStyle = haze; c.fillRect(0, horizon - 26, W, 26); c.fillStyle = look.low; c.fillRect(0, horizon, W, H - horizon)
  })
  map.wrapS = THREE.RepeatWrapping; map.repeat.x = 2
  // The painted horizon sits exactly at eye level.
  const g = new THREE.SphereGeometry(3000, 40, 20), uv = g.attributes.uv, at = g.attributes.position
  for (let i = 0; i < uv.count; i++) { const up = Math.asin(Math.max(-1, Math.min(1, at.getY(i) / 3000))) / (Math.PI / 2); uv.setY(i, 1 - horizon / H + Math.max(-.3, up * 1.55) * (horizon / H)) }
  const dome = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }))
  dome.renderOrder = -10; dome.frustumCulled = false; return dome
}

/** Dance-floor tiles for the road: a cream seam, uneven tiles and a few lit in the circuit's two colours. */
export function danceFloor(base: string, neon: string, second: string) {
  const N = 8, S = 64, tile = (x: number, y: number) => hash(x * 7 + y * 31)
  const draw = (c: CanvasRenderingContext2D, light: boolean) => {
    c.fillStyle = light ? '#000' : INK; c.fillRect(0, 0, N * S, N * S)
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) {
      const h = tile(x, y), hot = h > .9, color = new THREE.Color(hot ? (h > .95 ? neon : second) : base)
      if (light && !hot) continue
      if (!hot) color.offsetHSL(0, 0, (h - .42) * .07)
      c.fillStyle = `#${color.getHexString()}`; c.globalAlpha = hot && !light ? .4 : 1
      c.fillRect(x * S + 2, y * S + 2, S - 4, S - 4); c.globalAlpha = 1
    }
  }
  const map = paint(N * S, N * S, c => draw(c, false)), glow = paint(N * S, N * S, c => draw(c, true))
  for (const t of [map, glow]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8 }
  return { map, glow }
}

/** Fans by the fence: one body with its arms up, tinted per instance, dancing on the GPU, plus the crew's cut-out heads. */
export const CREW_FACES = Array.from({ length: 10 }, (_, n) => `/arcade/faces/face-${String(n + 1).padStart(2, '0')}-emotions-v1.webp`)
export type Fans = { tick: (now: number, karts: readonly { x: number; z: number }[], shocked: boolean) => void }
export function addFans(scene: THREE.Object3D, spots: readonly { x: number; y: number; z: number; face: number }[], reduced: boolean): Fans {
  const part = (g: THREE.BufferGeometry, x: number, y: number, z: number, r = 0) => { const n = g.index ? g.toNonIndexed() : g; n.rotateZ(r); n.translate(x, y, z); return n }
  const body = mergeGeometries([part(new THREE.CapsuleGeometry(3.4, 9, 3, 8), 0, 9, 0), part(new THREE.SphereGeometry(3.6, 10, 8), 0, 21, 0), part(new THREE.CapsuleGeometry(1.1, 9, 2, 6), -5.2, 20, 0, .35), part(new THREE.CapsuleGeometry(1.1, 9, 2, 6), 5.2, 20, 0, -.35)])!
  const time = { value: 0 }, dance = (m: THREE.Material) => {
    const before = m.onBeforeCompile, key = m.customProgramCacheKey()
    m.onBeforeCompile = (s, r) => { before.call(m, s, r); s.uniforms.uDance = time; s.vertexShader = `uniform float uDance;\n${s.vertexShader}`.replace('#include <project_vertex>', 'float beat = uDance * 6.65 + instanceMatrix[3].x * .7 + instanceMatrix[3].z * .3;\ntransformed.y += abs(sin(beat)) * 3.2;\ntransformed.x += sin(beat) * transformed.y * .05;\n#include <project_vertex>') }
    m.customProgramCacheKey = () => `dance/${key}`; return m
  }
  const count = spots.length * 5, crowd = new THREE.InstancedMesh(body, dance(toon('#ffffff')), count), line = new THREE.InstancedMesh(silhouette([body]), dance(contour(INK, .6, 1.8, 0)), count)
  const colors = ['#ff2fb0', '#ffd23f', '#39e6a0', '#2fd0ff', '#a779ff', '#ff5d73', CREAM], o = new THREE.Object3D(), c = new THREE.Color()
  spots.forEach((s, i) => { for (let n = 0; n < 5; n++) { const k = i * 5 + n, u = n - 2, sx = Math.cos(s.face), sz = -Math.sin(s.face); o.position.set(s.x + sx * u * 13 + Math.sin(s.face) * -(n % 2) * 9, s.y, s.z + sz * u * 13 + Math.cos(s.face) * -(n % 2) * 9); o.rotation.y = s.face; o.scale.setScalar(.92 + hash(k) * .28); o.updateMatrix(); crowd.setMatrixAt(k, o.matrix); crowd.setColorAt(k, c.set(colors[Math.floor(hash(k + 4) * colors.length)])) } })
  line.instanceMatrix = crowd.instanceMatrix; crowd.frustumCulled = line.frustumCulled = false; crowd.castShadow = line.castShadow = false; scene.add(crowd, line)
  // Big cut-out heads of the crew held over the fence. They cheer, gape when you crash and sulk when nobody is near.
  const loader = new THREE.TextureLoader(), heads = spots.filter((_, i) => i % 2 === 0).slice(0, 10).map((s, i) => {
    const map = loader.load(CREW_FACES[i % CREW_FACES.length], undefined, undefined, () => { sprite.visible = false }); map.colorSpace = THREE.SRGBColorSpace; map.repeat.x = 1 / 3
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, alphaTest: .3, transparent: true })); sprite.scale.set(30, 30, 1); sprite.position.set(s.x, s.y + 46, s.z); sprite.userData.solo = true
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, 34, 6), toon(CREAM)); stick.position.set(s.x, s.y + 17, s.z); scene.add(sprite, stick)
    return { sprite, map, y: s.y + 46, x: s.x, z: s.z, i }
  })
  return { tick(now, karts, shocked) {
    if (!reduced) time.value = now / 1000 % 600
    for (const h of heads) {
      const near = karts.some(k => Math.hypot(k.x - h.x, k.z - h.z) < 260)
      h.map.offset.x = near ? (shocked ? 1 / 3 : 0) : 2 / 3
      if (!reduced) { h.sprite.position.y = h.y + Math.abs(Math.sin(now * .00665 + h.i)) * (near ? 9 : 3); (h.sprite.material as THREE.SpriteMaterial).rotation = Math.sin(now * .00333 + h.i) * .16 }
    }
  } }
}
