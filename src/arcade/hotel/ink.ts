/**
 * The print of EL LOCAL. Every room is a poster in three inks (black, its colour and paper) with clean
 * surfaces and soft shadows, and people are stickers in full colour stuck on top. Nothing here changes the rules.
 */
import * as THREE from 'three'
import { LAMPS, shared, TONE, VERTEX, type RoomUniforms } from '../edificio/materials.ts'

export type Inks = { ink: string; tone: string; paper: string }
export type InkUniforms = Record<'uInk' | 'uTone' | 'uPaper', THREE.IUniform>
const plain = (c: string) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace)
export const inkUniforms = (): InkUniforms => ({ uInk: { value: plain('#121214') }, uTone: { value: plain('#888888') }, uPaper: { value: plain('#f3f0e8') } })
export function setInks(u: InkUniforms, i: Inks) { (u.uInk.value as THREE.Color).copy(plain(i.ink)); (u.uTone.value as THREE.Color).copy(plain(i.tone)); (u.uPaper.value as THREE.Color).copy(plain(i.paper)) }

const HEAD = /* glsl */`
uniform vec3 uOrigin; uniform vec3 uLampPos[${LAMPS}]; uniform vec3 uLampColor[${LAMPS}]; uniform vec3 uParty[3]; uniform vec3 uSpotPos[3]; uniform vec3 uSky; uniform vec3 uGround;
uniform float uDim; uniform float uBeat; uniform float uFlash; uniform vec3 uInk; uniform vec3 uTone; uniform vec3 uPaper;
varying vec3 vP; varying vec3 vN; varying vec3 vC; varying vec4 vF; varying float vOpen;
${TONE}
const vec3 LUM = vec3(.3, .55, .15);`
const ROOM = /* glsl */`
varying vec3 vParty; varying vec3 vLight;
${HEAD}
void main(){
  vec3 light = vLight * uDim, party = uParty[0] * vParty.r + uParty[1] * vParty.g + uParty[2] * vParty.b;
  // Clean surfaces: the paint of each thing says which ink it is, and the light only makes it a little darker or lighter.
  float paint = pow(dot(vC, LUM), 1. / 2.2), lamp = dot(light, LUM);
  vec3 deep = mix(uInk, uTone, .68), c = paint < .5 ? mix(uInk, deep, smoothstep(.12, .34, paint)) : deep;
  c = mix(c, uTone, smoothstep(.38, .62, paint)); c = mix(c, uPaper, smoothstep(.74, .93, paint));
  // A thing with a strong colour of its own keeps part of it, so a room is not a single stain.
  vec3 own = pow(vC, vec3(1. / 2.2)); float sat = max(own.r, max(own.g, own.b)) - min(own.r, min(own.g, own.b));
  c = mix(c, own, smoothstep(.3, .75, sat) * .55);
  float shade = clamp(lamp / (lamp + .55) * 1.75, 0., 1.12); c = mix(mix(uInk, c, .42), c, shade) + uFlash * .25;
  float v = dot(c, LUM);
  // The DROP paints over the inks with light.
  c += tone(party * .55) * .75 * (.35 + v);
  vec3 lit = mix(uTone, uPaper, .25 + dot(vC, LUM) * .75) * mix(1., .6 + uBeat * .8, vF.z);
  gl_FragColor = vec4(mix(c, lit, step(.3, vF.y)), 1.);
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
