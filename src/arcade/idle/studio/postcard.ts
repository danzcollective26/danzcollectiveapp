/** Postal del estudio para compartir (1080×1350, formato vertical de stories y feed). */
export type PostcardInfo = { title: string; lines: Array<[string, string]> }

export const POSTCARD_W = 1080
export const POSTCARD_H = 1350

export function drawPostcard(view: HTMLCanvasElement, info: PostcardInfo): HTMLCanvasElement {
  const out = document.createElement("canvas")
  out.width = POSTCARD_W
  out.height = POSTCARD_H
  const ctx = out.getContext("2d")!
  const g = ctx.createLinearGradient(0, 0, 0, POSTCARD_H)
  g.addColorStop(0, "#191325")
  g.addColorStop(1, "#0d0b12")
  ctx.fillStyle = g
  ctx.fillRect(0, 0, POSTCARD_W, POSTCARD_H)
  // la foto: recorte centrado del estudio
  const box = { x: 60, y: 210, w: POSTCARD_W - 120, h: 860 }
  const scale = Math.max(box.w / view.width, box.h / view.height)
  const sw = box.w / scale
  const sh = box.h / scale
  ctx.save()
  roundRect(ctx, box.x, box.y, box.w, box.h, 36)
  ctx.clip()
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(view, (view.width - sw) / 2, (view.height - sh) / 2, sw, sh, box.x, box.y, box.w, box.h)
  ctx.restore()
  ctx.lineWidth = 6
  ctx.strokeStyle = "#d9ff6b"
  roundRect(ctx, box.x, box.y, box.w, box.h, 36)
  ctx.stroke()
  // cabecera
  ctx.textBaseline = "alphabetic"
  ctx.fillStyle = "#d9ff6b"
  ctx.font = "900 34px system-ui, sans-serif"
  ctx.fillText("ARCADANZ · IDLE STUDIO", 64, 110)
  ctx.fillStyle = "#f3f0e8"
  ctx.font = "900 64px system-ui, sans-serif"
  ctx.fillText(info.title, 64, 178)
  // datos
  const cols = info.lines.slice(0, 3)
  const cw = (POSTCARD_W - 120) / Math.max(1, cols.length)
  cols.forEach(([value, label], i) => {
    const x = 60 + cw * i + cw / 2
    ctx.textAlign = "center"
    ctx.fillStyle = "#f3f0e8"
    ctx.font = "900 58px system-ui, sans-serif"
    ctx.fillText(value, x, 1160)
    ctx.fillStyle = "#a6a1ad"
    ctx.font = "800 28px system-ui, sans-serif"
    ctx.fillText(label.toUpperCase(), x, 1202)
  })
  ctx.textAlign = "center"
  ctx.fillStyle = "#d9ff6b"
  ctx.font = "800 30px system-ui, sans-serif"
  ctx.fillText("danzcollective.com", POSTCARD_W / 2, 1290)
  return out
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Comparte la imagen con el menú del móvil; si no se puede, la descarga. */
export async function sharePostcard(card: HTMLCanvasElement): Promise<"shared" | "saved" | "cancelled"> {
  const blob = await new Promise<Blob | null>((resolve) => card.toBlob(resolve, "image/png"))
  if (!blob) return "cancelled"
  const file = new File([blob], "mi-estudio-danz.png", { type: "image/png" })
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean }
  if (typeof nav.share === "function" && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: "Mi estudio DANZ" })
      return "shared"
    } catch {
      return "cancelled"
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
  return "saved"
}
