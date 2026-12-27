/** OPERACIÓN BAFLE · weapons, vehicles, shots and furniture, all built from code. 100 units are 1 of the street. */
import * as THREE from 'three'
import { Body } from '../clash/cast3d'

export const CM = .01
/** One rigid object: coloured by vertex, with the `ink` attribute that the outline needs. */
export function thing(draw: (s: Body) => void, scale = CM) {
  const s = new Body(); s.on('hips'); draw(s); const g = s.build(); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.scale(scale, scale, scale); g.computeBoundingSphere(); return g
}
const HALF = Math.PI / 2
const wheel = (s: Body, x: number, z: number, r = 34) => s.add(new THREE.CylinderGeometry(r, r, 22, 18), '#1b1922', x, r, z, HALF).add(new THREE.CylinderGeometry(r * .55, r * .55, 24, 12), '#c9ced8', x, r, z, HALF).add(new THREE.CylinderGeometry(r * .2, r * .2, 26, 8), '#6d7380', x, r, z, HALF)
const speaker = (s: Body, x: number, y: number, z: number, r: number, cone = '#2a2733') => s.add(new THREE.CylinderGeometry(r, r, 8, 20), '#0f0d14', x, y, z, HALF).add(new THREE.TorusGeometry(r, r * .07, 6, 22), '#8d8f9a', x, y, z + 4).add(new THREE.ConeGeometry(r * .82, r * .4, 18, 1, true), cone, x, y, z + 6, -HALF).ball('#4b4658', r * .3, x, y, z + 6, 1, 1, .6)

/** The gun: a portable turntable with a horn. Points to +x, held around the origin, in body units. */
export const gunGeometry = () => thing(s => {
  s.box('#34363f', 62, 22, 32, 4, 2, 0, 3).box('#1c1d24', 66, 7, 34, 4, -9, 0, 2).box('#a8322c', 40, 3, 33, 0, 9, 0, 1).box('#2a2733', 12, 24, 12, -10, -20, 0, 3, 0, 0, -.2)
  s.add(new THREE.CylinderGeometry(24, 24, 4, 20), '#17151d', 0, 17, 0).add(new THREE.CylinderGeometry(9, 9, 5, 14), '#c8323c', 0, 18, 0).add(new THREE.TorusGeometry(17, .9, 4, 20), '#57526a', 0, 19.6, 0, HALF)
  s.add(new THREE.CylinderGeometry(7, 8, 24, 12), '#8f7440', 44, 4, 0, 0, 0, -HALF).add(new THREE.CylinderGeometry(20, 8, 22, 16, 1, true), '#b08d4a', 64, 4, 0, 0, 0, -HALF).add(new THREE.CylinderGeometry(19, 7, 20, 16, 1, true), '#5a4420', 65.5, 4, 0, 0, 0, -HALF).add(new THREE.CylinderGeometry(9, 9, 2, 12), '#2a1c08', 56, 4, 0, 0, 0, -HALF)
}, 1.2)
export const broomGeometry = () => thing(s => { s.tube('#e0a860', 4.4, 4.4, 160, 0, 8, 0).box('#ffcf4a', 46, 14, 18, 0, 86, 0, 4).box('#2fb8a0', 46, 32, 16, 0, 106, 0, 3) }, 1)
export const folderGeometry = () => thing(s => { s.box('#f0c23c', 12, 112, 82, 0, 0, 0, 4).box('#ffffff', 5, 104, 74, 5, 0, 0, 2).box('#b88a1c', 14, 116, 14, 0, 0, -40, 4).box('#2c3a5c', 3, 26, 46, 9.5, 22, 0, 1).box('#c8283c', 3, 6, 40, 9.5, -8, 0, 1).box('#c8283c', 3, 6, 40, 9.5, -22, 0, 1) }, 1)

const sleeve = (s: Body, c: string, r: number) => s.add(new THREE.CylinderGeometry(r, r, 4, 16), '#17151d', 0, 0, 0, HALF).add(new THREE.CylinderGeometry(r * .42, r * .42, 5, 12), c, 0, 0, 0, HALF).add(new THREE.TorusGeometry(r * .72, .8, 4, 16), '#6a6480', 0, 0, 2.6)
export const bucketGeometry = () => thing(s => { s.tube('#2f8fd0', 17, 23, 40, 0, 0).tube('#bfeaff', 21, 21, 3, 0, 20).add(new THREE.TorusGeometry(22, 1.6, 5, 16, Math.PI), '#d8dce4', 0, 20, 0).tube('#b9794f', 7, 7, 50, 0, 44, -22, HALF).tube('#8fb0cf', 13, 11, 130, 0, 44, -110, HALF) })
export const SHOTS = {
  billete: () => thing(s => { s.box('#f0b52c', 38, 22, 3, 0, 0, 0, 1).box('#17151d', 26, 4, 4, 0, 4, 0, 0).box('#d8402f', 14, 4, 4, -6, -5, 0, 0) }),
  roca: () => thing(s => { s.ball('#8a7a6a', 36, 0, 0, 0, 1, .9, 1).box('#6a5a4c', 44, 40, 40, 8, 10, 4, 6, .4, .3, .5).box('#a8947e', 34, 30, 34, -14, -10, 8, 5, .2, .7, .3) }),
  cubo: () => thing(s => { s.ball('#8fe4ff', 26, 0, 0, 0, 1, 1.2, 1).ball('#dff8ff', 14, 8, 20, 8).ball('#8fe4ff', 12, -20, 18, 0).ball('#8fe4ff', 10, 18, -24, 4) }),
  plato: () => thing(s => { sleeve(s, '#ff3d8b', 21) }),
  casete: () => thing(s => { s.box('#22d3c5', 34, 22, 7, 0, 0, 0, 2).box('#fff6d8', 26, 9, 8, 0, 3, 0, 1).ball('#17151d', 3.4, -7, 3, 4).ball('#17151d', 3.4, 7, 3, 4) }),
  bola: () => thing(s => { s.add(new THREE.IcosahedronGeometry(22, 1), '#dfe9ff').add(new THREE.IcosahedronGeometry(22.6, 0), '#8fb2ff').tube('#c9ced8', 5, 5, 8, 0, 23) }),
  bajo: () => thing(s => { s.ball('#ff7a2a', 24).ball('#ffe0a0', 16, 12).add(new THREE.TorusGeometry(30, 4, 6, 18), '#c8323c', 0, 0, 0, 0, HALF) }),
  zapatilla: () => thing(s => { s.box('#e8d3b0', 50, 7, 22, 0, -5, 0, 3).box('#d8475a', 28, 17, 23, 10, 3, 0, 7).ball('#ffffff', 5, 14, 12, 0) }),
  maceta: () => thing(s => { s.tube('#cf6a3a', 13, 20, 28).tube('#b4552a', 22, 22, 7, 0, 14).ball('#3fae4f', 15, 0, 26).ball('#ff5fa0', 6, 7, 36, 5).ball('#ffe14a', 6, -7, 33, 7) }),
  multa: () => thing(s => { s.box('#ffffff', 34, 44, 3, 0, 0, 0, 1).box('#c8283c', 26, 7, 4, 0, 12, 0, 1).box('#9aa0ac', 26, 3, 4, 0, 0, 0, 1).box('#9aa0ac', 26, 3, 4, 0, -7, 0, 1).box('#9aa0ac', 16, 3, 4, -5, -14, 0, 1) }),
  basura: () => thing(s => { s.ball('#22242c', 34, 0, 0, 0, 1, .95, 1).tube('#22242c', 9, 15, 16, 0, 36).box('#ffd23f', 20, 5, 10, 0, 30, 0, 2) }),
} as const
export const GIFTS = {
  casete: () => thing(s => { s.box('#17151d', 70, 54, 24, 0, 0, 0, 8).box('#b08d4a', 48, 30, 26, 0, 3, 0, 4).ball('#fff6d8', 7, -11, 4, 12).ball('#fff6d8', 7, 11, 4, 12) }),
  graves: () => thing(s => { s.box('#5a2a24', 60, 64, 34, 0, 0, 0, 7); speaker(s, 0, 0, 16, 23) }),
  laser: () => thing(s => { s.box('#34363f', 66, 48, 30, 0, 0, 0, 4).tube('#ff3a4a', 6, 6, 52, 0, 0, 16, 0, HALF).ball('#ffffff', 9, 0, 0, 17) }),
  corazon: () => thing(s => { s.ball('#c8323c', 19, -13, 9, 0, 1, 1, .7).ball('#c8323c', 19, 13, 9, 0, 1, 1, .7).box('#c8323c', 34, 34, 22, 0, -2, 0, 5, 0, 0, Math.PI / 4).ball('#ffffff', 5, -17, 15, 11) }),
  bolas: () => thing(s => { s.add(new THREE.IcosahedronGeometry(25, 1), '#dfe9ff', 0, 0, 0).add(new THREE.IcosahedronGeometry(25.8, 0), '#8fb2ff').tube('#ffd23f', 6, 6, 10, 0, 27) }),
} as const

export const vanGeometry = () => thing(s => {
  s.box('#262831', 300, 118, 150, 0, 96, 0, 11).box('#34363f', 304, 20, 153, 0, 132, 0, 5).box('#262831', 180, 62, 140, -50, 176, 0, 9).box('#5a3a2c', 46, 22, 4, 112, 74, 76, 5).box('#4a4c56', 184, 6, 144, -50, 205, 0, 2).box('#2b2838', 40, 36, 120, 128, 158, 0, 6, 0, 0, .5)
  s.box('#26324a', 62, 44, 154, 84, 146, 0, 8).box('#4a5f7a', 54, 36, 157, 84, 147, 0, 6).box('#ffffff', 8, 40, 158, 72, 147, 0, 2, 0, 0, .4)
  speaker(s, -84, 112, 77, 42); speaker(s, 6, 112, 77, 42)
  s.box('#17151d', 316, 18, 156, 0, 42, 0, 7).box('#c9ced8', 18, 22, 160, 150, 56, 0, 6).ball('#fff6d8', 15, 150, 88, 46, .5).ball('#fff6d8', 15, 150, 88, -46, .5).box('#b8262e', 306, 5, 156, 0, 78, 0, 3)
  wheel(s, -92, 66); wheel(s, 92, 66); wheel(s, -92, -66); wheel(s, 92, -66)
  s.tube('#2b2838', 34, 28, 16, -20, 212)
})
/** Turret horn: turns around the origin, pointing to +x. */
export const cannonGeometry = () => thing(s => { s.ball('#2b2838', 30).add(new THREE.CylinderGeometry(13, 16, 70, 14), '#7d6638', 44, 0, 0, 0, 0, -HALF).add(new THREE.CylinderGeometry(42, 14, 46, 20, 1, true), '#a8874a', 100, 0, 0, 0, 0, -HALF).add(new THREE.CylinderGeometry(41, 12, 44, 20, 1, true), '#4c3818', 102, 0, 0, 0, 0, -HALF).add(new THREE.CylinderGeometry(20, 20, 3, 14), '#2a1c08', 86, 0, 0, 0, 0, -HALF).add(new THREE.TorusGeometry(42, 4, 6, 22), '#c4a566', 123, 0, 0, 0, HALF) })
/** The street sweeper, facing left. */
export const bossGeometry = () => thing(s => {
  s.box('#f2eee0', 250, 170, 170, 76, 196, 0, 8).box('#ff5a1f', 254, 30, 173, 76, 214, 0, 2).box('#f2eee0', 150, 190, 164, -118, 176, 0, 13).box('#ff5a1f', 154, 30, 168, -118, 96, 0, 3).box('#6a5444', 252, 34, 172, 76, 122, 0, 3)
  s.box('#1c2636', 34, 82, 146, -184, 212, 0, 10, 0, 0, -.12).box('#17151d', 30, 68, 134, -190, 212, 0, 8, 0, 0, -.12).box('#1c2636', 74, 70, 170, -122, 214, 0, 10).box('#3d5468', 62, 58, 173, -122, 214, 0, 8)
  // An angry face: brows over the headlights and a grille of teeth.
  for (const z of [52, -52]) s.ball('#fff6c8', 24, -192, 136, z, .5).box('#17151d', 16, 13, 60, -204, 164, z, 4, z > 0 ? -.35 : .35)
  s.box('#17151d', 20, 38, 128, -190, 94, 0, 6); for (let i = -2; i <= 2; i++) s.box('#8d8f94', 24, 26, 7, -194, 94, i * 23, 3)
  s.box('#3b4252', 390, 30, 150, 0, 74, 0, 8).tube('#4a5a58', 58, 58, 150, 90, 312, 0, 0, HALF, 18).tube('#333f3e', 60, 60, 12, 40, 312, 0, 0, HALF, 18).tube('#333f3e', 60, 60, 12, 140, 312, 0, 0, HALF, 18)
  s.tube('#3b4252', 24, 20, 30, -110, 282).box('#d0cfc8', 176, 60, 5, 84, 170, 87, 6)
  for (const z of [72, -72]) { wheel(s, -100, z, 48); wheel(s, 60, z, 48); wheel(s, 160, z, 48) }
})
export const nozzleGeometry = () => thing(s => { s.ball('#3b4252', 26).add(new THREE.CylinderGeometry(14, 18, 90, 14), '#c9ced8', -56, 0, 0, 0, 0, HALF).add(new THREE.CylinderGeometry(20, 20, 16, 14), '#c8283c', -100, 0, 0, 0, 0, HALF) })
export const brushGeometry = () => thing(s => { s.tube('#7a6a3a', 34, 24, 20, 0, 40); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; s.box(i % 2 ? '#2e3a52' : '#465470', 48, 9, 12, Math.cos(a) * 42, 16, Math.sin(a) * 42, 2, 0, -a, -.45) } })
export const beaconGeometry = () => thing(s => { s.tube('#ffb020', 14, 11, 22, 0, 11) })
export const droneGeometry = () => thing(s => { s.box('#3a3d48', 72, 26, 46, 0, 26, 0, 7).box('#b8262e', 74, 8, 48, 0, 22, 0, 3).box('#17151d', 26, 15, 12, 0, 26, 22, 5).ball('#ff3b4c', 5, 0, 26, 29).box('#ffffff', 24, 16, 20, 0, 6, 0, 3); for (const x of [-46, 46]) s.box('#6d7380', 46, 5, 6, x * .8, 36, 0, 2).tube('#17151d', 5, 5, 12, x, 42) })
export const rotorGeometry = () => thing(s => { for (const x of [-46, 46]) s.add(new THREE.CylinderGeometry(27, 27, 2, 16), '#5a6070', x, 50, 0) })
export const megaphoneGeometry = () => thing(s => {
  s.box('#4a4c56', 96, 40, 80, 0, 26, 0, 4).box('#c4641c', 98, 8, 82, 0, 26, 0, 3); for (const x of [-32, 32]) wheel(s, x, 34, 16)
  s.tube('#6d7380', 8, 8, 60, 0, 74).box('#6d7380', 22, 22, 30, 0, 108, 0, 5)
  s.add(new THREE.CylinderGeometry(15, 20, 40, 14), '#a8a69e', 6, 138, 0, 0, 0, -HALF).add(new THREE.CylinderGeometry(52, 16, 56, 20, 1, true), '#a8a69e', 52, 138, 0, 0, 0, -HALF).add(new THREE.CylinderGeometry(51, 14, 54, 20, 1, true), '#c8283c', 54, 138, 0, 0, 0, -HALF).add(new THREE.TorusGeometry(52, 5, 6, 22), '#c8283c', 80, 138, 0, 0, HALF)
})
export const boxGeometry = () => thing(s => { s.box('#6a5038', 112, 100, 90, 0, 50, 0, 4); for (const y of [8, 92]) s.box('#46331f', 118, 14, 96, 0, y, 0, 3); for (const x of [-52, 52]) s.box('#46331f', 13, 96, 96, x, 50, 0, 3); speaker(s, 0, 50, 45, 26) })
export const binGeometry = () => thing(s => { s.box('#2c4a3e', 140, 92, 96, 0, 62, 0, 12).box('#223a31', 150, 18, 106, 0, 108, 0, 8).box('#182a23', 146, 8, 100, 0, 84, 0, 3).box('#8f8c82', 46, 34, 4, 0, 56, 48, 4); for (const x of [-52, 52]) s.ball('#17151d', 11, x, 11, 36).ball('#17151d', 11, x, 11, -36) })
export const chairGeometry = () => thing(s => { s.box('#54402c', 60, 9, 56, 0, 42, 0, 3).box('#54402c', 9, 66, 56, -28, 74, 0, 3); for (const x of [-25, 25]) for (const z of [-22, 22]) s.box('#3a2c1e', 7, 42, 7, x, 20, z, 1) })
export const ropeGeometry = () => thing(s => { for (const y of [82, 96, 110]) s.add(new THREE.TorusGeometry(30, 3.4, 6, 20), '#a8997c', 0, y, 0, HALF) })
export const postcardGeometry = () => thing(s => { s.box('#ffffff', 46, 32, 3, 0, 72, 6, 1).box('#ff8f9f', 40, 26, 4, 0, 72, 6, 1).ball('#c8283c', 7, 0, 74, 8, 1, 1, .4).box('#ffffff', 40, 8, 4.6, 0, 62, 6, 1) })

// --- Mission 2 --------------------------------------------------------------
export const hammerGeometry = () => thing(s => { s.box('#f0b52c', 24, 56, 24, 0, -8, 0, 5).box('#2a2c38', 28, 12, 28, 0, -34, 0, 3).tube('#2a2c38', 5, 5, 78, 0, 12, 0, HALF).tube('#c4ccd8', 3, 9, 74, 0, -76, 0) }, 1)
export const gateGeometry = () => thing(s => { s.box('#d8402f', 84, 96, 92, 0, 48, 0, 10).box('#f4ead0', 88, 12, 96, 0, 92, 0, 4).box('#2a2c38', 88, 14, 96, 0, 8, 0, 3).box('#17151d', 30, 24, 4, 0, 66, 47, 3).box('#8affb0', 16, 12, 5, 0, 66, 48, 2); for (let i = 0; i < 3; i++) s.tube('#c4ccd8', 5, 5, 54, -58, 52, -24 + i * 24, 0, 1.2) })
export const trolleyGeometry = () => thing(s => { s.box('#f0b52c', 296, 34, 130, 0, 50, 0, 6).box('#17151d', 300, 10, 134, 0, 34, 0, 3).box('#8a4a24', 230, 60, 110, 18, 92, 0, 4); for (let i = 0; i < 5; i++) s.ball('#6a5a50', 30, -60 + i * 40, 122, (i % 2) * 30 - 10, 1, .7, 1); for (let i = 0; i < 4; i++) s.box('#17151d', 26, 34, 133, -118 + i * 76, 50, 0, 0, 0, 0, .5); s.box('#d8402f', 30, 44, 96, -138, 88, 0, 5).ball('#fff6c8', 17, -154, 92, 0, .5); wheel(s, -90, 50, 24); wheel(s, 90, 50, 24); wheel(s, -90, -50, 24); wheel(s, 90, -50, 24) })
export const signalGeometry = () => thing(s => { s.box('#4c5468', 18, 700, 18, 14, 560, -10, 2).box('#17151d', 58, 118, 34, 0, 172, 0, 8).box('#f0b52c', 66, 10, 38, 0, 116, 0, 3).box('#f0b52c', 66, 10, 38, 0, 228, 0, 3).ball('#ff3b3b', 19, -6, 198, 17, 1, 1, .5).ball('#5a1a1a', 19, -6, 150, 17, 1, 1, .5) })
export const pipeGeometry = () => thing(s => { s.tube('#f0b52c', 17, 17, 260, 0, 46, 0, HALF).add(new THREE.TorusGeometry(19, 5, 6, 16), '#17151d', 0, 46, 60).add(new THREE.TorusGeometry(19, 5, 6, 16), '#17151d', 0, 46, -60).add(new THREE.TorusGeometry(19, 5, 6, 16), '#17151d', 0, 46, 124).tube('#4c5468', 8, 8, 46, 0, 22, 30).tube('#4c5468', 8, 8, 46, 0, 22, -30) })
export const pigeonGeometry = () => thing(s => { s.ball('#7a86a8', 24, 0, 24, 0, 1.35, .95, 1).ball('#5f9a8c', 15, 26, 38, 0, 1, 1, .95).ball('#7a86a8', 14, 36, 50, 0).box('#f0a030', 14, 6, 6, 52, 48, 0, 2).ball('#ff5a3c', 4.4, 41, 54, 10).ball('#ff5a3c', 4.4, 41, 54, -10).box('#4a5478', 34, 6, 24, -38, 26, 0, 2, 0, 0, .15) }, .0125)
export const wingGeometry = () => thing(s => { s.box('#98a4c4', 32, 5, 44, 0, 0, 24, 2).box('#4a5478', 22, 4, 30, -5, 0, 58, 2) }, .0125)
/** The digger, facing left. Its cutting head is a separate piece because it turns. */
export const diggerGeometry = () => thing(s => {
  s.add(new THREE.CylinderGeometry(178, 178, 190, 26), '#f0b52c', 20, 215, 0, 0, 0, HALF).add(new THREE.CylinderGeometry(184, 184, 26, 26), '#17151d', -66, 215, 0, 0, 0, HALF).add(new THREE.CylinderGeometry(184, 184, 26, 26), '#17151d', 92, 215, 0, 0, 0, HALF)
  s.box('#d8402f', 260, 190, 200, 210, 190, 0, 14).box('#f4ead0', 264, 26, 204, 210, 232, 0, 3).box('#2a2c38', 420, 44, 220, 130, 26, 0, 12); for (const x of [-20, 70, 160, 250]) s.add(new THREE.CylinderGeometry(30, 30, 224, 16), '#7a8296', x, 30, 0, HALF)
  s.box('#17151d', 90, 60, 206, 250, 316, 0, 8).box('#8fe4ff', 60, 38, 210, 244, 318, 0, 5).tube('#5a6070', 16, 16, 90, 160, 330, -50).tube('#5a6070', 16, 16, 70, 200, 320, 50)
})
export const cutterGeometry = () => thing(s => {
  s.add(new THREE.CylinderGeometry(205, 196, 40, 30), '#e8e4dc', 0, 0, 0, 0, 0, HALF).add(new THREE.TorusGeometry(202, 13, 8, 30), '#d8402f', -8, 0, 0, 0, HALF)
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s.box('#2a2c38', 22, 180, 40, -24, Math.cos(a) * 100, Math.sin(a) * 100, 4, a); for (const r of [70, 115, 160]) s.add(new THREE.ConeGeometry(14, 34, 7), '#f0b52c', -48, Math.cos(a) * r, Math.sin(a) * r, 0, 0, HALF) }
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; s.box('#8f98a8', 34, 30, 26, -12, Math.cos(a) * 208, Math.sin(a) * 208, 3, a) }
})
/** Drill bit of length 1 along -x. */
export const drillGeometry = () => { const g = thing(s => { s.add(new THREE.CylinderGeometry(20, 78, 100, 16), '#c4ccd8', -50, 0, 0, 0, 0, HALF); for (let i = 0; i < 7; i++) s.add(new THREE.TorusGeometry(76 - i * 8.5, 7, 6, 18), i % 2 ? '#d8402f' : '#2a2c38', -6 - i * 14, 0, 0, 0, HALF + .16) }); return g }
