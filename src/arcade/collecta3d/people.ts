import * as THREE from 'three'
import type { CollectaSkin } from '../arena/crew'
import { model, Sculpt, type Materials, type Model } from './kit'

/** Toy-sized staff: big head, short body, separate arms and legs. About 1.2 cells tall, looking at +Z. */
type Dress = { top: string; dark: string; skin: string; hair: string; legs: string; shoe?: string }
const DRESS: Record<CollectaSkin, Dress> = {
  security: { top: '#46558f', dark: '#262a4a', skin: '#d99c6c', hair: '#241a18', legs: '#39406a' },
  yeppo: { top: '#2f8f83', dark: '#1f645e', skin: '#fff3d0', hair: '#ffc93f', legs: '#28405a', shoe: '#f5efe0' },
  camarera: { top: '#f7f0e2', dark: '#d8cdb6', skin: '#efbd92', hair: '#7a3524', legs: '#22212e' },
  dj: { top: '#7a45d6', dark: '#4f2a96', skin: '#a86d49', hair: '#1a1420', legs: '#2c3350', shoe: '#ff5fa8' },
  tecnico: { top: '#3f8055', dark: '#2a583b', skin: '#e0ab80', hair: '#4a3121', legs: '#3a4234' },
  rrpp: { top: '#b52a55', dark: '#7c1838', skin: '#edbd94', hair: '#f0c862', legs: '#1c1d2b', shoe: '#e9d9b0' },
  limpieza: { top: '#ffd21f', dark: '#c99a08', skin: '#c98d62', hair: '#2b3446', legs: '#2f4a78' },
  promotor: { top: '#f2b92c', dark: '#a87410', skin: '#efbd92', hair: '#17141c', legs: '#c98f1c', shoe: '#17141c' },
}
export type Body = { torso: Model; arm: Model; armTool: Model; leg: Model }

function torso(skin: CollectaSkin, d: Dress) {
  const s = new Sculpt()
  s.box(d.top, .46, .4, .32, 0, .42, 0, .11)
  if (skin === 'yeppo') {
    // A flower for a head: petals around a round cream face, cool shades and a crossbody bag.
    for (let n = 0; n < 8; n++) { const a = n / 8 * Math.PI * 2; s.ball(d.hair, .15, Math.cos(a) * .27, .9 + Math.sin(a) * .27, -.02, 1, 1, .62) }
    s.ball(d.skin, .25, 0, .9, .05, 1, 1, .8)
    s.box('#161322', .4, .12, .08, 0, .95, .23, .04).box('#8ff5ff', .1, .03, .02, -.1, .97, .275, .008).box('#8ff5ff', .1, .03, .02, .1, .97, .275, .008)
    s.box('#d6543f', .13, .025, .03, 0, .8, .24, .01)
    s.box('#ffcf4a', .06, .46, .345, 0, .43, 0, .01, 0, 0, .75).box('#ff7a4a', .2, .17, .1, .2, .27, .16, .04)
    return s
  }
  // Head, ears, eyes and brows: readable from above and from the front.
  s.box(d.skin, .48, .44, .44, 0, .88, 0, .17).ball(d.skin, .07, -.25, .87, 0).ball(d.skin, .07, .25, .87, 0)
  const shades = skin === 'dj' || skin === 'rrpp' || skin === 'promotor'
  if (shades) s.box('#120f1c', .42, .12, .08, 0, .91, .21, .035).box('#9fdcff', .08, .03, .02, -.13, .93, .252, .006).box('#9fdcff', .08, .03, .02, .09, .93, .252, .006)
  else for (const x of [-.11, .11]) s.ball('#ffffff', .06, x, .9, .195, 1, 1.15, .55).ball('#17121c', .035, x, .9, .228, 1, 1.2, .5)
  if (skin === 'security') {
    // The cover: buzz cut, trimmed beard, tactical vest with the white daisy and a radio.
    s.box(d.hair, .5, .17, .46, 0, 1.06, -.015, .08).box(d.hair, .46, .14, .1, 0, .74, .175, .05).box(d.hair, .06, .2, .3, -.235, .85, .02, .02).box(d.hair, .06, .2, .3, .235, .85, .02, .02)
    s.box(d.hair, .12, .03, .04, -.11, .99, .215, .01, 0, 0, -.18).box(d.hair, .12, .03, .04, .11, .99, .215, .01, 0, 0, .18).box('#a8644a', .12, .022, .03, 0, .77, .235, .008)
    s.box(d.dark, .5, .3, .38, 0, .45, 0, .07).box('#3d3c4e', .13, .1, .05, -.13, .33, .2, .02).box('#3d3c4e', .13, .1, .05, .13, .33, .2, .02)
    s.flower('#fff6e0', '#1b1a26', .085, .12, .51, .2).flower('#fff6e0', '#1b1a26', .15, 0, .46, -.2, 0, Math.PI)
    s.box('#0f0e16', .07, .13, .06, -.15, .56, .19, .015).tube('#0f0e16', .012, .12, -.17, .67, .19)
  } else if (skin === 'camarera') {
    s.box(d.hair, .52, .2, .48, 0, 1.04, -.02, .09).ball(d.hair, .15, 0, 1.2, -.1).box(d.hair, .5, .3, .12, 0, .9, -.2, .05)
    s.box('#1c1a26', .4, .26, .05, 0, .33, .165, .02).box('#ff5f7f', .16, .07, .05, 0, .6, .165, .02).box('#b4513f', .12, .03, .03, 0, .77, .22, .01)
  } else if (skin === 'dj') {
    s.box(d.hair, .52, .22, .48, 0, 1.05, -.02, .1).add(new THREE.TorusGeometry(.29, .04, 6, 16, Math.PI), '#f2f0ff', 0, .92, 0)
    for (const x of [-.29, .29]) s.tube('#ff5fa8', .12, .09, x, .88, 0, 0, Math.PI / 2, 12).tube('#f2f0ff', .06, .11, x, .88, 0, 0, Math.PI / 2, 10)
    s.box(d.dark, .36, .14, .06, 0, .3, .155, .03).box(d.dark, .42, .1, .3, 0, .62, -.06, .05).flower('#f2f0ff', '#ff5fa8', .1, 0, .48, .166)
  } else if (skin === 'tecnico') {
    s.box('#ff8c2e', .52, .18, .48, 0, 1.07, 0, .09).box('#ff8c2e', .34, .04, .22, 0, 1.0, .3, .02)
    s.box(d.hair, .3, .06, .06, 0, .78, .2, .02).box('#ffd23f', .5, .07, .35, 0, .27, 0, .02).box('#c7ccd6', .05, .15, .05, .2, .22, .17, .01)
    s.box('#d9e6cf', .08, .38, .33, -.12, .43, 0, .01).box('#d9e6cf', .08, .38, .33, .12, .43, 0, .01)
  } else if (skin === 'rrpp') {
    s.box(d.hair, .54, .2, .5, 0, 1.05, -.02, .09).box(d.hair, .1, .42, .4, -.26, .86, -.06, .05).box(d.hair, .1, .42, .4, .26, .86, -.06, .05).box(d.hair, .5, .42, .1, 0, .86, -.24, .05)
    s.box('#fff3d8', .14, .3, .05, 0, .48, .155, .01).box('#8f2140', .1, .03, .03, 0, .77, .22, .01)
  } else if (skin === 'limpieza') {
    s.box(d.hair, .52, .18, .48, 0, 1.07, 0, .09).box(d.hair, .34, .04, .2, 0, 1.0, .29, .02)
    s.box('#f4fbff', .475, .06, .335, 0, .36, 0, .02).box('#f4fbff', .475, .06, .335, 0, .5, 0, .02).box('#a8644a', .12, .022, .03, 0, .77, .22, .008)
  } else {
    s.box(d.hair, .5, .16, .48, 0, 1.07, -.03, .08).box(d.hair, .3, .04, .04, 0, .79, .22, .01)
    s.box('#17141c', .14, .32, .05, 0, .47, .155, .01).ring('#fff2a8', .12, .022, 0, .55, .17, .3)
    s.flower('#fff2a8', '#17141c', .06, .16, .52, .17)
  }
  return s
}
/** Arms hang from the shoulder at the origin; the tool arm carries what each job needs. */
function arm(skin: CollectaSkin, d: Dress, tool: boolean) {
  const s = new Sculpt()
  s.box(skin === 'limpieza' ? '#2f4a78' : d.top, .14, .28, .15, 0, -.11, 0, .06).ball(skin === 'yeppo' ? '#fff3d0' : d.skin, .08, 0, -.28, .01)
  if (!tool) return s
  if (skin === 'security' || skin === 'rrpp') s.box('#7a4a2c', .24, .32, .03, .02, -.27, .12, .015, -.35).box('#fff6e0', .2, .26, .02, .02, -.27, .145, .006, -.35).box('#3fa35b', .12, .05, .02, .02, -.3, .165, .004, -.35).box('#c7ccd6', .09, .04, .04, .02, -.13, .1, .01, -.35)
  else if (skin === 'camarera') s.tube('#d6dbe6', .2, .025, 0, -.27, .16).tube('#ffb347', .045, .13, -.07, -.2, .16, 0, 0, 8).tube('#7fe3ff', .045, .13, .07, -.2, .16, 0, 0, 8)
  else if (skin === 'dj') s.tube('#14101d', .15, .025, 0, -.3, .13, .9).tube('#ff5fa8', .05, .03, 0, -.3, .135, .9)
  else if (skin === 'tecnico') s.tube('#f2d33c', .05, .2, 0, -.28, .14, Math.PI / 2, 0, 10).tube('#fff6b0', .07, .06, 0, -.28, .26, Math.PI / 2, 0, 10)
  else if (skin === 'limpieza') s.tube('#b9804a', .022, .95, .05, -.16, .1).box('#f4fbff', .22, .09, .12, .05, -.58, .1, .04)
  else if (skin === 'promotor') s.tube('#14101d', .035, .2, 0, -.26, .1, Math.PI / 2.4).ball('#c7ccd6', .05, 0, -.22, .2)
  return s
}
const leg = (d: Dress) => new Sculpt().box(d.legs, .17, .22, .19, 0, -.08, 0, .05).box(d.shoe ?? '#14121b', .19, .1, .27, 0, -.19, .035, .045)

export function bakeBody(skin: CollectaSkin): Body {
  const d = DRESS[skin]
  return { torso: model(torso(skin, d), .024), arm: model(arm(skin, d, false), .02), armTool: model(arm(skin, d, true), .02), leg: model(leg(d), .02) }
}

export type Pose = { walk: number; moving: boolean; time: number; dance: number; reach?: number }
/** One actor: root on the ground, limbs swing while walking and the victory dances play in full 3D. */
export class Actor {
  readonly root = new THREE.Group()
  private body = new THREE.Group(); private limbs: THREE.Group[] = []
  constructor(parent: THREE.Object3D, body: Body, materials: Materials) {
    const add = (m: Model, x: number, y: number) => {
      const g = new THREE.Group(), mesh = new THREE.Mesh(m.geometry, materials.toon), line = new THREE.Mesh(m.hull, materials.ink)
      mesh.castShadow = true; g.position.set(x, y, 0); g.add(mesh, line); this.body.add(g); return g
    }
    add(body.torso, 0, 0)
    this.limbs = [add(body.arm, -.3, .56), add(body.armTool, .3, .56), add(body.leg, -.12, .24), add(body.leg, .12, .24)]
    this.root.add(this.body); parent.add(this.root)
  }
  pose({ walk, moving, time, dance, reach = 0 }: Pose) {
    const [left, right, legL, legR] = this.limbs, b = this.body
    b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); b.scale.setScalar(1)
    const swing = moving ? Math.sin(walk) : 0
    legL.rotation.x = swing * .85; legR.rotation.x = -swing * .85
    left.rotation.set(-swing * .8 - reach, 0, -.12); right.rotation.set(swing * .45 - reach, 0, .12)
    if (moving) { b.position.y = Math.abs(Math.cos(walk)) * .06; b.rotation.z = swing * .06; b.rotation.x = .12 }
    if (dance < 0) return
    const t = time / 1000
    if (dance === 0) { const h = Math.abs(Math.sin(t * 7)); b.position.y = h * .32; left.rotation.z = -.4 - h * 1.6; right.rotation.z = .4 + h * 1.6; b.scale.set(1 + (1 - h) * .06, 1 - (1 - h) * .08, 1 + (1 - h) * .06) }
    else if (dance === 1) { b.rotation.y = t * 7; left.rotation.z = -1.4; right.rotation.z = 1.4 }
    else if (dance === 2) { left.rotation.z = -2.7 + Math.sin(t * 9) * .25; right.rotation.z = 2.7 + Math.sin(t * 9) * .25; b.rotation.z = Math.sin(t * 9) * .12; b.position.y = Math.abs(Math.sin(t * 9)) * .1 }
    else if (dance === 3) { const c = Math.abs(Math.sin(t * 9)); left.rotation.set(-1.5, c * .7, 0); right.rotation.set(-1.5, -c * .7, 0); b.position.y = (1 - c) * .08 }
    else { b.position.x = Math.sin(t * 2.6) * .22; b.rotation.y = Math.cos(t * 2.6) < 0 ? -1.2 : 1.2; b.rotation.x = -.14; legL.rotation.x = Math.sin(t * 8) * .5; legR.rotation.x = -Math.sin(t * 8) * .5 }
  }
}

/** Someone in the crowd: one small shape, coloured per instance (the mesh keeps white where it is dyed). */
export function crowdModel(): Model {
  return model(new Sculpt().box('#ffffff', .4, .52, .3, 0, .3, 0, .12).add(new THREE.SphereGeometry(.2, 9, 6), '#e8b48c', 0, .74, 0).add(new THREE.SphereGeometry(.205, 9, 6), '#2a1c22', 0, .8, -.04, 0, 0, 0, 1, .75, 1)
    .box('#ffffff', .11, .4, .12, -.25, .66, .02, .05, 0, 0, .35).box('#ffffff', .11, .4, .12, .25, .66, .02, .05, 0, 0, -.35), .02)
}
