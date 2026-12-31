/**
 * La línea rápida de una sala del hotel: los pasos, gestos y partidas van por Cloudflare (cloudflare/salas), que no
 * tiene límite por segundo. Quién está, quién puede entrar y lo que se escribe siguen en los canales privados de
 * Supabase. El servidor de Cloudflare no sabe quién es nadie: por eso el nombre de la línea es una clave al azar que
 * solo ven, en la presencia del canal privado, quienes tienen sitio en la sala.
 *
 * Si alguien de la sala no llega a Cloudflare, no pasa nada: HotelNet manda por Supabase mientras falte uno.
 */
const FULL = 4001, TRY_MS = 4000, PING_MS = 15_000, DEAD_MS = 8000, /** Con una partida en marcha se nota antes que la línea ha muerto. El latido lo contesta Cloudflare sin gastar cupo. */ PRISA_MS = 4000, REST_MS = 600_000
export type Enchufe = Pick<WebSocket, "send" | "close" | "readyState" | "onopen" | "onmessage" | "onclose">

export const claveNueva = () => Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => (b % 36).toString(36)).join("")
export const esClave = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9]{18}$/.test(v)

export class Linea {
  /** La clave con la que se está dentro; null, no se está. */
  dentro: string | null = null
  prisa = false
  private quiere: string | null = null
  private ws: Enchufe | null = null
  private fails = 0
  private restUntil = 0
  private retry: ReturnType<typeof setTimeout> | undefined
  private limit: ReturnType<typeof setTimeout> | undefined
  private beat: ReturnType<typeof setInterval> | undefined
  private readonly server: string
  private readonly on: { cambio: () => void; mensaje: (m: unknown) => void }
  private readonly socket: (url: string) => Enchufe
  constructor(server: string, on: { cambio: () => void; mensaje: (m: unknown) => void }, socket: (url: string) => Enchufe = (url) => new WebSocket(url)) { this.server = server; this.on = on; this.socket = socket }

  /** La línea que toca ahora mismo; null, ninguna. */
  ve(clave: string | null) {
    if (!this.server || clave === this.quiere) return
    this.quiere = clave; this.fails = 0
    this.cuelga()
    if (clave) this.llama()
  }
  manda(m: unknown): boolean {
    if (!this.dentro || this.ws?.readyState !== 1) return false
    this.ws.send(JSON.stringify(m))
    return true
  }
  cierra() { this.ve(null) }

  private cuelga() {
    clearTimeout(this.retry); clearTimeout(this.limit); clearInterval(this.beat)
    const w = this.ws, estaba = this.dentro
    this.ws = null; this.dentro = null
    if (w) { w.onopen = w.onmessage = w.onclose = null; try { w.close() } catch { /* ya estaba cerrado */ } }
    if (estaba) this.on.cambio()
  }
  private otra(espera = Math.min(60_000, 1000 * 2 ** this.fails++)) { this.cuelga(); if (this.quiere) this.retry = setTimeout(() => this.llama(), espera) }
  private llama() {
    const clave = this.quiere
    if (!clave) return
    const falta = this.restUntil - Date.now()
    if (falta > 0) { this.retry = setTimeout(() => this.llama(), falta); return }
    let w: Enchufe, contesta = true, desde = Date.now()
    try { w = this.socket(`${this.server}/sala/hotel-${clave}`) } catch { this.otra(); return }
    this.ws = w
    this.limit = setTimeout(() => this.otra(), TRY_MS)
    w.onopen = () => w.send("p")
    w.onmessage = ({ data }: MessageEvent) => {
      if (this.ws !== w) return
      contesta = true
      // el primer latido de vuelta es el que dice que se está dentro: un rechazo también abre un instante
      if (data === "p") { if (!this.dentro) { clearTimeout(this.limit); this.fails = 0; this.dentro = clave; this.on.cambio() } return }
      let m: unknown
      try { m = JSON.parse(data as string) } catch { return }
      this.on.mensaje(m)
    }
    // lleno por hoy: se deja descansar un rato y se sigue por Supabase
    w.onclose = (e) => { if (this.ws !== w) return; if (e.code === FULL) { this.restUntil = Date.now() + REST_MS; this.otra(REST_MS) } else this.otra() }
    this.beat = setInterval(() => {
      if (!this.dentro || this.ws !== w) return
      const lleva = Date.now() - desde
      if (!contesta) { if (lleva >= (this.prisa ? PRISA_MS : DEAD_MS)) this.otra() }
      else if (lleva >= (this.prisa ? PRISA_MS : PING_MS)) { contesta = false; desde = Date.now(); w.send("p") }
    }, 1000)
  }
}
