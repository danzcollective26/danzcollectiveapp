/** Models and lights a piece of the place away from the thread that draws. */
import type { Paint } from './looks.ts'
import type { CityId } from './more.ts'
import { makePart, type LocalPart } from './parts.ts'

self.onmessage = (event: MessageEvent<{ id: LocalPart; stage: number; mirror: boolean; city: CityId; paint: Paint; ticket: number }>) => {
  const { id, stage, mirror, city, paint, ticket } = event.data, { baked, mood } = makePart(id, stage, mirror, city, paint), scope = self as unknown as { postMessage(message: unknown, transfer: Transferable[]): void }
  scope.postMessage({ ticket, baked, mood }, [baked.position, baked.normal, baked.albedo, baked.finish, baked.light, baked.party, baked.index].map(a => a.buffer as ArrayBuffer))
}
