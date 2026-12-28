import type * as THREE from 'three'

/**
 * Effekseer effects over a three.js picture. For the few big moments of a game: the player weighs about
 * 0.4 MB, so it is fetched once, when a game asks for it, and everything must also look right without it.
 */
type Handle = { setFrame(frame: number): void; setScale(x: number, y: number, z: number): void; setRotation(x: number, y: number, z: number): void; setAllColor(r: number, g: number, b: number, a: number): void; setSpeed(speed: number): void }
type Context = {
  init(gl: WebGLRenderingContext | WebGL2RenderingContext, settings?: object): void; update(frames: number): void; draw(): void; stopAll(): void
  setProjectionMatrix(m: ArrayLike<number>): void; setCameraMatrix(m: ArrayLike<number>): void; setRestorationOfStatesFlag(on: boolean): void
  loadEffect(path: string, scale: number, ok: () => void, bad: (why: string, path: string) => void): object; play(effect: object, x: number, y: number, z: number): Handle | null
}
type Runtime = { initRuntime(path: string, ok: () => void, bad: () => void): void; createContext(): Context; releaseContext(c: Context): void }
const HOME = '/vendor/effekseer'
let loading: Promise<Runtime> | null = null
function loadRuntime() {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return Promise.reject(new Error('Data saver is on'))
  return loading ??= new Promise<Runtime>((ok, bad) => {
    const script = document.createElement('script'); script.src = `${HOME}/effekseer.min.js`
    script.onload = () => { const e = (window as unknown as { effekseer: Runtime }).effekseer; e.initRuntime(`${HOME}/effekseer.wasm`, () => ok(e), () => bad(new Error('Effekseer did not start'))) }
    script.onerror = () => { script.remove(); bad(new Error('Effekseer did not load')) }; document.head.append(script)
  }).catch(error => { loading = null; throw error })
}
export type Sparks = {
  ready: () => boolean
  /** `skip`: frames of the effect that are not wanted, such as its wind-up. */
  play: (at: { x: number; y: number; z: number }, size: number, look?: { skip?: number; speed?: number; tint?: readonly [number, number, number]; turn?: number }) => void
  /** After the scene, on the same picture. Costs nothing while nothing is burning. */
  draw: (camera: THREE.Camera, dt: number) => void
  dispose: () => void
}
/** One effect of public/vendor/effekseer on one renderer. `lasts`: frames at 60 per second. */
export function createSparks(renderer: THREE.WebGLRenderer, effect: string, lasts: number): Sparks {
  let runtime: Runtime | null = null, context: Context | null = null, loaded: object | null = null, gone = false, left = 0
  loadRuntime().then(e => {
    if (gone) return; runtime = e; context = e.createContext(); context.init(renderer.getContext(), { instanceMaxCount: 1200, squareMaxCount: 3000 }); context.setRestorationOfStatesFlag(false); renderer.resetState()
    const it = context.loadEffect(`${HOME}/${effect}`, 1, () => { if (!gone) loaded = it }, () => { /* Without it the game keeps its own bursts. */ })
  }).catch(() => { /* Same. */ })
  return {
    ready: () => loaded !== null,
    play(at, size, look = {}) {
      if (!context || !loaded) return
      const h = context.play(loaded, at.x, at.y, at.z); if (!h) return
      h.setScale(size, size, size); if (look.turn) h.setRotation(0, 0, look.turn); if (look.tint) h.setAllColor(...look.tint, 255); if (look.speed) h.setSpeed(look.speed); if (look.skip) h.setFrame(look.skip)
      left = Math.max(left, lasts / (look.speed ?? 1))
    },
    draw(camera, dt) {
      if (!context || left <= 0) return
      left -= dt * 60; context.update(dt * 60); renderer.resetState()
      context.setProjectionMatrix(camera.projectionMatrix.elements); context.setCameraMatrix(camera.matrixWorldInverse.elements); context.draw(); renderer.resetState()
    },
    dispose() { gone = true; loaded = null; if (context && runtime) { context.stopAll(); runtime.releaseContext(context) } context = null },
  }
}
