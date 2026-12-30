import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/**
 * The seven things a DJ carries, modelled here with a radius of 1 and facing the player (+z).
 * Look: "cartel con volumen", the SEIS poster turned into glossy toys. Everything wears the same die-cut
 * edge, an ink line and a paper rim inside the radius the physics uses, so no piece gets lost on the foam.
 * Every level is a short list of parts; the stage draws each part once per level with instancing.
 */
export type Part = {
  geo: THREE.BufferGeometry; mat: THREE.Material; at?: THREE.Matrix4
  /** Moves with the kick drum. */ pump?: boolean
  /** Yeppo's face: stays upright while the petals roll. `left` and `right` are the eyes, which blink and wink; `calm` and `scared` are the two mouths. */ face?: boolean; only?: 'left' | 'right' | 'calm' | 'scared'
}
export const INK = '#120e16', PAPER = '#f6e9d2', ACID = '#d8ff1f', PINK = '#ff3e9e', FONT = "'LM Display',Impact,sans-serif"
export const COLORS = [ACID, PINK, PAPER, '#2f7bff', '#ff6a1f', '#bfefff', '#ffc82e'] as const

export function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
/** The DANZ flower, traced from public/brand/danz-flower.svg. */
export function flower(g: CanvasRenderingContext2D, x: number, y: number, size: number, line: string, fill: string | null = null, weight = 6, heart = line) {
  const k = size / 100; g.save(); g.translate(x - size / 2, y - size / 2); g.scale(k, k); g.strokeStyle = line; g.lineWidth = weight
  for (const [cx, cy] of [[50, 20], [76, 35], [76, 65], [50, 80], [24, 65], [24, 35]]) { g.beginPath(); g.arc(cx, cy, 17.4, 0, 7); if (fill) { g.fillStyle = fill; g.fill() } g.stroke() }
  g.fillStyle = heart; g.beginPath(); g.arc(50, 50, 19, 0, 7); g.fill(); g.restore()
}
/** Letters along a circle of a 512 texture. */
function around(g: CanvasRenderingContext2D, text: string, r: number, start: number, spread: number) {
  g.textAlign = 'center'; g.textBaseline = 'middle'
  ;[...text].forEach((ch, i) => { const a = start + (i - (text.length - 1) / 2) * spread; g.save(); g.translate(256 + Math.sin(a) * r, 256 - Math.cos(a) * r); g.rotate(a); g.fillText(ch, 0, 0); g.restore() })
}
const dot = (g: CanvasRenderingContext2D, r: number, color: string) => { g.fillStyle = color; g.beginPath(); g.arc(256, 256, r, 0, 7); g.fill() }

export function createPieces(keep: <T extends { dispose: () => void }>(o: T) => T, env: THREE.Texture) {
  // envMap goes on every material: with only scene.environment, three ignores envMapIntensity.
  const std = (o: THREE.MeshStandardMaterialParameters) => keep(new THREE.MeshStandardMaterial({ envMap: env, ...o }))
  const flat = (o: THREE.MeshBasicMaterialParameters) => keep(new THREE.MeshBasicMaterial({ toneMapped: false, ...o }))
  const place = (x: number, y: number, z: number, rz = 0, s: [number, number, number] = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(...s))
  const planar = (g: THREE.BufferGeometry, r: number) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / r / 2 + .5, p.getY(i) / r / 2 + .5); return g }
  const face = (r: number, z: number, seg = 56) => planar(keep(new THREE.CircleGeometry(r, seg)).translate(0, 0, z), r)
  /** A shallow cap of radius r that rises h, for skins, tins and domes. */
  const cap = (r: number, h: number, z: number) => { const R = (r * r + h * h) / 2 / h; return planar(keep(new THREE.SphereGeometry(R, 44, 12, 0, Math.PI * 2, 0, Math.asin(Math.min(1, r / R))).rotateX(Math.PI / 2).translate(0, 0, z + h - R)), r) }
  /** Turned solids: profile points are [radius, z]. */
  const turn = (points: [number, number][], seg = 64) => keep(new THREE.LatheGeometry(points.map(([r, z]) => new THREE.Vector2(r, z)), seg).rotateX(Math.PI / 2))
  const many = (geo: THREE.BufferGeometry, n: number, r: number, z: number, s: [number, number, number], turnBy = 0) => keep(mergeGeometries(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + turnBy; return geo.clone().applyMatrix4(place(Math.cos(a) * r, Math.sin(a) * r, z, a, s)) })))
  const inked = (list: [THREE.BufferGeometry, string][]) => keep(mergeGeometries(list.map(([geo, color]) => { const g = geo.clone(), c = new THREE.Color(color), n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3)); return g })))
  const print = flat({ vertexColors: true }), chrome = std({ color: 0xeef1f6, metalness: 1, roughness: .24, envMapIntensity: 1.25 })
  const ringed = (inner: number, outer: number, z: number, seg = 64) => keep(new THREE.RingGeometry(inner, outer, seg).translate(0, 0, z))
  /** The die-cut edge of the discs. */
  const cut = inked([[ringed(.945, 1, 0), INK], [ringed(.87, .95, .004), PAPER]])

  /** Records: two clean wedges of light that stay put while the disc turns, and a few broad grooves that never shimmer. */
  const vinyl = (color: string, grooves: number, rainbow: number, wedge: string) => {
    const m = std({ color, roughness: .5, envMapIntensity: .25 })
    m.onBeforeCompile = s => {
      s.uniforms.wedge = { value: new THREE.Color(wedge) }
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vDisc; varying vec3 vTan;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vDisc = position.xy; vec3 along = vec3(-position.y, position.x, 0.);
        #ifdef USE_INSTANCING
          along = mat3(instanceMatrix) * along;
        #endif
        vTan = mat3(modelViewMatrix) * along;`)
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vDisc; varying vec3 vTan; uniform vec3 wedge;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float rr = length(vDisc), lane = abs(fract(rr * ${grooves.toFixed(1)}) - .5), w = fwidth(rr) * ${grooves.toFixed(1)};
          float groove = smoothstep(.03, .05 + w, lane); diffuseColor.rgb *= mix(.55, 1., groove);
          float d = dot(normalize(vTan), normalize(vec3(-.62, .78, 1.25))), k = 1. - d * d;
          float light = smoothstep(.968, .985, k) * .62 + smoothstep(.9, .99, k) * .2, edge = smoothstep(.925, .955, k) * (1. - smoothstep(.965, .985, k));
          vec3 hue = .5 + .5 * cos(vec3(0., 2.1, 4.2) + k * 90. + rr * 3.);
          totalEmissiveRadiance += (wedge * light + hue * edge * ${rainbow.toFixed(2)}) * mix(.5, 1., groove); }`)
    }
    m.customProgramCacheKey = () => `vinyl${grooves}${rainbow}`; return m
  }
  const disc = turn([[.03, .02], [.84, .02], [.875, .04], [.885, .07], [.875, .1], [.84, .115], [.03, .115]], 72)

  const label = (color: string, ink: string, ring: string, hole: number, holeRim: string) => std({ roughness: .6, envMapIntensity: .4, map: keep(paint(512, 512, g => {
    g.fillStyle = color; g.fillRect(0, 0, 512, 512); g.lineWidth = 16; g.strokeStyle = INK; g.beginPath(); g.arc(256, 256, 248, 0, 7); g.stroke()
    g.fillStyle = ink; g.font = `74px ${FONT}`; for (const k of [0, 1]) around(g, ring, 186, k * Math.PI, .34)
    if (hole > 40) { dot(g, hole + 16, holeRim); dot(g, hole, INK) } else { flower(g, 256, 256, 236, ink, null, 8); dot(g, hole, color) }
  })) })

  // 0 · CHAPA: domed acid tin with a thick flower.
  const badge = std({ roughness: .16, envMapIntensity: .9, map: keep(paint(256, 256, g => { g.fillStyle = ACID; g.fillRect(0, 0, 256, 256); g.lineWidth = 10; g.strokeStyle = '#9fc400'; g.beginPath(); g.arc(128, 128, 121, 0, 7); g.stroke(); flower(g, 128, 128, 196, INK, PAPER, 9) })) })
  // 3 · BOMBO: paper skin, blue hoop, chunky lugs. The name runs round the edge, so it is never upside down.
  const skin = std({ roughness: .62, envMapIntensity: .5, map: keep(paint(512, 512, g => {
    const r = g.createRadialGradient(256, 256, 120, 256, 256, 256); r.addColorStop(0, '#fff6e4'); r.addColorStop(.86, PAPER); r.addColorStop(1, '#b79f7c'); g.fillStyle = r; g.fillRect(0, 0, 512, 512)
    flower(g, 256, 256, 262, INK, null, 7); g.fillStyle = INK; g.font = `70px ${FONT}`; for (const k of [0, 1, 2]) around(g, 'DANZ', 192, k * Math.PI * 2 / 3, .27)
  })) })
  const blue = std({ color: 0x1f6bff, metalness: .1, roughness: .24, envMapIntensity: .9 }), cube = keep(new THREE.BoxGeometry(1, 1, 1)), bolt = keep(new THREE.CylinderGeometry(1, 1.15, 1, 14).rotateX(Math.PI / 2))
  // 4 · ALTAVOZ: orange cone with moulded ribs; it breathes with the beat.
  const rubber = std({ color: 0x1c1722, roughness: .42, envMapIntensity: .8 }), cone = std({ color: 0xff6a1f, roughness: .5, envMapIntensity: .55, side: THREE.DoubleSide, emissive: 0xff3a00, emissiveIntensity: .12 })
  const dust = std({ roughness: .14, envMapIntensity: .9, map: keep(paint(256, 256, g => { g.fillStyle = INK; g.fillRect(0, 0, 256, 256); flower(g, 128, 128, 178, PAPER, null, 9) })) })
  const ribs: [number, number][] = [[.68, .1], [.62, .03], [.575, .05], [.53, -.03], [.47, -.09], [.425, -.07], [.38, -.15], [.32, -.2], [.2, -.22]]
  // 5 · BOLA DE ESPEJOS: big tiles in a few printed tones that catch the light one by one.
  const time = { value: 0 }
  const mirrorOf = (tint: string, dyed: number) => keep(new THREE.ShaderMaterial({
    uniforms: { time, dye: { value: new THREE.Color().setStyle(tint, THREE.LinearSRGBColorSpace) }, dyed: { value: dyed } },
    vertexShader: `attribute float seed; varying vec3 vN; varying float vS; uniform float time;
      void main() { float a = time * .35, c = cos(a), s = sin(a); mat3 r = mat3(c, 0., -s, 0., 1., 0., s, 0., c); mat3 tilt = mat3(1., 0., 0., 0., .9, .43, 0., -.43, .9);
        vec3 p = tilt * r * position, n = tilt * r * normal; p.z *= .74; vS = seed; mat4 m = modelViewMatrix;
        #ifdef USE_INSTANCING
          m = m * instanceMatrix;
        #endif
        vN = mat3(m) * n; gl_Position = projectionMatrix * m * vec4(p, 1.); }`,
    fragmentShader: `varying vec3 vN; varying float vS; uniform float time, dyed; uniform vec3 dye;
      void main() { float k = dot(normalize(vN), normalize(vec3(-.5, .62, .6))) + (vS - .5) * .5, two = fract(vS * 17.3);
        vec3 c = k > .93 ? vec3(1.) : k > .66 ? vec3(.75, .94, 1.) : k > .3 ? vec3(.53, .6, .86) : k > -.05 ? vec3(.35, .34, .62) : vec3(.2, .17, .38);
        if (two < .07 && k > .15) c = vec3(1., .3, .64); else if (two > .95 && k > .15) c = vec3(.85, 1., .12);
        c = mix(c, k > .93 ? vec3(1.) : k > .66 ? mix(dye, vec3(1.), .45) : k > .3 ? dye : k > -.05 ? dye * .72 : dye * .45, dyed);
        if (sin(time * 2.1 + vS * 90.) > .975) c = vec3(1.); gl_FragColor = vec4(c, 1.); }`,
  })), mirror = mirrorOf('#ffffff', 0)
  const tiles = () => {
    const pos: number[] = [], nor: number[] = [], seeds: number[] = [], v = new THREE.Vector3(), rows = 12, R = .875; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
    for (let i = 0; i < rows; i++) {
      const p0 = (i + .07) / rows * Math.PI, p1 = (i + .93) / rows * Math.PI, n = Math.max(5, Math.round(Math.sin((p0 + p1) / 2) * rows * 2))
      for (let j = 0; j < n; j++) {
        const t0 = (j + .07) / n * Math.PI * 2, t1 = (j + .93) / n * Math.PI * 2, at = (p: number, t: number) => new THREE.Vector3(Math.sin(p) * Math.cos(t), Math.cos(p), Math.sin(p) * Math.sin(t)), s = rnd()
        const q = [at(p0, t0), at(p1, t0), at(p1, t1), at(p0, t1)]; v.set(0, 0, 0); q.forEach(c => v.add(c)); v.normalize(); v.x += (rnd() - .5) * .2; v.y += (rnd() - .5) * .2; v.normalize()
        for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(q[k].x * R, q[k].y * R, q[k].z * R); nor.push(v.x, v.y, v.z); seeds.push(s) }
      }
    }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 1)); return g
  }
  const ball = keep(new THREE.SphereGeometry(1, 28, 18)), joint = flat({ color: 0x1d1638 })
  // 6 · YEPPO: six round petals with orange roots and a face of paper in front of them, never cut by them.
  const petalGeo = many(ball, 6, .57, 0, [.36, .312, .25], Math.PI / 6); {
    const p = petalGeo.attributes.position, root = new THREE.Color('#f08a1c'), tip = new THREE.Color('#ffd23a'), c = new THREE.Color(), out: number[] = []
    for (let i = 0; i < p.count; i++) { c.copy(root).lerp(tip, THREE.MathUtils.smoothstep(Math.hypot(p.getX(i), p.getY(i)), .36, .66)); out.push(c.r, c.g, c.b) }
    petalGeo.setAttribute('color', new THREE.Float32BufferAttribute(out, 3))
  }
  const round = keep(new THREE.CircleGeometry(1, 36)), backing = inked([[many(round, 6, .565, -.06, [.455, .415, 1], Math.PI / 6), INK], [many(round, 6, .565, -.05, [.407, .366, 1], Math.PI / 6), PAPER], [keep(new THREE.CircleGeometry(.72, 40)).clone().translate(0, 0, -.04), INK]])
  const yellow = std({ vertexColors: true, roughness: .3, envMapIntensity: .75, emissive: 0xffc400, emissiveIntensity: .34 }), cream = std({ color: 0xfff1d6, roughness: .45, envMapIntensity: .6, emissive: 0xfff1d6, emissiveIntensity: .24 }), ink = flat({ color: INK }), blush = flat({ color: 0xffb38a }), tongue = flat({ color: PINK })
  const eye = keep(new THREE.CapsuleGeometry(.042, .085, 6, 14)), eyes = [-1, 1].map(s => keep(eye.clone().translate(s * .155, 0, 0)))
  const cheeks = keep(mergeGeometries([round.clone().applyMatrix4(place(-.285, -.075, .47, 0, [.062, .042, 1])), round.clone().applyMatrix4(place(.285, -.075, .47, 0, [.062, .042, 1]))]))
  const smile = keep(new THREE.TorusGeometry(.185, .028, 8, 28, Math.PI * .74).rotateZ(Math.PI * 1.13))
  const mouth = keep(mergeGeometries([ball.clone().applyMatrix4(place(.07, -.205, .488, -.2, [.066, .08, .05]))])), rim = inked([[ball.clone().applyMatrix4(place(.07, -.207, .478, -.2, [.09, .105, .05])), INK]])

  const levels: Part[][] = [
    [{ geo: cut, mat: print }, { geo: cap(.87, .24, .02), mat: badge }],
    [{ geo: cut, mat: print }, { geo: disc, mat: vinyl(PINK, 9, .1, '#ffe3f0') }, { geo: face(.5, .12), mat: label(PAPER, '#e01f7c', 'DANZ', 92, PINK) }],
    [{ geo: cut, mat: print }, { geo: disc, mat: vinyl('#17121c', 11, .45, PAPER) }, { geo: face(.37, .12), mat: label(ACID, INK, '', 20, INK) }],
    [{ geo: cut, mat: print }, { geo: turn([[.875, .02], [.875, .29], [.84, .34], [.77, .34], [.735, .3], [.73, .1]], 64), mat: blue }, { geo: cap(.745, .07, .16), mat: skin }, { geo: many(cube, 8, .81, .34, [.17, .13, .14], Math.PI / 8), mat: chrome }],
    [{ geo: cut, mat: print }, { geo: turn([[.875, .02], [.875, .13], [.82, .13], [.8, .2], [.75, .26], [.7, .22], [.67, .1]], 64), mat: rubber }, { geo: many(bolt, 8, .845, .15, [.034, .034, .05], .2), mat: chrome }, { geo: turn(ribs, 56), mat: cone, pump: true }, { geo: cap(.25, .13, -.18), mat: dust, pump: true }],
    [{ geo: cut, mat: print }, { geo: ball, mat: joint, at: place(0, 0, 0, 0, [.862, .862, .62]) }, { geo: tiles(), mat: mirror }],
    [{ geo: backing, mat: print }, { geo: petalGeo, mat: yellow }, { geo: keep(new THREE.TorusGeometry(.445, .034, 10, 48)), mat: ink, at: place(0, 0, .3), face: true }, { geo: ball, mat: cream, at: place(0, 0, .3, 0, [.43, .43, .21]), face: true }, { geo: cheeks, mat: blush, face: true }, { geo: eyes[0], mat: ink, at: place(0, .085, .49), face: true, only: 'left' }, { geo: eyes[1], mat: ink, at: place(0, .085, .49), face: true, only: 'right' },
      { geo: smile, mat: ink, at: place(0, -.045, .487), face: true, only: 'calm' }, { geo: rim, mat: ink, face: true, only: 'calm' }, { geo: mouth, mat: tongue, face: true, only: 'calm' }, { geo: ball, mat: ink, at: place(0, -.16, .48, 0, [.07, .085, .04]), face: true, only: 'scared' }],
  ]
  // TRASTO: a high-top sneaker that joins with nothing. Extruded, with the same die-cut edge as everybody else.
  const outline = (points: [number, number][]) => { const s = new THREE.Shape(); s.moveTo(...points[0]); for (const p of points.slice(1)) s.lineTo(...p); s.closePath(); return s }
  const whole = outline([[-.62, -.5], [-.6, .1], [-.64, .56], [-.5, .62], [-.14, .56], [-.04, .5], [.1, .16], [.34, -.02], [.6, -.1], [.72, -.26], [.72, -.5]])
  const upper = outline([[-.58, -.28], [-.57, .1], [-.61, .54], [-.5, .58], [-.16, .53], [-.06, .46], [.08, .12], [.32, -.06], [.46, -.1], [.42, -.28]]), sole = outline([[-.64, -.5], [-.64, -.27], [.74, -.27], [.74, -.5]]), toe = outline([[.45, -.27], [.49, -.1], [.6, -.13], [.7, -.27]])
  const solid = (s: THREE.Shape, depth: number, z: number, bevel: number) => { const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: Math.min(bevel, .05), bevelSegments: 3, curveSegments: 8 }); g.translate(0, 0, z); return g }
  const flatShape = (s: THREE.Shape, bevel: number, z: number) => solid(s, .004, z, bevel)
  const lace = (x: number, y: number) => new THREE.BoxGeometry(.25, .055, .06).toNonIndexed().applyMatrix4(place(x, y, .36, .5))
  const junk: Part[] = [
    { geo: inked([[flatShape(whole, .23, -.12), INK], [flatShape(whole, .16, -.06), PAPER], [flatShape(whole, .07, 0), INK]]), mat: print },
    { geo: keep(solid(upper, .2, .06, .045)), mat: std({ color: 0xff2e3d, roughness: .5, envMapIntensity: .55, emissive: 0xff2e3d, emissiveIntensity: .12 }) },
    { geo: keep(mergeGeometries([solid(sole, .26, .06, .04), solid(toe, .23, .06, .04), lace(-.02, .36), lace(.06, .2), lace(.17, .06)])), mat: std({ color: 0xfff1d6, roughness: .5, envMapIntensity: .6, emissive: 0xfff1d6, emissiveIntensity: .2 }) },
    { geo: planar(keep(new THREE.CircleGeometry(.17, 30)).translate(0, 0, .325), .17), mat: flat({ transparent: true, map: keep(paint(128, 128, g => { g.fillStyle = PAPER; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill(); flower(g, 64, 64, 104, INK, null, 9) })) }), at: place(-.36, .24, 0) },
  ]
  // FRÁGIL: goes over any piece, a rim of ice and a strip of tape across it.
  const glass: Part[] = [{ geo: face(1.02, .9), mat: flat({ transparent: true, depthWrite: false, map: keep(paint(512, 512, g => {
    dot(g, 250, '#bfefff30'); g.lineWidth = 30; g.strokeStyle = INK; g.beginPath(); g.arc(256, 256, 236, 0, 7); g.stroke(); g.lineWidth = 17; g.strokeStyle = '#bfefff'; g.setLineDash([62, 20]); g.stroke(); g.setLineDash([])
    g.save(); g.beginPath(); g.arc(256, 256, 244, 0, 7); g.clip(); g.translate(256, 256); g.rotate(-.5); g.fillStyle = INK; g.fillRect(-300, -58, 600, 116); g.fillStyle = PAPER; g.fillRect(-300, -48, 600, 96); g.fillStyle = '#ff2e3d'; g.font = `92px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FRÁGIL', 0, 5); g.restore()
  })) }) }]
  // The balls of LA BOLA: the same mirror ball dyed, and the plain one for the wild ball.
  // Each colour also wears its own mark, always upright, so nobody has to tell them apart by colour: a dot, two bars, a triangle, a star and the flower.
  const marks: ((g: CanvasRenderingContext2D) => void)[] = [
    g => { g.beginPath(); g.arc(128, 128, 50, 0, 7); g.fill() },
    g => { for (const x of [82, 146]) { g.beginPath(); g.roundRect(x - 4, 70, 36, 116, 10); g.fill() } },
    g => { g.beginPath(); g.moveTo(128, 58); g.lineTo(196, 178); g.lineTo(60, 178); g.closePath(); g.fill() },
    g => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 34 : 80; g.lineTo(128 + Math.cos(a) * r, 132 + Math.sin(a) * r) } g.closePath(); g.fill() },
    g => flower(g, 128, 128, 176, INK, ACID, 11),
  ]
  const markOf = (i: number, tint: string): Part => ({ geo: face(.52, .7, 40), face: true, mat: flat({ transparent: true, map: keep(paint(256, 256, g => { g.fillStyle = INK; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = i === 4 ? PAPER : tint; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.fill(); g.fillStyle = INK; marks[i](g) })) }) })
  const facets = levels[5][2].geo, balls: Part[][] = [PINK, '#5b9bff', '#ff6a1f', '#ffc82e', ''].map((tint, i) => [levels[5][0], levels[5][1], { geo: facets, mat: tint ? mirrorOf(tint === '#5b9bff' ? '#2f7bff' : tint, 1) : mirror }, ...i === 4 ? [{ geo: ringed(1.02, 1.17, .02), mat: flat({ color: ACID }) }, { geo: ringed(1.17, 1.24, .01), mat: flat({ color: INK }) }] : [], markOf(i, tint)])
  // PESADA: an iron belt with bolts. DOBLE: a zigzag of paper where it is going to split.
  const iron = std({ color: 0x4a4854, metalness: .85, roughness: .42, envMapIntensity: 1 }), effects: Part[][] = [
    [{ geo: ringed(.62, 1.06, .56), mat: flat({ color: INK }) }, { geo: turn([[.68, .56], [.7, .68], [.98, .62], [1, .5]], 48), mat: iron }, { geo: many(bolt, 8, .84, .68, [.075, .075, .1]), mat: chrome }],
    [{ geo: face(1.04, .82), face: true, mat: flat({ transparent: true, depthWrite: false, map: keep(paint(256, 256, g => { const zig = (w: number, color: string) => { g.strokeStyle = color; g.lineWidth = w; g.lineJoin = 'miter'; g.beginPath(); [0, 1, 2, 3, 4, 5, 6].forEach(i => g.lineTo(128 + (i % 2 ? 24 : -24), i * 43)); g.stroke() }; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.clip(); zig(42, INK); zig(22, PAPER) })) }) }],
  ]
  return { levels, balls, effects, junk, glass, chrome, rubber, cone, std, flat, time, ink }
}

/** One picture of each piece for the panels, drawn with the same models. */
export function drawIcons(renderer: THREE.WebGLRenderer, levels: Part[][], size = 168): string[] {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1.03, 1.03, 1.03, -1.03, .1, 30), ratio = renderer.getPixelRatio(); camera.position.set(0, 0, 9)
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a6cc, 1.5)); const sun = new THREE.DirectionalLight(0xfff4e2, 2.4); sun.position.set(-4, 6, 8); scene.add(sun)
  const out: string[] = [], c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d')!
  renderer.setPixelRatio(1); renderer.setSize(size, size, false); renderer.setClearColor(0, 0)
  for (const [i, parts] of levels.entries()) {
    const group = new THREE.Group(); if (i !== 6) group.rotation.z = -.14
    for (const p of parts) { if (p.only === 'scared') continue; const m = new THREE.Mesh(p.geo, p.mat); if (p.at) m.applyMatrix4(p.at); group.add(m) }
    scene.add(group); renderer.render(scene, camera); scene.remove(group)
    g.clearRect(0, 0, size, size); g.drawImage(renderer.domElement, 0, 0); out.push(c.toDataURL())
  }
  renderer.setPixelRatio(ratio); return out
}
