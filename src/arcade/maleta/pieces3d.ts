import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { PIECES, type Level } from './engine.ts'

/**
 * The seven things a DJ carries, modelled here with a radius of 1 and facing the player (+z).
 * Every level is a short list of parts; the stage draws each part once per level with instancing.
 */
export type Part = { geo: THREE.BufferGeometry; mat: THREE.Material; at?: THREE.Matrix4; pump?: boolean; shadow?: boolean }
export const COLORS = ['#c9f23a', '#ff3d94', '#ff8a2b', '#4d8dff', '#a06bff', '#dfe9ff', '#ffd45c'] as const

export function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
/** The DANZ flower, traced from public/brand/danz-flower.svg. */
export function flower(g: CanvasRenderingContext2D, x: number, y: number, size: number, line: string, heart = line) {
  const k = size / 100; g.save(); g.translate(x - size / 2, y - size / 2); g.scale(k, k); g.strokeStyle = line; g.lineWidth = 6
  for (const [cx, cy] of [[50, 20], [76, 35], [76, 65], [50, 80], [24, 65], [24, 35]]) { g.beginPath(); g.arc(cx, cy, 17.4, 0, 7); g.stroke() }
  g.fillStyle = heart; g.beginPath(); g.arc(50, 50, 19, 0, 7); g.fill(); g.restore()
}
function around(g: CanvasRenderingContext2D, text: string, r: number, start: number, spread: number) {
  g.textAlign = 'center'; g.textBaseline = 'middle'
  ;[...text].forEach((ch, i) => { const a = start + (i - (text.length - 1) / 2) * spread; g.save(); g.translate(256 + Math.sin(a) * r, 256 - Math.cos(a) * r); g.rotate(a); g.fillText(ch, 0, 0); g.restore() })
}

export function createPieces(keep: <T extends { dispose: () => void }>(o: T) => T) {
  const std = (o: THREE.MeshStandardMaterialParameters) => keep(new THREE.MeshStandardMaterial(o))
  const face = (r: number, z: number, seg = 56, inner = 0) => {
    const g = keep(inner ? new THREE.RingGeometry(inner, r, seg) : new THREE.CircleGeometry(r, seg)); g.translate(0, 0, z)
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / r / 2 + .5, p.getY(i) / r / 2 + .5)
    return g
  }
  /** Turned solids: profile points are [radius, z]. */
  const turn = (points: [number, number][], seg = 64) => keep(new THREE.LatheGeometry(points.map(([r, z]) => new THREE.Vector2(r, z)), seg).rotateX(Math.PI / 2))
  const place = (x: number, y: number, z: number, rz = 0, s: [number, number, number] = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(...s))
  const many = (geo: THREE.BufferGeometry, n: number, r: number, z: number, s: [number, number, number], turnBy = 0) => keep(mergeGeometries(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + turnBy; return geo.clone().applyMatrix4(place(Math.cos(a) * r, Math.sin(a) * r, z, a, s)) })))
  const chrome = std({ color: 0xdfe6f2, metalness: 1, roughness: .16 }), dark = std({ color: 0x16131d, metalness: .5, roughness: .42 }), rubber = std({ color: 0x0c0a11, roughness: .78 })

  /** Records: the light runs across the grooves, so the bow-tie of shine stays put while the disc turns. */
  const vinyl = (color: string, shine: number, clear = 0) => {
    const m = std({ color, roughness: .32, metalness: .1, emissive: color, emissiveIntensity: clear })
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vDisc; varying vec3 vTan;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vDisc = position.xy; vec3 along = vec3(-position.y, position.x, 0.);
        #ifdef USE_INSTANCING
          along = mat3(instanceMatrix) * along;
        #endif
        vTan = mat3(modelViewMatrix) * along;`)
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vDisc; varying vec3 vTan;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float rr = length(vDisc); vec3 T = normalize(vTan), V = normalize(vViewPosition);
          float groove = .72 + .28 * sin(rr * 260.), gap = smoothstep(.0, .012, abs(fract(rr * 5.2 + .1) - .5)); groove *= mix(.35, 1., gap);
          diffuseColor.rgb *= .75 + .4 * groove;
          vec3 tint = .5 + .5 * cos(vec3(0., 2.1, 4.2) + rr * 11. + atan(vDisc.y, vDisc.x) * 0.);
          vec3 sum = vec3(0.);
          vec3 L[3]; L[0] = normalize(vec3(-.55, .8, .5)); L[1] = normalize(vec3(.95, .25, .45)); L[2] = normalize(vec3(-.9, -.3, .5));
          vec3 C[3]; C[0] = vec3(1., .96, .9); C[1] = vec3(1., .35, .7); C[2] = vec3(.3, .75, 1.);
          for (int i = 0; i < 3; i++) { float d = dot(T, normalize(L[i] + V)); float k = 1. - d * d; sum += C[i] * (pow(k, 150.) * .9 + pow(k, 34.) * .16) * mix(vec3(1.), tint * 1.6, .38); }
          totalEmissiveRadiance += sum * groove * ${shine.toFixed(2)} * smoothstep(.3, .42, rr); }`)
    }
    m.customProgramCacheKey = () => `vinyl${shine}`; return m
  }
  const disc = turn([[.03, -.07], [.95, -.07], [.985, -.045], [1, 0], [.985, .045], [.95, .07], [.03, .07]], 72)
  const label = (color: string, ink: string, top: string, bottom: string, hole: number) => std({ roughness: .55, map: keep(paint(512, 512, g => {
    g.fillStyle = color; g.fillRect(0, 0, 512, 512); g.fillStyle = ink; g.beginPath(); g.moveTo(0, 300); g.lineTo(512, 230); g.lineTo(512, 300); g.lineTo(0, 372); g.globalAlpha = .16; g.fill(); g.globalAlpha = 1
    g.lineWidth = 7; g.strokeStyle = ink; g.beginPath(); g.arc(256, 256, 238, 0, 7); g.stroke()
    flower(g, 256, 256, 210, ink); g.fillStyle = ink; g.font = '900 50px system-ui,sans-serif'; around(g, top, 178, 0, .235); g.save(); g.translate(256, 256); g.rotate(Math.PI); g.translate(-256, -256); g.font = '800 36px system-ui,sans-serif'; around(g, bottom, 178, 0, .2); g.restore()
    g.fillStyle = '#08060c'; g.beginPath(); g.arc(256, 256, hole, 0, 7); g.fill()
  })) })

  // 0 · CHAPA: a tin badge with its print under a glossy dome.
  const dome = keep(new THREE.SphereGeometry(1.5, 40, 12, 0, Math.PI * 2, 0, Math.asin(.9 / 1.5)).rotateX(Math.PI / 2)); dome.translate(0, 0, -1.5 * Math.cos(Math.asin(.9 / 1.5)) + .16)
  { const p = dome.attributes.position, uv = dome.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.8 + .5, p.getY(i) / 1.8 + .5) }
  const badge = std({ roughness: .12, metalness: .05, map: keep(paint(256, 256, g => { g.fillStyle = COLORS[0]; g.fillRect(0, 0, 256, 256); g.fillStyle = '#a9d61f'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 190, i / 6 * Math.PI, (i + .5) / 6 * Math.PI); g.fill() } flower(g, 128, 128, 176, '#14180a') })) })
  // 3 · BOMBO: the front of a kick drum.
  const head = std({ roughness: .5, map: keep(paint(512, 512, g => {
    const r = g.createRadialGradient(256, 230, 30, 256, 256, 270); r.addColorStop(0, '#fffaf0'); r.addColorStop(1, '#e2d9c8'); g.fillStyle = r; g.fillRect(0, 0, 512, 512)
    flower(g, 256, 214, 250, '#17151d'); g.fillStyle = '#17151d'; g.textAlign = 'center'; g.font = '900 92px system-ui,sans-serif'; g.fillText('DANZ', 256, 432)
    g.strokeStyle = '#17151d33'; g.lineWidth = 5; g.beginPath(); g.arc(256, 256, 226, 0, 7); g.stroke()
  })) })
  const sparkle = std({ color: 0x2c6bff, metalness: .75, roughness: .24, emissive: 0x0a2a8c, emissiveIntensity: .5 })
  const lug = keep(new THREE.BoxGeometry(1, 1, 1)), bolt = keep(new THREE.CylinderGeometry(1, 1, 1, 10).rotateX(Math.PI / 2))
  // 4 · ALTAVOZ: a woofer; the cone breathes with the beat.
  const cone = std({ color: 0x8b4dff, roughness: .5, metalness: .2, side: THREE.DoubleSide, emissive: 0x4a12c9, emissiveIntensity: .55 }), cap = std({ color: 0x1a1522, roughness: .1, metalness: .6 })
  // 5 · BOLA DE ESPEJOS: real tiles, each looking a slightly different way.
  const mirror = () => {
    const pos: number[] = [], nor: number[] = [], v = new THREE.Vector3(), rows = 15; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5
    for (let i = 0; i < rows; i++) {
      const p0 = (i + .06) / rows * Math.PI, p1 = (i + .94) / rows * Math.PI, n = Math.max(4, Math.round(Math.sin((p0 + p1) / 2) * rows * 2))
      for (let j = 0; j < n; j++) {
        const t0 = (j + .06) / n * Math.PI * 2, t1 = (j + .94) / n * Math.PI * 2, at = (p: number, t: number) => new THREE.Vector3(Math.sin(p) * Math.cos(t), Math.cos(p), Math.sin(p) * Math.sin(t))
        const q = [at(p0, t0), at(p1, t0), at(p1, t1), at(p0, t1)]; v.set(0, 0, 0); q.forEach(c => v.add(c)); v.normalize(); v.x += rnd() * .22; v.y += rnd() * .22; v.z += rnd() * .22; v.normalize()
        for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(q[k].x, q[k].y, q[k].z); nor.push(v.x, v.y, v.z) }
      }
    }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.rotateX(.5); g.rotateZ(.25); return g
  }
  const glass = std({ color: 0xffffff, metalness: .86, roughness: .08, envMapIntensity: 2.6, emissive: 0x7f8fc8, emissiveIntensity: .13, side: THREE.DoubleSide }), core = std({ color: 0x1c1f2b, roughness: .8 }), sphere = keep(new THREE.SphereGeometry(1, 32, 20))
  // 6 · YEPPO: six puffy petals and that face.
  const yellow = std({ color: 0xffc93f, roughness: .34, emissive: 0xff9a1f, emissiveIntensity: .12 }), brown = keep(new THREE.MeshBasicMaterial({ color: 0x3b2428, side: THREE.BackSide })), petal = keep(new THREE.SphereGeometry(1, 24, 16))
  const petals = (grow: number) => many(petal, 6, .575, 0, [.425 + grow, .33 + grow, .36 + grow], Math.PI / 6)
  const mug = keep(new THREE.SphereGeometry(1, 32, 20)); { const p = mug.attributes.position, uv = mug.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2 + .5, p.getY(i) / 2 + .5) }
  const grin = std({ roughness: .34, map: keep(paint(512, 512, g => {
    const r = g.createRadialGradient(256, 210, 30, 256, 256, 270); r.addColorStop(0, '#ffe88f'); r.addColorStop(1, '#ffcb47'); g.fillStyle = r; g.fillRect(0, 0, 512, 512)
    g.strokeStyle = '#3b2428'; g.lineCap = 'round'; g.lineWidth = 34; for (const x of [178, 334]) { g.beginPath(); g.moveTo(x, 176); g.lineTo(x, 236); g.stroke() }
    g.fillStyle = '#ff9d5c66'; for (const x of [110, 402]) { g.beginPath(); g.ellipse(x, 286, 38, 24, 0, 0, 7); g.fill() }
    g.lineWidth = 27; g.beginPath(); g.arc(256, 262, 92, .28, Math.PI - .28); g.stroke()
    g.fillStyle = '#f0716f'; g.strokeStyle = '#3b2428'; g.lineWidth = 12; g.beginPath(); g.ellipse(290, 366, 30, 36, -.25, 0, 7); g.fill(); g.stroke()
  })) })

  const levels: Part[][] = [
    [{ geo: turn([[.02, -.16], [.92, -.16], [1, -.08], [1, .02], [.9, .12]], 40), mat: chrome, shadow: true }, { geo: dome, mat: badge }],
    [{ geo: disc, mat: vinyl(COLORS[1], .75, .16), shadow: true }, { geo: face(.5, .085), mat: label('#fff3d2', '#c2125f', 'DANZ', '45 RPM', 84) }, { geo: keep(new THREE.TorusGeometry(.5, .012, 8, 48)), mat: chrome, at: place(0, 0, .08) }],
    [{ geo: disc, mat: vinyl('#0b090f', 1.05), shadow: true }, { geo: face(.37, .085), mat: label(COLORS[2], '#1a0d06', 'DANZ', 'COLLECTIVE', 18) }],
    [{ geo: turn([[.9, -.5], [.93, -.42], [.93, .3]], 48), mat: sparkle, shadow: true }, { geo: turn([[.86, .26], [.96, .24], [1, .3], [1, .4], [.96, .46], [.88, .44], [.86, .36]], 64), mat: std({ color: 0x3f7dff, metalness: .35, roughness: .2 }) }, { geo: face(.89, .36), mat: head }, { geo: many(lug, 8, .95, .4, [.13, .08, .22]), mat: chrome }, { geo: many(bolt, 8, .93, .54, [.035, .035, .1]), mat: chrome }],
    [{ geo: turn([[.3, -.5], [.62, -.42], [.86, -.02], [1, .02], [1, .14], [.95, .19], [.82, .17], [.8, .1]], 64), mat: dark, shadow: true }, { geo: many(bolt, 8, .9, .2, [.045, .045, .05], .2), mat: chrome }, { geo: keep(new THREE.TorusGeometry(.72, .09, 12, 56)), mat: rubber, at: place(0, 0, .14) }, { geo: turn([[.66, .14], [.5, .0], [.3, -.13], [.18, -.17]], 56), mat: cone, pump: true }, { geo: many(lug, 24, .49, .035, [.3, .008, .02]), mat: cone, pump: true }, { geo: sphere, mat: cap, at: place(0, 0, -.12, 0, [.25, .25, .16]), pump: true }, { geo: keep(new THREE.TorusGeometry(.79, .014, 8, 64)), mat: chrome, at: place(0, 0, .19) }],
    [{ geo: sphere, mat: core, at: place(0, 0, 0, 0, [.975, .975, .975]), shadow: true }, { geo: mirror(), mat: glass }],
    [{ geo: petals(.028), mat: brown }, { geo: petals(0), mat: yellow, shadow: true }, { geo: sphere, mat: brown, at: place(0, 0, .16, 0, [.475, .455, .34]) }, { geo: mug, mat: grin, at: place(0, 0, .17, 0, [.445, .425, .335]) }],
  ]
  return { levels, chrome, dark, rubber, std, turn, face }
}

/** One picture of each piece for the HUD, drawn with the same models. */
export function drawIcons(renderer: THREE.WebGLRenderer, levels: Part[][], env: THREE.Texture | null, size = 144): string[] {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, .1, 30), ratio = renderer.getPixelRatio(); camera.position.set(-.7, .9, 6.4); camera.lookAt(0, 0, 0); scene.environment = env
  scene.add(new THREE.HemisphereLight(0xffffff, 0x553377, 1.4)); const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.set(-2, 4, 5); scene.add(sun)
  const out: string[] = [], c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d')!
  renderer.setPixelRatio(1); renderer.setSize(size, size, false); renderer.setClearColor(0, 0)
  for (const [i] of PIECES.entries()) {
    const group = new THREE.Group(); group.rotation.z = -.2
    for (const p of levels[i as Level]) { const m = new THREE.Mesh(p.geo, p.mat); if (p.at) m.applyMatrix4(p.at); group.add(m) }
    scene.add(group); renderer.render(scene, camera); scene.remove(group)
    g.clearRect(0, 0, size, size); g.drawImage(renderer.domElement, 0, 0); out.push(c.toDataURL())
  }
  renderer.setPixelRatio(ratio); return out
}
