import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { DefenseBranch, DefenseLevel, DefenseType, DropDifficulty, EnemyType } from './engine'

/**
 * DROP DEFENSE in 3D: every character and tower is a handful of simple shapes painted with vertex
 * colours and merged into one mesh, plus a slightly larger copy that draws the cream "sticker"
 * edge. One unit is 40 board units; every model stands on y = 0 and looks towards +z.
 */
export const CREAM = '#fff8e6', INK = '#0b0716', LIME = '#d9ff3d', CYAN = '#2fd0ff', PINK = '#ff2fb0', GOLD = '#ffc21f'
type Shape = 'box' | 'ball' | 'rod' | 'cone' | 'torus' | 'horn' | 'half'
type V3 = [number, number, number]
/** shape, colour, size, position, rotation, edge width (0 = no outline of its own). */
export type Part = [Shape, string, V3, V3, V3?, number?]
export type Model = { body: THREE.BufferGeometry; edge: THREE.BufferGeometry }
export type TowerModel = { base: Model; head: Model; /** How the head reacts to a shot. */ kind: 'aim' | 'beat' | 'hum'; headY: number }

const EDGE = .07
let shapes: Record<Shape | 'bead' | 'stick', THREE.BufferGeometry> | null = null
function library() {
  return shapes ??= {
    box: new RoundedBoxGeometry(1, 1, 1, 1, .1), ball: new THREE.SphereGeometry(1, 14, 10), bead: new THREE.SphereGeometry(1, 8, 5), stick: new THREE.CylinderGeometry(1, 1, 1, 7), rod: new THREE.CylinderGeometry(1, 1, 1, 16),
    cone: new THREE.CylinderGeometry(.08, 1, 1, 14), torus: new THREE.TorusGeometry(1, .16, 6, 20), horn: new THREE.CylinderGeometry(1, .4, 1, 16),
    half: new THREE.SphereGeometry(1, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2),
  }
}
export function disposeLibrary() { if (shapes) for (const g of Object.values(shapes)) g.dispose(); shapes = null }

export function build(parts: readonly Part[]): Model {
  const lib = library(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), color = new THREE.Color()
  const place = (grow: boolean) => {
    const list = parts.filter(p => !grow || p[5] !== 0).map(([shape, tone, size, at, turn = [0, 0, 0], edge = EDGE]) => {
      // Eyes, knobs and posts are a few pixels wide: they get fewer triangles.
      const thin = Math.max(size[0], size[2]) < .14, source = lib[thin && shape === 'ball' ? 'bead' : thin && shape === 'rod' ? 'stick' : shape], g = source.index ? source.toNonIndexed() : source.clone(), k = grow ? edge : 0
      // Boxes and rods measure their full size, round shapes their radius: grow each by the same margin.
      const full: V3 = shape === 'box' ? [2, 2, 2] : shape === 'rod' || shape === 'cone' || shape === 'horn' ? [1, 2, 1] : [1, 1, 1]
      m.compose(new THREE.Vector3(...at), q.setFromEuler(e.set(...turn)), new THREE.Vector3(size[0] + k * full[0], size[1] + k * full[1], size[2] + k * full[2]))
      g.applyMatrix4(m); g.deleteAttribute('uv')
      if (!grow) {
        color.set(tone); const n = g.attributes.position.count, c = new Float32Array(n * 3)
        for (let i = 0; i < n; i++) c.set([color.r, color.g, color.b], i * 3)
        g.setAttribute('color', new THREE.BufferAttribute(c, 3))
      }
      return g
    })
    const merged = mergeGeometries(list)!; list.forEach(g => g.dispose()); return merged
  }
  return { body: place(false), edge: place(true) }
}

const H = Math.PI / 2
const eyes = (y: number, z: number, gap = .13, r = .075): Part[] => [-1, 1].flatMap(s => [['ball', '#ffffff', [r * 1.25, r * 1.5, r * .8], [s * gap, y, z], [0, 0, 0], 0], ['ball', INK, [r * .7, r * .95, r * .6], [s * gap, y, z + r * .55], [0, 0, 0], 0]] as Part[])
const shades = (y: number, z: number, w = .2, tone = INK): Part[] => [['box', tone, [w, .14, .1], [-w * .58, y, z], [0, 0, 0], 0], ['box', tone, [w, .14, .1], [w * .58, y, z], [0, 0, 0], 0], ['box', '#ffffff', [.05, .05, .02], [-w * .8, y + .02, z + .055], [0, 0, 0], 0], ['box', '#ffffff', [.05, .05, .02], [w * .4, y + .02, z + .055], [0, 0, 0], 0]]
const mouth = (y: number, z: number, w = .11): Part => ['ball', '#8c1230', [w, w * .75, .05], [0, y, z], [0, 0, 0], 0]

/** Gatecrashers, about 1.5 units tall. Feet are separate so they can walk. */
export const CROWD: Record<EnemyType, { parts: Part[]; shoe: string; scale: number; step: number }> = {
  // Snorkel, sunglasses, rubber ring and water pistol.
  waterparty: { shoe: '#ffd23f', scale: 1, step: .2, parts: [
    ['rod', '#ffcf9f', [.3, .5, .27], [0, .47, 0]], ['box', '#1fb8ff', [.62, .24, .56], [0, .3, 0]],
    ['torus', '#ff5fb2', [.46, .46, .9], [0, .52, 0], [H, 0, 0]], ['box', '#ffffff', [.17, .2, .2], [.42, .54, .22], [0, .9, 0], 0], ['box', '#ffffff', [.17, .2, .2], [-.42, .54, .22], [0, -.9, 0], 0],
    ['ball', '#ffcf9f', [.38, .36, .35], [0, 1.05, 0]], ...shades(1.1, .32, .22), mouth(.92, .33), ['rod', '#ffd23f', [.05, .55, .05], [.36, 1.32, .05]], ['ball', '#ff5d2f', [.08, .08, .08], [.36, 1.6, .05]],
    ['box', '#39e6a0', [.13, .16, .46], [-.46, .74, .3]], ['ball', '#ff8a1f', [.12, .12, .12], [-.46, .88, .22], [0, 0, 0], 0]] },
  // Pink quiff, headphones and a guitar: the fast one leans forward.
  guysong: { shoe: '#ffffff', scale: .95, step: .3, parts: [
    ['rod', '#2d4fd8', [.25, .5, .22], [0, .5, 0]], ['box', '#ffd23f', [.46, .3, .4], [0, .62, .02]],
    ['ball', '#ffc49a', [.34, .33, .32], [0, 1.03, .04]], ['ball', '#ff3fa0', [.37, .25, .36], [0, 1.2, -.05]], ['cone', '#ff3fa0', [.18, .42, .18], [.04, 1.46, .12], [.55, 0, -.2]], ...eyes(1.03, .33), mouth(.88, .33, .09),
    ['torus', '#f4efe2', [.37, .37, .35], [0, 1.1, 0], [0, 0, 0], .03], ['rod', CYAN, [.15, .12, .15], [.37, 1.03, .03], [0, 0, H]], ['rod', CYAN, [.15, .12, .15], [-.37, 1.03, .03], [0, 0, H]],
    ['ball', '#ff8a1f', [.24, .19, .1], [.1, .55, .28], [0, 0, .5]], ['box', '#7a3b12', [.52, .08, .07], [-.24, .74, .3], [0, 0, -.5]]] },
  // Red sequins, horns and a tray of shots.
  tentacion: { shoe: '#ff1f3f', scale: 1.08, step: .1, parts: [
    ['horn', '#ff1f3f', [.27, .72, .25], [0, .42, 0], [Math.PI, 0, 0]], ['cone', '#ff1f3f', [.5, .75, .46], [0, .4, 0]], ['torus', '#ff9db0', [.4, .4, .4], [0, .28, 0], [H, 0, 0], 0], ['torus', '#ff9db0', [.3, .3, .35], [0, .55, 0], [H, 0, 0], 0],
    ['ball', '#2a1030', [.45, .48, .38], [0, 1.18, -.09]], ['ball', '#ffd9c2', [.33, .33, .3], [0, 1.14, .1]], ...eyes(1.17, .37, .13, .08), mouth(1, .37, .09), ['cone', '#ff5d73', [.1, .34, .1], [-.25, 1.66, 0], [0, 0, .4]], ['cone', '#ff5d73', [.1, .34, .1], [.25, 1.66, 0], [0, 0, -.4]],
    ['rod', '#ffffff', [.32, .05, .32], [-.6, .98, .22]], ['rod', LIME, [.07, .17, .07], [-.7, 1.1, .26], [0, 0, 0], .03], ['rod', '#ff8a1f', [.07, .17, .07], [-.52, 1.1, .3], [0, 0, 0], .03], ['rod', CYAN, [.07, .17, .07], [-.6, 1.1, .1], [0, 0, 0], .03], ['rod', '#ffd9c2', [.07, .4, .07], [-.42, .86, .12], [0, 0, 1.1]]] },
  // The afro is the character.
  hippies: { shoe: '#8a5a2b', scale: .82, step: .2, parts: [
    ['rod', '#c98550', [.24, .4, .2], [0, .5, 0]], ['rod', '#ff3b5c', [.4, .11, .38], [0, .26, 0]], ['rod', '#ffd23f', [.37, .11, .35], [0, .36, 0]], ['rod', '#39e6a0', [.34, .11, .32], [0, .46, 0]], ['rod', '#5a7bff', [.31, .11, .29], [0, .56, 0]],
    ['ball', '#9b4f1c', [.6, .52, .52], [0, 1.24, -.09]], ['ball', '#c98550', [.33, .3, .28], [0, .98, .2]], ...eyes(1.02, .46, .12, .07), mouth(.87, .45, .08), ['torus', '#ff5fb2', [.32, .3, .4], [0, 1.14, .25], [.25, 0, 0], 0],
    ['ball', '#ffffff', [.1, .1, .07], [-.32, 1.42, .3], [0, 0, 0], 0], ['ball', '#ffd23f', [.05, .05, .06], [-.32, 1.43, .36], [0, 0, 0], 0], ['ball', '#ff9bd0', [.1, .1, .07], [.28, 1.56, .22], [0, 0, 0], 0], ['ball', '#ffd23f', [.05, .05, .06], [.28, 1.57, .28], [0, 0, 0], 0]] },
  // Two hippies in one long coat: one on the other's shoulders.
  multipasao: { shoe: '#4b4370', scale: 1, step: .18, parts: [
    ['cone', '#8a4bff', [.5, 1.15, .42], [0, .56, 0]], ['ball', '#c98550', [.27, .24, .16], [0, .55, .33]], ...eyes(.59, .47, .1, .065), mouth(.45, .47, .06), ['ball', '#ffd23f', [.06, .06, .05], [0, .22, .44], [0, 0, 0], 0],
    ['ball', '#e8a873', [.34, .33, .31], [0, 1.26, .03]], ['half', '#5b2bc4', [.43, .4, .41], [0, 1.3, -.03]], ...shades(1.28, .32, .2, '#39e6a0'), mouth(1.1, .32, .09), ['rod', '#e8a873', [.08, .4, .08], [-.42, .84, .1], [.3, 0, .7]], ['rod', '#e8a873', [.08, .4, .08], [.42, .84, .1], [.3, 0, -.7]]] },
  // Delivery scooter: feet stay on the deck.
  patinetero: { shoe: INK, scale: 1, step: 0, parts: [
    ['box', '#3b3355', [.3, .1, 1.15], [0, .17, .08]], ['rod', INK, [.15, .1, .15], [0, .15, .6], [0, 0, H]], ['rod', INK, [.15, .1, .15], [0, .15, -.45], [0, 0, H]], ['rod', '#c9d2dc', [.045, .85, .045], [0, .55, .56], [-.12, 0, 0]], ['box', '#c9d2dc', [.56, .07, .07], [0, .97, .5]], ['ball', '#fff2a8', [.09, .09, .06], [0, .8, .6], [0, 0, 0], .03],
    ['rod', '#1f9c5c', [.26, .5, .22], [0, .52, -.06]], ['box', '#00d27a', [.52, .52, .36], [0, .72, -.38]], ['box', '#ffffff', [.3, .1, .02], [0, .76, -.57], [0, 0, 0], 0],
    ['ball', '#ffcf9f', [.32, .32, .3], [0, 1.06, .04]], ['half', '#ff7a1a', [.4, .38, .4], [0, 1.12, 0]], ['box', '#ffffff', [.1, .06, .5], [0, 1.49, 0], [0, 0, 0], 0], ...eyes(1.06, .32), mouth(.92, .32, .09), ['rod', '#1f9c5c', [.07, .5, .07], [-.24, .84, .24], [1.2, 0, 0]], ['rod', '#1f9c5c', [.07, .5, .07], [.24, .84, .24], [1.2, 0, 0]]] },
  // The trainee: same trade, borrowed jacket, a high-visibility vest and a small walkie.
  becario: { shoe: '#0b0716', scale: 1.12, step: .15, parts: [
    ['box', '#5b648f', [.7, .62, .42], [0, .56, 0]], ['box', '#ffb627', [.74, .4, .46], [0, .62, 0]], ['box', '#ffffff', [.75, .07, .47], [0, .56, 0], [0, 0, 0], 0], ['box', '#ffffff', [.75, .07, .47], [0, .72, 0], [0, 0, 0], 0],
    ['ball', '#ffcf9f', [.33, .34, .31], [0, 1.12, .02]], ['half', '#343a5e', [.37, .3, .37], [0, 1.2, 0]], ['box', '#343a5e', [.42, .05, .26], [0, 1.21, .3]], ...eyes(1.08, .31), mouth(.94, .3, .09), ['rod', '#5b648f', [.1, .46, .1], [-.44, .58, .08], [.3, 0, .25]],
    ['rod', '#5b648f', [.1, .44, .1], [.42, .76, .16], [-1, 0, -.4]], ['ball', '#ffcf9f', [.12, .12, .12], [.42, .9, .36]], ['box', INK, [.12, .24, .1], [.42, 1.04, .38]], ['rod', '#ff2f4e', [.03, .2, .03], [.45, 1.24, .38], [0, 0, 0], .03]] },
  // A clown nose, a party shirt and a fistful of strings; the balloons are drawn apart, because they get popped.
  globero: { shoe: '#ff2f4e', scale: 1, step: .2, parts: [
    ['rod', '#39e6a0', [.3, .5, .27], [0, .48, 0]], ['ball', '#ffd23f', [.09, .09, .05], [0, .62, .27], [0, 0, 0], 0], ['ball', '#ff5fb2', [.09, .09, .05], [0, .42, .27], [0, 0, 0], 0],
    ['ball', '#ffd9c2', [.35, .34, .32], [0, 1.05, 0]], ['ball', '#2fd0ff', [.2, .2, .18], [-.33, 1.16, -.02]], ['ball', '#2fd0ff', [.2, .2, .18], [.33, 1.16, -.02]], ...eyes(1.1, .3, .13, .075), ['ball', '#ff2f4e', [.09, .09, .08], [0, .99, .35], [0, 0, 0], .03], mouth(.86, .29, .1),
    ['cone', '#ffd23f', [.15, .34, .15], [0, 1.5, 0]], ['rod', '#39e6a0', [.08, .46, .08], [.4, .84, .08], [0, 0, -.6]], ['ball', '#ffd9c2', [.11, .11, .11], [.54, 1.04, .1]]] },
  // Pink bob, ring light and the phone that never comes down.
  influencer: { shoe: '#ffffff', scale: 1, step: .16, parts: [
    ['cone', '#d04bff', [.38, .66, .34], [0, .48, 0]], ['ball', '#ff9bd0', [.42, .42, .38], [0, 1.13, -.06]], ['ball', '#ffd0ad', [.32, .32, .29], [0, 1.08, .1]], ['box', '#ff9bd0', [.56, .16, .12], [0, 1.3, .3], [.15, 0, 0], 0], ...eyes(1.09, .37, .13, .08), mouth(.93, .37, .08),
    ['rod', '#ffd0ad', [.07, .5, .07], [.42, .86, .24], [-1, 0, -.4]], ['box', INK, [.24, .4, .06], [.5, 1.16, .5], [0, -.3, 0]], ['torus', '#fff6c9', [.34, .34, .5], [.5, 1.2, .54], [0, -.3, 0], .05], ['ball', '#ff2f4e', [.05, .05, .04], [.44, 1.3, .55], [0, 0, 0], 0]] },
  // The neighbour from the fifth: striped pyjamas, night cap and the phone already dialling.
  vecino: { shoe: '#8a5a2b', scale: 1.5, step: .12, parts: [
    ['rod', '#7db4e8', [.42, .74, .36], [0, .62, 0]], ['torus', '#ffffff', [.42, .37, .3], [0, .4, 0], [H, 0, 0], 0], ['torus', '#ffffff', [.42, .37, .3], [0, .62, 0], [H, 0, 0], 0], ['torus', '#ffffff', [.42, .37, .3], [0, .84, 0], [H, 0, 0], 0],
    ['ball', '#f0b48c', [.37, .37, .34], [0, 1.26, .02]], ['half', '#4a78c9', [.4, .32, .38], [0, 1.36, -.02]], ['cone', '#4a78c9', [.22, .56, .22], [-.24, 1.72, -.06], [0, 0, .75]], ['ball', '#ffffff', [.13, .13, .13], [-.5, 1.86, -.06]], ...eyes(1.27, .33, .14, .08), ['box', '#5b3a20', [.2, .05, .05], [-.14, 1.41, .34], [0, 0, -.35], 0], ['box', '#5b3a20', [.2, .05, .05], [.14, 1.41, .34], [0, 0, .35], 0], ['ball', '#8c1230', [.12, .06, .05], [0, 1.08, .34], [0, 0, 0], 0],
    ['rod', '#7db4e8', [.12, .5, .12], [-.52, .8, .14], [-.7, 0, .5]], ['ball', '#f0b48c', [.13, .13, .13], [-.62, 1.02, .34]], ['rod', '#7db4e8', [.12, .5, .12], [.48, .92, .1], [-.6, 0, -.3]], ['ball', '#f0b48c', [.13, .13, .13], [.5, 1.16, .2]], ['box', '#ff2f4e', [.14, .46, .14], [.46, 1.3, .16], [0, 0, .15]]] },
  // The promoter: white suit, gold chain and the list under his arm.
  promotor: { shoe: '#ffd23f', scale: 1.5, step: .16, parts: [
    ['box', '#f4efe2', [.84, .72, .5], [0, .62, 0]], ['box', '#ff2fb0', [.26, .5, .04], [0, .72, .25], [0, 0, 0], 0], ['torus', GOLD, [.2, .24, .5], [0, .82, .27], [0, 0, 0], 0], ['ball', GOLD, [.07, .07, .04], [0, .58, .29], [0, 0, 0], 0],
    ['ball', '#d99a6c', [.35, .36, .33], [0, 1.24, .02]], ['ball', '#2a1030', [.39, .22, .37], [0, 1.48, -.06]], ['cone', '#2a1030', [.13, .4, .13], [0, 1.4, -.42], [-2.4, 0, 0]], ...shades(1.28, .32, .22, '#ff2fb0'), ['ball', '#ffffff', [.12, .05, .05], [0, 1.08, .34], [0, 0, 0], 0],
    ['rod', '#f4efe2', [.13, .52, .13], [-.52, .7, .12], [-.5, 0, .3]], ['box', '#ffd23f', [.4, .54, .06], [-.56, .62, .36], [-.2, .2, 0]], ['box', INK, [.26, .04, .02], [-.56, .72, .4], [-.2, .2, 0], 0], ['box', INK, [.26, .04, .02], [-.57, .6, .43], [-.2, .2, 0], 0], ['rod', '#f4efe2', [.13, .5, .13], [.54, .92, .06], [0, 0, -.9]], ['ball', '#d99a6c', [.14, .14, .14], [.76, 1.06, .08]]] },
  // The boss: black suit, shades and the walkie that kills the sound.
  segurata: { shoe: '#0b0716', scale: 1.55, step: .14, parts: [
    ['box', '#343a5e', [.86, .72, .5], [0, .62, 0]], ['box', '#ffffff', [.2, .4, .04], [0, .74, .25], [0, 0, 0], 0], ['box', '#ff2f4e', [.08, .34, .05], [0, .7, .265], [0, 0, 0], 0], ['box', LIME, [.16, .1, .04], [.28, .8, .26], [0, 0, 0], 0],
    ['ball', '#b9764a', [.35, .36, .33], [0, 1.24, .02]], ...shades(1.28, .32, .22), ['box', '#6b3a20', [.24, .05, .05], [0, 1.08, .33], [0, 0, 0], 0], ['rod', '#343a5e', [.13, .55, .13], [-.54, .66, .08], [.3, 0, .25]], ['ball', '#b9764a', [.15, .15, .15], [-.62, .4, .18]],
    ['rod', '#343a5e', [.13, .5, .13], [.52, .84, .16], [-1, 0, -.4]], ['ball', '#b9764a', [.14, .14, .14], [.5, 1, .4]], ['box', INK, [.17, .36, .13], [.5, 1.16, .42]], ['rod', '#ff2f4e', [.035, .3, .035], [.55, 1.46, .42], [0, 0, 0], .03]] },
}
/** The globero's balloons, in the order they are popped: where each one floats over him and its colour. */
export const BALLOON: Part[] = [['ball', '#ffffff', [.2, .25, .2], [0, .3, 0]], ['cone', '#ffffff', [.05, .08, .05], [0, .03, 0], [0, 0, 0], 0], ['rod', '#fff8e6', [.014, .7, .014], [0, -.35, 0], [0, 0, 0], 0]]
export const BALLOONS: { at: V3; tone: string }[] = [{ at: [.86, 1.72, -.06], tone: '#ffd23f' }, { at: [.3, 1.86, 0], tone: '#2fd0ff' }, { at: [.68, 2.06, .1], tone: '#ff2fb0' }, { at: [.42, 1.6, .16], tone: '#d9ff3d' }]
/** Mike: blond, shades, megaphone. */
export const MIKE: Part[] = [
  ['rod', '#1d1830', [.34, .62, .3], [0, .62, 0]], ['box', '#ff5fb2', [.4, .13, .04], [0, .72, .3], [0, 0, 0], 0], ['box', '#4b6bff', [.24, .4, .28], [-.17, .22, 0]], ['box', '#4b6bff', [.24, .4, .28], [.17, .22, 0]], ['box', '#ffffff', [.27, .15, .4], [-.17, .08, .06]], ['box', '#ffffff', [.27, .15, .4], [.17, .08, .06]],
  ['ball', '#ffcf9f', [.4, .39, .37], [0, 1.24, 0]], ['half', '#ffe36a', [.45, .4, .43], [0, 1.32, -.03]], ['ball', '#ffe36a', [.3, .14, .16], [.06, 1.6, .2]], ...shades(1.26, .36, .24), ['ball', '#8c1230', [.15, .14, .05], [0, 1.04, .35], [0, 0, 0], 0],
  ['rod', '#ffcf9f', [.1, .6, .1], [-.5, 1.12, 0], [0, 0, .6]], ['ball', '#ffcf9f', [.15, .15, .15], [-.68, 1.4, 0]], ['rod', '#ffcf9f', [.1, .5, .1], [.44, .86, .2], [-1, 0, -.4]], ['horn', LIME, [.32, .6, .32], [.44, 1.06, .72], [H, 0, 0]], ['rod', '#ffffff', [.14, .2, .14], [.44, 1.06, .36], [H, 0, 0]],
]
/** One foot, shared by everybody; the walk moves it. */
export const FOOT: Part[] = [['box', '#ffffff', [.2, .15, .32], [0, .08, .04]]]

const TONE: Record<DefenseType, string> = { altavoz: '#ff9d1f', luz: '#ff3fa8', barrera: '#25b8ff', laser: '#39e6a0', taquilla: '#ff4f6b' }
export const BRANCH_TONE: Record<DefenseBranch, string> = { a: LIME, b: '#5ff0ff' }
const BODY = '#3a3357', DARK = '#17122a'

const woofer = (x: number, y: number, z: number, r: number, tone: string): Part[] => [['rod', DARK, [r, .1, r], [x, y, z], [H, 0, 0], .04], ['torus', tone, [r * .92, r * .92, .6], [x, y, z + .05], [0, 0, 0], 0], ['ball', '#fff2d2', [r * .36, r * .36, .1], [x, y, z + .06], [0, 0, 0], 0]]
const cannon = (x: number, y: number, r: number, l: number, tone: string): Part[] => [['horn', tone, [r, l, r], [x, y, .3 + l / 2], [H, 0, 0]], ['rod', DARK, [r * .8, .04, r * .8], [x, y, .3 + l + .01], [H, 0, 0], 0], ['ball', '#fff2d2', [r * .3, r * .3, .08], [x, y, .3 + l + .02], [0, 0, 0], 0]]
const drum = (x: number, z: number, r: number, h: number, tone: string): Part[] => [['rod', tone, [r, h, r], [x, .22 + h / 2, z]], ['torus', '#fff2d2', [r, r, .5], [x, .24, z], [H, 0, 0], .02], ['torus', '#fff2d2', [r, r, .5], [x, .2 + h, z], [H, 0, 0], .02], ['rod', '#ffffff', [r * .88, .05, r * .88], [x, .22 + h, z], [0, 0, 0], 0], ['rod', tone, [r * .3, .06, r * .3], [x, .235 + h, z], [0, 0, 0], 0]]
const beater = (x: number, z: number, y: number, r: number, tone: string): Part[] => [-1, 1].flatMap((s): Part[] => [['rod', '#c9742b', [.055, .62, .055], [x + s * (r * .5 + .24), y + .3, z - .08], [-.25, 0, s * -.85]], ['ball', tone, [.12, .11, .12], [x + s * r * .5, y + .1, z], [0, 0, 0], .04]])
const amp = (x: number, y: number, z: number, w: number, h: number, tone: string): Part[] => [['box', tone, [w, h, .5], [x, y + h / 2, z]], ['box', DARK, [w - .14, h * .58, .06], [x, y + h * .36, z + .24], [0, 0, 0], 0], ['ball', '#fff2d2', [Math.min(w, h) * .15, Math.min(w, h) * .15, .06], [x, y + h * .36, z + .27], [0, 0, 0], 0], ...[-1, 0, 1].map(i => ['ball', GOLD, [.045, .045, .05], [x + i * w * .24, y + h * .83, z + .26], [0, 0, 0], 0] as Part)]
const fence = (r: number, y: number, tone: string, posts: number): Part[] => [['torus', tone, [r, r, .32], [0, y, 0], [H, 0, 0], .015], ...Array.from({ length: posts }, (_, i): Part => { const a = i / posts * Math.PI * 2 + Math.PI / posts; return ['rod', '#f4efe2', [.05, y + .12, .05], [Math.sin(a) * r, (y + .12) / 2, Math.cos(a) * r], [0, 0, 0], .03] })]
const bolt = (x: number, y: number, z: number, k: number, tone: string): Part[] => [['box', tone, [.16 * k, .4 * k, .12], [x + .1 * k, y + .42 * k, z], [0, 0, -.5], .05], ['box', tone, [.36 * k, .13 * k, .12], [x, y + .24 * k, z], [0, 0, -.12], .05], ['cone', tone, [.11 * k, .42 * k, .08], [x - .08 * k, y + .02 * k, z], [Math.PI, 0, -.4], .05]]
const crown = (y: number): Part[] => [['torus', GOLD, [.22, .22, .6], [0, y, 0], [H, 0, 0], .04], ...[0, 1, 2, 3, 4].map((i): Part => ['cone', GOLD, [.07, .2, .07], [Math.sin(i * 1.257) * .22, y + .12, Math.cos(i * 1.257) * .22], [0, 0, 0], .04])]

/** Every level is a bigger rig in the branch's shape; level 4 wears a crown and a gold plinth. */
export function towerParts(type: DefenseType, level: DefenseLevel, branch?: DefenseBranch): { base: Part[]; head: Part[]; kind: TowerModel['kind']; headY: number } {
  const tone = TONE[type], b = level > 1 ? branch ?? 'a' : undefined, rim = level === 4 ? GOLD : b ? BRANCH_TONE[b] : CREAM, n = level - 1, r = .62 + n * .045
  const base: Part[] = [['rod', BODY, [r, .16, r], [0, .08, 0]], ['torus', rim, [r, r, .5], [0, .15, 0], [H, 0, 0], 0], ...Array.from({ length: level }, (_, i): Part => ['ball', rim, [.075, .075, .075], [(i - n / 2) * .2, .2, r - .02], [0, 0, 0], .03])]
  const head: Part[] = []
  if (type === 'altavoz') {
    base.push(['rod', '#8d84b5', [.2, .26, .2], [0, .28, 0]])
    if (!b) head.push(['box', tone, [.72, .66, .6], [0, .34, -.04]], ...cannon(0, .34, .3, .3, '#fff2d2'))
    else if (b === 'a') {
      const xs = level === 2 ? [0] : level === 3 ? [-.33, .33] : [-.42, 0, .42], w = level === 2 ? .86 : level === 3 ? 1.24 : 1.4
      head.push(['box', tone, [w, .84, .7], [0, .42, -.08]], ...xs.flatMap((x, i) => cannon(x, level === 4 && i === 1 ? .64 : .38, level === 2 ? .4 : level === 3 ? .31 : .27, .38, LIME)), ['box', DARK, [w - .2, .1, .5], [0, .87, -.08], [0, 0, 0], 0])
    } else {
      const rows = level + 1
      for (let i = 0; i < rows; i++) head.push(['box', i % 2 ? '#ffd23f' : tone, [.82 - i * .02, .25, .5], [0, .16 + i * .27, -.12 - Math.cos(i / rows * 3) * .05], [.16 - i * .1, 0, 0]], ['box', DARK, [.62, .13, .05], [0, .16 + i * .27, .15 - Math.cos(i / rows * 3) * .05], [.16 - i * .1, 0, 0], 0])
      head.push(...cannon(0, .3, .17, .42, '#5ff0ff'))
      if (level === 4) head.push(['rod', '#5ff0ff', [.1, .8, .1], [-.3, 1.1, .3], [H, 0, 0]], ['rod', '#5ff0ff', [.1, .8, .1], [.3, 1.1, .3], [H, 0, 0]])
    }
    if (level === 4) head.push(...crown(b === 'a' ? 1.02 : 1.6))
    return { base, head, kind: 'aim', headY: .36 }
  }
  if (type === 'luz') {
    if (b !== 'b') {
      const spots: [number, number, number][] = level === 1 ? [[0, 0, .43]] : level === 2 ? [[-.32, 0, .36], [.34, .06, .32]] : level === 3 ? [[-.36, -.1, .36], [.36, -.1, .36], [0, .36, .26]] : [[-.4, -.14, .38], [.4, -.14, .38], [-.2, .42, .25], [.24, .42, .25]]
      for (const [i, [x, z, q]] of spots.entries()) { const h = i < 2 ? .46 : .3; base.push(...drum(x, z, q, h, i % 2 ? '#b04bff' : tone)); head.push(...beater(x, z, h + .3, q * .5, b ? LIME : '#ffd23f')) }
      if (level >= 3) for (const s of [-1, 1]) base.push(['rod', '#c9d2dc', [.03, 1.1, .03], [s * .66, .62, -.44], [0, 0, 0], .02], ['cone', GOLD, [.34, .1, .34], [s * .66, 1.18, -.44], [0, 0, s * -.25]])
      if (level === 4) base.push(...crown(1.3))
      return { base, head, kind: 'beat', headY: 0 }
    }
    const q = .4 + n * .09, y = .42 + q
    base.push(['rod', '#ff3fa8', [.07, y + q + .1, .07], [-q - .16, (y + q) / 2 + .1, -.1]], ['rod', '#ff3fa8', [.07, y + q + .1, .07], [q + .16, (y + q) / 2 + .1, -.1]], ['rod', '#ff3fa8', [.08, q * 2 + .5, .08], [0, y + q + .16, -.1], [0, 0, H]])
    head.push(['rod', GOLD, [q, .12, q], [0, y, -.1], [H, 0, 0]], ['torus', '#fff2a8', [q * .84, q * .84, .4], [0, y, -.03], [0, 0, 0], 0], ['ball', '#fff2a8', [q * .34, q * .34, .1], [0, y, -.03], [0, 0, 0], 0])
    base.push(...drum(0, .36, .26, .22, '#b04bff'))
    if (level >= 3) base.push(['cone', '#ff2f4e', [q + .4, .4, .55], [0, y + q + .4, -.1]])
    if (level === 4) base.push(...crown(y + q + .72))
    return { base, head, kind: 'beat', headY: 0 }
  }
  if (type === 'laser') {
    // A moving head on its yoke: more barrels with the prism, a longer one with the roaming head.
    base.push(['box', '#8d84b5', [.62, .16, .5], [0, .26, 0]], ['box', DARK, [.4, .08, .04], [0, .27, .26], [0, 0, 0], 0])
    const xs = b !== 'a' ? [0] : level === 2 ? [0] : level === 3 ? [-.24, .24] : [-.36, 0, .36], w = b === 'a' ? .5 + (xs.length - 1) * .3 : .52, l = b === 'b' ? .66 + n * .16 : .56, light = b ? BRANCH_TONE[b] : '#ffffff'
    for (const s of [-1, 1]) head.push(['box', '#c9d2dc', [.1, .62, .2], [s * (w / 2 + .12), .3, -.04]])
    head.push(['box', tone, [w, .5, l], [0, .42, -.04]], ['box', DARK, [w - .12, .06, l - .14], [0, .68, -.04], [0, 0, 0], 0])
    for (const x of xs) head.push(['rod', DARK, [.19, .2, .19], [x, .42, l / 2 + .04], [H, 0, 0], .05], ['ball', light, [.14, .14, .08], [x, .42, l / 2 + .15], [0, 0, 0], 0])
    if (b === 'a') head.push(['cone', LIME, [.2 + n * .03, .34, .2 + n * .03], [0, .88, -.1], [0, 0, 0], .04])
    if (b === 'b') head.push(['torus', '#5ff0ff', [.3, .3, .5], [0, .42, l / 2 - .08], [0, 0, 0], .03])
    if (level === 4) head.push(...crown(b === 'a' ? 1.16 : .82))
    return { base, head, kind: 'aim', headY: .34 }
  }
  if (type === 'taquilla') {
    // A striped ticket booth: a coin over it when it sells more, a crossed-out card when it keeps the black list.
    const w = .92 + n * .06, h = .62
    base.push(['box', tone, [w, h, .62], [0, .16 + h / 2, -.04]], ['box', '#fff2d2', [w + .1, .1, .74], [0, .16 + h * .5, .02]], ['box', DARK, [w - .22, .34, .06], [0, .16 + h + .16, .1], [0, 0, 0], 0], ['box', '#ffd9a0', [w - .3, .26, .04], [0, .16 + h + .16, .13], [0, 0, 0], 0])
    for (const s of [-1, 1]) base.push(['box', '#fff2d2', [.1, .5, .5], [s * (w / 2 - .06), .16 + h + .2, -.06]])
    base.push(['ball', '#e8a873', [.13, .14, .1], [0, .16 + h + .14, .18], [0, 0, 0], 0], ['half', '#5b2bc4', [.15, .13, .12], [0, .16 + h + .19, .17], [0, 0, 0], 0])
    const strips = 5; for (let i = 0; i < strips; i++) base.push(['box', i % 2 ? '#ffffff' : tone, [w * 1.16 / strips, .14, .7], [(i - 2) * w * 1.16 / strips, 1.4, -.12], [.3, 0, 0], .05])
    if (b === 'b') head.push(['box', INK, [.5, .4, .08], [0, 1.68, 0]], ['box', '#ff3b5c', [.44, .09, .04], [0, 1.68, .06], [0, 0, .7], 0], ['box', '#ff3b5c', [.44, .09, .04], [0, 1.68, .06], [0, 0, -.7], 0])
    else for (let i = 0; i < Math.max(1, level === 4 ? 3 : n + 1); i++) head.push(['rod', GOLD, [.2, .1, .2], [(i - (Math.max(1, level === 4 ? 3 : n + 1) - 1) / 2) * .36, 1.66, 0], [H, 0, 0]], ['rod', '#fff2a8', [.12, .11, .12], [(i - (Math.max(1, level === 4 ? 3 : n + 1) - 1) / 2) * .36, 1.66, .01], [H, 0, 0], 0])
    if (level === 4) base.push(...crown(1.96))
    return { base, head, kind: 'hum', headY: 0 }
  }
  if (!b) base.push(...amp(0, .16, -.02, .76, .74, tone), ...fence(.68, .38, '#c9d2dc', 5))
  else if (b === 'a') {
    base.push(...amp(0, .16, -.02, .86, .6, tone), ...amp(0, .78, -.02, .72, .44 + n * .08, '#7de0ff'), ...fence(.7, .36, LIME, 6), ...(level > 2 ? fence(.72, .62, LIME, 6) : []))
    head.push(...bolt(0, level === 4 ? 1.5 : 1.34, 0, .8 + n * .22, level === 4 ? GOLD : LIME))
    if (level === 4) head.push(...bolt(-.44, 1.2, 0, .9, LIME), ...bolt(.44, 1.2, 0, .9, LIME))
  } else {
    const q = r + .04, wall = level === 2 ? 3 : level === 3 ? 4 : 5
    for (let i = 0; i < wall; i++) { const a = (i - (wall - 1) / 2) * (level === 4 ? .62 : .72), h = .62 + (i % 2 ? .22 : 0) + n * .06; base.push(...amp(0, .14, 0, .52, h, i % 2 ? '#7de0ff' : tone).map(([s, c, size, at, turn = [0, 0, 0], edge]): Part => { const z = at[2] + q - .3; return [s, c, size, [Math.sin(a) * z + Math.cos(a) * at[0], at[1], Math.cos(a) * z - Math.sin(a) * at[0] - .22], [turn[0], turn[1] + a, turn[2]], edge] })) }
    base.push(...amp(0, .16, -.34, .7, .9 + n * .1, tone)); if (level === 4) base.push(...crown(1.52))
    head.push(['torus', '#5ff0ff', [.3 + n * .05, .3 + n * .05, .5], [0, 1.3 + n * .12, -.3], [H, 0, 0], .03])
  }
  if (!head.length) head.push(['ball', '#ff5d73', [.09, .09, .09], [.26, .97, 0], [0, 0, 0], .03])
  return { base, head, kind: 'hum', headY: 0 }
}
export function buildTower(type: DefenseType, level: DefenseLevel, branch?: DefenseBranch): TowerModel {
  const p = towerParts(type, level, branch); return { base: build(p.base), head: build(p.head), kind: p.kind, headY: p.headY }
}

/** What each venue looks like. low props sit on the floor; tall ones are only placed where they cover no path. */
export type Theme = { floor: [string, string]; pulse: string[]; path: string; lane: string; edge: string; rim: string; void: number; crowd: string; low: Part[][]; tall: Part[][] }
const plant = (tone: string): Part[] => [['rod', '#a85a24', [.09, 1.1, .09], [0, .55, 0]], ...[0, 1, 2, 3, 4, 5].map((i): Part => ['ball', i % 2 ? tone : '#39e6a0', [.13, .06, .46], [Math.sin(i * 1.047) * .36, 1.12, Math.cos(i * 1.047) * .36], [.4, i * 1.047, 0], .04]), ['ball', '#ff8a1f', [.12, .12, .12], [.1, 1, .12]]]
const parasol = (a: string): Part[] => [['rod', '#ffffff', [.05, 1.1, .05], [0, .55, 0]], ['cone', a, [.72, .38, .72], [0, 1.18, 0]], ['ball', '#ffffff', [.09, .09, .09], [0, 1.4, 0]]]
const float = (a: string): Part[] => [['torus', a, [.42, .42, 1], [0, .14, 0], [H, 0, 0]], ['box', '#ffffff', [.2, .2, .22], [.42, .15, 0], [0, 0, 0], 0], ['box', '#ffffff', [.2, .2, .22], [-.42, .15, 0], [0, 0, 0], 0]]
const stack = (a: string): Part[] => [['box', BODY, [.86, .8, .7], [0, .4, 0]], ...woofer(0, .4, .35, .29, a), ['box', BODY, [.86, .6, .7], [0, 1.12, 0]], ...woofer(-.2, 1.12, .35, .16, a), ...woofer(.2, 1.12, .35, .16, a)]
const table = (a: string): Part[] => [['rod', '#8d84b5', [.07, .6, .07], [0, .3, 0]], ['rod', a, [.44, .08, .44], [0, .62, 0]], ['rod', '#ffd23f', [.07, .2, .07], [.12, .76, .1], [0, 0, 0], .03], ['rod', CYAN, [.07, .2, .07], [-.14, .76, -.06], [0, 0, 0], .03]]
const crate = (a: string): Part[] => [['box', a, [.84, .6, .84], [0, .3, 0]], ['box', INK, [.88, .1, .88], [0, .3, 0], [0, 0, 0], 0], ['box', '#c9d2dc', [.16, .16, .06], [0, .3, .44], [0, 0, 0], 0]]
const cone = (): Part[] => [['box', '#ff7a1a', [.52, .08, .52], [0, .04, 0]], ['cone', '#ff7a1a', [.21, .66, .21], [0, .4, 0]], ['rod', '#ffffff', [.145, .13, .145], [0, .36, 0], [0, 0, 0], 0]]
const barrel = (a: string): Part[] => [['rod', a, [.34, .8, .34], [0, .4, 0]], ['torus', '#ffffff', [.34, .34, .4], [0, .55, 0], [H, 0, 0], 0], ['torus', '#ffffff', [.34, .34, .4], [0, .25, 0], [H, 0, 0], 0]]
const disco = (): Part[] => [['rod', '#8d84b5', [.3, .1, .3], [0, .05, 0]], ['rod', '#c9d2dc', [.05, .7, .05], [0, .4, 0]], ['ball', '#cfe6ff', [.32, .32, .32], [0, .86, 0]], ['torus', CYAN, [.33, .33, .25], [0, .86, 0], [H, 0, 0], 0], ['torus', PINK, [.27, .27, .25], [0, 1.03, 0], [H, 0, 0], 0], ['torus', GOLD, [.27, .27, .25], [0, .69, 0], [H, 0, 0], 0]]
const antenna = (): Part[] => [['rod', '#c9d2dc', [.05, 1.7, .05], [0, .85, 0]], ...[0, 1, 2, 3].map((i): Part => ['rod', '#c9d2dc', [.035, .9 - i * .14, .035], [0, 1.2 + i * .16, 0], [0, 0, H], .03]), ['ball', '#ff2f4e', [.08, .08, .08], [0, 1.76, 0]]]
const tank = (a: string): Part[] => [['rod', '#8d84b5', [.06, .5, .06], [-.3, .25, .2]], ['rod', '#8d84b5', [.06, .5, .06], [.3, .25, .2]], ['rod', '#8d84b5', [.06, .5, .06], [0, .25, -.3]], ['rod', a, [.5, .72, .5], [0, .84, 0]], ['cone', '#fff2d2', [.54, .24, .54], [0, 1.3, 0]]]
const laundry = (): Part[] => [['rod', '#a85a24', [.05, 1, .05], [-.6, .5, 0]], ['rod', '#a85a24', [.05, 1, .05], [.6, .5, 0]], ['rod', '#ffffff', [.02, 1.2, .02], [0, .94, 0], [0, 0, H], 0], ['box', '#ff5fb2', [.3, .4, .05], [-.32, .72, 0]], ['box', '#7db4e8', [.26, .5, .05], [.04, .67, 0]], ['box', '#ffd23f', [.24, .3, .05], [.36, .77, 0]]]
const pot = (a: string): Part[] => [['horn', '#d8683a', [.28, .36, .28], [0, .18, 0]], ['ball', '#39e6a0', [.3, .24, .3], [0, .5, 0]], ['ball', a, [.09, .09, .09], [.14, .66, .12], [0, 0, 0], .03], ['ball', a, [.09, .09, .09], [-.14, .62, .16], [0, 0, 0], .03]]
const car = (a: string): Part[] => [['box', a, [.84, .36, 1.5], [0, .34, 0]], ['box', '#cfe6ff', [.7, .3, .74], [0, .64, -.08]], ['box', a, [.74, .08, .7], [0, .81, -.08], [0, 0, 0], 0], ...[-1, 1].flatMap((s): Part[] => [['rod', INK, [.17, .12, .17], [s * .4, .17, .46], [0, 0, H]], ['rod', INK, [.17, .12, .17], [s * .4, .17, -.46], [0, 0, H]], ['ball', '#fff2a8', [.09, .09, .05], [s * .27, .38, .75], [0, 0, 0], 0]])]
const bay = (): Part[] => [['rod', '#c9d2dc', [.05, 1.2, .05], [0, .6, 0]], ['box', '#2f6bff', [.6, .6, .08], [0, 1.4, 0]], ['box', '#ffffff', [.1, .36, .04], [-.1, 1.4, .05], [0, 0, 0], 0], ['torus', '#ffffff', [.1, .1, .5], [.02, 1.48, .05], [0, 0, 0], 0]]
export const THEMES: Record<DropDifficulty, Theme> = {
  tranquila: { floor: ['#12a8c9', '#0d97bd'], pulse: ['#7df3ff', '#ffffff'], path: '#ffb765', lane: '#e08a35', edge: '#fff2d2', rim: '#ffd23f', void: 0x06243a, crowd: '#0a4a66', low: [float('#ff5fb2'), float('#ffd23f'), float('#ff7a1a')], tall: [plant('#1fc97a'), parasol('#ff3b5c'), plant('#7de03a'), parasol('#ff9d1f')] },
  normal: { floor: ['#8b27b5', '#741c9c'], pulse: ['#ff2fb0', '#2fa8ff', '#d04bff', '#ff4f6b'], path: '#ff2f55', lane: '#c4163c', edge: '#ffd23f', rim: '#2fd0ff', void: 0x07040f, crowd: '#0d3a56', low: [table('#ff3fa8'), disco(), table('#39e6a0')], tall: [stack('#ff2fb0'), stack('#2fd0ff')] },
  azotea: { floor: ['#c9603a', '#b5522f'], pulse: ['#ffd23f', '#ff8a5c', '#ff5fb2'], path: '#2f8f83', lane: '#1f6f66', edge: '#fff2d2', rim: '#ffe27a', void: 0x1a1140, crowd: '#3a2a6e', low: [pot('#ff5fb2'), laundry(), pot('#ffd23f')], tall: [antenna(), tank('#5aa7d6'), antenna(), tank('#ff8a5c')] },
  lleno: { floor: ['#2363b0', '#1d5499'], pulse: ['#39e6a0', '#2fd0ff', '#d9ff3d'], path: '#4a4766', lane: '#ffd23f', edge: '#ffc21f', rim: '#ff7a1a', void: 0x050a18, crowd: '#4a1d3a', low: [cone(), crate('#ff5d2f'), barrel('#39e6a0'), cone()], tall: [crate('#a779ff'), stack('#39e6a0'), barrel('#ff3fa8')] },
  parking: { floor: ['#5d6580', '#525a74'], pulse: ['#ffe03a', '#ff3b5c', '#ffffff'], path: '#23263c', lane: '#ffe03a', edge: '#ffffff', rim: '#ff3b5c', void: 0x0a0d14, crowd: '#2b3350', low: [cone(), car('#ff3fa8'), cone(), car('#39e6a0')], tall: [bay(), car('#ffb627'), bay(), car('#2fd0ff')] },
}
/** A door post; the stage puts one at each side of the path and paints the sign between them. */
export const post = (tone: string): Part[] => [['rod', tone, [.12, 1.6, .12], [0, .8, 0]], ['ball', '#fff2d2', [.18, .18, .18], [0, 1.66, 0]]]

/** Flat toon paint and the cream edge. The edge is pushed back in depth so it only shows around a figure, not between its parts. */
export function stickerMaterials() {
  const steps = new THREE.DataTexture(new Uint8Array([125, 195, 255]), 3, 1, THREE.RedFormat); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true
  const body = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps }), off = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps, color: 0x6a5a78 })
  const line = (color: string) => {
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide })
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 pushed = mvPosition; pushed.z -= .3; pushed = projectionMatrix * pushed; gl_Position.z = pushed.z / pushed.w * gl_Position.w;') }
    m.customProgramCacheKey = () => 'drop-edge'; return m
  }
  const edge = line(CREAM), alarm = line('#ff3b5c'), gold = line(GOLD)
  return { body, off, edge, alarm, gold, steps, dispose() { for (const o of [steps, body, off, edge, alarm, gold]) o.dispose() } }
}
