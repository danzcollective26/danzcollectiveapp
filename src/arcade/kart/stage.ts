import * as THREE from 'three'
import { danceFloor } from './look3d'

/** Small lit set for the garage turntable and the podium: the race's flat colours and club floor, outside the race. */
export function createStage(parent: HTMLElement, neon: string, second: string, radius: number) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%'; parent.appendChild(renderer.domElement)
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 2, 1, 1000)
  scene.add(new THREE.HemisphereLight('#cfc4ff', '#4a2a7a', 1.75))
  const key = new THREE.DirectionalLight('#ffe9d6', 1.7); key.position.set(60, 120, 90); scene.add(key)
  const tiles = danceFloor('#3b2768', neon, second); for (const t of [tiles.map, tiles.glow]) t.repeat.set(radius / 40, radius / 40)
  const floor = new THREE.Mesh(new THREE.CircleGeometry(radius, 56), new THREE.MeshBasicMaterial({ map: tiles.map })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.4; scene.add(floor)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 1, 6, 72), new THREE.MeshBasicMaterial({ color: neon })); ring.rotation.x = -Math.PI / 2; scene.add(ring)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let frame = 0, alive = true, update: (now: number) => void = () => undefined, frameView: (aspect: number) => void = () => undefined
  const render = (now: number) => { if (!alive) return; update(now); renderer.render(scene, camera) }
  const loop = (now: number) => { render(now); if (alive) frame = requestAnimationFrame(loop) }
  const resize = () => { const r = parent.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return; renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; frameView(camera.aspect); camera.updateProjectionMatrix(); render(0) }
  const observer = new ResizeObserver(resize)
  return {
    scene, camera, reduced,
    /** `view` places the camera for the current shape; `tick` moves the set. With reduced motion only still frames are drawn. */
    start(view: (aspect: number) => void, tick: (now: number) => void) { frameView = view; update = tick; observer.observe(parent); resize(); if (!reduced) frame = requestAnimationFrame(loop) },
    redraw() { render(0) },
    destroy() {
      alive = false; cancelAnimationFrame(frame); observer.disconnect(); tiles.map.dispose(); tiles.glow.dispose()
      scene.traverse(o => { if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) { o.geometry.dispose(); for (const m of [o.material].flat()) m.dispose() } })
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
    },
  }
}
