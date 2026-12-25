import * as THREE from 'three'
import type { BodyId } from '../arena/crew'
import { model, Sculpt, type Materials, type Model } from './kit'

/** Toy-sized staff: big head, short body, separate arms and legs. About 1.2 cells tall, looking at +Z. */
type Dress = { top: string; dark: string; skin: string; hair: string; legs: string; shoe?: string }
const DRESS: Record<BodyId, Dress> = {
  security: { top: '#46558f', dark: '#262a4a', skin: '#d99c6c', hair: '#241a18', legs: '#39406a' },
  yeppo: { top: '#2f8f83', dark: '#1f645e', skin: '#fff3d0', hair: '#ffc93f', legs: '#28405a', shoe: '#f5efe0' },
  camarera: { top: '#f7f0e2', dark: '#d8cdb6', skin: '#efbd92', hair: '#7a3524', legs: '#22212e' },
  dj: { top: '#7a45d6', dark: '#4f2a96', skin: '#a86d49', hair: '#1a1420', legs: '#2c3350', shoe: '#ff5fa8' },
  tecnico: { top: '#3f8055', dark: '#2a583b', skin: '#e0ab80', hair: '#4a3121', legs: '#3a4234' },
  rrpp: { top: '#b52a55', dark: '#7c1838', skin: '#edbd94', hair: '#f0c862', legs: '#1c1d2b', shoe: '#e9d9b0' },
  limpieza: { top: '#ffd21f', dark: '#c99a08', skin: '#c98d62', hair: '#2b3446', legs: '#2f4a78' },
  promotor: { top: '#f2b92c', dark: '#a87410', skin: '#efbd92', hair: '#17141c', legs: '#c98f1c', shoe: '#17141c' },
  'jefe-paco': { top: '#2b2a38', dark: '#17161f', skin: '#d08f62', hair: '#241a18', legs: '#23222e' },
  'jefe-carretillera': { top: '#ff7a1f', dark: '#c4520a', skin: '#f0c19a', hair: '#e8b13c', legs: '#2f4f86', shoe: '#8a5a2c' },
  'jefe-barman': { top: '#fbf6ea', dark: '#7a1f33', skin: '#efbd92', hair: '#3a1f18', legs: '#1d1c28' },
  'jefe-road': { top: '#3a3550', dark: '#221f33', skin: '#b87a52', hair: '#e2453a', legs: '#20202c', shoe: '#7fe3ff' },
  'jefe-promotor': { top: '#7a2bd0', dark: '#4c1690', skin: '#efbd92', hair: '#f4f1ff', legs: '#5a1fa3', shoe: '#ffd24a' },
}
export type Body = { torso: Model; arm: Model; armTool: Model; leg: Model }

function torso(skin: BodyId, d: Dress) {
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
  const shades = skin === 'dj' || skin === 'rrpp' || skin === 'promotor' || skin === 'jefe-paco' || skin === 'jefe-promotor'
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
  } else if (skin === 'jefe-paco') {
    // A wardrobe with an earpiece: shoulders wider than the door he guards, shaved head and a goatee.
    s.box(d.top, .68, .24, .4, 0, .56, 0, .11).box(d.dark, .1, .36, .05, 0, .42, .17, .01).box('#c7ccd6', .02, .34, .06, 0, .42, .175, .004)
    s.box(d.hair, .2, .12, .06, 0, .74, .21, .03).box('#f2f0ff', .05, .1, .05, .27, .85, .04, .02).tube('#f2f0ff', .012, .2, .27, .72, .05)
    s.box('#ff4a5e', .17, .09, .04, .19, .55, .2, .01).box('#fff6e0', .11, .025, .02, .19, .55, .222, .004)
  } else if (skin === 'jefe-carretillera') {
    // Hard hat, long plait and a high-visibility vest.
    s.ball('#ffd21f', .29, 0, 1.0, 0, 1, .72, 1).box('#ffd21f', .6, .05, .62, 0, 1.0, .03, .02).box('#f4fbff', .1, .05, .5, 0, 1.2, 0, .02)
    s.box(d.hair, .5, .26, .1, 0, .86, -.21, .04).ball(d.hair, .1, 0, .68, -.27).ball(d.hair, .09, 0, .53, -.28).ball(d.hair, .075, 0, .4, -.28)
    s.box('#f4fbff', .48, .06, .34, 0, .34, 0, .02).box('#f4fbff', .07, .38, .34, -.14, .43, 0, .01).box('#f4fbff', .07, .38, .34, .14, .43, 0, .01).box('#a8443a', .14, .025, .03, 0, .77, .22, .008)
  } else if (skin === 'jefe-barman') {
    // Waistcoat, bow tie and a moustache you can hang glasses from.
    s.box(d.hair, .52, .14, .48, 0, 1.07, -.02, .07).box(d.hair, .2, .1, .3, .12, 1.15, .06, .05).box(d.dark, .48, .32, .345, 0, .38, 0, .06).box('#fbf6ea', .13, .3, .05, 0, .42, .165, .01)
    s.box('#17141c', .1, .09, .05, -.06, .62, .18, .02, 0, 0, .3).box('#17141c', .1, .09, .05, .06, .62, .18, .02, 0, 0, -.3)
    s.box(d.hair, .17, .06, .06, -.08, .79, .23, .025, 0, 0, -.25).box(d.hair, .17, .06, .06, .08, .79, .23, .025, 0, 0, .25).ball(d.hair, .035, -.18, .84, .22).ball(d.hair, .035, .18, .84, .22)
  } else if (skin === 'jefe-road') {
    // Comms headset, red bun, lanyard and gaffer tape on the belt.
    s.box(d.hair, .52, .2, .48, 0, 1.05, -.02, .09).ball(d.hair, .17, 0, 1.24, -.06).box(d.hair, .5, .26, .1, 0, .9, -.21, .04)
    s.add(new THREE.TorusGeometry(.29, .035, 6, 16, Math.PI), '#17141c', 0, .92, 0).tube('#17141c', .1, .1, -.28, .88, 0, 0, Math.PI / 2, 12).tube('#7fe3ff', .05, .12, -.28, .88, 0, 0, Math.PI / 2, 10).box('#17141c', .03, .03, .26, -.25, .78, .14, .01).ball('#17141c', .045, -.17, .77, .27)
    s.box('#7fe3ff', .035, .26, .04, -.07, .5, .16, .005, 0, 0, .25).box('#7fe3ff', .035, .26, .04, .07, .5, .16, .005, 0, 0, -.25).box('#fff6e0', .15, .12, .04, 0, .36, .175, .01).ring('#d9dde6', .075, .035, .2, .26, .17).box('#8a3a2c', .12, .025, .03, 0, .77, .22, .008)
  } else if (skin === 'jefe-promotor') {
    // The last boss: gold top hat, white collar of fur and a chain with the flower of the house.
    s.tube('#ffd24a', .36, .05, 0, 1.12, 0, 0, 0, 20).tube('#ffd24a', .24, .34, 0, 1.3, 0, 0, 0, 20, .27).tube('#4c1690', .25, .08, 0, 1.19, 0, 0, 0, 20)
    for (let n = 0; n < 9; n++) { const a = n / 9 * Math.PI * 2; s.ball(d.hair, .12, Math.cos(a) * .25, .63, Math.sin(a) * .18) }
    s.box(d.hair, .24, .06, .05, 0, .8, .22, .02).box(d.hair, .1, .12, .05, 0, .71, .21, .02).box('#ffd24a', .12, .3, .05, 0, .42, .155, .01).flower('#fff2a8', '#4c1690', .12, 0, .47, .19)
  } else {
    s.box(d.hair, .5, .16, .48, 0, 1.07, -.03, .08).box(d.hair, .3, .04, .04, 0, .79, .22, .01)
    s.box('#17141c', .14, .32, .05, 0, .47, .155, .01).ring('#fff2a8', .12, .022, 0, .55, .17, .3)
    s.flower('#fff2a8', '#17141c', .06, .16, .52, .17)
  }
  return s
}
/** Arms hang from the shoulder at the origin; the tool arm carries what each job needs. */
function arm(skin: BodyId, d: Dress, tool: boolean) {
  const s = new Sculpt()
  s.box(skin === 'limpieza' ? '#2f4a78' : d.top, .14, .28, .15, 0, -.11, 0, .06).ball(skin === 'yeppo' ? '#fff3d0' : d.skin, .08, 0, -.28, .01)
  if (!tool) return s
  if (skin === 'security' || skin === 'rrpp') s.box('#7a4a2c', .24, .32, .03, .02, -.27, .12, .015, -.35).box('#fff6e0', .2, .26, .02, .02, -.27, .145, .006, -.35).box('#3fa35b', .12, .05, .02, .02, -.3, .165, .004, -.35).box('#c7ccd6', .09, .04, .04, .02, -.13, .1, .01, -.35)
  else if (skin === 'camarera') s.tube('#d6dbe6', .2, .025, 0, -.27, .16).tube('#ffb347', .045, .13, -.07, -.2, .16, 0, 0, 8).tube('#7fe3ff', .045, .13, .07, -.2, .16, 0, 0, 8)
  else if (skin === 'dj') s.tube('#14101d', .15, .025, 0, -.3, .13, .9).tube('#ff5fa8', .05, .03, 0, -.3, .135, .9)
  else if (skin === 'tecnico') s.tube('#f2d33c', .05, .2, 0, -.28, .14, Math.PI / 2, 0, 10).tube('#fff6b0', .07, .06, 0, -.28, .26, Math.PI / 2, 0, 10)
  else if (skin === 'limpieza') s.tube('#b9804a', .022, .95, .05, -.16, .1).box('#f4fbff', .22, .09, .12, .05, -.58, .1, .04)
  else if (skin === 'jefe-paco') s.tube('#d9b04a', .1, .04, .04, -.58, .1).tube('#d9b04a', .03, .66, .04, -.26, .1).ball('#ffe08a', .06, .04, .08, .1).add(new THREE.TorusGeometry(.16, .03, 6, 12, Math.PI), '#d0203a', .2, .02, .1, 0, 0, Math.PI)
  else if (skin === 'jefe-carretillera') s.box('#c7ccd6', .07, .46, .05, 0, -.28, .14, .015, -.9).ring('#c7ccd6', .075, .03, 0, -.13, .33, .7)
  else if (skin === 'jefe-barman') s.tube('#d6dbe6', .08, .24, 0, -.24, .14, 0, 0, 14, .1).tube('#eef2fa', .1, .05, 0, -.1, .14).ball('#eef2fa', .055, 0, -.05, .14)
  else if (skin === 'jefe-road') s.tube('#ff5fa8', .05, .26, 0, -.24, .22, Math.PI / 2, 0, 14, .15).tube('#f2f0ff', .055, .06, 0, -.24, .07, Math.PI / 2, 0, 12)
  else if (skin === 'jefe-promotor') s.tube('#17141c', .025, .74, 0, -.3, .1).ball('#ffd24a', .075, 0, .1, .1)
  else if (skin === 'promotor') s.tube('#14101d', .035, .2, 0, -.26, .1, Math.PI / 2.4).ball('#c7ccd6', .05, 0, -.22, .2)
  return s
}
const leg = (d: Dress) => new Sculpt().box(d.legs, .17, .22, .19, 0, -.08, 0, .05).box(d.shoe ?? '#14121b', .19, .1, .27, 0, -.19, .035, .045)

export function bakeBody(skin: BodyId): Body {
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
