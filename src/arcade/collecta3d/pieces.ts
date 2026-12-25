import * as THREE from 'three'
import type { LayoutId } from '../arena/engine'
import { model, Sculpt, type Model } from './kit'

/**
 * Stage furniture, one square cell each and facing +Z (the renderer turns it to the camera).
 * Heights stay under .78 so nothing hides the cell behind it from the tilted camera.
 */
const GOLD = '#ffb52e', STEEL = '#c9d1dc', CASE = '#262433'
function wedge(s: Sculpt, color: string) {
  const shape = new THREE.Shape([[-.45, 0], [.45, 0], [.45, .2], [-.08, .74], [-.45, .74]].map(([x, y]) => new THREE.Vector2(x, y)))
  const g = new THREE.ExtrudeGeometry(shape, { depth: .86, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1 })
  return s.add(g.translate(0, 0, -.43).rotateY(-Math.PI / 2), color)
}
function cone(s: Sculpt, r: number, x: number, y: number, z: number, tilt: number, ring = GOLD) {
  const n = new THREE.Vector3(0, Math.cos(tilt), Math.sin(tilt)), at = (d: number) => [x, y + n.y * d, z + n.z * d] as const
  s.tube('#15121e', r, .04, ...at(0), tilt, 0, 20).ring(ring, r, .026, ...at(.03), Math.PI / 2 + tilt).tube('#3a3548', r * .72, .03, ...at(.02), tilt, 0, 18, r * .5)
  return s.ball(ring, r * .27, ...at(.045), 1, .7, 1)
}
function flightcase(s: Sculpt, w: number, h: number, d: number, y: number, body: string, flower = true, x = 0) {
  s.box(body, w, h, d, x, y + h / 2, 0, .03)
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
    s.box(STEEL, .05, h + .01, .05, x + dx * (w / 2 - .015), y + h / 2, dz * (d / 2 - .015), .01)
    for (const dy of [0, 1]) s.box('#eef2f7', .13, .11, .13, x + dx * (w / 2 - .05), y + .05 + dy * (h - .1), dz * (d / 2 - .05), .03)
  }
  for (const dz of [-1, 1]) s.box(STEEL, w, .045, .045, x, y + h - .015, dz * (d / 2 - .015), .01).box(STEEL, w, .035, .03, x, y + h * .66, dz * d / 2, .01)
  for (const dx of [-1, 1]) s.box(STEEL, .045, .045, d, x + dx * (w / 2 - .015), y + h - .015, 0, .01)
  if (flower) s.flower('#fff4dc', body, Math.min(w, d) * .27, x, y + h + .012, 0, -Math.PI / 2).flower('#fff4dc', body, h * .24, x, y + h * .34, d / 2 + .02)
  return s
}

/** The outer ring: low, so it frames the floor without covering anyone. */
export function wallModel(style: LayoutId): Model {
  const s = new Sculpt()
  if (style === 'almacen') s.box('#4a4452', .99, .42, .99, 0, .21, 0, .02).box('#5c5566', .99, .06, .99, 0, .44, 0, .02).box('#ffb52e', .24, .07, 1, -.25, .45, 0, .01).box('#ffb52e', .24, .07, 1, .25, .45, 0, .01)
  else if (style === 'cabina') {
    s.box('#1c1233', .99, .46, .99, 0, .23, 0, .03)
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s.box(['#b98cff', '#ff5fa8', '#4fd8ff'][(i + j) % 3], .24, .04, .24, -.31 + i * .31, .47, -.31 + j * .31, .02)
  } else if (style === 'barra') {
    s.box('#12507a', .99, .44, .99, 0, .22, 0, .02)
    for (const x of [-.25, .25]) for (const z of [-.25, .25]) s.box('#1f77ab', .45, .05, .45, x, .45, z, .02)
  } else if (style === 'taquillas') {
    s.box('#2f6b45', .99, .5, .99, 0, .25, 0, .02).box('#3f8a5a', .46, .05, .9, -.24, .51, 0, .015).box('#3f8a5a', .46, .05, .9, .24, .51, 0, .015)
    for (const x of [-.24, .24]) for (const z of [-.2, -.08, .04]) s.box('#1f4a30', .28, .02, .05, x, .54, z, .006)
  } else if (style === 'backstage') {
    s.box('#6e2d20', .99, .46, .99, 0, .23, 0, .01)
    for (let row = 0; row < 4; row++) for (const x of row % 2 ? [-.25, .25] : [-.38, 0, .38]) s.box(row % 2 ? '#a8492f' : '#bd5a3a', row % 2 ? .46 : (x ? .2 : .5), .04, .21, x, .47, -.37 + row * .247, .01)
  } else if (style === 'escenario') {
    s.box('#5a1038', .99, .46, .99, 0, .23, 0, .02)
    for (let n = 0; n < 5; n++) s.box(n % 2 ? '#8f1d58' : '#b52a6e', .18, .06, .98, -.4 + n * .2, .47, 0, .03)
  } else s.box('#1d2a3d', .99, .36, .99, 0, .18, 0, .03).box('#2b3d57', .9, .06, .9, 0, .38, 0, .03).flower('#fff4dc', '#2b3d57', .2, 0, .42, 0, -Math.PI / 2)
  return model(s, .02)
}

/** Fixed pieces: two versions per venue, so a run of them never looks stamped. */
export function pieceModels(style: LayoutId): Model[] {
  const out: Sculpt[] = []
  if (style === 'club') {
    for (const ring of [GOLD, '#ff5fa8']) { const s = wedge(new Sculpt(), '#3a4560'); cone(s, .27, 0, .49, .19, .8, ring); s.box('#56648a', .5, .05, .16, 0, .77, -.28, .02).box(STEEL, .22, .05, .05, 0, .8, -.28, .02); out.push(s) }
  } else if (style === 'almacen') {
    for (const v of [0, 1]) {
      const s = new Sculpt()
      for (const x of [-.45, .45]) for (const z of [-.38, .38]) s.box('#ff7a1c', .07, .76, .07, x, .38, z, .01)
      s.box('#2f7fd1', .98, .06, .86, 0, .1, 0, .01).box('#2f7fd1', .98, .06, .86, 0, .44, 0, .01)
      const row = (y: number, h: number, flip: number) => [-.28, .02, .3].forEach((x, i) => { if ((i + flip) % 4 !== 3) s.box(['#d9a05c', '#c1833f', '#e8b878'][(i + flip) % 3], .27, h, .66, x, y + h / 2, 0, .02).box('#fff0cf', .28, .015, .1, x, y + h, 0, .004) })
      row(.13, .25, v); row(.47, .24 + v * .03, v + 1); out.push(s)
    }
  } else if (style === 'cabina') {
    const desk = new Sculpt().box('#332056', .99, .5, .92, 0, .25, 0, .03).box('#ff5fa8', .99, .05, .04, 0, .42, .465, .01).box('#4fd8ff', .99, .05, .04, 0, .16, .465, .01)
    for (const x of [-.25, .25]) desk.tube('#14101d', .2, .05, x, .53, .05).ring('#d9d2f2', .13, .01, x, .56, .05, Math.PI / 2).tube('#ff5fa8', .06, .06, x, .54, .05)
    desk.box('#dfff78', .08, .05, .3, 0, .53, .05, .01)
    const stack = new Sculpt().box('#4b2f80', .84, .76, .8, 0, .38, 0, .06); cone(stack, .28, 0, .77, 0, 0, '#c9a2ff'); cone(stack, .15, -.2, .26, .4, Math.PI / 2, '#4fd8ff'); cone(stack, .15, .2, .26, .4, Math.PI / 2, '#4fd8ff')
    out.push(stack, desk)
  } else if (style === 'barra') {
    const table = new Sculpt().tube('#d98f4a', .36, .07, 0, .56, 0, 0, 0, 22).ring('#7fe3ff', .36, .025, 0, .56, 0, Math.PI / 2).tube('#8a96ab', .05, .5, 0, .28).tube('#5c6880', .24, .05, 0, .03)
    table.tube('#7fe3ff', .06, .16, -.12, .67, .04, 0, 0, 10, .075).tube('#ffcf4a', .06, .16, .13, .67, -.05, 0, 0, 10, .075)
    const bar = new Sculpt().box('#8a4a26', .99, .5, .8, 0, .25, 0, .02).box('#e0954c', 1, .08, .95, 0, .54, 0, .02).box('#4fd8ff', .99, .05, .03, 0, .4, .415, .01).box('#4fd8ff', .99, .05, .03, 0, .1, .415, .01)
    ;(['#59d36a', '#ff5f7f', '#ffcf4a'] as const).forEach((c, i) => bar.tube(c, .06, .16, -.3 + i * .3, .66, -.22, 0, 0, 10).tube(c, .024, .08, -.3 + i * .3, .77, -.22, 0, 0, 8))
    out.push(table, bar)
  } else if (style === 'taquillas') {
    for (const c of [['#3fa968', '#2b7a49'], ['#4fbb79', '#318853']]) {
      const s = new Sculpt().box(c[1], .97, .74, .92, 0, .37, 0, .02)
      for (const x of [-.24, .24]) {
        s.box(c[0], .44, .66, .04, x, .38, .465, .015).box(c[0], .44, .04, .82, x, .75, 0, .015).box('#f2f7e8', .04, .13, .04, x + .15, .36, .49, .01)
        for (const y of [.58, .52, .46]) s.box('#1f5a36', .2, .025, .02, x - .04, y, .49, .004)
        for (const z of [-.25, -.13, -.01]) s.box('#1f5a36', .26, .02, .05, x, .775, z, .004)
      }
      out.push(s)
    }
  } else if (style === 'backstage') {
// Dimmer racks: tall steel with a fan on top and live LEDs, nothing like the soft cases you can break.
    for (const c of [['#7f93b8', '#5a6c90'], ['#8fae9a', '#64836f']]) {
      const s = new Sculpt().box(c[1], .94, .74, .88, 0, .37, 0, .04).box(c[0], .84, .05, .78, 0, .755, 0, .02).tube('#1a1826', .27, .03, 0, .79, 0, 0, 0, 20).ring(c[1], .27, .03, 0, .8, 0, Math.PI / 2)
      for (const r of [0, Math.PI / 3, -Math.PI / 3]) s.box('#c9d1dc', .5, .02, .05, 0, .81, 0, .006, 0, r)
      for (const y of [.18, .36, .54]) { s.box('#1a1826', .78, .12, .03, 0, y, .445, .01); for (let n = 0; n < 5; n++) s.box(['#59f08a', '#ffcf4a', '#ff5f5f'][(n + Math.round(y * 10)) % 3], .06, .05, .02, -.28 + n * .14, y, .465, .008) }
      out.push(s)
    }
  } else {
    for (const c of ['#ff5fa8', '#ffcf4a']) {
      const s = new Sculpt()
      for (const x of [-.36, .36]) for (const z of [-.36, .36]) s.box(STEEL, .08, .68, .08, x, .34, z, .02)
      for (const y of [.08, .64]) for (const n of [-.36, .36]) s.box(STEEL, .72, .06, .06, 0, y, n, .02).box(STEEL, .06, .06, .72, n, y, 0, .02)
      for (const r of [.76, -.76]) s.box('#8d97a8', .92, .04, .04, 0, .36, .36, .01, 0, 0, r).box('#8d97a8', .92, .04, .04, 0, .36, -.36, .01, 0, 0, r)
      s.box('#26222f', .56, .06, .56, 0, .68, 0, .02).tube('#17141f', .2, .16, 0, .74, .02, .35).tube(c, .15, .03, 0, .82, .05, .35); out.push(s)
    }
  }
  return out.map(s => model(s, .022))
}

/** Breakables: what the discs clear. */
export function crateModels(style: LayoutId): Model[] {
  const out: Sculpt[] = []
  if (style === 'almacen') {
    for (const c of ['#d9a05c', '#c98a48']) out.push(new Sculpt().box(c, .8, .62, .76, 0, .31, 0, .02).box('#f6dfae', .82, .02, .18, 0, .62, 0, .004).box('#f6dfae', .02, .3, .18, .4, .48, 0, .004).box('#f6dfae', .02, .3, .18, -.4, .48, 0, .004).box('#fff6e0', .26, .18, .02, .18, .28, .385, .006).box('#e8452f', .14, .05, .03, .18, .3, .385, .004).box('#fff6e0', .22, .02, .18, -.22, .63, .22, .004))
  } else if (style === 'barra') {
    for (const c of ['#e8452f', '#2fa35b']) {
      const s = new Sculpt().box(c, .82, .36, .74, 0, .18, 0, .04).box('#1a1420', .72, .04, .64, 0, .35, 0, .01)
      for (const [w, d, x, z] of [[.84, .07, 0, .35], [.84, .07, 0, -.35], [.07, .76, .39, 0], [.07, .76, -.39, 0]]) s.box(c, w, .14, d, x, .39, z, .02)
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) s.tube('#8a4f1a', .085, .34, -.23 + i * .23, .4, -.14 + j * .28, 0, 0, 10).tube('#ffd766', .04, .1, -.23 + i * .23, .6, -.14 + j * .28, 0, 0, 8)
      out.push(s.flower('#fff4dc', c, .1, 0, .19, .38))
    }
  } else if (style === 'taquillas') {
    for (const [c, k] of [['#2f7fe8', '#f4fbff'], ['#ff6a3a', '#1d1a28'], ['#f2c230', '#1d1a28']]) out.push(new Sculpt().box(c, .84, .46, .5, 0, .25, 0, .2).box(k, .08, .47, .51, -.2, .25, 0, .16).box(k, .08, .47, .51, .2, .25, 0, .16).add(new THREE.TorusGeometry(.2, .03, 6, 12, Math.PI), k, 0, .44, .06).flower('#fff4dc', c, .1, 0, .28, .262))
  } else if (style === 'escenario') {
    for (const c of ['#2a2636', '#7c2440']) { const s = new Sculpt().box(c, .82, .66, .56, 0, .33, 0, .05).box('#f0e0b8', .72, .1, .02, 0, .55, .285, .01).box('#55506a', .72, .38, .02, 0, .27, .285, .02).box(STEEL, .3, .04, .06, 0, .68, 0, .02); for (let n = 0; n < 5; n++) s.tube('#1a1420', .03, .03, -.26 + n * .13, .55, .3, Math.PI / 2, 0, 8); out.push(s.flower('#fff4dc', '#55506a', .13, 0, .27, .3)) }
  } else for (const c of [CASE, '#8a3f2a', '#24536b']) out.push(flightcase(new Sculpt(), .82, .62, .76, 0, c))
  return out.map(s => model(s, .022))
}

/** The cleaning crew's barrier that closes the floor in sudden death. */
export const barrierModel = () => {
  const s = new Sculpt().box('#ffcf1f', .9, .56, .9, 0, .3, 0, .06)
  for (const x of [-.3, 0, .3]) s.box('#1a1620', .13, .575, .915, x, .3, 0, .02, 0, 0, 0)
  return model(s.box('#ffcf1f', .92, .07, .92, 0, .6, 0, .03).ball('#ff5f3a', .12, 0, .68, 0, 1, .8, 1), .024)
}
/** A record with a cap and a burning fuse, straight from the cover. The label is dyed per owner. */
export const discModel = (label: number) => {
  const s = new Sculpt().tube('#17131f', .39, .15, 0, 0, 0, 0, 0, 28)
  for (const r of [.35, .29, .23]) s.ring('#4a4358', r, .009, 0, .078, 0, Math.PI / 2)
  return model(s.tube(label, .18, .17, 0, 0, 0, 0, 0, 20).flower('#17131f', label, .11, 0, .09, 0, -Math.PI / 2).tube('#8d97a8', .075, .1, 0, .06, -.4, -1, 0, 10).tube('#d9b886', .02, .16, 0, .15, -.49, -.8, 0, 6), .026)
}
/** Boss tricks: the door rope, the forklift (drives towards +X) and a tipped glass. */
export const ropeModel = () => {
  const s = new Sculpt()
  for (const x of [-.4, .4]) s.tube('#d9b04a', .13, .05, x, .03, 0).tube('#d9b04a', .035, .72, x, .38, 0).ball('#ffe08a', .075, x, .78, 0)
  return model(s.add(new THREE.TorusGeometry(.4, .06, 8, 16, Math.PI), '#d0203a', 0, .7, 0, 0, 0, Math.PI, 1, .6, 1).box('#fff6e0', .3, .16, .03, 0, .5, .08, .01).box('#d0203a', .2, .04, .04, 0, .5, .085, .005), .024)
}
export const forkliftModel = () => {
  const s = new Sculpt().box('#ffb01f', 1.05, .42, .66, -.1, .36, 0, .1).box('#2a2636', .44, .16, .56, -.36, .62, 0, .04).box('#1b1826', .3, .3, .5, .1, .62, 0, .05)
  for (const [x, z] of [[.26, .34], [.26, -.34], [-.44, .34], [-.44, -.34]]) s.tube('#17141c', .17, .14, x, .17, z, Math.PI / 2).tube('#ffe08a', .07, .16, x, .17, z, Math.PI / 2)
  for (const z of [-.24, .24]) s.box('#2a2636', .06, 1.05, .06, .46, .6, z, .01).box('#c7ccd6', .62, .05, .11, .8, .1, z, .01).box('#2a2636', .05, .74, .05, -.44, .95, z, .01)
  return model(s.box('#ffb01f', 1.0, .06, .6, -.0, 1.32, 0, .02).ball('#ff5a2f', .08, -.2, 1.4, 0).box('#c98a48', .56, .4, .56, .84, .34, 0, .03).box('#f6dfae', .1, .41, .57, .84, .34, 0, .01), .028)
}
export const glassModel = () => model(new Sculpt().tube('#dff6ff', .1, .3, 0, .15, 0, 0, 0, 14, .15).tube('#7fdc6a', .115, .2, 0, .14, 0, 0, 0, 14, .145).tube('#ff5fa8', .015, .34, .05, .26, 0, 0, -.25, 8).ball('#ffb347', .06, -.1, .3, 0), .02)

export const doorModel = (color: number) => model(new Sculpt().box('#8a5a34', .42, .66, .16, 0, .33, 0, .02).box(color, .43, .08, .17, 0, .5, 0, .01).ball('#ffe9b0', .035, .12, .3, .09), .02)
/** Shards that fly out of a broken case and the coin for pickups. */
export const coinModel = () => model(new Sculpt().tube('#ffc53a', .17, .05, 0, 0, 0, Math.PI / 2, 0, 18).ring('#fff0b0', .13, .014, 0, 0, .028).flower('#a8700c', '#ffc53a', .08, 0, 0, .03).flower('#a8700c', '#ffc53a', .08, 0, 0, -.03, 0, Math.PI), .018)

/** Chase furniture is sized to the real collision boxes of the map (w × d in world units). */
export function chasePiece(kind: string, w: number, d: number, seed: number): Model {
  const s = new Sculpt()
  if (kind === 'booth') {
    s.box('#3c2464', w, .62, d, 0, .31, 0, .12).box('#ff5fa8', w + .02, .06, d + .02, 0, .5, 0, .12).box('#4fd8ff', w + .02, .06, d + .02, 0, .14, 0, .12).box('#1f1636', w - .2, .06, d - .2, 0, .64, 0, .08)
    for (const x of [-w * .27, w * .27]) s.tube('#14101d', .5, .07, x, .7, 0, 0, 0, 28).ring('#cfc4ee', .36, .014, x, .74, 0, Math.PI / 2).ring('#cfc4ee', .24, .014, x, .74, 0, Math.PI / 2).tube(GOLD, .15, .08, x, .71, 0, 0, 0, 18).box('#f2f0ff', .05, .05, .5, x + .46, .78, .2, .02, 0, .4)
    s.box('#dfff78', .1, .05, .6, 0, .69, 0, .02).box('#ff5f7f', .1, .05, .6, -.16, .69, 0, .02).box('#4fd8ff', .1, .05, .6, .16, .69, 0, .02)
  } else if (kind === 'speaker') {
    s.box('#3a4560', w, .74, d, 0, .37, 0, .07).box('#56648a', w - .1, .04, d - .1, 0, .75, 0, .04)
    const n = w > d ? 2 : 1
    for (let i = 0; i < n; i++) cone(s, Math.min(w / n, d) * .4, n === 1 ? 0 : (i - .5) * w * .5, .77, 0, 0)
  } else if (kind === 'rack') {
    const tall = d > w, length = Math.max(w, d), thick = Math.min(w, d)
    for (const e of [-1, 1]) s.box(STEEL, .07, 1, .07, tall ? 0 : e * (length / 2 - .05), .5, tall ? e * (length / 2 - .05) : 0, .02)
    s.box(STEEL, tall ? .05 : length, .05, tall ? length : .05, 0, 1, 0, .02)
    const count = Math.max(2, Math.floor(length / .3))
    for (let n = 0; n < count; n++) { const at = -length / 2 + .22 + n * (length - .44) / (count - 1), c = ['#e8557a', '#3f8fd1', '#8fb83a', '#f0a53a', '#8f5fd6', '#f4ead2'][(n * 7 + seed) % 6], h = .66 + (n * 5 + seed) % 3 * .07; s.box(c, tall ? thick + .16 : .2, h, tall ? .2 : thick + .16, tall ? 0 : at, .94 - h / 2, tall ? at : 0, .06) }
  } else if (kind === 'counter') {
    s.box('#5d6f8a', w, .58, d, 0, .29, 0, .05).box('#a9bccd', w + .04, .07, d + .04, 0, .61, 0, .04)
    const n = Math.max(1, Math.round(Math.max(w, d) / .95)), long = w >= d
    for (let i = 0; i < n; i++) {
      const at = (i - (n - 1) / 2) * .92, x = long ? at : 0, z = long ? 0 : at, v = (i + seed) % 3
      if (v === 0) s.tube('#e8452f', .22, .2, x, .74, z, 0, 0, 18).tube('#fff0cf', .19, .03, x, .84, z, 0, 0, 16).box('#1d1a28', .2, .05, .07, x + .3, .77, z, .02)
      else if (v === 1) s.box('#e0a45c', .5, .04, .36, x, .67, z, .02).ball('#59c36a', .1, x - .1, .74, z).ball('#ff5f3a', .09, x + .1, .74, z + .04)
      else for (let p = 0; p < 4; p++) s.tube(p % 2 ? '#fff6e6' : '#cfe3f2', .18, .03, x, .66 + p * .035, z, 0, 0, 16)
    }
  } else if (kind === 'column') {
    s.box('#8a919e', w, 1.05, d, 0, .53, 0, .04)
    for (let n = 0; n < 3; n++) s.box(n % 2 ? '#1a1620' : '#ffcf1f', w + .03, .12, d + .03, 0, .12 + n * .12, 0, .01)
    s.box('#aab2c0', w + .08, .06, d + .08, 0, 1.06, 0, .02)
  } else {
    // A small club van seen from above, longer along its real axis.
    const long = w >= d, L = Math.max(w, d), T = Math.min(w, d), c = ['#e8452f', '#2f8fe0', '#f2b92c', '#8f5fd6'][seed % 4], c2 = new Sculpt()
    c2.box(c, L, .34, T, 0, .3, 0, .12).box(c, L * .62, .3, T * .86, -L * .03, .58, 0, .12).box('#9fe3ff', L * .5, .16, T * .9, -L * .03, .6, 0, .04).box('#1d2a3d', .06, .18, T * .72, L * .285, .58, 0, .02).box('#fff0b0', .05, .1, .16, L / 2, .32, T * .32, .02).box('#fff0b0', .05, .1, .16, L / 2, .32, -T * .32, .02).box('#ff4a4a', .05, .1, .16, -L / 2, .32, T * .32, .02).box('#ff4a4a', .05, .1, .16, -L / 2, .32, -T * .32, .02)
    for (const x of [-L * .3, L * .3]) for (const z of [-T / 2 + .06, T / 2 - .06]) c2.tube('#15121c', .15, .12, x, .15, z, Math.PI / 2, 0, 14)
    c2.flower('#fff4dc', c, .2, -L * .03, .745, 0, -Math.PI / 2)
    const g = c2.build(); if (!long) g.rotateY(seed % 2 ? Math.PI / 2 : -Math.PI / 2)
    return { geometry: g, hull: model(new Sculpt().add(g.clone(), c), .025).hull }
  }
  return model(s, .025)
}
export const coneModel = () => model(new Sculpt().box('#ff6a1f', .46, .06, .46, 0, .03, 0, .02).tube('#ff6a1f', .17, .5, 0, .3, 0, 0, 0, 14, .04).tube('#fff6ea', .125, .12, 0, .32, 0, 0, 0, 14, .1), .02)
