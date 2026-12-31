/**
 * La Hora DANZ: media hora fija a la semana para coincidir. Sale solo del calendario de Madrid, sin servidor,
 * y cada semana toca un juego distinto. No da premios propios: quien no pueda venir no se pierde nada.
 */
import { KINDS, type Kind } from "./partida.ts"
import { roomOfKind, type RoomId } from "./salas.ts"

/** Jueves, de 21:00 a 21:30. */
export const HORA = { dia: 4, desde: 21, minutos: 30 }
/** Noches en las que nadie está para citas, mes y día: esa semana se salta. */
export const LIBRES = ["12-24", "12-25", "12-31", "01-01", "01-05"]
export type Hora = { empieza: number; acaba: number; kind: Kind; room: RoomId; ya: boolean; hoy: boolean }

const DIA = 86_400_000
const reloj = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
/** Lo que marca el reloj de Madrid, contado como si fuera hora universal. */
const madrid = (at: number) => { const p = Object.fromEntries(reloj.formatToParts(at).map((q) => [q.type, Number(q.value)])); return Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!, p.second!) }
const desdeMadrid = (local: number) => { const once = local - (madrid(local) - local); return local - (madrid(once) - once) }

export function horaDanz(now = Date.now()): Hora {
  const aqui = madrid(now), hoy = Math.floor(aqui / DIA)
  for (let d = 0; ; d++) {
    // el 1 de enero de 1970 fue jueves
    if ((hoy + d + 4) % 7 !== HORA.dia) continue
    if (LIBRES.includes(new Date((hoy + d) * DIA).toISOString().slice(5, 10))) continue
    const empieza = desdeMadrid((hoy + d) * DIA + HORA.desde * 3_600_000), acaba = empieza + HORA.minutos * 60_000
    if (acaba <= now) continue
    const kind = KINDS[Math.floor((hoy + d) / 7) % KINDS.length]!
    return { empieza, acaba, kind, room: roomOfKind(kind).id, ya: now >= empieza, hoy: d === 0 }
  }
}

const sello = (t: number) => new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")
/** Para el calendario del móvil, con aviso diez minutos antes. */
export function calendarioHora(h: Hora, juego: string, sala: string, url: string, now = Date.now()): string {
  const limpio = (v: string) => v.replace(/[\\;,]/g, (m) => `\\${m}`)
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//DANZ Collective//Hotel//ES", "BEGIN:VEVENT", `UID:hora-${sello(h.empieza)}@danzcollective`, `DTSTAMP:${sello(now)}`, `DTSTART:${sello(h.empieza)}`, `DTEND:${sello(h.acaba)}`,
    `SUMMARY:${limpio(`La Hora DANZ: ${juego}`)}`, `LOCATION:${limpio(`HOTEL DANZ, ${sala}`)}`, `URL:${url}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${limpio(`La Hora DANZ: ${juego}`)}`, "TRIGGER:-PT10M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n")
}
