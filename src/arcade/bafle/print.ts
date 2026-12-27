/**
 * OPERACIÓN BAFLE · the drawing styles. The 3D scene is painted to a texture and printed again with few inks.
 * Depth tells the street from what matters: the façades go quiet and whoever can hurt you stays sharp.
 */
import * as THREE from 'three'

export type PrintId = 'cartel' | 'grabado' | 'musica'
export const PRINTS: Record<PrintId, number> = { cartel: 0, grabado: 1, musica: 2 }
/** How many places can carry colour at once in `musica`. */
export const SPOTS = 14
const PAINT = `
  uniform sampler2D map; uniform sampler2D deep; uniform vec2 size; uniform vec2 slide; uniform float near, far, dist; uniform int style; uniform vec3 spots[${SPOTS}]; varying vec2 u;
  vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(vec3(.0031308), c)); }
  vec3 at(vec2 p){ return clamp(srgb(texture2D(map, p).rgb), 0., 1.); }
  float lum(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
  float red(vec3 c){ return smoothstep(.24, .34, c.r - max(c.g, c.b) * 1.16); }
  float hash(vec2 p){ return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
  // Lines of an engraving: as wide as the shade asks for.
  float hatch(vec2 p, float angle, float gap, float dark){ float s = sin(angle), c = cos(angle); vec2 q = vec2(c * p.x - s * p.y, s * p.x + c * p.y); float w = abs(fract((q.y + sin(q.x / gap * .35) * gap * .16) / gap) - .5) * 2.; return smoothstep(dark + .22, dark - .22, w) * step(.02, dark); }
  void main(){
    float k = size.y / 760.; vec2 p = u * size + slide; vec3 c = at(u); float l = lum(c);
    float d = texture2D(deep, u).r, z = near * far / (far - (far - near) * d), front = 1. - smoothstep(dist + .9, dist + 1.7, z), sky = step(dist + 12., z);
    vec3 o;
    if (style == 0) {
      // Screen print: paper, night blue behind, black in front and a red that never quite lands in register.
      vec3 paper = vec3(.94, .89, .79), blue = vec3(.09, .2, .29), black = vec3(.07, .06, .08), ink = vec3(.93, .22, .15);
      float gap = 6.5 * k; vec2 q = mat2(.7071, -.7071, .7071, .7071) * p / gap; float dotty = length(fract(q) - .5);
      float shadeB = 1. - smoothstep(.16, .74, l), shadeF = 1. - smoothstep(.2, .5, l);
      vec3 back = mix(paper, blue, max(smoothstep(-.08, .08, shadeB * .78 - dotty), step(.86, shadeB)));
      vec3 fore = mix(paper, black, max(smoothstep(-.08, .08, shadeF * .72 - dotty) * step(.12, shadeF), step(.8, shadeF)));
      o = mix(back, fore, step(.5, front)); if (sky > .5) o = mix(blue, blue * .7, smoothstep(.3, .8, u.y));
      vec3 off = at(u + vec2(-2.4, 1.6) * k / size); float r = red(off); if (front < .5) r *= step(.5, off.r) * step(sky, .5);
      o = mix(o, o * ink * 1.02 + ink * .1 * step(.3, lum(o)), r * step(.12, l)); if (l < .17) o = mix(blue * .62, black, step(.5, front));
      if (red(c) > .5 && front > .5 && l > .2) o = mix(o, ink, .8);
      o *= 1. - .07 * step(.86, hash(p / (1.6 * k)));
    } else if (style == 1) {
      // Engraving: sepia lines on old paper. Only the red is another ink.
      vec3 paper = vec3(.91, .85, .72), ink = mix(vec3(.45, .36, .28), vec3(.1, .07, .07), front); float gap = 5.2 * k, dark = 1. - smoothstep(.05, .62, l); if (front < .5) dark *= .62; if (sky > .5) dark = .2 + .45 * u.y;
      float a = hatch(p, .78, gap, clamp(dark * 1.25, 0., .95));
      a = max(a, hatch(p, -.62, gap * 1.1, clamp(dark * 1.5 - .75, 0., .8))); a = max(a, step(.93, dark) * front);
      o = mix(paper, ink, a); o = mix(o, mix(vec3(.72, .1, .08), vec3(.36, .03, .04), a), red(c) * max(front, .55));
      o *= .97 + .05 * hash(p / (2.2 * k)); o *= 1. - .22 * smoothstep(.45, .95, length(u - .5));
    } else {
      // The street is asleep in grey; music wakes the colour up around it.
      float m = 0., rim = 0.; vec2 s = vec2(size.x / size.y, 1.);
      for (int i = 0; i < ${SPOTS}; i++) { if (spots[i].z <= 0.) continue; float e = length((u - spots[i].xy) * s) - spots[i].z; m = max(m, 1. - smoothstep(-.004, .004, e)); rim = max(rim, 1. - smoothstep(.003, .007, abs(e))); }
      float g = smoothstep(.03, .72, l); g = mix(g, floor(g * 5. + .5) / 5., .75); if (front < .5) g = g * .62 + .03;
      vec3 grey = mix(vec3(.045, .05, .075), vec3(.86, .88, .9), g), wild = mix(vec3(l), c, 1.75) * 1.75 + vec3(.05, .0, .08);
      if (front < .5) wild = mix(vec3(.2, .03, .42), vec3(1., .42, .3), clamp(l * 1.7, 0., 1.));
      o = mix(grey, wild, m); o = mix(o, vec3(1., .86, .4), rim * (1. - m) * .8);
      o = mix(o, c * 1.45, red(c) * front * (1. - m));
    }
    gl_FragColor = vec4(clamp(o, 0., 1.), 1.);
  }`

export function createPrint() {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) }); target.texture.colorSpace = THREE.NoColorSpace
  const spots = Array.from({ length: SPOTS }, () => new THREE.Vector3())
  const material = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: target.texture }, deep: { value: target.depthTexture }, size: { value: new THREE.Vector2(1, 1) }, slide: { value: new THREE.Vector2() }, near: { value: 1 }, far: { value: 100 }, dist: { value: 20 }, style: { value: 0 }, spots: { value: spots } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: PAINT })
  const plane = new THREE.PlaneGeometry(2, 2), scene = new THREE.Scene(); scene.add(new THREE.Mesh(plane, material))
  return {
    target, spots, uniforms: material.uniforms, scene,
    resize(w: number, h: number) { target.setSize(w, h); material.uniforms.size.value.set(w, h) },
    dispose() { target.depthTexture?.dispose(); target.dispose(); material.dispose(); plane.dispose() },
  }
}
