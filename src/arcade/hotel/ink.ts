/**
 * The print of EL LOCAL. Every room is a poster in three inks (black, its colour and paper) with the shadows
 * made of dots, and people are stickers in full colour stuck on top. Nothing here changes the rules.
 */
import * as THREE from 'three'
import { LAMPS, shared, TONE, VERTEX, type RoomUniforms } from '../edificio/materials.ts'

export type Inks = { ink: string; tone: string; paper: string }
export type InkUniforms = Record<'uInk' | 'uTone' | 'uPaper' | 'uDot', THREE.IUniform>
/** Size of the dot in real pixels; the scene sets it with the sharpness of the screen. */
export const dot = { value: 5 }
const plain = (c: string) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace)
export const inkUniforms = (): InkUniforms => ({ uInk: { value: plain('#121214') }, uTone: { value: plain('#888888') }, uPaper: { value: plain('#f3f0e8') }, uDot: dot })
export function setInks(u: InkUniforms, i: Inks) { (u.uInk.value as THREE.Color).copy(plain(i.ink)); (u.uTone.value as THREE.Color).copy(plain(i.tone)); (u.uPaper.value as THREE.Color).copy(plain(i.paper)) }

const HEAD = /* glsl */`
uniform vec3 uOrigin; uniform vec3 uLampPos[${LAMPS}]; uniform vec3 uLampColor[${LAMPS}]; uniform vec3 uParty[3]; uniform vec3 uSpotPos[3]; uniform vec3 uSky; uniform vec3 uGround;
uniform float uDim; uniform float uBeat; uniform float uFlash; uniform vec3 uInk; uniform vec3 uTone; uniform vec3 uPaper; uniform float uDot;
varying vec3 vP; varying vec3 vN; varying vec3 vC; varying vec4 vF; varying float vOpen;
${TONE}
/** Printer's screen at 45 degrees: 0 in the heart of a dot, 1 between dots. */
float raster(){ vec2 q = mat2(.7071, .7071, -.7071, .7071) * gl_FragCoord.xy / uDot, c = fract(q) - .5; return clamp(length(c) * 1.42, 0., 1.); }
const vec3 LUM = vec3(.3, .55, .15);`
const ROOM = /* glsl */`
varying vec3 vParty; varying vec3 vLight;
${HEAD}
void main(){
  vec3 light = vLight * uDim, party = uParty[0] * vParty.r + uParty[1] * vParty.g + uParty[2] * vParty.b;
  vec3 raw = tone(vC * (light + party * .8) + uFlash * (vC * .5 + .1));
  float v = clamp(dot(raw, LUM) * 1.12, 0., 1.), h = raster();
  // Flat inks with a short band of dots between one and the next.
  float s = v * 3.2, base = floor(s), q = (base + smoothstep(-.06, .06, fract(s) * 1.5 - .25 - h * 1.0)) / 3.;
  vec3 c = q < .3334 ? mix(uInk, mix(uInk, uTone, .52), q * 3.) : q < .6667 ? mix(mix(uInk, uTone, .52), uTone, q * 3. - 1.) : mix(uTone, uPaper, q * 3. - 2.);
  float sat = max(raw.r, max(raw.g, raw.b)) - min(raw.r, min(raw.g, raw.b));
  c = mix(c, raw, sat * .16);
  // The DROP paints over the inks with light.
  c += tone(party * .55) * .75 * (.35 + v);
  vec3 lit = mix(uTone, uPaper, .25 + dot(vC, LUM) * .75) * mix(1., .6 + uBeat * .8, vF.z);
  gl_FragColor = vec4(mix(c, lit, step(.3, vF.y)), 1.);
}`
const STICKER = /* glsl */`
${HEAD}
void main(){
  vec3 N = normalize(vN); float sun = dot(N, normalize(vec3(-.45, .8, .55)));
  float h = raster(), shade = smoothstep(-.05, .05, sun * .9 + .36 - h * .5);
  vec3 flat_ = pow(vC, vec3(1. / 2.2)), dark = mix(flat_ * flat_ * .55, uInk, .28);
  vec3 c = mix(dark, flat_, shade); c += .16 * step(.86, sun) * step(.25, vF.x);
  vec3 party = vec3(0.); for (int i = 0; i < 3; i++) { vec3 d = uSpotPos[i] - vP; party += uParty[i] * max(0., dot(N, normalize(d))) / (.6 + dot(d, d)); }
  c = mix(c, flat_, vF.y) * mix(.62, 1., uDim) + tone(party) * .4 + uFlash * .15;
  gl_FragColor = vec4(c, 1.);
}`
export const printed = (u: RoomUniforms & InkUniforms) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERTEX, fragmentShader: ROOM, defines: { BAKED: '' } })
export const sticker = (u: RoomUniforms & InkUniforms) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERTEX, fragmentShader: STICKER })
/** Cut edge of the sticker: the same piece, a little fatter and seen from inside. */
export const edge = (color: string, fat = 0.026) => new THREE.ShaderMaterial({
  uniforms: { uColor: { value: plain(color) }, uFat: { value: fat }, ...shared }, side: THREE.BackSide,
  vertexShader: /* glsl */`uniform float uFat; void main(){ vec4 p = vec4(position, 1.); vec3 n = normal;
#ifdef USE_INSTANCING
  p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
#endif
  vec4 v = modelViewMatrix * p; vec3 m = normalize(normalMatrix * n); v.xy += normalize(m.xy + 1e-5) * uFat * (.35 + .65 * length(m.xy)); v.z -= .06; gl_Position = projectionMatrix * v; }`,
  fragmentShader: /* glsl */`uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor, 1.); }`,
})
