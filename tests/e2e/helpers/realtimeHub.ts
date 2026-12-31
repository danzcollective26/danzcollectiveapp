import type { BrowserContext, Page, WebSocketRoute } from '@playwright/test'
import { supabaseHost } from './supabase'

type Seat = { user: string; tab: string; place: string; room: number; open: boolean; kind: string | null; name: string }
const PREFIX = 'realtime:hotel-danz:7:'

/** Servidor Realtime de mentira: Broadcast y Presence entre los contextos conectados, con el protocolo real del cliente. */
export class RealtimeHub {
  private topics = new Map<string, Map<WebSocketRoute, { key: string; meta: Record<string, unknown> | null }>>()
  private ref = 0
  private sockets = new Set<WebSocketRoute>()
  sent = 0
  /** Lo que hace la migración danz_hotel_live, en pequeño: sitios, chat firmado, expulsiones y partida guardada. */
  seats = new Map<string, Seat>()
  names = new Map<string, string>()
  saves = new Map<string, { rev: number; data: unknown }>()
  reports: Array<{ by: string; who: string; reason: string }> = []
  banned = new Set<string>()
  outs = new Set<string>()
  mods = new Set<string>()
  refused = 0
  /** Migración danz_hotel_safe: interruptor del chat y bloqueos que van con la cuenta. */
  chat = true
  blocks = new Map<string, Map<string, string>>()
  /** Migración danz_hotel_cuidar: qué motivo tiene cada sanción y cuántas denuncias tuyas se han revisado. */
  why = new Map<string, string>()
  muted = new Set<string>()
  reviewed = new Map<string, number>()
  static pub = (user: string) => user.replaceAll('-', '').slice(-12)

  /** Después de `installMockSession`: la última ruta registrada es la que manda. */
  async serve(page: Page, onlySaves = false) {
    await page.route(`${supabaseHost}/rest/v1/rpc/danz_hotel_*`, async route => {
      const token = route.request().headers().authorization?.replace(/^Bearer /i, '').split('.')[1]
      const user = token ? (JSON.parse(Buffer.from(token, 'base64url').toString()) as { sub?: string }).sub : undefined
      const name = new URL(route.request().url()).pathname.split('danz_hotel_')[1]!
      if (!user) return route.fulfill({ status: 401, json: { code: '42501', message: 'Account required' } })
      if (onlySaves && name !== 'load' && name !== 'save') return route.abort()
      const out = this.rpc(user, name, route.request().postDataJSON() ?? {})
      return out === undefined ? route.fulfill({ status: 204, body: '' }) : route.fulfill({ json: out })
    })
  }
  private voice(place: string, room: number, event: string, payload: unknown) { this.others(`${PREFIX}${place}:${room}:voz`, { type: 'broadcast', event, payload }, 'broadcast') }
  private rpc(user: string, fn: string, a: any): unknown {
    const me = RealtimeHub.pub(user), seat = this.seats.get(user), by = (pub: string) => [...this.seats.values()].find(s => RealtimeHub.pub(s.user) === pub)
    if (fn === 'load') return { me, rev: 0, ...this.saves.get(user) }
    if (fn === 'save') {
      const old = this.saves.get(user) ?? { rev: 0, data: undefined }
      if (old.rev !== a.p_rev) return { ...old, state: 'old' }
      this.saves.set(user, { rev: old.rev + 1, data: a.p_data }); return { state: 'saved', rev: old.rev + 1 }
    }
    if (fn === 'leave') { if (seat?.tab === a.p_tab) this.seats.delete(user); return undefined }
    if (fn === 'mine') {
      const until = new Date(Date.now() + 36e5).toISOString(), why = this.why.get(user) ?? null, reviewed = this.reviewed.get(user) ?? 0
      this.reviewed.delete(user)
      return { reviewed, ...(this.banned.has(user) ? { banned: { until, why } } : {}), ...(this.muted.has(user) ? { muted: { until, why } } : {}) }
    }
    if (fn === 'say') { if (!seat) return { state: 'out' }; if (this.muted.has(user)) return { state: 'muted', until: new Date(Date.now() + 36e5).toISOString() }; if (!this.chat && !this.mods.has(user)) return { state: 'closed' }; const m = String(a.p_text).replace(/https?:\S+/g, '···'); this.voice(seat.place, seat.room, 'say', { i: me, m }); return { state: 'said', m } }
    if (fn === 'block') {
      const mine = this.blocks.get(user) ?? new Map<string, string>(); this.blocks.set(user, mine)
      if (a.p_who) { if (a.p_on) mine.set(a.p_who, by(a.p_who)?.name ?? 'Alguien'); else mine.delete(a.p_who) }
      return [...mine].map(([i, n]) => ({ i, n }))
    }
    if (fn === 'report') { this.reports.push({ by: me, who: a.p_who, reason: a.p_reason }); return { state: 'sent' } }
    if (fn === 'kick') {
      const it = by(a.p_who)
      if (!it) return { state: 'gone' }
      if (this.mods.has(user)) this.banned.add(it.user); else this.outs.add(`${me}:${it.user}`)
      this.seats.delete(it.user); this.voice(it.place, it.room, 'fuera', { i: a.p_who }); return { state: 'done' }
    }
    // pulse
    this.names.set(user, a.p_name)
    if (this.banned.has(user)) return { me, state: 'banned', until: new Date(Date.now() + 36e5).toISOString() }
    if (seat && seat.tab !== a.p_tab && !a.p_enter) return { me, state: 'moved' }
    const owner = a.p_place.startsWith('casa-') ? a.p_place.slice(5) : null, host = owner && owner !== me ? by(owner) : null
    const shut = owner !== null && owner !== me && (!host?.open || host.place !== a.p_place || this.outs.has(`${owner}:${user}`))
    let room = seat?.place === a.p_place ? seat!.room : 1
    if (shut) this.seats.delete(user)
    else {
      if (seat?.place !== a.p_place) while ([...this.seats.values()].filter(s => s.place === a.p_place && s.room === room).length >= 10) room++
      this.seats.set(user, { user, tab: a.p_tab, place: a.p_place, room, open: a.p_open && owner === me, kind: a.p_kind, name: a.p_name })
      if (a.p_kind && a.p_kind !== seat?.kind) for (const s of this.seats.values()) if (s.place !== a.p_place) this.voice(s.place, s.room, 'busca', { i: me, n: a.p_name, r: a.p_place.split('-')[0], k: a.p_kind })
    }
    const live = [...this.seats.values()], rooms: Record<string, number> = {}
    for (const s of live) { const r = s.place.split('-')[0]!; rooms[r] = (rooms[r] ?? 0) + 1 }
    return { me, state: shut ? 'shut' : 'in', room, mod: this.mods.has(user), chat: this.chat, renamed: false, pending: this.mods.has(user) ? new Set(this.reports.map(r => r.who)).size : 0, total: live.length, load: live.length, rooms, list: live.filter(s => s.user !== user && (s.open || s.kind)).map(s => ({ i: RealtimeHub.pub(s.user), n: s.name, r: s.place.split('-')[0], o: s.open, k: s.kind })) }
  }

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
      if (topic.startsWith(PREFIX)) {
        // como las políticas de la base de datos: canal privado y con sitio en esa sala
        const sub = JSON.parse(Buffer.from(String(payload.access_token ?? '').split('.')[1] ?? '', 'base64url').toString() || '{}').sub, seat = this.seats.get(sub)
        if (!payload.config.private || !seat || `${PREFIX}${seat.place}:${seat.room}` !== topic.replace(/:voz$/, '')) { this.refused++; this.push(ws, [join, ref, topic, 'phx_reply', { status: 'error', response: { reason: 'Unauthorized' } }]); return }
      }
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
