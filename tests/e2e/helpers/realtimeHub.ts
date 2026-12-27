import type { BrowserContext, WebSocketRoute } from '@playwright/test'

/** Servidor Realtime de mentira: Broadcast y Presence entre los contextos conectados, con el protocolo real del cliente. */
export class RealtimeHub {
  private topics = new Map<string, Map<WebSocketRoute, { key: string; meta: Record<string, unknown> | null }>>()
  private ref = 0
  private sockets = new Set<WebSocketRoute>()
  sent = 0

  async attach(context: BrowserContext) {
    await context.routeWebSocket(/\/realtime\/v1\/websocket/, ws => {
      this.sockets.add(ws)
      ws.onMessage(raw => this.message(ws, raw))
      ws.onClose(() => { this.sockets.delete(ws); for (const topic of this.topics.keys()) this.leave(ws, topic) })
    })
  }

  private push(ws: WebSocketRoute, msg: unknown[]) { try { ws.send(JSON.stringify(msg)) } catch { /* closed page */ } }
  private others(topic: string, msg: unknown, event: string, except?: WebSocketRoute) { for (const ws of this.topics.get(topic)?.keys() ?? []) if (ws !== except) this.push(ws, [null, null, topic, event, msg]) }
  private leave(ws: WebSocketRoute, topic: string) {
    const room = this.topics.get(topic), who = room?.get(ws)
    if (!room || !who) return
    room.delete(ws)
    if (who.meta) this.others(topic, { joins: {}, leaves: { [who.key]: { metas: [who.meta] } } }, 'presence_diff')
  }

  private message(ws: WebSocketRoute, raw: string | Buffer) {
    if (typeof raw !== 'string') {
      // [tipo, join_ref, ref, topic, evento, metadatos, codificación] y los textos detrás
      const sizes = [...raw.subarray(1, 6)]
      let at = 7
      const parts = sizes.map(n => { const s = raw.subarray(at, at + n).toString(); at += n; return s })
      this.sent++
      this.others(parts[2]!, { type: 'broadcast', event: parts[3], payload: JSON.parse(raw.subarray(at).toString()) }, 'broadcast', ws)
      return
    }
    const [join, ref, topic, event, payload] = JSON.parse(raw)
    const ok = () => this.push(ws, [join, ref, topic, 'phx_reply', { status: 'ok', response: event === 'phx_join' ? { postgres_changes: [] } : {} }])
    if (event === 'phx_join') {
      if (!this.topics.has(topic)) this.topics.set(topic, new Map())
      const room = this.topics.get(topic)!
      room.set(ws, { key: payload.config.presence.key, meta: null })
      ok()
      this.push(ws, [null, null, topic, 'presence_state', Object.fromEntries([...room.values()].filter(p => p.meta).map(p => [p.key, { metas: [p.meta] }]))])
    } else if (event === 'presence' && payload.event === 'track') {
      const who = this.topics.get(topic)?.get(ws)
      ok()
      if (!who) return
      const old = who.meta
      who.meta = { ...payload.payload, phx_ref: `r${++this.ref}` }
      this.others(topic, { joins: { [who.key]: { metas: [who.meta] } }, leaves: old ? { [who.key]: { metas: [old] } } : {} }, 'presence_diff')
    } else { if (event === 'phx_leave') this.leave(ws, topic); ok() }
  }
}
