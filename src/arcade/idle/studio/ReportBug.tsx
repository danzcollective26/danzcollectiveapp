import { useState, type FormEvent } from "react"
import { useOptionalAuth } from "../../../auth/AuthProvider"
import { PixelIcon } from "./ui.tsx"

/** Buzón de fallos del Idle Studio: va a la misma bandeja privada que Yeppo (sección arcade). */
export function ReportBug({ context, onClose }: { context: string; onClose: () => void }) {
  const auth = useOptionalAuth()
  const [kind, setKind] = useState<"error" | "sugerencia">("error")
  const [text, setText] = useState("")
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const client = auth?.client
    const user = auth?.user
    if (!client || !user || busy) return
    const body = text.trim()
    if (body.length < 10) return setError("Cuéntalo con un poco más de detalle.")
    setBusy(true)
    setError("")
    try {
      const message = `[Idle Studio] ${body}\n\n(${context})`.slice(0, 1500)
      const { error: reason } = await client.from("danz_yeppo_feedback").insert({ user_id: user.id, category: kind, section: "arcade", message })
      if (reason) throw reason
      setDone(true)
      setText("")
    } catch {
      setError("No se ha podido enviar. Revisa la conexión y prueba otra vez.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="hs-report">
      {done ? (
        <p className="hs-summary hs-product"><PixelIcon name="check" size={16} />¡Recibido! Lo revisamos y lo arreglamos.</p>
      ) : !auth?.user || !auth.client ? (
        <p className="hs-summary">Entra con tu cuenta de DANZ para mandar un fallo o una idea.</p>
      ) : (
        <form onSubmit={(e) => { void submit(e) }}>
          <div className="hs-buymode" role="group" aria-label="Tipo">
            <button type="button" className={kind === "error" ? "is-on" : ""} onClick={() => setKind("error")}>Algo falla</button>
            <button type="button" className={kind === "sugerencia" ? "is-on" : ""} onClick={() => setKind("sugerencia")}>Tengo una idea</button>
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1200} rows={3} placeholder="Ej.: en Envíos, al cobrar, la caja se queda en la mesa…" aria-label="Qué ha pasado" />
          <small>Se adjunta tu nivel en el juego para reproducirlo. No pongas contraseñas.</small>
          <button type="submit" className="hs-buy" disabled={busy || text.trim().length < 10}><span>{busy ? "Enviando…" : "Enviar"}</span></button>
        </form>
      )}
      {error && <p role="alert" className="hs-lock">{error}</p>}
      <button type="button" className="hs-ghost" onClick={onClose}>Cerrar</button>
    </div>
  )
}
