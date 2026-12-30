/**
 * OPERACIÓN BAFLE · people. The crew are the 3D fighters of TEKNO K.O. in adult
 * proportions; the neighbours are built with the same pieces. Units inside a body are the
 * ones of cast3d.ts; everything is scaled to the street at the end.
 */
import * as THREE from 'three'
import { BONES, Body, SIZE, base, buildCast, type Bone, type FighterId, type Look, type Tail } from '../clash/cast3d'
import { inkMaterial } from '../clash/figure3d'
import { reach } from '../clash/rig3d'
import { STAR, STRUCK, danceAt, still } from './dances'
import { blowAt, sample, type Move } from './moves'

export type Who = FighterId | 'cosa' | 'vecino' | 'escoba' | 'senora' | 'presidente' | 'revisor' | 'tardon' | 'obrero' | 'portero' | 'abogada' | 'socorrista' | 'yogui' | 'paraguas'
type V = [number, number, number]
const SKIN = '#e3ae8b', HAIR = '#1b161b', WOOD = '#6b4a30', SASH = '#d8202c'
const M1 = new THREE.Matrix4()
const CONES: readonly (readonly ['tail0' | 'tail1', number, number])[] = [['tail0', 74, 28], ['tail1', 137, 21]]
const EVERYWHERE = new THREE.Sphere(new THREE.Vector3(), 1e6)
const HOOD = '#3a4058'
const NEIGHBOURS: Record<Exclude<Who, FighterId>, { look: Look; dress: (s: Body) => void }> = {
  // COSA, drawn from the owner's photo: cropped black hair, a beard down to the chest, a black T-shirt with its strip of
  // letter tiles, and the whole sound system on the back. Nobody else in the street has that outline.
  cosa: {
    look: { skin: SKIN, top: '#2b3350', topDark: '#3d476c', legs: '#46546f', shoe: '#efece4', sole: SASH, sleeve: 0, scale: 1.04, broad: 1.24, arm: 19, brow: HOOD, eyes: 'none' },
    dress: s => {
      s.on('hips').box('#a8895a', 62, 9, 45, 0, 14, 0, 3).box('#e8c25a', 12, 11, 4, 0, 14, 23, 2)
      // Hair cut short with an uneven fringe, faded at the sides.
      s.on('head').hair(HOOD, 33.5, 46, -4, .98).box(HOOD, 63, 26, 58, 0, 57, 0, 11).box(HOOD, 63, 20, 58, 0, 23, 0, 9)
      s.on('head', 0).box(HOOD, 64, 26, 34, 0, 40, -14, 6)
      // The beard: full at the jaw, then long and tapering, always in front of the chest.
      s.on('head').box(HAIR, 62, 27, 46, 0, 9, 7, 10).box(HAIR, 54, 30, 32, 0, -10, 18, 11).box(HAIR, 42, 28, 25, 0, -30, 24, 10).box(HAIR, 26, 20, 17, 0, -47, 27, 7)
      s.on('head', 0).box(HAIR, 36, 9, 9, 0, 21, 29, 4).box(HAIR, 9, 16, 8, -17, 15, 28, 3).box(HAIR, 9, 16, 8, 17, 15, 28, 3).box('#f4efe4', 20, 5, 6, 0, 13.5, 31, 2)
      for (const [x, y, h] of [[-13, -12, 26], [2, -18, 34], [14, -10, 24]]) s.box('#3d343c', 3, h, 3, x, y, 34 - Math.abs(y) * .02, 1, 0, 0, x * -.006)
      s.box(HOOD, 13, 15, 14, 0, 28, 30, 4)
      // As on the cover: the red band round the forehead, knotted behind, and a belt of cassettes across the chest.
      s.box(SASH, 67, 9, 66, 0, 50.5, -1, 5).box('#a3141d', 9, 13, 12, -34, 50, -8, 3)
      for (const x of [-13, 13]) s.box('#a86f5a', 18, 5, 4, x, 41, 27, 2).box('#f4efe4', 11, 5, 4, x, 37, 28.4, 2).box('#17110f', 5, 5, 4, x + 1, 37, 29.4, 1.5)
      // The print: a waving strip with two rows of tiles, a round face and a yellow stick.
      s.on('chest', 0)
      for (let i = 0; i < 7; i++) { const k = i / 6, x = -27 + k * 54, y = 70 - k * 60; s.box('#2a2320', 20, 7, 3, x, y, 23.4, 1, 0, 0, -.84).box(['#ffb03c', '#3fc7c0', '#f0ece2', '#ff6a3c'][i % 4], 14, 10, 5, x, y, 25.4, 1.4, 0, 0, -.84).box('#17161d', 7, 2.6, 2, x, y, 27.6, .6, 0, 0, -.84) }
      // The two ends of the band fly from a free bone.
      s.on('tail2').box(SASH, 34, 7, 2.4, -17, 2, 3, 1).box('#a3141d', 27, 6, 2.4, -14, -5, -3, 1, 0, 0, .16)
      // The bafle, on the back: its cones look at whoever is watching.
      s.on('chest').box(WOOD, 84, 150, 78, 0, 104, -66, 3).box('#3a271a', 90, 9, 84, 0, 176, -66, 1).box('#3a271a', 90, 9, 84, 0, 32, -66, 1)
      s.box('#16141b', 5, 130, 66, -42, 104, -66, 1)
      for (const [, y, r] of CONES) s.add(new THREE.TorusGeometry(r + 2, 4, 7, 22), '#d8d2c4', -45, y, -66, 0, Math.PI / 2)
      // Each cone hangs from a free bone: it beats with the music.
      for (const [bone, , r] of CONES) s.on(bone).add(new THREE.CylinderGeometry(r, r * .4, 10, 20), SASH, 0, 0, 0, 0, 0, Math.PI / 2).ball('#16141b', r * .38, -5, 0, 0, .6, 1, 1)
      s.on('chest')
      for (const x of [-29, 29]) s.box(SASH, 9, 84, 6, x, 44, 24, 2, 0, 0, x * .004).box(SASH, 9, 8, 66, x, 84, -6, 2)
      for (const side of ['L', 'R'] as const) s.on(`fore${side}`).tube(SASH, 13.5, 13, 13, 0, -31)
    },
  },
  vecino: {
    look: { skin: '#f0c19a', top: '#8fb0cf', topDark: '#6d8fb0', legs: '#8fb0cf', shoe: '#a0522d', sole: '#8a7a64', sleeve: 2, cuff: '#eef3f7', scale: 1, broad: .98, arm: 13, brow: '#4a3024' },
    dress: s => {
      s.on('chest', 0); for (const x of [-27, -13, 13, 27]) s.box('#eef3f7', 4, 74, 3, x, 42, 21.5, 1); for (const y of [30, 48, 66]) s.ball('#c4ccd6', 2.4, 0, y, 24)
      for (const side of ['L', 'R'] as const) s.on(`thigh${side}`, 0).box('#eef3f7', 4, 62, 4, 0, -34, 18, 1).on(`shin${side}`, 0).box('#eef3f7', 4, 48, 4, 0, -30, 14, 1)
      // Slept badly: thinning hair, stubble and a sleep mask pushed up.
      s.on('head').hair('#3a2c26', 31.5, 44, -7, .82).box('#ff5f9a', 62, 17, 17, 0, 56, 22, 6)
      s.on('head', 0).box('#6d5546', 44, 13, 40, 0, 4.5, 6, 6).box('#4a3024', 26, 7, 6, 0, 19, 29, 3).box('#8a5f58', 11, 3, 3, -12.5, 29, 27.5, 1).box('#8a5f58', 11, 3, 3, 12.5, 29, 27.5, 1)
    },
  },
  escoba: {
    look: { skin: '#e6ad82', top: '#b9b3a6', topDark: '#8d877a', legs: '#d9512c', shoe: '#23222a', sole: '#77727a', sleeve: 0, shorts: true, scale: 1, broad: 1.06, arm: 14, brow: '#2a1a14', mouth: 'grin' },
    dress: s => {
      s.on('chest').ball('#b9b3a6', 27, 0, 26, 10, 1.1, .9, .8).on('chest', 0).box('#7a7264', 22, 16, 3, 9, 38, 28, 3)
      s.on('hips', 0); s.box('#f2e6d0', 62, 8, 46, 0, -10, 0, 2)
      s.on('head').hair('#1f1a1c', 31, 43, -6, .8).on('head', 0).box('#1f1a1c', 46, 16, 40, 0, 5, 7, 7).box('#1f1a1c', 24, 6, 5, 0, 20, 28, 2)
    },
  },
  senora: {
    look: { skin: '#f3c7a6', top: '#d9869b', topDark: '#b0637a', legs: '#f3c7a6', shoe: '#ff7fae', sole: '#a08a8e', sleeve: 2, cuff: '#b9a4a4', scale: .88, broad: 1.24, arm: 14, brow: '#7a4a3a' },
    dress: s => {
      s.on('chest').box('#d9869b', 72, 34, 54, 0, 4, 0, 14).on('chest', 0).box('#b9a4a4', 9, 76, 4, -8, 48, 23, 2, 0, 0, .16).box('#8e3f58', 74, 8, 56, 0, 12, 0, 3)
      s.on('hips').box('#d9869b', 80, 40, 62, 0, -10, 0, 14).tube('#d9869b', 50, 38, 74, 0, -52, 0, 0, 0, 16).on('hips', 0).tube('#f6dbe2', 51, 51, 7, 0, -86, 0, 0, 0, 16).on('hips')
      s.on('head').hair('#8f8a90', 33, 46, -3, .9); const c = ['#5fc0b5', '#ffd05a', '#ff7fae']
      for (let i = 0; i < 9; i++) { const a = -1.2 + (i % 3) * 1.2, z = 16 - Math.floor(i / 3) * 20; s.add(new THREE.CylinderGeometry(9, 9, 22, 10), c[i % 3], Math.sin(a) * 27, 58 + Math.cos(a) * 20, z, Math.PI / 2, 0, 0) }
      s.on('head', 0); for (const x of [-13, 13]) s.ring('#2a2430', 11, 2.4, x, 37, 31)
    },
  },
  presidente: {
    look: { skin: '#eab894', top: '#2c313e', topDark: '#1e222c', legs: '#2c313e', shoe: '#1b1a21', sleeve: 2, cuff: '#ffffff', scale: 1.13, broad: 1.28, arm: 14.5, brow: '#8d8d96' },
    dress: s => {
      s.on('chest').ball('#ffffff', 41, 0, 20, 16, 1.02, .92, .95).box('#2c313e', 30, 80, 60, -31, 34, 6, 12, 0, .3).box('#2c313e', 30, 80, 60, 31, 34, 6, 12, 0, -.3).on('chest', 0).box('#ffffff', 22, 40, 4, 0, 66, 22, 2).box('#c8283c', 12, 60, 6, 0, 48, 50, 2, -.25)
      s.on('head').box('#b9b9c2', 64, 18, 40, 0, 30, -13, 8).on('head', 0).box('#b9b9c2', 30, 9, 7, 0, 19, 29, 3)
      for (const x of [-13.5, 13.5]) s.box('#22212a', 24, 3, 3, x, 46, 31, 1).box('#22212a', 24, 3, 3, x, 30, 31, 1)
    },
  },
  // --- Mission 2 ---
  revisor: {
    look: { skin: '#e8b690', top: '#2f4fa0', topDark: '#223a7a', legs: '#27407f', shoe: '#17151d', sleeve: 2, cuff: '#f0b52c', scale: 1, broad: 1.02, arm: 13.5, brow: '#e8e4dc' },
    dress: s => {
      s.on('chest', 0).box('#f0b52c', 6, 74, 4, 0, 42, 23, 1).box('#ffffff', 24, 16, 5, 0, 78, 20, 2).box('#d8402f', 9, 22, 6, 0, 66, 25, 1); for (const x of [-30, 30]) s.box('#f0b52c', 22, 6, 26, x, 78, 0, 2)
      // Peaked cap, white moustache and the ticket machine on the belly.
      s.on('head').tube('#2f4fa0', 31, 37, 20, 0, 60, -3).tube('#d8402f', 32, 32, 9, 0, 49, -3).box('#17151d', 46, 5, 24, 0, 46, 32, 3, .2).on('head', 0).ball('#f0b52c', 5, 0, 60, 33).box('#f4f0e8', 34, 9, 8, 0, 20, 30, 4)
      s.on('chest').box('#2a2c38', 42, 34, 20, 4, 12, 30, 5).box('#f4ead0', 22, 5, 16, 4, 30, 32, 1).on('chest', 0).box('#d8402f', 12, 8, 4, 12, 14, 41, 1).box('#8affb0', 12, 8, 4, -6, 14, 41, 1).box('#17151d', 6, 90, 4, -14, 48, 24, 1, 0, 0, -.5)
    },
  },
  tardon: {
    look: { skin: '#d99a72', top: '#f4f0e8', topDark: '#cfc8ba', legs: '#5a4a86', shoe: '#17151d', sleeve: 2, cuff: '#f4f0e8', scale: 1.08, broad: .84, arm: 12.5, brow: '#2a1a14' },
    dress: s => {
      // Tie over the shoulder, toast in the mouth, one shirt tail out and the briefcase that opens the way.
      s.on('chest', 0).box('#ff7a2a', 11, 30, 5, 0, 66, 23, 2).box('#ff7a2a', 14, 60, 5, 24, 84, 2, 2, 0, 0, -1.1).on('hips').box('#f4f0e8', 34, 26, 8, 14, -8, 24, 3)
      s.on('head').hair('#3a2418', 32, 45, -7, .84); for (const [x, y, t] of [[-20, 72, .5], [0, 78, 0], [20, 72, -.5]]) s.box('#3a2418', 11, 24, 12, x, y, -6, 4, 0, 0, t)
      s.box('#e0a050', 32, 26, 7, 4, 10, 38, 5).on('head', 0).box('#8a5a2a', 32, 5, 8, 4, 23, 38, 2)
      s.on('foreR').box('#8a4a24', 26, 62, 86, 0, -78, 0, 6).on('foreR', 0).box('#f0b52c', 28, 8, 12, 0, -62, 20, 1).box('#f0b52c', 28, 8, 12, 0, -62, -20, 1)
    },
  },
  obrero: {
    look: { skin: '#a8683f', top: '#ff8a1f', topDark: '#d96a10', legs: '#3a5a86', shoe: '#5a3a20', sole: '#2a1c12', sleeve: 0, scale: 1.03, broad: 1.38, arm: 16, brow: '#1c1210' },
    dress: s => {
      s.on('chest').box('#ff8a1f', 78, 74, 50, 0, 42, 0, 12).on('chest', 0); for (const y of [26, 50]) s.box('#d8ff5a', 81, 9, 53, 0, y, 0, 3); s.box('#2a2c38', 5, 72, 3, 0, 42, 26, 1)
      s.on('head').ball('#f8f4e4', 35, 0, 47, -3, 1, .84, 1).tube('#f8f4e4', 42, 40, 6, 0, 42, 2).box('#f8f4e4', 10, 12, 60, 0, 73, -3, 4).on('head', 0).box('#1c1210', 48, 18, 42, 0, 6, 6, 7); for (const x of [-32, 32]) s.ball('#d8402f', 12, x, 32, 0, .6, 1, 1)
      s.box('#2a2c38', 58, 13, 8, 0, 36, 28, 4).box('#8fe4ff', 48, 8, 9, 0, 36, 29, 3)
    },
  },
  // --- Mission 3 ---
  portero: {
    look: { skin: '#d9a07a', top: '#5a7f9e', topDark: '#41607a', legs: '#4a4038', shoe: '#1b1a21', sleeve: 1, cuff: '#5a7f9e', scale: 1, broad: 1.12, arm: 15, brow: '#5c5650' },
    dress: s => {
      // Long work coat, a belly that holds it open and a ring with the keys to everybody's door.
      s.on('chest').box('#5a7f9e', 74, 60, 50, 0, 34, 0, 12).ball('#e9e2d0', 31, 0, 18, 15, 1.05, .95, .8).box('#5a7f9e', 26, 78, 14, -29, 34, 24, 6).box('#5a7f9e', 26, 78, 14, 29, 34, 24, 6).on('chest', 0).box('#f4f0e8', 20, 12, 4, 26, 58, 32, 1).box('#c8283c', 14, 4, 5, 26, 58, 33, 0)
      s.on('hips').box('#5a7f9e', 78, 62, 58, 0, -26, -2, 10).box('#2a2118', 66, 9, 50, 0, 16, 0, 3).on('hips', 0).box('#4a4038', 24, 64, 62, 4, -30, 2, 4)
      s.on('hips').add(new THREE.TorusGeometry(11, 2.6, 6, 16), '#d8b45a', 38, -4, 26); for (const [x, a] of [[33, .3], [39, 0], [45, -.3]]) s.box('#e8cc7a', 5, 24, 4, x, -26, 27, 1, 0, 0, a)
      s.on('head').tube('#6d6250', 36, 38, 11, 0, 57, 2).ball('#6d6250', 35, 0, 58, -2, 1.04, .42, 1.06).box('#5a503f', 44, 5, 22, 0, 53, 34, 3, .15).on('head', 0).box('#6a635c', 38, 10, 9, 0, 19, 30, 4).box('#e8a08a', 14, 12, 10, 0, 29, 34, 5)
    },
  },
  abogada: {
    look: { skin: '#e9bd9c', top: '#5b2f52', topDark: '#42203c', legs: '#2a2430', shoe: '#c8283c', sleeve: 2, cuff: '#f4f0e8', scale: 1.04, broad: .92, arm: 11.5, brow: '#2a1a14' },
    dress: s => {
      s.on('chest', 0).box('#f4f0e8', 20, 52, 5, 0, 56, 21, 2).box('#5b2f52', 20, 74, 8, -21, 42, 21, 3, 0, 0, -.16).box('#5b2f52', 20, 74, 8, 21, 42, 21, 3, 0, 0, .16).ball('#d8b45a', 4, 0, 36, 27).on('hips').box('#5b2f52', 70, 34, 52, 0, -4, 0, 10)
      // Tight bun with a pen through it, narrow glasses and a folder under the arm.
      s.on('head').hair('#3a1f1a', 32.5, 46, -5, .92).ball('#3a1f1a', 17, 0, 78, -16).box('#f0b52c', 58, 4, 4, 0, 78, -16, 1, 0, 0, .35).on('head', 0); for (const x of [-13, 13]) s.box('#17151d', 23, 12, 3, x, 37, 31, 2).box('#cfe8f4', 17, 7, 4, x, 37, 31, 1)
      s.box('#b3202c', 18, 5, 5, 0, 13, 30, 2).on('foreR').box('#c8283c', 10, 54, 70, 0, -48, 4, 2).on('foreR', 0).box('#f4f0e8', 7, 50, 66, 6, -48, 6, 1)
    },
  },
  // --- Mission 4 ---
  socorrista: {
    look: { skin: '#c9814f', top: '#c9814f', topDark: '#b06d3f', legs: '#c9814f', shoe: '#f0b52c', sole: '#f4ead0', sleeve: 0, scale: 1.05, broad: 1.2, arm: 16.5, brow: '#e8c25a', mouth: 'grin' },
    dress: s => {
      s.on('chest').box('#d8402f', 56, 66, 46, 0, 32, 0, 14).on('chest', 0).box('#ffffff', 9, 28, 3, 0, 48, 25, 1).box('#ffffff', 28, 9, 3, 0, 48, 25, 1).on('hips').box('#d8402f', 74, 38, 56, 0, -8, 0, 12).on('hips', 0).box('#ffffff', 76, 5, 58, 0, 6, 0, 2)
      for (const side of ['L', 'R'] as const) s.on(`thigh${side}`).tube('#d8402f', 23, 25, 30, 0, -14)
      s.on('head').hair('#e8c25a', 33, 46, -6, .88); for (const [x, t] of [[-16, .4], [0, 0], [15, -.4]]) s.box('#e8c25a', 13, 18, 14, x, 70, 8, 5, 0, 0, t); s.on('head', 0).box('#17151d', 54, 13, 7, 0, 38, 29, 4).box('#ff7a2a', 48, 5, 8, 0, 36, 29.6, 2).box('#f4f8ff', 12, 5, 10, 0, 28, 31, 2)
      s.on('chest', 0).box('#17151d', 3, 40, 3, -9, 66, 26, 0, 0, 0, .3).box('#17151d', 3, 40, 3, 9, 66, 26, 0, 0, 0, -.3).box('#f0b52c', 13, 9, 8, 0, 42, 29, 3)
    },
  },
  yogui: {
    look: { skin: '#b97a52', top: '#f0e4cc', topDark: '#d4c4a4', legs: '#e89a3c', shoe: '#b97a52', sleeve: 0, scale: .96, broad: .94, arm: 11.5, brow: '#d8d4cc' },
    dress: s => {
      s.on('chest', 0).box('#e89a3c', 24, 92, 48, -10, 40, 0, 6, 0, 0, .5); for (let i = 0; i < 9; i++) { const a = -1.3 + i / 8 * 2.6; s.ball('#7a3a20', 5, Math.sin(a) * 25, 62 - Math.cos(a) * 24, 25) }
      s.on('hips').box('#e89a3c', 76, 34, 58, 0, -4, 0, 14)
      s.on('head').hair('#d8d4cc', 31, 43, -7, .8).ball('#d8d4cc', 15, 0, 80, -4).tube('#c8283c', 16, 16, 6, 0, 69, -4).box('#d8d4cc', 40, 34, 24, 0, -4, 14, 10).box('#d8d4cc', 24, 26, 16, 0, -26, 18, 8).on('head', 0).ball('#c8283c', 4, 0, 48, 31).box('#d8d4cc', 32, 8, 8, 0, 20, 29, 3)
    },
  },
  paraguas: {
    look: { skin: '#f0c6a4', top: '#e8b730', topDark: '#c49a20', legs: '#3f5f7a', shoe: '#c8283c', sleeve: 2, cuff: '#c49a20', scale: 1, broad: 1, arm: 13.5, brow: '#7a5a3a' },
    dress: s => {
      // Yellow mac and wellingtons on a cloudless morning.
      s.on('chest', 0); for (const y of [20, 42, 64]) s.ball('#7a5418', 3.4, 0, y, 25); s.box('#c49a20', 5, 80, 4, 0, 40, 23, 1).on('hips').box('#e8b730', 82, 52, 62, 0, -16, 0, 14)
      s.on('head').ball('#e8b730', 41, 0, 42, -7, 1, 1.04, .98).tube('#e8b730', 20, 40, 14, 0, 6, -4).on('head', 0).ball('#f0c6a4', 30, 0, 32, 9, 1, 1.02, .82).box('#7a5a3a', 34, 8, 6, 0, 53, 26, 3)
      for (const side of ['L', 'R'] as const) s.on(`shin${side}`).tube('#c8283c', 20, 18, 36, 0, -38)
    },
  },
}

export interface PoseIn {
  x: number; y: number; z: number; face: number; /** Distance walked, for the stride. */ stride: number; /** 0 still, 1 running. */ pace: number; ground: boolean; vy: number; crouch: number
  act: 'gun' | 'throw' | 'broom' | 'shield' | 'dance' | 'struck' | 'star' | 'tied' | 'cheer' | 'panic' | 'down' | 'walk' | 'drill' | 'lotus' | 'bat' | 'umbrella'; /** 0–1 through a blow or a throw. */ swing: number; aim: number; recoil: number; time: number; /** Beats of the music played. */ count?: number; style: number; flash: number; spin?: number; /** Size, for whoever flies off. */ size?: number; /** 0–1, beat of the music, and noise swallowed (0–4). */ beat?: number; load?: number; /** How hard the weapon kicks, 0–1, and a blow just taken, 0–1. */ force?: number; ouch?: number; /** Flattened to gather strength (below 1) or stretched on the way up. */ squash?: number
}
const INDEX = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<Bone, number>
const I = new THREE.Matrix4(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), out = new THREE.Matrix4(), grip4 = new THREE.Matrix4(), axe = new THREE.Matrix4()
/** Nobody in the building stands or walks alike: height of the hips, lean in degrees, length and height of the step. */
const STANCE: Partial<Record<Who, { hip: number; lean: number; step: number; lift: number }>> = {
  vecino: { hip: 129, lean: 14, step: .55, lift: .25 }, escoba: { hip: 119, lean: 22, step: 1.1, lift: 1 }, senora: { hip: 136, lean: -5, step: .45, lift: .3 }, revisor: { hip: 139, lean: -4, step: .6, lift: .4 }, tardon: { hip: 124, lean: 27, step: 1.3, lift: 1.35 }, obrero: { hip: 124, lean: 15, step: .7, lift: .5 }, presidente: { hip: 139, lean: -9, step: .7, lift: .5 },
  portero: { hip: 128, lean: -7, step: .6, lift: .3 }, abogada: { hip: 141, lean: 2, step: .8, lift: .5 }, socorrista: { hip: 134, lean: -6, step: 1, lift: .8 }, yogui: { hip: 131, lean: 0, step: .5, lift: .3 }, paraguas: { hip: 128, lean: 10, step: .9, lift: .9 },
}
/** How each one goes about, and the metres of a whole cycle: the foot that stands must not slide. The crew run with the weapon up. */
const GAIT: Partial<Record<Who, readonly [Move, number]>> = {
  vecino: ['sleepy', 1.35], escoba: ['dash', 2.6], senora: ['shuffle', 1.25], revisor: ['walk', 1.6], tardon: ['dash', 2.9], obrero: ['walk', 1.55], presidente: ['stroll', 1.75], portero: ['shuffle', 1.35], abogada: ['stroll', 1.8], socorrista: ['run', 2.8], paraguas: ['run', 2.5],
}
const RUN: readonly [Move, number] = ['rifle', 2.95], ARMS = 92, LEGS = 130.6
/** From the clip (forward, up, to its right) to the picture, where bodies run along x turned a little towards the camera. */
const facing = (f: number, u: number, side: number, turn: number, size: number): V => [(f * Math.cos(turn) - side * Math.sin(turn)) * size, u * size, (f * Math.sin(turn) + side * Math.cos(turn)) * size]
const LEG = .92, ARM = 1, HEAD = 1.04, HIP = 131, TALL = .0063, RAD = Math.PI / 180
const casts = new Map<Who, { geometry: THREE.BufferGeometry; tail: Tail; broad: number }>()
const castOf = (who: Who) => {
  let c = casts.get(who)
  if (!c) { if (who in NEIGHBOURS) { const n = NEIGHBOURS[who as keyof typeof NEIGHBOURS], s = new Body(); base(s, n.look); n.dress(s); c = { geometry: who === 'cosa' ? dyed(s.build(), OUTFITS.find(o => o.id === worn)!.dye) : s.build(), tail: 'none', broad: n.look.broad } } else c = buildCast(who as FighterId); casts.set(who, c) }
  return c
}
/** Clothes for COSA, won with seals: the same body in other colours. */
export type OutfitId = 'calle' | 'oro' | 'negro' | 'after'
export const OUTFITS: readonly { id: OutfitId; name: string; /** Seals it takes. */ needs: number; dye: Readonly<Record<string, string>> }[] = [
  { id: 'calle', name: 'DE CALLE', needs: 0, dye: {} },
  { id: 'oro', name: 'BAFLE DE ORO', needs: 3, dye: { [SASH]: '#e0a020', '#a3141d': '#8a5a10', [WOOD]: '#8a6420', '#3a271a': '#5a3c10' } },
  { id: 'negro', name: 'TODO DE NEGRO', needs: 6, dye: { [HOOD]: '#1a1a22', '#2b3350': '#191920', '#3d476c': '#26262f', '#46546f': '#23232c', [SASH]: '#e8e4da', '#a3141d': '#9a968c' } },
  { id: 'after', name: 'DE AFTER', needs: 9, dye: { [HOOD]: '#5a2f9a', '#2b3350': '#d23a86', '#3d476c': '#ea5a9e', '#46546f': '#3a2f7a', [SASH]: '#19d8c0', '#a3141d': '#0f8f80' } },
]
let worn: OutfitId = 'calle'
export function wear(id: OutfitId) { if (id === worn) return; worn = id; casts.get('cosa')?.geometry.dispose(); casts.delete('cosa') }
const dyed = (g: THREE.BufferGeometry, dye: Readonly<Record<string, string>>) => {
  const c = g.attributes.color, pairs = Object.entries(dye).map(([a, b]) => [new THREE.Color(a), new THREE.Color(b)] as const)
  for (let i = 0; i < c.count; i++) for (const [a, b] of pairs) if (Math.abs(c.getX(i) - a.r) + Math.abs(c.getY(i) - a.g) + Math.abs(c.getZ(i) - a.b) < .01) { c.setXYZ(i, b.r, b.g, b.b); break }
  return g
}
export const castReady = (who: Who) => casts.has(who)
/** Bodies are shared between games: closing a mission frees the graphics card but keeps the shapes, so OTRA VEZ starts at once. */
export function releaseCasts() { for (const c of casts.values()) c.geometry.dispose() }
/** Leaving the game lets go of them. */
export function forgetCasts() { releaseCasts(); casts.clear() }

export class Person {
  readonly group = new THREE.Group()
  private skeleton: THREE.Skeleton
  private root = new THREE.Matrix4()
  private toon: THREE.MeshToonMaterial
  private meshes: THREE.SkinnedMesh[]
  private cast: ReturnType<typeof castOf>
  private blend = { crouch: 0, lean: 0, air: 0, sink: 0, fell: 0, blow: 0, band: 0 }
  private hands: [V, V] | null = null
  /** Where the cones of the loudspeaker on the back are in the street, for whoever wants to light them. */
  readonly cones: THREE.Matrix4[] = []
  private clip: number[] = []
  private act: number[] = []
  private figure: number[] | null = null
  private steps_: number[] = []
  constructor(readonly who: Who, private steps: THREE.Texture, private ink: THREE.Material, shadow: boolean) {
    this.cast = castOf(who); this.skeleton = new THREE.Skeleton(BONES.map(() => new THREE.Bone())); this.skeleton.update = () => {}; this.skeleton.computeBoneTexture()
    this.toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: this.steps })
    // Rim of street light: sodium on one side, cold sky on the other. It lifts dark clothes off a dark street.
    this.toon.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float edge = smoothstep(.55, .85, 1. - abs(normal.z));
outgoingLight += (vec3(.32, .5, .8) * .35 * smoothstep(.1, .6, -normal.x) + vec3(1., .5, .2) * smoothstep(.1, .6, normal.x) + vec3(.13, .14, .19) * smoothstep(.3, .8, normal.y)) * edge * ${who === 'cosa' ? '2.1' : '1.05'};
#include <opaque_fragment>`) }; this.toon.customProgramCacheKey = () => `bafle-person3${who === 'cosa'}`
    this.meshes = [this.ink, this.toon].map(m => { const mesh = new THREE.SkinnedMesh(this.cast.geometry, m); mesh.bind(this.skeleton, I); mesh.frustumCulled = false; mesh.boundingSphere = EVERYWHERE; this.group.add(mesh); return mesh })
    this.meshes[1].castShadow = shadow
  }
  private set(bone: Bone, m: THREE.Matrix4) { out.multiplyMatrices(this.root, m).toArray(this.skeleton.boneMatrices!, INDEX[bone] * 16) }
  private limb(bone: Bone, from: V, to: V, front: V, wide: number, long: number) {
    v2.set(from[0] - to[0], from[1] - to[1], from[2] - to[2]).normalize(); v3.set(...front).addScaledVector(v2, -v2.dot(v1.set(...front))).normalize(); v1.crossVectors(v2, v3)
    this.set(bone, new THREE.Matrix4().makeBasis(v1, v2, v3).scale(new THREE.Vector3(wide, long, wide)).setPosition(...from))
  }
  /** Poses the body and returns where a held object goes (hands), as a matrix in the street. */
  pose(p: PoseIn, dt: number): THREE.Matrix4 {
    const b = this.blend, own = STANCE[this.who], k = 1 - Math.exp(-18 * dt), air = p.ground ? 0 : 1, dance = p.act === 'dance' || p.act === 'struck' || p.act === 'star'
    b.crouch += (p.crouch - b.crouch) * k; b.air += (air - b.air) * k; b.lean += ((own ? own.lean + (p.pace > .1 ? 4 : 0) : p.pace > .1 && p.act !== 'dance' ? 7 : 3) - b.lean) * k
    // Weight: whoever lands bends the knees as much as the fall was long.
    if (p.ground && b.fell < -4) b.sink = Math.min(1, -b.fell / 14); b.fell = p.ground ? 0 : p.vy; b.sink *= Math.exp(-13 * dt)
    // A blow is given with the whole trunk: back while it is announced, forward when it lands.
    const winding = p.swing > 0 && p.act !== 'bat' && p.act !== 'gun' && p.act !== 'lotus' ? p.swing < .75 ? -1 : 1 : 0; b.blow += (winding - b.blow) * (1 - Math.exp(-(winding > 0 ? 34 : 12) * dt))
    const kick = p.recoil * (p.force ?? .3), ouch = p.ouch ?? 0
    // Whole movements recorded by an animator: the way of walking, and on top of it the blow, the pain or the party.
    const [gait, cycle] = GAIT[this.who] ?? RUN, s = p.stride / cycle * Math.PI * 2, go = sample(gait, p.stride / cycle, this.clip), hurls = p.swing > 0 && (p.act === 'walk' || p.act === 'throw' || p.act === 'gun')
    const over: Move | null = ouch > 0 && !dance && !['lotus', 'tied', 'cheer', 'down'].includes(p.act) ? 'hit' : hurls ? 'throw' : p.act === 'cheer' ? 'cheer' : p.act === 'bat' ? 'swing' : null
    const act = over && sample(over, over === 'hit' ? 1 - ouch : over === 'cheer' ? p.time / 1.67 + p.style : blowAt(over, p.swing, over === 'swing' ? .4 : .75), this.act)
    const run = Math.min(1, p.pace) * (1 - b.air), beat = (p.count ?? p.time * 2.3) * Math.PI + p.style
    const lotus = p.act === 'lotus', sit = p.act === 'tied' || lotus, idle = Math.sin(p.time * 3.2 + p.style) * 1.6 * (1 - run)
    let hy = (own?.hip ?? HIP) - b.crouch * 86 + idle + (go[0] - .89) * LEGS * .55 * run - (sit ? 60 : 0) + b.air * 5 - b.sink * 30, hx = -b.crouch * 14 + b.blow * 13 - kick * 10 - ouch * 12
    // A blow, a dance and the way out are whole-body poses: each one melts fast into the next.
    const step = p.act === 'dance' ? danceAt(p.style, p.count ?? p.time * 2.3, this.steps_) : null, goal = step?.row ?? (p.act === 'struck' ? still(STRUCK) : p.act === 'star' ? still(STAR) : null)
    if (!goal) this.figure = null; else if (!this.figure) this.figure = [...goal]; else { const e = 1 - Math.exp(-(p.act === 'struck' ? 90 : 38) * dt); goal.forEach((v, i) => { this.figure![i] += (v - this.figure![i]) * e }) }
    const fig = this.figure; if (fig) { hx = fig[0]; hy = Math.min(own?.hip ?? HIP, HIP) - fig[1] }
    if (act && over !== 'cheer') hx += act[1] * 60; if (over === 'cheer') hy += (act![0] - .9) * 90
    // Feet: run cycle on the ground, tucked in the air, one knee down when crouching.
    const foot = (o: number): V => {
      const j = 11 + o * 4, rest: V = [o ? -21 : 21, 0, o ? 17 : -17], step: V = [go[j] * LEGS * .92, Math.max(0, go[j + 1]) * LEGS, (o ? 14 : -14) + go[j + 2] * 20]
      const f: V = [0, 1, 2].map(i => rest[i] + (step[i] - rest[i]) * run) as V, up = p.vy > 0 ? 1 : .55
      f[0] += (o ? -26 : 34) * b.air * up; f[1] += (o ? 34 : 76) * b.air * up; f[0] += (o ? -34 : 30) * b.crouch
      if (fig) return [fig[11 + o * 3], fig[12 + o * 3], fig[13 + o * 3]]; if (lotus) return [o ? 34 : 10, 44, o ? -26 : 28]; if (sit) return [64, 0, o ? 15 : -15]
      return f
    }
    if (p.act === 'down') hy = 26
    const spin = p.spin ?? 0, big = TALL * (p.size ?? 1)
    const flat = p.squash ?? 1, fat = big / Math.sqrt(flat)
    this.root.makeScale(p.face * fat, big * flat, fat).setPosition(p.x, p.y, p.z); if (step?.whirl) this.root.multiply(M1.makeRotationY(step.whirl * Math.PI * 2))
    if (spin) this.root.multiply(new THREE.Matrix4().makeTranslation(0, 130, 0)).multiply(new THREE.Matrix4().makeRotationZ(spin)).multiply(new THREE.Matrix4().makeTranslation(0, -130, 0))
    if (p.act === 'down') this.root.multiply(new THREE.Matrix4().makeRotationZ(1.35)).multiply(new THREE.Matrix4().makeTranslation(20, 0, 0))
    for (const m of this.meshes) m.scale.x = p.face
    const yaw = fig ? fig[3] * RAD : (p.act === 'cheer' ? 12 + Math.sin(beat / 2) * 26 : sit ? 34 : p.act === 'walk' ? 44 : 56) * RAD + go[3] * .7 * run + (act && over !== 'cheer' ? act[3] * .55 : 0), lean = fig ? fig[2] * RAD : -((go[2] * 32 * run) + (act ? act[2] * 34 : 0) + b.lean + b.crouch * 22 + b.blow * 18 - kick * 9 - ouch * 26 + b.sink * 9) * RAD
    const chest = new THREE.Matrix4().makeRotationZ(lean).multiply(new THREE.Matrix4().makeRotationY(yaw)).scale(new THREE.Vector3(.96, .95, .96)).setPosition(hx, hy + 8, 0)
    this.set('chest', chest); this.set('hips', new THREE.Matrix4().makeRotationZ(lean * .3).multiply(new THREE.Matrix4().makeRotationY(yaw * .8)).scale(new THREE.Vector3(.97, 1, .97)).setPosition(hx, hy, 0))
    const neck = new THREE.Vector3(0, SIZE.neck, 0).applyMatrix4(chest), look = p.act === 'gun' ? p.aim : 0
    const head = new THREE.Matrix4().makeRotationZ(fig ? fig[4] * RAD : lean * .3 + look * .32 - go[4] * .35 * run - (act ? act[4] * .5 : 0)).multiply(new THREE.Matrix4().makeRotationY(yaw * (dance ? .6 : .86))).scale(new THREE.Vector3(HEAD, HEAD * (1 + p.recoil * .03), HEAD)).setPosition(neck.x + 2, neck.y - 3, 0)
    this.set('head', head)
    const blink = (p.time + p.style) % 3.1 < .12 || p.act === 'dance' || p.act === 'star' || p.flash >= 1 && !dance ? .2 : p.act === 'struck' ? 1.6 : 1, shout = ouch > 0 || p.act === 'panic' || p.act === 'cheer' || dance ? 2.6 : p.recoil > .5 ? 1.7 : 1
    this.set('eyes', new THREE.Matrix4().multiplyMatrices(head, new THREE.Matrix4().makeScale(1, blink, 1).setPosition(0, 36.5, 27))); this.set('mouth', new THREE.Matrix4().multiplyMatrices(head, new THREE.Matrix4().makeScale(1, shout, 1).setPosition(0, 12.5, 28.6)))
    for (const side of [-1, 1]) this.set(side < 0 ? 'browL' : 'browR', new THREE.Matrix4().multiplyMatrices(head, new THREE.Matrix4().setPosition(side * 13, 47.5, 27)))

    // Hands: on the weapon, or doing whatever the act says.
    const sy = hy + 60, ca = Math.cos(p.aim), sa = Math.sin(p.aim), up = Math.max(0, sa), grip: V = [hx + 14 + ca * (26 - p.recoil * 11) + up * 30, sy + sa * (28 - p.recoil * 9) - 6 * ca - up * 16, 24]
    let a: V = [grip[0] + ca * 24, grip[1] + sa * 24 - 4, 10], c: V = [grip[0] - ca * 6, grip[1] - sa * 6 - 8, 34]
    const w = Math.sin(s) * 34 * run
    const swinging = p.act === 'walk' || p.act === 'throw' || over === 'hit' || over === 'cheer'
    // The lady waits with her fists on her hips; the president lectures with one finger up.
    if (this.who === 'senora' && !p.swing && p.act === 'walk') { a = [22, hy + 22, -48]; c = [-6, hy + 22, 58] }
    else if (swinging || p.act === 'gun' && p.swing > 0) {
      // Arms of the clip, hung from this body's own shoulders. The hero only lets go of the weapon with one hand.
      const from = act ?? go, still = act ? 1 : run, hang = [[.1, -.86, -.3], [.02, -.86, .3]]
      const at = (o: 0 | 1): V => { const v = [0, 1, 2].map(i => hang[o][i] + (from[5 + o * 3 + i] - hang[o][i]) * still), d = facing(v[0], v[1], v[2], .55, ARMS), q = v1.set((o ? -1 : 1) * SIZE.shoulderX * this.cast.broad, SIZE.shoulderY - 4, 0).applyMatrix4(chest); return [q.x + d[0], q.y + d[1], q.z + d[2]] }
      if (swinging) a = at(0); c = at(1)
    }
    else if (p.act === 'drill') { const q = p.swing > 0 && p.swing < .75 ? Math.sin(p.time * 70) * 5 : 0; a = [70, hy + 32 + q, -16]; c = [66, hy + 32 + q, 36] }
    else if (p.act === 'broom') { const t = p.swing, up = t > 0 ? (t < .7 ? 1 : -1) : 0; a = up < 0 ? [68, hy + 44, 4] : [38 - up * 40, hy + 34 + up * 52, 4]; c = up < 0 ? [22, hy + 40, 34] : [6 - up * 22, hy + 16 + up * 78, 34] }
    else if (lotus) { const up = p.swing > 0 ? 1 : 0; a = up ? [18, hy + 122, -30] : [44, hy + 8, -44]; c = up ? [14, hy + 122, 30] : [30, hy + 8, 50] }
    else if (p.act === 'umbrella') { a = [22, hy + 124, 0]; c = [18, hy + 112, 14] }
    else if (p.act === 'shield') { const push = p.swing > .7 ? 26 : p.swing > 0 ? -10 : 0; a = [46 + push, hy + 34, -6]; c = p.swing > 0 ? [42 + push, hy + 22, 30] : [66, hy + 122 + Math.sin(p.time * 9) * 7, 40] }
    else if (fig) { a = [hx + fig[5], hy + fig[6], fig[7]]; c = [hx + fig[8], hy + fig[9], fig[10]] }
    else if (p.act === 'panic') { a = [30, hy + 132 + w * .3, -34]; c = [-10, hy + 132 - w * .3, 44] }
    else if (sit) { a = [-18, hy + 10, -16]; c = [-20, hy + 10, 18] }
    else if (p.act === 'down') { a = [30, 120, -40]; c = [-30, 110, 40] }
    // The bat: both hands go from behind the ear, through the ball, to over the shoulder.
    const cut = p.act === 'bat' ? 1 - (1 - p.swing) ** 2.2 : 0, turn = 2.5 - cut * 4.1
    if (p.act === 'bat') { const q: V = [hx + 12 + Math.sin(cut * Math.PI) * 44, sy + 22 - cut * 12, 34 - cut * 30]; a = [q[0] + Math.cos(turn) * 12, q[1] + Math.sin(turn) * 12, q[2]]; c = q }
    // Arms take a moment to arrive: anticipation is what makes a blow readable.
    if (own) { if (this.hands) { const e = 1 - Math.exp(-(dance ? 60 : p.act === 'broom' && p.swing > .7 ? 40 : 20) * dt); a = this.hands[0].map((q, i) => q + (a[i] - q) * e) as V; c = this.hands[1].map((q, i) => q + (c[i] - q) * e) as V } this.hands = [a, c] }
    for (const side of ['L', 'R'] as const) {
      const lead = side === 'L', from = new THREE.Vector3((lead ? 1 : -1) * SIZE.shoulderX * this.cast.broad, SIZE.shoulderY - 4, 0).applyMatrix4(chest).toArray() as V, arm = reach(from, lead ? a : c, SIZE.arm * ARM, SIZE.fore * ARM, fig ? [lead ? .8 : -.8, -1, .1] : [-.4, -1, lead ? -.4 : .6])
      this.limb(`arm${side}`, from, arm.joint, [.6, .2, .8], 1, ARM); this.limb(`fore${side}`, arm.joint, arm.end, [.35, .5, .8], 1.12, ARM)
      // Facing the camera the legs open sideways, with the knees out.
      const out_ = lead ? 1 : -1, ahead: V = fig ? [Math.sin(yaw) + out_ * .75, .1, Math.cos(yaw)] : [1, .1, lead ? .1 : .4], front: V = fig ? ahead : [1, .2, .35]
      const hip: V = fig ? [hx + Math.cos(yaw) * 15 * out_, hy - 6, -Math.sin(yaw) * 15 * out_] : [hx + (lead ? 5 : -5), hy - 6, lead ? -15 : 15], f = foot(lead ? 0 : 1); f[1] += SIZE.ankle
      const leg = reach(hip, f, SIZE.thigh * LEG, SIZE.shin * LEG, ahead), toes = run * Math.max(-.5, Math.min(1.1, go[lead ? 14 : 18])) * .75 + b.air * .5
      this.limb(`thigh${side}`, hip, leg.joint, front, .96, LEG); this.limb(`shin${side}`, leg.joint, leg.end, front, .96, LEG)
      this.set(`foot${side}`, new THREE.Matrix4().makeRotationZ(-toes).multiply(new THREE.Matrix4().makeRotationY(fig ? yaw + out_ * .5 : 68 * RAD)).scale(new THREE.Vector3(1.05, 1, 1.05)).setPosition(...leg.end))
    }
    if (this.who === 'tomyhawk') { // Tomás's axe hangs from his rear fist.
      const m = this.skeleton.boneMatrices!
      axe.fromArray(m, INDEX.foreR * 16).multiply(grip4.makeTranslation(0, -SIZE.fore - 6, 0)).toArray(m, INDEX.item * 16)
    }
    if (this.cast.tail !== 'none') {
      const cape = this.cast.tail === 'cape', size = SIZE.tail * .9; let from = new THREE.Vector3(0, cape ? 78 : 50, cape ? -25 : -30).applyMatrix4(cape ? chest : head).toArray() as V
      for (let i = 0; i < 3; i++) { const t = Math.max(-.4, Math.min(1.5, .22 + run * .75 + i * .06 - p.vy * .05 + Math.sin(p.time * 5 - i) * .07)), to: V = [from[0] - Math.sin(t) * size, from[1] - Math.cos(t) * size, from[2] - Math.sin(t) * 7]; this.limb(`tail${i as 0 | 1 | 2}`, from, to, [1, .01, .45], .9, .9); from = to }
    }
    if (this.who === 'cosa') for (const [i, [bone, y, r]] of CONES.entries()) { const pump = 1 + (p.beat ?? 0) * (.1 + (p.load ?? 0) * .07), at = new THREE.Matrix4().multiplyMatrices(chest, new THREE.Matrix4().makeScale(1 + (p.beat ?? 0) * .8, pump, pump).setPosition(-46 - (p.beat ?? 0) * (r / 5), y, -66)); this.set(bone, at); (this.cones[i] ??= new THREE.Matrix4()).multiplyMatrices(this.root, at).multiply(M1.makeScale(12, r * .86, r * .86).setPosition(-5, 0, 0)) }
    // The ends of the band: down when standing, flat when running, up when falling.
    if (this.who === 'cosa') { const goal = 1.15 - run * 1.05 + (p.ground ? 0 : p.vy > 0 ? .5 : -.7) + Math.sin(p.time * 11) * .12 * (run + .3); b.band += (goal - b.band) * (1 - Math.exp(-12 * dt)); const knot = v1.set(-35, 51, -8).applyMatrix4(head); this.set('tail2', new THREE.Matrix4().makeRotationZ(b.band).setPosition(knot.x, knot.y, knot.z + 5)) }
    this.skeleton.boneTexture!.needsUpdate = true
    if (p.flash > 1) this.toon.emissive.setRGB(.9, .04, .06); else this.toon.emissive.setScalar(p.flash > 0 ? p.flash * .5 : 0)
    // Where the prop goes: the gun turns with the aim, the broom with the blow.
    const held = new THREE.Matrix4()
    if (p.act === 'broom') held.makeRotationZ(p.swing > .7 ? -1.6 : p.swing > 0 ? .8 : -1).setPosition((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 24)
    else if (p.act === 'bat') held.makeRotationZ(turn).setPosition(...c)
    else if (p.act === 'umbrella') held.setPosition(a[0], a[1], 6)
    else if (p.act === 'drill') held.makeScale(1.35, 1.35, 1.35).setPosition(74, a[1] - 6, 10)
    else if (p.act === 'shield') held.makeRotationY(.95).setPosition(a[0] + 12, a[1] - 2, 16)
    else if (own) held.setPosition(...c)
    else held.makeRotationZ(p.aim).setPosition(...grip)
    return held.premultiply(this.root)
  }
  dispose() { this.group.removeFromParent(); this.skeleton.dispose(); this.toon.dispose() }
}
export const crowdInk = (size: number) => { const m = inkMaterial(size); m.transparent = false; return m }
