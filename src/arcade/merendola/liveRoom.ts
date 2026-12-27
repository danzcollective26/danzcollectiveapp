import type { SupabaseClient } from '@supabase/supabase-js'

/** What the game needs from the network: one room, messages in, messages out. */
export type LiveRoom = { manda: (message: unknown) => void; cierra: () => void }
export type OpenLiveRoom = (name: string, onMessage: (message: unknown) => void, onReady: (ready: boolean) => void) => LiveRoom

/**
 * Rooms over Supabase Realtime Broadcast. Messages go from phone to phone and are never stored: no table,
 * migration or account data is involved. Anyone with the room code can enter, so nothing personal is sent.
 */
export function liveRooms(client: Pick<SupabaseClient, 'channel' | 'removeChannel'>): OpenLiveRoom {
  return (name, onMessage, onReady) => {
    let ready = false, closed = false
    const channel = client.channel(name, { config: { broadcast: { self: false, ack: false } } })
    channel.on('broadcast', { event: 'm' }, ({ payload }) => { if (!closed) onMessage(payload) }).subscribe(status => {
      if (closed) return
      ready = status === 'SUBSCRIBED'
      onReady(ready)
    })
    return {
      // Until the room is joined, send() would fall back to one HTTP request per message.
      manda: message => { if (ready && !closed) void channel.send({ type: 'broadcast', event: 'm', payload: message }) },
      cierra: () => { if (closed) return; closed = true; void client.removeChannel(channel as Parameters<SupabaseClient['removeChannel']>[0]) },
    }
  }
}
