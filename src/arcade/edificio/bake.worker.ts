/** Models and lights a room away from the thread that draws. */
import { makeRoom, type PartId } from './rooms.ts'

self.onmessage = (event: MessageEvent<{ id: PartId; stage: number; ticket: number }>) => {
  const { id, stage, ticket } = event.data, { baked, mood } = makeRoom(id, stage), scope = self as unknown as { postMessage(message: unknown, transfer: Transferable[]): void }
  scope.postMessage({ id, stage, ticket, baked, mood }, [baked.position, baked.normal, baked.albedo, baked.finish, baked.light, baked.party, baked.index].map(a => a.buffer as ArrayBuffer))
}
