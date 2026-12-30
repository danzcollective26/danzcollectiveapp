/**
 * TEKNO K.O. — the fighters in 3D outside the fight: the pair of the menu, and the champion of an
 * ending in one of the three places. Without a GPU it paints a still instead of moving.
 */
import * as THREE from 'three'
import { createClash } from './engine'
import { FIGHTERS } from './fighters'
import { Figure, softwareGl, toonSteps, type FigureLight } from './figure3d'
import type { Wear } from './club'
import type { FighterId } from './cast3d'
import { fighterMotion } from './motion'
import type { ClashStageName } from './scenery'
import { hex } from './show'
import { buildVenue, type Venue } from './venue3d'

export interface PodiumOptions { fighters: FighterId[]; pose: 'guard' | 'win'; place?: ClashStageName; reduced: boolean; /** One picture of this many pixels, off the page, instead of a moving one that fills its parent. */ size?: [number, number]; wear?: Wear | null }
/** Null when the browser cannot do WebGL. */
export function createPodium(parent: HTMLElement, { fighters, pose, place, reduced, size, wear }: PodiumOptions): { destroy(): void; /** Paint and hand over the canvas: read it at once. */ picture(): HTMLCanvasElement } | null {
  let renderer: THREE.WebGLRenderer
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: !place }) } catch { return null }
  const software = softwareGl(renderer), still = software || reduced || Boolean(size), el = renderer.domElement
  Object.assign(el.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' }); el.dataset.podium = pose; parent.append(el)
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 60, 3200), venue: Venue | null = place ? buildVenue(place) : null
  const light: FigureLight = { left: venue?.mood.left ?? 0xff4f8b, right: venue?.mood.right ?? 0x4ab8ff, steps: toonSteps() }
  scene.add(new THREE.HemisphereLight(venue?.mood.sky ?? 0xffffff, venue?.mood.soil ?? 0x5a4468, venue?.mood.ambient ?? 1.5))
  const sun = new THREE.DirectionalLight(venue?.mood.key ?? 0xfff0dd, venue?.mood.keyPower ?? 2.1); sun.position.set(-260, 760, 620); scene.add(sun)
  if (venue) { scene.background = new THREE.Color(venue.mood.back); scene.fog = new THREE.Fog(venue.mood.back, 1460, 2980); scene.add(venue.group) }
  const actors = fighters.map((id, i) => {
    const f = createClash({ p1: id, p2: id, training: true }).fighters[i ? 1 : 0]; f.state = pose === 'win' ? 'win' : 'idle'
    return { f, x: 0, figure: new Figure(scene, id, i ? 1 : 0, light, hex(FIGHTERS[id].color), false, false, i ? null : wear) }
  })
  // Confetti for the champion: flat squares falling and turning, wrapped in height.
  const flakes = pose === 'win' ? new THREE.InstancedMesh(new THREE.PlaneGeometry(9, 13), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), 90) : null, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3()
  if (flakes) { const c = ['#ff2f6d', '#ffd23f', '#34e7f4', '#f7f3ea', '#8b5cff'].map(v => new THREE.Color(v)); for (let i = 0; i < flakes.count; i++) flakes.setColorAt(i, c[i % c.length]); flakes.frustumCulled = false; flakes.renderOrder = 20; scene.add(flakes) }

  let running = 0, disposed = false, seen = true, last = 0, clock = 0
  const draw = (k: number) => {
    clock += k
    actors.forEach(({ f, figure, x }, i) => { f.frame += k; figure.pose(f, fighterMotion(f, clock, reduced), x, 0, k, 10 + i, false, reduced, clock) })
    venue?.update({ time: clock / 60, pulse: reduced ? 0 : Math.max(0, 1 - clock % 30 / 12), beat: Math.floor(clock / 30), reduced })
    if (flakes) for (let i = 0; i < flakes.count; i++) {
      const s = i * 12.9898, y = 620 - (clock * (1.5 + i % 5 * 0.35) + i * 71) % 640
      at.set((Math.sin(s) * 43758 % 1) * 420 + Math.sin(clock / 40 + i) * 14, y, 40 + i * 53 % 260); flakes.setMatrixAt(i, m.compose(at, q.setFromEuler(e.set(clock / 14 + i, clock / 23 + i, i)), one)); flakes.instanceMatrix.needsUpdate = true
    }
    if (venue) { const a = still ? 0.16 : 0.1 + Math.sin(clock / 260) * 0.2; camera.position.set(Math.sin(a) * camera.userData.far, 190, Math.cos(a) * camera.userData.far); camera.lookAt(camera.userData.aim, camera.userData.high, 0) }
    renderer.render(scene, camera)
  }
  const fit = () => {
    const [w, h] = size ?? [Math.max(1, parent.clientWidth), Math.max(1, parent.clientHeight)], wide = w / h
    renderer.setPixelRatio(software || size ? 1 : Math.min(1.5, window.devicePixelRatio || 1)); renderer.setSize(w, h, false); camera.aspect = wide
    // Menu: the pair fills the height, one in each half. Ending: the champion leaves room for the text.
    const tall = size ? 700 : venue ? (wide > 1 ? 470 : 640) : Math.max(365, (actors.length > 1 ? 420 : 215) / wide), far = tall / 2 / Math.tan(camera.fov * Math.PI / 360)
    camera.userData.far = far; camera.userData.high = size ? 136 : wide > 1 ? 172 : 62; camera.userData.aim = venue && wide > 1 ? tall * wide * 0.2 : 0
    camera.position.set(0, venue ? 190 : tall / 2 - 14, far); camera.lookAt(0, venue ? 172 : tall / 2 - 14, 0)
    actors.forEach((a, i) => { a.x = actors.length > 1 ? (i ? 1 : -1) * Math.min(wide > 4 ? 330 : 170, tall * wide / 4) : 0 })
    camera.updateProjectionMatrix(); draw(0)
  }
  const loop = (now: number) => {
    if (disposed) return
    running = requestAnimationFrame(loop)
    // Thirty pictures a second are enough to breathe, and none while the list is scrolled away.
    if (now - last < 30) return
    const k = Math.max(0, Math.min(3, (now - last) / (1000 / 60))); last = now
    if (!document.hidden && seen) draw(k)
  }
  // The pose is already reached on the first picture.
  for (let i = 0; i < 40; i++) actors.forEach(({ f, figure }) => { f.frame = i; figure.pose(f, fighterMotion(f, i, reduced), 0, 0, 1, 10, false, reduced, 40) })
  const observer = new ResizeObserver(() => { if (!disposed) fit() }); observer.observe(parent); fit()
  const sight = new IntersectionObserver(list => { seen = list[list.length - 1].isIntersecting }); sight.observe(parent)
  if (!still) { last = performance.now(); running = requestAnimationFrame(loop) }
  return {
    picture() { draw(0); return el },
    destroy() {
      disposed = true; cancelAnimationFrame(running); observer.disconnect(); sight.disconnect(); for (const a of actors) a.figure.dispose(); venue?.dispose(); light.steps.dispose()
      if (flakes) { flakes.geometry.dispose(); (flakes.material as THREE.Material).dispose(); flakes.dispose() }
      renderer.dispose(); renderer.forceContextLoss(); el.remove()
    },
  }
}
