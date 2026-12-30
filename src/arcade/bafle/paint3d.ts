/**
 * OPERACIÓN BAFLE · the paint. What makes the scene look worn, lit and hot instead of plain coloured boxes:
 * dirt and lamplight on the scenery, painted fire, posters, shafts of light, and the glow over the whole picture.
 */
import * as THREE from 'three'

const NOISE = `
float bh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float bn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(bh(i), bh(i + vec2(1., 0.)), f.x), mix(bh(i + vec2(0., 1.)), bh(i + vec2(1., 1.)), f.x), f.y); }`

export interface Lamps { /** One lamp every `every` units, the first at `first`, hanging at `high`. */ every: number; first: number; high: number; color: string; /** 0 by day, 1 at night. */ power: { value: number } }
/** Air between the wall and the action; the stage sets it from the hour. */
export const AIR = { value: new THREE.Color('#4a3444') }
/** How far the music has got, beats played, and how strong (0 with reduced motion). */
export const CLUB = { value: new THREE.Vector3(0, 0, 1) }
/** Scenery: stains, drips, dust in the corners and the pool of each lamp. Everything comes from where the point is, so there is nothing to download. */
export function worn<M extends THREE.Material>(material: M, lamps: Lamps): M {
  const c = new THREE.Color(lamps.color)
  material.onBeforeCompile = s => {
    s.uniforms.uLamp = lamps.power; s.uniforms.uAir = AIR; s.uniforms.uClub = CLUB
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.)).xyz; vUp = normalize(mat3(modelMatrix) * normal);')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vAt, vUp; uniform float uLamp; uniform vec3 uAir, uClub;${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
bool floorish = vUp.y > .5; vec2 bp = floorish ? vAt.xz : abs(vUp.z) > .5 ? vAt.xy : vAt.zy;
float stain = bn(bp * .55 + 7.) * .6 + bn(bp * 2.3) * .4, speck = bn(bp * 19.), drip = floorish ? .5 : bn(vec2(bp.x * 4.5, bp.y * .32 + 3.));
// Brush strokes: the dirt comes in three flat tones, never as a photograph.
diffuseColor.rgb *= .95 + .13 * floor(stain * 3. + speck * .5) + (speck - .5) * .07;
diffuseColor.rgb *= 1. - .2 * smoothstep(.62, .8, drip) * smoothstep(0., 3., vAt.y);
float back = smoothstep(-1.6, -3.1, vAt.z);
diffuseColor.rgb *= floorish ? 1. - .42 * smoothstep(-1.9, -3.3, vAt.z) : mix(1., .58 + .42 * smoothstep(0., 1., vAt.y), back);
// The eye stays where the action is: the higher the wall, the deeper its colour.
diffuseColor.rgb *= mix(vec3(1.), vec3(.6, .62, .76), smoothstep(4.2, 13., vAt.y));
float lx = mod(vAt.x - ${lamps.first.toFixed(2)} + ${(lamps.every / 2).toFixed(2)}, ${lamps.every.toFixed(2)}) - ${(lamps.every / 2).toFixed(2)};
float pool = floorish ? exp(-lx * lx * .32) * (.75 + .5 * bn(vec2(bp.x * 9., bp.y * 1.3))) : exp(-lx * lx * .3 / (1. + max(0., ${lamps.high.toFixed(1)} - vAt.y) * .35)) * smoothstep(${(lamps.high + 1.4).toFixed(1)}, ${(lamps.high - .6).toFixed(1)}, vAt.y) * (.45 + .55 * smoothstep(-.5, ${lamps.high.toFixed(1)}, vAt.y));
diffuseColor.rgb *= 1. - .2 * uLamp * (1. - pool) * .7; diffuseColor.rgb += diffuseColor.rgb * vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)}) * pool * uLamp * .85;
// Three planes: the wall steps back into the air, the kerb below the ground goes dark, and the action keeps the full colour.
float far = floorish ? 0. : smoothstep(-1.5, -2.6, vAt.z); vec3 wall = diffuseColor.rgb; wall = mix(vec3(dot(wall, vec3(.3, .59, .11))), wall, .7);
wall = mix(wall, uAir * .9 + .02, .2) * .74; diffuseColor.rgb = mix(diffuseColor.rgb, wall, far);
// Where the music has been the street is a club: three moving heads sweep the wall and the ground. Ahead, silence.
float club = smoothstep(uClub.x + 1.5, uClub.x - 2.5, vAt.x), hit = .72 + .28 * exp(-4. * fract(uClub.y)); vec3 show = vec3(0.);
for (int i = 0; i < 3; i++) { float n = float(i), sway = sin(uClub.y * .39 + n * 2.1) * 2.6, cx = mod(vAt.x + sway * (floorish ? 1. : .4 + vAt.y * .16) + n * 5.3, 16.) - 8., w = floorish ? 1.5 : .7 + vAt.y * .17;
  vec3 tint = i == 0 ? vec3(1., .12, .55) : i == 1 ? vec3(.1, .75, 1.) : vec3(1., .55, .08); show += tint * smoothstep(w, w * .55, abs(cx)); }
// Pale walls step back too, or the colours would drown in them.
float quiet = mix(.6, 1. - .55 * smoothstep(.18, .75, dot(diffuseColor.rgb, vec3(.3, .59, .11))), club); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * quiet, max(far, floorish ? .6 : 0.));
diffuseColor.rgb += show * (diffuseColor.rgb * 1.9 + .13) * club * hit * uClub.z * max(far, floorish ? .55 : 0.);
diffuseColor.rgb *= mix(1., .42, smoothstep(-.05, -.5, vAt.y));`)
  }
  material.customProgramCacheKey = () => `bafle-worn4-${lamps.every}-${lamps.first}-${lamps.high}-${lamps.color}`
  return material
}

/** Shafts of light under the lamps: one instanced quad, brighter at the bulb. */
export function shafts(lamps: Lamps, from: number, to: number, wide: number, z: number, skip: (x: number) => boolean = () => false) {
  const at: number[] = []; for (let x = lamps.first + Math.ceil((from - lamps.first) / lamps.every) * lamps.every; x < to; x += lamps.every) if (!skip(x)) at.push(x)
  const g = new THREE.PlaneGeometry(1, 1), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uLamp: lamps.power, tint: { value: new THREE.Color(lamps.color) } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform float uLamp; uniform vec3 tint; void main(){ float w = mix(1., .16, u.y), d = abs(u.x - .5) * 2. / w; gl_FragColor = vec4(tint * uLamp * .4 * smoothstep(1., .35, d) * (.12 + .88 * u.y * u.y), 1.); }' })
  const mesh = new THREE.InstancedMesh(g, m, Math.max(1, at.length)); mesh.count = at.length; mesh.frustumCulled = false; mesh.renderOrder = 2
  at.forEach((x, i) => mesh.setMatrixAt(i, new THREE.Matrix4().makeScale(wide, lamps.high, 1).setPosition(x, lamps.high / 2, z))); return mesh
}

/** Fire and smoke drawn in flat tones, like the explosions painted by hand of the old boards. `puff` per instance: seed, age 0–1, heat. */
export function puffMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'attribute vec3 puff; varying vec2 u; varying vec3 vP, vC; void main(){ u = uv * 2. - 1.; vP = puff; vC = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 u; varying vec3 vP, vC;${NOISE}
void main(){
  vec2 s = vec2(vP.x * 17.3, vP.x * 9.1); float k = vP.y, lump = bn(u * 2.1 + s - vec2(0., k * 1.6)) * .62 + bn(u * 5. + s) * .3;
  float body = 1. - length(u) + (lump - .5) * .75; if (body < .22 + k * .28) discard;
  // Lit from above, dark belly; the hottest part burns from the inside out.
  float lit = lump + u.y * .32 + .12; vec3 smoke = vC * (lit > .68 ? 1.25 : lit > .42 ? .95 : .62);
  float heat = body * 1.15 + (1. - k) * .95 - .72 + (lump - .5) * .5;
  vec3 fire = heat > .92 ? vec3(2.4, 2.1, 1.3) : heat > .66 ? vec3(1.9, 1.05, .22) : heat > .42 ? vec3(1.35, .38, .06) : heat > .24 ? vec3(.5, .07, .05) : vec3(.075, .05, .075) * (lit > .6 ? 2.2 : 1.);
  gl_FragColor = vec4(mix(smoke, fire, vP.z), 1.); 
  #include <colorspace_fragment>
}`,
  })
}

/** The picture after the picture: lamps, screens and fire glow, shadows go cold, lights go warm and the corners close. */
export function createGlow(renderer: THREE.WebGLRenderer) {
  const o = { type: THREE.HalfFloatType, depthBuffer: false }, full = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), a = new THREE.WebGLRenderTarget(4, 4, o), b = new THREE.WebGLRenderTarget(4, 4, o)
  const vertexShader = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', off = { depthTest: false, depthWrite: false, vertexShader }
  const blur = new THREE.ShaderMaterial({ ...off, uniforms: { map: { value: null as THREE.Texture | null }, way: { value: new THREE.Vector2() }, cut: { value: 0 } }, fragmentShader: `varying vec2 u; uniform sampler2D map; uniform vec2 way; uniform float cut;
vec3 tap(vec2 p){ vec3 c = min(texture2D(map, p).rgb, vec3(3.)); float l = max(c.r, max(c.g, c.b)); return c * (cut > 0. ? smoothstep(cut, cut + .5, l) : 1.); }
void main(){ vec3 c = tap(u) * .204; c += (tap(u + way * 1.4) + tap(u - way * 1.4)) * .304 * .85; c += (tap(u + way * 3.3) + tap(u - way * 3.3)) * .094 * 1.5; gl_FragColor = vec4(c, 1.); }` })
  const last = new THREE.ShaderMaterial({ ...off, uniforms: { map: { value: full.texture }, glow: { value: b.texture }, size: { value: new THREE.Vector2(1, 1) } }, fragmentShader: `varying vec2 u; uniform sampler2D map, glow; uniform vec2 size;${NOISE}
void main(){
  vec3 c = texture2D(map, u).rgb + texture2D(glow, u).rgb * .6; c = c / (1. + max(vec3(0.), c - .82) * .55);
  float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.14); c *= mix(vec3(.84, .92, 1.16), vec3(1.07, 1.01, .92), smoothstep(.02, .5, l));
  vec2 q = u - vec2(.5, .42); c *= 1. - smoothstep(.22, .85, dot(q, q) * 1.9) * .34;
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(vec3(.0031308), c)); c = (c - .5) * 1.07 + .5;
  gl_FragColor = vec4(c + (bh(floor(u * size)) - .5) * .018, 1.); }` })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blur as THREE.Material), scene = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; scene.add(quad)
  let w = 4, h = 4
  const pass = (from: THREE.Texture, to: THREE.WebGLRenderTarget, x: number, y: number, cut: number) => { quad.material = blur; blur.uniforms.map.value = from; blur.uniforms.way.value.set(x / w, y / h); blur.uniforms.cut.value = cut; renderer.setRenderTarget(to); renderer.render(scene, flat) }
  return {
    size(width: number, height: number) { full.setSize(width, height); w = Math.max(2, Math.round(width / 4)); h = Math.max(2, Math.round(height / 4)); a.setSize(w, h); b.setSize(w, h); last.uniforms.size.value.set(width, height) },
    draw(world: THREE.Scene, camera: THREE.Camera) {
      renderer.setRenderTarget(full); renderer.render(world, camera)
      pass(full.texture, a, 1, 0, 1); pass(a.texture, b, 0, 1, 0); pass(b.texture, a, 2.6, 0, 0); pass(a.texture, b, 0, 2.6, 0)
      quad.material = last; renderer.setRenderTarget(null); renderer.render(scene, flat)
    },
    /** Builds the shaders as they will be used here: painting into a texture is another program. */
    compile(world: THREE.Scene, camera: THREE.Camera) { renderer.setRenderTarget(full); renderer.compile(world, camera); renderer.setRenderTarget(null) },
    dispose() { for (const d of [full, a, b, blur, last, quad.geometry]) d.dispose() },
  }
}

/** Posters pasted one over another: the club against the committee. */
type Draw = (x: CanvasRenderingContext2D, w: number, h: number) => void
const FONT = "'Clash Anton', Impact, 'Arial Black', sans-serif"
const words = (x: CanvasRenderingContext2D, text: string, cx: number, y: number, max: number, size: number, color: string) => { x.font = `${size}px ${FONT}`; const w = x.measureText(text).width; if (w > max) x.font = `${size * max / w}px ${FONT}`; x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, cx, y) }
const cone = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number, a: string, b: string) => { for (const [k, c] of [[1, a], [.8, b], [.62, a], [.3, b]] as const) { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r * k, 0, 7); x.fill() } }
const dots = (x: CanvasRenderingContext2D, w: number, h: number, color: string) => { x.fillStyle = color; for (let j = 0; j < h / 9; j++) for (let i = 0; i < w / 9; i++) { const r = 4.2 * (j * 9 / h); x.beginPath(); x.arc(i * 9 + (j % 2) * 4.5, j * 9, r, 0, 7); x.fill() } }
const POSTERS: Draw[] = [
  (x, w, h) => { x.fillStyle = '#ff4a2e'; x.fillRect(0, 0, w, h); dots(x, w, h, '#d42a2a'); for (let i = 0; i < 14; i++) { x.fillStyle = '#ffb02e'; x.beginPath(); x.moveTo(w / 2, h * .46); x.arc(w / 2, h * .46, w, i * .449, i * .449 + .22); x.fill() } cone(x, w / 2, h * .46, w * .34, '#17131f', '#f6ecd4'); words(x, 'TECHNO', w / 2, h * .12, w * .9, 56, '#17131f'); words(x, 'ES SALUD', w / 2, h * .88, w * .9, 52, '#17131f') },
  (x, w, h) => { x.fillStyle = '#f0e2bd'; x.fillRect(0, 0, w, h); words(x, 'SE BUSCA', w / 2, h * .11, w * .86, 56, '#7a2018'); x.fillStyle = '#4a2f22'; x.fillRect(w * .26, h * .22, w * .48, h * .5); cone(x, w / 2, h * .36, w * .15, '#17131f', '#d8202c'); cone(x, w / 2, h * .57, w * .19, '#17131f', '#d8202c'); words(x, 'BAFLE GRANDE', w / 2, h * .8, w * .86, 34, '#2a1a16'); words(x, 'RAZÓN: EN EL CLUB', w / 2, h * .91, w * .8, 22, '#2a1a16') },
  (x, w, h) => { x.fillStyle = '#1b2a6a'; x.fillRect(0, 0, w, h); dots(x, w, h, '#2f55b8'); x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(w / 2, h * .42, w * .33, 0, 7); x.fill(); x.fillStyle = '#1b2a6a'; x.fillRect(w * .28, h * .33, w * .44, h * .07); x.lineWidth = 9; x.strokeStyle = '#1b2a6a'; x.beginPath(); x.arc(w / 2, h * .45, w * .16, .3, 2.8); x.stroke(); words(x, 'AFTER', w / 2, h * .74, w * .86, 64, '#fff'); words(x, 'DE 7 A 7', w / 2, h * .89, w * .8, 40, '#ffd23f') },
  (x, w, h) => { x.fillStyle = '#e9efe6'; x.fillRect(0, 0, w, h); x.fillStyle = '#1f7a56'; x.fillRect(0, 0, w, h * .2); words(x, 'JUNTA URGENTE', w / 2, h * .1, w * .88, 40, '#fff'); x.lineWidth = 16; x.strokeStyle = '#c8281f'; x.beginPath(); x.arc(w / 2, h * .48, w * .3, 0, 7); x.stroke(); words(x, '♪', w / 2, h * .48, w, 130, '#17131f'); x.beginPath(); x.moveTo(w * .28, h * .32); x.lineTo(w * .72, h * .64); x.stroke(); words(x, 'ASUNTO: EL RUIDO', w / 2, h * .85, w * .86, 30, '#17131f') },
  (x, w, h) => { x.fillStyle = '#d83a86'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#ffd23f' : '#17131f'; const k = [.3, .62, .45, .85, .55, .95, .4, .7, .35][i]; x.fillRect(w * (.07 + i * .097), h * (.76 - k * .5), w * .075, h * k * .5) } words(x, 'DANZ', w / 2, h * .13, w * .8, 72, '#fff'); words(x, 'TODA LA NOCHE', w / 2, h * .88, w * .86, 36, '#fff') },
]
export function posters(at: readonly (readonly [x: number, y: number, kind: number, tilt: number])[], z: number) {
  const S = 5, w = 220, h = 310, c = document.createElement('canvas'); c.width = w * S; c.height = h; const x = c.getContext('2d')!
  POSTERS.forEach((draw, i) => { x.save(); x.beginPath(); x.rect(i * w, 0, w, h); x.clip(); x.translate(i * w, 0); draw(x, w, h); x.globalAlpha = .22; x.strokeStyle = '#fff'; x.lineWidth = 2; for (const f of [.27, .5, .74]) { x.beginPath(); x.moveTo(0, h * f); x.lineTo(w, h * (f + .01)); x.stroke() } x.globalAlpha = 1; x.restore() })
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4
  const g = new THREE.BufferGeometry(), p: number[] = [], uv: number[] = [], index: number[] = []
  at.forEach(([px, py, kind, tilt], n) => { for (const [i, [a, b]] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].entries()) { const X = a * .5, Y = b * .705; p.push(px + X * Math.cos(tilt) - Y * Math.sin(tilt), py + X * Math.sin(tilt) + Y * Math.cos(tilt), z + n % 3 * .006); uv.push((kind + (a + 1) / 2 * .98 + .01) / S, (b + 1) / 2) ; if (i === 0) index.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3) } })
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index)
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, color: '#d8d0cc' }))
}
