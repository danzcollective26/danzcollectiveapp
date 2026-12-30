// Salas en directo de los juegos rápidos, en el plan gratuito de Cloudflare.
// Un móvil manda un mensaje y la sala lo reparte a los demás. No se guarda nada de lo que pasa ni quién juega.
//
// El plan gratuito da 100.000 peticiones al día (20 mensajes entrantes cuentan como una) y 13.000 GB-s, unas 28 horas
// de sala abierta. Pasado eso, Cloudflare corta. Por eso el portero deja de abrir salas nuevas bastante antes:
// las que están en marcha terminan y las nuevas van por Supabase, con su cola.

// Cloudflare solo admite que este archivo exporte la entrada y las dos clases.
const LLENO = 4001, MUCHOS = 4002
const SALA = /^(clash|merendola|letra|cano|hotel)-[A-Za-z0-9_-]{2,90}$/
const ORIGEN = /^https:\/\/(danzcollectiveapp(-[a-z0-9-]+-danzcollectiveapp-5608)?\.vercel\.app|([a-z0-9-]+\.)?danzcollective\.com)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/
const PERSONAS = 12, LARGO = 16384, POR_SEGUNDO = 80
/** Salas a la vez, y gasto del día a partir del cual no se abre ninguna más. */
const SALAS = 20, PETICIONES = 70000, SEGUNDOS = 70000
/** El hotel pasa abierto muchas horas: se queda como mucho con la mitad, para no dejar sin sitio a los juegos rápidos. */
const HOTEL = 0.5
const AVISA = 60000, OLVIDA = 150000
/** Lo que tarda Cloudflare en dormir una sala callada. Dormida no gasta segundos, y al despertar empieza de cero:
 *  la cuenta de lo gastado se apunta cada tantos mensajes para no perderla. */
const DUERME = 10000, APUNTA = 20

/** La partida de Merendola abre un canal aparte (merendola-ABCDE-1-0): cuenta como la misma sala. */
const base = nombre => nombre.split('-').slice(0, nombre.startsWith('merendola-') ? 2 : undefined).join('-')

export default {
  async fetch(peticion, env) {
    const url = new URL(peticion.url)
    if (url.pathname === '/estado') return portero(env, '/estado')
    const nombre = url.pathname.startsWith('/sala/') ? url.pathname.slice(6) : ''
    if (!SALA.test(nombre)) return new Response('No existe', { status: 404 })
    if (peticion.headers.get('Upgrade') !== 'websocket') return new Response('Solo WebSocket', { status: 426 })
    if (!ORIGEN.test(peticion.headers.get('Origin') || '')) return new Response('Origen no permitido', { status: 403 })
    return env.SALA.get(env.SALA.idFromName(nombre)).fetch(peticion)
  },
}
const portero = (env, ruta) => env.PORTERO.get(env.PORTERO.idFromName('unico')).fetch('https://portero' + ruta)

export class Sala {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env
    this.mensajes = 0; this.activa = 0; this.ultimo = Date.now(); this.avisado = Date.now(); this.sin = 0; this.ritmo = new WeakMap()
    ctx.blockConcurrencyWhile(async () => {
      const g = await ctx.storage.get('gasto')
      if (g) { this.mensajes = g.m; this.activa = g.a; this.avisado = g.t }
    })
    // El latido lo contesta Cloudflare sin despertar la sala.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'p'))
  }
  async fetch(peticion) {
    const nombre = decodeURIComponent(new URL(peticion.url).pathname.slice(6)), dentro = this.ctx.getWebSockets().length
    const [cliente, servidor] = Object.values(new WebSocketPair())
    let no = dentro >= PERSONAS ? MUCHOS : 0
    // Solo se pide permiso para abrir la sala: a quien llega a una abierta se le deja entrar siempre.
    if (!dentro) {
      this.avisado = this.ultimo = Date.now(); this.mensajes = 0; this.activa = 0
      try { if (!(await (await portero(this.env, '/abre?sala=' + base(nombre))).json()).si) no = LLENO } catch { no = LLENO }
    }
    if (no) { servidor.accept(); servidor.close(no, 'lleno') }
    else { this.ctx.acceptWebSocket(servidor); servidor.serializeAttachment(nombre); this.cuenta(20); await this.apunta() }
    return new Response(null, { status: 101, webSocket: cliente })
  }
  async webSocketMessage(ws, mensaje) {
    this.cuenta(1)
    if (typeof mensaje !== 'string' || mensaje.length > LARGO) return ws.close(1009, 'demasiado largo')
    const ahora = Date.now(), r = this.ritmo.get(ws)
    if (!r || ahora - r.t > 1000) this.ritmo.set(ws, { t: ahora, n: 1 }); else if (++r.n > POR_SEGUNDO) return
    for (const otro of this.ctx.getWebSockets()) if (otro !== ws) { try { otro.send(mensaje) } catch { /* se está yendo */ } }
    if (ahora - this.avisado > AVISA) await this.avisa(ws, false); else if (++this.sin >= APUNTA) await this.apunta()
  }
  async webSocketClose(ws) { await this.sale(ws) }
  async webSocketError(ws) { await this.sale(ws) }
  async sale(ws) {
    try { ws.close() } catch { /* ya cerrado */ }
    if (!this.ctx.getWebSockets().some(otro => otro !== ws && otro.readyState === 1)) await this.avisa(ws, true)
  }
  cuenta(m) { const ahora = Date.now(); this.mensajes += m; this.activa += Math.min(DUERME, ahora - this.ultimo); this.ultimo = ahora }
  async apunta() { this.sin = 0; await this.ctx.storage.put('gasto', { m: this.mensajes, a: this.activa, t: this.avisado }) }
  /** Cuenta al portero lo gastado desde la última vez. */
  async avisa(ws, fin) {
    this.cuenta(0)
    const m = this.mensajes, s = Math.min(3600, Math.ceil(this.activa / 1000)), nombre = ws.deserializeAttachment()
    this.mensajes = 0; this.activa = 0; this.avisado = Date.now(); await this.apunta()
    // El canal de una partida se cierra antes que su sala: no la da por acabada.
    try { await portero(this.env, '/gasta?sala=' + base(nombre) + '&m=' + m + '&s=' + s + '&fin=' + (fin && nombre === base(nombre) ? 1 : 0)) } catch { /* se pierde una cuenta, no una partida */ }
  }
}

export class Portero {
  static topes = { salas: SALAS, peticiones: PETICIONES, segundos: SEGUNDOS }
  static base = base
  constructor(ctx) {
    this.ctx = ctx; this.salas = new Map(); this.hoy = null
  }
  async fetch(peticion) {
    const url = new URL(peticion.url), sala = url.searchParams.get('sala') || '', ahora = Date.now(), dia = new Date(ahora).toISOString().slice(0, 10)
    this.hoy ??= await this.ctx.storage.get('hoy') ?? { dia, peticiones: 0, segundos: 0 }
    if (this.hoy.dia !== dia) this.hoy = { dia, peticiones: 0, segundos: 0 }
    for (const [k, t] of this.salas) if (ahora - t > OLVIDA) this.salas.delete(k)
    if (url.pathname === '/abre') {
      const hotel = sala.startsWith('hotel-'), parte = hotel ? HOTEL : 1, abiertas = hotel ? [...this.salas.keys()].filter(k => k.startsWith('hotel-')).length : 0
      const si = this.salas.has(sala) || this.salas.size < SALAS && abiertas < SALAS * parte && this.hoy.peticiones < PETICIONES * parte && this.hoy.segundos < SEGUNDOS * parte
      if (si) this.salas.set(sala, ahora)
      this.hoy.peticiones += 2
      return Response.json({ si })
    }
    if (url.pathname === '/gasta') {
      this.hoy.peticiones += Math.ceil(Number(url.searchParams.get('m')) / 20) + 1; this.hoy.segundos += Number(url.searchParams.get('s'))
      if (url.searchParams.get('fin') === '1') this.salas.delete(sala); else this.salas.set(sala, ahora)
      await this.ctx.storage.put('hoy', this.hoy)
      return Response.json({ si: true })
    }
    return Response.json({ ...this.hoy, salas: this.salas.size, topes: Portero.topes })
  }
}
