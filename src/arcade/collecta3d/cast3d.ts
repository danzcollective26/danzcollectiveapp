import * as THREE from 'three'
import type { BodyId } from '../arena/crew'
import { createMaterials, disposeTree, softDot } from './kit'
import { Actor, bakeBody } from './people'

export type CastMember = { skin: BodyId; color: number; dance: number; mood: 'idle' | 'win' | 'lose' }
/** The same 3D staff as in the match, on a small stage for menus. Transparent, no shadows.
 * It is only decoration, so it draws at 30 fps and stops moving where drawing is slow (no real GPU, or a tired phone). */
export function createCast(parent: HTMLElement, cast: readonly CastMember[]) {
  let still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = /swiftshader|llvmpipe|software|basic render/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''))
  still ||= software
  renderer.setPixelRatio(software ? 1 : Math.min(2, window.devicePixelRatio || 1)); renderer.toneMapping = THREE.NoToneMapping
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%'; parent.append(renderer.domElement)
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 2, .5, 40), materials = createMaterials(0x2ff0d0), dot = softDot()
  scene.add(new THREE.HemisphereLight(0xbfd0ff, 0x5a3f7a, 2)); const key = new THREE.DirectionalLight(0xfff0d8, 2.4); key.position.set(-3, 6, 6); scene.add(key)
  const gap = 1.35, actors = cast.map((member, i) => {
    const x = (i - (cast.length - 1) / 2) * gap, actor = new Actor(scene, bakeBody(member.skin), materials)
    const ring = new THREE.Mesh(new THREE.RingGeometry(.4, .5, 40), new THREE.MeshBasicMaterial({ color: member.color, toneMapped: false })), pool = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: dot, color: member.color, transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending }))
    ring.rotation.x = pool.rotation.x = -Math.PI / 2; ring.position.set(x, .01, 0); pool.position.set(x, 0, 0); scene.add(pool, ring)
    actor.root.position.x = x; return { actor, member }
  })
  let frame = 0, alive = true, last = 0, slow = 0
  const draw = (now: number) => {
    if (!alive) return
    if (!still) {
      frame = requestAnimationFrame(draw)
      const gap = now - last
      if (gap < 30) return
      // Fifteen late frames in a row: hold the pose instead of taking time from the menu.
      slow = last && gap > 55 && gap < 1000 ? slow + 1 : 0; last = now
      if (slow > 15) { still = true; cancelAnimationFrame(frame) }
    }
    actors.forEach(({ actor, member }, i) => {
      const t = now / 1000 + i * 1.7, dance = member.mood === 'win' && !still ? member.dance : -1
      actor.pose({ walk: 0, moving: false, time: now, dance })
      actor.root.rotation.set(member.mood === 'lose' ? .22 : 0, still ? 0 : member.mood === 'win' ? 0 : Math.sin(t * .8) * .45, 0)
      actor.root.position.y = still || member.mood !== 'idle' ? 0 : Math.abs(Math.sin(t * 2.2)) * .03
      actor.root.scale.setScalar((member.mood === 'win' ? 1.12 : member.mood === 'lose' ? .92 : 1) * (member.skin.startsWith('jefe-') ? 1.18 : 1))
    })
    renderer.render(scene, camera)
  }
  const observer = new ResizeObserver(() => {
    const w = parent.clientWidth, h = parent.clientHeight; if (!w || !h) return
    renderer.setSize(w, h, false); camera.aspect = w / h
    const tan = Math.tan(Math.PI / 15), distance = Math.max((cast.some(m => m.skin.startsWith('jefe-')) ? 1.25 : 1.05) / tan, (gap * (cast.length - 1) / 2 + .75) / (tan * camera.aspect)); camera.position.set(0, 1.15, distance); camera.lookAt(0, .68, 0); camera.updateProjectionMatrix()
    if (still) draw(0)
  })
  observer.observe(parent); if (!still) frame = requestAnimationFrame(draw)
  return () => { alive = false; cancelAnimationFrame(frame); observer.disconnect(); disposeTree(scene); materials.gradient.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove() }
}
