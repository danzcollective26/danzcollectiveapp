/**
 * The look of EL LOCAL: clean surfaces in natural colours with a touch of the colour of the room, and people
 * as stickers in full colour stuck on top. Nothing here changes the rules.
 */
import * as THREE from 'three'
import { LAMPS, shared, TONE, VERTEX, type RoomUniforms } from '../edificio/materials.ts'

export type Inks = { ink: string; tone: string; paper: string }
export type InkUniforms = Record<'uInk' | 'uTone' | 'uPaper' | 'uTint' | 'uReal', THREE.IUniform>
const plain = (c: string) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace)
export const inkUniforms = (): InkUniforms => ({ uInk: { value: plain('#121214') }, uTone: { value: plain('#888888') }, uPaper: { value: plain('#f3f0e8') }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uReal: { value: 0 } })
export function setInks(u: InkUniforms, i: Inks) { (u.uInk.value as THREE.Color).copy(plain(i.ink)); (u.uTone.value as THREE.Color).copy(plain(i.tone)); (u.uPaper.value as THREE.Color).copy(plain(i.paper)) }

const HEAD = /* glsl */`
uniform vec3 uOrigin; uniform vec3 uLampPos[${LAMPS}]; uniform vec3 uLampColor[${LAMPS}]; uniform vec3 uParty[3]; uniform vec3 uSpotPos[3]; uniform vec3 uSky; uniform vec3 uGround;
uniform float uDim; uniform float uBeat; uniform float uFlash; uniform vec3 uInk; uniform vec3 uTone; uniform vec3 uPaper; uniform vec3 uTint; uniform float uReal;
varying vec3 vP; varying vec3 vN; varying vec3 vC; varying vec4 vF; varying float vOpen;
${TONE}
const vec3 LUM = vec3(.3, .55, .15);`
const ROOM = /* glsl */`
varying vec3 vParty; varying vec3 vLight;
${HEAD}
void main(){
  vec3 light = vLight * uDim, party = uParty[0] * vParty.r + uParty[1] * vParty.g + uParty[2] * vParty.b;
  // Clean surfaces in the colour that each thing has in real life, a little calmer than the paint in the tin.
  vec3 own = pow(vC, vec3(1. / 2.2)); own = mix(vec3(dot(own, LUM)), own, .86); own = mix(own, uPaper * own, .5);
  // The room keeps a breath of its colour, so one still knows where one is from afar.
  vec3 c = mix(own, mix(uTone * (.35 + dot(own, LUM)), uTone, .15), .13);
  float lamp = dot(light, LUM), shade = clamp(lamp / (lamp + .55) * 1.7, 0., 1.1); vec3 warmth = mix(vec3(1.), light / max(.001, max(light.r, max(light.g, light.b))), .22);
  c = mix(mix(uInk, c, .5), c * 1.06 * warmth, shade) + uFlash * .25;
  float v = dot(c, LUM);
  // The DROP paints over the inks with light.
  c += tone(party * .55) * .75 * (.35 + v);
  vec3 lit = mix(uTone, uPaper, .25 + dot(vC, LUM) * .75) * mix(1., .6 + uBeat * .8, vF.z);
  // Outside the rooms a neon keeps its own colour.
  lit = mix(lit, own * 1.08, uReal);
  gl_FragColor = vec4(mix(c * uTint, lit, step(.3, vF.y)), 1.);
}`
const STICKER = /* glsl */`
${HEAD}
void main(){
  vec3 N = normalize(vN); float sun = dot(N, normalize(vec3(-.45, .8, .55)));
  float shade = smoothstep(-.04, .04, sun * .9 + .11);
  vec3 flat_ = pow(vC, vec3(1. / 2.2)), dark = mix(flat_ * flat_ * .55, uInk, .28);
  vec3 c = mix(dark, flat_, shade); c += .16 * step(.86, sun) * step(.25, vF.x);
  vec3 party = vec3(0.); for (int i = 0; i < 3; i++) { vec3 d = uSpotPos[i] - vP; party += uParty[i] * max(0., dot(N, normalize(d))) / (.6 + dot(d, d)); }
  c = mix(c, flat_, vF.y) * mix(.62, 1., uDim) + tone(party) * .4 + uFlash * .15;
  gl_FragColor = vec4(c * uTint, 1.);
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
