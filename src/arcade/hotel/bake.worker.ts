/** Models and lights a piece of the place away from the thread that draws. */
import { makePart, type LocalPart } from './parts.ts'

self.onmessage = (event: MessageEvent<{ id: LocalPart; stage: number; mirror: boolean; ticket: number }>) => {
  const { id, stage, mirror, ticket } = event.data, { baked, mood } = makePart(id, stage, mirror), scope = self as unknown as { postMessage(message: unknown, transfer: Transferable[]): void }
  scope.postMessage({ ticket, baked, mood }, [baked.position, baked.normal, baked.albedo, baked.finish, baked.light, baked.party, baked.index].map(a => a.buffer as ArrayBuffer))
}
