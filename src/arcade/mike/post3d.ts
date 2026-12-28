import * as THREE from 'three'

/** How a city is developed at the end of the frame: tone of the shadows and of the lights, contrast, colour and glow. */
export type Grade = { dark: string; light: string; contrast: number; colour: number; bloom: number; edge: number }

const QUAD = 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }'
const DOWN = /* glsl */`varying vec2 vUv; uniform sampler2D uFrom; uniform vec2 uStep; uniform float uCut;
void main() { vec3 c = texture2D(uFrom, vUv).rgb * 4.;
  c += texture2D(uFrom, vUv + uStep * vec2(1., 1.)).rgb + texture2D(uFrom, vUv + uStep * vec2(-1., 1.)).rgb + texture2D(uFrom, vUv + uStep * vec2(1., -1.)).rgb + texture2D(uFrom, vUv - uStep).rgb;
  c /= 8.; if (uCut > 0.) { float m = max(c.r, max(c.g, c.b)); c = min(c, vec3(1.6)) * smoothstep(uCut, 1.35, m); } gl_FragColor = vec4(c, 1.); }`
const UP = /* glsl */`varying vec2 vUv; uniform sampler2D uFrom, uOver; uniform vec2 uStep;
void main() { vec3 c = vec3(0.);
  for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708; vec2 d = vec2(cos(a), sin(a)); c += texture2D(uFrom, vUv + d * uStep * 2.).rgb + texture2D(uFrom, vUv + vec2(d.x - d.y, d.x + d.y) * uStep).rgb * 2.; }
  gl_FragColor = vec4(c / 12. + texture2D(uOver, vUv).rgb, 1.); }`
const FINISH = /* glsl */`varying vec2 vUv; uniform sampler2D uFrom, uGlow; uniform vec3 uDark, uLight; uniform vec4 uLook;
void main() { vec3 c = texture2D(uFrom, vUv).rgb + texture2D(uGlow, vUv).rgb * uLook.z;
  c = c / (1. + max(vec3(0.), c - .82) * .55);
  float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, uLook.y);
  c = mix(c, c * c * (3. - 2. * min(c, vec3(1.))), uLook.x);
  c += uDark * (1. - smoothstep(0., .55, l)) + uLight * smoothstep(.45, 1., l);
  vec2 p = vUv - .5; c *= 1. - uLook.w * smoothstep(.16, .62, dot(p, p) * 1.5);
  gl_FragColor = vec4(c, 1.); }`

/**
 * The last touch of the diorama: lights that bloom, a colour grade per city and darker corners.
 * The scene is drawn into a half-float picture that already holds screen values, so nothing else has to change.
 */
export function createPost(renderer: THREE.WebGLRenderer) {
  const gl = renderer.getContext(), type = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType
  const target = (samples = 0) => { const t = new THREE.WebGLRenderTarget(4, 4, { type, samples, depthBuffer: samples > 0, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }); return t }
  const frame = target(4), chain = [target(), target(), target(), target()], rise = [target(), target(), target()]
  // Treated like the screen: materials write their final sRGB value into it, exactly as they do on the canvas.
  frame.texture.colorSpace = THREE.SRGBColorSpace; (frame as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }).isXRRenderTarget = true
  const shader = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending })
  const down = shader(DOWN, { uFrom: { value: null }, uStep: { value: new THREE.Vector2() }, uCut: { value: 0 } }), up = shader(UP, { uFrom: { value: null }, uOver: { value: null }, uStep: { value: new THREE.Vector2() } })
  const finish = shader(FINISH, { uFrom: { value: null }, uGlow: { value: null }, uDark: { value: new THREE.Vector3() }, uLight: { value: new THREE.Vector3() }, uLook: { value: new THREE.Vector4() } })
  const triangle = new THREE.BufferGeometry(); triangle.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  const quad = new THREE.Mesh(triangle, finish), stage = new THREE.Scene(), eye = new THREE.Camera(); quad.frustumCulled = false; stage.add(quad)
  const pass = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(stage, eye) }
  const tone = (hex: string, to: THREE.Vector3) => { const n = parseInt(hex.slice(1), 16); to.set((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255) }
  return {
    grade(g: Grade) { tone(g.dark, finish.uniforms.uDark.value); tone(g.light, finish.uniforms.uLight.value); finish.uniforms.uLook.value.set(g.contrast, g.colour, g.bloom, g.edge) },
    resize(w: number, h: number) { frame.setSize(w, h); for (let i = 0; i < 4; i++) { const k = 4 * 2 ** i, a = Math.max(2, Math.ceil(w / k)), b = Math.max(2, Math.ceil(h / k)); chain[i].setSize(a, b); rise[i]?.setSize(a, b) } },
    render(scene: THREE.Scene, camera: THREE.Camera) {
      renderer.setRenderTarget(frame); renderer.render(scene, camera)
      let from: THREE.WebGLRenderTarget = frame
      for (let i = 0; i < 4; i++) { down.uniforms.uFrom.value = from.texture; down.uniforms.uStep.value.set(1 / from.width, 1 / from.height).multiplyScalar(i ? 1 : 1.5); down.uniforms.uCut.value = i ? 0 : .92; pass(down, chain[i]); from = chain[i] }
      for (let i = 2; i >= 0; i--) { up.uniforms.uFrom.value = from.texture; up.uniforms.uOver.value = chain[i].texture; up.uniforms.uStep.value.set(.5 / from.width, .5 / from.height); pass(up, rise[i]); from = rise[i] }
      finish.uniforms.uFrom.value = frame.texture; finish.uniforms.uGlow.value = from.texture; pass(finish, null)
    },
    dispose() { for (const t of [frame, ...chain, ...rise]) t.dispose(); for (const m of [down, up, finish]) m.dispose(); triangle.dispose() },
  }
}
