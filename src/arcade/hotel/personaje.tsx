/** El muñeco: verlo, girarlo y vestirlo. */
import { useEffect, useRef, useState } from "react"
import { HAIRS, SKINS } from "../idle/doll-look.ts"
import { AVATAR_H, AVATAR_W, avatarSprite, TEE_COLORS, type Dir } from "../idle/studio/avatar.ts"
import { ABAJO, ACCESSORIES, CORTES, PANTS, PLAIN_SHIRTS, PRENDAS, specOf, ZAPATOS, type Look } from "./wire.ts"

const ROWS_LOOK: Array<{ label: string; at: number; colors?: string[]; names?: string[] }> = [
  { label: "Cuerpo", at: 4, names: ["Cuerpo 1", "Cuerpo 2"] },
  { label: "Piel", at: 0, colors: SKINS },
  { label: "Corte", at: 2, names: CORTES },
  { label: "Pelo", at: 1, colors: HAIRS },
  { label: "Arriba", at: 7, names: PRENDAS.map((p) => p.name) },
  { label: "Color", at: 3, colors: [...TEE_COLORS.map((t) => t.shirt), ...PLAIN_SHIRTS] },
  { label: "Abajo", at: 8, names: ABAJO.map((p) => p.name) },
  { label: "Color de abajo", at: 5, colors: PANTS },
  { label: "Zapatillas", at: 9, colors: ZAPATOS },
  { label: "Extra", at: 6, names: ACCESSORIES.map((a) => a.name) },
]

export function Doll({ look }: { look: Look }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    const ctx = ref.current?.getContext("2d")
    if (!ctx) return
    ctx.clearRect(0, 0, AVATAR_W * 2, AVATAR_H * 2)
    ctx.drawImage(avatarSprite(specOf(look), (["se", "sw", "nw", "ne"] as Dir[])[turn]!, "stand", 0), 0, 0)
  }, [look, turn])
  return <button type="button" className="hd-doll" onClick={() => setTurn((turn + 1) % 4)} aria-label="Girar el personaje"><canvas ref={ref} width={AVATAR_W * 2} height={AVATAR_H * 2} /><small>Toca para girar</small></button>
}

export function LookEditor({ look, onChange }: { look: Look; onChange: (look: Look) => void }) {
  const set = (at: number, v: number) => { const next = look.slice() as Look; next[at] = v; onChange(next) }
  return <div className="hd-look">
    {ROWS_LOOK.map((row) => <div key={row.label} className="hd-row" role="group" aria-label={row.label}><span>{row.label}</span><div>
      {(row.colors ?? row.names)!.map((v, i) => row.colors
        ? <button key={v} type="button" className="hd-swatch" style={{ background: v }} aria-label={`${row.label} ${i + 1}`} aria-pressed={look[row.at] === i} onClick={() => set(row.at, i)} />
        : <button key={v} type="button" className="hd-chip" aria-pressed={look[row.at] === i} onClick={() => set(row.at, i)}>{v}</button>)}
    </div></div>)}
  </div>
}

