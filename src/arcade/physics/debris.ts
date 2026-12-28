import type JoltModule from 'jolt-physics/wasm'

/**
 * Loose pieces that fall, hit each other and pile up, moved by Jolt Physics. Only for what the player
 * sees: no rule of any game may depend on it, because it loads late and some phones never load it.
 */
export type Jolt = typeof JoltModule
export type Vec = readonly [number, number, number]
export type Piece = { /** Full size of the box around it, in metres. */ size: Vec; at: Vec; velocity: Vec; spin: Vec; /** Euler angles are the caller's business: a quaternion. */ turn?: readonly [number, number, number, number]; bounce?: number; heavy?: number }
export type Pose = { x: number; y: number; z: number; qx: number; qy: number; qz: number; qw: number }
export type Debris = {
  /** Replaces everything solid that does not move. */
  walls: (boxes: readonly { size: Vec; at: Vec }[]) => void
  add: (piece: Piece) => number
  remove: (id: number) => void
  pose: (id: number, out: Pose) => void
  /** A blast: pushes away what is near, stronger the closer it is. */
  push: (at: Vec, radius: number, speed: number) => void
  step: (dt: number) => void
  count: () => { pieces: number; awake: number }
  clear: () => void
  dispose: () => void
}
const STILL = 0, LOOSE = 1

export function createDebris(J: Jolt, options: { max: number; gravity: number }): Debris {
  const settings = new J.JoltSettings(); settings.mMaxBodies = options.max + 32; settings.mMaxBodyPairs = 2048; settings.mMaxContactConstraints = 1024
  const pairs = new J.ObjectLayerPairFilterTable(2); pairs.EnableCollision(STILL, LOOSE); pairs.EnableCollision(LOOSE, LOOSE)
  const still = new J.BroadPhaseLayer(0), loose = new J.BroadPhaseLayer(1), layers = new J.BroadPhaseLayerInterfaceTable(2, 2)
  layers.MapObjectToBroadPhaseLayer(STILL, still); layers.MapObjectToBroadPhaseLayer(LOOSE, loose); J.destroy(still); J.destroy(loose)
  settings.mObjectLayerPairFilter = pairs; settings.mBroadPhaseLayerInterface = layers; settings.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(layers, 2, pairs, 2)
  // The interface owns the three filters from here on and frees them with itself.
  const world = new J.JoltInterface(settings); J.destroy(settings)
  const system = world.GetPhysicsSystem(), bodies = system.GetBodyInterface()
  const a = new J.Vec3(0, -options.gravity, 0), at = new J.RVec3(0, 0, 0), turn = new J.Quat(0, 0, 0, 1); system.SetGravity(a)
  type Body = InstanceType<Jolt['Body']>
  const pieces = new Map<number, Body>(); let fixed: Body[] = [], next = 1, left = 0
  const make = (size: Vec, where: Vec, moving: boolean, set?: (s: InstanceType<Jolt['BodyCreationSettings']>) => void) => {
    a.Set(Math.max(.03, size[0] / 2), Math.max(.03, size[1] / 2), Math.max(.03, size[2] / 2))
    const shape = new J.BoxShape(a, Math.min(.05, Math.min(...size) * .2)); at.Set(...where)
    const s = new J.BodyCreationSettings(shape, at, turn, moving ? J.EMotionType_Dynamic : J.EMotionType_Static, moving ? LOOSE : STILL); set?.(s)
    const body = bodies.CreateBody(s); J.destroy(s); bodies.AddBody(body.GetID(), moving ? J.EActivation_Activate : J.EActivation_DontActivate); return body
  }
  const drop = (body: Body) => { bodies.RemoveBody(body.GetID()); bodies.DestroyBody(body.GetID()) }
  const clear = () => { pieces.forEach(drop); pieces.clear() }
  return {
    walls(boxes) { fixed.forEach(drop); turn.Set(0, 0, 0, 1); fixed = boxes.map(b => make(b.size, b.at, false, s => { s.mFriction = .7 })) },
    add(p) {
      if (pieces.size >= options.max) { const [oldest] = pieces.keys(); this.remove(oldest) }
      turn.Set(...(p.turn ?? [0, 0, 0, 1]))
      const body = make(p.size, p.at, true, s => {
        s.mRestitution = p.bounce ?? .3; s.mFriction = .6; s.mAngularDamping = .25; s.mGravityFactor = p.heavy ?? 1
        a.Set(...p.velocity); s.mLinearVelocity = a; a.Set(...p.spin); s.mAngularVelocity = a
      })
      pieces.set(next, body); return next++
    },
    remove(id) { const body = pieces.get(id); if (body) { drop(body); pieces.delete(id) } },
    pose(id, out) { const body = pieces.get(id); if (!body) return; const p = body.GetPosition(), q = (out.x = p.GetX(), out.y = p.GetY(), out.z = p.GetZ(), body.GetRotation()); out.qx = q.GetX(); out.qy = q.GetY(); out.qz = q.GetZ(); out.qw = q.GetW() },
    push(from, radius, speed) {
      for (const body of pieces.values()) {
        const p = body.GetPosition(), x = p.GetX() - from[0], y = p.GetY() - from[1], z = p.GetZ() - from[2], far = Math.hypot(x, y, z); if (far > radius) continue
        const k = speed * (1 - far / radius) / Math.max(.4, far); a.Set(x * k, Math.abs(y) * k + speed * (1 - far / radius) * .6, z * k); bodies.ActivateBody(body.GetID()); bodies.AddLinearVelocity(body.GetID(), a)
      }
    },
    // Fixed steps, at most three for one picture: a slow phone sees slower pieces, never a frozen game.
    step(dt) { left = Math.min(left + dt, .05); while (left >= 1 / 60) { left -= 1 / 60; world.Step(1 / 60, 1) } },
    count: () => ({ pieces: pieces.size, awake: system.GetNumActiveBodies(J.EBodyType_RigidBody) }),
    clear,
    dispose() { clear(); fixed.forEach(drop); fixed = []; J.destroy(a); J.destroy(at); J.destroy(turn); J.destroy(world) },
  }
}
