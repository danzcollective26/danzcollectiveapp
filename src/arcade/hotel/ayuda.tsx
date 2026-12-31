/** Normas y ayuda: lo que se pide a la gente, a quién acudir, qué se guarda y cómo reclamar. */
import { useState, type FormEvent } from "react"
import { useAuth } from "../../auth/AuthProvider.tsx"
import { NORMAS } from "./modales.ts"

const LINEAS = [
  { tel: "112", ver: "112", que: "Si hay peligro ahora mismo", mas: "Emergencias" },
  { tel: "900202010", ver: "900 20 20 10", que: "Si eres menor y algo te preocupa", mas: "Teléfono ANAR, gratis, a cualquier hora" },
  { tel: "017", ver: "017", que: "Si el problema es en internet", mas: "INCIBE, gratis, de 8:00 a 23:00" },
]

function Escribir() {
  const { client, user } = useAuth()
  const [text, setText] = useState(""), [state, setState] = useState<"" | "va" | "ok" | "mal">("")
  if (!client || !user) return <p>Para escribirnos desde aquí hace falta entrar con tu cuenta.</p>
  const send = async (e: FormEvent) => {
    e.preventDefault()
    const message = text.trim()
    if (state === "va" || message.length < 10) return
    setState("va")
    try { const { error } = await client.from("danz_yeppo_feedback").insert({ user_id: user.id, category: "ayuda", section: "arcade", message: `[HOTEL DANZ] ${message}` }); if (error) throw error; setText(""); setState("ok") } catch { setState("mal") }
  }
  if (state === "ok") return <p role="status">Recibido. Lo leerá quien lleva DANZ. Si es urgente, usa los teléfonos de arriba.</p>
  return <form className="hd-escribir" onSubmit={(e) => { void send(e) }}>
    <label><span>Cuéntanos qué ha pasado, o por qué crees que tu sanción es un error</span><textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={1200} /></label>
    <button type="submit" className="hd-ghost" disabled={state === "va" || text.trim().length < 10}>{state === "va" ? "Enviando…" : "Enviar a DANZ"}</button>
    {state === "mal" && <p role="alert">No se ha enviado. Prueba otra vez.</p>}
  </form>
}

export function Ayuda() {
  return <>
    <h3>Las normas</h3><ol className="hd-normas">{NORMAS.map((n) => <li key={n}>{n}</li>)}</ol>
    <h3>Si alguien te molesta</h3><p>Toca su personaje, o su nombre en la lista de gente. <b>Bloquear</b> lo deja como una sombra sin nombre, que ni habla ni hace gestos. <b>Denunciar</b> manda lo que ha escrito a quien modera, y nunca sabrá que has sido tú.</p>
    <h3>Si necesitas ayuda</h3><ul className="hd-lineas">{LINEAS.map((l) => <li key={l.tel}><a href={`tel:${l.tel}`}><b>{l.ver}</b><span>{l.que}<small>{l.mas}</small></span></a></li>)}</ul>
    <h3>Escríbenos</h3><Escribir />
    <h3>Lo que guarda el hotel</h3><p>Con cuenta: tu mote, tu personaje, tu habitación y tus fichas. Lo que escribes se borra a los tres días, y lo que va en una denuncia, noventa días después de cerrarla. Lo que decide quien modera se guarda un año. Sin cuenta, todo se queda en este dispositivo.</p>
  </>
}
