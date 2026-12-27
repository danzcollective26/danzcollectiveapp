/**
 * One shader for everything: stored light + party spots + the shine of the lamps on polished things.
 * People use the same lamps, worked out live, so they belong to the room they walk through.
 */
import * as THREE from 'three'
import type { Mood } from './bake.ts'
import { LIGHT_MAX, SPOTS } from './bake.ts'
import { rgb, type Sculpt } from './sculpt.ts'

export const LAMPS = 5
export type RoomUniforms = Record<'uOrigin' | 'uLampPos' | 'uLampColor' | 'uParty' | 'uSpotPos' | 'uDim' | 'uBeat' | 'uSky' | 'uGround' | 'uFlash' | 'uHaze', THREE.IUniform>
/** Values shared by every room. */
export const shared = { uBeat: { value: 0 }, uHaze: { value: new THREE.Color('#2a1f4a') } }

export function roomUniforms(): RoomUniforms {
  return {
    uOrigin: { value: new THREE.Vector3() }, uLampPos: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3(0, 99, 0)) }, uLampColor: { value: Array.from({ length: LAMPS }, () => new THREE.Color(0, 0, 0)) },
    uParty: { value: Array.from({ length: 3 }, () => new THREE.Color(0, 0, 0)) }, uSpotPos: { value: SPOTS.map(p => new THREE.Vector3(...p)) }, uDim: { value: 1 }, uSky: { value: new THREE.Color() }, uGround: { value: new THREE.Color() }, uFlash: { value: 0 }, ...shared,
  }
}
export function setMood(u: RoomUniforms, mood: Mood) {
  const pos = u.uLampPos.value as THREE.Vector3[], color = u.uLampColor.value as THREE.Color[]
  for (let i = 0; i < LAMPS; i++) { const l = mood.lamps[i]; if (l) { const c = rgb(l.color); pos[i].set(...l.p); color[i].setRGB(c[0] * l.power, c[1] * l.power, c[2] * l.power) } else { pos[i].set(0, 99, 0); color[i].setRGB(0, 0, 0) } }
  const sky = rgb(mood.sky), ground = rgb(mood.ground), k = mood.fill;
  (u.uSky.value as THREE.Color).setRGB(sky[0] * k, sky[1] * k, sky[2] * k); (u.uGround.value as THREE.Color).setRGB(ground[0] * k, ground[1] * k, ground[2] * k)
  u.uSpotPos.value = (mood.spots ?? SPOTS).map(p => new THREE.Vector3(...p))
}

/** Film curve and screen encoding, the same for every surface and halo. */
export const TONE = /* glsl */`
vec3 tone(vec3 c){ c *= .92; c = c * (2.35 * c + .07) / (c * (2.2 * c + .62) + .16); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }`
export const VERTEX = /* glsl */`
attribute vec3 albedo; attribute vec4 finish;
#ifdef BAKED
attribute vec4 light; attribute vec3 party; varying vec3 vParty; varying vec3 vLight;
#endif
uniform vec3 uOrigin;
varying vec3 vP; varying vec3 vN; varying vec3 vC; varying vec4 vF; varying float vOpen;
void main(){
  vec4 w = vec4(position, 1.); vec3 n = normal;
  #ifdef USE_INSTANCING
  w = instanceMatrix * w; n = mat3(instanceMatrix) * n;
  #endif
  w = modelMatrix * w;
  vP = w.xyz - uOrigin; vN = normalize(mat3(modelMatrix) * n); vC = albedo * albedo; vF = finish;
  #ifdef BAKED
  vLight = light.rgb * light.rgb * ${LIGHT_MAX.toFixed(1)}; vOpen = light.a; vParty = party * party * 1.6;
  #else
  vOpen = smoothstep(-.05, .5, vP.y) * .45 + .55;
  #endif
  gl_Position = projectionMatrix * viewMatrix * w;
}`
const FRAGMENT = /* glsl */`
uniform vec3 uOrigin; uniform vec3 uLampPos[${LAMPS}]; uniform vec3 uLampColor[${LAMPS}]; uniform vec3 uParty[3]; uniform vec3 uSpotPos[3]; uniform vec3 uSky; uniform vec3 uGround;
uniform float uDim; uniform float uBeat; uniform float uFlash; uniform vec3 uHaze;
varying vec3 vP; varying vec3 vN; varying vec3 vC; varying vec4 vF; varying float vOpen;
#ifdef BAKED
varying vec3 vParty; varying vec3 vLight;
#endif
${TONE}
void main(){
  vec3 N = normalize(vN), V = normalize(cameraPosition - uOrigin - vP), R = reflect(-V, N);
  float gloss = vF.x, glow = vF.y, edge = 1. - max(0., dot(N, V));
  vec3 light = vec3(0.), shine = vec3(0.);
  #ifdef BAKED
  light = vLight * uDim + uParty[0] * vParty.r + uParty[1] * vParty.g + uParty[2] * vParty.b;
  #else
  light = mix(uGround, uSky, N.y * .5 + .5) * vOpen * 1.55 * uDim;
  #endif
  float keep = (gloss * gloss * .9 + gloss * .1) * vOpen;
  for (int i = 0; i < ${LAMPS}; i++) {
    vec3 d = uLampPos[i] - vP; float d2 = dot(d, d);
    #ifndef BAKED
    light += uLampColor[i] * uDim * max(0., dot(N, d) / sqrt(d2) * .8 + .2) / (.75 + d2) * vOpen;
    #endif
    float along = max(0., dot(d, R)); vec3 off = d - R * along;
    shine += uLampColor[i] * uDim * exp(-dot(off, off) / (.012 + (1.05 - gloss) * .5) ) * step(.001, along) / (1. + d2 * .25);
  }
  #ifndef BAKED
  for (int i = 0; i < 3; i++) { vec3 d = uSpotPos[i] - vP; float d2 = dot(d, d); light += uParty[i] * max(0., dot(N, d) / sqrt(d2) * .75 + .25) / (.35 + d2); }
  #endif
  vec3 c = vC * light;
  c += shine * keep * (.35 + edge * edge * 1.6);
  c += (uSky * 1.4 + uParty[1] * .06) * uDim * pow(edge, 3.) * (gloss * .9 + .08) * vOpen;
  #ifndef BAKED
  c += (uSky + uLampColor[1] * .12) * pow(edge, 2.5) * max(0., N.y * .5 + .5) * .9;
  #endif
  c = mix(c, vC * (1.15 + gloss * .2) * mix(1., .55 + uBeat * 1.1, vF.z), glow);
  c += uFlash * (vC * .5 + .1);
  gl_FragColor = vec4(tone(c), 1.);
}`
export function surface(uniforms: RoomUniforms, baked: boolean) {
  return new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, defines: baked ? { BAKED: '' } : {} })
}
/** Loose geometry without stored light: people, crates, the van. */
export function looseGeometry(s: Sculpt) {
  const n = s.pos.length / 3, g = new THREE.BufferGeometry(), normal = new Int8Array(n * 4), albedo = new Uint8Array(n * 4), finish = new Uint8Array(n * 4)
  for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { normal[i * 4 + a] = Math.round(s.nor[i * 3 + a] * 127); albedo[i * 4 + a] = Math.round(Math.sqrt(s.col[i * 3 + a]) * 255); finish[i * 4 + a] = Math.round(s.mat[i * 3 + a] * 255) }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(s.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true)); g.setAttribute('albedo', new THREE.BufferAttribute(albedo, 4, true)); g.setAttribute('finish', new THREE.BufferAttribute(finish, 4, true)); g.setIndex(s.index)
  return g
}
/** Glow of lamps and neon: soft discs that always face the viewer, all of a room in one mesh. */
export function haloMaterial(uniforms: RoomUniforms, strength: THREE.IUniform) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uStrength: strength }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`attribute vec4 spread; attribute vec4 tint; varying vec2 vU; varying vec3 vC; uniform float uBeat; uniform float uDim;
void main(){ vU = spread.xy; vC = tint.rgb * mix(1., .4 + uBeat * 1.2, tint.a) * mix(.5, 1., uDim); vec4 m = viewMatrix * modelMatrix * vec4(position, 1.); m.xy += spread.xy * spread.zw; m.z += .25; gl_Position = projectionMatrix * m; }`,
    fragmentShader: /* glsl */`varying vec2 vU; varying vec3 vC; uniform float uStrength; void main(){ float r = length(vU), a = max(0., 1. - r); gl_FragColor = vec4(vC * a * a * a * uStrength, 1.); }`,
  })
}
export function haloGeometry(halos: readonly { p: readonly [number, number, number]; size: number; color: string; pulse: number; sy?: number }[]) {
  const pos: number[] = [], spread: number[] = [], tint: number[] = [], index: number[] = []
  halos.forEach((h, i) => { const c = rgb(h.color); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(...h.p); spread.push(x, y, h.size / 2, h.size / 2 * (h.sy ?? 1)); tint.push(...c, h.pulse) } index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3) })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('spread', new THREE.Float32BufferAttribute(spread, 4)); g.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 4)); g.setIndex(index)
  return g
}
